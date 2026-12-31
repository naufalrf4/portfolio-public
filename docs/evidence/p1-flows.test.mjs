// Local fixtures only. Never challenge Turnstile or send a real request.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  availability,
  availabilityPath,
  bookingDetails,
  dayKey,
  dayRange,
  dateLabel,
  requestBooking,
  samples,
  startsAt,
  timeRange,
  weekOffset,
} from '../../prototype/features/booking/calendar.js';
import {
  conversation,
  safeRoute,
  staged,
  messageLimit,
} from '../../prototype/features/assistant/conversation.js';
import { assistantPage, bookingPage } from '../../prototype/interactions.js';

const signal = () => new AbortController().signal;
const slot = (date, overrides = {}) => ({
  date,
  id: 'slot-a',
  startTime: '10:00',
  endTime: '10:30',
  duration: 30,
  ...overrides,
});
const future = slot(dayRange()[2]);
const details = { name: 'Test Guest', email: 'guest@example.invalid' };
const body = { slotId: future.id, ...details };
const alwaysFail = () => assert.fail('Unexpected request');
const live = { live: true, siteKey: 'site-key' };

test('book and assistant are explicit about demo mode and have individually labelled controls', () => {
  for (const cfg of [null, undefined, {}, { live: false }]) {
    assert.match(bookingPage(cfg), /No reservation will be made/);
    assert.match(assistantPage(cfg), /Local demo/);
  }
  assert.match(bookingPage(live), /Request a call/);
  assert.doesNotMatch(assistantPage(live), /Local demo/);
  assert.match(assistantPage(live), /role="log"/);
  assert.match(bookingPage(live), /aria-current="step"/);
  assert.match(bookingPage(live), /Jakarta · WIB/);
  assert.match(assistantPage(live), /maxlength="2000"/);
  assert.equal(availabilityPath, '/bookings/available?days=21');
});

test('calendar respects WIB midnight, leap day, year boundaries and inclusive Admin lookahead', () => {
  assert.equal(dayKey(Date.parse('2026-12-31T16:59:59.999Z')), '2026-12-31');
  assert.equal(dayKey(Date.parse('2026-12-31T17:00:00Z')), '2027-01-01');
  const days = dayRange(Date.parse('2024-02-27T17:00:00Z'));
  assert.deepEqual(days.slice(0, 3), ['2024-02-28', '2024-02-29', '2024-03-01']);
  assert.equal(days.length, 22);
  assert.equal(days.at(-1), '2024-03-20');
  assert.equal(weekOffset('2024-03-04'), 0);
  assert.match(dateLabel('2024-03-04'), /Monday.*4 March 2024/);
  assert.equal(startsAt(slot('2027-01-01')), Date.parse('2027-01-01T03:00:00Z'));
  assert.match(timeRange(slot('2027-01-01', { startTime: '23:40', endTime: '00:10' })), /\+1 day/);
});

test('availability rejects stale, duplicate, malformed and out-of-range slots; empty is usable', () => {
  const today = '2027-01-01',
    now = startsAt(slot(today));
  assert.equal(availability({}, now).slots.size, 0);
  assert.throws(() => availability([], now));
  const values = [
    null,
    slot(today),
    slot('2027-01-02'),
    slot(today, { startTime: '26:00' }),
    slot(today, { startTime: '12:00', duration: -1 }),
    slot(today, { startTime: '12:00', id: [] }),
    slot(today, { id: 'late', startTime: '11:40', endTime: '12:10' }),
    slot(today, { id: 'next', startTime: '10:01', endTime: '10:31' }),
    slot(today, { id: 'late', startTime: '11:40', endTime: '12:10' }),
  ];
  const model = availability({ [today]: values, '2027-02-01': [slot('2027-02-01')] }, now);
  assert.equal(model.slots.size, 1);
  assert.deepEqual(
    model.slots.get(today).map((value) => value.id),
    ['next', 'late']
  );
});

test('seeded WIB samples never land on past days and never enter the live transport', async () => {
  let seed = 19791206;
  for (let i = 0; i < 250; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const now = Date.UTC(2024, 0, 1) + seed * 60;
    const { days, slots } = samples(now);
    assert.equal(new Set(days).size, 22);
    assert(slots.size > 0);
    for (const [date, options] of slots) {
      assert(weekOffset(date) < 5);
      for (const item of options) assert(startsAt(item) > now && item.id.startsWith('preview-'));
    }
  }
  const sample = [...samples().slots.values()][0][0];
  const services = { challenge: alwaysFail, send: alwaysFail };
  assert.deepEqual(await requestBooking(sample, body, {}, null, signal(), services), {
    demo: true,
  });
  await assert.rejects(
    requestBooking(sample, { ...body, slotId: sample.id }, live, null, signal(), services),
    { code: 'VERIFICATION_UNAVAILABLE' }
  );
});

test('booking accepts only approved fields, trims input and enforces optional field limits', () => {
  assert.deepEqual(
    bookingDetails(future, {
      ...details,
      name: '  Test Guest ',
      phone: ' ',
      notes: ' ',
      extra: 'x',
      slotId: 'other',
      turnstileToken: 'bad',
    }),
    { fields: body }
  );
  for (const [name, bad] of Object.entries({
    name: ' ',
    email: 'test@example',
    phone: '1234',
    notes: 'x'.repeat(1001),
  })) {
    assert.equal(bookingDetails(future, { ...details, [name]: bad }).field, name);
  }
  assert.deepEqual(
    bookingDetails(future, { ...details, phone: '12345678', notes: ' Test ' }).fields,
    { ...body, phone: '12345678', notes: 'Test' }
  );
});

test('a fresh booking challenge precedes submission, pending never becomes confirmed', async () => {
  const widget = {},
    active = signal(),
    calls = [];
  const services = {
    async challenge(host, action, sig) {
      calls.push('challenge');
      assert.equal(host, widget);
      assert.equal(action, 'booking');
      assert.equal(sig, active);
      return 'synthetic-token';
    },
    async send(path, payload, sig) {
      calls.push('submit');
      assert.equal(path, '/bookings');
      assert.equal(sig, active);
      assert.deepEqual(payload, { ...body, turnstileToken: 'synthetic-token' });
      return { id: 'receipt', status: 'PENDING', date: future.date, time: future.startTime };
    },
  };
  assert.deepEqual(await requestBooking(future, body, live, widget, active, services), {
    pending: true,
  });
  assert.deepEqual(calls, ['challenge', 'submit']);
  for (const status of [404, 409, 429]) {
    const send = async () => {
      throw Object.assign(new Error(), { status });
    };
    await assert.rejects(
      requestBooking(future, body, live, widget, active, { ...services, send }),
      { status }
    );
  }
  await assert.rejects(
    requestBooking(future, body, live, widget, active, {
      ...services,
      send: async () => ({ status: 'ok' }),
    }),
    { code: 'UNCERTAIN' }
  );
});

test('verification failure, expired slot, missing site key and route abort do not submit', async () => {
  const services = { challenge: async () => 'ok', send: alwaysFail };
  await assert.rejects(
    requestBooking(future, body, { live: true }, null, signal(), {
      challenge: alwaysFail,
      send: alwaysFail,
    }),
    { code: 'VERIFICATION_UNAVAILABLE' }
  );
  await assert.rejects(
    requestBooking(future, body, live, null, signal(), { ...services, challenge: async () => '' }),
    { code: 'VERIFICATION_FAILED' }
  );
  await assert.rejects(requestBooking(slot('2020-05-01'), body, live, null, signal(), services), {
    status: 409,
  });
  const controller = new AbortController();
  await assert.rejects(
    requestBooking(future, body, live, null, controller.signal, {
      ...services,
      challenge: async () => {
        controller.abort();
        return 'ok';
      },
    }),
    { name: 'AbortError' }
  );
});

const sessionId = 'bbbbbbbb-bbbb-4bbb-9bbb-000000000001';
const actionId = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000002';
const action = {
  actionId,
  tool: 'create_booking',
  description: 'A meeting request',
  missingFields: [],
};
const reply = (pendingAction, extra = {}) => ({
  sessionId,
  message: '**Meeting request**',
  pendingAction,
  ...extra,
});
function memory() {
  const map = new Map();
  return {
    map,
    getItem: (key) => map.get(key),
    setItem: (key, value) => map.set(key, value),
    removeItem: (key) => map.delete(key),
  };
}

test('assistant demo handles both decisions synchronously and never posts', () => {
  const chat = conversation();
  for (const choice of [false, true]) {
    chat.ask('meeting', alwaysFail, signal());
    assert(chat.pending);
    chat.decide(chat.pending, choice, alwaysFail, signal());
    assert.match(chat.messages.at(-1).text, choice ? /Confirmed locally/ : /cancelled/);
    assert.equal(chat.pending, undefined);
  }
  chat.ask('hardware', alwaysFail, signal());
  assert.match(chat.messages.at(-1).text, /\*\*ELSA IoT\*\*/);
  assert.equal(chat.messages.at(-1).links[0].path, '/projects/elsa-iot-hardware-sensors');
  chat.ask('x'.repeat(messageLimit + 1), alwaysFail, signal());
  assert.equal(chat.messages.length, 8);
});

test('multi-turn slot selection sends its ID, shows a readable label, and cannot be approved early or twice', async () => {
  const chat = conversation(live);
  const slotId = 'slot-123',
    label = 'Fri, 1 Jan, 10:00–10:30 WIB';
  const calls = [];
  const api = async (path, payload) => {
    calls.push([path, payload]);
    if (calls.length === 1)
      return reply({ ...action, missingFields: ['slotId'], slotOptions: [{ slotId, label }] });
    if (calls.length === 2)
      return reply({ ...action, description: 'Create booking at slot ' + slotId });
    return { success: true, message: 'Booked at ' + slotId };
  };
  await chat.ask('book a meeting', api, signal());
  const old = chat.pending;
  chat.decide(old, true, alwaysFail, signal());
  assert.equal(chat.pending, old);
  chat.ask('bogus-slot', alwaysFail, signal(), true);
  await chat.ask(slotId, api, signal(), true);
  assert.equal(chat.messages.at(-2).text, label);
  assert(chat.pending.description.includes(label));
  const ready = chat.pending;
  chat.decide(old, true, alwaysFail, signal());
  const request = chat.decide(ready, true, api, signal());
  chat.decide(ready, true, alwaysFail, signal());
  await request;
  assert.deepEqual(calls, [
    ['/rag/chat', { message: 'book a meeting' }],
    ['/rag/chat', { message: slotId, sessionId }],
    ['/rag/chat/confirm', { actionId, sessionId, confirm: true }],
  ]);
  assert(chat.messages.at(-1).text.includes(label));
});

test('action failures, timeouts and stale approvals never masquerade as success or automatically retry', async () => {
  for (const code of [200, 409, 504, 429]) {
    const chat = conversation(live);
    await chat.ask('book', async () => reply(action), signal());
    const pending = chat.pending;
    const task = chat.decide(
      pending,
      true,
      async () => {
        if (code === 200) return { success: false, message: 'Private error' };
        throw Object.assign(new Error('Private error'), { status: code });
      },
      signal()
    );
    if (code === 200) await task;
    else await assert.rejects(task, { status: code });
    assert.equal(chat.pending, code === 429 ? pending : undefined);
    assert.doesNotMatch(chat.messages.at(-1).text, /Private error|confirmed/i);
  }
  const chat = conversation(live);
  await chat.ask('book', async () => reply(action), signal());
  chat.pending.expires = 0;
  chat.decide(chat.pending, true, alwaysFail, signal());
  assert.match(chat.messages.at(-1).text, /expired/);
});

test('only verified staged responses can be approved and links stay on safe portfolio routes', async () => {
  for (const data of [
    null,
    {},
    { ...action, tool: 'unknown' },
    { ...action, missingFields: null },
    { ...action, actionId: [actionId] },
    { ...action, actionId: 'wrong' },
  ])
    assert.equal(staged(data), undefined);
  for (const route of [
    '//outside.test',
    'javascript:alert(1)',
    '/api/session',
    '/projects/../auth',
    '/contact?guestbook_token=abc',
    'https://test.invalid',
    '/projects/item#x',
  ])
    assert.equal(safeRoute(route), undefined);
  assert.equal(safeRoute('/contact#booking'), '/contact/meeting');
  const chat = conversation(live);
  await chat.ask(
    'work',
    async () =>
      reply(null, {
        suggestedActions: [
          { type: 'open_page', target: '/about', label: 'Read more' },
          { type: 'open_page', target: '//outside', label: 'Bad' },
        ],
      }),
    signal()
  );
  assert.deepEqual(chat.messages.at(-1).links, [{ path: '/about', label: 'Read more' }]);
  await chat.ask(
    'guestbook',
    async () => reply(action, { message: 'I need a guestbook token' }),
    signal()
  );
  assert.equal(chat.pending, undefined);
  assert.deepEqual(chat.messages.at(-1).links, [{ path: '/guestbook', label: 'Open guestbook' }]);
});

test('conversation history survives same-tab refresh, without persisting authority to confirm', async () => {
  const storage = memory(),
    chat = conversation({ ...live, storage });
  await chat.ask('book', async () => reply(action), signal());
  const saved = JSON.stringify([...storage.map]);
  assert(!saved.includes(actionId));
  const again = conversation({ ...live, storage });
  assert.equal(again.sessionId, sessionId);
  assert.equal(again.pending, undefined);
  assert.equal(again.messages.length, 2);
  assert.equal(conversation({ storage }).messages.length, 0);
  again.clear();
  assert.equal(storage.map.size, 0);
  const disabled = conversation({
    storage: {
      getItem() {
        throw Error();
      },
      setItem() {
        throw Error();
      },
      removeItem() {
        throw Error();
      },
    },
  });
  for (let i = 0; i < 40; i++) disabled.ask('work', alwaysFail, signal());
  assert.equal(disabled.messages.length, 36);
  disabled.clear();
  assert.equal(disabled.messages.length, 0);
});

test('late and malformed replies never mutate an abandoned conversation', async () => {
  const chat = conversation(live),
    controller = new AbortController();
  await chat.ask(
    'request',
    async () => {
      controller.abort();
      return reply(action);
    },
    controller.signal
  );
  assert.equal(chat.messages.length, 0);
  await assert.rejects(
    chat.ask('request', async () => reply(action, { sessionId: 'invalid' }), signal())
  );
  assert.equal(chat.sessionId, undefined);
  assert.equal(chat.pending, undefined);
});

test('restored suggestions keep useful routes but cannot restore untrusted links or an approval', () => {
  const storage = memory();
  const chat = conversation({ storage });
  chat.ask('hardware', alwaysFail, signal());
  const [key, value] = [...storage.map][0];
  const tree = JSON.parse(value);
  tree.messages.at(-1).links.push({ path: 'javascript:outside()', label: 'Outside' });
  tree.pending = action;
  storage.setItem(key, JSON.stringify(tree));
  const restored = conversation({ storage });
  assert.deepEqual(restored.messages.at(-1).links, chat.messages.at(-1).links);
  assert.equal(restored.pending, undefined);
});
