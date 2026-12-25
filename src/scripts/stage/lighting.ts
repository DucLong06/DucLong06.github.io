/** lighting.ts — the lights and the floor every 3D scene shares. */
import {
  CircleGeometry, DirectionalLight, HemisphereLight, Mesh, PlaneGeometry, PointLight, ShaderMaterial, ShadowMaterial, type Scene,
} from 'three';

/** `area` is the half-width of the floor that receives shadows, for scenes wider than the hero. */
export function addLighting(scene: Scene, { accent, cobalt }: { accent: string; cobalt: string }, area?: number) {
  scene.add(new HemisphereLight('#DCE3FF', '#4A4A52', 1.7));
  const key = new DirectionalLight('#FFF3E6', 2.7);
  key.position.set(-2.4, 3.2, 5.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  const bounds = area ? { left: -area, right: area, top: area, bottom: -area, far: 14 + area } : { left: -1.6, right: 1.8, top: 2, bottom: -1.8, far: 14 };
  Object.assign(key.shadow.camera, { near: 1, ...bounds });
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.012;
  const rim = new DirectionalLight(accent, 3.4);
  rim.position.set(2.6, 2.6, -3.2);
  const glow = new PointLight(cobalt, 0.7, 2.2);
  glow.position.set(-0.05, 0.75, 0.25);
  scene.add(key, key.target, rim, glow);

  const size = Math.max(9, (area ?? 0) * 3);
  const floorShadow = new Mesh(new PlaneGeometry(size, size), new ShadowMaterial({ opacity: 0.55 }));
  floorShadow.rotation.x = -Math.PI / 2;
  floorShadow.receiveShadow = true;
  floorShadow.position.y = 0.002;
  const pool = new Mesh(new CircleGeometry(1.5, 48), new ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vAt; void main() { vAt = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vAt; void main() { gl_FragColor = vec4(0.62, 0.69, 1.0, 0.2 * pow(max(0.0, 1.0 - length(vAt)), 1.7)); }',
  }));
  pool.rotation.x = -Math.PI / 2;
  scene.add(pool, floorShadow);

  return { key, rim, glow, pool, floorShadow };
}
