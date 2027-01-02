import type { APIRoute } from 'astro'
import { getAbout } from '../../lib/api'
import { applyRateLimitHeaders, getClientIp, getRateLimitState } from '../../lib/rate-limit'
import { fetchUpstream } from '@/services/server/upstream'

const MAX_RESUME_BYTES = 25 * 1024 * 1024
const RATE_LIMIT_CONFIG = { maxRequests: 12, windowMs: 60_000 }

function isAllowedResumeUrl(value: string | null | undefined): URL | null {
  if (!value) return null

  try {
    const url = new URL(value)
    const hostname = url.hostname.toLowerCase()
    const isR2 = hostname.endsWith('.r2.cloudflarestorage.com')
    const isLegacyMedia = hostname === 'media.naufalrf.net'

    if (url.protocol !== 'https:' || url.username || url.password || url.hash || (!isR2 && !isLegacyMedia)) return null
    if (!url.pathname.startsWith('/resumes/') || url.pathname === '/resumes/') return null
    if (isR2 && !url.searchParams.has('X-Amz-Signature')) return null

    return url
  } catch {
    return null
  }
}

function errorResponse(status: number, message: string, rateLimit?: ReturnType<typeof getRateLimitState>) {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'private, no-store',
    'X-Robots-Tag': 'noindex, nofollow',
  })
  if (rateLimit) applyRateLimitHeaders(headers, rateLimit)
  return new Response(JSON.stringify({ success: false, error: { message } }), { status, headers })
}

export const GET: APIRoute = async ({ request, clientAddress }) => {
  const rateLimit = getRateLimitState(`cv-pdf:${clientAddress || getClientIp(request)}`, RATE_LIMIT_CONFIG)
  if (!rateLimit.allowed) return errorResponse(429, 'Try again later.', rateLimit)

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15_000)

  try {
    const about = await getAbout()
    const resumeUrl = isAllowedResumeUrl(about.resumeUrl)
    if (!resumeUrl) return errorResponse(404, 'CV unavailable.', rateLimit)

    const upstream = await fetchUpstream(resumeUrl, { signal: controller.signal })
    if (!upstream.ok) return errorResponse(502, 'CV source unavailable.', rateLimit)

    const contentLength = Number(upstream.headers.get('content-length'))
    if (Number.isFinite(contentLength) && contentLength > MAX_RESUME_BYTES)
      return errorResponse(413, 'CV file is too large.', rateLimit)

    const bytes = new Uint8Array(await upstream.arrayBuffer())
    if (bytes.byteLength > MAX_RESUME_BYTES) return errorResponse(413, 'CV file is too large.', rateLimit)
    if (bytes.byteLength < 5 || String.fromCharCode(...bytes.slice(0, 5)) !== '%PDF-')
      return errorResponse(502, 'CV source is not a PDF.', rateLimit)

    const headers = new Headers({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${new URL(request.url).searchParams.get('download') === '1' ? 'attachment' : 'inline'}; filename="naufalrf-cv.pdf"`,
      'Cache-Control': 'private, no-store',
      'Content-Length': String(bytes.byteLength),
      'Content-Security-Policy': "frame-ancestors 'self'",
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex, nofollow',
    })
    applyRateLimitHeaders(headers, rateLimit)
    return new Response(bytes, { headers })
  } catch {
    return errorResponse(502, 'CV proxy unavailable.', rateLimit)
  } finally {
    clearTimeout(timeout)
  }
}
