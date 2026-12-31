/**
 * ocr.ts — the operator's earlier work: a handwritten sheet slides into a scan
 * frame, each character is cut out, flies over and lands as clean type. An 8 s
 * loop; the sheets alternate between two years.
 */
import { MathUtils, Scene, Vector3, type Ray } from 'three';
import { createActor, type HandGoal } from '../../stage/actor';
import { createFigure } from '../../stage/figure';
import { addLighting } from '../../stage/lighting';
import { handRotation } from '../../stage/poses';
import { glow, outline, pop, ramp } from '../kit';
import type { CreateScene, View } from '../types';
import { createOutput, type Panel } from './ocr-output';
import { BOX_HEIGHT, ROW_Y, SPAN, createSheet, over, type Layout } from './ocr-parts';

const LOOP = 8;
const SCAN = [0.9, 2.1];            // when the line starts on the letters and on the digits
const SCAN_TIME = 1;
const FLIGHT = 0.8;
const DONE = 4;
const EXIT = 6.4;
const NEXT = 7.2;
const SCORE = [96, 98];
const PUSHED = 0.4;
const { clamp, lerp } = MathUtils;
const outCubic = (k: number) => 1 - (1 - clamp(k, 0, 1)) ** 3;

interface Setting extends Layout {
  root: number;
  heading: number;
  frame: [number, number];
  /** the sheet in the frame, and how far left it starts */
  sheet: Vector3;
  travel: number;
  take: [number, number, number];
  push: [number, number, number];
  panel: Panel;
  view: View;
}

const WIDE: Setting = {
  root: -1.55, heading: 0.5, frame: [1.12, 0.84], sheet: new Vector3(-0.1, 1.35, 0), travel: 0.52,
  take: [-1.2, 1.2, 0.25], push: [-1.03, 1.27, 0.2],
  tile: { width: 0.17, height: 0.23, pitch: 0.18 }, first: [new Vector3(0.74, 1.56, -0.06), new Vector3(0.74, 1.16, -0.06)],
  panel: { center: new Vector3(1.36, 1.35, -0.1), size: [1.5, 0.95], score: { x: 1.86, height: 0.15, rows: [1.56, 1.16] }, bar: { from: 0.66, to: 2.04, rows: [1.39, 0.99] } },
  view: { center: [0.08, 1.14, 0], width: 4.3, height: 2.6, pitch: 0.08 },
};
const TALL: Setting = {
  root: -0.92, heading: 0.45, frame: [1.05, 0.8], sheet: new Vector3(0.55, 1.3, 0), travel: 0.47,
  take: [-0.6, 1.2, 0.25], push: [-0.4, 1.27, 0.2],
  tile: { width: 0.22, height: 0.29, pitch: 0.235 }, first: [new Vector3(-0.62, 2.76, -0.06), new Vector3(-0.62, 2.32, -0.06)],
  panel: { center: new Vector3(0.18, 2.55, -0.1), size: [1.95, 0.95], score: { x: 0.88, height: 0.19, rows: [2.76, 2.32] }, bar: { from: -0.72, to: 1.08, rows: [2.55, 2.1] } },
  view: { center: [0.05, 1.55, 0], width: 2.85, height: 3.5, pitch: 0.08 },
};

export const create: CreateScene = ({ colors, compact, random }) => {
  const at = compact ? TALL : WIDE;
  const scene = new Scene();
  const { glow: lamp, pool } = addLighting(scene, colors, 2.4);
  lamp.position.set(at.sheet.x, at.sheet.y, 0.8);
  pool.position.x = at.root + 0.4;

  const frame = outline(...at.frame, glow(colors.lineStrong), 0.03, 0.05);
  frame.position.copy(at.sheet).setZ(0.06);
  const { sheet, tiles, characters, scan, paper, write } = createSheet(colors, at, random);
  const output = createOutput(colors, at.panel);
  scene.add(frame, sheet, tiles, output.group);

  const actor = createActor(createFigure({ hoodie: '#6B7486', trousers: '#C4B8A5', badge: false }), random);
  const { root } = actor.figure;
  root.position.set(at.root, 0, 0.15);
  root.rotation.y = at.heading;
  scene.add(root);

  const turn = handRotation(1, new Vector3(-0.1, 0, -1), new Vector3(1, 0, -0.1));
  const take = new Vector3(...at.take);
  const push = new Vector3(...at.push);
  const hand: HandGoal = { at: new Vector3(), turn, speed: 10 };
  const visitor = new Vector3(0.2, 1.5, 6);
  const rest = at.panel.center;
  const look = new Vector3();
  let t = 0;
  let rate = 1;
  let variant = 0;
  let hovered = -1;
  write(variant);

  /** Seconds into the loop at which the scan line passes each character. */
  const passed = characters.map(({ row, at: { x } }) => SCAN[row] + ((x - SPAN.from) / (SPAN.to - SPAN.from)) * SCAN_TIME);
  const landed = passed.map((time) => time + 0.1 + FLIGHT);

  const moveSheet = () => {
    const sink = ramp(t, EXIT, NEXT) ** 2;
    const rise = outCubic((t - NEXT) / (LOOP - NEXT));
    const incoming = t >= NEXT;
    const slide = incoming ? 0 : outCubic(t / SCAN[0]);
    sheet.position.set(at.sheet.x - at.travel * (1 - slide), at.sheet.y + (incoming ? -0.35 * (1 - rise) : -0.25 * sink), incoming ? 0 : -0.6 * sink);
    const opacity = incoming ? rise : 1 - sink;
    paper.opacity = opacity;
    (frame.material as ReturnType<typeof glow>).color.set(t > SCAN[0] - 0.15 && t < EXIT ? colors.cobalt : colors.lineStrong);
    const row = t < SCAN[1] ? 0 : 1;
    const k = (t - SCAN[row]) / SCAN_TIME;
    scan.visible = k > 0 && k < 1;
    scan.position.set(lerp(SPAN.from, SPAN.to, k), ROW_Y[row], 0.02);
    return opacity;
  };

  const moveCharacter = (i: number, sheetOpacity: number) => {
    const { at: from, slot, ink, box, tile, faces, width } = characters[i];
    const cut = t >= passed[i] && t < NEXT;
    const k = t < NEXT ? clamp((t - passed[i] - 0.1) / FLIGHT, 0, 1) : 0;
    const fade = 1 - ramp(t, EXIT + i * 0.05, EXIT + 0.35 + i * 0.05);
    const lit = i === hovered;

    ink.opacity = sheetOpacity * (k > 0 ? 0.25 : 1);
    box.visible = cut;
    box.material.opacity = sheetOpacity;
    box.material.color.set(lit ? colors.accent : colors.cobalt);
    box.scale.setScalar(1 + 0.3 * (1 - ramp(t, passed[i], passed[i] + 0.12)) + (lit ? 0.12 : 0));

    tile.visible = k > 0 && fade > 0;
    if (!tile.visible) return;
    const e = ramp(k, 0, 1);
    const arc = Math.sin(Math.PI * e);
    tile.position.set(
      lerp(sheet.position.x + from.x, slot.x, e),
      lerp(sheet.position.y + from.y, slot.y, e) + 0.25 * arc + 0.25 * (1 - fade),
      lerp(0.15, slot.z, e) + 0.15 * arc,
    );
    // It leaves the sheet the size of its box and lands full size with a small bounce.
    const size = t < landed[i] + 0.3 ? 1 + 0.12 * Math.sin(Math.PI * clamp((t - landed[i]) / 0.3, 0, 1)) : lit ? 1.15 : 1;
    tile.scale.set(lerp(width / at.tile.width, 1, e) * size, lerp(BOX_HEIGHT / at.tile.height, 1, e) * size, 1);
    tile.rotation.y = Math.PI * e;
    for (const face of faces) face.opacity = fade;
  };

  const report = () => {
    const opacity = t < NEXT ? 1 - ramp(t, EXIT, NEXT) : 0;
    const flash = t >= DONE && t < DONE + 0.5 ? Math.sin(Math.PI * pop((t - DONE) / 0.5)) : 0;
    output.rows.forEach((show, row) => {
      let shares = 0;
      let count = 0;
      characters.forEach((character, i) => {
        if (character.row !== row) return;
        count++;
        shares += outCubic((t - landed[i]) / 0.3);
      });
      show(t < NEXT ? (SCORE[row] * shares) / count : 0, opacity, t >= DONE, flash);
    });
  };

  const hover = (ray: Ray) => characters.findIndex((c, i) =>
    (t >= passed[i] && over(ray, sheet.position.x + c.at.x, sheet.position.y + c.at.y, 0, c.width, BOX_HEIGHT))
    || (t >= landed[i] && over(ray, c.slot.x, c.slot.y, c.slot.z, at.tile.width, at.tile.height)));

  /** What he follows; null when nothing in the picture is moving. */
  const focus = (): Vector3 | null => {
    let flying = -1;
    passed.forEach((time, i) => { if (t >= time + 0.1 && t < landed[i]) flying = i; });
    if (flying >= 0) return characters[flying].tile.position;
    if (scan.visible) return look.copy(scan.position).add(sheet.position);
    return t < SCAN[0] || t >= EXIT ? sheet.position : null;
  };

  return {
    scene, still: 4.5,
    view: at.view,
    update(dt, { ray, pointer }) {
      const before = t;
      t += dt * rate;
      if (t >= LOOP) { t -= LOOP; rate = 1; }
      if (before < NEXT && t >= NEXT) write(variant = 1 - variant);
      if (before < DONE && t >= DONE) actor.nod();

      const opacity = moveSheet();
      hovered = ray ? hover(ray) : -1;
      characters.forEach((_, i) => moveCharacter(i, opacity));
      report();

      const holding = t < PUSHED + 0.4 || t >= EXIT;
      if (t < PUSHED + 0.4) hand.at.lerpVectors(take, push, ramp(t, 0, PUSHED));
      else hand.at.copy(take);
      const proud = t >= DONE && t < 5.6;
      const target = proud ? visitor : focus();
      if (target) look.copy(target);
      else if (pointer) look.copy(pointer).setZ(pointer.z + 1);
      else look.copy(rest);
      actor.update(dt, { look, hands: [null, holding ? hand : null], mood: proud ? 'glad' : 'calm' });
    },
    poke() {
      rate = 2;       // a sheet still being read finishes first, just faster
      if (t >= DONE && t < EXIT) t = EXIT;
    },
  };
};
