/**
 * flight.ts — the plane's glide from the hand to the light, as a curve of story
 * progress: fast away, two slow swells, banking, then circling before the light.
 */
import { CubicBezierCurve3, Vector3 } from 'three';
import { clamp01, phase, reach } from '../../motion';
import { LIGHT } from './mailbox';

export const RELEASE = 0.6;
const ARRIVE = 0.86;

export function createFlight(from: Vector3, aim: Vector3) {
  const curve = new CubicBezierCurve3(
    from,
    from.clone().addScaledVector(aim, 2.6).add(new Vector3(0, 0.55, 0)),
    new Vector3(LIGHT.x - 3.2, LIGHT.y + 0.9, LIGHT.z + 3.4),
    new Vector3(LIGHT.x - 1.15, LIGHT.y - 0.6, LIGHT.z + 1.8),
  );
  /** Share of the path flown: quick out of the hand, slowing all the way. */
  const flown = (p: number) => { const k = phase(p, RELEASE, ARRIVE); return 1 - (1 - k) ** 1.7; };
  const at = (p: number, time: number, out: Vector3): Vector3 => {
    const u = clamp01(flown(p));
    curve.getPoint(u, out);
    out.y += Math.sin(u * Math.PI * 4) * 0.22 * (1 - u) * u * 3;
    // arrived, it circles
    const idle = reach(phase(p, ARRIVE - 0.03, 0.93));
    out.x += Math.sin(time * 0.9) * 0.3 * idle;
    out.y += Math.sin(time * 1.8) * 0.08 * idle;
    return out;
  };
  return { at, flown };
}
