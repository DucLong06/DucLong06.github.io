/**
 * traffic.ts — what flies: clean requests to the machines, the attacks, and the
 * shards an attack leaves on the floor.
 */
import {
  BoxGeometry, CapsuleGeometry, ConeGeometry, Group, IcosahedronGeometry, Mesh, MeshStandardMaterial, Quaternion, SphereGeometry,
  TetrahedronGeometry, TorusGeometry, Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { coast, G, phase, reach } from '../../motion';
import { glow, Instances } from '../../shapes';
import type { StationKit } from '../../types';
import {
  above, ATTACKS, attackAt, CLEAN_SPEED, CROSSINGS, DISGUISE_X, ENTRY, FLIGHT, HIT_X, IMPACT, LANES, LOOP, SCANNED, type Attack,
} from './timeline';

const SHARDS = 42;
const GHOSTS = 9;   // trail beads per attack

/** A ball with a spike out of each of its twelve corners, 0.28 across the tips. */
function spiked(): ReturnType<typeof mergeGeometries> {
  const corners = new IcosahedronGeometry(1, 0).getAttribute('position');
  const parts = [new IcosahedronGeometry(0.17, 0)];
  const seen = new Set<string>();
  const way = new Vector3();
  for (let i = 0; i < corners.count; i++) {
    way.fromBufferAttribute(corners, i);
    const key = way.toArray().map((v) => v.toFixed(2)).join();
    if (seen.has(key)) continue;
    seen.add(key);
    const spike = new ConeGeometry(0.055, 0.17, 8).toNonIndexed() as IcosahedronGeometry;
    spike.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way));
    spike.translate(way.x * 0.21, way.y * 0.21, way.z * 0.21);
    parts.push(spike);
  }
  return mergeGeometries(parts);
}

/** Height at `t` of something thrown from `y` with upward speed `vy`, bouncing on the floor. */
function fall(t: number, y: number, vy: number): number {
  const floor = 0.035;
  const hit = (vy + Math.sqrt(vy * vy + 2 * G * (y - floor))) / G;
  if (t < hit) return y + vy * t - (G * t * t) / 2;
  let rest = t - hit;
  for (let speed = (G * hit - vy) * 0.35; speed > 0.15; speed *= 0.35) {
    const hop = (2 * speed) / G;
    if (rest < hop) return floor + speed * rest - (G * rest * rest) / 2;
    rest -= hop;
  }
  return floor;
}

export function createTraffic({ colors, random }: StationKit, targets: Vector3[]) {
  const group = new Group();
  const lit = (color: string, strength: number) => new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: strength, roughness: 0.3, metalness: 0.1 });
  const capsule = new CapsuleGeometry(0.085, 0.24, 6, 16).rotateZ(Math.PI / 2);
  const body = new Instances(capsule, lit(colors.accent, 0.55), CROSSINGS.length);
  const nose = new Instances(new SphereGeometry(0.056, 14, 10), glow('#E6ECFF', 2), CROSSINGS.length);
  const trail = new Instances(new BoxGeometry(1, 1, 1), glow(colors.cobalt, 1.6, 0.55), CROSSINGS.length);
  const threat = new Instances(spiked()!, lit(colors.stop, 0.75), 3);
  const core = new Instances(new SphereGeometry(0.125, 16, 12), glow(colors.stop, 2.4), 3);
  const beads = new Instances(new SphereGeometry(0.1, 12, 8), glow(colors.stop, 1.7, 0.45), 3 * GHOSTS);
  const disguise = new Mesh(capsule, lit(colors.accent, 0.55));
  const scan = new Mesh(new TorusGeometry(0.34, 0.016, 8, 40), glow(colors.accent, 2));
  scan.rotation.y = Math.PI / 2;
  const shards = new Instances(new TetrahedronGeometry(0.085), lit(colors.stop, 0.5), SHARDS);
  shards.castShadow = true;
  body.castShadow = true;
  threat.castShadow = true;
  group.add(body, nose, trail, threat, core, beads, disguise, scan, shards);

  // Each shard keeps its own speed and spin, thrown back the way the attack came.
  const bits = Array.from({ length: SHARDS }, () => ({
    speed: new Vector3(-(0.3 + random() * 1.7), -0.6 + random() * 3.4, (random() - 0.5) * 1.8),
    nudge: new Vector3(0, (random() - 0.5) * 0.3, (random() - 0.5) * 0.3),
    axis: new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize(),
    size: 0.55 + random() * 0.85,
  }));

  const at = new Vector3();
  const tail = new Vector3();
  const size = new Vector3();
  const turn = new Quaternion();
  const axis = new Vector3(0.4, 0.3, 1).normalize();

  const requests = (s: number) => {
    for (let i = 0; i < CROSSINGS.length; i++) {
      // How far past the frame it is, from 2.7 s before to 3.8 s after.
      const tau = ((s - CROSSINGS[i] + 2.7 + LOOP * 2) % LOOP) - 2.7;
      const x = tau * CLEAN_SPEED;
      const target = targets[i % 2];
      const k = Math.max(0, x / (target.x - 0.3));
      const [y, z] = LANES[i];
      const near = k < 1 ? 1 - reach(phase(k, 0.82, 1)) : 0;
      const bend = reach(k);
      at.set(x, y + (target.y - y) * bend, z + (target.z + 0.2 - z) * bend);
      body.put(i, at, null, near);
      at.x += 0.16 * near;
      nose.put(i, at, null, near);
      at.x -= 0.76 * near;
      trail.put(i, at, null, size.set(0.75 * near, 0.034 * near, 0.034 * near));
    }
  };

  const attacks = (list: Attack[], disguised: boolean, s: number, time: number) => {
    disguise.visible = false;
    scan.visible = false;
    for (let a = 0; a < 3; a++) {
      const one = list[a];
      const flying = !!one && attackAt(one, s, at);
      const hidden = disguised && flying && at.x < DISGUISE_X;
      // it swells out of nothing over its first quarter second, so the eye catches where it comes from
      const born = flying ? reach((s - 0.9 - one.delay) / 0.25) : 0;
      const grow = flying && !hidden ? one.size * born * (1 + Math.sin(time * 14) * 0.05) : 0;
      if (hidden) {
        disguise.visible = true;
        disguise.position.copy(at);
        disguise.scale.setScalar(1.35 * born);
        const u = (s - 0.9) / FLIGHT;
        disguise.rotation.z = Math.atan((-2 * ENTRY.rise * (1 - u)) / (HIT_X - ENTRY.x));
      }
      turn.setFromAxisAngle(axis, time * 5 + a);
      threat.put(a, at, turn, grow);
      core.put(a, at, null, grow);
      for (let g = 0; g < GHOSTS; g++) {
        // where it was a moment ago, so the trail follows the curve
        const was = grow > 0 && attackAt(one, s - (g + 1) * 0.06, tail);
        beads.put(a * GHOSTS + g, was ? tail : at, null, was ? grow * (1 - (g + 1) / (GHOSTS + 1)) : 0);
      }
    }
    if (disguised && s > 0.9 && s < 2) {
      // The scan ring that unmasks it, flashing as it passes.
      scan.visible = true;
      scan.position.set(DISGUISE_X, list[0].y + above(SCANNED), list[0].z);
      const passed = s - 0.9 - SCANNED * FLIGHT;
      scan.scale.setScalar(1 + (passed > 0 ? Math.exp(-passed * 8) * 0.5 : 0));
    }
  };

  const debris = (list: Attack[], s: number) => {
    const gone = 1 - phase(s, 5.6, 6.3);
    for (let i = 0; i < SHARDS; i++) {
      const bit = bits[i];
      const one = list[i % list.length];
      const t = s - IMPACT - one.delay;
      if (t < 0) { shards.put(i, at.set(0, -1, 0), null, 0); continue; }
      at.set(
        HIT_X - 0.05 + coast(t, bit.speed.x, 1.3),
        fall(t, one.y + bit.nudge.y, bit.speed.y),
        one.z + bit.nudge.z + coast(t, bit.speed.z, 1.3),
      );
      turn.setFromAxisAngle(bit.axis, coast(t, 11, 1.6));
      shards.put(i, at, turn, bit.size * gone * Math.min(1, one.size + 0.2));
    }
  };

  return {
    group,
    /** `act` is the loop second of the attack, `s` that of the clean requests. */
    update(kind: number, s: number, act: number, time: number) {
      const list = ATTACKS[kind];
      requests(s);
      attacks(list, kind === 2, act, time);
      debris(list, act);
      for (const mesh of [body, nose, trail, threat, core, beads, shards]) mesh.commit();
    },
  };
}
