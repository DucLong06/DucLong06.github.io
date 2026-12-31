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
  if (a < 0.8) return 0.13 - 0.022 * (a / 0.8) ** 2;
  if (a < 1.3) return lerp(0.108, 0.096, smoothstep(a, 0.8, 1.3));
  return lerp(0.096, 0.088, smoothstep(a, 1.3, 2.7));
}

/** 0 = plain skin, 1 = as black as the hair. */
export function fade(angle: number, y: number): number {
  const a = Math.abs(angle);
  // A faint shade reaches down the forehead first, so the front edge is soft.
  const top = 0.75 * smoothstep(y, hairline(a) - 0.004, hairline(a) + 0.008) + 0.25 * smoothstep(y, hairline(a) - 0.012, hairline(a) + 0.002);
  const behind = smoothstep(a, 1.9, 2.6);
  // Black before it reaches the shell, so the shell's edge does not show.
  const side = smoothstep(y, lerp(-0.008, -0.064, behind), lerp(hairline(Math.max(a, 1.1)) - 0.01, 0.074, behind));
  // The front edge leans forward as it rises, and meets the arch in a rounded corner.
  const edge = lerp(1.12, 0.9, smoothstep(y, 0.05, 0.108));
  return Math.max(top, side * smoothstep(a, edge - 0.13, edge + 0.11));
}

/**
 * Five or so broad locks swept from one side over the top to the other and back:
 * each is a soft ridge along a line of equal `across`, with a gentle S in it.
 * 0 between two locks, 1 on the ridge.
 */
function lock(x: number, z: number): number {
  const across = x * 0.55 + z * 0.84 + 0.007 * Math.sin((x * 0.84 - z * 0.55) * 36);
  return Math.sin((across / 0.04) * Math.PI) ** 2;
}

export function addHair(builder: Builder, tone: (shade: number) => [number, number, number]): void {
  // The grid asks for a point and then its shade, so the shade reuses what the point worked out.
  let shade = 1;
  const at = (u: number, v: number): Point => {
    const angle = (u * 2 - 1) * Math.PI;
    const a = Math.abs(angle);
    const facing = 1 - smoothstep(a, 0.55, 1.2);
    const y = lerp(hairline(a), CROWN_Y, v ** 1.15);
    const [x, h, z] = around(angle, y);
    const east = around(angle + 0.004, y);
    const low = around(angle, y - 0.0008);
    const e = [east[0] - x, east[1] - h, east[2] - z];
    const n = [x - low[0], h - low[1], z - low[2]];
    let normal = [e[1] * n[2] - e[2] * n[1], e[2] * n[0] - e[0] * n[2], e[0] * n[1] - e[1] * n[0]];
    const length = Math.hypot(...normal);
    normal = length > 1e-9 ? normal.map((part) => part / length) : [0, 1, 0];
    // Towards the pole the shell grows straight up, or the last ring makes a point.
    const top = smoothstep(y, 0.15, CROWN_Y);
    const grow = [normal[0] * (1 - top), lerp(normal[1], 1, top), normal[2] * (1 - top)];
    const unit = Math.hypot(...grow);
    // All columns meet at the pole, so whatever depends on the angle is gone before it.
    const open = 1 - smoothstep(y, 0.14, 0.172);
    const ridge = lock(x, z);
    // A calm dome, only a little fuller on one side.
    let thick = 0.019 + open * (0.004 * bell(angle + 0.3, 1.3, y - 0.15, 0.035) + 0.007 * (ridge - 0.5));
    thick *= 1 - 0.4 * Math.sin(angle) ** 2 * smoothstep(y, 0.11, 0.145) * open;
    // A wedge: nothing at the edge, rising quickly over the forehead and slowly out of the fade elsewhere.
    const rise = smoothstep(y - hairline(a), 0, lerp(0.075, 0.03, facing));
    thick = lerp(-0.0004, thick, rise);
    // At its edge the shell is exactly the black painted under it.
    shade = lerp(1, 0.6 + ridge, rise * open * lerp(smoothstep(y, 0.11, 0.15), 1, facing));
    return [x + (grow[0] / unit) * thick, y + (grow[1] / unit) * thick, z + (grow[2] / unit) * thick];
  };
  builder.grid(160, 34, at, () => tone(shade), true);
}
