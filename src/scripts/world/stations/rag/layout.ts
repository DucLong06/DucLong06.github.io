/**
 * layout.ts — the cloud's numbers: where it hangs, how the question flies into
 * it, and where it comes to rest among its five nearest points.
 */
import { Vector3 } from 'three';
import { coast, G, phase, reach, toss } from '../../motion';

export const SECONDS = 16;
export const CENTRE = new Vector3(0.6, 2.6, -2.2);
export const RADII = new Vector3(3.4, 2.3, 2.6);
export const BALL = 0.09;
export const TRAY = new Vector3(-1.38, 1.0, 1.1);
export const CARD = { x: 0.78, y: 1.35, z: 1.2, turn: 0.1, width: 1.3, height: 0.85 };
export const RELEASE = new Vector3(-1.6, 1.66, 0.7);

const FLIGHT = 0.9;
const DRAG = 2.2;
/** where the throw should end; the entry point of the cloud follows from it */
const AIM = new Vector3(0.5, 2.35, -2);
const k = 1 / (FLIGHT * DRAG);
const ENTRY = AIM.clone().addScaledVector(RELEASE, k).setY((AIM.y + RELEASE.y * k + (G * FLIGHT) / 2 / DRAG) / (1 + k));
ENTRY.x /= 1 + k;
ENTRY.z /= 1 + k;
const SPEED = ENTRY.clone().sub(RELEASE).divideScalar(FLIGHT);
SPEED.y -= (G * FLIGHT) / 2;
/** where the question stops */
export const Q = ENTRY.clone().addScaledVector(SPEED, 1 / DRAG);

export const AT = {
  grab: 1.1, windup: 2.08, release: 2.56, flare: 6.7, step: 0.42, unfold: 9.0, fly: 12.0, close: 13.7, tap: 14.9,
};

/** The thrown question from the moment it leaves the hand. */
export function flight(out: Vector3, t: number): Vector3 {
  const s = t - AT.release;
  if (s < FLIGHT) return toss(out, RELEASE, ENTRY, FLIGHT, s);
  return out.copy(ENTRY).addScaledVector(SPEED, coast(s - FLIGHT, 1, DRAG));
}

/** The five nearest, spread so none hides another from the camera that reads them (yaw 0.75). */
export function neighbours(centre: Vector3, random: () => number): Vector3[] {
  const right = new Vector3(Math.cos(0.75), 0, -Math.sin(0.75));
  const toward = new Vector3(Math.sin(0.75), 0, Math.cos(0.75));
  return [0, 2, 4, 1, 3].map((corner, i) => {
    const a = Math.PI / 2 + (corner * Math.PI * 2) / 5 + (random() - 0.5) * 0.3;
    const r = 0.52 + i * 0.065;
    const at = centre.clone().addScaledVector(right, Math.cos(a) * r).addScaledVector(toward, (random() - 0.5) * 0.4);
    at.y += Math.sin(a) * r * 0.9;
    return at;
  });
}

export const go = (t: number, from: number, to: number): number => reach(phase(t, from, to));
