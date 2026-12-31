/**
 * bars.ts — the two loose lines of code: the coral one that is pulled out, tossed,
 * caught and binned, and the cobalt one that is pushed in instead.
 */
import { BoxGeometry, Color, CylinderGeometry, DoubleSide, Group, Mesh, TorusGeometry, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { addMesh } from '../../../stage/add-mesh';
import { drop, phase, reach, ring, toss } from '../../motion';
import { bake, glow, solid } from '../../shapes';
import type { StationKit } from '../../types';
import { BIN, CATCH, DROP_AT, TURN_BIN, TURN_CATCH } from './long';
import { pulledBar, THROWN_FROM } from './hands';
import { AT, BAD, BAR, CARD, lineH, onCard } from './timeline';

export function createBars({ colors, blob, long }: StationKit) {
  const group = new Group();
  const shape = new RoundedBoxGeometry(BAR.length, 0.062, 0.05, 3, 0.018);
  const coralLook = glow(colors.stop, 1.22);
  const coral = new Group();
  // Two halves with a jagged break between them.
  const half = new RoundedBoxGeometry(BAR.length / 2 - 0.012, 0.064, 0.05, 3, 0.012);
  const halves = [-1, 1].map((side) => {
    const piece = addMesh(coral, half, coralLook, [side * (BAR.length / 4 + 0.006), 0, 0]);
    return { piece, side };
  });
  const seam = addMesh(coral, new BoxGeometry(0.05, 0.022, 0.03), coralLook);
  const fresh = new Group();
  addMesh(fresh, shape, glow(colors.cobalt, 1.5));
  addMesh(fresh, new BoxGeometry(BAR.length - 0.08, 0.012, 0.004), glow(colors.accent, 2), [0, 0, 0.027]);
  group.add(coral, fresh);

  // The bin it ends up in: open, with a lit rim.
  const bin = new Group();
  const shell = solid(colors.metal, 0.4, 0.5);
  shell.side = DoubleSide;
  addMesh(bin, new CylinderGeometry(0.2, 0.16, 0.56, 28, 1, true), shell, [0, 0.29, 0]);
  addMesh(bin, new CylinderGeometry(0.165, 0.165, 0.03, 28), shell, [0, 0.015, 0]);
  addMesh(bin, new TorusGeometry(0.2, 0.017, 10, 36), solid(colors.shell, 0.3, 0.5), [0, 0.57, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  addMesh(bin, new TorusGeometry(0.183, 0.007, 8, 36), glow(colors.accent, 1.2), [0, 0.35, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  bake(bin);
  bin.position.copy(BIN);
  const shadow = blob(0.3);
  shadow.position.set(BIN.x, 0.007, BIN.z);
  group.add(bin, shadow);

  const a = new Vector3();
  const b = new Vector3();
  const axis = new Vector3();
  const floor = new Vector3(BIN.x, 0.31, BIN.z);
  const dead = new Color(colors.metal);
  const alive = coralLook.color.clone();

  return {
    group,
    /** Where the coral bar is, for eyes to follow. */
    coral: coral.position,
    update(t: number) {
      coral.visible = t > AT.crack;
      coral.rotation.set(0, 0, 0);
      coral.scale.set(1, 1, 1);
      let gap = reach(phase(t, AT.crack, AT.crack + 0.25));
      coralLook.color.copy(alive);
      if (t < AT.grab) {
        // In the slot, broken and trembling.
        onCard(coral.position, t, (BAR.from + BAR.to) / 2, lineH(BAD), CARD.depth / 2 + 0.03);
        coral.position.y += Math.sin(t * 40) * 0.004 * gap;
        coral.rotation.x = -CARD.lean;
      } else if (t < AT.toss) {
        // Gripped by its end: it stretches, then snaps free.
        pulledBar(coral.position, t);
        const stretch = t < AT.snap ? 1 + 0.22 * phase(t, AT.grab, AT.snap) : 1 + ring(t - AT.snap, -0.2, 6, 14);
        coral.scale.x = stretch;
        coral.position.x -= (BAR.length / 2) * (stretch - 1);
        gap *= 1 - 0.6 * phase(t, AT.snap, AT.toss);
      } else if (t < AT.catch) {
        const k = phase(t, AT.toss, AT.catch);
        toss(coral.position, THROWN_FROM, CATCH, AT.catch - AT.toss, t - AT.toss);
        coral.rotation.set(Math.PI * 2 * k, TURN_CATCH * k, 0, 'YXZ');
        gap = 0.4;
      } else if (t < AT.bin) {
        // In his hands: exactly between the palms.
        long.palm(0, a);
        long.palm(1, b);
        coral.position.addVectors(a, b).multiplyScalar(0.5).y += 0.045;
        axis.subVectors(b, a);
        coral.rotation.set(0, Math.atan2(-axis.z, axis.x), Math.atan2(axis.y, Math.hypot(axis.x, axis.z)), 'YZX');
        gap = 0.4;
      } else {
        const s = t - AT.bin;
        const fall = 0.34;
        const k = reach(phase(s, 0, fall));
        if (s < fall) toss(coral.position, DROP_AT, floor, fall, s);
        else coral.position.copy(floor).y += drop(s - fall + 0.16, 0.12, 0.3);
        coral.rotation.set(0, TURN_BIN * (1 - k), 1.32 * k, 'YZX');
        gap = 0.4;
        // A dead line: the coral drains out of it.
        coralLook.color.lerp(dead, phase(s, 0.2, 0.7));
      }
      for (const { piece, side } of halves) {
        piece.position.set(side * (BAR.length / 4 + 0.006 + gap * 0.022), side * gap * 0.018, 0);
        piece.rotation.z = side * gap * 0.11;
      }
      seam.rotation.z = 0.9;
      seam.visible = gap > 0.5;

      // The new one: out of the robot's chest, lined up, pushed home with a small overshoot.
      fresh.visible = t > 8.4;
      if (t < 9.3) pulledBar(fresh.position, t);
      else {
        const k = phase(t, 9.3, AT.home);
        onCard(fresh.position, t, (BAR.from + BAR.to) / 2, lineH(BAD), CARD.depth / 2 + 0.3 - 0.27 * reach(k) - ring(t - AT.home, 0.02, 5, 9));
      }
      fresh.rotation.x = -CARD.lean;
    },
  };
}
