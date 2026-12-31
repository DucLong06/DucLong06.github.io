/**
 * operator.ts — Long starting the machines: he cranks the gears, slaps the start
 * button, pulls the lever for the rest and walks to the end to watch them run.
 */
import { Vector3 } from 'three';
import type { HandGoal } from '../../../stage/actor';
import { handRotation } from '../../../stage/poses';
import { phase, reach, route } from '../../motion';
import type { Direction, Frame } from '../../types';
import { CRANK, PRESS, PULL, SECONDS, STARTS, type Layout } from './layout';

const REST = -0.17;
const DOWN = 0.61;

/** The crank's angle at story progress p. */
export const cranked = (p: number): number => reach(phase(p, CRANK.from, CRANK.to)) * CRANK.turns * Math.PI * 2;
export const leverAt = (p: number): number => REST + (DOWN - REST) * reach(phase(p, PULL - 0.012, PULL + 0.03));

export function createOperator(layout: Layout, enter: [number, number], exit: [number, number], grip: (angle: number, out: Vector3) => Vector3) {
  const { crank, button, lever } = layout;
  const at = (p: number, x: number, z: number, heading?: number) => ({ t: p * SECONDS, x, z, heading });
  const atCrank = [crank.x - 0.3, crank.z - 0.02] as const;
  // He stands behind the button and the lever, facing us, so both contacts are in view.
  const atButton = [button.x - 0.1, button.z - 0.26] as const;
  const atLever = [lever.x, lever.z - 0.27] as const;
  const walk = route([
    at(0, ...enter, 0.5), at(0.012, ...enter, 0.5), at(0.068, ...atCrank, 0.25), at(0.2, ...atCrank, 0.25),
    // Round the front of the crank, not through it.
    at(0.22, atCrank[0] + 0.15, 1.52), at(0.243, crank.x + 0.4, 1.45), at(0.272, ...atButton, 0.15), at(0.34, ...atButton, 0.15),
    at(0.41, ...atLever, 0.1), at(0.56, ...atLever, 0.1),
    at(0.7, lever.x + 0.5, 1.05), at(0.78, lever.x + 0.6, 1.4), at(0.9, ...exit, -0.35), at(1, ...exit, -0.35),
  ]);
  const down = new Vector3(0, -1, 0);
  const hand: HandGoal = { at: new Vector3(), speed: Infinity, grip: 1 };
  const turns = {
    crank: handRotation(1, new Vector3(0, 0, -1), new Vector3(0.8, 0.5, -0.2)),
    press: handRotation(1, down, new Vector3(0.1, -0.1, 1)),
    lever: handRotation(1, down, new Vector3(0.1, -0.2, 0.95)),
  };
  const rest = new Vector3();
  const look = new Vector3();

  /** Left hand to `target`; `k` 0..1 takes it there from beside him. */
  const hold = (out: Direction, target: Vector3, k: number) => {
    const side = out.heading;
    rest.set(out.at.x + Math.cos(side) * 0.24, 0.95, out.at.z - Math.sin(side) * 0.24);
    hand.at.lerpVectors(rest, target, k);
    out.hands[1] = hand;
  };

  return ({ p, t }: Frame, out: Direction) => {
    walk(t, out);
    const between = (from: number, to: number, ramp = 0.014) => reach(phase(p, from - ramp, from)) * (1 - reach(phase(p, to, to + ramp)));
    if (p < 0.2) {
      const k = between(CRANK.from, CRANK.to);
      if (k > 0) {
        const angle = -cranked(p);
        hold(out, look.set(crank.x + Math.cos(angle) * CRANK.radius - 0.03, crank.y + Math.sin(angle) * CRANK.radius + 0.02, crank.z + 0.07), k);
        hand.turn = turns.crank;
        hand.grip = k;
        out.lean = 0.14 * k;
        out.crouch = 0.08 * k;
      }
      out.look.set(layout.machines[0].x, layout.machines[0].y + 0.5, layout.machines[0].z);
    } else if (p < 0.34) {
      const k = between(PRESS, PRESS + 0.012, 0.022);
      if (k > 0) {
        const lift = 0.14 * (reach(phase(p, PRESS - 0.022, PRESS - 0.01)) - phase(p, PRESS - 0.01, PRESS) ** 2);
        const sunk = 0.022 * reach(phase(p, PRESS - 0.001, PRESS + 0.004));
        hold(out, look.set(button.x, button.y + 0.05 + lift - sunk, button.z - 0.05), k);
        hand.turn = turns.press;
        hand.grip = 0;
        out.lean = 0.14 * k;
      }
      out.look.set(layout.machines[1].x, layout.machines[1].y + 0.5, layout.machines[1].z);
    } else if (p < 0.56) {
      const k = between(PULL - 0.012, PULL + 0.045, 0.02);
      if (k > 0) {
        hold(out, grip(leverAt(p), look), k);
        hand.at.y += 0.045 * k;
        hand.turn = turns.lever;
        hand.grip = k;
        out.lean = 0.1 * k;
        out.crouch = 0.1 * reach(phase(p, PULL, PULL + 0.03)) * k;
      }
      out.look.set(lever.x + 0.3, p > PULL ? 2 : 1.1, p > PULL ? -0.9 : lever.z);
      out.mood = p > PULL + 0.03 ? 'glad' : 'calm';
    } else {
      // He follows the start along the back row, then turns to us.
      const i = p < STARTS[4] ? 3 : p < STARTS[5] ? 4 : 5;
      out.look.set(layout.machines[i].x, layout.machines[i].y + 0.4, layout.machines[i].z);
      out.mood = 'glad';
      if (p > 0.88) out.look.set(1.2, 1.5, 6);
      out.nod = p > 0.91 && p < 0.95;
      out.wave = p > 0.93 && p < 0.985;
    }
  };
}
