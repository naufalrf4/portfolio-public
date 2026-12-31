import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as wait } from 'node:timers/promises';
import { connectPresence } from '../../prototype/presence.js';
import { createMovement } from '../../prototype/movement.js';
import { createPlayers } from '../../prototype/players.js';
import { platforms } from '../../prototype/district.js';
import { roles } from '../../prototype/roles.js';

const socket = 'wss://admin.naufalrf.net/presence/ws';
const roomId = 'nauatdev-city';
const selfId = 'socket-id-01';
const pose = { x: 0, y: 0, z: 0, area: 0, cyber: false, heading: 0, speed: 0, flight: null };

function environment(t, virtual = true) {
  const clients = [];
  t.after(() => clients.forEach((client) => client.dispose()));
  const sockets = [],
    requests = [];
  const doc = Object.assign(new EventTarget(), { hidden: false });
  const replacements = {
    document: doc,
    location: { protocol: 'https:', href: 'https://example.invalid/?private=secret' },
    fetch: async (url, opts) => {
      requests.push({ url, opts });
      return { ok: true };
    },
    WebSocket: class {
      sent = [];
      readyState = 0;
      constructor(url) {
        this.url = url;
        sockets.push(this);
      }
      send(data) {
        this.sent.push({ at: performance.now(), ...JSON.parse(data) });
      }
      close() {
        this.readyState = 3;
        this.onclose?.();
      }
      open() {
        this.readyState = 1;
        this.onopen?.();
      }
      receive(type, payload) {
        this.onmessage?.({ data: JSON.stringify({ type, payload }) });
      }
      welcome(room = roomId) {
        this.receive('welcome', { selfId, roomId: room });
      }
    },
  };
  for (const [key, value] of Object.entries(replacements)) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
    t.after(() => (old ? Object.defineProperty(globalThis, key, old) : delete globalThis[key]));
  }
  if (virtual) {
    const now = 1780000000000;
    t.mock.timers.enable({ apis: ['setInterval', 'setTimeout', 'Date'], now });
    t.mock.method(performance, 'now', () => Date.now() - now);
  }
  function mount(url = socket) {
    const changes = [],
      controller = new AbortController();
    const client = connectPresence({
      socket: url,
      onChange: (update) => changes.push(update),
      signal: controller.signal,
    });
    clients.push(client);
    return { ...client, controller, changes, current: () => changes.at(-1) };
  }
  function hidden(hidden) {
    doc.hidden = hidden;
    doc.dispatchEvent(new Event('visibilitychange'));
  }
  return { mount, sockets, requests, hidden, tick: (ms) => t.mock.timers.tick(ms) };
}

test('prefixed health check, anonymous join and coalesced, quantized pose with a trailing stop', async (t) => {
  const { mount, sockets, requests, tick } = environment(t);
  const visitor = mount();
  const data = {
    ...pose,
    area: 12,
    x: -40,
    z: 35,
    y: 1.134,
    heading: -Math.PI / 2,
    speed: 4,
    flight: { private: 'secret' },
    token: 'secret',
  };
  visitor.publish(data, 5);
  assert.equal(visitor.current().status, 'connecting');
  await Promise.resolve();
  const ws = sockets[0];
  assert.equal(requests[0].url, 'https://admin.naufalrf.net/presence/health');
  assert.equal(requests[0].opts.credentials, 'omit');
  assert.equal(requests[0].opts.referrerPolicy, 'no-referrer');
  assert.equal(requests[0].opts.redirect, 'error');
  assert.equal(ws.url, socket);
  ws.open();
  const { payload: join } = ws.sent[0];
  assert.equal(ws.sent[0].type, 'join');
  assert.match(join.clientId, /^[a-f0-9]{32}$/);
  assert.match(join.name, /^Nau [A-F0-9]{4}$/);
  assert.equal(join.pageLabel, '3D');
  assert.equal(join.pagePath, '/');
  assert.equal(join.roomId, roomId);
  assert.equal(join.x, 0);
  assert.equal(join.y, 1);
  assert.equal(join.sectionId, 'n1.5.12.0.270.113.1');
  assert.doesNotMatch(join.sectionLabel, /[:/?#]/);
  assert.doesNotMatch(JSON.stringify(join), /secret|private|token/);
  ws.welcome();
  assert.equal(visitor.current().status, 'online');
  for (let i = 0; i < 200; i++) {
    visitor.publish({ ...data, x: -40 + i * 0.39 }, 5);
    tick(5);
  }
  visitor.publish({ ...pose, x: 40, z: -55 }, 3);
  tick(80);
  const count = ws.sent.length;
  assert(count > 10 && count <= 14);
  for (let i = 1; i < count; i++) assert(ws.sent[i].at - ws.sent[i - 1].at >= 80);
  assert.deepEqual(ws.sent.at(-1).payload, {
    x: 1,
    y: 0,
    isTouching: false,
    sectionId: 'n1.3.0.0.0.0.0',
    sectionLabel: 'Studio',
  });
  for (let i = 0; i < 100; i++) visitor.publish({ ...pose, x: 39.999, z: -55 }, 3);
  for (const bad of [
    { x: 41 },
    { z: -56 },
    { y: 99 },
    { area: 13 },
    { heading: NaN },
    { x: Infinity },
    { cyber: true },
  ])
    visitor.publish({ ...pose, ...bad }, 2);
  visitor.publish(pose, 6);
  tick(3920);
  assert.equal(ws.sent.length, count + 1);
  assert.equal(ws.sent.at(-1).type, 'ping');
  visitor.controller.abort();
  assert.equal(ws.sent.at(-1).type, 'leave');
  assert.equal(ws.readyState, 3);
  tick(60000);
  assert.equal(requests.length, 1);
});

test('only fresh 3D participants in the dedicated room can update the renderer', async (t) => {
  const { mount, sockets } = environment(t);
  const visitor = mount();
  await Promise.resolve();
  const ws = sockets[0];
  ws.open();
  const peer = {
    ...ws.sent[0].payload,
    id: 'socket-id-02',
    lastSeen: Date.now(),
    name: 'secret',
    sectionId: 'n1.4.2.1.315.87.1',
    sectionLabel: 'secret',
    isTouching: true,
    x: 1,
    y: 0,
  };
  const send = (...participants) => ws.receive('state', { participants });
  send(peer);
  assert.equal(visitor.current().status, 'connecting');
  ws.welcome();
  ws.onmessage({ data: '{' });
  ws.receive('overview', { participants: [peer] });
  assert.deepEqual(visitor.current(), { status: 'online', players: [] });
  const malformed = [
    { id: selfId },
    { id: '<img>' },
    { roomId: 'public-home' },
    { pagePath: '/auth' },
    { pageLabel: 'Overview' },
    { lastSeen: Date.now() - 15001 },
    { x: null },
    { y: 1.1 },
    { isTouching: 'true' },
    { sectionId: 'n1.6.0.0.1.0.0' },
    { sectionId: 'n1.3.13.0.1.0.0' },
    { sectionId: 'n1.3.0.0.360.0.0' },
    { sectionId: 'n1.3.0.0.9.801.0' },
    { sectionId: 'n1.3.0.0.9.1.0?secret' },
    { sectionId: 'n1.3.0.0.9.1.0.101.0' },
    { sectionId: 'n1.3.0.0.9.1.0.0.999' },
    { sectionId: 'n1.3.0.0.9.1.0.9' },
    { sectionId: 'n1.3.0.0.9.1.0.0.-1' },
  ];
  send(null, ...malformed.map((patch, i) => ({ ...peer, id: 'invalid-' + i, ...patch })), peer);
  assert.deepEqual(visitor.current().players, [
    {
      id: peer.id,
      x: 40,
      y: 0.87,
      z: -55,
      heading: -Math.PI / 4,
      role: 4,
      area: 2,
      cyber: true,
      moving: true,
      transit: true,
      power: 0,
      wave: 0,
    },
  ]);
  const count = visitor.changes.length;
  send({ ...peer, lastSeen: Date.now() + 1 });
  assert.equal(visitor.changes.length, count);
  send();
  assert.deepEqual(visitor.current().players, []);
  ws.welcome('public-home');
  assert.equal(visitor.current().status, 'offline');
  assert.equal(ws.readyState, 3);
});

test('power, greeting and offstage signals stay bounded, anonymous and coalesced', async (t) => {
  const { mount, sockets, tick } = environment(t);
  const client = mount();
  await Promise.resolve();
  const ws = sockets[0];
  ws.open();
  ws.welcome();
  const base = ws.sent[0].payload;
  assert.equal(base.sectionId, 'n1.hidden');
  const loopback = () => {
    const peer = { ...base, ...ws.sent.at(-1).payload, id: 'peer-remote-01', lastSeen: Date.now() };
    ws.receive('state', { participants: [peer] });
    return client.current().players;
  };
  for (let step = 100; step >= 0; step--) {
    client.publish({ ...pose, power: step / 100, wave: step / 200 }, 5);
    tick(10);
  }
  tick(80);
  assert.equal(loopback()[0].power, 0);
  assert.equal(loopback()[0].wave, 0);
  assert(ws.sent.length <= 15);
  client.publish({ ...pose, area: 12, power: 0.657, wave: 1 }, 4);
  tick(80);
  const player = loopback()[0];
  assert.equal(player.power, 0.66);
  assert.equal(player.wave, 1);
  assert.equal(player.area, 12);
  const count = ws.sent.length;
  for (const bad of [
    { wave: 1.1 },
    { power: -0.1 },
    { wave: '1' },
    { power: Infinity },
    { area: 8, cyber: true },
  ]) {
    client.publish({ ...pose, ...bad }, 1);
  }
  tick(90);
  assert.equal(ws.sent.length, count);
  for (const flag of [
    { hidden: true },
    { travelling: false },
    { y: -18, falling: { token: 'secret' } },
  ]) {
    client.publish({ ...pose, x: 18, ...flag }, 2);
    tick(80);
    assert.deepEqual(loopback(), []);
    assert.equal(ws.sent.at(-1).payload.x, 0.5);
    assert.doesNotMatch(JSON.stringify(ws.sent.at(-1)), /secret|token/);
    client.publish(pose, 0);
    tick(80);
    assert.equal(loopback().length, 1);
  }
});

test('rejoin, hidden tabs, missed heartbeat and socket failure each leave one recovery loop', async (t) => {
  const { mount, sockets, requests, tick, hidden } = environment(t);
  const client = mount('ws://127.0.0.1:3006/ws');
  await Promise.resolve();
  const ws = sockets[0];
  assert.equal(requests[0].url, 'http://127.0.0.1:3006/health');
  ws.open();
  ws.welcome();
  client.publish({ ...pose, area: 7 }, 1);
  ws.receive('rejoin');
  tick(80);
  assert.deepEqual(
    ws.sent.map((m) => m.type),
    ['join', 'join']
  );
  assert.equal(ws.sent.at(-1).payload.sectionLabel, 'Publications');
  ws.welcome();
  hidden(true);
  hidden(true);
  assert.equal(ws.sent.at(-1).type, 'leave');
  tick(30000);
  assert.equal(requests.length, 1);
  hidden(false);
  hidden(false);
  await Promise.resolve();
  const next = sockets[1];
  next.open();
  next.welcome();
  assert.equal(next.sent[0].payload.clientId, ws.sent[0].payload.clientId);
  tick(5000);
  tick(5000);
  assert.equal(next.sent.filter((m) => m.type === 'ping').length, 2);
  next.receive('pong');
  tick(5000);
  tick(5000);
  assert.equal(client.current().status, 'online');
  tick(5000);
  assert.equal(client.current().status, 'offline');
  tick(5000);
  await Promise.resolve();
  sockets[2].onerror();
  tick(5000);
  await Promise.resolve();
  assert.equal(sockets.length, 4);
  assert.equal(requests.length, 4);
  client.dispose();
  tick(20000);
  assert.equal(requests.length, 4);
});

test('file exports and unapproved URLs do not contact any service', (t) => {
  const { mount, requests, sockets } = environment(t);
  for (const url of [
    'ws://admin.naufalrf.net/presence/ws',
    socket + '?token=abc',
    'wss://other.example/ws',
    'ws://user@localhost:3006/ws',
    'ws://127.0.0.1.evil/ws',
  ]) {
    assert.equal(mount(url).current().status, 'offline');
  }
  location.protocol = 'file:';
  assert.equal(mount('').current().status, 'offline');
  assert.equal(mount().current().status, 'offline');
  assert.equal(requests.length + sockets.length, 0);
});

test('a slow or aborted health probe cannot create a late connection', async (t) => {
  const { mount, sockets, tick, hidden } = environment(t);
  const probes = [];
  globalThis.fetch = (_url, { signal }) =>
    new Promise((resolve) => probes.push({ resolve, signal }));
  const visitor = mount();
  tick(1500);
  assert(probes[0].signal.aborted);
  assert.equal(visitor.current().status, 'offline');
  tick(5000);
  assert.equal(probes.length, 2);
  hidden(true);
  assert(probes[1].signal.aborted);
  hidden(false);
  visitor.controller.abort();
  assert(probes[2].signal.aborted);
  for (const probe of probes) probe.resolve({ ok: true });
  await Promise.resolve();
  tick(30000);
  assert.equal(probes.length, 3);
  assert.equal(sockets.length, 0);
});

test('two native BroadcastChannels discover, move, leave and rejoin without network access', async (t) => {
  const { mount, requests, sockets, hidden } = environment(t, false);
  const a = mount(''),
    b = mount('');
  a.publish(pose, 0);
  b.publish(pose, 3);
  async function until(check) {
    for (let i = 0; i < 100; i++) {
      if (check()) return;
      await wait(10);
    }
    assert.fail('Timed out waiting for a BroadcastChannel event');
  }
  await until(() => a.current().players.length === 1 && b.current().players.length === 1);
  const aId = b.current().players[0].id;
  assert.notEqual(aId, a.current().players[0].id);
  assert.equal(a.current().status, 'local');
  a.publish({ ...pose, x: -12.34, z: -40.11, area: 5, speed: 2 }, 4);
  await until(() => b.current().players[0]?.x === -12.34);
  assert.equal(b.current().players[0].z, -40.11);
  assert.equal(b.current().players[0].role, 4);
  a.publish({ ...pose, falling: {}, y: -8 }, 0);
  await until(() => b.current().players.length === 0);
  a.publish({ ...pose, x: -12.34, z: -40.11, area: 5, power: 0.6, wave: 0.82 }, 4);
  await until(() => b.current().players[0]?.power === 0.6);
  assert.equal(b.current().players[0].wave, 0.82);
  hidden(true);
  hidden(false);
  await until(() => b.current().players[0]?.x === -12.34);
  assert.equal(b.current().players[0].id, aId);
  a.dispose();
  await until(() => b.current().players.length === 0);
  assert.equal(requests.length + sockets.length, 0);
});

function remoteScene(t, canStand) {
  document.createElementNS = () => new EventTarget();
  document.createElement = () => ({
    getContext: () => ({ clearRect() {}, fillRect() {}, fillText() {} }),
  });
  const players = createPlayers({ compact: true, roles, canStand, invalidate() {} });
  t.after(() => players.dispose());
  return players;
}

test('a looped-back n1 jump keeps the same remote rig across the gap without a floating floor marker', async (t) => {
  const { mount, sockets, tick } = environment(t);
  const client = mount();
  await Promise.resolve();
  const ws = sockets[0];
  ws.open();
  ws.welcome();
  const movement = createMovement(platforms, []);
  movement.openPaths();
  const renderer = remoteScene(t, movement.canStand);
  const s = movement.state;
  const observer = { ...pose, area: 3, x: 11, z: -24, travelling: true };
  function render(pilot) {
    client.publish(s, pilot);
    tick(80);
    // A heartbeat also owns one send slot. Wait for the queued trailing pose.
    if (ws.sent.at(-1).type === 'ping') tick(80);
    const packet = ws.sent.at(-1);
    const participant = {
      ...ws.sent[0].payload,
      ...packet.payload,
      id: 'jump-peer-01',
      lastSeen: Date.now(),
    };
    ws.receive('state', { participants: [participant] });
    renderer.set(client.current().players);
    return renderer.update(observer, 0.08, performance.now() / 1000, false);
  }
  for (let pilot = 0; pilot < 6; pilot++) {
    movement.fly(3, true);
    movement.setPilot(pilot);
    s.z = -21.7;
    assert.equal(render(pilot), 1);
    const [slot] = renderer.root.children;
    movement.jump();
    let count = 0;
    for (let frame = 0; frame < 20; frame++) {
      movement.tick(0.08, { x: 0, z: 1, sprint: true }, 0);
      const visible = render(pilot);
      if (!s.leap) {
        assert.equal(s.area, 7);
        assert.equal(visible, 0, 'peer left the local area');
        assert.equal(renderer.update({ ...observer, area: 7 }, 0.08, 1, false), 1);
        break;
      }
      assert.equal(visible, 1);
      assert.equal(renderer.root.children[0], slot);
      if (s.leap.overGap) {
        count++;
        assert.equal(slot.children[2].visible, false);
        assert.ok(slot.children[0].position.y > 0);
        const packet = ws.sent.at(-1).payload;
        assert.match(packet.sectionId, /^n1\.[0-5]\.3\.0\.\d{1,3}\.\d{1,3}\.0$/);
        assert.equal(packet.isTouching, true);
      }
    }
    assert.ok(count >= 4);
  }
  const movementPackets = ws.sent.filter((p) => p.type === 'move');
  for (let i = 1; i < movementPackets.length; i++)
    assert.ok(movementPackets[i].at - movementPackets[i - 1].at >= 80);
});

test('remote gap continuity expires and rejects unsupported joins, implausible moves, offstage and falls', (t) => {
  const { tick } = environment(t);
  const movement = createMovement(platforms, []);
  const renderer = remoteScene(t, movement.canStand);
  const viewer = { ...pose, area: 3, x: 10, z: -24, travelling: true };
  const base = { ...pose, id: 'jump-peer-02', role: 0, x: 14, z: -20.2, area: 3, moving: true };
  const airborne = { ...base, z: -19.55, y: 1.34 };
  const draw = () => renderer.update(viewer, 0.08, 0, true);
  const send = (peer) => {
    tick(80);
    renderer.set(peer ? [peer] : []);
    return draw();
  };
  assert.equal(send(airborne), 0);
  for (const invalid of [
    { y: 0 },
    { y: 3.1 },
    { moving: false },
    { transit: true },
    { z: -16.13 },
    { cyber: true },
    { area: 0 },
    { id: 'jump-peer-03' },
  ]) {
    assert.equal(send(base), 1);
    assert.equal(send({ ...airborne, ...invalid }), 0);
  }
  assert.equal(send(base), 1);
  assert.equal(send(airborne), 1);
  assert.equal(renderer.update({ ...viewer, falling: {} }, 0.08, 0, false), 0);
  assert.equal(renderer.root.visible, false);
  tick(520);
  assert.equal(draw(), 0);
  assert.equal(send(airborne), 0);
  assert.equal(send(base), 1);
  assert.equal(send(airborne), 1);
  assert.equal(send(null), 0);
  assert.equal(send(airborne), 0);
  assert.equal(send(base), 1);
  assert.equal(send(airborne), 1);
  for (let i = 1; i < 20; i++) send({ ...airborne, z: -19.55 + i * 0.04 });
  assert.equal(send({ ...airborne, z: -18.71 }), 1);
  assert.equal(send({ ...airborne, z: -18.66 }), 0);
});
