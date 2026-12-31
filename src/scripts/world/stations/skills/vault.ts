/**
 * vault.ts — Security: a round vault door. Three rings click round until their
 * notches line up, the bolts shoot, and a coral key bounces off.
 */
import { CylinderGeometry, Group, Quaternion, TorusGeometry, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { addMesh } from '../../../stage/add-mesh';
import { G, clamp01, phase, reach, ring, spring, toss } from '../../motion';
import { bake, Instances } from '../../shapes';
import { box, live, rod, type Clock, type Materials } from './kit';

const MIDDLE = 0.54;
const STEP = Math.PI / 6;
const CYCLE = 7;
/** How many detents each ring starts away from open. */
const OFF = [4, -3, 5];

export function createVault(m: Materials) {
  const group = new Group();
  box(group, m.metal, 0.62, 0.08, 0.24, 0, 0.04, -0.05);
  const disc = (radius: number, depth: number, z: number, look = m.metal) =>
    addMesh(group, new CylinderGeometry(radius, radius, depth, 48), look, [0, MIDDLE, z], [1, 1, 1], [Math.PI / 2, 0, 0]);
  disc(0.45, 0.1, -0.08);
  disc(0.405, 0.05, -0.015, m.shell);
  addMesh(group, new TorusGeometry(0.45, 0.03, 12, 64), m.shell, [0, MIDDLE, -0.02]);
  addMesh(group, new TorusGeometry(0.5, 0.028, 12, 64), m.metal, [0, MIDDLE, -0.09]);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
    rod(group, m.cobalt, 0.016, 0.03, Math.cos(a) * 0.45, MIDDLE + Math.sin(a) * 0.45, 0.01, true);
  }
  // Where the notches have to meet.
  box(group, m.light, 0.04, 0.06, 0.03, 0, MIDDLE + 0.43, 0.035);
  bake(group);

  const rings = [0.33, 0.25, 0.17].map((radius, i) => {
    const wheel = live(group);
    wheel.position.set(0, MIDDLE, 0.03 + i * 0.012);
    const gap = 0.36;
    addMesh(wheel, new TorusGeometry(radius, 0.03, 8, 56, Math.PI * 2 - gap), i === 1 ? m.cobalt : m.metal, [0, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2 + gap / 2]);
    for (let k = 1; k < 12; k++) {
      const a = Math.PI / 2 + k * STEP;
      box(wheel, m.shell, 0.012, 0.045, 0.02, Math.cos(a) * radius, Math.sin(a) * radius, 0.028).rotation.z = a - Math.PI / 2;
    }
    for (const side of [-1, 1]) rod(wheel, m.warm, 0.02, 0.07, Math.cos(Math.PI / 2 + side * gap * 0.6) * radius, Math.sin(Math.PI / 2 + side * gap * 0.6) * radius, 0.012, true);
    bake(wheel);
    return wheel;
  });

  const hub = live(group);
  hub.position.set(0, MIDDLE, 0.08);
  rod(hub, m.shell, 0.085, 0.06, 0, 0, 0, true);
  for (let i = 0; i < 3; i++) box(hub, m.cobalt, 0.25, 0.028, 0.03, 0, 0, 0.035).rotation.z = (i / 3) * Math.PI;
  rod(hub, m.light, 0.026, 0.03, 0, 0, 0.055, true);
  bake(hub);
  // Six bolts in two draw calls.
  const pins = new Instances(new RoundedBoxGeometry(0.11, 0.065, 0.065, 1, 0.016), m.shell, 6);
  const bands = new Instances(new RoundedBoxGeometry(0.02, 0.072, 0.072, 1, 0.005), m.cobalt, 6);
  pins.userData.live = bands.userData.live = true;
  group.add(pins, bands);
  const turns = Array.from({ length: 6 }, (_, i) => new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), (i / 6) * Math.PI * 2));
  const at = new Vector3();
  const slide = (mesh: Instances, radius: number) => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      mesh.put(i, at.set(Math.cos(a) * radius, MIDDLE + Math.sin(a) * radius, -0.03), turns[i], 1);
    }
    mesh.commit();
  };

  const key = live(group);
  const bow = addMesh(key, new TorusGeometry(0.045, 0.016, 8, 24), m.stop, [0.085, 0, 0]);
  bow.castShadow = false;
  box(key, m.stop, 0.13, 0.024, 0.024, -0.025, 0, 0);
  for (const x of [-0.08, -0.045]) box(key, m.stop, 0.018, 0.045, 0.02, x, -0.03, 0);
  bake(key);
  const from = new Vector3(0.55, 0.8, 0.8);
  const hit = new Vector3(0.08, MIDDLE + 0.12, 0.17);
  const gone = new Vector3(0.5, 0.05, 0.6);

  // It recoils when the key hits, so it is not merged with the rest.
  group.userData.live = true;

  return {
    group,
    update({ run, time, age }: Clock): void {
      const t = run > 0 ? (time + 1.4) % CYCLE : 0;
      // Asked: the bolts draw back and lock again.
      const again = age < 0 ? 0 : reach(phase(age, 0, 0.35)) - spring(age - 1, 5, 0.45);
      let locked = 1;
      rings.forEach((wheel, i) => {
        const clicks = Math.abs(OFF[i]);
        let left = 0;
        for (let k = 0; k < clicks; k++) {
          const at = 0.5 + i * 1.15 + k * 0.2;
          left += 1 - (run > 0 ? spring(t - at, 6, 0.5) : 0);
        }
        // Before the cycle ends they spin away again.
        const scramble = reach(phase(t, 6.1, 6.9));
        wheel.rotation.z = Math.sign(OFF[i]) * STEP * (left * (1 - scramble) + clicks * scramble) + again * (i % 2 ? -0.5 : 0.5);
        locked = Math.min(locked, clamp01(1 - left));
      });
      const shut = (run > 0 ? spring(t - 4.1, 5, 0.45) - reach(phase(t, 5.9, 6.2)) : 0) * locked;
      const out = age < 0 ? shut : Math.max(0, 1 - again);
      slide(pins, 0.36 + 0.11 * out);
      slide(bands, 0.41 + 0.11 * out);
      hub.rotation.z = -2.1 * out;

      const flight = run > 0 ? t - 4.7 : -1;
      key.visible = flight > 0 && flight < 1.1;
      if (!key.visible) return;
      if (flight < 0.4) toss(key.position, from, hit, 0.4, flight);
      else toss(key.position, hit, gone, Math.sqrt(2 / G) * 1.3, flight - 0.4);
      key.rotation.set(0, -0.6, flight < 0.4 ? 0.3 : 0.3 - (flight - 0.4) * 11);
      group.position.z = ring(flight - 0.4, -0.015, 8, 9);
    },
  };
}
