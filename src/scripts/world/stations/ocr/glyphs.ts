/**
 * glyphs.ts — the digits 0, 2 and 3 from one set of pen strokes: a shaky slanted
 * tube for the handwriting, a clean bevelled bar for the type it becomes.
 */
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, DynamicDrawUsage, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** In cap heights, x 0..0.5 and y 0..1. */
type Stroke = number[];
const HAND: Record<string, Stroke[]> = {
  '0': [[0.28, 1, 0.09, 0.84, 0.02, 0.46, 0.12, 0.08, 0.3, 0, 0.47, 0.24, 0.5, 0.68, 0.38, 0.95, 0.2, 0.98]],
  '2': [[0.04, 0.76, 0.16, 0.97, 0.37, 0.97, 0.47, 0.76, 0.32, 0.46, 0.03, 0.02, 0.24, 0.07, 0.52, 0.01]],
  '3': [[0.05, 0.86, 0.23, 1, 0.43, 0.91, 0.43, 0.7, 0.19, 0.53, 0.43, 0.43, 0.5, 0.21, 0.33, 0.01, 0.04, 0.1]],
};
const TYPE: Record<string, Stroke[]> = {
  '0': [[0.25, 1, 0.07, 0.91, 0, 0.66, 0, 0.34, 0.07, 0.09, 0.25, 0, 0.43, 0.09, 0.5, 0.34, 0.5, 0.66, 0.43, 0.91, 0.25, 1]],
  '2': [[0.02, 0.76, 0.11, 0.95, 0.26, 1, 0.43, 0.93, 0.49, 0.75, 0.41, 0.56, 0.21, 0.32, 0.02, 0], [0.02, 0, 0.5, 0]],
  '3': [[0.03, 0.89, 0.22, 1, 0.42, 0.93, 0.47, 0.76, 0.39, 0.58, 0.2, 0.52], [0.2, 0.52, 0.41, 0.46, 0.5, 0.27, 0.43, 0.08, 0.23, 0, 0.02, 0.11]],
};
export const HIGH = 0.25;
export const WIDE = 0.32;             // metres per cap height across: 0.21 wide with the bar round it
export const SAMPLES = 36;
const RING = 7;

const smooth = (stroke: Stroke, place: (x: number, y: number) => Vector3): Vector3[] => {
  const points: Vector3[] = [];
  for (let i = 0; i < stroke.length; i += 2) points.push(place(stroke[i], stroke[i + 1]));
  return points.length > 2 ? new CatmullRomCurve3(points, false, 'centripetal').getSpacedPoints(SAMPLES - 1)
    : Array.from({ length: SAMPLES }, (_, i) => points[0].clone().lerp(points[1], i / (SAMPLES - 1)));
};

/** The handwritten line of a digit: x and y from its middle, in metres. */
export const penLine = (digit: string, random: () => number): Vector3[] =>
  smooth(HAND[digit][0], (x, y) => new Vector3(
    (x - 0.25 + (y - 0.5) * 0.1 + (random() - 0.5) * 0.035) * WIDE, (y - 0.5 + (random() - 0.5) * 0.035) * HIGH, 0));

/** The clean digit: a 0.05 x 0.08 bar with bevelled edges along the strokes. */
export function typed(digit: string): BufferGeometry {
  const section = [[-0.025, -0.028], [-0.013, -0.04], [0.013, -0.04], [0.025, -0.028], [0.025, 0.028], [0.013, 0.04], [-0.013, 0.04], [-0.025, 0.028]];
  const n = section.length;
  const parts = TYPE[digit].map((stroke) => {
    const line = smooth(stroke, (x, y) => new Vector3((x - 0.25) * WIDE, (y - 0.5) * HIGH, 0));
    const positions: number[] = [];
    const index: number[] = [];
    const way = new Vector3();
    line.forEach((point, i) => {
      way.subVectors(line[Math.min(i + 1, line.length - 1)], line[Math.max(i - 1, 0)]).normalize();
      // The two ends reach half a stroke further, so joins close.
      const extend = i === 0 ? -0.022 : i === line.length - 1 ? 0.022 : 0;
      for (const [side, deep] of section) positions.push(point.x - way.y * side + way.x * extend, point.y + way.x * side + way.y * extend, deep);
      if (i) for (let k = 0; k < n; k++) {
        const a = (i - 1) * n + k;
        const b = (i - 1) * n + ((k + 1) % n);
        index.push(a, b, a + n, b, b + n, a + n);
      }
    });
    for (let k = 1; k < n - 1; k++) {
      const last = (line.length - 1) * n;
      index.push(0, k + 1, k, last, last + k, last + k + 1);
    }
    const geometry = new BufferGeometry();
    geometry.setIndex(index);
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
    const flat = geometry.toNonIndexed();
    geometry.dispose();
    flat.computeVertexNormals();
    return flat;
  });
  const whole = mergeGeometries(parts)!;
  parts.forEach((part) => part.dispose());
  return whole;
}

/** A round tube whose path is rewritten in place, one point of `line` at a time. */
export function createTube(radius: number) {
  const rings = SAMPLES + 2;           // one closed ring at each end
  const geometry = new BufferGeometry();
  const positions = new BufferAttribute(new Float32Array(rings * RING * 3), 3).setUsage(DynamicDrawUsage);
  const normals = new BufferAttribute(new Float32Array(rings * RING * 3), 3).setUsage(DynamicDrawUsage);
  geometry.setAttribute('position', positions);
  geometry.setAttribute('normal', normals);
  const index: number[] = [];
  for (let i = 1; i < rings; i++) for (let k = 0; k < RING; k++) {
    const a = (i - 1) * RING + k;
    const b = (i - 1) * RING + ((k + 1) % RING);
    index.push(a, b, a + RING, b, b + RING, a + RING);
  }
  geometry.setIndex(index);
  const way = new Vector3();
  const side = new Vector3();
  const up = new Vector3();
  const out = new Vector3();
  const Z = new Vector3(0, 0, 1);

  return {
    geometry,
    write(line: Vector3[]) {
      for (let i = 0; i < rings; i++) {
        const j = Math.min(SAMPLES - 1, Math.max(0, i - 1));
        way.subVectors(line[Math.min(j + 1, SAMPLES - 1)], line[Math.max(j - 1, 0)]).normalize();
        side.crossVectors(way, Z).normalize();
        up.crossVectors(side, way);
        const r = i === 0 || i === rings - 1 ? 0 : radius;
        for (let k = 0; k < RING; k++) {
          const a = (k / RING) * Math.PI * 2;
          out.set(0, 0, 0).addScaledVector(side, Math.cos(a)).addScaledVector(up, Math.sin(a));
          const v = i * RING + k;
          normals.setXYZ(v, out.x, out.y, out.z);
          positions.setXYZ(v, line[j].x + out.x * r, line[j].y + out.y * r, line[j].z + out.z * r);
        }
      }
      positions.needsUpdate = normals.needsUpdate = true;
      geometry.computeBoundingSphere();
    },
  };
}
