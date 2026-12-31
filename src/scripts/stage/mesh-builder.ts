import { BufferGeometry, Float32BufferAttribute } from 'three';
import type { Point } from './head-shape';

export type Paint = [number, number, number];
/** Where a vertex lies in a picture. */
type Spot = [number, number];

/**
 * Collects painted grids into one geometry. `colored` is false for morph variants,
 * which only need the points. `spot` puts what lies at (x, y) into the picture,
 * for the grids that do not say it themselves.
 */
export function createBuilder(colored = true, spot?: (x: number, y: number) => Spot) {
  const position: number[] = [];
  const color: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  /** first vertex, cells across and rows of the closed grids */
  const seams: number[][] = [];
  return {
    /**
     * A sheet of `cols` by `rows` cells. It faces +z when u runs to +x and v runs
     * up. `closed` joins the last column to the first.
     */
    grid(cols: number, rows: number, at: (u: number, v: number) => Point, paint: (u: number, v: number) => Paint, closed = false, where?: (u: number, v: number) => Spot) {
      const start = position.length / 3;
      const wide = cols + 1;
      if (closed) seams.push([start, cols, rows]);
      for (let j = 0; j <= rows; j++) {
        for (let i = 0; i < wide; i++) {
          const u = (closed ? i % cols : i) / cols;
          const point = at(u, j / rows);
          position.push(point[0], point[1], point[2]);
          if (colored) color.push(...paint(u, j / rows));
          if (spot) uv.push(...(where ? where(i / cols, j / rows) : spot(point[0], point[1])));
        }
      }
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const a = start + j * wide + i;
          index.push(a, a + 1, a + 1 + wide, a, a + 1 + wide, a + wide);
        }
      }
    },
    geometry(): BufferGeometry {
      const geometry = new BufferGeometry();
      geometry.setIndex(index);
      geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
      if (colored) geometry.setAttribute('color', new Float32BufferAttribute(color, 3));
      if (spot) geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
      // As computeVertexNormals() does, but several times faster: a head is ten of these.
      const normal = new Float32Array(position.length);
      for (let i = 0; i < index.length; i += 3) {
        const [a, b, c] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3];
        const ux = position[c] - position[b], uy = position[c + 1] - position[b + 1], uz = position[c + 2] - position[b + 2];
        const vx = position[a] - position[b], vy = position[a + 1] - position[b + 1], vz = position[a + 2] - position[b + 2];
        const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
        normal[a] += x; normal[a + 1] += y; normal[a + 2] += z;
        normal[b] += x; normal[b + 1] += y; normal[b + 2] += z;
        normal[c] += x; normal[c + 1] += y; normal[c + 2] += z;
      }
      // The two ends of a closed grid lie on each other: one normal, or the seam shows.
      for (const [start, cols, rows] of seams) {
        for (let i = start * 3; i < (start + (rows + 1) * (cols + 1)) * 3; i += (cols + 1) * 3) {
          for (let k = i; k < i + 3; k++) normal[k] = normal[k + cols * 3] = normal[k] + normal[k + cols * 3];
        }
      }
      for (let i = 0; i < normal.length; i += 3) {
        const length = Math.sqrt(normal[i] ** 2 + normal[i + 1] ** 2 + normal[i + 2] ** 2) || 1;
        normal[i] /= length; normal[i + 1] /= length; normal[i + 2] /= length;
      }
      geometry.setAttribute('normal', new Float32BufferAttribute(normal, 3));
      return geometry;
    },
  };
}
export type Builder = ReturnType<typeof createBuilder>;
