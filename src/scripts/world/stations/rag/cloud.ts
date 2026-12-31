/**
 * cloud.ts — the vector cloud: thousands of points of light in eight clusters,
 * one instanced billboard each, with depth of field around whatever is in focus.
 */
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, Group, InstancedBufferAttribute, InstancedBufferGeometry, LineBasicMaterial,
  LineSegments, Mesh, ShaderMaterial, Vector3,
} from 'three';
import type { StationKit } from '../../types';
import { CENTRE, Q, RADII } from './layout';

const VERTEX = `attribute vec3 aAt, aColor; attribute float aSize, aSeed;
uniform float uTime, uDof; uniform vec3 uFocus;
varying vec2 vUv; varying vec3 vColor; varying float vAlpha, vBlur, vHaze;
void main() {
  vUv = position.xy;
  vColor = aColor;
  vHaze = step(0.4, aSize);
  vec3 at = aAt + 0.045 * vec3(sin(uTime * 0.5 + aSeed), cos(uTime * 0.37 + aSeed * 1.7), sin(uTime * 0.31 + aSeed * 2.3));
  vec4 mv = modelViewMatrix * vec4(at, 1.0);
  float depth = -mv.z, focus = -(modelViewMatrix * vec4(uFocus, 1.0)).z;
  vBlur = clamp(abs(depth - focus) / 2.2, 0.0, 1.0) * uDof * (1.0 - vHaze);
  // Nothing pops at the lens: points shrink away before they reach it.
  float near = smoothstep(0.25, 0.6 + vHaze * 1.2, depth);
  float front = 1.0 - smoothstep(focus - 1.2, focus - 0.25, depth);
  vAlpha = near * (1.0 - vBlur * 0.55) * (1.0 - 0.6 * smoothstep(focus + 0.6, focus + 4.0, depth)) * (1.0 - 0.75 * front * uDof);
  mv.xy += position.xy * aSize * mix(3.4 + vBlur * 3.0, 1.0, vHaze) * near;
  gl_Position = projectionMatrix * mv;
}`;

const FRAGMENT = `varying vec2 vUv; varying vec3 vColor; varying float vAlpha, vBlur, vHaze;
uniform float uDim;
void main() {
  float r = length(vUv);
  if (r > 1.0) discard;
  float soft = 0.035 + vBlur * 0.22;
  float core = 1.0 - smoothstep(0.3 - soft, 0.3 + soft, r);
  // A lit bead: brighter towards the upper left.
  float light = 0.6 + 0.7 * max(0.0, 1.0 - length(vUv - vec2(-0.1, 0.1)) * 3.2);
  float halo = exp(-r * r * 6.0) * (1.0 - r);
  float strength = mix(core * light + halo * 0.32, exp(-r * r * 3.5) * (1.0 - r) * 0.12, vHaze);
  gl_FragColor = vec4(vColor, strength * vAlpha * uDim);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function createCloud({ colors, compact, random }: StationKit) {
  const count = compact ? 1300 : 2400;
  const hazes = 36;
  const group = new Group();
  group.position.copy(CENTRE);
  const tones = [colors.cobalt, colors.accent, '#6F7CFF', '#8A6BFF', '#4C8DFF', '#A9D4FF', colors.cobalt, '#7FA4FF'].map((c) => new Color(c));
  const spread = () => (random() + random() + random() - 1.5) * 0.62;
  /** a random point inside the ellipsoid, relative to its centre */
  const inside = (out: Vector3, scale: number) => {
    do out.set(random() * 2 - 1, random() * 2 - 1, random() * 2 - 1); while (out.lengthSq() > 1);
    return out.multiply(RADII).multiplyScalar(scale);
  };
  const clusters = Array.from({ length: 8 }, () => inside(new Vector3(), 0.82));
  const hole = Q.clone().sub(CENTRE);

  const points: Vector3[] = [];
  const family: number[] = [];
  const at = new Float32Array((count + hazes) * 3);
  const color = new Float32Array((count + hazes) * 3);
  const size = new Float32Array(count + hazes);
  const seed = new Float32Array(count + hazes);
  const p = new Vector3();
  const tint = new Color();
  for (let i = 0; i < count; i++) {
    const c = i % 8;
    do {
      if (random() < 0.82) p.set(spread(), spread() * 0.8, spread()).add(clusters[c]);
      else inside(p, 1);
      p.y = Math.max(p.y, 0.4 - CENTRE.y);
      // Room around the question, so it and its five stand clear.
    } while (p.distanceTo(hole) < 0.9);
    points.push(p.clone());
    family.push(c);
    p.toArray(at, i * 3);
    const bright = random() < 0.07;
    tint.copy(tones[c]).multiplyScalar(bright ? 2.1 : 0.75 + random() * 0.5).toArray(color, i * 3);
    size[i] = bright ? 0.042 + random() * 0.012 : 0.018 + random() ** 2 * 0.026;
    seed[i] = c * 1.3 + random() * 0.6;
  }
  // Soft glows that give the inside its colour and depth.
  for (let i = 0; i < hazes; i++) {
    const j = count + i;
    inside(p, 0.35).add(clusters[i % 8]).toArray(at, j * 3);
    tones[i % 8].toArray(color, j * 3);
    size[j] = 0.7 + random() * 0.8;
    seed[j] = random() * 6;
  }

  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.setAttribute('aAt', new InstancedBufferAttribute(at, 3));
  geometry.setAttribute('aColor', new InstancedBufferAttribute(color, 3));
  geometry.setAttribute('aSize', new InstancedBufferAttribute(size, 1));
  geometry.setAttribute('aSeed', new InstancedBufferAttribute(seed, 1));
  geometry.instanceCount = count + hazes;
  const uniforms = { uTime: { value: 0 }, uDof: { value: 0 }, uDim: { value: 1 }, uFocus: { value: new Vector3() } };
  const beads = new Mesh(geometry, new ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, blending: AdditiveBlending }));
  beads.frustumCulled = false;
  beads.renderOrder = 1;

  // Faint links between close points of one cluster: they give the flight its parallax.
  const links: number[] = [];
  for (let i = 0; i < count && links.length < 900 * 6; i++) {
    for (let j = i + 8; j < count; j += 8) {
      if (family[i] !== family[j] || points[i].distanceToSquared(points[j]) > 0.1) continue;
      links.push(...points[i].toArray(), ...points[j].toArray());
      break;
    }
  }
  const web = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(links), 3));
  const webLook = new LineBasicMaterial({ color: colors.accent, transparent: true, opacity: 0.16, blending: AdditiveBlending, depthWrite: false });
  group.add(new LineSegments(web, webLook), beads);

  return {
    group,
    points,
    /** `focus` in station space; `dof` 0..1 how shallow the view is; `dim` 0..1 how bright the crowd stays. */
    update(time: number, focus: Vector3, dof: number, dim: number) {
      // It sways and never turns right round: the answer card stands in front of it.
      group.rotation.y = Math.sin(time * 0.06) * 0.14;
      uniforms.uTime.value = time;
      uniforms.uDof.value = dof;
      uniforms.uDim.value = dim;
      uniforms.uFocus.value.copy(focus).sub(CENTRE);
      webLook.opacity = 0.16 * dim;
    },
  };
}
