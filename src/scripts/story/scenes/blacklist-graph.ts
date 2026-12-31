/** blacklist-graph.ts — the network itself: jittered nodes, each tied to its nearest ones, all in one piece. */
import { Vector3 } from 'three';
import type { Layout } from './blacklist-layout';

export interface Node {
  at: Vector3;
  hub: boolean;
  next: number[];
  red: boolean;
  /** seconds since it last changed colour */
  since: number;
}
export type Link = [number, number];

export function createGraph({ net, grid, hubs, stand }: Layout, random: () => number) {
  const nodes: Node[] = [];
  const jitter = () => (random() * 2 - 1) * grid.jitter;
  for (let row = 0; row < grid.rows; row++) {
    for (let column = 0; column < grid.columns; column++) {
      nodes.push({
        at: new Vector3((column / (grid.columns - 1) - 0.5) * net.width + jitter(), 0, (row / (grid.rows - 1) - 0.5) * net.depth + jitter()),
        hub: row === hubs.row && hubs.columns.includes(column), next: [], red: false, since: 9,
      });
    }
  }
  if (grid.dropAtFeet) {
    const feet = new Vector3(stand.x - net.x, 0, stand.z - net.z);
    const gaps = nodes.map((node) => node.at.distanceTo(feet));
    nodes.splice(gaps.indexOf(Math.min(...gaps)), 1);
  }

  const links: Link[] = [];
  const join = (a: number, b: number) => {
    if (nodes[a].next.includes(b)) return;
    nodes[a].next.push(b);
    nodes[b].next.push(a);
    links.push([a, b]);
  };
  const gap = (a: number, b: number) => nodes[a].at.distanceTo(nodes[b].at);
  nodes.forEach((_, a) => {
    nodes.map((_, b) => b).filter((b) => b !== a).sort((b, c) => gap(a, b) - gap(a, c)).slice(0, 3).forEach((b) => join(a, b));
  });
  // Whatever cannot be reached from the first node gets the shortest bridge to it.
  for (;;) {
    const reached = new Set([0]);
    for (const a of reached) nodes[a].next.forEach((b) => reached.add(b));
    if (reached.size === nodes.length) return { nodes, links };
    let best: Link = [0, 0];
    for (const a of reached) nodes.forEach((_, b) => {
      if (!reached.has(b) && (best[0] === best[1] || gap(a, b) < gap(...best))) best = [a, b];
    });
    join(...best);
  }
}
