/** stamp.ts — the heavy press: a rubber stamp that falls on the card and lifts to show what it left. */
import { CylinderGeometry, Group, LatheGeometry, Mesh, RingGeometry, SphereGeometry, Vector2 } from 'three';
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

  // Crosshead on the arm that the plunger and guide rods run through.
  const yoke = new Group();
  block(yoke, heavy, [0.76, 0.14, 0.38], [X, 3.86, -0.09], 0.045);
  group.add(yoke);

  // A giant rubber stamp in front of the card: ball grip, waisted neck, block and pad.
  const head = new Group();
  head.userData.live = true;
  head.position.x = X;
  const neck = new LatheGeometry([[0.16, 0], [0.085, 0.07], [0.068, 0.16], [0.1, 0.26]].map(([r, y]) => new Vector2(r, y)), 40);
  addMesh(head, new SphereGeometry(0.135, 32, 24), cobalt, [0, -0.17, 0.08]);
  addMesh(head, neck, metal, [0, -0.51, 0.08]);
  block(head, metal, [0.72, 0.15, 0.22], [0, -0.575, 0.08], 0.05);
  block(head, heavy, [0.76, 0.05, 0.25], [0, -0.67, 0.08], 0.018);
  block(head, cobalt, [0.72, 0.045, 0.22], [0, -0.715, 0.08], 0.012);   // the inked rubber
  bake(head);
  // They stretch from the stamp up into the crosshead: [x, radius, where they end on the head].
  const rods = ([[0, 0.055, -0.06], [-0.3, 0.026, -0.51], [0.3, 0.026, -0.51]] as const).map(([x, r, foot]) => {
    const rod = addMesh(group, new CylinderGeometry(r, r, 1, 20), metal);
    rod.position.set(X + x, 0, 0.06);
    return { rod, foot };
  });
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
      for (const { rod, foot } of rods) {
        const top = head.position.y + foot;
        rod.scale.y = Math.max(0.05, 3.86 - top);
        rod.position.y = top + rod.scale.y / 2;
      }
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
