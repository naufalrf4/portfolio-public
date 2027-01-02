import assert from 'node:assert/strict'

const pages = ['/', '/about', '/projects', '/projects/realtime-presence', '/publications', '/publications/blog-1', '/contact', '/guestbook', '/chat', '/cv', '/missing']
const down = { status: 500, body: { success: false, error: { message: 'down' } } }
const payload = (data) => ({ body: { success: true, data } })
const timed = async (run) => { const start = Date.now(); const value = await run(); return { value, ms: Date.now() - start } }
const noticeText = 'This part of the archive couldn’t load.'

/** A page is whole when it has markup to the end and no render error inside. */
async function html(get, path, status) {
  const response = await get(path)
  const body = await response.text()
  assert.equal(response.status, status, `${path} status`)
  assert.match(response.headers.get('content-type') ?? '', /^text\/html/, path)
  assert.ok(body.trimEnd().endsWith('</html>') && !body.includes('Internal server error'), `${path} is cut off: ${body.slice(-120)}`)
  return { body, headers: response.headers }
}

export default {
  async 'home renders when any single feed fails'({ get, admin }) {
    for (const feed of ['/about', '/projects', '/blogs', '/guestbook', '/achievements']) {
      admin.set({ [feed]: down })
      const { body, headers } = await html(get, '/', 200)
      assert.equal(headers.get('cache-control'), 'no-store', feed)
      assert.ok(body.includes('id="intro-title"'), feed)
      if (feed !== '/projects') assert.ok(body.includes('Realtime Presence Platform'), feed)
      if (feed === '/guestbook') assert.ok(body.includes(noticeText))
    }
  },
  async 'a hanging feed does not hold the home page'({ get, admin }) {
    for (const feed of ['/guestbook', '/about']) {
      admin.set({ [feed]: { delay: 9000 } })
      const { ms } = await timed(() => html(get, '/', 200))
      assert.ok(ms < 3500, `${feed}: ${ms} ms`)
    }
  },
  async 'about and guestbook survive without their optional feed'({ open, origin, get, admin }) {
    admin.set({ '/achievements': down })
    assert.ok((await html(get, '/about', 200)).body.includes('id="about-title"'))
    admin.set({ '/guestbook': down })
    const page = await open()
    assert.equal((await page.goto(`${origin}/guestbook`)).status(), 200)
    assert.ok(await page.locator('#compose h2').isVisible())
    assert.equal(await page.locator('#posts .unavailable p').textContent(), noticeText)
  },
  async 'unusable payloads never break a page'({ get, admin }) {
    const broken = [
      { body: { success: false, error: { message: 'no' } } }, payload(null), payload({}), payload([]), payload('text'), { body: null }, { raw: '<html>proxy</html>' },
    ]
    for (const rule of broken) {
      admin.set({ '*': rule })
      for (const path of pages) await html(get, path, ['/contact', '/guestbook', '/chat', '/cv'].includes(path) ? 200 : path === '/missing' ? 404 : 503)
    }
  },
  async 'bad rows are dropped and missing nested values are tolerated'({ get, admin }) {
    const change = (edit) => (result) => { edit(result.body.data); return result }
    admin.set({
      '/about': change((data) => Object.assign(data, {
        roles: null, skills: [null, { name: 4 }], socialLinks: null, bio: null,
        experience: [null, { title: 'Undated' }, { type: 'work', title: 'Sparse role', organization: 'Lab', startDate: '2024-01', skills: null }],
      })),
      '/projects': change((data) => {
        for (const item of data.projects ?? [data]) Object.assign(item, { techStack: null, images: [null, {}], imageUrl: 7, summary: null })
        data.projects?.push(null, { title: 'No slug' })
      }),
      '/blogs': change((data) => { Object.assign(data.blogs[0], { publishedAt: 'soon', description: 9, imageUrl: {} }); data.blogs.push(null, { id: 'x', title: 'No link' }) }),
      '/achievements': change((data) => { data.achievements[0].photos = null; data.achievements.push(null) }),
      '/guestbook': change((data) => { data.entries[0].user = null; data.entries.push(null, { id: 'bad', message: 4, createdAt: 'x' }) }),
    })
    for (const path of pages) await html(get, path, path === '/missing' ? 404 : 200)
    assert.ok((await html(get, '/about', 200)).body.includes('Sparse role'))
    const feed = await get('/rss.xml')
    assert.equal(feed.status, 200)
    assert.ok((await feed.text()).includes('Building a Realtime Presence Layer'))
  },
  async 'outage page explains itself and links onward without scripts or Admin'({ open, origin, get, admin }) {
    admin.set({ '*': { drop: true } })
    for (const path of ['/', '/about', '/projects', '/publications']) {
      const { headers } = await html(get, path, 503)
      assert.equal(headers.get('retry-after'), '30')
      assert.equal(headers.get('cache-control'), 'no-store')
    }
    admin.requests.length = 0
    const page = await open({ javaScriptEnabled: false })
    await page.goto(`${origin}/projects`)
    // The early footer request is the only one. The outage page adds none.
    assert.ok(admin.requests.filter((item) => item.path === '/about').length <= 1)
    assert.ok(await page.locator('h1').isVisible())
    assert.equal(await page.locator('meta[name=robots]').getAttribute('content'), 'noindex, follow')
    assert.equal(await page.locator('.recovery .btn').getAttribute('href'), '/projects')
    admin.set()
    await page.locator('.recovery .btn').click({ timeout: 3000 })
    await page.waitForSelector('#results')
    admin.set({ '*': { drop: true } })
    await page.goto(`${origin}/projects`)
    await page.locator('#masthead a[href="/contact"]').click({ timeout: 3000 })
    await page.waitForURL('**/contact')
  },
  async 'in-site navigation to a failing page requests it once'({ open, origin, admin }) {
    const page = await open()
    await page.goto(`${origin}/contact`)
    await page.waitForTimeout(1200)
    admin.set({ '/projects': down })
    const requests = []
    page.on('request', (request) => { if (new URL(request.url()).pathname === '/projects') requests.push(request.resourceType()) })
    await page.click('#masthead a[href="/projects"]')
    await page.waitForSelector('.recovery')
    await page.waitForTimeout(1500)
    assert.deepEqual(requests, ['fetch'])
    assert.equal(admin.requests.filter((item) => item.path === '/projects').length, 1)
    assert.deepEqual(page.errors, [])
    admin.set()
    await page.click('.recovery .btn')
    await page.waitForSelector('#results')
  },
  async 'error page shows no internals and needs no Admin'({ get, admin }) {
    admin.set({ '*': { drop: true } })
    const { body, headers } = await html(get, '/500', 500)
    assert.equal(headers.get('cache-control'), 'no-store')
    assert.ok(body.includes('Something went wrong') && !/\bat .+:\d+:\d+/.test(body))
    assert.equal(admin.requests.length, 0)
  },
  async 'an evenly slow Admin still gets a home page with the profile'({ get, admin }) {
    admin.set({ '*': { delay: 2600 } })
    const { body } = await html(get, '/', 200)
    assert.ok(body.includes('couldn’t load') && body.trimEnd().endsWith('</html>'))
  },
  async 'each page asks for the profile once and never waits twice'({ get, admin }) {
    for (const path of ['/', '/about', '/contact', '/projects', '/publications', '/guestbook', '/chat']) {
      admin.set()
      await html(get, path, 200)
      assert.equal(admin.requests.filter((item) => item.path === '/about').length, 1, path)
    }
    admin.set({ '/about': { delay: 9000 } })
    for (const path of ['/contact', '/projects', '/chat']) {
      // The better of two runs: a busy machine can delay one, a second wait delays both.
      const runs = [await timed(() => html(get, path, 200)), await timed(() => html(get, path, 200))]
      const ms = Math.min(...runs.map((run) => run.ms))
      assert.ok(ms < 2800, `${path}: ${ms} ms`)
    }
  },
  async 'outage profile keeps the published contact links'({ get, admin }) {
    admin.set({ '/about': down })
    const { body } = await html(get, '/contact', 200)
    const links = [...body.matchAll(/href="((?:https:\/\/(?:github|linkedin|instagram|twitter)\.com|mailto:)[^"]*)"/g)].map((match) => match[1])
    assert.deepEqual([...new Set(links)].sort(), ['https://github.com/naufalrf4', 'https://instagram.com/naufalrzqf', 'https://linkedin.com/in/naufalrf', 'mailto:contact@naufalrf.net'])
  },
  async 'every publication is listed and opens'({ get, admin }) {
    const blogs = Array.from({ length: 14 }, (_, index) => ({ id: `note-${index}`, title: `Note ${index}`, url: 'https://example.org/', source: 'blog', description: null, imageUrl: null, category: null, publishedAt: '2026-01-01' }))
    // Same rule as Admin: six rows by default, 50 at most.
    admin.set({ '/blogs': (_, request) => payload({ blogs: blogs.slice(0, Math.min(Number(new URLSearchParams(request.search).get('limit')) || 6, 50)) }) })
    assert.ok((await html(get, '/publications', 200)).body.includes('Note 13'))
    assert.ok((await html(get, '/publications/note-13', 200)).body.includes('Note 13'))
    assert.ok((await (await get('/rss.xml')).text()).includes('Note 13'))
  },
  async 'feeds and markdown never present a failure as content'({ get, admin }) {
    const markdown = { headers: { Accept: 'text/markdown' } }
    admin.set({ '*': { delay: 9000 } })
    const [feed, map, projects, contact] = await Promise.all([
      timed(() => get('/rss.xml')), timed(() => get('/sitemap.xml')), timed(() => get('/projects', markdown)), timed(() => get('/contact', markdown)),
    ])
    assert.equal(feed.value.status, 503)
    assert.equal(map.value.status, 200)
    assert.equal(projects.value.status, 503)
    assert.equal(contact.value.status, 200)
    for (const { value, ms } of [feed, map, projects, contact]) {
      assert.equal(value.headers.get('cache-control'), 'no-store', value.url)
      assert.ok(ms < 7000, `${value.url}: ${ms} ms`)
    }
    assert.ok((await contact.value.text()).includes('contact@naufalrf.net'))

    admin.set({ '/projects': down })
    const home = await get('/', markdown)
    assert.equal(home.headers.get('cache-control'), 'no-store')
    assert.ok((await home.text()).includes('Featured projects could not be loaded'))
    admin.set()
    const healthy = await get('/', markdown)
    assert.match(healthy.headers.get('cache-control'), /max-age=600/)
    assert.match(healthy.headers.get('vary'), /Accept/)
  },
  async 'forwarded headers cannot satisfy the origin check'({ get, origin, admin }) {
    const post = (headers) => get('/api/contact', { method: 'POST', body: '{}', headers: { 'Content-Type': 'application/json', ...headers } })
    const forged = await post({ Origin: 'https://naufalrf.net', 'X-Forwarded-Host': 'naufalrf.net', 'X-Forwarded-Proto': 'https' })
    assert.equal(forged.status, 403)
    assert.equal(admin.requests.length, 0)
    assert.notEqual((await post({ Origin: origin })).status, 403)
  },
}
