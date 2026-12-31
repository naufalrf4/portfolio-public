// No deployment, external site, credentials or installed browser are needed.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const base = new URL('../../prototype/', import.meta.url);
const live = 'https://3d.naufalrf.net';
const active = {
  live: true,
  reads: true,
  signed: true,
  guestbookReady: true,
  siteKey: 'test-key',
  socket: '',
};
const offline = {
  live: false,
  reads: false,
  signed: false,
  guestbookReady: false,
  siteKey: '',
  socket: '',
};
const denied = (status) => (error) =>
  error.status === status && !error.message.includes('sentinel');
const aborted = (error) => error.name === 'AbortError';
const ok = (data) => Response.json({ success: true, data });
let sequence = 0;
function client(name, run) {
  test(name, async () => {
    const names = ['fetch', 'location', 'document', 'turnstile'];
    const saved = names.map((name) => Object.getOwnPropertyDescriptor(globalThis, name));
    const mock = { calls: [], session: active, reply: () => ok({}) };
    try {
      globalThis.location = new URL(live);
      globalThis.fetch = async (path, init) => {
        mock.calls.push({ path, ...init });
        return path === '/api/session' ? Response.json(mock.session) : mock.reply();
      };
      // Bun collapses query suffixes on file: URLs. A relative specifier gives
      // each independent browser fixture its own memoized session.
      const api = await import('../../prototype/api.js?case=' + sequence++);
      await run(api, mock);
    } finally {
      names.forEach((key, i) =>
        saved[i] ? Object.defineProperty(globalThis, key, saved[i]) : delete globalThis[key]
      );
    }
  });
}
client(
  'portable file mode stays offline and never loads a verification script',
  async (api, mock) => {
    globalThis.location = new URL('file:///portfolio.html');
    assert.deepEqual(await api.session(), offline);
    await assert.rejects(api.read('/about'), denied(503));
    await assert.rejects(api.send('/contact', {}), denied(403));
    await assert.rejects(api.challenge({}, 'booking'), denied(503));
    assert.equal(mock.calls.length, 0);
  }
);
client(
  'session is memoized and preview cannot promote itself to live writes',
  async (api, mock) => {
    globalThis.location = new URL('http://127.0.0.1:4187');
    const [first, second] = await Promise.all([api.session(), api.session()]);
    assert.equal(first, second);
    assert.deepEqual(first, { ...offline, reads: true, siteKey: active.siteKey });
    await assert.rejects(api.send('/contact', {}), denied(403));
    await assert.rejects(api.challenge({}, 'contact'), denied(503));
    assert.equal(mock.calls.length, 1);
    mock.reply = () => ok({ projects: [{ slug: 'example' }] });
    assert.deepEqual(await api.read('/projects'), { projects: [{ slug: 'example' }] });
  }
);
client(
  'unsupported destinations, nested paths and query injection never trigger a request',
  async (api, mock) => {
    for (const path of [
      '//invalid.test',
      'https://invalid.test',
      '/api/projects',
      '/projects/a/b',
      '/projects/%2f',
      '/projects?limit=1',
      '/bookings/available?days=21&extra=1',
      '/auth/sync',
    ]) {
      await assert.rejects(api.read(path), denied(404));
      await assert.rejects(api.send(path, {}), denied(404));
    }
    await assert.rejects(api.challenge({}, 'bookings'), denied(400));
    assert.equal(mock.calls.length, 0);
  }
);
client(
  'reads unwrap the public envelope, writes add the visitor zone and chat keeps its raw action response',
  async (api, mock) => {
    mock.reply = () => ok({ sample: true });
    for (const path of [
      '/about',
      '/projects',
      '/projects/ink-board',
      '/guestbook',
      '/blogs',
      '/achievements',
      '/bookings/available?days=21',
      '/links',
    ]) {
      assert.deepEqual(await api.read(path), { sample: true });
      assert.equal(mock.calls.at(-1).path, '/api' + path);
    }
    const result = { sessionId: 'abc', message: 'Test', suggestedActions: [] };
    mock.reply = () => Response.json(result);
    assert.deepEqual(await api.send('/rag/chat', { message: 'Hello' }), result);
    mock.reply = () => Response.json({ success: false, message: 'Cancelled' });
    assert.deepEqual(
      await api.send('/rag/chat/confirm', { sessionId: 'abc', actionId: 'slot', confirm: false }),
      { success: false, message: 'Cancelled' }
    );
    const sent = mock.calls.at(-1);
    assert.equal(sent.method, 'POST');
    assert.equal(sent.headers['Content-Type'], 'application/json');
    assert.deepEqual(JSON.parse(sent.body), {
      sessionId: 'abc',
      actionId: 'slot',
      confirm: false,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
    for (const call of mock.calls) {
      assert.equal(call.mode, 'same-origin');
      assert.equal(call.credentials, 'same-origin');
      assert.equal(call.referrerPolicy, 'no-referrer');
      assert.equal(call.redirect, 'error');
      assert.equal(call.cache, 'no-store');
    }
    mock.reply = () => Response.json({ success: true });
    await api.send('/auth/logout', {});
    assert.equal((await api.session()).signed, false);
    await assert.rejects(api.send('/guestbook', {}), denied(401));
  }
);
client(
  'private reply text and transport errors stay out of visible errors, expired identity is cleared',
  async (api, mock) => {
    mock.reply = () =>
      Response.json(
        { success: false, error: { message: 'sentinel', code: 'RATE_LIMITED' } },
        { status: 429 }
      );
    await assert.rejects(
      api.send('/rag/chat', { message: 'hello' }),
      (e) => denied(429)(e) && e.code === 'RATE_LIMITED'
    );
    mock.reply = () => new Response('<html>sentinel</html>');
    await assert.rejects(api.read('/projects'), denied(502));
    mock.reply = () => {
      throw Object.assign(new Error('sentinel'), { status: 451 });
    };
    await assert.rejects(api.read('/projects'), denied(0));
    mock.reply = () => Response.json({ error: { message: 'sentinel' } }, { status: 401 });
    await assert.rejects(api.send('/guestbook', { message: 'hello' }), denied(401));
    assert.equal((await api.session()).signed, false);
  }
);
client(
  'one aborted reader leaves shared session discovery intact and cancels only its own fetch',
  async (api, mock) => {
    const controller = new AbortController();
    let release;
    globalThis.fetch = () =>
      new Promise((resolve) => {
        release = resolve;
      });
    const blocked = api.read('/projects', controller.signal);
    controller.abort();
    await assert.rejects(blocked, aborted);
    release(Response.json(active));
    assert.deepEqual(await api.session(), active);
    const reader = new AbortController();
    globalThis.fetch = async (path, { signal }) =>
      new Promise((resolve, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason), { once: true });
        reader.abort();
      });
    await assert.rejects(api.read('/about', reader.signal), aborted);
    await assert.rejects(api.send('/contact', {}, reader.signal), aborted);
    assert.equal(mock.calls.length, 0);
  }
);
client(
  'Turnstile is explicitly loaded once and every solved, expired or cancelled widget is removed',
  async (api) => {
    const scripts = [],
      widgets = [],
      removed = [];
    globalThis.document = {
      createElement: () => ({}),
      head: {
        appendChild(script) {
          scripts.push(script);
          globalThis.turnstile = {
            render(element, options) {
              widgets.push(options);
              return widgets.length;
            },
            remove(id) {
              removed.push(id);
            },
          };
          script.onload();
        },
      },
    };
    const host = {};
    await api.session();
    assert.equal(scripts.length, 0);
    const wait = () => new Promise((resolve) => setTimeout(resolve, 0));
    const token = api.challenge(host, 'contact');
    await wait();
    assert.equal(
      scripts[0].src,
      'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    );
    assert.equal(widgets[0].sitekey, active.siteKey);
    assert.equal(widgets[0].action, 'contact');
    assert.equal(widgets[0]['response-field'], false);
    await assert.rejects(api.challenge(host, 'contact'), (e) => e.code === 'VERIFICATION_PENDING');
    widgets[0].callback('verified');
    assert.equal(await token, 'verified');
    const expired = api.challenge(host, 'booking');
    await wait();
    widgets[1]['expired-callback']();
    await assert.rejects(expired, denied(503));
    const controller = new AbortController();
    const cancelled = api.challenge(host, 'guestbook', controller.signal);
    await wait();
    controller.abort();
    await assert.rejects(cancelled, aborted);
    widgets[2].callback('too late');
    assert.deepEqual(removed, [1, 2, 3]);
    assert.equal(scripts.length, 1);
  }
);
client('failed verification scripts are removed and a later submission can retry', async (api) => {
  let scripts = 0,
    removed = 0;
  globalThis.document = {
    createElement: () => ({
      remove() {
        removed++;
      },
    }),
    head: {
      appendChild(script) {
        scripts++;
        script.onerror();
      },
    },
  };
  await assert.rejects(api.challenge({}, 'contact'), denied(503));
  await assert.rejects(api.challenge({}, 'contact'), denied(503));
  assert.equal(scripts, 2);
  assert.equal(removed, 2);
});

// Exercise the actual server with temporary copies of its public inputs so
// tests never write the owner's dist or restart an existing preview.
async function preview(directory, vars, run) {
  const server = spawn('node', [join(directory, 'serve.mjs')], {
    env: { PATH: process.env.PATH, PORT: '0', ...vars },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const exited = once(server, 'exit');
  try {
    const started = once(server.stdout, 'data').then(([chunk]) =>
      chunk.toString().trim().split(' ').at(-1)
    );
    const url = await Promise.race([
      started,
      exited.then(() => {
        throw new Error('Preview stopped before startup');
      }),
    ]);
    assert.match(url, /^http:\/\/127\.0\.0\.1:\d+$/);
    await run(url);
  } finally {
    if (server.exitCode === null) server.kill();
    await exited;
  }
}
test('Pages output isolates the Worker and modules, preview reads only from the configured loopback mock', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'nau-api-'));
  const seen = [];
  const admin = createServer((req, res) => {
    seen.push(req.url);
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ success: true, data: { name: 'Synthetic' } }));
  });
  try {
    admin.listen(0, '127.0.0.1');
    await once(admin, 'listening');
    const vars = {
      ADMIN_API_URL: 'http://127.0.0.1:' + admin.address().port,
      ENABLE_WRITES: 'true',
      PUBLIC_SITE_URL: live,
    };
    for (const name of ['serve.mjs', 'build-pages.mjs', 'index.html', 'api.js'])
      await copyFile(new URL(name, base), join(directory, name));
    await preview(directory, vars, async (url) => {
      assert.deepEqual(await (await fetch(url + '/api/session')).json(), offline);
      assert.equal((await fetch(url + '/api/about')).status, 503);
      assert.equal((await fetch(url + '/projects/example')).status, 200);
    });
    await mkdir(join(directory, 'dist'));
    const probe = String.raw`
      import {pagesFiles} from './build-pages.mjs';
      const files=await pagesFiles();
      const scripts=[...files].filter(([name])=>name.endsWith('.js') && name!=='_worker.js');
      for(const [,asset] of scripts){
        const code=await asset.text();
        if(/GUESTBOOK_SESSION_KEY|ADMIN_API_URL|ENABLE_WRITES|__Host-nau-|\/api\/v1\/public\//.test(code))
          throw new Error('Worker code in a browser chunk');
        for(const [,file] of code.matchAll(/["']\.\/(chunk-[\w-]+\.js)["']/g)) {
          if(!files.has(file)) throw new Error('Missing browser dependency '+file);
        }
      }
      console.log(JSON.stringify({names:[...files.keys()],worker:await files.get('_worker.js').text()}));
    `;
    const { names, worker } = JSON.parse(
      execFileSync('bun', ['--eval', probe], { cwd: fileURLToPath(base), encoding: 'utf8' })
    );
    for (const name of [
      'index.html',
      'app.js',
      '_worker.js',
      'assets/display.ttf',
      'assets/night-shift.mp3',
      'assets/face.webp',
      'assets/OFL.txt',
      'assets/THREE-LICENSE.txt',
      'assets/rooftop.hdr',
    ])
      assert.ok(names.includes(name), name);
    assert.ok(
      names.some((name) => name.startsWith('chunk-')),
      'eager scene bundle'
    );
    assert.ok(names.every((name) => !name.includes('edge/') && !/\.(mjs|toml|map|md)$/.test(name)));
    assert.doesNotMatch(worker, /\b(?:process\.env|console\.|require\()/);
    await writeFile(join(directory, 'dist', '_worker.js'), worker);
    const socket = 'ws://127.0.0.1:8090/ws';
    await preview(directory, { ...vars, PUBLIC_CURSOR_WS_URL: socket }, async (url) => {
      const session = await (await fetch(url + '/api/session')).json();
      assert.deepEqual(session, { ...offline, reads: true, socket });
      const about = await fetch(url + '/api/about');
      assert.deepEqual(await about.json(), { success: true, data: { name: 'Synthetic' } });
      for (const path of [
        '/edge/worker.js',
        '/dist/_worker.js',
        '/_worker.js',
        '/serve.mjs',
        '/build-pages.mjs',
        '/.env',
        '/wrangler.toml',
        '/package.json',
        '/api/analytics',
      ]) {
        assert.equal((await fetch(url + path)).status, 404, path);
      }
      const write = await fetch(url + '/api/contact', {
        method: 'POST',
        body: '{}',
        headers: { origin: live, 'content-type': 'application/json' },
      });
      assert.equal(write.status, 403);
      assert.equal((await fetch(url + '/api/about?extra=1')).status, 400);
      const redacted = await fetch(url + '/about?guestbook_token=sentinel', { redirect: 'manual' });
      assert.equal(redacted.headers.get('location'), '/about');
      const callback = await fetch(url + '/api/auth/callback?guestbook_token=sentinel', {
        redirect: 'manual',
      });
      assert.equal(callback.headers.get('location'), '/auth/error');
      assert.deepEqual(seen, ['/api/v1/public/about']);
    });
    const config = await readFile(new URL('wrangler.toml', base), 'utf8');
    assert.equal(config.match(/ENABLE_WRITES = "false"/g)?.length, 2);
    assert.match(config, /pages_build_output_dir = "\.\/dist"/);
    assert.doesNotMatch(config, /SECRET|SESSION_KEY|TOKEN|ENABLE_WRITES = "true"/);
  } finally {
    admin.closeAllConnections();
    admin.close();
    await rm(directory, { recursive: true, force: true });
  }
});
