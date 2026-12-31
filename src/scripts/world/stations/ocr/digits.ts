/**
 * digits.ts — the eight digits of "2020" and "2023": ink on the sheet, lifted by
 * the light, peeled off one end first, turned over in the air into clean type
 * and stood on the shelves.
 */
import { Color, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { clamp01, drop, phase, reach, ring } from '../../motion';
import type { StationKit } from '../../types';
import { createTube, HIGH, penLine, SAMPLES, typed } from './glyphs';
import { spot, type Sheet } from './surface';
import { EVERY, FIRST, FLY, GLINT, HELD, PEEL, SCAN, SLIDE } from './timeline';

export const SLOTS = [0.86, 1.16, 1.46, 1.76];
export const SHELVES = [1.45, 0.95];
export const DEPTH = 0.45;
const ROW_W = [0.4, 0.8];                 // down the sheet
const UP = 0.018;                           // ink centre above the paper
const PEELED = 0.19;
/** where Long sets the first one upright */
export const CATCH = new Vector3(-0.98, 1.42, 0.68);
const TILT = 0.55;

export const starts = (i: number): number => FIRST + i * EVERY;

export function createDigits({ colors, random }: StationKit) {
  const group = new Group();
  const ink = new Color('#1D2C74');
  const lit = new Color(colors.cobalt);
  const shapes = new Map(['0', '2', '3'].map((d) => [d, typed(d)]));
  const digits = [...'20202023'].map((char, i) => {
    const pen = penLine(char, random);
    const tube = createTube(0.017);
    const inkLook = new MeshStandardMaterial({ roughness: 0.35, color: ink });
    const written = new Mesh(tube.geometry, inkLook);
    const clean = new Mesh(shapes.get(char)!, new MeshStandardMaterial({ color: '#F4F6FF', roughness: 0.3, metalness: 0.15, emissive: colors.accent, emissiveIntensity: 0.12 }));
    written.castShadow = clean.castShadow = true;
    const body = new Group();
    body.add(written, clean);
    group.add(body);
    const slot = new Vector3(SLOTS[i % 4], SHELVES[i >> 2] + HIGH / 2 + 0.028, DEPTH);
    return { pen, tube, written, clean, body, slot, u: (i % 4 - 1.5) * 0.31, w: ROW_W[i >> 2], line: pen.map(() => new Vector3()) };
  });

  const flat: Sheet = { lay: 1, run: 0, stir: 0 };
  const home = new Vector3();
  const normal = new Vector3();
  const point = new Vector3();
  const gate = new Vector3();
  const from = new Vector3();
  const hover = { tilt: 0 };

  /** The pen line on the sheet, `peel` of the way off it, measured from `origin`. */
  const drape = (d: (typeof digits)[number], sheet: Sheet, rise: number, peel: number, origin: Vector3) => {
    for (let k = 0; k < SAMPLES; k++) {
      spot(sheet, d.u + d.pen[k].x, d.w - d.pen[k].y, point, normal);
      // The start of the stroke comes away first.
      const off = reach(peel * 1.8 - (k / (SAMPLES - 1)) * 0.8);
      d.line[k].copy(point).addScaledVector(normal, UP + rise + off * (PEELED - UP - rise)).sub(origin);
    }
  };

  /** Between two places with a small arch. */
  const arc = (out: Vector3, a: Vector3, b: Vector3, k: number, high: number) => {
    out.lerpVectors(a, b, reach(k));
    out.y += Math.sin(clamp01(k) * Math.PI) * high;
  };

  return {
    group,
    digits,
    /** How far the first one still leans, for Long's hand. */
    lean: () => hover.tilt,
    /** `flip` is 0 for the type side, 1 for the handwriting; `hop` 0..1 through the little jump of a flip. */
    update(t: number, sheet: Sheet, flip: number, hop: number) {
      const rise = 0.012 * reach(phase(t, SCAN[0] + 0.2, SCAN[1] + 0.2));
      digits.forEach((d, i) => {
        const since = t - starts(i);
        const peel = phase(since, 0, PEEL);
        const wait = i === 0 ? HELD : 0;
        // The line's own colour: ink, then lit as the light bar has passed over it.
        const scanned = phase(t, SCAN[0] + (d.w / 1.05) * (SCAN[1] - SCAN[0]) * 0.7, SCAN[1] + 0.2);
        const look = d.written.material as MeshStandardMaterial;
        look.color.copy(ink).lerp(lit, Math.max(scanned * 0.6, peel * 0.8));
        look.emissive.copy(lit).multiplyScalar(scanned * 0.12 + peel * 0.22);
        if (since <= PEEL) {
          drape(d, sheet, rise, peel, home.set(0, 0, 0));
          d.tube.write(d.line);
          d.body.position.set(0, 0, 0);
          d.body.rotation.set(0, 0, 0);
          d.written.visible = true;
          d.clean.visible = false;
          return;
        }
        // In the air the shape is the one it peeled off with.
        flat.run = 0;
        spot(flat, d.u, d.w, home, normal);
        const lean = Math.atan2(normal.y, normal.z);
        home.addScaledVector(normal, PEELED);
        drape(d, flat, 0, 1, home);
        d.tube.write(d.line);

        const air = since - PEEL;
        let turn = phase(air, wait + 0.05, wait + FLY - 0.05);
        let upright = reach(air / 0.4);
        let tilt = 0;
        gate.set(d.slot.x, d.slot.y + 0.04, 0.66 + 0.13 * (i % 3));
        if (i === 0 && air < wait) {
          arc(d.body.position, home, CATCH, air / 0.35, 0.05);
          tilt = TILT * reach(air / 0.3) * (1 - reach(phase(air, 0.42, 0.68))) + ring(air - 0.68, 0.07, 3, 9);
          turn = 0;
        } else if (air < wait + FLY) {
          from.copy(i === 0 ? CATCH : home);
          arc(d.body.position, from, gate, (air - wait) / FLY, i < 4 ? 0.22 : 0.06);
        } else {
          const back = air - wait - FLY;
          d.body.position.lerpVectors(gate, d.slot, reach(back / SLIDE));
          d.body.position.y = d.slot.y + drop(back - SLIDE * 0.5, 0.04, 0.25);
          tilt = ring(back - SLIDE, 0.09, 3.2, 6);
          turn = 1;
          upright = 1;
        }
        if (i === 0) hover.tilt = tilt;

        // A half turn swaps the sides while both are seen edge on.
        const flipped = turn >= 1 ? flip : 0;
        const half = turn < 1 ? turn : 1 - flipped;
        const typedSide = half > 0.5;
        d.written.visible = !typedSide;
        d.clean.visible = typedSide;
        d.body.rotation.set(typedSide ? 0 : lean * upright, typedSide ? (half - 1) * Math.PI : half * Math.PI, tilt);
        d.body.position.y += turn >= 1 ? Math.sin(hop * Math.PI) * 0.06 : 0;
        const glint = Math.max(0, 1 - Math.abs((t - GLINT) * 4.5 - i) / 1.3);
        (d.clean.material as MeshStandardMaterial).emissiveIntensity = 0.12 + glint * 1.1;
        d.body.scale.setScalar(1 + glint * 0.06);
      });
    },
  };
}
