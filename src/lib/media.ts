import imageMap from '@/content/images.json'
import type { BlogLink } from '@/types'

const mappedImages = imageMap as Record<string, string>

/** Resolve media copied into the standalone Public build before using a remote URL. */
export function resolveMediaUrl(url: string | null | undefined, fallback: string | null = null): string | null {
  if (!url) return fallback
  if (url.startsWith('/')) return url
  if (mappedImages[url]) return mappedImages[url]
  return url.startsWith('https://assets.naufalrf.net/') ? url : fallback
}

// Hosts that no longer resolve. Linking to them only shows visitors a browser error.
export const RETIRED_HOSTS: ReadonlySet<string> = new Set(['repository.ipb.ac.id'])

/** A CMS link that is safe to put in an href, or null. Site paths are allowed; `javascript:` and friends are not. */
export function safeHref(url: string | null | undefined): string | null {
  const value = url?.trim()
  if (!value) return null
  if (/^\/(?![/\\])/.test(value)) return value
  return URL.canParse(value) && ['http:', 'https:'].includes(new URL(value).protocol) ? value : null
}

/** The original article, or null when its link is unsafe or its host is gone. */
export function publicationSource(blog: Pick<BlogLink, 'url'>): string | null {
  const href = safeHref(blog.url)
  return href && URL.canParse(href) && !RETIRED_HOSTS.has(new URL(href).hostname) ? href : null
}

export function publicationPath(blog: Pick<BlogLink, 'id'>): string {
  return `/publications/${encodeURIComponent(blog.id)}`
}
