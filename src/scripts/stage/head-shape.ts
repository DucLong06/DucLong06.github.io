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
  [-0.145, 0.025, 0.091, 0.044],
  [-0.138, 0.052, 0.103, 0.022],
  [-0.127, 0.077, 0.110, -0.006],
  [-0.110, 0.096, 0.114, -0.036],
  [-0.092, 0.107, 0.115, -0.062],
  [-0.072, 0.114, 0.115, -0.088],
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
/** Flatter on top and quicker to fall than a bell: a soft ball. */
const ball = (x: number, y: number, power: number): number => Math.exp(-((x * x + y * y) ** power));

/** The fold from a nose wing down past the mouth corner. */
const FOLD = [[0.03, -0.033], [0.053, -0.053], [0.065, -0.082]];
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
  z += 0.0045 * bell(side - 0.047, 0.033, y - 0.056, 0.012);                       // brow ridge
  z -= 0.0055 * bell(side - 0.052, 0.024, y - 0.02, 0.017);                       // eye sockets
  // Nose: a low bridge that widens into a round tip, with two smaller soft wings.
  const down = clamp((0.028 - y) / 0.055, 0, 1);
  z += lerp(0.0025, 0.0085, down) * bell(x, lerp(0.0085, 0.013, down)) * smoothstep(y, -0.042, -0.022) * (1 - smoothstep(y, 0.016, 0.042));
  z += 0.0178 * ball(x / 0.019, (y + 0.029) / (y > -0.029 ? 0.0175 : 0.0155), 1.15);
  z += 0.0108 * ball((side - 0.022) / 0.0115, (y + 0.036) / 0.0108, 1.4);
  z += 0.005 * bell(x, 0.042, y + 0.073, 0.022);                                  // mouth mound
  z += 0.007 * bell(x, 0.044, y + 0.123, 0.019);                                  // chin
  z += 0.0068 * bell(side - 0.066, 0.033, y + 0.035, 0.038);                      // full cheeks
  z -= 0.0025 * bell(x, 0.026, y + 0.099, 0.008);
  const cheer = face.smile * 0.35 + face.grin;
  if (cheer) z += 0.0085 * cheer * bell(side - 0.061, 0.024, y + 0.02, 0.022);
  // Only near the fold, the one part of this that is not cheap.
  if (side < 0.09 && y < -0.01 && y > -0.11) z -= (0.0005 + 0.0024 * face.grin) * bell(fromFold(side, y), 0.0075);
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
