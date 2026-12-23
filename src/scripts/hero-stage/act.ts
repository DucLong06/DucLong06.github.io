/**
 * act.ts — how the operator behaves: walks in, waves, rests a hand on the
 * gate, watches the pointer (or the traffic when nobody is there), and throws a
 * palm out when an attack comes. Hands and feet are given goals; limb.ts solves
 * the joints.
 */
import { MathUtils, Matrix4, Quaternion, Vector3 } from 'three';
import { ANKLE_HEIGHT, HIP_HEIGHT, type Figure } from './figure';
import { GATE_HEIGHT } from './gate';

const { clamp, damp, lerp } = MathUtils;
export const SPOT = new Vector3(0.37, 0, -0.32);   // where the operator stands; the gate is at the origin
const START_Z = -4.6;
const PACE = 1.5;                                  // metres per second
const STRIDE = 0.25;
const TURN = -0.3;                                 // a quarter towards the incoming stream

/** Hand rotation from where the palm faces and where the fingers point. */
function handRotation(side: number, palm: Vector3, fingers: Vector3): Quaternion {
  const x = palm.clone().normalize().multiplyScalar(-side);
  const y = fingers.clone().normalize().negate();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, x.clone().cross(y)));
}
const REST = { at: new Vector3(-0.055, GATE_HEIGHT + 0.027, -0.13), hand: handRotation(-1, new Vector3(0, -1, 0), new Vector3(-0.35, 0, 1)) };
const STOP = { at: new Vector3(-0.1, 1.17, -0.02), hand: handRotation(-1, new Vector3(-0.85, 0, 0.5), new Vector3(0, 1, 0)) };
const WAVE_HAND = handRotation(1, new Vector3(0, 0, 1), new Vector3(0, 1, 0));
const TILT_AXIS = new Vector3(0, 0, 1);

export function createAct(figure: Figure) {
  const { root, hips, chest, badge, head, arms, legs } = figure;
  root.position.set(SPOT.x, 0, START_Z);
  let time = 0;
  let step = 0;
  let walking = 1;
  let waveLeft = 0;
  let guard = 0;
  let nod = 0;
  let blink = 0;
  let nextBlink = 2;
  let smile = 0.6;
  let brow = 0;
  let yaw = 0;
  let pitch = 0;
  let swing = 0;
  let swingSpeed = 0;
  let greeted = false;

  const hands = arms.map((_, i) => ({ at: new Vector3((i ? 1 : -1) * 0.05, -0.46, 0.05), turn: new Quaternion() }));
  const v = new Vector3();
  const pole = new Vector3();
  const goal = new Vector3();
  const spin = new Quaternion();
  const chestTurn = new Quaternion();

  /** Turns a world pose into the chest's space, measured from the shoulder. */
  const fromWorld = (pose: typeof REST, side: number): Quaternion => {
    goal.copy(pose.at);
    chest.worldToLocal(goal).sub(arms[side].root.position);
    return spin.copy(chestTurn).invert().multiply(pose.hand);
  };

  const moveArm = (side: number, dt: number, wanted: Quaternion | null, speed: number) => {
    const hand = hands[side];
    const ease = 1 - Math.exp(-speed * dt);
    hand.at.lerp(goal, ease);
    const forearm = arms[side].reach(hand.at, pole);
    hand.turn.slerp(wanted ?? forearm, ease);
    arms[side].end.quaternion.copy(forearm).invert().multiply(hand.turn);
  };

  return {
    get arrived() { return greeted; },
    wave() { waveLeft = 2.2; swingSpeed += 1.5; },
    blocked(attack: boolean) { nod = attack ? 1 : 0; swingSpeed += attack ? 3 : 0.4; },
    /** `look` is a world point; `alert` is true while an attack is on its way. */
    update(dt: number, look: Vector3, alert: boolean) {
      time += dt;
      const ahead = SPOT.z - root.position.z;
      walking = ahead > 0.02 ? damp(walking, clamp(ahead * 2.2, 0.25, 1), 8, dt) : damp(walking, 0, 7, dt);
      root.position.z = Math.min(SPOT.z, root.position.z + PACE * walking * dt * (ahead > 0 ? 1 : 0));
      step += ((PACE * walking) / STRIDE) * dt;
      if (!greeted && ahead < 0.05) { greeted = true; waveLeft = 2.6; swingSpeed += 2; }
      waveLeft = Math.max(0, waveLeft - dt);
      const waving = waveLeft > 0 && !alert;
      guard = damp(guard, alert ? 1 : 0, alert ? 12 : 3.5, dt);

      // Body: bob while walking, breathe and shift weight while standing.
      const settled = 1 - walking;
      const sway = Math.sin(time * 0.75) * settled;
      const breath = Math.sin(time * 1.7);
      root.rotation.y = damp(root.rotation.y, TURN * settled, 5, dt);
      hips.position.set(sway * 0.014, HIP_HEIGHT - 0.012 - walking * (0.034 - Math.abs(Math.cos(step)) * 0.022) - guard * 0.03, 0);
      hips.rotation.set(0, Math.sin(step) * 0.12 * walking, sway * -0.022);
      chest.rotation.set(0.03 + breath * 0.006 + walking * 0.05 + guard * 0.05, Math.sin(step) * -0.2 * walking + yaw * 0.22 * settled - guard * 0.16, sway * 0.03);
      chest.scale.setScalar(1 + breath * 0.004);

      // Head and eyes: the eyes get there first, the head follows.
      root.updateWorldMatrix(true, true);
      head.group.parent!.getWorldPosition(v);
      v.y += 0.7;
      v.subVectors(look, v);
      const wantedYaw = clamp(MathUtils.euclideanModulo(Math.atan2(v.x, v.z) - root.rotation.y + Math.PI, Math.PI * 2) - Math.PI, -1.15, 1.15);
      const wantedPitch = clamp(-Math.atan2(v.y, Math.hypot(v.x, v.z)), -0.5, 0.6);
      yaw = damp(yaw, wantedYaw, 5.5, dt);
      pitch = damp(pitch, wantedPitch, 5.5, dt);
      nod = damp(nod, 0, 2.4, dt);
      head.group.rotation.set(pitch * 0.75 + Math.sin(nod * Math.PI * 2) * 0.13, yaw * 0.66, waving ? Math.sin(time * 4) * 0.04 - 0.07 : yaw * -0.05);
      nextBlink -= dt;
      if (nextBlink < 0) { blink = 1; nextBlink = 1.8 + Math.random() * 3.6; }
      blink = Math.max(0, blink - dt * 6.5);
      smile = damp(smile, waving || nod > 0.1 ? 1 : alert ? 0 : 0.6, 7, dt);
      brow = damp(brow, alert ? -1 : waving ? 1 : 0, 9, dt);
      head.express({ gazeX: clamp(yaw * 0.55 + (wantedYaw - yaw) * 2, -1, 1), gazeY: clamp(-pitch - (wantedPitch - pitch) * 2, -1, 1), blink: Math.sin(blink * Math.PI), smile, brow });

      // Right arm: swing, then the gate, or the palm out while an attack is coming.
      chest.updateWorldMatrix(true, true);
      chest.getWorldQuaternion(chestTurn);
      let wanted: Quaternion | null = null;
      if (walking > 0.35) goal.set(-0.045, -0.465 + Math.abs(Math.sin(step)) * 0.03, Math.sin(step) * -0.2 + 0.05);
      else wanted = fromWorld(alert ? STOP : REST, 0);
      pole.set(-0.75, -0.35, -0.7);
      moveArm(0, dt, wanted, walking > 0.35 ? 14 : alert ? 15 : 5);

      // Left arm: swing, hang, or wave.
      wanted = null;
      if (waving) {
        const beat = Math.sin(time * 9.5);
        goal.set(0.215 + beat * 0.055, 0.235, 0.13);
        pole.set(1, -0.9, -0.15);
        wanted = spin.setFromAxisAngle(TILT_AXIS, beat * -0.3 - 0.08).multiply(WAVE_HAND);
      } else {
        goal.set(0.05, -0.468 + Math.abs(Math.sin(step)) * 0.03 * walking, Math.sin(step) * 0.2 * walking + 0.05);
        pole.set(0.5, 0, -1);
      }
      moveArm(1, dt, wanted, waving ? 11 : walking > 0.35 ? 14 : 6);

      // Feet: planted when standing, on a flattened circle when walking.
      legs.forEach((leg, i) => {
        const side = i ? 1 : -1;
        const phase = step + (i ? Math.PI : 0);
        goal.set(side * lerp(0.115, 0.075, walking), ANKLE_HEIGHT + Math.max(0, Math.cos(phase)) * 0.095 * walking, Math.sin(phase) * STRIDE * walking + (i ? 0.02 : -0.03) * settled);
        root.localToWorld(goal);
        hips.worldToLocal(goal).sub(leg.root.position);
        pole.set(side * 0.16, 0, 1);
        const shin = leg.reach(goal, pole);
        spin.setFromAxisAngle(v.set(0, 1, 0), side * 0.3 * settled + side * 0.06);
        leg.end.quaternion.copy(shin).invert().multiply(hips.quaternion.clone().invert()).multiply(spin);
        leg.end.rotateX(Math.max(0, -Math.sin(phase)) * 0.45 * walking);
      });

      // The badge hangs from the lanyard and lags behind the body.
      swingSpeed += (-swing * 60 - swingSpeed * 2.6 + Math.cos(step) * 7 * walking) * dt;
      swing += swingSpeed * dt;
      badge.rotation.set(-chest.rotation.x - 0.03, 0, clamp(swing, -0.5, 0.5));
    },
  };
}
