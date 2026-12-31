/**
 * long.ts — what Long does: pulls the lever, reads along, catches the bad line,
 * bins it, flinches at the stamp and high fives the robot.
 */
import { Vector3 } from 'three';
import { handRotation } from '../../../stage/poses';
import type { HandGoal } from '../../../stage/actor';
import { phase, reach, ring, route, spring, turnTo } from '../../motion';
import type { Direction } from '../../types';
import { AT, cardX, onCard, readAt, BAD, lineH } from './timeline';

export const PIVOT = new Vector3(-2.72, 0, 0.92);
export const BIN = new Vector3(-1.36, 0, 1.3);
export const TURN_CATCH = 0.5;
export const TURN_BIN = -0.5;
/** centre of the coral bar as it is caught, and as he lets it go */
export const CATCH = new Vector3(-0.86, 1.22, 1.12);
export const DROP_AT = new Vector3(-1.27, 1.04, 1.24);
/** where the two palms meet, and the way from his palm into the robot's */
export const FIVE = new Vector3(1.27, 1.62, 0.44);
export const FIVE_N = new Vector3(0.82, 0, -0.57).normalize();

/** lever angle: hauled over to start the belt, then let go so it springs back */
export const leverAngle = (t: number): number => -0.34 + 0.68 * (reach(phase(t, AT.pull, 1.2)) - spring(t - 1.55, 2.2, 0.35)) + ring(t - 1.2, 0.07, 4, 9);

const walk = route([
  { t: 0, x: -2.45, z: 0.75, heading: 0.7 }, { t: 1.4, x: -2.45, z: 0.75, heading: 0.7 },
  // Once it is pulled he steps back, clear of the card he is about to read.
  { t: 2.05, x: -2.6, z: 0.72, heading: 0.8 }, { t: 5.4, x: -2.6, z: 0.72, heading: 0.8 },
  { t: 6.1, x: -1.85, z: 0.52 }, { t: 7.0, x: -1.0, z: 0.85, heading: 0.5 },
  { t: 10.3, x: -1.0, z: 0.85, heading: 0.5 }, { t: 11.7, x: 0.95, z: 0.85, heading: 1.15 },
  { t: 16, x: 0.95, z: 0.85, heading: 1.15 },
]);

const up = new Vector3(0, 1, 0);
const goals: HandGoal[] = [0, 1].map(() => ({ at: new Vector3(), turn: handRotation(1, new Vector3(0, -1, 0), new Vector3(0, 0, 1)), speed: Infinity }));
const turns = {
  lever: handRotation(-1, new Vector3(0, -1, 0), new Vector3(-0.45, 0, 0.9)),
  cup: [TURN_CATCH, TURN_BIN].map((h) => [-1, 1].map((side) => handRotation(side, up, new Vector3(Math.sin(h), 0, Math.cos(h))))),
  five: handRotation(1, FIVE_N, up),
};
const chest = [-1, 1].map((side): HandGoal => ({ at: new Vector3(), space: 'chest', turn: handRotation(side, new Vector3(0, 0, 1), new Vector3(0, 1, 0)), speed: Infinity }));
const chin: HandGoal = { at: new Vector3(), space: 'chest', turn: handRotation(-1, new Vector3(0, 0, -1), new Vector3(0.55, 1, 0).normalize()), speed: Infinity };
const palm = new Vector3();
const offset = new Vector3();
const hang = new Vector3();

/** Sends a palm towards `point`; `w` 0..1 eases the arm from hanging at his side. */
function toPalm(out: Direction, side: 0 | 1, point: Vector3, turn: typeof turns.five, w: number, grip = 0): void {
  if (w <= 0.001) return;
  const goal = goals[side];
  const way = side ? 1 : -1;
  hang.set(out.at.x + Math.cos(out.heading) * way * 0.23, 0.88, out.at.z - Math.sin(out.heading) * way * 0.23);
  offset.set(side ? -0.018 : 0.018, -0.075, 0).applyQuaternion(turn);
  goal.at.copy(point).sub(offset).lerp(hang, 1 - w);
  goal.turn!.copy(turn);
  goal.grip = grip;
  out.hands[side] = goal;
}

/** A hand in front of his chest, eased from hanging. */
function inChest(out: Direction, side: 0 | 1, goal: HandGoal, x: number, y: number, z: number, w: number, grip = 0): void {
  if (w <= 0.001) return;
  const way = side ? 1 : -1;
  goal.at.set(way * 0.22 + (x - way * 0.22) * w, -0.06 + (y + 0.06) * w, 0.05 + (z - 0.05) * w);
  goal.grip = grip;
  out.hands[side] = goal;
}

const on = (t: number, from: number, to: number, off: number, gone: number) => reach(phase(t, from, to)) - reach(phase(t, off, gone));

export function directLong(t: number, out: Direction, grip: (angle: number, to: Vector3) => Vector3): void {
  walk(t, out);
  if (t > 7 && t < 10.3) out.heading = turnTo(TURN_CATCH, TURN_BIN, on(t, 8.25, 8.7, 9.4, 9.9));
  if (t > 11.7) out.heading = turnTo(1.15, 1.2, reach(phase(t, 13.7, 14.4)));

  // 1. The lever: hand on the knob, haul it over, let go.
  if (t < 2.1) {
    const w = on(t, 0.05, 0.55, 1.45, 1.95);
    grip(leverAngle(t), palm).y += 0.07 + 0.08 * (1 - w);
    toPalm(out, 0, palm, turns.lever, w, on(t, 0.4, 0.6, 1.35, 1.5));
    out.lean = 0.16 * w - 0.1 * on(t, 0.7, 1.2, 1.4, 1.8);
  }
  // 2. He reads along with the beam, chin in hand, then recoils at the fault.
  if (t > 2 && t < 5.4) {
    const peer = on(t, 2.0, 2.6, AT.crack, AT.crack + 0.2);
    inChest(out, 0, chin, -0.07, 0.45, 0.19, peer, 0.5);
    out.lean = 0.24 * peer - 0.1 * on(t, AT.crack, AT.crack + 0.2, 4.9, 5.4);
    out.crouch = 0.12 * peer;
    const whoa = on(t, AT.crack, AT.crack + 0.22, 5.0, 5.35);
    if (whoa > 0.001) for (const side of [0, 1] as const) inChest(out, side, chest[side], (side ? 1 : -1) * 0.34, 0.5, 0.2, whoa);
  }
  // 3. Catch with both hands, give with the weight, carry it over the bin and let go.
  if (t > 7.2 && t < 9.9) {
    const ready = on(t, 7.4, 7.85, 9.0, 9.6);
    const carry = reach(phase(t, 8.3, 8.75));
    const give = ring(t - AT.catch, -0.11, 1.8, 5);
    for (const side of [0, 1] as const) {
      const way = side ? 1 : -1;
      const yaw = turnTo(TURN_CATCH, TURN_BIN, carry);
      palm.copy(CATCH).lerp(DROP_AT, carry);
      palm.x += Math.cos(yaw) * way * 0.2;
      palm.z -= Math.sin(yaw) * way * 0.2;
      palm.y += give - 0.045 - 0.08 * reach(phase(t, AT.bin, AT.bin + 0.2));
      toPalm(out, side, palm, turns.cup[carry > 0.5 ? 1 : 0][side], ready, t > AT.catch && t < AT.bin ? 0.55 : 0);
    }
    out.crouch = 0.1 * on(t, AT.catch, 8.15, 8.2, 8.3) + 0.26 * on(t, 8.3, 8.75, 9.0, 9.5);
    out.lean = 0.22 * on(t, 8.3, 8.75, 9.0, 9.5) - 0.08 * ready * (1 - carry);
  }
  // 4. The stamp lands: he flinches, then a fist in the air.
  if (t > 11.9 && t < 14.2) {
    const flinch = on(t, AT.stamp - 0.05, AT.stamp + 0.1, 12.95, 13.25);
    if (flinch > 0.001) for (const side of [0, 1] as const) inChest(out, side, chest[side], (side ? 1 : -1) * 0.15, 0.48, 0.27, flinch);
    out.lean = -0.2 * flinch;
    out.crouch = 0.2 * flinch;
    const fist = on(t, 13.2, 13.5, 13.75, 14.1);
    if (fist > 0.001) inChest(out, 0, chest[0], -0.3, 0.72 + 0.05 * Math.sin((t - 13.2) * 14), 0.12, fist, 1);
  }
  // 5. High five.
  if (t > 13.9) {
    const w = reach(phase(t, 14.0, 14.45)) - 0.45 * reach(phase(t, 15.3, 15.9));
    const strike = reach(phase(t, 14.45, AT.five));
    palm.copy(FIVE).addScaledVector(FIVE_N, -0.012 - 0.2 * (1 - strike) - Math.abs(ring(t - AT.five, 0.1, 2.2, 4)));
    palm.y -= 0.35 * reach(phase(t, 15.3, 15.9));
    toPalm(out, 1, palm, turns.five, w);
    out.lean = -0.07 * on(t, 14.0, 14.4, 14.45, 14.6) + 0.14 * on(t, 14.45, AT.five, 15.1, 15.6);
    out.crouch = 0.12 * on(t, 14.0, 14.4, 14.45, AT.five);
  }

  const x = cardX(t);
  if (t < 1.3) grip(leverAngle(t), out.look);
  else if (t < 7.0) onCard(out.look, t, 0, lineH(t < readAt(BAD) ? Math.max(0, Math.min(3, (t - readAt(0)) / 0.47)) : BAD), 0, x);
  else if (t < 7.45) out.look.set(0.4, 1.4, 0.1);
  else if (t < 9.3) out.look.copy(t < AT.catch ? CATCH : t < 8.3 ? DROP_AT : BIN).setY(t < AT.catch ? 1.5 : 1);
  else if (t < 13.3) onCard(out.look, t, 0, 0.5, 0, x);
  else if (t < 13.8) out.look.set(1.2, 1.6, 5);
  else if (t < 15.2) out.look.set(2.4, 1.7, 0.65);
  else out.look.set(1.4, 1.5, 5);
  out.mood = (t > AT.crack && t < 7) || (t > AT.stamp && t < 13) ? 'alert' : (t > 9.6 && t < 10.3) || t >= 13 ? 'glad' : 'calm';
  out.nod = t > 9.7 && t < 10.2;
}
