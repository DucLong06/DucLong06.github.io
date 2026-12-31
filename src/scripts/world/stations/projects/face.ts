/**
 * face.ts — plain mannequin heads on a turning ring, a camera that follows them
 * with a corner frame that snaps on, and a rack that grows pods with the load.
 */
import {
  BoxGeometry, CapsuleGeometry, CylinderGeometry, Group, type Mesh, Quaternion, SphereGeometry, TorusGeometry, Vector3,
} from 'three';
import { addMesh } from '../../../stage/add-mesh';
import { coast, phase, reach, spring } from '../../motion';
import { bake, block, glow, Instances, solid } from '../../shapes';
import type { StationKit } from '../../types';
import { addBase, type Diorama, type Materials } from './common';
import { createHand, palmTo } from './hand';

const HUB = new Vector3(-0.05, 0, -0.02);
const RIM = 0.52;
const TOP = 0.93;
const HEADS = 4;
const STEP = (Math.PI * 2) / HEADS;
const HEAD_AT = 0.35;
const HEAD_Y = 0.33;              // centre of a head above the ring
const BIG = 0.145;                // radius of a head
const SPOT = 0.3;                 // where on the ring the camera looks
const GRAB = 0.545;
const RELEASE = 0.575;
const FROM = -1.3;
const SWEEP = 0.75;

export function createFace(kit: StationKit, mats: Materials): Diorama {
  const { colors } = kit;
  const group = new Group();
  const strip = addBase(kit, group, mats);
  addMesh(group, new CylinderGeometry(0.1, 0.16, 0.44, 28), mats.metal, [HUB.x, 0.67, HUB.z]);

  const ring = new Group();
  ring.userData.live = true;
  ring.position.set(HUB.x, TOP, HUB.z);
  addMesh(ring, new CylinderGeometry(RIM, RIM - 0.03, 0.06, 48), mats.shell, [0, -0.035, 0]);
  addMesh(ring, new TorusGeometry(RIM, 0.02, 10, 56), mats.cobalt, [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  const notches = new Instances(new BoxGeometry(0.03, 0.035, 0.012), mats.dark, 24);
  const at = new Vector3();
  const turn = new Quaternion();
  const up = new Vector3(0, 1, 0);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    notches.put(i, at.set(Math.sin(a) * (RIM - 0.005), -0.035, Math.cos(a) * (RIM - 0.005)), turn.setFromAxisAngle(up, a), 1);
  }
  notches.commit();
  ring.add(notches);
  // Heads: shoulders, a neck, an egg and two ears. No faces. One material each, so
  // the tracked one can be lit differently.
  const plain = [mats.shell, mats.metal];
  const lit = solid(colors.paper, 0.45);
  lit.emissive.set(colors.warm);
  lit.emissiveIntensity = 0.45;
  const heads = Array.from({ length: HEADS }, (_, i) => {
    const bust = new Group();
    bust.position.set(Math.sin(i * STEP) * HEAD_AT, 0, Math.cos(i * STEP) * HEAD_AT);
    bust.rotation.y = i * STEP;   // looks outwards, ears to the sides
    const skin = plain[i % 2];
    addMesh(bust, new CapsuleGeometry(0.058, 0.16, 6, 16), skin, [0, 0.05, 0]).rotation.z = Math.PI / 2;
    addMesh(bust, new CylinderGeometry(0.048, 0.062, 0.13, 16), skin, [0, 0.14, 0]);
    addMesh(bust, new SphereGeometry(BIG, 28, 20), skin, [0, HEAD_Y, 0], [0.9, 1.2, 1]);
    for (const side of [-1, 1]) addMesh(bust, new SphereGeometry(0.038, 14, 10), skin, [side * BIG * 0.9, HEAD_Y - 0.01, 0], [0.6, 1.25, 0.9]);
    ring.add(bake(bust, false));
    return bust.children as Mesh[];
  });
  group.add(bake(ring, false));

  // The corner frame, turned to the camera of this shot and centred on the head.
  const frame = new Group();
  frame.userData.live = true;
  frame.rotation.set(-0.22, 0.34, 0, 'YXZ');
  const look = glow(colors.warm, 2.2);
  look.depthTest = false;   // drawn over the heads, as a detector draws its box
  for (const x of [-1, 1]) for (const y of [-1, 1]) {
    block(frame, look, [0.11, 0.03, 0.014], [x * 0.14, y * 0.2, 0], 0);
    block(frame, look, [0.03, 0.11, 0.014], [x * 0.18, y * 0.16, 0], 0);
  }
  bake(frame);
  for (const part of frame.children) part.renderOrder = 5;
  group.add(frame);

  // Camera on a pan-tilt head.
  const post = new Vector3(0.66, 1.34, 0.38);
  block(group, mats.metal, [0.05, 0.88, 0.05], [post.x, 0.88, post.z], 0.015);
  block(group, mats.dark, [0.16, 0.05, 0.16], [post.x, 0.475, post.z], 0.015);
  const head = new Group();
  head.userData.live = true;
  head.position.copy(post);
  head.rotation.order = 'YXZ';
  block(head, mats.shell, [0.15, 0.13, 0.22], [0, 0.02, -0.01], 0.035);
  addMesh(head, new CylinderGeometry(0.052, 0.058, 0.09, 24), mats.dark, [0, 0.02, 0.13], [1, 1, 1], [Math.PI / 2, 0, 0]);
  addMesh(head, new TorusGeometry(0.046, 0.009, 8, 28), look, [0, 0.02, 0.177]);
  addMesh(head, new SphereGeometry(0.014, 10, 8), mats.lamp, [0.04, 0.095, 0.06]);
  group.add(bake(head));
  const beam = block(group, glow(colors.accent, 1, 0.35), [0.012, 0.012, 1], [0, 0, 0], 0);
  beam.userData.live = true;
  beam.castShadow = false;

  // The rack at the back: 2 x 4 pods.
  for (const x of [0.28, 0.74]) block(group, mats.metal, [0.035, 1.4, 0.05], [x, 1.15, -0.6], 0.01);
  for (let row = 0; row < 5; row++) block(group, mats.dark, [0.5, 0.022, 0.16], [0.51, 0.72 + row * 0.28, -0.6], 0.005);
  const pods = Array.from({ length: 8 }, (_, i) => {
    const pod = new Group();
    pod.userData.live = true;
    block(pod, mats.accent, [0.17, 0.17, 0.15], [0, 0, 0], 0.035);
    block(pod, mats.lamp, [0.09, 0.022, 0.01], [0, -0.045, 0.078], 0);
    bake(pod);
    pod.position.set(0.4 + (i % 2) * 0.22, 0.83 + Math.floor(i / 2) * 0.28, -0.56);
    group.add(pod);
    return pod;
  });
  bake(group);

  const spun = (p: number) => SWEEP * reach(phase(p, GRAB, RELEASE)) + coast((p - RELEASE) * 20, 3.2, 0.75);
  const hand = createHand(0);
  const palmAt = new Vector3();
  const turned = palmTo(0, [0.25, -1, 0], [0.8, 0, -0.6]);
  const target = new Vector3();
  const aimed = new Vector3();
  const headAt = (a: number, out: Vector3) => out.set(HUB.x + Math.sin(a) * HEAD_AT, TOP + HEAD_Y, HUB.z + Math.cos(a) * HEAD_AT);

  return {
    group,
    direct(p, out) {
      const k = reach(phase(p, 0.527, GRAB)) - reach(phase(p, RELEASE + 0.004, 0.595));
      const a = FROM + SWEEP * reach(phase(p, GRAB, RELEASE)) + 0.3 * phase(p, RELEASE, RELEASE + 0.008);
      palmAt.set(HUB.x + Math.sin(a) * RIM, TOP + 0.03, HUB.z + Math.cos(a) * RIM);
      out.hands[0] = hand(out.at, out.heading, palmAt, turned, k, 0.3);
      out.lean = 0.45 * k;
      if (p < 0.585) out.look.copy(palmAt);
      else if (p < 0.66) out.look.set(0.5, 1.3, -0.55);
      else out.look.set(0.3, 1.2, 0.2);
      out.mood = p > 0.58 && p < 0.65 ? 'alert' : p > 0.69 ? 'glad' : 'calm';
    },
    update({ p, time, hover }) {
      const angle = time * 0.16 + spun(p);
      ring.rotation.y = angle;
      // the head nearest the spot, and the share of its pass already gone
      const off = angle - SPOT + STEP / 2;
      const d = off - Math.floor(off / STEP) * STEP - STEP / 2;
      const since = (d + STEP / 2) / STEP;
      headAt(SPOT + d, target);
      frame.position.copy(target);
      frame.scale.setScalar(1 + 0.4 * (1 - spring(since * 1.4, 2.4, 0.55)));
      const tracked = ((Math.round((SPOT + d - angle) / STEP) % HEADS) + HEADS) % HEADS;
      heads.forEach((parts, i) => { for (const part of parts) part.material = i === tracked ? lit : plain[i % 2]; });
      // the camera lags: it swings over from the head it just left
      headAt(SPOT + (since < 0.4 ? STEP / 2 + (d - STEP / 2) * reach(since / 0.4) : d), aimed);
      const dx = aimed.x - post.x;
      const dy = aimed.y - post.y;
      const dz = aimed.z - post.z;
      head.rotation.set(-Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(dx, dz), 0);
      beam.position.set(post.x + dx / 2, post.y + dy / 2, post.z + dz / 2);
      beam.scale.z = Math.hypot(dx, dy, dz) - 0.2;
      beam.lookAt(group.localToWorld(at.copy(aimed)));

      pods.forEach((pod, i) => {
        const on = 0.575 + (i - 2) * 0.012;
        const off2 = 0.668 + (7 - i) * 0.011;
        const k = i < 2 ? 1 : spring((p - on) * 20, 2.4, 0.45) * (1 - reach(phase(p, off2, off2 + 0.022)));
        pod.visible = k > 0.02;
        pod.scale.setScalar(Math.max(0.02, k));
        pod.position.z = -0.6 + 0.1 * k + Math.sin(time * 3 + i) * 0.003;
      });
      strip.scale.y = hover === 'project-face-detection-ml-system' ? 3 : 1;
    },
  };
}
