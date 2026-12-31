/**
 * rim.ts — the blue rim light casts no shadow, so it paints lavender spots on
 * skin and turns black hair navy. The character blocks that light from its own
 * front, and what still gets through has green and blue capped against red.
 * Skin in shadow is also lifted, and capped harder the darker it is, so it stays
 * warm and light.
 */
import { ShaderChunk, type MeshStandardMaterial } from 'three';

/**
 * A light behind the subject, as the camera sees it, only reaches the edge of
 * the silhouette: the head itself stands between it and what faces the camera.
 */
const LIGHTS = ShaderChunk.lights_fragment_begin.replace(
  'getDirectionalLightInfo( directionalLight, directLight );',
  `getDirectionalLightInfo( directionalLight, directLight );
  directLight.color *= 1.0 - smoothstep(0.0, 0.35, -dot(directLight.direction, geometryViewDir)) * smoothstep(0.0, 0.4, dot(geometryNormal, geometryViewDir));`,
);

/**
 * `most` is a GLSL vec2: green and blue as shares of red, and may use `sun`, 0 in
 * shadow and 1 in the light. `amount` is how much of the cap applies, `skin` how
 * much of the lift out of shadow.
 */
export function limitRim(material: MeshStandardMaterial, most: string, amount = '1.0', emissive = '', skin = '0.0'): void {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <lights_fragment_begin>', LIGHTS)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${emissive}`)
      .replace('#include <opaque_fragment>', `outgoingLight *= 1.0 + 0.5 * (1.0 - smoothstep(0.2, 0.8, outgoingLight.r)) * ${skin};
float sun = smoothstep(0.35, 1.05, outgoingLight.r);
outgoingLight.gb = mix(outgoingLight.gb, min(outgoingLight.gb, outgoingLight.rr * ${most}), ${amount});\n#include <opaque_fragment>`);
  };
  // Three would otherwise share one program between all of these.
  material.customProgramCacheKey = () => `rim ${most} ${amount} ${emissive} ${skin}`;
}

/** One ramp from shadow to light, so the hue only ever moves one way. */
export const SKIN_RIM = 'mix(vec2(0.54, 0.35), vec2(0.77, 0.57), sun)';
/** Skin keeps some of the blue: capped outright, a face lit by a blue screen turns grey-green. */
export const SKIN_SHARE = '0.85';
/** Seen edge-on, where only the rim light reaches, the whole cap applies or the temple turns mauve. */
export const EDGE = '(1.0 - smoothstep(0.35, 0.75, abs(dot(normal, geometryViewDir))))';
export const BLACK_RIM = 'vec2(1.02, 1.12)';
