/**
 * head-hair.ts — short black hair: a thick shell of swept locks over the top of
 * the skull, and the fade, which is paint on the skin so it has no edge.
 */
import { MathUtils } from 'three';
import { around, bell, CROWN_Y, type Point } from './head-shape';
import type { Builder } from './mesh-builder';

const { clamp, lerp, smootherstep, smoothstep } = MathUtils;

/** angle from the nose, height */
const HAIRLINE = [[0, 0.1285], [0.19, 0.1322], [0.45, 0.1308], [0.72, 0.1232], [0.96, 0.1148], [1.03, 0.11], [1.3, 0.1], [2, 0.092], [Math.PI, 0.088]];

/** height, angle of the fade's front border */
const TEMPLE = [[0, 1.6], [0.03, 1.4], [0.045, 1.2], [0.061, 1.05], [0.085, 1], [0.13, 1.02]];

/** Straight lines through [at, value] pairs. */
function along(points: number[][], at: number): number {
  let i = 1;
  while (i < points.length - 1 && points[i][0] < at) i++;
  const [from, low] = points[i - 1];
  const [to, high] = points[i];
  return lerp(low, high, clamp((at - from) / (to - from), 0, 1));
}

const corners = (a: number) => along(HAIRLINE, a);

/** Where the shell starts. */
export function hairline(angle: number): number {
  const a = Math.abs(angle);
  return (corners(Math.abs(a - 0.05)) + 2 * corners(a) + corners(a + 0.05)) / 4;
}

/** 0 = plain skin, 1 = as black as the hair. */
export function fade(angle: number, y: number): number {
  const a = Math.abs(angle);
  // Over the forehead black starts only under the shell.
  const line = hairline(a);
  const top = smoothstep(y, line + 0.002, line + 0.01);
  // At the side a thin grey-brown over the skin, near black only right under the shell; behind, one long ramp.
  const temple = 0.12 * smoothstep(y, -0.012, 0.045) + 0.44 * smoothstep(y, 0.036, 0.094) + 0.44 * smoothstep(y, line - 0.026, line);
  const side = lerp(temple, smoothstep(y, -0.06, 0.09), smoothstep(a, 1.5, 2.8));
  // Crisp by the forehead, washed out down the sideburn.
  const soft = lerp(0.16, 0.05, smoothstep(y, 0.03, 0.07));
  const inside = smoothstep(a - along(TEMPLE, y), -soft, soft);
  return Math.max(top, side * inside);
}

/**
 * The locks, each a blade of its own lying on the shell, or its edge would be no
 * sharper than the shell's grid. Tip, bend and end as angle and share of the way
 * from hairline to crown; half width in metres; height; which side stands proud
 * (-1 is the lower one).
 */
const LOCKS: [number[], number, number, number][] = [
  [[-0.86, 0.03, -0.76, 0.12, -0.36, 0.1], 0.0085, 0.006, 1],
  [[-0.79, 0.31, -0.74, 0.66, 0, 0.78], 0.013, 0.0045, 1],
  [[-0.68, 0.25, -0.35, 0.2, 0.2, 0.22], 0.0165, 0.0095, -1],
  [[0.22, 0.5, 0.62, 0.53, 0.9, 0.12], 0.0165, 0.0095, -1],
];

/** `tone` paints hair of a shade over the skin at (angle, y), `over` from 0 (the skin's own paint) to 1. */
export function addHair(builder: Builder, tone: (angle: number, y: number, shade: number, over: number) => [number, number, number]): void {
  /** The shell at an angle and a share of the way up: the point, the way it grows, and how far it has risen. */
  const shell = (angle: number, v: number): { point: Point; grow: Point; lift: number } => {
    const a = Math.abs(angle);
    const y = lerp(hairline(a), CROWN_Y, v);
    const [x, h, z] = around(angle, y);
    const east = around(angle + 0.004, y);
    const low = around(angle, y - 0.0008);
    const e = [east[0] - x, east[1] - h, east[2] - z];
    const n = [x - low[0], h - low[1], z - low[2]];
    let normal = [e[1] * n[2] - e[2] * n[1], e[2] * n[0] - e[0] * n[2], e[0] * n[1] - e[1] * n[0]];
    const length = Math.hypot(...normal);
    normal = length > 1e-9 ? normal.map((part) => part / length) : [0, 1, 0];
    // Towards the pole the shell grows straight up, or the last ring makes a point.
    const top = smoothstep(y, 0.15, CROWN_Y);
    const grow: Point = [normal[0] * (1 - top), lerp(normal[1], 1, top), normal[2] * (1 - top)];
    const unit = Math.hypot(...grow);
    // Close at the sides and behind, or the head is a box; fuller at the upper left.
    const full = 0.0115 - 0.006 * smoothstep(a, 0.6, 1.4) * (1 - smoothstep(v, 0.6, 1)) + 0.0095 * smoothstep(v, 0.1, 0.95)
      + 0.006 * bell(a, 0.9, v - 0.6, 0.28) + 0.0055 * bell(angle + 0.9, 0.55, v - 0.4, 0.35);
    // A quarter round over the forehead, a wedge that leaves the fade at its own slope elsewhere.
    const front = Math.sqrt(1 - (1 - Math.min(1, v / 0.13)) ** 2);
    const lift = lerp(smootherstep(v, 0, 0.55), front, 1 - smoothstep(a, 0.98, 1.25));
    // Barely under the skin at the edge: where the two cross, their normals must still agree or gloss draws a line.
    const thick = lerp(-0.0001, full, lift) / unit;
    return { point: [x + grow[0] * thick, h + grow[1] * thick, z + grow[2] * thick], grow: [grow[0] / unit, grow[1] / unit, grow[2] / unit], lift };
  };

  // The grid asks for a point and then its paint, which reuses what the point worked out.
  let paint: [number, number, number, number] = [0, 0, 1, 1];
  builder.grid(144, 40, (u, row) => {
    // Rows packed at the edge and at the crown, or the top is flat.
    const angle = (u * 2 - 1) * Math.PI;
    const a = Math.abs(angle);
    const v = 1 - (1 - row ** 1.5) ** 1.7;
    const { point, lift } = shell(angle, v);
    // Out of the fade the shell starts as the very paint under it.
    paint = [angle, lerp(hairline(a), CROWN_Y, v), 1, Math.max(smoothstep(lift, 0, 1), 1 - smoothstep(a, 0.98, 1.25))];
    return point;
  }, () => tone(...paint), true);

  /** A lock runs out into the shell. */
  const ends = (t: number) => 1 - smoothstep(t, 0.25, 0.92);
  for (const [[tip, tipV, bend, bendV, end, endV], half, height, proud] of LOCKS) {
    const curve = (t: number, from: number, by: number, to: number) => (1 - t) ** 2 * from + 2 * t * (1 - t) * by + t * t * to;
    builder.grid(30, 10, (t, row) => {
      const angle = curve(t, tip, bend, end);
      const v = curve(t, tipV, bendV, endV);
      // Across the blade; an angle is about 0.1 m a turn of 1, the way up about as long.
      const along = [curve(t + 0.01, tip, bend, end) - angle, curve(t + 0.01, tipV, bendV, endV) - v];
      const size = Math.hypot(...along);
      const s = row * 2 - 1;
      const wide = half * Math.sqrt(Math.min(1, t / 0.55)) * 10 * s;
      const { point, grow } = shell(angle - (along[1] / size) * wide, clamp(v + (along[0] / size) * wide, 0.02, 0.98));
      // Round and steep on the proud side, thinning into the shell on the other and at the end.
      const e = (1 + s * proud * -1) / 2;
      const rise = Math.sqrt(1 - (1 - Math.min(1, e / 0.22)) ** 2) * (1 - smoothstep(e, 0.22, 1));
      const out = height * rise * Math.sqrt(smoothstep(t, 0, 0.12)) * ends(t) - 0.0006;
      return [point[0] + grow[0] * out, point[1] + grow[1] * out, point[2] + grow[2] * out];
    // The proud edge starts in its own shade and catches the light above it; the rest is the shell's own black.
    }, (t, row) => {
      const e = proud < 0 ? row : 1 - row;
      return tone(0, CROWN_Y, 1 + ends(t) * (0.45 * bell(e - 0.4, 0.2) - 0.55 * (1 - smoothstep(e, 0, 0.25))), 1);
    });
  }
}
