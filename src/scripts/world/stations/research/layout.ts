/**
 * layout.ts — the numbers, the story seconds and where the 48 cells stand in
 * their three formations: matrices, loss curve, network.
 */
import { Vector3 } from 'three';

export const CELLS = 48;
export const SECONDS = 24;
export const CELL = 0.235;
export const PITCH = 0.28;
export const AT = {
  slow: [1.7, 3.3, 4.9], wave: 6.6, toLoss: 9.12, curve: 10.6, roll: 12, settled: 15.2,
  toNet: 15.84, edges: 17.1, beat: 18.7,
};
export const SLOW_LENGTH = 1.6;
/** Seconds into a slow cell: down to the strip, merge, products, gather, sum, up into C. */
export const STEP = { go: 0.08, pair: 0.55, merge: 0.88, gather: 1.1, sum: 1.28, fly: 1.38, land: 1.6 };

const A = [[1, 4, 2, 4], [0, 2, 3, 2], [1, 1, 0, 2], [0, 0, 1, 1]];
const B = [[1, 2, 1, 2], [3, 1, 2, 2], [2, 2, 1, 3], [2, 3, 2, 1]];
const C = A.map((row) => B[0].map((_, j) => row.reduce((sum, v, k) => sum + v * B[k][j], 0)));
export const MATRICES = [A, B, C];

/** A left, B above, C where their row and column meet. */
export const CENTRES = [new Vector3(-0.2, 1.3, 0), new Vector3(1.1, 2.6, 0), new Vector3(1.1, 1.3, 0)];
export const STRIP = { x: 0.65, y: 0.45, z: 0.42, step: 0.63, half: 0.15 };

export const matrixAt = (m: number, row: number, col: number, out: Vector3): Vector3 =>
  out.set(CENTRES[m].x + (col - 1.5) * PITCH, CENTRES[m].y + (1.5 - row) * PITCH, 0);

/**
 * The loss at u (0..1) along the curve: falls fast, then flattens. The small ripple
 * fades out before the end and never makes it rise, which would read as overfitting.
 */
export const CURVE = { x: -0.45, width: 2.55 };
const FALL = 3.5;
export const lossY = (u: number): number =>
  0.85 + (1.75 * (Math.exp(-FALL * u) - Math.exp(-FALL))) / (1 - Math.exp(-FALL)) + 0.06 * Math.sin(u * 17) * (1 - u) ** 2;
export const lossAt = (u: number, out: Vector3): Vector3 => out.set(CURVE.x + CURVE.width * u, lossY(u), 0);
/** where rolling resistance stops the ball (curve.ts), on the flat part */
export const REST_U = 0.87;

export const LAYERS = [6, 9, 10, 10, 8, 5];
export const FIRST = LAYERS.map((_, l) => LAYERS.slice(0, l).reduce((sum, size) => sum + size, 0));
export const LAYER_OF = LAYERS.flatMap((size, l) => Array<number>(size).fill(l));
const RADIUS = [0.46, 0.66, 0.74, 0.74, 0.6, 0.4];
export const NET_CENTRE = new Vector3(0.7, 1.75, 0);
export const NET_POINTS = LAYER_OF.map((l, n) => {
  const angle = ((n - FIRST[l]) / LAYERS[l]) * Math.PI * 2 + l * 0.35;
  return new Vector3(NET_CENTRE.x + (l - 2.5) * 0.56, NET_CENTRE.y + RADIUS[l] * Math.sin(angle), RADIUS[l] * Math.cos(angle));
});

export const bump = (k: number): number => (k > 0 && k < 1 ? Math.sin(k * Math.PI) ** 2 : 0);

/** When C[row][col] shows its sum: three slowly, then the rest by diagonals. */
export const doneAt = (row: number, col: number): number =>
  row === 0 && col < 3 ? AT.slow[col] + STEP.land : AT.wave + 0.35 * (row + col - 1) + 0.45;
