/**
 * head-features.ts — ears, eyes, lids, brows and mouth, each laid on the face
 * for a given expression. The topology never changes, only the points, so two
 * builds subtract into a morph target.
 */
import { MathUtils } from 'three';
import { bell, front, type Face, type Point } from './head-shape';
import type { Builder, Paint } from './mesh-builder';

const { clamp, lerp, smoothstep } = MathUtils;

const blend = (a: Paint, b: Paint, t: number): Paint => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

export interface Palette {
  skin(shade?: number, warm?: number): Paint;
  lash: Paint; brow: Paint; white: Paint; iris: Paint; pupil: Paint; glint: Paint;
  lip: Paint; lipLow: Paint; inside: Paint; tooth: Paint;
}

const EYE_X = 0.052;
const EYE_Y = 0.018;
const EYE_HALF = 0.0232;

/** The eyeball's surface: just proud of the skin, domed in the middle. */
function ball(x: number, y: number, face: Face, skin = front(x, y, face)): number {
  const u = (Math.abs(x) - EYE_X) / 0.029;
  const v = (y - EYE_Y) / 0.022;
  return skin + 0.0008 + 0.0014 * Math.max(0, 1 - u * u - v * v);
}

/** The almond's two edges at u, from -1 (inner corner) to 1 (outer corner). */
function lids(u: number, face: Face): [number, number] {
  const round = Math.max(0, 1 - u * u);
  const middle = EYE_Y + 0.0017 * u;
  // A grin pushes the lower lid up past the middle and leaves a thin crescent.
  const lower = middle + lerp(-0.0061, -0.0003, face.grin) * round ** 0.9;
  const upper = middle + lerp(0.0086, 0.0059, face.grin) * round ** 0.75;
  const shut = middle - 0.0061 * round ** 0.9 - 0.0008;
  return [lower, upper + face.blink * (shut - (middle + 0.0086 * round ** 0.75))];
}

function addEye(builder: Builder, side: number, face: Face, paint: Palette): void {
  // u runs towards +x on both eyes, so the sheets face forward.
  const along = (t: number, reach: number) => {
    const x = side * EYE_X + (t * 2 - 1) * EYE_HALF * reach;
    return { x, u: (side * x - EYE_X) / EYE_HALF };
  };
  builder.grid(20, 8, (t, v) => {
    const { x, u } = along(t, 1.06);
    const [low, high] = lids(u, { ...face, grin: 0, blink: 0 });
    const y = lerp(low - 0.0008, high + 0.0004, v);
    return [x, y, ball(x, y, face)];
  }, (t, v) => (v > 0.7 ? [paint.white[0] * 0.8, paint.white[1] * 0.8, paint.white[2] * 0.8] : paint.white));

  // Nothing of the eye leaves the calm opening, so the lids always have it covered.
  const held = (x: number, y: number) => {
    const [low, high] = lids((side * x - EYE_X) / EYE_HALF, { ...face, grin: 0, blink: 0 });
    return clamp(y, low + 0.0004, high - 0.0004);
  };
  const disc = (radius: number, dx: number, dy: number, lift: number, color: Paint) => {
    builder.grid(20, 3, (t, v) => {
      // Turned backwards, or the disc would face into the head.
      const turn = -t * Math.PI * 2;
      const x = side * EYE_X + dx + Math.cos(turn) * radius * v;
      const y = EYE_Y + 0.0008 + 0.0018 * face.grin + dy + Math.sin(turn) * radius * v;
      const inside = held(x, y);
      return [x, inside, ball(x, inside, face) + lift];
    }, () => color, true);
  };
  const lookX = face.gazeX * 0.0068;
  const lookY = face.gazeY * 0.0035;
  disc(0.0095 + 0.0017 * face.grin, lookX, lookY, 0.0006, paint.iris);
  disc(0.0046 + 0.001 * face.grin, lookX, lookY, 0.001, paint.pupil);
  disc(0.0019, 0.0032, 0.0028, 0.0012, paint.glint);

  // Lids: from the almond's edge out to the skin.
  const cover = (top: boolean) => {
    builder.grid(24, 9, (t, v) => {
      const { x, u } = along(t, 1.3);
      const which = top ? 1 : 0;
      const edge = lids(u, face)[which];
      const out = top ? v : 1 - v;
      // The far side of the lid stays put, or a blink would uncover the top of the eye.
      const open = lids(u, { ...face, grin: 0, blink: 0 })[which];
      const far = open + (top ? 0.0105 : -0.0085);
      const y = lerp(edge, far, out);
      const skin = front(x, y, face) + 0.0002;
      const over = Math.max(skin, ball(x, y, face, skin - 0.0002) + (top ? 0.0017 : 0.0013));
      // Past the open eye the lid settles onto the skin; over the eye it must clear the ball.
      const past = clamp((y - open) / (far - open), 0, 1);
      return [x, y, lerp(over, skin, Math.max(smoothstep(past, 0.15, 1), smoothstep(Math.abs(u), 1.06, 1.3)))];
    }, (t, v) => {
      const out = top ? v : 1 - v;
      const inner = 1 - smoothstep(Math.abs(t * 2 - 1), 0.6, 0.95);
      if (top) return paint.skin(1 - 0.2 * bell(out - 0.43, 0.09) * inner);   // the crease
      return paint.skin(1 - 0.08 * bell(out, 0.1) * inner);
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
  builder.grid(22, 6, (t, v) => {
    const u = side > 0 ? t : 1 - t;   // 0 at the nose
    const cap = Math.sqrt(1 - (1 - clamp(u / 0.13, 0, 1)) ** 2);
    const thick = 0.0163 * (0.2 + 0.8 * cap) * (1 - 0.6 * smoothstep(u, 0.58, 1));
    // Up gently to a low arch two thirds along, then down into the tail.
    const line = 0.0462 + 0.0036 * Math.sin(Math.min(1, u / 0.66) * Math.PI / 2) - 0.005 * smoothstep(u, 0.66, 1)
      + face.up * (0.0125 - 0.0095 * u) - face.down * (0.005 * (1 - u) - 0.0005);
    const x = side * (0.019 + 0.068 * u);
    const y = line + (v - 0.5) * thick;
    return [x, y, front(x, y, face) + 0.0004 + 0.0024 * Math.sin(Math.PI * v) ** 0.6];
  }, (t, v) => {
    const u = side > 0 ? t : 1 - t;
    // The outer rows and the tail melt into the skin.
    const soft = Math.max(0.55 * smoothstep(Math.abs(v * 2 - 1), 0.5, 1), 0.45 * smoothstep(u, 0.8, 1));
    return blend(paint.brow, paint.skin(), soft);
  });
}

function addMouth(builder: Builder, face: Face, paint: Palette): void {
  const open = face.grin;
  const half = lerp(0.041 + face.smile * 0.002, 0.057, open);
  // Nearly straight when calm; in a grin the corners are only a little higher.
  const bend = (s: number) => -0.0732 + lerp(face.smile * 0.0068, 0.0064, open) * s * s;
  const full = (s: number, power: number) => Math.max(0, 1 - Math.abs(s) ** 2) ** power;
  // Wide, flat and round: deepest over the whole middle.
  const wide = (s: number) => Math.max(0, 1 - Math.abs(s) ** 2.8) ** 0.85;
  const gapTop = (s: number) => bend(s) + 0.0004 * full(s, 0.3) + 0.0022 * open * wide(s);
  const gapBottom = (s: number) => bend(s) - 0.0005 * full(s, 0.3) - 0.0176 * open * wide(s);
  const sheet = (reach: number, rows: number, y: (s: number, v: number) => number, lift: (s: number, v: number) => number, color: (s: number, v: number) => Paint, cols = 30) => {
    const s = (t: number) => (t * 2 - 1) * reach;
    builder.grid(cols, rows, (t, v): Point => {
      const x = s(t) * half;
      const high = y(s(t), v);
      return [x, high, front(x, high, face) + lift(s(t), v)];
    }, (t, v) => color(s(t), v));
  };
  const dim = (color: Paint, by: number): Paint => [color[0] * by, color[1] * by, color[2] * by];
  // Lips fade into the skin at their outer edge and corners, so they have no rim.
  const lip = (color: Paint, s: number, outer: number) => blend(color, paint.skin(), Math.max(0.7 * smoothstep(outer, 0.6, 1), smoothstep(Math.abs(s), 0.72, 1)));

  // Mouth line when closed, the inside of the mouth when open.
  sheet(0.98, 4, (s, v) => lerp(gapBottom(s), gapTop(s), v), () => 0.002, () => paint.inside);
  // Teeth: columns fall on every fifth of the half width, where each gap is painted and notched.
  const gap = (s: number) => (Math.abs(Math.sin(s * Math.PI * 5)) < 0.01 ? 1 - 0.6 * Math.abs(s) : 0);
  sheet(0.9, 2, (s, v) => gapTop(s) - (1 - v) * (0.65 * (gapTop(s) - gapBottom(s)) - 0.0011 * gap(s)) * open, (s, v) => lerp(0.0028, 0.0036, v),
    (s, v) => dim(paint.tooth, (1 - 0.27 * gap(s)) * (1 - 0.18 * smoothstep(Math.abs(s), 0.5, 0.9)) * (v > 0.9 ? 0.9 : 1)), 36);
  sheet(1, 5, (s, v) => {
    const bow = 0.0014 * bell(Math.abs(s) - 0.24, 0.17) - 0.0003 * bell(s, 0.1);
    return gapTop(s) + v * (0.0092 * full(s, 0.75) + bow) * (1 - 0.42 * open);
  }, (s, v) => 0.0006 + 0.0032 * Math.sin(Math.PI * (0.14 + v * 0.86)) * full(s, 0.35), (s, v) => lip(paint.lip, s, v));
  sheet(1, 6, (s, v) => gapBottom(s) - (1 - v) * 0.0136 * full(s, 0.7) * (1 - 0.1 * open),
    (s, v) => 0.0006 + 0.0027 * Math.sin(Math.PI * (0.86 * v)) * full(s, 0.35),
    (s, v) => lip(paint.lipLow, s, 1 - v));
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
  addMouth(builder, face, paint);
}
