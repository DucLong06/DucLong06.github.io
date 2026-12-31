/** layout.ts — where the machines, the crank, the button and the lever stand, and when each is started.
 * He starts a column at a time: its front machine by hand, then points up at what stands above it. */
export const SECONDS = 14;
export const CRANK = { from: 0.08, to: 0.19, turns: 2.5, radius: 0.12 };

export interface Spot { x: number; y: number; z: number }

export function createLayout(compact: boolean, enter: [number, number]) {
  // Plinth tops, in reading order.
  const machines: Spot[] = compact
    ? [[-0.72, 0.2, 0.5], [0.72, 0.2, 0.5], [-0.72, 1.35, -0.2], [0.72, 1.35, -0.2], [-0.72, 2.5, -0.9], [0.72, 2.5, -0.9]].map(([x, y, z]) => ({ x, y, z }))
    : [[-1.5, 0.35, 0.5], [0, 0.35, 0.5], [1.5, 0.35, 0.5], [-1.5, 1.55, -0.9], [0, 1.55, -0.9], [1.5, 1.55, -0.9]].map(([x, y, z]) => ({ x, y, z }));
  return {
    /** story progress at which each group starts, in the order of the panel; columns run left to right */
    starts: compact ? [0.1, 0.49, 0.24, 0.62, 0.34, 0.74] : [0.1, 0.38, 0.61, 0.25, 0.49, 0.73],
    press: compact ? 0.48 : 0.37,
    /** the phone has two columns, so no lever */
    pull: compact ? null : 0.6,
    columns: compact ? 2 : 3,
    machines,
    scale: compact ? 1 : 1.08,
    /** the middle of the crank's wheel */
    crank: { x: enter[0] + (compact ? 0.37 : 0.45), y: 1.06, z: 1.16 },
    // Button and lever stand beside the gaps between columns, where he can stand next to them.
    button: compact ? { x: 0.28, y: 1.02, z: 1.12 } : { x: -0.4, y: 1.02, z: 1.12 },
    lever: { x: 1.1, z: 1.12 },
  };
}
export type Layout = ReturnType<typeof createLayout>;
