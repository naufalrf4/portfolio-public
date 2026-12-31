import type { APIRoute } from 'astro'
import { cookieOptions, flowCookieOptions, flowCookie, privateHeaders, sessionCookie } from '@/services/guestbook/server'

export const POST: APIRoute = ({ request, url, cookies }) => {
  if (url.search || request.headers.get('origin') !== url.origin) {
    return new Response(null, { status: 403, headers: privateHeaders })
  }
  cookies.delete(flowCookie, flowCookieOptions)
  cookies.delete(sessionCookie, cookieOptions)
  return Response.json({ success: true }, { headers: privateHeaders })
}
