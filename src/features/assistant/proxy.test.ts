import { afterEach, expect, mock, spyOn, test } from 'bun:test'
import type { APIContext } from 'astro'
import { chatRoute } from './proxy'

afterEach(() => mock.restore())
let visitor = 0
const call = (path: 'chat' | 'chat/confirm', body: unknown) => chatRoute(path)({
  request: new Request('https://portfolio.example/api/rag/' + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  }),
  clientAddress: `203.0.113.${++visitor}`,
} as APIContext)

test('a slow service ends in a 503 that names the timeout', async () => {
  spyOn(AbortSignal, 'timeout').mockReturnValue(AbortSignal.abort())
  spyOn(globalThis, 'fetch').mockRejectedValue(new DOMException('late', 'TimeoutError'))
  const response = await call('chat', { message: 'Hi' })
  expect(response.status).toBe(503)
  expect((await response.json()).error.code).toBe('CHAT_TIMEOUT')
})

test('only contract fields are forwarded, with a deadline and without redirects', async () => {
  const upstream = spyOn(globalThis, 'fetch').mockImplementation((async () => Response.json({ message: 'Hi' })) as unknown as typeof fetch)
  expect((await call('chat', { message: ' Hi ', token: 'x' })).status).toBe(200)
  const init = upstream.mock.calls[0][1]
  expect(JSON.parse(String(init?.body))).toEqual({ message: 'Hi' })
  expect(init?.redirect).toBe('manual')
  expect(init?.signal).toBeInstanceOf(AbortSignal)
})
