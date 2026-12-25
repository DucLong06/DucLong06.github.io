/** research-flight.ts — formations two and three (loss curve, network) and the flights between all three. */
import { Color, Vector3 } from 'three';
import type { Colors } from '../types';
import { copyTile, newTile, type Tile } from './research-cells';
import { AT, CELLS, LAYER_OF, PERIOD, bump, clamp01, smoother, type Layout } from './research-layout';
import type { Matrix, MatrixFrame } from './research-matrix';

/** The two pulses of a beat, as [seconds after the beat starts, strength]. */
const PULSES = [[0, 1], [0.28, 0.55]];
const LAYER_TIME = 0.075;

export interface Heart { pulses: [number, number][]; swell: number }

/** Where the heartbeat is: each pulse's place (in layers) and strength. */
export function heartAt(t: number, out: Heart): Heart {
  const beating = t >= AT.beat && t < AT.toMatrix;
  const beat = (t - AT.beat) % PERIOD;
  PULSES.forEach(([delay, strength], i) => {
    const age = beat - delay;
    out.pulses[i][0] = age / LAYER_TIME;
    out.pulses[i][1] = beating && age >= 0 ? strength : 0;
  });
  out.swell = beating ? Math.exp(-(((beat - 0.12) / 0.1) ** 2)) : 0;
  return out;
}

export const newHeart = (): Heart => ({ pulses: [[0, 0], [0, 0]], swell: 0 });

/** Light of the pulses at a place along the network, in layers. */
export const beatLight = ({ pulses }: Heart, place: number): number =>
  pulses.reduce((sum, [at, strength]) => sum + strength * Math.exp(-(((place - at) / 0.7) ** 2)), 0);

/** How far down the curve the marker is, as a (fractional) cell number. */
export const markerAt = (t: number): number => (CELLS - 1) * (1 - (1 - clamp01((t - AT.marker) / (AT.converged - AT.marker))) ** 2);

/** The two pulses that say it has converged. */
export const settled = (t: number): number => bump((t - AT.converged) / 0.5) + bump((t - AT.converged - 0.55) / 0.5);

export function createFlight(layout: Layout, colors: Colors, matrix: Matrix) {
  const idle = new Color(colors.lineStrong).lerp(new Color(colors.muted), 0.25);
  const passed = new Color(colors.accent);
  const neuron = new Color(colors.cobalt);
  const hot = new Color(colors.accent).multiplyScalar(1.3);
  const from = newTile();
  const to = newTile();
  const heart = newHeart();
  const control = new Vector3();
  const still: MatrixFrame = { t: 0, run: 0, hover: -1 };

  const loss = (n: number, t: number, out: Tile): Tile => {
    out.at.copy(layout.lossPoints[n]);
    const reached = t >= AT.marker ? clamp01(markerAt(t) - n + 1) : 0;
    const done = n >= CELLS - 10 ? settled(t) : 0;
    out.color.copy(idle).lerp(passed, reached);
    out.size = layout.loss.size * (1 + 0.7 * done);
    out.glow = 0.22 * reached + 0.6 * done;
    out.digit = -1; out.ink = out.rim = out.spinX = out.spinY = 0;
    return out;
  };

  const net = (n: number, t: number, out: Tile, hover: number): Tile => {
    const light = beatLight(heartAt(t, heart), LAYER_OF[n]) + (hover === n ? 1 : 0);
    out.at.copy(layout.netPoints[n]).sub(layout.netCentre).multiplyScalar(1 + 0.012 * heart.swell).add(layout.netCentre);
    out.color.copy(neuron).lerp(hot, clamp01(light));
    out.size = layout.net.size * (1 + 0.45 * clamp01(light));
    out.glow = 0.3 + 0.75 * clamp01(light);
    out.digit = -1; out.ink = out.rim = out.spinX = out.spinY = 0;
    return out;
  };

  /** A quadratic Bezier from `a` to `b` through the middle of the way, lifted. */
  const fly = (a: Tile, b: Tile, k: number, [up, near]: number[], out: Tile): Tile => {
    const s = smoother(k);
    control.addVectors(a.at, b.at).multiplyScalar(0.5);
    control.y += up;
    control.z += near;
    out.at.copy(a.at).multiplyScalar((1 - s) ** 2).addScaledVector(control, 2 * s * (1 - s)).addScaledVector(b.at, s * s);
    out.color.copy(a.color).lerp(b.color, s);
    out.size = a.size + (b.size - a.size) * s;
    out.glow = a.glow + (b.glow - a.glow) * s;
    out.rim = a.rim + (b.rim - a.rim) * s;
    out.digit = k < 0.5 ? a.digit : b.digit;
    out.ink = k < 0.5 ? a.ink * (1 - clamp01(k / 0.25)) : b.ink * clamp01((k - 0.75) / 0.25);
    out.spinX = out.spinY = 0;
    return out;
  };

  /** Cell n at any second of the loop. `frame.t` is 0..30. */
  const cell = (n: number, frame: MatrixFrame, hoverNeuron: number, out: Tile): Tile => {
    const { t, run } = frame;
    if (t < AT.toLoss) return matrix.cell(n, frame, out);
    still.run = run;
    if (t < AT.toNet) {
      const k = clamp01((t - AT.toLoss - 0.02 * n) / 1.1);
      if (k >= 1) return loss(n, t, out);
      still.t = AT.toLoss;
      fly(matrix.cell(n, still, from), loss(n, t, to), k, layout.lift.toLoss, out);
      out.spinX = smoother(k) * Math.PI * 2;
      return out;
    }
    if (t < AT.toMatrix) {
      const k = clamp01((t - AT.toNet - 0.18 * LAYER_OF[n]) / 1.1);
      if (k >= 1) return net(n, t, out, hoverNeuron);
      fly(loss(n, AT.toNet, from), net(n, t, to, -1), k, layout.lift.toNet, out);
      out.spinY = smoother(k) * Math.PI;
      return out;
    }
    const k = clamp01((t - AT.toMatrix - 0.015 * (CELLS - 1 - n)) / 1.2);
    still.t = 0;
    still.run = 0;                        // the next loop is A x B again
    if (k >= 1) return matrix.cell(n, still, out);
    fly(net(n, AT.toMatrix, from, -1), matrix.cell(n, still, to), k, layout.lift.toMatrix, out);
    out.spinY = Math.PI * (1 + smoother(k));
    return out;
  };

  const snapshot = Array.from({ length: CELLS }, newTile);
  return {
    cell,
    /** Remembers where every cell is, for a poke. */
    remember(n: number, tile: Tile): void { copyTile(tile, snapshot[n]); },
    /** Poke: from wherever cell n was back to the matrices, `k` seconds into a 1.2 s flight. */
    home(n: number, k: number, run: number, out: Tile): Tile {
      still.t = 0;
      still.run = run;
      const a = snapshot[n];
      fly(a, matrix.cell(n, still, to), clamp01(k / 1.2), layout.lift.toMatrix, out);
      // Result cells empty one diagonal after another before anything else reads as new.
      if (n >= 32) out.color.copy(a.color).lerp(to.color, smoother(clamp01((k - 0.07 * ((n & 3) + ((n >> 2) & 3))) / 0.4)));
      return out;
    },
  };
}
export type Flight = ReturnType<typeof createFlight>;
