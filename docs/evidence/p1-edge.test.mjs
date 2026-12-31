// Synthetic fixtures only. Bun exercises source; Node exercises the Pages bundle
// in memory because the shared TypeScript package uses extensionless imports.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const source = new URL('../../prototype/edge/worker.js', import.meta.url);
const moduleUrl = process.versions.bun
  ? source.href
  : 'data:text/javascript;base64,' +
    execFileSync('bun', [
      'build',
      fileURLToPath(source),
      '--target=browser',
      '--format=esm',
      '--minify',
    ]).toString('base64');
const { default: worker } = await import(moduleUrl);
const site = 'https://3d.naufalrf.net',
  admin = 'https://admin.naufalrf.net',
  base = admin + '/api/v1/public/';
const local = 'http://127.0.0.1:4430';
const env = {
  PUBLIC_SITE_URL: site,
  ADMIN_API_URL: admin,
  ENABLE_WRITES: 'true',
  PUBLIC_TURNSTILE_SITE_KEY: 'synthetic-site-key',
  GUESTBOOK_SESSION_KEY: 'synthetic-session-key-for-this-test-only',
  PUBLIC_CURSOR_WS_URL: 'wss://admin.naufalrf.net/presence/ws',
};
const bearer = 'synthetic-signed-guestbook-bearer';
const email = 'synthetic@example.invalid';
const contact = { email, name: 'Test', message: 'Test message', turnstileToken: 'captcha' };
const entry = { message: 'Visitor entry', turnstileToken: 'captcha' };
const confirmation = { sessionId: 'session', actionId: 'action', confirm: false };
const injected = {
  authorization: 'Bearer secret',
  cookie: 'private=cookie',
  referer: site + '/?guestbook_token=' + bearer,
  'x-forwarded-for': '192.0.2.66',
  'x-real-ip': '192.0.2.67',
  'x-service-token': 'private',
  'x-portfolio-timezone': 'spoofed',
};
const ok = (data) => Response.json({ success: true, data });

function check(name, scenario) {
  test(name, async () => {
    const original = globalThis.fetch;
    const mock = { calls: [], reply: () => ok({ id: 'synthetic-user' }) };
    globalThis.fetch = async (url, options) => {
      mock.calls.push({ url, ...options, body: options.body && JSON.parse(options.body) });
      return mock.reply();
    };
    try {
      await scenario(mock);
    } finally {
      globalThis.fetch = original;
    }
  });
}

function call(path, { host = site, vars = {}, method = 'GET', headers = {}, body, ip } = {}) {
  const request = new Request(host + path, { method, headers, body });
  if (ip) {
    Object.defineProperty(request, 'cf', { value: {} });
    request.headers.set('cf-connecting-ip', ip);
  }
  return worker.fetch(request, { ...env, ...vars });
}
function post(path, body, options = {}) {
  return call(path, {
    ...options,
    method: 'POST',
    body: typeof body === 'string' ? body : JSON.stringify(body),
    headers: {
      origin: site,
      'content-type': 'application/json; charset=utf-8',
      ...options.headers,
    },
  });
}
const session = async (options) => (await call('/api/session', options)).json();
function authCookie(response, name) {
  const value = response.headers
    .getSetCookie()
    .find((v) => v.startsWith('__Host-nau-' + name + '='));
  assert.ok(value);
  for (const flag of ['; Path=/', '; Secure', '; HttpOnly', '; SameSite=Lax'])
    assert.ok(value.includes(flag));
  assert.doesNotMatch(value, /Domain=/i);
  return value.split(';')[0];
}
async function start() {
  const response = await call('/api/auth/guestbook-start');
  assert.equal(response.status, 302);
  const signin = new URL(response.headers.get('location'));
  assert.equal(signin.origin + signin.pathname, admin + '/public-auth/signin');
  const complete = new URL(signin.searchParams.get('callbackUrl'), admin);
  assert.equal(complete.href.split('?')[0], base + 'auth/complete');
  const callback = new URL(complete.searchParams.get('returnTo'));
  assert.equal(callback.origin + callback.pathname, site + '/api/auth/callback');
  const cookie = authCookie(response, 'state');
  assert.equal(callback.searchParams.get('state'), cookie.split('=')[1]);
  for (const [name, value] of Object.entries({
    guestbook_sync: '1',
    guestbook_token: bearer,
    guestbook_email: email,
    guestbook_name: 'ignored',
    guestbook_image: 'https://invalid.test/avatar',
  }))
    callback.searchParams.set(name, value);
  return { path: callback.pathname + callback.search, cookie };
}
async function login() {
  const { path, cookie } = await start();
  return call(path, { headers: { ...injected, cookie } });
}

check(
  'session distinguishes preview reads, exact write gates and allowed presence hosts',
  async (mock) => {
    assert.deepEqual(await session(), {
      live: true,
      reads: true,
      signed: false,
      guestbookReady: true,
      siteKey: env.PUBLIC_TURNSTILE_SITE_KEY,
      socket: env.PUBLIC_CURSOR_WS_URL,
    });
    const localVars = {
      ADMIN_API_URL: 'http://localhost:3001',
      PUBLIC_CURSOR_WS_URL: 'ws://127.0.0.1:8787/ws',
    };
    const preview = await session({ host: local, vars: localVars });
    assert.ok(preview.reads && !preview.live && !preview.guestbookReady);
    assert.equal(preview.socket, localVars.PUBLIC_CURSOR_WS_URL);
    assert.equal((await session({ vars: localVars })).socket, '');
    for (const value of [
      'ws://127.0.0.1:99999/ws',
      'ws://127.0.0.1:8787/ws?q=1',
      'wss://invalid.test/ws',
      'wss://admin.naufalrf.net/presence/ws#x',
    ]) {
      assert.equal(
        (await session({ host: local, vars: { PUBLIC_CURSOR_WS_URL: value } })).socket,
        ''
      );
    }
    for (const vars of [
      { ENABLE_WRITES: true },
      { PUBLIC_SITE_URL: site + '/' },
      { ADMIN_API_URL: admin + '@invalid.test' },
      { ADMIN_API_URL: '' },
    ])
      assert.equal((await session({ vars })).live, false);
    assert.equal((await session({ vars: { GUESTBOOK_SESSION_KEY: '' } })).guestbookReady, false);
    assert.equal(
      (await session({ vars: { PUBLIC_TURNSTILE_SITE_KEY: '' } })).guestbookReady,
      false
    );
    assert.equal(mock.calls.length, 0);
  }
);

check(
  'read routes preserve JSON envelopes and strip credentials, referrer and spoofed address chains',
  async (mock) => {
    const body = { success: true, data: { example: 'public' } };
    mock.reply = () =>
      Response.json(body, {
        headers: {
          'Set-Cookie': 'private=abc',
          'X-Internal': 'hidden',
          'Access-Control-Allow-Origin': '*',
        },
      });
    for (const route of [
      'about',
      'projects',
      'projects/ink-board',
      'blogs',
      'achievements',
      'guestbook',
      'bookings/available?days=21',
    ]) {
      const response = await call('/api/' + route, { headers: injected, ip: '192.0.2.10' });
      assert.deepEqual(await response.json(), body);
      for (const h of ['set-cookie', 'x-internal', 'access-control-allow-origin'])
        assert.equal(response.headers.get(h), null);
      assert.match(response.headers.get('cache-control'), /no-store/);
      const sent = mock.calls.at(-1);
      assert.equal(sent.url, base + route);
      assert.equal(sent.method, 'GET');
      assert.equal(sent.redirect, 'manual');
      assert.equal(sent.headers.get('x-forwarded-for'), '192.0.2.10');
      for (const h of Object.keys(injected))
        if (h !== 'x-forwarded-for') assert.equal(sent.headers.get(h), null);
    }
    await call('/api/about', {
      host: local,
      vars: { ADMIN_API_URL: 'http://127.0.0.1:9999' },
      headers: { 'cf-connecting-ip': '192.0.2.77' },
    });
    assert.equal(mock.calls.at(-1).url, 'http://127.0.0.1:9999/api/v1/public/about');
    assert.equal(mock.calls.at(-1).headers.get('x-forwarded-for'), null);
    mock.reply = () =>
      Response.json({ success: false, error: { message: 'Not found' } }, { status: 404 });
    assert.equal((await call('/api/projects/missing')).status, 404);
  }
);

check(
  'unexpected APIs, methods, guestbook identity fields and query injection never reach Admin',
  async (mock) => {
    for (const path of [
      '/api',
      '/api/analytics',
      '/api/auth/sync',
      '/api/auth/guestbook-start?callbackUrl=//invalid.test',
      '/api/about?x=1',
      '/api/session?x=1',
      '/api/projects?limit=3',
      '/api/bookings/available?days=21&days=15',
      '/api/bookings/available?days=14',
      '/api/projects/%2fadmin',
      '/api/projects/a/b',
      '/api/projects/a%3Fb',
      '/api/__proto__',
    ]) {
      assert.ok((await call(path)).status >= 400, path);
    }
    for (const data of [
      { guestbookToken: bearer },
      { email },
      { user: { id: 'one' } },
      { name: 'Test' },
      { userId: 'user' },
    ]) {
      assert.equal((await post('/api/guestbook', { ...entry, ...data })).status, 400);
    }
    assert.equal((await post('/api/guestbook', entry)).status, 401);
    assert.equal((await post('/api/analytics', {})).status, 400);
    assert.equal((await call('/api/about', { method: 'DELETE' })).status, 404);
    assert.equal((await call('/api/about', { vars: { ADMIN_API_URL: '' } })).status, 503);
    assert.equal(mock.calls.length, 0);
  }
);

check(
  'only same-origin opt-in JSON writes with explicit form verification are forwarded',
  async (mock) => {
    for (const opts of [
      { host: local },
      { host: 'https://preview.pages.dev' },
      { vars: { ENABLE_WRITES: 'false' } },
      { vars: { PUBLIC_SITE_URL: 'https://naufalrf.net' } },
      { headers: { origin: 'null' } },
      { headers: { origin: site + '.invalid.test' } },
    ]) {
      assert.equal((await post('/api/contact', contact, opts)).status, 403);
    }
    assert.equal((await call('/api/contact', { method: 'POST', body: '{}' })).status, 403);
    assert.equal(
      (await post('/api/contact', contact, { headers: { 'content-type': 'text/plain' } })).status,
      415
    );
    for (const data of [
      '[1]',
      '{bad',
      null,
      { ...contact, turnstileToken: ' ' },
      { ...contact, timezone: 'Invalid/Zone' },
      { ...contact, timezone: 'UTC\r\nX-Injected: yes' },
      { ...contact, extra: 'x' },
    ]) {
      assert.equal((await post('/api/contact', data)).status, 400);
    }
    for (const [route, data] of [
      ['contact', contact],
      ['bookings', { slotId: 'a', name: 'Test', email, turnstileToken: 'captcha' }],
      ['guestbook', entry],
    ]) {
      assert.equal(
        (await post('/api/' + route, data, { vars: { PUBLIC_TURNSTILE_SITE_KEY: '' } })).status,
        503
      );
      assert.equal(
        (await post('/api/' + route, { ...data, turnstileToken: undefined })).status,
        400
      );
    }
    assert.equal(mock.calls.length, 0);
  }
);

check(
  'contact and booking forward visitor timezone, allowlisted data and original conflict status',
  async (mock) => {
    for (const [route, source, data] of [
      ['contact', '/contact', { ...contact, subject: 'Question' }],
      [
        'bookings',
        '/contact/meeting',
        {
          slotId: 'open',
          name: 'Test',
          email,
          phone: '000',
          notes: 'Hello',
          turnstileToken: 'captcha',
        },
      ],
    ]) {
      const body = { ...data, timezone: 'America/Denver' };
      mock.reply = () =>
        Response.json(
          { success: false, error: { message: 'Slot already claimed.' } },
          { status: 409 }
        );
      const response = await post('/api/' + route, body, { headers: injected, ip: '2001:db8::1' });
      assert.equal(response.status, 409);
      assert.equal((await response.json()).error.message, 'Slot already claimed.');
      const sent = mock.calls.at(-1);
      assert.equal(sent.url, base + route);
      assert.deepEqual(sent.body, body);
      assert.equal(sent.headers.get('x-portfolio-source-app'), 'public-astro');
      assert.equal(sent.headers.get('x-portfolio-source-path'), source);
      assert.equal(sent.headers.get('x-portfolio-timezone'), body.timezone);
      assert.equal(sent.headers.get('x-forwarded-for'), '2001:db8::1');
      for (const h of ['referer', 'cookie', 'authorization', 'x-service-token'])
        assert.equal(sent.headers.get(h), null);
    }
  }
);

check(
  'chat and confirmation have separate bounds, allow explicit rejection and throttle spoofed chains',
  async (mock) => {
    for (const [path, body, limit] of [
      ['rag/chat', { message: 'Hello', sessionId: 'session' }, 12],
      ['rag/chat/confirm', confirmation, 6],
    ]) {
      const answer = { message: 'Hello', success: true };
      mock.reply = () => Response.json(answer);
      for (let n = 0; n <= limit; n++) {
        const response = await post(
          '/api/' + path,
          { ...body, timezone: 'Asia/Jakarta' },
          { ip: '192.0.2.15', headers: { 'x-forwarded-for': '192.0.2.' + n } }
        );
        assert.equal(response.status, n === limit ? 429 : 200);
        assert.equal(response.headers.get('x-ratelimit-limit'), String(limit));
        if (n < limit) {
          assert.deepEqual(await response.json(), answer);
          assert.deepEqual(mock.calls.at(-1).body, body);
          assert.equal(mock.calls.at(-1).url, base + path);
        } else assert.ok(Number(response.headers.get('retry-after')) > 0);
      }
    }
    assert.equal(mock.calls.length, 18);
    const ip = '192.0.2.16';
    assert.equal(
      (await post('/api/rag/chat/confirm', { ...confirmation, confirm: 'false' }, { ip })).status,
      400
    );
    assert.equal((await post('/api/rag/chat', { message: 'x'.repeat(17000) }, { ip })).status, 413);
    assert.equal((await post('/api/rag/chat', { message: 'Hello' }, { ip })).status, 200);
  }
);

check(
  'callback sync verifies only the bearer, sets an opaque cookie and never exposes profile or submission metadata',
  async (mock) => {
    const loginResponse = await login();
    assert.equal(loginResponse.headers.get('location'), site + '/guestbook');
    assert.equal(loginResponse.headers.get('referrer-policy'), 'no-referrer');
    assert.match(loginResponse.headers.get('cache-control'), /no-store/);
    assert.equal(authCookie(loginResponse, 'state'), '__Host-nau-state=');
    const cookie = authCookie(loginResponse, 'session');
    assert.ok(loginResponse.headers.getSetCookie().some((v) => v.includes('Max-Age=1800')));
    assert.ok(!cookie.includes(bearer) && !cookie.includes(email));
    const sent = mock.calls[0];
    assert.equal(sent.url, base + 'auth/sync');
    assert.deepEqual(sent.body, { guestbookToken: bearer });
    assert.equal(sent.headers.get('referer'), null);
    assert.equal(sent.headers.get('cookie'), null);
    const options = { headers: { cookie } };
    assert.equal((await session(options)).signed, true);
    mock.reply = () =>
      ok({
        id: 'post',
        ...entry,
        createdAt: 'synthetic',
        ipAddress: '192.0.2.99',
        metadata: {},
        user: { id: 'one', name: 'Visitor', email },
      });
    const response = await post('/api/guestbook', entry, options);
    assert.equal(response.status, 200);
    assert.deepEqual((await response.json()).data, {
      id: 'post',
      message: entry.message,
      createdAt: 'synthetic',
      user: { name: 'Visitor', image: null },
    });
    assert.deepEqual(mock.calls[1].body, { ...entry, guestbookToken: bearer });
    assert.equal(mock.calls[1].url, base + 'guestbook');
    assert.equal(mock.calls[1].headers.get('cookie'), null);
    mock.reply = () =>
      Response.json({ success: false, error: { message: 'expired' } }, { status: 401 });
    assert.equal(
      authCookie(await post('/api/guestbook', entry, options), 'session'),
      '__Host-nau-session='
    );
    const logout = await post('/api/auth/logout', {}, options);
    assert.equal(authCookie(logout, 'session'), '__Host-nau-session=');
    assert.equal(authCookie(logout, 'state'), '__Host-nau-state=');
    assert.equal(mock.calls.length, 3);
  }
);

check(
  'callback errors and duplicate fields always redirect cleanly, no identity from the query is trusted',
  async (mock) => {
    const { cookie, path } = await start();
    const wrong = (await start()).cookie;
    assert.notEqual(cookie, wrong);
    for (const [value, query] of [
      ['', path],
      [wrong, path],
      [cookie, path + '&guestbook_token=duplicate'],
      [cookie, path + '&next=//invalid.test'],
      [cookie, path.replace('guestbook_sync=1', 'guestbook_sync=0')],
      [cookie, path.replace(bearer, '')],
    ]) {
      const response = await call(query, { headers: { cookie: value } });
      assert.equal(response.status, 302);
      assert.equal(response.headers.get('location'), site + '/auth/error');
      assert.equal(authCookie(response, 'state'), '__Host-nau-state=');
      assert.equal(await response.text(), '');
    }
    assert.equal(mock.calls.length, 0);
    for (const reply of [
      () => Response.json({ success: false }, { status: 401 }),
      () => Response.redirect('https://invalid.test'),
      () => {
        throw new Error(bearer);
      },
    ]) {
      mock.reply = reply;
      const response = await login();
      assert.equal(response.headers.get('location'), site + '/auth/error');
      assert.equal(response.headers.getSetCookie().length, 1);
    }
    assert.equal(
      (await call('/api/auth/guestbook-start', { vars: { GUESTBOOK_SESSION_KEY: '' } })).status,
      503
    );
  }
);

check(
  'session expiry, tampering, duplicate cookies and key rotation all fail closed',
  async (mock) => {
    const cookie = authCookie(await login(), 'session');
    const options = { headers: { cookie } };
    assert.equal(
      (
        await session({
          ...options,
          vars: { GUESTBOOK_SESSION_KEY: 'unrelated key material for testing only' },
        })
      ).signed,
      false
    );
    const dot = cookie.indexOf('.') + 1;
    const tampered =
      cookie.slice(0, dot) + (cookie[dot] === 'A' ? 'B' : 'A') + cookie.slice(dot + 1);
    for (const value of [
      tampered,
      cookie + '; ' + cookie,
      cookie + '.junk',
      '__Host-nau-session=' + bearer,
    ]) {
      assert.equal((await session({ headers: { cookie: value } })).signed, false);
    }
    const now = Date.now;
    try {
      Date.now = () => now() + 31 * 60 * 1000;
      assert.equal((await session(options)).signed, false);
      assert.equal((await post('/api/guestbook', entry, options)).status, 401);
    } finally {
      Date.now = now;
    }
    assert.equal(mock.calls.length, 1);
  }
);

check(
  'asset requests never receive callback fields or cookies, including malformed callbacks',
  async (mock) => {
    const seen = [];
    const vars = {
      ASSETS: {
        fetch(request) {
          seen.push(request);
          return new Response('asset');
        },
      },
    };
    for (const path of [
      '/?guestbook_token=' + bearer,
      '/guestbook?guestbook_email=' + email,
      '/about?g%75estbook_sync=1&x=1',
      '//invalid.test/?guestbook_Name=Test',
    ]) {
      const response = await call(path, { vars, headers: injected });
      const destination = new URL(response.headers.get('location'));
      assert.equal(destination.origin, site);
      assert.equal(destination.search, '');
      assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
    }
    assert.equal(seen.length, 0);
    assert.equal(
      await (await call('/assets/scene.js', { vars, headers: injected })).text(),
      'asset'
    );
    for (const key of Object.keys(injected)) assert.equal(seen[0].headers.get(key), null);
    const offsite = { ASSETS: { fetch: () => Response.redirect('https://invalid.test') } };
    assert.equal((await call('/about', { vars: offsite })).status, 502);
    assert.equal(mock.calls.length, 0);
  }
);

check(
  'timeouts and malformed or redirecting upstream replies do not reflect private details',
  async (mock) => {
    const delays = [];
    const timer = globalThis.setTimeout;
    try {
      globalThis.setTimeout = (cb, ms, ...args) => {
        delays.push(ms);
        return timer(cb, ms, ...args);
      };
      mock.reply = () => {
        throw new DOMException(bearer, 'AbortError');
      };
      for (const response of [
        await call('/api/about'),
        await post('/api/rag/chat', { message: 'Test' }, { ip: '192.0.2.80' }),
      ]) {
        assert.equal(response.status, 504);
        assert.ok(!(await response.text()).includes(bearer));
      }
    } finally {
      globalThis.setTimeout = timer;
    }
    assert.ok(delays.includes(5000) && delays.includes(75000));
    for (const reply of [
      () => new Response('invalid ' + bearer),
      () => Response.redirect('https://invalid.test'),
      () => {
        throw new Error(bearer);
      },
    ]) {
      mock.reply = reply;
      const response = await call('/api/projects');
      assert.equal(response.status, 502);
      assert.ok(!(await response.text()).includes(bearer));
    }
  }
);

check('Pages routes isolate build files and preserve HTML 404 status',async mock=>{
  const vars={ASSETS:{fetch:()=>new Response('<!doctype html>',{headers:{'Content-Type':'text/html; charset=utf-8'}})}};
  for(const path of ['/','/projects/demo','/about/','/guestbook','/contact/meeting','/playground/knot','/ngl','/links']){
    const response=await call(path,{vars});
    assert.equal(response.status,200,path);
    assert.equal(response.headers.get('Referrer-Policy'),'no-referrer');
  }
  for(const path of ['/404','/missing','/auth/fake','/playground/unknown']){
    const response=await call(path,{vars});
    assert.equal(response.status,404,path);
    assert.equal(await response.text(),'<!doctype html>');
  }
  for(const path of ['/_worker.js','/edge/worker.js','/wrangler.toml','/build-pages.mjs','/package.json']){
    const response=await call(path,{vars});
    assert.equal(response.status,404,path);
    assert.equal(response.headers.get('Content-Type').split(';')[0],'application/json');
  }
  assert.equal(mock.calls.length,0);
});

check('analytics allows only fixed page labels and actions, even for forged callers', async mock=>{
  for(const bad of [
    {page:'/guestbook?guestbook_token='+bearer, action:'view'},
    {page:'/auth/sign-in', action:'view'}, {page:'/projects/'+bearer,action:'view'},
    {page:'/',action:'view',url:email},
    {page:'/contact',action:email}, {page:'/',action:'view',data:{token:bearer}}
  ])assert.equal((await post('/api/analytics',bad)).status,400);
  assert.equal(mock.calls.length,0);
  const response=await post('/api/analytics',{page:'/projects/[slug]',action:'view',timezone:'Asia/Jakarta'},{headers:injected});
  assert.equal(response.status,200);
  const sent=mock.calls[0];
  assert.deepEqual(sent.body,{page:'/projects/[slug]',eventType:'pageview',entityType:'page'});
  assert.equal(sent.headers.get('referer'),null);
  assert.equal(sent.headers.get('x-portfolio-source-path'),'/projects/[slug]');
  assert.equal(sent.headers.get('x-portfolio-timezone'),'Asia/Jakarta');
  assert.ok(!JSON.stringify(sent).includes(bearer));
});

check('Links, profile and anonymous submissions only expose the public fields',async mock=>{
  const privateLink={platform:'website',label:'Chat',url:'https://wa.me/00000000000'};
  const safe={platform:'github',label:'GitHub',url:'https://github.com/test'};
  mock.reply=()=>ok({socialLinks:[safe,privateLink]});
  const about=(await (await call('/api/about')).json()).data;
  assert.deepEqual(about.socialLinks,[{platform:'github',url:safe.url}]);
  mock.reply=()=>ok([privateLink,safe]);
  const links=(await (await call('/api/links')).json()).data;
  assert.equal(links.length,1);assert.equal(links[0].url,safe.url);
  mock.reply=()=>ok({success:true,content:'not for browser'});
  const data={content:'  anonymous  ',turnstileToken:'captcha'};
  assert.equal((await post('/api/messages',{...data,content:'  '})).status,400);
  assert.equal((await post('/api/messages',{...data,email})).status,400);
  const sent=await post('/api/messages',data);
  assert.deepEqual(await sent.json(),{success:true,data:{success:true}});
  assert.deepEqual(mock.calls.at(-1).body,{content:'anonymous',turnstileToken:'captcha'});
  assert.equal(mock.calls.at(-1).headers.get('x-portfolio-source-path'),'/ngl');
});
