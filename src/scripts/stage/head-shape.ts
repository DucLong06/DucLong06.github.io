/**
 * head-shape.ts — the one surface the head is made of. Skin, hair, lids, brows
 * and lips all ask it where the face is, so none of them floats or sinks.
 * Metres from the middle of the face, +z forward.
 */
import { MathUtils } from 'three';

const { clamp, lerp, smoothstep } = MathUtils;

export interface Face { smile: number; grin: number; blink: number; up: number; down: number; gazeX: number; gazeY: number }
export const STILL: Face = { smile: 0, grin: 0, blink: 0, up: 0, down: 0, gazeX: 0, gazeY: 0 };

/** height, half width, front, back */
const SECTIONS = [
  [-0.148, 0.000, 0.072, 0.064],
  [-0.143, 0.040, 0.094, 0.040],
  [-0.134, 0.063, 0.106, 0.015],
  [-0.120, 0.084, 0.112, -0.018],
  [-0.106, 0.099, 0.1145, -0.044],
  [-0.092, 0.107, 0.115, -0.062],
  [-0.078, 0.112, 0.115, -0.080],
  [-0.065, 0.116, 0.1155, -0.096],
  [-0.045, 0.120, 0.116, -0.117],
  [-0.012, 0.122, 0.114, -0.131],
  [0.030, 0.120, 0.114, -0.140],
  [0.065, 0.117, 0.119, -0.141],
  [0.100, 0.112, 0.112, -0.132],
  [0.130, 0.101, 0.095, -0.114],
  [0.150, 0.084, 0.071, -0.092],
  [0.165, 0.061, 0.042, -0.064],
  [0.174, 0.037, 0.015, -0.038],
  [0.178, 0.019, -0.002, -0.024],
  [0.180, 0.000, -0.012, -0.012],
];
export const CHIN_Y = SECTIONS[0][0];
export const CROWN_Y = SECTIONS[SECTIONS.length - 1][0];

/** Catmull-Rom through the table, for uneven heights. */
function spline(y: number, k: number): number {
  let i = 1;
  while (i < SECTIONS.length - 1 && SECTIONS[i][0] < y) i++;
  const a = SECTIONS[i - 1];
  const b = SECTIONS[i];
  const t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1);
  const before = SECTIONS[Math.max(0, i - 2)];
  const after = SECTIONS[Math.min(SECTIONS.length - 1, i + 1)];
  const m0 = ((b[k] - before[k]) / (b[0] - before[0])) * (b[0] - a[0]);
  const m1 = ((after[k] - a[k]) / (after[0] - a[0])) * (b[0] - a[0]);
  const t2 = t * t;
  const t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * b[k] + (t3 - t2) * m1;
}

// The spline's curvature jumps at each row, which shades as stripes down the cheek, so it is blurred once.
const STEPS = 256;
const SMOOTH = [1, 2, 3].map((k) => Array.from({ length: STEPS + 1 }, (_, i) => {
  const y = lerp(CHIN_Y, CROWN_Y, i / STEPS);
  // The blur narrows towards both ends, so the chin and crown still close.
  // The back is blurred wider: its turn under the ear should read as a soft jaw corner.
  const reach = Math.min(k === 3 ? 0.026 : 0.012, (y - CHIN_Y) / 2, (CROWN_Y - y) / 2);
  let sum = 0;
  for (let j = -4; j <= 4; j++) sum += spline(y + (j / 4) * reach, k) * (5 - Math.abs(j));
  return sum / 25;
}));

function section(y: number, face: Face): { w: number; front: number; back: number; cz: number } {
  const at = clamp((y - CHIN_Y) / (CROWN_Y - CHIN_Y), 0, 1) * STEPS;
  const i = Math.min(STEPS - 1, Math.floor(at));
  const [widths, fronts, backs] = SMOOTH;
  const t = at - i;
  const wide = lerp(widths[i], widths[i + 1], t);
  const front = lerp(fronts[i], fronts[i + 1], t);
  const rear = lerp(backs[i], backs[i + 1], t);
  // A grin pushes the cheeks out, not only forward.
  const w = Math.max(0, wide) * (face.grin ? 1 + 0.042 * face.grin * bell(y + 0.028, 0.03) : 1);
  const back = Math.min(rear, front);
  return { w, front, back, cz: clamp(-0.005, back, front) };
}

export const bell = (x: number, sx: number, y = 0, sy = 1): number => Math.exp(-((x / sx) ** 2) - (y / sy) ** 2);
/** A maximum that leaves a round fillet of width k where two forms meet. */
const join = (a: number, b: number, k: number): number => Math.max(a, b) + Math.max(k - Math.abs(a - b), 0) ** 2 / (4 * k);
/** The fillet between the tip and a wing: wide, so the crease is shallow. */
const FILLET = 0.008;
/**
 * A ball of radius r seen from the front, its centre `sunk` in front of the
 * plain skin, at (dx, dy) from its middle. Past its rim it runs down into the
 * skin: fast underneath, gently at the sides, where the grid is coarser.
 */
function dome(dx: number, dy: number, r: number, sunk: number): number {
  const d = Math.hypot(dx, dy);
  const below = d > 0 ? clamp(-dy / d, 0, 1) : 0;
  const from = lerp(0.72, 0.9, below);
  if (d <= from * r) return sunk + Math.sqrt(r * r - d * d);
  const run = (lerp(2.3, 1.3, below) - from) * r;
  const t = Math.min(1, (d - from * r) / run);
  const rim = sunk + r * Math.sqrt(1 - from * from);
  const slope = (-from / Math.sqrt(1 - from * from)) * run;
  // Leaves the ball at the ball's own slope, so no ring shows.
  return (2 * t ** 3 - 3 * t ** 2 + 1) * rim + (t ** 3 - 2 * t ** 2 + t) * slope + (-2 * t ** 3 + 3 * t ** 2) * -FILLET;
}

/** A round tip, two smaller wings, and a soft bridge that widens down into the tip. */
function nose(side: number, y: number): number {
  const down = clamp((0.028 - y) / 0.058, 0, 1);
  const bridge = lerp(0.0025, 0.017, down ** 1.3) * bell(side, lerp(0.009, 0.014, down))
    * smoothstep(y, -0.042, -0.028) * (1 - smoothstep(y, 0.016, 0.04));
  const tip = dome(side, y + 0.0305, 0.018, 0.0095);
  const wing = dome(side - 0.0205, y + 0.035, 0.012, 0.0016);
  // Both are zero well clear of the nose, so the rest of the face stays where it is.
  const balls = Math.max(0, join(join(tip, wing, FILLET), 0, 0.006));
  // A high power mean: a smooth maximum that does not pile the bridge onto the tip.
  return (balls ** 4 + bridge ** 4) ** 0.25;
}

/** The fold from a nose wing down past the mouth corner. */
const FOLD = [[0.036, -0.034], [0.06, -0.052], [0.069, -0.072], [0.07, -0.092]];
function fromFold(x: number, y: number): number {
  let nearest = 1;
  for (let i = 1; i < FOLD.length; i++) {
    const [ax, ay] = FOLD[i - 1];
    const [bx, by] = [FOLD[i][0] - ax, FOLD[i][1] - ay];
    const t = clamp(((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by), 0, 1);
    nearest = Math.min(nearest, Math.hypot(x - ax - bx * t, y - ay - by * t));
  }
  return nearest;
}

/** Everything that stands out of, or into, the plain skull on the face side. */
function relief(x: number, y: number, face: Face): number {
  const side = Math.abs(x);
  let z = 0;
  z += 0.0042 * bell(side - 0.05, 0.033, y - 0.052, 0.012);                        // brow ridge
  z -= 0.0022 * bell(side - 0.054, 0.028, y - 0.02, y > 0.02 ? 0.017 : 0.013);                      // eye sockets
  z += nose(side, y);
  z += 0.0045 * bell(x, 0.044, y + 0.077, 0.022);                                  // mouth mound
  z -= 0.0022 * bell(x, 0.03, y + 0.105 + 0.004 * face.grin, 0.0075);             // dip under the lower lip
  z += 0.005 * bell(x, 0.032, y + 0.123, 0.017) + 0.003 * bell(x, 0.055, y + 0.12, 0.024);   // chin ball
  z += 0.0068 * bell(side - 0.066, 0.033, y + 0.035, 0.038);                      // full cheeks
  // A small soft dimple where the lips meet.
  const corner = lerp(0.043 + 0.001 * face.smile, 0.0585, face.grin);
  z -= 0.0007 * bell(side - corner, 0.0055, y - lerp(-0.0775 + 0.0055 * face.smile, -0.0613, face.grin), 0.0048);
  // Cheek balls, up under the eyes in a grin.
  const cheer = face.smile * 0.3 + face.grin;
  if (cheer) z += 0.012 * cheer * bell(side - 0.059, 0.022, y + 0.019, y > -0.019 ? 0.017 : 0.028);
  // Only near the fold, the one part of this that is not cheap.
  if (side < 0.1 && y < -0.01 && y > -0.115) z -= (0.0003 + 0.0019 * face.grin) * bell(fromFold(side, y), 0.01);
  return z;
}

export type Point = [number, number, number];

/** The skin at an angle round the head (0 is the nose) and a height. */
export function around(angle: number, y: number, face: Face = STILL): Point {
  const { w, front, back, cz } = section(y, face);
  const s = Math.sin(angle);
  const c = Math.cos(angle);
  const power = c > 0 ? 2 / 2.35 : 2 / 2.1;
  const x = w * Math.sign(s) * Math.abs(s) ** power;
  const z = cz + (c > 0 ? front - cz : cz - back) * Math.sign(c) * Math.abs(c) ** power;
  return [x, y, z + (c > 0 ? relief(x, y, face) * smoothstep(c, 0, 0.5) : 0)];
}

/** How far forward the skin is at a point of the face. */
export function front(x: number, y: number, face: Face): number {
  const { w, front: f, cz } = section(y, face);
  const n = 2.35;
  const s = Math.min(1, Math.abs(x) / Math.max(w, 1e-4));
  const c = Math.sqrt(1 - s ** n);
  return cz + (f - cz) * (1 - s ** n) ** (1 / n) + relief(x, y, face) * smoothstep(c, 0, 0.5);
}
