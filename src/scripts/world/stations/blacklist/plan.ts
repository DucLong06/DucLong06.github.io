/**
 * plan.ts — who walks where and when, worked out once. Each crawler has one long
 * path over the edges and a timetable along it, so any second can be replayed.
 */
import { clamp01, phase } from '../../motion';
import { SECONDS, type Graph, type Layout } from './graph';

export const LAUNCH = 0.195 * SECONDS;   // the cart tips the crawlers out
export const LAND = 0.225 * SECONDS;
const SWEPT = 0.70 * SECONDS;
const GATHER = 0.74 * SECONDS;
export const BURST = 0.785 * SECONDS;
const SPEED = 1.1;
const CLAMP = 0.5;
const SHORT = 0.24;                       // stands this far from a node's middle

interface Run { t0: number; t1: number; s0: number; s1: number }
export interface Clamp { t0: number; t1: number; node: number }
export interface Path { x: number[]; z: number[]; s: number[] }
export interface Crawl { path: Path; runs: Run[]; clamps: Clamp[] }

export function push(path: Path, x: number, z: number): void {
  const n = path.x.length;
  const s = n ? path.s[n - 1] + Math.hypot(x - path.x[n - 1], z - path.z[n - 1]) : 0;
  path.x.push(x); path.z.push(z); path.s.push(s);
}

/** Point `s` metres along a path, into out[0] = x, out[1] = z; runs straight on past either end. */
export function along(path: Path, s: number, out: number[]): number[] {
  let i = 1;
  while (i < path.s.length - 1 && path.s[i] < s) i++;
  const k = (s - path.s[i - 1]) / (path.s[i] - path.s[i - 1] || 1);
  out[0] = path.x[i - 1] + (path.x[i] - path.x[i - 1]) * k;
  out[1] = path.z[i - 1] + (path.z[i] - path.z[i - 1]) * k;
  return out;
}

/** Metres walked at story second `t`: each run starts and ends gently, and goes steadily between. */
export function walked(crawl: Crawl, t: number): number {
  let s = 0;
  for (const run of crawl.runs) {
    if (t <= run.t0) break;
    const u = phase(t, run.t0, run.t1);
    const e = 0.15;
    const k = u < e ? (u * u) / (2 * e) : u > 1 - e ? 1 - e - (1 - u) ** 2 / (2 * e) : u - e / 2;
    s = run.s0 + (run.s1 - run.s0) * clamp01(k / (1 - e));
  }
  return s;
}

export function plan(graph: Graph, area: Layout) {
  const { nodes, way, sick } = graph;
  const crawlers: (Crawl & { node: number; free: number })[] = Array.from({ length: area.crawlers }, (_, i) => {
    const path: Path = { x: [], z: [], s: [] };
    const x = area.bar + 1.45;
    const z = 1.2 + (i - (area.crawlers - 1) / 2) * 0.34;
    push(path, x - 0.3, z);
    push(path, x, z);
    let node = 1;
    for (let n = 2; n < nodes.length; n++) if (Math.hypot(nodes[n].x - x, nodes[n].z - z) < Math.hypot(nodes[node].x - x, nodes[node].z - z)) node = n;
    return { path, runs: [{ t0: LAND, t1: LAND + 0.3, s0: 0, s1: 0.3 }], clamps: [], node, free: LAND + 0.3 + i * 0.12 };
  });

  /** Sends a crawler from where it is to `short` of node `to`; returns the seconds it takes. */
  const send = (c: (typeof crawlers)[number], to: number, endX: number, endZ: number) => {
    const s0 = c.path.s[c.path.s.length - 1];
    const route = way(c.node, to);
    for (let k = 0; k < route.length - 1; k++) push(c.path, nodes[route[k]].x, nodes[route[k]].z);
    push(c.path, endX, endZ);
    c.node = to;
    return { s0, s1: c.path.s[c.path.s.length - 1] };
  };
  const stand = (c: (typeof crawlers)[number], to: number) => {
    const route = way(c.node, to);
    const from = route.length > 1 ? route[route.length - 2] : -1;
    const ax = from < 0 ? c.path.x[c.path.x.length - 1] : nodes[from].x;
    const az = from < 0 ? c.path.z[c.path.z.length - 1] : nodes[from].z;
    const d = Math.hypot(ax - nodes[to].x, az - nodes[to].z) || 1;
    return [nodes[to].x + ((ax - nodes[to].x) / d) * SHORT, nodes[to].z + ((az - nodes[to].z) / d) * SHORT] as const;
  };

  // The one that is free first takes the nearest bad node, leaning to the left, so the clean side grows as one.
  const left = new Set(sick.slice(1));
  while (left.size) {
    const c = crawlers.reduce((a, b) => (b.free < a.free ? b : a));
    const x = c.path.x[c.path.x.length - 1];
    const z = c.path.z[c.path.z.length - 1];
    let to = -1;
    let best = Infinity;
    for (const n of left) {
      const score = Math.hypot(nodes[n].x - x, nodes[n].z - z) + 2 * (nodes[n].x - area.x0);
      if (score < best) { best = score; to = n; }
    }
    left.delete(to);
    const [ex, ez] = stand(c, to);
    const leg = send(c, to, ex, ez);
    const arrive = c.free + Math.max(0.25, (leg.s1 - leg.s0) / SPEED);
    c.runs.push({ t0: c.free, t1: arrive, ...leg });
    c.clamps.push({ t0: arrive, t1: arrive + CLAMP, node: to });
    c.free = arrive + CLAMP;
  }

  // Squeeze or stretch the sweep so the last shell goes at 0.70.
  const end = Math.max(...crawlers.map((c) => c.free));
  const fit = (t: number) => LAND + ((t - LAND) * (SWEPT - LAND)) / (end - LAND);
  const crack = nodes.map(() => Infinity);
  for (const c of crawlers) {
    for (const run of c.runs) { run.t0 = fit(run.t0); run.t1 = fit(run.t1); }
    for (const clamp of c.clamps) { clamp.t0 = fit(clamp.t0); clamp.t1 = fit(clamp.t1); crack[clamp.node] = clamp.t1; }
    c.free = fit(c.free);
  }

  // Three of them take the big hub between them.
  const hub = nodes[0];
  const near = [...crawlers].sort((a, b) => Math.hypot(a.path.x.at(-1)! - hub.x, a.path.z.at(-1)! - hub.z) - Math.hypot(b.path.x.at(-1)! - hub.x, b.path.z.at(-1)! - hub.z)).slice(0, 3);
  // Sorted left to right, so their ways in do not cross.
  near.sort((a, b) => a.path.x.at(-1)! - b.path.x.at(-1)!);
  const places = [[-0.62, 0.12], [0.02, 0.64], [0.62, 0.1]];
  const pullers = near.map((c, k) => {
    const [dx, dz] = places[k];
    const leg = send(c, 0, hub.x + dx, hub.z + dz);
    // The last step is straight at the hub, so it ends up facing it.
    c.path.x.pop(); c.path.z.pop(); c.path.s.pop();
    push(c.path, hub.x + dx * 1.35, hub.z + dz * 1.35);
    push(c.path, hub.x + dx, hub.z + dz);
    leg.s1 = c.path.s[c.path.s.length - 1];
    c.runs.push({ t0: c.free, t1: GATHER, ...leg });
    c.clamps.push({ t0: GATHER, t1: BURST + 0.1, node: 0 });
    return c;
  });
  crack[0] = BURST;

  // Light runs on from every cracked shell to the nodes round it.
  const clean = nodes.map((n, i) => {
    let t = crack[i];
    nodes.forEach((m, j) => {
      const d = Math.hypot(n.x - m.x, n.z - m.z);
      if (crack[j] < Infinity && d < 0.8) t = Math.min(t, crack[j] + d / 1.2);
    });
    return n.bad < Infinity ? crack[i] : Math.min(t, BURST + Math.hypot(n.x - hub.x, n.z - hub.z) / 5);
  });

  if (import.meta.env.DEV) console.assert(sick.every((i) => crack[i] <= BURST), 'blacklist: a bad node is never cracked');
  return { crawlers: crawlers as Crawl[], pullers: pullers as Crawl[], crack, clean };
}
export type Plan = ReturnType<typeof plan>;
