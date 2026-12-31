import imageMap from '@/content/images.json'

const mappedImages = imageMap as Record<string, string>

/** Resolve media copied into the standalone Public build before using a remote URL. */
export function resolveMediaUrl(url: string | null | undefined, fallback: string | null = null): string | null {
  if (!url) return fallback
  if (url.startsWith('/')) return url
  if (mappedImages[url]) return mappedImages[url]
  return url.startsWith('https://assets.naufalrf.net/') ? url : fallback
}
