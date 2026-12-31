/**
 * crawler.ts — a small robot on four jointed legs with a face. A foot that is down
 * stays on the spot of floor it landed on, because it is worked out from the path.
 */
import { CylinderGeometry, Group, Matrix4, Quaternion, SphereGeometry, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { turnTo } from '../../motion';
import { glow, Instances, solid } from '../../shapes';
import type { StationKit } from '../../types';
import { along, type Path } from './plan';

const CYCLE = 0.22;                        // metres walked per step of one foot
const NECK = 0.7;
/** side, fore, phase: diagonal pairs move together */
const LEGS = [[-1, 1, 0], [1, 1, 0.5], [-1, -1, 0.5], [1, -1, 0]];

export interface Pose {
  path: Path; s: number;
  /** 0..1: how much it is moving, so a stopped foot is not left in the air */
  pace: number;
  /** 0..1 reared up with its front feet on a shell at `grip` */
  clamp: number; grip: Vector3;
  /** off the floor, for the launch; legs are tucked */
  air: Vector3 | null;
  lean: number;
  /** eyes shut while riding, open when working */
  awake: number;
}

export function createCrawlers({ colors }: StationKit, count: number) {
  const group = new Group();
  const shell = solid(colors.shell, 0.35, 0.2);
  const metal = solid(colors.metal, 0.4, 0.55);
  const part = (geometry: RoundedBoxGeometry | SphereGeometry | CylinderGeometry, material: Instances['material'], n: number) => {
    const mesh = new Instances(geometry, material as ReturnType<typeof solid>, n);
    mesh.castShadow = true;
    group.add(mesh);
    return mesh;
  };
  const bodies = part(new RoundedBoxGeometry(0.21, 0.11, 0.27, 3, 0.045), shell, count);
  const backs = part(new RoundedBoxGeometry(0.15, 0.04, 0.17, 2, 0.018), solid(colors.cobalt, 0.3, 0.2), count);
  const heads = part(new RoundedBoxGeometry(0.22, 0.17, 0.15, 4, 0.06), shell, count);
  const faces = part(new RoundedBoxGeometry(0.175, 0.11, 0.02, 3, 0.009), solid(colors.dark, 0.25, 0.3), count);
  const eyes = part(new SphereGeometry(0.024, 10, 8), glow('#FFFFFF', 1.7), count * 2);
  const stalks = part(new CylinderGeometry(0.006, 0.006, 0.07, 6), metal, count);
  const bulbs = part(new SphereGeometry(0.023, 10, 8), glow(colors.accent, 1.8), count);
  const bones = part(new CylinderGeometry(0.017, 0.022, 1, 8).translate(0, 0.5, 0), metal, count * 8);
  const feet = part(new SphereGeometry(0.029, 10, 8), shell, count * 4);

  const body = new Matrix4();
  const head = new Matrix4();
  const local = new Matrix4();
  const turn = new Quaternion();
  const neck = new Quaternion();
  const one = new Vector3(1, 1, 1);
  const size = new Vector3();
  const at = new Vector3();
  const hip = new Vector3();
  const knee = new Vector3();
  const foot = new Vector3();
  const next = new Vector3();
  const way = new Vector3();
  const Y = new Vector3(0, 1, 0);
  const euler = new Matrix4();
  const p = [0, 0];
  const q = [0, 0];

  /** The way the path points at `s`, smoothed over a body length. */
  const headingAt = (path: Path, s: number) => {
    along(path, s - 0.1, p);
    along(path, s + 0.1, q);
    return Math.atan2(q[0] - p[0], q[1] - p[1]);
  };
  /** Where a foot comes down for the step that starts after `s` metres. */
  const plant = (path: Path, s: number, side: number, fore: number, out: Vector3) => {
    const mid = s + CYCLE / 4;
    const h = headingAt(path, mid);
    along(path, mid, p);
    return out.set(p[0] + Math.cos(h) * side * 0.19 + Math.sin(h) * fore * 0.14, 0.028, p[1] - Math.sin(h) * side * 0.19 + Math.cos(h) * fore * 0.14);
  };
  const bone = (i: number, a: Vector3, b: Vector3) => {
    way.subVectors(b, a);
    const length = way.length();
    bones.put(i, a, turn.setFromUnitVectors(Y, way.divideScalar(length || 1)), size.set(1, length, 1));
  };

  return {
    group,
    /** Returns the chest's place, for the pull lines. */
    place(i: number, pose: Pose, out: Vector3) {
      const { path, s, pace, clamp, grip, air, lean, awake } = pose;
      const h = headingAt(path, s);
      if (air) out.copy(air);
      else {
        along(path, s, p);
        const bob = Math.sin((s / CYCLE) * Math.PI * 4) * 0.008 * pace;
        out.set(p[0] - Math.sin(h) * lean, 0.17 + bob + clamp * 0.09, p[1] - Math.cos(h) * lean);
      }
      body.compose(out, turn.setFromAxisAngle(Y, h).multiply(neck.setFromAxisAngle(way.set(1, 0, 0), -0.35 * clamp + lean * 1.6)), one);
      bodies.setMatrixAt(i, body);
      backs.setMatrixAt(i, local.makeTranslation(0, 0.07, -0.035).premultiply(body));
      // The head keeps looking our way as far as the neck lets it.
      const facing = h + Math.max(-NECK, Math.min(NECK, turnTo(h, 0, 1) - h));
      at.set(0, 0.095, 0.12).applyMatrix4(body);
      head.makeRotationFromQuaternion(neck.setFromAxisAngle(Y, facing)).multiply(euler.makeRotationX(-0.45 + (1 - awake) * 0.5)).setPosition(at);
      heads.setMatrixAt(i, head);
      faces.setMatrixAt(i, local.makeTranslation(0, -0.002, 0.074).premultiply(head));
      for (const side of [0, 1]) eyes.setMatrixAt(i * 2 + side, local.makeScale(1, 0.2 + awake * 0.9, 0.5).setPosition((side - 0.5) * 0.076, 0, 0.087).premultiply(head));
      stalks.setMatrixAt(i, local.makeTranslation(0, 0.115, -0.02).premultiply(head));
      bulbs.setMatrixAt(i, local.makeTranslation(0, 0.155, -0.02).premultiply(head));

      LEGS.forEach(([side, fore, offset], k) => {
        hip.set(side * 0.1, -0.01, fore * 0.095).applyMatrix4(body);
        const cycle = s / CYCLE + offset;
        const n = Math.floor(cycle);
        const f = cycle - n;
        plant(path, (n - offset) * CYCLE, side, fore, foot);
        if (f > 0.5) {
          const u = (f - 0.5) * 2;
          plant(path, (n + 1 - offset) * CYCLE, side, fore, next);
          foot.lerp(next, u * u * (3 - 2 * u));
          foot.y += Math.sin(u * Math.PI) * 0.065 * pace;
        }
        if (clamp > 0 && fore > 0) {
          at.copy(grip);
          at.x += Math.cos(h) * side * 0.1;
          at.z -= Math.sin(h) * side * 0.1;
          foot.lerp(at, clamp);
        }
        if (air) foot.set(side * 0.16, -0.08, fore * 0.12).applyMatrix4(body);
        knee.addVectors(hip, foot).multiplyScalar(0.5);
        knee.x += Math.cos(h) * side * 0.07;
        knee.z -= Math.sin(h) * side * 0.07;
        knee.y += 0.11;
        bone(i * 8 + k * 2, hip, knee);
        bone(i * 8 + k * 2 + 1, knee, foot);
        feet.put(i * 4 + k, foot, null, 1);
      });
      return out;
    },
    commit() { for (const mesh of [bodies, backs, heads, faces, eyes, stalks, bulbs, bones, feet]) mesh.commit(); },
  };
}
