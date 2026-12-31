/**
 * csoc-traffic.ts — the request blocks. All look alike until the scan line has
 * passed them; then they are clean (and reach a Spark) or hostile (and break on
 * the guardrail). One mesh per look, because instances cannot differ in opacity.
 */
import { Color, DynamicDrawUsage, InstancedMesh, MathUtils, Matrix4, MeshStandardMaterial, Vector3, type Ray, type Scene } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { glass } from '../kit';
import type { Colors } from '../types';
import { BELT_TOP, BELT_Z, CROSS_AT, CROSS_X, SPARK_OF_BELT, type Layout } from './csoc-layout';
import { createDebris } from './csoc-debris';
import type { CsocSet } from './csoc-set';

/** The belts that carry an attack, sweep by sweep. */
const PAIRS = [[1, 3], [0, 2], [4, 1], [2, 3], [0, 4]];
const CYCLE = PAIRS.length * 3;   // blocks, and seconds, until the pattern repeats
const Y = BELT_TOP + 0.05;
const SKIP = 0.15;
const POKED = 2;
const HOVER_RADIUS = 0.15;
const { euclideanModulo: mod } = MathUtils;

export function createTraffic(scene: Scene, colors: Colors, layout: Layout, compact: boolean, random: () => number, set: CsocSet) {
  const { from, to, step, paneX } = layout;
  const perBelt = Math.round((to - from) / step);
  const length = perBelt * step;
  const skipped = BELT_Z.map(() => Array.from({ length: CYCLE }, () => random() < SKIP));
  const slots = BELT_Z.flatMap((z, belt) => Array.from({ length: perBelt }, (_, j) => ({
    belt, z, j, base: CROSS_X - from - step * (CROSS_AT[belt] + j),
    id: NaN, x: 0, seen: false, forced: false, lift: 0,
  })));
  type Slot = (typeof slots)[number];

  const shape = new RoundedBoxGeometry(0.15, 0.09, 0.11, 2, 0.02);
  const look = (material: MeshStandardMaterial) => {
    const mesh = new InstancedMesh(shape, material, slots.length);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    mesh.setColorAt(0, new Color(1, 1, 1));
    scene.add(mesh);
    return mesh;
  };
  const lit = (color: string, opacity: number, emissive: number) =>
    Object.assign(glass(color, opacity), { emissive: new Color(color), emissiveIntensity: emissive, depthWrite: true });
  const idle = look(lit('#8A90A0', 0.5, 0.12));
  const clean = look(lit(colors.accent, 0.62, 0.3));
  const hostile = look(Object.assign(lit(colors.stop, 1, 0.55), { transparent: false }));
  const debris = createDebris(scene, colors.stop, compact ? 60 : 120, random);
  const matrix = new Matrix4();
  const at = new Vector3();
  const tint = new Color();
  let clock = 0;

  const attack = ({ belt, id, forced }: Slot) => {
    const k = mod(id, CYCLE);
    return forced || (k % 3 === 0 && PAIRS[k / 3].includes(belt));
  };
  const gone = (slot: Slot) => !slot.forced && !attack(slot) && skipped[slot.belt][mod(slot.id, CYCLE)];

  /** Moves a slot to where the clock says it is; a slot that wraps around is a new, unseen block. */
  const travel = (slot: Slot) => {
    const run = slot.base + step * clock;
    const wraps = Math.floor(run / length);
    const id = slot.j + wraps * perBelt;
    const fresh = id !== slot.id;
    if (fresh) { slot.id = id; slot.seen = slot.forced = false; }
    slot.x = from + run - wraps * length;
    return fresh;
  };

  const put = (mesh: InstancedMesh, slot: Slot, size: number, shake: number) => {
    matrix.makeScale(size, size, size).setPosition(slot.x + shake, Y + slot.lift * 0.05 - (1 - size) * 0.045, slot.z);
    mesh.setMatrixAt(mesh.count, matrix);
    mesh.setColorAt(mesh.count++, tint.setScalar(1 + slot.lift * 0.8));
  };

  return {
    /** `line` is where the middle of the scan sheet is. */
    update(dt: number, line: number, ray: Ray | null) {
      clock += dt;
      idle.count = clean.count = hostile.count = 0;
      let hovered: Slot | null = null;
      let nearest = HOVER_RADIUS;
      for (const slot of slots) {
        const before = slot.x;
        const fresh = travel(slot);
        const bad = attack(slot);
        if (gone(slot)) continue;
        slot.seen ||= slot.x >= line;
        const hit = paneX - 0.02;
        if (bad && slot.seen && slot.x >= hit) {
          if (!fresh && before < hit) {
            set.panes[slot.belt].hit();
            debris.burst(hit, Y, slot.z);
          }
          continue;
        }
        // A clean block sinks into the end of its belt and lights a Spark.
        const size = bad ? 1 : MathUtils.clamp((to - slot.x) / 0.15, 0, 1);
        if (!fresh && !bad && before < to - 0.08 && slot.x >= to - 0.08) set.sparks[SPARK_OF_BELT[slot.belt]].feed();
        const near = ray ? ray.distanceToPoint(at.set(slot.x, Y, slot.z)) : Infinity;
        if (near < nearest) { nearest = near; hovered = slot; }
        slot.lift = MathUtils.damp(slot.lift, 0, 10, dt);
        const shake = bad && slot.seen ? Math.sin(clock * Math.PI * 36) * 0.006 : 0;
        put(!slot.seen ? idle : bad ? hostile : clean, slot, size, shake);
      }
      if (hovered) hovered.lift = MathUtils.damp(hovered.lift, 1, 24, dt);
      for (const mesh of [idle, clean, hostile]) {
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor!.needsUpdate = true;
      }
      debris.update(dt);
    },
    /** The next blocks on their way to the scan line turn out to be attacks. */
    poison(line: number) {
      for (let belt = 0; belt < BELT_Z.length; belt++) {
        slots.filter((slot) => slot.belt === belt && !slot.seen && slot.x < line)
          .sort((a, b) => b.x - a.x).slice(0, POKED)
          .forEach((slot) => { slot.forced = true; });
      }
    },
  };
}
