// Run from apps/public-astro after a Pages build, with the same existing
// Chromium installation used by p1-browser.mjs. Use --mobile for touch.
// No server or credentials. A build path may be supplied via JOURNEY_DIST.
import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, readdir, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, extname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch, profile } from './browser.mjs';

const site = 'https://3d.naufalrf.net';
const mobile = process.argv.includes('--mobile');
const admin = 'https://admin.naufalrf.net';
const apiRoot = admin + '/api/v1/public/';
const turnstile = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const avatar = 'https://lh3.googleusercontent.com/a/QA_portrait=s96-c';
const siteKey = 'synthetic-browser-test';
const sessionId = crypto.randomUUID(),
  actionId = crypto.randomUUID(),
  bearer = 'fixture-' + crypto.randomUUID();
const privateUser = 'case-private@example.invalid';
const visitor = 'visitor-fixture@example.invalid';
const phone = '+12025550162',
  notes = 'Private booking notes 392';
const contact = 'Contact text 651',
  anonymous = 'Anonymous content 482';
const wallText = 'Hello <em>city</em> from a visitor';
const serverPrivate = 'server-private-marker';
const privateValues = [
  privateUser,
  visitor,
  phone,
  notes,
  contact,
  anonymous,
  'Test Visitor',
  'Callback identity',
  serverPrivate,
  bearer,
  actionId,
  'guestbook_token',
  'guestbook_email',
  'guestbook_name',
  'guestbook_image',
  'guestbook_sync',
  'proof-',
];
const todayPlusThree = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(
  Date.now() + 3 * 86400000
);
const time = {
  id: 'fixture-slot',
  date: todayPlusThree,
  startTime: '11:00',
  endTime: '11:30',
  duration: 30,
};
const replacement = { ...time, id: 'fixture-replacement', startTime: '14:00', endTime: '14:30' };
const zone = 'America/New_York';
const counters = {};
const analytics = [];
const entries = [
  {
    id: 'entry-a',
    message: 'A visitor was here',
    createdAt: '2026-12-24T20:00:00Z',
    user: { name: 'QA Visitor', image: avatar },
  },
];
const proofs = new Map();
const count = (name) => (counters[name] = (counters[name] || 0) + 1);
const ok = (data) => Response.json({ success: true, data });
const failure = (status) =>
  Response.json({ success: false, error: { message: serverPrivate } }, { status });
const redirect = (url) =>
  new Response(null, { status: 302, headers: { location: url, 'referrer-policy': 'no-referrer' } });
function clean(value, where, extra = []) {
  const text = String(value);
  for (const marker of [...privateValues, ...extra]) {
    assert(
      !text.includes(marker) && !text.includes(encodeURIComponent(marker)),
      'Private value in ' + where
    );
  }
}
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.wasm': 'application/wasm',
  '.ttf': 'font/ttf',
  '.mp3': 'audio/mpeg',
  '.hdr': 'application/octet-stream',
  '.json': 'application/json',
  '.txt': 'text/plain',
};
async function localAssets(root) {
  const files = new Set(await readdir(root, { recursive: true }));
  return {
    async fetch(request) {
      const name = new URL(request.url).pathname.slice(1).replace(/\/$/, '');
      assert(!name.startsWith('_worker') && !name.includes('..'), 'Unexpected asset path');
      let file = name;
      if (!extname(name)) {
        file = [name + '/index.html', name + '.html', 'index.html'].find((candidate) =>
          files.has(candidate)
        );
      }
      if (!files.has(file) || !types[extname(file)]) return new Response(null, { status: 404 });
      const body = await readFile(join(root, file));
      return new Response(body, { headers: { 'content-type': types[extname(file)] } });
    },
  };
}

// Exact public Admin route fixtures. Each proof originates from a widget
// rendered by the browser and can be redeemed by its matching action once.
async function fakeAdmin(input, init) {
  const req = new Request(input, init);
  assert(req.url.startsWith(apiRoot), 'Unmocked Worker destination');
  for (const name of ['cookie', 'referer', 'authorization', 'x-service-token'])
    assert(!req.headers.has(name), 'Forwarded ' + name);
  const path = req.url.slice(apiRoot.length);
  const n = count(req.method + ' ' + path);
  if (req.method === 'GET') {
    switch (path) {
      case 'about':
        return ok({
          socialLinks: [{ platform: 'github', url: 'https://github.com/fixture-user' }],
        });
      case 'projects':
        return ok({ projects: [] });
      case 'blogs':
        return ok({ blogs: [] });
      case 'achievements':
        return ok({ achievements: [] });
      case 'bookings/available?days=21':
        return ok({ [time.date]: [counters['POST bookings'] ? replacement : time] });
      case 'guestbook':
        return ok({ entries });
      case 'links':
        if (n === 1) return failure(503);
        return ok([
          {
            label: 'Code profile',
            url: 'https://github.com/fixture-user?session=' + serverPrivate,
            order: 1,
          },
          { label: 'Leave a note', url: 'https://ngl.naufalrf.net/', order: 2 },
          { label: serverPrivate, url: 'https://hidden.example.invalid', visible: false },
        ]);
    }
  }
  assert.equal(req.method, 'POST');
  const body = await req.json();
  if (path === 'auth/sync') {
    assert.deepEqual(body, { guestbookToken: bearer });
    return ok({ id: 'verified-user', name: 'QA Visitor', email: privateUser, image: avatar });
  }
  assert.equal(req.headers.get('x-portfolio-timezone'), zone);
  if (path === 'analytics') {
    clean(JSON.stringify([body, [...req.headers]]), 'analytics', [sessionId, wallText]);
    assert.deepEqual(Object.keys(body).sort(), ['entityType', 'eventType', 'page']);
    assert.equal(body.page, req.headers.get('x-portfolio-source-path'));
    assert(!/[?#@]/.test(body.page) && !body.page.startsWith('/auth/'));
    assert(['click', 'pageview'].includes(body.eventType));
    analytics.push(body);
    return ok({ success: true });
  }
  const action = {
    bookings: 'booking',
    guestbook: 'guestbook',
    contact: 'contact',
    messages: 'ngl-message',
  }[path];
  if (action) {
    assert.equal(
      proofs.get(body.turnstileToken),
      action,
      'Missing, reused or wrong-action challenge proof'
    );
    proofs.delete(body.turnstileToken);
  }
  switch (path) {
    case 'contact':
      assert.equal(body.email, visitor);
      assert.equal(body.message, contact);
      return ok({ success: true });
    case 'messages':
      assert.deepEqual(Object.keys(body).sort(), ['content', 'turnstileToken']);
      assert.equal(body.content, anonymous);
      return ok({ success: true, metadata: serverPrivate, content: anonymous });
    case 'bookings':
      assert.equal(body.email, visitor);
      assert.equal(body.notes, notes);
      assert.equal(body.phone, phone);
      if (n === 1) {
        assert.equal(body.slotId, time.id);
        return failure(409);
      }
      assert.equal(body.slotId, replacement.id);
      return ok({
        id: 'booking-fixture',
        status: 'PENDING',
        date: replacement.date,
        time: replacement.startTime,
        duration: 30,
      });
    case 'rag/chat':
      if (n === 1) {
        assert.deepEqual(body, { message: 'Show a meeting' });
        return Response.json({
          sessionId,
          message: '**Your options** · <em>literal</em> [Work](https://naufalrf.net/projects)',
          pendingAction: {
            tool: 'create_booking',
            actionId,
            description: 'Pick a slot',
            missingFields: ['slotId'],
            slotOptions: [
              {
                slotId: replacement.id,
                label: '14:00 WIB',
                dateTimeIso: time.date + 'T14:00:00+07:00',
              },
            ],
          },
        });
      }
      assert.equal(body.sessionId, sessionId);
      assert.equal(body.message, replacement.id);
      return Response.json({
        sessionId,
        message: 'Review your request.',
        pendingAction: {
          tool: 'create_booking',
          actionId,
          description: 'Create a meeting at ' + replacement.id,
          missingFields: [],
        },
      });
    case 'rag/chat/confirm':
      assert.deepEqual(body, { sessionId, actionId, confirm: true });
      return Response.json({ success: true, message: 'Meeting request received.' });
    case 'guestbook': {
      assert.equal(body.guestbookToken, bearer);
      assert.equal(body.message, wallText);
      assert.deepEqual(Object.keys(body).sort(), [
        'guestbookToken',
        'message',
        'timezone',
        'turnstileToken',
      ]);
      const entry = {
        id: 'entry-b',
        message: body.message,
        createdAt: new Date().toISOString(),
        user: { name: 'QA Visitor', image: avatar },
      };
      entries.unshift(entry);
      return ok({ ...entry, metadata: serverPrivate, user: { ...entry.user, email: privateUser } });
    }
    default:
      assert.fail('Unexpected Admin operation');
  }
}

// Only the OAuth provider is simulated. Chromium owns the HttpOnly state
// cookie; the real Worker verifies it, syncs identity and seals the session.
function signIn(url) {
  if (url.pathname === '/public-auth/signin') {
    const complete = new URL(url.searchParams.get('callbackUrl'), admin);
    assert.equal(complete.origin, admin);
    assert.equal(complete.pathname, '/api/v1/public/auth/complete');
    return redirect(complete.href);
  }
  assert.equal(url.pathname, '/api/v1/public/auth/complete');
  const callback = new URL(url.searchParams.get('returnTo'));
  assert.equal(callback.origin, site);
  assert.equal(callback.pathname, '/api/auth/callback');
  assert.deepEqual([...callback.searchParams.keys()], ['state']);
  const state = callback.searchParams.get('state');
  assert.match(state, /^[0-9a-f-]{36}$/);
  privateValues.push(state);
  // The first response is intentionally out of sync with the valid cookie.
  if (count('OAuth completion') === 1) {
    const wrongState = crypto.randomUUID();
    privateValues.push(wrongState);
    callback.searchParams.set('state', wrongState);
  }
  for (const [field, value] of Object.entries({
    sync: '1',
    email: privateUser,
    token: bearer,
    name: 'Callback identity',
    image: avatar,
  }))
    callback.searchParams.set('guestbook_' + field, value);
  return redirect(callback.href);
}
const widgetScript = `
  window.turnstile={
    render(element,options) {
      const id=crypto.randomUUID();
      element.dataset.widget=id;
      window.issueSyntheticProof(options.sitekey,options.action).then(token=>{
        if(token)options.callback(token);
        else options['error-callback']();
      });
      return id;
    },
    remove(id){
      const widget=document.querySelector('[data-widget="'+id+'"]');
      if(widget)delete widget.dataset.widget;
    }
  };`;

async function intercept(context, page, worker, env, fail) {
  await context.exposeBinding('issueSyntheticProof', ({ frame }, key, action) => {
    try {
      assert.equal(new URL(frame.url()).origin, site);
      assert.equal(key, siteKey);
      assert(['booking', 'guestbook', 'ngl-message', 'contact'].includes(action));
      if (count('challenge ' + action) === 1 && action === 'contact') return null;
      const token = 'proof-' + crypto.randomUUID();
      proofs.set(token, action);
      return token;
    } catch (error) {
      fail(error);
    }
  });
  const execution = {
    waitUntil(task) {
      Promise.resolve(task).catch(fail);
    },
  };
  async function respond(request) {
    const url = new URL(request.url);
    clean(request.headers.get('referer') || '', 'HTTP referrer', [sessionId, wallText]);
    if (url.origin === admin) {
      assert(!request.headers.has('cookie'), 'Host cookie escaped to Admin');
      return signIn(url);
    }
    if (url.href === turnstile)
      return new Response(widgetScript, { headers: { 'content-type': 'text/javascript' } });
    if (url.href === avatar) {
      count('avatar');
      assert(!request.headers.has('referer') && !request.headers.has('cookie'));
      return new Response(
        '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><path fill="cyan" d="M0 0h48v48H0z"/></svg>',
        { headers: { 'content-type': 'image/svg+xml', 'access-control-allow-origin': site } }
      );
    }
    assert.equal(url.origin, site, 'Unexpected browser origin');
    if (url.pathname !== '/api/auth/callback') clean(url.href, 'unexpected URL', [sessionId]);
    if (request.method === 'POST') {
      assert.equal(request.headers.get('origin'), site, 'Native browser origin');
      const data = await request.clone().text();
      assert(!data.includes(bearer), 'Browser received a guestbook bearer');
      if (url.pathname === '/api/analytics')
        clean(data, 'browser analytics payload', [sessionId, wallText]);
    }
    if (url.pathname === '/api/auth/callback' && url.searchParams.get('guestbook_token') === bearer)
      assert.match(request.headers.get('cookie') || '', /__Host-nau-state=[a-f0-9-]{36}/);
    const response = await worker.fetch(request, env, execution);
    if (response.status >= 400) {
      const expected =
        (url.pathname === '/api/bookings' && response.status === 409) ||
        (url.pathname === '/api/links' && response.status === 503);
      assert(expected, 'Unexpected ' + response.status + ' at ' + url.pathname);
      count('handled failures');
    }
    if (url.pathname.startsWith('/api/')) {
      assert.match(response.headers.get('cache-control'), /no-store/);
      assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
      const payload = await response.clone().text();
      if (
        [
          '/api/session',
          '/api/guestbook',
          '/api/messages',
          '/api/links',
          '/api/auth/callback',
        ].includes(url.pathname)
      )
        clean(payload, url.pathname + ' response');
      if (url.pathname === '/api/auth/callback')
        assert(!response.headers.get('location')?.includes('?'));
    }
    return response;
  }

  // Playwright's routing callback receives only the first hop in a redirect
  // chain. Intercept documents in Chromium Fetch instead so every actual 302
  // and every separate Set-Cookie field reaches the browser's cookie jar.
  const cdp = await context.newCDPSession(page);
  await cdp.send('Fetch.enable', {
    patterns: [{ resourceType: 'Document', requestStage: 'Request' }],
  });
  cdp.on('Fetch.requestPaused', async ({ requestId, request }) => {
    try {
      assert.equal(request.method, 'GET');
      const reply = await respond(new Request(request.url, { headers: request.headers }));
      const headers = [...reply.headers]
        .filter(([name]) => name !== 'set-cookie')
        .map(([name, value]) => ({ name, value }));
      for (const value of reply.headers.getSetCookie()) headers.push({ name: 'set-cookie', value });
      await cdp.send('Fetch.fulfillRequest', {
        requestId,
        responseCode: reply.status,
        responseHeaders: headers,
        body: Buffer.from(await reply.arrayBuffer()).toString('base64'),
      });
    } catch (error) {
      fail(error);
      await cdp
        .send('Fetch.failRequest', { requestId, errorReason: 'BlockedByClient' })
        .catch(() => {});
    }
  });
  await context.routeWebSocket('**/*', (socket) => {
    fail(new Error('Unexpected WebSocket connection'));
    socket.close();
  });
  await context.route('**/*', async (route) => {
    const req = route.request();
    try {
      const request = new Request(req.url(), {
        method: req.method(),
        headers: await req.allHeaders(),
        body: req.postDataBuffer() || undefined,
      });
      const reply = await respond(request);
      const headers = Object.fromEntries(reply.headers);
      if (reply.headers.has('set-cookie'))
        headers['set-cookie'] = reply.headers.getSetCookie().join('\n');
      await route.fulfill({
        status: reply.status,
        headers,
        body: Buffer.from(await reply.arrayBuffer()),
      });
    } catch (error) {
      fail(error);
      await route.abort('blockedbyclient').catch(() => {});
    }
  });
}

async function audit(page, checkChat = false) {
  const state = await page.evaluate(() => ({
    url: location.href,
    referrer: document.referrer,
    history: history.state,
    cookies: document.cookie,
    local: { ...localStorage },
    tab: { ...sessionStorage },
    navigation: performance.getEntriesByType('navigation').map((entry) => entry.name),
    resources: performance.getEntriesByType('resource').map((entry) => entry.name),
  }));
  clean(JSON.stringify(state), 'browser state', checkChat ? [sessionId, wallText] : [wallText]);
  assert(!JSON.stringify(state.local).includes(sessionId), 'Chat session escaped tab storage');
  assert(!state.cookies.includes('__Host-nau-'), 'Browser JS can read a sign-in cookie');
  assert(!state.url.includes('?'), 'Reader retained a query');
  count('privacy checkpoints');
}

async function run(context, page) {
  const at = (selector) => page.locator(selector);
  const click = (selector) => (mobile ? at(selector).tap() : at(selector).click());
  const contains = async (selector, text) =>
    at(selector).filter({ hasText: text }).first().waitFor();
  async function reader(path) {
    await page.waitForURL(site + path);
    await at('#panel[data-route="' + path + '"] .reader').waitFor();
    assert(
      await at('.reader').evaluate((element) => element.scrollWidth <= element.clientWidth + 1),
      'Reader overflow at ' + path
    );
  }
  async function visit(path) {
    await click('#directory');
    await click('#guide-links a[data-path="' + path + '"]');
    await reader(path);
  }
  async function fill(form, values) {
    for (const [name, value] of Object.entries(values))
      await at(form + ' [name="' + name + '"]').fill(value);
  }
  await page.goto(site + '/', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  await at('#world.live canvas[data-frames]').waitFor({ timeout: 25000 });
  assert(
    await at('audio')
      .first()
      .evaluate((audio) => audio.paused)
  );
  await visit('/contact');
  await fill('#contact', { name: 'Test Visitor', email: visitor, message: contact });
  await click('#contact .btn');
  await contains('#contact output', /unavailable|verification failed/i);
  assert(!counters['POST contact']);
  assert.equal(await at('#contact textarea').inputValue(), contact);
  await click('#contact .btn');
  await contains('#contact output', /message was sent/i);
  assert.equal(await at('#contact textarea').inputValue(), '');
  await audit(page);

  await click('#content a[data-path="/contact/meeting"]');
  await reader('/contact/meeting');
  async function select(slot) {
    await click('#call-picker [data-day="' + slot.date + '"]:enabled');
    await click('#call-picker [data-slot="' + slot.id + '"]');
    await contains('.call-status', slot.startTime);
  }
  await select(time);
  await fill('#book', { name: 'Test Visitor', email: visitor, phone, notes });
  await click('#book .btn');
  await contains('.call-status', /taken/i);
  await select(replacement);
  assert.equal(await at('#book [name=notes]').inputValue(), notes);
  await click('#book .btn');
  await contains('.call-status', /Pending approval/);
  assert.equal(counters['POST bookings'], 2);
  await audit(page);

  await visit('/chat');
  await at('#ask input').fill('Show a meeting');
  await at('#ask input').press('Enter');
  await contains('#thread .answer strong', 'Your options');
  assert.equal(await at('#thread em').count(), 0);
  assert.equal(await at('#thread [data-decision=yes]').count(), 0);
  await click('#thread [data-assistant-slot]');
  await contains('#thread .pending-action strong', '14:00 WIB');
  await click('#thread [data-decision=yes]');
  await contains('#thread .answer', 'Meeting request received.');
  assert.equal(await at('#thread [data-decision]').count(), 0);
  await audit(page);
  await visit('/links');
  await contains('.social-state', /saved links/i);
  await click('.social-state button');
  const profileLink = at('.social-profiles').getByRole('link', { name: /Code profile · GitHub/i });
  await profileLink.waitFor();
  assert.equal(await profileLink.innerText(), 'GitHub');
  assert.equal(await profileLink.getAttribute('href'), 'https://github.com/fixture-user');
  assert.equal(await at('.social-lists a').count(), 2);
  await click('.social-lists [data-path="/ngl"]');
  await reader('/ngl');
  await at('#ngl-text').fill(anonymous);
  await click('#ngl-form .btn');
  await contains('.ngl-result h2', 'Message sent.');
  assert.equal(await at('#ngl-text').inputValue(), '');
  await audit(page);
  await visit('/chat');
  await contains('#thread .answer', 'Meeting request received.');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await reader('/chat');
  await contains('#thread .answer', 'Meeting request received.');
  assert.equal(await at('#thread [data-decision]').count(), 0);
  await click('.ai-flow [data-clear]');
  await audit(page, true);

  // A forged callback has no state cookie and must not reach Admin sync.
  await page.goto(
    site +
      '/api/auth/callback?state=' +
      crypto.randomUUID() +
      '&guestbook_sync=1&guestbook_token=forged',
    { waitUntil: 'domcontentloaded' }
  );
  await reader('/auth/error');
  assert(!counters['POST auth/sync']);
  await audit(page, true);
  async function tryLogin() {
    await click('#content a[data-path="/auth/sign-in"]');
    await reader('/auth/sign-in');
    await click('#content a[href="/api/auth/guestbook-start"]');
  }
  await tryLogin();
  await reader('/auth/error');
  assert.equal(counters['OAuth completion'], 1);
  assert(!counters['POST auth/sync']);
  assert(!(await context.cookies(site)).some((c) => c.name.startsWith('__Host-nau-')));
  await audit(page, true);
  await tryLogin();
  await reader('/guestbook');
  await at('#note textarea').waitFor();
  const cookies = await context.cookies(site);
  const auth = cookies.find((item) => item.name === '__Host-nau-session');
  assert(
    auth &&
      auth.secure &&
      auth.httpOnly &&
      auth.sameSite === 'Lax' &&
      auth.path === '/' &&
      auth.domain === new URL(site).hostname
  );
  assert(!cookies.some((item) => item.name === '__Host-nau-state'));
  clean(JSON.stringify(cookies), 'sealed cookies');
  await audit(page, true);
  const photo = at('#notes .wall-portrait img').first();
  await photo.scrollIntoViewIfNeeded();
  await photo.evaluate((img) => img.decode());
  assert.equal(await photo.getAttribute('src'), avatar);
  await contains('#notes time', '25 Dec 2026');
  await at('#note textarea').fill(wallText);
  await click('#note .btn');
  await contains('#notes .wall-entry p', wallText);
  assert.equal(await at('#notes em').count(), 0);
  await click('#logout');
  await at('#content a[data-path="/auth/sign-in"]').waitFor();
  assert(!(await context.cookies(site)).some((c) => c.name.startsWith('__Host-nau-')));
  await audit(page, true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await reader('/guestbook');
  assert.equal(await at('#note').count(), 0);
  await contains('#notes .wall-entry p', wallText);
  await audit(page, true);

  for (const route of ['contact', 'messages', 'rag/chat/confirm', 'auth/sync', 'guestbook'])
    assert.equal(counters['POST ' + route], 1, 'Unexpected count for ' + route);
  assert.equal(
    counters['POST rag/chat'],
    2,
    'Replaying the transcript must not resubmit a message'
  );
  assert.equal(counters['GET links'], 2, 'Retry should request the links exactly once');
  assert(counters.avatar >= 1);
  assert.equal(counters['OAuth completion'], 2);
  assert.equal(counters['challenge contact'], 2);
  assert.equal(counters['challenge booking'], 2);
  assert.equal(counters['challenge ngl-message'], 1);
  assert.equal(counters['challenge guestbook'], 1);
  assert.equal(counters['handled failures'], 2);
  assert.equal(proofs.size, 0, 'Unconsumed Turnstile proof');
  for (const path of ['/contact', '/contact/meeting', '/chat', '/links', '/ngl', '/guestbook'])
    assert(
      analytics.some((e) => e.page === path && e.eventType === 'pageview'),
      'Missing pageview for ' + path
    );
}

// Snapshot once so parallel builds cannot change the browser graph mid-flow.
const root = await mkdtemp(join(tmpdir(), 'nau-journey-'));
const originalFetch = globalThis.fetch;
let browser;
try {
  const build = process.env.JOURNEY_DIST
    ? resolve(process.env.JOURNEY_DIST)
    : new URL('../../prototype/dist/', import.meta.url);
  await cp(build, root, { recursive: true });
  const fatal = Promise.withResolvers();
  const fail = (error) => fatal.reject(error);
  globalThis.fetch = async (...args) => {
    try {
      return await fakeAdmin(...args);
    } catch (error) {
      fail(error);
      throw error;
    }
  };
  const workerPath = join(root, '_worker.js');
  const entry = (await stat(workerPath)).isDirectory() ? join(workerPath, 'index.js') : workerPath;
  const worker = (await import(pathToFileURL(entry))).default;
  assert.equal(typeof worker?.fetch, 'function', 'Expected an advanced-mode Pages Worker');
  const env = {
    PUBLIC_SITE_URL: site,
    ADMIN_API_URL: admin,
    ENABLE_WRITES: 'true',
    GUESTBOOK_SESSION_KEY: crypto.randomUUID(),
    PUBLIC_TURNSTILE_SITE_KEY: siteKey,
    ASSETS: await localAssets(root),
  };
  browser = await launch();
  const context = await browser.newContext({
    ...profile(...(mobile ? [390, 844] : [1280, 800])),
    offline: true,
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror', fail);
  page.on('console', (message) => {
    try {
      clean(message.text(), 'console');
      if (message.type() === 'error')
        assert(
          /Failed to load resource: the server responded with a status of (409|503)/i.test(
            message.text()
          ),
          'Unexpected Chromium console error: ' + message.text().slice(0, 175)
        );
    } catch (error) {
      fail(error);
    }
  });
  await intercept(context, page, worker, env, fail);
  await Promise.race([run(context, page), fatal.promise]);
  console.log(
    JSON.stringify({
      browser: browser.version(),
      viewport: page.viewportSize(),
      offline: true,
      ok: true,
      visits: analytics.length,
      counters,
    })
  );
} finally {
  await browser?.close();
  globalThis.fetch = originalFetch;
  await rm(root, { recursive: true, force: true });
}
