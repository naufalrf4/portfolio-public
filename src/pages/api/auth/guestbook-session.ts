import type { APIRoute } from 'astro'
import { safeAvatar } from '@/services/guestbook/avatar'
import {
  adminRequest, canSignIn, cookieOptions, errorResponse, privateHeaders, sessionCookie, validToken,
} from '@/services/guestbook/server'

const signedOut = () => Response.json({ success: true, data: null }, { headers: privateHeaders })
const unavailable = (status = 502) => errorResponse(status, 'SESSION_UNAVAILABLE', 'Unable to check sign-in.')

export const GET: APIRoute = async (context) => {
  const { cookies, url } = context
  const guestbookToken = cookies.get(sessionCookie)?.value
  if (!canSignIn(url) || !validToken(guestbookToken)) return signedOut()
  try {
    const response = await adminRequest(context, 'auth/sync', { guestbookToken })
    if (response.status === 401) {
      cookies.delete(sessionCookie, cookieOptions)
      return signedOut()
    }
    if (!response.ok) return unavailable(response.status === 429 ? 429 : 502)
    const result = await response.json()
    const user = result?.data
    if (result?.success !== true || typeof user?.id !== 'string' || !user.id) return unavailable()
    const name = typeof user.name === 'string' ? user.name.trim().slice(0, 120) : ''
    return Response.json({ success: true, data: { name, image: safeAvatar(user.image) } }, { headers: privateHeaders })
  } catch {
    return unavailable()
  }
}
