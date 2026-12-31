/** stamp.ts — the heavy press: a hood that falls over the card and lifts to show what it left. */
import { CylinderGeometry, Group, Mesh, RingGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { addMesh } from '../../../stage/add-mesh';
import { phase, reach, ring } from '../../motion';
import { bake, block, glow, solid } from '../../shapes';
import type { StationKit } from '../../types';
import { AT, BELT_Y, CARD, press } from './timeline';

const X = 1.6;
/** the underside of the crossbar when it rests on the card */
const DOWN = BELT_Y + CARD.height * Math.cos(CARD.lean) + 0.02;
const RAISED = 0.8;

/** Height of the hood above the card: parked high, wound up, dropped, lifted. */
function height(t: number): number {
  // Out of the robot's way until the card is on its way over.
  if (t < AT.fall) return RAISED + 0.75 * (1 - reach(phase(t, 10.6, 11.5))) + 0.14 * reach(phase(t, 11.6, 12.15));
  if (t < AT.stamp) return (RAISED + 0.14) * (1 - phase(t, AT.fall, AT.stamp) ** 2);
  return ring(t - AT.stamp, 0.02, 6, 10) + RAISED * reach(phase(t, AT.lift, 13.55)) + 0.75 * reach(phase(t, 13.6, 14.3));
}

export function createStamp({ colors, blob }: StationKit) {
  const group = new Group();
  const metal = solid(colors.shell, 0.3, 0.55);
  const heavy = solid(colors.metal, 0.35, 0.6);
  const cobalt = solid(colors.cobalt, 0.35, 0.25);
  // Post behind the robot's rail, arm reaching over.
  block(group, heavy, [0.16, 4, 0.16], [X, 2, -1.5], 0.04);
  block(group, metal, [0.42, 0.08, 0.42], [X, 0.04, -1.5], 0.025);
  block(group, heavy, [0.2, 0.18, 1.55], [X, 4, -0.82], 0.05);
  block(group, metal, [0.3, 0.26, 0.3], [X, 4, -0.19], 0.06);
  const shadow = blob(0.34);
  shadow.position.set(X, 0.007, -1.5);
  group.add(shadow);
  bake(group);

  const head = new Group();
  head.userData.live = true;
  head.position.x = X;
  block(head, heavy, [1.06, 0.24, 0.52], [0, 0.12, -0.2], 0.06);
  block(head, cobalt, [1.08, 0.06, 0.54], [0, 0.11, -0.2], 0.02);
  block(head, metal, [0.94, 0.74, 0.06], [0, -0.33, 0.045], 0.028);       // front die
  block(head, heavy, [0.94, 0.6, 0.05], [0, -0.26, -0.43], 0.022);        // back die
  block(head, cobalt, [0.74, 0.5, 0.016], [0, -0.34, 0.082], 0.012);
  block(head, glow(colors.accent, 1.5), [0.86, 0.022, 0.012], [0, -0.68, 0.08], 0);
  const bolt = new CylinderGeometry(0.028, 0.028, 0.025, 16).rotateX(Math.PI / 2);
  for (const x of [-0.42, 0.42]) for (const y of [-0.03, -0.62]) addMesh(head, bolt, heavy, [x, y, 0.085]);
  bake(head);
  const rod = addMesh(group, new CylinderGeometry(0.07, 0.07, 1, 24), metal);
  group.add(head);

  const dust = new Mesh(new RingGeometry(0.8, 1, 48).rotateX(-Math.PI / 2), glow(colors.shell, 1, 0.5));
  dust.position.set(X, BELT_Y - 0.01, -0.15);
  const puff = new RoundedBoxGeometry(0.06, 0.04, 0.06, 2, 0.018);
  const chipLook = glow(colors.shell);
  const chips = [-1, 1, -1, 1].map((side, i) => ({ mesh: addMesh(group, puff, chipLook), side, i }));
  group.add(dust);

  return {
    group,
    update(t: number) {
      head.position.y = DOWN + height(t) - press(t);
      const top = head.position.y + 0.22;
      rod.scale.y = Math.max(0.05, 3.9 - top);
      rod.position.set(X, top + rod.scale.y / 2, -0.19);
      const s = t - AT.stamp;
      const live = s > 0 && s < 0.6;
      dust.visible = live;
      if (live) {
        dust.scale.set(0.5 + s * 1.9, 1, (0.5 + s * 1.9) * 0.4);
        (dust.material as ReturnType<typeof glow>).opacity = 0.55 * (1 - s / 0.6);
      }
      for (const { mesh, side, i } of chips) {
        mesh.visible = live;
        mesh.position.set(X + side * (0.56 + s * (0.7 + i * 0.25)), BELT_Y + 0.03 + Math.max(0, s * (1.4 + i * 0.2) - 4.9 * s * s), 0.08 - i * 0.07);
      }
    },
  };
}
