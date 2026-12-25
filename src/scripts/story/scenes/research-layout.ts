/** research-layout.ts — the numbers, the loop's times and where each of the 48 cells sits in its three formations. */
import { MathUtils, Vector3 } from 'three';

export const CELLS = 48;
export const LOOP = 31.9;
export const AT = { sweep: 10.8, toLoss: 11.5, links: 13.2, marker: 13.9, converged: 18.2, toNet: 19.5, edges: 21.2, beat: 23.3, toMatrix: 29.9 };
export const SLOW = [0.8, 3.25, 5.7];   // starts of C[0][0..2]
export const SLOW_LENGTH = 2.45;
/** Seconds into a slow cell: down to the strip as "a x b", merge, products, gather, sum, up into C. */
export const STEP = { lift: 0.25, pair: 0.75, merge: 1.1, product: 1.3, gather: 1.7, sum: 1.95, fly: 2.05, land: 2.35 };
export const WAVE = { from: 8.1, gap: 0.4, flight: 0.7 };
export const PERIOD = 1.1;
export const LAYERS = [6, 9, 10, 10, 8, 5];
export const FIRST = LAYERS.map((_, l) => LAYERS.slice(0, l).reduce((sum, size) => sum + size, 0));
export const LAYER_OF = LAYERS.flatMap((size, l) => Array<number>(size).fill(l));

export const clamp01 = (k: number): number => MathUtils.clamp(k, 0, 1);
export const smoother = (k: number): number => MathUtils.smootherstep(k, 0, 1);
/** A single smooth hump, 0 outside 0..1. */
export const bump = (k: number): number => (k > 0 && k < 1 ? Math.sin(k * Math.PI) ** 2 : 0);

const A = [[1, 4, 2, 4], [0, 2, 3, 2], [1, 1, 0, 2], [0, 0, 1, 1]];
const B = [[1, 2, 1, 2], [3, 1, 2, 2], [2, 2, 1, 3], [2, 3, 2, 1]];
const multiply = (a: number[][], b: number[][]) => a.map((row) => b[0].map((_, j) => row.reduce((sum, v, k) => sum + v * b[k][j], 0)));
/** Left, right and their product; the poked run multiplies the other way round. */
export const PRODUCTS = [[A, B, multiply(A, B)], [B, A, multiply(B, A)]];

/** Cell n of matrix m (0 left, 1 right, 2 result): columns first, so flights never cross. */
export const cellIndex = (m: number, row: number, col: number): number => 16 * m + 4 * col + row;

const WIDE = {
  matrix: { cx: 1, cy: 1.82, p: 0.26, g: 0.24, size: 0.22 },
  loss: { W: 3.4, y0: 0.88, h: 1.55, size: 0.066 },
  net: { dx: 0.66, dy: 0.19, cn: 1.64, a: 0.1, size: 0.11 },
  board: { y: 1.66, width: 3.96, height: 1.96 },
  strip: { y: 1, half: 0.18, step: 0.82 },   // the sum written out under the matrices
  rig: { x: -2.05, z: 0.1, heading: 0.8 },
  open: [-1.62, 1.12, 0.1],
  lift: { toLoss: [0.3, 0.5], toNet: [0, 0.55], toMatrix: [-0.2, 0.5] },
  markerRadius: 0.045,
};
const COMPACT: typeof WIDE = {
  matrix: { cx: 0, cy: 2.42, p: 0.172, g: 0.11, size: 0.149 },
  loss: { W: 2.1, y0: 1.72, h: 1.1, size: 0.05 },
  net: { dx: 0.42, dy: 0.133, cn: 2.26, a: 0.06, size: 0.078 },
  board: { y: 2.26, width: 2.54, height: 1.34 },
  strip: { y: 1.84, half: 0.125, step: 0.56 },
  rig: { x: -0.55, z: 0.12, heading: 0.55 },
  open: [-0.24, 1.2, 0.22],
  lift: { toLoss: [0.12, 0.35], toNet: [0, 0.35], toMatrix: [-0.1, 0.35] },
  markerRadius: 0.032,
};

export function createLayout(compact: boolean, random: () => number) {
  const size = compact ? COMPACT : WIDE;
  const { matrix, loss, net } = size;
  const noise = Array.from({ length: CELLS }, (_, n) => (n ? random() * 2 - 1 : 0));
  const step = 4 * matrix.p + matrix.g;   // from one matrix to the next

  const matrixAt = (m: number, row: number, col: number, out: Vector3) =>
    out.set(matrix.cx + (m - 1) * step + (col - 1.5) * matrix.p, matrix.cy + (1.5 - row) * matrix.p, 0);

  const lossPoints = noise.map((r, n) => new Vector3(
    matrix.cx - loss.W / 2 + (n * loss.W) / (CELLS - 1),
    loss.y0 + loss.h * (0.07 + 0.93 * Math.exp(-n / 9) + 0.16 * r * Math.exp(-n / 14)),
    0,
  ));
  const netPoints = LAYER_OF.map((l, n) => {
    const j = n - FIRST[l];
    return new Vector3(matrix.cx + (l - 2.5) * net.dx, net.cn + ((LAYERS[l] - 1) / 2 - j) * net.dy, net.a * Math.cos(1.7 * j + l));
  });

  return { ...size, compact, step, matrixAt, lossPoints, netPoints, netCentre: new Vector3(matrix.cx, net.cn, 0) };
}
export type Layout = ReturnType<typeof createLayout>;
