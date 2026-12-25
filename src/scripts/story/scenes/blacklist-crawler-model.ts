/**
 * blacklist-crawler-model.ts — what a crawler looks like: a little sibling of the
 * review robot (white shell, dark face, two eyes, antenna) on four legs. All
 * crawlers share instanced meshes, so each part is placed by matrix.
 */
import {
  BoxGeometry, CircleGeometry, Color, CylinderGeometry, MathUtils, Matrix4, MeshBasicMaterial, MeshStandardMaterial, Quaternion, RingGeometry,
  ShapeGeometry, SphereGeometry, Vector3, type Scene,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { glow, roundedShape } from '../kit';
import type { Colors } from '../types';
import { flush, instanced } from './blacklist-net';

export const SCALE = 1.75;
const HIP = 0.06;          // height of the body's underside: the legs have to show
const LOOK_UP = -0.5;      // the head tips back so the raised camera sees the face
const NECK = 0.7;          // the head turns no further than this from us, so the face stays in view
const ONE = new Vector3(1, 1, 1);
const X = new Vector3(1, 0, 0);
const UP = new Vector3(0, 1, 0);

export interface Pose {
  at: Vector3;
  heading: number;
  /** gait phase, and whether the legs are moving */
  step: number;
  moving: boolean;
  /** 0..1 eye brightness */
  awake: number;
  /** 0..1 through the flick of the arm */
  flick: number;
  scanning: boolean;
}

export function createCrawlerModel(scene: Scene, colors: Colors, count: number) {
  const white = new MeshStandardMaterial({ color: '#F3F3F0', roughness: 0.45 });
  const grey = new MeshStandardMaterial({ color: '#8C93A6', roughness: 0.55 });
  const lamp = new MeshBasicMaterial({ color: colors.accent });
  const heads = instanced(scene, new RoundedBoxGeometry(0.15, 0.12, 0.12, 4, 0.04), white, count);
  const faces = instanced(scene, new ShapeGeometry(roundedShape(0.12, 0.078, 0.03), 6), glow(colors.bg), count);
  const eyes = instanced(scene, new CircleGeometry(0.018, 16), glow('#FFFFFF'), count * 2);
  const stalks = instanced(scene, new CylinderGeometry(0.005, 0.005, 0.045, 8), white, count);
  const tips = instanced(scene, new SphereGeometry(0.014, 12, 10), lamp, count);
  const legs = instanced(scene, new BoxGeometry(0.022, HIP + 0.01, 0.026).translate(0, -HIP / 2, 0), grey, count * 4);
  const arms = instanced(scene, new BoxGeometry(0.018, 0.018, 0.07).translate(0, 0, 0.035), lamp, count);
  const rings = instanced(scene, new RingGeometry(0.055, 0.085, 28).rotateX(-Math.PI / 2), glow(colors.accent, 0.55), count);
  heads.castShadow = legs.castShadow = true;

  const accent = new Color(colors.accent);
  const tint = new Color();
  const body = new Matrix4();
  const head = new Matrix4();
  const part = new Matrix4();
  const turn = new Quaternion();
  const tilt = new Quaternion().setFromAxisAngle(X, LOOK_UP);
  const neck = new Quaternion();
  const at = new Vector3();
  const size = new Vector3();

  return {
    /** `y` is the floor under the crawler, `slope` the floor's tilt, `clock` for the ring's pulse. */
    place(i: number, pose: Pose, y: number, slope: number, clock: number) {
      at.set(pose.at.x, y + HIP * SCALE, pose.at.z);
      body.compose(at, turn.setFromAxisAngle(UP, pose.heading), size.setScalar(SCALE));
      const facing = Math.atan2(Math.sin(pose.heading), Math.cos(pose.heading));
      neck.setFromAxisAngle(UP, MathUtils.clamp(facing, -NECK, NECK)).multiply(tilt);
      head.compose(at.set(pose.at.x, y + (HIP + 0.06) * SCALE, pose.at.z), neck, size);
      heads.setMatrixAt(i, head);
      faces.setMatrixAt(i, part.makeTranslation(0, 0, 0.061).premultiply(head));
      tint.copy(accent).multiplyScalar(0.45 + pose.awake * 0.75);
      for (const side of [0, 1]) {
        eyes.setMatrixAt(i * 2 + side, part.makeTranslation((side - 0.5) * 0.056, 0.004, 0.063).premultiply(head));
        eyes.setColorAt(i * 2 + side, tint);
      }
      stalks.setMatrixAt(i, part.makeTranslation(0, 0.08, 0).premultiply(head));
      tips.setMatrixAt(i, part.makeTranslation(0, 0.108, 0).premultiply(head));
      for (let leg = 0; leg < 4; leg++) {
        const side = leg % 2 ? 1 : -1;
        const front = leg < 2 ? 1 : -1;
        turn.setFromAxisAngle(X, pose.moving ? Math.sin(pose.step) * 0.4 * side * front : 0);
        legs.setMatrixAt(i * 4 + leg, part.compose(at.set(side * 0.062, 0, front * 0.042), turn, ONE).premultiply(body));
      }
      turn.setFromAxisAngle(X, -Math.sin(pose.flick * Math.PI / 2) * (Math.PI / 3));
      arms.setMatrixAt(i, part.compose(at.set(0.085, 0.025, 0.02), turn, ONE).premultiply(body));
      // The scanner's light on the floor just ahead.
      const reach = 0.2;
      const x = pose.at.x + Math.sin(pose.heading) * reach;
      const z = pose.at.z + Math.cos(pose.heading) * reach;
      const pulse = pose.scanning ? 1 + Math.sin(clock * 12) * 0.18 : 0;
      at.set(x, y - (z - pose.at.z) * Math.tan(slope) + 0.035, z);
      rings.setMatrixAt(i, part.compose(at, turn.setFromAxisAngle(X, slope), size.setScalar(pulse)));
    },
    commit: () => flush(heads, faces, eyes, stalks, tips, legs, arms, rings),
  };
}
