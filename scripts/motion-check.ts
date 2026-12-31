/**
 * motion-check.ts — asserts what src/scripts/world/motion.ts promises.
 *
 *   node --experimental-strip-types scripts/motion-check.ts     (Node 22.6+)
 */
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { drop, follow, hash, record, reach, route, seeded, spring, toss, track } from '../src/scripts/world/motion.ts';

const near = (a: number, b: number, within = 1e-3, what = '') => assert.ok(Math.abs(a - b) <= within, `${what}: ${a} is not ${b}`);

const from = new Vector3(1, 2, 3);
const to = new Vector3(-1, 0.5, 4);
const at = new Vector3();
near(toss(at, from, to, 0.8, 0).distanceTo(from), 0, 1e-9, 'toss starts');
near(toss(at, from, to, 0.8, 0.8).distanceTo(to), 0, 1e-9, 'toss lands on target');
near(toss(at, from, to, 0.8, 5).distanceTo(to), 0, 1e-9, 'toss stays');

for (let t = 0; t < 4; t += 0.001) assert.ok(drop(t, 1, 0.5) >= -1e-9 && drop(t, 1, 0.5) <= 1, `drop at ${t}`);
assert.equal(drop(10, 1, 0.5), 0);

for (const zeta of [0.3, 0.7, 1]) near(spring(10, 3, zeta), 1, 1e-3, 'spring ends at 1');
assert.equal(spring(-1, 3), 0);
assert.equal(reach(2), 1);

const out = [0];
const path = track([{ t: 0, v: [0] }, { t: 1, v: [2] }, { t: 2, v: [2] }, { t: 3, v: [-1] }]);
let before = 0;
for (let t = 0; t <= 3; t += 0.01) {
  const [v] = path(t, out);
  assert.ok(v <= 2 + 1e-9 && v >= -1 - 1e-9, `track overshoots at ${t}: ${v}`);
  if (t <= 1) assert.ok(v >= before - 1e-9, 'track is monotone');
  if (t >= 1 && t <= 2) near(v, 2, 1e-9, 'flat where equal');
  before = v;
}

const state = { x: 0, v: 0 };
for (let i = 0; i < 300; i++) assert.ok(follow(state, 5, 9, 1 / 60) <= 5 + 1e-9, 'follow overshoots');
near(state.x, 5, 1e-3, 'follow converges');
follow(state, 9, 9, 0);
near(state.x, 5, 1e-3, 'follow holds with no time');

const replay = record(new Float32Array([0]), 1, (s, dt) => { s[0] += dt; });
near(replay(0.5, new Float32Array(1))[0], 0.5, 1e-4, 'record replays');

const walk = route([{ t: 0, x: 0, z: 0 }, { t: 0.5, x: 2, z: 0 }, { t: 1, x: 2, z: 0, heading: 0 }]);
const direction = { at: new Vector3(), heading: 0, walk: 0, gone: 0 } as Parameters<typeof walk>[1];
walk(1, direction);
near(direction.at.x, 2, 1e-9, 'route ends at exit');
near(direction.gone, 2, 1e-9, 'route measures');
near(direction.heading, 0, 1e-9, 'route faces as asked');
walk(0.25, direction);
assert.ok(direction.walk > 0.9 && Math.abs(direction.heading - Math.PI / 2) < 1e-6, 'route walks forwards');

assert.equal(seeded(7)(), seeded(7)());
for (let n = 0; n < 1000; n++) assert.ok(hash(n) >= 0 && hash(n) < 1);
console.log('motion-check: all good');
