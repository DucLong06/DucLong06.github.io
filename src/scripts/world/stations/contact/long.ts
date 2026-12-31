/**
 * long.ts — what Long's hands do: smooth the sheet, ride each flap as it folds,
 * then lift the plane, wind up, throw and wave.
 */
import { Vector3, type Quaternion } from 'three';
import { phase, reach, ring, spring } from '../../motion';
import { createHand, palmTo } from '../projects/hand';
import type { Direction, Frame } from '../../types';
import { RELEASE, type createFlight } from './flight';
import { LONG, WIDE, type createLetter, type Folds } from './letter';

export const FEET = new Vector3(-0.9, 0, 0.45);
export const FACING = 0.72;                          // towards the table and the visitor
export const THROWING = 1.9;                         // side on, the throwing arm to the camera
export const TOP = 1.0;
export const UP = new Vector3(0, 1, 0);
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
}

export function createLong({ letter, flight, flat, centre, forward, across, aim, release }: Parts) {
  // ─── Hands ──────────────────────────────────────────────────────────────────
  const hands = [createHand(0), createHand(1)];
  const down = [0, 1].map((side) => palmTo(side as 0 | 1, [0, -1, 0], [forward.x + (side ? -0.25 : 0.25) * across.x, -0.15, forward.z + (side ? -0.25 : 0.25) * across.z]));
  const holding = palmTo(0, [0, 1, 0.15], [Math.sin(THROWING), 0.2, Math.cos(THROWING)]);
  const palm = [new Vector3(), new Vector3()];
  const folds: Folds = { corner: [0, 0], half: 0, wing: [0, 0], curl: 0, ripple: 0 };
  const hinge = (p: number, at: number, length: number) => {
    const k = reach(phase(p, at, at + length));
    // past flat, then pressed home
    return k + ring((p - at - length) * 12, 0.06, 2.5, 5);
  };
  const foldAt = (p: number, hover: number) => {
    folds.ripple = 0.022 * (1 - spring((p - 0.03) * 12, 1.4, 0.8));
    folds.corner[0] = hinge(p, 0.14, 0.04);
    folds.corner[1] = hinge(p, 0.19, 0.04);
    folds.half = reach(phase(p, 0.25, 0.3));
    folds.wing[0] = hinge(p, 0.325, 0.045);
    folds.wing[1] = hinge(p, 0.385, 0.045);
    folds.curl = hover * (1 - phase(p, 0.1, 0.14));
    return folds;
  };
  /** A palm resting on the point (x, y) of the sheet, in station space. `lift` keeps it on top. */
  const onPaper = (x: number, y: number, state: Folds, out: Vector3, lift: number, wing = true) => {
    letter.point(x, y, state, out, wing).applyQuaternion(flat).add(centre);
    out.y += lift;
    return out;
  };
  const rest = [new Vector3(), new Vector3()];
  const step = new Vector3();

  /** Where each palm is while the letter is on the table; returns how curled the fingers are. */
  const work = (p: number): number => {
    const state = foldAt(p, 0);
    // smoothing: both palms stroke from the middle outwards
    const stroke = reach(phase(p, 0.035, 0.11));
    onPaper(WIDE * (0.16 + 0.22 * stroke), -0.08 + 0.16 * stroke, state, rest[0], 0.018);
    onPaper(-WIDE * (0.16 + 0.22 * stroke), -0.02 + 0.14 * stroke, state, rest[1], 0.018);
    palm[0].copy(rest[0]);
    palm[1].copy(rest[1]);
    const move = (side: number, x: number, y: number, k: number, wing = true) => {
      if (k <= 0) return;
      onPaper(x, y, state, step, 0.022, wing);
      palm[side].lerp(step, k);
      palm[side].y += Math.sin(Math.min(1, k) * Math.PI) * 0.05;
    };
    const win = (a: number, b: number) => reach(phase(p, a - 0.02, a)) - reach(phase(p, b, b + 0.02));
    // each hand rides the edge of the flap it folds; the other holds the paper down
    move(0, WIDE * 0.47, LONG * 0.47, win(0.14, 0.182), false);
    move(1, -WIDE * 0.47, LONG * 0.47, win(0.19, 0.232), false);
    move(0, WIDE * 0.46, -0.04, win(0.25, 0.3));
    move(1, -WIDE * 0.46, -0.04, win(0.25, 0.3));
    move(0, WIDE * 0.48, -0.12, win(0.325, 0.372));
    move(1, -0.006, -0.1, win(0.325, 0.372), false);
    move(1, -WIDE * 0.48, -0.12, win(0.385, 0.432));
    move(0, 0.006, -0.1, win(0.385, 0.432), false);
    return p > 0.13 ? 0.35 : 0;
  };

  // The throwing hand: lift, aim, back behind the head, forward, and through.
  const planeSpot = new Vector3();
  const lifted = from(1.2, 0.34, -0.26, 1.4);
  const aimed = from(THROWING, 0.34, -0.27, 1.5);
  const cocked = from(THROWING, -0.17, -0.3, 1.66);
  const through = from(THROWING, 0.33, -0.08, 1.08);
  const throwHand = (p: number, out: Vector3) => {
    if (p < 0.52) out.lerpVectors(palm[0], lifted, reach(phase(p, 0.445, 0.5))).lerp(aimed, reach(phase(p, 0.5, 0.52)));
    else if (p < 0.583) out.lerpVectors(aimed, cocked, reach(phase(p, 0.525, 0.57)));
    else if (p < RELEASE) {
      const k = phase(p, 0.583, RELEASE);
      out.lerpVectors(cocked, release, k * k);
      out.y += Math.sin(k * Math.PI) * 0.08;
    } else out.lerpVectors(release, through, 1 - (1 - phase(p, RELEASE, 0.625)) ** 2);
    return out;
  };

  const heading = (p: number) => FACING + (THROWING - FACING) * (reach(phase(p, 0.47, 0.53)) - reach(phase(p, 0.82, 0.88)))
    - (FACING - 0.1) * reach(phase(p, 0.82, 0.88));

  return {
    foldAt,
    direct({ p, time }: Frame, out: Direction) {
      out.at.copy(FEET);
      out.heading = heading(p);
      const grip = work(Math.min(p, 0.445));
      const smoothing = reach(phase(p, 0.0, 0.02));
      if (p < 0.445) {
        for (const i of [0, 1] as const) out.hands[i] = hands[i](out.at, out.heading, palm[i], down[i], 0.75 + 0.25 * smoothing, grip);
      } else {
        const k = 1 - reach(phase(p, 0.7, 0.8));
        throwHand(p, planeSpot);
        out.hands[0] = hands[0](out.at, out.heading, planeSpot, holding.clone().slerp(down[0], 1 - reach(phase(p, 0.445, 0.49))), k, p < RELEASE ? 0.55 : 0);
        // the free hand points the way while he winds up
        const point = reach(phase(p, 0.51, 0.56)) - reach(phase(p, 0.58, 0.62));
        const left = reach(phase(p, 0.445, 0.47));
        if (point > 0) out.hands[1] = hands[1](out.at, out.heading, from(THROWING, 0.42, 0.24, 1.35), down[1], point);
        else if (left < 1) out.hands[1] = hands[1](out.at, out.heading, palm[1], down[1], 1 - left);
      }
      const bent = 1 - reach(phase(p, 0.43, 0.49));
      out.lean = 0.3 * bent - 0.2 * (reach(phase(p, 0.525, 0.575)) - reach(phase(p, 0.583, 0.6)))
        + 0.3 * (reach(phase(p, 0.585, 0.615)) - reach(phase(p, 0.65, 0.73)));
      if (p < 0.445) out.look.copy(centre).lerp(palm[p > 0.19 && p < 0.232 ? 1 : 0], 0.5);
      else if (p < RELEASE) out.look.copy(FEET).addScaledVector(aim, 4).setY(1.9);
      else if (p < 0.83) flight.at(p, time, out.look);
      else out.look.set(-0.2, 1.5, 5);
      out.mood = p > 0.52 && p < 0.6 ? 'alert' : p > 0.84 ? 'glad' : 'calm';
      out.wave = p > 0.89;
      out.nod = p > 0.43 && p < 0.46;
    },
  };
}
