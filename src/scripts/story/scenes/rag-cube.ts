/** rag-cube.ts — the vector store: documents as points, the nearest ones to a question, and the orb they make. */
import {
  BoxGeometry, Color, CylinderGeometry, EdgesGeometry, Group, InstancedMesh, LineBasicMaterial, LineSegments, MathUtils, Mesh,
  MeshBasicMaterial, Object3D, SphereGeometry, Vector3, type Scene,
} from 'three';
import { glass, glow } from '../kit';
import type { SceneKit } from '../types';

const { clamp, damp, lerp } = MathUtils;
export const FED = 24;
const NEAREST = 5;
const RADIUS = 0.018;
const UP = new Vector3(0, 1, 0);
/** Where the question lands, in cube sides: the usual place, then the corners a poke asks about. */
const QUESTIONS = [[-0.08, 0.05, 0.1], [0.22, 0.2, 0.12], [-0.22, -0.2, 0.08], [0.2, -0.22, 0.1], [-0.2, 0.22, 0.05]];

export function createCube(scene: Scene, { colors, compact, random }: SceneKit, centre: Vector3, side: number) {
  const total = compact ? 54 : 84;
  const group = new Group();
  group.position.copy(centre);
  const box = new BoxGeometry(side, side, side);
  const walls = new Mesh(box, glass(colors.cobalt, 0.07));
  group.add(walls, new LineSegments(new EdgesGeometry(box), new LineBasicMaterial({ color: colors.lineStrong })));
  scene.add(group);

  const foot = new Group();
  const post = new Mesh(new CylinderGeometry(0.025, 0.025, centre.y - side / 2, 12), glow(colors.lineStrong));
  post.position.y = (centre.y - side / 2) / 2;
  const disc = new Mesh(new CylinderGeometry(0.16, 0.16, 0.02, 32), glow(colors.lineStrong));
  disc.position.y = 0.01;
  foot.add(post, disc);
  foot.position.set(centre.x, 0, centre.z);
  scene.add(foot);

  const home = Array.from({ length: total }, () => new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(side * 0.84));
  const at = home.map((point) => point.clone());
  const size = new Float32Array(total);
  /** every document point, then one travelling copy for each of the nearest */
  const points = new InstancedMesh(new SphereGeometry(compact ? 0.014 : RADIUS, 10, 8), new MeshBasicMaterial(), total + NEAREST);
  points.frustumCulled = false;
  group.add(points);

  const idle = new Color(colors.lineStrong).lerp(new Color(colors.text), 0.25);
  const lit = new Color(colors.accent);
  const stick = (opacity: number) => {
    const material = glow(colors.accent, opacity);
    return Array.from({ length: NEAREST }, () => {
      const mesh = new Mesh(new BoxGeometry(0.008, 1, 0.008), material);
      mesh.visible = false;
      group.add(mesh);
      return mesh;
    });
  };
  const lines = stick(0.85);
  const links = stick(0.6).slice(0, 3);

  const apart = (compact ? 0.21 : 0.13) * side;
  const query = new Vector3();
  const nearest: number[] = [];
  const hovered: number[] = [];
  const dummy = new Object3D();
  const step = new Vector3();

  const join = (line: Mesh, from: Vector3, to: Vector3, k: number) => {
    line.visible = k > 0.01;
    step.subVectors(to, from);
    line.scale.y = step.length() * k;
    line.position.copy(from).addScaledVector(step, k / 2);
    line.quaternion.setFromUnitVectors(UP, step.normalize());
  };
  const place = (index: number, position: Vector3, scale: number, color: Color) => {
    dummy.position.copy(position);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    points.setMatrixAt(index, dummy.matrix);
    points.setColorAt(index, color);
  };
  /** The `count` points closest to `from`, skipping any closer than `gap` to one already taken (seen from the front). */
  const ordered = (from: Vector3, count: number, into: number[], gap = 0) => {
    const found = at.map((point, i) => ({ i, d: point.distanceToSquared(from) })).filter(({ i }) => size[i] > 0.5);
    into.length = 0;
    for (const { i } of found.sort((a, b) => a.d - b.d)) {
      if (into.every((j) => Math.hypot(at[i].x - at[j].x, at[i].y - at[j].y) >= gap)) into.push(i);
      if (into.length === count) break;
    }
  };

  return {
    group,
    total,
    query,
    /** Moves the question to one of the fixed places. */
    ask(index: number) {
      query.fromArray(QUESTIONS[index % QUESTIONS.length]).multiplyScalar(side);
      nearest.length = 0;
    },
    /** The slot's resting place, in the cube's own space. */
    home: (slot: number): Vector3 => home[slot],
    /** Show a point somewhere on its way in, or eased towards there or gone. */
    set(slot: number, position: Vector3 | null, present: number, dt: number) {
      at[slot].copy(position ?? home[slot]);
      size[slot] = position ? 1 : damp(size[slot], present, 6, dt);
    },
    /**
     * `since`: seconds after the search began (negative before). `gather`: 0..1 as
     * copies run down the lines. `fade`: 1 while the result is shown.
     */
    update(clock: number, since: number, gather: number, fade: number, ray: { origin: Vector3; direction: Vector3; distanceSqToPoint(p: Vector3): number } | null) {
      group.rotation.y = Math.sin((clock * Math.PI * 2) / 12) * 0.15;
      group.updateMatrixWorld();
      if (since >= 0 && !nearest.length) ordered(query, NEAREST, nearest, apart);

      let under = -1;
      if (ray) {
        let best = 0.08 ** 2;
        at.forEach((point, i) => {
          if (size[i] < 0.5) return;
          const d = ray.distanceSqToPoint(group.localToWorld(step.copy(point)));
          if (d < best) { best = d; under = i; }
        });
      }
      hovered.length = 0;
      if (under >= 0) ordered(at[under], 4, hovered);
      links.forEach((link, i) => (hovered[i + 1] === undefined ? (link.visible = false) : join(link, at[hovered[0]], at[hovered[i + 1]], 1)));

      for (let i = 0; i < total; i++) {
        const rank = since < 0 ? -1 : nearest.indexOf(i);
        const grow = rank < 0 ? 0 : clamp((since - rank * 0.12) / 0.3, 0, 1) * fade;
        const over = hovered.includes(i);
        place(i, at[i], size[i] * Math.max(lerp(1, 2.2, grow), over ? 1.8 : 1), grow > 0 || over ? lit : idle);
      }
      for (let rank = 0; rank < NEAREST; rank++) {
        const to = nearest[rank];
        const reach = to === undefined ? 0 : clamp((since - rank * 0.12) / 0.3, 0, 1);
        if (to === undefined) lines[rank].visible = false;
        else join(lines[rank], query, at[to], reach * fade);
        const running = gather > 0 && gather < 1 && to !== undefined;
        place(total + rank, running ? step.copy(at[to]).lerp(query, gather * gather) : query, running ? 1.6 : 0, lit);
      }
      points.instanceMatrix.needsUpdate = true;
      points.instanceColor!.needsUpdate = true;
    },
  };
}
