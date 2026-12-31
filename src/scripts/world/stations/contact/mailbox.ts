/**
 * mailbox.ts — the far light the letter is sent to: a halo that stands still,
 * answers with a warm flash and rings, and two small planes circling it later.
 */
import { AdditiveBlending, CircleGeometry, ConeGeometry, Group, Mesh, MeshBasicMaterial, TorusGeometry, Vector3 } from 'three';
import { phase, spring } from '../../motion';
import { glow, icon } from '../../shapes';
import type { Colors } from '../../types';

export const LIGHT = new Vector3(3.4, 2.7, -7.5);

/** Unlit and beyond the fog, or the distance would swallow it. */
const beam = (color: string, boost: number, opacity: number): MeshBasicMaterial => {
  const material = glow(color, boost, opacity);
  material.fog = false;
  material.transparent = true;
  material.depthWrite = false;
  material.blending = AdditiveBlending;
  return material;
};

export function createMailbox(colors: Colors) {
  const group = new Group();
  group.position.copy(LIGHT);
  const core = new Mesh(new CircleGeometry(0.22, 40), beam(colors.warm, 1.4, 1));
  const halos = [0.45, 0.8, 1.3].map((r, i) => new Mesh(new CircleGeometry(r, 48), beam(colors.warm, 1, [0.14, 0.06, 0.03][i])));
  const slot = icon('envelope', '#7A4A16', 0.3);
  slot.material.fog = false;
  slot.position.z = 0.01;
  group.add(...halos, core, slot);
  const rings = [0, 1, 2].map(() => new Mesh(new TorusGeometry(1, 0.025, 8, 64), beam(colors.warm, 2, 0.8)));
  group.add(...rings);
  const small = [0, 1].map(() => {
    const paper = beam(colors.paper, 1, 0.9);
    const plane = new Mesh(new ConeGeometry(0.13, 0.4, 3).rotateX(Math.PI / 2).scale(1, 0.25, 1), paper);
    group.add(plane);
    return plane;
  });

  return {
    group,
    update(p: number, time: number) {
      const answer = spring((p - 0.845) * 12, 2.2, 0.35);
      const flash = Math.exp(-Math.max(0, p - 0.855) * 30) * phase(p, 0.835, 0.855);
      const breath = 1 + 0.06 * Math.sin(time * 2);
      core.scale.setScalar(breath * (0.6 + 0.35 * answer + 0.5 * flash));
      halos.forEach((halo, i) => halo.scale.setScalar(breath * (0.45 + 0.3 * answer + flash * (0.3 + i * 0.15))));
      rings.forEach((ring, i) => {
        const k = (p - 0.855 - i * 0.025) / 0.11;
        // after the story, one slow ring now and then
        const idle = p >= 0.99 && i === 0 ? (time * 0.4) % 1 : 0;
        const u = idle || k;
        ring.visible = u > 0 && u < 1;
        ring.scale.setScalar(0.25 + Math.max(0, u) * 1.6);
        (ring.material as MeshBasicMaterial).opacity = 0.85 * (1 - Math.min(1, Math.max(0, u)));
      });
      small.forEach((plane, i) => {
        const a = time * (0.5 + i * 0.17) + i * 3;
        plane.visible = p > 0.95;
        plane.position.set(Math.cos(a) * (1 + i * 0.4), Math.sin(a * 2) * 0.12 + i * 0.4 - 0.3, Math.sin(a) * 0.7);
        plane.rotation.y = -a;
      });
    },
  };
}
