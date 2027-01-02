interface RateLimitState {
  count: number;
  resetAt: number;
}

export interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfter: number;
  limit: number;
}

// This is only a soft limit. The counters live in memory, so every Cloudflare
// isolate or Node process keeps its own. Admin enforces the limits on writes.
const rateLimitStore = new Map<string, RateLimitState>();
const MAX_TRACKED_KEYS = 5000;

/**
 * Pass Astro's `clientAddress`. On Cloudflare that is CF-Connecting-IP, which
 * visitors cannot forge. Astro's Node adapter copies it from the first
 * X-Forwarded-For hop, which visitors can write, so that value is replaced by
 * the last hop: the one added by our own reverse proxy.
 */
export function getClientIp(request: Request, clientAddress?: string | null): string {
  const hops = (request.headers.get('x-forwarded-for') ?? '').split(',').map((hop) => hop.trim()).filter(Boolean);
  if (clientAddress && clientAddress !== hops[0]) return clientAddress;
  return hops.at(-1) || clientAddress || 'unknown';
}

export function getRateLimitState(key: string, config: RateLimitConfig): RateLimitResult {
  const now = Date.now();
  const current = rateLimitStore.get(key);

  if (!current || current.resetAt <= now) {
    if (rateLimitStore.size >= MAX_TRACKED_KEYS) {
      for (const [stored, state] of rateLimitStore) if (state.resetAt <= now) rateLimitStore.delete(stored);
    }
    rateLimitStore.set(key, {
      count: 1,
      resetAt: now + config.windowMs,
    });

    return {
      allowed: true,
      remaining: config.maxRequests - 1,
      retryAfter: Math.ceil(config.windowMs / 1000),
      limit: config.maxRequests,
    };
  }

  if (current.count >= config.maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfter: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
      limit: config.maxRequests,
    };
  }

  current.count += 1;
  rateLimitStore.set(key, current);

  return {
    allowed: true,
    remaining: Math.max(0, config.maxRequests - current.count),
    retryAfter: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    limit: config.maxRequests,
  };
}

export function applyRateLimitHeaders(headers: Headers, rateLimitResult: RateLimitResult) {
  headers.set('X-RateLimit-Limit', String(rateLimitResult.limit));
  headers.set('X-RateLimit-Remaining', String(rateLimitResult.remaining));
  headers.set('Retry-After', String(rateLimitResult.retryAfter));
}
