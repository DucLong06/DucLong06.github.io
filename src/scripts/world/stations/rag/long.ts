/**
 * long.ts — what Long does: takes a question from the tray, winds up, throws it
 * into the cloud, gathers the documents and taps the answer.
 */
import { Quaternion, Vector3 } from 'three';
import { handRotation } from '../../../stage/poses';
import type { HandGoal } from '../../../stage/actor';
import { phase, reach, route, turnTo } from '../../motion';
import type { Direction } from '../../types';
import { AT, BALL, CARD, flight, go, RELEASE, TRAY } from './layout';

const walk = route([
  { t: 0, x: -1.7, z: 0.9, heading: 0.75 }, { t: 9, x: -1.7, z: 0.9, heading: 0.75 },
  { t: 9.9, x: -1.05, z: 0.55 }, { t: 11, x: -0.4, z: 1.4, heading: 0.75 }, { t: 16, x: -0.4, z: 1.4, heading: 0.75 },
]);

/** the way the throw goes */
const F = new Vector3(0.6, 0.15, -0.8).normalize();
const DOWN = handRotation(-1, new Vector3(0, -1, 0), new Vector3(0.95, 0, -0.32));
const THROW = handRotation(-1, F, new Vector3(0, 1, 0));
const TAP = handRotation(1, new Vector3(1, 0, 0), new Vector3(0.5, 0.87, 0));
/** the palm when it takes the ball, winds up, lets go and follows through */
const PICK = TRAY.clone().setY(TRAY.y + BALL + 0.005);
const HOLD = new Vector3(-1.5, 1.32, 0.85);
const BACK = new Vector3(-1.88, 1.69, 1.08);
const LET = RELEASE.clone().addScaledVector(F, -BALL);
const THROUGH = new Vector3(-1.42, 1.22, 0.62);
/** the near edge of the frame: he stands beside the card, never in front of it */
const TOUCH = new Vector3(CARD.x - CARD.width / 2 - 0.035, CARD.y - 0.03, CARD.z + 0.07);

const hand: HandGoal = { at: new Vector3(), turn: new Quaternion(), speed: Infinity };
const tap: HandGoal = { at: new Vector3(), turn: TAP, speed: Infinity };
const chest = [-1, 1].map((side): HandGoal => ({ at: new Vector3(), space: 'chest', turn: handRotation(side, new Vector3(-side, 0, 0.25), new Vector3(0, 0.6, 0.8)), speed: Infinity }));
const palm = new Vector3();
const offset = new Vector3();
const hang = new Vector3();

function toPalm(out: Direction, side: 0 | 1, goal: HandGoal, point: Vector3, w: number): void {
  if (w <= 0.001) return;
  const way = side ? 1 : -1;
  hang.set(out.at.x + Math.cos(out.heading) * way * 0.23, 0.88, out.at.z - Math.sin(out.heading) * way * 0.23);
  offset.set(side ? -0.018 : 0.018, -0.075, 0).applyQuaternion(goal.turn!);
  goal.at.copy(point).sub(offset).lerp(hang, 1 - w);
  out.hands[side] = goal;
}

export function directLong(t: number, out: Direction): void {
  walk(t, out);
  if (t < 9) out.heading = turnTo(turnTo(turnTo(0.75, 1.9, go(t, 0.15, 0.7)), 2.5, go(t, 1.45, 2.1)), 1.9, go(t, 3.4, 4.2));
  if (t > 11.2) out.heading = turnTo(0.75, 1.1, go(t, 14.1, 14.65) - go(t, 15.35, 15.9));

  // 1. Take a question, draw back, throw, follow through.
  if (t > 0.2 && t < 3.6) {
    palm.copy(TRAY).setY(PICK.y + 0.14 * (1 - go(t, 0.6, AT.grab)));
    if (t > AT.grab) palm.copy(PICK).lerp(HOLD, go(t, AT.grab, 1.6));
    palm.lerp(BACK, go(t, 1.6, AT.windup));
    // The arm comes over the top and is fastest where it lets go.
    const k = phase(t, AT.windup + 0.12, AT.release);
    if (k > 0) {
      palm.lerp(LET, k * k);
      palm.y += Math.sin(Math.PI * k) * 0.08;
    }
    palm.lerp(THROUGH, 1 - (1 - phase(t, AT.release, 2.95)) ** 2);
    hand.turn!.slerpQuaternions(DOWN, THROW, go(t, AT.grab + 0.1, AT.windup));
    hand.grip = t > AT.grab && t < AT.release - 0.05 ? 0.7 : 0.1;
    toPalm(out, 0, hand, palm, go(t, 0.2, 0.75) - go(t, 3.0, 3.55));
    out.crouch = 0.16 * (go(t, 0.3, 0.9) - go(t, 1.2, 1.7)) + 0.1 * (go(t, 1.6, 2.05) - go(t, 2.3, 2.6));
    out.lean = 0.26 * (go(t, 0.3, 0.9) - go(t, 1.2, 1.7)) - 0.2 * (go(t, 1.6, 2.08) - go(t, 2.2, 2.56))
      + 0.3 * (go(t, 2.3, 2.75) - go(t, 3.1, 3.7));
  }
  // 2. Hands wide as the documents come, then brought together as they close.
  const gather = go(t, 11.7, 12.3) - go(t, 13.75, 14.2);
  if (gather > 0.001) {
    const near = go(t, 12.6, AT.close);
    for (const side of [0, 1] as const) {
      const way = side ? 1 : -1;
      const x = way * (0.42 - 0.34 * near);
      chest[side].at.set(way * 0.22 + (x - way * 0.22) * gather, -0.06 + 0.42 * gather, 0.05 + 0.27 * gather);
      out.hands[side] = chest[side];
    }
    out.lean = -0.1 * gather * (1 - near);
  }
  // 3. One tap.
  if (t > 14.2) {
    palm.copy(TOUCH).x -= 0.16 * (1 - reach(phase(t, 14.6, AT.tap))) + 0.1 * go(t, AT.tap + 0.08, 15.3);
    toPalm(out, 1, tap, palm, go(t, 14.25, 14.65) - go(t, 15.35, 15.85));
  }

  if (t < 0.25) out.look.set(0.3, 3.1, -1.8);
  else if (t < 1.5) out.look.copy(TRAY);
  else if (t < AT.release) out.look.set(0.4, 2.8, -1.8);
  else if (t < 11.2) flight(out.look, Math.min(t, 6));
  else if (t < 13.7) out.look.set(CARD.x, 1.5 + 0.8 * (1 - go(t, 12, 13)), CARD.z - 0.4);
  else if (t < 15.3) out.look.copy(TOUCH);
  else out.look.set(-0.2, 1.55, 6);
  out.mood = (t > 1.5 && t < 2.8) ? 'alert' : t > 13.7 ? 'glad' : 'calm';
  out.nod = t > 15.4 && t < 15.9;
}
