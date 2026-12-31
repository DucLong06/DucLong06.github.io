/**
 * stations/research — matrices of number cubes multiply, the same 48 cubes become
 * the loss curve a ball rolls down, then a deep network that beats. Long works it
 * from his desk.
 */
import { BoxGeometry, Color, Group, Mesh, MeshBasicMaterial, Plane, Vector3 } from 'three';
import { phase } from '../../motion';
import { bake, block, solid } from '../../shapes';
import { spots, placeOf } from '../../registry';
import type { CreateStation, Frame, Shot } from '../../types';
import { createTiles, newTile } from './cells';
import { createCurve } from './curve';
import { createDesk, SEAT } from './desk';
import { createFormations, type Beat } from './formations';
import { AT, CELL, CELLS, CENTRES, NET_POINTS, PITCH, SECONDS, STEP, STRIP, matrixAt } from './layout';
import { createMatrix, slowAt } from './matrix';
import { createNet } from './net';
import { chairBack, createOperator } from './operator';

const view = (at: number, x: number, y: number, width: number, height: number, yaw: number, pitch = 0.1): Shot => ({ at, view: { center: [x, y, 0], width, height, yaw, pitch } });
const WIDE: Shot[] = [
  view(0, -0.15, 1.5, 4.3, 3.6, -0.1), view(0.1, -0.05, 1.6, 4.2, 3.45, 0.08), view(0.38, -0.05, 1.6, 4.2, 3.45, 0.08),
  view(0.5, 0.05, 1.45, 4.3, 2.9, 0.02), view(0.66, 0.05, 1.45, 4.3, 2.9, 0.02), view(0.79, 0.15, 1.6, 4.2, 2.9, 0.3, 0.16),
  view(0.9, 0.25, 1.6, 4.1, 2.9, 0.62, 0.2), view(1, -0.1, 1.35, 4.4, 3.4, -0.1),
];
const PHONE: Shot[] = [
  view(0, -0.15, 1.5, 3.7, 3.7, -0.1), view(0.1, -0.03, 1.55, 3.85, 3.7, 0.08), view(0.38, -0.03, 1.55, 3.85, 3.7, 0.08),
  view(0.5, 0.2, 1.52, 4.2, 2.7, 0.02), view(0.66, 0.2, 1.52, 4.2, 2.7, 0.02), view(0.79, 0.25, 1.6, 4.2, 2.7, 0.35, 0.16),
  view(0.9, 0.25, 1.6, 4.2, 2.7, 0.62, 0.2), view(1, 0.05, 1.4, 4.2, 3.3, -0.1),
];

export const create: CreateStation = (kit) => {
  const { colors } = kit;
  const root = new Group();
  const matrix = createMatrix(colors);
  const cellAt = createFormations(colors, matrix);
  const cells = createTiles(colors, CELLS);
  const chips = createTiles(colors, 16);
  const curve = createCurve(colors);
  const net = createNet(colors);
  const desk = createDesk(kit);
  const operate = createOperator(spots(placeOf('research'), kit.compact).enter);
  root.add(desk.rig, curve.group, net.edges, ...cells.meshes, ...chips.meshes);

  // Brackets, the "x" and "=" between the matrices, and the signs of the sum in the strip.
  const ink = solid(colors.shell, 0.35, 0.3);
  const sign = (parent: Group, x: number, y: number, z: number, angle: number, length: number, thick = 0.028) => {
    block(parent, ink, [length, thick, thick], [x, y, z], thick * 0.3).rotation.z = angle;
  };
  const marks = new Group();
  const half = PITCH * 2 + 0.02;
  for (const centre of CENTRES) for (const side of [-1, 1]) {
    const edge = new Group();
    sign(edge, side * half, 0, 0, Math.PI / 2, half * 2);
    for (const end of [-1, 1]) sign(edge, side * (half - 0.04), end * half, 0, 0, 0.11);
    edge.position.copy(centre);
    bake(edge);
    marks.add(edge);
  }
  for (const angle of [Math.PI / 4, -Math.PI / 4]) sign(marks, CENTRES[0].x, CENTRES[1].y, 0, angle, 0.3, 0.05);
  for (const y of [-0.05, 0.05]) sign(marks, (CENTRES[0].x + CENTRES[2].x) / 2, CENTRES[0].y + y, 0, 0, 0.09);
  bake(marks, false);
  const times = new Group();
  const plus = new Group();
  for (let k = 0; k < 4; k++) for (const angle of [Math.PI / 4, -Math.PI / 4]) sign(times, STRIP.x + (k - 1.5) * STRIP.step, STRIP.y, STRIP.z, angle, 0.065, 0.016);
  for (let k = 0; k < 3; k++) for (const angle of [0, Math.PI / 2]) sign(plus, STRIP.x + (k - 1) * STRIP.step, STRIP.y, STRIP.z, angle, 0.1, 0.024);
  bake(times);
  bake(plus);
  root.add(marks, times, plus);
  for (const [x, radius] of [[CENTRES[0].x, 0.7], [CENTRES[2].x, 0.7]] as const) {
    const shadow = kit.blob(radius);
    shadow.position.set(x, 0.006, 0);
    root.add(shadow);
  }

  // "Train again" sits on the keyboard.
  const keys = new Mesh(new BoxGeometry(0.5, 0.2, 0.3), new MeshBasicMaterial());
  keys.position.set(0, 0.75, 0.45);
  keys.visible = false;
  desk.rig.add(keys);

  const tile = newTile();
  const beat: Beat = { age: 0, strength: 0, swell: 0 };
  const face = new Plane(new Vector3(0, 0, 1), 0);
  const hit = new Vector3();
  const spot = new Vector3();
  let pressed = -10;
  const lamp = { at: new Vector3(SEAT.x + 0.45, 1.15, SEAT.z + 0.55), color: new Color(colors.cobalt), intensity: 2, distance: 3 };

  return {
    root,
    seconds: SECONDS,
    still: 0.179,
    shots: kit.compact ? PHONE : WIDE,
    hotspots: [{ id: 'train', object: keys }],
    lamp,

    direct(frame: Frame, out) {
      operate(frame, out, curve.at);
    },

    update({ t, time, ray }: Frame) {
      // What the pointer is on: a result cell (matrices) or a neuron (network).
      let picked = -1;
      let neuron = -1;
      if (ray && t < AT.toLoss && ray.intersectPlane(face, hit)) {
        for (let n = 0; n < 16; n++) {
          matrixAt(2, n >> 2, n & 3, spot);
          if (Math.max(Math.abs(hit.x - spot.x), Math.abs(hit.y - spot.y)) < CELL / 2) picked = n;
        }
      } else if (ray && t > AT.beat) neuron = NET_POINTS.findIndex((at) => ray.distanceSqToPoint(at) < 0.01);

      const kick = time - pressed < 2.5 ? time - pressed : -1;
      // The double pulse: every 1.1 s once the network stands, or at once when asked to train again.
      const age = kick >= 0 && t >= AT.toNet ? kick % 1.1 : (time + 0.55) % 1.1;
      beat.age = age;
      beat.strength = t >= AT.beat || (kick >= 0 && t >= AT.toNet) ? 1 : 0;
      beat.swell = beat.strength * Math.exp(-(((age - 0.12) / 0.1) ** 2));

      matrix.prepare(t, picked);
      for (let n = 0; n < CELLS; n++) {
        const cube = cellAt(n, t, picked, beat, neuron, tile);
        // "Train again" during the maths: a wave runs through the result once more.
        if (kick >= 0 && t < AT.toLoss && n >= 32) {
          const k = phase(kick, 0.1 * ((n & 3) + ((n >> 2) & 3)), 0.1 * ((n & 3) + ((n >> 2) & 3)) + 0.6);
          cube.spinX += k * Math.PI * 2;
          cube.at.z += 0.15 * Math.sin(k * Math.PI);
        }
        cells.set(n, cube);
      }
      cells.commit();
      matrix.chips(chips, t, picked);
      curve.update(t, kick);
      net.update(t, beat, neuron);
      desk.roll(chairBack(t));

      const shown = 1 - phase(t, AT.toLoss, AT.toLoss + 0.5);
      marks.visible = shown > 0.01;
      // The signs sink back before the cubes fly through them.
      marks.position.z = -0.4 * (1 - shown);
      marks.scale.setScalar(0.8 + 0.2 * shown);
      marks.position.y = 1.7 * 0.2 * (1 - shown);
      const slow = picked >= 0 ? null : slowAt(t);
      times.visible = !!slow && slow.s > STEP.pair - 0.1 && slow.s < STEP.merge - 0.1;
      plus.visible = picked >= 0 || (!!slow && slow.s > STEP.pair - 0.1 && slow.s < STEP.gather + 0.1);

      lamp.intensity = 1.6 + 2.5 * beat.swell;
    },

    press(id, { time }) {
      if (id === 'train') pressed = time;
    },
  };
};
