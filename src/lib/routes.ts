export const bookingUrl = '/contact?tab=booking'

const aliases = new Map([
  ['/services', '/about#services'],
  ['/ai-chatbot', '/chat'],
  ['/auth/signin', '/auth/sign-in'],
  ['/contact/meeting', bookingUrl],
  ['/book-a-call', bookingUrl],
  ['/booking', bookingUrl],
  ['/playground', '/projects'],
  ['/portfolio', '/projects'],
  ['/blog', '/publications'],
  ['/blogs', '/publications'],
  ['/resume', '/cv'],
  ['/publications/drawing-with-two-signals', '/publications'],
  ['/publications/two-points-one-sensor', '/publications'],
])

export function cleanDestination(url: URL): string | undefined {
  if (url.pathname.startsWith('/api/')) return
  if (url.pathname.startsWith('//') || /[\\\r\n]/.test(url.pathname)) return '/404'
  const path = url.pathname.replace(/\/+$/, '') || '/'
  if ([...url.searchParams.keys()].some(key => /^guestbook[_-]/i.test(key))) return '/guestbook'
  if (/^\/(?:playground|projects\/experiments)\/[\w-]+$/.test(path)) return '/projects'
  const alias = aliases.get(path)
  if (alias) return alias
  const tabs = url.searchParams.getAll('tab')
  const clean = path === '/contact' && tabs.length === 1 && tabs[0] === 'booking' ? bookingUrl : path
  if (clean !== url.pathname + url.search) return clean
}

/** A moved address is permanent. Dropping a query is not: the same path may keep one later. */
export function redirectStatus(url: URL, destination: string): 301 | 302 {
  return url.search || destination === '/404' ? 302 : 301
}

export const validRecordId = (id: string) => /^[a-z0-9][\w-]{0,199}$/i.test(id)
