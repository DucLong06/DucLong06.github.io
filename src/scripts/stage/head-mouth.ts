/**
 * head-mouth.ts — lips, teeth and the dark of the mouth, laid on the face for a
 * given expression like the rest of the features.
 */
import { MathUtils } from 'three';
import { blend, dim, type Palette } from './head-features';
import { bell, front, type Face, type Point } from './head-shape';
import type { Builder, Paint } from './mesh-builder';

const { clamp, lerp, smoothstep } = MathUtils;

/**
 * The mouth is a ring of lip round an opening. Calm, the opening is a line; in a
 * grin it is a wide crescent with sharp corners, and the lips go all the way round.
 */
export function addMouth(builder: Builder, face: Face, paint: Palette): void {
  const open = face.grin;
  const outer = lerp(0.041 + 0.001 * face.smile, 0.0545, open);
  const inner = lerp(0.038 + 0.001 * face.smile, 0.0505, open);
  const cap = (s: number, power: number, round: number) => Math.max(0, 1 - Math.abs(s) ** power) ** round;
  // The line through both corners: a little up at the ends, much more in a grin.
  const bend = (x: number) => {
    const s = x / lerp(outer, inner, open);
    return lerp(-0.0756 + (0.0008 + 0.0022 * face.smile) * s * s, -0.0632 + 0.003 * s * s, open);
  };
  const gapTop = bend;
  const gapBottom = (x: number) => bend(x) - 0.0215 * open * cap(x / inner, 2, 1);
  // A shallow bow on top, one full cushion below.
  const rimTop = (s: number) => bend(s * outer) + lerp(0.0145, 0.011, open) * cap(s, lerp(1.7, 2.2, open), lerp(0.8, 0.5, open))
    + (0.0012 * bell(Math.abs(s) - 0.25, 0.16) - 0.0007 * bell(s, 0.11)) * (1 - 0.5 * open);
  const rimBottom = (s: number) => gapBottom(s * inner) - lerp(0.0158, 0.0145, open) * cap(s, 1.9, 0.72);
  // Columns are packed into the corners.
  const across = (t: number) => lerp(t * 2 - 1, Math.sin(Math.PI * (t - 0.5)), 0.7);

  /** Out from the skin across the lip: tucked in at the mouth, fullest near a third, flat again at the rim. */
  const swell = (r: number) => (r < 0.36 ? 0.9 + 0.1 * Math.sin((r / 0.36) * Math.PI / 2) : 1 - smoothstep(r, 0.36, 0.86));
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
      const skin = Math.max(smoothstep(r, 0.64, 1), lerp(0.8, 0.15, open) * smoothstep(Math.abs(s), 0.8, 1) * (1 - line));
      return blend(blend(color, paint.lipLine, line * lerp(0.6, 0.3, open)), paint.at(x, y), skin);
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
  sheet(inner, 30, 4, (x, v) => lerp(gapBottom(x), gapTop(x), v), () => lerp(-0.001, 0.0006, open), () => paint.inside);
  // Teeth stop short of the corners, which stay dark: a band above, a thinner one below.
  const wide = 0.9 * inner;
  const gap = (x: number) => gapTop(x) - gapBottom(x);
  const ends = (x: number) => cap(x / wide, 4, 0.35);
  const dome = (x: number) => lerp(-0.001, 0.0011 + 0.0016 * cap(x / wide, 2, 1), open);
  const tooth = (x: number, shade: number) => dim(paint.tooth, shade * (1 - 0.25 * smoothstep(Math.abs(x) / wide, 0.55, 1)));
  sheet(wide, 30, 5, (x, v) => gapTop(x) - (1 - v) * Math.min(0.0115, 0.8 * gap(x)) * ends(x), dome, (x, v) => tooth(x, v > 0.75 ? 0.92 : 1));
  sheet(wide * 0.8, 20, 3, (x, v) => gapBottom(x) + v * clamp(-0.0785 + 1.5 * x * x - gapBottom(x), 0, 0.3 * gap(x)), (x) => dome(x) - 0.001 * open, (x) => tooth(x, 0.92));
  lip(true, paint.lip);
  lip(false, paint.lipLow);
}
