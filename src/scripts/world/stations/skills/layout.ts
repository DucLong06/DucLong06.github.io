/** layout.ts — where the machines, the crank, the button and the lever stand, and when each is started. */
export const SECONDS = 14;
/** story progress at which each group starts, in the order of the panel */
export const STARTS = [0.1, 0.3, 0.45, 0.58, 0.66, 0.74];
export const CRANK = { from: 0.08, to: 0.19, turns: 2.5, radius: 0.12 };
export const PRESS = 0.3;
export const PULL = 0.45;

export interface Spot { x: number; y: number; z: number }

export function createLayout(compact: boolean, enter: [number, number]) {
  // Plinth tops, in reading order.
  const machines: Spot[] = compact
    ? [[-0.72, 0.2, 0.5], [0.72, 0.2, 0.5], [-0.72, 1.35, -0.2], [0.72, 1.35, -0.2], [-0.72, 2.5, -0.9], [0.72, 2.5, -0.9]].map(([x, y, z]) => ({ x, y, z }))
    : [[-1.5, 0.35, 0.5], [0, 0.35, 0.5], [1.5, 0.35, 0.5], [-1.5, 1.55, -0.9], [0, 1.55, -0.9], [1.5, 1.55, -0.9]].map(([x, y, z]) => ({ x, y, z }));
  return {
    machines,
    scale: compact ? 1 : 1.08,
    /** the middle of the crank's wheel */
    crank: { x: enter[0] + 0.37, y: 1.06, z: 1.16 },
    button: compact ? { x: -0.1, y: 1.02, z: 1.1 } : { x: -0.7, y: 1.02, z: 1.1 },
    lever: compact ? { x: 0.2, z: 1.12 } : { x: 0.72, z: 1.12 },
  };
}
export type Layout = ReturnType<typeof createLayout>;
