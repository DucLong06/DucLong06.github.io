/**
 * head-picture.ts — the approved portrait on the head. Every vertex knows its place
 * in the calm, the grinning and the closed-eyed picture, so while the mesh moves
 * from one face to the other the pictures blend with their features on each other.
 * Until the picture has loaded, and if it never does, the vertex paint shows.
 */
import { ImageBitmapLoader, SRGBColorSpace, Texture, Vector3, type Mesh, type MeshStandardMaterial } from 'three';
import { ATLAS, GRIN, SHUT } from './head-chart';

/** The shading is in the picture already: the lamps of the scene only get this much of a say. */
const LAMPS = 0.3;
/** What the lamps give a white wall facing them, so that a head in full light looks as in the picture. */
const FULL = 0.85;

let texture: Texture | null = null;
const loader = new ImageBitmapLoader();
loader.setOptions({ colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
// Asked for as soon as this module runs: it is small and there before the first station is.
if (typeof document !== 'undefined') {
  loader.load(`${import.meta.env?.BASE_URL ?? '/'}head.webp`, (bitmap) => {
    texture = new Texture(bitmap);
    texture.colorSpace = SRGBColorSpace;
    texture.flipY = false;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
  }, undefined, () => console.warn('The picture of the head did not load; the painted head stays.'));
}

const box = ({ left, top, right, bottom }: typeof GRIN) => `vec4(${[left, top, right, bottom].map((n) => n.toFixed(1)).join(', ')})`;

// Centroid, or along the outline the place is guessed from outside the triangle and lands on skin.
const HEADER = `
uniform sampler2D uPicture;
uniform float uShown;
uniform float uGrin;
uniform float uShut;
centroid varying vec2 vCalmAt;
centroid varying vec2 vGrinAt;
centroid varying vec2 vShutAt;
// At the crown and along the outline a pixel spans a lot of the picture; left alone it would
// take the smallest copy, which is the average of all of it, and put dots of skin on the hair.
vec3 pictureAt(vec2 at) {
  vec2 across = dFdx(at);
  vec2 down = dFdy(at);
  across *= min(1.0, 14.0 / max(length(across), 1e-4));
  down *= min(1.0, 14.0 / max(length(down), 1e-4));
  const vec2 size = vec2(${ATLAS.width}.0, ${ATLAS.height}.0);
  return textureGrad(uPicture, at / size, across / size, down / size).rgb;
}
// 1 inside a box, easing out to 0 at its edges.
float inside(vec2 at, vec4 box) {
  vec2 near = min(at - box.xy, box.zw - at);
  return smoothstep(2.0, 26.0, min(near.x, near.y));
}
// The page's tone mapping (Khronos neutral) backwards, so that the screen shows the picture's own colours.
vec3 untone(vec3 color) {
  float peak = max(color.r, max(color.g, color.b));
  if (peak > 0.76) {
    float before = 0.0576 / (1.0 - min(peak, 0.97)) - 0.24 + 0.76;
    float grey = 1.0 - 1.0 / (0.15 * (before - peak) + 1.0);
    color = (color - peak * grey) / (1.0 - grey) * before / peak;
  }
  float low = min(color.r, min(color.g, color.b));
  return color + (low < 0.04 ? sqrt(max(low, 0.0) / 6.25) - low : 0.04);
}`;

/** Puts the picture on `mesh`, whose material must have been through limitRim(). Returns what sets the face. */
export function addPicture(mesh: Mesh, material: MeshStandardMaterial): (grin: number, shut: number) => void {
  const uniforms = { uPicture: { value: null as Texture | null }, uShown: { value: 0 }, uGrin: { value: 0 }, uShut: { value: 0 } };
  const { onBeforeCompile } = material;
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => `picture ${key}`;
  material.onBeforeCompile = (shader, renderer) => {
    onBeforeCompile.call(material, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 uvGrin;\nattribute vec2 uvShut;\ncentroid varying vec2 vCalmAt;\ncentroid varying vec2 vGrinAt;\ncentroid varying vec2 vShutAt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCalmAt = uv;\nvGrinAt = uvGrin;\nvShutAt = uvShut;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${HEADER}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nif (uShown > 0.5) diffuseColor.rgb = vec3(1.0);')
      .replace('#include <opaque_fragment>', `if (uShown > 0.5) {
  vec3 look = pictureAt(vCalmAt);
  look = mix(look, pictureAt(vGrinAt), uGrin * inside(vGrinAt, ${box(GRIN)}));
  look = mix(look, pictureAt(vShutAt), uShut * inside(vShutAt, ${box(SHUT)}));
  vec3 lamps = min((reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / ${FULL}, vec3(1.3));
  // Mostly how bright they are: blue lamps would turn the skin mauve.
  lamps = mix(vec3(dot(lamps, vec3(0.3, 0.59, 0.11))), lamps, 0.5);
  outgoingLight = untone(look) * mix(vec3(1.0), lamps, ${LAMPS});
}
#include <opaque_fragment>`);
  };

  // The face never changes under the visitor's eyes: the picture goes on before the first
  // frame, or later when he has been out of the frame, or is seen from behind.
  let last = -Infinity;
  const ahead = new Vector3();
  const eye = new Vector3();
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    if (uniforms.uShown.value || !texture) { last = performance.now(); return; }
    const away = performance.now() - last > 300;
    last = performance.now();
    ahead.setFromMatrixColumn(mesh.matrixWorld, 2);
    eye.setFromMatrixPosition(camera.matrixWorld).sub(ahead.clone().setFromMatrixPosition(mesh.matrixWorld));
    if (!away && ahead.dot(eye) > -0.5 * ahead.length() * eye.length()) return;
    uniforms.uPicture.value = texture;
    uniforms.uShown.value = 1;
  };
  return (grin, shut) => {
    uniforms.uGrin.value = grin;
    uniforms.uShut.value = shut;
  };
}
