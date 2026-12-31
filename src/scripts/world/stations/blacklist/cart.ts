/**
 * cart.ts — the launch cart Long pushes: a tipping bed on four wheels and a push
 * bar, on a short track from a stop block to a buffer.
 */
import { CylinderGeometry, Group, Mesh } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { addMesh } from '../../../stage/add-mesh';
import { coast, phase, reach, ring } from '../../motion';
import { bake, block, glow, solid } from '../../shapes';
import type { StationKit } from '../../types';
import { SECONDS } from './graph';
import { LAUNCH } from './plan';

export const PUSH = 0.12 * SECONDS;
export const RELEASE = 0.17 * SECONDS;
const ACCEL = 0.74;
const RUN = 0.55;                            // where the buffer stops it

/** Metres the cart has rolled at story second `t`. */
export function rolled(t: number): number {
  if (t <= PUSH) return 0;
  if (t < RELEASE) return (ACCEL * (t - PUSH) ** 2) / 2;
  const speed = ACCEL * (RELEASE - PUSH);
  const free = (ACCEL * (RELEASE - PUSH) ** 2) / 2 + coast(t - RELEASE, speed, 1.5);
  if (free < RUN) return free;
  const hit = RELEASE - Math.log(1 - ((RUN - (ACCEL * (RELEASE - PUSH) ** 2) / 2) * 1.5) / speed) / 1.5;
  return RUN - Math.abs(ring(t - hit, 0.05, 2.4, 6));
}

/** How far the bed has tipped forward, in radians. */
export const tipped = (t: number): number => 0.55 * (reach(phase(t, LAUNCH - 0.3, LAUNCH + 0.05)) - reach(phase(t, LAUNCH + 0.7, LAUNCH + 1.4)));

export function createCart({ colors, blob }: StationKit, bar: number) {
  const group = new Group();
  const metal = solid(colors.shell, 0.3, 0.6);
  const frame = solid(colors.metal, 0.45, 0.5);
  const tyre = solid(colors.dark, 0.7);
  const trim = glow(colors.accent, 1.4);
  const rails = new Group();
  for (const z of [0.82, 1.58]) block(rails, frame, [1.55, 0.03, 0.05], [bar + 0.62, 0.015, z], 0.01);
  block(rails, metal, [0.08, 0.2, 0.92], [bar + 1.36, 0.1, 1.2], 0.02);
  // Sleepers and a stop block on each rail give the track a beginning; nothing crosses where Long steps.
  for (const x of [-0.04, 0.34, 0.72, 1.1]) block(rails, frame, [0.09, 0.014, 0.92], [bar + x, 0.007, 1.2], 0.006);
  for (const z of [0.82, 1.58]) block(rails, metal, [0.13, 0.085, 0.11], [bar - 0.165, 0.042, z], 0.035);
  group.add(bake(rails));

  const cart = new Group();
  cart.userData.live = true;
  for (const z of [-0.36, 0.36]) {
    // Push frame: two uprights leaning back to the bar.
    addMesh(cart, new CylinderGeometry(0.022, 0.022, 0.9, 10), metal, [0.07, 0.68, z], [1, 1, 1], [0, 0, 0.155]);
    block(cart, frame, [0.62, 0.07, 0.05], [0.38, 0.22, z], 0.015);
  }
  addMesh(cart, new CylinderGeometry(0.028, 0.028, 0.86, 14), metal, [0, 1.11, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  for (const z of [-0.15, 0.15]) addMesh(cart, new CylinderGeometry(0.037, 0.037, 0.15, 14), solid(colors.cobalt, 0.5), [0, 1.11, z], [1, 1, 1], [Math.PI / 2, 0, 0]);
  bake(cart);
  const wheels = [0.14, 0.62].flatMap((x) => [-0.42, 0.42].map((z) => {
    const wheel = new Group();
    wheel.userData.live = true;
    wheel.position.set(x, 0.14, z);
    addMesh(wheel, new CylinderGeometry(0.11, 0.11, 0.07, 20), tyre, [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
    addMesh(wheel, new RoundedBoxGeometry(0.15, 0.03, 0.085, 2, 0.01), metal);
    cart.add(wheel);
    return wheel;
  }));
  const bed = new Group();
  bed.userData.live = true;
  bed.position.set(0.72, 0.3, 0);
  block(bed, metal, [0.62, 0.05, 0.86], [-0.31, 0, 0], 0.02);
  for (const z of [-0.44, 0.44]) block(bed, frame, [0.62, 0.09, 0.035], [-0.31, 0.04, z], 0.012);
  block(bed, frame, [0.035, 0.12, 0.86], [-0.62, 0.06, 0], 0.012);
  block(bed, trim, [0.014, 0.014, 0.8], [0.002, 0.012, 0], 0);
  bake(bed);
  cart.add(bed);
  const shadow: Mesh = blob(0.55);
  shadow.position.set(0.38, 0.008, 0);
  cart.add(shadow);
  cart.position.set(bar, 0, 1.2);
  group.add(cart);

  return {
    group,
    update(t: number) {
      const run = rolled(t);
      cart.position.x = bar + run;
      for (const wheel of wheels) wheel.rotation.z = -run / 0.11;
      bed.rotation.z = -tipped(t);
    },
  };
}
