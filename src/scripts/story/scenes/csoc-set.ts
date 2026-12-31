/** csoc-set.ts — what stands still: belts, guardrail panes, the two DGX Sparks, and the scan sheet. */
import { BoxGeometry, Color, Group, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, RingGeometry, type Scene } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { addMesh } from '../../stage/add-mesh';
import { glass, glow } from '../kit';
import type { Colors } from '../types';
import { BELT_TOP, BELT_Z, SPARK_Z, type Layout } from './csoc-layout';

const PANE = { depth: 0.28, height: 0.48, frame: 0.016, turn: 0.55 };  // turned so the face that is hit shows
const FLASH = 0.4;
/** The sheet runs from the wrist, behind the belts, down to their front edge. */
const SHEET = { width: 0.5, back: { y: 1.02, z: -0.42 }, front: { y: 0.64, z: 1.25 } };

function createBelts(scene: Scene, colors: Colors, { from, to }: Layout) {
  const belts = new Group();
  const body = new MeshStandardMaterial({ color: colors.raised, roughness: 0.6 });
  const edge = glow(colors.lineStrong);
  const [length, x] = [to - from, (to + from) / 2];
  for (const z of BELT_Z) {
    addMesh(belts, new BoxGeometry(length, 0.03, 0.22), body, [x, BELT_TOP - 0.015, z]);
    for (const side of [-1, 1]) addMesh(belts, new BoxGeometry(length, 0.008, 0.008), edge, [x, BELT_TOP, z + side * 0.11]).castShadow = false;
  }
  scene.add(belts);
}

function createPane(scene: Scene, colors: Colors, x: number, z: number) {
  const { depth, height, frame } = PANE;
  const group = new Group();
  group.position.set(x, BELT_TOP + height / 2, z);
  group.rotation.y = PANE.turn;
  const cobalt = new Color(colors.cobalt);
  const stop = new Color(colors.stop);
  const fill = glass(colors.cobalt, 0.34);
  fill.emissive.copy(cobalt);
  const edge = new MeshBasicMaterial({ color: colors.cobalt });
  const face = new Mesh(new PlaneGeometry(depth, height), fill);
  face.rotation.y = -Math.PI / 2;
  face.renderOrder = 3;
  group.add(face);
  for (const side of [-1, 1]) {
    addMesh(group, new BoxGeometry(frame, height, frame), edge, [0, 0, side * depth / 2]);
    addMesh(group, new BoxGeometry(frame, frame, depth), edge, [0, side * height / 2, 0]);
  }
  const ripple = new Mesh(new RingGeometry(0.085, 0.115, 32), glow(colors.stop, 0.9));
  ripple.rotation.y = -Math.PI / 2;
  ripple.position.set(-0.02, 0.05 - height / 2, 0);
  ripple.visible = false;
  group.add(ripple);
  scene.add(group);
  let since = FLASH * 2;
  return {
    hit() { since = 0; },
    update(dt: number) {
      since += dt;
      const heat = Math.max(0, 1 - since / FLASH);
      edge.color.lerpColors(cobalt, stop, heat);
      fill.color.lerpColors(cobalt, stop, heat);
      fill.emissive.copy(fill.color);
      fill.emissiveIntensity = 0.25 + heat * 0.8;
      fill.opacity = 0.34 + heat * 0.34;
      ripple.visible = since < FLASH;
      ripple.scale.setScalar(0.3 + (since / FLASH) * 0.95);
      ripple.material.opacity = heat;
    },
  };
}

function createSpark(scene: Scene, colors: Colors, x: number, z: number) {
  const group = new Group();
  group.position.set(x, 0, z);
  const shell = new MeshStandardMaterial({ color: '#4A4E58', roughness: 0.42, metalness: 0.55 });
  addMesh(group, new BoxGeometry(0.34, 0.32, 0.34), new MeshStandardMaterial({ color: colors.raised, roughness: 0.7 }), [0, 0.16, 0]);
  addMesh(group, new RoundedBoxGeometry(0.42, 0.2, 0.42, 4, 0.025), shell, [0, 0.42, 0]);
  const lamp = new MeshBasicMaterial();
  addMesh(group, new BoxGeometry(0.3, 0.025, 0.01), lamp, [0, 0.39, 0.214]);
  scene.add(group);
  const accent = new Color(colors.accent);
  let heat = 0;
  return {
    feed() { heat = 1; },
    update(dt: number) {
      heat = Math.max(0, heat - dt / FLASH);
      lamp.color.copy(accent).multiplyScalar(0.35 + heat);
    },
  };
}

function createSheet(scene: Scene, colors: Colors) {
  const { width, back, front } = SHEET;
  const [rise, run] = [back.y - front.y, front.z - back.z];
  const length = Math.hypot(rise, run);
  const group = new Group();
  group.position.set(0, (back.y + front.y) / 2, (back.z + front.z) / 2);
  group.rotation.x = Math.atan2(rise, run);
  const fill = glass(colors.cobalt, 0.22);
  fill.emissive.set(colors.cobalt);
  fill.emissiveIntensity = 0.5;
  const face = new Mesh(new PlaneGeometry(width, length), fill);
  face.rotation.x = -Math.PI / 2;
  face.renderOrder = 4;
  group.add(face);
  const bright = glow(colors.accent, 0.99);
  const rail = glow(colors.cobalt, 0.99);
  addMesh(group, new BoxGeometry(0.018, 0.006, length), bright);
  for (const side of [-1, 1]) {
    addMesh(group, new BoxGeometry(0.01, 0.008, length), rail, [side * width / 2, 0, 0]);
    addMesh(group, new BoxGeometry(width, 0.008, 0.01), rail, [0, 0, side * length / 2]);
  }
  scene.add(group);
  let strength = 1;
  return {
    /** `full` is false on the way back, when the sheet is only returning. */
    place(x: number, full: boolean, dt: number) {
      group.position.x = x;
      strength = MathUtils.damp(strength, full ? 1 : 0.5, 10, dt);
      fill.opacity = 0.22 * strength;
      bright.opacity = rail.opacity = strength;
    },
  };
}

export function createSet(scene: Scene, colors: Colors, layout: Layout) {
  createBelts(scene, colors, layout);
  const panes = BELT_Z.map((z) => createPane(scene, colors, layout.paneX, z));
  const sparks = SPARK_Z.map((z) => createSpark(scene, colors, layout.sparkX, z));
  return { panes, sparks, sheet: createSheet(scene, colors) };
}
export type CsocSet = ReturnType<typeof createSet>;
