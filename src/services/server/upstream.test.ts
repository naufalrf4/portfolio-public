import { afterAll, expect, test } from 'bun:test'
import { fetchUpstream } from './upstream'

const server = Bun.serve({
  port: 0,
  fetch: (request) => new URL(request.url).pathname === '/moved'
    ? new Response(null, { status: 302, headers: { Location: '/ok' } })
    : new Response('ok'),
})
afterAll(() => { void server.stop(true) })

test('upstream reads succeed and redirects are rejected', async () => {
  expect(await (await fetchUpstream(new URL('/ok', server.url))).text()).toBe('ok')
  let failure: unknown
  try { await fetchUpstream(new URL('/moved', server.url)) } catch (error) { failure = error }
  expect(failure).toBeInstanceOf(TypeError)
})

test("server code never uses redirect: 'error', which Cloudflare Workers reject", async () => {
  const offenders: string[] = []
  for (const pattern of ['pages/**/*.ts', 'services/**/*.ts', 'features/contact/proxy.ts']) {
    for await (const file of new Bun.Glob(pattern).scan({ cwd: `${import.meta.dir}/../..`, absolute: true })) {
      if (file.endsWith('.test.ts') || file.endsWith('upstream.ts')) continue
      if (/redirect:\s*['"]error['"]/.test(await Bun.file(file).text())) offenders.push(file)
    }
  }
  expect(offenders).toEqual([])
})
