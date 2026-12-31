// All fetches are synthetic. Node exercises a memory-only Worker bundle.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { linkGroups, snapshot } from '../../prototype/features/social/links.js';
import { messageText, mailbox, profileRows } from '../../prototype/features/social/contract.js';
import { mountSocial, socialPage } from '../../prototype/features/social/reader.js';
import { decorate } from '../../prototype/reader-art.js';

const source = new URL('../../prototype/edge/worker.js', import.meta.url);
const { default: worker } = await import(
  process.versions.bun
    ? source.href
    : 'data:text/javascript;base64,' +
      execFileSync('bun', [
        'build',
        fileURLToPath(source),
        '--target=browser',
        '--format=esm',
        '--minify',
      ]).toString('base64')
);
const site = 'https://3d.naufalrf.net',
  admin = 'https://admin.naufalrf.net';
const live = { reads: true, live: true, siteKey: 'synthetic-key' };
const env = {
  ADMIN_API_URL: admin,
  PUBLIC_SITE_URL: site,
  ENABLE_WRITES: 'true',
  PUBLIC_TURNSTILE_SITE_KEY: live.siteKey,
};
const draft = {
  content: '  Example note  ',
  turnstileToken: 'synthetic-verification',
  timezone: 'Asia/Jakarta',
};
const ok = (data) => Response.json({ success: true, data });
const reply = (status) =>
  Response.json({ success: false, error: { message: 'do-not-reflect' } }, { status });

function fixture(name, scenario) {
  test(name, async () => {
    const globals = ['fetch', 'location', 'turnstile', 'document'];
    const saved = globals.map((k) => Object.getOwnPropertyDescriptor(globalThis, k));
    const mock = { calls: [], reply: () => ok({ success: true }) };
    try {
      globalThis.location = new URL(site);
      globalThis.fetch = async (url, init) => {
        if (url === '/api/session') return Response.json(live);
        mock.calls.push({ url, ...init, body: init.body && JSON.parse(init.body) });
        return mock.reply(url);
      };
      await scenario(mock);
    } finally {
      globals.forEach((k, i) =>
        saved[i] ? Object.defineProperty(globalThis, k, saved[i]) : delete globalThis[k]
      );
    }
  });
}
function request(path, body, { ip = '192.0.2.7', origin = site, vars = {} } = {}) {
  const r = new Request(site + '/api/' + path, {
    method: body ? 'POST' : 'GET',
    headers: {
      origin,
      'content-type': 'application/json',
      'cf-connecting-ip': ip,
      cookie: 'hidden=private',
      authorization: 'private',
      'x-service-token': 'private',
      referer: site + '/?guestbook_token=private',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  Object.defineProperty(r, 'cf', { value: {} });
  return worker.fetch(r, { ...env, ...vars });
}

test('Links sorts, classifies and deduplicates visible rows, routing legacy destinations in-world', () => {
  const row = (label, url, order, icon) => ({ label, url, order, icon });
  const groups = linkGroups(
    [
      { ...row('Hidden', 'https://hidden.invalid', 0), visible: false },
      row('Notes', 'https://naufalrf.net/blogs/', 9),
      row('Work', 'https://naufalrf.net/projects', 5),
      row('Mirror', 'https://example.invalid/profile', 6),
      row('Code', 'https://example.invalid/profile/', 7, 'github'),
      row('Video', 'https://youtu.be/demo?t=15&tracking=private', 8),
      row('Ask', 'https://naufalrf.net/ai-chatbot', 10),
      row('Message', 'https://ngl.naufalrf.net', 11),
      row('Loop', 'https://links.naufalrf.net', 12),
      row('Email', mailbox, 13),
    ],
    {
      socialLinks: [
        { platform: 'github', url: 'https://www.example.invalid/PROFILE/' },
        { platform: 'linkedin', url: 'https://linkedin.com/in/demo' },
      ],
    }
  );
  assert.deepEqual(
    groups.profiles.map((p) => p.label),
    ['Code', 'Video', 'Email', 'LinkedIn']
  );
  assert.equal(groups.profiles[1].url, 'https://youtu.be/demo?t=15');
  assert.deepEqual(
    groups.destinations.map((p) => p.path),
    ['/projects', '/publications', '/chat', '/ngl']
  );
  const saved = linkGroups(snapshot);
  assert.deepEqual(
    saved.profiles.map((p) => p.platform),
    ['github', 'linkedin', 'instagram', 'email']
  );
  assert.deepEqual(
    saved.destinations.map((p) => p.path || p.url),
    ['/', '/ngl', 'https://photobon.id/']
  );
  assert.ok(snapshot.every((row) => Object.keys(row).sort().join(' ') === 'label order url'));
  assert.ok(snapshot.every((row) => !row.url.includes('?') && !row.url.includes('#')));
  assert.match(socialPage('/links'), /AI-Augmented Engineer/);
});

test('private mailboxes, phone numbers, unsafe protocols, credentials and invalid input stay out', () => {
  const unsupported = [
    'javascript:alert(1)',
    'data:text/html,unsafe',
    '//example.invalid',
    'mailto:person@example.invalid',
    mailbox + '?bcc=private',
    'https://user:pass@example.invalid/',
    'https://wa.me/123',
    'https://api.whatsapp.com/send?phone=123',
    'tel:123',
    'https://example.invalid/123456789',
    'https://example.invalid/person%40example.invalid',
    'https://example.invalid/%zz',
    null,
    42,
  ];
  assert.deepEqual(profileRows(unsupported.map((url) => ({ label: 'Link', url }))), []);
  assert.deepEqual(
    profileRows([null, {}, { label: '123 456 789', url: 'https://safe.invalid' }]),
    []
  );
  assert.deepEqual(linkGroups([], {}), { profiles: [], destinations: [] });
});

fixture(
  'About applies the same visibility rules before any social link reaches Contact',
  async (mock) => {
    mock.reply = () =>
      ok({
        tagline: 'Product Engineer',
        socialLinks: [
          { platform: 'email', url: mailbox },
          { platform: 'website', url: 'https://wa.me/123' },
          { platform: 'email', url: 'mailto:sensitive@example.invalid' },
          { platform: 'unknown', url: 'https://sensitive.invalid' },
          { platform: 'github', url: 'https://github.com/test?token=private', extra: 'private' },
          { platform: 'linkedin', url: 'https://linkedin.com/in/private', visible: false },
        ],
      });
    const result = await request('about');
    assert.deepEqual(await result.json(), {
      success: true,
      data: {
        tagline: 'Product Engineer',
        socialLinks: [
          { platform: 'email', url: mailbox },
          { platform: 'github', url: 'https://github.com/test' },
        ],
      },
    });
  }
);

fixture(
  'Links Worker removes credentials, tracking, private fields and malformed envelopes',
  async (mock) => {
    mock.reply = () =>
      ok([
        {
          id: 'private-id',
          label: 'Code',
          url: 'https://github.com/example?token=private#private',
          icon: 'github',
          order: 3,
          visible: true,
          metadata: 'private',
        },
        { label: 'Private', url: 'https://private.invalid/', visible: false },
      ]);
    const res = await request('links');
    assert.deepEqual(await res.json(), {
      success: true,
      data: [{ label: 'Code', url: 'https://github.com/example', icon: 'github', order: 3 }],
    });
    assert.equal(mock.calls[0].url, admin + '/api/v1/public/links');
    assert.equal(mock.calls[0].method, 'GET');
    mock.reply = () => ok({ unexpected: 'private' });
    assert.equal((await request('links')).status, 502);
    mock.reply = () => reply(503);
    const error = await request('links');
    assert.equal(error.status, 503);
    assert.doesNotMatch(await error.text(), /do-not-reflect/);
  }
);

fixture(
  'NGL rejects disabled origins, missing verification and invalid fields before Admin',
  async (mock) => {
    assert.equal(messageText(' \n \t '), '');
    assert.equal(messageText('  ' + 'a'.repeat(500) + ' '), 'a'.repeat(500));
    assert.equal(messageText('a'.repeat(501)), '');
    assert.equal(
      (await request('messages', draft, { vars: { ENABLE_WRITES: 'false' } })).status,
      403
    );
    assert.equal(
      (await request('messages', draft, { origin: 'https://other.invalid' })).status,
      403
    );
    assert.equal(
      (await request('messages', draft, { vars: { PUBLIC_TURNSTILE_SITE_KEY: '' } })).status,
      503
    );
    for (const [i, change] of [
      { content: '   ' },
      { content: 5 },
      { content: 'a'.repeat(501) },
      { turnstileToken: '' },
      { turnstileToken: 't'.repeat(2049) },
      { email: 'private' },
      { timezone: 'Invalid/Zone' },
    ].entries()) {
      assert.equal(
        (await request('messages', { ...draft, ...change }, { ip: '192.0.2.' + (30 + i) })).status,
        400
      );
    }
    assert.equal(mock.calls.length, 0);
  }
);

fixture(
  'NGL sends only the verified message, caps requests at five per minute per IP, and limits receipts',
  async (mock) => {
    mock.reply = () => ok({ success: true, metadata: 'private', content: 'private' });
    for (let i = 0; i < 5; i++) {
      const res = await request('messages', draft, { ip: '192.0.2.8' });
      assert.deepEqual(await res.json(), { success: true, data: { success: true } });
      assert.equal(res.headers.get('x-ratelimit-remaining'), String(4 - i));
    }
    const denied = await request('messages', draft, { ip: '192.0.2.8' });
    assert.equal(denied.status, 429);
    assert.ok(Number(denied.headers.get('retry-after')) > 0);
    assert.equal(mock.calls.length, 5);
    const call = mock.calls[0];
    assert.equal(call.url, admin + '/api/v1/public/messages');
    assert.equal(call.method, 'POST');
    assert.deepEqual(call.body, { content: 'Example note', turnstileToken: draft.turnstileToken });
    assert.equal(call.headers.get('x-portfolio-source-path'), '/ngl');
    assert.equal(call.headers.get('x-portfolio-timezone'), 'Asia/Jakarta');
    assert.equal(call.headers.get('x-forwarded-for'), '192.0.2.8');
    for (const header of ['cookie', 'authorization', 'x-service-token', 'referer'])
      assert.equal(call.headers.get(header), null);
    for (const code of [400, 429, 503]) {
      mock.reply = () => reply(code);
      const bad = await request('messages', draft, { ip: '192.0.2.9' });
      assert.equal(bad.status, code);
      assert.doesNotMatch(await bad.text(), /do-not-reflect/);
    }
    mock.reply = () => ok({ success: false });
    assert.equal((await request('messages', draft, { ip: '192.0.2.9' })).status, 502);
  }
);

// Minimal event targets let the same production submit handler exercise the
// real api.js transport and Turnstile lifecycle without a browser or a CDN.
function composer(config) {
  const controller = new AbortController();
  const elements = new Map();
  function node(key) {
    if (!elements.has(key))
      elements.set(key, {
        querySelector: node,
        value: '',
        hidden: false,
        focus() {
          this.focused = true;
        },
        reset() {
          node('textarea').value = '';
        },
        addEventListener(name, handler) {
          this[name] = handler;
        },
      });
    return elements.get(key);
  }
  const form = node('form'),
    input = node('textarea');
  const result = node('.ngl-result'),
    button = node('button'),
    status = node('output');
  result.hidden = true;
  mountSocial(node('root'), '/ngl', controller.signal, config);
  const type = (value) => {
    input.value = value;
    input.input();
  };
  const submit = () => form.submit({ preventDefault() {}, stopPropagation() {} });
  return {
    type,
    submit,
    node,
    input,
    form,
    button,
    result,
    status,
    abort: () => controller.abort(),
  };
}

fixture(
  'preview is editable, clears on exit, and never requests a token or transmits a draft',
  async (mock) => {
    const html = socialPage('/ngl', { live: false });
    assert.match(html, /maxlength="500"/);
    assert.match(html, /Nothing will be sent/);
    assert.doesNotMatch(html, /Message sent\./);
    const c = composer({ live: false });
    c.type('  ');
    assert.ok(c.button.disabled);
    c.type('<b>literal</b>');
    assert.equal(c.button.disabled, false);
    await c.submit();
    assert.ok(c.form.hidden && !c.result.hidden);
    assert.equal(c.node('blockquote').textContent, '<b>literal</b>');
    c.node('[data-edit]').click();
    assert.equal(c.input.value, '<b>literal</b>');
    assert.ok(c.input.focused);
    c.node('[data-again]').click();
    assert.equal(c.input.value, '');
    c.type('temporary');
    await c.submit();
    c.abort();
    assert.equal(c.input.value, '');
    assert.equal(c.node('blockquote').textContent, '');
    assert.equal(mock.calls.length, 0);
  }
);

fixture(
  'live NGL uses a fresh ngl-message token, coalesces double submissions and cleans up on abort',
  async (mock) => {
    const unavailable = composer({ live: true, siteKey: '' });
    unavailable.type('draft');
    await unavailable.submit();
    assert.ok(unavailable.button.disabled);
    assert.equal(mock.calls.length, 0);
    unavailable.abort();
    const widgets = [],
      removed = [];
    globalThis.turnstile = {
      render(_, options) {
        widgets.push(options);
        return 'test-' + widgets.length;
      },
      remove(id) {
        removed.push(id);
      },
    };
    const c = composer(live);
    c.type(draft.content);
    const send = c.submit();
    await c.submit();
    await new Promise((resolve) => setTimeout(resolve, 0));
    assert.equal(widgets.length, 1);
    assert.equal(widgets[0].action, 'ngl-message');
    assert.equal(mock.calls.length, 0);
    widgets[0].callback('single-use-token');
    await send;
    assert.deepEqual(removed, ['test-1']);
    assert.equal(mock.calls.length, 1);
    assert.equal(mock.calls[0].url, '/api/messages');
    assert.deepEqual(mock.calls[0].body, {
      content: 'Example note',
      turnstileToken: 'single-use-token',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
    assert.equal(c.input.value, '');
    c.node('[data-again]').click();
    c.type('aborted');
    const pending = c.submit();
    await new Promise((resolve) => setTimeout(resolve, 0));
    c.abort();
    await pending;
    assert.equal(mock.calls.length, 1);
    assert.deepEqual(removed, ['test-1', 'test-2']);
  }
);

fixture(
  'verification or delivery errors preserve the draft and do not echo private responses',
  async (mock) => {
    let attempt = 0;
    globalThis.turnstile = {
      render(_, options) {
        if (!attempt++) options['error-callback']();
        else options.callback('fresh');
        return 'widget';
      },
      remove() {},
    };
    const c = composer(live);
    c.type('unsent');
    await c.submit();
    assert.equal(mock.calls.length, 0);
    assert.match(c.status.value, /Verification failed/);
    mock.reply = () => reply(503);
    await c.submit();
    assert.equal(c.input.value, 'unsent');
    assert.doesNotMatch(c.status.value, /do-not-reflect/);
    assert.ok(!c.button.disabled);
    mock.reply = () => reply(429);
    await c.submit();
    assert.ok(c.button.disabled);
    assert.match(c.status.value, /minute/);
    await c.submit();
    assert.equal(mock.calls.length, 2);
    c.abort();
  }
);

fixture(
  'the link reader keeps internal routes playable offline and tracks only generic outgoing clicks',
  async (mock) => {
    function createElement(tag) {
      return {
        tag,
        dataset: {},
        children: [],
        append(...children) {
          this.children.push(...children);
        },
        replaceChildren(...children) {
          this.children = children;
        },
        setAttribute(key, value) {
          this[key] = value;
        },
        removeAttribute(key) {
          delete this[key];
        },
        addEventListener(name, fn) {
          this[name] = fn;
        },
      };
    }
    globalThis.document = { createElement };
    const lists = createElement('div'),
      status = createElement('span'),
      next = createElement('a'),
      retry = createElement('button');
    const hub = {
      querySelector: (selector) =>
        ({ '.social-lists': lists, '[role=status]': status, button: retry, '.social-next': next })[
          selector
        ],
    };
    const controller = new AbortController();
    const role = createElement('span');
    const mount = (config) =>
      mountSocial(
        { querySelector: (s) => (s === '[data-profile-role]' ? role : hub) },
        '/links',
        controller.signal,
        config
      );
    const anchors = () =>
      lists.children.flatMap((section) => section.children[1].children.map((li) => li.children[0]));
    globalThis.location = new URL('file:///portfolio.html');
    await mount({ reads: false });
    assert.equal(mock.calls.length, 0);
    const message = anchors().find((a) => a.dataset.path === '/ngl');
    assert.equal(message.href, '#/ngl');
    assert.equal(anchors().find((a) => a.dataset.path === '/').href, '#/');
    assert.equal(anchors().length, 7);
    assert.equal(next.hidden, true);
    assert.equal(role.textContent, 'AI-Augmented Engineer');
    assert.deepEqual(
      anchors()
        .slice(0, 4)
        .map((a) => a.children[1].textContent),
      ['GitHub', 'LinkedIn', 'Instagram', 'Email']
    );
    assert.ok(anchors().every((a) => !a.className?.includes('plain')));
    const github = anchors().find((a) => a.href.includes('github.com'));
    assert.deepEqual(github.dataset, { track: 'profile-link' });
    assert.equal(github.target, '_blank');
    assert.equal(github.rel, 'noopener noreferrer');
    assert.match(github['aria-label'], /GitHub.*new tab/);
    assert.match(github.children[0].innerHTML, /^<svg .*aria-hidden="true"/);
    assert.match(message.children[0].innerHTML, /^<svg/);
    globalThis.location = new URL(site);
    const accounts = [
      'github.com',
      'linkedin.com',
      'instagram.com',
      'twitter.com',
      'youtu.be',
      'email',
    ];
    const platforms = ['github', 'linkedin', 'instagram', 'twitter', 'youtube', 'email'];
    mock.reply = (path) =>
      path === '/api/links'
        ? ok(
            accounts.map((host, i) => ({
              label: 'Account ' + i,
              url: host === 'email' ? mailbox : 'https://' + host + '/demo',
            }))
          )
        : ok({ tagline: 'Product Engineer', socialLinks: [] });
    await mount(live);
    assert.equal(role.textContent, 'Product Engineer');
    const icons = anchors().map((a, i) => {
      const image = a.children[0];
      assert.equal(image.className, 'profile-symbol profile-' + platforms[i]);
      assert.match(a['aria-label'], /Account \d · /);
      assert.match(image.innerHTML, /focusable="false"/);
      assert.doesNotMatch(image.innerHTML, /image|href=|Account|script/i);
      return image.innerHTML;
    });
    assert.equal(new Set(icons).size, 6);
    mock.reply = () => reply(503);
    await mount(live);
    assert.match(status.textContent, /saved links/);
    assert.equal(retry.hidden, false);
    mock.reply = (path) =>
      path === '/api/links'
        ? ok([{ label: '<i>Internal</i>', url: 'https://naufalrf.net/contact#booking' }])
        : ok({ socialLinks: [] });
    await retry.click();
    assert.deepEqual(
      anchors().map((a) => a.href),
      ['/contact/meeting']
    );
    assert.equal(anchors()[0].children[1].textContent, '<i>Internal</i>');
    assert.equal(retry.hidden, true);
    mock.reply = (path) =>
      path === '/api/links' ? ok([{ label: 'NGL', url: 'https://ngl.naufalrf.net/' }]) : ok({});
    await mount(live);
    assert.equal(anchors()[0].href, '/ngl');
    assert.ok(next.hidden);
    mock.reply = () => ok([]);
    await mount(live);
    assert.equal(anchors().length, 0);
    assert.match(status.textContent, /No links/);
    assert.deepEqual(
      [...new Set(mock.calls.map((entry) => entry.url))],
      ['/api/links', '/api/about']
    );
    controller.abort();
  }
);

fixture(
  'Services draws three distinct inline illustrations with the original project destinations and no image fetch',
  async (mock) => {
    const elements = [];
    function createElement(tag) {
      const node = {
        tag,
        children: [],
        dataset: {},
        classList: { add() {} },
        append(...items) {
          this.children.push(...items);
        },
        before() {},
        setAttribute(key, value) {
          this[key] = value;
        },
        addEventListener() {},
      };
      elements.push(node);
      return node;
    }
    globalThis.document = { createElement };
    const expected = ['digistar-club', 'photobon-id-hardware-device', 'monevhub'].map(
      (slug) => '/projects/' + slug
    );
    for (const origin of [site, 'file:///portfolio.html']) {
      globalThis.location = new URL(origin);
      const sections = Array.from({ length: 4 }, () => createElement('section'));
      const main = {
        querySelector: (s) => (s === 'h1' ? createElement('h1') : null),
        querySelectorAll: () => sections,
      };
      const controller = new AbortController();
      decorate(main, '/services', controller.signal);
      assert.equal(sections[3].children.length, 0);
      const links = sections.slice(0, 3).map((s) => s.children[0]);
      assert.deepEqual(
        links.map((a) => a.dataset.path),
        expected
      );
      assert.deepEqual(
        links.map((a) => a.href),
        expected.map((path) => (origin === site ? path : '#' + path))
      );
      const plates = links.map((a) => a.innerHTML);
      assert.equal(new Set(plates).size, 3);
      assert.equal(new Set(plates.map((p) => p.match(/pattern id="([^"]+)"/)[1])).size, 3);
      for (const [i, plate] of plates.entries()) {
        assert.match(plate, /^<svg .*aria-hidden="true" focusable="false"/);
        assert.ok(plate.includes('ra-' + ['cursor', 'receipt', 'approval'][i]));
        assert.ok(links[i].children[0].textContent.includes('↗'));
      }
      controller.abort();
    }
    assert.ok(
      elements.every(
        (el) => el.tag !== 'img' && !/<image|\.webp|\.png|\.jpe?g/i.test(el.innerHTML || '')
      )
    );
    assert.equal(mock.calls.length, 0);
  }
);
