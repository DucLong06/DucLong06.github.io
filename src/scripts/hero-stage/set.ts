/**
 * set.ts — what stands around the operator: the shared lighting and the two
 * DGX Sparks at the end of the stream.
 */
import { Mesh, MeshBasicMaterial, MeshStandardMaterial, type Scene } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { addLighting } from '../stage/lighting';
import { SPOT } from './act';

export function createSet(scene: Scene, { accent, cobalt }: { accent: string; cobalt: string }) {
  const lighting = addLighting(scene, { accent, cobalt });
  lighting.pool.position.set(SPOT.x * 0.6, 0, SPOT.z * 0.6);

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

  return { ...lighting, sparks };
}
