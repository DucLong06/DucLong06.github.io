/**
 * browser.ts — Frontend: a browser window that goes from desktop to phone width.
 * Every block moves to its new place on its own spring, one after the other.
 */
import { BoxGeometry, Color, Group, MeshStandardMaterial, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { spring } from '../../motion';
import { bake, Instances } from '../../shapes';
import type { Colors } from '../../types';
import { box, live, type Clock, type Materials } from './kit';

/** x, y (centre), width, height on the desktop and on the phone. */
type Rect = [number, number, number, number];
const BLOCKS: { wide: Rect; narrow: Rect; tone: number }[] = [
  { wide: [-0.33, 0.83, 0.18, 0.05], narrow: [-0.09, 0.83, 0.14, 0.05], tone: 0 },     // logo
  { wide: [0.25, 0.83, 0.34, 0.035], narrow: [0.14, 0.83, 0.06, 0.05], tone: 1 },      // menu
  { wide: [-0.22, 0.6, 0.4, 0.07], narrow: [0, 0.51, 0.36, 0.05], tone: 0 },           // headline
  { wide: [-0.25, 0.5, 0.34, 0.04], narrow: [-0.02, 0.45, 0.3, 0.03], tone: 2 },       // text
  { wide: [-0.33, 0.4, 0.18, 0.07], narrow: [0, 0.385, 0.36, 0.05], tone: 3 },         // button
  { wide: [0.25, 0.54, 0.38, 0.34], narrow: [0, 0.66, 0.36, 0.22], tone: 1 },          // picture
  { wide: [-0.3, 0.19, 0.27, 0.22], narrow: [0, 0.29, 0.36, 0.1], tone: 3 },           // cards
  { wide: [0, 0.19, 0.27, 0.22], narrow: [0, 0.17, 0.36, 0.1], tone: 1 },
  { wide: [0.3, 0.19, 0.27, 0.22], narrow: [0, 0.05, 0.36, 0.1], tone: 2 },
];
const EVERY = 3.6;

export function createBrowser(m: Materials, colors: Colors) {
  const group = new Group();
  // A stand, so the window does not float.
  box(group, m.metal, 0.3, 0.04, 0.2, 0, 0.02, -0.08);
  box(group, m.metal, 0.06, 0.2, 0.04, 0, 0.1, -0.11);
  bake(group);

  const screen = live(group);
  const paint = new MeshStandardMaterial({ roughness: 0.4, metalness: 0.15 });
  const blocks = new Instances(new RoundedBoxGeometry(1, 1, 1, 2, 0.08), paint, BLOCKS.length);
  const frame = new Instances(new BoxGeometry(1, 1, 1), m.shell, 4);
  const back = new Instances(new BoxGeometry(1, 1, 1), m.dark, 1);
  const dots = new Instances(new RoundedBoxGeometry(1, 1, 1, 2, 0.45), m.cobalt, 3);
  screen.add(back, frame, dots, blocks);
  const tones = [new Color(colors.shell), new Color(colors.cobalt), new Color(colors.metal), new Color(colors.accent)];
  const at = new Vector3();
  const size = new Vector3();

  /** 0 desktop, 1 phone, for something that starts `delay` late. */
  const shape = ({ run, time, age }: Clock, delay: number): number => {
    const t = run > 0 ? time + 1.2 : 0;
    const beat = Math.floor(t / EVERY);
    const since = t - beat * EVERY - delay;
    const to = beat % 2;
    const k = beat === 0 ? 0 : since < 0 ? 1 - to : 1 - to + (2 * to - 1) * spring(since, 2.2, 0.55);
    // Asked: it snaps to the other width and stays there a while.
    if (age < 0) return k;
    const flip = spring(age - delay, 2.6, 0.5) - spring(age - 1.8 - delay, 2.2, 0.7);
    return k + (1 - 2 * (since < 0 ? 1 - to : to)) * flip;
  };

  return {
    group,
    update(clock: Clock): void {
      const k = shape(clock, 0);
      const width = 0.98 - 0.52 * k;
      back.put(0, at.set(0, 0.55, -0.075), null, size.set(width, 0.94, 0.03));
      // Title bar, bottom edge and the two sides.
      const bars: Rect[] = [[0, 1.05, width + 0.05, 0.1], [0, 0, width + 0.05, 0.03], [-width / 2 - 0.012, 0.525, 0.028, 1.05], [width / 2 + 0.012, 0.525, 0.028, 1.05]];
      bars.forEach(([x, y, w, h], i) => frame.put(i, at.set(x, y, -0.05), null, size.set(w, h, 0.07)));
      for (let i = 0; i < 3; i++) dots.put(i, at.set(-width / 2 + 0.055 + i * 0.055, 1.05, -0.012), null, 0.036);
      BLOCKS.forEach(({ wide, narrow, tone }, i) => {
        const s = shape(clock, 0.05 * i);
        const mix = (j: number) => wide[j] + (narrow[j] - wide[j]) * s;
        // Blocks lift towards us while they travel.
        blocks.put(i, at.set(mix(0), mix(1), -0.035 + 0.11 * Math.max(0, s * (1 - s)) * (1 + (i % 3))), null, size.set(mix(2), mix(3), 0.04), tones[tone]);
      });
      blocks.commit();
      frame.commit();
      back.commit();
      dots.commit();
    },
  };
}
