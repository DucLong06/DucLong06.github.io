/**
 * stations/blacklist — the Blacklist Bot. Bad domains break out over the network;
 * Long launches the crawlers from a cart and they crack them one by one.
 */
import { BoxGeometry, Color, CylinderGeometry, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { clamp01, phase, reach, ring, toss } from '../../motion';
import { glow } from '../../shapes';
import type { CreateStation, Frame, Shot } from '../../types';
import { createCart, rolled, tipped } from './cart';
import { createCrawlers, type Pose } from './crawler';
import { createGraph, layout, SECONDS } from './graph';
import { createLong } from './long';
import { createNet } from './net';
import { along, BURST, LAND, LAUNCH, plan as makePlan, push, walked, type Path } from './plan';
import { createWall } from './wall';

const view = (at: number, x: number, y: number, z: number, width: number, height: number, pitch: number, yaw = 0): Shot => ({ at, view: { center: [x, y, z], width, height, pitch, yaw, fog: [6, 30] } });
const WIDE: Shot[] = [
  view(0, 0.14, 0.3, 0.15, 7.95, 4.5, 0.8), view(0.06, 0.14, 0.3, 0.15, 7.9, 4.5, 0.8),
  view(0.13, -1.9, 0.7, 1.15, 2.9, 2.3, 0.28, 0.12), view(0.19, -1.6, 0.6, 1.15, 3.1, 2.4, 0.34, 0.1),
  view(0.27, 0.65, 0.1, 0.1, 7.5, 5, 0.75), view(0.66, 0.85, 0.1, -0.1, 7.3, 5, 0.75),
  view(0.745, 2.8, 0.35, -0.45, 2.7, 2.2, 0.55), view(0.805, 2.8, 0.35, -0.45, 2.7, 2.2, 0.55),
  view(0.9, 0.55, 0.3, -0.2, 8.7, 5.6, 0.62), view(1, 0.55, 0.3, -0.2, 8.7, 5.6, 0.62),
];
const PHONE: Shot[] = [
  view(0, -0.02, 0.3, 0, 5.1, 4.4, 0.85), view(0.06, -0.02, 0.3, 0, 5.1, 4.4, 0.85),
  view(0.13, -0.6, 0.7, 1.15, 2.3, 2.2, 0.3, 0.12), view(0.19, -0.4, 0.6, 1.15, 2.4, 2.3, 0.36, 0.1),
  view(0.27, 0.55, 0.1, 0.1, 4.3, 4.3, 0.8), view(0.66, 0.75, 0.1, -0.1, 4.3, 4.3, 0.8),
  view(0.745, 1.7, 0.35, -0.55, 2, 1.9, 0.6), view(0.805, 1.7, 0.35, -0.55, 2, 1.9, 0.6),
  view(0.9, 0.25, 0.3, -0.3, 5.1, 5.2, 0.7), view(1, 0.25, 0.3, -0.3, 5.1, 5.2, 0.7),
];
const DETOUR = 2.5;

export const create: CreateStation = (kit) => {
  const { colors, compact } = kit;
  const area = layout(compact);
  const graph = createGraph(area, kit.random);
  const plan = makePlan(graph, area);
  const root = new Group();
  const net = createNet(kit, graph, plan, area);
  const cart = createCart(kit, area.bar);
  const wall = createWall(kit, area);
  const crawlers = createCrawlers(kit, area.crawlers);
  // Pull lines from the three at the big hub.
  const lines = plan.pullers.map(() => new Mesh(new CylinderGeometry(0.012, 0.012, 1, 6).rotateX(Math.PI / 2).translate(0, 0, 0.5), glow(colors.accent, 2)));
  root.add(net.group, cart.group, wall.group, crawlers.group, ...lines);
  const shadows = plan.crawlers.map(() => { const s = kit.blob(0.26); root.add(s); return s; });

  // Invisible slab over the net: a click picks the nearest node.
  const proxy = new Mesh(new BoxGeometry(area.x1 - area.x0, 0.2, area.z1 - area.z0), new MeshBasicMaterial());
  proxy.position.set((area.x0 + area.x1) / 2, 0.1, (area.z0 + area.z1) / 2);
  proxy.visible = false;
  root.add(proxy);

  // A visitor's infection: one crawler makes a side trip and comes back.
  const extra = { node: 0, at: -10, who: 0, s: 0, presses: 0 };
  const detour: Path = { x: [], z: [], s: [] };
  const long = createLong(area, compact);
  const target = new Vector3();
  const hub = graph.nodes[0];
  const lamp = { at: new Vector3(0, 1, 0), color: new Color(colors.cobalt), intensity: 0, distance: 3.5 };
  const chest = new Vector3();
  const air = new Vector3();
  const from = new Vector3();
  const to = new Vector3();
  const spot = [0, 0];
  const pose: Pose = { path: detour, s: 0, pace: 0, clamp: 0, grip: new Vector3(), air: null, lean: 0, awake: 1 };

  /** The node being worked on at second `t`: what Long points at and what the light is on. */
  const busy = (t: number, out: Vector3) => {
    if (t < LAUNCH) return out.set(0.4, 0.2, 0);
    if (t > 0.69 * SECONDS) return out.set(hub.x, 0.5, hub.z);
    let best = 0;
    let soon = Infinity;
    for (const c of plan.crawlers) for (const clamp of c.clamps) if (clamp.t1 > t - 0.2 && clamp.t1 < soon) { soon = clamp.t1; best = clamp.node; }
    return out.set(graph.nodes[best].x, 0.3, graph.nodes[best].z);
  };

  const place = (i: number, t: number, time: number) => {
    const c = plan.crawlers[i];
    pose.path = c.path;
    pose.air = null;
    pose.clamp = pose.lean = 0;
    pose.awake = clamp01((t - LAND + 0.3) * 3);
    let s = walked(c, t);
    pose.pace = clamp01(Math.abs(s - walked(c, t - 0.05)) / 0.05 / 0.5);
    for (const clamp of c.clamps) {
      const k = reach(phase(t, clamp.t0 - 0.05, clamp.t0 + (clamp.t1 - clamp.t0) * 0.45)) - reach(phase(t, clamp.t1, clamp.t1 + 0.2));
      if (k <= 0) continue;
      const n = graph.nodes[clamp.node];
      along(c.path, s, spot);
      const d = Math.hypot(spot[0] - n.x, spot[1] - n.z) || 1;
      const r = clamp.node ? 0.1 : 0.27;
      pose.grip.set(n.x + ((spot[0] - n.x) / d) * r, clamp.node ? 0.2 : 0.36, n.z + ((spot[1] - n.z) / d) * r);
      pose.clamp = k * (clamp.node ? 1 : 0.6);
      // All three lean back against the big one, in the same rhythm.
      if (!clamp.node) pose.lean = k * 0.08 * clamp01((t - clamp.t0) / 0.5) * (1 + 0.35 * Math.sin(t * 13)) * (t < BURST ? 1 : 0);
    }
    // Long after it is all over, the first one still walks its beat.
    if (i === 0 && t > 0.86 * SECONDS) {
      s -= 0.35 * (0.5 - 0.5 * Math.cos(time * 0.9));
      pose.pace = Math.abs(Math.sin(time * 0.9));
    }
    pose.s = s;

    const since = time - extra.at;
    if (i === extra.who && since >= 0 && since < DETOUR) {
      pose.path = detour;
      const out = reach(since / 0.9) - reach(phase(since, 1.6, DETOUR));
      pose.s = out * extra.s;
      pose.pace = since < 0.9 || since > 1.6 ? 1 : 0;
      pose.clamp = reach(phase(since, 0.85, 1.1)) - reach(phase(since, 1.45, 1.65));
      const n = graph.nodes[extra.node];
      pose.grip.set(n.x, 0.24, n.z);
      pose.awake = 1;
    }

    // Riding in the cart, then thrown out of its bed.
    if (t < LAND) {
      const z = 1.2 + (i - (area.crawlers - 1) / 2) * 0.17;
      const back = (i % 2) * 0.3;
      const tilt = tipped(Math.min(t, LAUNCH));
      const bed = area.bar + 0.72 + rolled(Math.min(t, LAUNCH)) - (0.16 + back) * Math.cos(tilt);
      from.set(bed, 0.45 + (0.16 + back) * Math.sin(tilt), z);
      if (t < LAUNCH) air.copy(from);
      else {
        along(c.path, 0, spot);
        toss(air, from, to.set(spot[0], 0.17, spot[1]), LAND - LAUNCH, t - LAUNCH);
      }
      pose.air = air;
      pose.awake = clamp01((t - LAUNCH + 0.8) * 2);
    }
    crawlers.place(i, pose, chest);
    shadows[i].position.set(chest.x, 0.01, chest.z);
    shadows[i].visible = !pose.air;
    const k = plan.pullers.indexOf(c);
    if (k < 0) return;
    const line = lines[k];
    line.visible = t > 0.742 * SECONDS && t < BURST;
    if (!line.visible) return;
    line.position.copy(chest);
    to.set(hub.x, 0.36, hub.z);
    line.scale.set(1, 1, chest.distanceTo(to));
    root.updateWorldMatrix(true, false);
    line.lookAt(root.localToWorld(to));
  };

  return {
    root,
    seconds: SECONDS,
    still: 0.55,
    shots: compact ? PHONE : WIDE,
    hotspots: [{ id: 'infect', object: proxy }],
    lamp,

    direct(frame: Frame, out) {
      long(frame, out, busy(frame.t, target));
    },

    update({ t, time }) {
      cart.update(t);
      const since = time - extra.at;
      net.update(t, time, { node: since >= 0 && since < DETOUR ? extra.node : 0, age: since, broken: 1.45 });
      for (let i = 0; i < area.crawlers; i++) place(i, t, time);
      crawlers.commit();
      wall.update(t, time);
      busy(t, lamp.at).y = 0.8;
      lamp.color.set(t < BURST ? colors.stop : colors.accent);
      lamp.intensity = t < BURST ? 2 : 3 + ring(t - BURST, 8, 0.25, 1.5);
    },

    press(id, { t, time, ray }) {
      if (id !== 'infect' || t < LAND + 0.3 || time - extra.at < DETOUR) return;
      let node = 0;
      let best = 0.35;
      if (ray) graph.nodes.forEach((n, i) => {
        const d = ray.distanceToPoint(to.set(n.x, 0.05, n.z));
        if (i && d < best) { best = d; node = i; }
      });
      // From the button there is nothing to aim with: take turns round the crawlers.
      extra.who = extra.presses % area.crawlers;
      along(plan.crawlers[extra.who].path, walked(plan.crawlers[extra.who], t), spot);
      if (!node) {
        graph.nodes.forEach((n, i) => {
          // Towards the middle of the net, where the camera is.
          const d = Math.hypot(n.x - (spot[0] - 0.8), n.z - spot[1]);
          if (i && (!node || d < best)) { best = d; node = i; }
        });
      }
      extra.presses++;
      extra.node = node;
      extra.at = time;
      const n = graph.nodes[node];
      const d = Math.hypot(n.x - spot[0], n.z - spot[1]) || 1;
      detour.x.length = detour.z.length = detour.s.length = 0;
      push(detour, spot[0], spot[1]);
      push(detour, n.x - ((n.x - spot[0]) / d) * 0.24, n.z - ((n.z - spot[1]) / d) * 0.24);
      extra.s = detour.s[1];
    },
  };
};
