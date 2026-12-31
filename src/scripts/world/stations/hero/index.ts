/**
 * stations/hero — the gateway. Requests stream towards two DGX Sparks; an attack
 * comes, Long slams the lever, the guardrail shoots up and the attack shatters.
 */
import { BoxGeometry, Color, CylinderGeometry, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { handRotation } from '../../../stage/poses';
import { phase, reach, ring } from '../../motion';
import { createLever, glow, Instances, plate } from '../../shapes';
import type { HandGoal } from '../../../stage/actor';
import type { CreateStation, Frame, Shot } from '../../types';
import { createGate } from './gate';
import { createSparks } from './sparks';
import { createTraffic } from './traffic';
import { ATTACKS, attackAt, HIT_X, IMPACT, LOOP, paneUp, pulled, variant, wrap } from './timeline';

const SPOT = new Vector3(0.72, 0, 0.62);
const PIVOT = new Vector3(0.46, 0, 0.88);
const REST = -0.17;
const PULL = 0.61;
const FINGERS = new Vector3(-0.45, -0.25, 0.86).normalize();
const STOP_PALM = handRotation(-1, new Vector3(-0.85, 0, 0.5), new Vector3(0, 1, 0));

const WIDE: Shot[] = [
  { at: 0, view: { center: [0.15, 1.28, 0], width: 4.4, height: 2.85, yaw: -0.44, pitch: 0.1 } },
  { at: 0.6, view: { center: [0.65, 1.05, 0], width: 3.7, height: 2.6, yaw: -0.36, pitch: 0.12 } },
  { at: 1, view: { center: [1.2, 1.15, 0.3], width: 3.8, height: 2.9, yaw: -0.24, pitch: 0.12 } },
];
const PHONE: Shot[] = [
  { at: 0, view: { center: [0.1, 1.25, 0], width: 3.5, height: 2.75, yaw: -0.5, pitch: 0.12 } },
  { at: 0.6, view: { center: [0.9, 1.05, 0], width: 2.6, height: 2.4, yaw: -0.3, pitch: 0.12 } },
  { at: 1, view: { center: [0.3, 1.25, 0], width: 3.1, height: 2.75, yaw: -0.4, pitch: 0.12 } },
];

export const create: CreateStation = (kit) => {
  const { colors } = kit;
  const root = new Group();
  const gate = createGate(kit);
  const sparks = createSparks(kit);
  const traffic = createTraffic(kit, sparks.places);
  const lever = createLever(colors);
  lever.object.position.copy(PIVOT);
  root.add(gate.group, sparks.group, traffic.group, lever.object);
  const leverShadow = kit.blob(0.26);
  leverShadow.position.set(PIVOT.x, 0.008, PIVOT.z);
  root.add(leverShadow);

  // The way in: a lane on the floor with chevrons running to the gate.
  const lane = glow(colors.cobalt, 1, 0.55);
  for (const z of [-0.55, 0.55]) {
    const line = plate(6.6, 0.025, lane, 0.012);
    line.rotation.x = -Math.PI / 2;
    line.position.set(-3.45, 0.01, z);
    root.add(line);
  }
  const chevrons = new Instances(new BoxGeometry(0.24, 0.006, 0.05), glow(colors.accent, 1, 0.65), 16);
  root.add(chevrons);
  const spot = new Vector3();
  const arm = new Vector3(0, 1, 0);
  const turns = [0.65, -0.65].map((a) => chevrons.quaternion.clone().setFromAxisAngle(arm, a));

  // Invisible boxes for the pointer.
  const unseen = new MeshBasicMaterial();
  const proxy = (mesh: Mesh, x: number, y: number, z: number) => { mesh.position.set(x, y, z); mesh.visible = false; root.add(mesh); return mesh; };
  const hotspots = [
    { id: 'attack', object: proxy(new Mesh(new BoxGeometry(0.6, 0.8, 0.4), unseen), PIVOT.x, 1, PIVOT.z) },
    { id: 'wave', object: proxy(new Mesh(new CylinderGeometry(0.28, 0.28, 1.85, 8), unseen), SPOT.x, 0.93, SPOT.z) },
  ];

  // ─── Time ───────────────────────────────────────────────────────────────────
  let base = 0;                       // seconds the loop has been shifted by presses
  let jump = { at: 0, by: 0 };        // a shift still to come
  let waveAt = -10;
  const loopTime = (time: number) => time + base + (time >= jump.at ? jump.by : 0);

  const grip: HandGoal = { at: new Vector3(), turn: handRotation(1, new Vector3(0, -1, 0), FINGERS), speed: Infinity };
  const stop: HandGoal = { at: new Vector3(), turn: STOP_PALM, speed: Infinity };
  const hit = new Vector3();
  const lamp = { at: new Vector3(0, 1.4, 0.4), color: new Color(colors.cobalt), intensity: 0, distance: 4 };
  const coral = new Color(colors.stop);
  const cobalt = new Color(colors.cobalt);

  return {
    root,
    seconds: LOOP,
    still: 0,
    shots: kit.compact ? PHONE : WIDE,
    hotspots,
    lamp,

    direct({ time }: Frame, out) {
      const total = loopTime(time);
      const s = wrap(total);
      const list = ATTACKS[variant(Math.floor(total / LOOP))];
      const grab = reach(phase(s, 1.08, 1.35)) - reach(phase(s, 2.95, 3.2));
      const guard = reach(phase(s, 1.25, 1.55)) - reach(phase(s, 2.25, 2.7));
      out.at.copy(SPOT);
      // He turns from the stream to the machines once the gate is open again.
      out.heading = -1.1 + 0.75 * (reach(phase(s, 3.05, 3.55)) - reach(phase(s, 5.85, 6.4)));
      out.lean = 0.16 * grab + ring(s - IMPACT, -0.26, 1.3, 3);
      out.crouch = 0.14 * grab;

      // Left hand: beside the lever, then on it, riding it down and back.
      if (s < 3.05) {
        lever.grip(REST + (PULL - REST) * pulled(s), grip.at).addScaledVector(FINGERS, -0.07);
        grip.at.y += 0.05 + 0.1 * (1 - grab);
        grip.grip = grab;
        grip.speed = s > 0.5 ? Infinity : 7;
        out.hands[1] = grip;
      }
      // Right hand: palm out at the attack.
      if (guard > 0.001) {
        stop.at.set(0.56 - 0.3 * guard, 0.92 + 0.4 * guard, 0.45 + 0.2 * guard);
        out.hands[0] = stop;
      }

      if (list.some((one) => attackAt(one, s, out.look))) out.look.y += 0.05;
      else if (s < 1.2) out.look.set(-2.6, 1.3, 0.6);
      else if (s < 3.05) out.look.set(-0.3, 1.2, 0.2);
      else if (s < 5) out.look.copy(sparks.places[0]);
      else if (s < 5.9) out.look.set(0.6, 1.6, 6);
      else out.look.set(-2.6, 1.3, 0.6);
      out.mood = s > 1.05 && s < 2.55 ? 'alert' : s > 3.2 && s < 5.8 ? 'glad' : 'calm';
      out.nod = s > 3.6 && s < 4.2;
      out.wave = time - waveAt < 2.2;
    },

    update({ time }) {
      const total = loopTime(time);
      const s = wrap(total);
      const kind = variant(Math.floor(total / LOOP));
      const up = paneUp(s);
      const since = s - IMPACT;
      const first = ATTACKS[kind][0];
      lever.set(REST + (PULL - REST) * pulled(s));
      gate.update(up, since, first.y, first.z);
      traffic.update(kind, s, time);
      sparks.update(s, time);
      for (let i = 0; i < 16; i++) {
        const x = -6.6 + ((Math.floor(i / 2) * 0.82 + time * 0.9) % 6.3);
        chevrons.put(i, spot.set(x - 0.04, 0.012, (i % 2 ? 1 : -1) * 0.07), turns[i % 2], 1);
      }
      chevrons.commit();

      // The one point light: it rides with the attack, flashes at the blow, then turns cobalt on the pane.
      if (ATTACKS[kind].some((one) => attackAt(one, s, hit))) {
        lamp.at.copy(hit).z += 0.35;
        lamp.color.copy(coral);
        lamp.intensity = 4;
      } else if (since >= 0 && since < 0.8) {
        lamp.at.set(HIT_X - 0.35, first.y, 0.45);
        lamp.color.copy(coral).lerp(cobalt, since / 0.8);
        lamp.intensity = 12 * Math.exp(-since * 3) + 2;
      } else {
        lamp.at.set(-0.4, 1.3, 0.5);
        lamp.color.copy(cobalt);
        lamp.intensity = 0.8 + up * 1.6;
      }
    },

    press(id, { time }) {
      if (id === 'wave') { waveAt = time; return; }
      if (id !== 'attack') return;
      if (time >= jump.at) base += jump.by;
      jump = { at: 0, by: 0 };
      const s = wrap(time + base);
      // In the middle of one attack, the next waits until the gate is open again.
      const wait = s > 0.9 && s < 3.4 ? 3.4 - s : 0;
      jump = { at: time + wait, by: wrap(0.9 - (s + wait)) };
    },
  };
};
