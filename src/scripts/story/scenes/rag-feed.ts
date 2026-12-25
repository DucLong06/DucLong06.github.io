/** rag-feed.ts — paper going in: the stack on his hand, the sheets he feeds, the tube and the points they become. */
import { CylinderGeometry, DoubleSide, Group, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, TorusGeometry, Vector3, type Scene } from 'three';
import type { Actor, HandGoal } from '../../stage/actor';
import { handRotation } from '../../stage/poses';
import { drawn, glass, glow } from '../kit';
import type { Colors } from '../types';
import { FED, type createCube } from './rag-cube';

const { clamp, lerp } = MathUtils;
const SHEETS = [0.6, 1.4, 2.2, 7.4];
const PER_SHEET = FED / SHEETS.length;
const TO_TUBE = 0.35;
const SLIDE = 0.25;
const FLY = 0.6;

/** A point on the curve from `a` to `c` pulled towards `b`. */
export const curve = (into: Vector3, a: Vector3, b: Vector3, c: Vector3, k: number): Vector3 =>
  into.copy(a).multiplyScalar((1 - k) ** 2).addScaledVector(b, 2 * k * (1 - k)).addScaledVector(c, k * k);

/** `from`/`to`: the tube's ends in x. `atTube`: the wrist that holds a sheet to the funnel. */
export function createFeed(scene: Scene, colors: Colors, cube: ReturnType<typeof createCube>, man: Actor, from: number, to: number, atTube: Vector3) {
  const [y, z] = [atTube.y, atTube.z - 0.09];
  const funnel = 0.09;
  const tube = new Group();
  const skin = glass(colors.accent, 0.22);
  const barrel = new Mesh(new CylinderGeometry(0.09, 0.09, to - from, 24, 1, true), skin);
  barrel.position.x = (from + to) / 2;
  const flare = new Mesh(new CylinderGeometry(0.13, 0.09, funnel, 24, 1, true), skin);
  flare.position.x = to + funnel / 2;
  barrel.rotation.z = flare.rotation.z = -Math.PI / 2;
  tube.add(barrel, flare);
  for (const [x, radius] of [[from, 0.09], [to, 0.09], [to + funnel, 0.13]]) {
    const rim = new Mesh(new TorusGeometry(radius, 0.008, 8, 32), glow(colors.accent));
    rim.rotation.y = Math.PI / 2;
    rim.position.x = x;
    tube.add(rim);
  }
  tube.position.set(0, y, z);
  scene.add(tube);

  const paper = new MeshBasicMaterial({
    side: DoubleSide,
    map: drawn(150, 200, (c) => {
      c.fillStyle = '#F3F3F0';
      c.fillRect(0, 0, 150, 200);
      c.fillStyle = '#8A8E98';
      [110, 90, 104, 70].forEach((width, i) => c.fillRect(20, 34 + i * 40, width, 14));
    }),
  });
  const page = new PlaneGeometry(0.15, 0.2);
  const sheet = new Mesh(page, paper);
  const stack = new Group();
  for (let i = 0; i < 5; i++) {
    const layer = new Mesh(page, paper);
    layer.position.set(i * 0.008, i * 0.004, i * 0.012);
    layer.rotation.z = (i % 2 ? 1 : -1) * 0.04 * i;
    stack.add(layer);
  }
  scene.add(sheet, stack);

  const chest = (at: [number, number, number], palm: Vector3, fingers: Vector3): HandGoal =>
    ({ at: new Vector3(...at), space: 'chest', turn: handRotation(-1, palm, fingers), speed: 12 });
  const feeding: HandGoal = { at: atTube, turn: handRotation(-1, new Vector3(0, -1, 0), new Vector3(-0.86, 0, -0.51)), speed: 12 };
  const taking = chest([-0.02, 0.2, 0.3], new Vector3(0, -1, 0), new Vector3(0.5, 0, 0.87));

  // By his side, palm to the thigh: quicker and tidier than letting the arm fall from the funnel.
  const resting: HandGoal = { at: new Vector3(-0.215, -0.065, 0.05), space: 'chest', turn: handRotation(-1, new Vector3(1, 0, 0), new Vector3(0, -1, 0)), speed: 12 };
  const mouth = new Vector3((from + to) / 2, y, z);
  const inside = new Vector3();
  const over = new Vector3();
  const moving = new Vector3();
  const hand = new Vector3();

  return {
    /** Turns sheets into points. The slots waiting to be filled move on every loop, and the oldest make room. */
    points(t: number, loop: number, poked: boolean, fade: number, dt: number) {
      const head = (loop * FED) % cube.total;
      cube.group.updateMatrixWorld();
      cube.group.worldToLocal(inside.copy(mouth));
      for (let slot = 0; slot < cube.total; slot++) {
        const order = (slot - head + cube.total) % cube.total;
        if (order >= FED) {
          cube.set(slot, null, order < FED * 2 && !poked ? fade : 1, dt);
          continue;
        }
        const start = SHEETS[Math.floor(order / PER_SHEET)] + TO_TUBE + SLIDE;
        const k = poked ? -1 : (t - start - (order % PER_SHEET) * 0.04) / FLY;
        if (k > 0 && k < 1) {
          cube.group.worldToLocal(over.set(from, y, z));
          cube.set(slot, curve(moving, inside, over, cube.home(slot), k * k * (3 - 2 * k)), 1, dt);
        } else cube.set(slot, null, k >= 1 ? 1 : 0, dt);
      }
    },
    /** Where his free hand wants to be: taking a sheet, at the funnel, or by his side. */
    reach(t: number, poked: boolean): HandGoal {
      for (const s of poked ? [] : SHEETS) {
        if (t >= s - 0.4 && t < s - 0.1) return taking;
        if (t >= s - 0.1 && t < s + TO_TUBE + 0.15) return feeding;
      }
      return resting;
    },
    /** Puts the paper where the hands are. Call after the actor has moved. */
    paper(t: number, poked: boolean) {
      man.figure.arms[1].end.getWorldPosition(stack.position);
      stack.position.x -= 0.07;
      stack.position.y += 0.05;
      stack.position.z += 0.05;
      stack.rotation.set(-0.9, man.figure.root.rotation.y, 0);
      sheet.visible = false;
      if (poked) return;
      for (const s of SHEETS) {
        const slide = (t - s - TO_TUBE) / SLIDE;
        if (t < s - 0.15 || slide >= 1) continue;
        sheet.visible = true;
        sheet.scale.setScalar(slide > 0 ? 1 - slide * 0.6 : 1);
        if (slide > 0) sheet.position.set(lerp(to + 0.05, mouth.x, slide), y, z);
        else {
          man.figure.arms[0].end.getWorldPosition(hand);
          hand.x -= 0.12;
          sheet.position.copy(hand).lerp(over.set(to + 0.05, y, z), clamp((t - s) / TO_TUBE, 0, 1) ** 2);
        }
      }
    },
  };
}
