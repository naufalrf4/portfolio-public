export function safeAvatar(url: unknown): string | null {
  if (typeof url !== 'string') return null
  if (/^https:\/\/lh3\.googleusercontent\.com\/a-?\/[\w=-]{1,512}$/.test(url)) return url
  if (/^https:\/\/avatars\.githubusercontent\.com\/u\/\d{1,20}(?:\?v=\d{1,4})?$/.test(url)) return url
  return null
}
