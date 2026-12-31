/**
 * flight.ts — the plane's glide from the hand to the light, as a curve of story
 * progress: out and up, one wide bank, away, and into the light from the front.
 * One cubic, so the curvature never jumps.
 */
import { CubicBezierCurve3, Vector3 } from 'three';
import { clamp01, phase } from '../../motion';
import { LIGHT } from './mailbox';

export const RELEASE = 0.6;
export const ARRIVE = 0.86;

export function createFlight(from: Vector3, aim: Vector3) {
  const curve = new CubicBezierCurve3(
    from,
    from.clone().addScaledVector(aim, 1.5).add(new Vector3(0, 0.9, 0)),
    new Vector3(LIGHT.x + 1, LIGHT.y + 1.3, LIGHT.z + 3.8),
    new Vector3(LIGHT.x, LIGHT.y, LIGHT.z + 0.2),
  );
  /** Share of the path flown: quick out of the hand, slowing all the way. */
  const flown = (p: number) => 1 - (1 - phase(p, RELEASE, ARRIVE)) ** 1.7;
  /** The point and the heading a share `u` of the length along. */
  const point = (u: number, out: Vector3) => curve.getPointAt(clamp01(u), out);
  const tangent = (u: number, out: Vector3) => curve.getTangentAt(clamp01(u), out);
  const at = (p: number, out: Vector3) => point(flown(p), out);
  return { at, flown, point, tangent };
}
