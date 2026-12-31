/** long.ts — Long at the reader: he lays the sheet in, cranks it through, sets a leaning digit upright and admires the rows. */
import { Vector3 } from 'three';
import type { HandGoal } from '../../../stage/actor';
import { handRotation } from '../../../stage/poses';
import { phase, reach, ring, route } from '../../motion';
import type { Direction } from '../../types';
import { CATCH } from './digits';
import { knob } from './machine';
import { spot, type Sheet } from './surface';
import { CRANK, cranked, FIRST, HELD, LAY, PEEL, SECONDS } from './timeline';

const at = (p: number) => p * SECONDS;
const CAUGHT = FIRST + PEEL;

export function createLong() {
  const walk = route([
    { t: 0, x: -1.75, z: 0.6, heading: 1.2 },
    { t: LAY[0], x: -1.75, z: 0.6, heading: 1.2 },
    { t: LAY[1] - 0.3, x: -1.6, z: 0.55, heading: 1.7 },
    { t: LAY[1], x: -1.6, z: 0.55, heading: 1.7 },
    { t: CRANK[0], x: -1.75, z: 0.6, heading: 0.85 },
    { t: CRANK[1], x: -1.75, z: 0.6, heading: 0.85 },
    { t: at(0.43), x: -1.75, z: 0.6, heading: 1.3 },
    { t: CAUGHT, x: -1.4, z: 0.5, heading: 1.15 },
    { t: CAUGHT + HELD + 0.2, x: -1.4, z: 0.5, heading: 1.15 },
    { t: at(0.62), x: -1.6, z: 0.75, heading: 1.25 },
    { t: at(0.76), x: -1.6, z: 0.75, heading: 1.25 },
    { t: at(0.8), x: -1.6, z: 0.75, heading: 0.45 },
    { t: at(0.9), x: -1.6, z: 0.75, heading: 0.45 },
    { t: at(0.94), x: -1.75, z: 0.6, heading: 0.85 },
    { t: SECONDS, x: -1.75, z: 0.6, heading: 0.85 },
  ]);
  const turn = [handRotation(-1, new Vector3(0, -1, 0), new Vector3(0.75, 0, 0.65)), handRotation(1, new Vector3(0, 0, -1), new Vector3(1, 0, 0))];
  const hands: HandGoal[] = [0, 1].map((i) => ({ at: new Vector3(), turn: turn[i], speed: Infinity, grip: 0.7 }));
  const sheetTurn = [handRotation(-1, new Vector3(0, 0, -1), new Vector3(1, 0, 0)), turn[1]];
  const point = new Vector3();
  const normal = new Vector3();
  const rest = new Vector3();
  const FORWARD = new Vector3(0.75, 0, 0.65);

  /** The wrist that puts the palm on `contact`, fingers along `fingers`; `k` eases it in from the hip. */
  const put = (out: Direction, side: number, contact: Vector3, fingers: Vector3, k: number) => {
    const goal = hands[side];
    goal.at.copy(contact).addScaledVector(fingers, -0.075);
    if (k < 1) {
      const h = out.heading;
      const s = side ? 1 : -1;
      rest.set(out.at.x + Math.cos(h) * s * 0.24 + Math.sin(h) * 0.12, 0.95, out.at.z - Math.sin(h) * s * 0.24 + Math.cos(h) * 0.12);
      goal.at.lerpVectors(rest, goal.at, k);
    }
    out.hands[side] = goal;
    return goal;
  };
  const X = new Vector3(1, 0, 0);

  return (t: number, out: Direction, sheet: Sheet, lean: number) => {
    walk(t, out);
    out.mood = t > at(0.76) ? 'glad' : 'calm';

    // The sheet: both hands on its left edge, then only the left as it goes over the rollers.
    const k = sheet.lay;
    if (t < LAY[1] + 0.25) {
      for (let side = 0; side < 2; side++) {
        const off = side ? reach(phase(t, LAY[1], LAY[1] + 0.25)) : reach(phase(k, 0.25, 0.6));
        if (off >= 1) continue;
        spot(sheet, -0.73, side ? 0.27 + 0.6 * reach(k * 1.3) : 0.64 + 0.3 * k, point, normal);
        const goal = put(out, side, point, X, 1 - off);
        goal.turn = sheetTurn[side];
        goal.grip = 0.9 * (1 - off);
      }
      out.look.set(-0.7, 1.25, 0.5);
    }
    // The crank, right hand on the knob all the way round.
    const on = reach(phase(t, LAY[1] - 0.1, CRANK[0] - 0.05)) - reach(phase(t, CRANK[1] + 0.05, CRANK[1] + 0.4));
    const tap = reach(phase(t, at(0.935), at(0.955))) - reach(phase(t, at(0.975), at(0.995)));
    if (on > 0.001 || tap > 0.001) {
      knob(cranked(t), point);
      point.y += 0.03;
      const goal = put(out, 0, point, FORWARD, Math.max(on, tap));
      goal.turn = turn[0];
      goal.grip = 0.9 * Math.max(on, tap);
      out.lean = 0.3 * on + 0.22 * tap;
      out.look.set(-0.5, 1.2, 0.4);
    }
    // The first digit leans towards him; he puts it straight.
    const help = reach(phase(t, CAUGHT + 0.12, CAUGHT + 0.4)) - reach(phase(t, CAUGHT + HELD - 0.02, CAUGHT + HELD + 0.3));
    if (help > 0.001) {
      // The palm rides the digit's top left as it turns upright.
      point.set(CATCH.x - Math.cos(lean) * 0.12 - Math.sin(lean) * 0.07, CATCH.y - Math.sin(lean) * 0.12 + Math.cos(lean) * 0.07, CATCH.z);
      const goal = put(out, 1, point, X, help);
      goal.turn = turn[1];
      goal.grip = 0.25;
      out.lean = 0.12 * help;
    }
    if (t > CRANK[1] + 0.3 && t < at(0.76)) {
      // Eyes on whichever digit is in the air.
      const i = Math.max(0, Math.min(7, (t - FIRST) / 0.57));
      out.look.set(t < CAUGHT + HELD ? CATCH.x : 0.3 + (i / 8) * 1.2, 1.35, 0.5);
    }
    if (t >= at(0.76) && t < at(0.92)) {
      out.look.set(-0.3, 1.45, 3);
      out.lean = -0.2 * (reach(phase(t, at(0.77), at(0.8))) - reach(phase(t, at(0.89), at(0.92))));
      out.nod = t > at(0.82) && t < at(0.86);
      out.look.y += ring(t - at(0.82), 0.1, 1, 2);
    }
    // Small steps while a hand is busy: a full stride would drop the goal.
    if (out.hands[0] || out.hands[1]) out.walk = Math.min(out.walk, 0.34);
  };
}
