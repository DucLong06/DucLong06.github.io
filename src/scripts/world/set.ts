/**
 * set.ts — what every station stands in: sky, floor, the path cable between
 * stations and the lights. The number of lights never changes.
 */
import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, DirectionalLight, Fog, Group, HemisphereLight, Mesh,
  PlaneGeometry, PointLight, ShaderMaterial, ShadowMaterial, SphereGeometry, TubeGeometry, Vector2, Vector3, type CatmullRomCurve3,
  type Scene,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { reach } from './motion';
import { PLACES } from './registry';
import type { Colors, Lamp } from './types';

const OUTPUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

const GRAPHITE = new Color('#23252E');

/** The backdrop in a direction: dark all round, with the station's light low behind what the camera looks at. */
const BACKDROP = `uniform vec3 uHorizon, uZenith; uniform vec2 uAim;
      vec3 backdrop(vec3 dir) {
        float up = normalize(dir).y;
        float ahead = max(0.0, dot(normalize(dir.xz + 1e-5), uAim));
        vec3 base = mix(uHorizon * 0.42, uZenith * 0.6, smoothstep(0.0, 0.4, up));
        return base + uHorizon * (0.95 * pow(ahead, 7.0) * exp(-abs(up) * 5.5));
      }
`;

function createSky() {
  const uniforms = { uHorizon: { value: new Color() }, uZenith: { value: new Color() }, uAim: { value: new Vector2(0, -1) } };
  const sky = new Mesh(new SphereGeometry(60, 32, 20), new ShaderMaterial({
    uniforms, side: BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    // A little noise, or the dark gradient shows bands.
    fragmentShader: `${BACKDROP} varying vec3 vDir;
      void main() {
        float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
        gl_FragColor = vec4(backdrop(vDir) * (1.0 + grain * 0.05), 1.0);
        ${OUTPUT}
      }`,
  }));
  sky.renderOrder = -1;
  sky.frustumCulled = false;
  return { sky, uniforms };
}

function createFloor(sky: ReturnType<typeof createSky>['uniforms']) {
  const uniforms = { ...sky, uFocus: { value: new Vector3() }, uRange: { value: [10, 30] } };
  const floor = new Mesh(new PlaneGeometry(160, 60), new ShaderMaterial({
    uniforms,
    vertexShader: 'varying vec3 vAt; varying float vDepth; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vAt = w.xyz; vec4 v = viewMatrix * w; vDepth = -v.z; gl_Position = projectionMatrix * v; }',
    fragmentShader: `${BACKDROP} uniform vec3 uFocus; uniform vec2 uRange; varying vec3 vAt; varying float vDepth;
      void main() {
        float away = distance(vAt.xz, uFocus.xz);
        float pool = pow(max(0.0, 1.0 - away / 3.5), 1.6);
        vec2 cell = abs(fract(vAt.xz + 0.5) - 0.5) / fwidth(vAt.xz);
        float line = (1.0 - min(min(cell.x, cell.y), 1.0)) * max(0.0, 1.0 - away / 9.0);
        vec3 color = uHorizon * (0.26 + pool * 0.6) + vec3(0.45, 0.52, 1.0) * (pool * 0.05 + line * 0.045);
        gl_FragColor = vec4(mix(color, backdrop(vec3(vAt.x - cameraPosition.x, 0.0, vAt.z - cameraPosition.z)), smoothstep(uRange.x * 0.7, uRange.y, vDepth)), 1.0);
        ${OUTPUT}
      }`,
  }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.001;
  const shadow = new Mesh(new PlaneGeometry(40, 30), new ShadowMaterial({ opacity: 0.5 }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.002;
  shadow.receiveShadow = true;
  return { floor, shadow, uniforms };
}

/** A tube 0.55 m behind the walking line, with light on the floor; it lights up as Long sets off. Both ends go into the floor. */
function createCable(curves: CatmullRomCurve3[], accent: string) {
  const uniforms = { uG: { value: 0 }, uTime: { value: 0 }, uColor: { value: new Color(accent) } };
  const tubes: BufferGeometry[] = [];
  const ribbons: BufferGeometry[] = [];
  let travelled = 0;
  curves.forEach((curve, i) => {
    const length = curve.getLength();
    const tube = new TubeGeometry(curve, 80, 0.03, 8);
    const at = tube.getAttribute('position');
    const uv = tube.getAttribute('uv');
    const along = new Float32Array(at.count * 2);
    for (let v = 0; v < at.count; v++) {
      const sunk = 1 - reach(Math.min(uv.getX(v), 1 - uv.getX(v)) * length / 0.5);
      at.setXYZ(v, at.getX(v), at.getY(v) + 0.03 - 0.07 * sunk, at.getZ(v) - 0.55);
      along.set([i * 2 + 0.72 + uv.getX(v) * 0.6, travelled + uv.getX(v) * length], v * 2);
    }
    tube.setAttribute('aAlong', new BufferAttribute(along, 2));
    tubes.push(tube);

    const positions: number[] = [];
    const sides: number[] = [];
    const alongs: number[] = [];
    const indices: number[] = [];
    const point = new Vector3();
    const tangent = new Vector3();
    for (let s = 0; s <= 80; s++) {
      const u = s / 80;
      curve.getPointAt(u, point);
      curve.getTangentAt(u, tangent);
      for (const side of [-1, 1]) {
        positions.push(point.x - tangent.z * side * 0.4, 0.004, point.z + tangent.x * side * 0.4 - 0.55);
        sides.push(side);
        alongs.push(i * 2 + 0.72 + u * 0.6, travelled + u * length);
      }
      if (s < 80) indices.push(s * 2, s * 2 + 1, s * 2 + 2, s * 2 + 1, s * 2 + 3, s * 2 + 2);
    }
    const ribbon = new BufferGeometry();
    ribbon.setIndex(indices);
    ribbon.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
    ribbon.setAttribute('aSide', new BufferAttribute(new Float32Array(sides), 1));
    ribbon.setAttribute('aAlong', new BufferAttribute(new Float32Array(alongs), 2));
    ribbons.push(ribbon);
    travelled += length;
  });
  const lit = 'uniform float uG, uTime; uniform vec3 uColor; varying vec2 vAlong; varying float vSide;\n';
  const pulse = 'float on = smoothstep(vAlong.x, vAlong.x + 0.03, uG); float beat = pow(0.5 + 0.5 * sin((vAlong.y - uTime * 3.0) * 4.0), 6.0);';
  const vertex = (side: string) => `attribute vec2 aAlong; ${side} varying vec2 vAlong; varying float vSide;
    void main() { vAlong = aAlong; vSide = ${side ? 'aSide' : '0.0'}; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const tube = new Mesh(mergeGeometries(tubes)!, new ShaderMaterial({
    uniforms, vertexShader: vertex(''),
    fragmentShader: `${lit}void main() { ${pulse} gl_FragColor = vec4(mix(vec3(0.05, 0.07, 0.16), uColor * (0.8 + beat * 1.6), on), 1.0); ${OUTPUT} }`,
  }));
  const ribbon = new Mesh(mergeGeometries(ribbons)!, new ShaderMaterial({
    uniforms, vertexShader: vertex('attribute float aSide;'), transparent: true, depthWrite: false, blending: AdditiveBlending, side: 2,
    fragmentShader: `${lit}void main() { ${pulse} float u = mod(vAlong.x - 0.72, 2.0) / 0.6; float soft = pow(1.0 - abs(vSide), 2.0) * smoothstep(0.0, 0.12, min(u, 1.0 - u)); gl_FragColor = vec4(uColor, on * soft * (0.16 + beat * 0.2)); ${OUTPUT} }`,
  }));
  const group = new Group();
  group.add(tube, ribbon);
  return { group, uniforms };
}

export function createSet(scene: Scene, colors: Colors, curves: CatmullRomCurve3[]) {
  const sky = createSky();
  const floor = createFloor(sky.uniforms);
  const cable = createCable(curves, colors.accent);
  const hemisphere = new HemisphereLight('#DCE3FF', '#4A4A70', 1.5);
  const key = new DirectionalLight('#FFF3E6', 2.6);
  key.castShadow = true;
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.015;
  const rim = new DirectionalLight(colors.accent, 3.6);
  const lamp = new PointLight(colors.cobalt, 0, 3);
  const fog = new Fog('#000000', 6, 30);
  scene.fog = fog;
  scene.add(sky.sky, floor.floor, floor.shadow, cable.group, hemisphere, key, key.target, rim, rim.target, lamp);

  const horizons = PLACES.map((place) => new Color(place.horizon));
  const zeniths = PLACES.map((place) => new Color(place.zenith));
  const offset = new Vector3();
  const UP = new Vector3(0, 1, 0);
  let half = 0;

  return {
    key,
    /** `g` is scroll progress, `box` the size of what the camera frames. */
    update(g: number, time: number, camera: Vector3, centre: Vector3, yaw: number, box: number, fogNear: number, fogFar: number) {
      const i = Math.min(Math.floor(g / 2), PLACES.length - 1);
      const next = Math.min(i + 1, PLACES.length - 1);
      const mix = Math.min(1, Math.max(0, g - 2 * i - 1));
      sky.uniforms.uHorizon.value.lerpColors(horizons[i], horizons[next], mix).lerp(GRAPHITE, 0.3);
      sky.uniforms.uZenith.value.lerpColors(zeniths[i], zeniths[next], mix);
      sky.uniforms.uAim.value.set(centre.x - camera.x, centre.z - camera.z).normalize();
      sky.sky.position.copy(camera);
      fog.color.copy(sky.uniforms.uHorizon.value).multiplyScalar(0.8);
      fog.near = fogNear;
      fog.far = fogFar;
      floor.uniforms.uFocus.value.copy(centre);
      (floor.uniforms.uRange.value as number[])[0] = fogNear;
      (floor.uniforms.uRange.value as number[])[1] = fogFar;
      floor.floor.position.x = floor.shadow.position.x = centre.x;
      cable.uniforms.uG.value = g;
      cable.uniforms.uTime.value = time;

      // The shadow box snaps to its texels, so shadows do not crawl while the camera moves.
      const wanted = Math.min(5, Math.max(1.8, 0.75 * box));
      if (Math.abs(wanted - half) > 0.05) {
        half = wanted;
        Object.assign(key.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 22 });
        key.shadow.camera.updateProjectionMatrix();
      }
      const texel = (2 * half) / key.shadow.mapSize.x;
      key.target.position.set(Math.round(centre.x / texel) * texel, 0, Math.round(centre.z / texel) * texel);
      key.position.copy(offset.set(-2.6, 6, 4.4).applyAxisAngle(UP, yaw)).add(key.target.position);
      rim.target.position.copy(centre);
      rim.position.copy(offset.set(3, 2.4, -3.4).applyAxisAngle(UP, yaw)).add(centre);
    },
    /** Points the one point light for the active station; `at` is in the world. */
    lamp(source: Lamp | undefined, at: Vector3) {
      lamp.intensity = source?.intensity ?? 0;
      if (!source) return;
      lamp.position.copy(at);
      lamp.color.copy(source.color);
      lamp.distance = source.distance;
    },
  };
}
export type WorldSet = ReturnType<typeof createSet>;
