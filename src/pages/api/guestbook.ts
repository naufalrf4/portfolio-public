import type { APIRoute } from 'astro'
import type { GuestbookEntry } from '@naufalrf/contracts'
import { safeAvatar } from '@/services/guestbook/avatar'
import {
  adminRequest, canSignIn, cookieOptions, errorResponse, privateHeaders, sessionCookie, validToken,
} from '@/services/guestbook/server'
import { readBody } from '@/services/server/body'

const unavailable = () => errorResponse(502, 'GUESTBOOK_UNAVAILABLE', 'Could not load messages.')
const expired = () => errorResponse(401, 'UNAUTHORIZED', 'Sign in to post a note.')
const invalid = (status = 400) => errorResponse(status, 'VALIDATION_ERROR', 'Check your note and verification.')

export const GET: APIRoute = async (context) => {
  try {
    const response = await adminRequest(context, 'guestbook')
    if (!response.ok) return unavailable()
    const result = await response.json()
    if (result?.success !== true || !Array.isArray(result.data?.entries)) return unavailable()
    const entries: GuestbookEntry[] = []
    for (const row of result.data.entries) {
      if (typeof row?.id !== 'string' || typeof row.message !== 'string' ||
          typeof row.createdAt !== 'string' || !Number.isFinite(Date.parse(row.createdAt))) continue
      const name = typeof row.user?.name === 'string' ? row.user.name : null
      entries.push({ id: row.id, message: row.message, createdAt: row.createdAt,
        user: { name, image: safeAvatar(row.user?.image) } })
    }
    return Response.json({ success: true, data: { entries } }, { headers: privateHeaders })
  } catch {
    return unavailable()
  }
}

export const POST: APIRoute = async (context) => {
  const { request, cookies, url } = context
  if (!canSignIn(url) || request.headers.get('origin') !== url.origin) {
    return errorResponse(403, 'FORBIDDEN', 'Posting is unavailable.')
  }
  const guestbookToken = cookies.get(sessionCookie)?.value
  if (!validToken(guestbookToken)) return expired()
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return invalid(415)
  let body
  try {
    body = JSON.parse(await readBody(request, 8192))
  } catch (error) {
    return invalid(error instanceof RangeError ? 413 : 400)
  }
  const message = typeof body?.message === 'string' ? body.message.trim() : ''
  const turnstileToken = typeof body?.turnstileToken === 'string' ? body.turnstileToken.trim() : ''
  const timezone = body?.timezone
  if (!message || message.length > 500 || !turnstileToken || turnstileToken.length > 2048 ||
      (timezone !== undefined && (typeof timezone !== 'string' || !/^[\w+./-]{1,100}$/.test(timezone))) ||
      Object.keys(body).some((key) => !['message', 'turnstileToken', 'timezone'].includes(key))) return invalid()

  try {
    const response = await adminRequest(context, 'guestbook', { guestbookToken, message, turnstileToken }, timezone)
    if (response.status === 401) {
      cookies.delete(sessionCookie, cookieOptions)
      return expired()
    }
    if (response.status === 429) return errorResponse(429, 'RATE_LIMITED', 'Please wait before posting again.')
    if ([400, 403].includes(response.status)) return errorResponse(400, 'TURNSTILE_FAILED', 'Please verify again.')
    if (response.ok && (await response.json())?.success === true) {
      return Response.json({ success: true }, { headers: privateHeaders })
    }
  } catch {
    // The write may already have reached Admin. Never replay it.
  }
  return errorResponse(502, 'POST_UNCONFIRMED', 'Could not confirm the post. Check the guestbook before trying again.')
}
