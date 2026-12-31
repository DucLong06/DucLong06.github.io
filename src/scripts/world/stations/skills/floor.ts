/**
 * floor.ts — the plinths, the crank that starts the gears, the start button, the
 * lever and the runs of light that carry the start to each machine.
 */
import { Color, Group, MeshBasicMaterial, TorusGeometry, Vector3 } from 'three';
import { addMesh } from '../../../stage/add-mesh';
import { phase, ring } from '../../motion';
import { bake, createLever, glow } from '../../shapes';
import type { StationKit } from '../../types';
import { box, live, rod, type Materials } from './kit';
import { CRANK, type Layout } from './layout';

export function createFloor({ colors, blob }: StationKit, m: Materials, layout: Layout) {
  const group = new Group();
  const off = new Color(colors.metal).multiplyScalar(0.5);
  const on = new Color(colors.accent).multiplyScalar(1.5);

  const lamps = layout.machines.map(({ x, y, z }) => {
    const width = 1.04 * layout.scale;
    const front = z > 0;
    // A slab on a column, so the back row does not wall in the picture.
    box(group, m.metal, width, 0.07, 0.56, x, y - 0.035, z);
    box(group, m.dark, width * 0.62, y - 0.07, 0.3, x, (y - 0.07) / 2, z - (front ? 0 : 0.06));
    const look = glow(colors.accent);
    box(group, look, width - 0.08, 0.018, 0.008, x, y - 0.035, z + 0.283);
    const shadow = blob(front ? 0.7 : 0.45);
    shadow.position.set(x, 0.007, z);
    group.add(shadow);
    return look;
  });

  // The crank on its post, with a shaft to the gears.
  const { crank, button, lever: foot } = layout;
  const gears = layout.machines[0];
  box(group, m.metal, 0.09, crank.y, 0.09, crank.x, crank.y / 2, crank.z - 0.13);
  box(group, m.dark, 0.3, 0.05, 0.26, crank.x, 0.025, crank.z - 0.13);
  rod(group, m.shell, 0.03, 0.1, crank.x, crank.y, crank.z - 0.09, true);
  const way = new Vector3(gears.x - crank.x, gears.y + 0.4 - crank.y, gears.z - 0.14 - (crank.z - 0.13));
  const shaft = rod(group, m.metal, 0.016, way.length(), 0, 0, 0);
  shaft.position.set(crank.x, crank.y, crank.z - 0.13).addScaledVector(way, 0.5);
  shaft.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), way.normalize());
  const wheel = live(group);
  wheel.position.set(crank.x, crank.y, crank.z - 0.04);
  addMesh(wheel, new TorusGeometry(CRANK.radius, 0.016, 10, 40), m.shell);
  for (const angle of [0, Math.PI / 2]) box(wheel, m.shell, CRANK.radius * 2, 0.02, 0.016, 0, 0, 0).rotation.z = angle;
  rod(wheel, m.cobalt, 0.03, 0.04, 0, 0, 0.005, true);
  rod(wheel, m.cobalt, 0.022, 0.09, CRANK.radius, 0, 0.05, true);
  bake(wheel);

  // The button post.
  box(group, m.metal, 0.07, button.y - 0.06, 0.07, button.x, (button.y - 0.06) / 2, button.z);
  box(group, m.dark, 0.22, 0.05, 0.2, button.x, 0.025, button.z);
  rod(group, m.shell, 0.07, 0.04, button.x, button.y - 0.05, button.z);
  const cap = live(group);
  rod(cap, m.cobalt, 0.048, 0.04, 0, 0, 0);
  rod(cap, m.light, 0.024, 0.008, 0, 0.022, 0);

  const lever = createLever(colors);
  lever.object.position.set(foot.x, 0, foot.z);
  // Waist high, so walking past it never puts the knob across his chest.
  const SHORT = 0.78;
  lever.object.scale.setScalar(SHORT);
  const grip = (angle: number, out: Vector3) => lever.grip(angle, out).sub(lever.object.position).multiplyScalar(SHORT).add(lever.object.position);
  const levered = layout.pull !== null;
  if (levered) group.add(lever.object);
  for (const [x, z] of [[button.x, button.z], [crank.x, crank.z - 0.1], ...(levered ? [[foot.x, foot.z]] : [])]) {
    const shadow = blob(0.2);
    shadow.position.set(x, 0.008, z);
    group.add(shadow);
  }

  // Runs on the floor: from what started it to the foot of each machine.
  const run = new MeshBasicMaterial({ color: on });
  const sources: [number, number][] = [[crank.x, crank.z], [button.x, button.z], [foot.x, foot.z]];
  const runs = layout.machines.map(({ x, z }, i) => {
    const [fromX, fromZ] = sources[i % layout.columns];
    const legs = [[fromX, fromZ, x, z > 0 ? z + 0.33 : fromZ - 0.1], ...(z > 0 ? [] : [[x, fromZ - 0.1, x, z + 0.2]])];
    return legs.map(([ax, az, bx, bz]) => {
      const strip = live(group);
      strip.position.set(ax, 0.012 + i * 0.0006, az);
      strip.rotation.y = Math.atan2(bx - ax, bz - az);
      box(strip, run, 0.022, 0.006, 1, 0, 0, 0.5);
      return { strip, length: Math.hypot(bx - ax, bz - az) };
    });
  });
  bake(group, false);

  const { starts, press } = layout;
  // A front machine's run leaves when its device is worked, a back one's when he points at it.
  const leaves = layout.machines.map(({ z }, i) => (z < 0.5 ? starts[i] - 0.03 : [CRANK.from, press, layout.pull ?? 0][i % layout.columns]));

  return {
    group,
    lever,
    grip,
    cap,
    /** `lit(i)` 0..1 says how awake machine i is; `cranked` the crank's angle. */
    update(p: number, cranked: number, pulled: number, lit: Float32Array): void {
      wheel.rotation.z = -cranked;
      const pressed = p < press ? 0 : 0.022 * (1 - phase(p, press + 0.012, press + 0.04)) + ring((p - press - 0.04) * 14, 0.006, 4, 6);
      cap.position.set(button.x, button.y - pressed, button.z);
      lever.set(pulled);
      runs.forEach((legs, i) => {
        let left = phase(p, leaves[i], starts[i]) * legs.reduce((sum, leg) => sum + leg.length, 0);
        for (const { strip, length } of legs) {
          strip.scale.z = Math.max(0.001, Math.min(length, left));
          strip.visible = left > 0.01;
          left -= length;
        }
        lamps[i].color.copy(off).lerp(on, lit[i]);
      });
    },
  };
}
export type Floor = ReturnType<typeof createFloor>;
