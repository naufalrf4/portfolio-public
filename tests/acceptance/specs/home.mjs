import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { MOCK_ABOUT, MOCK_ACHIEVEMENTS, MOCK_BLOGS, MOCK_PROJECTS } from '../../../src/lib/mock-data.ts'

const app = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const ok = (data) => ({ status: 200, body: { success: true, data } })
const withAbout = (patch) => ({ '/about': () => ok({ ...structuredClone(MOCK_ABOUT), ...patch }) })
const withBlogs = (blogs) => ({ '/blogs': () => ok({ blogs, meta: { total: blogs.length } }) })
const html = async (get, path) => { const response = await get(path); return { status: response.status, text: await response.text() } }
const schemas = (text) => [...text.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((match) => JSON.parse(match[1]))
const job = (title, startDate, endDate, type = 'Work') => ({ type, title, organization: 'Example Co', location: null, startDate, endDate, description: 'Work.', logoUrl: null, skills: [] })
const skill = (name, category) => ({ name, category, level: 80 })
const fullToolkit = [
  ...['Next.js', 'React', 'JavaScript', 'TypeScript', 'Tailwind CSS', 'TanStack', 'Vue.js'].map((name) => skill(name, 'Frontend')),
  skill('ESP32', 'IoT & Hardware'), ...['PostgreSQL', 'MySQL', 'Supabase', 'Drizzle', 'Prisma', 'VectorDB'].map((name) => skill(name, 'Database')),
  skill('Docker', 'DevOps & Cloud'), skill('n8n', 'Agentic AI'), skill('Figma', 'Tools & Design'), skill('Bahasa', 'Languages spoken'),
]

// Splits the real page at each section or dialog so a notice can be tied to its heading.
async function sections(get) {
  const { status, text } = await html(get, '/')
  assert.equal(status, 200)
  return (id) => text.split(/(?=<(?:section|dialog)\b)/).find((part) => part.slice(0, 400).includes(`"${id}"`)) ?? ''
}

export default {
  async 'quick profile leads with current roles and formats every range alike'({ open, origin, admin }) {
    admin.set(withAbout({ experience: [
      job('Class Manager', '2024-03', '2025-07'), job('Intern', '2024-02-01', '2024-07-31'),
      job('Product Engineer', '2026-09', null), job('Assistant', '2025-08', null), job('Engineering', '2022-08-01', '2026-08-14', 'Education'),
    ] }))
    const page = await open()
    await page.goto(origin)
    await page.click('.quick-trigger')
    assert.deepEqual(await page.$$eval('[data-brief="work"]', (rows) => rows.map((row) => `${row.querySelector('strong').textContent}: ${row.querySelector('span').textContent}`)),
      ['Product Engineer: Sep 2026 → now', 'Assistant: Aug 2025 → now', 'Class Manager: Mar 2024 → Jul 2025'])
    assert.equal(await page.textContent('[data-brief="education"] span'), 'Aug 2022 → Aug 2026')
    assert.ok((await page.$$eval('.chrono-date', (rows) => rows.map((row) => row.textContent))).includes('Sep 2026 → now'))
  },
  async 'free-text CMS dates are shown as written on every page'({ get, admin }) {
    admin.set({
      ...withAbout({ experience: [job('Lead', '2024 - Present', null), job('Staff', '2023-01', 'Until further notice')] }),
      ...withBlogs([{ ...MOCK_BLOGS[0], publishedAt: 'Spring issue' }]),
      '/projects': (_, { path }) => path === '/projects' ? undefined : ok({ ...MOCK_PROJECTS[0], projectDate: '2023 - 2024' }),
    })
    for (const [path, expected] of [['/', '2024 - Present'], ['/', 'Until further notice'], ['/about', '2024 - Present'], ['/projects/realtime-presence', '2023 - 2024'], ['/publications', 'Spring issue'], ['/publications/blog-1', 'Spring issue']]) {
      const { status, text } = await html(get, path)
      assert.equal(status, 200, path)
      assert.ok(text.includes(expected) && text.trimEnd().endsWith('</html>'), `${path} should show "${expected}"`)
    }
  },
  async 'empty feeds leave a message under every heading and keep the numbering'({ open, origin, admin }) {
    admin.set({
      ...withAbout({ roles: [], shortBio: null, bio: '', tagline: null, location: null, availabilityStatus: null, skills: [], experience: [] }), ...withBlogs([]),
      '/projects': () => ok({ projects: [], meta: { total: 0, featured: 0 } }), '/guestbook': () => ok({ entries: [] }), '/achievements': () => ok({ achievements: [], meta: { total: 0 } }),
    })
    const page = await open()
    await page.goto(origin)
    for (const id of ['toolkit', 'journey', 'work', 'publications', 'guestbook']) assert.equal(await page.locator(`#${id} .unavailable`).count(), 1, id)
    assert.deepEqual(await page.$$eval('main .section-signal b', (nodes) => nodes.map((node) => node.textContent)), ['01', '02', '03', '04', '05', '06'])
    const hero = await page.innerText('.reception')
    assert.doesNotMatch(hero, /Open to good problems|Available|Depok|Engineer|Developer/)
    await page.click('.quick-trigger')
    assert.deepEqual(await page.$$eval('#quick-file h3', (nodes) => nodes.length), 0)
    assert.equal(await page.locator('#quick-file .unavailable').isVisible(), true)
    assert.deepEqual(page.errors, [])
  },
  async 'a failed feed gets its own retry notice and no invented facts'({ get, admin }) {
    const failed = /couldn.t load[\s\S]*Try again/, down = { status: 500 }
    admin.set({ '/about': down, '/projects': down, '/blogs': down, '/guestbook': down })
    const home = await sections(get)
    for (const id of ['intro-title', 'quick-file', 'toolkit', 'journey', 'work', 'publications', 'visitors-heading']) assert.match(home(id), failed, id)
    assert.doesNotMatch(home('intro-title'), /role-tape|intro-bio|intro-meta/)
    admin.set({ '/projects': down })
    const partial = await sections(get)
    assert.match(partial('work'), failed)
    for (const id of ['intro-title', 'toolkit', 'journey', 'publications']) assert.doesNotMatch(partial(id), failed, id)
  },
  async 'availability and publication labels come from the CMS only'({ get, admin }) {
    for (const [status, label] of [['available', 'Available for work'], ['busy', 'Busy right now'], ['unavailable', 'Not available for work']]) {
      admin.set(withAbout({ availabilityStatus: status }))
      assert.ok((await html(get, '/')).text.includes(label), status)
    }
    admin.set(withBlogs([{ ...MOCK_BLOGS[0], category: null, source: 'Medium' }, { ...MOCK_BLOGS[1], category: null, source: '' }]))
    const { text } = await html(get, '/')
    assert.ok(text.includes('01 · Medium') && !/0[12] · Engineering/.test(text))
    assert.match(text, /<span class="mono">02<\/span>/)
  },
  async 'every skill group gets a tab, fits the bench and describes what it lists'({ open, origin, admin }) {
    admin.set(withAbout({ skills: fullToolkit }))
    for (const width of [320, 390, 1280]) {
      const page = await open({ viewport: { width, height: 800 } })
      await page.goto(origin)
      const tabs = page.locator('.bench-tabs [role="tab"]')
      assert.deepEqual(await tabs.allTextContents(), ['Software', 'Hardware & IoT', 'Infrastructure', 'AI & automation', 'Tools & design', 'More skills'])
      assert.equal(await page.evaluate(() => {
        const bench = document.querySelector('.bench-tabs').getBoundingClientRect()
        return [...document.querySelectorAll('.bench-tabs button')].every((tab) => { const box = tab.getBoundingClientRect(); return box.left >= bench.left && box.right <= bench.right && tab.scrollWidth <= tab.clientWidth }) && document.documentElement.scrollWidth <= innerWidth
      }), true, `tabs fit at ${width}`)
      await tabs.nth(2).click()
      const panel = await page.innerText('.bench-device:not([hidden])')
      assert.match(panel, /Docker/)
      assert.match(panel, /and 1 more/)
      assert.deepEqual(await page.$$eval('[role="tab"][aria-pressed], .bench-panels[aria-live]', (nodes) => nodes.length), 0)
    }
  },
  async 'a toolkit link opens its own panel on About'({ open, origin, admin }) {
    admin.set(withAbout({ skills: fullToolkit }))
    const page = await open()
    await page.goto(origin)
    await page.locator('.bench-tabs [role="tab"]').nth(2).click()
    await page.click('.bench-device:not([hidden]) .tool-link')
    await page.waitForURL('**/about#NetworkRelay')
    await page.waitForFunction(() => document.querySelector('#NetworkRelay')?.open && document.querySelector('#tool-inspection figcaption')?.textContent.includes('Infrastructure'), null, { timeout: 4000 })
    const direct = await open()
    await direct.goto(`${origin}/about#ReadingChip`)
    await direct.waitForFunction(() => {
      const panel = document.querySelector('#ReadingChip'), { top } = panel.getBoundingClientRect()
      return panel.open && top >= 0 && top < innerHeight
    }, null, { timeout: 4000 })
  },
  async 'journey tabs on About work with the arrow keys'({ open, origin, admin }) {
    admin.set(withAbout({ experience: [job('Engineer', '2025-08', null), job('Degree', '2022-08', '2026-08', 'Education')] }))
    const page = await open()
    await page.goto(`${origin}/about`)
    await page.focus('#journey-work-tab')
    await page.keyboard.press('ArrowRight')
    assert.equal(await page.getAttribute('#journey-education-tab', 'aria-selected'), 'true')
    assert.equal(await page.evaluate(() => document.activeElement.id), 'journey-education-tab')
    assert.deepEqual(await page.$$eval('[data-records] > li:not([hidden]) strong', (nodes) => nodes.map((node) => node.textContent)), ['Degree'])
  },
  async 'the next-role button needs more than one role'({ get, admin }) {
    admin.set(withAbout({ roles: ['Engineer'] }))
    assert.doesNotMatch((await html(get, '/')).text, /data-advance/)
    admin.set()
    assert.match((await html(get, '/')).text, /data-advance/)
  },
  async 'achievements with the same order show the newest first'({ open, origin, admin }) {
    admin.set({ '/achievements': () => ok({ achievements: ['2023', '2026', '2024'].map((monthYear, index) => ({ ...MOCK_ACHIEVEMENTS[0], id: `a${index}`, name: `Award ${monthYear}`, monthYear, order: 0 })), meta: { total: 3 } }) })
    const page = await open()
    await page.goto(origin)
    assert.deepEqual(await page.$$eval('[data-brief="achievement"] strong', (nodes) => nodes.map((node) => node.textContent)), ['Award 2026', 'Award 2024', 'Award 2023'])
    await page.goto(`${origin}/about`)
    assert.equal(await page.textContent('[data-award-copy] h3'), 'Award 2026')
  },
  async 'a publication on a retired host opens its own record instead'({ open, origin, get, admin }) {
    admin.set(withBlogs([{ ...MOCK_BLOGS[0], url: 'http://repository.ipb.ac.id/handle/123456789/179283' }, MOCK_BLOGS[1]]))
    const page = await open()
    await page.goto(origin)
    assert.deepEqual(await page.$$eval('.paper-card', (nodes) => nodes.map((node) => [node.getAttribute('href'), node.target])), [['/publications/blog-1', ''], [MOCK_BLOGS[1].url, '_blank']])
    for (const path of ['/', '/publications', '/publications/blog-1']) assert.doesNotMatch((await html(get, path)).text, /repository\.ipb\.ac\.id/, path)
    assert.match((await html(get, '/publications/blog-1')).text, /no longer online/)
  },
  async 'CMS text and links cannot run script'({ open, origin, get, admin }) {
    const attack = '</script><script>window.__pwned=1</script>'
    const link = 'javascript:window.__pwned=1'
    const project = { ...MOCK_PROJECTS[0], title: attack, summary: attack, liveUrl: link, repoUrl: link }
    admin.set({
      ...withAbout({ shortBio: attack, resumeUrl: link }), ...withBlogs([{ ...MOCK_BLOGS[0], title: attack, url: link }]),
      '/achievements': () => ok({ achievements: [{ ...MOCK_ACHIEVEMENTS[0], externalUrl: link }], meta: { total: 1 } }),
      '/projects': (_, { path }) => path === '/projects' ? ok({ projects: [project], meta: { total: 1, featured: 1 } }) : ok(project),
    })
    const page = await open()
    for (const path of ['/', '/about', '/contact', '/projects', '/projects/realtime-presence', '/publications', '/publications/blog-1']) {
      await page.goto(origin + path)
      assert.equal(await page.evaluate(() => window.__pwned), undefined, path)
    }
    for (const path of ['/', '/about', '/projects/realtime-presence', '/publications', '/publications/blog-1']) assert.doesNotMatch((await html(get, path)).text, /href="javascript:/, path)
  },
  async 'structured data matches each page and resolves its references'({ get }) {
    for (const [path, type] of [['/', null], ['/projects', 'CollectionPage'], ['/projects/realtime-presence', 'CreativeWork'], ['/publications', 'CollectionPage'], ['/publications/blog-1', 'BreadcrumbList']]) {
      const { text } = await html(get, path)
      const blocks = schemas(text)
      assert.deepEqual(blocks[0]['@graph'].map((item) => item['@type']), ['Person', 'WebSite'], path)
      if (type) assert.ok(blocks.some((block) => block['@type'] === type), `${path} ${type}`)
      const ids = new Set(blocks[0]['@graph'].map((item) => item['@id']))
      for (const reference of text.matchAll(/\{"@id":"([^"]+)"\}/g)) assert.ok(ids.has(reference[1]), `${path} ${reference[1]}`)
    }
    assert.equal(schemas((await html(get, '/projects/not-here')).text).length, 1)
    assert.doesNotMatch(await (await get('/llms.txt')).text(), /naufalrf\.net\/services|emits Service|repository\.ipb/)
  },
  async 'search engines get full titles, every record and permanent redirects'({ origin, get, admin }) {
    const head = async (path) => { const { text } = await html(get, path); return { title: text.match(/<title>(.*?)<\/title>/)[1], description: text.match(/name="description" content="(.*?)"/)[1], image: text.match(/og:image" content="(.*?)"/)[1] } }
    assert.equal((await head('/')).title, 'Naufal Rizqullah Firdaus · Full-Stack &amp; IoT Engineer')
    for (const path of ['/', '/about', '/projects', '/publications', '/contact', '/guestbook', '/chat', '/cv']) {
      const { title, description } = await head(path)
      assert.ok(title.length >= 15, `${path}: ${title}`)
      assert.ok(description.length >= 40 && description.length <= 165, `${path}: ${description}`)
    }
    const map = await (await get('/sitemap.xml')).text()
    for (const path of [...MOCK_PROJECTS.map((item) => `/projects/${item.slug}`), ...MOCK_BLOGS.map((item) => `/publications/${item.id}`)]) assert.ok(map.includes(`<loc>${origin}${path}</loc>`), path)
    for (const [from, to, status] of [['/blogs', '/publications', 301], ['/blog/', '/publications', 301], ['/about/', '/about', 301], ['/services', '/about#services', 301], ['/resume', '/cv', 301], ['/portfolio', '/projects', 301], ['/about?utm_source=x', '/about', 302]]) {
      const response = await get(from)
      assert.deepEqual([response.status, response.headers.get('location')], [status, to], from)
    }
    const project = { ...MOCK_PROJECTS[0], imageUrl: null, images: [{ id: 'a', url: '/media/monevhub.webp', order: 0, alt: 'Cover', caption: null }] }
    admin.set({ '/projects': () => ok(project) })
    assert.equal((await head('/projects/realtime-presence')).image, `${origin}/media/share/monevhub.jpg`)
  },
  async 'share card, icons and cache headers are served'({ get }) {
    const { text } = await html(get, '/')
    assert.match(text, /twitter:card" content="summary_large_image"/)
    assert.match(text, /og:image" content="[^"]+\/assets\/share\/naufal\.jpg"/)
    assert.match(text, /og:image:width" content="1200"/)
    for (const path of ['/favicon.ico', '/apple-touch-icon.png', '/assets/profile/portrait.webp', '/assets/share/naufal.jpg', '/media/share/monevhub.jpg']) assert.equal((await get(path)).status, 200, path)
    const asset = readdirSync(resolve(app, '.acceptance', 'dist', '_astro'))[0]
    assert.match((await get(`/_astro/${asset}`)).headers.get('cache-control'), /max-age=31536000, immutable/)
  },
  async 'phone work cards keep the whole label and readable text'({ open, origin, admin }) {
    admin.set({ '/projects': () => ok({ projects: MOCK_PROJECTS.map((project) => ({ ...project, category: 'Web Development' })), meta: { total: 3, featured: 3 } }) })
    for (const width of [320, 390]) {
      const page = await open({ viewport: { width, height: 800 } })
      await page.goto(origin)
      const cards = await page.$$eval('.show-project:not(:first-child)', (nodes) => nodes.map((node) => {
        const label = node.querySelector('.print-label'), text = label.querySelector('span:last-child').getBoundingClientRect(), box = label.getBoundingClientRect()
        return { fits: text.right <= box.right && text.height < 30, text: node.querySelector('.show-caption > div').getBoundingClientRect().width / node.clientWidth }
      }))
      assert.ok(cards.length === 2 && cards.every((card) => card.fits && card.text > 0.5), `${width}: ${JSON.stringify(cards)}`)
    }
  },
}
