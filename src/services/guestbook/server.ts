import type { APIContext } from 'astro'
import { buildSubmissionProxyHeaders } from '@/lib/submission-context'
import { adminApiUrl, adminPublicUrl, allowWrites, isLocal, siteUrl, turnstileSiteKey } from '@/services/server/config'

export const flowCookie = '__Host-nau-public-flow'
export const sessionCookie = '__Host-nau-public-guest'
export const cookieOptions = { path: '/', secure: true, httpOnly: true, sameSite: 'lax' } as const
// The Admin handoff returns with a top-level cross-site form POST. Lax cookies
// are withheld on that request, so only the short-lived nonce cookie uses None.
// The state and PKCE verifier still protect the handoff.
export const flowCookieOptions = { ...cookieOptions, sameSite: 'none' } as const
export const flowLifetime = 600
export const proof = /^[\w-]{43}$/
export const privateHeaders = {
  'Cache-Control': 'private, no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow',
}

export function canSignIn(url: URL) {
  if (!turnstileSiteKey || !allowWrites(url) || url.origin !== siteUrl || url.search) return false
  if (isLocal(url)) return isLocal(new URL(adminPublicUrl)) && isLocal(new URL(adminApiUrl))
  return siteUrl === 'https://naufalrf.net' && adminPublicUrl === 'https://admin.naufalrf.net'
}

export function validToken(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 3500 && /^[\w-]+\.[\w-]+\.[\w-]{43}$/.test(value)
}

export function errorResponse(status: number, code: string, message: string) {
  return Response.json({ success: false, error: { code, message } }, { status, headers: privateHeaders })
}

export function adminRequest(
  context: Pick<APIContext, 'clientAddress' | 'request'>,
  path: 'auth/portfolio' | 'auth/sync' | 'guestbook',
  body?: URLSearchParams | Record<string, string>,
  timezone?: string
) {
  const headers = buildSubmissionProxyHeaders({
    request: context.request,
    sourcePath: '/#guestbook',
    clientAddress: context.clientAddress,
    timezone,
  })
  // This is a server-to-server request. Browser Origin and fetch metadata would
  // make Admin treat the exchange as an untrusted direct browser submission.
  headers.delete('origin')
  headers.delete('sec-fetch-site')
  headers.delete('sec-fetch-mode')
  headers.delete('sec-fetch-dest')
  const form = body instanceof URLSearchParams
  if (form) headers.set('Content-Type', 'application/x-www-form-urlencoded')
  return fetch(`${adminApiUrl}/api/v1/public/${path}`, {
    method: body ? 'POST' : 'GET',
    body: form ? body : JSON.stringify(body),
    headers,
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(10_000),
  })
}
