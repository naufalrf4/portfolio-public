import assert from 'node:assert/strict'

const jakarta = (days) => new Date(Date.now() + 7 * 3_600_000 + days * 86_400_000).toISOString().slice(0, 10)
const slot = (id, days) => ({ id, date: jakarta(days), startTime: '10:00', endTime: '10:30', duration: 30 })
const calendar = (...slots) => ({ status: 200, body: { success: true, data: Object.fromEntries(slots.map((item) => [item.date, [item]])) } })
const both = [slot('slot-1', 1), slot('slot-2', 2)]
const note = 'A note I would rather not type twice.'
const letter = { name: 'Lab Person', email: 'lab@example.org', subject: 'Lab subject', body: 'This message is long enough to send.' }
const posts = (admin, path) => admin.requests.filter((item) => item.method === 'POST' && item.path === path)

// Turnstile is faked: `pass` answers at once, `hang` never does, `unsupported` refuses the browser.
async function visitor(open, { turnstile = 'pass', ...options } = {}) {
  const page = await open({ reducedMotion: 'reduce', ...options })
  await page.route('https://challenges.cloudflare.com/**', (route) => route.fulfill({
    contentType: 'text/javascript',
    body: `window.turnstile = { remove() {}, render(el, o) {
      const mode = ${JSON.stringify(turnstile)}
      if (mode === 'pass') setTimeout(() => o.callback('fake-token'), 20)
      if (mode === 'unsupported') setTimeout(() => o['unsupported-callback']?.(), 20)
      return 'widget' } }`,
  }))
  return page
}

// Chrome will not store a Secure __Host- cookie from an http origin, so it is added to each request.
async function signedIn(open, origin, options) {
  const page = await visitor(open, options)
  page.cookie = `__Host-nau-public-guest=aa.bb.${'c'.repeat(43)}`
  await page.route(/\/api\/(guestbook|auth\/guestbook-)/, async (route) => {
    if (page.fail?.(route.request().url())) return route.abort('connectionreset')
    const response = await route.fetch({ headers: { ...route.request().headers(), origin, ...(page.cookie && { cookie: page.cookie }) } })
      .catch(() => null)
    if (!response) return route.abort('connectionreset')
    if (/__Host-nau-public-guest=(deleted)?;/.test(response.headers()['set-cookie'] ?? '')) page.cookie = ''
    await route.fulfill({ response })
  })
  return page
}

async function say(page, selector, pattern) {
  await page.waitForFunction(([css, source]) => {
    const node = document.querySelector(css)
    return node?.checkVisibility() && new RegExp(source).test(node.textContent)
  }, [selector, pattern.source], { timeout: 6000 }).catch(async () => {
    throw new Error(`${selector} should match ${pattern}, got: ${await page.locator(selector).first().textContent().catch(() => 'nothing')}`)
  })
}

async function writeMessage(page, origin) {
  await page.goto(origin + '/contact')
  for (const [name, value] of Object.entries(letter)) await page.fill(`#message-${name}`, value)
  await page.click('#contact-form [type=submit]')
  await page.click('#message-panel [data-try]:enabled')
}

async function bookingDetails(page, origin) {
  await page.goto(origin + '/contact?tab=booking')
  await page.click('.days button')
  await page.click('.times button')
  await page.click('#slots [type=submit]')
  await page.fill('#booking-name', letter.name)
  await page.fill('#booking-email', letter.email)
}
async function requestCall(page, origin) {
  await bookingDetails(page, origin)
  await page.click('#request [type=submit]')
  await page.click('#booking-panel [data-try]:enabled')
}
const returnToTab = (page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))

const tests = {
  async 'message: success sends once, shows a receipt and clears the draft'({ open, origin, admin }) {
    admin.set({ '/contact': (result) => ({ ...result, delay: 300 }) })
    const page = await visitor(open)
    await page.goto(origin + '/contact')
    for (const [name, value] of Object.entries(letter)) await page.fill(`#message-${name}`, value)
    await page.click('#contact-form [type=submit]')
    await page.waitForSelector('#message-panel [data-try]:enabled')
    await page.evaluate(() => { const button = document.querySelector('#message-panel [data-try]'); button.click(); button.click() })
    await say(page, '#message-panel .receipt h2', /Message received/)
    assert.equal(posts(admin, '/contact').length, 1)
    await page.reload()
    assert.equal(await page.inputValue('#message-body'), '')
    assert.deepEqual(page.errors, [])
  },
  async 'message: failures say what happened and keep the text'({ open, origin, admin }) {
    for (const [rule, pattern] of [
      [{ status: 500 }, /couldn’t confirm/], [{ drop: true }, /couldn’t confirm/], [{ raw: '<p>busy</p>' }, /couldn’t confirm/],
      [{ status: 502, raw: 'error code: 502' }, /couldn’t confirm/],
      [{ status: 429, body: { success: false, error: { code: 'RATE_LIMITED' } } }, /wait a few minutes/],
    ]) {
      admin.set({ '/contact': rule })
      const page = await visitor(open)
      await writeMessage(page, origin)
      await say(page, '#message-panel .receipt [role=alert]', pattern)
      assert.match(await page.textContent('#message-panel .draft-copy'), /long enough to send/)
      assert.equal(posts(admin, '/contact').length, 1)
      assert.deepEqual(page.errors, [])
    }
  },
  async 'message: a plain text error from the network edge still gets a useful answer'({ open, origin }) {
    const page = await visitor(open)
    await page.route('**/api/contact', (route) => route.fulfill({ status: 502, contentType: 'text/plain', body: 'error code: 502' }))
    await writeMessage(page, origin)
    await say(page, '#message-panel .receipt [role=alert]', /couldn’t confirm the result/)
  },
  async 'message: the draft survives navigation and reload, without any token'({ open, origin }) {
    const page = await visitor(open)
    await page.goto(origin + '/contact')
    for (const [name, value] of Object.entries(letter)) await page.fill(`#message-${name}`, value)
    await page.click('#contact-form [type=submit]')
    await page.waitForSelector('#message-panel [data-try]:enabled')
    await page.click('#masthead a[href="/about"]')
    await page.waitForURL('**/about')
    await page.goBack()
    await page.waitForURL('**/contact')
    await page.waitForFunction(() => document.querySelector('#message-body')?.value)
    for (const reload of [false, true]) {
      if (reload) await page.reload()
      for (const [name, value] of Object.entries(letter)) assert.equal(await page.inputValue(`#message-${name}`), value)
      assert.match(await page.textContent('#length span'), /^\d\d \//)
    }
    assert.ok(!(await page.evaluate(() => JSON.stringify({ ...sessionStorage, ...localStorage }))).includes('fake-token'))
  },
  async 'message: blocked storage does not break the form'({ open, origin }) {
    const page = await visitor(open)
    await page.addInitScript(() => { for (const name of ['getItem', 'setItem', 'removeItem']) Storage.prototype[name] = () => { throw new Error('blocked') } })
    await writeMessage(page, origin)
    await say(page, '#message-panel .receipt h2', /Message received/)
  },
  async 'booking: success sends once and shows a pending receipt'({ open, origin, admin }) {
    admin.set({ '/bookings': (result, { method }) => method === 'POST' ? { ...result, delay: 300 } : undefined, '/bookings/available': calendar(...both) })
    const page = await visitor(open)
    await bookingDetails(page, origin)
    await page.click('#request [type=submit]')
    await page.waitForSelector('#booking-panel [data-try]:enabled')
    await page.evaluate(() => { const button = document.querySelector('#booking-panel [data-try]'); button.click(); button.click() })
    await say(page, '#booking-panel .receipt h2', /Request pending/)
    assert.equal(posts(admin, '/bookings').length, 1)
    await page.reload()
    await say(page, '.day-picker h2', /Choose a date/)
    assert.equal(await page.inputValue('#booking-name'), '')
    assert.deepEqual(page.errors, [])
  },
  async 'booking: a lost reply is remembered and never turns into a silent second booking'({ open, origin, admin }) {
    let taken = false
    admin.set({
      '/bookings': (result, { method }) => { if (method !== 'POST') return; taken = true; return { ...result, drop: true } },
      '/bookings/available': () => calendar(...both.filter((item) => !taken || item.id !== 'slot-1')),
    })
    const page = await visitor(open)
    await requestCall(page, origin)
    await say(page, '#booking-panel .receipt [role=alert]', /may have arrived/)
    await say(page, '#signal', /Check request/)
    for (const again of [() => returnToTab(page), () => page.reload()]) {
      await again()
      await say(page, '.calendar-info', /isn’t confirmed.*couldn’t confirm your request for .*10:00.*already have been received.*before you book another time/s)
      assert.equal(await page.isVisible('.days'), false)
      assert.ok(!(await page.textContent('#calendar')).includes('no longer available'))
    }
    await page.click('#calendar [data-retry]')
    await say(page, '[data-conflict]', /sends a second request/)
    await page.click('.days button')
    await page.click('.times button')
    await page.click('#slots [type=submit]')
    assert.equal(await page.inputValue('#booking-name'), letter.name)
    await say(page, '[data-conflict]', /sends a second request/)
    assert.equal(posts(admin, '/bookings').length, 1)
    assert.deepEqual(page.errors, [])
  },
  async 'booking: refusals are not remembered as sent'({ open, origin, admin }) {
    let taken = false
    for (const [answer, where, pattern] of [
      [{ status: 409, body: { success: false, error: { code: 'CONFLICT' } } }, '[data-conflict]', /no longer available/],
      [{ status: 429, body: { success: false, error: { code: 'RATE_LIMITED' } } }, '#booking-panel .receipt [role=alert]', /wait a few minutes/],
    ]) {
      taken = false
      admin.set({
        '/bookings': (_, { method }) => { if (method !== 'POST') return; taken = answer.status === 409; return answer },
        '/bookings/available': () => calendar(...both.filter((item) => !taken || item.id !== 'slot-1')),
      })
      const page = await visitor(open)
      await requestCall(page, origin)
      await say(page, where, pattern)
      await page.reload()
      await say(page, '.day-picker h2', /Choose a date/)
    }
  },
  async 'booking: 500 and junk are unconfirmed, a failed final check sends nothing'({ open, origin, admin }) {
    for (const rule of [{ status: 500 }, { raw: '<p>busy</p>' }]) {
      admin.set({ '/bookings': { ...rule, method: 'POST' }, '/bookings/available': calendar(...both) })
      const page = await visitor(open)
      await requestCall(page, origin)
      await say(page, '#booking-panel .receipt [role=alert]', /may have arrived/)
      await page.reload()
      await say(page, '.calendar-info', /still shows as open/)
    }
    admin.set({ '/bookings/available': calendar(...both) })
    const page = await visitor(open)
    await bookingDetails(page, origin)
    await page.click('#request [type=submit]')
    await page.waitForSelector('#booking-panel [data-try]:enabled')
    admin.set({ '/bookings/available': { status: 500 } })
    await page.click('#booking-panel [data-try]')
    await say(page, '#booking-panel .receipt [role=alert]', /nothing was sent/)
    assert.equal(posts(admin, '/bookings').length, 0)
  },
  async 'booking: returning to the tab keeps details, focus and a failed calendar out of the way'({ open, origin, admin }) {
    admin.set({ '/bookings/available': calendar(...both) })
    const page = await visitor(open)
    await bookingDetails(page, origin)
    await page.focus('#booking-notes')
    for (const rule of [{ delay: 400, ...calendar(...both) }, { status: 500 }]) {
      admin.set({ '/bookings/available': rule })
      await returnToTab(page)
      for (let wait = 0; !admin.requests.length && wait < 50; wait += 1) await page.waitForTimeout(100)
      for (const pause of [150, 700]) {
        await page.waitForTimeout(pause)
        assert.equal(await page.evaluate(() => document.activeElement.id), 'booking-notes')
        assert.equal(await page.isVisible('#request'), true)
      }
      assert.ok(admin.requests.length)
    }
  },
  async 'turnstile: a silent check times out and an unsupported browser is told so'({ open, origin }) {
    const silent = await visitor(open, { turnstile: 'hang' })
    await silent.clock.install()
    await silent.goto(origin + '/contact')
    for (const [name, value] of Object.entries(letter)) await silent.fill(`#message-${name}`, value)
    await silent.click('#contact-form [type=submit]')
    await say(silent, '#message-panel [data-verification] [role=status]', /Checking your browser/)
    await silent.clock.fastForward(31_000)
    await say(silent, '#message-panel [data-verification] [role=status]', /taking too long/)
    assert.equal(await silent.isVisible('#message-panel [data-recheck]'), true)
    assert.equal(await silent.isDisabled('#message-panel [data-try]'), true)
    const old = await visitor(open, { turnstile: 'unsupported' })
    await old.goto(origin + '/contact')
    for (const [name, value] of Object.entries(letter)) await old.fill(`#message-${name}`, value)
    await old.click('#contact-form [type=submit]')
    await say(old, '#message-panel [data-verification] [role=status]', /try another browser/)
  },
  async 'guestbook: a posted note is announced as public, once'({ open, origin, admin }) {
    admin.set({ '/guestbook': (result, { method }) => method === 'POST' ? { ...result, delay: 300 } : undefined })
    const page = await signedIn(open, origin)
    await page.goto(origin + '/guestbook')
    await page.fill('#note-body', note)
    await page.waitForSelector('#note [type=submit]:enabled')
    await page.evaluate(() => { const form = document.querySelector('#note'); form.requestSubmit(); form.requestSubmit() })
    await say(page, '[data-note-status]', /Your note is posted/)
    assert.equal(posts(admin, '/guestbook').length, 1)
    assert.ok(!(await page.textContent('#compose')).includes('moderat'))
    await page.reload()
    await page.waitForSelector('#note-body', { state: 'visible' })
    assert.equal(await page.inputValue('#note-body'), '')
    assert.deepEqual(page.errors, [])
  },
  async 'guestbook: failed posts are honest and keep the note'({ open, origin, admin }) {
    for (const [rule, pattern] of [
      [{ status: 500 }, /couldn’t confirm/], [{ drop: true }, /couldn’t confirm/], [{ raw: '<p>busy</p>' }, /couldn’t confirm/],
      [{ status: 429 }, /wait a few minutes/],
    ]) {
      admin.set({ '/guestbook': { ...rule, method: 'POST' } })
      const page = await signedIn(open, origin)
      await page.goto(origin + '/guestbook')
      await page.fill('#note-body', note)
      await page.click('#note [type=submit]:enabled')
      await say(page, '[data-note-status]', pattern)
      assert.equal(await page.inputValue('#note-body'), note)
      assert.equal(posts(admin, '/guestbook').length, 1)
    }
  },
  async 'guestbook: an expired sign-in keeps the note through signing in again'({ open, origin, admin }) {
    admin.set({ '/guestbook': { status: 401, method: 'POST' } })
    const page = await signedIn(open, origin)
    const { cookie } = page
    await page.goto(origin + '/guestbook')
    await page.fill('#note-body', note)
    await page.click('#note [type=submit]:enabled')
    await say(page, '[data-note-status]', /sign-in expired.*sign in again/)
    assert.equal(page.cookie, '')
    page.cookie = cookie
    await page.goto(origin + '/auth/sign-in')
    await page.goto(origin + '/guestbook#compose')
    await page.waitForSelector('#note-body', { state: 'visible' })
    assert.equal(await page.inputValue('#note-body'), note)
    await page.click('[data-exit]')
    await say(page, '[data-note-status]', /^Signed out\.$/)
    assert.equal(await page.evaluate(() => sessionStorage.getItem('nau:draft:note')), null)
  },
  async 'guestbook: a failed session check is not shown as signed out'({ open, origin, admin }) {
    for (const [rule, pattern] of [[{ status: 500 }, /couldn’t check/], [{ status: 429 }, /Wait a few minutes/], [null, /couldn’t check/]]) {
      admin.set(rule ? { '/auth/sync': rule } : {})
      const page = await signedIn(open, origin)
      if (!rule) page.fail = (url) => url.includes('session')
      await page.goto(origin + '/guestbook')
      await say(page, '[data-note-status]', pattern)
      assert.equal(await page.isVisible('[data-signed-out]'), false)
      admin.set({ '/auth/sync': { body: { success: true, data: { id: 'guest-1', name: 'Lab Guest' } } } })
      page.fail = undefined
      await page.click('[data-session-retry]')
      await say(page, '[data-visitor]', /Lab Guest/)
      assert.equal(await page.isVisible('[data-session-retry]'), false)
    }
    const guest = await visitor(open)
    await guest.goto(origin + '/guestbook')
    await guest.waitForTimeout(500)
    assert.equal(await guest.isVisible('[data-signed-out]'), true)
    assert.equal(await guest.textContent('[data-note-status]'), '')
  },
  async 'guestbook: sign-out reports failure and stays signed in'({ open, origin }) {
    const page = await signedIn(open, origin)
    await page.goto(origin + '/guestbook')
    await page.fill('#note-body', note)
    page.fail = (url) => url.includes('logout')
    await page.click('[data-exit]')
    await say(page, '[data-note-status]', /Sign-out failed/)
    assert.equal(await page.isVisible('#note'), true)
    assert.equal(await page.inputValue('#note-body'), note)
    page.fail = undefined
    await page.click('[data-exit]')
    await say(page, '[data-note-status]', /^Signed out\.$/)
    assert.equal(await page.isVisible('[data-signed-out]'), true)
    assert.deepEqual(page.errors, [])
  },
  async 'carousel: Next and Previous wrap at every width and the counter follows'({ open, origin, admin }) {
    const entries = Array.from({ length: 9 }, (_, i) => ({ id: `n${i}`, message: `Note ${i}`, createdAt: '2026-12-01T00:00:00Z', user: { name: `Visitor ${i}`, image: null } }))
    admin.set({ '/guestbook': { body: { success: true, data: { entries } } } })
    for (const [width, first, last] of [[1280, '1–3 of 9', '7–9 of 9'], [1000, '1–2 of 9', '8–9 of 9'], [390, '1 of 9', '9 of 9']]) {
      const page = await open({ viewport: { width, height: 844 }, reducedMotion: 'reduce' })
      await page.goto(origin)
      const counter = (text) => page.waitForFunction((value) => document.querySelector('[data-visitor-range]').textContent === value, text, { timeout: 3000 })
        .catch(async () => { throw new Error(`${width}px: expected ${text}, got ${await page.textContent('[data-visitor-range]')}`) })
      await page.locator('.ledger-controls').scrollIntoViewIfNeeded()
      await counter(first)
      assert.equal(await page.locator('.ledger-controls button').count(), 2)
      await page.click('[data-visitor-prev]')
      await counter(last)
      await page.click('[data-visitor-next]')
      await counter(first)
      for (let i = 0; i < 20 && await page.textContent('[data-visitor-range]') !== last; i += 1) {
        await page.click('[data-visitor-next]')
        await page.waitForTimeout(80)
      }
      await counter(last)
      await page.click('[data-visitor-next]')
      await counter(first)
    }
  },
  async 'cv: failures show a message with retry and contact, never raw JSON'({ open, origin, admin }) {
    for (const [rule, pattern] of [[{}, /isn’t available/], [{ '/about': { status: 500 } }, /couldn’t load/]]) {
      admin.set(rule)
      const page = await open()
      await page.goto(origin + '/cv')
      await say(page, '.cv-note [role=status]', pattern)
      assert.equal(await page.isVisible('.cv-frame'), false)
      assert.equal(await page.isVisible('.cv-actions'), false)
      assert.equal(await page.isVisible('.cv-note a[href="/contact"]'), true)
      await page.click('[data-cv-retry]')
      await say(page, '.cv-note [role=status]', pattern)
      await page.evaluate(() => { location.href = '/api/cv?download=1' })
      await page.waitForURL('**/cv')
      await say(page, '.cv-note [role=status]', pattern)
    }
  },
  async 'cv: the PDF is fetched once, and phones without a viewer get links'({ open, origin }) {
    for (const viewer of [true, false]) {
      const page = await open({ viewport: { width: viewer ? 1280 : 390, height: 800 } })
      await page.addInitScript((value) => Object.defineProperty(Navigator.prototype, 'pdfViewerEnabled', { get: () => value }), viewer)
      const methods = []
      await page.route('**/api/cv*', (route) => { methods.push(route.request().method()); return route.fulfill({ contentType: 'application/pdf', body: '%PDF-1.4\n%%EOF' }) })
      await page.goto(origin + '/cv')
      await page.waitForSelector('.cv-actions', { state: 'visible' })
      await page.waitForTimeout(300)
      assert.deepEqual(methods, [viewer ? 'GET' : 'HEAD'])
      assert.equal(await page.isVisible('.cv-frame'), viewer)
      if (viewer) assert.match(await page.getAttribute('.cv-frame', 'src'), /^blob:/)
      else await say(page, '.cv-note [role=status]', /Open or Download/)
      for (const path of ['/api/cv', '/api/cv?download=1']) assert.equal(await page.isVisible(`.cv-bar a[href="${path}"]`), true)
    }
  },
  async 'cv: downloading leaves the page usable'({ open, origin }) {
    const page = await open()
    const requests = []
    await page.route('**/api/cv*', (route) => {
      const url = route.request().url()
      if (route.request().resourceType() === 'fetch') requests.push(url)
      return route.fulfill({ contentType: 'application/pdf', body: '%PDF-1.4\n%%EOF', headers: url.includes('download') ? { 'Content-Disposition': 'attachment; filename="cv.pdf"' } : {} })
    })
    await page.goto(origin + '/cv')
    await page.waitForSelector('.cv-actions', { state: 'visible' })
    await page.waitForSelector('.initial-read', { state: 'detached' })
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('.cv-bar a[href="/api/cv?download=1"]')])
    assert.equal(download.suggestedFilename(), 'cv.pdf')
    await page.waitForTimeout(400)
    assert.equal(await page.isVisible('#route-transition'), false)
    // The router must leave the file to the browser instead of fetching it as a page.
    assert.equal(requests.filter((url) => url.includes('download')).length, 0)
  },
  async 'message: a reload still warns about an unconfirmed message'({ open, origin, admin }) {
    admin.set({ '/contact': { status: 500 } })
    const page = await visitor(open)
    await writeMessage(page, origin)
    await say(page, '#message-panel .receipt [role=alert]', /couldn’t confirm/)
    await page.reload()
    await say(page, '[data-draft-note]', /may have arrived/)
  },
  async 'routes answer upstream failures with 503 and a JSON code'({ admin, get, origin }) {
    const post = (path, body, cookie = '') => get(path, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', Origin: origin, Cookie: cookie } })
    const cookie = `__Host-nau-public-guest=aa.bb.${'c'.repeat(43)}`
    for (const rule of [{ status: 502, raw: 'error code: 502' }, { drop: true }]) {
      admin.set({ '*': rule })
      for (const response of [
        await get('/api/bookings/available?days=21'), await get('/api/guestbook'), await get('/api/cv'),
        await get('/api/auth/guestbook-session', { headers: { Cookie: cookie } }),
        await post('/api/contact', { name: 'Lab', email: letter.email, subject: 'Lab', message: letter.body, turnstileToken: 't' }),
        await post('/api/bookings', { name: 'Lab', email: letter.email, slotId: 'slot-1', turnstileToken: 't' }),
        await post('/api/guestbook', { message: note, turnstileToken: 't' }, cookie),
        await post('/api/analytics', { page: '/', eventType: 'pageview', entityType: 'page' }),
      ]) {
        assert.equal(response.status, 503, response.url)
        assert.equal((await response.json()).success, false, response.url)
      }
    }
  },
}
export default tests
