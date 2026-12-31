/**
 * figure.ts — the operator, built from primitives in metres (1.8 tall, feet at
 * y = 0, facing +z). Only the parts that move are exposed; actor.ts moves them.
 */
import {
  CapsuleGeometry, CatmullRomCurve3, CircleGeometry, Color, CylinderGeometry, Float32BufferAttribute, Group,
  LatheGeometry, MathUtils, MeshStandardMaterial, SphereGeometry, TorusGeometry, Vector2, Vector3, type BufferGeometry, type Mesh,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { addMesh } from './add-mesh';
import { createHead, type Head } from './head';
import { createLimb, type Limb } from './limb';
import { createBuilder } from './mesh-builder';
import { BLACK_RIM, limitRim, SKIN_RIM, SKIN_SHARE } from './rim';

export const HIP_HEIGHT = 0.87;
export const ANKLE_HEIGHT = 0.075;

export interface Figure {
  root: Group;
  hips: Group;
  chest: Group;
  badge: Group;
  head: Head;
  /** pivots at its base, inside the hood */
  neck: Mesh;
  /** index 0 is the figure's right side (-x), 1 is the left (+x) */
  arms: [Limb, Limb];
  legs: [Limb, Limb];
  /** the four fingers of each hand, pivot at the knuckles */
  fingers: [Group, Group];
}

export interface Look { hoodie?: string; trousers?: string; skin?: string; hair?: string; badge?: boolean }

/** A tapered bone hanging from the origin, with round ends. */
function bone(top: number, bottom: number, length: number): LatheGeometry {
  const points: Vector2[] = [];
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8 - 1) * (Math.PI / 2);
    points.push(new Vector2(Math.cos(a) * bottom, -length + Math.sin(a) * bottom));
  }
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * (Math.PI / 2);
    points.push(new Vector2(Math.cos(a) * top, Math.sin(a) * top));
  }
  return new LatheGeometry(points, 24);
}

/** The torso's outline as [radius, y], and how it is widened and flattened. */
const TORSO = [[0, -0.05], [0.158, -0.05], [0.17, -0.035], [0.17, 0], [0.176, 0.03], [0.17, 0.13], [0.182, 0.26], [0.192, 0.35], [0.184, 0.415], [0.15, 0.462], [0.1, 0.495], [0.062, 0.51], [0, 0.515]];
const WIDE = 1.07;
const DEEP = 0.71;

/** The torso's radius at a height above its waist. */
function girth(y: number): number {
  const i = TORSO.findIndex(([, h]) => h >= y);
  if (i < 0) return 0;
  const [r0, y0] = TORSO[i - 1];
  const [r1, y1] = TORSO[i];
  return MathUtils.mapLinear(y, y0, y1, r0, r1);
}

/** Zero uv: bake() silently leaves apart geometries that do not share their attributes. */
function withUv(geometry: BufferGeometry): BufferGeometry {
  return geometry.setAttribute('uv', new Float32BufferAttribute(geometry.getAttribute('position').count * 2, 2));
}

/**
 * The torso and the hood, worn down, as one surface, so that no line shows where
 * they meet: up the body, over the shoulders to the foot of the collar, up its
 * outer face, over a soft rim, V in front, and down inside. The rest of the hood
 * is folded on the back.
 */
function hoodedTorso(): BufferGeometry {
  const builder = createBuilder(false);
  const plain = (): [number, number, number] => [1, 1, 1];

  const COLS = 40;
  const LOWER = 7;         // the torso's own rings, up to where the curve takes over
  const ROWS = LOWER + 52; // four rows to each span of the curve
  const column = Array.from({ length: COLS }, (_, i) => {
    const phi = (i / COLS) * Math.PI * 2 - Math.PI;   // 0 is the front
    const turn = Math.abs(phi);
    const sin = Math.sin(phi);
    const cos = Math.cos(phi);
    const onTorso = ([r, y]: number[]) => new Vector3(r * WIDE * sin, y, r * DEEP * cos);
    const radius = 1 / Math.hypot(sin / 0.108, cos / (cos > 0 ? 0.115 : 0.12));
    const thick = MathUtils.lerp(0.011, 0.018, Math.min(1, turn));
    const y = 0.49 + 0.076 * Math.sin(Math.min(1, turn / 1.9) * (Math.PI / 2)) ** 0.85 - 0.012 * MathUtils.smoothstep(turn, 1.9, Math.PI);
    const side = MathUtils.smoothstep(turn, 0.3, 1.5);
    const foot = y + thick - MathUtils.lerp(0.03, 0.056, side);   // the band's height
    const at = (out: number, height: number) => new Vector3((radius + out) * sin, height, (radius + out) * cos - 0.012);
    const round = (out: number, up: number) => at(out * thick, y + up * thick);
    const shoulder = onTorso(TORSO[8]).lerp(at(thick, foot), 0.5);
    shoulder.add(new Vector3(sin, 0.4, cos).multiplyScalar(MathUtils.lerp(0.003, 0.016, side * (1 + Math.min(0, cos)))));
    const curve = new CatmullRomCurve3([
      onTorso(TORSO[LOWER]), onTorso(TORSO[8]), shoulder,
      at(thick * 0.95, foot - 0.003), at(thick * 0.4, foot), at(thick * 0.85, foot + 0.005),   // the crease
      at(thick * 1.08, (foot + y) / 2),   // the outer face, all but flat
      round(1, -0.15), round(0.75, 0.7), round(0, 1), round(-0.75, 0.7), round(-1, -0.1),
      at(-0.012, Math.min(y - 0.07, 0.465)),
      new Vector3(0.03 * sin, 0.47, 0.03 * cos - 0.012),                    // a floor around the neck
    ]);
    return Array.from({ length: ROWS + 1 }, (_, j) => (j < LOWER ? onTorso(TORSO[j]) : curve.getPoint((j - LOWER) / (ROWS - LOWER))).toArray());
  });
  builder.grid(COLS, ROWS, (u, v) => column[Math.round(u * COLS) % COLS][Math.round(v * ROWS)], plain, true);

  // The fold: a U-shaped cushion, its rounded edge buried just inside the back.
  builder.grid(40, 28, (u, v) => {
    const side = -Math.cos(u * Math.PI);        // packs columns at the edges
    const down = (1 - Math.cos(v * Math.PI)) / 2;
    const y = 0.345 + 0.21 * down;              // v runs up
    const t = 1 - down;                         // 0 at the nape, 1 at the tip of the U
    const half = t < 0.35 ? 0.142 - 0.055 * (1 - t / 0.35) ** 2 : 0.142 * Math.sqrt(Math.max(0, 1 - ((t - 0.35) / 0.65) ** 2));
    const x = side * half;
    const puff = (0.082 - 0.03 * t) * MathUtils.lerp(0.25, 1, MathUtils.smoothstep(t, 0, 0.4)) * Math.max(0, 1 - side * side) ** 0.6 * Math.max(0, 1 - t ** 4) ** 0.5;
    const back = (y > 0.415 ? 0.112 : DEEP * girth(y) - 0.02) - 3.5 * x * x;   // inside the body, so the edges sink into it
    // u runs to -x here, so that the cushion faces backwards.
    return [-x, y, -back - puff];
  }, plain);
  return withUv(builder.geometry());
}

/** Two flat ribbons, straight from under the collar to the slot of the badge. */
function lanyard(): BufferGeometry {
  const builder = createBuilder(false);
  for (const side of [1, -1]) {
    builder.grid(1, 1, (u, v) => [
      MathUtils.lerp(-0.003, 0.061, v) * side + (u - 0.5) * 0.013,
      MathUtils.lerp(0.436, 0.512, v),
      MathUtils.lerp(0.1435, 0.101, v) + (side < 0 ? 0.001 : 0),   // one lies on the other
    ], () => [1, 1, 1]);
  }
  return builder.geometry();
}

const cloth = (color: string) => new MeshStandardMaterial({ color, roughness: 0.86 });

export function createFigure(look: Look = {}): Figure {
  const hoodie = cloth(look.hoodie ?? '#D8DBE1');
  // Lifts the deepest folds out of the tone mapper's toe, which turns them brown.
  hoodie.emissive.set('#1F283A');
  limitRim(hoodie, BLACK_RIM, '0.7');   // or the page's blue lamps turn the grey lavender
  // Ribbing is a shade darker than whatever the hoodie is.
  const ribbing = cloth(look.hoodie ? `#${new Color(look.hoodie).multiplyScalar(0.7).getHexString()}` : '#B8BAC0');
  const trousers = cloth(look.trousers ?? '#3A3F4A');
  const shoe = cloth('#F3F3F0');
  const cobalt = new MeshStandardMaterial({ color: '#3D5CFF', roughness: 0.55 });
  // A little glow of its own, or skin turns brown against the dark blue.
  const skin = new MeshStandardMaterial({ color: look.skin ?? '#E8C4A2', roughness: 0.66, emissive: '#765C52', emissiveIntensity: 0.7 });
  limitRim(skin, SKIN_RIM, SKIN_SHARE, '', '1.0');
  // The neck stands in the shade of the jaw: darker and redder, most at the top.
  const shaded = new MeshStandardMaterial({ color: skin.color, roughness: 0.7, vertexColors: true, emissive: '#6A4A42', emissiveIntensity: 0.5 });
  limitRim(shaded, SKIN_RIM, SKIN_SHARE);

  const dark = new MeshStandardMaterial({ color: '#24262E', roughness: 0.4, metalness: 0.3 });
  const glass = new MeshStandardMaterial({ color: '#0B0D14', roughness: 0.15, metalness: 0.4 });
  const steel = new MeshStandardMaterial({ color: '#8B909C', roughness: 0.35, metalness: 0.6 });

  const root = new Group();
  const hips = new Group();
  hips.position.y = HIP_HEIGHT;
  root.add(hips);
  addMesh(hips, new SphereGeometry(0.148, 28, 20), trousers, [0, 0.02, 0], [1, 0.72, 0.74]);

  const chest = new Group();
  chest.position.y = 0.06;
  hips.add(chest);
  addMesh(chest, hoodedTorso(), hoodie);
  addMesh(chest, new CylinderGeometry(0.173, 0.166, 0.05, 40), ribbing, [0, -0.028, 0], [1.07, 1, 0.72]);
  addMesh(chest, new RoundedBoxGeometry(0.2, 0.11, 0.05, 4, 0.024), hoodie, [0, 0.075, 0.104]);          // pocket
  // Like the face, it takes no shadow map, or the two part at the jaw.
  const column = bone(0.06, 0.076, 0.11).translate(0, 0.11, 0);
  const shade: number[] = [];
  const points = column.getAttribute('position');
  const tint = new Color();
  for (let i = 0; i < points.count; i++) {
    tint.set('#E2C6BA').lerp(new Color('#C9A093'), MathUtils.smoothstep(points.getY(i), 0.04, 0.11));
    shade.push(tint.r, tint.g, tint.b);
  }
  column.setAttribute('color', new Float32BufferAttribute(shade, 3));
  const neck = addMesh(chest, column, shaded, [0, 0.44, -0.016], [0.92, 1, 1.1]);
  neck.receiveShadow = false;
  neck.userData.live = true;

  const head = createHead(skin, look.hair);
  head.group.position.y = 0.565;
  chest.add(head.group);

  // Lanyard: two straps that meet at the badge, which swings from there.
  const badge = new Group();
  badge.position.set(0, 0.446, 0.138);
  chest.add(badge);
  if (look.badge ?? true) {
    addMesh(chest, lanyard(), new MeshStandardMaterial({ color: '#5A8AE2', roughness: 0.6 }));
    const white = new MeshStandardMaterial({ color: '#F7F9FF', roughness: 0.5, emissive: '#565C68' });
    // Twice as deep and then halved: a box's corners cannot be rounder than half its depth.
    addMesh(badge, new RoundedBoxGeometry(0.062, 0.069, 0.012, 3, 0.006), white, [0, -0.036, 0], [1, 1, 0.5]);
    addMesh(badge, new RoundedBoxGeometry(0.018, 0.005, 0.002, 2, 0.001), dark, [0, -0.009, 0.003]);
  }

  const fingers: Group[] = [];
  const arm = (side: number): Limb => {
    const limb = createLimb(0.265, 0.24);
    limb.root.position.set(side * 0.17, 0.398, 0);
    addMesh(limb.root, bone(0.063, 0.054, 0.265), hoodie);
    // The left sleeve is pushed up a little, to show the watch.
    const pushed = side > 0 ? 0.03 : 0;
    addMesh(limb.lower, bone(0.054, 0.044, 0.212 - pushed), hoodie);
    addMesh(limb.lower, new CylinderGeometry(0.048, 0.046, 0.05, 24), ribbing, [0, -0.214 + pushed, 0]);
    if (side > 0) {
      addMesh(limb.lower, new CylinderGeometry(0.027, 0.024, 0.075, 20), skin, [0, -0.213, 0], [0.82, 1, 1.18]);
      addMesh(limb.lower, new CylinderGeometry(0.029, 0.029, 0.022, 28), dark, [0, -0.225, 0], [0.86, 1, 1.2]);
      addMesh(limb.lower, new CylinderGeometry(0.023, 0.023, 0.012, 28), dark, [0.027, -0.225, 0], [1, 1, 1], [0, 0, Math.PI / 2]);
      addMesh(limb.lower, new TorusGeometry(0.021, 0.0028, 8, 32), steel, [0.0332, -0.225, 0], [1, 1, 1], [0, Math.PI / 2, 0]);
      addMesh(limb.lower, new CircleGeometry(0.019, 28), glass, [0.0332, -0.225, 0], [1, 1, 1], [0, Math.PI / 2, 0]);
    }
    // Hanging, the palm faces the thigh and the thumb points forward.
    addMesh(limb.end, new RoundedBoxGeometry(0.03, 0.085, 0.072, 4, 0.014), skin, [0, -0.048, 0]);
    const curl = new Group();
    curl.position.y = -0.085;
    limb.end.add(curl);
    fingers.push(curl);
    [0.074, 0.084, 0.078, 0.062].forEach((length, i) => {
      addMesh(curl, new CapsuleGeometry(0.0095, length - 0.019, 4, 10), skin, [0, -length / 2, 0.0275 - i * 0.0185], [1, 1, 1], [(1.4 - i) * -0.05, 0, side * -0.09]);
    });
    addMesh(limb.end, new CapsuleGeometry(0.011, 0.042, 4, 10), skin, [side * -0.006, -0.062, 0.046], [1, 1, 1], [-0.62, 0, 0]);
    chest.add(limb.root);
    return limb;
  };

  const leg = (side: number): Limb => {
    const limb = createLimb(0.4, 0.395);
    limb.root.position.x = side * 0.078;
    addMesh(limb.root, bone(0.084, 0.07, 0.4), trousers);
    addMesh(limb.lower, bone(0.071, 0.057, 0.36), trousers);
    addMesh(limb.lower, new CylinderGeometry(0.063, 0.062, 0.06, 24), trousers, [0, -0.352, 0]);
    addMesh(limb.end, new CapsuleGeometry(0.047, 0.125, 8, 20), shoe, [0, -0.026, 0.05], [0.98, 1, 0.9], [Math.PI / 2, 0, 0]);
    addMesh(limb.end, new CapsuleGeometry(0.049, 0.13, 8, 24), cobalt, [0, -0.064, 0.05], [1, 1, 0.22], [Math.PI / 2, 0, 0]);
    hips.add(limb.root);
    return limb;
  };

  const arms: [Limb, Limb] = [arm(-1), arm(1)];
  return { root, hips, chest, badge, head, neck, arms, legs: [leg(-1), leg(1)], fingers: [fingers[0], fingers[1]] };
}
