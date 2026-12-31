/**
 * rim.ts — the blue rim light casts no shadow, so it paints lavender spots on
 * skin and turns black hair navy. This caps green and blue against red.
 */
import type { MeshStandardMaterial } from 'three';

/** `most` is a GLSL vec2: green and blue as shares of red. `amount` is how much of the cap applies. */
export function limitRim(material: MeshStandardMaterial, most: string, amount = '1.0', emissive = ''): void {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${emissive}`)
      .replace('#include <opaque_fragment>', `outgoingLight.gb = mix(outgoingLight.gb, min(outgoingLight.gb, outgoingLight.rr * ${most}), ${amount});\n#include <opaque_fragment>`);
  };
  // Three would otherwise share one program between all of these.
  material.customProgramCacheKey = () => `rim ${most} ${amount} ${emissive}`;
}

export const SKIN_RIM = 'vec2(0.85, 0.83)';
/** Skin keeps some of the blue: capped outright, a face lit by a blue screen turns grey-green. */
export const SKIN_SHARE = '0.66';
/** Seen edge-on, where only the rim light reaches, skin stays warm or the temple turns mauve. */
export const EDGE_RIM = 'vec2(0.66, 0.54)';
export const EDGE = '(1.0 - smoothstep(0.35, 0.75, abs(dot(normal, geometryViewDir))))';
export const BLACK_RIM = 'vec2(1.02, 1.12)';
