import { BufferGeometry, Float32BufferAttribute } from 'three';
import type { Point } from './head-shape';

export type Paint = [number, number, number];

/** Collects painted grids into one geometry. */
/** `colored` is false for morph variants, which only need the points. */
export function createBuilder(colored = true) {
  const position: number[] = [];
  const color: number[] = [];
  const index: number[] = [];
  return {
    /**
     * A sheet of `cols` by `rows` cells. It faces +z when u runs to +x and v runs
     * up. `closed` joins the last column to the first.
     */
    grid(cols: number, rows: number, at: (u: number, v: number) => Point, paint: (u: number, v: number) => Paint, closed = false) {
      const start = position.length / 3;
      const wide = closed ? cols : cols + 1;
      for (let j = 0; j <= rows; j++) {
        for (let i = 0; i < wide; i++) {
          position.push(...at(i / cols, j / rows));
          if (colored) color.push(...paint(i / cols, j / rows));
        }
      }
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const a = start + j * wide + i;
          const b = start + j * wide + ((i + 1) % wide);
          index.push(a, b, b + wide, a, b + wide, a + wide);
        }
      }
    },
    geometry(): BufferGeometry {
      const geometry = new BufferGeometry();
      geometry.setIndex(index);
      geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
      if (colored) geometry.setAttribute('color', new Float32BufferAttribute(color, 3));
      geometry.computeVertexNormals();
      return geometry;
    },
  };
}
export type Builder = ReturnType<typeof createBuilder>;
