import { describe, expect, test } from 'bun:test'
import { adminPublicUrl, siteUrl } from '@/services/server/config'
import { isGuestbookCallbackOrigin } from './server'

describe('guestbook callback origin variants', () => {
  test('accepts browser form-navigation variants protected by state and PKCE', () => {
    expect(isGuestbookCallbackOrigin(null)).toBe(true)
    expect(isGuestbookCallbackOrigin('null')).toBe(true)
    expect(isGuestbookCallbackOrigin(adminPublicUrl)).toBe(true)
    expect(isGuestbookCallbackOrigin(siteUrl)).toBe(true)
    expect(isGuestbookCallbackOrigin('https://attacker.invalid')).toBe(false)
  })
})
