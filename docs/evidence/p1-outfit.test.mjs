import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from '../../prototype/assets/three.module.min.js';
import { createGear } from '../../prototype/gear.js';
import { createMovement } from '../../prototype/movement.js';
import { toolGrips } from '../../prototype/outfits.js';
import { createAnimator } from '../../prototype/poses.js';
import { roles } from '../../prototype/roles.js';
import { createRunner } from '../../prototype/runner.js';

const dt = 1 / 60;
const still = { x: 0, z: 0 };
const rig = (compact = true) => {
  const actor = createRunner({ compact });
  const animate = createAnimator(actor);
  const movement = createMovement([[0, 6, -15, -9]], []);
  return { actor, animate, movement, state: movement.state };
};
const soles = (actor) => {
  actor.root.updateMatrixWorld(true);
  return [actor.bones.leftFoot, actor.bones.rightFoot].map((foot) =>
    new Vector3(0, -0.12, 0.2).applyMatrix4(foot.matrixWorld)
  );
};

for (const compact of [false, true]) {
  test(`${compact ? 'compact' : 'full'} costume swaps retain one portrait and skeleton, then release every buffer once`, () => {
    const { actor, animate, state } = rig(compact);
    const meshes = actor.root.children.filter((object) => object.isSkinnedMesh);
    const body = actor.root.getObjectByName('Runner');
    const clothing = actor.root.getObjectByName('Outfit');
    const edge = actor.root.getObjectByName('Outfit ink');
    const portrait = body.geometry.attributes.portraitUV;
    const cache = [];
    let released = 0;
    try {
      assert.ok(portrait.array.some((value) => value > 0));
      assert.equal(meshes.length, 4);
      assert.ok(meshes.every((mesh) => mesh.skeleton === body.skeleton));
      // The first use of a costume can happen anywhere in the city, mid-pose.
      Object.assign(state, { x: 11, z: -31, y: 1.2, grounded: false, heading: 1.83 });
      for (const i of roles.keys()) {
        animate(state, i, dt, i * 0.35, 0.5, false, 0);
        actor.root.updateMatrixWorld(true);
        actor.setRole(i, roles[i]);
        const geo = clothing.geometry;
        cache.push(geo);
        assert.equal(edge.geometry, geo);
        assert.equal(body.geometry.attributes.portraitUV, portrait);
        assert.equal(
          geo.attributes.portraitUV.array.some((value) => value > 0),
          false
        );
        assert.equal(geo.attributes.position.count, geo.attributes.skinIndex.count);
        for (const attribute of Object.values(geo.attributes))
          assert.ok(attribute.array.every(Number.isFinite));
        assert.ok(geo.index.array.every((index) => index < geo.attributes.position.count));
        geo.computeBoundingBox();
        const { min, max } = geo.boundingBox;
        assert.ok(min.x > -1 && max.x < 1 && min.z > -1 && max.z < 1 && min.y >= 0 && max.y < 2.2);
        const triangles = (body.geometry.index.count + geo.index.count) / 3;
        assert.ok(triangles <= (compact ? 11000 : 22000));
      }
      assert.equal(new Set(cache).size, 6);
      const shapes = cache.map(({ boundingBox }) =>
        boundingBox.getSize(new Vector3()).toArray().join(',')
      );
      assert.equal(new Set(shapes).size, 6);
      for (const i of roles.keys()) {
        actor.setRole(i, roles[i]);
        assert.equal(clothing.geometry, cache[i]);
      }
      for (const geo of [body.geometry, ...cache])
        geo.addEventListener('dispose', () => released++);
    } finally {
      actor.dispose();
    }
    actor.dispose();
    assert.equal(released, 7);
  });
}

test('grips track the actual palm under rotation and the stylus passes along the fingers', () => {
  const { actor, animate, state } = rig();
  const gear = createGear();
  try {
    for (let role = 1; role < roles.length; role++) {
      actor.setRole(role, roles[role]);
      gear.setRole(role, roles[role]);
      const grip = toolGrips[role];
      const bone = actor.bones[grip.hand];
      for (let frame = 0; frame < 55; frame++) {
        const time = frame * dt;
        state.heading = time * 1.4;
        animate(state, role, dt, time, 0.22, false, 0);
        gear.update(actor, state, time, 0.22, false);
        const socket = bone.localToWorld(new Vector3(...grip.center));
        assert.ok(gear.root.position.distanceTo(socket) < 1e-7);
        if (role === 5) {
          const nib = new Vector3(0, 1, 0).applyQuaternion(gear.root.quaternion);
          const barrel = new Vector3(0, 0, -1).transformDirection(bone.matrixWorld);
          assert.ok(nib.dot(barrel) > 0.99999);
        }
      }
    }
  } finally {
    gear.dispose();
    actor.dispose();
  }
});

test('idle expression and scarf move on demand, reduced motion preserves a still portrait', () => {
  const { actor, animate, state } = rig();
  const samples = new Set();
  try {
    for (const role of roles.keys()) {
      actor.setRole(role, roles[role]);
      animate(state, role, dt, 0, 0, true, 0);
      const expression = actor.expression.toArray();
      samples.add(expression.join(','));
      animate(state, role, dt, 5.37, 1, true, 0);
      assert.deepEqual(actor.expression.toArray(), expression);
      assert.equal(actor.wind.lengthSq(), 0);
    }
    assert.equal(samples.size, 6);
    const cloth = actor.root.getObjectByName('Outfit').geometry.attributes.flex;
    assert.ok(cloth.array.includes(255) && cloth.array.includes(0));
    animate(state, 5, dt, 5.36 - 5 * 0.57, 0, false, 0);
    assert.ok(actor.expression.x > 0.98);
    assert.ok(actor.wind.lengthSq() > 0);
    animate(state, 5, dt, 5.7 - 5 * 0.57, 0, false, 0);
    assert.ok(actor.expression.x < 0.25);
  } finally {
    actor.dispose();
  }
});

test('pose changes alternate foot contact and a grounded portal never starts a jump', () => {
  const { actor, animate, movement, state } = rig();
  try {
    for (const role of [1, 2, 3, 4, 5, 0]) {
      for (let frame = 0; frame < 45; frame++) {
        animate(state, role, dt, frame * dt, Math.sin((frame / 45) * Math.PI), false, 0);
        const points = soles(actor);
        assert.ok(Math.abs(Math.min(...points.map((p) => p.y))) < 1e-6);
      }
    }
    movement.fly(1);
    let crouch = Infinity;
    while (state.flight) {
      movement.tick(dt, still, 0);
      animate(state, 0, dt, 0, 0, false, 0);
      crouch = Math.min(crouch, actor.bones.hips.position.y);
      for (const toe of soles(actor)) assert.ok(Math.abs(toe.y) < 1e-6);
    }
    assert.ok(crouch < 0.75);
    assert.equal(state.area, 1);
  } finally {
    actor.dispose();
  }
});

test('the loaded sole stays locked to the ground during a steady run and sprint', () => {
  const { actor, animate, state } = rig();
  try {
    for (const speed of [3.7, 6.45]) {
      let previous;
      let contacts = 0;
      for (let frame = 0; frame < 150; frame++) {
        const distance = speed * dt * frame;
        Object.assign(state, { speed, cycle: distance * 2.28, z: distance, travelling: true });
        animate(state, 0, dt, frame * dt, 0, false, 0);
        const points = soles(actor);
        if (frame > 50) {
          for (let i = 0; i < 2; i++) {
            if (Math.abs(points[i].y) + Math.abs(previous[i].y) > 1e-6) continue;
            assert.ok(points[i].distanceTo(previous[i]) < 1e-5);
            contacts++;
          }
        }
        previous = points;
      }
      assert.ok(contacts > 70);
    }
  } finally {
    actor.dispose();
  }
});
