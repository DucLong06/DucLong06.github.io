/**
 * timeline.ts — the hero's loop of 6.5 s: what flies when. Everything here is a
 * function of the loop second, shared by Long, the gate and the traffic.
 */
import type { Vector3 } from 'three';
import { hash, phase, reach, spring } from '../../motion';

export const LOOP = 6.5;
export const IMPACT = 1.82;
export const ATTACK_SPEED = 2.5;
export const CLEAN_SPEED = 2.6;
export const START = { x: -2.4, y: 1.35 };
export const HIT_X = START.x + ATTACK_SPEED * (IMPACT - 0.9);
/** When each clean request crosses the frame: none while the pane is up. */
export const CROSSINGS = [0.35, 0.8, 2.8, 3.1, 3.45, 4.1, 4.7, 5.3, 5.9];
export const LANES: [number, number][] = [[1.25, 0.1], [0.95, -0.2], [1.5, -0.1], [1.1, 0.22], [0.85, 0], [1.35, -0.25], [1, 0.15], [1.45, 0.05], [1.2, -0.12]];

export const wrap = (s: number): number => ((s % LOOP) + LOOP) % LOOP;

/** 0 one heavy attack, 1 three small ones, 2 a disguised request. The first two loops are heavy. */
export const variant = (loop: number): number => (loop < 2 ? 0 : Math.floor(hash(loop) * 3));

export interface Attack { delay: number; y: number; z: number; size: number }
export const ATTACKS: Attack[][] = [
  [{ delay: 0, y: START.y, z: 0.05, size: 1 }],
  [{ delay: -0.18, y: 0.75, z: -0.15, size: 0.6 }, { delay: 0, y: 1.2, z: 0.15, size: 0.62 }, { delay: 0.18, y: 1.7, z: -0.05, size: 0.6 }],
  [{ delay: 0, y: START.y, z: 0.05, size: 0.85 }],
];
export const DISGUISE_X = -1.15;

/** Where an attack is at loop second `s`; false when it is not flying. */
export function attackAt(attack: Attack, s: number, out: Vector3): boolean {
  const flown = s - 0.9 - attack.delay;
  if (flown < 0 || s >= IMPACT + attack.delay) return false;
  out.set(START.x + ATTACK_SPEED * flown, attack.y, attack.z);
  return true;
}

/** 0 = the pane is in its slot, 1 = up (it overshoots). */
export const paneUp = (s: number): number => spring(s - 1.5, 3, 0.5) * (1 - reach(phase(s, 2.5, 2.95)));
/** 0 = lever at rest, 1 = pulled. */
export const pulled = (s: number): number => reach(phase(s, 1.35, 1.6)) - reach(phase(s, 2.5, 2.95));
