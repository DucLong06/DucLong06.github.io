/**
 * alqac.ts — law books slide off the shelf onto three scales, the heaviest
 * answer wins and falls open, and the first-prize cup rises.
 */
import { BoxGeometry, Color, CylinderGeometry, Group, LatheGeometry, SphereGeometry, TorusGeometry, Vector2, Vector3 } from 'three';
import { addMesh } from '../../../stage/add-mesh';
import { phase, reach, ring, spring, toss } from '../../motion';
import { bake, block, glow, Instances, solid } from '../../shapes';
import type { StationKit } from '../../types';
import { addBase, digit, type Diorama, type Materials } from './common';
import { createHand, palmTo } from './hand';

const LECTERN = new Vector3(-0.46, 1.03, 0.86);
const SCALE_X = [-0.1, 0.28, 0.66];
const PAN = 0.85;
const SINK = [0.025, 0.1, 0.05];    // how far each book presses its scale: the middle one is best
const LAND = [0.825, 0.845, 0.865];
const WIN = 0.878;
const OPEN_AT = new Vector3(0.3, 1.36, 0.16);
const CUP = new Vector3(0.0, 0.66, 0.62);
const BOOK = { width: 0.32, thick: 0.09, depth: 0.25 };
const STAND = 1.15;                  // how upright a book stands on its scale

export function createAlqac(kit: StationKit, mats: Materials): Diorama {
  const { colors } = kit;
  const group = new Group();
  const strip = addBase(kit, group, mats);

  // The shelf of law books.
  for (const x of [-0.68, 0.68]) block(group, mats.shell, [0.05, 1.3, 0.24], [x, 1.1, -0.55], 0.015);
  for (const y of [0.8, 1.26, 1.72]) block(group, mats.shell, [1.4, 0.04, 0.26], [0, y, -0.55], 0.012);
  const spines = new Instances(new BoxGeometry(1, 1, 1), solid('#FFFFFF', 0.6), 34);
  const bands = new Instances(new BoxGeometry(1, 1, 1), mats.warm, 34);
  const tints = [colors.cobalt, colors.accent, colors.paper, colors.metal].map((c) => new Color(c));
  const at = new Vector3();
  const size = new Vector3();
  let x = -0.62;
  let shelf = 0;
  for (let i = 0; i < 34; i++) {
    const w = 0.055 + (i * 7 % 5) * 0.008;
    const h = 0.28 + (i * 11 % 7) * 0.018;
    if (x + w > 0.62) { x = -0.62; shelf++; }
    const y = 0.82 + shelf * 0.46 + h / 2;
    spines.put(i, at.set(x + w / 2, y, -0.55), null, size.set(w - 0.008, h, 0.19), tints[(i * 3 + shelf) % 4]);
    bands.put(i, at.set(x + w / 2, y + h * 0.26, -0.452), null, size.set(w - 0.02, 0.022, 0.006));
    x += w;
  }
  spines.commit();
  bands.commit();
  group.add(spines, bands);

  // Three scales: a pan on a spring column, a dial that swings with the weight.
  const scales = SCALE_X.map((sx) => {
    addMesh(group, new CylinderGeometry(0.11, 0.14, 0.2, 24), mats.metal, [sx, 0.55, 0.04]);
    addMesh(group, new CylinderGeometry(0.065, 0.065, 0.02, 24), mats.paper, [sx, 0.57, 0.175], [1, 1, 1], [Math.PI / 2, 0, 0]);
    const needle = new Group();
    needle.userData.live = true;
    needle.position.set(sx, 0.57, 0.19);
    block(needle, mats.cobalt, [0.012, 0.058, 0.006], [0, 0.026, 0], 0);
    const pan = new Group();
    pan.userData.live = true;
    addMesh(pan, new CylinderGeometry(0.028, 0.028, 0.16, 12), mats.shell, [0, -0.09, 0]);
    addMesh(pan, new CylinderGeometry(0.16, 0.14, 0.03, 32), mats.shell, [0, 0, 0]);
    const rim = addMesh(pan, new TorusGeometry(0.16, 0.01, 8, 36), mats.edge, [0, 0.015, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
    bake(pan);
    pan.position.set(sx, PAN, 0.04);
    group.add(needle, pan);
    return { needle, pan, rim };
  });

  // Books: two covers hinged at the spine, pages between.
  const coverLooks = [mats.accent, mats.cobalt, mats.shell];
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
    block(book, i === 2 ? mats.metal : mats.warm, [0.022, 0.022, BOOK.depth + 0.014], [0, 0, 0], 0.006);
    group.add(book);
    return { book, leaves };
  });
  const glowDisc = addMesh(group, new TorusGeometry(0.3, 0.012, 8, 48), glow(colors.warm, 1.8), [OPEN_AT.x, OPEN_AT.y, OPEN_AT.z - 0.08]);
  glowDisc.userData.live = true;
  glowDisc.castShadow = false;

  // Lectern for the first book.
  block(group, mats.metal, [0.07, 0.94, 0.07], [LECTERN.x, 0.47, LECTERN.z], 0.02);
  block(group, mats.shell, [0.32, 0.03, 0.24], [LECTERN.x, 0.95, LECTERN.z], 0.01);

  // Podium and cup.
  block(group, mats.shell, [0.3, 0.21, 0.26], [CUP.x, 0.555, CUP.z], 0.025);
  block(group, mats.metal, [0.46, 0.13, 0.22], [CUP.x, 0.515, CUP.z - 0.01], 0.02);
  const one = digit('1', colors.cobalt, 0.16);
  one.position.set(CUP.x, 0.56, CUP.z + 0.132);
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

  const hand = createHand(0);
  const pull = palmTo(0, [0, -1, 0], [1, 0, -0.15]);
  const lift = palmTo(0, [0.3, -1, -0.2], [0.75, 0, -0.65]);
  const palmAt = new Vector3();
  const from = new Vector3();
  const to = new Vector3();
  const lidAngle = (p: number) => -1.9 * reach(phase(p, 0.93, 0.95));
  /** the knob of the lid, which the hinge carries over to the right */
  const knob = (p: number, rise: number, out: Vector3) => {
    const a = lidAngle(p);
    return out.set(CUP.x + 0.11 - 0.11 * Math.cos(a) - 0.075 * Math.sin(a), CUP.y + rise + 0.275 - 0.11 * Math.sin(a) + 0.075 * Math.cos(a), CUP.z);
  };

  return {
    group,
    direct(p, out) {
      if (p < 0.9) {
        const k = reach(phase(p, 0.765, 0.785)) - reach(phase(p, 0.806, 0.825));
        palmAt.set(LECTERN.x - 0.1 - 0.13 * reach(phase(p, 0.788, 0.804)), LECTERN.y + 0.06, LECTERN.z);
        out.hands[0] = hand(out.at, out.heading, palmAt, pull, k, 0.4);
        out.lean = 0.2 * k;
      } else {
        const k = reach(phase(p, 0.916, 0.93)) - reach(phase(p, 0.944, 0.958));
        knob(Math.min(p, 0.944), 0, palmAt).y += 0.02;
        out.hands[0] = hand(out.at, out.heading, palmAt, lift, k, 0.7);
        out.lean = 0.2 * k;
      }
      if (p < 0.81) out.look.copy(LECTERN);
      else if (p < 0.875) out.look.set(0.25, 0.8, 0);
      else if (p < 0.91) out.look.copy(OPEN_AT);
      else if (p < 0.96) out.look.copy(CUP).setY(1.1);
      else out.look.set(-0.2, 1.4, 4);
      out.mood = p > 0.88 ? 'glad' : p > 0.82 ? 'alert' : 'calm';
      out.nod = p > 0.885;
      out.wave = p > 0.985;
    },
    update({ p, time, hover }) {
      const won = reach(phase(p, WIN, WIN + 0.022));
      books.forEach(({ book, leaves }, i) => {
        const pan = scales[i].pan;
        const weight = spring((p - LAND[i]) * 20, 2.2, 0.3) * (i === 1 ? 1 - won : 1);
        pan.position.y = PAN - SINK[i] * weight + Math.sin(time * 1.6 + i * 2.1) * 0.004;
        scales[i].needle.rotation.z = 1.2 - SINK[i] * 24 * weight + Math.sin(time * 2.3 + i) * 0.03;
        scales[i].rim.scale.z = i === 1 ? 1 + 3 * won : 1;
        const rest = PAN - SINK[i] * weight + 0.02 + (BOOK.depth / 2) * Math.sin(STAND);
        // where it starts: the lectern for the first, the shelf for the others
        if (i === 0) from.copy(LECTERN).x -= 0.13 * reach(phase(p, 0.788, 0.804));
        else from.set(SCALE_X[i], 1.3, -0.45 + 0.2 * reach(phase(p, 0.8 + i * 0.008, 0.818 + i * 0.008)));
        const leave = i === 0 ? 0.805 : LAND[i] - 0.022;
        if (p < leave) {
          book.position.copy(from);
          book.rotation.set(i ? Math.PI / 2 : 0.75, 0, 0);
          book.visible = i === 0 || p > 0.8 + i * 0.008;
        } else {
          const k = phase(p, leave, LAND[i]);
          toss(book.position, from, to.set(SCALE_X[i], rest, 0.05), 0.4, k * 0.4);
          book.rotation.set((i ? Math.PI / 2 : 0.75) + (STAND - (i ? Math.PI / 2 : 0.75)) * reach(k), 0, k < 1 ? Math.sin(k * Math.PI) * 0.3 : 0);
          book.visible = true;
        }
        book.rotation.y = -0.45 * reach(phase(p, leave, LAND[i])) * (i === 1 ? 1 - won : 1);
        let spread = 0;
        if (i === 1 && won > 0) {
          book.position.lerp(OPEN_AT, won);
          book.position.y += Math.sin(time * 1.2) * 0.012 * won;
          book.rotation.set(STAND + (Math.PI / 2 - 0.25 - STAND) * won, book.rotation.y, 0);
          book.scale.setScalar(1 + 0.8 * won);
          spread = spring((p - WIN - 0.012) * 20, 1.8, 0.55);
        } else book.scale.setScalar(1);
        leaves[0].rotation.z = -Math.PI * (1 - spread) - 0.12 * spread + Math.sin(time * 2) * 0.02 * spread;
        leaves[0].position.y = BOOK.thick / 2 * (1 - spread);
        leaves[1].rotation.z = 0.12 * spread;
      });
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
