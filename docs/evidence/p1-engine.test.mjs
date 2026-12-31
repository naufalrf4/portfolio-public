import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as T from '../../prototype/assets/three.module.min.js';
import { createDescent } from '../../prototype/descent.js';
import { createDistrict, platforms } from '../../prototype/district.js';
import { createEffects } from '../../prototype/effects.js';
import { createMovement, streetY } from '../../prototype/movement.js';
import { createAnimator } from '../../prototype/poses.js';
import { createPrintPass } from '../../prototype/print-pass.js';
import { budgetMirror, createRenderBudget } from '../../prototype/render-budget.js';
import { roles } from '../../prototype/roles.js';
import { createRooftop } from '../../prototype/rooftop.js';
import { createRunner } from '../../prototype/runner.js';

const still = { x: 0, z: 0 };
const run = { x: 1, z: 0, sprint: true };
const near = (a, b, tolerance = 1e-6) =>
  assert.ok(Math.abs(a - b) < tolerance, a + ' should approach ' + b);
function leaveDeck(jumping = false) {
  const m = createMovement(platforms, []);
  m.openPaths();
  m.fly(3, true);
  for (let i = 0; i < 93 && !m.state.falling; i++) {
    if (jumping && i === 31) m.jump();
    m.tick(1 / 60, run, 0);
  }
  assert.equal(m.state.falling?.phase, 'freefall');
  return m;
}

test('gravity, air steering, ground impact and respawn are independent of frame partitioning', () => {
  for (const jumping of [false, true]) {
    const sim = leaveDeck(jumping),
      partitioned = leaveDeck(jumping),
      coast = leaveDeck(jumping);
    const { state: s } = sim,
      f = s.falling;
    if (jumping) assert.ok(f.vy > 0 && f.y > 0);
    const dt = 0.78 * f.airTime;
    const steer = { x: 0, z: 1 };
    sim.tick(dt, steer, 0);
    coast.tick(dt, still, 0);
    for (let i = 0; i < 73; i++) partitioned.tick(dt / 73, steer, 0);
    assert.equal(f.phase, 'freefall');
    assert.equal(s.grounded, false);
    assert.equal(f.impactTime, 0);
    near(s.y, f.y + f.vy * f.elapsed - 9.5 * f.elapsed * f.elapsed);
    near(s.vy, f.vy - 19 * f.elapsed);
    assert.ok(s.z - coast.state.z > 0.31 && s.z - coast.state.z < 0.38);
    for (const key of ['x', 'y', 'z', 'vx', 'vy', 'vz']) near(s[key], partitioned.state[key]);
    sim.tick(f.airTime - f.elapsed - 0.001, still, 0);
    assert.equal(f.phase, 'freefall');
    assert.ok(s.y > streetY);
    sim.tick(0.0011, still, 0);
    assert.equal(f.phase, 'impact');
    assert.equal(s.grounded, true);
    near(s.y, streetY);
    near(s.vy, 0);
    near(f.impactTime, 0.0001);
    assert.equal(s.landing, 0);
    const before = [s.x, s.y, s.z];
    sim.tick(0.68, run, 0);
    assert.deepEqual([s.x, s.y, s.z], before);
    assert.equal(s.respawns, 0);
    sim.tick(0.3, run, 0);
    assert.deepEqual([s.x, s.y, s.z, s.respawns, s.area, s.landing], [0, 0, 0, 1, 0, 0]);
    assert.equal(s.falling, null);
    assert.equal(s.paths, true);
    assert.equal(s.travelling, true);
    sim.tick(8, still, 0);
    assert.equal(s.respawns, 1);
  }
});

for (const compact of [false, true])
  test(`${compact ? 'compact' : 'full'} impact resolves every suit against its lowest skinned vertex`, () => {
    const actor = createRunner({ compact }),
      animate = createAnimator(actor),
      p = new T.Vector3();
    const skins = ['Runner', 'Outfit'].map((name) => actor.root.getObjectByName(name));
    try {
      for (const pilot of roles.keys()) {
        actor.setRole(pilot, roles[pilot]);
        const sim = leaveDeck(),
          s = sim.state,
          f = s.falling;
        const frame = (dt) => {
          sim.tick(dt, still, 0);
          animate(s, pilot, dt, f.elapsed, 0, false, 0);
          actor.root.updateMatrixWorld(true);
        };
        frame(0.77);
        near(actor.bones.hips.quaternion.w, 1);
        assert.equal(s.grounded, false);
        frame(f.airTime - f.elapsed + 0.016);
        for (const dt of [0.106, 0.29, 0.321]) {
          frame(dt);
          let min = Infinity;
          for (const skin of skins)
            for (let i = 0; i < skin.geometry.attributes.position.count; i++) {
              skin.getVertexPosition(i, p);
              min = Math.min(min, p.y);
            }
          // The skinned garment or sole is on the ground, apart from a short
          // dissipating rebound after the torso makes contact.
          assert.ok(
            min >= -0.001 && min < 0.064,
            'pilot ' + pilot + ' at ' + f.impactTime + ': ' + min
          );
        }
        assert.ok(actor.bones.hips.rotation.x < -1.47);
        assert.ok(actor.bones.hips.position.y < 0.45);
        frame(0.2);
        near(actor.bones.hips.quaternion.w, 1);
      }
    } finally {
      actor.dispose();
    }
  });

test('street floor matches the physics height, traffic clears the landing and effects wait for contact', () => {
  const scene = createDescent({ compact: true }),
    effects = createEffects(),
    sim = leaveDeck();
  const actor = createRunner({ compact: true }),
    animate = createAnimator(actor);
  const view = new T.PerspectiveCamera(55, 1, 0.07, 100),
    aim = new T.Vector3();
  const { state: s } = sim,
    fall = s.falling;
  const road = scene.root.getObjectByName('Landing pavement'),
    traffic = scene.root.getObjectByName('Street taxis');
  const chips = effects.root.children.find((o) => o.isInstancedMesh);
  const ring = effects.root.children.find((o) => o.geometry.type === 'RingGeometry');
  const frame = (dt, reduced = false) => {
    sim.tick(dt, still, 0);
    view.position.set(s.x, s.y + 2.4, s.z + 3.65);
    aim.set(s.x, s.y + 0.9, s.z);
    scene.update(view, aim, s, fall.elapsed, reduced, true);
    scene.root.updateMatrixWorld(true);
    effects.update(view, s, fall.elapsed, reduced);
    animate(s, 0, dt, fall.elapsed, 0, reduced, 0);
  };
  const district = createDistrict({ compact: true });
  try {
    const ground = district.root.getObjectByName('Street architecture');
    district.root.updateMatrixWorld(true);
    const street = new T.Raycaster(new T.Vector3(0, -10, -18.41), new T.Vector3(0, -1, 0));
    assert.ok(street.intersectObject(ground).some((hit) => Math.abs(streetY - hit.point.y) < 1e-6));
    assert.ok(
      traffic.isInstancedMesh &&
        traffic.material.isMeshStandardMaterial &&
        traffic.material.vertexColors
    );
    const fleetColors = new Set();
    frame(0.61);
    assert.ok(scene.root.visible && view.position.y < 1);
    assert.equal(ring.visible, false);
    assert.equal(chips.visible, false);
    const location = scene.root.position.clone();
    const matrix = new T.Matrix4(),
      carBox = new T.Box3();
    traffic.geometry.computeBoundingBox();
    for (const pilot of roles.keys()) {
      scene.setRole(pilot, roles[pilot]);
      assert.equal(traffic.visible, pilot < 4);
      const pigment = traffic.geometry.attributes.color.array;
      assert.ok(pigment.every(Number.isFinite));
      fleetColors.add(pigment.subarray(0, 3).join(','));
      const ray = new T.Raycaster(new T.Vector3(s.x, streetY + 1, s.z), new T.Vector3(0, -1, 0));
      const contact = ray.intersectObject(road)[0];
      assert.ok(contact);
      near(contact.point.y, streetY, 0.01);
    }
    assert.equal(fleetColors.size, roles.length);
    scene.setRole(0, roles[0]);
    for (let i = 0; i < traffic.count; i++) {
      traffic.getMatrixAt(i, matrix);
      carBox.copy(traffic.geometry.boundingBox).applyMatrix4(matrix);
      assert.ok(carBox.max.z < -2 && carBox.max.y > 1.35);
      assert.ok(carBox.max.x - carBox.min.x > 4);
      for (const z of [carBox.min.z, matrix.elements[14], carBox.max.z]) {
        const origin = road.localToWorld(new T.Vector3(-16, 0.85, z));
        const along = new T.Vector3(1, 0, 0).transformDirection(road.matrixWorld);
        const lane = new T.Raycaster(origin, along, 0, 32);
        assert.equal(lane.intersectObject(road).length, 0, 'the taxi must clear the viaduct');
      }
    }
    frame(fall.airTime - fall.elapsed + 0.055);
    assert.equal(s.falling.phase, 'impact');
    assert.deepEqual(scene.root.position, location);
    assert.ok(view.position.y < streetY + 4.1 && view.position.y > streetY);
    assert.ok(chips.visible && ring.visible);
    near(chips.position.y, streetY);
    frame(0.065, true);
    assert.equal(chips.visible, false);
    assert.equal(ring.visible, false);
    near(actor.bones.hips.quaternion.w, 1);
    const still = traffic.instanceMatrix.array.slice();
    frame(0.33, true);
    assert.deepEqual(traffic.instanceMatrix.array, still);
    frame(0.75);
    assert.equal(scene.root.visible, false);
    assert.equal(chips.visible, false);
    assert.equal(ring.visible, false);
  } finally {
    district.dispose();
    scene.dispose();
    effects.dispose();
    actor.dispose();
  }
});

function sample(budget, frames, ms, cpu = 3) {
  const changes = [];
  for (let i = 0; i < frames; i++) if (budget.sample(ms, cpu)) changes.push(budget.mode);
  return changes;
}
test('only sustained frame pressure changes the budget, then a longer healthy interval restores it', () => {
  const b = createRenderBudget();
  assert.equal(b.mode, 'full');
  for (let i = 0; i < 12; i++) {
    sample(b, 30, 16.667);
    b.sample(405, 143);
  }
  assert.equal(b.mode, 'full');
  b.reset();
  assert.deepEqual(sample(b, 31, 40), []);
  b.sample(5000, 1);
  assert.deepEqual(sample(b, 37, 40), []);
  assert.deepEqual(sample(b, 1, 40), ['balanced']);
  assert.equal(b.direct, false);
  assert.deepEqual(sample(b, 75, 18.9), []);
  assert.deepEqual(sample(b, 150, 16.66), []);
  assert.deepEqual(sample(b, 180, 16.66), ['full']);
  b.reset();
  assert.deepEqual(sample(b, 450, 34, 56), ['balanced', 'lite', 'economy']);
  assert.equal(b.direct, true);
  b.setLight(true);
  assert.deepEqual(sample(b, 2200, 16.5), ['lite']);
  assert.equal(b.light, true);
  assert.equal(b.direct, true);
  b.setLight(false);
  assert.equal(b.mode, 'full');
  for (const ms of [0, NaN, -1, Infinity]) assert.equal(b.sample(ms, 3), false);
  assert.equal(b.mode, 'full');
});

test('all quality rungs respect physical pixel ceilings and a manual Light choice on either device', () => {
  for (const compact of [false, true]) {
    const b = createRenderBudget({ compact });
    assert.equal(b.light, compact);
    b.setLight(false);
    const visited = new Set();
    const sizes = [
      [360, 800],
      [390, 844],
      [768, 1024],
      [1280, 800],
      [1440, 900],
      [3840, 2160],
    ];
    for (let i = 0; i < 300; i++) {
      const rank = ['full', 'balanced', 'lite', 'economy'].indexOf(b.mode);
      visited.add(rank);
      const cap = (compact ? [770000, 560000, 395000, 235000] : [1650000, 1070000, 520000, 320000])[
        rank
      ];
      for (const [w, h] of sizes) {
        const size = b.size(w, h, 3);
        assert.ok(size.width * size.height <= cap);
        assert.ok(size.ratio <= (compact ? 1.33 : 1.5));
        assert.ok(b.size(w, h, 0.85).ratio <= 0.85);
        near(size.width / size.height, w / h, 0.007);
      }
      b.sample(65, 5);
    }
    assert.deepEqual([...visited], [0, 1, 2, 3]);
    b.setLight(true);
    sample(b, 1500, 16.1);
    assert.equal(b.mode, 'lite');
  }
});

test('Light never renders a second mirrored city, and compact Full uses a single grade without bloom', () => {
  for (const compact of [true, false]) {
    const roof = createRooftop({ compact, hdr: true });
    const reflect = roof.root.onBeforeRender;
    const mirror = budgetMirror(roof.root, compact);
    const calls = [];
    const renderer = {
      setRenderTarget: (t) => {
        if (t) calls.push(t.width);
      },
      render: (obj) => calls.push(obj),
    };
    const post = createPrintPass(renderer, { compact, hdr: true });
    try {
      for (const mode of ['full', 'balanced', 'lite', 'economy', 'full']) {
        mirror.setMode(mode);
        const live = !compact && mode === 'full';
        assert.equal(roof.root.getRenderTarget().width, live ? 512 : 1);
        assert.equal(roof.root.onBeforeRender === reflect, live);
        if (!live) roof.root.onBeforeRender();
        post.resize(513, 824, mode);
      }
      post.resize(640, 384, compact ? 'full' : 'balanced');
      post.draw(new T.Scene(), new T.PerspectiveCamera(), 2, 0);
      assert.equal(calls.length, 3);
      assert.equal(calls[0], 640);
      assert.equal(calls[2].children[0].material.uniforms.shafts.value, false);
    } finally {
      mirror.dispose();
      assert.equal(roof.root.onBeforeRender, reflect);
      post.dispose();
      roof.dispose();
    }
  }
});
