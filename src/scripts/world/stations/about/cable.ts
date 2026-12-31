/**
 * cable.ts — the light cable from the floor to the plug: flat where it lies,
 * rising from where the hand lifts it, with pulses that run along it.
 */
import { Color, CylinderGeometry, Group, Quaternion, Vector3 } from 'three';
import { glow, Instances, solid } from '../../shapes';
import type { Colors } from '../../types';

const PIECES = 40;
const RADIUS = 0.024;

export function createCable(colors: Colors, anchor: Vector3) {
  const group = new Group();
  const geometry = new CylinderGeometry(1, 1, 1, 10);
  const skin = new Instances(geometry, solid('#FFFFFF', 0.45, 0.2), PIECES);
  const core = new Instances(geometry, glow('#FFFFFF', 1.5), PIECES);
  group.add(skin, core);
  const off = new Color(colors.metal);
  const on = new Color(colors.accent);
  const pulse = new Color(colors.warm);
  const shade = new Color();
  const low = new Vector3();
  const from = new Vector3();
  const to = new Vector3();
  const mid = new Vector3();
  const way = new Vector3();
  const size = new Vector3();
  const turn = new Quaternion();
  const up = new Vector3(0, 1, 0);

  /** A point of the run anchor -> floor -> end; `sag` swings the hanging part. */
  const point = (k: number, end: Vector3, sag: number, out: Vector3) => {
    const q = 1 - k;
    out.set(
      q * q * anchor.x + 2 * q * k * low.x + k * k * end.x,
      q * q * anchor.y + 2 * q * k * low.y + k * k * end.y,
      q * q * anchor.z + 2 * q * k * low.z + k * k * end.z,
    );
    out.z += Math.sin(k * Math.PI * 2) * 0.12 * q + sag * Math.sin(k * Math.PI) * k;
    out.y = Math.max(RADIUS, out.y);
    return out;
  };

  return {
    group,
    /** `lit` is 0..1 of the way from the anchor that carries light. */
    update(end: Vector3, sag: number, lit: number, time: number) {
      low.set(end.x + (anchor.x - end.x) * 0.22, RADIUS * 0.5, end.z + (anchor.z - end.z) * 0.22);
      point(0, end, sag, from);
      for (let i = 0; i < PIECES; i++) {
        point((i + 1) / PIECES, end, sag, to);
        mid.lerpVectors(from, to, 0.5);
        way.subVectors(to, from);
        const length = way.length();
        turn.setFromUnitVectors(up, way.divideScalar(length || 1));
        const live = i / PIECES < lit;
        const beat = Math.pow(0.5 + 0.5 * Math.sin(i * 0.55 - time * 5), 8);
        skin.put(i, mid, turn, size.set(RADIUS, length + RADIUS, RADIUS), live ? on : off);
        // a thread of light along the top, so the cable is seen against the floor
        mid.y += RADIUS * 0.8;
        core.put(i, mid, turn, size.set(RADIUS * 0.45, length, RADIUS * 0.45), shade.copy(live ? on : off).lerp(pulse, beat * (live ? 1 : 0.5)));
        from.copy(to);
      }
      skin.commit();
      core.commit();
    },
  };
}
