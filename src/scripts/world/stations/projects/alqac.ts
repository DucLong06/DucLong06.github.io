/**
 * alqac.ts — two law books are weighed on one balance, one from Long's side and
 * one from the shelf; the heavier answer wins and falls open, and the first-prize
 * cup rises where the first book lay. Few large things, none before another.
 */
import { CylinderGeometry, Group, LatheGeometry, SphereGeometry, TorusGeometry, Vector2, Vector3 } from 'three';
import { addMesh } from '../../../stage/add-mesh';
import { phase, reach, ring, spring, toss } from '../../motion';
import { bake, block, glow, solid } from '../../shapes';
import type { StationKit } from '../../types';
import { addBase, digit, type Diorama, type Materials } from './common';
import { createHand, palmTo } from './hand';

const PIVOT = new Vector3(0.22, 0.86, -0.05);
const ARM = 0.31;                    // half the beam
const PAN = 0.09;                    // pan above its end of the beam
const TIP = [0.17, -0.42];           // beam angle each book adds: the second is heavier
const LEAVE = [0.805, 0.836];
const LAND = [0.828, 0.862];
const WIN = 0.878;
const CUP = new Vector3(-0.52, 0.76, 0.45);
const SHELF = new Vector3(0.22, 1.6, -0.5);
const BOOK = { width: 0.32, thick: 0.09, depth: 0.25 };
const BIGGER = 1.35;
const HEAVY = 2.1;                   // how much thicker the winner is
const STAND = 1.15;                  // how upright a book stands on its pan
const LYING = 0.6;                   // and on the podium

export function createAlqac(kit: StationKit, mats: Materials): Diorama {
  const { colors } = kit;
  const group = new Group();
  const strip = addBase(kit, group, mats);

  // A short shelf of law books; the gap in the middle is the one that gets weighed.
  block(group, mats.metal, [0.07, SHELF.y - 0.45, 0.06], [SHELF.x, (SHELF.y + 0.45) / 2, SHELF.z - 0.06], 0.015);
  block(group, mats.shell, [0.82, 0.04, 0.24], [SHELF.x, SHELF.y - 0.02, SHELF.z], 0.012);
  for (const [dx, h, look] of [[-0.33, 0.3, mats.cobalt], [-0.22, 0.26, mats.paper], [0.22, 0.27, mats.accent], [0.33, 0.31, mats.cobalt]] as const) {
    block(group, look, [0.09, h, 0.18], [SHELF.x + dx, SHELF.y + h / 2, SHELF.z], 0.015);
    block(group, mats.warm, [0.07, 0.025, 0.008], [SHELF.x + dx, SHELF.y + h * 0.72, SHELF.z + 0.093], 0);
  }

  // One balance: a column, a beam, a pointer and two pans that stay level.
  addMesh(group, new CylinderGeometry(0.05, 0.14, PIVOT.y - 0.45, 24), mats.metal, [PIVOT.x, (PIVOT.y + 0.45) / 2, PIVOT.z]);
  const beam = new Group();
  beam.userData.live = true;
  beam.position.copy(PIVOT);
  block(beam, mats.shell, [ARM * 2 + 0.04, 0.035, 0.05], [0, 0, 0], 0.012);
  block(beam, mats.cobalt, [0.022, 0.34, 0.012], [0, 0.17, 0.035], 0);
  addMesh(beam, new CylinderGeometry(0.045, 0.045, 0.1, 20), mats.warm, [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  group.add(bake(beam));
  const pans = [-1, 1].map(() => {
    const pan = new Group();
    pan.userData.live = true;
    addMesh(pan, new CylinderGeometry(0.022, 0.022, PAN, 12), mats.shell, [0, -PAN / 2, 0]);
    addMesh(pan, new CylinderGeometry(0.18, 0.15, 0.03, 32), mats.shell, [0, 0, 0]);
    addMesh(pan, new TorusGeometry(0.18, 0.011, 8, 36), mats.edge, [0, 0.015, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
    group.add(bake(pan));
    return pan;
  });

  // Books: two covers hinged at the spine, pages between.
  const coverLooks = [mats.accent, mats.cobalt];
  const books = coverLooks.map((look, i) => {
    const book = new Group();
    book.userData.live = true;
    book.rotation.order = 'YXZ';
    const leaves = [-1, 1].map((side) => {
      const leaf = new Group();
      block(leaf, look, [BOOK.width / 2 + 0.008, 0.016, BOOK.depth + 0.012], [side * BOOK.width / 4, 0, 0], 0.006);
      block(leaf, mats.paper, [BOOK.width / 2 - 0.012, BOOK.thick / 2 - 0.006, BOOK.depth - 0.012], [side * BOOK.width / 4, 0.022, 0], 0.004);
      for (let row = 0; row < 4; row++) block(leaf, mats.cobalt, [BOOK.width / 2 - 0.05, 0.004, 0.012], [side * BOOK.width / 4, 0.022 + BOOK.thick / 4 - 0.002, -0.06 + row * 0.04], 0);
      if (side < 0) block(leaf, mats.warm, [0.1, 0.004, 0.13], [-BOOK.width / 4, -0.01, 0], 0);
      book.add(bake(leaf));
      return leaf;
    });
    // closed: the left leaf lies over the right one
    block(book, mats.warm, [0.022, 0.022, BOOK.depth + 0.014], [0, 0, 0], 0.006);
    group.add(book);
    return { book, leaves };
  });
  const glowDisc = addMesh(group, new TorusGeometry(0.265, 0.012, 8, 48), glow(colors.warm, 1.8));
  glowDisc.userData.live = true;
  glowDisc.castShadow = false;

  // Podium: the first book lies on it until the cup comes up.
  block(group, mats.shell, [0.3, CUP.y - 0.45, 0.26], [CUP.x, (CUP.y + 0.45) / 2, CUP.z], 0.025);
  const one = digit('1', colors.cobalt, 0.24);
  one.position.set(CUP.x, (CUP.y + 0.45) / 2, CUP.z + 0.132);
  group.add(one);
  const gold = solid(colors.warm, 0.3, 0.1);
  gold.emissive.set(colors.warm);
  gold.emissiveIntensity = 0.3;
  const cup = new Group();
  cup.userData.live = true;
  const profile = [[0, 0], [0.075, 0], [0.07, 0.025], [0.022, 0.05], [0.02, 0.1], [0.075, 0.14], [0.105, 0.21], [0.11, 0.27], [0.1, 0.27], [0.09, 0.21], [0, 0.16]];
  addMesh(cup, new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), 36), gold);
  for (const side of [-1, 1]) addMesh(cup, new TorusGeometry(0.05, 0.011, 8, 24, Math.PI), gold, [side * 0.1, 0.215, 0], [1, 1, 1], [0, 0, -side * Math.PI / 2]);
  const lid = new Group();
  lid.position.set(0.11, 0.275, 0);
  addMesh(lid, new SphereGeometry(0.112, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), gold, [-0.11, 0, 0], [1, 0.45, 1]);
  addMesh(lid, new SphereGeometry(0.028, 14, 10), mats.shell, [-0.11, 0.07, 0]);
  cup.add(bake(lid));
  bake(cup, false);
  group.add(cup);
  bake(group);

  const hand = createHand(1);
  const push = palmTo(1, [0, -1, 0], [1, 0, -0.15]);
  const lift = palmTo(1, [0.2, -1, 0], [1, 0.1, 0]);
  const palmAt = new Vector3();
  const from = new Vector3();
  const to = new Vector3();
  const lidAngle = (p: number) => -1.9 * reach(phase(p, 0.93, 0.95));
  /** the knob of the lid, which the hinge carries over to the right */
  const knob = (p: number, rise: number, out: Vector3) => {
    const a = lidAngle(p);
    return out.set(CUP.x + 0.11 - 0.11 * Math.cos(a) - 0.075 * Math.sin(a), CUP.y + rise + 0.275 - 0.11 * Math.sin(a) + 0.075 * Math.cos(a), CUP.z);
  };

  /** how far Long has pushed the first book */
  const pushed = (p: number) => 0.13 * reach(phase(p, 0.788, 0.804));

  return {
    group,
    direct(p, out) {
      if (p < 0.9) {
        const k = reach(phase(p, 0.768, 0.786)) - reach(phase(p, 0.806, 0.825));
        palmAt.set(CUP.x - 0.13 + pushed(p), CUP.y + 0.17, CUP.z);
        out.hands[1] = hand(out.at, out.heading, palmAt, push, k, 0.4);
        out.lean = 0.25 * k;
        out.crouch = 0.2 * k;
      } else {
        const k = reach(phase(p, 0.916, 0.93)) - reach(phase(p, 0.944, 0.958));
        knob(Math.min(p, 0.944), 0, palmAt).y += 0.02;
        out.hands[1] = hand(out.at, out.heading, palmAt, lift, k, 0.7);
        out.lean = 0.12 * k;
      }
      if (p < 0.81) out.look.copy(CUP).setY(0.9);
      else if (p < 0.875) out.look.set(PIVOT.x, 1, PIVOT.z);
      else if (p < 0.91) out.look.set(PIVOT.x + ARM, 1, PIVOT.z);
      else if (p < 0.96) out.look.copy(CUP).setY(1.1);
      else out.look.set(-0.2, 1.4, 4);
      out.mood = p > 0.88 ? 'glad' : p > 0.82 ? 'alert' : 'calm';
      out.nod = p > 0.885;
      out.wave = p > 0.985;
    },
    update({ p, time, hover }) {
      const won = reach(phase(p, WIN, WIN + 0.022));
      const angle = LAND.reduce((sum, land, i) => sum + TIP[i] * spring((p - land) * 20, 2.2, 0.35), 0) + Math.sin(time * 1.6) * 0.008;
      beam.rotation.z = angle;
      pans.forEach((pan, i) => {
        const side = i ? 1 : -1;
        pan.position.set(PIVOT.x + side * ARM * Math.cos(angle), PIVOT.y + side * ARM * Math.sin(angle) + PAN, PIVOT.z);
      });
      books.forEach(({ book, leaves }, i) => {
        const pan = pans[i].position;
        const thick = i === 1 ? HEAVY - (HEAVY - BIGGER) * won : BIGGER;
        const spread = i === 1 ? spring((p - WIN - 0.012) * 20, 1.8, 0.55) : 0;
        // closed, the covers lie to one side of the spine
        const off = (BOOK.width / 4) * BIGGER * (1 - spread);
        const resting = i ? Math.PI / 2 : LYING;
        if (i === 0) from.set(CUP.x - off + pushed(p), CUP.y + 0.11, CUP.z);
        else from.set(SHELF.x - off, SHELF.y + (BOOK.depth / 2) * BIGGER, SHELF.z + 0.02);
        to.set(pan.x - off, pan.y + 0.02 + (BOOK.depth / 2) * BIGGER * Math.sin(STAND), pan.z);
        const k = phase(p, LEAVE[i], LAND[i]);
        if (p < LEAVE[i]) book.position.copy(from);
        else toss(book.position, from, to, 0.4, k * 0.4);
        book.position.y += 0.06 * (i === 1 ? won : 0);
        book.rotation.set(resting + (STAND - resting) * reach(k), 0, k > 0 && k < 1 ? Math.sin(k * Math.PI) * 0.3 : 0);
        book.scale.set(BIGGER, thick, BIGGER);
        leaves[0].rotation.z = -Math.PI * (1 - spread) - 0.12 * spread + Math.sin(time * 2) * 0.02 * spread;
        leaves[0].position.y = BOOK.thick / 2 * (1 - spread);
        leaves[1].rotation.z = 0.12 * spread;
      });
      glowDisc.position.set(pans[1].position.x, pans[1].position.y + 0.24, PIVOT.z - 0.09);
      glowDisc.visible = won > 0.5;
      glowDisc.scale.setScalar(Math.max(0.001, spring((p - WIN - 0.015) * 20, 2, 0.5)));

      const rise = spring((p - 0.895) * 20, 1.8, 0.5);
      cup.visible = rise > 0.01;
      cup.position.set(CUP.x, CUP.y - 0.3 * (1 - rise), CUP.z);
      cup.scale.setScalar(Math.max(0.02, Math.min(1.1, rise)) * 1.0);
      lid.rotation.z = lidAngle(p) + ring((p - 0.95) * 20, 0.18, 2.5, 4);
      strip.scale.y = hover === 'project-alqac-2023' ? 3 : 1;
    },
  };
}
