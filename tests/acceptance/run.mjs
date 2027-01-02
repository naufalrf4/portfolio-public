// Acceptance gate: real Cloudflare build in workerd, stub Admin, real Chrome.
// Usage: node tests/acceptance/run.mjs [--no-build] [--build-only] [--shard=1/2] [--only=title-part] [--repeat=3] [spec-name ...]
// all.sh builds once, then runs every spec file in its own instance.
import { spawn } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { startAdmin } from './admin.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const app = resolve(here, '../..')
const port = Number(process.env.GATE_PORT || 4310)
const origin = `http://127.0.0.1:${port}`
const adminOrigin = `http://127.0.0.1:${port + 1}`
const out = join(app, '.acceptance', 'dist')
const args = process.argv.slice(2)
const wanted = args.filter((item) => !item.startsWith('--'))
const [shard, shards] = (args.find((item) => item.startsWith('--shard='))?.slice(8) ?? '1/1').split('/').map(Number)
const only = args.find((item) => item.startsWith('--only='))?.slice(7) ?? ''
const repeat = Number(args.find((item) => item.startsWith('--repeat='))?.slice(9) ?? 1)
const env = {
  ...process.env, CF_PAGES: '1', WRANGLER_SEND_METRICS: 'false', CI: '1',
  ADMIN_API_URL: adminOrigin, ADMIN_PUBLIC_URL: adminOrigin, SITE_URL: origin, PUBLIC_SITE_URL: origin,
  // Cloudflare's published always-pass test key; specs fake the script itself.
  PUBLIC_TURNSTILE_SITE_KEY: '1x00000000000000000000AA', PUBLIC_MOCK_DATA: 'false',
}

function loadPlaywright() {
  for (const base of [app, resolve(app, '../..')]) {
    try { return createRequire(join(base, 'package.json'))('playwright') } catch { /* try the parent workspace */ }
  }
  throw new Error('Playwright is missing. Run `bun install` in the parent repository.')
}

const run = (command, params) => new Promise((done, fail) => {
  const child = spawn(command, params, { cwd: app, env, stdio: ['ignore', 'pipe', 'pipe'] })
  let log = ''
  child.stdout.on('data', (data) => { log += data }); child.stderr.on('data', (data) => { log += data })
  child.on('close', (code) => code === 0 ? done(log) : fail(new Error(`${command} failed\n${log.slice(-3000)}`)))
})

if (!args.includes('--no-build')) await run('bunx', ['astro', 'build', '--outDir', out])
if (args.includes('--build-only')) process.exit(0)

const admin = await startAdmin(port + 1)
let serverLog = ''
const bindings = ['ADMIN_API_URL', 'ADMIN_PUBLIC_URL', 'SITE_URL', 'PUBLIC_SITE_URL', 'PUBLIC_TURNSTILE_SITE_KEY', 'PUBLIC_MOCK_DATA']
  .flatMap((name) => ['--binding', `${name}=${env[name]}`])
const server = spawn('bunx', ['wrangler', 'pages', 'dev', out, '--ip', '127.0.0.1', '--port', String(port), '--inspector-port', String(port + 2),
  '--persist-to', join(app, '.acceptance', `state-${port}`), ...bindings],
  { cwd: app, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] })
server.stdout.on('data', (data) => { serverLog += data }); server.stderr.on('data', (data) => { serverLog += data })
const stop = async () => { try { process.kill(-server.pid, 'SIGTERM') } catch { /* already stopped */ } await admin.close() }

for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => void stop().finally(() => process.exit(1)))

let failed = 0
let browser
try {
  const deadline = Date.now() + 40_000
  while (true) {
    try { if ((await fetch(`${origin}/robots.txt`, { signal: AbortSignal.timeout(2000) })).ok) break } catch { /* still starting */ }
    if (Date.now() > deadline || /Build failed|failed to start/.test(serverLog)) throw new Error(`Preview server did not start\n${serverLog.slice(-3000)}`)
    await new Promise((done) => setTimeout(done, 250))
  }
  const chrome = ['/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find(existsSync)
  browser = await loadPlaywright().chromium.launch({ executablePath: process.env.CHROME_PATH || chrome, timeout: 20_000 })
  const names = readdirSync(join(here, 'specs')).filter((name) => name.endsWith('.mjs')).map((name) => name.slice(0, -4)).sort()
  for (const name of names.filter((item) => !wanted.length || wanted.includes(item))) {
    // Specs that never call admin.set() export `parallel = true`.
    const { default: tests, parallel = false } = await import(`./specs/${name}.mjs`)
    const chosen = Object.entries(tests).filter(([title], index) => index % shards === shard - 1 && title.includes(only))
    const queue = Array.from({ length: repeat }, () => chosen).flat()
    const runTest = async ([title, test], retried = false) => {
      const contexts = []
      // open() gives a page whose uncaught errors are collected in page.errors.
      const open = async (options = {}) => {
        const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...options })
        contexts.push(context)
        const page = await context.newPage()
        page.errors = []
        page.on('pageerror', (error) => page.errors.push(error.message))
        return page
      }
      const started = Date.now()
      let timer
      let again = false
      try {
        const limit = new Promise((_, fail) => { timer = setTimeout(() => fail(new Error('Timed out after 45 s')), 45_000) })
        const get = (path, init) => fetch(origin + path, { redirect: 'manual', ...init })
        await Promise.race([test({ open, origin, admin, get }), limit])
        console.log(`${retried ? 'flaky' : 'pass '} ${name} · ${title} (${Date.now() - started} ms)`)
      } catch (error) {
        again = !retried
        if (retried) failed += 1
        console.log(`${retried ? 'FAIL ' : 'retry'} ${name} · ${title}\n      ${String(error?.message || error).split('\n').slice(0, 12).join('\n      ')}`)
      } finally {
        clearTimeout(timer)
        await Promise.all(contexts.map((context) => context.close()))
        // Requests a closed page already sent must not count against the next test.
        if (!parallel && contexts.length) await new Promise((done) => setTimeout(done, 200))
      }
      // One visible retry: software rendering makes timing uneven. Two failures in a row are real.
      if (again) { if (!parallel) admin.set(); await runTest([title, test], true) }
    }
    admin.set()
    await Promise.all(Array.from({ length: parallel ? 4 : 1 }, async () => {
      while (queue.length) {
        const next = queue.shift()
        if (!parallel) admin.set()
        await runTest(next)
      }
    }))
  }
} finally {
  await browser?.close()
  await stop()
}
console.log(failed ? `\n${failed} failed` : '\nAcceptance gate passed')
process.exit(failed ? 1 : 0)
