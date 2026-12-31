/**
 * matrix.ts — formation one, A x B = C: which cells are lit at a moment, and the
 * copies of a row and a column that meet, multiply, add up and fly into C.
 */
import { Color, Vector3 } from 'three';
import { clamp01, phase, reach, spring } from '../../motion';
import type { Colors } from '../../types';
import { newTile, type Tile, type Tiles } from './cells';
import { AT, CELL, MATRICES, SLOW_LENGTH, STEP, STRIP, bump, doneAt, matrixAt } from './layout';

/** The slow cell being worked on at story second t: column and seconds into it. */
export function slowAt(t: number): { col: number; s: number } | null {
  const col = AT.slow.findIndex((start) => t >= start && t < start + SLOW_LENGTH);
  return col < 0 ? null : { col, s: t - AT.slow[col] };
}

export function createMatrix(colors: Colors) {
  const rest = new Color(colors.cobalt).lerp(new Color(colors.bg), 0.12);
  const dimmed = new Color(colors.cobalt).lerp(new Color(colors.bg), 0.5);
  const active = new Color(colors.accent);
  const empty = new Color(colors.metal).multiplyScalar(0.42);
  const done = new Color(colors.shell);

  /** Light on every row of A (0..3) and column of B (4..7), once per frame. */
  const lines = new Float32Array(8);
  let strongest = 0;

  const lightOf = (i: number, j: number, t: number): number => {
    if (i === 0 && j < 3) return reach(phase(t - AT.slow[j], 0, 0.15)) * (1 - reach(phase(t - AT.slow[j], STEP.land - 0.1, STEP.land)));
    return 0.7 * bump((t - doneAt(i, j) + 0.45) / 0.55);
  };

  /** `picked` is the hovered cell of C (4 row + col) or -1. */
  const prepare = (t: number, picked: number) => {
    lines.fill(0);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const k = picked >= 0 ? Number(picked === i * 4 + j) : lightOf(i, j, t);
      lines[i] = Math.max(lines[i], k);
      lines[4 + j] = Math.max(lines[4 + j], k);
    }
    strongest = picked >= 0 || slowAt(t) ? Math.max(...lines) : 0;
  };

  /** Cell n = 16 m + 4 col + row. */
  const cell = (n: number, t: number, picked: number, out: Tile): Tile => {
    const m = n >> 4;
    const col = (n >> 2) & 3;
    const row = n & 3;
    matrixAt(m, row, col, out.at);
    // The cells settle into their places as the story starts.
    out.at.y += 0.05 * (1 - spring(t - 0.05 * (row + col), 2.2, 0.4));
    out.size = CELL;
    out.digit = MATRICES[m][row][col];
    out.rim = out.spinX = out.spinY = out.spinZ = 0;
    if (m < 2) {
      // While its copy is away a source cell is a blank socket, so no digit is ever read twice.
      const slow = picked >= 0 ? null : slowAt(t);
      if (slow && slow.s >= STEP.go && slow.s < STEP.merge && (m ? col === slow.col : row === 0)) {
        out.color.copy(empty);
        out.digit = -1;
        out.size *= 0.82;
        out.at.z -= 0.08;
        out.glow = 0;
        return out;
      }
      const lit = lines[m ? 4 + col : row];
      out.color.copy(rest).lerp(dimmed, clamp01(strongest * 1.6 - lit)).lerp(active, clamp01(lit));
      out.size *= 1 + 0.06 * lit;
      out.at.z += 0.07 * lit;
      out.glow = 0.4 * lit * lit;
      return out;
    }
    const mine = picked === row * 4 + col;
    const since = t - doneAt(row, col);
    if (since < 0 && !mine) {
      const waiting = lightOf(row, col, t);
      out.color.copy(empty);
      out.digit = -1;
      out.rim = 0.25 + 0.75 * clamp01(waiting * 1.5);
      out.glow = 0.3 * waiting;
      return out;
    }
    out.color.copy(done);
    if (picked >= 0 && !mine) out.color.lerp(dimmed, 0.6);
    else if (mine) out.color.copy(active);
    out.spinX = mine ? 0 : (spring(since, 2.6, 0.55) - 1) * Math.PI;    // flips over to show the sum
    out.size *= 1 + 0.2 * bump(since / 0.45) + (mine ? 0.12 : 0);
    out.at.z += (mine ? 0.1 : 0) - 0.06 * bump(since / 0.25);
    out.glow = mine ? 0.6 : 0.04 + 0.6 * bump(since / 0.7);
    return out;
  };

  const chip = newTile();
  const from = new Vector3();
  const to = new Vector3();
  const put = (chips: Tiles, slot: number, color: Color, size: number, digit: number) => {
    chip.color.copy(color);
    chip.size = size;
    chip.digit = digit;
    chip.glow = 0.25;
    chip.rim = 1;                     // tells a flying copy from the cell it left
    chips.set(slot, chip);
  };

  /** Row 0 of A slides down to the strip, column `col` of B comes down to meet it, pair by pair. */
  const work = (chips: Tiles, col: number, s: number): number => {
    const [left, right, result] = MATRICES;
    const { x, y, z, step, half } = STRIP;
    let used = 0;
    if (s >= STEP.go && s < STEP.merge) {
      const move = reach(phase(s, STEP.go, STEP.pair));
      const merge = phase(s, STEP.merge - 0.14, STEP.merge) ** 2;
      for (let k = 0; k < 4; k++) for (const side of [-1, 1]) {
        if (side < 0) matrixAt(0, 0, k, from);
        else matrixAt(1, k, col, from);
        to.set(x + (k - 1.5) * step + side * half * (1 - merge), y, z);
        chip.at.lerpVectors(from, to, move);
        chip.at.z += Math.sin(move * Math.PI) * (side < 0 ? 0.45 : 0.3);
        const small = Math.min(1, 1.6 * Math.sin(move * Math.PI));
        const size = CELL * (1 - 0.14 * move - 0.5 * small);
        // Small and blank on the way, or it would cover the digits it passes; blank again
        // once the two cubes overlap: "1" over "1" would read as 11.
        const apart = small < 0.35 && 2 * half * (1 - merge) >= size;
        put(chips, used++, side < 0 ? active : done, size, !apart ? -1 : side < 0 ? left[0][k] : right[k][col]);
      }
    } else if (s >= STEP.merge && s < STEP.sum) {
      const gather = phase(s, STEP.gather, STEP.sum) ** 2;
      for (let k = 0; k < 4; k++) {
        chip.at.set(x + (k - 1.5) * step * (1 - gather), y, z + 0.012 * k);
        put(chips, used++, active, CELL * 1.1 * spring(s - STEP.merge, 4, 0.45), step * (1 - gather) < CELL ? -1 : left[0][k] * right[k][col]);
      }
    } else if (s >= STEP.sum && s < STEP.land) {
      const fly = reach(phase(s, STEP.fly, STEP.land));
      matrixAt(2, 0, col, to);
      chip.at.lerpVectors(from.set(x, y, z), to, fly);
      chip.at.z += Math.sin(fly * Math.PI) * 0.5;
      put(chips, used++, done, CELL * (1.45 * spring(s - STEP.sum, 4, 0.4) - 0.45 * fly), result[0][col]);
    }
    return used;
  };

  /** The sum of a hovered cell, held still under the matrices. */
  const explain = (chips: Tiles, picked: number): number => {
    const [left, right] = MATRICES;
    const { x, y, z, step } = STRIP;
    const row = picked >> 2;
    const col = picked & 3;
    for (let k = 0; k < 4; k++) {
      chip.at.set(x + (k - 1.5) * step, y, z);
      put(chips, k, active, CELL * 1.1, left[row][k] * right[k][col]);
    }
    return 4;
  };

  /** The other cells: one spark from the row and one from the column, no digits. */
  const sparks = (chips: Tiles, t: number, used: number): number => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      if (i === 0 && j < 3) continue;
      const k = phase(t, doneAt(i, j) - 0.45, doneAt(i, j));
      if (k <= 0 || k >= 1) continue;
      matrixAt(2, i, j, to);
      for (const m of [0, 1]) {
        if (m) matrixAt(1, 3, j, from);
        else matrixAt(0, i, 3, from);
        chip.at.lerpVectors(from, to, k * k);
        chip.at.z += Math.sin(k * Math.PI) * (0.3 + 0.15 * m);
        put(chips, used++, m ? done : active, CELL * 0.34, -1);
      }
    }
    return used;
  };

  return {
    prepare,
    cell,
    chips(chips: Tiles, t: number, picked: number): void {
      let used = 0;
      if (picked >= 0) used = explain(chips, picked);
      else if (t < AT.toLoss) {
        const slow = slowAt(t);
        if (slow) used = work(chips, slow.col, slow.s);
        used = sparks(chips, t, used);
      }
      chips.commit(used);
    },
  };
}
export type Matrix = ReturnType<typeof createMatrix>;
