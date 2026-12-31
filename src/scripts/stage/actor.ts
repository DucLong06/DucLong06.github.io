/**
 * actor.ts — how a figure behaves in any scene: breathes, looks, blinks, moves
 * its hands to goals, walks, sits, crouches, waves and nods. Hands and feet are
 * given goals; limb.ts solves the joints.
 */
import { MathUtils, Quaternion, Vector3 } from 'three';
import { ANKLE_HEIGHT, HIP_HEIGHT, type Figure } from './figure';
import { handRotation } from './poses';

const { clamp, damp, lerp } = MathUtils;
/** half a step, in metres */
export const STRIDE = 0.25;
const SEAT_HEIGHT = 0.47;
const SEAT_TO_HIP = 0.08;  // the hip joint rides a thigh's radius above the seat
const SEAT_FEET = 0.38;    // ahead of the hips
const WAVE_HAND = handRotation(1, new Vector3(0, 0, 1), new Vector3(0, 1, 0));
const TILT_AXIS = new Vector3(0, 0, 1);
const CROUCH_HEIGHT = 0.42;
const PALM = new Vector3(0.018, -0.075, 0);   // in the hand; x is mirrored by the side
const REACH_WARN = 0.5;

export interface HandGoal {
  at: Vector3;
  /** 'world' (default) or the chest group's own coordinates. `turn` is in the same space. */
  space?: 'world' | 'chest';
  turn?: Quaternion;
  /** Where the elbow points, in chest space. */
  pole?: Vector3;
  /** How fast the hand eases to the goal; Infinity puts it exactly there this frame. */
  speed?: number;
  /** 0 = open hand, 1 = fingers curled around something */
  grip?: number;
}

export interface Cue {
  look: Vector3;
  /** 0 = figure's right (-x), 1 = left (+x); null = hang */
  hands?: [HandGoal | null, HandGoal | null];
  heading?: number;
  walk?: number;
  step?: number;
  seat?: number;
  /** forward bend of the upper body in radians, negative to sit back */
  lean?: number;
  mood?: 'calm' | 'glad' | 'alert';
  /** 0 standing, 1 squatting */
  crouch?: number;
  /** half a step in metres, up to 0.42; the hips drop with it */
  stride?: number;
  wave?: boolean;
  /** Take `lean` and `heading` as given, with no easing: for stories scrubbed by scrolling. */
  firm?: boolean;
  /** Ease nothing: pose straight from the cue. */
  snap?: boolean;
}

export interface Actor {
  figure: Figure;
  /** Takes over the left hand, unless the mood is 'alert'. */
  wave(seconds?: number): void;
  nod(strength?: number): void;
  /** Kicks the hanging badge. */
  jolt(speed: number): void;
  update(dt: number, cue: Cue): void;
  /** Poses the figure straight from the cue, for stills and captures. */
  settle(cue: Cue): void;
  /** World position and rotation of a palm, as posed by the last update. */
  palm(side: 0 | 1, out: Vector3): Vector3;
  palmTurn(side: 0 | 1, out: Quaternion): Quaternion;
}

export function createActor(figure: Figure, random: () => number = Math.random): Actor {
  const { root, hips, chest, badge, head, neck, arms, legs } = figure;
  let time = 0;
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
  let bend = 0;

  const hands = arms.map((_, i) => ({ at: new Vector3((i ? 1 : -1) * 0.05, -0.46, 0.05), turn: new Quaternion() }));
  const v = new Vector3();
  const pole = new Vector3();
  const goal = new Vector3();
  const spin = new Quaternion();
  const chestTurn = new Quaternion();
  const unhip = new Quaternion();

  /** Puts the goal into `goal`, measured from the shoulder, and returns its rotation in chest space. */
  const aimAt = ({ at, space, turn }: HandGoal, side: number): Quaternion | null => {
    const world = space !== 'chest';
    goal.copy(at);
    if (world) chest.worldToLocal(goal);
    goal.sub(arms[side].root.position);
    if (!turn) return null;
    return world ? spin.copy(chestTurn).invert().multiply(turn) : spin.copy(turn);
  };

  const moveArm = (side: number, dt: number, wanted: Quaternion | null, speed: number) => {
    const hand = hands[side];
    const ease = speed === Infinity ? 1 : 1 - Math.exp(-speed * dt);
    hand.at.lerp(goal, ease);
    const forearm = arms[side].reach(hand.at, pole);
    hand.turn.slerp(wanted ?? forearm, ease);
    arms[side].end.quaternion.copy(forearm).invert().multiply(hand.turn);
  };

  const actor: Actor = {
    figure,
    palm(side, out) {
      return figure.arms[side].end.localToWorld(out.set(PALM.x * (side ? -1 : 1), PALM.y, PALM.z));
    },
    palmTurn: (side, out) => figure.arms[side].end.getWorldQuaternion(out),
    settle(cue) {
      const still = { ...cue, snap: true };
      actor.update(0, still);
      actor.update(0, still);   // the chest follows the head's turn of the first one
    },
    wave(seconds = 2.2) { waveLeft = seconds; swingSpeed += 1.5; },
    nod(strength = 1) { nod = strength; },
    jolt(speed) { swingSpeed += speed; },
    update(dt, { look, hands: goals, heading, walk = 0, step = 0, seat = 0, lean = 0, mood = 'calm', crouch = 0, stride = STRIDE, wave = false, firm = false, snap = false }) {
      const ease = snap ? 60 : dt;   // what the easings see
      time += dt;
      const alert = mood === 'alert';
      const glad = mood === 'glad';
      waveLeft = Math.max(0, waveLeft - dt);
      const waving = (wave || waveLeft > 0) && !alert;
      guard = damp(guard, alert ? 1 : 0, alert ? 12 : 3.5, ease);

      // Body: bob while walking, breathe and shift weight while standing.
      const settled = 1 - walk;
      const upright = 1 - seat;
      const sway = Math.sin(time * 0.75) * settled * upright;
      const breath = Math.sin(time * 1.7);
      if (heading !== undefined) root.rotation.y = firm || snap ? heading : damp(root.rotation.y, heading, 5, dt);
      const upHeight = HIP_HEIGHT - 0.012 - walk * (0.034 - Math.abs(Math.cos(step)) * 0.022 + (stride - STRIDE) * 0.35) - guard * 0.03;
      const standing = lerp(upHeight, CROUCH_HEIGHT, crouch);
      hips.position.set(sway * 0.014, lerp(standing, SEAT_HEIGHT + SEAT_TO_HIP, seat), 0);
      hips.rotation.set(0, Math.sin(step) * 0.12 * walk, sway * -0.022);
      bend = firm ? lean : damp(bend, lean, 4, ease);
      chest.rotation.set(0.03 + bend + breath * 0.006 + walk * 0.05 + guard * 0.05, Math.sin(step) * -0.2 * walk + yaw * 0.22 * settled - guard * 0.16, sway * 0.03);
      chest.scale.setScalar(1 + breath * 0.004);

      // Head and eyes: the eyes get there first, the head follows.
      root.updateWorldMatrix(true, true);
      head.group.parent!.getWorldPosition(v);
      v.y += 0.7;
      v.subVectors(look, v);
      const wantedYaw = clamp(MathUtils.euclideanModulo(Math.atan2(v.x, v.z) - root.rotation.y + Math.PI, Math.PI * 2) - Math.PI, -1.15, 1.15);
      const wantedPitch = clamp(-Math.atan2(v.y, Math.hypot(v.x, v.z)), -0.5, 0.6);
      yaw = damp(yaw, wantedYaw, 5.5, ease);
      pitch = damp(pitch, wantedPitch, 5.5, ease);
      nod = damp(nod, 0, 2.4, dt);
      head.group.rotation.set(pitch * 0.75 + Math.sin(nod * Math.PI * 2) * 0.13, yaw * 0.66, waving ? Math.sin(time * 4) * 0.04 - 0.07 : yaw * -0.05);
      // Or its round top stands out behind the skull when he looks down.
      neck.rotation.x = head.group.rotation.x * 0.7;
      nextBlink -= dt;
      if (nextBlink < 0) { blink = 1; nextBlink = 1.8 + random() * 3.6; }
      blink = Math.max(0, blink - dt * 6.5);
      smile = damp(smile, waving || glad || nod > 0.1 ? 1 : alert ? 0 : 0.6, 7, ease);
      // Seen from above, level brows make a scowl, so looking down raises them.
      brow = damp(brow, alert ? -1 : waving || glad ? 1 : clamp(pitch * 2.5, 0, 1), 9, ease);
      head.express({ gazeX: clamp(yaw * 0.55 + (wantedYaw - yaw) * 2, -1, 1), gazeY: clamp(-pitch - (wantedPitch - pitch) * 2, -1, 1), blink: Math.sin(blink * Math.PI), smile, brow });

      // Arms: a wave wins, walking swings, then the goal, else they hang.
      chest.updateWorldMatrix(true, true);
      chest.getWorldQuaternion(chestTurn);
      arms.forEach((_, i) => {
        const side = i ? 1 : -1;
        const to = walk > 0.35 ? null : goals?.[i];
        let wanted: Quaternion | null = null;
        let speed = walk > 0.35 ? 14 : 6;
        if (i && waving) {
          const beat = Math.sin(time * 9.5);
          goal.set(0.215 + beat * 0.055, 0.235, 0.13);
          pole.set(1, -0.9, -0.15);
          wanted = spin.setFromAxisAngle(TILT_AXIS, beat * -0.3 - 0.08).multiply(WAVE_HAND);
          speed = 11;
        } else if (to) {
          wanted = aimAt(to, i);
          if (to.pole) pole.copy(to.pole);
          else pole.set(side * 0.75, -0.35, -0.7);
          speed = to.speed ?? 6;
          if (import.meta.env?.DEV && goal.length() > REACH_WARN) console.warn(`Hand ${i} is asked to reach ${goal.length().toFixed(2)} m`);
        } else {
          const swinging = i || walk <= 0.35 ? walk : 1;
          goal.set(side * (i ? 0.05 : 0.045), (i ? -0.468 : -0.465) + Math.abs(Math.sin(step)) * 0.03 * swinging, Math.sin(step) * side * 0.2 * swinging + 0.05);
          if (i) pole.set(0.5, 0, -1);
          else pole.set(-0.75, -0.35, -0.7);
        }
        // An exact goal must not turn into NaN when no time passes.
        moveArm(i, snap ? 60 : dt, wanted, speed);
        figure.fingers[i].rotation.z = -side * (walk > 0.35 ? 0 : to?.grip ?? 0) * 1.5;
      });

      // Feet: planted when standing or sitting, on a flattened circle when walking.
      legs.forEach((leg, i) => {
        const side = i ? 1 : -1;
        const phase = step + (i ? Math.PI : 0);
        goal.set(
          side * lerp(lerp(0.115, 0.075, walk), 0.11, seat),
          ANKLE_HEIGHT + Math.max(0, Math.cos(phase)) * 0.095 * walk,
          lerp(Math.sin(phase) * stride * walk + (i ? 0.02 : -0.03) * settled, SEAT_FEET, seat),
        );
        root.localToWorld(goal);
        hips.worldToLocal(goal).sub(leg.root.position);
        pole.set(side * 0.16, 0, 1);
        const shin = leg.reach(goal, pole);
        spin.setFromAxisAngle(v.set(0, 1, 0), side * 0.3 * settled + side * 0.06);
        leg.end.quaternion.copy(shin).invert().multiply(unhip.copy(hips.quaternion).invert()).multiply(spin);
        leg.end.rotateX(Math.max(0, -Math.sin(phase)) * 0.45 * walk);
      });

      // The badge hangs from the lanyard and lags behind the body.
      swingSpeed += (-swing * 60 - swingSpeed * 2.6 + Math.cos(step) * 7 * walk) * dt;
      swing += swingSpeed * dt;
      badge.rotation.set(-chest.rotation.x - 0.03, 0, clamp(swing, -0.5, 0.5));
    },
  };
  return actor;
}
