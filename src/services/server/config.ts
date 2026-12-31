const env = typeof process !== 'undefined' ? process.env : {}

function origin(value: string): string {
  const url = new URL(value)
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password ||
      url.search || url.hash || url.pathname !== '/') throw new Error('Expected an HTTP origin')
  return url.origin
}

export const adminApiUrl = origin(env.ADMIN_API_URL?.trim() || import.meta.env?.ADMIN_API_URL?.trim() || 'http://localhost:3001')
export const adminPublicUrl = origin(env.ADMIN_PUBLIC_URL?.trim() || import.meta.env?.ADMIN_PUBLIC_URL?.trim() || 'https://admin.naufalrf.net')
export const siteUrl = origin(env.SITE_URL?.trim() || env.PUBLIC_SITE_URL?.trim() || import.meta.env?.SITE_URL?.trim() || import.meta.env?.PUBLIC_SITE_URL?.trim() || 'https://naufalrf.net')
export const turnstileSiteKey = env.PUBLIC_TURNSTILE_SITE_KEY?.trim() || import.meta.env?.PUBLIC_TURNSTILE_SITE_KEY?.trim() || ''
export const presenceUrl = env.PUBLIC_CURSOR_WS_URL?.trim() || import.meta.env?.PUBLIC_CURSOR_WS_URL?.trim() || 'ws://localhost:3006/ws'
export const mockData = (env.PUBLIC_MOCK_DATA ?? import.meta.env?.PUBLIC_MOCK_DATA) === 'true'

export const isLocal = (url: URL) => ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)

export function allowWrites(url: URL): boolean {
  return !mockData && (!isLocal(url) || isLocal(new URL(adminApiUrl)))
}
