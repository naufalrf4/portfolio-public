/**
 * Fetches a server-side upstream without following redirects.
 *
 * Cloudflare Workers reject `redirect: 'error'` with a TypeError, so redirects
 * are requested as `manual` and any 3xx is rejected here on both runtimes.
 */
export async function fetchUpstream(input: string | URL, init: RequestInit = {}): Promise<Response> {
  const response = await fetch(input, { ...init, redirect: 'manual' })
  if (response.type === 'opaqueredirect' || (response.status >= 300 && response.status < 400)) {
    void response.body?.cancel().catch(() => {})
    throw new TypeError('Unexpected upstream redirect')
  }
  return response
}
