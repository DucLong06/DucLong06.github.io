/**
 * letter.ts — a sheet of paper that folds into a plane: eight rigid panels,
 * each turned about its fold lines. Flat coordinates: x across, +y the nose.
 */
import { BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import { drawn } from '../../shapes';
import type { Colors } from '../../types';

export const WIDE = 0.36;
export const LONG = 0.48;
const H = LONG / 2;
const HALF = WIDE / 2;
const WING = 0.055;                 // the wing fold at the tail, from the centre line
const UPRIGHT = 1.5;                // radians each half stands up in the keel
const SPREAD = 1.22;                // the wings open less than that, into a shallow V

type P = [number, number];
interface Panel { side: number; outline: P[]; corner: boolean; wing: boolean }

const NOSE: P = [0, H];
const EDGE_Y = H - HALF;                            // where a corner fold meets the long edge
const CUT_Y = H - (WING / LONG) * HALF * 0.96;      // where the wing fold crosses the corner flap

function panels(): Panel[] {
  return [-1, 1].flatMap((side) => {
    const edge: P = [side * HALF, EDGE_Y];
    const tail: P = [side * WING, -H];
    const cut: P = [side * HALF, CUT_Y];
    return [
      { side, outline: [NOSE, [0, -H], tail] as P[], corner: false, wing: false },
      { side, outline: [NOSE, tail, [side * HALF, -H], edge] as P[], corner: false, wing: true },
      { side, outline: [NOSE, edge, cut] as P[], corner: true, wing: true },
      { side, outline: [NOSE, cut, [side * HALF, H]] as P[], corner: true, wing: false },
    ];
  });
}

/** The roll that keeps the right half flat on the table while the left one is folded over it. */
export const lay = (half: number, out: Quaternion): Quaternion => out.setFromAxisAngle(ROLL, UPRIGHT * half);
const ROLL = new Vector3(0, 1, 0);

export interface Folds { corner: [number, number]; half: number; wing: [number, number]; curl: number; ripple: number }

export function createLetter(colors: Colors) {
  const map = drawn(360, 480, (c) => {
    c.fillStyle = '#F1ECDF';
    c.fillRect(0, 0, 360, 480);
    c.strokeStyle = colors.cobalt;
    c.lineWidth = 22;
    c.strokeRect(8, 8, 344, 464);
    c.fillStyle = colors.accent;
    for (let y = 96, i = 0; y < 410; y += 40, i++) c.fillRect(56, y, [240, 200, 250, 170][i % 4], 11);
    c.fillRect(200, 424, 104, 11);
  });
  const paper = new MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.1, roughness: 0.75, side: DoubleSide });
  const list = panels();
  const count = list.reduce((sum, panel) => sum + (panel.outline.length - 2) * 3, 0);
  const geometry = new BufferGeometry();
  const position = new BufferAttribute(new Float32Array(count * 3), 3);
  const uv = new BufferAttribute(new Float32Array(count * 2), 2);
  geometry.setAttribute('position', position);
  geometry.setAttribute('uv', uv);
  const mesh = new Mesh(geometry, paper);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  const group = new Group();
  group.add(mesh);

  let v = 0;
  for (const { outline } of list) {
    for (let i = 1; i < outline.length - 1; i++) {
      for (const [x, y] of [outline[0], outline[i], outline[i + 1]]) uv.setXY(v++, x / WIDE + 0.5, y / LONG + 0.5);
    }
  }

  const turn = new Quaternion();
  const axis = new Vector3();
  const from = new Vector3();
  /** Turns `at` about the line through a and b of the flat sheet. */
  const about = (at: Vector3, a: P, b: P, angle: number) => {
    from.set(a[0], a[1], 0);
    axis.set(b[0] - a[0], b[1] - a[1], 0).normalize();
    at.sub(from).applyQuaternion(turn.setFromAxisAngle(axis, angle)).add(from);
  };

  /** Where the point (x, y) of panel `n` of the flat sheet is once folded. */
  function place(panel: Panel, x: number, y: number, folds: Folds, out: Vector3): Vector3 {
    const { side } = panel;
    const i = side < 0 ? 0 : 1;
    out.set(x, y, 0);
    // before any fold the paper is not quite flat
    out.z += folds.ripple * Math.sin(x * 38 + y * 9) * Math.sin(y * 21) * 0.5 + folds.ripple * 0.5;
    if (side > 0 && y > EDGE_Y) out.z += folds.curl * Math.max(0, (y - EDGE_Y) / HALF) * Math.max(0, x / HALF) * 0.07;
    if (panel.corner) {
      const k = folds.corner[i];
      about(out, NOSE, [side * HALF, EDGE_Y], side * Math.PI * k);
      out.z += 0.0025 * k;
    }
    if (panel.wing) about(out, NOSE, [side * WING, -H], side * SPREAD * folds.wing[i]);
    about(out, [0, -H], [0, H], -side * UPRIGHT * folds.half);
    out.x += side * 0.0015 * folds.half;
    // as the wings open they are creased to a point: a straight edge from the nose to each tail corner
    out.x *= 1 - Math.min(1, folds.wing[i]) * Math.max(0, out.y + H) / LONG * (Math.abs(x) > WING ? 1 : 0);
    return out;
  }

  const point = new Vector3();
  return {
    group,
    /** How much the paper shines by itself: more in the air, where the light is behind it. */
    shine(amount: number) { paper.emissiveIntensity = amount; },
    /** A point of the flat sheet, folded, in the letter's own space. `wing` picks the wing side of the fold. */
    point(x: number, y: number, folds: Folds, out: Vector3, wing = true): Vector3 {
      const side = x < 0 ? -1 : 1;
      return place({ side, outline: [], corner: y > EDGE_Y && Math.abs(x) > y - EDGE_Y, wing }, x, y, folds, out);
    },
    fold(folds: Folds) {
      let at = 0;
      for (const panel of list) {
        const { outline } = panel;
        for (let i = 1; i < outline.length - 1; i++) {
          for (const j of [0, i, i + 1]) {
            place(panel, outline[j][0], outline[j][1], folds, point);
            position.setXYZ(at++, point.x, point.y, point.z);
          }
        }
      }
      position.needsUpdate = true;
      geometry.computeVertexNormals();
    },
  };
}
