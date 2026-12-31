/**
 * marbles.ts — Backend: requests roll down three ramps into a stack of database
 * drums; a lift carries the answer back up and lets it go.
 */
import { Group, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { addMesh } from '../../../stage/add-mesh';
import { G, clamp01, phase, reach, ring, toss } from '../../motion';
import { bake, Instances } from '../../shapes';
import { box, live, rod, type Clock, type Materials } from './kit';

const R = 0.042;
const DRUM = 0.19;
/** Where a ball's middle is at each corner, and the seconds it takes to get there. */
const PATH: [number, number, number][] = [
  [-0.45, 1.01, 0], [0.06, 0.9, 0.55], [0.09, 0.79, 0.18], [-0.38, 0.69, 0.55], [-0.4, 0.62, 0.14], [0.02, 0.53, 0.52], [DRUM, 0.42, 0.24],
];
const TRIP = PATH.reduce((sum, p) => sum + p[2], 0);
const CYCLE = 3.6;

export function createMarbles(m: Materials) {
  const group = new Group();
  box(group, m.dark, 1.02, 1.04, 0.04, 0, 0.55, -0.13);
  // The ramps under legs 1, 3 and 5, with a lip at the low end.
  for (const i of [0, 2, 4]) {
    const [ax, ay] = PATH[i];
    const [bx, by] = PATH[i + 1];
    const ramp = box(group, m.shell, Math.hypot(bx - ax, by - ay) + 0.04, 0.026, 0.13, (ax + bx) / 2, (ay + by) / 2 - R - 0.012, -0.045);
    ramp.rotation.z = Math.atan((by - ay) / (bx - ax));
  }
  for (const [x, y] of [[0.14, 0.89], [-0.45, 0.68]]) box(group, m.cobalt, 0.026, 0.11, 0.13, x, y, -0.045);
  // Three drums, the database.
  for (let i = 0; i < 3; i++) {
    rod(group, m.cobalt, 0.17, 0.11, DRUM, 0.065 + i * 0.13, 0);
    rod(group, m.shell, 0.178, 0.018, DRUM, 0.129 + i * 0.13, 0);
    box(group, m.light, 0.07, 0.016, 0.012, DRUM - 0.07, 0.065 + i * 0.13, 0.158);
  }
  // The lift.
  for (const x of [0.4, 0.52]) box(group, m.metal, 0.018, 0.98, 0.04, x, 0.55, -0.06);
  rod(group, m.shell, 0.05, 0.05, 0.46, 1.05, -0.06, true);
  bake(group);

  const cup = live(group);
  box(cup, m.accent, 0.1, 0.022, 0.11, 0, -R - 0.012, 0);
  box(cup, m.accent, 0.022, 0.06, 0.11, -0.05, -R + 0.01, 0);
  const mouth = addMesh(live(group), new TorusGeometry(0.12, 0.012, 8, 32), m.light, [DRUM, 0.4, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  const requests = new Instances(new SphereGeometry(R, 20, 14), m.warm, 9);
  const answers = new Instances(new SphereGeometry(R, 20, 14), m.light, 3);
  requests.userData.live = answers.userData.live = true;
  group.add(requests, answers);

  const at = new Vector3();
  const from = new Vector3(0.46, 0.99, 0);
  const out = new Vector3(-0.45, 1.01, 0);

  /** Where a request is `s` seconds after it was let go; false once it is in the drums. */
  const roll = (s: number, into: Vector3): boolean => {
    if (s < 0 || s >= TRIP) return false;
    let i = 1;
    while (s > PATH[i][2]) s -= PATH[i++][2];
    const k = s / PATH[i][2];
    const [ax, ay] = PATH[i - 1];
    const [bx, by] = PATH[i];
    // Downhill it gathers speed; a corner is a short fall.
    const fall = i % 2 ? k ** 1.7 : k * k;
    into.set(ax + (bx - ax) * (i % 2 ? fall : k), ay + (by - ay) * fall, 0);
    if (i % 2 === 0) into.x += Math.sin(k * Math.PI) * (i === 2 ? 0.06 : -0.06);
    return true;
  };

  return {
    group,
    update({ run, time, age }: Clock): void {
      let landed = 0;
      for (let i = 0; i < 9; i++) {
        // Three in the steady flow, six in a burst.
        const s = i < 3 ? (run > 0.5 ? (time + i * (CYCLE / 3)) % CYCLE : i === 0 ? 0 : -1) : age < 0 ? -1 : age - (i - 3) * 0.2;
        const there = roll(s, at);
        requests.put(i, at, null, there ? 1 : 0);
        if (s >= TRIP && s < TRIP + 0.4) landed = Math.max(landed, ring(s - TRIP, 1, 1.6, 6));
      }
      requests.commit();
      mouth.scale.set(1 + 0.25 * landed, 1 + 0.25 * landed, 1);
      mouth.position.y = 0.4 + 0.04 * Math.abs(landed);

      // Each answer goes up in the cup, hops to the top ramp and is gone as the next request starts.
      let height = 0.12;
      for (let i = 0; i < 3; i++) {
        const s = run > 0.5 ? (time + i * (CYCLE / 3) + CYCLE - TRIP - 0.15) % CYCLE : -1;
        let size = 0;
        if (s >= 0 && s < 1.1) {
          const lift = reach(phase(s, 0.1, 1.05));
          at.set(0.46, 0.12 + 0.87 * lift, 0);
          height = at.y;
          size = clamp01(s / 0.1);
        } else if (s >= 1.1 && s < 1.6) {
          toss(at, from, out, Math.sqrt(2 / G) * 1.1, s - 1.1);
          size = 1 - phase(s, 1.45, 1.6);
        }
        answers.put(i, at, null, size);
      }
      answers.commit();
      cup.position.set(0.46, height, 0);
    },
  };
}
