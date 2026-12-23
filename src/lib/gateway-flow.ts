/**
 * gateway-flow.ts — geometry of the hero diagram, shared by the static SVG
 * (Hero.astro), the 2D packets (scripts/gateway-packets.ts) and the 3D stage
 * (scripts/hero-stage/).
 * Everything is in a 0..1 box. Requests start spread out, squeeze through the
 * guardrail at GATE, and leave in two bundles, one per DGX Spark.
 */
export const LANES = 30;
export const GATE = 0.56;
/** the gate's middle and height, as shares of the box */
export const GATE_Y = 0.6;
export const GATE_SPAN = 0.32;

export const LEFT = [0.06, GATE - 0.05] as const;   // the squeeze
export const RIGHT = [GATE + 0.04, 0.86] as const;  // the split

/** Height of a lane before the gate, at the gate, and at its DGX Spark. */
export function levels(lane: number): [number, number, number] {
  const spread = lane / (LANES - 1);
  const half = LANES / 2;
  const spark = lane < half ? 0.24 : 0.76;
  const inBundle = (lane % half) / (half - 1) - 0.5;
  return [0.02 + 0.96 * spread, GATE_Y + (spread - 0.5) * GATE_SPAN * 0.8, spark + inBundle * 0.1];
}

const smoothstep = (t: number) => t * t * (3 - 2 * t);
const progress = (x: number, [from, to]: readonly [number, number]) => Math.min(1, Math.max(0, (x - from) / (to - from)));

/** Height of a lane at x. */
export function laneY(lane: number, x: number): number {
  const [start, gate, end] = levels(lane);
  return x < GATE
    ? start + (gate - start) * smoothstep(progress(x, LEFT))
    : gate + (end - gate) * smoothstep(progress(x, RIGHT));
}

/** The same lane as an SVG path. A cubic with its handles at thirds is exactly a smoothstep. */
export function lanePath(lane: number, w: number, h: number): string {
  const [start, gate, end] = levels(lane).map((y) => +(y * h).toFixed(1));
  const curve = ([from, to]: readonly [number, number], y0: number, y1: number) => {
    const third = (to - from) / 3;
    return `H${+(from * w).toFixed(1)}C${[from + third, y0 / h, from + 2 * third, y1 / h, to, y1 / h]
      .map((v, i) => +(v * (i % 2 ? h : w)).toFixed(1)).join(' ')}`;
  };
  return `M0 ${start}${curve(LEFT, start, gate)}${curve(RIGHT, gate, end)}H${w}`;
}
