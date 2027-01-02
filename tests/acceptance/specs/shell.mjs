import assert from 'node:assert/strict'

const session = '11111111-1111-4111-8111-111111111111'
const actionId = '22222222-2222-4222-8222-222222222222'
const sleep = (ms) => new Promise((done) => setTimeout(done, ms))
const answer = (extra = {}) => ({
  status: 200,
  body: { sessionId: session, message: 'He builds web and IoT systems.', sources: [], citations: [], suggestedActions: [], metadata: {}, ...extra },
})
const action = (extra = {}) => ({ actionId, tool: 'create_booking', description: 'Create booking for Ana at slot slot-9', missingFields: [], ...extra })
const calls = (admin, path) => admin.requests.filter((item) => item.path === path)

// Chat is limited per visitor address, so every test visits from its own.
let visitor = 0
const visit = (open, options = {}) => open({ extraHTTPHeaders: { 'CF-Connecting-IP': `192.0.2.${++visitor}` }, ...options })
const say = async (page, text) => { await page.fill('#question', text); await page.press('#question', 'Enter') }
const last = (page) => page.locator('.transcript .message.reply:not([data-pending])').last()
const settled = async (page) => { await page.waitForSelector('.transcript [data-pending]', { state: 'detached' }); return last(page).innerText() }
const follow = async (page, path) => {
  await page.click(`#masthead .pocket > a[href="${path}"]`)
  await page.waitForFunction((want) => document.querySelector('#main')?.dataset.view === want, path)
}
const ready = (page) => page.waitForSelector('.initial-read', { state: 'detached' })
const openChat = async (page, origin) => { await page.goto(origin + '/chat'); await ready(page) }

export default {
  async 'assistant shows the AI answer as text with links limited to safe targets'({ open, origin, admin }) {
    admin.set({ '/rag/chat': answer({
      message: '# Work\nSee **MonevHub** and [the list](/projects).\n- <img src=x onerror=alert(1)>\n[bad](javascript:alert)',
      suggestedActions: [
        { type: 'open_page', target: '/blogs', label: 'Read blog posts' },
        { type: 'open_page', target: 'javascript:alert(1)', label: 'Script' },
        { type: 'open_page', target: '/api/cv', label: 'API' },
        { type: 'open_page', target: '/made-up', label: 'Nowhere' },
      ],
      citations: [{ source: 'x', title: 'MonevHub', route: '/projects/monevhub' }, { source: 'y', title: 'Other', route: '//evil.example' }],
    }) })
    const page = await visit(open)
    await page.goto(origin); await ready(page)
    await page.click('#ask')
    await say(page, 'What has he built?')
    const text = await settled(page)
    assert.match(text, /^Work\nSee MonevHub and the list\.\n• <img src=x onerror=alert\(1\)>\nbad/)
    assert.equal(await last(page).locator('img').count(), 0)
    assert.deepEqual(await last(page).locator('a').evaluateAll((nodes) => nodes.map((node) => [node.getAttribute('href'), node.textContent])),
      [['/projects', 'the list'], ['/publications', 'Read blog posts'], ['/projects/monevhub', 'Source: MonevHub']])
    await say(page, 'And then?')
    await settled(page)
    const [first, second] = calls(admin, '/rag/chat').map((item) => JSON.parse(item.body))
    assert.deepEqual(first, { message: 'What has he built?' })
    assert.deepEqual(second, { sessionId: session, message: 'And then?' })
    assert.equal(await page.evaluate((id) => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, location.href]).includes(id), session), false)
    assert.match(await page.locator('.demo-note').innerText(), /written by AI and may be wrong/)
    assert.deepEqual(page.errors, [])
  },
  async 'assistant sends one question at a time and keeps the conversation across pages'({ open, origin, admin }) {
    admin.set({ '/rag/chat': { ...answer(), delay: 3000 } })
    const page = await visit(open)
    await page.goto(origin); await ready(page)
    await page.click('#ask')
    await say(page, 'First')
    await page.waitForSelector('.transcript [data-pending]')
    await say(page, 'Second')
    assert.equal(await page.locator('.compose button').isDisabled(), true)
    await settled(page)
    assert.equal(calls(admin, '/rag/chat').length, 1)
    assert.equal(await page.inputValue('#question'), 'Second')
    await page.click('[data-close-assistant]')
    await follow(page, '/projects')
    await page.waitForTimeout(1400)
    await page.click('#ask')
    assert.match(await page.locator('.transcript').innerText(), /First\s+He builds web and IoT systems\./)
  },
  async 'assistant failures keep the question and give a labelled fixed reply'({ open, origin, admin }) {
    const page = await visit(open)
    await openChat(page, origin)
    const broken = [{ status: 500 }, { status: 502, raw: 'Bad gateway' }, { raw: '<html>' }, { drop: true }, answer({ sessionId: 'nope' }), { status: 200, body: { success: true, data: answer().body } }]
    for (const rule of broken) {
      admin.set({ '/rag/chat': rule })
      await say(page, 'Show me IoT projects')
      assert.match(await settled(page), /The AI can’t answer right now\. This is a fixed reply, not an AI answer\./, JSON.stringify(rule))
      assert.equal(await page.inputValue('#question'), 'Show me IoT projects')
      assert.equal(await last(page).locator('a').getAttribute('href'), '/projects')
      assert.equal(await page.locator('.message.visitor').count(), 1)
    }
    admin.set({ '/rag/chat': answer() })
    await last(page).getByRole('button', { name: 'Try again' }).click()
    assert.equal(await settled(page), 'He builds web and IoT systems.')
    assert.equal(await page.locator('.message.visitor').count(), 1)
    assert.equal(await page.inputValue('#question'), '')
    admin.set({ '/rag/chat': { status: 429, body: { success: false } } })
    await say(page, 'Again')
    assert.match(await settled(page), /Wait a minute, then try again/)
    assert.equal(await page.inputValue('#question'), 'Again')
    assert.deepEqual(page.errors, [])
  },
  async 'assistant stops waiting at its time limit'({ open, origin }) {
    const page = await visit(open)
    await page.clock.install()
    await page.route('**/api/rag/chat', () => {})
    await page.goto(origin + '/chat')
    await page.clock.runFor(3000)
    await say(page, 'Anyone there?')
    await page.waitForSelector('.transcript [data-pending]')
    await page.clock.runFor(11_000)
    assert.match(await page.locator('.transcript [data-pending]').innerText(), /Still working on it/)
    await page.clock.runFor(60_000)
    assert.match(await settled(page), /The AI took too long to answer\. This is a fixed reply/)
    assert.equal(await page.inputValue('#question'), 'Anyone there?')
  },
  async 'closing or leaving stops the request and keeps the question as a draft'({ open, origin }) {
    const page = await visit(open)
    const stopped = []
    page.on('requestfailed', (request) => { if (request.url().endsWith('/api/rag/chat')) stopped.push(request.failure().errorText) })
    await page.route('**/api/rag/chat', () => {})
    await page.goto(origin); await ready(page)
    await page.click('#ask')
    await say(page, 'Slow one')
    await page.waitForSelector('.transcript [data-pending]')
    await page.keyboard.press('Escape')
    await page.waitForTimeout(100)
    assert.equal(stopped.length, 1)
    assert.equal(await page.evaluate(() => document.activeElement.id), 'ask')
    await page.click('#ask')
    assert.equal(await page.inputValue('#question'), 'Slow one')
    assert.equal(await page.locator('.transcript .message').count(), 1)
    await page.goto(origin + '/chat'); await ready(page)
    await say(page, 'Slow two')
    await page.waitForSelector('.transcript [data-pending]')
    await follow(page, '/projects')
    await page.waitForTimeout(200)
    assert.equal(stopped.length, 2)
    assert.deepEqual(page.errors, [])
  },
  async 'assistant books through a chosen time and an explicit confirmation'({ open, origin, admin }) {
    const page = await visit(open)
    await openChat(page, origin)
    admin.set({ '/rag/chat': (_, { body }) => JSON.parse(body).message === 'slot-9'
      ? answer({ message: 'Ready to book slot slot-9 for Ana.', pendingAction: action() })
      : answer({ message: 'I still need: slotId.', pendingAction: action({ missingFields: ['slotId'], slotOptions: [{ slotId: 'slot-9', label: 'Mon, 4 Jan, 10:00-10:30 WIB', dateTimeIso: '' }] }) }),
    '/rag/chat/confirm': { status: 200, body: { success: true, message: 'Booking created' } } })
    await say(page, 'Book a call')
    assert.match(await settled(page), /I still need: a time\./)
    assert.equal(await page.getByRole('button', { name: 'Confirm' }).count(), 0)
    await page.getByRole('button', { name: 'Mon, 4 Jan, 10:00-10:30 WIB' }).click()
    assert.match(await settled(page), /Ready to book slot Mon, 4 Jan, 10:00-10:30 WIB for Ana\.\s+Create booking for Ana at slot Mon/)
    assert.equal(calls(admin, '/rag/chat/confirm').length, 0)
    await page.getByRole('button', { name: 'Confirm' }).click()
    assert.match(await settled(page), /booking request was sent\. Naufal still has to confirm/)
    assert.deepEqual(JSON.parse(calls(admin, '/rag/chat/confirm')[0].body), { sessionId: session, actionId, confirm: true })
    assert.equal(await page.getByRole('button', { name: 'Confirm' }).count(), 0)
  },
  async 'assistant never claims an unconfirmed result'({ open, origin, admin }) {
    const page = await visit(open)
    await openChat(page, origin)
    const outcomes = [
      [{ drop: true }, 'Confirm', /couldn’t check the result\. It may have gone through/],
      [{ status: 200, raw: 'oops' }, 'Confirm', /couldn’t check the result/],
      [{ status: 409, body: { success: false } }, 'Confirm', /no longer available, so nothing was sent/],
      [{ status: 200, body: { success: false, message: 'Slot taken.' } }, 'Confirm', /didn’t go through\. Slot taken\./],
      [{ status: 200, body: { success: true, message: 'Action cancelled.' } }, 'Cancel', /^Cancelled\. Nothing was sent\.$/],
    ]
    for (const [rule, press, expected] of outcomes) {
      admin.set({ '/rag/chat': answer({ pendingAction: action({ tool: 'send_message', description: 'Send anonymous message: "Hi"' }) }), '/rag/chat/confirm': rule })
      await say(page, 'Send a message')
      await settled(page)
      await page.getByRole('button', { name: press }).click()
      assert.match(await settled(page), expected)
      assert.equal(calls(admin, '/rag/chat/confirm').length, 1)
      assert.equal(await page.getByRole('button', { name: 'Confirm' }).count(), 0)
    }
    // A limited attempt never reached the service, so it can be repeated.
    admin.set({ '/rag/chat': answer({ pendingAction: action() }), '/rag/chat/confirm': { status: 429 } })
    await say(page, 'Send a message')
    await settled(page)
    await page.getByRole('button', { name: 'Confirm' }).click()
    assert.match(await settled(page), /Nothing was sent\. Wait a minute/)
    assert.equal(await page.getByRole('button', { name: 'Confirm' }).isEnabled(), true)
  },
  async 'chat proxies bound the body and report upstream faults as 503'({ origin, admin, get }) {
    const post = (path, body, headers) => get(path, { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers: { Origin: origin, 'Content-Type': 'application/json', 'CF-Connecting-IP': `198.51.100.${++visitor}`, ...headers } })
    const bodies = { '/api/rag/chat': { message: 'Hi' }, '/api/rag/chat/confirm': { sessionId: session, actionId, confirm: true } }
    for (const [path, body] of Object.entries(bodies)) {
      admin.set()
      assert.equal((await post(path, 'x'.repeat(20_000))).status, 413)
      assert.equal((await post(path, '{')).status, 400)
      assert.equal((await post(path, { message: 5 })).status, 400)
      assert.equal(admin.requests.length, 0)
      for (const rule of [{ status: 502, raw: 'bad' }, { status: 302, headers: { Location: origin + '/projects' } }, { drop: true }, { status: 401 }]) {
        admin.set({ '/rag': rule })
        const response = await post(path, body)
        assert.equal(response.status, 503, JSON.stringify(rule))
        assert.equal((await response.json()).error.code, 'CHAT_UNAVAILABLE')
      }
    }
  },
  async 'chat page works directly and from the menu without a dead close button'({ open, origin, admin }) {
    admin.set({ '/rag/chat': answer() })
    const page = await visit(open)
    await page.goto(origin); await ready(page)
    await page.click('#more')
    await page.click('#destinations a[href="/chat"]')
    await page.waitForFunction(() => document.querySelector('#main').dataset.view === '/chat')
    await page.waitForTimeout(1400)
    await say(page, 'Hello')
    assert.equal(await settled(page), 'He builds web and IoT systems.')
    assert.equal(new URL(page.url()).pathname, '/chat')
    assert.equal(await page.locator('[data-close-assistant]').isVisible(), false)
  },
  async 'chat page panels line up at every width'({ open, origin }) {
    const page = await visit(open)
    await openChat(page, origin)
    const box = (selector) => page.locator(selector).evaluate((node) => { const r = node.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom } })
    for (const [width, height] of [[1440, 900], [1139, 712], [1024, 768], [768, 1024], [701, 900]]) {
      await page.setViewportSize({ width, height })
      const stage = await box('.guide-stage'), chat = await box('#assistant'), send = await box('.compose button')
      assert.ok(Math.abs(stage.top - chat.top) < 1 && Math.abs(stage.bottom - chat.bottom) < 1, `${width}: ${JSON.stringify({ stage, chat })}`)
      assert.ok(Math.abs(stage.right - chat.left) < 1, `${width}: panels are apart`)
      assert.ok(send.bottom <= chat.bottom && send.bottom <= height, `${width}: the send button is out of view`)
    }
    for (const [width, height] of [[390, 844], [320, 640], [844, 390]]) {
      await page.setViewportSize({ width, height })
      const stage = await box('.guide-stage'), chat = await box('#assistant')
      assert.ok(Math.abs(stage.left - chat.left) < 1 && Math.abs(stage.right - chat.right) < 1 && Math.abs(stage.bottom - chat.top) < 1, `${width}: ${JSON.stringify({ stage, chat })}`)
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width}: overflow`)
      if (height === 844) assert.ok((await box('.compose button')).bottom <= (await box('#masthead .pocket')).top, 'the send button is behind the dock')
    }
  },
  async 'clear chat starts a new conversation and stops a waiting answer'({ open, origin, admin }) {
    const page = await visit(open)
    await openChat(page, origin)
    const clear = page.getByRole('button', { name: 'Clear chat' })
    assert.equal(await clear.count(), 0)
    admin.set({ '/rag/chat': answer({ pendingAction: action() }) })
    await say(page, 'First')
    await settled(page)
    await page.fill('#question', 'Half a thought')
    await clear.click()
    assert.equal(await page.locator('.transcript .message').count(), 1)
    assert.equal(await page.inputValue('#question'), '')
    assert.equal(await clear.count(), 0)
    assert.equal(await page.locator('#assistant [role="status"]').textContent(), 'Conversation cleared.')
    assert.equal(await page.evaluate(() => document.activeElement.className), 'transcript')
    admin.set({ '/rag/chat': { ...answer({ message: 'Too late.' }), delay: 1500 } })
    await say(page, 'Second')
    await page.waitForSelector('.transcript [data-pending]')
    await clear.click()
    await page.waitForTimeout(1800)
    assert.equal(await page.locator('.transcript .message').count(), 1)
    assert.equal(await page.inputValue('#question'), '')
    admin.set({ '/rag/chat': answer() })
    await say(page, 'Third')
    assert.equal(await settled(page), 'He builds web and IoT systems.')
    // No session ID: the service must not continue the cleared conversation.
    assert.deepEqual(JSON.parse(calls(admin, '/rag/chat').at(-1).body), { message: 'Third' })
    await follow(page, '/projects')
    await page.waitForTimeout(1400)
    await page.click('#ask')
    await clear.click()
    assert.equal(await page.locator('.transcript .message').count(), 1)
    assert.deepEqual(page.errors, [])
  },
  async 'clear chat waits while a confirmed request has no result yet'({ open, origin, admin }) {
    const page = await visit(open)
    await openChat(page, origin)
    admin.set({ '/rag/chat': answer({ pendingAction: action() }), '/rag/chat/confirm': { status: 200, body: { success: true, message: 'ok' }, delay: 1500 } })
    await say(page, 'Book a call')
    await settled(page)
    await page.getByRole('button', { name: 'Confirm' }).click()
    await page.waitForSelector('.transcript [data-pending]')
    const clear = page.getByRole('button', { name: 'Clear chat' })
    assert.equal(await clear.isDisabled(), true)
    assert.match(await settled(page), /booking request was sent/)
    assert.equal(await clear.isEnabled(), true)
  },
  async 'pages are readable without JavaScript'({ open, origin }) {
    const page = await open({ javaScriptEnabled: false })
    for (const path of ['/', '/contact']) {
      await page.goto(origin + path)
      assert.equal(await page.locator('.initial-read').isVisible(), false)
      for (const node of await page.locator('[data-reveal]').all()) assert.equal(await node.evaluate((item) => getComputedStyle(item).opacity), '1')
    }
  },
  async 'sound can be muted after every navigation'({ open, origin }) {
    const page = await open()
    await page.goto(origin); await ready(page)
    await page.click('#sound')
    for (const [path, expected] of [['/about', 'true'], ['/projects', 'false'], ['/contact', 'true']]) {
      await follow(page, path)
      await page.waitForTimeout(1400)
      assert.equal(await page.locator('#sound').isVisible(), true)
      assert.equal(await page.getAttribute('#sound', 'aria-pressed'), expected)
      await page.click('#sound')
      assert.equal(await page.getAttribute('#sound', 'aria-pressed'), String(expected !== 'true'))
      assert.equal(await page.evaluate(() => localStorage.getItem('archive:sound')), expected === 'true' ? 'off' : 'on')
    }
  },
  async 'opening overlay never returns on a destination with a slow script'({ open, origin }) {
    for (const reducedMotion of ['reduce', 'no-preference']) {
      const page = await open({ reducedMotion })
      await page.goto(origin); await ready(page)
      await page.evaluate(() => { window.seen = 0; const look = () => { if (document.querySelector('.initial-read')) window.seen += 1; requestAnimationFrame(look) }; look() })
      await page.route('**/*.js', async (route) => { await sleep(1500); await route.continue() })
      await follow(page, '/contact')
      await page.waitForTimeout(1900)
      assert.equal(await page.evaluate(() => window.seen), 0, reducedMotion)
    }
  },
  async 'slow navigation stays covered until the new page is in place'({ open, origin }) {
    const page = await open()
    await page.goto(origin); await ready(page)
    await page.route('**/projects', async (route) => { await sleep(2500); await route.continue() })
    await page.evaluate(() => {
      window.exposed = 0
      const started = performance.now()
      const look = () => {
        const old = document.querySelector('#main').dataset.view === '/'
        const cover = getComputedStyle(document.querySelector('#route-transition'))
        if (old && performance.now() - started > 300 && Number(cover.opacity) < .99) window.exposed += 1
        requestAnimationFrame(look)
      }
      look()
    })
    await follow(page, '/projects')
    assert.equal(await page.evaluate(() => window.exposed), 0)
    await page.waitForTimeout(900)
    assert.equal(await page.locator('#route-transition').isVisible(), false)
    assert.equal(await page.evaluate(() => document.querySelector('#ask').getAttribute('data-flying')), null)
    assert.deepEqual(page.errors, [])
  },
  async 'a stalled navigation uncovers the page, says it is loading and accepts clicks'({ open, origin }) {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const page = await open({ reducedMotion })
      await page.goto(origin); await ready(page)
      await page.route('**/projects', async (route) => { await sleep(7000); await route.continue().catch(() => {}) })
      await page.click('#masthead .pocket > a[href="/projects"]')
      await page.waitForTimeout(reducedMotion === 'reduce' ? 1000 : 5300)
      assert.equal(await page.locator('#route-transition').innerText(), 'Still loading the page…')
      await page.click('#ask')
      assert.equal(await page.evaluate(() => document.querySelector('#assistant').open), true)
      await page.keyboard.press('Escape')
      // A same-page link cancels the pending route, and its notice with it.
      await page.click('.skip', { force: true }).catch(() => page.evaluate(() => document.querySelector('.skip').click()))
      await page.waitForTimeout(200)
      assert.equal(await page.locator('#route-transition').isVisible(), false)
      await follow(page, '/about')
      assert.deepEqual(page.errors, [])
    }
  },
  async 'clock survives a navigation'({ open, origin }) {
    const page = await open()
    await page.goto(origin); await ready(page)
    await page.evaluate(() => document.addEventListener('astro:after-swap', () => queueMicrotask(() => {
      window.after = document.querySelector('[data-jakarta-time]').textContent
    })))
    await follow(page, '/about')
    assert.match(await page.evaluate(() => window.after), /^\d\d:\d\d WIB$/)
  },
  async 'more menu closes on Escape and when focus leaves'({ open, origin }) {
    const page = await open()
    await page.goto(origin); await ready(page)
    await page.click('#more')
    await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(() => document.activeElement.closest('#destinations') !== null), true)
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('#destinations').isVisible(), false)
    assert.equal(await page.getAttribute('#more', 'aria-expanded'), 'false')
    assert.equal(await page.evaluate(() => document.activeElement.id), 'more')
    await page.keyboard.press('Enter')
    assert.equal(await page.locator('#destinations').isVisible(), true)
    await page.keyboard.press('Shift+Tab')
    assert.equal(await page.locator('#destinations').isVisible(), false)
  },
  async 'companion never covers the sound button on narrow phones'({ open, origin }) {
    for (const width of [320, 354, 355, 360, 390]) {
      const page = await open({ viewport: { width, height: 740 } })
      await page.goto(origin); await ready(page)
      const [sound, ask] = await page.evaluate(() => ['#sound', '#ask'].map((id) => document.querySelector(id).getBoundingClientRect().toJSON()))
      assert.ok(sound.right <= ask.left + .5, `${width}: sound ends at ${sound.right}, companion starts at ${ask.left}`)
      assert.ok(ask.width >= 44 && ask.height >= 44, `${width}: companion ${ask.width}x${ask.height}`)
    }
  },
  async 'analytics sends one clean pageview per page and respects opt-out'({ open, origin, admin }) {
    admin.set()
    const views = () => calls(admin, '/analytics').map((item) => JSON.parse(item.body)).filter((item) => item.eventType === 'pageview')
    const page = await open()
    await page.goto(origin); await ready(page)
    await follow(page, '/projects')
    await page.waitForTimeout(1500)
    assert.deepEqual(views().map((item) => item.page), ['/', '/projects'])
    for (const item of calls(admin, '/analytics')) {
      assert.equal(item.headers.referer, undefined)
      assert.deepEqual(Object.keys(JSON.parse(item.body)).filter((key) => !['page', 'eventType', 'entityType', 'entityId', 'userSession', 'timezone'].includes(key)), [])
    }
    admin.set()
    const quiet = await open()
    await quiet.addInitScript(() => Object.defineProperty(navigator, 'globalPrivacyControl', { value: true }))
    await quiet.goto(origin); await ready(quiet)
    // The same page on another hostname stands for a preview deployment.
    const preview = await open()
    await preview.goto(origin.replace('127.0.0.1', 'localhost')); await ready(preview)
    await preview.waitForTimeout(300)
    assert.deepEqual(calls(admin, '/analytics'), [])
  },
}
