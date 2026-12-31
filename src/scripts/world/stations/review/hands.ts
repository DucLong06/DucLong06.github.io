/** hands.ts — where the robot's two grippers are, in station space. */
import { Vector3 } from 'three';
import { phase, reach, ring } from '../../motion';
import { FIVE, FIVE_N } from './long';
import { AT, BAD, BAR, CARD, lineH, onCard, readAt, robotX, robotZ } from './timeline';

const HALF = BAR.length / 2;
export const SHOULDER = new Vector3(0.36, 1.57, 0);
/** where the robot lets the coral bar go (its centre) */
export const THROWN_FROM = new Vector3(0.36, 1.52, 0.3);
const RELEASE = new Vector3(THROWN_FROM.x + HALF, THROWN_FROM.y, THROWN_FROM.z);

const end = new Vector3();
const goal = new Vector3();
const go = (out: Vector3, to: Vector3, t: number, from: number, until: number) => out.lerp(to, reach(phase(t, from, until)));
const rest = (out: Vector3, t: number, side: number) => out.set(robotX(t) + side * 0.5, 1.24, robotZ(t) + 0.3);
const slot = (t: number, d: number) => onCard(goal, t, BAR.to, lineH(BAD), CARD.depth / 2 + d);

/** The gripper on the card's side: it pulls, flicks, fetches, pushes and high fives. */
export function nearHand(out: Vector3, t: number, time: number): Vector3 {
  rest(out, t, -1).y += Math.sin(time * 1.9) * 0.015;
  go(out, slot(t, 0.03), t, 6.55, AT.grab);
  go(out, slot(t, 0.24), t, AT.grab, AT.snap);
  go(out, RELEASE, t, AT.snap, AT.toss);
  go(out, goal.set(robotX(t) - 0.12, 1.45, robotZ(t) + 0.36), t, 7.6, 8.4);
  go(out, slot(t, 0.3), t, 8.45, 9.3);
  go(out, slot(t, 0.03), t, 9.3, AT.home);
  go(out, rest(end, t, -1), t, 9.8, 10.4);
  // High five: back, strike, rebound.
  go(out, goal.copy(FIVE).addScaledVector(FIVE_N, 0.38).setY(FIVE.y + 0.12), t, 13.9, 14.45);
  go(out, goal.copy(FIVE).addScaledVector(FIVE_N, 0.035), t, 14.45, AT.five);
  out.addScaledVector(FIVE_N, Math.abs(ring(t - AT.five, 0.14, 2.2, 4)));
  return out;
}

/** The other one: taps its chin while it reads, goes up when the stamp lands. */
export function farHand(out: Vector3, t: number, time: number): Vector3 {
  rest(out, t, 1).y += Math.sin(time * 1.9 + 2) * 0.015;
  go(out, goal.set(robotX(t) + 0.16, 1.74, robotZ(t) + 0.34), t, readAt(0), 2.6);
  out.y += Math.max(0, Math.sin(t * 9)) * 0.02 * phase(t, 2.6, 2.8) * (1 - phase(t, 3.8, 4));
  go(out, goal.set(robotX(t) + 0.36, 1.88, robotZ(t) + 0.2), t, AT.crack, AT.crack + 0.3);
  go(out, rest(end, t, 1), t, 5.2, 5.8);
  go(out, goal.set(robotX(t) + 0.6, 2.05, robotZ(t) + 0.12), t, AT.lift, AT.lift + 0.4);
  go(out, rest(end, t, 1), t, 13.6, 14.2);
  return out;
}

/** Centre of a bar held by its right end. */
export function pulledBar(out: Vector3, t: number): Vector3 {
  nearHand(out, t, 0).x -= HALF;
  return out;
}
