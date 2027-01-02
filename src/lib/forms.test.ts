import { expect, test } from 'bun:test'
import { failureMessage, isUnconfirmed, recall, remember } from './forms'

test('every failure has a message that matches what is known', () => {
  expect(failureMessage(429)).toContain('wait')
  expect(failureMessage(503, 'TURNSTILE_FAILED')).toContain('verify again')
  for (const status of [404, 409, 415]) expect(failureMessage(status)).toContain('wasn’t sent')
  for (const status of [0, 200, 500, 502, 503, 524]) expect(failureMessage(status)).toContain('may have arrived')
})

test('only answers that leave the outcome open count as unconfirmed', () => {
  for (const status of [0, 200, 500, 503]) expect(isUnconfirmed(status)).toBe(true)
  for (const status of [400, 403, 409, 429]) expect(isUnconfirmed(status)).toBe(false)
  expect(isUnconfirmed(503, 'TURNSTILE_FAILED')).toBe(false)
})

test('missing session storage never throws', () => {
  expect(() => remember('key', { a: 1 })).not.toThrow()
  expect(recall('key')).toBeNull()
})
