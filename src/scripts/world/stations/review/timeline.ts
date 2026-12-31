/**
 * timeline.ts — the review story in seconds: where the card and the robot are,
 * and when each thing happens. Everything here is a function of t.
 */
import { Vector3 } from 'three';
import { phase, reach, ring } from '../../motion';

export const SECONDS = 16;
export const BELT_Y = 0.86;
export const CARD = { width: 1.15, height: 0.95, depth: 0.05, lean: 0.21, z: -0.1 };
export const BAD = 4;
export const PITCH = 0.092;
/** the faulty line, in card coordinates: left end, right end */
export const BAR = { from: -0.06, to: 0.5, length: 0.56 };
export const lineH = (i: number): number => 0.77 - i * PITCH;

export const AT = {
  pull: 0.64, crack: 4.32, grab: 7.05, snap: 7.35, toss: 7.45, catch: 8.0, bin: 8.8, home: 9.6,
  fall: 12.21, stamp: 12.64, lift: 12.95, five: 14.72,
};
/** when the beam reaches line i; it stops on the bad one */
export const readAt = (i: number): number => (i < BAD ? 2.1 + i * 0.47 : 4.0);

const go = (t: number, from: number, to: number): number => reach(phase(t, from, to));

export const cardX = (t: number): number =>
  -1.9 + 0.3 * go(t, 0.8, 2.0) + 1.6 * go(t, 5.45, 6.7) + 1.6 * go(t, 10.25, 11.5) + 1.05 * go(t, 13.7, 14.7);

/** the card rocks on its foot each time the belt stops under it */
export const rock = (t: number): number => ring(t - 1.9, 0.05, 1.6, 2.6) + ring(t - 6.6, 0.05, 1.6, 2.6) + ring(t - 11.4, 0.05, 1.6, 2.6);

export const robotX = (t: number): number => -0.45 + 1.6 * go(t, 5.45, 6.7) + 1.45 * go(t, 10.25, 11.5) - 0.8 * go(t, 13.6, 14.4);
export const robotZ = (t: number): number => -0.98 + 0.26 * (go(t, 6.6, 7.05) - go(t, 10, 10.4)) + 0.42 * go(t, 13.8, 14.45);

/** the belt gives under the stamp */
export const press = (t: number): number => (t < AT.stamp ? 0 : 0.03 * Math.exp(-(t - AT.stamp) * 7) * Math.cos((t - AT.stamp) * 30));

/** A point of the card (x across, h up from its foot, d out of its face) in station space. */
export function onCard(out: Vector3, t: number, x: number, h: number, d: number, at = cardX(t)): Vector3 {
  const a = CARD.lean - rock(t);
  return out.set(at + x, BELT_Y - press(t) + h * Math.cos(a) + d * Math.sin(a), CARD.z - h * Math.sin(a) + d * Math.cos(a));
}
