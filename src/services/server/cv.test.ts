import { afterEach, expect, test } from 'bun:test'
import { GET } from '@/pages/api/cv'

const original = globalThis.fetch
afterEach(() => { globalThis.fetch = original })

function upstream(file: () => Response) {
  globalThis.fetch = (async (input: string | URL | Request) => String(input).includes('/public/about')
    ? Response.json({ success: true, data: { fullName: 'Test', resumeUrl: 'https://media.naufalrf.net/resumes/cv.pdf' } })
    : file()) as typeof fetch
}
const read = (query = '') => GET({
  request: new Request(`https://example.org/api/cv${query}`), clientAddress: '192.0.2.1',
} as Parameters<typeof GET>[0]) as Promise<Response>

test('a stored PDF is streamed back with a download name', async () => {
  upstream(() => new Response('%PDF-1.4 body'))
  const response = await read('?download=1')
  expect(response.status).toBe(200)
  expect(response.headers.get('content-type')).toBe('application/pdf')
  expect(response.headers.get('content-disposition')).toStartWith('attachment')
  expect(await response.text()).toBe('%PDF-1.4 body')
})

test('redirects and files that are not PDFs are refused', async () => {
  upstream(() => new Response(null, { status: 302, headers: { Location: 'https://example.net/' } }))
  expect((await read()).status).toBe(503)
  upstream(() => new Response('<html></html>'))
  expect((await read()).status).toBe(503)
})
