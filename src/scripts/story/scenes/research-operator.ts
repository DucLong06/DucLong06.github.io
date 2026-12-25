/** research-operator.ts — the operator at his desk: what he looks at, types, points at and feels, second by second. */
import { BoxGeometry, CylinderGeometry, Group, MeshStandardMaterial, Quaternion, Vector3, type Material } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createActor, type Cue, type HandGoal } from '../../stage/actor';
import { addMesh } from '../../stage/add-mesh';
import { createFigure } from '../../stage/figure';
import { handRotation } from '../../stage/poses';
import type { Colors } from '../types';
import { AT, SLOW, WAVE, bump, type Layout } from './research-layout';
import { markerAt } from './research-flight';
import { slowAt } from './research-matrix';

function furniture(colors: Colors): Group {
  const rig = new Group();
  const paint = (color: string, roughness = 0.6): Material => new MeshStandardMaterial({ color, roughness, metalness: 0.15 });
  const wood = paint('#4A4E59', 0.45);
  const metal = paint('#70757F', 0.35);
  const seat = paint('#2C2F37', 0.8);
  const box = (w: number, h: number, d: number, material: Material, x: number, y: number, z: number) =>
    addMesh(rig, new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.3), material, [x, y, z]);
  box(1, 0.03, 0.5, wood, 0, 0.705, 0.56);
  for (const x of [-0.47, 0.47]) for (const z of [0.34, 0.78]) addMesh(rig, new BoxGeometry(0.03, 0.69, 0.03), metal, [x, 0.345, z]);
  box(0.42, 0.02, 0.14, seat, 0, 0.731, 0.42);
  box(0.36, 0.008, 0.025, new MeshStandardMaterial({ color: colors.cobalt, emissive: colors.cobalt, emissiveIntensity: 0.9 }), 0, 0.743, 0.43);
  box(0.44, 0.06, 0.42, seat, 0, 0.44, -0.02);
  box(0.4, 0.36, 0.04, seat, 0, 0.8, -0.27);
  box(0.05, 0.3, 0.02, metal, 0, 0.55, -0.245);
  addMesh(rig, new CylinderGeometry(0.03, 0.03, 0.38, 14), metal, [0, 0.23, 0]);
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    addMesh(rig, new BoxGeometry(0.035, 0.03, 0.24), metal, [Math.sin(angle) * 0.12, 0.04, Math.cos(angle) * 0.12], [1, 1, 1], [0, angle, 0]);
  }
  return rig;
}

export function createOperator(layout: Layout, colors: Colors, random: () => number) {
  const actor = createActor(createFigure(), random);
  const { x, z, heading } = layout.rig;
  const rig = furniture(colors);
  rig.position.set(x, 0, z);
  rig.rotation.y = heading;
  const { root, arms } = actor.figure;
  root.position.copy(rig.position);
  root.rotation.y = heading;
  rig.updateMatrixWorld();

  const down = new Vector3(0, -1, 0);
  const keys = [-1, 1].map((side) => {
    const turn = new Quaternion().copy(rig.quaternion).multiply(handRotation(side, down, new Vector3(-side * 0.1, 0, 1)));
    const home = rig.localToWorld(new Vector3(side * 0.1, 0.8, 0.31));
    return { at: home.clone(), turn, speed: 16, home };
  });
  const point: HandGoal = { at: new Vector3(), turn: new Quaternion() };
  const open: HandGoal = { at: new Vector3(...(layout.open as [number, number, number])), turn: handRotation(1, new Vector3(0, 1, 0), new Vector3(0.95, 0, 0.31)) };
  // A small raised fist beside the shoulder, pumped twice, when the loss has converged.
  const fist: HandGoal = { at: new Vector3(), turn: new Quaternion(), speed: 12 };
  fist.turn!.copy(rig.quaternion).multiply(handRotation(1, new Vector3(-1, 0, 0.3), new Vector3(0, 1, 0.15)));
  const goals: [HandGoal, HandGoal] = [keys[0], keys[1]];

  const look = new Vector3();
  const us = new Vector3(0.6, 1.4, 6);
  const spot = new Vector3();
  const shoulder = new Vector3();
  const way = new Vector3();
  const palm = new Vector3();
  const cue: Cue & { hands: [HandGoal, HandGoal] } = { look, hands: goals, seat: 1, heading };
  let before = 0;

  const board = (at: Vector3) => { look.copy(at); look.z += 1.4; };
  const cellAt = (m: number, row: number, col: number) => board(layout.matrixAt(m, row, col, spot));

  const pointAt = (target: Vector3) => {
    arms[1].root.getWorldPosition(shoulder);
    way.subVectors(target, shoulder).normalize();
    point.at.copy(shoulder).addScaledVector(way, 0.42);
    point.turn!.copy(handRotation(1, palm.set(way.y, -way.x, 0), way));
    goals[1] = point;
  };

  const type = (t: number, rate: number, on: boolean) => keys.forEach(({ at, home }, i) => {
    at.copy(home);
    if (on) at.y += 0.012 * Math.max(0, Math.sin(rate * t + (i ? 1.6 : -1.6)));
  });

  /** Decides `look` and the hands; returns true where he keeps his eyes on the board whatever the pointer does. */
  const act = (t: number): boolean => {
    const resting = t % 2.3 > 1.9;
    goals[1] = keys[1];
    cue.lean = 0;
    cue.mood = 'calm';
    cue.heading = heading;
    const slow = slowAt(t);
    if (t < 0) {                                             // poked: pleased, then back to work
      board(layout.netCentre);
      cue.mood = t < -0.2 ? 'glad' : 'calm';
      type(t, 20, t > -0.2);
      return false;
    }
    if (t < WAVE.from) {
      type(t, 20, !resting && t < SLOW[2]);
      if (!slow) { cellAt(2, 0, t < 1 ? 0 : 2); return t > SLOW[2]; }
      if (slow.col === 2) { cellAt(2, 0, 2); pointAt(layout.matrixAt(2, 0, 2, spot)); }
      else if (slow.s < 0.3) cellAt(0, 0, 1);
      else if (slow.s < 0.6) cellAt(1, 1, slow.col);
      else if (slow.s < 2.1) board(spot.set(layout.matrix.cx, layout.strip.y, 0));
      else cellAt(2, 0, slow.col);
      return true;
    }
    if (t < AT.sweep) {
      type(t, 30, !resting);
      const d = Math.min(6, 1 + (t - WAVE.from) / WAVE.gap);
      cellAt(2, d / 2, d / 2);
      return true;
    }
    type(t, 20, (t >= AT.links && t < AT.links + 0.6) || t >= AT.toMatrix);
    if (t < AT.toLoss) { cellAt(2, 1.5, 1.5); cue.mood = 'glad'; return false; }
    if (t < AT.marker) { board(layout.netCentre); return true; }
    if (t < AT.converged + 0.1) {
      cue.lean = 0.16;
      board(layout.lossPoints[Math.round(markerAt(t))]);
      cue.mood = t < AT.marker + 1 ? 'alert' : 'calm';
      return true;
    }
    if (t < AT.toNet) {                                       // converged: leans back, fist up, smiles at us
      cue.lean = -0.22;
      cue.mood = 'glad';
      cue.heading = heading - 0.3;
      arms[1].root.getWorldPosition(fist.at);
      fist.at.x += 0.3;
      fist.at.y += 0.1 + 0.07 * (bump((t - AT.converged - 0.25) / 0.4) + bump((t - AT.converged - 0.7) / 0.4));
      fist.at.z += 0.16;
      goals[1] = fist;
      look.copy(us);
      return true;
    }
    if (t < AT.toMatrix) {
      board(layout.netCentre);
      if (t >= AT.edges && t < AT.edges + 3.2) { goals[1] = open; cue.mood = 'glad'; }
      if (t >= AT.beat + 2.1 && t < AT.beat + 4.1) { look.copy(us); cue.mood = 'glad'; }
      return t < AT.edges;
    }
    cellAt(0, 1.5, 1.5);
    return false;
  };

  return {
    rig,
    root,
    /** `hovered` is the result cell under the pointer: he looks and points there. */
    update(dt: number, t: number, pointer: Vector3 | null, hovered: Vector3 | null): void {
      const focused = act(t);
      if (hovered) { board(hovered); pointAt(hovered); }
      else if (pointer && !focused) { look.copy(pointer); look.z += 1; }
      if (before < AT.converged + 0.1 && t >= AT.converged + 0.1) actor.nod();
      before = t;
      actor.update(dt, cue);
    },
  };
}
export type Operator = ReturnType<typeof createOperator>;
