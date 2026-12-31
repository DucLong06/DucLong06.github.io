/**
 * head-hair.ts — short black hair: a shell over the top of the skull, and the
 * fade, which is paint on the skin so it has no edge.
 */
import { MathUtils } from 'three';
import { around, bell, CROWN_Y, type Point } from './head-shape';
import type { Builder } from './mesh-builder';

const { lerp, smoothstep } = MathUtils;

/** Where the shell starts, by angle from the nose: an arch over the forehead, then on round the back. */
function hairline(a: number): number {
  if (a < 0.8) return 0.124 - 0.018 * (a / 0.8) ** 2;
  if (a < 1.3) return lerp(0.106, 0.096, smoothstep(a, 0.8, 1.3));
  return lerp(0.096, 0.088, smoothstep(a, 1.3, 2.7));
}

/** 0 = plain skin, 1 = as black as the hair. */
export function fade(angle: number, y: number): number {
  const a = Math.abs(angle);
  const top = smoothstep(y, hairline(a) - 0.004, hairline(a) + 0.008);
  const behind = smoothstep(a, 1.9, 2.6);
  // Black before it reaches the shell, so the shell's edge does not show.
  const side = smoothstep(y, lerp(-0.008, -0.064, behind), lerp(hairline(Math.max(a, 1.1)) - 0.004, 0.078, behind));
  // The front edge leans forward as it rises, and meets the arch in a rounded corner.
  const edge = lerp(1.12, 0.9, smoothstep(y, 0.05, 0.108));
  return Math.max(top, side * smoothstep(a, edge - 0.13, edge + 0.11));
}

/** Broad locks over the forehead: angle, width, how far each comes down. */
const LOCKS = [[-0.52, 0.1, 0.0014], [-0.27, 0.13, 0.0028], [0.02, 0.09, 0.0017], [0.24, 0.14, 0.0025], [0.5, 0.08, 0.001]];

/** Hair runs from one side to the other and forward; strands are lines of equal `across`. */
const across = (x: number, z: number) => x * 0.6 + z * 0.8 + 0.006 * Math.sin((z * 0.6 - x * 0.8) * 38);
const strand = (p: number) => 0.5 + 0.5 * Math.sin((p / 0.019) * Math.PI * 2 + 1.7 * Math.sin(p * 95));
/** Overlapping locks: each rises slowly and drops fast onto the next. */
function step(p: number): number {
  const f = MathUtils.euclideanModulo(p / 0.047 + 0.25 * Math.sin(p * 61), 1);
  return smoothstep(f, 0, 0.8) * (1 - smoothstep(f, 0.8, 1));
}

export function addHair(builder: Builder, tone: (shade: number) => [number, number, number]): void {
  const spot = (u: number, v: number) => {
    const angle = (u * 2 - 1) * Math.PI;
    const a = Math.abs(angle);
    const facing = 1 - smoothstep(a, 0.55, 1);
    const locks = LOCKS.reduce((sum, [at, wide, drop]) => sum + drop * bell(angle - at, wide), 0);
    const ragged = (1 - facing) * (0.0028 * Math.sin(angle * 23) + 0.0018 * Math.sin(angle * 41 + 1));
    return { angle, a, facing, y: lerp(hairline(a) - locks * facing + ragged, CROWN_Y, v ** 1.15) };
  };
  // The grid asks for a point and then its shade, so the shade reuses what the point worked out.
  let last = { p: 0, show: 0 };
  const at = (u: number, v: number): Point => {
    const { angle, a, facing, y } = spot(u, v);
    const [x, h, z] = around(angle, y);
    const east = around(angle + 0.004, y);
    const low = around(angle, y - 0.0008);
    const e = [east[0] - x, east[1] - h, east[2] - z];
    const n = [x - low[0], h - low[1], z - low[2]];
    let normal = [e[1] * n[2] - e[2] * n[1], e[2] * n[0] - e[0] * n[2], e[0] * n[1] - e[1] * n[0]];
    const length = Math.hypot(...normal);
    normal = length > 1e-9 ? normal.map((part) => part / length) : [0, 1, 0];
    // At the front it grows up and back from the hairline, never out over the forehead.
    const rise = facing * (1 - smoothstep(y, 0.125, 0.17));
    const top = smoothstep(y, 0.172, CROWN_Y);
    const grow = [normal[0] * (1 - top), lerp(normal[1] + 0.85 * rise, 1, top), (normal[2] - 0.45 * rise) * (1 - top)];
    const unit = Math.hypot(...grow);
    const p = across(x, z);
    // At its edge the shell is exactly the black painted under it.
    last = { p, show: smoothstep(v, 0, 0.3) * lerp(smoothstep(y, 0.11, 0.15), 1, facing) };
    // Every column meets at the crown, so nothing there may depend on the angle.
    const open = 1 - smoothstep(y, 0.166, CROWN_Y);
    const lift = lerp(0.008, 0.018 * bell(angle + 0.15, 0.95, y - 0.154, 0.027), open);
    let thick = (0.0115 + lift) * (1 + open * (0.3 * step(p) + 0.14 * strand(p) - 0.22));
    // Nothing where the fade takes over.
    thick *= lerp(smoothstep(y - hairline(a), 0.002, 0.055), 1, facing);
    // Round over the top, and no bulge at the upper corners: together they make a dome.
    thick *= 1 - 0.3 * smoothstep(y, 0.166, CROWN_Y);
    thick *= 1 - 0.4 * Math.sin(angle) ** 2 * smoothstep(y, 0.11, 0.145) * open;
    thick = lerp(-0.0012, thick, smoothstep(v, 0, lerp(0.2, 0.3, facing)));
    return [x + (grow[0] / unit) * thick, y + (grow[1] / unit) * thick, z + (grow[2] / unit) * thick];
  };
  builder.grid(160, 34, at, () => tone(lerp(1, 0.65 + 1.3 * strand(last.p) ** 2 + 0.5 * step(last.p), last.show)), true);
}
