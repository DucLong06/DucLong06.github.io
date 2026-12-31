/** long.ts — Long at the outbreak: he walks to the cart, pushes it, points the way and lifts a fist. */
import { Vector3 } from 'three';
import { handRotation } from '../../../stage/poses';
import type { HandGoal } from '../../../stage/actor';
import { phase, reach, ring, route } from '../../motion';
import type { Direction, Frame } from '../../types';
import { rolled, PUSH, RELEASE } from './cart';
import { SECONDS, type Layout } from './graph';
import { BURST } from './plan';

const at = (p: number) => p * SECONDS;
const PALM = new Vector3(0, -1, 0);
const AHEAD = new Vector3(1, -0.15, 0).normalize();

export function createLong(area: Layout, compact: boolean) {
  const stand = area.bar - 0.39;
  const enter = compact ? [-2, 1.2] : [-3.3, 1.2];
  const exit = compact ? [-1.6, 2.3] : [-2.6, 2.7];
  const run = rolled(RELEASE);
  // Where he watches from: in front of the net, clear of the panel (and inside the phone's frame).
  const watch = compact ? [-0.65, 2.45] : [-1.55, 2.55];
  const corner = Math.atan2(1.2 - watch[0], -0.4 - watch[1]);
  const walk = route([
    { t: 0, x: enter[0], z: enter[1], heading: Math.PI / 2 },
    { t: at(0.095), x: stand, z: 1.2, heading: Math.PI / 2 },
    { t: PUSH, x: stand, z: 1.2, heading: Math.PI / 2 },
    { t: RELEASE, x: stand + run, z: 1.2, heading: Math.PI / 2 },
    { t: at(0.2), x: stand + run, z: 1.2, heading: Math.PI / 2 },
    { t: at(0.25), x: watch[0], z: watch[1], heading: corner },
    { t: at(0.885), x: watch[0], z: watch[1], heading: corner },
    { t: at(0.93), x: exit[0], z: exit[1], heading: corner },
    { t: SECONDS, x: exit[0], z: exit[1], heading: corner },
  ]);
  const hands: HandGoal[] = [0, 1].map((i) => ({ at: new Vector3(), turn: handRotation(i ? 1 : -1, PALM, AHEAD), speed: Infinity, grip: 1 }));
  const free: HandGoal = { at: new Vector3(), speed: 9 };
  const shoulder = new Vector3();
  const aim = new Vector3();

  return (frame: Frame, out: Direction, target: Vector3) => {
    const { t } = frame;
    walk(t, out);
    const on = reach(phase(t, at(0.095), at(0.115))) - reach(phase(t, RELEASE, at(0.19)));
    out.look.copy(target);
    out.mood = t < at(0.7) ? 'alert' : 'glad';
    if (t > at(0.095) && t < at(0.2)) {
      // Both palms on the bar; small steps keep the arms in play.
      out.walk = Math.min(out.walk, 0.34);
      out.lean = 0.36 * on;
      out.mood = 'calm';
      for (let i = 0; i < 2; i++) {
        const goal = hands[i];
        goal.at.set(area.bar + rolled(Math.min(t, RELEASE)), 1.11 + 0.035, 1.2 + (i ? -0.15 : 0.15));
        goal.at.addScaledVector(PALM, -0.02).addScaledVector(AHEAD, -0.075);
        goal.at.y += (1 - on) * 0.08;
        goal.at.x -= (1 - on) * 0.12;
        out.hands[i] = goal;
      }
      return;
    }
    // From the corner: an arm out at whatever is being cracked, then the fist.
    const side = out.heading;
    shoulder.set(out.at.x - Math.cos(side) * 0.17, 1.34, out.at.z + Math.sin(side) * 0.17);
    const point = reach(phase(t, at(0.31), at(0.35))) - reach(phase(t, at(0.66), at(0.7)));
    const fist = reach(phase(t, BURST - 0.1, BURST + 0.25)) - reach(phase(t, at(0.86), at(0.9)));
    if (point > 0.01 || fist > 0.01) {
      aim.subVectors(target, shoulder).normalize();
      free.at.copy(shoulder).addScaledVector(aim, 0.44 * point);
      free.at.y -= 0.4 * (1 - point);
      free.grip = 0.4;
      if (fist > 0.01) {
        const pump = ring(t - BURST - 0.25, 0.07, 2.2, 1.5);
        free.at.set(shoulder.x - Math.cos(side) * 0.13, 1.34 - 0.4 * (1 - fist) + 0.32 * fist + pump, shoulder.z + Math.sin(side) * 0.13);
        free.grip = 1;
      }
      out.hands[0] = free;
    }
    // At the end he turns to us.
    if (t > at(0.88)) out.look.set(out.at.x + 1, 1.5, 6);
    out.wave = false;
    out.nod = t > at(0.93) && t < at(0.97);
  };
}
