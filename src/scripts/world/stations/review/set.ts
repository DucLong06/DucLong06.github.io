/** set.ts — the conveyor with its rollers and slats, the robot's rail and the queue. */
import { BoxGeometry, CylinderGeometry, Group, Vector3 } from 'three';
import { bake, block, Instances, solid, glow } from '../../shapes';
import type { StationKit } from '../../types';
import { createSlab } from './card';
import { BELT_Y, CARD, lineH } from './timeline';

const LEFT = -3.15;
const RIGHT = 3.3;
const Z = -0.2;

export function createConveyor(kit: StationKit) {
  const { colors, blob } = kit;
  const group = new Group();
  const metal = solid(colors.shell, 0.32, 0.55);
  const base = solid(colors.metal, 0.45, 0.45);
  const strip = glow(colors.accent, 1.4);
  const mid = (LEFT + RIGHT) / 2;
  const length = RIGHT - LEFT;
  block(group, solid(colors.dark, 0.7, 0.2), [length, 0.07, 0.66], [mid, BELT_Y - 0.065, Z], 0.02);
  for (const z of [-0.38, 0.38]) {
    block(group, metal, [length + 0.1, 0.11, 0.06], [mid, BELT_Y - 0.075, Z + z], 0.025);
    block(group, strip, [length - 0.2, 0.012, 0.006], [mid, BELT_Y - 0.075, Z + z + 0.032 * Math.sign(z)], 0);
  }
  for (const x of [LEFT + 0.3, -0.85, 0.85, RIGHT - 0.3]) {
    for (const z of [-0.3, 0.3]) block(group, base, [0.09, BELT_Y - 0.13, 0.09], [x, (BELT_Y - 0.13) / 2, Z + z], 0.025);
    block(group, base, [0.14, 0.04, 0.78], [x, 0.02, Z], 0.012);
    const shadow = blob(0.4);
    shadow.position.set(x, 0.007, Z);
    group.add(shadow);
  }
  // The robot's rail.
  for (const y of [0.5, 0.58]) block(group, metal, [length - 0.4, 0.04, 0.07], [mid, y, -0.98], 0.015);
  for (const x of [LEFT + 0.35, RIGHT - 0.35]) block(group, base, [0.12, 0.62, 0.12], [x, 0.31, -0.98], 0.03);
  bake(group);

  const rollerShape = new CylinderGeometry(0.055, 0.055, 0.7, 16).rotateX(Math.PI / 2);
  const count = 18;
  const rollers = new Instances(rollerShape, metal, count);
  const marks = new Instances(new BoxGeometry(0.018, 0.018, 0.706), base, count);
  const slats = new Instances(new BoxGeometry(0.05, 0.012, 0.64), base, 36);
  group.add(rollers, marks, slats);

  // The next merge requests, waiting at the left end.
  const queue = [0, 1].map((i) => {
    const slab = createSlab(kit);
    const ink = glow(colors.metal);
    for (let line = 0; line < 8; line++) block(slab, ink, [0.25 + ((line * 5 + i * 3) % 7) * 0.08, 0.035, 0.012], [-0.3 + ((line * 5 + i * 3) % 7) * 0.04, lineH(line), CARD.depth / 2 + 0.01], 0);
    bake(slab);
    slab.rotation.x = -CARD.lean;
    group.add(slab);
    return slab;
  });

  const at = new Vector3();
  const turn = group.quaternion.clone();
  const axis = new Vector3(0, 0, 1);

  return {
    group,
    /** `travel` metres the belt has run; `advance` 0..1 as the next card moves up. */
    update(travel: number, time: number, advance: number) {
      for (let i = 0; i < count; i++) {
        const x = LEFT + 0.12 + (i * (length - 0.24)) / (count - 1);
        turn.setFromAxisAngle(axis, -travel / 0.055 - time * 0.6);
        rollers.put(i, at.set(x, BELT_Y - 0.075, Z), turn, 1);
        marks.put(i, at.set(x + Math.sin(travel / 0.055 + time * 0.6) * 0.047, BELT_Y - 0.075 + Math.cos(travel / 0.055 + time * 0.6) * 0.047, Z), turn, 1);
      }
      for (let i = 0; i < 36; i++) slats.put(i, at.set(LEFT + ((((i * length) / 36 + travel) % length) + length) % length, BELT_Y - 0.026, Z), null, 1);
      rollers.commit();
      marks.commit();
      slats.commit();
      // They shuffle up and bump each other.
      queue.forEach((slab, i) => {
        const nudge = Math.max(0, Math.sin(time * 2.1 - i * 0.9)) ** 8 * 0.035;
        slab.position.set(-2.95 - i * 0.14 + nudge + advance * (i ? 0.2 : 1.1), BELT_Y, CARD.z - 0.04 - i * 0.14 * (1 - advance));
        slab.visible = i === 0 || advance < 0.3;
      });
    },
  };
}
