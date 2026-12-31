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
const TEMPLE = [[0.03, 1.5], [0.045, 1.26], [0.061, 1.09], [0.085, 1.06], [0.13, 1.06]];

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
  const temple = 0.55 * smoothstep(y, 0.034, 0.094) + 0.45 * smoothstep(y, 0.085, 0.112);
  const side = lerp(temple, smoothstep(y, -0.06, 0.09), smoothstep(a, 1.5, 2.8));
  const inside = smoothstep(a - along(TEMPLE, y), -0.05, 0.05);
  return Math.max(top, side * inside);
}

/**
 * The two locks that read from the front, drawn as the face is seen: pointed tip,
 * bend, end, half width, height.
 */
const LOCKS = [
  [-0.073, 0.149, -0.042, 0.159, -0.006, 0.143, 0.016, 0.01], // the long blade
  [0.022, 0.17, 0.06, 0.166, 0.097, 0.14, 0.013, 0.007],       // the notch at the upper right
];

/** How much a lock lifts the shell at a point, and how deep that point is in the crease under it. */
function locks(x: number, y: number): [number, number] {
  let lift = 0;
  let crease = 0;
  for (const [ax, ay, mx, my, bx, by, half, height] of LOCKS) {
    let near = Infinity;
    let t = 0;
    let across = 0;
    let px = ax;
    let py = ay;
    // Ten straight pieces: nearest sample points alone would bead the crease.
    for (let i = 1; i <= 10; i++) {
      const u = i / 10;
      const s = 1 - u;
      const qx = s * s * ax + 2 * s * u * mx + u * u * bx;
      const qy = s * s * ay + 2 * s * u * my + u * u * by;
      const sx = qx - px;
      const sy = qy - py;
      const k = clamp(((x - px) * sx + (y - py) * sy) / (sx * sx + sy * sy), 0, 1);
      const d = Math.hypot(x - px - k * sx, y - py - k * sy);
      if (d < near) {
        near = d;
        t = (i - 1 + k) / 10;
        // Positive towards the crown.
        across = sx * (y - py) - sy * (x - px) < 0 ? -d : d;
      }
      px = qx;
      py = qy;
    }
    // Sharp at the tip.
    const e = across / (half * Math.max(0.16, smoothstep(t, 0, 0.8)));
    lift = Math.max(lift, height * smoothstep(t, 0, 0.45) * (1 - smoothstep(t, 0.7, 1)) * smoothstep(e, -1.3, -0.5) * (1 - smoothstep(e, -0.5, 1.7)));
    crease = Math.max(crease, smoothstep(t, 0, 0.08) * (1 - smoothstep(t, 0.85, 1)) * bell(across + half * 1.15 * Math.max(0.16, smoothstep(t, 0, 0.8)), 0.0038));
  }
  return [lift, crease];
}

/** `tone` paints hair of a shade over the skin at (angle, y), `over` from 0 (the skin's own paint) to 1. */
export function addHair(builder: Builder, tone: (angle: number, y: number, shade: number, over: number) => [number, number, number]): void {
  // The grid asks for a point and then its paint, which reuses what the point worked out.
  let paint: [number, number, number, number] = [0, 0, 1, 1];
  const at = (u: number, row: number): Point => {
    // Columns packed in front, where the locks are; rows at the edge and at the crown, or the top is flat.
    const s = u * 2 - 1;
    const angle = s * Math.PI * (0.55 + 0.45 * Math.abs(s) ** 1.4);
    const a = Math.abs(angle);
    const v = 1 - (1 - row ** 1.5) ** 1.7;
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
    const grow = [normal[0] * (1 - top), lerp(normal[1], 1, top), normal[2] * (1 - top)];
    const unit = Math.hypot(...grow);
    // Close at the sides and behind, or the head is a box; fuller at the upper left.
    const full = 0.0115 - 0.006 * smoothstep(a, 0.6, 1.4) * (1 - smoothstep(v, 0.4, 1)) + 0.011 * smoothstep(v, 0.1, 0.95) + 0.0055 * bell(angle + 0.9, 0.55, v - 0.4, 0.35);
    // A quarter round over the forehead, a wedge that leaves the fade at its own slope elsewhere.
    const front = Math.sqrt(1 - (1 - Math.min(1, v / 0.13)) ** 2);
    const lift = lerp(smootherstep(v, 0, 0.55), front, 1 - smoothstep(a, 0.98, 1.25));
    // Barely under the skin at the edge: where the two cross, their normals must still agree or gloss draws a line.
    const calm = lerp(-0.0001, full, lift);
    // Locks die out towards the front edge, so the fringe stays one rounded mass.
    const shown = smoothstep(v, 0.01, 0.11) * smoothstep(z, 0.01, 0.05);
    const [lock, crease] = !shown ? [0, 0] : locks(x + (grow[0] / unit) * calm, h + (grow[1] / unit) * calm);
    const thick = calm + lock * shown;
    // Darker in the creases. Out of the fade the shell starts as the very paint under it.
    const over = Math.max(smoothstep(lift, 0, 1), 1 - smoothstep(a, 0.98, 1.25));
    paint = [angle, y, lerp(1, (0.95 + 90 * lock * shown) * (1 - 0.8 * crease * shown), lift), over];
    return [x + (grow[0] / unit) * thick, h + (grow[1] / unit) * thick, z + (grow[2] / unit) * thick];
  };
  builder.grid(232, 60, at, () => tone(...paint), true);
}
