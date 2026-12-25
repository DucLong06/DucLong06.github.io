/** ocr-glyphs.ts — "Ha Noi 2022" as our own pen strokes, so it looks handwritten in every browser. */
import { CanvasTexture, CatmullRomCurve3, Vector3 } from 'three';
import { drawn } from '../kit';

/** In cap heights: x right, y up, baseline 0. Each stroke is a list of x, y pairs. */
interface Glyph { char: string; advance: number; strokes: number[][] }

const g = (char: string, advance: number, ...strokes: number[][]): Glyph => ({ char, advance, strokes });
const ZERO = g('0', 0.62, [0.28, 1, 0.1, 0.84, 0.04, 0.46, 0.14, 0.06, 0.32, 0.01, 0.47, 0.26, 0.47, 0.7, 0.3, 0.99]);
const TWO = g('2', 0.62, [0.06, 0.78, 0.16, 0.97, 0.36, 0.96, 0.44, 0.74, 0.3, 0.44, 0.04, 0.03, 0.25, 0.07, 0.5, 0.02]);

export const LETTERS: Glyph[] = [
  g('H', 0.74, [0.08, 1, 0.04, 0], [0.56, 1, 0.52, 0], [0.05, 0.52, 0.54, 0.55]),
  g('à', 0.6, [0.44, 0.5, 0.3, 0.6, 0.12, 0.52, 0.05, 0.28, 0.14, 0.04, 0.3, 0.06, 0.42, 0.3, 0.45, 0.58, 0.43, 0.14, 0.52, 0.02], [0.14, 0.92, 0.32, 0.74]),
  g('N', 0.8, [0.06, 0, 0.08, 1, 0.54, 0.02, 0.58, 1]),
  g('ộ', 0.6, [0.28, 0.6, 0.1, 0.5, 0.05, 0.27, 0.16, 0.04, 0.34, 0.03, 0.47, 0.24, 0.42, 0.5, 0.26, 0.61], [0.12, 0.72, 0.26, 0.9, 0.41, 0.73], [0.26, -0.2]),
  g('i', 0.28, [0.1, 0.58, 0.08, 0.1, 0.16, 0.02], [0.11, 0.8]),
];
export const SPACE = 0.35;                       // between "Ha" and "Noi"
export const YEARS = [[TWO, ZERO, TWO, TWO], [TWO, ZERO, TWO, ZERO]];

export const BOTTOM = -0.3;                      // a glyph's box, around the dot below and the accents above
export const TOP = 1.15;
const PX = 160;                                  // pixels per cap height
const WIDTH = 0.095;
const JITTER = 0.018;
const SLANT = 0.11;               // the lean of a quick pen

/** One glyph in ink on a transparent box `advance` wide and TOP - BOTTOM high. */
export function handwritten({ advance, strokes }: Glyph, random: () => number): CanvasTexture {
  return drawn(Math.round(advance * PX), Math.round((TOP - BOTTOM) * PX), (c) => {
    c.strokeStyle = c.fillStyle = '#1E2B6B';
    c.lineWidth = WIDTH * PX;
    c.lineCap = c.lineJoin = 'round';
    for (const stroke of strokes) {
      const points: Vector3[] = [];
      for (let i = 0; i < stroke.length; i += 2) {
        const jitter = () => (random() * 2 - 1) * JITTER;
        points.push(new Vector3((stroke[i] + stroke[i + 1] * SLANT + jitter()) * PX, (TOP - stroke[i + 1] - jitter()) * PX, 0));
      }
      c.beginPath();
      if (points.length === 1) {
        c.arc(points[0].x, points[0].y, WIDTH * PX * 0.75, 0, Math.PI * 2);
        c.fill();
        continue;
      }
      // Long strokes are curves; H, N and the accents are straight lines.
      const line = points.length > 4 ? new CatmullRomCurve3(points).getPoints(48) : points;
      line.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
      c.stroke();
    }
  });
}
