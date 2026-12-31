// Run with node --test docs/evidence/p1-motion.test.mjs or bun test docs/evidence/p1-motion.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from '../../prototype/assets/three.module.min.js';
import { createMovement, flightPoint, stops, streetY } from '../../prototype/movement.js';
import { createDistrict, platforms } from '../../prototype/district.js';
import { roles } from '../../prototype/roles.js';
import { createAnimator } from '../../prototype/poses.js';
import { createRunner } from '../../prototype/runner.js';

const still = { x: 0, z: 0 };
const sprint = { x: 1, z: 0, sprint: true };
const movement = (obstacles = []) => createMovement(platforms, obstacles);
const slabs = [[-5.5, 5.5, -4.8, 4.2], ...platforms];
const overSlab = (x, z) =>
  slabs.some(([l, r, back, front]) => x >= l && x <= r && z >= back && z <= front);
const near = (actual, target, tolerance = 1e-6) =>
  assert.ok(
    Math.abs(actual - target) <= tolerance,
    `${actual} should be within ${tolerance} of ${target}`
  );

function supported(sim, where) {
  const { x, z, y, grounded } = sim.state;
  assert.ok(sim.canStand(x, z, sim.state.cyber), where);
  assert.ok(y >= 0 && grounded === (y === 0 && sim.state.vy <= 0), where);
  if (sim.state.cyber) return;
  const [l, r, back, front] = slabs[sim.state.area];
  // The studio has walls. Outdoors only the centre of mass has to remain
  // supported; the leading foot can step out over the edge.
  const inset = sim.state.area === 0 ? 0.82 : 0;
  assert.ok(x - inset >= l && x + inset <= r && z - inset >= back && z + inset <= front, where);
}

function advance(sim, count, input = still, dt = 0.01, azimuth = 0) {
  for (let i = 0; i < count; i++) sim.tick(dt, input, azimuth);
  return sim.state;
}

function atStop(state, index) {
  assert.equal(state.area, index);
  assert.equal(state.flight, null);
  assert.equal(state.grounded, true);
  near(state.x, stops[index].x);
  near(state.z, stops[index].z);
  near(state.y, 0);
  near(state.vy, 0);
}

test('analog input preserves partial travel, camera-relative directions and diagonal speed', () => {
  const half = advance(movement(), 40, { x: 0, z: -0.5 });
  const full = advance(movement(), 40, { x: 0, z: -1 });
  const turned = advance(movement(), 40, { x: 0, z: -1 }, 0.01, Math.PI / 2);
  const diagonal = advance(movement(), 40, { x: 1, z: -1 });
  near(half.z, full.z / 2);
  near(turned.x, full.z);
  near(turned.z, 0);
  near(diagonal.speed, full.speed);
  near(Math.hypot(diagonal.x, diagonal.z), -full.z);
  assert.ok(advance(movement(), 40, sprint).speed > full.speed);
});

test('long frame cap matches ten 10ms steps, including the velocity used for animation', () => {
  const slow = movement(),
    fixed = movement();
  for (const delta of [0.1, 0.25, 0.1, 1, 0.1]) {
    slow.tick(delta, sprint, 0);
    advance(fixed, 10, sprint);
    near(slow.state.x, fixed.state.x);
    near(slow.state.speed, fixed.state.speed);
    near(slow.state.cycle, fixed.state.cycle);
  }
});

test('a long sprint cannot tunnel through thin obstacles or room walls', () => {
  const sim = movement([[1, 1.01, -3, 3]]);
  const state = advance(sim, 50, sprint, 0.095);
  assert.ok(state.x > 0.65 && state.x < 1);
  near(state.speed, 0);
  advance(sim, 30, { ...sprint, x: -1 }, 0.095);
  assert.ok(state.x > -4.7 && state.x < -4.6);
  supported(sim, 'clear of the studio wall');
  advance(sim, 30, still, 0.03);
  near(state.speed, 0);
});

test('zero elapsed time preserves pending input and Home clears momentum and jump intent', () => {
  const sim = movement();
  advance(sim, 10, sprint);
  const before = { ...sim.state };
  sim.jump();
  sim.tick(0, still, 0);
  assert.deepEqual(sim.state, before);
  assert.ok(advance(sim, 1).vy > 0);
  sim.jump();
  sim.home();
  atStop(advance(sim, 30), 0);
  near(sim.state.speed, 0);
  near(sim.state.cycle, 0);
});

test('jump impulse cannot stack while airborne, and a buffered press survives landing once', () => {
  const sim = movement(),
    baseline = movement();
  sim.jump();
  baseline.jump();
  assert.ok(advance(sim, 1).vy > 0);
  advance(baseline, 1);
  advance(sim, 20);
  advance(baseline, 20);
  sim.jump();
  advance(sim, 20);
  advance(baseline, 20);
  near(sim.state.y, baseline.state.y);
  near(sim.state.vy, baseline.state.vy);
  assert.ok(sim.state.vy < 0);
  advance(sim, 27);
  sim.jump();
  advance(sim, 13);
  assert.ok(sim.state.y > 0 && sim.state.vy > 0);
  advance(sim, 100);
  atStop(sim.state, 0);
});

test('the studio and all twelve destinations have matching safe landing centres', () => {
  const sim = movement();
  assert.deepEqual(
    stops.map(({ path }) => path),
    [
      '/',
      '/projects',
      '/playground',
      '/about',
      '/contact',
      '/guestbook',
      '/services',
      '/publications',
      '/chat',
      '/cv',
      '/contact/meeting',
      '/links',
      '/ngl',
    ]
  );
  assert.equal(slabs.length, stops.length);
  for (let i = 0; i < stops.length; i++) {
    sim.fly(i, true);
    atStop(sim.state, i);
    supported(sim, stops[i].name);
    const [l, r, b, f] = slabs[i];
    for (let j = 0; j < i; j++) {
      const [left, right, back, front] = slabs[j];
      const gap = Math.max(left - r, l - right, back - f, b - front);
      assert.ok(gap >= 1, stops[i].name + ' and ' + stops[j].name + ' need a clear gap');
    }
  }
});

for (const compact of [false, true]) {
  test(`${compact ? 'compact' : 'full'} decks support the toe envelope and leave the entire screen visible`, () => {
    const district = createDistrict({ compact });
    const root = district.root;
    const deck = root.getObjectByName('Walkable deck plates');
    const streets = root.getObjectByName('Street architecture');
    const ray = new Raycaster();
    const down = new Vector3(0, -1, 0);
    const antenna = new Vector3();
    const direction = new Vector3();
    const floating = new Set(['/playground', '/guestbook', '/chat', '/contact/meeting', '/links']);
    try {
      root.updateMatrixWorld(true);
      for (let i = 1; i < stops.length; i++) {
        const { name, path, x, z } = stops[i];
        const [l, r, back, front] = slabs[i];
        ray.far = 2;
        for (const u of [l + 0.84, r - 0.84])
          for (const v of [back + 0.84, front - 0.84]) {
            for (let j = 0; j < 16; j++) {
              const angle = (j * Math.PI) / 8;
              antenna.set(u + 0.82 * Math.cos(angle), 1, v + 0.82 * Math.sin(angle));
              ray.set(antenna, down);
              const hit = ray.intersectObject(deck)[0];
              assert.ok(hit, name + ' corner toe support');
              near(hit.point.y, 0);
            }
          }
        // Probe the scene's actual geometry from the chase camera to the
        // 5.42 m display, including the top and bottom edges of its 16:9 face.
        antenna.set(x, 1.4, z + 3.8);
        for (const dx of [-2.71, 0, 2.71])
          for (const dy of [-1.525, 0, 1.525]) {
            direction.set(x + dx, 2.85 + dy, back + 0.25).sub(antenna);
            ray.far = direction.length() - 0.001;
            ray.set(antenna, direction.normalize());
            const hit = ray.intersectObject(root, true)[0];
            assert.ok(!hit, name + ' screen obscured by ' + hit?.object.name);
          }
        ray.far = 7.2;
        ray.set(antenna.set((l + r) / 2, -0.1, (back + front) / 2), down);
        assert.equal(
          ray.intersectObject(streets).length === 0,
          floating.has(path),
          name + ' foundation'
        );
      }
    } finally {
      district.dispose();
    }
  });
}

test('forest and sky worlds retain lit decks and suspend the urban scene and traffic', () => {
  const district = createDistrict({ compact: true });
  const { root } = district;
  const lane = root.getObjectByName('Eastbound traffic');
  const resources = new Set();
  root.traverse((node) => {
    if (node.geometry) resources.add(node.geometry);
  });
  let released = 0;
  for (const geometry of resources) geometry.addEventListener('dispose', () => released++);
  try {
    for (const index of [0, 4, 5, 1, 2, 3]) {
      const urban = index !== 4 && index !== 5;
      district.setRole(index, roles[index]);
      const before = lane.position.x;
      district.update(index + 0.3, 0);
      const visible = [];
      root.traverseVisible((node) => {
        if (node.isMesh) visible.push(node.name);
      });
      assert.ok(visible.includes('Walkable deck plates'));
      assert.ok(visible.includes('Dock lights and supports'));
      assert.equal(visible.includes('Street architecture'), urban);
      assert.equal(visible.includes('Eastbound traffic'), urban);
      assert.equal(lane.position.x !== before, urban);
    }
  } finally {
    district.dispose();
  }
  assert.equal(released, resources.size);
});

test('sprinting at the former studio opening and computer exit does not trigger travel', () => {
  const sim = movement();
  const forward = { x: 0, z: -1, sprint: true };
  for (const cyber of [false, true]) {
    if (cyber) sim.enterComputer();
    const state = advance(sim, 90, forward, 0.095);
    sim.jump();
    advance(sim, 85, forward);
    assert.equal(state.cyber, cyber);
    assert.equal(state.area, cyber ? 2 : 0);
    assert.equal(state.flight, null);
    near(state.z, cyber ? -4.5 : -3.96);
    near(state.y, 0);
    near(state.speed, 0);
  }
});

test('all studio and circuit walls contain sprinting and jumping in sixteen directions', () => {
  for (const computer of [false, true])
    for (let ray = 0; ray < 16; ray++) {
      const sim = movement();
      if (computer) sim.enterComputer();
      for (let i = 0; i < 53; i++) {
        const dt = [0.016, 0.1, 0.033, 0.35][i % 4];
        const { x, z } = sim.state;
        if (i % 12 === 0) sim.jump();
        const state = sim.tick(dt, sprint, (ray * Math.PI) / 8);
        supported(sim, 'closed wall ' + ray);
        assert.equal(state.area, computer ? 2 : 0);
        assert.equal(state.flight, null);
        assert.equal(state.falling, null);
        assert.equal(state.respawns, 0);
        assert.ok(Math.hypot(state.x - x, state.z - z) <= 6.45 * Math.min(dt, 0.1) + 1e-8);
      }
    }
});

test('walking off any outdoor deck starts a fall and returns exactly once to a playable Studio', () => {
  for (let index = 1; index < stops.length; index++)
    for (let ray = 0; ray < 16; ray++) {
      const sim = movement(),
        { state } = sim;
      sim.fly(index, true);
      const where = stops[index].path + ' ray ' + ray;
      for (let i = 0; i < 90 && !state.falling; i++) {
        const dt = [0.016, 0.1, 0.033, 0.35][i % 4];
        sim.tick(dt, sprint, (ray * Math.PI) / 8);
        if (!state.falling) supported(sim, where);
      }
      const fall = state.falling;
      assert.ok(fall, where);
      assert.equal(state.area, index);
      assert.equal(state.grounded, false);
      assert.equal(state.respawns, 0);
      assert.ok(!sim.canStand(state.x, state.z), where);
      sim.jump();
      sim.fly(3);
      assert.equal(state.flight, null);
      assert.equal(sim.usePower(2), false);
      sim.tick(fall.airTime * 0.72, still, 0);
      assert.ok(state.y < 0 && state.vy < 0, where);
      assert.ok(Math.hypot(state.x - fall.x, state.z - fall.z) < 0.75);
      assert.equal(fall.phase, 'freefall');
      sim.tick(fall.airTime - fall.elapsed + 0.001, still, 0);
      assert.equal(fall.phase, 'impact');
      near(state.y, streetY);
      near(state.vy, 0);
      assert.equal(state.grounded, true);
      assert.equal(state.respawns, 0);
      sim.tick(fall.duration, sprint, 0);
      atStop(state, 0);
      assert.equal(state.falling, null);
      assert.equal(state.travelling, true);
      assert.equal(state.respawns, 1);
      assert.equal(state.speed, 0);
      advance(sim, 12, sprint);
      assert.ok(state.x > 0.2 && state.vx > 0);
      assert.equal(state.respawns, 1);
    }
});

test('a near-edge reversal stays supported, and explicit Home cancels a fall without respawning', () => {
  const sim = movement(),
    { state } = sim;
  sim.fly(1, true);
  advance(sim, 42, sprint);
  assert.ok(state.x > 5 && state.x < 6);
  advance(sim, 27, { x: -1, z: 0 });
  assert.ok(state.vx < 0 && state.x < 5);
  supported(sim, 'reversed before the edge');
  advance(sim, 40, sprint);
  assert.ok(state.falling);
  sim.home();
  advance(sim, 200);
  atStop(state, 0);
  assert.equal(state.travelling, false);
  assert.equal(state.respawns, 0);
});

test('remote placement accepts outdoor lips and excludes clipped corners, gaps, props and bad input', () => {
  const sim = movement([[1, 1.1, -1, 1]]);
  for (const { x, z } of stops) assert.ok(sim.canStand(x, z));
  for (const [x, z] of [
    [1.05, 0],
    [6.01, -13],
    [-13.95, -28.9],
    [1.58, -6],
    [3, -18],
    [0, -52],
    [NaN, 0],
    [0, Infinity],
    [null, 0],
  ]) {
    assert.equal(sim.canStand(x, z), false);
  }
  for (const [x, z] of [
    [0, -6],
    [-2.75, -18],
    [3, -24],
    [9.5, -33],
  ]) {
    assert.equal(sim.canStand(x, z), false, 'former crossing must be sealed');
  }
  assert.ok(sim.canStand(5.75, -13));
  assert.equal(sim.canStand(0, -6, true), false);
  assert.ok(sim.canStand(1.05, 0, true));
});

test('each portal keeps the player at its origin before halfway and switches area at exactly halfway', () => {
  for (let from = 0; from < stops.length; from++) {
    for (let to = 0; to < stops.length; to++) {
      const sim = movement(),
        { state } = sim;
      sim.fly(from, true);
      sim.fly(to);
      if (from === to) {
        atStop(state, to);
        continue;
      }
      const f = state.flight;
      assert.equal(f.index, to);
      near(f.duration, 1.15);
      const sample = (dt, index, t) => {
        sim.jump();
        sim.fly((to + 1) % stops.length, true);
        sim.tick(dt, sprint, 0);
        assert.equal(state.flight, f);
        near(f.t, t);
        assert.equal(state.area, index);
        near(state.x, stops[index].x);
        near(state.z, stops[index].z);
        near(state.y, 0);
        near(state.speed, 0);
        supported(sim, `${from} -> ${to} at ${t}`);
      };
      sample(f.duration * 0.499999, from, 0.499999);
      sample(f.duration * 0.000001, to, 0.5);
      sample(f.duration * 0.499999, to, 0.999999);
      sim.tick(f.duration * 0.000001, sprint, 0);
      near(f.t, 1);
      near(state.landing, 1);
      atStop(state, to);
      atStop(advance(sim, 3), to);
    }
  }
});

test('a dropped frame or a camera seek finishes the portal without extra movement or a rewind', () => {
  const sim = movement(),
    { state } = sim;
  sim.fly(7);
  for (const dt of [NaN, -2, Infinity]) sim.tick(dt, sprint, 0);
  near(state.flight.t, 0);
  sim.tick(2, sprint, 0);
  atStop(state, 7);
  sim.fly(6);
  const f = state.flight;
  f.duration = 0.93;
  f.elapsed = f.duration * 0.65;
  sim.tick(0.02, sprint, 0);
  near(f.t, 0.65);
  assert.equal(state.area, 6);
  f.elapsed = 0.01;
  sim.tick(1 / 60, sprint, 0);
  assert.ok(f.t > 0.65 && f.t < 1);
  assert.equal(state.area, 6);
  f.elapsed = f.duration;
  sim.tick(0, still, 0);
  atStop(state, 6);
});

test('a portal takes over mid-jump, resets momentum and allows Home on either side of the cut', () => {
  const sim = movement(),
    { state } = sim;
  for (const time of [0.3, 0.8]) {
    sim.jump();
    advance(sim, 16, sprint);
    const { x, y, z } = state;
    assert.ok(y > 0 && state.vx > 0);
    sim.fly(5);
    sim.tick(0.25, sprint, 0);
    assert.deepEqual([state.x, state.y, state.z], [x, y, z]);
    assert.deepEqual([state.vx, state.vy, state.vz, state.speed], [0, 0, 0, 0]);
    sim.tick(time - 0.25, sprint, 0);
    assert.equal(state.area, time < 0.575 ? 0 : 5);
    supported(sim, 'interrupted travel');
    sim.home();
    atStop(advance(sim, 60), 0);
    assert.equal(state.travelling, false);
  }
});

test('computer travel and reduced motion finish on the chosen island, invalid targets do nothing', () => {
  const sim = movement(),
    { state } = sim;
  sim.enterComputer();
  sim.fly(2);
  sim.tick(0.56, still, 0);
  assert.equal(state.cyber, true);
  sim.tick(0.02, still, 0);
  assert.equal(state.cyber, false);
  sim.tick(0.57, still, 0);
  atStop(state, 2);
  for (const index of [7, 0, 4, 12, 6, 8, 1, 5, 9, 11, 2, 10, 3]) {
    sim.jump();
    sim.fly(index, true);
    atStop(advance(sim, 1), index);
  }
  const before = { ...state };
  for (const index of [-1, stops.length, null, 0.5, NaN, 'constructor']) sim.fly(index);
  assert.deepEqual(state, before);
});

function makeRig(compact) {
  const actor = createRunner({ compact });
  return { actor, animate: createAnimator(actor) };
}

test('reduced-motion poses remain still but change with the selected role', () => {
  const { actor, animate } = makeRig(true);
  const state = movement().state;
  function snapshot(role, time) {
    animate(state, role, 1 / 60, time, 0, true, 0);
    actor.root.updateMatrixWorld(true);
    return Object.values(actor.bones).map((bone) => bone.matrixWorld.toArray());
  }
  try {
    const resting = snapshot(0, 0);
    assert.deepEqual(snapshot(0, 3), resting);
    assert.notDeepEqual(snapshot(3, 3), resting);
  } finally {
    actor.dispose();
  }
});

for (const compact of [false, true]) {
  test(`${compact ? 'compact' : 'full'} rig plants each heel and toe in every resting role`, () => {
    const { actor, animate } = makeRig(compact);
    const edge = movement(),
      point = new Vector3();
    edge.fly(1, true);
    advance(edge, 98, { x: 0.57, z: -0.814 });
    const state = advance(edge, 100);
    assert.ok(state.x > 5 && state.z < -14.85 && !state.falling);
    try {
      for (let role = 0; role < 6; role++) {
        for (let yaw = 0; yaw < 16; yaw++) {
          state.heading = (yaw * Math.PI) / 8;
          animate(state, role, 1 / 60, 0, 0, true, 0);
          actor.root.updateMatrixWorld(true);
          for (const foot of [actor.bones.leftFoot, actor.bones.rightFoot]) {
            // Bound the whole contact patch, including the outer toe on a turn.
            for (const x of [-0.083, 0.083])
              for (const z of [-0.1, 0.216]) {
                point.set(x, -0.12, z).applyMatrix4(foot.matrixWorld);
                near(point.y, 0);
                assert.ok(overSlab(point.x, point.z), `role ${role}, heading ${yaw}: ${foot.name}`);
              }
          }
        }
      }
      const sim = movement();
      for (let i = 1; i <= 100; i++) {
        const moving = sim.tick(1 / 60, { x: 0, z: -0.88 }, 0);
        animate(moving, 0, 1 / 60, i / 60, 0, false, 0);
        actor.root.updateMatrixWorld(true);
        const toes = [actor.bones.leftFoot, actor.bones.rightFoot].map(
          (foot) => point.set(0, -0.12, 0.2).applyMatrix4(foot.matrixWorld).y
        );
        assert.ok(
          Math.min(...toes) >= -0.01 && Math.min(...toes) <= 0.001,
          'stance and swing clearance'
        );
      }
    } finally {
      actor.dispose();
    }
  });
}

test('seed 0x4e4155 keeps controls, portals and all 15 animated joints finite across 3000 frames', () => {
  let seed = 0x4e4155;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  const sim = movement(),
    { actor, animate } = makeRig(true);
  const dtOptions = [0, 1 / 240, 1 / 60, 0.033, 0.095, 0.1, 0.35];
  let time = 0;
  try {
    assert.equal(Object.keys(actor.bones).length, 15);
    for (let frame = 0; frame < 3000; frame++) {
      const action = random(),
        dt = dtOptions[Math.floor(random() * dtOptions.length)];
      if (action < 0.01) sim.home();
      else if (action < 0.05)
        sim.fly(Math.floor(random() * stops.length), random() < 0.2, Math.floor(random() * 6));
      else if (action < 0.085) sim.usePower(Math.floor(random() * 6));
      else if (action < 0.11) sim.state.wave = 1;
      else if (action < 0.16) sim.jump();
      const input = { x: random() * 2 - 1, z: random() * 2 - 1, sprint: random() < 0.5 };
      const { area, flight, respawns, leap, jumpsLanded } = sim.state;
      const state = sim.tick(dt, input, random() * Math.PI * 2);
      const where = `frame ${frame}, PRNG state ${seed}`;
      const crossed = flight && flight.t >= 0.5;
      if (state.jumpsLanded > jumpsLanded) {
        assert.ok(leap && !state.leap && state.area !== area, where);
        assert.equal(state.jumpsLanded, jumpsLanded + 1, where);
      } else {
        assert.equal(
          state.area,
          state.respawns > respawns ? 0 : crossed ? flight.index : area,
          where
        );
      }
      if (flight) {
        const point = flightPoint(flight, flight.t, {});
        near(state.x, point.x);
        near(state.y, point.y);
        near(state.z, point.z);
      }
      assert.ok(
        Object.values(state).every((value) => typeof value !== 'number' || Number.isFinite(value)),
        where
      );
      assert.ok(state.speed >= 0 && state.speed <= 10.001, where + ' speed ' + state.speed);
      assert.ok(
        Math.abs(state.x) < 25 && Math.abs(state.z) < 53 && state.y >= streetY && state.y <= 12.01,
        where
      );
      if (!state.falling && !state.flight && !state.leap) supported(sim, where);
      if (state.leap) {
        assert.equal(state.grounded, false, where);
        assert.equal(state.flight, null, where);
        assert.equal(state.falling, null, where);
        assert.ok(state.leap.t >= 0 && state.leap.t < 1, where);
      }
      if (state.falling) {
        assert.equal(state.flight, null, where);
        assert.equal(state.grounded, state.falling.phase === 'impact', where);
      }
      if (state.grounded) near(state.y, state.falling ? streetY : 0);
      time += dt;
      animate(state, frame % 6, dt, time, Math.sin(time) ** 2, false, 0);
      actor.root.updateMatrixWorld(true);
      for (const bone of Object.values(actor.bones)) {
        assert.ok(bone.matrixWorld.elements.every(Number.isFinite), where + ' ' + bone.name);
        near(bone.quaternion.lengthSq(), 1);
      }
    }
  } finally {
    actor.dispose();
  }
});

test('every airborne route lifts above signage, follows its analytic arc and lands without a dip', () => {
  const modes = ['gate', 'aircar', 'boost', 'rail', 'levitate', 'glide'];
  const heights = new Set();
  for (let pilot = 1; pilot < 6; pilot++)
    for (const from of stops.keys())
      for (const to of stops.keys()) {
        if (from === to) continue;
        const sim = movement(),
          { state } = sim;
        sim.fly(from, true);
        sim.fly(to, false, pilot);
        const f = state.flight,
          point = {};
        const label = modes[pilot] + ' ' + from + ' -> ' + to;
        assert.equal(f.via, modes[pilot]);
        assert.equal(f.pilot, pilot);
        assert.ok(f.duration >= 1.45 && f.duration <= 3.6);
        for (let i = 1; i <= 24; i++) {
          const phase = i / 24;
          flightPoint(f, phase, point);
          sim.tick(f.duration / 24, sprint, 2);
          near(state.x, point.x);
          near(state.y, point.y);
          near(state.z, point.z);
          assert.ok(state.y >= 0 && state.y <= 12, label);
          assert.equal(state.area, phase < 0.5 ? from : to, label);
          assert.equal(state.grounded, i === 24, label);
          assert.equal(state.falling, null);
          if (phase > 0.19 && phase < 0.81) assert.ok(state.y > 4.5, label + ' clearance');
          if (i === 12 && from === 0 && to === 1) heights.add(state.y);
        }
        atStop(state, to);
        assert.equal(state.landing, 1);
      }
  assert.equal(heights.size, 5);
});

test('aircar hands reach the wheel and rail grip stays above shoulder height throughout cruising', () => {
  const { actor, animate } = makeRig(true);
  const local = (name) =>
    actor.root.worldToLocal(actor.bones[name].getWorldPosition(new Vector3()));
  const poses = new Set();
  try {
    for (const pilot of roles.keys()) {
      const sim = movement(),
        { state } = sim;
      sim.fly(5, false, pilot);
      const f = state.flight;
      for (let i = 1; i <= 40; i++) {
        sim.tick(f.duration / 40, still, 0);
        animate(state, pilot, f.duration / 40, i * 0.04, 0, false, 0);
        actor.root.updateMatrixWorld(true);
        if (i === 20)
          poses.add(
            local('leftHand')
              .toArray()
              .map((v) => v.toFixed(2))
              .join(',')
          );
        if (i < 13 || i > 27) continue;
        if (pilot === 1) {
          near(local('hips').y, 0.69, 0.005);
          for (const side of ['left', 'right']) {
            const hand = local(side + 'Hand');
            near(Math.abs(hand.x), 0.19, 0.065);
            near(hand.y, 0.98, 0.039);
            near(hand.z, 0.49, 0.036);
            near(local(side + 'Foot').y, 0.15, 0.005);
          }
        } else if (pilot === 3) {
          const hand = local('leftHand');
          assert.ok(hand.y > 1.7 && hand.y < 1.95);
          near(hand.z, 0.42, 0.048);
          near(local('leftFoot').y, 0.12, 0.005);
          near(local('rightFoot').y, 0.12, 0.005);
        }
      }
      atStop(state, 5);
    }
    assert.equal(poses.size, 6);
  } finally {
    actor.dispose();
  }
});

test('six powers have independent motion, no stacking, no airborne double jump and no forced travel', () => {
  const peaks = [],
    speed = [],
    distances = [],
    poses = new Set();
  const { actor, animate } = makeRig(true);
  try {
    for (const pilot of roles.keys()) {
      const sim = movement(),
        { state } = sim;
      sim.fly(1, true);
      state.heading = -Math.PI / 2;
      assert.equal(sim.usePower(pilot), true);
      assert.equal(state.powerPilot, pilot);
      near(state.power, 1);
      assert.equal(sim.usePower((pilot + 1) % 6), false);
      let apex = 0,
        fastest = 0;
      for (let i = 1; i <= 175; i++) {
        sim.tick(0.01, pilot === 1 && i <= 35 ? { x: -1, z: 0, sprint: true } : still, 0);
        apex = Math.max(apex, state.y);
        fastest = Math.max(fastest, state.speed);
        if (i === 50) {
          near(state.power, 0.5);
          animate(state, pilot, 0.5, 0.5, 0, false, 0);
          const q = actor.bones.torso.quaternion;
          poses.add(
            q
              .toArray()
              .map((v) => v.toFixed(2))
              .join(',')
          );
        }
        if (i === 100) {
          near(state.power, 0);
          if (pilot === 4) {
            assert.equal(state.grounded, false);
            assert.equal(sim.usePower(2), false);
          }
        }
        assert.equal(state.falling, null);
      }
      assert.equal(state.area, 1);
      assert.equal(state.grounded, true);
      peaks.push(apex);
      speed.push(fastest);
      distances.push(stops[1].x - state.x);
    }
    assert.equal(poses.size, 6);
    for (const p of [0, 5]) {
      near(peaks[p], 0);
      near(speed[p], 0);
      near(distances[p], 0);
    }
    assert.ok(speed[1] > 8.9 && speed[1] <= 9.001);
    assert.ok(peaks[2] > 2.4 && peaks[2] < 2.54);
    assert.ok(peaks[4] > peaks[2] && peaks[4] < 3);
    assert.ok(distances[3] > 2.5 && distances[3] < 2.9);
    const sim = movement();
    for (const invalid of [-1, 6, 1.1, 'constructor', NaN, null])
      assert.equal(sim.usePower(invalid), false);
    sim.jump();
    sim.tick(0.11, still, 0);
    for (const leap of [2, 4]) assert.equal(sim.usePower(leap), false);
    sim.fly(2, false, 4);
    assert.equal(sim.usePower(3), false);
    sim.tick(10, still, 0);
    atStop(sim.state, 2);
  } finally {
    actor.dispose();
  }
});

test('a greeting animates the free wrist independently and resets after one second', () => {
  const { actor, animate } = makeRig(true);
  const sim = movement(),
    { state } = sim;
  sim.fly(2, true);
  sim.usePower(0);
  state.wave = 1;
  const samples = [];
  try {
    for (let i = 1; i <= 75; i++) {
      sim.tick(1 / 60, still, 0);
      animate(state, 0, 1 / 60, i / 60, 0, false, 0);
      if (i === 16 || i === 29 || i === 75)
        samples.push(actor.bones.leftHand.getWorldPosition(new Vector3()));
      if (i === 30) {
        near(state.wave, 0.5);
        near(state.power, 0.5);
      }
    }
    near(state.wave, 0);
    assert.ok(samples[0].distanceTo(samples[1]) > 0.08);
    assert.ok(samples[0].y > samples[2].y + 0.32);
  } finally {
    actor.dispose();
  }
});

test('a fall keeps the pelvis upright in air, folds on ground impact and clears every residual rotation', () => {
  const sim = movement(),
    { state } = sim;
  const { actor, animate } = makeRig(true);
  const hips = actor.bones.hips;
  const a = new Vector3(),
    b = new Vector3();
  try {
    sim.fly(8, true);
    for (let i = 0; i < 100 && !state.falling; i++) sim.tick(0.01, sprint, 0);
    assert.ok(state.falling);
    const duration = state.falling.duration;
    for (let i = 0; i < 24; i++) {
      sim.tick(duration / 30, still, 0);
      animate(state, 2, duration / 30, i * 0.03, 0, false, 0);
      actor.root.updateMatrixWorld(true);
      if (state.falling.phase === 'freefall') {
        near(hips.quaternion.w, 1);
        assert.ok(state.y > streetY);
        assert.equal(state.falling.impactTime, 0);
      } else {
        near(state.y, streetY);
        near(state.vy, 0);
      }
      for (const bone of Object.values(actor.bones)) {
        near(bone.quaternion.lengthSq(), 1);
        if (bone === hips) continue;
        near(
          bone.getWorldPosition(a).distanceTo(bone.parent.getWorldPosition(b)),
          bone.position.length()
        );
      }
    }
    assert.ok(Math.abs(hips.quaternion.w) < 0.91);
    sim.tick(2, still, 0);
    animate(state, 2, 0.1, 1, 0, false, 0);
    near(hips.quaternion.w, 1);
    atStop(state, 0);
    assert.equal(state.travelling, true);
  } finally {
    actor.dispose();
  }
});
