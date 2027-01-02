const pages = new Set([
  '/', '/about', '/projects', '/projects/[slug]', '/publications', '/publications/[id]',
  '/contact', '/guestbook', '/cv', '/chat', '/404',
]);

const destinations = new Set([
  'github.com', 'linkedin.com', 'instagram.com', 'links.naufalrf.net', 'ngl.naufalrf.net',
  '3d.naufalrf.net', 'email', 'external',
]);

const controls = new Set([
  'profile', 'menu', 'assistant', 'message', 'booking', 'milestone', 'gallery', 'sound',
]);

const conversions = new Set([
  'contact_conversion', 'booking_conversion', 'guestbook_conversion', 'chat_conversion',
]);

export function pageName(path: string): string | undefined {
  const page = path.split(/[?#]/, 1)[0].replace(/\/+$/, '') || '/';
  if (pages.has(page)) return page;
  if (/^\/projects\/[\w-]+$/.test(page)) return '/projects/[slug]';
  if (/^\/publications\/[\w-]+$/.test(page)) return '/publications/[id]';
}

export function linkTarget(url: Pick<URL, 'protocol' | 'origin' | 'pathname' | 'hostname'>, origin: string): string | undefined {
  if (url.protocol === 'mailto:') return 'email';
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return;
  if (url.origin === origin) return pageName(url.pathname);
  const host = url.hostname.replace(/^www\./, '');
  return destinations.has(host) ? host : 'external';
}

function timezone(value: unknown) {
  if (typeof value !== 'string' || !value || value.length > 64) return;
  try {
    return new Intl.DateTimeFormat('en', { timeZone: value }).resolvedOptions().timeZone;
  } catch {
    return;
  }
}

/**
 * Events are sent from the configured site only, so previews and local copies
 * that read the live Admin add nothing. Opt-out signals are respected.
 */
export function telemetryAllowed(
  site: string | undefined,
  hostname: string,
  signals: { doNotTrack?: string | null; globalPrivacyControl?: boolean },
): boolean {
  return Boolean(site) && site === hostname && signals.doNotTrack !== '1' && signals.globalPrivacyControl !== true;
}

// The browser and the proxy independently project the same closed vocabulary.
// Labels, titles and URLs can contain visitor content or callback credentials.
export function analyticsEvent(input: unknown) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return;
  const { page, eventType, entityType, entityId, userSession, timezone: zone } =
    input as Record<string, unknown>;
  if (typeof page !== 'string' || !pages.has(page) || typeof entityType !== 'string') return;
  const context = {
    page,
    timezone: timezone(zone),
    userSession: typeof userSession === 'string' &&
      /^public-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(userSession)
      ? userSession : undefined,
  };
  if (eventType === 'pageview' && entityType === 'page') {
    return { ...context, eventType, entityType, entityId: page };
  }
  if (eventType !== 'click') return;
  if (conversions.has(entityType)) return { ...context, eventType, entityType, entityId: entityType };
  if (typeof entityId !== 'string') return;
  if (
    (entityType === 'link' && pages.has(entityId)) ||
    (entityType === 'outbound_link' && destinations.has(entityId)) ||
    (entityType === 'button' && controls.has(entityId))
  ) return { ...context, eventType, entityType, entityId };
}
