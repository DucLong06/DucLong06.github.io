/**
 * kit.ts — what the six machines share: the materials, a bevelled box and the
 * clock each one is given.
 */
import { CylinderGeometry, Group, Mesh, type Material, Color } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { addMesh } from '../../../stage/add-mesh';
import { glow, solid } from '../../shapes';
import type { Colors } from '../../types';

export interface Clock {
  /** 0 still, 1 running; in between while it starts */
  run: number;
  /** story seconds since it was started, negative before */
  since: number;
  /** ambient seconds */
  time: number;
  /** seconds since it was asked to perform, negative when not */
  age: number;
}

/** A machine inside a 1 m cube: origin in the middle of its floor, front at +z. */
export interface Machine {
  group: Group;
  update(clock: Clock): void;
}

export function materials(colors: Colors) {
  return {
    shell: solid(colors.shell, 0.34, 0.3),
    metal: solid(colors.metal, 0.3, 0.6),
    // back plates and columns: lifted towards metal, or they sink into the background
    dark: solid(`#${new Color(colors.dark).lerp(new Color(colors.metal), 0.5).getHexString()}`, 0.6, 0.2),
    cobalt: solid(colors.cobalt, 0.32, 0.25),
    accent: solid(colors.accent, 0.36, 0.2),
    warm: glow(colors.warm, 1.25),
    light: glow(colors.accent, 1.35),
    stop: glow(colors.stop, 1.2),
  };
}
export type Materials = ReturnType<typeof materials>;

export const box = (parent: Group, material: Material, w: number, h: number, d: number, x: number, y: number, z: number): Mesh =>
  // One bevel segment: there are a few hundred of these.
  addMesh(parent, new RoundedBoxGeometry(w, h, d, 1, Math.min(w, h, d) * 0.28), material, [x, y, z]);

/** A cylinder with its axis along y, or along z when `flat`. */
export const rod = (parent: Group, material: Material, radius: number, length: number, x: number, y: number, z: number, flat = false): Mesh =>
  addMesh(parent, new CylinderGeometry(radius, radius, length, 18), material, [x, y, z], [1, 1, 1], [flat ? Math.PI / 2 : 0, 0, 0]);

/** Marks a group as moving, so baking leaves it alone. */
export function live(parent: Group): Group {
  const group = new Group();
  group.userData.live = true;
  parent.add(group);
  return group;
}
