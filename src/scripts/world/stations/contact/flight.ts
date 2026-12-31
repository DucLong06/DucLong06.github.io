/**
 * flight.ts — the plane's glide from the hand, as a curve of story progress: out
 * and up, one wide bank behind, and back round to glide in front, on course for
 * the light but near enough to stay readable. One cubic, so the curvature never jumps.
 */
import { CubicBezierCurve3, Vector3 } from 'three';
import { clamp01, phase } from '../../motion';

export const RELEASE = 0.6;
export const ARRIVE = 0.82;
const END = new Vector3(-0.2, 2.3, -0.8);

export function createFlight(from: Vector3, aim: Vector3) {
  const curve = new CubicBezierCurve3(
    from,
    from.clone().addScaledVector(aim, 1.8).add(new Vector3(0, 1.0, -1.2)),
    new Vector3(-1.2, 2.1, -1.5),
    END,
  );
  /** Share of the path flown: quick out of the hand, slowing all the way. */
  const flown = (p: number) => 1 - (1 - phase(p, RELEASE, ARRIVE)) ** 1.7;
  /** The point and the heading a share `u` of the length along. */
  const point = (u: number, out: Vector3) => curve.getPointAt(clamp01(u), out);
  const tangent = (u: number, out: Vector3) => curve.getTangentAt(clamp01(u), out);
  const at = (p: number, out: Vector3) => point(flown(p), out);
  return { at, flown, point, tangent };
}
