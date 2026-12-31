/**
 * walker.ts — Long in the world: turns a station's Direction into the actor's
 * cue, and walks him between stations.
 */
import { Group, Mesh, Quaternion, Vector3, type CatmullRomCurve3, type Object3D } from 'three';
import { createActor, type Cue, type HandGoal } from '../stage/actor';
import { createFigure } from '../stage/figure';
import { clamp01, follow, phase, reach, turnTo, type Follow } from './motion';
import { PLACES, type Place } from './registry';
import { bake } from './shapes';
import type { Direction, Frame, Station } from './types';

const UP = new Vector3(0, 1, 0);
const PACE = 0.32;   // metres per radian of the gait

export function createDirection(): Direction {
  return { at: new Vector3(), heading: 0, walk: 0, gone: 0, look: new Vector3(), hands: [null, null], seat: 0, crouch: 0, lean: 0, mood: 'calm', wave: false, nod: false };
}

/** Back to the defaults, before a station is asked again. */
export function resetDirection(out: Direction): Direction {
  out.at.set(0, 0, 0);
  out.look.set(0, 1.4, 5);
  out.heading = out.walk = out.gone = out.seat = out.crouch = out.lean = 0;
  out.hands[0] = out.hands[1] = null;
  out.mood = 'calm';
  out.wave = out.nod = false;
  return out;
}

export function createWalker(blob: Mesh, random: () => number) {
  const figure = createFigure({ hair: '#3D3140', trousers: '#4A5584' });
  const groups: Group[] = [];
  figure.root.traverse((part: Object3D) => { if ((part as Group).isGroup) groups.push(part as Group); });
  groups.forEach((group) => bake(group, false));
  const actor = createActor(figure, random);
  const root = new Group();
  root.add(figure.root, blob);

  const goals: HandGoal[] = [0, 1].map(() => ({ at: new Vector3(), turn: new Quaternion(), pole: new Vector3() }));
  const hands: [HandGoal | null, HandGoal | null] = [null, null];
  const cue: Cue = { look: new Vector3(), hands, firm: true };
  const placed = new Quaternion();
  let nodded = false;
  let here: Place | null = null;
  /** From the space of the direction being posed to the world. */
  const toWorld = (from: Vector3, out: Vector3) => {
    out.copy(from);
    if (here) { out.applyAxisAngle(UP, here.heading); out.x += here.x; out.z += here.z; }
    return out;
  };

  return {
    object: root,
    actor,
    /** `place` is null when the direction is already in the world. `snap` poses without easing. */
    pose(place: Place | null, direction: Direction, dt: number, snap: boolean) {
      const turn = place?.heading ?? 0;
      here = place;
      toWorld(direction.at, figure.root.position).y = 0;
      blob.position.set(figure.root.position.x, 0.006, figure.root.position.z);
      toWorld(direction.look, cue.look);
      placed.setFromAxisAngle(UP, turn);
      for (let i = 0; i < 2; i++) {
        const from = direction.hands[i];
        hands[i] = null;
        if (!from) continue;
        const goal = goals[i];
        const chest = from.space === 'chest';
        goal.space = from.space;
        if (chest) goal.at.copy(from.at);
        else toWorld(from.at, goal.at);
        goal.turn = from.turn ? (goal.turn ?? new Quaternion()).copy(from.turn) : undefined;
        if (goal.turn && !chest) goal.turn.premultiply(placed);
        goal.pole = from.pole;
        goal.speed = from.speed;
        goal.grip = from.grip;
        hands[i] = goal;
      }
      cue.heading = turn + direction.heading;
      cue.walk = direction.walk;
      cue.step = direction.gone / PACE;
      cue.stride = 0.25 + 0.08 * direction.walk;
      cue.seat = direction.seat;
      cue.crouch = direction.crouch;
      cue.lean = direction.lean;
      cue.mood = direction.mood;
      cue.wave = direction.wave;
      if (direction.nod && !nodded && !snap) actor.nod();
      nodded = direction.nod;
      if (snap) actor.settle(cue);
      else actor.update(dt, cue);
      root.updateMatrixWorld(true);
    },
  };
}
export type Walker = ReturnType<typeof createWalker>;

/** The walk between two stations, in the world. */
export function createLeg() {
  const tangent = new Vector3();
  const ahead = new Vector3();
  const scratch = createDirection();
  const stride: Follow = { x: 0, v: 0 };
  let last = -1;       // metres along the leg, last frame
  let back = 0;        // metres walked backwards in a row
  let turned = false;  // facing back the way we came
  let leg = -1;

  /** Where he faces in the world at one end of a station's story. */
  const facing = (i: number, p: number, station: Station | null, frame: Frame): number => {
    if (!station) return PLACES[i].heading;
    const { p: was, t } = frame;
    frame.p = p;
    frame.t = p * station.seconds;
    station.direct(frame, resetDirection(scratch));
    frame.p = was;
    frame.t = t;
    return PLACES[i].heading + scratch.heading;
  };

  return {
    rest() { last = -1; back = 0; turned = false; stride.x = stride.v = 0; },
    walk(out: Direction, curve: CatmullRomCurve3, i: number, q: number, from: Station | null, to: Station | null, frame: Frame, frozen: boolean) {
      const s = q * q * (3 - 2 * q);
      const length = curve.getLength();
      const metres = length * s;
      const moved = leg === i && last >= 0 ? metres - last : 0;
      leg = i;
      last = metres;
      if (moved > 0 || frozen) { back = 0; turned = false; }
      else if ((back -= moved) > 0.2) turned = true;

      curve.getPointAt(s, out.at);
      // getTangentAt would allocate two points a frame.
      curve.getPointAt(Math.min(1, s + 0.005), tangent).sub(curve.getPointAt(Math.max(0, s - 0.005), ahead));
      const travel = Math.atan2(tangent.x, tangent.z) + (turned ? Math.PI : 0);
      const exit = facing(i, 1, from, frame);
      const enter = facing(i + 1, 0, to, frame);
      out.heading = turnTo(turnTo(exit, travel, reach(q / 0.12)), enter, reach((q - 0.88) / 0.12));

      // Stills show him mid-stride; a visitor who stops scrolling sees him stand.
      const edges = phase(q, 0, 0.08) * (1 - phase(q, 0.92, 1));
      if (frozen) out.walk = edges;
      else if (frame.dt > 0) out.walk = edges * clamp01(follow(stride, clamp01(Math.abs(moved) / frame.dt / 0.6), 12, frame.dt));
      out.gone = metres;
      curve.getPointAt(Math.min(1, Math.max(0, s + (turned ? -0.2 : 0.2))), ahead);
      out.look.set(ahead.x, 1.35, ahead.z + 0.8);
    },
  };
}
