/**
 * head-shape.ts — the one surface the head is made of. Skin, hair, lids, brows
 * and lips all ask it where the face is, so none of them floats or sinks.
 * Metres from the middle of the face, +z forward.
 */
import { MathUtils } from 'three';

const { clamp, lerp, smoothstep } = MathUtils;

export interface Face { smile: number; grin: number; blink: number; up: number; down: number; gazeX: number; gazeY: number }
export const STILL: Face = { smile: 0, grin: 0, blink: 0, up: 0, down: 0, gazeX: 0, gazeY: 0 };

/** height, half width, front, back, squareness of the front half. Skin only: no hair, no nose. */
const SECTIONS = [
  [-0.148, 0.000, 0.052, 0.030, 2.1],
  [-0.145, 0.032, 0.086, -0.020, 2.1],
  [-0.134, 0.060, 0.106, -0.034, 2.13],
  [-0.118, 0.080, 0.116, -0.052, 2.17],
  [-0.097, 0.100, 0.118, -0.076, 2.22],
  [-0.073, 0.1136, 0.117, -0.100, 2.27],
  [-0.029, 0.1215, 0.114, -0.133, 2.35],
  [0.019, 0.122, 0.112, -0.150, 2.35],
  [0.054, 0.125, 0.114, -0.153, 2.35],
  [0.101, 0.1185, 0.099, -0.141, 2.6],
  [0.127, 0.104, 0.079, -0.118, 2.5],
  [0.150, 0.082, 0.056, -0.085, 2.35],
  [0.165, 0.051, 0.020, -0.050, 2.25],
  [0.173, 0.027, -0.003, -0.028, 2.2],
  [0.176, 0.000, -0.016, -0.016, 2.2],
];
export const CHIN_Y = SECTIONS[0][0];
export const CROWN_Y = SECTIONS[SECTIONS.length - 1][0];

/**
 * A smooth curve through the columns of a table of rows by height. It runs on q,
 * even at both ends, because the chin and crown close with an endless slope in y.
 */
function table(rows: number[][]): (y: number) => number[] {
  const low = rows[0][0];
  const span = rows[rows.length - 1][0] - low;
  const q = (y: number) => Math.acos(clamp(1 - (2 * (y - low)) / span, -1, 1)) / Math.PI;
  const knots = rows.map((row) => q(row[0]));
  const spline = (at: number, k: number) => {
    let i = 1;
    while (i < rows.length - 1 && knots[i] < at) i++;
    const h = knots[i] - knots[i - 1];
    const t = clamp((at - knots[i - 1]) / h, 0, 1);
    const slope = (j: number) => {
      const a = Math.max(0, j - 1);
      const b = Math.min(rows.length - 1, j + 1);
      return ((rows[b][k] - rows[a][k]) / (knots[b] - knots[a])) * h;
    };
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * rows[i - 1][k] + (t3 - 2 * t2 + t) * slope(i - 1) + (-2 * t3 + 3 * t2) * rows[i][k] + (t3 - t2) * slope(i);
  };
  // The spline's curvature jumps at each row, which shades as stripes, so it is blurred once.
  const STEPS = 256;
  const baked = rows[0].map((_, k) => Array.from({ length: STEPS + 1 }, (_, i) => {
    const at = i / STEPS;
    const reach = Math.min(0.02, at / 2, (1 - at) / 2);
    let sum = 0;
    for (let j = -4; j <= 4; j++) sum += spline(at + (j / 4) * reach, k) * (5 - Math.abs(j));
    return sum / 25;
  }));
  return (y) => {
    const at = q(y) * STEPS;
    const i = Math.min(STEPS - 1, Math.floor(at));
    const row: number[] = [];
    for (const column of baked) row.push(lerp(column[i], column[i + 1], at - i));
    return row;
  };
}

const skull = table(SECTIONS);

type Section = { w: number; front: number; back: number; cz: number; n: number };
let known = NaN;
let ring: Section;
export function section(y: number): Section {
  // Grids ask for a whole row at one height.
  if (y === known) return ring;
  known = y;
  const [, w, front, rear, n] = skull(y);
  const back = Math.min(rear, front);
  return ring = { w: Math.max(0, w), front, back, cz: clamp(-0.005, back, front), n };
}

export const bell = (x: number, sx: number, y = 0, sy = 1): number => Math.exp(-((x / sx) ** 2) - (y / sy) ** 2);
/** The nose in height above the plain skin: a round tip and two smaller wings, on a low bridge between the eyes. */
const TIP = [0, -0.0335, 0.014, 0.0158, 0.0156, 0.0165];
const WING = [0.0198, -0.0338, 0.004, 0.0102, 0.01, 0.0118];
/** y, height, radius at both ends */
const BRIDGE = [-0.028, 0.01, 0.0135, 0.022, -0.0045, 0.011];

const union = (a: number, b: number, k: number) => Math.min(a, b) - (Math.max(k - Math.abs(a - b), 0) ** 2) / (4 * k);

function ellipsoid(x: number, y: number, h: number, [cx, cy, ch, rx, ry, rz]: number[]): number {
  const a = Math.hypot((x - cx) / rx, (y - cy) / ry, (h - ch) / rz);
  const b = Math.hypot((x - cx) / rx ** 2, (y - cy) / ry ** 2, (h - ch) / rz ** 2);
  return b ? (a * (a - 1)) / b : -Math.min(rx, ry, rz);
}

/** How far the nose lifts the skin at (side of the middle, y): sphere traced down onto the smooth union. */
function nose(side: number, y: number): number {
  if (side > 0.056 || y < -0.064 || y > 0.052) return 0;
  const [y0, h0, r0, y1, h1, r1] = BRIDGE;
  // Crisp under the tip and wings, long and soft up the sides of the bridge.
  const fillet = lerp(0.011, 0.02, smoothstep(y, -0.035, -0.012));
  const parts = (h: number) => {
    const t = clamp(((y - y0) * (y1 - y0) + (h - h0) * (h1 - h0)) / ((y1 - y0) ** 2 + (h1 - h0) ** 2), 0, 1);
    const bridge = Math.hypot(side * 0.72, y - lerp(y0, y1, t), h - lerp(h0, h1, t)) - lerp(r0, r1, t);
    return union(union(ellipsoid(side, y, h, TIP), ellipsoid(side, y, h, WING), 0.008), bridge, 0.016);
  };
  // Too far from the nose to be lifted at all: most of the face.
  if (parts(0) >= fillet) return 0;
  let h = 0.036;
  for (let i = 0; i < 40; i++) {
    const d = union(parts(h), h, fillet);
    if (d < 5e-5) break;
    h -= d;
  }
  return h;
}

/** Everything that stands out of, or into, the plain skull on the face side: few forms, all wide. */
function relief(x: number, y: number, face: Face): number {
  const side = Math.abs(x);
  // A grin pulls the wings apart and up.
  let z = nose(side / (1 + 0.11 * face.grin), y - 0.002 * face.grin);
  z += 0.006 * bell(side - 0.06, 0.042, y + 0.035, 0.045);                         // full cheeks
  z += 0.0035 * bell(side - 0.05, 0.036, y - 0.052, 0.014);                        // brow ridge
  z -= 0.002 * bell(side - 0.054, 0.03, y - 0.019, 0.016);                         // eye sockets
  z += 0.0045 * bell(x, 0.046, y + 0.076, 0.024);                                  // mouth mound
  z += 0.005 * bell(x, 0.046, y + 0.12, 0.022);                                    // chin
  // Cheek balls, up under the eyes in a grin.
  const cheer = face.smile * 0.3 + face.grin;
  if (cheer) z += 0.0125 * cheer * bell(side - 0.064, 0.03, y + 0.02, y > -0.02 ? 0.019 : 0.03);
  // The fold a grin presses from each nose wing to past the mouth.
  if (face.grin) z -= 0.0042 * face.grin * bell(((side - 0.061) - (y + 0.042)) * 0.71, 0.017, ((side - 0.061) + (y + 0.042)) * 0.71, 0.0066);
  return z;
}

export type Point = [number, number, number];

/** The skin at an angle round the head (0 is the nose) and a height. */
export function around(angle: number, y: number, face: Face = STILL): Point {
  const { w, front, back, cz, n } = section(y);
  const s = Math.sin(angle);
  const c = Math.cos(angle);
  const power = 2 / (c > 0 ? n : 2.1);
  const x = w * Math.sign(s) * Math.abs(s) ** power;
  const z = cz + (c > 0 ? front - cz : cz - back) * Math.sign(c) * Math.abs(c) ** power;
  return [x, y, z + (c > 0 ? relief(x, y, face) * smoothstep(c, 0, 0.5) : 0)];
}

/** The angle round the head at which the skin of the front half is x from the middle. */
export function turnAt(x: number, y: number): number {
  const { w, n } = section(y);
  return Math.sign(x) * Math.asin(Math.min(1, Math.abs(x) / Math.max(w, 1e-4)) ** (n / 2));
}

/** How far forward the skin is at a point of the face. */
export function front(x: number, y: number, face: Face): number {
  const { w, front: f, cz, n } = section(y);
  const s = Math.min(1, Math.abs(x) / Math.max(w, 1e-4));
  const c = Math.sqrt(1 - s ** n);
  return cz + (f - cz) * (1 - s ** n) ** (1 / n) + relief(x, y, face) * smoothstep(c, 0, 0.5);
}
