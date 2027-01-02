import assert from 'node:assert/strict'

export const parallel = true
export const routes = ['/', '/about', '/projects', '/publications', '/contact', '/guestbook', '/chat', '/cv']

export async function scrollThrough(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((done) => setTimeout(done, 60)) }
  })
}
const hidden = (page) => page.evaluate(() => [...document.querySelectorAll('[data-reveal]')]
  .filter((node) => Number(getComputedStyle(node).opacity) < 0.05).map((node) => node.id || node.className))

const tests = {
  async 'hero is visible shortly after load without scrolling'({ open, origin }) {
    const page = await open()
    await page.goto(origin)
    await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('.reception')).opacity) > 0.9, null, { timeout: 3000 })
    await page.waitForSelector('.initial-read', { state: 'detached', timeout: 4000 })
  },
  async 'server routes reach Admin from workerd'({ get }) {
    for (const path of ['/api/bookings/available?days=14', '/api/guestbook']) assert.equal((await get(path)).status, 200, path)
  },
  async 'assistant opens before and after in-site navigation'({ open, origin }) {
    const page = await open()
    await page.goto(origin)
    for (const path of ['/projects', '/contact']) {
      await page.waitForTimeout(1500)
      await page.click(`#masthead a[href="${path}"]`)
      await page.waitForURL(`**${path}`)
      await page.waitForTimeout(1800)
      await page.click('#ask')
      assert.equal(await page.evaluate(() => document.querySelector('#assistant').open), true, path)
      await page.click('[data-close-assistant]')
    }
    assert.deepEqual(page.errors, [])
  },
  async 'journey labels stay readable on a phone'({ open, origin }) {
    const page = await open({ viewport: { width: 390, height: 844 } })
    await page.goto(origin)
    const widths = await page.$$eval('.chrono-label', (nodes) => nodes.map((node) => node.getBoundingClientRect().width))
    assert.ok(widths.length && Math.min(...widths) > 150, `label widths: ${widths}`)
  },
}
for (const route of routes) tests[`${route} reveals every section without script errors`] = async ({ open, origin }) => {
  const page = await open()
  assert.equal((await page.goto(origin + route)).status(), 200)
  await scrollThrough(page)
  // Reveals fade in, so poll instead of guessing how long a busy machine needs.
  const deadline = Date.now() + 5000
  while ((await hidden(page)).length && Date.now() < deadline) await page.waitForTimeout(100)
  assert.deepEqual(await hidden(page), [])
  assert.deepEqual(page.errors, [])
}
export default tests
