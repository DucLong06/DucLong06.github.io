/**
 * set.ts — what stands around the operator: lights, a pool of light on the
 * floor, and the two DGX Sparks at the end of the stream.
 */
import {
  CircleGeometry, DirectionalLight, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, PointLight, ShaderMaterial, ShadowMaterial, type Scene,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { SPOT } from './act';

export function createSet(scene: Scene, { accent, cobalt }: { accent: string; cobalt: string }) {
  scene.add(new HemisphereLight('#DCE3FF', '#4A4A52', 1.7));
  const key = new DirectionalLight('#FFF3E6', 2.7);
  key.position.set(-2.4, 3.2, 5.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -1.6, right: 1.8, top: 2, bottom: -1.8, near: 1, far: 14 });
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.012;
  const rim = new DirectionalLight(accent, 3.4);
  rim.position.set(2.6, 2.6, -3.2);
  const glow = new PointLight(cobalt, 0.7, 2.2);
  glow.position.set(-0.05, 0.75, 0.25);
  scene.add(key, key.target, rim, glow);

  const floorShadow = new Mesh(new PlaneGeometry(9, 9), new ShadowMaterial({ opacity: 0.55 }));
  floorShadow.rotation.x = -Math.PI / 2;
  floorShadow.receiveShadow = true;
  floorShadow.position.y = 0.002;
  const pool = new Mesh(new CircleGeometry(1.5, 48), new ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vAt; void main() { vAt = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vAt; void main() { gl_FragColor = vec4(0.62, 0.69, 1.0, 0.2 * pow(max(0.0, 1.0 - length(vAt)), 1.7)); }',
  }));
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(SPOT.x * 0.6, 0, SPOT.z * 0.6);
  scene.add(pool, floorShadow);

  // The two DGX Sparks. Their light answers every request that arrives.
  const shell = new MeshStandardMaterial({ color: '#4A4E58', roughness: 0.42, metalness: 0.55 });
  const sparks = [0, 1].map(() => {
    const mesh = new Mesh(new RoundedBoxGeometry(0.36, 0.17, 0.36, 4, 0.022), shell);
    const lamp = new MeshBasicMaterial({ color: accent });
    const led = new Mesh(new RoundedBoxGeometry(0.2, 0.012, 0.01, 2, 0.004), lamp);
    led.position.set(0, -0.045, 0.181);
    mesh.add(led);
    scene.add(mesh);
    return { mesh, lamp, heat: 0 };
  });

  return { key, glow, pool, floorShadow, sparks };
}
