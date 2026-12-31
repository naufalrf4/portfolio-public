import assert from 'node:assert/strict';
import test from 'node:test';
import {
  Box3,
  Matrix4,
  Raycaster,
  Triangle,
  Vector3,
} from '../../prototype/assets/three.module.min.js';
import { createDistrict, platforms } from '../../prototype/district.js';
import { createMovement, stops } from '../../prototype/movement.js';
import { paths, waypoints } from '../../prototype/paths.js';
import { createWalk } from '../../prototype/walk.js';
import { createSkyways } from '../../prototype/skyways.js';
import { createVehicles } from '../../prototype/vehicles.js';
import { roles } from '../../prototype/roles.js';

const still = { x: 0, z: 0 };
const forward = { x: 0, z: -1, sprint: true };
const roofs = [[-5.5, 5.5, -4.8, 4.2], ...platforms];
const movement = () => createMovement(platforms, []);

function inside(area, x, z) {
  const [left, right, back, front] = roofs[area];
  return x >= left && x <= right && z >= back && z <= front;
}
function nextFrame(sim, input = still) {
  return sim.tick(1 / 60, input, 0);
}

function clearance({ x1, z1, x2, z2, width }) {
  const hx = x1 === x2 ? width / 2 : 0,
    hz = z1 === z2 ? width / 2 : 0;
  // Include the full 2.2 m costume envelope and up to 3 m of boosted jump.
  return new Box3(
    new Vector3(Math.min(x1, x2) - hx, 0.04, Math.min(z1, z2) - hz),
    new Vector3(Math.max(x1, x2) + hx, 5.22, Math.max(z1, z2) + hz)
  );
}

for (const compact of [false, true]) {
  test(`${compact ? 'compact' : 'full'} district hardware clears the entire walking and jumping corridor`, () => {
    const district = createDistrict({ compact }),
      solid = new Triangle();
    const spans = paths.map(clearance);
    try {
      district.root.updateMatrixWorld(true);
      for (const name of ['Dock lights and supports', 'Street architecture']) {
        const mesh = district.root.getObjectByName(name);
        const {
          attributes: { position },
          index,
        } = mesh.geometry;
        const vertex = (v, i) =>
          v.fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(mesh.matrixWorld);
        for (let i = 0; i < (index?.count ?? position.count); i += 3) {
          vertex(solid.a, i);
          vertex(solid.b, i + 1);
          vertex(solid.c, i + 2);
          if (Math.max(solid.a.y, solid.b.y, solid.c.y) < 0.04) continue;
          const blocked = spans.findIndex((box) => box.intersectsTriangle(solid));
          if (blocked >= 0) {
            const { from, to } = paths[blocked];
            assert.fail(name + ' obstructs ' + stops[from].name + ' to ' + stops[to].name);
          }
        }
      }
    } finally {
      district.dispose();
    }
  });
}

test('rendered spans match the collision surface and arrows follow the active direction', () => {
  const view = createSkyways({ compact: true }),
    sim = movement();
  const spanMesh = view.root.children.find((o) => o.geometry?.attributes.direction);
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 2);
  try {
    view.update(sim.state, 0, false, []);
    assert.equal(view.root.visible, false);
    sim.openPaths();
    view.root.updateMatrixWorld(true);
    for (const { from, to, x1, z1, x2, z2, width } of paths) {
      for (const side of [-0.499, 0, 0.499]) {
        const x = (x1 + x2) / 2 + (x1 === x2 ? side * width : 0);
        const z = (z1 + z2) / 2 + (z1 === z2 ? side * width : 0);
        ray.ray.origin.set(x, 1, z);
        for (const [route, sign] of [
          [[from, to], 1],
          [[to, from], -1],
          [[], 0],
        ]) {
          view.update(sim.state, 3, true, route);
          assert.equal(view.root.visible, true);
          const hit = ray.intersectObject(spanMesh)[0];
          assert.ok(hit && Math.abs(hit.point.y) < 1e-6);
          assert.equal(spanMesh.geometry.attributes.direction.getX(hit.face.a), sign);
          assert.ok(sim.canStand(x, z));
        }
      }
    }
    sim.enterComputer();
    view.update(sim.state, 1, false, []);
    assert.equal(view.root.visible, false);
  } finally {
    view.dispose();
  }
});

test('the three traffic fleets clear every bridge even at the lowest point of their suspension', () => {
  const vehicles = createVehicles({ compact: false });
  const sim = movement(),
    spans = paths.map(clearance),
    envelope = new Box3(),
    matrix = new Matrix4();
  sim.openPaths();
  try {
    for (const pilot of [1, 2, 3]) {
      vehicles.setRole(pilot, roles[pilot]);
      const fleet = vehicles.root.children.find((mesh) => mesh.isInstancedMesh && mesh.visible);
      fleet.geometry.computeBoundingBox();
      const start = fleet.instanceMatrix.array.slice();
      vehicles.update(sim.state, 9, true);
      assert.deepEqual(fleet.instanceMatrix.array, start);
      for (let i = 0; i < 250; i++) {
        vehicles.update(sim.state, i * 0.13, false);
        for (let j = 0; j < fleet.count; j++) {
          fleet.getMatrixAt(j, matrix);
          envelope.copy(fleet.geometry.boundingBox).applyMatrix4(matrix);
          assert.ok(
            !spans.some((box) => box.intersectsBox(envelope)),
            fleet.name + ' touches a bridge'
          );
        }
      }
      assert.notDeepEqual(fleet.instanceMatrix.array, start);
    }
  } finally {
    vehicles.dispose();
  }
});

test('each physical bridge overlaps two distinct roofs and crosses only empty space', () => {
  const sim = movement();
  const ids = new Set();
  const boxes = [];
  sim.openPaths();
  assert.equal(paths.filter(({ from, to }) => from === 0 || to === 0).length, 1);
  for (const { from, to, x1, z1, x2, z2, width } of paths) {
    const key = [from, to].sort((a, b) => a - b).join('/');
    assert.ok(!ids.has(key) && from !== to, key);
    ids.add(key);
    assert.ok((x1 === x2) !== (z1 === z2), key);
    assert.ok(width >= 2 && width <= 2.6, key);
    assert.ok(inside(from, x1, z1) && inside(to, x2, z2), key);
    const halfX = x1 === x2 ? width / 2 : 0,
      halfZ = z1 === z2 ? width / 2 : 0;
    const l = Math.min(x1, x2) - halfX,
      r = Math.max(x1, x2) + halfX;
    const b = Math.min(z1, z2) - halfZ,
      f = Math.max(z1, z2) + halfZ;
    for (const [left, right, back, front] of boxes)
      assert.ok(r < left || l > right || f < back || b > front, key + ' intersects another bridge');
    boxes.push([l, r, b, f]);
    for (const area of stops.keys()) {
      if (area === from || area === to) continue;
      const [left, right, back, front] = roofs[area];
      assert.ok(r < left || l > right || f < back || b > front, key + ' intersects roof ' + area);
    }
    const x = (x1 + x2) / 2,
      z = (z1 + z2) / 2;
    assert.ok(!roofs.some((_, area) => inside(area, x, z)), key);
    for (const side of [-1, 0, 1]) assert.ok(sim.canStand(x + side * halfX, z + side * halfZ), key);
    for (const side of [-1, 1])
      assert.ok(!sim.canStand(x + side * halfX * 1.01, z + side * halfZ * 1.01), key);
  }
});

test('the route includes both ends of each span, chooses the shorter return lane and owns its points', () => {
  for (const from of stops.keys())
    for (const to of stops.keys()) {
      const points = waypoints(from, to);
      const destination = points.pop();
      assert.deepEqual(destination, { area: to, x: stops[to].x, z: stops[to].z });
      assert.equal(points.length % 2, 0);
      let current = from;
      while (points.length) {
        const a = points.shift(),
          b = points.shift();
        assert.equal(a.area, current);
        const edge = paths.find(
          ({ from, to }) => (from === a.area && to === b.area) || (from === b.area && to === a.area)
        );
        assert.ok(edge);
        const start = a.area === edge.from ? a : b,
          end = start === a ? b : a;
        assert.deepEqual([start.x, start.z, end.x, end.z], [edge.x1, edge.z1, edge.x2, edge.z2]);
        current = b.area;
      }
      assert.equal(current, to);
    }
  assert.deepEqual(
    waypoints(0, 10)
      .filter((_, i) => i % 2)
      .map((p) => p.area),
    [1, 6, 8, 11, 10]
  );
  assert.deepEqual(
    waypoints(0, 12)
      .filter((_, i) => i % 2)
      .map((p) => p.area),
    [1, 7, 9, 12]
  );
  const route = waypoints(0, 1);
  route[0].x = 47;
  assert.equal(waypoints(0, 1)[0].x, 0);
  const walk = createWalk(movement());
  for (const bad of [-1, 13, 1.5, NaN, 'constructor', '3']) {
    assert.deepEqual(waypoints(0, bad), []);
    assert.deepEqual(waypoints(bad, 1), []);
    assert.equal(walk.start(bad), false);
    assert.equal(walk.active, false);
  }
});

test('the studio opens only its centre doorway, the circuit remains sealed and Home closes the paths', () => {
  const sim = movement(),
    { state } = sim;
  for (let i = 0; i < 90; i++) nextFrame(sim, forward);
  assert.ok(Math.abs(state.z + 3.96) < 1e-6);
  assert.equal(sim.canStand(0, -6), false);
  sim.openPaths();
  assert.ok(sim.canStand(0, -6));
  assert.equal(sim.canStand(1.32, -6), false);
  assert.equal(sim.canStand(1.32, -4.45), false);
  state.x = 1.36;
  for (let i = 0; i < 45; i++) nextFrame(sim, forward);
  assert.ok(Math.abs(state.z + 3.96) < 1e-6);
  state.x = 0;
  for (let i = 0; i < 29; i++) nextFrame(sim, forward);
  assert.equal(state.bridge.from, 0);
  assert.equal(state.bridge.to, 1);
  sim.enterComputer();
  for (let i = 0; i < 70; i++) nextFrame(sim, forward);
  assert.equal(state.z, -4.5);
  assert.equal(state.bridge, null);
  assert.equal(sim.canStand(0, -6, true), false);
  sim.fly(0, true);
  assert.equal(state.paths, true);
  sim.home();
  assert.equal(state.paths, false);
  assert.equal(sim.canStand(0, -6), false);
});

test('walking, sprinting and jumping traverse each bridge in both directions without flight', () => {
  for (const p of paths)
    for (const reverse of [true, false])
      for (const mode of ['walk', 'sprint', 'jump']) {
        const from = reverse ? p.to : p.from,
          to = reverse ? p.from : p.to;
        const startX = reverse ? p.x2 : p.x1,
          startZ = reverse ? p.z2 : p.z1;
        const direction = reverse ? -1 : 1;
        const input = {
          x: Math.sign(p.x2 - p.x1) * direction,
          z: Math.sign(p.z2 - p.z1) * direction,
          sprint: mode !== 'walk',
        };
        const sim = movement(),
          { state } = sim;
        sim.openPaths();
        sim.fly(from, true);
        Object.assign(state, { x: startX, z: startZ });
        if (mode === 'jump') sim.jump();
        let crossed = false;
        for (let frame = 0; frame < 180 && state.area !== to; frame++) {
          nextFrame(sim, input);
          assert.equal(state.falling, null);
          assert.equal(state.flight, null);
          assert.ok(sim.canStand(state.x, state.z));
          if (state.bridge) {
            assert.equal(state.area, from);
            assert.equal(state.bridge.from, from);
            assert.equal(state.bridge.to, to);
            if (!crossed) assert.equal(state.grounded, mode !== 'jump');
            crossed = true;
          }
        }
        assert.equal(crossed, true);
        assert.equal(state.area, to);
        assert.equal(state.bridge, null);
        assert.equal(state.respawns, 0);
      }
});

test('stepping sideways into a gap falls once, respawns with paths open, and flight can still take over', () => {
  for (const path of paths) {
    const sim = movement(),
      { state } = sim;
    sim.openPaths();
    sim.fly(path.from, true);
    Object.assign(state, { x: (path.x1 + path.x2) / 2, z: (path.z1 + path.z2) / 2 });
    nextFrame(sim);
    assert.equal(state.bridge.from, path.from);
    const input = path.x1 === path.x2 ? { x: 1, z: 0 } : forward;
    for (let i = 0; i < 50 && !state.falling; i++) nextFrame(sim, input);
    assert.ok(state.falling);
    assert.equal(state.bridge, null);
    assert.ok(!sim.canStand(state.x, state.z));
    sim.tick(3, still, 0);
    assert.equal(state.respawns, 1);
    assert.equal(state.area, 0);
    assert.equal(state.paths, true);
    assert.equal(state.travelling, true);
    for (let i = 0; i < 60; i++) nextFrame(sim, forward);
    assert.equal(state.bridge.to, 1);
    sim.fly(4, false, 1);
    assert.equal(state.bridge, null);
    assert.equal(state.flight.via, 'aircar');
    sim.tick(4, still, 0);
    assert.equal(state.area, 4);
    assert.equal(state.paths, true);
  }
});

test('autowalk reaches all 169 ordered pairs using continuous input, including irregular frame times', () => {
  const frames = [1 / 60, 0.025, 0.05, 0.22, 0.012];
  const sim = movement(),
    { state } = sim,
    walk = createWalk(sim);
  for (const from of stops.keys())
    for (const to of stops.keys()) {
      sim.home();
      sim.fly(from, true);
      assert.equal(walk.start(to), true);
      const route = walk.route.slice();
      const visited = [from];
      let arrived;
      for (let i = 0; i < 460 && walk.active; i++) {
        const { x, z } = state;
        const dt = frames[i % frames.length];
        arrived = walk.advance(dt);
        assert.ok(Math.hypot(state.x - x, state.z - z) <= 6.451 * dt);
        assert.equal(state.flight, null);
        assert.equal(state.falling, null);
        assert.equal(state.respawns, 0);
        assert.ok(sim.canStand(state.x, state.z));
        if (state.area !== visited.at(-1)) visited.push(state.area);
      }
      assert.equal(arrived, to, from + ' to ' + to);
      assert.deepEqual(visited, route);
      assert.equal(state.area, to);
      assert.equal(state.bridge, null);
      assert.ok(Math.hypot(state.x - stops[to].x, state.z - stops[to].z) < 0.18);
    }
});

test('manual takeover and a new destination can reverse mid-span without a jump in position or area', () => {
  const sim = movement(),
    walk = createWalk(sim),
    { state } = sim;
  let seed = 49320763;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (const path of paths)
    for (const reverse of [false, true])
      for (const turn of [false, true]) {
        sim.home();
        const from = reverse ? path.to : path.from,
          to = reverse ? path.from : path.to;
        sim.fly(from, true);
        sim.openPaths();
        const offset = (random() - 0.5) * path.width * 0.93;
        const x = (path.x1 + path.x2) / 2 + (path.x1 === path.x2 ? offset : 0);
        const z = (path.z1 + path.z2) / 2 + (path.z1 === path.z2 ? offset : 0);
        Object.assign(state, { x, z });
        nextFrame(sim);
        assert.equal(state.bridge.from, from);
        assert.equal(state.bridge.to, to);
        walk.start(to);
        walk.cancel();
        assert.equal(walk.active, false);
        assert.equal(walk.destination, null);
        const target = turn ? from : to;
        walk.start(target);
        assert.deepEqual([state.x, state.z, state.area], [x, z, from]);
        let arrived;
        for (let i = 0; i < 300 && walk.active; i++) {
          arrived = walk.advance(0.03 + random() * 0.04);
          assert.equal(state.falling, null);
          assert.equal(state.flight, null);
          if (state.bridge) assert.equal(state.area, from);
        }
        assert.equal(arrived, target);
        assert.equal(state.area, target);
        assert.equal(state.bridge, null);
      }
});
