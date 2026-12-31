/**
 * head.ts — the operator's head: hair, and a face that can look, blink and smile.
 * The group's origin is the top of the neck.
 */
import { CapsuleGeometry, Group, MathUtils, MeshStandardMaterial, SphereGeometry, TorusGeometry, Vector3, type Material } from 'three';
import { addMesh } from './add-mesh';

export interface Head {
  group: Group;
  /** gaze from -1 to 1 on both axes, blink and smile from 0 to 1, brow from -1 (frown) to 1 (raised) */
  express(face: { gazeX: number; gazeY: number; blink: number; smile: number; brow: number }): void;
}

const SKULL = new Vector3(0.118, 0.148, 0.13);
const CENTER_Y = 0.125;

/** An egg: the chin is narrower than the forehead. */
function skullGeometry(): SphereGeometry {
  const geometry = new SphereGeometry(1, 56, 44);
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    const chin = Math.max(0, -y) ** 1.6;
    position.setXYZ(i, position.getX(i) * SKULL.x * (1 - chin * 0.14), y * SKULL.y, (position.getZ(i) + chin * 0.1) * SKULL.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** A sphere pushed out where hair grows and sunk under the skin where it does not. */
function hairGeometry(): SphereGeometry {
  const geometry = new SphereGeometry(1, 72, 56);
  const position = geometry.getAttribute('position');
  const v = new Vector3();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    const around = Math.abs(Math.atan2(v.x, v.z)) / Math.PI; // 0 at the face, 1 at the back
    const hairline = around < 0.42
      ? MathUtils.lerp(0.5 + v.x * 0.16, -0.02, MathUtils.smoothstep(around, 0.2, 0.42))
      : MathUtils.lerp(-0.02, -0.62, MathUtils.smoothstep(around, 0.46, 0.7));
    const grows = MathUtils.smoothstep(v.y, hairline - 0.05, hairline + 0.07);
    const top = MathUtils.smoothstep(v.y, 0.2, 0.95);
    const quiff = top * MathUtils.smoothstep(v.z, -0.3, 0.7) * (0.15 - v.x * 0.1);
    const strands = Math.sin(v.x * 21 + v.z * 5) * 0.02 * top;
    v.multiplyScalar(MathUtils.lerp(0.93, 1.05 + top * 0.07 + quiff + strands, grows)).multiply(SKULL);
    position.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function createHead(skin: Material, hairColor = '#1E1F25'): Head {
  const group = new Group();
  const face = new Group();
  face.position.y = CENTER_Y;
  group.add(face);
  const dark = new MeshStandardMaterial({ color: '#17181C', roughness: 0.45 });
  const hair = new MeshStandardMaterial({ color: hairColor, roughness: 0.58 });
  const white = new MeshStandardMaterial({ color: '#F7F7F5', roughness: 0.35 });
  const lips = new MeshStandardMaterial({ color: '#8E4B3C', roughness: 0.7 });

  addMesh(face, skullGeometry(), skin);
  addMesh(face, hairGeometry(), hair);
  addMesh(face, new SphereGeometry(0.0155, 16, 12), skin, [0, -0.024, 0.131], [0.9, 1.05, 1]);  // nose
  for (const x of [-1, 1]) addMesh(face, new SphereGeometry(0.026, 18, 14), skin, [x * 0.117, -0.012, -0.004], [0.42, 1.1, 0.75]);

  const eyes = [-1, 1].map((x) => {
    const eye = new Group();
    eye.position.set(x * 0.045, 0.012, 0.1165);
    eye.rotation.y = x * 0.32;
    addMesh(eye, new SphereGeometry(0.0205, 22, 16), white, [0, 0, 0], [1, 0.72, 0.34]);
    const iris = addMesh(eye, new SphereGeometry(0.0125, 18, 14), dark, [0, 0, 0.0052], [1, 1, 0.34]);
    addMesh(face, new SphereGeometry(0.0226, 22, 16), skin, [x * 0.0455, 0.0145, 0.1125], [1.06, 0.92, 0.34], [0, x * 0.32, 0]); // lid
    face.add(eye);
    iris.userData.live = true;
    return { eye, iris };
  });
  const brows = [-1, 1].map((x) =>
    addMesh(face, new CapsuleGeometry(0.0046, 0.03, 4, 10), hair, [x * 0.046, 0.05, 0.119], [1, 1, 0.8], [0, x * 0.34, Math.PI / 2]));
  const mouth = addMesh(face, new TorusGeometry(0.036, 0.0042, 8, 32, 1.8), lips, [0, -0.043, 0.115], [1, 1, 1], [-0.1, 0, -Math.PI / 2 - 0.9]);

  // These move, so baking must leave them alone.
  for (const part of [...brows, mouth]) part.userData.live = true;

  return {
    group,
    express({ gazeX, gazeY, blink, smile, brow }) {
      eyes.forEach(({ eye, iris }) => {
        eye.scale.y = Math.max(0.06, 1 - blink);
        iris.position.x = gazeX * 0.0085;
        iris.position.y = gazeY * 0.005;
      });
      brows.forEach((mesh, i) => {
        const x = i ? 1 : -1;
        mesh.position.y = 0.05 + brow * 0.008;
        mesh.rotation.z = Math.PI / 2 + x * (Math.min(brow, 0) * -0.3 - 0.08);
      });
      mouth.scale.set(0.8 + smile * 0.35, 0.45 + smile * 0.75, 1);
      mouth.position.y = -0.052 + smile * 0.012;
    },
  };
}
