/** shelves.ts — two lit shelves the typed digits stand on, and the stack of sheets still to be read. */
import { Group } from 'three';
import { ring } from '../../motion';
import { bake, block, glow, solid } from '../../shapes';
import type { StationKit } from '../../types';
import { DEPTH, SHELVES, SLOTS } from './digits';

export function createShelves({ colors, blob, random }: StationKit) {
  const group = new Group();
  const metal = solid(colors.shell, 0.3, 0.55);
  const frame = solid(colors.metal, 0.45, 0.5);
  const board = solid('#5F6A8C', 0.4, 0.4);
  const mid = (SLOTS[0] + SLOTS[3]) / 2;
  const posts = new Group();
  for (const x of [SLOTS[0] - 0.2, SLOTS[3] + 0.2]) {
    block(posts, frame, [0.05, 1.6, 0.05], [x, 0.8, DEPTH - 0.14], 0.015);
    block(posts, frame, [0.12, 0.04, 0.34], [x, 0.02, DEPTH - 0.06], 0.012);
    for (const y of SHELVES) block(posts, frame, [0.04, 0.05, 0.22], [x, y - 0.045, DEPTH - 0.02], 0.01);
  }
  group.add(bake(posts));
  const shelves = SHELVES.map((y) => {
    const shelf = new Group();
    shelf.position.y = y;
    block(shelf, board, [1.34, 0.04, 0.22], [mid, -0.02, DEPTH], 0.012);
    block(shelf, glow(colors.accent, 1.5), [1.3, 0.012, 0.008], [mid, -0.022, DEPTH + 0.113], 0);
    for (const x of SLOTS) block(shelf, metal, [0.2, 0.006, 0.12], [x, 0.002, DEPTH], 0);
    bake(shelf);
    group.add(shelf);
    return shelf;
  });

  const stack = new Group();
  stack.position.set(-1.45, 0, -0.35);
  block(stack, frame, [0.08, 0.84, 0.08], [0, 0.42, 0], 0.02);
  block(stack, metal, [0.66, 0.04, 0.46], [0, 0.86, 0], 0.012);
  const paper = solid('#F3E9CF', 0.9);
  for (let i = 0; i < 7; i++) block(stack, paper, [0.56, 0.014, 0.38], [(random() - 0.5) * 0.025, 0.89 + i * 0.017, (random() - 0.5) * 0.025], 0.004).rotation.y = (random() - 0.5) * 0.12;
  group.add(bake(stack));

  for (const [x, z, r] of [[mid, DEPTH, 0.75], [-1.45, -0.35, 0.34]]) {
    const shadow = blob(r);
    shadow.position.set(x, 0.008, z);
    group.add(shadow);
  }

  return {
    group,
    /** `landed` are the seconds since each digit touched down; a shelf gives 5 mm under it. */
    update(landed: number[]) {
      shelves.forEach((shelf, row) => {
        let dip = 0;
        for (let i = row * 4; i < row * 4 + 4; i++) dip -= Math.abs(ring(landed[i], 0.009, 3.5, 7));
        shelf.position.y = SHELVES[row] + dip;
      });
    },
  };
}
