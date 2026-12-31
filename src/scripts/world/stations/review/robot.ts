/**
 * robot.ts — the reviewing bot: a big head with eyes that read, narrow and smile,
 * two jointed arms, a carriage on a rail behind the belt.
 */
import { BoxGeometry, CircleGeometry, CylinderGeometry, Group, Mesh, Quaternion, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { addMesh } from '../../../stage/add-mesh';
import { createLimb } from '../../../stage/limb';
import { bake, glow, solid } from '../../shapes';
import type { StationKit } from '../../types';
import { SHOULDER } from './hands';

export interface Face { time: number; narrow: number; glad: boolean; watch: Vector3; lean: number; sway: number }

export function createRobot({ colors }: StationKit) {
  const group = new Group();
  const shell = solid(colors.shell, 0.3, 0.2);
  const metal = solid(colors.metal, 0.35, 0.6);
  const cobalt = solid(colors.cobalt, 0.35, 0.2);
  const lit = glow(colors.accent, 1.6);

  // Carriage and waist.
  const body = new Group();
  addMesh(body, new RoundedBoxGeometry(0.62, 0.2, 0.36, 3, 0.05), metal, [0, 0.66, 0]);
  addMesh(body, new BoxGeometry(0.5, 0.022, 0.012), lit, [0, 0.66, 0.185]);
  addMesh(body, new CylinderGeometry(0.09, 0.14, 0.5, 24), metal, [0, 0.99, 0]);
  for (const y of [0.9, 1.0, 1.1]) addMesh(body, new TorusGeometry(0.115, 0.022, 10, 28), shell, [0, y, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  addMesh(body, new RoundedBoxGeometry(0.6, 0.48, 0.38, 5, 0.14), shell, [0, 1.43, 0]);
  addMesh(body, new RoundedBoxGeometry(0.34, 0.22, 0.03, 3, 0.012), cobalt, [0, 1.42, 0.19]);
  for (let i = 0; i < 3; i++) addMesh(body, new BoxGeometry(0.22 - i * 0.05, 0.018, 0.01), lit, [-0.01 * i, 1.47 - i * 0.05, 0.208]);
  for (const x of [-1, 1]) addMesh(body, new SphereGeometry(0.1, 24, 18), cobalt, [x * SHOULDER.x * 0.94, SHOULDER.y, 0]);
  addMesh(body, new CylinderGeometry(0.07, 0.09, 0.1, 20), metal, [0, 1.71, 0]);
  bake(body);
  group.add(body);

  const head = new Group();
  head.position.y = 1.99;
  addMesh(head, new RoundedBoxGeometry(0.72, 0.5, 0.44, 6, 0.19), shell);
  addMesh(head, new RoundedBoxGeometry(0.56, 0.3, 0.05, 5, 0.022), solid(colors.dark, 0.2, 0.4), [0, -0.005, 0.212]);
  for (const x of [-1, 1]) {
    addMesh(head, new CylinderGeometry(0.11, 0.11, 0.08, 28), cobalt, [x * 0.37, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2]);
    addMesh(head, new TorusGeometry(0.065, 0.012, 8, 28), lit, [x * 0.415, 0, 0], [1, 1, 1], [0, Math.PI / 2, 0]);
  }
  bake(head);
  const antenna = new Group();
  antenna.userData.live = true;
  antenna.position.y = 0.25;
  addMesh(antenna, new CylinderGeometry(0.012, 0.016, 0.16, 10), metal, [0, 0.08, 0]);
  const bulb = glow(colors.accent, 2.2);
  addMesh(antenna, new SphereGeometry(0.045, 18, 14), bulb, [0, 0.18, 0]);
  head.add(antenna);
  const eyeLook = glow(colors.accent, 2);
  const eyes = [-1, 1].map((side) => {
    const eye = new Group();
    const open = new Mesh(new CircleGeometry(0.068, 28), eyeLook);
    const happy = new Mesh(new TorusGeometry(0.06, 0.02, 8, 24, Math.PI), eyeLook);
    const brow = new Mesh(new BoxGeometry(0.14, 0.024, 0.008), eyeLook);
    eye.add(open, happy, brow);
    head.add(eye);
    return { eye, open, happy, brow, side };
  });
  group.add(head);

  const arms = [-1, 1].map((side) => {
    const limb = createLimb(0.56, 0.56);
    limb.root.position.set(side * SHOULDER.x, SHOULDER.y, 0);
    addMesh(limb.root, new CylinderGeometry(0.05, 0.042, 0.5, 18), shell, [0, -0.28, 0]);
    addMesh(limb.lower, new SphereGeometry(0.068, 20, 14), cobalt);
    addMesh(limb.lower, new CylinderGeometry(0.06, 0.038, 0.46, 18), shell, [0, -0.29, 0]);
    addMesh(limb.end, new SphereGeometry(0.048, 18, 12), cobalt);
    // The gripper faces +z of its own frame.
    addMesh(limb.end, new CylinderGeometry(0.085, 0.07, 0.05, 28), metal, [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
    addMesh(limb.end, new TorusGeometry(0.05, 0.009, 8, 28), lit, [0, 0, 0.028]);
    for (const [x, y] of [[0, 0.1], [-0.087, -0.05], [0.087, -0.05]]) {
      addMesh(limb.end, new RoundedBoxGeometry(0.038, 0.095, 0.038, 2, 0.015), shell, [x, y, 0.02], [1, 1, 1], [0, 0, Math.atan2(y, x) - Math.PI / 2]);
    }
    // One mesh per material and bone.
    for (const bone of [limb.root, limb.lower, limb.end]) bake(bone, false);
    group.add(limb.root);
    return limb;
  });

  const target = new Vector3();
  const pole = new Vector3();
  const forward = new Vector3(0, 0, 1);
  const turn = new Quaternion();
  const look = new Vector3();

  return {
    group,
    head,
    /** Puts gripper `i` at `at` (station space), its palm facing `facing`. */
    arm(i: 0 | 1, at: Vector3, facing: Vector3, out: number) {
      const limb = arms[i];
      const side = i ? 1 : -1;
      target.copy(at).sub(group.position).sub(limb.root.position);
      const forearm = limb.reach(target, pole.set(side, -0.25, out));
      limb.end.quaternion.copy(forearm).invert().multiply(turn.setFromUnitVectors(forward, facing));
    },
    face({ time, narrow, glad, watch, lean, sway }: Face) {
      group.rotation.z = sway;
      look.copy(watch).sub(group.position).sub(head.position);
      head.rotation.set(Math.max(-0.2, Math.min(0.5, -Math.atan2(look.y, Math.hypot(look.x, look.z) + 0.4))) + lean, Math.max(-0.6, Math.min(0.6, Math.atan2(look.x, look.z + 0.6))), 0, 'YXZ');
      head.position.y = 1.99 + Math.sin(time * 1.9) * 0.012;
      antenna.rotation.z = Math.sin(time * 2.3) * 0.08 - sway * 4;
      const blink = Math.max(0.08, 1 - Math.max(0, 1 - Math.abs((time % 3.4) - 3.1) * 11));
      const x = Math.max(-0.03, Math.min(0.03, look.x * 0.04));
      for (const { eye, open, happy, brow, side } of eyes) {
        eye.position.set(side * 0.13 + x, 0, 0.241);
        open.visible = !glad;
        happy.visible = glad;
        happy.position.y = -0.02;
        open.scale.set(1, blink * (1 - narrow * 0.62), 1);
        brow.visible = narrow > 0.05;
        brow.position.y = 0.075 - narrow * 0.035;
        brow.rotation.z = side * narrow * 0.42;
      }
    },
  };
}
