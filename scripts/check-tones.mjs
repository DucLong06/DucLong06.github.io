/** Self-check for the tone classifier and contour maths. Run: node scripts/check-tones.mjs (Node 22.18+). */
import assert from 'node:assert/strict';
import { TONES, classifyStroke, contourPath, edgePath, resample } from '../src/data/tones.ts';

// A shaky hand: 40 uneven points with a fixed wobble.
const draw = (f) =>
  resample(Array.from({ length: 40 }, (_, i) => ({ x: 0.1 + 0.7 * (i / 39) ** 1.2, pitch: f((i / 39) ** 1.2) + 0.15 * Math.sin(i * 7) })));

assert.equal(classifyStroke(draw(() => 3), 0.7), 'ngang');
assert.equal(classifyStroke(draw((t) => 4 - 3 * t), 0.7), 'huyen');
assert.equal(classifyStroke(draw((t) => 1 + 3 * t), 0.7), 'sac');
assert.equal(classifyStroke(draw((t) => 1 + 3 * Math.abs(2 * t - 1)), 0.7), 'hoi');
assert.equal(classifyStroke(draw((t) => 3 + 1.5 * Math.sin(t * 2 * Math.PI)), 0.7), 'nga');
assert.equal(classifyStroke(draw((t) => 4 - 3 * t), 0.12), 'nang');
assert.equal(classifyStroke(resample([{ x: 0.5, pitch: 3 }]), 0), 'ngang');

for (const tone of TONES) {
  assert.ok(!/NaN|undefined/.test(contourPath(tone, 100, 10) + edgePath(tone, 100, 10)), tone.id);
  assert.ok(tone.pitch.every((p) => p >= 1 && p <= 5), `${tone.id} stays on the staff`);
}
console.log('tones: ok');
