/**
 * shapes.ts — the shapes the stations share: glowing and glass materials, rounded
 * plates, drawn textures and icons, a lever, instances and mesh baking.
 */
import {
  BoxGeometry, CanvasTexture, Color, CylinderGeometry, DoubleSide, DynamicDrawUsage, Group, InstancedMesh, Matrix4, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, Shape, ShapeGeometry, SphereGeometry, SRGBColorSpace,
  Vector3, type BufferGeometry, type ColorRepresentation, type Material, type Object3D,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { addMesh } from '../stage/add-mesh';
import type { Colors } from './types';

/** Unlit light. A `boost` above 1 is what the bloom pass picks up. */
export const glow = (color: ColorRepresentation, boost = 1, opacity = 1): MeshBasicMaterial =>
  new MeshBasicMaterial({ color: new Color(color).multiplyScalar(boost), opacity, transparent: opacity < 1, side: DoubleSide });

/** A lit, matte or glossy solid. */
export const solid = (color: ColorRepresentation, roughness = 0.6, metalness = 0): MeshStandardMaterial =>
  new MeshStandardMaterial({ color, roughness, metalness });

/** See-through glass that still catches the lights. */
export const glass = (color: ColorRepresentation, opacity = 0.35): MeshStandardMaterial =>
  new MeshStandardMaterial({ color, opacity, transparent: true, roughness: 0.18, metalness: 0.1, depthWrite: false, side: DoubleSide });

export function roundedShape(width: number, height: number, radius = 0.03): Shape {
  const [x, y, r] = [width / 2, height / 2, Math.min(radius, width / 2, height / 2)];
  const shape = new Shape();
  shape.moveTo(-x + r, -y).lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r).lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y)
    .lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r).lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
  return shape;
}

/** A flat rounded rectangle facing +z, centred on the origin. */
export const plate = (width: number, height: number, material: Material, radius?: number): Mesh =>
  new Mesh(new ShapeGeometry(roundedShape(width, height, radius), 6), material);

/** Just the outline of a plate. */
export function outline(width: number, height: number, material: Material, line = 0.012, radius = 0.03): Mesh {
  const shape = roundedShape(width, height, radius);
  shape.holes.push(roundedShape(width - line * 2, height - line * 2, Math.max(0.001, radius - line)));
  return new Mesh(new ShapeGeometry(shape, 6), material);
}

/** A texture drawn with the 2D canvas. `width` and `height` are pixels. */
export function drawn(width: number, height: number, draw: (context: CanvasRenderingContext2D) => void): CanvasTexture {
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  draw(canvas.getContext('2d')!);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export type IconName = 'check' | 'cross' | 'question' | 'branch' | 'shield' | 'envelope';

const STROKES: Record<Exclude<IconName, 'question'>, (c: CanvasRenderingContext2D) => void> = {
  check: (c) => { c.moveTo(26, 68); c.lineTo(52, 94); c.lineTo(102, 38); },
  cross: (c) => { c.moveTo(36, 36); c.lineTo(92, 92); c.moveTo(92, 36); c.lineTo(36, 92); },
  branch: (c) => {
    c.moveTo(38, 42); c.lineTo(38, 86);
    c.moveTo(90, 86); c.lineTo(90, 62); c.quadraticCurveTo(90, 44, 72, 44); c.lineTo(62, 44);
    for (const [x, y] of [[38, 28], [38, 100], [90, 100]]) { c.moveTo(x + 13, y); c.arc(x, y, 13, 0, Math.PI * 2); }
  },
  shield: (c) => { c.moveTo(64, 18); c.lineTo(104, 32); c.lineTo(104, 62); c.quadraticCurveTo(100, 94, 64, 112); c.quadraticCurveTo(28, 94, 24, 62); c.lineTo(24, 32); c.closePath(); },
  envelope: (c) => { c.rect(16, 32, 96, 66); c.moveTo(18, 36); c.lineTo(64, 72); c.lineTo(110, 36); },
};

/** A line icon on a transparent square, facing +z. */
export function icon(name: IconName, color: string, size: number): Mesh<PlaneGeometry, MeshBasicMaterial> {
  const map = drawn(256, 256, (c) => {
    c.scale(2, 2);
    c.strokeStyle = c.fillStyle = color;
    c.lineWidth = 11;
    c.lineCap = c.lineJoin = 'round';
    if (name === 'question') {
      c.font = '700 104px "Mona Sans Variable", sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('?', 64, 70);
      return;
    }
    c.beginPath();
    STROKES[name](c);
    c.stroke();
  });
  return new Mesh(new PlaneGeometry(size, size), new MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: DoubleSide }));
}

/**
 * Merges the still meshes under `group` that share a material, to save draw calls.
 * Meshes with `userData.live`, instanced meshes and hidden ones stay as they are.
 * `deep` false only merges direct children.
 */
export function bake(group: Group, deep = true): Group {
  const parts = new Map<Material, Mesh[]>();
  const visit = (parent: Object3D) => {
    for (const child of parent.children) {
      if (child.userData.live || !child.visible) continue;
      if (child instanceof Mesh && !(child instanceof InstancedMesh) && !Array.isArray(child.material) && !child.children.length) {
        const list = parts.get(child.material);
        if (list) list.push(child);
        else parts.set(child.material, [child]);
      } else if (deep) visit(child);
    }
  };
  visit(group);
  group.updateMatrixWorld(true);
  const toGroup = new Matrix4().copy(group.matrixWorld).invert();
  for (const [material, meshes] of parts) {
    if (meshes.length < 2) continue;
    const geometries = meshes.map((mesh) => {
      const source = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      for (const name of Object.keys(source.attributes)) if (!['position', 'normal', 'uv'].includes(name)) source.deleteAttribute(name);
      return source.applyMatrix4(new Matrix4().multiplyMatrices(toGroup, mesh.matrixWorld));
    });
    const merged = mergeGeometries(geometries);
    geometries.forEach((geometry) => geometry.dispose());
    if (!merged) continue;
    const whole = new Mesh(merged, material);
    whole.castShadow = meshes.some((mesh) => mesh.castShadow);
    whole.receiveShadow = meshes.some((mesh) => mesh.receiveShadow);
    meshes.forEach((mesh) => { mesh.removeFromParent(); mesh.geometry.dispose(); });
    group.add(whole);
  }
  return group;
}

/** A floor lever that leans in its local x. Pivot 0.8 high, arm 0.45; rest is -10 degrees, pulled +35. */
export function createLever(colors: Colors) {
  const object = new Group();
  const metal = solid(colors.shell, 0.35, 0.45);
  const base = solid(colors.dark, 0.5, 0.3);
  addMesh(object, new RoundedBoxGeometry(0.3, 0.1, 0.22, 3, 0.03), base, [0, 0.05, 0]);
  addMesh(object, new CylinderGeometry(0.032, 0.055, 0.72, 24), metal, [0, 0.45, 0]);
  addMesh(object, new CylinderGeometry(0.065, 0.065, 0.14, 24), base, [0, 0.8, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  bake(object);
  const arm = new Group();
  arm.userData.live = true;
  arm.position.y = 0.8;
  addMesh(arm, new CylinderGeometry(0.022, 0.028, 0.45, 16), metal, [0, 0.225, 0]);
  addMesh(arm, new SphereGeometry(0.058, 24, 16), solid(colors.cobalt, 0.3, 0.2), [0, 0.45, 0]);
  object.add(arm);
  return {
    object,
    set(angle: number) { arm.rotation.z = -angle; },
    /** The middle of the knob in the lever's parent space. */
    grip(angle: number, out: Vector3): Vector3 {
      return out.set(Math.sin(angle) * 0.45, 0.8 + Math.cos(angle) * 0.45, 0).add(object.position);
    },
  };
}

const matrix = new Matrix4();
const size3 = new Vector3();
const still = new Quaternion();

/** An InstancedMesh that is placed one `put` at a time; call `commit` after. */
export class Instances extends InstancedMesh {
  constructor(geometry: BufferGeometry, material: Material, count: number) {
    super(geometry, material, count);
    this.instanceMatrix.setUsage(DynamicDrawUsage);
    this.frustumCulled = false;
  }

  put(i: number, at: Vector3, turn: Quaternion | null, size: number | Vector3, color?: Color): void {
    if (typeof size === 'number') size3.setScalar(size);
    else size3.copy(size);
    this.setMatrixAt(i, matrix.compose(at, turn ?? still, size3));
    if (color) this.setColorAt(i, color);
  }

  commit(): void {
    this.instanceMatrix.needsUpdate = true;
    if (this.instanceColor) this.instanceColor.needsUpdate = true;
  }
}

/** A box of the usual bevel, already placed. */
export const block = (parent: Group, material: Material, size: [number, number, number], position: [number, number, number], radius = 0.02): Mesh =>
  addMesh(parent, radius > 0 ? new RoundedBoxGeometry(...size, 3, radius) : new BoxGeometry(...size), material, position);
