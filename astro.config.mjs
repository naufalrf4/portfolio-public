import { defineConfig } from 'astro/config'
import cloudflare from '@astrojs/cloudflare'
import node from '@astrojs/node'

export default defineConfig({
  output: 'server',
  adapter: process.env.CF_PAGES === '1'
    ? cloudflare({ imageService: 'compile' })
    : node({ mode: 'standalone' }),
  site: process.env.SITE_URL || 'https://naufalrf.net',
  // The sole cross-origin form POST is the fixed Admin callback. Middleware checks every write.
  security: { checkOrigin: false },
  server: { port: 3000 },
})
