import { expect, test } from 'bun:test'
import type { IncomingMessage } from 'node:http'
import { NodeApp } from 'astro/app/node'
import astroConfig from '../../../astro.config.mjs'
import { allowWrites } from './config'

test('local pages write only to a local Admin, including the Compose service', () => {
  const local = new URL('http://localhost:3000')
  expect(allowWrites(local, 'http://localhost:3001')).toBe(true)
  expect(allowWrites(local, 'http://admin:3001')).toBe(true)
  expect(allowWrites(local, 'https://admin.naufalrf.net')).toBe(false)
  expect(allowWrites(new URL('https://naufalrf.net'), 'https://admin.naufalrf.net')).toBe(true)
})

test('the Node fallback trusts the site host behind its proxy and no other', () => {
  const site = new URL(astroConfig.site!)
  const origin = (host: string) => {
    const headers = { host, 'x-forwarded-host': host, 'x-forwarded-proto': site.protocol.slice(0, -1) }
    const request = { url: '/api/contact', method: 'GET', headers, socket: {} } as unknown as IncomingMessage
    return new URL(NodeApp.createRequest(request, { allowedDomains: astroConfig.security?.allowedDomains }).url).origin
  }
  expect(origin(site.host)).toBe(site.origin)
  expect(new URL(origin('evil.example')).hostname).toBe('localhost')
})
