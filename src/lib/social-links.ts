import type { AboutData } from '@/types'

const brands = {
  github: ['github.com', 'GitHub', 'Source code'],
  linkedin: ['linkedin.com', 'LinkedIn', 'Professional profile'],
  instagram: ['instagram.com', 'Instagram', 'Photos and updates'],
} as const

export function profileChannels(profile: AboutData) {
  const result: {platform: string; href: string; name:string; context:string}[] = []
  for (const { platform, url: href } of profile.socialLinks) {
    if (typeof href !== 'string' || /[\s\\]/.test(href)) continue
    if (platform === 'email' && /^mailto:[^/?#@%]+@[^/?#@%]+$/i.test(href)) {
      result.push({platform, href, name:'Email', context:'Write directly'})
      continue
    }
    if (!Object.hasOwn(brands, platform) || !URL.canParse(href)) continue
    const [host, name, context] = brands[platform as keyof typeof brands]
    const url = new URL(href)
    if (url.protocol !== 'https:' || url.username || url.password || url.port || url.search || url.hash) continue
    if (url.hostname.replace(/^www\./, '') !== host || url.pathname === '/') continue
    result.push({ platform, href, name, context })
  }
  return result
}
