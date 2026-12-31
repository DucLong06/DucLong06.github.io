/**
 * graph.ts — the network on the floor: scattered nodes tied to their nearest ones,
 * which of them are infected and when, and the shortest way between two.
 */
import type { StationKit } from '../../types';

export interface Node { x: number; z: number; hub: boolean; next: number[]; /** story second it turns bad; Infinity never */ bad: number }

export const SECONDS = 18;
export const SPREAD = 0.12 * SECONDS;

export function layout(compact: boolean) {
  return compact
    ? { x0: -0.9, x1: 2.4, z0: -2.5, z1: 2.1, count: 80, infected: 20, crawlers: 3, bar: -1.06, last: [1.7, -0.7] as const }
    : { x0: -2.65, x1: 3.85, z0: -2.5, z1: 2.1, count: 140, infected: 38, crawlers: 5, bar: -2.36, last: [2.85, -0.6] as const };
}
export type Layout = ReturnType<typeof layout>;

export function createGraph(area: Layout, random: StationKit['random']) {
  const make = (x: number, z: number, hub = false): Node => ({ x, z, hub, next: [], bad: Infinity });
  // Node 0 is the big hub the outbreak holds longest.
  const nodes = [make(area.last[0], area.last[1], true)];
  for (let tries = 0; tries < 9000 && nodes.length < area.count; tries++) {
    const x = area.x0 + random() * (area.x1 - area.x0);
    const z = area.z0 + random() * (area.z1 - area.z0);
    if (x < area.bar + 1.15 && z > 0.45) continue;   // the launch cart and Long stand here
    if (Math.hypot(x - area.last[0], z - area.last[1]) < 0.7) continue;
    if (nodes.some((n) => Math.hypot(x - n.x, z - n.z) < 0.42)) continue;
    nodes.push(make(x, z, !nodes.some((n) => n.hub && Math.hypot(x - n.x, z - n.z) < 1.5)));
  }

  const edges: [number, number][] = [];
  const gap = (a: number, b: number) => Math.hypot(nodes[a].x - nodes[b].x, nodes[a].z - nodes[b].z);
  const join = (a: number, b: number) => {
    if (nodes[a].next.includes(b)) return;
    nodes[a].next.push(b);
    nodes[b].next.push(a);
    edges.push([a, b]);
  };
  const all = nodes.map((_, i) => i);
  for (const a of all) all.filter((b) => b !== a).sort((b, c) => gap(a, b) - gap(a, c)).slice(0, 3).forEach((b) => join(a, b));
  for (;;) {
    const reached = new Set([0]);
    for (const a of reached) nodes[a].next.forEach((b) => reached.add(b));
    if (reached.size === nodes.length) break;
    let best: [number, number] = [0, 0];
    for (const a of reached) for (const b of all) if (!reached.has(b) && (best[0] === best[1] || gap(a, b) < gap(...best))) best = [a, b];
    join(...best);
  }

  // The outbreak: spread evenly over the net, a quarter of it there before the story starts.
  const order = all.slice(1).map((i) => ({ i, key: random() })).sort((a, b) => a.key - b.key).map((e) => e.i);
  const sick: number[] = [];
  for (const spacing of [0.75, 0.55, 0]) {
    for (const i of order) if (sick.length < area.infected - 1 && !sick.includes(i) && sick.every((j) => gap(i, j) >= spacing)) sick.push(i);
  }
  sick.forEach((i, k) => { nodes[i].bad = k < sick.length / 3 ? -2 : ((k - sick.length / 3) / sick.length) * 1.4 * SPREAD; });
  nodes[0].bad = -2;

  /** Node indices from `from` to `to`; bad nodes are walked round where that is possible. */
  const way = (from: number, to: number): number[] => {
    const cost = nodes.map(() => Infinity);
    const back = nodes.map(() => -1);
    const open = new Set([from]);
    cost[from] = 0;
    while (open.size) {
      let a = -1;
      for (const i of open) if (a < 0 || cost[i] < cost[a]) a = i;
      open.delete(a);
      for (const b of nodes[a].next) {
        const next = cost[a] + gap(a, b) + (nodes[b].bad < Infinity && b !== to ? 1.5 : 0);
        if (next < cost[b]) { cost[b] = next; back[b] = a; open.add(b); }
      }
    }
    const path = [to];
    while (path[0] !== from && back[path[0]] >= 0) path.unshift(back[path[0]]);
    return path;
  };

  return { nodes, edges, sick: [0, ...sick], way };
}
export type Graph = ReturnType<typeof createGraph>;
