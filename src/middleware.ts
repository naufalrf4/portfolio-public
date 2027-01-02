import type { MiddlewareHandler } from 'astro';
import { ApiFetchFailedError } from './lib/api'
import { buildMarkdown, supportsMarkdown } from './lib/markdown-view';

import { cleanDestination, redirectStatus } from './lib/routes'
import { serviceUnavailableResponse } from './lib/site'
import { allowWrites, siteUrl } from './services/server/config'
import { isGuestbookCallbackOrigin } from './services/guestbook/server'

function prefersMarkdown(accept: string | null): boolean {
  if (!accept) return false;

  const entries = accept
    .split(',')
    .map((part) => {
      const [type, ...params] = part.trim().split(';');
      const q = params
        .map((p) => p.trim())
        .find((p) => p.startsWith('q='));
      return { type: type.trim().toLowerCase(), q: q ? Number(q.slice(2)) : 1 };
    })
    .filter((entry) => Number.isFinite(entry.q) && entry.q > 0);

  const markdown = entries.find((entry) => entry.type === 'text/markdown' || entry.type === 'text/x-markdown');
  if (!markdown) return false;

  const html = entries.find((entry) => entry.type === 'text/html');
  if (!html) return true;

  return markdown.q >= html.q;
}

function secure(response: Response) {
  const headers = new Headers(response.headers)
  headers.set('Referrer-Policy','no-referrer')
  headers.set('X-Content-Type-Options','nosniff')
  headers.set('X-Frame-Options','DENY')
  return new Response(response.body, {status: response.status, statusText: response.statusText, headers})
}

export const onRequest: MiddlewareHandler = async (context, next) => {
  const { request, url } = context
  const { pathname } = url
  if (!['GET','HEAD'].includes(request.method)) {
    const callback = pathname === '/api/auth/guestbook-callback'
    const origin = url.origin
    const requestOrigin = request.headers.get('origin')
    const originAllowed = callback ? isGuestbookCallbackOrigin(requestOrigin) : requestOrigin === origin
    if (request.method !== 'POST' || !pathname.startsWith('/api/') ||
        !originAllowed || !allowWrites(url)) {
      return secure(new Response(null, {status:403, headers:{'Cache-Control':'no-store'}}))
    }
    return secure(await next())
  }

  const destination = cleanDestination(url)
  if (url.hostname === `www.${new URL(siteUrl).hostname}`) {
    return secure(new Response(null, {status:301, headers:{Location:siteUrl + (destination ?? pathname + url.search)}}))
  }
  if (destination) {
    return secure(new Response(null, {status:redirectStatus(url, destination), headers:{Location:destination,'Cache-Control':'no-store'}}))
  }

  const negotiable = supportsMarkdown(pathname)
  if (negotiable && prefersMarkdown(request.headers.get('accept'))) {
    try {
      const markdown = await buildMarkdown(pathname)
      if (markdown) return secure(new Response(request.method === 'HEAD' ? null : markdown.body, {
        headers: {
          'Content-Type': 'text/markdown; charset=utf-8',
          'Cache-Control': markdown.partial ? 'no-store' : 'public, max-age=600, stale-while-revalidate=3600',
          Vary: 'Accept',
          Link: `<${siteUrl}${pathname}>; rel="canonical"`,
        },
      }))
    } catch (error) {
      if (!(error instanceof ApiFetchFailedError)) throw error
      // Falling through to the HTML route would wait for Admin a second time.
      const response = secure(serviceUnavailableResponse('text/markdown; charset=utf-8'))
      response.headers.append('Vary', 'Accept')
      return response
    }
  }
  const response = secure(await next())
  if (negotiable) response.headers.append('Vary','Accept')
  return response
}
