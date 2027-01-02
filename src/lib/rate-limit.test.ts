import { expect, test } from 'bun:test'
import { getClientIp, getRateLimitState } from './rate-limit'
import { buildSubmissionProxyHeaders } from './submission-context'

const from = (headers: Record<string, string>) => new Request('https://example.org/', { headers })

test('Cloudflare address wins over anything the visitor sends', () => {
  const request = from({ 'x-forwarded-for': '203.0.113.9, 198.51.100.7', 'x-real-ip': '203.0.113.9' })
  expect(getClientIp(request, '198.51.100.7')).toBe('198.51.100.7')
})

test('on Node a forged X-Forwarded-For cannot open a new bucket behind the proxy', () => {
  for (const forged of ['203.0.113.1', '203.0.113.2']) {
    // Astro's Node adapter reports the first hop as clientAddress.
    const request = from({ 'x-forwarded-for': `${forged}, 198.51.100.7`, 'cf-connecting-ip': forged })
    expect(getClientIp(request, forged)).toBe('198.51.100.7')
    expect(buildSubmissionProxyHeaders({ request, sourcePath: '/contact', clientAddress: forged }).get('x-forwarded-for'))
      .toBe('198.51.100.7')
  }
})

test('a direct connection uses its socket address', () => {
  expect(getClientIp(from({}), '127.0.0.1')).toBe('127.0.0.1')
  expect(getClientIp(from({}))).toBe('unknown')
})

test('the limit blocks after the allowed number of requests', () => {
  const config = { maxRequests: 2, windowMs: 60_000 }
  expect([1, 2, 3].map(() => getRateLimitState('test:limit', config).allowed)).toEqual([true, true, false])
})
