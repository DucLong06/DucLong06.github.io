/** desk.ts — the desk with its lit keyboard and mug, and the chair that rolls back. */
import { CylinderGeometry, Group, TorusGeometry, type Material } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { addMesh } from '../../../stage/add-mesh';
import { bake, block, glow, solid } from '../../shapes';
import type { StationKit } from '../../types';

/** Where he sits and which way he faces, in station space. */
export const SEAT = { x: -1.55, z: 0.5, heading: 0.7 };

export function createDesk({ colors, blob }: StationKit) {
  const top = solid(colors.shell, 0.4, 0.2);
  const metal = solid(colors.metal, 0.35, 0.55);
  const seat = solid(colors.dark, 0.7, 0.1);
  const lit = glow(colors.accent, 1.3);
  const box = (parent: Group, material: Material, w: number, h: number, d: number, x: number, y: number, z: number) =>
    block(parent, material, [w, h, d], [x, y, z], Math.min(w, h, d) * 0.3);

  const desk = new Group();
  box(desk, top, 1, 0.04, 0.5, 0, 0.7, 0.56);
  box(desk, lit, 0.9, 0.008, 0.006, 0, 0.7, 0.306);
  for (const x of [-0.45, 0.45]) {
    box(desk, metal, 0.05, 0.68, 0.05, x, 0.34, 0.6);
    box(desk, metal, 0.07, 0.03, 0.44, x, 0.015, 0.58);
  }
  box(desk, metal, 0.9, 0.04, 0.03, 0, 0.42, 0.62);
  box(desk, seat, 0.42, 0.024, 0.15, 0, 0.732, 0.42);
  for (let row = 0; row < 3; row++) box(desk, lit, 0.36 - row * 0.03, 0.004, 0.018, 0, 0.746, 0.385 + row * 0.033);
  addMesh(desk, new CylinderGeometry(0.038, 0.032, 0.09, 20), solid(colors.cobalt, 0.35, 0.2), [0.36, 0.765, 0.52]);
  addMesh(desk, new TorusGeometry(0.026, 0.007, 8, 20), solid(colors.cobalt, 0.35, 0.2), [0.403, 0.765, 0.52]);
  bake(desk);

  const chair = new Group();
  box(chair, seat, 0.44, 0.07, 0.42, 0, 0.44, -0.02);
  box(chair, seat, 0.4, 0.4, 0.05, 0, 0.82, -0.27);
  box(chair, metal, 0.05, 0.3, 0.025, 0, 0.55, -0.245);
  addMesh(chair, new CylinderGeometry(0.03, 0.03, 0.36, 14), metal, [0, 0.24, 0]);
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    addMesh(chair, new RoundedBoxGeometry(0.04, 0.035, 0.26, 2, 0.01), metal, [Math.sin(angle) * 0.13, 0.05, Math.cos(angle) * 0.13], [1, 1, 1], [0, angle, 0]);
  }
  bake(chair);

  const rig = new Group();
  rig.position.set(SEAT.x, 0, SEAT.z);
  rig.rotation.y = SEAT.heading;
  const shadow = blob(0.62);
  shadow.position.set(0, 0.007, 0.56);
  const under = blob(0.36);
  under.position.y = 0.008;
  chair.add(under);
  rig.add(desk, chair, shadow);
  return {
    rig,
    /** How far the chair has rolled back, in metres. */
    roll(back: number) { chair.position.z = -back; },
  };
}
export type Desk = ReturnType<typeof createDesk>;
