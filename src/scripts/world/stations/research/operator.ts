/**
 * operator.ts — Long at his desk: walks to the chair, types, presses Enter on each
 * sum, leans in at the curve, pumps a fist, opens a hand to the network, stands.
 */
import { Quaternion, Vector3 } from 'three';
import type { HandGoal } from '../../../stage/actor';
import { handRotation } from '../../../stage/poses';
import { phase, reach, route } from '../../motion';
import type { Direction, Frame } from '../../types';
import { SEAT } from './desk';
import { AT, REST_U, NET_CENTRE, SECONDS, STEP, STRIP, bump, lossAt, matrixAt } from './layout';
import { slowAt } from './matrix';

const UP = new Vector3(0, 1, 0);
const TURN = new Quaternion().setFromAxisAngle(UP, SEAT.heading);
/** From the chair's space (+z is where he faces) to the station's. */
const fromSeat = (x: number, y: number, z: number, out: Vector3) => {
  out.set(x, y, z).applyQuaternion(TURN);
  out.x += SEAT.x;
  out.z += SEAT.z;
  return out;
};
const turned = (side: number, palm: Vector3, fingers: Vector3) => new Quaternion().copy(TURN).multiply(handRotation(side, palm, fingers));

/** How far the chair has rolled back at story second t. */
export const chairBack = (t: number): number => 0.09 * reach(phase(t, AT.settled, AT.settled + 0.5)) + 0.3 * reach(phase(t, 22.1, 22.7));

export function createOperator(enter: [number, number]) {
  const [x, z] = enter;
  const walk = route([
    { t: 0, x, z, heading: 0 }, { t: 0.1, x, z, heading: 0 },
    { t: 0.85, x: -2.02, z: 0.8 }, { t: 1.4, x: SEAT.x, z: SEAT.z, heading: SEAT.heading },
    { t: 22.7, x: SEAT.x, z: SEAT.z, heading: 0.25 }, { t: 23.25, x: -2.02, z: 0.8 }, { t: SECONDS, x, z, heading: 0 },
  ]);
  const down = new Vector3(0, -1, 0);
  const keys: HandGoal[] = [-1, 1].map((side) => ({ at: new Vector3(), turn: turned(side, down, new Vector3(-side * 0.1, 0, 1)), grip: 0.15 }));
  const fist: HandGoal = { at: new Vector3(), turn: turned(-1, new Vector3(1, 0, 0.3), new Vector3(0, 1, 0.15)), grip: 1 };
  const open: HandGoal = { at: new Vector3(), turn: turned(1, UP, new Vector3(0.7, 0.1, 0.7)) };
  const spot = new Vector3();
  const look = (out: Direction, at: Vector3) => { out.look.copy(at); out.look.z += 0.8; };

  return ({ t, time }: Frame, out: Direction, ball: (since: number, out: Vector3) => Vector3) => {
    walk(t, out);
    out.seat = reach(phase(t, 1.25, 1.75)) - reach(phase(t, 22.1, 22.7));
    const back = chairBack(t);
    if (t > 1.4 && t < 22.7) {
      out.at.x -= Math.sin(SEAT.heading) * back * out.seat;
      out.at.z -= Math.cos(SEAT.heading) * back * out.seat;
    }

    // Typing, on real time so it goes on while the page rests.
    const slow = slowAt(t);
    const rate = t < AT.wave ? 17 : 28;
    const typing = (t < AT.toLoss && !(slow && slow.s > STEP.merge)) || (t > AT.edges - 0.4 && t < AT.edges);
    const speed = t > 1.9 ? Infinity : 9;
    keys.forEach((key, i) => {
      fromSeat((i ? 1 : -1) * 0.1, 0.795 + (typing ? 0.016 * Math.max(0, Math.sin(rate * (time + t) + (i ? 1.6 : -1.6))) : 0), 0.33 - back * out.seat, key.at);
      key.speed = speed;
    });
    // Enter: the right hand comes up over the products and slams as they are pressed into the sum.
    if (slow) keys[0].at.y += 0.13 * (reach(phase(slow.s, STEP.merge, STEP.gather)) - phase(slow.s, STEP.gather + 0.08, STEP.sum) ** 2);
    if (t > 1.45 && t < 22.15) { out.hands[0] = keys[0]; out.hands[1] = keys[1]; }

    if (t < 1.4) look(out, matrixAt(2, 1, 1, spot));
    else if (t < AT.toLoss) {
      if (!slow) look(out, matrixAt(2, Math.min(3, Math.max(0, (t - AT.wave) / 0.6)), Math.min(3, Math.max(0, (t - AT.wave) / 0.6)), spot));
      else if (slow.s < 0.25) look(out, matrixAt(0, 0, 1, spot));
      else if (slow.s < 0.4) look(out, matrixAt(1, 1, slow.col, spot));
      else if (slow.s < STEP.fly) look(out, spot.set(STRIP.x, STRIP.y, STRIP.z));
      else look(out, matrixAt(2, 0, slow.col, spot));
      out.lean = 0.05;
    } else if (t < AT.toNet) {
      out.lean = 0.34 * reach(phase(t, AT.toLoss, AT.toLoss + 0.6)) - 0.5 * reach(phase(t, AT.settled, AT.settled + 0.4));
      out.mood = t < AT.roll + 1 ? 'alert' : t > AT.settled ? 'glad' : 'calm';
      look(out, t > AT.roll ? ball(t - AT.roll, spot) : lossAt(REST_U, spot));
      if (t > AT.settled) {
        // Fist beside the shoulder, pumped twice.
        const pump = bump((t - AT.settled - 0.15) / 0.3) + bump((t - AT.settled - 0.48) / 0.3);
        fromSeat(-0.33, 1.12 + 0.12 * pump, 0.14 - back, fist.at);
        fist.speed = 14;
        out.hands[0] = fist;
        out.look.set(0.4, 1.4, 5);
      }
    } else if (t < 22.1) {
      look(out, NET_CENTRE);
      out.mood = 'glad';
      out.lean = -0.08;
      if (t > AT.edges) {
        fromSeat(0.36, 1.06, 0.24 - back, open.at);
        open.speed = 8;
        out.hands[1] = open;
      }
      if (t > 20.2) { out.look.set(1, 1.5, 6); out.heading -= 0.35 * reach(phase(t, 20.2, 20.8)); }
    } else {
      out.mood = 'glad';
      out.nod = t > 22.7;
      if (t > 22.3) out.look.set(1, 1.5, 6);
      else look(out, NET_CENTRE);
    }
  };
}
