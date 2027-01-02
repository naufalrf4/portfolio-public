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
// Server-only: authenticates log shipping to Admin. ADMIN_SERVICE_TOKEN is the older name.
export const adminToken = env.ADMIN_INTERNAL_API_TOKEN?.trim() || import.meta.env?.ADMIN_INTERNAL_API_TOKEN?.trim() ||
  env.ADMIN_SERVICE_TOKEN?.trim() || import.meta.env?.ADMIN_SERVICE_TOKEN?.trim() || ''
export const mockData = (env.PUBLIC_MOCK_DATA ?? import.meta.env?.PUBLIC_MOCK_DATA)?.trim() === 'true'

export const isLocal = (url: URL) => ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)

// `admin` is the Compose service name, so docker:dev counts as a local Admin.
const localAdmin = (admin: URL) => isLocal(admin) || admin.hostname === 'admin'

/** A page opened on this machine may only write to an Admin that also runs here. */
export function allowWrites(url: URL, admin = adminApiUrl): boolean {
  return !mockData && (!isLocal(url) || localAdmin(new URL(admin)))
}
