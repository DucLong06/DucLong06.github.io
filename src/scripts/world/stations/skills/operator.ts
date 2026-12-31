/**
 * operator.ts — Long starting the machines: a column at a time. He cranks, slaps the
 * button or pulls the lever for the front machine, points up at those above it, and
 * walks to the end to watch them run.
 */
import { Quaternion, Vector3 } from 'three';
import type { HandGoal } from '../../../stage/actor';
import { handRotation } from '../../../stage/poses';
import { phase, reach, route, turnTo } from '../../motion';
import type { Direction, Frame } from '../../types';
import { CRANK, SECONDS, type Layout } from './layout';

const REST = -0.17;
const DOWN = 0.55;

/** The crank's angle at story progress p. */
export const cranked = (p: number): number => reach(phase(p, CRANK.from, CRANK.to)) * CRANK.turns * Math.PI * 2;
export const leverAt = (p: number, pull: number | null): number =>
  (pull === null ? REST : REST + (DOWN - REST) * reach(phase(p, pull - 0.012, pull + 0.03)));

export function createOperator(layout: Layout, enter: [number, number], exit: [number, number], grip: (angle: number, out: Vector3) => Vector3) {
  const { crank, button, lever, machines, starts, press, pull } = layout;
  const at = (p: number, x: number, z: number, heading?: number) => ({ t: p * SECONDS, x, z, heading });
  // He stands beside each device, facing us: only his left hand goes to it.
  const atCrank = [crank.x - 0.3, crank.z - 0.02] as const;
  const atButton = [button.x - 0.37, button.z - 0.02] as const;
  const atLever = [lever.x - 0.32, lever.z - 0.02] as const;
  // Between devices he steps out to the front, clear of posts and plinths.
  const front = 1.58;
  const walk = route([
    at(0, ...enter, 0.5), at(0.012, ...enter, 0.5), at(0.068, ...atCrank, 0.25),
    ...(pull === null ? [
      at(0.385, ...atCrank, 0.25), at(0.405, atCrank[0] + 0.15, front), at(0.43, atButton[0] - 0.1, front), at(0.45, ...atButton, 0.15),
      at(0.79, ...atButton, 0.15), at(0.82, atButton[0] + 0.2, front),
    ] : [
      at(0.285, ...atCrank, 0.25), at(0.3, atCrank[0] + 0.2, front), at(0.33, atButton[0] - 0.2, front), at(0.345, ...atButton, 0.15),
      at(0.525, ...atButton, 0.15), at(0.54, atButton[0] + 0.2, front), at(0.565, atLever[0] - 0.2, front), at(0.58, ...atLever, 0.1),
      at(0.775, ...atLever, 0.1), at(0.8, atLever[0] + 0.2, front),
    ]),
    at(0.9, ...exit, -0.35), at(1, ...exit, -0.35),
  ]);
  const up = machines.map((_, i) => i).filter((i) => machines[i].z < 0.5);
  const down = new Vector3(0, -1, 0);
  const hand: HandGoal = { at: new Vector3(), speed: Infinity, grip: 1 };
  const turns = {
    crank: handRotation(1, new Vector3(0, 0, -1), new Vector3(0.8, 0.5, -0.2)),
    press: handRotation(1, down, new Vector3(0.1, -0.1, 1)),
    lever: handRotation(1, down, new Vector3(0.1, -0.2, 0.95)),
  };
  const point: HandGoal = { at: new Vector3(), turn: new Quaternion(), speed: Infinity, grip: 0 };
  const way = new Vector3();
  const palm = new Vector3();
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
    out.mood = p < starts[0] ? 'calm' : 'glad';

    for (const i of up) {
      const k = between(starts[i] - 0.01, starts[i] + 0.02, 0.028);
      if (k <= 0) continue;
      const { x, y, z } = machines[i];
      out.heading = turnTo(out.heading, 0.7, k);
      out.look.set(x, y + 0.5, z);
      // The arm goes straight from the shoulder towards the machine.
      const shoulder = rest.set(out.at.x + Math.cos(out.heading) * 0.17, 1.33, out.at.z - Math.sin(out.heading) * 0.17);
      way.set(x, y + 0.5, z).sub(shoulder).normalize();
      point.at.copy(shoulder).addScaledVector(way, 0.44);
      hand.at.set(out.at.x + Math.cos(out.heading) * 0.24, 0.95, out.at.z - Math.sin(out.heading) * 0.24);
      point.at.lerpVectors(hand.at, point.at, k);
      palm.set(0, -1, 0).addScaledVector(way, way.y).normalize();
      point.turn!.copy(handRotation(1, palm, way));
      out.hands[1] = point;
      return;
    }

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
      out.look.set(machines[0].x, machines[0].y + 0.5, machines[0].z);
    } else if (p > 0.84) {
      out.look.set(0, 1.5, p > 0.88 ? 6 : -0.9);
      out.nod = p > 0.91 && p < 0.95;
      out.wave = p > 0.93 && p < 0.985;
    } else if (pull !== null && p > pull - 0.04) {
      const k = between(pull - 0.012, pull + 0.045, 0.02);
      if (k > 0) {
        hold(out, grip(leverAt(p, pull), look), k);
        hand.at.y += 0.045 * k;
        hand.turn = turns.lever;
        hand.grip = k;
        out.lean = 0.1 * k;
        out.crouch = 0.1 * reach(phase(p, pull, pull + 0.03)) * k;
      }
      out.look.set(machines[2].x, machines[2].y + 0.5, machines[2].z);
    } else {
      const k = between(press, press + 0.012, 0.022);
      if (k > 0) {
        const lift = 0.14 * (reach(phase(p, press - 0.022, press - 0.01)) - phase(p, press - 0.01, press) ** 2);
        const sunk = 0.022 * reach(phase(p, press - 0.001, press + 0.004));
        hold(out, look.set(button.x, button.y + 0.05 + lift - sunk, button.z - 0.05), k);
        hand.turn = turns.press;
        hand.grip = 0;
        out.lean = 0.14 * k;
      }
      out.look.set(machines[1].x, machines[1].y + 0.5, machines[1].z);
    }
  };
}
