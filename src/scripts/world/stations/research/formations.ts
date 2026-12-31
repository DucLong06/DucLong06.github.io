/**
 * formations.ts — formations two and three (beads on the loss curve, neurons of
 * the network) and the arcs the 48 cubes fly between all three.
 */
import { Color, Vector3 } from 'three';
import { clamp01, reach } from '../../motion';
import type { Colors } from '../../types';
import { newTile, type Tile } from './cells';
import { AT, CELLS, CURVE, LAYER_OF, NET_CENTRE, NET_POINTS, lossAt, lossY } from './layout';
import type { Matrix } from './matrix';

/** The light of a double pulse at a place along the network, in layers. */
export interface Beat { age: number; strength: number; swell: number }

export const beatLight = ({ age, strength }: Beat, place: number): number =>
  strength * (Math.exp(-(((place - age / 0.085) / 0.7) ** 2)) + (age > 0.28 ? 0.55 * Math.exp(-(((place - (age - 0.28) / 0.085) / 0.7) ** 2)) : 0));

export function createFormations(colors: Colors, matrix: Matrix) {
  const bead = new Color(colors.warm).multiplyScalar(1.2);
  const neuron = new Color(colors.cobalt).lerp(new Color(colors.accent), 0.3);
  const hot = new Color(colors.shell);
  const from = newTile();
  const to = newTile();
  const control = new Vector3();

  const loss = (n: number, out: Tile): Tile => {
    const u = n / (CELLS - 1);
    lossAt(u, out.at);
    out.size = 0.072;
    out.color.copy(bead);
    out.glow = 0.08;
    out.digit = -1;
    out.rim = out.spinX = out.spinY = 0;
    // Each bead lies along the curve.
    out.spinZ = Math.atan((lossY(u + 0.001) - lossY(u - 0.001)) / 0.002 / CURVE.width);
    return out;
  };

  const net = (n: number, beat: Beat, hover: number, out: Tile): Tile => {
    const light = clamp01(beatLight(beat, LAYER_OF[n]) + (hover === n ? 1 : 0));
    out.at.copy(NET_POINTS[n]).sub(NET_CENTRE).multiplyScalar(1 + 0.025 * beat.swell).add(NET_CENTRE);
    out.color.copy(neuron).lerp(hot, light);
    out.size = 0.12 * (1 + 0.45 * light);
    out.glow = 0.08 + 0.3 * light;
    out.digit = -1;
    out.rim = out.spinX = out.spinY = out.spinZ = 0;
    return out;
  };

  /** A quadratic arc from `a` to `b`, lifted and brought forward in the middle. */
  const fly = (a: Tile, b: Tile, k: number, up: number, near: number, out: Tile): Tile => {
    const s = reach(k);
    control.addVectors(a.at, b.at).multiplyScalar(0.5);
    control.y += up;
    control.z += near;
    out.at.copy(a.at).multiplyScalar((1 - s) ** 2).addScaledVector(control, 2 * s * (1 - s)).addScaledVector(b.at, s * s);
    out.color.copy(a.color).lerp(b.color, s);
    out.size = a.size + (b.size - a.size) * s;
    out.glow = a.glow + (b.glow - a.glow) * s;
    out.rim = 0;
    out.digit = k < 0.35 ? a.digit : -1;
    out.spinX = out.spinY = 0;
    out.spinZ = a.spinZ + (b.spinZ - a.spinZ) * s;
    return out;
  };

  /** Cell n at story second t. */
  return (n: number, t: number, picked: number, beat: Beat, hover: number, out: Tile): Tile => {
    if (t < AT.toLoss) return matrix.cell(n, t, picked, out);
    if (t < AT.toNet) {
      const k = clamp01((t - AT.toLoss - 0.025 * n) / 1.5);
      if (k >= 1) return loss(n, out);
      fly(matrix.cell(n, AT.toLoss, -1, from), loss(n, to), k, 0.35, 0.7, out);
      out.spinX = reach(k) * Math.PI * 2;
      return out;
    }
    const k = clamp01((t - AT.toNet - 0.1 * LAYER_OF[n]) / 1.3);
    if (k >= 1) return net(n, beat, hover, out);
    fly(loss(n, from), net(n, beat, -1, to), k, 0.2, 0.5, out);
    out.spinY = reach(k) * Math.PI;
    return out;
  };
}
