/** blacklist-layout.ts — the measures of the two layouts. Net coordinates are the tilted group's own. */
import type { View } from '../types';

export const TILT = 0.12;   // back edge higher, so the whole net shows

export interface Layout {
  view: View;
  area: number;
  stand: { x: number; z: number; heading: number };
  net: { x: number; y: number; z: number; width: number; depth: number };
  grid: { columns: number; rows: number; jitter: number; dropAtFeet: boolean };
  hubs: { row: number; columns: number[] };
  /** corners (-1 or 1 on each axis) where the attack gets in */
  entries: [number, number][];
  docks: [number, number][];
  maxRed: number;
  hand: { from: [number, number, number]; to: [number, number, number] };
}

export const WIDE: Layout = {
  view: { center: [0.12, 0.68, 0], width: 4.9, height: 3.05, yaw: 0, pitch: 0.5 },
  area: 2.6,
  stand: { x: -1.5, z: -0.45, heading: 0.35 },
  net: { x: 0.55, y: 0.17, z: 0.05, width: 2.9, depth: 1.9 },
  grid: { columns: 8, rows: 5, jitter: 0.1, dropAtFeet: true },
  hubs: { row: 2, columns: [2, 4, 6] },
  entries: [[1, -1], [1, 1], [-1, 1]],
  docks: [[-1.3, 0.05], [-1.58, 0.28], [-1.3, 0.5], [-1.58, 0.72], [-1.3, 0.95]],
  maxRed: 14,
  hand: { from: [-1.28, 1.2, -0.16], to: [-0.93, 1.35, -0.5] },
};

export const COMPACT: Layout = {
  view: { center: [0, 0.8, 0], width: 3.25, height: 3.9, yaw: 0, pitch: 0.5 },
  area: 1.8,
  stand: { x: -0.7, z: -0.8, heading: 0.4 },
  net: { x: 0.08, y: 0.15, z: 0.6, width: 1.8, depth: 1.6 },
  grid: { columns: 5, rows: 4, jitter: 0.09, dropAtFeet: false },
  hubs: { row: 1, columns: [1, 3] },
  entries: [[1, -1], [1, 1]],
  docks: [[-1.0, 0.1], [-1.05, 0.52], [-1.0, 0.94]],
  maxRed: 8,
  hand: { from: [-0.55, 1.15, -0.42], to: [-0.12, 1.35, -0.78] },
};
