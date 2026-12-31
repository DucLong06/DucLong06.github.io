/**
 * surface.ts — where any spot of the sheet is: held in Long's hands, or draped
 * from the rollers over the curved bed.
 */
import { Vector3 } from 'three';
import { clamp01, reach } from '../../motion';

export const SHEET = { width: 1.5, height: 1.05, thick: 0.012 };
export const MID = -0.45;                 // x of the sheet on the machine
export const TOP = 1.72;                  // the rollers
export const NIP = 0.1;                   // their z
const BEND = 1.6;
const HELD = new Vector3(-0.7, 1.15, 0.75);

export interface Sheet {
  /** 0 held, 1 laid on the machine */
  lay: number;
  /** metres it has run down the bed: negative is still up behind the rollers */
  run: number;
  /** ambient flutter of the free corners */
  stir: number;
}

/** The bed's own curve `v` metres below the rollers; the normal goes into `normal`. */
export function bed(v: number, out: Vector3, normal: Vector3): void {
  if (v < 0) {
    normal.set(0, 0.5, 0.866);
    out.set(0, TOP - v * 0.866, NIP + v * 0.5);
    return;
  }
  const a = v / BEND;
  normal.set(0, Math.sin(a), Math.cos(a));
  out.set(0, TOP - BEND * Math.sin(a), NIP + BEND * (1 - Math.cos(a)));
}

const held = new Vector3();
const heldNormal = new Vector3();

/** `u` across from the middle, `w` down from the top edge. */
export function spot(sheet: Sheet, u: number, w: number, out: Vector3, normal: Vector3): void {
  const across = (2 * u) / SHEET.width;
  bed(w + sheet.run, out, normal);
  out.x = MID + u;
  if (sheet.lay < 1) {
    // Between his hands it sags and its far side droops.
    const far = clamp01((across + 1) / 2);
    held.set(HELD.x + u, HELD.y + SHEET.height / 2 - w - far * far * 0.09, HELD.z + Math.sin(far * Math.PI) * 0.09);
    heldNormal.set(-Math.cos(far * Math.PI) * 0.25, 0.15, 1).normalize();
    out.lerpVectors(held, out, sheet.lay);
    out.y += Math.sin(sheet.lay * Math.PI) * 0.12;
    normal.lerpVectors(heldNormal, normal, sheet.lay).normalize();
  }
  // The lower corners curl towards us.
  const side = clamp01((Math.abs(across) - 0.4) / 0.6);
  const low = reach((w - 0.55) / 0.5);
  out.addScaledVector(normal, side * side * low * (0.11 + sheet.stir * (across < 0 ? 1 : -0.6)));
}
