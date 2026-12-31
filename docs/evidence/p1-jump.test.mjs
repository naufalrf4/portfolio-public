import { test } from 'node:test';
import assert from 'node:assert/strict';
import { platforms } from '../../prototype/district.js';
import { createMovement, streetY } from '../../prototype/movement.js';
import { createRunner } from '../../prototype/runner.js';
import { createAnimator } from '../../prototype/poses.js';
import { createPowers } from '../../prototype/powers.js';
import { createEffects } from '../../prototype/effects.js';
import { roles } from '../../prototype/roles.js';

const still = { x: 0, z: 0 };
const south = { x: 0, z: 1, sprint: true };
const east = { x: 1, z: 0, sprint: true };
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' should be ' + b);

function start(area, x, z, pilot = 0) {
  const m = createMovement(platforms, []);
  m.openPaths();
  m.setPilot(pilot);
  Object.assign(m.state, { area, x, z, travelling: true });
  assert.ok(m.canStand(x, z));
  return m;
}

function finish(m, input = still, dt = 1 / 60, yaw = 0) {
  const s = m.state;
  const launch = s.leap;
  assert.ok(launch);
  let gap = false,
    height = 0;
  for (let i = 0; i < 300 && s.leap; i++) {
    const { x, z } = s;
    m.tick(dt, input, yaw);
    assert.equal(s.flight, null);
    assert.ok(Math.hypot(s.x - x, s.z - z) <= 10 * dt + 0.000001, 'continuous horizontal velocity');
    if (!s.leap) break;
    assert.equal(s.grounded, false);
    assert.equal(s.jumpHint, null);
    assert.equal(s.area, launch.from);
    near(s.y, launch.lift * launch.elapsed - 0.5 * launch.gravity * launch.elapsed ** 2);
    assert.ok(s.y > 0);
    gap ||= s.leap.overGap;
    height = Math.max(height, s.y);
  }
  assert.equal(s.leap, null);
  return { gap, height };
}

test('Shift+S and Jump from About clear the open gap to Publications on every pilot without an ability', () => {
  const peaks = new Set();
  for (let pilot = 0; pilot < 6; pilot++) {
    for (const dt of [1 / 120, 1 / 60, 1 / 30, 0.09]) {
      const m = start(3, 14, -26, pilot),
        s = m.state;
      for (let i = 0; i < 130 && s.z < -22; i++) m.tick(dt, south, 0);
      const h = s.jumpHint;
      assert.equal(h.from, 3);
      assert.equal(h.to, 7);
      assert.equal(h.ready, true);
      assert.equal(h.sprint, true);
      near(h.gap, 4);
      near(h.distance, -20 - s.z);
      m.jump();
      m.tick(dt, south, 0);
      assert.equal(s.leap.pilot, pilot);
      m.jump();
      assert.equal(m.usePower(2), false);
      const { gap, height } = finish(m, still, dt);
      if (dt === 1 / 120) peaks.add(height.toFixed(2));
      assert.ok(gap);
      assert.equal(s.falling, null);
      assert.equal(s.area, 7);
      assert.equal(s.jumpsLanded, 1);
      assert.equal(s.grounded, true);
      assert.equal(s.power, 0);
      assert.equal(s.y, 0);
      assert.equal(s.x, 14);
      assert.ok(s.z >= -16 && s.z < -12.5);
      assert.ok(s.landing > 0);
      m.tick(0.05, still, 0);
      assert.equal(s.grounded, true, 'no second launch while airborne');
    }
  }
  assert.equal(peaks.size, 6);
});

test('every outdoor roof has a return jump away from its bridges, including a six metre span', () => {
  // The facing edges, held at least 1.3 m off the centre of each skyway.
  const routes = [
    [1, 2, -4.5, -16, -4.5, -20],
    [1, 6, -6, -14.4, -7, -14.4],
    [1, 7, 6, -14.4, 10, -14.4],
    [2, 3, 0, -22.7, 6, -22.7],
    [2, 5, -9, -29, -9, -35],
    [2, 6, -11, -20, -11, -16],
    [3, 4, 13, -31, 13, -35],
    [3, 7, 14, -20, 14, -16],
    [4, 5, 1, -39, -3, -39],
    [6, 8, -12, -9, -12, -4],
    [7, 9, 13, -9, 13, -4],
    [8, 11, -12, 4, -12, 7.5],
    [9, 12, 12, 4, 12, 7.5],
    [10, 11, -5, 9, -7, 9],
    [10, 12, 5, 9, 7, 9],
  ];
  const visited = new Set();
  for (const [a, b, x1, z1, x2, z2] of routes)
    for (const reverse of [false, true])
      for (let pilot = 0; pilot < 6; pilot++) {
        const side = reverse ? -1 : 1;
        const dx = Math.sign(x2 - x1) * side,
          dz = Math.sign(z2 - z1) * side;
        const x = (reverse ? x2 : x1) - dx * 0.93,
          z = (reverse ? z2 : z1) - dz * 0.93;
        const from = reverse ? b : a,
          to = reverse ? a : b;
        const m = start(from, x, z, pilot),
          s = m.state;
        const yaw = Math.atan2(dx, dz);
        const touch = { x: 0, z: 0.96, sprint: true };
        m.tick(0.01, touch, yaw);
        const label = from + ' to ' + to + ' pilot ' + pilot;
        assert.equal(s.jumpHint?.to, to, label);
        assert.equal(s.jumpHint?.ready, true, label);
        m.jump();
        m.tick(0.01, touch, yaw);
        assert.ok(finish(m, touch, 1 / 30, yaw).gap, label);
        assert.equal(s.area, to, label);
        assert.equal(s.jumpsLanded, 1, label);
        assert.equal(s.falling, null, label);
        assert.equal(s.bridge, null, label);
        assert.ok(m.canStand(s.x, s.z));
        visited.add(to);
      }
  assert.equal(visited.size, 12);
});

test('a short or steered miss falls through the gap and hits the street before one respawn', () => {
  for (const reason of ['walk', 'early', 'turn', 'miss', 'off']) {
    const m =
      reason === 'early'
        ? start(2, -2.65, -22.7)
        : reason === 'miss'
          ? start(3, 17, -26)
          : start(3, 14, -21.5);
    const s = m.state;
    const input =
      reason === 'walk'
        ? { ...south, sprint: false }
        : reason === 'early' || reason === 'miss'
          ? east
          : south;
    m.tick(1 / 60, input, 0);
    if (reason === 'miss') assert.equal(s.jumpHint, null);
    else assert.equal(s.jumpHint.ready, reason === 'turn' || reason === 'off');
    if (reason !== 'off') m.jump();
    m.tick(1 / 60, input, 0);
    if (s.leap) {
      finish(m, reason === 'turn' ? east : still);
      assert.ok(s.falling.vy < 0);
    } else for (let i = 0; i < 60 && !s.falling; i++) m.tick(1 / 60, input, 0);
    assert.equal(s.falling?.phase, 'freefall', reason);
    assert.equal(s.jumpHint, null);
    assert.equal(s.jumpsLanded, 0);
    assert.equal(s.grounded, false);
    m.tick(s.falling.airTime - s.falling.elapsed + 0.01, still, 0);
    assert.equal(s.falling.phase, 'impact');
    assert.equal(s.y, streetY);
    assert.equal(s.respawns, 0);
    m.tick(1, still, 0);
    assert.equal(s.area, 0);
    assert.equal(s.grounded, true);
    assert.equal(s.respawns, 1);
    assert.equal(s.paths, true);
  }
});

test('a thumb release at takeoff carries momentum, powers extend the arc, and Home cancels cleanly', () => {
  const m = start(3, 14, -22.75),
    s = m.state;
  m.tick(0.1, south, 0);
  m.jump();
  m.tick(0.01, still, 0);
  assert.equal(s.leap.to, 7);
  finish(m);
  assert.equal(s.jumpsLanded, 1);
  for (const pilot of [1, 2, 4]) {
    const power = start(2, -2.2, -22.7, pilot),
      p = power.state;
    power.tick(0.01, east, 0);
    assert.equal(p.jumpHint.ready, false);
    assert.equal(power.usePower(pilot), true);
    if (pilot === 1) power.jump();
    power.tick(0.01, { x: 1, z: 0 }, 0);
    assert.equal(p.leap.pilot, pilot);
    assert.equal(p.leap.sprint, true);
    assert.equal(p.leap.ready, true);
    const { height } = finish(power);
    if (pilot !== 1) assert.ok(height > 2.4);
    assert.equal(p.area, 3);
    assert.equal(p.jumpsLanded, 1);
    power.home();
    assert.equal(p.leap, null);
    assert.equal(p.jumpHint, null);
    assert.equal(p.grounded, true);
    assert.equal(p.area, 0);
    assert.equal(p.paths, false);
  }
});

test('no roof assist in the Studio, circuit or occupied skyway; switching pilot never redirects a jump', () => {
  const m = createMovement(platforms, []),
    s = m.state;
  for (const cyber of [false, true]) {
    if (cyber) m.enterComputer();
    for (let i = 0; i < 35; i++) {
      if (i % 10 === 0) m.jump();
      m.tick(0.07, east, 0);
      assert.equal(s.jumpHint, null);
      assert.equal(s.leap, null);
      assert.equal(s.falling, null);
    }
  }
  const bridge = start(2, -0.57, -25);
  bridge.tick(0.01, east, 0);
  assert.equal(bridge.state.jumpHint, null);
  bridge.jump();
  bridge.tick(0.1, east, 0);
  assert.equal(bridge.state.leap, null);
  const flight = start(3, 14, -21.7, 1);
  flight.jump();
  flight.tick(0.1, south, 0);
  flight.setPilot(5);
  assert.equal(flight.state.leap.pilot, 1);
  flight.fly(1, false, 3);
  assert.equal(flight.state.leap, null);
  assert.equal(flight.state.flight.via, 'rail');
  flight.tick(4, still, 0);
  assert.equal(flight.state.area, 1);
  assert.equal(flight.state.jumpsLanded, 0);
});

test('six apex poses stay finite on both rigs, reduce motion and hide floor shadows over empty air', () => {
  for (const compact of [false, true]) {
    const actor = createRunner({ compact });
    const animate = createAnimator(actor),
      powers = createPowers(actor, platforms),
      effects = createEffects();
    const poses = new Set();
    try {
      for (let pilot = 0; pilot < 6; pilot++) {
        const m = start(3, 14, -21.8, pilot),
          s = m.state;
        actor.setRole(pilot, roles[pilot]);
        powers.setRole(roles[pilot], pilot);
        effects.setRole(roles[pilot], pilot);
        m.jump();
        for (let i = 0; i < 60; i++) {
          m.tick(0.01, south, 0);
          animate(s, pilot, 0.01, i * 0.01, 0, false, 0);
          if (s.leap.t >= 0.5) break;
        }
        assert.equal(s.leap.overGap, true);
        actor.root.updateMatrixWorld(true);
        const joints = Object.values(actor.bones);
        assert.ok(joints.every((b) => b.matrixWorld.elements.every(Number.isFinite)));
        poses.add(
          actor.bones.torso.quaternion
            .toArray()
            .map((v) => v.toFixed(2))
            .join(',')
        );
        powers.update(s, 0.5, false);
        effects.update(null, s, 0.5, false);
        assert.equal(effects.root.children[0].visible, false);
        assert.equal(powers.root.children[0].visible, false);
        assert.ok(powers.root.children.some((piece) => piece.visible));
        powers.update(s, 0.5, true);
        effects.update(null, s, 0.5, true);
        assert.ok(powers.root.children.every((piece) => !piece.visible));
        assert.ok(effects.root.children.every((piece) => !piece.visible));
      }
      assert.equal(poses.size, 6);
    } finally {
      powers.dispose();
      effects.dispose();
      actor.dispose();
    }
  }
});

test('an oblique takeoff leaves the bridge, and steering is stable across slow and fast frames', () => {
  const launch = () => {
    const m = start(2, -0.81, -25, 3);
    m.jump();
    m.tick(0.03, { x: 1, z: 0.32, sprint: true }, 0);
    assert.equal(m.state.leap.to, 3);
    assert.equal(m.state.leap.ready, true);
    return m;
  };
  const a = launch(),
    b = launch();
  const correction = { x: 1, z: 0.11 };
  for (let i = 0; i < 5; i++) a.tick(0.09, correction, 0);
  for (let i = 0; i < 90; i++) b.tick(0.005, correction, 0);
  for (const key of ['x', 'z', 'vx', 'vz', 'y', 'vy']) near(a.state[key], b.state[key]);
  finish(a);
  assert.equal(a.state.area, 3);
  assert.equal(a.state.jumpsLanded, 1);
});

test('Nau scans the real landing point, including clipped corners, with no course correction', () => {
  const m = start(3, 7.1, -28.83);
  const s = m.state,
    fx = createEffects();
  const dir = { x: -1, z: 0, sprint: true };
  try {
    assert.equal(m.usePower(0), true);
    m.tick(0.01, dir, 0);
    const hint = s.jumpHint;
    near(hint.gap, 6.25);
    assert.equal(hint.ready, true);
    fx.update(null, s, 0.01, false);
    const ring = fx.root.children[2];
    assert.equal(ring.visible, true);
    near(ring.position.x, s.x - hint.range);
    near(ring.position.z, s.z);
    const predicted = ring.position.clone();
    fx.update(null, s, 0.01, true);
    assert.equal(ring.visible, false);
    m.jump();
    m.tick(0.01, dir, 0);
    for (let i = 0; i < 100 && s.leap; i++)
      m.tick(Math.min(0.01, s.leap.duration - s.leap.elapsed), still, 0);
    assert.equal(s.area, 2);
    near(s.x, predicted.x);
    near(s.z, predicted.z);
    assert.equal(s.jumpsLanded, 1);
  } finally {
    fx.dispose();
  }
});
