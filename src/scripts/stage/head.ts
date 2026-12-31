/**
 * head.ts — the operator's head: hair, and a face that can look, blink and smile.
 * The group's origin is the top of the neck. Two meshes: skin with all the
 * features painted on it, and hair. Expressions are morph targets.
 */
import { Color, Float32BufferAttribute, Group, MathUtils, MeshStandardMaterial, Vector3, type BufferGeometry } from 'three';
import { addMesh } from './add-mesh';
import { addFeatures, type Palette } from './head-features';
import { addHair, fade } from './head-hair';
import { addMouth } from './head-mouth';
import { around, bell, CHIN_Y, CROWN_Y, STILL, type Face, type Point } from './head-shape';
import { createBuilder, type Paint } from './mesh-builder';
import { BLACK_RIM, EDGE, limitRim, SKIN_RIM, SKIN_SHARE } from './rim';

const { clamp, lerp, smoothstep } = MathUtils;

export interface Head {
  group: Group;
  /** gaze from -1 to 1 on both axes, blink and smile from 0 to 1, brow from -1 (frown) to 1 (raised) */
  express(face: { gazeX: number; gazeY: number; blink: number; smile: number; brow: number }): void;
}

const SCALE = 0.95;
/** Keeps the chin on the neck at that scale. */
const CENTER_Y = -0.023 - CHIN_Y * SCALE;

// Both ways for the gaze: the eye stops at the lids, so one way is not the other one backwards.
/** Each target is this face minus the still one. */
const TARGETS: Partial<Face>[] = [{ smile: 1 }, { grin: 1 }, { blink: 1 }, { up: 1 }, { down: 1 }, { gazeX: 1 }, { gazeY: 1 }, { gazeX: -1 }, { gazeY: -1 }];

/**
 * What faces down on the front of the face, under the nose and the lower lip, is
 * away from the key light and reads as a moustache or a bruise, as does the lower
 * edge of each brow. Those normals are bent part of the way to face forward.
 */
function liftUndersides(geometry: BufferGeometry): void {
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const lit = new Vector3(0, 0.15, 1).normalize();
  const bent = new Vector3();
  const band = (y: number, low: number, high: number) => smoothstep(y, low - 0.005, low + 0.005) * (1 - smoothstep(y, high - 0.004, high + 0.004));
  for (let i = 0; i < position.count; i++) {
    // Eased in by how far down it faces, or the change shows as a jagged line.
    const down = smoothstep(-normal.getY(i), 0, 0.4);
    if (position.getZ(i) < 0.05 || !down) continue;
    const y = position.getY(i);
    const side = Math.abs(position.getX(i));
    const share = down * (0.25 * (1 - smoothstep(side, 0.03, 0.046)) * band(y, -0.056, -0.039) + 0.5 * (1 - smoothstep(side, 0.038, 0.055)) * band(y, -0.101, -0.082))
      // The brows too, or their lower edge goes black and they look like bent tubes.
      + down * 0.85 * (1 - smoothstep(side, 0.088, 0.096)) * band(y, 0.04, 0.062);
    if (!share) continue;
    bent.fromBufferAttribute(normal, i).lerp(lit, share).normalize();
    normal.setXYZ(i, bent.x, bent.y, bent.z);
  }
}

/** The features come last, so a face that leaves the skull alone can be built without it. */
function skinGeometry(skin: Color, hair: Color, face: Face, skull = true): BufferGeometry {
  // Vertex colours multiply the skin colour, so plain skin is exactly the neck and hands.
  const paint = (hex: string, boost = 1): Paint => {
    const c = new Color(hex);
    return [(c.r / skin.r) * boost, (c.g / skin.g) * boost, (c.b / skin.b) * boost];
  };
  const black: Paint = [hair.r / skin.r, hair.g / skin.g, hair.b / skin.b];
  const tinted = (shade = 1, warm = 0): Paint => [shade * (1 + warm * 0.02), shade * (1 - warm * 0.07), shade * (1 - warm * 0.08)];
  // The bare face at a point, so lips and brows can end in exactly the colour round them.
  const at = (x: number, y: number, z = 0.1): Paint => {
    const side = Math.abs(x);
    const ahead = z > 0.05 ? 1 : 0;
    const warm = ahead * (1.35 * bell(side - 0.062, 0.026, y + 0.026, 0.022) + 1.1 * bell(x, 0.017, y + 0.025, 0.014));
    // Two small shades tucked under, between the tip and the wings.
    const nostril = ahead * bell(side - 0.0115, 0.0042, y + 0.0432, 0.0024);
    const underLip = ahead * bell(x, 0.022, y + 0.101, 0.0042);
    return tinted(1 - 0.28 * nostril - 0.08 * underLip, warm + 3 * nostril + 0.6 * underLip);
  };
  const palette: Palette = {
    skin: tinted, at,
    lash: paint('#1B1210'), brow: paint('#453934'), white: paint('#D4CFCD'), iris: paint('#43200F'), irisLow: paint('#63331A'), pupil: paint('#0A0605'),
    glint: paint('#FFFFFF', 2), lip: paint('#BC7E6E'), lipLow: paint('#DFA08C'), lipLine: paint('#AA6A62'), inside: paint('#3A1A18'), tooth: paint('#F4F0E6', 1.15),
  };

  const builder = createBuilder(face === STILL);
  const stubble = paint('#6E5C55');
  const mix = (a: Paint, b: Paint, t: number): Paint => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  // Columns are packed towards the face, most of all at the nose.
  const angle = (u: number) => {
    const t = u * 2 - 1;
    return Math.PI * (0.35 * t + 0.65 * t ** 3);
  };
  // Rows are shared out by weight: from each height up, how close they stand. Most go to the nose.
  const BANDS = [[CHIN_Y, 1], [-0.106, 1.6], [-0.055, 4], [-0.02, 1.3], [0.035, 0.75], [CROWN_Y, 0]];
  const sizes = BANDS.slice(1).map(([top], i) => (top - BANDS[i][0]) * BANDS[i][1]);
  const whole = sizes.reduce((sum, size) => sum + size, 0);
  const height = (v: number) => {
    let left = v * whole;
    let i = 0;
    while (i < sizes.length - 1 && left > sizes[i]) left -= sizes[i++];
    return BANDS[i][0] + left / BANDS[i][1];
  };
  // The grid asks for a point and then its colour, so the colour reuses the point.
  let last: Point = [0, 0, 0];
  const point = (u: number, v: number): Point => (last = around(angle(u), height(v), face));
  if (skull) builder.grid(128, 100, point, (u) => {
    const [x, y, z] = last;
    const base = at(x, y, z);
    let dark = fade(angle(u), y);
    // A grain of stubble in the middle of the fade.
    const grain = Math.sin(x * 12989.8 + y * 78233 + z * 37719) * 43758.5453;
    dark = clamp(dark + (grain - Math.floor(grain) - 0.5) * 0.3 * dark * (1 - dark), 0, 1);
    return dark < 0.55 ? mix(base, stubble, dark / 0.55) : mix(stubble, black, (dark - 0.55) / 0.45);
  }, true);
  addFeatures(builder, face, palette);
  addMouth(builder, face, palette);
  const geometry = builder.geometry();
  liftUndersides(geometry);
  return geometry;
}

export function createHead(skin: MeshStandardMaterial, hairColor = '#212022'): Head {
  const group = new Group();
  const inner = new Group();
  inner.position.y = CENTER_Y;
  inner.scale.setScalar(SCALE);
  group.add(inner);

  const hair = new Color(hairColor);
  const painted = skin.clone();
  painted.vertexColors = true;
  // Black on the fade, and the skin's own glow takes the paint too, or the fade turns brown.
  // Whites of the eyes and teeth are capped fully, at neutral, or they would glow under a blue lamp.
  const black = '(1.0 - smoothstep(0.06, 0.2, vColor.r))';
  const faded = '(1.0 - smoothstep(0.75, 0.98, vColor.r))';
  const white = 'smoothstep(1.2, 1.6, vColor.b)';
  // The fade is skin turning into hair: capped like skin in shadow it would go brown.
  // Plain skin and lips have no more blue than red in their paint; any black mixed in tips that.
  const stubbly = 'smoothstep(0.99, 1.1, vColor.b / max(vColor.r, 0.001))';
  const cap = `mix(mix(mix(${SKIN_RIM}, vec2(0.82, 0.76), ${stubbly}), vec2(1.0, 1.04), ${white}), ${BLACK_RIM}, ${black})`;
  const amount = `mix(${SKIN_SHARE}, 1.0, max(max(${white}, ${faded}), ${EDGE}))`;
  // The glow goes right out on the black, or the skin under the hair is lighter than the hair.
  const glow = 'totalEmissiveRadiance *= vColor.rgb * smoothstep(0.03, 0.1, vColor.r);';
  // Only skin and lips are lifted out of shadow; dark features, whites and the fade stay.
  limitRim(painted, cap, amount, glow, `smoothstep(0.7, 0.95, vColor.r) * (1.0 - ${stubbly})`);

  const geometry = skinGeometry(skin.color, hair, STILL);
  geometry.morphTargetsRelative = true;
  // Only smiling moves the skull; blink, brow and gaze targets leave its part at zero.
  const variants = TARGETS.map((change) => skinGeometry(skin.color, hair, { ...STILL, ...change }, 'smile' in change || 'grin' in change));
  for (const name of ['position', 'normal']) {
    const still = geometry.getAttribute(name).array;
    geometry.morphAttributes[name] = variants.map((variant) => {
      const moved = variant.getAttribute(name).array;
      const delta = new Float32Array(still.length);
      for (let i = 0, from = still.length - moved.length; i < moved.length; i++) delta[from + i] = moved[i] - still[from + i];
      return new Float32BufferAttribute(delta, 3);
    });
  }
  const face = addMesh(inner, geometry, painted);
  // Shadow maps are too coarse for a nose and lids: they leave a dark bar under the nose.
  face.receiveShadow = false;

  const builder = createBuilder();
  addHair(builder, (shade) => [hair.r * shade, hair.g * shade, hair.b * shade]);
  const gloss = new MeshStandardMaterial({ vertexColors: true, roughness: 0.66 });   // as the skin, so the fade and the shell shade alike
  limitRim(gloss, BLACK_RIM);
  const top = addMesh(inner, builder.geometry(), gloss);
  // The face takes no shadow map, so neither may the hair, or a line shows where they meet.
  top.receiveShadow = false;

  // Painted and morphed meshes lose both if baking merges them.
  face.userData.live = top.userData.live = true;

  return {
    group,
    express({ gazeX, gazeY, blink, smile, brow }) {
      // Up to a calm 0.6 the mouth only curves; past 0.7 it opens into a grin.
      const grin = smoothstep(smile, 0.7, 1);
      const soft = clamp(smile / 0.6, 0, 1) * (1 - grin);
      // A grin has the lids most of the way already, and keeps the brows where they are.
      face.morphTargetInfluences!.splice(0, TARGETS.length, soft, grin, blink * (1 - 0.3 * grin), Math.max(brow, 0) * (1 - 0.8 * grin), Math.max(-brow, 0),
        Math.max(gazeX, 0), Math.max(gazeY, 0) * (1 - grin), Math.max(-gazeX, 0), Math.max(-gazeY, 0) * (1 - grin));
    },
  };
}
