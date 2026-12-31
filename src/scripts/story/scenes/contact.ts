/**
 * contact.ts — the operator points at a big envelope, taps it, then waves at the
 * visitor. A 9 s loop; the envelope is the page's mailto link.
 */
import { Box3, BoxGeometry, Group, MathUtils, Mesh, MeshStandardMaterial, Scene, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createActor, type HandGoal } from '../../stage/actor';
import { addMesh } from '../../stage/add-mesh';
import { createFigure } from '../../stage/figure';
import { addLighting } from '../../stage/lighting';
import { handRotation } from '../../stage/poses';
import { glow, outline, pop, ramp } from '../kit';
import type { CreateScene } from '../types';

const LOOP = 9;
const TAP = 2.2;          // the hand leaves for the envelope
const PRESSED = 2.35;     // fingertips arrive
const RELEASE = 2.4;
const BACK = 2.9;
const WAVE = 3.3;
const WAVE_SECONDS = 2.4;
const REST = WAVE + WAVE_SECONDS;
const SINK = 0.05;
const BOARD = '#1E2F9E';  // cobalt in shade: the page's own tokens here are only white and cobalt
const AT = new Vector3(0.68, 1.32, 0);
const SIZE = new Vector3(1.15, 0.75, 0.12);
const VISITOR = new Vector3(0.4, 1.5, 5);

const hand = (x: number, y: number, z: number, lean: number, speed?: number): HandGoal => ({
  at: new Vector3(x, y, z),
  turn: handRotation(1, new Vector3(-lean, 0, -1), new Vector3(1, 0, -lean)),
  speed,
});

export const create: CreateScene = ({ colors, compact, random }) => {
  const scene = new Scene();
  const { glow: lamp, pool } = addLighting(scene, colors, 1.8);
  lamp.position.set(0.3, 1.4, 0.7);
  pool.position.x = 0.1;

  const set = new Group();
  const board = new MeshStandardMaterial({ color: BOARD, roughness: 0.7 });
  addMesh(set, new RoundedBoxGeometry(1.55, 1.3, 0.06, 3, 0.025), board, [0.68, 1.3, -0.1]);
  for (const x of [0.12, 1.24]) addMesh(set, new BoxGeometry(0.04, 0.66, 0.04), board, [x, 0.33, -0.1]);
  scene.add(set);

  const envelope = new Group();
  envelope.position.copy(AT);
  const paper = new MeshStandardMaterial({ color: '#FFFFFF', emissive: '#FFFFFF', emissiveIntensity: 0.35, roughness: 0.6 });
  addMesh(envelope, new RoundedBoxGeometry(SIZE.x, SIZE.y, SIZE.z, 4, 0.04), paper);
  const ink = glow(colors.bg);
  const tip = new Vector3(0, -0.06, SIZE.z / 2 + 0.004);
  for (const side of [-1, 1]) {
    const corner = new Vector3(side * (SIZE.x / 2 - 0.035), SIZE.y / 2 - 0.035, tip.z);
    const bar = new Mesh(new BoxGeometry(corner.distanceTo(tip), 0.03, 0.006), ink);
    bar.position.lerpVectors(corner, tip, 0.5);
    bar.rotation.z = Math.atan((corner.y - tip.y) / (corner.x - tip.x));
    envelope.add(bar);
  }
  scene.add(envelope);

  const rings = [0, 1, 2].map(() => {
    const ring = outline(SIZE.x, SIZE.y, glow('#FFFFFF', 0.7), 0.022, 0.05);
    ring.position.set(AT.x, AT.y, -0.04);
    ring.visible = false;
    scene.add(ring);
    return ring;
  });

  const actor = createActor(createFigure(), random);
  const { root } = actor.figure;
  root.position.set(-0.55, 0, 0);
  root.rotation.y = 0.32;
  scene.add(root);

  const point = hand(-0.09, 1.45, 0.21, 0.25);
  const tap = hand(0.05, 1.27, 0.15, 0.65, 16);
  const box = new Box3().setFromCenterAndSize(AT, SIZE);
  const look = new Vector3();
  let t = 0;
  let forward = 0;

  return {
    scene, still: 2.8, target: envelope,
    view: compact
      ? { center: [0.36, 0.98, 0], width: 2.55, height: 2.5, pitch: 0.06 }
      : { center: [0.3, 1, 0], width: 3.5, height: 2.3, pitch: 0.06 },
    update(dt, { ray, pointer }) {
      const before = t;
      t = (t + dt) % LOOP;
      if (before < WAVE && t >= WAVE) actor.wave(WAVE_SECONDS);
      const hover = !!ray && ray.intersectsBox(box);
      const tapping = t >= TAP && t < BACK;

      const press = t < RELEASE ? ramp(t, TAP, PRESSED) : 1 - pop((t - RELEASE) / 0.4);
      forward = MathUtils.damp(forward, hover ? 0.03 : 0, 10, dt);
      envelope.position.z = forward - SINK * press;
      envelope.scale.setScalar(1 + 0.01 * Math.sin((t / LOOP) * 5 * Math.PI * 2));
      rings.forEach((ring, i) => {
        const k = (t - RELEASE - i * 0.15) / 0.8;
        ring.visible = k > 0 && k < 1;
        if (!ring.visible) return;
        const out = 1 - (1 - k) ** 3;
        ring.scale.setScalar(1 + 0.3 * out);
        (ring.material as MeshStandardMaterial).opacity = 0.7 * (1 - out);
      });

      const atEnvelope = hover || t < 1.2 || (t >= TAP && t < RELEASE);
      const free = t >= REST;
      if (atEnvelope) look.copy(AT);
      else if (pointer) look.copy(pointer).setZ(pointer.z + 1);
      else look.copy(free ? AT : VISITOR);
      actor.update(dt, { look, hands: [null, tapping ? tap : point], mood: t >= 1.2 && !free ? 'glad' : 'calm' });
    },
    poke() {
      actor.wave(0); // a running wave would keep the hand from tapping
      t = TAP;
    },
  };
};
