/** research-board.ts — the glass the maths happens on, its brackets and signs, and the ring of a finished result. */
import { Group, Vector3, type Mesh } from 'three';
import { glass, glow, outline, plate, ramp } from '../kit';
import type { Colors } from '../types';
import { AT, SLOW, STEP, clamp01, type Layout } from './research-layout';
import { doneAt, slowAt } from './research-matrix';

export function createBoard(layout: Layout, colors: Colors) {
  const group = new Group();
  const { matrix, board, step } = layout;
  const { cx, cy, p } = matrix;
  const place = (mesh: Mesh, x: number, y: number, z: number, parent: Group = group) => {
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  place(plate(board.width, board.height, glass(colors.raised, 0.55), 0.07), cx, board.y, -0.15);
  place(outline(board.width, board.height, glow(colors.line), 0.012, 0.07), cx, board.y, -0.148);

  const ink = glow(colors.muted, 0.99);
  const marks = new Group();      // everything that only means something while the cells are matrices
  const thick = p * 0.055;
  const half = p * 2;
  for (const m of [-1, 0, 1]) for (const side of [-1, 1]) {
    const x = cx + m * step + side * (p * 2 + thick);
    place(plate(thick, half * 2 + thick, ink, 0), x, cy, 0, marks);
    for (const end of [-1, 1]) place(plate(p * 0.22, thick, ink, 0), x - side * p * 0.11, cy + end * half, 0, marks);
  }
  const bar = (parent: Group, x: number, y: number, z: number, angle: number, length: number) => {
    place(plate(length, thick * 1.3, ink, thick * 0.6), x, y, z, parent).rotation.z = angle;
  };
  const gap = matrix.g * 0.5;
  for (const angle of [Math.PI / 4, -Math.PI / 4]) bar(marks, cx - step / 2, cy, 0, angle, gap);
  for (const y of [-1, 1]) bar(marks, cx + step / 2, cy + y * p * 0.13, 0, 0, gap);

  // The signs of the sum written out under the matrices.
  const times = new Group();
  const plus = new Group();
  const { y, step: apart } = layout.strip;
  for (let k = 0; k < 4; k++) for (const angle of [Math.PI / 4, -Math.PI / 4]) bar(times, cx + (k - 1.5) * apart, y, 0.08, angle, p * 0.24);
  for (let k = 0; k < 3; k++) for (const angle of [0, Math.PI / 2]) bar(plus, cx + (k - 1) * apart, y, 0.08, angle, p * 0.34);

  const ringMaterial = glow(colors.accent, 0.9);
  const ring = outline(1, 1, ringMaterial, 0.05, 0.16);
  group.add(marks, times, plus, ring);

  const at = new Vector3();
  const spread = (age: number, size: number) => {
    const k = clamp01(age / 0.55);
    ring.visible = age > 0 && k < 1;
    ring.position.copy(at);
    ring.scale.setScalar(size * (1 + 1.4 * (1 - (1 - k) ** 2)));
    ringMaterial.opacity = 0.9 * (1 - k);
  };

  return {
    group,
    /** `home` is 0..1 while a poke flies the cells back. */
    /** `reading`: a result is hovered, so the sum in progress is out of the way. */
    update(t: number, home: number, reading: boolean): void {
      const shown = t < 0 ? ramp(home, 0.6, 1) : Math.max(1 - ramp(t, AT.toLoss, AT.toLoss + 0.4), ramp(t, AT.toMatrix + 1.3, AT.toMatrix + 1.9));
      ink.opacity = shown;
      marks.visible = shown > 0.01;
      const slow = reading ? null : slowAt(t);
      times.visible = !!slow && slow.s > STEP.pair - 0.15 && slow.s < STEP.merge + 0.08;
      plus.visible = !!slow && slow.s > STEP.pair - 0.15 && slow.s < STEP.gather + 0.1;

      ring.visible = false;
      if (t >= SLOW[0] && t < AT.toLoss) {
        for (let col = 0; col < 3; col++) {
          const age = t - doneAt(0, col);
          if (age > 0 && age < 0.55) { layout.matrixAt(2, 0, col, at).z = 0.05; spread(age, matrix.size); }
        }
      }
      if (t >= AT.converged && t < AT.toNet) {
        at.copy(layout.lossPoints[layout.lossPoints.length - 1]);
        spread(t - AT.converged, layout.loss.size * 4);
      }
    },
  };
}
export type Board = ReturnType<typeof createBoard>;
