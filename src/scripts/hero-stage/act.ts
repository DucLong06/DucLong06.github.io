/**
 * act.ts — the operator's part in the hero: walks in, waves, rests a hand on
 * the gate, and throws a palm out when an attack comes.
 */
import { MathUtils, Vector3 } from 'three';
import { createActor, type Cue, type HandGoal } from '../stage/actor';
import type { Figure } from '../stage/figure';
import { handRotation } from '../stage/poses';
import { GATE_HEIGHT } from './gate';

const { clamp, damp } = MathUtils;
export const SPOT = new Vector3(0.37, 0, -0.32);   // where the operator stands; the gate is at the origin
const START_Z = -4.6;
const PACE = 1.5;                                  // metres per second
const STRIDE = 0.25;
const TURN = -0.3;                                 // a quarter towards the incoming stream

const REST: HandGoal = { at: new Vector3(-0.055, GATE_HEIGHT + 0.027, -0.13), turn: handRotation(-1, new Vector3(0, -1, 0), new Vector3(-0.35, 0, 1)), speed: 5 };
const STOP: HandGoal = { at: new Vector3(-0.1, 1.17, -0.02), turn: handRotation(-1, new Vector3(-0.85, 0, 0.5), new Vector3(0, 1, 0)), speed: 15 };

export function createAct(figure: Figure) {
  const actor = createActor(figure);
  const { root } = figure;
  root.position.set(SPOT.x, 0, START_Z);
  let step = 0;
  let walking = 1;
  let greeted = false;
  const cue: Cue = { look: new Vector3() };

  return {
    get arrived() { return greeted; },
    wave() { actor.wave(); },
    blocked(attack: boolean) { actor.nod(attack ? 1 : 0); actor.jolt(attack ? 3 : 0.4); },
    /** `look` is a world point; `alert` is true while an attack is on its way. */
    update(dt: number, look: Vector3, alert: boolean) {
      const ahead = SPOT.z - root.position.z;
      walking = ahead > 0.02 ? damp(walking, clamp(ahead * 2.2, 0.25, 1), 8, dt) : damp(walking, 0, 7, dt);
      root.position.z = Math.min(SPOT.z, root.position.z + PACE * walking * dt * (ahead > 0 ? 1 : 0));
      step += ((PACE * walking) / STRIDE) * dt;
      if (!greeted && ahead < 0.05) { greeted = true; actor.wave(2.6); actor.jolt(0.5); }

      cue.look = look;
      cue.walk = walking;
      cue.step = step;
      cue.heading = TURN * (1 - walking);
      cue.mood = alert ? 'alert' : 'calm';
      cue.hands = [alert ? STOP : REST, null];
      actor.update(dt, cue);
    },
  };
}
