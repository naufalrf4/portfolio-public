import type { APIRoute } from 'astro'
import { applyRateLimitHeaders, getClientIp, getRateLimitState } from '@/lib/rate-limit'
import { buildSubmissionProxyHeaders } from '@/lib/submission-context'
import { readBody } from '@/services/server/body'
import { adminApiUrl } from '@/services/server/config'
import { fetchUpstream } from '@/services/server/upstream'

type Path = 'chat' | 'chat/confirm'

// Same limits as the chat service behind Admin.
const maxBody = 16 * 1024
const maxMessage = 2000
const limits: Record<Path, { maxRequests: number; windowMs: number }> = {
  chat: { maxRequests: 12, windowMs: 60_000 },
  'chat/confirm': { maxRequests: 6, windowMs: 60_000 },
}
// The service may try a second model after the first one times out at 30 s.
const deadlines: Record<Path, number> = { chat: 60_000, 'chat/confirm': 30_000 }

const messages: Record<string, string> = {
  INVALID_CONTENT_TYPE: 'Send JSON.',
  INVALID_BODY: 'The request could not be read.',
  REQUEST_TOO_LARGE: 'The request is too large.',
  RATE_LIMITED: 'Too many requests. Please wait a minute before trying again.',
  REJECTED: 'The request was not accepted.',
  CHAT_TIMEOUT: 'The chat service took too long to answer.',
  CHAT_UNAVAILABLE: 'The chat service is unavailable.',
}

function readRequest(path: Path, input: unknown) {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return
  const { sessionId, message, actionId, confirm } = input as Record<string, unknown>
  if (path === 'chat/confirm') {
    return typeof sessionId === 'string' && typeof actionId === 'string' && typeof confirm === 'boolean'
      ? { sessionId, actionId, confirm } : undefined
  }
  if (typeof message !== 'string' || !message.trim() || message.length > maxMessage) return
  if (sessionId !== undefined && typeof sessionId !== 'string') return
  return { sessionId, message: message.trim() }
}

export function chatRoute(path: Path): APIRoute {
  return async ({ request, clientAddress }) => {
    const rate = getRateLimitState(`${path}:${clientAddress || getClientIp(request)}`, limits[path])
    const reply = (body: string, status: number, retryAfter?: string | null) => {
      const headers = new Headers({ 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      applyRateLimitHeaders(headers, rate)
      if (retryAfter) headers.set('Retry-After', retryAfter)
      return new Response(body, { status, headers })
    }
    const failure = (status: number, code: string, retryAfter?: string | null) =>
      reply(JSON.stringify({ success: false, error: { code, message: messages[code] } }), status, retryAfter)

    if (!rate.allowed) return failure(429, 'RATE_LIMITED')
    if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return failure(415, 'INVALID_CONTENT_TYPE')
    let input: unknown
    try {
      input = JSON.parse(await readBody(request, maxBody))
    } catch (error) {
      return error instanceof RangeError ? failure(413, 'REQUEST_TOO_LARGE') : failure(400, 'INVALID_BODY')
    }
    const body = readRequest(path, input)
    if (!body) return failure(400, 'INVALID_BODY')

    const signal = AbortSignal.timeout(deadlines[path])
    try {
      const response = await fetchUpstream(`${adminApiUrl}/api/v1/public/rag/${path}`, {
        method: 'POST',
        headers: buildSubmissionProxyHeaders({ request, sourcePath: '/chat', clientAddress }),
        body: JSON.stringify(body),
        signal,
      })
      if (response.status === 429) return failure(429, 'RATE_LIMITED', response.headers.get('retry-after'))
      if ([400, 409, 413].includes(response.status)) return failure(response.status, 'REJECTED')
      // Cloudflare replaces 502 and 504 bodies, so every upstream fault is a 503.
      if (!response.ok) return failure(503, 'CHAT_UNAVAILABLE')
      const answer = await response.text()
      JSON.parse(answer)
      return reply(answer, 200)
    } catch {
      return failure(503, signal.aborted ? 'CHAT_TIMEOUT' : 'CHAT_UNAVAILABLE')
    }
  }
}
