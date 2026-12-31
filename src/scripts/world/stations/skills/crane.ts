/**
 * crane.ts — DevOps / Cloud: a gantry crane that moves a container between two
 * stacks. The load swings when the trolley starts and stops, and lands with a bump.
 */
import { Group } from 'three';
import { drop, phase, reach, ring } from '../../motion';
import { bake } from '../../shapes';
import { box, live, rod, type Clock, type Materials } from './kit';

const [W, H] = [0.28, 0.15];
const STACK = 0.24;          // the two stacks stand at -STACK and +STACK
const BED = 0.08;
const TOP = 0.93;            // trolley height
const HIGH = 0.66;           // middle of a carried container
const CYCLE = 5.2;

export function createCrane(m: Materials) {
  const group = new Group();
  box(group, m.metal, 1, 0.05, 0.4, 0, 0.025, 0);
  for (const x of [-STACK, STACK]) box(group, m.light, W + 0.04, 0.006, 0.006, x, 0.052, 0.2);
  for (const x of [-0.49, 0.49]) {
    for (const z of [-0.17, 0.17]) box(group, m.shell, 0.045, 0.98, 0.045, x, 0.52, z);
    box(group, m.shell, 0.05, 0.05, 0.4, x, 0.99, 0);
    box(group, m.cobalt, 0.07, 0.07, 0.42, x, 0.08, 0);
  }
  for (const z of [-0.05, 0.05]) box(group, m.cobalt, 1.04, 0.045, 0.035, 0, 1.0, z);
  const container = (parent: Group, look: Materials['cobalt'], x: number, y: number) => {
    box(parent, look, W, H - 0.008, 0.22, x, y, 0);
    for (let i = -2; i <= 2; i++) box(parent, look, 0.018, H - 0.03, 0.012, x + i * 0.048, y, 0.114);
    for (const side of [-1, 1]) box(parent, m.shell, 0.014, H - 0.006, 0.232, x + side * (W / 2 - 0.006), y, 0);
  };
  container(group, m.cobalt, -STACK, BED);
  container(group, m.accent, STACK, BED);
  container(group, m.metal, -STACK, BED + H);
  bake(group);

  const trolley = live(group);
  box(trolley, m.accent, 0.13, 0.07, 0.19, 0, TOP + 0.04, 0);
  for (const x of [-0.045, 0.045]) rod(trolley, m.dark, 0.022, 0.2, x, TOP + 0.075, 0, true);
  const hang = live(trolley);        // pivots at the trolley
  hang.position.y = TOP;
  const cable = live(hang);
  rod(cable, m.shell, 0.007, 1, 0, -0.5, 0);
  const hook = live(hang);
  box(hook, m.warm, 0.2, 0.025, 0.1, 0, 0, 0);
  const load = live(group);
  container(load, m.shell, 0, 0);
  box(load, m.cobalt, W, 0.022, 0.222, 0, 0, 0);
  bake(load);
  const extra = live(group);
  container(extra, m.cobalt, 0, 0);
  bake(extra);

  return {
    group,
    update({ run, time, age }: Clock): void {
      const t = run > 0 ? time + 0.4 : 0;
      const beat = Math.floor(t / CYCLE);
      const s = t - beat * CYCLE;
      const way = beat % 2 ? -1 : 1;           // the box goes right, then back
      const rest = [BED + 2 * H, BED + H];   // on the left stack, on the right one
      const [low, land] = way > 0 ? rest : [rest[1], rest[0]];
      const up = reach(phase(s, 0.7, 1.6)) - reach(phase(s, 2.9, 3.8));
      const across = reach(phase(s, 1.6, 2.9));
      const back = reach(phase(s, 4.3, 5.1));
      const x = way * (-STACK + 2 * STACK * across);
      trolley.position.x = way * (-STACK + 2 * STACK * (across - back));
      const swing = way * (ring(s - 1.7, -0.16, 0.6, 0.55) * (1 - phase(s, 2.9, 3.2)) + ring(s - 2.85, 0.17, 0.6, 1.1)) * run;
      const carried = s >= 0.7 && s < 3.8;
      const base = s < 2.9 ? low : land;
      let y = s < 2.9 ? low + (HIGH - low) * up : land + (HIGH - land) * up;
      if (s < 0.7) y = low;
      if (s >= 3.8) y = land + ring(s - 3.8, -0.022, 3, 5);
      // The hook goes down for the box, carries it, and comes up empty.
      const hookY = carried ? Math.max(base, y) + H / 2 + 0.015
        : s < 0.7 ? HIGH + (low - HIGH) * reach(phase(s, 0.1, 0.7)) + H / 2 + 0.015
          : land + H / 2 + 0.015 + (HIGH - land) * reach(phase(s, 3.95, 4.5));
      const length = TOP - hookY;
      hang.rotation.z = swing;
      hook.position.y = -length;
      cable.scale.y = length;
      const loadX = s < 0.7 ? way * -STACK : s >= 3.8 ? way * STACK : x + Math.sin(swing) * length;
      load.position.set(loadX, y, 0);
      load.rotation.z = carried ? swing * 0.7 : 0;

      // One more: dropped in from above, in front, and gone again.
      extra.visible = age >= 0;
      if (age >= 0) {
        const gone = 1 - reach(phase(age, 2, 2.5));
        extra.position.set(0, BED + drop(age, 0.75, 0.3), 0.24);
        extra.scale.setScalar(Math.max(0.001, gone * reach(phase(age, 0, 0.12))));
      }
    },
  };
}
