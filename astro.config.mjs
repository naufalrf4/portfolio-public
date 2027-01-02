import { defineConfig } from 'astro/config'
import cloudflare from '@astrojs/cloudflare'
import node from '@astrojs/node'

const site = process.env.SITE_URL || 'https://naufalrf.net'
const { protocol, hostname, port } = new URL(site)

export default defineConfig({
  output: 'server',
  adapter: process.env.CF_PAGES === '1'
    ? cloudflare({ imageService: 'compile' })
    : node({ mode: 'standalone' }),
  site,
  security: {
    // The sole cross-origin form POST is the fixed Admin callback. Middleware checks every write.
    checkOrigin: false,
    // Without this the Node adapter reports every request as http://localhost, so
    // the middleware origin check rejects all writes. Cloudflare does not read it.
    allowedDomains: [{ protocol: protocol === 'http:' ? 'http' : 'https', hostname, ...(port && { port }) }],
  },
  server: { port: 3000 },
})
