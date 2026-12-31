/**
 * head-carry.ts — how far the skin slides over the face when he grins or moves his
 * brows. The skin takes its picture along, so the calm and the grinning picture lie
 * on each other all the way from one to the other and never show two mouths.
 */
import { MathUtils } from 'three';
import type { Face } from './head-shape';

const { clamp, smoothstep } = MathUtils;

/** Measured on the two approved pictures, in millimetres: x, y, and how far a grin moves that point. Mirrored. */
const MARKS = [
  [0, -60, 0, 7], [13, -58.7, 2, 8.2], [28, -64, 8, 13],                  // the upper lip's rim
  [40.5, -72.5, 10, 14.5],                                                // the corner
  [35, -78, 9, 3], [22, -85, 6, -5], [0, -88, 0, -8],                     // the lower lip's rim
  [0, -47.5, 0, 4], [26, -40, 4, 3], [31, -28, 4, 2.5], [0, -28, 0, 2.5], // the nose
  [0, -8, 0, 0], [0, -122, 0, -1], [45, -112, 0, 0],
  [44, -60, 8, 11], [47, -46, 5, 7], [64, -42, 2, 5], [70, -75, 3, 3], [53, -8, 0, 3], [92, -45, 0, 0],
];
const REACH = 10;
/** Falls off without the swings between marks that a bell curve would give. */
const near = (dx: number, dy: number) => {
  const r = Math.sqrt(dx * dx + dy * dy) / REACH;
  return (1 + r) * Math.exp(-r);
};

/** A pull for each mark, so that together they move every mark exactly as measured. */
function solve(): number[][] {
  // Mirrored pulls act together: evenly on y, oddly on x.
  const pulls = MARKS.map(() => [0, 0]);
  for (const k of [0, 1]) {
    const rows = MARKS.map(([x, y, ...move]) => [
      ...MARKS.map(([a, b]) => near(x - a, y - b) + (a ? (k ? 1 : -1) * near(x + a, y - b) : 0)), move[k]]);
    rows.forEach((row, i) => { row[i] += 1e-3; });
    for (let i = 0; i < rows.length; i++) {
      for (let j = 0; j < rows.length; j++) {
        if (j === i) continue;
        const by = rows[j][i] / rows[i][i];
        for (let c = i; c <= rows.length; c++) rows[j][c] -= by * rows[i][c];
      }
    }
    rows.forEach((row, i) => { pulls[i][k] = row[rows.length] / row[i]; });
  }
  return pulls;
}
const PULLS = solve();

/** How far a brow moves at x, by the expression. */
export function browRise(x: number, face: Face): number {
  const u = clamp((Math.abs(x) - 0.0215) / 0.0685, 0, 1);
  return face.up * (0.0125 - 0.0095 * u) - face.down * (0.005 * (1 - u) - 0.0005) + 0.0035 * face.grin;
}

/** Where the skin at (x, y) of the calm face goes. */
export function carry(x: number, y: number, face: Face): [number, number] {
  let [dx, dy] = [0, 0];
  if (face.grin && y < 0.03) {
    const [a, b] = [x * 1000, y * 1000];
    MARKS.forEach(([mx, my], i) => {
      const right = near(a - mx, b - my);
      const left = mx ? near(a + mx, b - my) : 0;
      dx += PULLS[i][0] * (right - left);
      dy += PULLS[i][1] * (right + left);
    });
    dx *= face.grin / 1000;
    dy *= face.grin / 1000;
  }
  // A calm smile only lifts the corners.
  if (face.smile) {
    const near = face.smile * (1 - smoothstep(Math.abs(y + 0.0728), 0.006, 0.022)) * (1 - smoothstep(Math.abs(x), 0.042, 0.062));
    dx += near * 0.024 * x;
    dy += near * 0.0022 * Math.min(1, (x / 0.0405) ** 2);
  }
  const brow = smoothstep(y, 0.028, 0.043) * (1 - smoothstep(y, 0.066, 0.105)) * (1 - smoothstep(Math.abs(x), 0.09, 0.115));
  return [x + dx, y + dy + brow * browRise(x, face)];
}
