/** review-timeline.ts — when the bot reaches each line, and which lines are bad. */
import { MathUtils } from 'three';

export const LINES = 16;
const STEP_TIME = 0.12;
const { clamp, smoothstep } = MathUtils;

export interface Catch { line: number; at: number; speed: number }

export interface Script {
  arrive: number[];
  bad: Catch[];
  /** how much later than usual the approval comes */
  delay: number;
}

const times = (at: (line: number) => number): number[] => Array.from({ length: LINES }, (_, line) => at(line));

/** One bug on line 7. */
export const SINGLE: Script = {
  arrive: times((k) => (k <= 7 ? 1.175 + 0.375 * k : 5.5 + 0.2 * (k - 7))),
  bad: [{ line: 7, at: 3.8, speed: 1 }],
  delay: 0,
};

/** After a poke: a second bug on line 4, dealt with at double speed. */
export const DOUBLE: Script = {
  arrive: times((k) => (k <= 4 ? 1.175 + 0.375 * k : k <= 7 ? 3.525 + 0.375 * (k - 4) : 6.35 + 0.2 * (k - 7))),
  bad: [{ line: 4, at: 2.675, speed: 2 }, { line: 7, at: 4.65, speed: 1 }],
  delay: 0.85,
};

/** The line the beam is on, fractional while it steps down. */
export function beamLine({ arrive }: Script, t: number): number {
  let line = 0;
  for (let k = 1; k < LINES; k++) line += 1 - (1 - clamp((t - arrive[k]) / STEP_TIME, 0, 1)) ** 3;
  return line;
}

/** 0..1 as the fix for a bad line opens. */
export const fixed = ({ at, speed }: Catch, t: number): number => smoothstep((t - at) * speed, 0.9, 1.7);

/** How many rows `line` has moved down to make room for the fixes above it. */
export function pushed({ bad }: Script, t: number, line: number): number {
  return bad.reduce((rows, found) => rows + 0.5 * fixed(found, t) * clamp(line - found.line, 0, 1), 0);
}
