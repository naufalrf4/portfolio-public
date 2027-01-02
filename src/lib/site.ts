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

// NOTE: A `SITE_CONTENT_BUILD_TIME` (module-load timestamp) constant used to
// live here and was rendered on the About page as a "Last updated" label.
// It was removed because it reflected server/module load time, not any real
// content edit - `AboutData` (see packages/contracts/src/index.ts) has no
// `updatedAt`/`publishedAt` field. Re-add a real build-time constant only if
// paired with a genuine CMS `updatedAt` field for About content; do not
// reintroduce a fabricated date as a stand-in.
