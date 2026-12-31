/**
 * cartpole.ts — AI / ML: a cart that keeps a pole upright. A linear controller,
 * simulated once: a small nudge every 4 s, and a hard shove when asked.
 */
import { Group, MeshBasicMaterial, SphereGeometry } from 'three';
import { addMesh } from '../../../stage/add-mesh';
import { record } from '../../motion';
import { bake, glow } from '../../shapes';
import { box, live, rod, type Clock, type Materials } from './kit';

/** State [x, speed, angle, spin]; the push lands 0.3 s in. */
function fall(push: number, seconds: number) {
  let t = 0;
  return record(new Float32Array(4), seconds, (s, dt) => {
    if (t < 0.3 && t + dt >= 0.3) s[3] += push;
    t += dt;
    const drive = Math.max(-14, Math.min(14, 26 * s[2] + 6 * s[3] + 3.2 * s[0] + 4 * s[1]));
    s[1] += drive * dt;
    s[0] += s[1] * dt;
    s[3] += ((9.81 * Math.sin(s[2]) - drive * Math.cos(s[2])) / 0.5) * dt;
    s[2] += s[3] * dt;
  });
}

const LAYERS = [3, 4, 2];

export function createCartPole(m: Materials, accent: string) {
  const group = new Group();
  // Rail on two trestles, with rubber stops.
  box(group, m.metal, 1.02, 0.05, 0.14, 0, 0.19, 0.05);
  box(group, m.light, 0.96, 0.008, 0.006, 0, 0.2, 0.122);
  for (const x of [-0.45, 0.45]) {
    box(group, m.shell, 0.07, 0.17, 0.12, x, 0.085, 0.05);
    box(group, m.cobalt, 0.05, 0.09, 0.14, x * 1.11, 0.25, 0.05);
  }
  // The policy behind it: a small network that lights with the effort.
  box(group, m.dark, 0.62, 0.42, 0.03, 0, 0.72, -0.2);
  for (const x of [-0.24, 0.24]) box(group, m.metal, 0.03, 0.52, 0.03, x, 0.26, -0.22);
  const dim = glow(accent, 0.55);
  const nodes: [number, number][][] = LAYERS.map((n, l) => Array.from({ length: n }, (_, j) => [(l - 1) * 0.2, 0.72 + ((n - 1) / 2 - j) * 0.09]));
  const wires = new MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.25 });
  for (let l = 0; l < 2; l++) for (const [ax, ay] of nodes[l]) for (const [bx, by] of nodes[l + 1]) {
    const wire = box(group, wires, Math.hypot(bx - ax, by - ay), 0.006, 0.006, (ax + bx) / 2, (ay + by) / 2, -0.175);
    wire.rotation.z = Math.atan2(by - ay, bx - ax);
  }
  const looks = [glow(accent, 1.2), glow(accent, 1.2), dim.clone(), dim.clone()];
  nodes.forEach((layer, l) => layer.forEach(([x, y], j) => {
    addMesh(group, new SphereGeometry(0.026, 16, 12), looks[l === 2 ? 2 + j : l], [x, y, -0.17]);
  }));
  bake(group);

  const cart = live(group);
  box(cart, m.cobalt, 0.22, 0.09, 0.16, 0, 0.285, 0.05);
  box(cart, m.shell, 0.16, 0.02, 0.17, 0, 0.335, 0.05);
  for (const x of [-0.07, 0.07]) {
    rod(cart, m.shell, 0.032, 0.02, x, 0.245, 0.138, true);
    rod(cart, m.dark, 0.01, 0.025, x, 0.245, 0.14, true);
  }
  bake(cart);
  const pole = live(cart);
  pole.position.set(0, 0.34, 0.05);
  rod(pole, m.shell, 0.018, 0.5, 0, 0.25, 0);
  addMesh(pole, new SphereGeometry(0.075, 24, 16), m.accent, [0, 0.53, 0]);
  rod(pole, m.cobalt, 0.078, 0.02, 0, 0.53, 0);
  rod(cart, m.metal, 0.03, 0.06, 0, 0.34, 0.05, true);

  const nudged = fall(1.1, 4);
  const shoved = fall(2.4, 2.8);
  const state = new Float32Array(4);
  const base = looks[2].color.clone();

  return {
    group,
    update({ run, time, age }: Clock): void {
      let reach = 0.8;
      if (age >= 0) { shoved(age, state); reach = 0.36; }
      else if (run > 0) nudged(((time + 0.55) % 4), state);
      else state.fill(0);
      const k = age >= 0 ? 1 : run;
      cart.position.x = state[0] * reach * k;
      pole.rotation.z = -state[2] * k * 1.25;
      // The two outputs: push left or push right.
      const push = Math.max(-1, Math.min(1, (26 * state[2] + 6 * state[3]) / 6)) * k;
      looks[2].color.copy(base).multiplyScalar(0.5 + 3 * Math.max(0, -push));
      looks[3].color.copy(base).multiplyScalar(0.5 + 3 * Math.max(0, push));
    },
  };
}
