/**
 * wall.ts — the end of the story: a wall of light rises round the net, and the
 * next threat comes in over the back and bounces off it.
 */
import { AdditiveBlending, BoxGeometry, Color, DoubleSide, Group, IcosahedronGeometry, Mesh, MeshStandardMaterial, ShaderMaterial, TorusGeometry, Vector3 } from 'three';
import { drop, G, spring, toss } from '../../motion';
import { glow } from '../../shapes';
import type { StationKit } from '../../types';
import { SECONDS, type Layout } from './graph';

const RISE = 0.82 * SECONDS;
const HIT = 0.93 * SECONDS;
const FLIGHT = 1.1;
const HEIGHT = 0.85;

export function createWall({ colors }: StationKit, area: Layout) {
  const group = new Group();
  const [x0, x1, z0, z1] = [area.x0 - 0.2, area.x1 + 0.2, area.z0 - 0.2, area.z1 + 0.15];
  const uniforms = { uColor: { value: new Color(colors.accent) }, uTime: { value: 0 }, uHit: { value: new Vector3(0, 0, -1) } };
  const material = new ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending,
    vertexShader: 'varying vec3 vAt; varying float vUp; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vUp = position.y + 0.5; vAt = position * vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), 1.0); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform vec3 uColor, uHit; uniform float uTime; varying vec3 vAt; varying float vUp;
      void main() {
        float bars = smoothstep(0.9, 1.0, abs(sin(vAt.x * 14.0)));
        float rise = pow(0.5 + 0.5 * sin(vUp * 22.0 - uTime * 3.0), 8.0);
        float a = 0.1 + pow(1.0 - vUp, 3.0) * 0.3 + bars * 0.12 + rise * 0.1 + smoothstep(0.93, 1.0, vUp) * 0.8;
        float live = step(0.0, uHit.z) * exp(-max(uHit.z, 0.0) * 1.8);
        float away = length(vec2(vAt.x - uHit.x, (vUp - uHit.y) * ${HEIGHT.toFixed(2)}));
        float wave = (smoothstep(0.09, 0.0, abs(away - uHit.z * 1.3)) + exp(-away * 3.5)) * live;
        gl_FragColor = vec4(mix(uColor, vec3(1.0), clamp(wave, 0.0, 1.0)), clamp(a + wave, 0.0, 1.0));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const lips = glow(colors.accent, 1.8);
  const sides: [number, number, number, number][] = [[(x0 + x1) / 2, z0, x1 - x0, 0], [(x0 + x1) / 2, z1, x1 - x0, 0], [x0, (z0 + z1) / 2, z1 - z0, Math.PI / 2], [x1, (z0 + z1) / 2, z1 - z0, Math.PI / 2]];
  const walls = sides.map(([x, z, width, turn], i) => {
    const face = new Mesh(new BoxGeometry(1, 1, 0.001), material);
    // The hit is written in the back wall's own metres, so only it ripples.
    if (i) face.material = material.clone(), (face.material as ShaderMaterial).uniforms.uTime = uniforms.uTime;
    face.position.set(x, 0, z);
    face.rotation.y = turn;
    face.scale.x = width;
    const lip = new Mesh(new BoxGeometry(width, 0.022, 0.022), lips);
    lip.position.set(x, 0, z);
    lip.rotation.y = turn;
    group.add(face, lip);
    return { face, lip };
  });

  const bad = new MeshStandardMaterial({ color: colors.stop, emissive: colors.stop, emissiveIntensity: 0.8, roughness: 0.35, flatShading: true });
  const threat = new Group();
  threat.add(new Mesh(new IcosahedronGeometry(0.19, 0), bad));
  for (const turn of [[0, 0, 0], [Math.PI / 2, 0, 0], [0, 0, Math.PI / 2], [Math.PI / 4, 0, Math.PI / 4], [-Math.PI / 4, 0, -Math.PI / 4]]) {
    const spikes = new Mesh(new BoxGeometry(0.035, 0.56, 0.035), bad);
    spikes.rotation.set(turn[0], turn[1], turn[2]);
    threat.add(spikes);
  }
  const shock = new Mesh(new TorusGeometry(1, 0.035, 8, 40), glow(colors.stop, 2));
  group.add(threat, shock);

  const hit = new Vector3((area.x0 + area.x1) / 2 + 0.6, 0.55, z0 - 0.24);
  const from = hit.clone().add(new Vector3(1.6, 0.5, -2.4));
  // Speed into the wall, of which it keeps 0.6 on the way back.
  const speed = new Vector3().subVectors(hit, from).divideScalar(FLIGHT);
  speed.y -= (G / 2) * FLIGHT;

  return {
    group,
    update(t: number, time: number) {
      const up = spring(t - RISE, 1.4, 0.55);
      group.visible = t > RISE;
      uniforms.uTime.value = time;
      const since = t - HIT;
      uniforms.uHit.value.set(hit.x - (x0 + x1) / 2, hit.y / HEIGHT, since < 2 ? since : -1);
      for (const { face, lip } of walls) {
        face.scale.y = Math.max(0.001, HEIGHT * up);
        face.position.y = (HEIGHT * up) / 2;
        lip.position.y = HEIGHT * up;
      }
      threat.visible = t > HIT - FLIGHT && since < 1.3;
      if (since < 0) toss(threat.position, from, hit, FLIGHT, t - (HIT - FLIGHT));
      else {
        const rise = Math.max(0, -speed.y) * 0.6 + 1.2;
        threat.position.set(hit.x - speed.x * 0.6 * since, 0, hit.z - speed.z * 0.6 * since);
        const fall = since < 0.3 ? hit.y + rise * since - (G * since * since) / 2 : 0.2 + drop(since - 0.3, hit.y + rise * 0.3 - 0.64, 0.4);
        threat.position.y = fall;
      }
      threat.rotation.set(t * 5, t * 3.5, 0);
      threat.scale.setScalar(Math.max(0.001, 1 - Math.max(0, since - 0.8) * 2));
      shock.visible = since > 0 && since < 0.5;
      shock.position.set(hit.x, hit.y, hit.z + 0.22);
      shock.scale.setScalar(0.1 + Math.max(0, since) * 1.4);
    },
  };
}
