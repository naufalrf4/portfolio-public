import { siteUrl } from '../services/server/config'

/** The site's base URL, resolved once in services/server/config.ts. */
export const getSiteUrl = (): string => siteUrl

export const failureHeaders = { 'Cache-Control': 'no-store', 'Retry-After': '30' }

/** Plain 503 for feeds and markdown. Pages use `Astro.rewrite('/503')` instead. */
export function serviceUnavailableResponse(contentType = 'text/plain; charset=utf-8'): Response {
  return new Response('This content could not be loaded right now. Please try again in a minute.\n', {
    status: 503,
    headers: { 'Content-Type': contentType, ...failureHeaders },
  })
}
