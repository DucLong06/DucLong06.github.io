/** csoc-debris.ts — the sparks a hostile request leaves when the guardrail breaks it. */
import { BoxGeometry, DynamicDrawUsage, InstancedMesh, Matrix4, MeshBasicMaterial, Vector3, type Scene } from 'three';

const GRAVITY = 4.2;
const PER_BURST = 14;

export function createDebris(scene: Scene, color: string, count: number, random: () => number) {
  const mesh = new InstancedMesh(new BoxGeometry(0.02, 0.02, 0.02), new MeshBasicMaterial({ color }), count);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.frustumCulled = false;
  scene.add(mesh);
  const bits = Array.from({ length: count }, () => ({ at: new Vector3(), speed: new Vector3(), life: 0 }));
  const matrix = new Matrix4();
  let next = 0;
  return {
    burst(x: number, y: number, z: number) {
      for (let i = 0; i < PER_BURST; i++) {
        const bit = bits[next++ % count];
        bit.at.set(x, y, z);
        bit.speed.set(-0.2 - random() * 1.3, 0.4 + random() * 1.7, random() * 1.2 - 0.6);
        bit.life = 0.5 + random() * 0.5;
      }
    },
    update(dt: number) {
      bits.forEach((bit, i) => {
        bit.life = Math.max(0, bit.life - dt);
        bit.speed.y -= GRAVITY * dt;
        bit.at.addScaledVector(bit.speed, dt);
        const size = Math.min(1, bit.life * 3) * 1.7;
        mesh.setMatrixAt(i, matrix.makeScale(size, size, size).setPosition(bit.at));
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
