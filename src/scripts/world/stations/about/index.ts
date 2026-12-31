/**
 * stations/about — Long picks up the loose plug of the light cable, carries it to
 * the socket post, pushes it in, and the path lights up towards what comes next.
 */
import { BoxGeometry, Color, CylinderGeometry, Group, Matrix4, Quaternion, Vector3 } from 'three';
import { addMesh } from '../../../stage/add-mesh';
import { hash, phase, reach, ring, route, toss } from '../../motion';
import { bake, block, glow, Instances, solid } from '../../shapes';
import { createHand, palmTo } from '../projects/hand';
import type { CreateStation, Shot, Triple } from '../../types';
import { createCable } from './cable';
import { createPost, SOCKET } from './post';

const SPOOL = new Vector3(-0.18, 0, 1.03);
const LIE = new Vector3(SPOOL.x, 0.235, SPOOL.z);     // the plug's middle, at rest on the spool
const IN = 0.085;                                     // the plug's middle, out from the socket
const HIT = 0.7;

export const create: CreateStation = (kit) => {
  const { colors } = kit;
  const root = new Group();
  const post = createPost(kit);
  const cable = createCable(colors, new Vector3(-1.45, 0.025, 0.2));
  root.add(post.group, cable.group);

  // The spool the loose end rests on.
  const metal = solid(colors.metal, 0.45, 0.4);
  const spool = new Group();
  spool.position.copy(SPOOL);
  for (const y of [0.015, 0.16]) addMesh(spool, new CylinderGeometry(0.16, 0.16, 0.03, 36), metal, [0, y, 0]);
  addMesh(spool, new CylinderGeometry(0.11, 0.11, 0.13, 36), solid(colors.cobalt, 0.5, 0.2), [0, 0.088, 0]);
  bake(spool);
  const shadow = kit.blob(0.24);
  shadow.position.set(SPOOL.x, 0.008, SPOOL.z);
  root.add(spool, shadow);

  // The plug: prongs along its +x.
  const plug = new Group();
  const body = solid(colors.paper, 0.4);
  body.emissive.set(colors.paper);
  body.emissiveIntensity = 0.18;
  addMesh(plug, new CylinderGeometry(0.062, 0.062, 0.15, 28), body, [0, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2]);
  addMesh(plug, new CylinderGeometry(0.069, 0.069, 0.035, 28), solid(colors.cobalt, 0.35, 0.2), [0.045, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2]);
  addMesh(plug, new CylinderGeometry(0.036, 0.05, 0.05, 20), metal, [-0.098, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2]);
  for (const z of [-0.025, 0.025]) block(plug, solid(colors.shell, 0.25, 0.8), [0.075, 0.028, 0.012], [0.11, 0, z], 0.004);
  bake(plug);
  plug.scale.setScalar(1.12);
  root.add(plug);

  const sparks = new Instances(new BoxGeometry(0.028, 0.008, 0.008), glow(colors.warm, 1.6), 14);
  root.add(sparks);

  // ─── Long ───────────────────────────────────────────────────────────────────
  const hand = createHand(1);
  const DOWN = palmTo(1, [0, -1, 0], [0.45, -0.25, 0.85]);
  const HOLD = palmTo(1, [0, -1, 0], [-1, 0, 0]);
  const feet = new Vector3();
  const grab = LIE.clone().setY(LIE.y + 0.058);
  const inPost = new Vector3(SOCKET.x + IN, SOCKET.y, SOCKET.z);
  const before = inPost.clone().setX(SOCKET.x + 0.24);
  const palmAt = new Vector3();
  const walk = route([
    { t: 0, x: -1.1, z: 0.7, heading: 1.25 },
    { t: 0.03, x: -1.1, z: 0.7, heading: 1.25 },
    { t: 0.19, x: -0.46, z: 0.73, heading: 0.66 },
    { t: 0.4, x: -0.46, z: 0.73, heading: 0.66 },
    { t: 0.5, x: 0.35, z: 0.98, heading: 1.55 },
    { t: 0.6, x: 1.2, z: 0.62, heading: -1.7 },
    { t: 0.77, x: 1.2, z: 0.62, heading: -1.7 },
    { t: 0.88, x: 0.98, z: 0.85, heading: 0.15 },
    { t: 1, x: 0.98, z: 0.85, heading: 0.15 },
  ].map((point) => ({ ...point, t: point.t * 7 })));   // route() reads its pace in seconds

  /** Where the plug goes: up to the socket, a short push, and it stays. */
  const seat = (p: number, out: Vector3) => {
    out.copy(before).lerp(inPost, reach(phase(p, 0.665, HIT)));
    out.x += ring((p - HIT) * 7, 0.012, 7, 9);
    return out;
  };
  const RAISE = 0.6;

  // ─── Pointer ────────────────────────────────────────────────────────────────
  let pointer: Vector3 | null = null;
  const near = (lamp: Vector3) => (pointer ? Math.max(0, 1 - Math.hypot(pointer.x - lamp.x, pointer.z - lamp.z) / 0.7) : 0);

  const view = (center: Triple, width: number, height: number, yaw: number, pitch: number) => ({ center, width, height, yaw, pitch });
  const c = kit.compact;
  const shots: Shot[] = [
    { at: 0, view: view([c ? -0.3 : 0, 0.95, 0.5], c ? 2.5 : 3.1, 2.3, 0.12, 0.16) },
    { at: 0.3, view: view([-0.3, 0.66, 0.9], c ? 1.6 : 2, 1.5, 0.05, 0.04) },
    { at: 0.5, view: view([0.3, 0.9, 0.7], c ? 2.3 : 2.9, 2.2, 0.1, 0.14) },
    { at: 0.68, view: view([0.96, c ? 0.9 : 1.05, 0.45], c ? 1.5 : 1.6, c ? 2.1 : 1.4, -0.22, 0.14) },
    { at: 0.73, view: view([0.96, c ? 0.9 : 1.05, 0.45], c ? 1.5 : 1.6, c ? 2.1 : 1.4, -0.2, 0.14) },
    { at: 1, view: view([c ? 1.6 : 1.75, 0.85, 0.2], c ? 2.5 : 3.3, 2.2, -0.08, 0.22) },
  ];

  const lamp = { at: new Vector3(), color: new Color(colors.warm), intensity: 0, distance: 3 };
  const held = new Vector3();
  const tail = new Vector3();
  const rest = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 0.35);
  const carried = new Quaternion();
  const seated = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI);
  const ahead = new Vector3();
  const side = new Vector3();
  const top = new Vector3();
  const basis = new Matrix4();
  const from = new Vector3();
  const to = new Vector3();
  const at = new Vector3();
  const spin = new Quaternion();
  const palmTurn = new Quaternion();
  const axis = new Vector3(1, 0, 0);

  return {
    root,
    seconds: 7,
    still: 0.72,
    shots,
    lamp,
    direct({ p, t }, out) {
      walk(t, out);
      const down = reach(phase(p, 0.19, 0.28)) - reach(phase(p, 0.31, 0.4));
      out.crouch = down;
      out.lean = 0.86 * down + 0.22 * (reach(phase(p, 0.6, 0.68)) - reach(phase(p, 0.74, 0.8)));
      feet.copy(out.at);
      if (p < 0.6) {
        // reach down, take it, and let the arm come back up with it
        const k = reach(phase(p, 0.2, 0.29)) - reach(phase(p, 0.33, 0.45));
        out.hands[1] = hand(feet, out.heading, grab, DOWN, p < 0.3 ? k : 1 - reach(phase(p, 0.3, 0.385)), p > 0.285 ? 1 : 0);
      } else {
        const k = reach(phase(p, RAISE, 0.655)) - reach(phase(p, 0.725, 0.775));
        seat(p, palmAt).y += 0.062;
        out.hands[1] = hand(feet, out.heading, palmAt, HOLD, k, p < 0.715 ? 1 : 0.1);
      }
      // eyes on the plug but the chin up, so that his face reads
      if (p < 0.33) out.look.set(LIE.x + 0.25, 0.75, LIE.z + 0.55);
      else if (p < 0.55) out.look.set(1.2, 1.2, 0.8);
      else if (p < 0.76) out.look.copy(SOCKET);
      else if (p < 0.93) out.look.set(3.2, 0.5, 0);
      else out.look.set(1.2, 1.4, 5);
      out.mood = p > 0.72 ? 'glad' : 'calm';
      out.nod = p > 0.94;
    },
    update({ p, time, pointer: mouse }) {
      pointer = mouse;
      // The plug: on the spool, then in his hand, then in the socket.
      kit.long.palm(1, held);
      held.y -= 0.058;
      if (p < 0.29) {
        plug.position.copy(LIE);
        plug.quaternion.copy(rest);
      } else if (p < HIT) {
        const taken = reach(phase(p, 0.29, 0.33));
        kit.long.palmTurn(1, palmTurn);
        ahead.set(0, -1, 0).applyQuaternion(palmTurn);
        // in the hand it points where the fingers do, kept level enough to read
        ahead.y *= 0.3;
        ahead.normalize();
        side.crossVectors(ahead, top.set(0, 1, 0)).normalize();
        carried.setFromRotationMatrix(basis.makeBasis(ahead, top.crossVectors(side, ahead), side));
        plug.position.lerpVectors(LIE, held, taken);
        plug.quaternion.slerpQuaternions(rest, carried, taken);
        const fit = reach(phase(p, RAISE + 0.02, 0.66));
        plug.position.lerp(seat(p, to), fit);
        plug.quaternion.slerp(seated, fit);
      } else {
        seat(p, plug.position);
        plug.quaternion.copy(seated);
      }
      tail.set(-0.12, 0, 0).applyQuaternion(plug.quaternion).add(plug.position);
      const sag = ring((p - 0.4) * 7, 0.22, 1.1, 0.8) * phase(p, 0.4, 0.42) * (1 - phase(p, 0.66, HIT)) + ring((p - HIT) * 7, 0.08, 1.4, 2);
      cable.update(tail, sag, phase(p, HIT, 0.735) * 1.02, time);

      const main = post.update(p, time, near);

      // The click: sparks thrown out of the socket.
      const since = (p - HIT) * 7;
      const flying = since > 0 && since < 0.6;
      from.set(SOCKET.x + 0.02, SOCKET.y, SOCKET.z);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2 + hash(i);
        const r = 0.2 + hash(i + 20) * 0.35;
        to.set(from.x + 0.1 + hash(i + 40) * 0.3, from.y + Math.sin(a) * r - 0.2, from.z + Math.cos(a) * r);
        if (flying) toss(at, from, to, 0.6, since);
        spin.setFromUnitVectors(axis, side.subVectors(to, from).normalize());
        sparks.put(i, flying ? at : from, spin, flying ? 2.2 * (1 - since / 0.6) : 0);
      }
      sparks.commit();

      lamp.at.set(SOCKET.x + 0.15, 1.5, SOCKET.z + 0.7);
      lamp.intensity = main * (0.7 + 0.08 * Math.sin(time * 2)) * (1 - 0.75 * phase(p, 0.76, 0.86)) + (flying ? 0.9 * (1 - since / 0.6) : 0);
    },
  };
};
