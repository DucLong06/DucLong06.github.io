/**
 * booking.ts — a small theatre: Long rings the bell, the curtain opens in folds,
 * booked seats flip down, a ticket prints and he tears it off.
 */
import {
  BoxGeometry, CircleGeometry, Color, CylinderGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion,
  SphereGeometry, TorusGeometry, Vector3,
} from 'three';
import { addMesh } from '../../../stage/add-mesh';
import { hash, phase, reach, ring, spring } from '../../motion';
import { bake, block, drawn, glow, Instances, solid } from '../../shapes';
import type { StationKit } from '../../types';
import { addBase, type Diorama, type Materials } from './common';
import { createHand, palmTo } from './hand';

const BELL = new Vector3(-0.5, 0.99, 1.0);
const SLOT = new Vector3(-0.48, 0.99, 0.74);
const TICKET = { width: 0.17, height: 0.24 };
const COLS = 8;
const ROWS = 6;
const TAKEN = 30;

export function createBooking(kit: StationKit, mats: Materials): Diorama {
  const { colors } = kit;
  const group = new Group();
  const strip = addBase(kit, group, mats);

  // Stage and proscenium.
  block(group, mats.shell, [1.3, 0.2, 0.42], [0.1, 0.55, -0.48], 0.02);
  block(group, mats.edge, [1.24, 0.018, 0.012], [0.1, 0.63, -0.268], 0);
  for (const x of [-0.57, 0.77]) {
    block(group, mats.shell, [0.11, 1.12, 0.14], [x, 1.2, -0.42], 0.03);
    block(group, mats.warm, [0.15, 0.06, 0.18], [x, 1.79, -0.42], 0.015);
  }
  block(group, mats.shell, [1.45, 0.14, 0.16], [0.1, 1.7, -0.42], 0.04);
  for (let i = 0; i < 9; i++) addMesh(group, new SphereGeometry(0.018, 10, 8), mats.lamp, [-0.42 + i * 0.13, 1.7, -0.33]);
  // What the curtain hides: a warm backdrop, a moon, two hills.
  const back = addMesh(group, new PlaneGeometry(1.24, 1.0), glow('#7A5C78', 1), [0.1, 1.14, -0.66]);
  back.castShadow = false;
  addMesh(group, new CircleGeometry(0.13, 32), glow(colors.warm, 1.5), [0.34, 1.36, -0.655]);
  for (const [x, r] of [[-0.18, 0.34], [0.34, 0.27]]) addMesh(group, new CircleGeometry(r, 32, 0, Math.PI), mats.cobalt, [x, 0.65, -0.65 + r * 0.01]);

  const fold = new CylinderGeometry(0.052, 0.064, 0.96, 12);
  const curtain = new Instances(fold, solid(colors.cobalt, 0.75), 16);
  const valance = new Instances(new SphereGeometry(0.075, 14, 10), solid(colors.accent, 0.7), 11);
  const at = new Vector3();
  const size = new Vector3();
  for (let i = 0; i < 11; i++) valance.put(i, at.set(-0.46 + i * 0.112, 1.62, -0.36), null, size.set(1, 0.8, 0.5));
  valance.commit();

  // Seats: a back and a pan hinged under it.
  const backs = new Instances(new BoxGeometry(0.095, 0.1, 0.025), solid('#FFFFFF', 0.55), COLS * ROWS);
  const pans = new Instances(new BoxGeometry(0.095, 0.022, 0.085).translate(0, 0, -0.045), solid('#FFFFFF', 0.55), COLS * ROWS);
  const order = Array.from({ length: COLS * ROWS }, (_, i) => i).sort((a, b) => hash(a + 3) - hash(b + 3));
  const rank = order.map((_, i) => order.indexOf(i));
  const idle = new Color(colors.metal);
  const booked = new Color(colors.warm);
  const flip = new Quaternion();
  const axis = new Vector3(1, 0, 0);

  // The counter: bell and ticket printer.
  block(group, mats.metal, [0.09, 0.9, 0.09], [-0.48, 0.45, 0.86], 0.02);
  block(group, mats.shell, [0.3, 0.04, 0.46], [-0.48, 0.91, 0.87], 0.015);
  block(group, mats.metal, [0.2, 0.09, 0.14], [SLOT.x, 0.97, SLOT.z], 0.025);
  block(group, mats.dark, [0.18, 0.008, 0.025], [SLOT.x, 1.018, SLOT.z], 0);
  addMesh(group, new SphereGeometry(0.012, 10, 8), mats.edge, [SLOT.x + 0.06, 0.97, SLOT.z + 0.072]);
  const bell = new Group();
  bell.userData.live = true;
  bell.position.set(BELL.x, 0.93, BELL.z);
  addMesh(bell, new SphereGeometry(0.07, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), mats.warm);
  addMesh(bell, new CylinderGeometry(0.012, 0.012, 0.03, 10), mats.shell, [0, 0.075, 0]);
  group.add(bake(bell));
  const chime = addMesh(group, new TorusGeometry(1, 0.035, 8, 40), glow(colors.warm, 1.8), [BELL.x, 0.96, BELL.z], [1, 1, 1], [Math.PI / 2, 0, 0]);
  chime.userData.live = true;
  chime.castShadow = false;

  const map = drawn(170, 240, (c) => {
    c.fillStyle = colors.paper;
    c.fillRect(0, 0, 170, 240);
    c.fillStyle = colors.cobalt;
    c.fillRect(0, 0, 170, 46);
    for (const [y, w] of [[70, 120], [96, 90], [122, 105]]) c.fillRect(24, y, w, 12);
    for (let x = 26; x < 144; x += 10) c.fillRect(x, 176, x % 30 ? 4 : 7, 44);
    for (let x = 8; x < 170; x += 20) c.fillRect(x, 152, 10, 4);
  });
  const ticket = new Mesh(new PlaneGeometry(TICKET.width, TICKET.height), new MeshStandardMaterial({ map, side: DoubleSide, roughness: 0.7, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.25 }));
  ticket.userData.live = true;
  ticket.castShadow = true;
  group.add(ticket, curtain, valance, backs, pans);
  bake(group);

  const hand = createHand(0);
  const press = palmTo(0, [0, -1, 0], [1, 0, 0]);
  const pinch = palmTo(0, [0, 0, -1], [1, 0.15, 0]);
  const palmAt = new Vector3();
  const top = new Vector3(SLOT.x - 0.02, SLOT.y + TICKET.height - 0.02, SLOT.z + 0.015);
  const shown = new Vector3(-0.56, 1.52, 1.0);
  const landed = new Vector3(-0.2, 0.47, 0.64);
  const loose = new Vector3();

  return {
    group,
    direct(p, out) {
      if (p < 0.34) {
        const down = reach(phase(p, 0.28, 0.298)) - reach(phase(p, 0.318, 0.34));
        const push = phase(p, 0.298, 0.303) - phase(p, 0.306, 0.318);
        palmAt.set(BELL.x, BELL.y + 0.045 + 0.09 * (1 - down) - 0.028 * push, BELL.z);
        out.hands[0] = hand(out.at, out.heading, palmAt, press, down);
      } else {
        const k = reach(phase(p, 0.392, 0.418)) - reach(phase(p, 0.458, 0.472));
        const lift = reach(phase(p, 0.421, 0.444));
        palmAt.lerpVectors(top, shown, lift);
        out.hands[0] = hand(out.at, out.heading, palmAt, pinch, k, p > 0.417 && p < 0.455 ? 0.85 : 0.15);
      }
      out.lean = 0.16 * (reach(phase(p, 0.28, 0.298)) - reach(phase(p, 0.318, 0.35))) + 0.12 * (reach(phase(p, 0.39, 0.418)) - reach(phase(p, 0.422, 0.45)));
      if (p < 0.31) out.look.copy(BELL);
      else if (p < 0.37) out.look.set(0.15, 1.1, -0.4);
      else if (p < 0.455) out.look.copy(palmAt);
      else out.look.set(0.1, 1.0, 0);
      out.mood = p > 0.425 ? 'glad' : 'calm';
    },
    update({ p, time, hover }, palm) {
      const open = reach(phase(p, 0.308, 0.375));
      for (let i = 0; i < 16; i++) {
        const side = i < 8 ? -1 : 1;
        const n = i % 8;                                  // 0 at the column, 7 at the middle
        const pitch = 0.084 - 0.063 * open;
        const x = 0.1 + side * (0.62 - n * pitch);
        const sway = Math.sin(time * 1.3 + n * 0.9 + i) * 0.006 + ring((p - 0.31 - n * 0.002) * 20, 0.03, 1.4, 2);
        curtain.put(i, at.set(x + sway * side, 1.14, -0.37 + (n % 2) * 0.035 * open), null, size.set(1.05 - 0.2 * open, 1, 1));
      }
      curtain.commit();

      const count = phase(p, 0.33, 0.45) * TAKEN;
      for (let i = 0; i < COLS * ROWS; i++) {
        const col = i % COLS;
        const row = Math.floor(i / COLS);
        const x = -0.375 + col * 0.135 + (col > 3 ? 0.03 : 0);
        const z = -0.06 + row * 0.122;
        const r = rank[i];
        // a few seats are sold before he arrives, and one fidgets
        const own = r < TAKEN ? spring((p - 0.33 - (r / TAKEN) * 0.12) * 20, 3.5, 0.4) : 0;
        const early = r >= COLS * ROWS - 5 ? 1 : 0;
        const fidget = r === TAKEN + 2 ? Math.max(0, Math.sin(time * 1.1)) * 0.3 : 0;
        const down = Math.max(own, early, fidget);
        const sold = early || (r < count && r < TAKEN);
        backs.put(i, at.set(x, 0.53, z + 0.035), null, 1, sold ? booked : idle);
        pans.put(i, at.set(x, 0.495, z + 0.025), flip.setFromAxisAngle(axis, (1 - down) * 1.45), 1, sold ? booked : idle);
      }
      backs.commit();
      pans.commit();

      bell.scale.y = 1 - 0.25 * (phase(p, 0.298, 0.303) - phase(p, 0.306, 0.318));
      bell.rotation.z = ring((p - 0.306) * 20, 0.18, 6, 3);
      const since = (p - 0.3) * 20;
      chime.visible = since > 0 && since < 0.9;
      chime.scale.setScalar(0.08 + since * 0.45);

      const printed = reach(phase(p, 0.36, 0.405));
      ticket.visible = printed > 0.02;
      ticket.scale.y = p < 0.419 ? printed : 1;
      ticket.rotation.set(0, 0, 0);
      if (p < 0.419) ticket.position.set(SLOT.x, SLOT.y + 0.02 + (TICKET.height * printed) / 2, SLOT.z);
      else if (p < 0.455) {
        ticket.position.copy(palm(0)).y -= TICKET.height / 2 - 0.03;
        ticket.position.z += 0.02;
        ticket.rotation.z = ring((p - 0.419) * 20, 0.35, 1.8, 2.5);
      } else {
        // let go: it drifts down like a leaf
        const k = phase(p, 0.455, 0.53);
        loose.set(shown.x, shown.y - TICKET.height / 2 + 0.03, shown.z + 0.02);
        ticket.position.lerpVectors(loose, landed, k);
        ticket.position.x += Math.sin(k * 11) * 0.11 * (1 - k);
        ticket.rotation.set(-Math.PI / 2 * reach(phase(k, 0.6, 1)), 0, Math.sin(k * 11 + 1) * 0.7 * (1 - k));
      }
      strip.scale.y = hover === 'project-booking-duongcam-art' ? 3 : 1;
    },
  };
}
