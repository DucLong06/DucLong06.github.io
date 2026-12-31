/**
 * head.ts — the operator's head: hair, and a face that can look, blink and smile.
 * The group's origin is the top of the neck. One mesh and one material: skin
 * with all the features painted on it, and the hair. Expressions are morph targets.
 */
import { Color, Float32BufferAttribute, Group, MathUtils, type MeshStandardMaterial, Vector3, type BufferGeometry } from 'three';
import { addMesh } from './add-mesh';
import { addBrows, addEars, addEyes, addIrises, type Palette } from './head-features';
import { addHair, fade, hairline } from './head-hair';
import { addMouth } from './head-mouth';
import { carry } from './head-carry';
import { GRIN, NOWHERE, place, placeOnFace, SHUT } from './head-chart';
import { addPicture } from './head-picture';
import { around, bell, CHIN_Y, CROWN_Y, STILL, front, type Face, type Point } from './head-shape';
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
 * What faces down on the front of the face, under the lower lip, is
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
    if (position.getZ(i) < 0.05) continue;
    // Eased in by how far down it faces, or the change shows as a jagged line.
    const down = smoothstep(-normal.getY(i), 0, 0.4);
    if (!down) continue;
    const y = position.getY(i);
    const side = Math.abs(position.getX(i));
    const share = down * (0.75 * (1 - smoothstep(side, 0.038, 0.055)) * band(y, -0.101, -0.085))
      // The brows too, or their lower edge goes black and they look like bent tubes.
      + down * 0.85 * (1 - smoothstep(side, 0.088, 0.096)) * band(y, 0.036, 0.062);
    if (!share) continue;
    bent.fromBufferAttribute(normal, i).lerp(lit, share).normalize();
    normal.setXYZ(i, bent.x, bent.y, bent.z);
  }
}

/** Spreads 0 to 1 over bands of [from, weight]: the more weight, the closer the grid lines stand. */
function spread(bands: number[][]): (v: number) => number {
  const sizes = bands.slice(1).map(([to], i) => (to - bands[i][0]) * bands[i][1]);
  const whole = sizes.reduce((sum, size) => sum + size, 0);
  return (v) => {
    let left = v * whole;
    let i = 0;
    while (i < sizes.length - 1 && left > sizes[i]) left -= sizes[i++];
    return bands[i][0] + left / bands[i][1];
  };
}
// Rows are closest at the nose, the chin and the crown; columns at the nose and the temple.
const height = spread([[CHIN_Y, 5], [-0.14, 2.5], [-0.128, 1], [-0.106, 1.6], [-0.056, 5], [-0.02, 1.3], [0.035, 1.2], [0.155, 0.5], [CROWN_Y, 0]]);
const turn = spread([[0, 4.5], [0.35, 1.4], [0.9, 3], [1.35, 1.3], [Math.PI, 0]]);
const angle = (u: number) => Math.sign(u - 0.5) * turn(Math.abs(u * 2 - 1));

/** The parts in the order they are built. A morph target starts at the first part its face moves. */
const SKULL = 2;
const EYES = 5;
const IRISES = 6;

/** The still skull's points, in the order the grid asks for them. */
let skullPoints: Point[] = [];

function skinGeometry(skin: Color, hair: Color, face: Face, first = 0): BufferGeometry {
  // Vertex colours multiply the skin colour, so plain skin is exactly the neck and hands.
  const paint = (hex: string, boost = 1): Paint => {
    const c = new Color(hex);
    return [(c.r / skin.r) * boost, (c.g / skin.g) * boost, (c.b / skin.b) * boost];
  };
  const black: Paint = [hair.r / skin.r, hair.g / skin.g, hair.b / skin.b];
  // Red stays near 1 where only the hue should change, or the shader takes it for fade.
  // Paler and more golden than the neck: warm lamps and the tone curve take the green and blue down again.
  const tinted = (shade = 1, warm = 0): Paint => [shade * (1.04 + warm * 0.02), shade * (1.19 - warm * 0.075), shade * (1.29 - warm * 0.09)];
  // The soft shade the lamps do not make: darker and redder, never grey.
  const deepen = ([r, g, b]: Paint, by: number): Paint => [r * (1 - 0.36 * by), g * (1 - 0.6 * by), b * (1 - 0.66 * by)];
  // The bare face at a point, so lips and brows can end in exactly the colour round them.
  const at = (x: number, y: number, z = 0.1): Paint => {
    const side = Math.abs(x);
    const ahead = smoothstep(z, 0.02, 0.085);
    const blush = 2.3 * bell(side - 0.072, 0.034, y + 0.026, 0.028) + 1.8 * bell(x, 0.024, y + 0.037, 0.014)
      // The closed lids are warm.
      + bell(side - 0.05, 0.022, y - 0.027, 0.008)
      + 1.3 * smoothstep(-y, 0.04, 0.12);
    const nostril = bell(side - 0.0155, 0.0055, y + 0.0445, 0.0026);
    const shade =
      // Between brow, bridge and eye, running on down the side of the nose.
      0.62 * bell(side - 0.026, 0.016, y - 0.027, 0.017) + 0.24 * bell(side - 0.019, 0.008, y - 0.004, 0.024)
      + 0.25 * bell(side - 0.053, 0.028, y - 0.037, 0.007)                             // under the brows
      + 0.42 * bell(Math.hypot(side - 0.0205, y + 0.034) - 0.013, 0.004) * smoothstep(side, 0.022, 0.033) // round the wings
      + 0.34 * bell(x, 0.019, y + 0.054, 0.006)                                        // under the nose
      + 0.5 * bell(x, 0.028, y + 0.094, 0.006)                                         // under the lower lip
      + 0.45 * smoothstep(5 * x * x - 0.115 - y, 0, 0.034) * smoothstep(side, 0.005, 0.07);                              // the edge of the jaw
    return deepen(tinted(1 - 0.3 * ahead * nostril, ahead * (blush + 2.5 * nostril)), ahead * shade);
  };
  const palette: Palette = {
    skin: tinted, at,
    lash: paint('#3A1E14'), brow: paint('#524744'), white: paint('#EDEAE6', 1.15), iris: paint('#46200C'), irisLow: paint('#6B3514'), pupil: paint('#0A0605'),
    glint: paint('#F4F6FA', 1.5), lip: paint('#D89284'), lipLow: paint('#EDAA98'), lipLine: paint('#B8736A'), inside: paint('#4A1C17'), tooth: paint('#F4F0EA', 1.1),
    ear: [1.02, 1.05, 1.08], earBowl: [1, 0.78, 0.7],
  };

  // Only these three faces have a picture.
  const builder = createBuilder(face === STILL, face === STILL || face.grin || face.blink ? placeOnFace : undefined);
  const stubble = paint('#807472');
  const mix = (a: Paint, b: Paint, t: number): Paint => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  /** The skull's paint: the face, going over into the fade. */
  const scalp = (turn: number, [x, y, z]: Point): Paint => {
    // A narrow shadow along the hairline, under the fringe.
    const base = deepen(at(x, y, z), 0.45 * (1 - smoothstep(Math.abs(turn), 0.9, 1.2)) * smoothstep(y - hairline(turn), -0.012, 0));
    let dark = fade(turn, y);
    // A faint grain of stubble in the middle of the fade.
    const grain = Math.sin(x * 12989.8 + y * 78233 + z * 37719) * 43758.5453;
    dark = clamp(dark + (grain - Math.floor(grain) - 0.5) * 0.08 * dark * (1 - dark), 0, 1);
    return dark < 0.55 ? mix(base, stubble, dark / 0.55) : mix(stubble, black, (dark - 0.55) / 0.45);
  };
  // The grid asks for a point and then its colour, so the colour reuses the point.
  let last: Point = [0, 0, 0];
  let moved = false;
  let next = 0;
  const point = (u: number, v: number): Point => {
    // Brows and lids leave the shape of the skull alone: its points only slide.
    const slides = !face.smile && !face.grin && face !== STILL;
    last = slides ? skullPoints[next++] : around(angle(u), height(v), face);
    if (face === STILL) skullPoints.push(last);
    moved = false;
    if (face === STILL || last[2] < 0) return last;
    const [x, y] = carry(last[0], last[1], face);
    moved = Math.abs(x - last[0]) + Math.abs(y - last[1]) > 1e-5;
    return moved ? (last = [x, y, front(x, y, face)]) : last;
  };
  const addSkull = () => builder.grid(104, 76, point, (u) => scalp(angle(u), last), true, (u, v) => (moved ? placeOnFace(last[0], last[1]) : place(angle(u), height(v))));
  [
    () => addHair(builder, (turn, y, shade, over) => mix(scalp(turn, around(turn, y)), [black[0] * shade, black[1] * shade, black[2] * shade], over)),
    () => addEars(builder, palette),
    addSkull,
    () => addMouth(builder, face, palette),
    () => addBrows(builder, face, palette),
    () => addEyes(builder, face, palette),
    () => addIrises(builder, face, palette),
  ].slice(first).forEach((add) => add());
  const geometry = builder.geometry();
  liftUndersides(geometry);
  return geometry;
}

export function createHead(skin: MeshStandardMaterial, hairColor = '#424243'): Head {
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
  const faded = '(1.0 - smoothstep(0.5, 0.75, vColor.r))';
  const white = 'smoothstep(1.36, 1.7, vColor.b)';
  // The fade is skin turning into hair: capped like skin in shadow it would go brown.
  // Skin and lips have hardly more blue than red in their paint; black mixed in tips that.
  const stubbly = 'smoothstep(1.3, 1.46, vColor.b / max(vColor.r, 0.001))';
  // The cap follows the paint, or blush and lips would all hit it and vanish under blue lamps.
  const cap = `mix(mix(mix(${SKIN_RIM} * min(vColor.gb / max(vColor.r, 0.001) / vec2(1.14, 1.24), vec2(1.0)), vec2(0.82, 0.76), ${stubbly}), vec2(1.0, 1.04), ${white}), ${BLACK_RIM}, ${black})`;
  const amount = `mix(${SKIN_SHARE}, 1.0, max(max(${white}, ${faded}), ${EDGE}))`;
  // The glow goes right out on the black, or the skin under the hair is lighter than the hair.
  const glow = 'totalEmissiveRadiance *= vColor.rgb * smoothstep(0.03, 0.1, vColor.r);';
  // Only skin and lips are lifted out of shadow; dark features, whites and the fade stay.
  limitRim(painted, cap, amount, `${glow}\n  roughnessFactor = mix(roughnessFactor, 0.54, ${black});`, `smoothstep(0.75, 1.02, vColor.r) * (1.0 - ${stubbly})`);

  skullPoints = [];
  const geometry = skinGeometry(skin.color, hair, STILL);
  geometry.morphTargetsRelative = true;
  const variants = TARGETS.map((change) => skinGeometry(skin.color, hair, { ...STILL, ...change },
    'gazeX' in change || 'gazeY' in change ? IRISES : 'blink' in change ? EYES : SKULL));
  for (const name of ['position', 'normal']) {
    const still = geometry.getAttribute(name).array;
    geometry.morphAttributes[name] = variants.map((variant) => {
      const moved = variant.getAttribute(name).array;
      const delta = new Float32Array(still.length);
      for (let i = 0, from = still.length - moved.length; i < moved.length; i++) delta[from + i] = moved[i] - still[from + i];
      return new Float32BufferAttribute(delta, 3);
    });
  }
  // Where the vertices of the grin and of the closed lids lie in their own pictures.
  for (const [name, target, copy] of [['uvGrin', 1, GRIN], ['uvShut', 2, SHUT]] as const) {
    const still = geometry.getAttribute('uv').array;
    const own = variants[target].getAttribute('uv').array;
    const spots = new Float32Array(still);
    spots.set(own, still.length - own.length);
    for (let i = 0; i < spots.length; i += 2) {
      // Ears and eyes, to the right of the unrolled head, look the same in every face.
      const other = spots[i] > 1290;
      spots[i] = other ? NOWHERE[0] : spots[i] + copy.dx;
      spots[i + 1] = other ? NOWHERE[1] : spots[i + 1] + copy.dy;
    }
    geometry.setAttribute(name, new Float32BufferAttribute(spots, 2));
  }
  const face = addMesh(inner, geometry, painted);
  const setPicture = addPicture(face, painted);
  // Shadow maps are too coarse for a nose and lids: they leave a dark bar under the nose.
  face.receiveShadow = false;

  // A painted and morphed mesh loses both if baking merges it.
  face.userData.live = true;

  return {
    group,
    express({ gazeX, gazeY, blink, smile, brow }) {
      // Up to a calm 0.6 the mouth only curves; past 0.7 it opens into a grin.
      const grin = smoothstep(smile, 0.7, 1);
      const soft = clamp(smile / 0.6, 0, 1) * (1 - grin);
      // A grin has the lids most of the way already, and keeps the brows where they are.
      face.morphTargetInfluences!.splice(0, TARGETS.length, soft, grin, blink * (1 - 0.3 * grin), Math.max(brow, 0) * (1 - 0.8 * grin), Math.max(-brow, 0),
        Math.max(gazeX, 0), Math.max(gazeY, 0) * (1 - grin), Math.max(-gazeX, 0), Math.max(-gazeY, 0) * (1 - grin));
      setPicture(grin, blink);
    },
  };
}
