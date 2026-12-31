/** paper.ts — the sheet itself: warm, ruled, with a real thickness, rebuilt along its surface every frame. */
import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { drawn } from '../../shapes';
import type { StationKit } from '../../types';
import { SHEET, spot, type Sheet } from './surface';

const COLS = 24;
const ROWS = 16;
const N = (COLS + 1) * (ROWS + 1);

export function createPaper({ random }: StationKit) {
  const map = drawn(640, 448, (c) => {
    c.fillStyle = '#FBF4E2';
    c.fillRect(0, 0, 640, 448);
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = random() < 0.5 ? 'rgba(150,120,70,0.10)' : 'rgba(255,255,255,0.5)';
      c.fillRect(random() * 640, random() * 448, 1 + random() * 7, 1);
    }
    c.fillStyle = 'rgba(70,110,200,0.28)';
    for (let y = 56; y < 440; y += 46) c.fillRect(0, y, 640, 2);
    c.fillStyle = 'rgba(61,92,255,0.4)';
    c.fillRect(34, 0, 3, 448);
  });
  const face = new MeshStandardMaterial({ map, color: '#E6DECB', roughness: 0.92, emissive: '#FFF1D6', emissiveMap: map, emissiveIntensity: 0.03 });
  const side = new MeshStandardMaterial({ color: '#D9C9A4', roughness: 0.9, emissive: '#3A2F1C' });

  const make = (count: number, index: number[], material: MeshStandardMaterial) => {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3).setUsage(DynamicDrawUsage));
    geometry.setIndex(index);
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    return mesh;
  };
  const grid = (from: number, flip: boolean) => {
    const index: number[] = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const a = from + r * (COLS + 1) + c;
      const b = a + COLS + 1;
      if (flip) index.push(a, a + 1, b, a + 1, b + 1, b);
      else index.push(a, b, a + 1, a + 1, b, b + 1);
    }
    return index;
  };
  const front = make(N, grid(0, false), face);
  const uv = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) uv.set([(i % (COLS + 1)) / COLS, 1 - Math.floor(i / (COLS + 1)) / ROWS], i * 2);
  front.geometry.setAttribute('uv', new BufferAttribute(uv, 2));

  // The rim, walked once round, joined to its own copies so its edges stay sharp.
  const rim: number[] = [];
  for (let c = 0; c < COLS; c++) rim.push(c);
  for (let r = 0; r < ROWS; r++) rim.push(r * (COLS + 1) + COLS);
  for (let c = COLS; c > 0; c--) rim.push(ROWS * (COLS + 1) + c);
  for (let r = ROWS; r > 0; r--) rim.push(r * (COLS + 1));
  const edge = grid(0, true);
  for (let i = 0; i < rim.length; i++) {
    const a = N + i * 2;
    const b = N + ((i + 1) % rim.length) * 2;
    edge.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const back = make(N + rim.length * 2, edge, side);
  const group = new Group();
  group.add(front, back);

  const point = new Vector3();
  const normal = new Vector3();

  return {
    group,
    update(sheet: Sheet) {
      const top = front.geometry.getAttribute('position');
      const under = back.geometry.getAttribute('position');
      for (let r = 0; r <= ROWS; r++) for (let c = 0; c <= COLS; c++) {
        const i = r * (COLS + 1) + c;
        spot(sheet, (c / COLS - 0.5) * SHEET.width, (r / ROWS) * SHEET.height, point, normal);
        top.setXYZ(i, point.x, point.y, point.z);
        point.addScaledVector(normal, -SHEET.thick);
        under.setXYZ(i, point.x, point.y, point.z);
      }
      rim.forEach((v, i) => {
        under.setXYZ(N + i * 2, top.getX(v), top.getY(v), top.getZ(v));
        under.setXYZ(N + i * 2 + 1, under.getX(v), under.getY(v), under.getZ(v));
      });
      top.needsUpdate = under.needsUpdate = true;
      front.geometry.computeVertexNormals();
      back.geometry.computeVertexNormals();
    },
  };
}
