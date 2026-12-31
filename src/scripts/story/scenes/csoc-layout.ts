/** csoc-layout.ts — the measures of the two layouts, shared by the set, the traffic and the timeline. */
export const BELT_Z = [-0.1, 0.2, 0.5, 0.8, 1.1];
export const BELT_TOP = 0.48;
/** The second of each sweep at which a block of this belt is under the hand. */
export const CROSS_AT = [1.05, 0.9, 1.15, 0.95, 1.1];
export const CROSS_X = -0.27;
export const SPARK_Z = [0.1, 0.9];
export const SPARK_OF_BELT = [0, 0, 0, 1, 1];

export interface Layout {
  from: number;
  to: number;
  /** block spacing in metres, and speed in metres a second: one block a second */
  step: number;
  paneX: number;
  sparkX: number;
}

export const WIDE: Layout = { from: -4.35, to: 2.4, step: 0.45, paneX: 1, sparkX: 2.7 };
export const COMPACT: Layout = { from: -1.82, to: 0.9, step: 0.34, paneX: 0.68, sparkX: 1.12 };
