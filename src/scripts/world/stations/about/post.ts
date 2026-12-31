/**
 * post.ts — the socket post and the row of path lamps it wakes, one after the
 * other, towards the next station.
 */
import { BufferAttribute, Color, CylinderGeometry, Group, Mesh, type MeshBasicMaterial, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { addMesh } from '../../../stage/add-mesh';
import { phase, spring } from '../../motion';
import { bake, block, glow, Instances, solid } from '../../shapes';
import type { StationKit } from '../../types';

export const SOCKET = new Vector3(0.78, 1.04, 0.38);
export const LAMPS = [1.4, 1.95, 2.5, 3.05, 3.6].map((x, i) => new Vector3(x, 0, 0.08 - i * 0.09));

/** Paints a lamp ball so that it reads as round: darker at the rim, a bright spot up front. */
function shaded(ball: SphereGeometry): SphereGeometry {
  const normal = ball.getAttribute('normal');
  const tint = new Float32Array(normal.count * 3);
  const light = new Vector3(-0.2, 0.55, 0.8).normalize();
  const way = new Vector3();
  for (let i = 0; i < normal.count; i++) {
    const facing = Math.max(0, way.fromBufferAttribute(normal, i).dot(light));
    tint.fill(0.4 + 0.6 * facing + 0.9 * facing ** 10, i * 3, i * 3 + 3);
  }
  return ball.setAttribute('color', new BufferAttribute(tint, 3));
}

export function createPost(kit: StationKit) {
  const { colors } = kit;
  const group = new Group();
  const shell = solid(colors.shell, 0.35, 0.4);
  const metal = solid(colors.metal, 0.45, 0.4);
  const x = SOCKET.x - 0.13;
  addMesh(group, new CylinderGeometry(0.2, 0.23, 0.07, 32), metal, [x, 0.035, SOCKET.z]);
  block(group, shell, [0.2, 1.12, 0.2], [x, 0.62, SOCKET.z], 0.04);
  block(group, metal, [0.26, 0.07, 0.26], [x, 1.21, SOCKET.z], 0.025);
  for (const y of [0.16, 0.78]) block(group, metal, [0.215, 0.03, 0.215], [x, y, SOCKET.z], 0.008);
  addMesh(group, new CylinderGeometry(0.085, 0.085, 0.03, 32), metal, [SOCKET.x - 0.022, SOCKET.y, SOCKET.z], [1, 1, 1], [0, 0, Math.PI / 2]);
  for (const z of [-0.025, 0.025]) block(group, solid(colors.dark, 0.6), [0.01, 0.035, 0.014], [SOCKET.x - 0.004, SOCKET.y, SOCKET.z + z], 0);
  bake(group);
  const shadow = kit.blob(0.34);
  shadow.position.set(x, 0.008, SOCKET.z);
  group.add(shadow);

  // Its own lamp and a ring around the socket: dim until the plug is in.
  const lampLook = glow(colors.accent, 1);
  const ring = new Mesh(new TorusGeometry(0.098, 0.012, 8, 40), lampLook);
  ring.rotation.y = Math.PI / 2;
  ring.position.set(SOCKET.x - 0.006, SOCKET.y, SOCKET.z);
  const globeLook = lampLook.clone();
  globeLook.vertexColors = true;
  const globe = new Mesh(shaded(new SphereGeometry(0.085, 24, 16)), globeLook);
  globe.position.set(x, 1.33, SOCKET.z);
  group.add(ring, globe);

  const stems = new Instances(new CylinderGeometry(0.022, 0.035, 0.42, 14), shell, LAMPS.length);
  const feet = new Instances(new CylinderGeometry(0.09, 0.11, 0.04, 24), metal, LAMPS.length);
  const bulbs = new Instances(shaded(new SphereGeometry(1, 20, 14)), glow('#FFFFFF', 1.5), LAMPS.length);
  (bulbs.material as MeshBasicMaterial).vertexColors = true;
  const pools = new Instances(new TorusGeometry(1, 0.035, 6, 40).rotateX(Math.PI / 2).scale(1, 0.05, 1), glow(colors.warm, 1), LAMPS.length);
  const at = new Vector3();
  LAMPS.forEach((lamp, i) => {
    stems.put(i, at.copy(lamp).setY(0.23), null, 1);
    feet.put(i, at.copy(lamp).setY(0.02), null, 1);
  });
  stems.commit();
  feet.commit();
  group.add(stems, feet, bulbs, pools);

  const dim = new Color(colors.metal);
  const warm = new Color(colors.warm);
  const color = new Color();
  const cool = new Color(colors.accent).multiplyScalar(0.45);
  const bright = new Color(colors.warm).multiplyScalar(1.25);

  return {
    group,
    /** `near(i)` is 0..1 of the pointer's closeness to lamp i. */
    update(p: number, time: number, near: (lamp: Vector3) => number) {
      const main = spring((p - 0.705) * 7, 3, 0.45);
      lampLook.color.copy(cool).lerp(bright, main * (0.9 + 0.1 * Math.sin(time * 2)));
      globeLook.color.copy(lampLook.color);
      globe.scale.setScalar(1 + 0.12 * Math.sin(Math.min(1, phase(p, 0.705, 0.76)) * Math.PI));
      LAMPS.forEach((lamp, i) => {
        const k = spring((p - 0.74 - i * 0.032) * 7, 5, 0.4);
        const hot = near(lamp);
        bulbs.put(i, at.copy(lamp).setY(0.49), null, 0.06 + 0.02 * k + 0.012 * hot, color.copy(dim).lerp(warm, Math.min(1, k + hot * 0.6)).multiplyScalar(1 + 0.08 * Math.sin(time * 2 + i) * k));
        pools.put(i, at.copy(lamp).setY(0.008), null, Math.max(0.001, 0.26 * k));
      });
      bulbs.commit();
      pools.commit();
      return main;
    },
  };
}
