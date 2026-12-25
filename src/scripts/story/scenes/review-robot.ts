/** review-robot.ts — the reviewing bot and its beam. */
import {
  BufferAttribute, BufferGeometry, CircleGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry, Vector3, type Scene,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { addMesh } from '../../stage/add-mesh';
import { glow, plate } from '../kit';
import type { Colors } from '../types';

export interface Face { blink: number; narrow: number; glad: boolean; watch: Vector3 }

export function createRobot(scene: Scene, colors: Colors) {
  const group = new Group();
  const white = new MeshStandardMaterial({ color: '#F3F3F0', roughness: 0.45 });
  addMesh(group, new RoundedBoxGeometry(0.3, 0.24, 0.22, 4, 0.08), white);
  addMesh(group, new CylinderGeometry(0.007, 0.007, 0.08, 10), white, [0, 0.16, 0]);
  addMesh(group, new SphereGeometry(0.022, 16, 12), glow(colors.accent), [0, 0.21, 0]);
  const face = plate(0.23, 0.14, glow(colors.bg), 0.06);
  face.position.z = 0.112;
  group.add(face);

  const eyes = [-1, 1].map((side) => {
    const eye = new Group();
    eye.position.set(side * 0.05, 0, 0.115);
    const open = new Mesh(new CircleGeometry(0.024, 20), glow(colors.accent));
    const happy = new Mesh(new TorusGeometry(0.022, 0.008, 8, 20, Math.PI), glow(colors.accent));
    eye.add(open, happy);
    group.add(eye);
    return { eye, open, happy, side };
  });
  scene.add(group);

  const corners = new Float32Array(9);
  const geometry = new BufferGeometry().setAttribute('position', new BufferAttribute(corners, 3));
  const beam = new Mesh(geometry, glow(colors.accent, 0.18));
  beam.material.depthWrite = false;
  beam.frustumCulled = false;
  scene.add(beam);
  const from = new Vector3();
  const local = new Vector3();

  return {
    group,
    face({ blink, narrow, glad, watch }: Face) {
      group.updateMatrixWorld();
      local.copy(watch);
      group.worldToLocal(local);
      const x = Math.max(-0.014, Math.min(0.014, local.x * 0.03));
      const y = Math.max(-0.014, Math.min(0.014, local.y * 0.05));
      for (const { eye, open, happy, side } of eyes) {
        eye.position.set(side * 0.05 + x, y, 0.115);
        open.visible = !glad;
        happy.visible = glad;
        open.scale.y = Math.max(0.08, (1 - blink) * (1 - narrow * 0.6));
      }
    },
    /** From the eyes to the whole width of the row, which lies at `y`, `z`. */
    beam(on: boolean, left: number, y: number, z: number) {
      beam.visible = on;
      group.updateMatrixWorld();
      group.localToWorld(from.set(0, 0, 0.12));
      corners.set([from.x, from.y, from.z, left, y + 0.065, z, left, y - 0.065, z]);
      geometry.attributes.position.needsUpdate = true;
    },
  };
}
