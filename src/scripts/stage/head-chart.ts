/**
 * head-chart.ts — where each part of the head lies in its picture,
 * public/head.webp. The skull and the hair share one chart, unrolled
 * round the head; the grin and the closed lids are second pictures of its front;
 * ears and eyes have places of their own. Pixels from the top left.
 */
import { CHIN_Y, CROWN_Y, section, turnAt } from './head-shape';

export const ATLAS = { width: 2048, height: 1024 };
export type Spot = [number, number];

/** The unrolled head: its middle column is the nose, chin at the bottom. */
const HEAD = { x: 640, y: 4, across: 279, tall: 1016 };
/** Copies of the front of the chart, moved by this much; `left` to `bottom` is what they cover. */
export const GRIN = { dx: 922, dy: -366, left: 1292, top: 4, right: 1832, bottom: 634 };
export const SHUT = { dx: 922, dy: 204, left: 1292, top: 644, right: 1832, bottom: 764 };
/** Outside every copy: these parts have no other look. */
export const NOWHERE: Spot = [-4096, -4096];

/** Finer in front, where he is looked at. */
const across = (turn: number) => 0.6 * turn + 0.4 * Math.tanh(turn);

// Rows are even along the skull's outline, or the crown would be a few smeared rows.
const STEPS = 200;
const rows = [0];
const heightAt = (i: number) => CHIN_Y + (CROWN_Y - CHIN_Y) * (0.5 - 0.5 * Math.cos((Math.PI * i) / STEPS));
for (let i = 1; i <= STEPS; i++) {
  rows.push(rows[i - 1] + Math.hypot(heightAt(i) - heightAt(i - 1), section(heightAt(i)).w - section(heightAt(i - 1)).w));
}

/** The chart at an angle round the head and a height. */
export function place(turn: number, y: number): Spot {
  const at = Math.acos(Math.min(1, Math.max(-1, 1 - (2 * (y - CHIN_Y)) / (CROWN_Y - CHIN_Y)))) / Math.PI * STEPS;
  const i = Math.min(STEPS - 1, Math.floor(at));
  const row = (rows[i] + (rows[i + 1] - rows[i]) * (at - i)) / rows[STEPS];
  return [HEAD.x + across(turn) * HEAD.across, HEAD.y + (1 - row) * HEAD.tall];
}

/** The same for a point of the face, for what lies on it. */
export const placeOnFace = (x: number, y: number): Spot => place(turnAt(x, y), y);

/** Discs: `out` from 0 to 1. */
export const earSpot = (side: number, back: boolean, turn: number, out: number): Spot => {
  const reach = back ? 70 : 78;
  const x = (side < 0 ? 1376 : 1700) + (back ? 152 : 0);
  return [x + Math.cos(turn) * reach * out, 942 - Math.sin(turn) * reach * out];
};
/** x and y in metres from the middle of the eye; `iris` for the iris without its surroundings. */
export const EYE_SCALE = 2600;
export const eyeSpot = (side: number, iris: boolean, x: number, y: number): Spot =>
  [1950 + x * EYE_SCALE, 60 + (side < 0 ? 0 : 1) * 110 + (iris ? 220 : 0) - y * EYE_SCALE];
