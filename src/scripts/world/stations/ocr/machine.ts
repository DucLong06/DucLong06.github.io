/**
 * machine.ts — the reader: two rollers on a frame, the curved bed below, the hand
 * crank that drives them, the light bar that reads, and the lamp above.
 */
import { BoxGeometry, CylinderGeometry, Group, PlaneGeometry, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { addMesh } from '../../../stage/add-mesh';
import { hash, phase } from '../../motion';
import { bake, block, glow, Instances, solid } from '../../shapes';
import type { StationKit } from '../../types';
import { bed, MID, NIP, SHEET, spot, TOP, type Sheet } from './surface';
import { SCAN } from './timeline';

export const CRANK = new Vector3(-1.6, 1.15, 0.84);
export const RADIUS = 0.14;
const LEFT = MID - 0.85;
const RIGHT = MID + 0.85;

/** The knob's middle when the crank has turned `angle`. */
export const knob = (angle: number, out: Vector3): Vector3 =>
  out.set(CRANK.x - Math.cos(angle) * RADIUS, CRANK.y + Math.sin(angle) * RADIUS, CRANK.z + 0.1);

export function createMachine({ colors, blob }: StationKit) {
  const group = new Group();
  const metal = solid(colors.shell, 0.3, 0.6);
  const frame = solid(colors.metal, 0.42, 0.5);
  const grip = solid(colors.cobalt, 0.45, 0.1);
  const strip = glow(colors.accent, 1.4);
  const fixed = new Group();
  const tube = (a: Vector3, b: Vector3, r: number, material = frame) => {
    const way = new Vector3().subVectors(b, a);
    const mesh = addMesh(fixed, new CylinderGeometry(r, r, way.length(), 14), material);
    mesh.position.addVectors(a, b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), way.normalize());
  };
  for (const x of [LEFT, RIGHT]) {
    block(fixed, frame, [0.08, 1.7, 0.1], [x, 0.85, -0.04], 0.025);
    block(fixed, metal, [0.1, 0.26, 0.36], [x, TOP, NIP], 0.045);
    block(fixed, frame, [0.18, 0.06, 0.5], [x, 0.03, 0.05], 0.02);
    for (const z of [NIP - 0.075, NIP + 0.075]) addMesh(fixed, new SphereGeometry(0.022, 10, 8), grip, [x + Math.sign(x - MID) * 0.052, TOP, z]);
  }
  tube(new Vector3(LEFT, 0.55, -0.06), new Vector3(RIGHT, 0.55, -0.06), 0.025);
  // The crank's pedestal and the shaft that drives the rollers.
  block(fixed, frame, [0.09, 1.1, 0.08], [CRANK.x, 0.55, CRANK.z - 0.08], 0.02);
  block(fixed, frame, [0.28, 0.05, 0.28], [CRANK.x, 0.025, CRANK.z - 0.08], 0.02);
  block(fixed, metal, [0.19, 0.19, 0.11], [CRANK.x, CRANK.y, CRANK.z - 0.06], 0.045);
  tube(new Vector3(CRANK.x, CRANK.y, CRANK.z - 0.1), new Vector3(LEFT, TOP, NIP), 0.02, metal);
  // The lamp that lights the paper from above.
  tube(new Vector3(RIGHT, TOP, -0.04), new Vector3(RIGHT, 2.24, -0.04), 0.022);
  tube(new Vector3(RIGHT, 2.24, -0.04), new Vector3(MID, 2.24, 0.34), 0.018);
  block(fixed, metal, [0.9, 0.07, 0.17], [MID, 2.23, 0.38], 0.03);
  block(fixed, glow(colors.warm, 2), [0.8, 0.012, 0.11], [MID, 2.19, 0.38], 0);
  // A lip and tray where the sheet ends up.
  block(fixed, metal, [1.62, 0.035, 0.34], [MID, 0.34, 0.8], 0.012);
  block(fixed, metal, [1.62, 0.09, 0.03], [MID, 0.39, 0.98], 0.01);
  for (const x of [MID - 0.7, MID + 0.7]) block(fixed, frame, [0.05, 0.34, 0.05], [x, 0.17, 0.82], 0.012);
  group.add(bake(fixed));

  // The bed: the same curve as the paper, a little behind it.
  const curve = new PlaneGeometry(SHEET.width + 0.1, 1, 1, 24);
  const position = curve.getAttribute('position');
  const at = new Vector3();
  const normal = new Vector3();
  for (let i = 0; i < position.count; i++) {
    const v = 0.06 + (0.5 - position.getY(i)) * 1.03;
    bed(v, at, normal);
    at.addScaledVector(normal, -0.05);
    position.setXYZ(i, MID + position.getX(i), at.y, at.z);
  }
  curve.computeVertexNormals();
  addMesh(group, curve, solid('#77809C', 0.45, 0.45));

  const rollers = [-0.078, 0.078].map((dz) => {
    const roller = new Group();
    roller.position.set(MID, TOP, NIP + dz);
    addMesh(roller, new CylinderGeometry(0.07, 0.07, 1.62, 24), dz > 0 ? grip : metal, [0, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2]);
    for (const x of [-0.72, -0.4, 0.4, 0.72]) addMesh(roller, new TorusGeometry(0.071, 0.008, 6, 24), frame, [x, 0, 0], [1, 1, 1], [0, Math.PI / 2, 0]);
    for (const x of [-0.79, 0.79]) block(roller, strip, [0.012, 0.11, 0.014], [x, 0, 0], 0);
    group.add(roller);
    return roller;
  });

  const wheel = new Group();
  wheel.position.copy(CRANK);
  addMesh(wheel, new TorusGeometry(RADIUS, 0.018, 10, 40), metal);
  for (const a of [0, Math.PI / 3, (Math.PI * 2) / 3]) block(wheel, metal, [RADIUS * 2, 0.022, 0.018], [0, 0, 0], 0.006).rotation.z = a;
  addMesh(wheel, new CylinderGeometry(0.04, 0.04, 0.05, 16), grip, [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  bake(wheel);
  group.add(wheel);
  const handle = new Group();
  addMesh(handle, new CylinderGeometry(0.03, 0.03, 0.1, 14), grip, [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  addMesh(handle, new SphereGeometry(0.034, 14, 10), metal, [0, 0, 0.055]);
  group.add(handle);

  const bar = new Group();
  block(bar, glow(colors.accent, 2.6), [SHEET.width + 0.06, 0.022, 0.03], [0, 0, 0], 0.008);
  for (const x of [-0.8, 0.8]) block(bar, metal, [0.06, 0.08, 0.07], [x, 0, 0], 0.018);
  bake(bar);
  group.add(bar);

  const motes = new Instances(new SphereGeometry(0.006, 6, 4), glow(colors.warm, 1.4, 0.7), 22);
  group.add(motes);
  for (const [x, z, r] of [[MID, 0.1, 0.9], [CRANK.x, CRANK.z, 0.28]]) {
    const shadow = blob(r);
    shadow.position.set(x, 0.008, z);
    group.add(shadow);
  }
  const paperSpot = new Vector3();

  return {
    group,
    update(t: number, time: number, sheet: Sheet, angle: number) {
      for (const [i, roller] of rollers.entries()) roller.rotation.x = (i ? 1 : -1) * (sheet.run / 0.07);
      wheel.rotation.z = -angle;
      knob(angle, handle.position);
      const k = phase(t, SCAN[0], SCAN[1]);
      bar.visible = k > 0 && k < 1;
      spot(sheet, 0, k * SHEET.height, paperSpot, normal);
      bar.position.copy(paperSpot).addScaledVector(normal, 0.07);
      bar.position.x = MID;
      for (let i = 0; i < 22; i++) {
        const fall = (hash(i) + time * (0.025 + hash(i + 40) * 0.03)) % 1;
        const wide = 0.35 + fall * 0.35;
        at.set(MID + (hash(i + 80) - 0.5) * wide * 2 + Math.sin(time * 0.6 + i) * 0.03, 2.17 - fall * 0.7, 0.45 + (hash(i + 120) - 0.5) * 0.4);
        motes.put(i, at, null, Math.sin(fall * Math.PI));
      }
      motes.commit();
    },
  };
}
