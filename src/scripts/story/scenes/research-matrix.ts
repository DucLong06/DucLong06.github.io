/** research-matrix.ts — formation one: A x B = C. Which cells are lit at a moment, and the numbers in the air. */
import { Color, Vector3 } from 'three';
import { pop, ramp } from '../kit';
import type { Colors } from '../types';
import { newTile, type Tile, type Tiles } from './research-cells';
import { PRODUCTS, SLOW, SLOW_LENGTH, STEP, WAVE, AT, bump, cellIndex, clamp01, type Layout } from './research-layout';

export interface MatrixFrame {
  t: number;
  run: number;          // 0 = A x B, 1 = B x A
  hover: number;        // index 0..15 (4 row + col) of the result cell under the pointer, or -1
}

/** When C[row][col] shows its sum. */
export function doneAt(row: number, col: number): number {
  return row === 0 && col < 3 ? SLOW[col] + STEP.land : WAVE.from + WAVE.gap * (row + col - 1) + WAVE.flight;
}

/** The slow cell being worked on, as { col, s seconds into it }. */
export function slowAt(t: number): { col: number; s: number } | null {
  const col = SLOW.findIndex((start) => t >= start && t < start + SLOW_LENGTH);
  return col < 0 ? null : { col, s: t - SLOW[col] };
}

/** How strongly row i of A and column j of B are lit (0..1) for the computation of C[i][j]. */
function lightOf(i: number, j: number, t: number): number {
  if (i === 0 && j < 3) {
    const s = t - SLOW[j];
    return ramp(s, 0, 0.3) * (1 - ramp(s, STEP.land, SLOW_LENGTH));
  }
  const since = t - (doneAt(i, j) - WAVE.flight);        // a short, faint blink: gone before the next diagonal
  return 0.35 * ramp(since, 0, 0.1) * (1 - ramp(since, 0.25, WAVE.gap));
}
export function createMatrix(layout: Layout, colors: Colors) {
  const rest = new Color(colors.lineStrong);
  const dimmed = new Color(colors.bg).lerp(rest, 0.45);
  const active = new Color(colors.cobalt);
  const empty = new Color(colors.raised).lerp(rest, 0.12);
  const done = new Color(colors.accent);
  const { size } = layout.matrix;

  /** Light on every row of A (0..3) and column of B (4..7), refreshed once per frame. */
  const lines = new Float32Array(8);
  let strongest = 0;

  const prepare = ({ t, hover }: MatrixFrame) => {
    lines.fill(0);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const k = hover >= 0 ? Number(hover === i * 4 + j) : lightOf(i, j, t);
      lines[i] = Math.max(lines[i], k);
      lines[4 + j] = Math.max(lines[4 + j], k);
    }
    strongest = hover >= 0 || slowAt(t) ? Math.max(...lines) : 0;   // the wave dims nothing
  };

  const cell = (n: number, { t, run, hover }: MatrixFrame, out: Tile): Tile => {
    const m = n >> 4;
    const col = (n >> 2) & 3;
    const row = n & 3;
    const value = PRODUCTS[run][m][row][col];
    layout.matrixAt(m, row, col, out.at);
    out.size = size; out.digit = value; out.ink = 1; out.rim = 0; out.spinX = out.spinY = 0;
    if (m < 2) {
      const lit = lines[m ? 4 + col : row];
      out.color.copy(rest).lerp(dimmed, clamp01(strongest * 1.6 - lit)).lerp(active, lit);
      out.size *= 1 + 0.08 * lit;
      out.at.z += 0.04 * lit;
      out.glow = 0.55 * lit * lit;
      return out;
    }
    const picked = hover === row * 4 + col;
    const since = t - doneAt(row, col);
    const sweep = bump((t - AT.sweep - 0.07 * (row + col)) / 0.35);
    if (since < 0 && !picked) {
      const waiting = lightOf(row, col, t);
      out.color.copy(empty);
      out.ink = 0;
      out.rim = clamp01(waiting * 1.7);
      out.glow = 0.12 * out.rim;
      return out;
    }
    const k = picked ? 1 : clamp01(since / 0.35);
    out.color.copy(done);
    if (hover >= 0 && !picked) out.color.lerp(dimmed, 0.6);
    out.spinX = (pop(k) - 1) * Math.PI;                    // flips over to show the sum
    out.size *= 1 + 0.22 * bump(since / 0.45) + 0.12 * sweep + (picked ? 0.14 : 0);
    out.at.z += picked ? 0.06 : 0;
    out.glow = picked ? 0.7 : 0.07 + 0.55 * bump(since / 0.7) + 0.4 * sweep;
    return out;
  };

  const chip = newTile();
  const from = new Vector3();
  const to = new Vector3();
  const meet = new Vector3();
  const put = (chips: Tiles, slot: number, at: Vector3, color: Color, scale: number, digit: number) => {
    chip.at.copy(at);
    chip.color.copy(color);
    chip.size = size * scale;
    chip.digit = digit;
    chip.ink = 1;
    chip.glow = 0.35;
    chip.rim = 1;                                  // tells a flying number from the cell it left
    chips.set(slot, chip);
  };

  /**
   * The slow cell, written out under the matrices: the row and the column come down as four "a x b",
   * each pair becomes its product, the products gather into the sum, and the sum flies into C.
   */
  const slowChips = (chips: Tiles, { run }: MatrixFrame, col: number, s: number, at: Vector3): number => {
    const [left, right, result] = PRODUCTS[run];
    const { y, half, step } = layout.strip;
    let used = 0;
    if (s >= STEP.lift && s < STEP.product) {
      const move = ramp(s, STEP.lift, STEP.pair);
      const merge = ramp(s, STEP.merge, STEP.product);
      for (let k = 0; k < 4; k++) for (const side of [-1, 1]) {
        layout.matrixAt(side < 0 ? 0 : 1, side < 0 ? 0 : k, side < 0 ? k : col, from);
        to.set(layout.matrix.cx + (k - 1.5) * step + side * half * (1 - merge), y, 0.08);
        at.lerpVectors(from, to, move);
        at.z += Math.sin(move * Math.PI) * 0.3;
        put(chips, used++, at, active, 1, side < 0 ? left[0][k] : right[k][col]);
      }
    } else if (s >= STEP.product && s < STEP.sum) {
      const gather = clamp01((s - STEP.gather) / (STEP.sum - STEP.gather)) ** 2;
      for (let k = 0; k < 4; k++) {
        at.set(layout.matrix.cx + (k - 1.5) * step * (1 - gather), y, 0.08 + 0.01 * k);
        put(chips, used++, at, done, pop((s - STEP.product) / 0.2), left[0][k] * right[k][col]);
      }
    } else if (s >= STEP.sum && s < STEP.land) {
      const fly = ramp(s, STEP.fly, STEP.land);
      from.set(layout.matrix.cx, y, 0.12);
      at.lerpVectors(from, layout.matrixAt(2, 0, col, to), fly);
      at.z += Math.sin(fly * Math.PI) * 0.4;
      put(chips, used++, at, done, pop((s - STEP.sum) / 0.18) * (1.3 - 0.3 * fly), result[0][col]);
    }
    return used;
  };

  /** A wave cell: one spark from its row and one from its column, no digits. */
  const waveChips = (chips: Tiles, t: number, used: number, at: Vector3): number => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      if (i === 0 && j < 3) continue;
      const k = (t - (doneAt(i, j) - WAVE.flight)) / WAVE.flight;
      if (k <= 0 || k >= 1) continue;
      layout.matrixAt(2, i, j, to);
      for (const m of [0, 1]) {
        layout.matrixAt(m, m ? 1.5 : i, m ? j : 1.5, from);
        at.lerpVectors(from, to, k * k);
        at.z += Math.sin(k * Math.PI) * (0.25 + 0.15 * m);
        put(chips, used++, at, m ? done : active, 0.38, -1);
      }
    }
    return used;
  };

  const at = new Vector3();
  return {
    prepare,
    cell,
    chips(chips: Tiles, frame: MatrixFrame): void {
      const { t, hover } = frame;
      let used = 0;
      if (t >= 0 && t < AT.toLoss && hover < 0) {
        const slow = slowAt(t);
        if (slow) used = slowChips(chips, frame, slow.col, slow.s, at);
        used = waveChips(chips, t, used, at);
      }
      chips.commit(used);
    },
  };
}
export type Matrix = ReturnType<typeof createMatrix>;
