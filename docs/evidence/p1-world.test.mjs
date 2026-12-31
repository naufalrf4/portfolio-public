import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createMovement, stops } from '../../prototype/movement.js';
import { platforms } from '../../prototype/district.js';
import { destination } from '../../prototype/journey.js';
import { createGear } from '../../prototype/gear.js';
import { createRunner } from '../../prototype/runner.js';
import { createAnimator } from '../../prototype/poses.js';
import { work } from '../../prototype/projects.js';
import { page } from '../../prototype/pages.js';

test('the circuit has its own floor, limits, jump and exits to every station', () => {
  const m = createMovement(platforms, [[-8, 8, -8, 8]]);
  for (const [i, stop] of stops.entries()) {
    m.enterComputer();
    for (const [x, z] of [
      [-1, 1],
      [1, -1],
    ]) {
      for (let j = 0; j < 40; j++) m.tick(0.1, { x, z, sprint: true }, 0);
      assert.deepEqual([m.state.x, m.state.z], [x * 3.5, z > 0 ? 2.5 : -4.5]);
      assert.equal(m.state.area, 2);
      assert.equal(m.state.grounded, true);
    }
    m.jump();
    assert.ok(m.tick(0.05, { x: 0, z: 0 }, 0).y > 0);
    m.fly(i, true);
    assert.deepEqual(
      [m.state.cyber, m.state.area, m.state.x, m.state.y, m.state.z],
      [false, i, stop.x, 0, stop.z]
    );
  }
  m.enterComputer();
  m.home();
  assert.deepEqual(m.state, createMovement([], []).state);
});

test('each route has a finite viewpoint and resolves the matching zone', () => {
  const paths = [
    '/projects',
    '/playground',
    '/about',
    '/contact',
    '/publications',
    '/cv',
    '/chat',
    '/guestbook',
    '/auth/sign-in',
    '/404',
  ];
  const shots = paths.map(destination);
  assert.equal(new Set(shots.map((s) => s.eye.join(','))).size, paths.length);
  for (const shot of shots) {
    assert.ok([...shot.look, ...shot.eye].every(Number.isFinite));
    assert.notDeepEqual(shot.look, shot.eye);
  }
  assert.equal(destination('/projects/monevhub').roof, 1);
  assert.equal(destination('/playground/sensor').portal, true);
  assert.equal(destination('/contact/meeting').roof, 10);
  for (const [i,stop] of stops.entries()) if(i) assert.equal(destination(stop.path).roof, i, stop.path);
  assert.equal(destination('/__proto__'), destination('/404'));
  assert.match(page('/projects/nonexistent', false, []), /Off the map/);
});

test('all 25 public project slugs open locally and use a local WebP cover', () => {
  assert.equal(new Set(work.map(([slug]) => slug)).size, 25);
  for (const [slug, name, , , tech] of work) {
    assert.ok(
      tech.split(' · ').every((t) => t.length < 36),
      slug + ' technology labels'
    );
    const text = page('/projects/' + slug, false, []);
    assert.ok(text.includes('<h1>' + name + '</h1>'), slug);
    assert.ok(text.includes('work/' + slug + '.webp'), slug);
    const url = new URL('../../prototype/assets/work/' + slug + '.webp', import.meta.url);
    assert.ok(existsSync(url));
    assert.equal(readFileSync(url).subarray(8, 12).toString(), 'WEBP');
  }
});

test('all role objects track a live wrist, disappear when travelling and release their buffers', () => {
  const gear = createGear(),
    actor = createRunner({ compact: true });
  const pose = createAnimator(actor);
  const { state } = createMovement([], []);
  let geometries = 0,
    disposed = 0;
  for (let i = 1; i <= 5; i++) {
    gear.setRole(i, [null, null, null, '#ff493e', '#6efff6']);
    pose(state, i, 0, 0, 0, true, 0);
    gear.update(actor, state, 0.22, 0, false);
    assert.ok(gear.root.visible);
    assert.equal(gear.root.children.filter((o) => o.visible).length, 1);
    assert.ok(gear.root.position.toArray().every(Number.isFinite));
    gear.update(actor, { ...state, travelling: true }, 1, 0, false);
    assert.equal(gear.root.visible, false);
  }
  gear.root.traverse((o) => {
    if (!o.geometry) return;
    geometries++;
    o.geometry.computeBoundingSphere();
    assert.ok(Number.isFinite(o.geometry.boundingSphere.radius));
    o.geometry.addEventListener('dispose', () => disposed++);
  });
  gear.dispose();
  actor.dispose();
  assert.ok(geometries >= 5);
  assert.equal(disposed, geometries);
});
