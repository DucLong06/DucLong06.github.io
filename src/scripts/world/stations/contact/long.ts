/**
 * long.ts — what Long's hands do: smooth the sheet, fold the corners and one half
 * over, pinch it by the keel, show it as the wings open, wind up, throw and wave.
 */
import { Quaternion, Vector3 } from 'three';
import { phase, reach, ring, spring } from '../../motion';
import { createHand, palmTo } from '../projects/hand';
import type { Direction, Frame } from '../../types';
import { RELEASE, type createFlight } from './flight';
import { lay, LONG, WIDE, type createLetter, type Folds } from './letter';

export const FEET = new Vector3(-0.9, 0, 0.45);
export const FACING = 0.72;                          // towards the table and the visitor
export const THROWING = 1.9;                         // side on, the throwing arm to the camera
export const TOP = 1.0;
export const UP = new Vector3(0, 1, 0);
/** Where the plane is pinched, in its own space: on the keel, a little behind the middle. */
export const HOLD = new Vector3(0, -0.08, 0.014);
/** The right hand on the plane: beside the keel, fingers up under the wing and curling into the crease. */
export const HELD = palmTo(0, [-1, 0, 0], [0, 0.35, 1]);
/** From that pinch to the palm point the hand is aimed by: the curled fingers close past the palm. */
export const PINCH = new Vector3(-0.004, 0.01, 0);
export const PICK = 0.34;                            // the folded sheet leaves the table
/** a point from Long's feet: ahead of him, to his left, above the floor */
export const from = (heading: number, ahead: number, left: number, y: number) =>
  new Vector3(left, y, ahead).applyAxisAngle(UP, heading).add(FEET);

interface Parts {
  letter: ReturnType<typeof createLetter>;
  flight: ReturnType<typeof createFlight>;
  /** how the sheet lies on the table, and where */
  flat: Quaternion;
  centre: Vector3;
  forward: Vector3;
  across: Vector3;
  aim: Vector3;
  release: Vector3;
  /** how the plane is turned while he holds it, shown and then aimed */
  shownTurn: Quaternion;
  aimedTurn: Quaternion;
}

export function createLong({ letter, flight, flat, centre, forward, across, aim, release, shownTurn, aimedTurn }: Parts) {
  // ─── Hands ──────────────────────────────────────────────────────────────────
  const hands = [createHand(0), createHand(1)];
  const down = [0, 1].map((side) => palmTo(side as 0 | 1, [0, -1, 0], [forward.x + (side ? -0.25 : 0.25) * across.x, -0.15, forward.z + (side ? -0.25 : 0.25) * across.z]));
  const palm = [new Vector3(), new Vector3()];
  const folds: Folds = { corner: [0, 0], half: 0, wing: [0, 0], curl: 0, ripple: 0 };
  const hinge = (p: number, at: number, length: number) => {
    const k = reach(phase(p, at, at + length));
    // past flat, then pressed home
    return k + ring((p - at - length) * 12, 0.06, 2.5, 5);
  };
  const foldAt = (p: number, hover: number) => {
    folds.ripple = 0.022 * (1 - spring((p - 0.03) * 12, 1.4, 0.8));
    folds.corner[0] = hinge(p, 0.13, 0.04);
    folds.corner[1] = hinge(p, 0.18, 0.04);
    folds.half = reach(phase(p, 0.245, 0.31));
    // the wings open together, in front of his chest
    folds.wing[0] = folds.wing[1] = hinge(p, 0.405, 0.05);
    folds.curl = hover * (1 - phase(p, 0.1, 0.14));
    return folds;
  };
  const rolled = new Quaternion();
  /** A palm on the point (x, y) of the sheet, in station space. `lift` keeps it on top. */
  const onPaper = (x: number, y: number, state: Folds, out: Vector3, lift: number, wing = true) => {
    letter.point(x, y, state, out, wing).applyQuaternion(lay(state.half, rolled)).applyQuaternion(flat).add(centre);
    out.y += lift;
    return out;
  };
  /** A spot on the table top beside the sheet: x to Long's right, y away from him. */
  const beside = (x: number, y: number, out: Vector3) => out.copy(centre).addScaledVector(across, x).addScaledVector(forward, y).setY(TOP + 0.03);
  const grab = beside(0, -LONG / 2 - 0.025, new Vector3());   // the tail end of the keel
  const step = new Vector3();

  /** Where each palm is while the paper is on the table. */
  const work = (p: number) => {
    const state = foldAt(p, 0);
    // smoothing: both palms stroke from the middle outwards, then wait clear of the paper
    const stroke = reach(phase(p, 0.035, 0.11));
    onPaper(WIDE * (0.16 + 0.22 * stroke), -0.08 + 0.16 * stroke, state, palm[0], 0.025);
    onPaper(-WIDE * (0.16 + 0.22 * stroke), -0.02 + 0.14 * stroke, state, palm[1], 0.025);
    const aside = reach(phase(p, 0.11, 0.13));
    for (const i of [0, 1]) {
      palm[i].lerp(beside(i ? -0.26 : 0.27, -0.14, step), aside);
      palm[i].y += Math.sin(aside * Math.PI) * 0.05;
    }
    const move = (side: number, to: Vector3, k: number) => {
      if (k <= 0) return;
      palm[side].lerp(to, k);
      palm[side].y += Math.sin(Math.min(1, k) * Math.PI) * 0.06;
    };
    const win = (a: number, b: number) => reach(phase(p, a - 0.02, a)) - reach(phase(p, b, b + 0.02));
    // a hand takes the edge of the flap it folds, from outside and above
    move(0, onPaper(WIDE * 0.53, LONG * 0.4, state, step, 0.03, false), win(0.13, 0.17));
    move(1, onPaper(-WIDE * 0.53, LONG * 0.4, state, step, 0.03, false), win(0.18, 0.22));
    move(1, onPaper(-WIDE * 0.53, -0.13, state, step, 0.035), win(0.245, 0.31));
    move(0, grab, reach(phase(p, 0.315, PICK)));
  };

  // The plane in his hand: how it is turned, and where the pinch goes.
  const lying = new Quaternion();
  const planeTurn = (p: number, out: Quaternion) => {
    lying.copy(flat).multiply(lay(foldAt(p, 0).half, rolled));
    return out.slerpQuaternions(lying, flat, reach(phase(p, PICK, 0.37)))
      .slerp(shownTurn, reach(phase(p, 0.36, 0.41)))
      .slerp(aimedTurn, reach(phase(p, 0.495, 0.545)));
  };
  // Lift, aim, cock beside the ear, forward, and through.
  const pinch = new Vector3();
  const shown = from(1.0, 0.36, -0.2, 1.3);
  const aimed = from(THROWING, 0.3, -0.31, 1.44);
  const cocked = from(THROWING, 0.02, -0.34, 1.49);
  const letGo = HOLD.clone().applyQuaternion(aimedTurn).add(release);
  const through = from(THROWING, 0.33, -0.12, 1.08);
  const pinchAt = (p: number, out: Vector3) => {
    if (p < 0.53) out.lerpVectors(grab, shown, reach(phase(p, PICK, 0.4))).lerp(aimed, reach(phase(p, 0.495, 0.53)));
    else if (p < 0.583) out.lerpVectors(aimed, cocked, reach(phase(p, 0.53, 0.575)));
    else if (p < RELEASE) {
      const k = phase(p, 0.583, RELEASE);
      out.lerpVectors(cocked, letGo, k * k);
      out.y += Math.sin(k * Math.PI) * 0.05;
    } else out.lerpVectors(letGo, through, 1 - (1 - phase(p, RELEASE, 0.625)) ** 2);
    return out;
  };
  const turn = new Quaternion();
  const held = new Vector3();
  const handTurn = new Quaternion();

  const heading = (p: number) => FACING + (THROWING - FACING) * (reach(phase(p, 0.49, 0.545)) - reach(phase(p, 0.82, 0.88)))
    - (FACING - 0.1) * reach(phase(p, 0.82, 0.88));

  return {
    foldAt,
    planeTurn,
    direct({ p }: Frame, out: Direction) {
      out.at.copy(FEET);
      out.heading = heading(p);
      work(Math.min(p, PICK));
      const smoothing = reach(phase(p, 0.0, 0.02));
      if (p < PICK) {
        const curl = p > 0.13 ? 0.35 : 0;
        for (const i of [0, 1] as const) out.hands[i] = hands[i](out.at, out.heading, palm[i], down[i], 0.75 + 0.25 * smoothing, curl);
      } else {
        const k = 1 - reach(phase(p, 0.7, 0.8));
        planeTurn(Math.min(p, RELEASE), turn).multiply(HELD);
        pinchAt(p, pinch).add(held.copy(PINCH).applyQuaternion(turn));
        // from resting on the tail to pinching the keel
        const taken = reach(phase(p, PICK, 0.37));
        held.lerpVectors(palm[0], pinch, taken);
        // and once it has left him the wrist follows through, palm down
        handTurn.slerpQuaternions(down[0], turn, taken).slerp(down[0], reach(phase(p, RELEASE + 0.004, 0.64)));
        out.hands[0] = hands[0](out.at, out.heading, held, handTurn, k, (0.35 + 0.65 * taken) * (1 - reach(phase(p, RELEASE + 0.004, RELEASE + 0.02))));
        // the free hand points the way while he winds up
        const point = reach(phase(p, 0.53, 0.57)) - reach(phase(p, 0.585, 0.62));
        const left = reach(phase(p, PICK, 0.37));
        if (point > 0) out.hands[1] = hands[1](out.at, out.heading, from(THROWING, 0.42, 0.24, 1.35), down[1], point);
        else if (left < 1) out.hands[1] = hands[1](out.at, out.heading, palm[1], down[1], 1 - left);
      }
      const bent = 1 - reach(phase(p, PICK - 0.01, 0.4));
      out.lean = 0.3 * bent - 0.2 * (reach(phase(p, 0.53, 0.578)) - reach(phase(p, 0.583, 0.6)))
        + 0.3 * (reach(phase(p, 0.585, 0.615)) - reach(phase(p, 0.65, 0.73)));
      if (p < PICK) out.look.copy(centre).lerp(palm[p > 0.16 && p < 0.33 ? 1 : 0], 0.5);
      else if (p < 0.49) out.look.copy(shown);
      else if (p < RELEASE) out.look.copy(FEET).addScaledVector(aim, 4).setY(1.9);
      else if (p < 0.83) flight.at(p, out.look);
      else out.look.set(-0.2, 1.5, 5);
      out.mood = p > 0.52 && p < 0.6 ? 'alert' : p > 0.84 ? 'glad' : 'calm';
      out.wave = p > 0.89;
      out.nod = p > 0.455 && p < 0.485;
    },
  };
}
