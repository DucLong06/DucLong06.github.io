/**
 * figure.ts — the operator, built from primitives in metres (1.8 tall, feet at
 * y = 0, facing +z). Only the parts that move are exposed; actor.ts moves them.
 */
import {
  CapsuleGeometry, CircleGeometry, Color, CylinderGeometry, Group, LatheGeometry, MeshStandardMaterial,
  SphereGeometry, TorusGeometry, Vector2, type Mesh,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { addMesh } from './add-mesh';
import { createHead, type Head } from './head';
import { createLimb, type Limb } from './limb';
import { limitRim, SKIN_RIM, SKIN_SHARE } from './rim';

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

const cloth = (color: string) => new MeshStandardMaterial({ color, roughness: 0.86 });

export function createFigure(look: Look = {}): Figure {
  const hoodie = cloth(look.hoodie ?? '#E4E5E8');
  // Ribbing is a shade darker than whatever the hoodie is.
  const ribbing = cloth(look.hoodie ? `#${new Color(look.hoodie).multiplyScalar(0.7).getHexString()}` : '#C3C6CD');
  const trousers = cloth(look.trousers ?? '#3A3F4A');
  const shoe = cloth('#F3F3F0');
  const cobalt = new MeshStandardMaterial({ color: '#3D5CFF', roughness: 0.55 });
  // A little glow of its own, or skin turns brown against the dark blue.
  const skin = new MeshStandardMaterial({ color: look.skin ?? '#E5C9AB', roughness: 0.66, emissive: '#765C52', emissiveIntensity: 0.7 });
  limitRim(skin, SKIN_RIM, SKIN_SHARE, '', '1.0');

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
  const torso = [[0, -0.05], [0.158, -0.05], [0.17, -0.035], [0.17, 0], [0.176, 0.03], [0.17, 0.13], [0.182, 0.26], [0.192, 0.35], [0.184, 0.415], [0.15, 0.462], [0.1, 0.495], [0.062, 0.51], [0, 0.515]];
  addMesh(chest, new LatheGeometry(torso.map(([r, y]) => new Vector2(r, y)), 40), hoodie, [0, 0, 0], [1.07, 1, 0.71]);
  addMesh(chest, new CylinderGeometry(0.173, 0.166, 0.05, 40), ribbing, [0, -0.028, 0], [1.07, 1, 0.72]);
  addMesh(chest, new RoundedBoxGeometry(0.2, 0.11, 0.05, 4, 0.024), hoodie, [0, 0.075, 0.104]);          // pocket
  addMesh(chest, new TorusGeometry(0.084, 0.03, 14, 40), hoodie, [0, 0.492, -0.012], [1.1, 1.1, 1.15], [-1.12, 0, 0]);  // hood, worn down
  addMesh(chest, new SphereGeometry(0.105, 24, 16), hoodie, [0, 0.44, -0.105], [1.05, 0.95, 0.55]);
  // Like the face, it takes no shadow map, or the two part at the jaw.
  const neck = addMesh(chest, bone(0.06, 0.076, 0.11).translate(0, 0.11, 0), skin, [0, 0.44, -0.016], [1, 1, 1.1]);
  neck.receiveShadow = false;
  neck.userData.live = true;

  const head = createHead(skin, look.hair);
  head.group.position.y = 0.565;
  chest.add(head.group);

  // Lanyard: two straps that meet at the badge, which swings from there.
  const badge = new Group();
  badge.position.set(0, 0.24, 0.152);
  chest.add(badge);
  if (look.badge ?? true) {
    for (const x of [-1, 1]) {
      addMesh(chest, new CapsuleGeometry(0.0065, 0.215, 4, 8), cobalt, [x * 0.036, 0.345, 0.139], [1, 1, 0.5], [-0.12, 0, x * -0.31]);
    }
    addMesh(badge, new RoundedBoxGeometry(0.086, 0.112, 0.008, 3, 0.004), new MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.4 }), [0, -0.07, 0]);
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
