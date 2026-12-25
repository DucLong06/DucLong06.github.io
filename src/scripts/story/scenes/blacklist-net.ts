/** blacklist-net.ts — draws the network and keeps who is infected: nodes, links, the spreading red and the dots of traffic. */
import {
  BoxGeometry, Color, CylinderGeometry, DynamicDrawUsage, Group, InstancedMesh, MathUtils, Matrix4, MeshBasicMaterial, MeshStandardMaterial,
  Quaternion, SphereGeometry, TorusGeometry, Vector3, type BufferGeometry, type Material, type Ray, type Scene,
} from 'three';
import { pop } from '../kit';
import type { Colors } from '../types';
import { createGraph } from './blacklist-graph';
import { TILT, type Layout } from './blacklist-layout';

const REDDEN = 0.35;
const PULSE = 1.5;
const HOVER_RADIUS = 0.25;
const HOP = 0.5;
const NODE_Y = 0.0225;
const X = new Vector3(1, 0, 0);
const UP = new Vector3(0, 1, 0);

export function instanced(parent: Scene | Group, geometry: BufferGeometry, material: Material, count: number): InstancedMesh {
  const mesh = new InstancedMesh(geometry, material, count);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.frustumCulled = false;
  parent.add(mesh);
  return mesh;
}

export const flush = (...meshes: InstancedMesh[]) => meshes.forEach((mesh) => {
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
});

export function createNet(scene: Scene, colors: Colors, layout: Layout, compact: boolean, random: () => number) {
  const { nodes, links } = createGraph(layout, random);
  const group = new Group();
  group.position.set(layout.net.x, layout.net.y, layout.net.z);
  group.rotation.x = TILT;
  group.updateMatrixWorld();
  scene.add(group);

  const matte = new MeshStandardMaterial({ roughness: 0.5, emissive: '#1c1c2a' });
  const pucks = instanced(group, new CylinderGeometry(1, 1, 0.045, 28), matte, nodes.length);
  const rings = instanced(group, new TorusGeometry(0.8, 0.13, 8, 28).rotateX(Math.PI / 2), new MeshBasicMaterial(), nodes.length);
  const bar = new BoxGeometry(1, 0.012, 0.012);
  const crosses = instanced(group, bar, new MeshBasicMaterial({ color: colors.bg }), nodes.length * 2);
  const wires = instanced(group, bar, new MeshBasicMaterial(), links.length);
  const spread = instanced(group, bar, new MeshBasicMaterial({ color: colors.stop }), layout.maxRed * 2);
  const dots = instanced(group, new SphereGeometry(0.018, 10, 8), new MeshBasicMaterial({ color: colors.text }), compact ? 6 : 12);
  pucks.castShadow = pucks.receiveShadow = true;

  const [cobalt, stop, accent] = [colors.cobalt, colors.stop, colors.accent].map((c) => new Color(c));
  const colorOf = nodes.map(() => new Color());
  const matrix = new Matrix4();
  const turn = new Quaternion();
  const at = new Vector3();
  const along = new Vector3();
  const size = new Vector3();
  const tint = new Color();
  const pending: { from: number; to: number; wait: number }[] = [];
  const travellers = Array.from({ length: dots.count }, (_, i) => {
    const from = Math.floor(random() * nodes.length);
    return { from, to: nodes[from].next[0], k: i / dots.count };
  });
  let clock = 0;
  let hovered = -1;
  let newest = 0;

  const turnRed = (i: number) => {
    const node = nodes[i];
    if (node.red) return;
    node.red = true;
    node.since = 0;
    newest = i;
  };
  const taken = (i: number) => nodes[i].red || pending.some((p) => p.to === i);
  const redCount = () => nodes.filter((node) => node.red).length + pending.length;

  /** A box from `a` towards `b`, `k` of the way. */
  const stretch = (mesh: InstancedMesh, i: number, a: Vector3, b: Vector3, k: number, thick: number) => {
    along.subVectors(b, a);
    const length = along.length() * k;
    turn.setFromUnitVectors(X, along.normalize());
    at.copy(a).addScaledVector(along, length / 2);
    at.y += NODE_Y / 2;
    mesh.setMatrixAt(i, matrix.compose(at, turn, size.set(length, thick, thick)));
  };

  /** The dark x that marks a red node as bad, not merely another colour. */
  const crossOut = (top: Vector3, radius: number) => {
    for (const angle of [-Math.PI / 4, Math.PI / 4]) {
      turn.setFromAxisAngle(UP, angle);
      crosses.setMatrixAt(crosses.count++, matrix.compose(top, turn, size.set(radius * 1.35, 1, radius * 20)));
    }
    turn.identity();
  };

  const drawNodes = (wave: number, origin: Vector3) => {
    crosses.count = 0;
    nodes.forEach((node, i) => {
      const grow = node.red ? 1 + 0.25 * pop(node.since / 0.3) + Math.sin(clock * Math.PI * 2 * PULSE) * 0.06 : 1;
      const radius = (node.hub ? 0.095 : 0.06) * grow;
      const hop = Math.max(0, 1 - Math.abs(node.at.distanceTo(origin) - wave) / 0.22) * 0.07;
      const bright = i === hovered ? 1.7 : 1;
      at.copy(node.at).setY(NODE_Y + hop);
      pucks.setMatrixAt(i, matrix.compose(at, turn.identity(), size.set(radius, grow, radius)));
      colorOf[i].copy(node.red ? stop : cobalt).multiplyScalar(bright);
      pucks.setColorAt(i, colorOf[i]);
      at.y += NODE_Y * grow;
      rings.setMatrixAt(i, matrix.compose(at, turn, size.set(radius, radius, radius)));
      rings.setColorAt(i, tint.copy(node.red ? stop : accent).multiplyScalar(hop > 0 ? 1.6 : bright));
      if (node.red) crossOut(at.setY(at.y + 0.012), radius);
    });
  };

  const drawLinks = () => {
    links.forEach(([a, b], i) => {
      stretch(wires, i, nodes[a].at, nodes[b].at, 1, 1);
      tint.lerpColors(colorOf[a], colorOf[b], 0.5).multiplyScalar(a === hovered || b === hovered ? 2 : 0.75);
      wires.setColorAt(i, tint);
    });
    spread.count = 0;
    for (const { from, to, wait } of pending) {
      if (wait < REDDEN && spread.count < spread.instanceMatrix.count) stretch(spread, spread.count++, nodes[from].at, nodes[to].at, 1 - Math.max(0, wait) / REDDEN, 2.2);
    }
  };

  const drawDots = (dt: number) => {
    travellers.forEach((dot, i) => {
      dot.k += dt / HOP;
      if (dot.k >= 1) {
        const { next } = nodes[dot.to];
        [dot.from, dot.to, dot.k] = [dot.to, next[Math.floor(random() * next.length)], dot.k % 1];
      }
      const quiet = !nodes[dot.from].red && !nodes[dot.to].red;
      at.lerpVectors(nodes[dot.from].at, nodes[dot.to].at, dot.k).setY(NODE_Y * 2);
      dots.setMatrixAt(i, matrix.makeScale(quiet ? 1 : 0, quiet ? 1 : 0, quiet ? 1 : 0).setPosition(at));
    });
  };

  return {
    group, nodes, redCount,
    /** The node that turned red last. */
    newest: () => newest,
    /** Puts the node's place in the world into `out`. */
    place: (i: number, out: Vector3) => group.localToWorld(out.copy(nodes[i].at).setY(NODE_Y)),
    /** The attack gets in at these corners. */
    enter() {
      for (const [x, z] of layout.entries) {
        at.set((x * layout.net.width) / 2, 0, (z * layout.net.depth) / 2);
        const gaps = nodes.map((node) => node.at.distanceTo(at));
        turnRed(gaps.indexOf(Math.min(...gaps)));
      }
    },
    /** One link step further, from every red node in turn, until there are enough. */
    creep() {
      let room = layout.maxRed - redCount();
      const sources = nodes.flatMap((node, i) => (node.red ? [i] : []));
      for (const from of sources) {
        const to = nodes[from].next.find((i) => !taken(i));
        if (to !== undefined && room-- > 0) pending.push({ from, to, wait: REDDEN });
      }
    },
    /** One node at once, its neighbours half a second later. */
    infect(i: number) {
      turnRed(i);
      for (const to of nodes[i].next) if (!taken(to)) pending.push({ from: i, to, wait: 0.5 + REDDEN });
    },
    clean(i: number) {
      nodes[i].red = false;
      nodes[i].since = 0;
    },
    nearest(ray: Ray, within = Infinity): number {
      let best = -1;
      nodes.forEach((node, i) => {
        const distance = ray.distanceToPoint(group.localToWorld(at.copy(node.at)));
        if (distance < within) { within = distance; best = i; }
      });
      return best;
    },
    /** `wave` is how far the all-clear ring has run from `origin`, or -9 when there is none. */
    update(dt: number, ray: Ray | null, wave: number, origin: Vector3) {
      clock += dt;
      hovered = ray ? this.nearest(ray, HOVER_RADIUS) : -1;
      nodes.forEach((node) => { node.since = MathUtils.clamp(node.since + dt, 0, 9); });
      for (let i = pending.length - 1; i >= 0; i--) {
        pending[i].wait -= dt;
        if (pending[i].wait <= 0) turnRed(pending.splice(i, 1)[0].to);
      }
      drawNodes(wave, origin);
      drawLinks();
      drawDots(dt);
      flush(pucks, rings, crosses, wires, spread, dots);
    },
  };
}
export type Net = ReturnType<typeof createNet>;
