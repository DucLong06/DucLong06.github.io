/** timeline.ts — what happens when, in story seconds of 15, shared by Long, the machine and the digits. */
import { phase, reach } from '../../motion';

export const SECONDS = 15;
const at = (p: number) => p * SECONDS;

export const LAY: [number, number] = [at(0.025), at(0.125)];
export const CRANK: [number, number] = [at(0.16), at(0.335)];
export const SCAN: [number, number] = [at(0.345), at(0.43)];
export const FIRST = at(0.44);
export const EVERY = 0.57;
export const PEEL = 0.35;
export const FLY = 0.8;
export const SLIDE = 0.3;
/** the first digit stops in front of Long, tilted, until he has set it upright */
export const HELD = 0.75;
export const EJECT: [number, number] = [at(0.86), at(0.97)];
export const GLINT = at(0.79);

export const TURNS = 3;
/** Angle the crank has turned: it gets going, runs, and stops. */
export function cranked(t: number): number {
  const u = phase(t, CRANK[0], CRANK[1]);
  const e = 0.18;
  const k = u < e ? (u * u) / (2 * e) : u > 1 - e ? 1 - e - (1 - u) ** 2 / (2 * e) : u - e / 2;
  return (k / (1 - e)) * TURNS * Math.PI * 2;
}

export const laid = (t: number): number => reach(phase(t, LAY[0], LAY[1]));
/** Metres the sheet has run down the bed. */
export const run = (t: number): number => -0.4 * (1 - cranked(t) / (TURNS * Math.PI * 2)) + 0.66 * reach(phase(t, EJECT[0], EJECT[1]));
