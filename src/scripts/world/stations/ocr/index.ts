/**
 * stations/ocr — AX-OCR. Long feeds a handwritten sheet through the reader; the
 * digits peel off the paper and come to stand on the shelves as clean type.
 */
import { BoxGeometry, Color, Group, Mesh, MeshBasicMaterial } from 'three';
import { phase, reach } from '../../motion';
import type { CreateStation, Shot } from '../../types';
import { createDigits, DEPTH, SHELVES, SLOTS, starts } from './digits';
import { createLong } from './long';
import { createMachine } from './machine';
import { createPaper } from './paper';
import { createShelves } from './shelves';
import type { Sheet } from './surface';
import { cranked, FLY, HELD, laid, PEEL, run, SECONDS, SLIDE } from './timeline';

const view = (at: number, x: number, y: number, z: number, width: number, height: number, yaw: number, pitch = 0.1): Shot => ({ at, view: { center: [x, y, z], width, height, yaw, pitch } });
const WIDE: Shot[] = [
  view(0, -0.8, 1.2, 0.5, 2.7, 2.2, 0.16), view(0.1, -0.75, 1.3, 0.4, 2.7, 2.3, 0.18),
  view(0.2, -0.85, 1.35, 0.45, 2.4, 2, 0.3), view(0.32, -0.85, 1.35, 0.45, 2.4, 2, 0.3),
  view(0.4, -0.75, 1.25, 0.35, 2.5, 2, 0.12, 0.18), view(0.47, -0.8, 1.3, 0.45, 2.5, 2, 0.22, 0.14),
  view(0.57, -0.05, 1.3, 0.5, 4.2, 2.3, 0.02), view(0.68, -0.05, 1.3, 0.5, 4.2, 2.3, 0),
  view(0.78, 1.25, 1.27, 0.45, 1.75, 1.6, -0.14), view(0.83, 1.25, 1.27, 0.45, 1.75, 1.6, -0.14),
  view(0.875, -0.12, 1.2, 0.4, 4.5, 2.4, 0.08), view(1, -0.12, 1.2, 0.4, 4.5, 2.4, 0.08),
];
const PHONE: Shot[] = [
  view(0, -0.7, 1.2, 0.5, 2.75, 2.5, 0.12), view(0.1, -0.7, 1.2, 0.4, 2.75, 2.5, 0.16),
  view(0.2, -0.7, 1.2, 0.45, 2.75, 2.5, 0.22), view(0.32, -0.7, 1.2, 0.45, 2.75, 2.5, 0.22),
  view(0.4, -0.45, 1.2, 0.35, 1.9, 2, 0.05, 0.18), view(0.46, -0.65, 1.2, 0.4, 2.6, 2.2, 0.1, 0.16),
  view(0.57, -0.05, 1.28, 0.45, 4.1, 2.4, 0), view(0.68, -0.05, 1.28, 0.45, 4.1, 2.4, 0),
  view(0.78, 1.3, 1.3, 0.45, 1.45, 1.5, -0.1), view(0.83, 1.3, 1.3, 0.45, 1.45, 1.5, -0.1),
  view(0.875, -0.05, 1.28, 0.45, 4.1, 2.4, 0), view(1, -0.05, 1.28, 0.45, 4.1, 2.4, 0),
];

export const create: CreateStation = (kit) => {
  const { colors, compact } = kit;
  const root = new Group();
  const paper = createPaper(kit);
  const machine = createMachine(kit);
  const digits = createDigits(kit);
  const shelves = createShelves(kit);
  root.add(machine.group, paper.group, digits.group, shelves.group);

  const proxy = new Mesh(new BoxGeometry(1.35, 0.9, 0.2), new MeshBasicMaterial());
  proxy.position.set((SLOTS[0] + SLOTS[3]) / 2, (SHELVES[0] + SHELVES[1]) / 2 + 0.15, DEPTH);
  proxy.visible = false;
  root.add(proxy);

  const sheet: Sheet = { lay: 0, run: 0, stir: 0 };
  const long = createLong();
  const press = { on: false, at: -10 };
  const landed = new Array<number>(8).fill(-1);
  const lamp = { at: proxy.position.clone().set(0, 2.1, 1), color: new Color(colors.warm), intensity: 0.8, distance: 3 };

  const pose = (t: number, time: number) => {
    sheet.lay = laid(t);
    sheet.run = run(t);
    sheet.stir = Math.sin(time * Math.PI * 2 * 0.4) * 0.008 + Math.sin(t * Math.PI * 3) * 0.02 * (phase(t, 2.4, 2.8) - phase(t, 5, 5.6));
  };

  return {
    root,
    seconds: SECONDS,
    still: 0.7,
    shots: compact ? PHONE : WIDE,
    hotspots: [{ id: 'flip', object: proxy }],
    lamp,

    direct({ t, time }, out) {
      pose(t, time);
      long(t, out, sheet, digits.lean());
    },

    update({ t, time }) {
      pose(t, time);
      const since = time - press.at;
      const k = reach(since / 0.6);
      digits.update(t, sheet, press.on ? k : 1 - k, since < 0.6 ? phase(since, 0, 0.6) : 0);
      paper.update(sheet);
      machine.update(t, time, sheet, cranked(t));
      for (let i = 0; i < 8; i++) landed[i] = t - (starts(i) + PEEL + (i ? 0 : HELD) + FLY + SLIDE);
      shelves.update(landed);
    },

    press(id, { time }) {
      if (id !== 'flip' || time - press.at < 0.6) return;
      press.on = !press.on;
      press.at = time;
    },
  };
};
