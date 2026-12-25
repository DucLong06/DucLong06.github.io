/**
 * csoc.ts — security operations: the operator drags a scan sheet over five belts
 * of requests. Attacks turn red and break on the guardrail; the rest reach the
 * two DGX Sparks. Five sweeps of three seconds make the loop.
 */
import { MathUtils, Scene, Vector3 } from 'three';
import { createActor, type Cue, type HandGoal } from '../../stage/actor';
import { createFigure } from '../../stage/figure';
import { addLighting } from '../../stage/lighting';
import { handRotation } from '../../stage/poses';
import { ramp } from '../kit';
import type { CreateScene, Input, View } from '../types';
import { COMPACT, WIDE } from './csoc-layout';
import { createSet } from './csoc-set';
import { createTraffic } from './csoc-traffic';

const SWEEP = 3;
const RIGHT = -0.02;
const LEFT = -0.52;
const POKE_SWEEPS = 2.4;     // two sweeps at double speed
const POKE_END = 3.3;        // then a nod
const HAND_SPEED = 14;
const WIDE_VIEW: View = { center: [0.68, 0.55, 0], width: 6.2, height: 3.05, yaw: 0.2, pitch: 0.42 };
const COMPACT_VIEW: View = { center: [0.12, 0.8, 0], width: 2.85, height: 3.55, yaw: 0.15, pitch: 0.42 };

/** Where the wrist, and with it the sheet, is at second `s` of a sweep. */
const sweepX = (s: number): number =>
  MathUtils.lerp(RIGHT, LEFT, ramp(s, 0.5, 1.4) - ramp(s, 1.4, 2.9));

export const create: CreateScene = ({ colors, compact, random }) => {
  const layout = compact ? COMPACT : WIDE;
  const scene = new Scene();
  const { glow, pool } = addLighting(scene, colors, compact ? 2 : 3.2);
  glow.position.set(-0.2, 1.1, 0.5);
  glow.distance = 2.4;
  pool.position.set(-0.1, 0, 0.2);
  const set = createSet(scene, colors, layout);
  const traffic = createTraffic(scene, colors, layout, compact, random, set);
  const actor = createActor(createFigure(), random);
  const { root } = actor.figure;
  root.position.set(-0.1, 0, -0.75);
  scene.add(root);

  const look = new Vector3();
  const hand: HandGoal = {
    at: new Vector3(RIGHT, 1.08, -0.45), turn: handRotation(-1, new Vector3(0, -1, 0), new Vector3(0, 0, 1)), speed: HAND_SPEED,
  };
  const cue: Cue = { look, hands: [hand, null], heading: 0, mood: 'calm' };
  let time = 0;
  let poked = POKE_END;
  let line = RIGHT;

  /** Sets the operator's cue for this moment and says whether the sheet is scanning or returning. */
  const direct = (dt: number, pointer: Vector3 | null): boolean => {
    const n = Math.floor(time / SWEEP) % 5;
    const s = time % SWEEP;
    const before = (time - dt) % SWEEP;
    const busy = poked < POKE_END;
    const fast = poked < POKE_SWEEPS;
    const p = fast ? 0.5 + ((poked * 2) % 2.4) : s;
    const x = busy && !fast ? RIGHT : sweepX(p);
    hand.at.set(x, 1.08, -0.45 - 0.1 * (x - RIGHT));
    const sweeping = p >= 0.5 && p < 1.4;
    const nodding = busy ? !fast : (n === 1 || n === 3) && s >= 1.6 && s < 2.5;
    if (busy ? poked >= POKE_SWEEPS && poked - dt < POKE_SWEEPS : (n === 1 || n === 3) && before < 1.6 && s >= 1.6) actor.nod();

    // The sweeps without a nod still get a smile our way while the sheet goes back.
    const smiling = !busy && (n === 0 || n === 2) && s >= 1.8 && s < 2.8;
    if (nodding || smiling) look.set(0.1, 1.5, 6);
    else if (sweeping) look.set(line, 0.8, 0.4);
    else if (p < 0.5) look.set(-0.9, 0.5, 0.5);
    else look.copy(pointer ?? look.set(1, 0.7, 0.5));
    cue.heading = sweeping || (busy && fast) ? -0.15 : 0;
    cue.mood = nodding || smiling ? 'glad' : (busy && fast) || (s >= 0.7 && s < 1.1) ? 'alert' : 'calm';
    return fast || sweeping || p < 0.5;
  };

  const update = (dt: number, { ray, pointer }: Input) => {
    time += dt;
    poked += dt;
    const scanning = direct(dt, pointer);
    actor.update(dt, cue);
    line = MathUtils.damp(line, hand.at.x, HAND_SPEED, dt);
    set.sheet.place(line, scanning, dt);
    traffic.update(dt, line, ray);
    set.panes.forEach((pane) => pane.update(dt));
    set.sparks.forEach((spark) => spark.update(dt));
  };

  // The hand starts on the sheet, not on its way up from the hip.
  look.set(-0.9, 0.5, 0.5);
  for (let i = 0; i < 20; i++) actor.update(0.1, cue);
  set.sheet.place(line, true, 0);
  traffic.update(0, line, null);
  set.panes.forEach((pane) => pane.update(0));
  set.sparks.forEach((spark) => spark.update(0));

  return {
    scene, still: 4.05,
    wide: compact ? COMPACT_VIEW : WIDE_VIEW,
    tall: compact ? COMPACT_VIEW : WIDE_VIEW,
    update,
    poke() {
      poked = 0;
      traffic.poison(line);
    },
  };
};
