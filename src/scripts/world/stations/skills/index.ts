/**
 * stations/skills — six machines, one per group, each moving in its own way.
 * Long starts them one after another; hovering or opening a group makes its
 * machine perform.
 */
import { BoxGeometry, Color, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { clamp01 } from '../../motion';
import { bake } from '../../shapes';
import { placeOf, spots } from '../../registry';
import type { CreateStation, Frame, Shot } from '../../types';
import { createBrowser } from './browser';
import { createCartPole } from './cartpole';
import { createCrane } from './crane';
import { createFloor } from './floor';
import { createGears } from './gears';
import { materials, type Clock } from './kit';
import { createLayout, SECONDS, STARTS } from './layout';
import { createMarbles } from './marbles';
import { createOperator, cranked, leverAt } from './operator';
import { createVault } from './vault';

const view = (at: number, x: number, y: number, z: number, width: number, height: number, yaw = 0, pitch = 0.12): Shot => ({ at, view: { center: [x, y, z], width, height, yaw, pitch } });
const WIDE: Shot[] = [
  view(0, -0.34, 1.3, 0, 5.1, 3), view(0.1, -1.6, 1.05, 0.7, 2.6, 2.2, 0.12), view(0.19, -1.6, 1.05, 0.7, 2.6, 2.2, 0.12),
  view(0.31, -0.6, 1.15, 0.5, 2.9, 2.3, -0.18), view(0.47, 0.5, 1.35, 0.2, 3.6, 2.7, 0.2), view(0.68, 0, 1.6, -0.4, 4.6, 3, 0.06),
  view(0.88, 0.48, 1.3, 0, 5.6, 3), view(1, 0.48, 1.3, 0, 5.6, 3),
];
const PHONE: Shot[] = [
  view(0, -0.2, 1.65, 0, 3.85, 3.5), view(0.1, -0.85, 0.9, 0.6, 1.9, 2), view(0.19, -0.85, 0.9, 0.6, 1.9, 2),
  view(0.31, -0.1, 0.95, 0.6, 2.2, 1.9), view(0.47, 0.1, 1.2, 0.4, 2.6, 2.4), view(0.64, 0, 1.85, -0.2, 3.1, 2.9),
  view(0.76, 0, 1.65, 0, 3.6, 3.5), view(0.88, 0.32, 1.65, 0, 4.1, 3.5), view(1, 0.32, 1.65, 0, 4.1, 3.5),
];
/** the story seconds a machine takes to come up to speed */
const WARM = 0.5;

export const create: CreateStation = (kit) => {
  const { colors, compact } = kit;
  const { enter, exit } = spots(placeOf('skills'), compact);
  const layout = createLayout(compact, enter);
  const m = materials(colors);
  const root = new Group();

  const gears = createGears(m);
  const others = [createCartPole(m, colors.accent), createMarbles(m), createBrowser(m, colors), createCrane(m), createVault(m)];
  const machines = [gears, ...others];
  const floor = createFloor(kit, m, layout);
  root.add(floor.group);

  const unseen = new MeshBasicMaterial();
  const places = machines.map((machine, i) => {
    const holder = new Group();
    const { x, y, z } = layout.machines[i];
    holder.position.set(x, y, z);
    holder.scale.setScalar(layout.scale);
    holder.add(machine.group);
    root.add(holder);
    return holder;
  });
  const hotspots = places.map((holder, i) => {
    const proxy = new Mesh(new BoxGeometry(1, 1.05, 0.4), unseen);
    proxy.position.y = 0.52;
    proxy.visible = false;
    holder.add(proxy);
    return { id: `skills-${i}`, object: proxy };
  });

  // Everything that stands still is merged by material; only the larger parts cast a shadow.
  bake(root);
  root.traverse((part) => {
    if (!(part instanceof Mesh) || !part.castShadow) return;
    part.geometry.computeBoundingSphere();
    part.castShadow = part.geometry.boundingSphere!.radius > 0.14;
  });

  const operate = createOperator(layout, enter, exit, floor.lever.grip);
  const asked = machines.map(() => -10);
  const lit = new Float32Array(machines.length);
  const clock: Clock = { run: 0, since: 0, time: 0, age: -1 };
  let hovered: string | null = null;
  const lamp = { at: new Vector3(0, 1.4, 1.3), color: new Color(colors.accent), intensity: 0, distance: 3.4 };

  return {
    root,
    seconds: SECONDS,
    still: 0.95,
    shots: compact ? PHONE : WIDE,
    hotspots,
    lamp,

    direct(frame: Frame, out) {
      operate(frame, out);
    },

    update({ p, t, time, hover }: Frame) {
      // The pointer arriving on a group asks its machine to perform, once.
      if (hover !== hovered) {
        hovered = hover;
        const i = hotspots.findIndex((spot) => spot.id === hover);
        if (i >= 0 && time - asked[i] > 2.5) asked[i] = time;
      }
      let latest = 0;
      machines.forEach((_, i) => {
        const since = t - STARTS[i] * SECONDS;
        const age = time - asked[i];
        clock.since = since;
        clock.time = time;
        clock.age = age >= 0 && age < 2.5 ? age : -1;
        clock.run = Math.max(clamp01(since / WARM), clock.age < 0 ? 0 : Math.min(1, age / 0.2, (2.5 - age) / 0.4));
        lit[i] = clock.run;
        if (i === 0) gears.update(clock, cranked(p));
        else others[i - 1].update(clock);
        if (since >= 0) latest = i;
      });
      floor.update(p, cranked(p), leverAt(p), lit);

      // The one light stands before the machine that has just started.
      const at = layout.machines[latest];
      lamp.at.set(at.x, at.y + 0.8, at.z + 0.9);
      lamp.intensity = 1.1 * lit[latest];
    },

    focus(p) {
      if (p < STARTS[0] || p > 0.84) return null;
      let i = 0;
      while (i < STARTS.length - 1 && p >= STARTS[i + 1]) i++;
      return `skills-${i}`;
    },

    press(id, { time }) {
      const i = hotspots.findIndex((spot) => spot.id === id);
      if (i >= 0) asked[i] = time;
    },
  };
};
