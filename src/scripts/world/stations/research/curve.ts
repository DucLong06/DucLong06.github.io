/**
 * curve.ts — the loss curve as a bright thick tube with its axes, and the heavy
 * ball that rolls down it: simulated once with gravity and friction, replayed.
 */
import {
  AdditiveBlending, CatmullRomCurve3, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { addMesh } from '../../../stage/add-mesh';
import { drop, phase, record, ring } from '../../motion';
import { drawn, glow, solid } from '../../shapes';
import type { Colors } from '../../types';
import { AT, CURVE, REST_U, lossAt, lossY } from './layout';

const BALL = 0.11;
const TUBE = 0.038;
const slopeOf = (u: number) => (lossY(u + 0.001) - lossY(u - 0.001)) / 0.002;

export function createCurve(colors: Colors) {
  const group = new Group();
  const path = new CatmullRomCurve3(Array.from({ length: 41 }, (_, i) => lossAt(i / 40, new Vector3())));
  const core = new Mesh(new TubeGeometry(path, 120, TUBE, 8), glow(colors.warm, 1.35));
  const haze = new Mesh(new TubeGeometry(path, 120, TUBE * 2.6, 8), new MeshBasicMaterial({ color: colors.warm, transparent: true, opacity: 0.12, blending: AdditiveBlending, depthWrite: false }));
  group.add(core, haze);

  const axis = solid(colors.shell, 0.4, 0.3);
  const corner = new Vector3(CURVE.x - 0.12, 0.68, -0.05);
  const axes = new Group();
  addMesh(axes, new RoundedBoxGeometry(CURVE.width + 0.3, 0.035, 0.035, 2, 0.012), axis, [(CURVE.width + 0.3) / 2, 0, 0]);
  addMesh(axes, new RoundedBoxGeometry(0.035, 2.05, 0.035, 2, 0.012), axis, [0, 1.02, 0]);
  // Just enough to read it as loss over epochs: two titles and a few ticks, no numbers.
  for (let i = 1; i <= 4; i++) addMesh(axes, new RoundedBoxGeometry(0.022, 0.07, 0.022, 1, 0.006), axis, [(i * CURVE.width) / 4, -0.04, 0]);
  for (let i = 1; i <= 3; i++) addMesh(axes, new RoundedBoxGeometry(0.07, 0.022, 0.022, 1, 0.006), axis, [-0.04, i * 0.5, 0]);
  const title = (text: string, x: number, y: number, turn: number) => {
    const map = drawn(256, 96, (c) => {
      c.font = '600 72px "Mona Sans Variable", sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = colors.shell;
      c.fillText(text, 128, 46);
    });
    addMesh(axes, new PlaneGeometry(0.56, 0.21), new MeshBasicMaterial({ map, transparent: true, depthWrite: false }), [x, y, 0], [1, 1, 1], [0, 0, turn]);
  };
  title('loss', -0.19, 1.5, Math.PI / 2);
  title('epoch', CURVE.width / 2 + 0.12, -0.19, 0);
  axes.position.copy(corner);
  group.add(axes);

  const ball = new Group();
  const spin = new Group();
  addMesh(spin, new SphereGeometry(BALL, 28, 20), solid(colors.shell, 0.25, 0.35));
  for (const turn of [0, Math.PI / 2]) addMesh(spin, new TorusGeometry(BALL, 0.013, 8, 32), solid(colors.cobalt, 0.35, 0.2), [0, 0, 0], [1, 1, 1], [0, turn * 0.6, turn]);
  ball.add(spin);
  const markLook = glow(colors.accent, 1.5, 0.9);
  const mark = new Mesh(new TorusGeometry(1, 0.04, 8, 40), markLook);
  group.add(ball, mark);

  // [u along the curve, speed along the arc, metres rolled]
  const tape = record(new Float32Array([0.03, 0, 0]), 4, (s, dt) => {
    const slope = slopeOf(s[0]);
    const long = Math.hypot(CURVE.width, slope);
    s[1] += (-16 * (slope / long) - 3 * s[1]) * dt;
    // Rolling resistance: it takes speed away but never turns the ball round.
    s[1] = Math.sign(s[1]) * Math.max(0, Math.abs(s[1]) - 2.4 * dt);
    s[0] = Math.min(1, Math.max(0.01, s[0] + (s[1] / long) * dt));
    s[2] += s[1] * dt;
  });
  const state = new Float32Array(3);

  /** The ball's middle at u: a radius off the curve along its normal. */
  const seat = (u: number, out: Vector3) => {
    const slope = slopeOf(u);
    const long = Math.hypot(CURVE.width, slope);
    lossAt(u, out);
    out.x -= (slope / long) * (BALL + TUBE);
    out.y += (CURVE.width / long) * (BALL + TUBE);
    return out;
  };

  return {
    group,
    ball,
    /** Where the ball is `since` seconds after it was let go. */
    at(since: number, out: Vector3): Vector3 {
      return seat(tape(Math.max(0, since - 0.3), state)[0], out);
    },
    /** `kick` is seconds since "train again", or negative. */
    update(t: number, kick: number): void {
      const drawnTo = phase(t, AT.curve - 0.7, AT.curve + 0.9) * (1 - phase(t, AT.toNet, AT.toNet + 0.6));
      group.visible = drawnTo > 0.001;
      if (!group.visible) return;
      for (const tube of [core, haze]) tube.geometry.setDrawRange(0, Math.floor(drawnTo * 120) * 48);
      axes.scale.setScalar(Math.min(1, drawnTo * 1.6));

      const since = kick >= 0 && kick < 2.5 ? kick * 1.6 : t - AT.roll;
      ball.visible = t > AT.roll && t < AT.toNet + 0.2;
      if (ball.visible) {
        this.at(since, ball.position);
        // It is let go a little above the curve and bounces once onto it.
        ball.position.y += drop(since, 0.3, 0.35);
        spin.rotation.z = -state[2] / BALL;
        ball.scale.setScalar(1 - phase(t, AT.toNet - 0.1, AT.toNet + 0.2));
      }
      const settled = t - AT.settled;
      mark.visible = settled > 0 && settled < 0.9 && kick < 0;
      if (mark.visible) {
        seat(REST_U, mark.position);
        mark.scale.setScalar(0.12 + 0.3 * settled + ring(settled, 0.02, 3, 4));
        markLook.opacity = 0.9 * (1 - settled / 0.9);
      }
    },
  };
}
export type Curve = ReturnType<typeof createCurve>;
