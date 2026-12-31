/**
 * head-features.ts — ears, eyes, lids and brows, each laid on the face
 * for a given expression. The topology never changes, only the points, so two
 * builds subtract into a morph target.
 */
import { MathUtils } from 'three';
import { browRise, carry } from './head-carry';
import { earSpot, eyeSpot } from './head-chart';
import { bell, front, section, type Face, type Point } from './head-shape';
import type { Builder, Paint } from './mesh-builder';

const { clamp, lerp, smoothstep } = MathUtils;

export const dim = (color: Paint, by: number): Paint => [color[0] * by, color[1] * by, color[2] * by];
export const blend = (a: Paint, b: Paint, t: number): Paint => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

export interface Palette {
  skin(shade?: number, warm?: number): Paint;
  at(x: number, y: number): Paint;
  lash: Paint; brow: Paint; white: Paint; iris: Paint; irisLow: Paint; pupil: Paint; glint: Paint;
  lip: Paint; lipLow: Paint; lipLine: Paint; inside: Paint; tooth: Paint;
  ear: Paint; earBowl: Paint;
}

const EYE_X = 0.0531;
const EYE_Y = 0.0177;
const EYE_HALF = 0.0255;
/** The iris looks a little towards the nose. */
const IRIS = [-0.0024, 0.0008];
/** How far the calm lids open below and above the middle. */
const LOW = 0.0102;
const HIGH = 0.0104;

/** The eyeball's surface: just proud of the skin, domed in the middle. */
function ball(x: number, y: number, face: Face, skin = front(x, y, face)): number {
  const u = (Math.abs(x) - EYE_X) / 0.032;
  const v = (y - EYE_Y) / 0.026;
  return skin + 0.0005 + 0.0009 * Math.max(0, 1 - u * u - v * v);
}

/** The almond's two edges at u, from -1 (inner corner) to 1 (outer corner). */
function lids(u: number, face: Face): [number, number] {
  const round = Math.max(0, 1 - u * u);
  const middle = EYE_Y + 0.003 * u;
  // A grin pushes the lower lid up past the middle and leaves a thin crescent.
  // Both lids move in a blink: the lower one comes up to meet the upper.
  const lower = middle + (lerp(-LOW, -0.0005, face.grin) + face.blink * (LOW * lerp(1, 0.05, face.grin) - 0.0035)) * round ** 0.85;
  const upper = middle + (HIGH + 0.0012 * face.grin) * round ** 0.7;
  const shut = middle - 0.0021 - 0.0014 * round;
  return [lower, upper + face.blink * (shut - upper)];
}

function addEye(builder: Builder, side: number, face: Face, paint: Palette): void {
  // u runs towards +x on both eyes, so the sheets face forward.
  const along = (t: number, reach: number) => {
    const x = side * EYE_X + (t * 2 - 1) * EYE_HALF * reach;
    return { x, u: (side * x - EYE_X) / EYE_HALF };
  };
  // The builder asks for a point, its paint and its place in the picture, in that order.
  let last = 0;
  // No further than the corners, or a sliver of white gets past where the lids cross.
  builder.grid(20, 8, (t, v) => {
    const { x, u } = along(t, 1);
    const [low, high] = lids(u, { ...face, grin: 0, blink: 0 });
    last = lerp(low - 0.0008, high + 0.0016, v);
    return [x, last, ball(x, last, face)];
  }, (t, v) => (v > 0.75 ? dim(paint.white, 0.88) : paint.white), false,
  (t) => eyeSpot(side, false, along(t, 1).x - side * EYE_X, last - EYE_Y));

  // Lids: from the almond's edge out to the skin.
  const cover = (top: boolean) => {
    builder.grid(24, 9, (t, v) => {
      const { x, u } = along(t, 1.3);
      const which = top ? 1 : 0;
      const edge = lids(u, face)[which];
      const out = top ? v : 1 - v;
      // The far side of the lid stays put, or a blink would uncover the top of the eye.
      const open = lids(u, { ...face, grin: 0, blink: 0 })[which];
      const far = open + (top ? 0.0125 : -0.0145);
      let y = lerp(edge, far, out);
      // Its far edge goes with the skin it runs out into.
      y += (carry(x, y, face)[1] - y) * smoothstep(out, 0.2, 1);
      const skin = front(x, y, face) + 0.0002;
      const over = Math.max(skin, ball(x, y, face, skin - 0.0002) + (top ? 0.0016 : 0.0014));
      // Past the open eye the lid settles onto the skin; over the eye it must clear the ball.
      const past = clamp((y - open) / (far - open), 0, 1);
      return [x, y, lerp(over, skin, Math.max(smoothstep(past, 0, 1), smoothstep(Math.abs(u), 0.85, 1.3)))];
    }, (t, v) => {
      const out = top ? v : 1 - v;
      const inner = 1 - smoothstep(Math.abs(t * 2 - 1), 0.6, 0.95);
      const { x, u } = along(t, 1.3);
      const [low, high] = lids(u, { ...face, grin: 0, blink: 0 });
      const edge = top ? high : low;
      const base = paint.at(side > 0 ? x : -x, lerp(edge, edge + (top ? 0.0125 : -0.0145), out));
      return dim(base, 1 - (top ? 0.045 * bell(out - 0.45, 0.14) : 0.04 * bell(out, 0.08)) * inner);
    });
  };
  cover(false);
  cover(true);

  builder.grid(24, 2, (t, v) => {
    const { x, u } = along(t, 1.06);
    // Thin, to a point at both corners.
    const thick = 0.0021 * clamp(1.12 - u * u, 0, 1) ** 0.8;
    const y = lids(u, face)[1] - 0.0004 + v * thick;
    return [x, y, ball(x, y, face) + 0.0027 - v * 0.0004];
  }, () => paint.lash);
}

/** What moves with the gaze: a part of its own, so that a gaze rebuilds nothing else. */
function addIris(builder: Builder, side: number, face: Face, paint: Palette): void {
  let last = 0;
  // Nothing of the eye leaves the calm opening, so the lids always have it covered.
  const held = (x: number, y: number) => {
    const [low, high] = lids((side * x - EYE_X) / EYE_HALF, { ...face, grin: 0, blink: 0 });
    return clamp(y, low + 0.0004, high - 0.0004);
  };
  const middle = [side * (EYE_X + IRIS[0]) + face.gazeX * 0.0068, EYE_Y + IRIS[1] + face.gazeY * 0.0035];
  const disc = (radius: number, dx: number, dy: number, lift: number, color: Paint, low = color) => {
    // Turned backwards, or the disc would face into the head.
    const across = (t: number, v: number) => dx + Math.cos(-t * Math.PI * 2) * radius * v;
    builder.grid(28, 3, (t, v) => {
      const x = middle[0] + across(t, v);
      last = held(x, middle[1] + dy + Math.sin(-t * Math.PI * 2) * radius * v);
      return [x, last, ball(x, last, face) + lift];
    }, (t) => blend(low, color, smoothstep(Math.sin(-t * Math.PI * 2), -0.9, 0.3)), true,
    (t, v) => eyeSpot(side, true, across(t, v), last - middle[1]));
  };
  disc(0.0128, 0, 0, 0.0006, paint.iris, paint.irisLow);
  disc(0.0062, 0, 0, 0.001, paint.pupil);
  // The light is up and to the left for both eyes.
  disc(0.0038, -0.0048, 0.0054, 0.0011, paint.glint);
}

function addBrow(builder: Builder, side: number, face: Face, paint: Palette): void {
  const spot = (t: number, v: number) => {
    // 0 at the nose; packed at both ends, which are round.
    const u = lerp(side > 0 ? t : 1 - t, 0.5 - 0.5 * Math.cos(Math.PI * (side > 0 ? t : 1 - t)), 0.8);
    // An even slab: squared with rounded corners at the nose, blunt and round at the tail.
    const inner = Math.sqrt(1 - (1 - clamp(u / 0.08, 0, 1)) ** 2);
    const outer = Math.sqrt(1 - (1 - clamp((1 - u) / 0.22, 0, 1)) ** 2);
    const full = (0.55 + 0.45 * inner) * Math.max(0.12, outer);
    const thick = 0.0168 * (1 - 0.28 * u) * full;
    const x = side * (0.0215 + 0.0685 * u);
    // A gentle arch with its top past the middle, then a tail that drops.
    const line = 0.0497 + 0.0334 * u - 0.0425 * u * u
      + browRise(x, face);
    return { full, x, y: line + (v - 0.5) * thick };
  };
  builder.grid(32, 8, (t, v) => {
    const { full, x, y } = spot(t, v);
    // A flat top and rounded sides, with both edges just under the skin.
    return [x, y, front(x, y, face) - 0.0005 + 0.0028 * Math.sin(Math.PI * v) ** 0.35 * full];
  }, (t, v) => {
    const { x, y } = spot(t, v);
    return blend(paint.brow, paint.at(x, y), 0.12 * smoothstep(Math.abs(v * 2 - 1), 0.8, 1));
  });
}

function addEar(builder: Builder, side: number, paint: Palette): void {
  const at = (turn: number, r: number, out: number): Point => {
    const a = turn * Math.PI * 2 * side;
    const up = Math.sin(a) * 0.047 * r;
    // Wide at the top, narrowing to the lobe.
    const low = Math.max(0, -Math.sin(a));
    const deep = (Math.cos(a) * 0.0285 * (1 - 0.3 * low ** 0.7) + 0.008 * low) * r;
    // The back edge stands further off the head, so the ear shows from the front.
    // Only the rim runs into the head, and the back; the bowl stays in front of it.
    const head = out < 0 ? 0 : section(up - 0.019).w + 0.002 - 0.008 * smoothstep(r, 0.88, 1);
    return [side * Math.max(head, 0.1205 + out - deep * 0.52 - 0.008 * low ** 2 * r), up - 0.019, -0.0165 + deep];
  };
  // Bowl, a small inner fold, the groove, then a thick rim.
  const relief = (r: number) => 0.004 + 0.0125 * smoothstep(r, 0.52, 0.82) - 0.0065 * smoothstep(r, 0.84, 1) + 0.0055 * bell(r - 0.45, 0.13);
  const place = (back: boolean) => (t: number, v: number) => earSpot(side, back, t * Math.PI * 2 * side, back ? 1 - v * 0.45 : v);
  const tone = (v: number) => blend(paint.ear, paint.earBowl, Math.max(1 - smoothstep(v, 0.15, 0.45), 0.8 * bell(v - 0.64, 0.1)));
  builder.grid(44, 12, (t, v) => at(t, v, relief(v)), (t, v) => tone(v), true, place(false));
  // The back of it, closing down into the head.
  builder.grid(44, 6, (t, v) => at(t, 1 - v * 0.45, lerp(relief(1), -0.022, v) + 0.002 * Math.sin(Math.PI * v)), () => paint.ear, true, place(true));
}

export function addEars(builder: Builder, paint: Palette): void {
  for (const side of [-1, 1]) addEar(builder, side, paint);
}
export function addBrows(builder: Builder, face: Face, paint: Palette): void {
  for (const side of [-1, 1]) addBrow(builder, side, face, paint);
}
export function addEyes(builder: Builder, face: Face, paint: Palette): void {
  for (const side of [-1, 1]) addEye(builder, side, face, paint);
}
export function addIrises(builder: Builder, face: Face, paint: Palette): void {
  for (const side of [-1, 1]) addIris(builder, side, face, paint);
}
