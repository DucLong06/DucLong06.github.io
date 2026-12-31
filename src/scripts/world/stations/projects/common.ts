/**
 * common.ts — what the four dioramas share: their materials, the base they
 * stand on, digit plates and the shape of one diorama.
 */
import { Group, Mesh, MeshBasicMaterial, PlaneGeometry, type Vector3 } from 'three';
import { block, drawn, glow, solid } from '../../shapes';
import type { Direction, Frame, StationKit } from '../../types';

export function createMaterials({ colors }: StationKit) {
  return {
    shell: solid(colors.shell, 0.35, 0.3),
    metal: solid(colors.metal, 0.45, 0.4),
    dark: solid(colors.dark, 0.55, 0.25),
    paper: solid(colors.paper, 0.7),
    cobalt: solid(colors.cobalt, 0.4, 0.15),
    accent: solid(colors.accent, 0.4, 0.15),
    warm: solid(colors.warm, 0.3, 0.45),
    edge: glow(colors.accent, 1.4),
    lamp: glow(colors.warm, 1.5),
  };
}
export type Materials = ReturnType<typeof createMaterials>;

export interface Diorama {
  group: Group;
  /** Long's hands, lean, look and mood while he is here; coordinates are the diorama's own. */
  direct(p: number, out: Direction): void;
  update(frame: Frame, palm: (side: 0 | 1) => Vector3): void;
}

/** A 1.5 x 1.4 slab, 0.45 high. Returns the strip that lights when the project is picked. */
export function addBase(kit: StationKit, group: Group, mats: Materials): Mesh {
  block(group, mats.metal, [1.5, 0.36, 1.4], [0, 0.18, 0], 0.05);
  block(group, mats.shell, [1.54, 0.09, 1.44], [0, 0.405, 0], 0.03);
  const strip = block(group, glow(kit.colors.accent, 1.3), [1.3, 0.03, 0.012], [0, 0.27, 0.706], 0);
  strip.userData.live = true;
  for (const x of [-0.68, 0.68]) block(group, mats.dark, [0.05, 0.05, 0.012], [x, 0.14, 0.706], 0.01);
  const shadow = kit.blob(1.15);
  shadow.position.y = 0.008;
  group.add(shadow);
  return strip;
}

/** One digit on its own plate, facing +z. */
export function digit(char: string, color: string, size: number): Mesh<PlaneGeometry, MeshBasicMaterial> {
  const map = drawn(128, 128, (c) => {
    c.fillStyle = color;
    c.font = '700 108px "JetBrains Mono Variable", monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(char, 64, 70);
  });
  return new Mesh(new PlaneGeometry(size, size), new MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
}
