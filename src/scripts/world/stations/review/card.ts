/**
 * card.ts — the merge request as a slab of code: raised bars, the faulty line
 * that cracks open in coral, and the check mark the stamp leaves.
 */
import { BoxGeometry, Color, ExtrudeGeometry, Group, Mesh, Shape, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { addMesh } from '../../../stage/add-mesh';
import { phase, reach, spring } from '../../motion';
import { bake, block, glow, Instances, solid } from '../../shapes';
import type { StationKit } from '../../types';
import { AT, BAD, BAR, CARD, lineH, readAt } from './timeline';

const LINES = 8;
const BAR_H = 0.048;

/** indent and segment lengths per line */
const CODE: [number, number[]][] = [
  [0, [0.2, 0.42]], [1, [0.34, 0.16, 0.18]], [1, [0.52]], [2, [0.22, 0.34]],
  [0, []], [2, [0.4, 0.22]], [1, [0.18, 0.3]], [0, [0.24]],
];

export function createSlab({ colors }: StationKit) {
  const group = new Group();
  const frame = solid(colors.shell, 0.34, 0.35);
  const face = solid(colors.dark, 0.7);
  face.emissive = new Color(colors.cobalt).multiplyScalar(0.08);
  const h = CARD.height;
  addMesh(group, new RoundedBoxGeometry(CARD.width, h, CARD.depth, 3, 0.022), frame, [0, h / 2, 0]);
  block(group, face, [CARD.width - 0.07, h - 0.13, 0.008], [0, (h - 0.13) / 2 + 0.035, CARD.depth / 2], 0);
  const metal = solid(colors.metal, 0.55);
  const dot = solid(colors.cobalt, 0.4);
  // Header: the branch dots and a title.
  for (let i = 0; i < 3; i++) block(group, dot, [0.032, 0.032, 0.014], [-0.5 + i * 0.05, h - 0.047, CARD.depth / 2], 0.012);
  block(group, metal, [0.36, 0.026, 0.012], [-0.13, h - 0.047, CARD.depth / 2], 0.008);
  // Gutter: one short mark per line.
  for (let i = 0; i < LINES; i++) block(group, metal, [0.035, 0.016, 0.012], [-0.49, lineH(i), CARD.depth / 2 + 0.006], 0);
  return group;
}

export function createCard(kit: StationKit) {
  const { colors } = kit;
  const group = createSlab(kit);
  bake(group);

  const bars: { line: number; x: number; length: number; color: Color }[] = [];
  const tones = [colors.shell, colors.metal, '#B9C4F5', colors.shell].map((c) => new Color(c));
  CODE.forEach(([indent, parts], line) => {
    let x = -0.44 + indent * 0.08;
    parts.forEach((length, i) => {
      bars.push({ line, x: x + length / 2, length, color: tones[(line + i * 2) % tones.length] });
      x += length + 0.035;
    });
  });
  // What stays on the faulty line once the bad stretch is gone.
  bars.push({ line: BAD, x: -0.3, length: 0.28, color: tones[1] });
  const code = new Instances(new BoxGeometry(1, BAR_H, 0.024), glow('#FFFFFF'), bars.length);
  group.add(code);

  // The crack: a coral glow behind the line and jagged splinters across the face.
  const hurt = glow(colors.stop, 1.7);
  const halo = new Mesh(new BoxGeometry(1.04, 0.1, 0.004), glow(colors.stop, 1, 0.42));
  halo.position.set(0, lineH(BAD), CARD.depth / 2 + 0.008);
  const splinters = new Group();
  splinters.position.set((BAR.from + BAR.to) / 2, lineH(BAD), CARD.depth / 2 + 0.012);
  for (const [x, y, turn, length] of [
    [0, 0.07, 1.1, 0.09], [0.035, 0.135, 1.9, 0.08], [0, -0.07, -1.2, 0.09], [-0.035, -0.135, -1.9, 0.08],
    [0.09, 0.075, 0.5, 0.08], [-0.1, -0.07, 0.45, 0.07],
  ]) addMesh(splinters, new BoxGeometry(length, 0.014, 0.006), hurt, [x, y, 0], [1, 1, 1], [0, 0, turn]);
  group.add(halo, splinters);

  // The check mark, one thick stroke.
  const shape = new Shape();
  shape.moveTo(-0.3, 0.01).lineTo(-0.2, 0.11).lineTo(-0.09, 0).lineTo(0.22, 0.31).lineTo(0.32, 0.21).lineTo(-0.09, -0.2).closePath();
  const check = new Mesh(new ExtrudeGeometry(shape, { depth: 0.025, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }), glow(colors.cobalt, 1.15));
  check.position.set(0, 0.42, CARD.depth / 2 + 0.072);
  const plateBehind = block(group, solid(colors.paper, 0.6), [0.82, 0.66, 0.008], [0, 0.45, CARD.depth / 2 + 0.062], 0.02);
  group.add(check);

  const at = new Vector3();
  const size = new Vector3();
  const accent = new Color(colors.accent).multiplyScalar(1.25);
  const tint = new Color();

  return {
    group,
    update(t: number) {
      const open = spring(t - AT.crack, 3, 0.45);
      bars.forEach(({ line, x, length, color }, i) => {
        const read = line !== BAD && t > readAt(line);
        const extra = i === bars.length - 1;
        const flash = read ? 1 + 0.9 * Math.max(0, 1 - (t - readAt(line)) * 3) : 1;
        tint.copy(read || (extra && t > readAt(BAD)) ? accent : color).multiplyScalar(flash);
        const jump = line === BAD ? 0.004 * open : 0;
        code.put(i, at.set(x, lineH(line) + jump, CARD.depth / 2 + 0.012), null, size.set(length, 1, 1), tint);
      });
      code.commit();
      const wounded = t > AT.crack && t < AT.home;
      halo.visible = wounded;
      splinters.visible = wounded;
      // They close up again as the new line goes home.
      const k = open * (1 - reach(phase(t, 9.2, AT.home)));
      splinters.scale.set(Math.max(0.001, k), Math.max(0.001, k), 1);
      halo.scale.y = Math.max(0.001, k * (1 + 0.14 * Math.sin(t * 34) * (t < AT.grab ? 1 : 0)));
      const stamped = t >= AT.stamp;
      check.visible = plateBehind.visible = stamped;
      check.scale.setScalar(1 + 0.12 * Math.exp(-Math.max(0, t - AT.lift) * 6) * (t > AT.lift ? 1 : 0));
    },
    /** A press puts coral on the card: no check may show beside it. */
    hideCheck() { check.visible = plateBehind.visible = false; },
  };
}
