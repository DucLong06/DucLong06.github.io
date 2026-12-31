/**
 * head-mouth.ts — lips, teeth and the dark of the mouth, laid on the face for a
 * given expression like the rest of the features.
 */
import { MathUtils } from 'three';
import { blend, dim, type Palette } from './head-features';
import { bell, front, type Face, type Point } from './head-shape';
import type { Builder, Paint } from './mesh-builder';

const { lerp, smoothstep } = MathUtils;

/**
 * The mouth is a ring of lip round an opening. Calm, the opening is a line; in a
 * grin it is a bean with round ends, and the lips stay thick all the way round.
 */
export function addMouth(builder: Builder, face: Face, paint: Palette): void {
  const open = face.grin;
  const outer = lerp(0.042 + 0.001 * face.smile, 0.056, open);
  const inner = lerp(0.038 + 0.001 * face.smile, 0.047, open);
  // The line through both corners: a little up at the ends, much more in a grin.
  const bend = (x: number) => {
    const s = x / lerp(outer, inner, open);
    return lerp(-0.0785 + 0.0055 * face.smile * s * s, -0.0678 + 0.0065 * s * s, open);
  };
  const cap = (s: number, power: number, round: number) => Math.max(0, 1 - Math.abs(s) ** power) ** round;
  const gapTop = (x: number) => bend(x) + 0.0035 * open * cap(x / inner, 2.4, 0.5);
  const gapBottom = (x: number) => bend(x) - 0.02 * open * cap(x / inner, 2.2, 0.55);
  // Cupid's bow on top, one full cushion below.
  const rimTop = (s: number) => bend(s * outer) + lerp(0.014, 0.0165, open) * cap(s, 2.2, lerp(0.55, 0.62, open))
    + (0.0017 * bell(Math.abs(s) - 0.25, 0.15) - 0.0009 * bell(s, 0.1)) * (1 - 0.6 * open);
  const rimBottom = (s: number) => bend(s * outer) - lerp(0.0165, 0.033, open) * cap(s, lerp(2.2, 2.3, open), 0.56);
  // Columns are packed into the corners.
  const across = (t: number) => lerp(t * 2 - 1, Math.sin(Math.PI * (t - 0.5)), 0.7);

  /** Out from the skin across the lip: tucked in at the mouth, fullest near a third, flat again at the rim. */
  const swell = (r: number) => (r < 0.36 ? 0.6 + 0.4 * Math.sin((r / 0.36) * Math.PI / 2) : 1 - smoothstep(r, 0.36, 1));
  const lip = (top: boolean, color: Paint) => {
    const spot = (t: number, v: number) => {
      const s = across(t);
      const r = top ? v : 1 - v;      // 0 at the mouth, 1 at the rim
      const from: [number, number] = [s * inner, top ? gapTop(s * inner) : gapBottom(s * inner)];
      const x = lerp(from[0], s * outer, r);
      return { s, r, x, y: lerp(from[1], top ? rimTop(s) : rimBottom(s), r) };
    };
    builder.grid(36, 9, (t, v): Point => {
      const { s, r, x, y } = spot(t, v);
      // Both lips leave the mouth line at the same depth, or light gets in between them.
      const full = lerp(0.0055, top ? 0.0055 : 0.0072, smoothstep(r, 0, 0.36)) * (0.25 + 0.75 * cap(s, 3, 0.7));
      return [x, y, front(x, y, face) + 0.0003 + full * swell(r)];
    }, (t, v) => {
      const { s, r, x, y } = spot(t, v);
      const line = 1 - smoothstep(r, 0, lerp(0.12, 0.14, open));
      const skin = Math.max(smoothstep(r, 0.8, 1), lerp(0.6, 0.15, open) * smoothstep(Math.abs(s), 0.86, 1) * (1 - line));
      return blend(blend(color, paint.lipLine, line * lerp(1, 0.55, open)), paint.at(x, y), skin);
    });
  };

  // The inside and the teeth shrink to the mouth line when it closes.
  const sheet = (reach: number, cols: number, rows: number, y: (x: number, v: number) => number, lift: (x: number, v: number) => number, color: (x: number, v: number) => Paint) => {
    builder.grid(cols, rows, (t, v): Point => {
      const x = across(t) * reach;
      const high = y(x, v);
      return [x, high, front(x, high, face) + lift(x, v)];
    }, (t, v) => color(across(t) * reach, v));
  };
  sheet(inner, 30, 4, (x, v) => lerp(gapBottom(x), gapTop(x), v), () => lerp(-0.001, 0.0008, open), () => paint.inside);
  // One band of teeth, domed from side to side, with round ends and a round lower edge.
  const wide = 0.965 * inner;
  const tall = (x: number) => 0.0162 * open * cap(x / wide, 3.4, 0.4);
  sheet(wide, 30, 5, (x, v) => gapTop(x) - (1 - v) * tall(x),
    (x, v) => lerp(-0.001, 0.0011 + 0.0016 * cap(x / wide, 2, 1) + 0.0006 * Math.sin(Math.PI * v * 0.8), open),
    (x, v) => dim(paint.tooth, (v > 0.75 ? 0.9 : 1) * (1 - 0.14 * smoothstep(Math.abs(x) / wide, 0.6, 1))));
  lip(true, paint.lip);
  lip(false, paint.lipLow);
}
