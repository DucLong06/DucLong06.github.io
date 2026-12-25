/** research.ts — the main piece: matrices make numbers, training lowers the loss, the same 48 pieces become a living network. */
import { Plane, Scene, Vector3, type Ray } from 'three';
import { addLighting } from '../../stage/lighting';
import type { CreateScene, Input } from '../types';
import { createBoard } from './research-board';
import { createTiles, newTile } from './research-cells';
import { createFlight, heartAt, newHeart } from './research-flight';
import { AT, CELLS, LOOP, createLayout, clamp01 } from './research-layout';
import { createMatrix, type MatrixFrame } from './research-matrix';
import { createNet } from './research-net';
import { createOperator } from './research-operator';

const READING = 4;  // seconds the clock waits while the pointer rests on a result
const HOME = 1.2;   // a poke flies everything back this long before the loop restarts

export const create: CreateScene = ({ colors, compact, random }) => {
  const scene = new Scene();
  const layout = createLayout(compact, random);
  const lights = addLighting(scene, colors, compact ? 1.8 : 3);
  lights.glow.position.set(layout.rig.x + 0.5, 1.4, 0.9);   // cobalt spill on him, too short to mark the glass
  lights.glow.distance = 1.2;
  lights.pool.position.set(layout.rig.x, 0, layout.rig.z);

  const matrix = createMatrix(layout, colors);
  const flight = createFlight(layout, colors, matrix);
  const cells = createTiles(colors, CELLS);
  const chips = createTiles(colors, 16);
  const net = createNet(layout, colors, cells.light);
  const board = createBoard(layout, colors);
  const operator = createOperator(layout, colors, random);
  scene.add(board.group, net.group, ...cells.meshes, ...chips.meshes, operator.rig, operator.root);

  const frame: MatrixFrame = { t: 0, run: 0, hover: -1 };
  const tile = newTile();
  const heart = newHeart();
  const face = new Plane(new Vector3(0, 0, 1), 0);
  const hit = new Vector3();
  const spot = new Vector3();
  let clock = 0;          // negative while a poke flies the cells home
  let poked = false;      // this loop multiplies B x A
  let hoverNeuron = -1;
  let read = 0;           // how long the pointer has been on a result
  let caught = 0;         // the second a poke interrupted

  const inMatrices = () => clock >= 0 && clock < AT.toLoss;

  /** What the pointer is on: a result cell (matrices) or a neuron (network). */
  const point = (ray: Ray | null) => {
    frame.hover = hoverNeuron = -1;
    if (!ray) return;
    if (inMatrices()) {
      if (!ray.intersectPlane(face, hit)) return;
      for (let n = 0; n < 16; n++) {
        layout.matrixAt(2, n >> 2, n & 3, spot);
        if (Math.max(Math.abs(hit.x - spot.x), Math.abs(hit.y - spot.y)) < layout.matrix.p / 2) frame.hover = n;
      }
    } else if (clock >= AT.beat && clock < AT.toMatrix) {
      hoverNeuron = layout.netPoints.findIndex((at) => ray.distanceSqToPoint(at) < (layout.net.dy / 2) ** 2);
    }
  };

  const draw = () => {
    const home = clamp01((clock + HOME) / HOME);
    frame.t = Math.max(0, clock);
    frame.run = Number(poked && clock < AT.toMatrix);
    matrix.prepare(frame);
    for (let n = 0; n < CELLS; n++) {
      cells.set(n, clock < 0 ? flight.home(n, clock + HOME, frame.run, tile) : flight.cell(n, frame, hoverNeuron, tile));
    }
    cells.commit();
    matrix.chips(chips, clock < 0 ? { ...frame, t: -1 } : frame);
    board.update(clock, home, frame.hover >= 0);
  };

  draw();
  return {
    scene, still: 7.35,
    view: compact
      ? { center: [0, 1.27, 0], width: 2.66, height: 3.45, yaw: 0.08, pitch: 0.08 }
      : { center: [0.25, 1.16, 0], width: 6.4, height: 3.15, yaw: 0.14, pitch: 0.08 },
    update(dt, { ray, pointer }: Input) {
      point(ray);
      read = frame.hover < 0 ? 0 : read + dt;
      if (read > READING) frame.hover = -1;
      if (frame.hover < 0) clock += dt;
      if (clock >= LOOP) { clock -= LOOP; poked = false; }
      draw();
      heartAt(clock, heart);
      // What the poke caught on screen fades out quickly instead of blinking off.
      if (clock >= 0) net.update(clock, 1, heart, hoverNeuron);
      else net.update(caught, 1 - clamp01((clock + HOME) / 0.3), heart, -1);
      const hovered = frame.hover < 0 ? null : layout.matrixAt(2, frame.hover >> 2, frame.hover & 3, spot);
      operator.update(dt, clock, pointer, hovered);
    },
    poke() {
      if (clock < 0) return;              // already on its way
      for (let n = 0; n < CELLS; n++) flight.remember(n, flight.cell(n, frame, -1, tile));
      caught = clock;
      poked = !(poked && clock < AT.toMatrix);
      clock = -HOME;
    },
  };
};
