import type { APIRoute } from 'astro'
import { readBody } from '@/services/server/body'
import { adminPublicUrl } from '@/services/server/config'
import {
  adminRequest, canSignIn, cookieOptions, flowCookieOptions, flowCookie, flowLifetime, privateHeaders, proof,
  sessionCookie, validToken,
} from '@/services/guestbook/server'

function finish(success = false) {
  const Location = success ? '/guestbook#compose' : '/auth/error'
  return new Response(null, { status: 303, headers: { ...privateHeaders, Location } })
}

export const POST: APIRoute = async (context) => {
  const { cookies, request, url } = context
  const origin = request.headers.get('origin')
  if (!canSignIn(url) || (origin !== adminPublicUrl && origin !== 'null') ||
      request.headers.get('content-type')?.split(';')[0].trim() !== 'application/x-www-form-urlencoded') {
    return finish()
  }

  const saved = cookies.get(flowCookie)?.value.split('.')
  if (saved?.length !== 3) return finish()
  const [expected, verifier, issued] = saved
  const age = Date.now() - Number(issued)
  if (!proof.test(expected) || !proof.test(verifier) || !Number.isSafeInteger(age) ||
      age < 0 || age >= flowLifetime * 1000) return finish()

  try {
    const form = new URLSearchParams(await readBody(request, 512))
    const state = form.get('state')
    const code = form.get('code')
    if (form.size !== 2 || state !== expected || !code || !proof.test(code)) return finish()
    cookies.delete(flowCookie, flowCookieOptions)
    const response = await adminRequest(context, 'auth/portfolio', new URLSearchParams({ code, verifier, state }))
    if (!response.ok) return finish()
    const result = await response.json()
    const grant = result?.data
    const seconds = grant?.expiresAt - Math.floor(Date.now() / 1000)
    if (result?.success !== true || !validToken(grant?.token) || !Number.isInteger(grant.expiresAt) ||
        !(seconds > 0)) return finish()
    cookies.set(sessionCookie, grant.token, { ...cookieOptions, maxAge: Math.min(3600, seconds) })
    return finish(true)
  } catch {
    return finish()
  }
}
