import { expect, test } from 'bun:test'
import { cleanDestination } from './routes'

test('links and legacy auth redirects discard credentials before rendering', () => {
  const clean = (path: string) => cleanDestination(new URL('https://portfolio.test' + path))
  expect(clean('/?guestbook_token=SENTINEL&guestbook_email=private')).toBe('/guestbook')
  expect(clean('/about?other=private')).toBe('/about')
  expect(clean('/contact?tab=booking&tab=booking')).toBe('/contact')
  expect(clean('/contact/?tab=booking&other=s')).toBe('/contact?tab=booking')
  expect(clean('/contact?tab=booking')).toBeUndefined()
  expect(clean('/services?param=test')).toBe('/about#services')
  expect(clean('//attacker.test/?query=1')).toBe('/404')
  expect(clean('/api/bookings/available?days=21')).toBeUndefined()
})
