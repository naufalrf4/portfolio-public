import type { APIRoute } from 'astro'
import { getAbout } from '../../lib/api'
import { applyRateLimitHeaders, getClientIp, getRateLimitState, type RateLimitResult } from '../../lib/rate-limit'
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

function errorResponse(request: Request, rateLimit: RateLimitResult, status: number, message: string) {
  // Someone who opened or downloaded the file gets the CV page, which explains the problem.
  if (request.headers.get('sec-fetch-dest') === 'document')
    return new Response(null, { status: 303, headers: { Location: '/cv', 'Cache-Control': 'private, no-store' } })
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'private, no-store',
    'X-Robots-Tag': 'noindex, nofollow',
  })
  applyRateLimitHeaders(headers, rateLimit)
  return new Response(JSON.stringify({ success: false, error: { message } }), { status, headers })
}

export const GET: APIRoute = async ({ request, clientAddress }) => {
  const rateLimit = getRateLimitState(`cv-pdf:${getClientIp(request, clientAddress)}`, RATE_LIMIT_CONFIG)
  const fail = (status: number, message: string) => errorResponse(request, rateLimit, status, message)
  if (!rateLimit.allowed) return fail(429, 'Try again later.')

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 15_000)

  try {
    const about = await getAbout()
    const resumeUrl = isAllowedResumeUrl(about.resumeUrl)
    if (!resumeUrl) return fail(404, 'CV unavailable.')

    const upstream = await fetchUpstream(resumeUrl, { signal: controller.signal })
    if (!upstream.ok) return fail(503, 'CV source unavailable.')

    const contentLength = Number(upstream.headers.get('content-length'))
    if (Number.isFinite(contentLength) && contentLength > MAX_RESUME_BYTES)
      return fail(503, 'CV file is too large.')

    const bytes = new Uint8Array(await upstream.arrayBuffer())
    if (bytes.byteLength > MAX_RESUME_BYTES) return fail(503, 'CV file is too large.')
    if (bytes.byteLength < 5 || String.fromCharCode(...bytes.slice(0, 5)) !== '%PDF-')
      return fail(503, 'CV source is not a PDF.')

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
    return fail(503, 'CV proxy unavailable.')
  } finally {
    clearTimeout(timeout)
  }
}
