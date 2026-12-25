/**
 * kit.ts — the shapes the scenes share: glass plates, glowing bars that stand for
 * text, bubbles, and a few icons. Everything is drawn here; there are no files.
 */
import {
  CanvasTexture, DoubleSide, Group, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry,
  Shape, ShapeGeometry, SRGBColorSpace, type ColorRepresentation, type Material, type Object3D,
} from 'three';

/** 0 before `from`, 1 after `to`, eased in between. */
export const ramp = (t: number, from: number, to: number): number => MathUtils.smoothstep(t, from, to);

/** 0..1 with a small overshoot, for things that pop up. */
export const pop = (k: number): number => {
  const c = MathUtils.clamp(k, 0, 1) - 1;
  return 1 + 2.7 * c ** 3 + 1.7 * c ** 2;
};

export const glow = (color: ColorRepresentation, opacity = 1): MeshBasicMaterial =>
  new MeshBasicMaterial({ color, opacity, transparent: opacity < 1, side: DoubleSide });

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

/** A speech bubble facing +z. Its origin is the tip of the tail, so it can grow from there. */
export function bubble(width: number, height: number, material: Material, tail: -1 | 1): Group {
  const group = new Group();
  const body = plate(width, height, material, height * 0.3);
  const lift = height / 2 + 0.07;
  body.position.set(tail * -(width / 2 - 0.12), lift, 0);
  const tip = new Shape();
  tip.moveTo(0, 0).lineTo(tail * -0.03, 0.1).lineTo(tail * -0.16, 0.1).closePath();
  group.add(body, new Mesh(new ShapeGeometry(tip), material));
  group.userData.body = body;    // contents go in here
  return group;
}

/** Fades everything under `root` together, each part from the opacity it has now. */
export function fader(root: Object3D): (k: number) => void {
  const parts: [Material, number][] = [];
  root.traverse((part) => {
    if (part instanceof Mesh) parts.push([part.material as Material, (part.material as Material).opacity]);
  });
  for (const [material] of parts) material.transparent = true;
  return (k) => {
    root.visible = k > 0.001;
    for (const [material, opacity] of parts) material.opacity = opacity * k;
  };
}
