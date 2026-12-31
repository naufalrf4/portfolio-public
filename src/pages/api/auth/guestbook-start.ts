import type { APIRoute } from 'astro'
import { adminPublicUrl } from '@/services/server/config'
import { canSignIn, flowCookieOptions, flowCookie, flowLifetime, privateHeaders } from '@/services/guestbook/server'

function base64url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

const nonce = () => base64url(crypto.getRandomValues(new Uint8Array(32)))

export const GET: APIRoute = async ({ cookies, request, url }) => {
  if (!canSignIn(url) || request.headers.get('sec-fetch-site') !== 'same-origin') {
    return new Response(null, { status: 303, headers: { ...privateHeaders, Location: '/auth/error' } })
  }
  const state = nonce()
  const verifier = nonce()
  const challenge = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  const params = new URLSearchParams({
    state, code_challenge: base64url(new Uint8Array(challenge)), code_challenge_method: 'S256',
  })
  const signIn = new URL('/public-auth/signin', adminPublicUrl)
  signIn.searchParams.set('callbackUrl', '/api/v1/public/auth/portfolio?' + params)
  cookies.set(flowCookie, [state, verifier, Date.now()].join('.'), { ...flowCookieOptions, maxAge: flowLifetime })
  return new Response(null, { status: 303, headers: { ...privateHeaders, Location: signIn.href } })
}
