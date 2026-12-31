/**
 * gears.ts — Languages: seven meshing gears, one per language. Long's crank turns
 * the first; every other follows at the exact ratio of its teeth.
 */
import { ExtrudeGeometry, Group, Path, Shape } from 'three';
import { addMesh } from '../../../stage/add-mesh';
import { coast } from '../../motion';
import { bake } from '../../shapes';
import { box, live, rod, type Clock, type Materials } from './kit';

const MODULE = 0.0145;
const TEETH = [24, 14, 20, 12, 28, 16, 18];
const PLACES: [number, number][] = [[-0.155, 0.377], [0.091, 0.252], [0.334, 0.292], [0.344, 0.524], [0.116, 0.702], [-0.165, 0.853], [-0.349, 0.689]];

function gearShape(teeth: number): Shape {
  const pitch = (teeth * MODULE) / 2;
  const [root, tip, step] = [pitch - MODULE * 1.1, pitch + MODULE * 0.85, (Math.PI * 2) / teeth];
  const shape = new Shape();
  for (let k = 0; k < teeth; k++) {
    // Tooth k is centred at k * step; it is narrower at the tip and leaves backlash at the pitch circle.
    for (const [at, radius] of [[-0.3, root], [-0.14, tip], [0.14, tip], [0.3, root]]) {
      const angle = (k + at) * step;
      const [x, y] = [Math.cos(angle) * radius, Math.sin(angle) * radius];
      if (k === 0 && at === -0.3) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
  }
  // Spoke windows.
  if (teeth >= 14) for (let k = 0; k < 4; k++) {
    const hole = new Path();
    const from = k * (Math.PI / 2) + 0.22;
    hole.absarc(0, 0, root * 0.74, from, from + Math.PI / 2 - 0.44, false);
    hole.absarc(0, 0, root * 0.34, from + Math.PI / 2 - 0.44, from, true);
    shape.holes.push(hole);
  }
  return shape;
}

export function createGears(m: Materials) {
  const group = new Group();
  // The board they are mounted on, on two feet.
  box(group, m.dark, 1.08, 1, 0.05, 0, 0.54, -0.1);
  for (const x of [-0.42, 0.42]) box(group, m.metal, 0.1, 0.06, 0.22, x, 0.03, -0.07);
  for (const x of [-0.5, 0.5]) for (const y of [0.09, 0.99]) rod(group, m.shell, 0.018, 0.02, x, y, -0.07, true);
  const looks = [m.shell, m.cobalt, m.accent, m.metal];
  const angles = TEETH.map(() => 0);
  const wheels = TEETH.map((teeth, i) => {
    const wheel = live(group);
    wheel.position.set(PLACES[i][0], PLACES[i][1], 0);
    const geometry = new ExtrudeGeometry(gearShape(teeth), { depth: 0.05, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.004, bevelSegments: 2, curveSegments: 8 });
    geometry.translate(0, 0, -0.025);
    const look = looks[i % looks.length];
    addMesh(wheel, geometry, look);
    rod(wheel, look === m.shell ? m.cobalt : m.shell, teeth * MODULE * 0.11, 0.08, 0, 0, 0.012, true);
    rod(wheel, m.dark, 0.012, 0.09, 0, 0, 0.012, true);
    box(wheel, m.dark, teeth * MODULE * 0.12, 0.008, 0.01, 0, 0, 0.055);
    bake(wheel);
    rod(group, m.metal, 0.018, 0.08, PLACES[i][0], PLACES[i][1], -0.06, true);
    return wheel;
  });
  bake(group);

  return {
    group,
    /** `cranked` is the angle of Long's crank so far. */
    update({ run, time, age }: Clock, cranked: number): void {
      angles[0] = cranked * 0.55 + time * 0.55 * run + (age < 0 ? 0 : coast(age, 8, 1.7));
      for (let i = 1; i < TEETH.length; i++) {
        const [ax, ay] = PLACES[i - 1];
        const [bx, by] = PLACES[i];
        const at = Math.atan2(by - ay, bx - ax);
        // Rolls on the one before it, with a gap where that one has a tooth.
        angles[i] = at + Math.PI + Math.PI / TEETH[i] - ((angles[i - 1] - at) * TEETH[i - 1]) / TEETH[i];
      }
      wheels.forEach((wheel, i) => { wheel.rotation.z = angles[i]; });
    },
  };
}
