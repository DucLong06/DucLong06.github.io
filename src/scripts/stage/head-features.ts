/**
 * head-features.ts — ears, eyes, lids and brows, each laid on the face
 * for a given expression. The topology never changes, only the points, so two
 * builds subtract into a morph target.
 */
import { MathUtils } from 'three';
import { bell, front, type Face, type Point } from './head-shape';
import type { Builder, Paint } from './mesh-builder';

const { clamp, lerp, smoothstep } = MathUtils;

export const dim = (color: Paint, by: number): Paint => [color[0] * by, color[1] * by, color[2] * by];
export const blend = (a: Paint, b: Paint, t: number): Paint => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

export interface Palette {
  skin(shade?: number, warm?: number): Paint;
  at(x: number, y: number): Paint;
  lash: Paint; brow: Paint; white: Paint; iris: Paint; irisLow: Paint; pupil: Paint; glint: Paint;
  lip: Paint; lipLow: Paint; lipLine: Paint; inside: Paint; tooth: Paint;
}

const EYE_X = 0.054;
const EYE_Y = 0.017;
const EYE_HALF = 0.025;
/** How far the calm lids open below and above the middle. */
const LOW = 0.0108;
const HIGH = 0.0108;

/** The eyeball's surface: just proud of the skin, domed in the middle. */
function ball(x: number, y: number, face: Face, skin = front(x, y, face)): number {
  const u = (Math.abs(x) - EYE_X) / 0.032;
  const v = (y - EYE_Y) / 0.026;
  return skin + 0.0005 + 0.0009 * Math.max(0, 1 - u * u - v * v);
}

/** The almond's two edges at u, from -1 (inner corner) to 1 (outer corner). */
function lids(u: number, face: Face): [number, number] {
  const round = Math.max(0, 1 - u * u);
  const middle = EYE_Y + 0.0017 * u;
  // A grin pushes the lower lid up past the middle and leaves a thin crescent.
  // Both lids move in a blink: the lower one comes up to meet the upper.
  const lower = middle + (lerp(-LOW, -0.0028, face.grin) + face.blink * LOW * 0.3) * round ** 0.85;
  const upper = middle + lerp(HIGH, 0.0083, face.grin) * round ** 0.7;
  const shut = middle - LOW * 0.7 * round ** 0.85 - 0.0008;
  return [lower, upper + face.blink * (shut - (middle + HIGH * round ** 0.7))];
}

function addEye(builder: Builder, side: number, face: Face, paint: Palette): void {
  // u runs towards +x on both eyes, so the sheets face forward.
  const along = (t: number, reach: number) => {
    const x = side * EYE_X + (t * 2 - 1) * EYE_HALF * reach;
    return { x, u: (side * x - EYE_X) / EYE_HALF };
  };
  // No further than the corners, or a sliver of white gets past where the lids cross.
  builder.grid(20, 8, (t, v) => {
    const { x, u } = along(t, 1);
    const [low, high] = lids(u, { ...face, grin: 0, blink: 0 });
    const y = lerp(low - 0.0008, high + 0.0004, v);
    return [x, y, ball(x, y, face)];
  }, (t, v) => (v > 0.7 ? [paint.white[0] * 0.8, paint.white[1] * 0.8, paint.white[2] * 0.8] : paint.white));

  // Nothing of the eye leaves the calm opening, so the lids always have it covered.
  const held = (x: number, y: number) => {
    const [low, high] = lids((side * x - EYE_X) / EYE_HALF, { ...face, grin: 0, blink: 0 });
    return clamp(y, low + 0.0004, high - 0.0004);
  };
  const disc = (radius: number, dx: number, dy: number, lift: number, color: Paint, low = color) => {
    builder.grid(20, 3, (t, v) => {
      // Turned backwards, or the disc would face into the head.
      const turn = -t * Math.PI * 2;
      const x = side * EYE_X + dx + Math.cos(turn) * radius * v;
      const y = EYE_Y + 0.0004 + 0.0022 * face.grin + dy + Math.sin(turn) * radius * v;
      const inside = held(x, y);
      return [x, inside, ball(x, inside, face) + lift];
    }, (t) => (Math.sin(-t * Math.PI * 2) < -0.35 ? low : color), true);
  };
  const lookX = face.gazeX * 0.0068;
  const lookY = face.gazeY * 0.0035;
  disc(0.0115 + 0.0006 * face.grin, lookX, lookY, 0.0006, paint.iris, paint.irisLow);
  disc(0.0055, lookX, lookY, 0.001, paint.pupil);
  disc(0.0023, 0.0038, 0.0036, 0.0012, paint.glint);

  // Lids: from the almond's edge out to the skin.
  const cover = (top: boolean) => {
    builder.grid(24, 9, (t, v) => {
      const { x, u } = along(t, 1.3);
      const which = top ? 1 : 0;
      const edge = lids(u, face)[which];
      const out = top ? v : 1 - v;
      // The far side of the lid stays put, or a blink would uncover the top of the eye.
      const open = lids(u, { ...face, grin: 0, blink: 0 })[which];
      const far = open + (top ? 0.0105 : -0.0145);
      const y = lerp(edge, far, out);
      const skin = front(x, y, face) + 0.0002;
      const over = Math.max(skin, ball(x, y, face, skin - 0.0002) + (top ? 0.0017 : 0.0014));
      // Past the open eye the lid settles onto the skin; over the eye it must clear the ball.
      const past = clamp((y - open) / (far - open), 0, 1);
      return [x, y, lerp(over, skin, Math.max(smoothstep(past, top ? 0.15 : 0, 1), smoothstep(Math.abs(u), 0.85, 1.3)))];
    }, (t, v) => {
      const out = top ? v : 1 - v;
      const inner = 1 - smoothstep(Math.abs(t * 2 - 1), 0.6, 0.95);
      const { x, u } = along(t, 1.3);
      const [low, high] = lids(u, { ...face, grin: 0, blink: 0 });
      const edge = top ? high : low;
      const base = paint.at(side > 0 ? x : -x, lerp(edge, edge + (top ? 0.0105 : -0.0145), out));
      return dim(base, 1 - (top ? 0.14 * bell(out - 0.43, 0.11) : 0.04 * bell(out, 0.08)) * inner);
    });
  };
  cover(false);
  cover(true);

  builder.grid(24, 2, (t, v) => {
    const { x, u } = along(t, 1.06);
    const thick = (0.0028 + 0.0008 * face.grin) * clamp(1.15 - Math.abs(u), 0, 1) ** 0.35 + 0.0006 * clamp(u, 0, 1);
    const y = lids(u, face)[1] - 0.0004 + v * thick;
    return [x, y, ball(x, y, face) + 0.0027 - v * 0.0004];
  }, () => paint.lash);
}

function addBrow(builder: Builder, side: number, face: Face, paint: Palette): void {
  const spot = (t: number, v: number) => {
    const s = side > 0 ? t : 1 - t;
    const u = s ** 1.3;               // 0 at the nose, columns packed into its round end
    const cap = Math.sqrt(1 - (1 - clamp(u / 0.14, 0, 1)) ** 2);
    // Round at the nose, running out to a point that sinks into the skin.
    const tail = clamp((1 - u) / 0.22, 0, 1);
    const thick = 0.0182 * Math.max(0.04, cap) * (1 - 0.6 * smoothstep(u, 0.45, 1)) * tail;
    // A gentle arch with its top past the middle, then a tail that drops a little.
    const line = 0.0492 + 0.005 * Math.sin(Math.min(1, u / 0.55) * Math.PI / 2) - 0.0075 * smoothstep(u, 0.55, 1) ** 1.3
      + face.up * (0.0125 - 0.0095 * u) - face.down * (0.005 * (1 - u) - 0.0005);
    const x = side * (0.021 + 0.067 * u);
    const y = line + (v - 0.5) * thick;
    return { u, full: cap * tail, x, y };
  };
  builder.grid(26, 8, (t, v) => {
    const { full, x, y } = spot(t, v);
    // Round across, with both edges just under the skin.
    return [x, y, front(x, y, face) - 0.0005 + 0.0017 * Math.sqrt(Math.sin(Math.PI * v)) * full];
  }, (t, v) => {
    const { x, y } = spot(t, v);
    return blend(paint.brow, paint.at(x, y), 0.2 * smoothstep(Math.abs(v * 2 - 1), 0.75, 1));
  });
}

function addEar(builder: Builder, side: number, face: Face, paint: Palette): void {
  const at = (turn: number, r: number, out: number): Point => {
    const a = turn * Math.PI * 2 * side;
    const up = Math.sin(a) * 0.035 * r;
    const deep = Math.cos(a) * 0.0215 * r * (1 - 0.22 * Math.max(0, -Math.sin(a)));
    // The back edge stands further off the head, so the ear shows from the front.
    return [side * (0.1205 + face.grin * 0.003 + out - deep * 0.55), up + 0.001, -0.017 + deep + up * -0.12];
  };
  const relief = (r: number) => 0.003 + 0.0095 * smoothstep(r, 0.5, 0.82) - 0.004 * smoothstep(r, 0.86, 1) + 0.0035 * bell(r - 0.42, 0.14);
  builder.grid(30, 10, (t, v) => at(t, v, relief(v)), (t, v) => paint.skin(1 - 0.14 * bell(v - 0.63, 0.1), 1), true);
  builder.grid(30, 3, (t, v) => at(t, 1 - v * 0.4, lerp(relief(1), -0.02, v)), () => paint.skin(1, 0.6), true);
}

export function addFeatures(builder: Builder, face: Face, paint: Palette): void {
  for (const side of [-1, 1]) {
    addEar(builder, side, face, paint);
    addEye(builder, side, face, paint);
    addBrow(builder, side, face, paint);
  }
}
