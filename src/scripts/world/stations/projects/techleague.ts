/**
 * techleague.ts — an 8-team bracket as a pipe tree: Long drops the first token
 * in, winners climb round by round and the standing bars overtake each other.
 */
import { BoxGeometry, Color, ConeGeometry, CylinderGeometry, Group, Quaternion, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { addMesh } from '../../../stage/add-mesh';
import { hash, phase, reach, ring, spring } from '../../motion';
import { bake, block, glow, Instances, solid } from '../../shapes';
import type { StationKit } from '../../types';
import { addBase, digit, type Diorama, type Materials } from './common';
import { createHand, palmTo } from './hand';

const Z = -0.34;
const HEIGHT = [0.62, 0.93, 1.24, 1.55];
const START = 0.065;   // first round
const GRAB = 0.026;    // his hand is on the token
const ROUND = 0.042;
/** who is at each node, level by level */
const TEAMS = [[0, 1, 2, 3, 4, 5, 6, 7], [1, 2, 4, 7], [2, 4], [2]];
const nodeX = (level: number, i: number) => -0.6 + ((i + 0.5) * 2 ** level - 0.5) * (1.2 / 7);

export function createTechleague(kit: StationKit, mats: Materials): Diorama {
  const { colors } = kit;
  const group = new Group();
  const strip = addBase(kit, group, mats);
  block(group, mats.dark, [1.4, 1.22, 0.06], [0, 1.09, Z - 0.09], 0.03);
  for (const x of [-0.66, 0.66]) block(group, mats.shell, [0.05, 1.5, 0.08], [x, 1.2, Z - 0.09], 0.015);

  // Every child-to-parent pipe: up, across, up.
  const pipes: { from: Vector3; to: Vector3; level: number; team: number }[] = [];
  for (let level = 0; level < 3; level++) {
    TEAMS[level].forEach((team, i) => {
      const from = new Vector3(nodeX(level, i), HEIGHT[level], Z);
      const to = new Vector3(nodeX(level + 1, i >> 1), HEIGHT[level + 1], Z);
      pipes.push({ from, to, level, team });
    });
  }
  const bend = (pipe: (typeof pipes)[number], k: number, out: Vector3) => {
    const { from, to } = pipe;
    const mid = (from.y + to.y) / 2;
    const up = mid - from.y;
    const across = Math.abs(to.x - from.x);
    let d = k * (up * 2 + across);
    if (d < up) return out.set(from.x, from.y + d, Z);
    d -= up;
    if (d < across) return out.set(from.x + Math.sign(to.x - from.x) * d, mid, Z);
    return out.set(to.x, mid + d - across, Z);
  };
  const segment = new BoxGeometry(1, 1, 1);
  const tubes = new Instances(segment, mats.metal, pipes.length * 3);
  const lit = new Instances(segment, glow(colors.accent, 1.5), pipes.length * 3);
  const size = new Vector3();
  const at = new Vector3();
  /** Puts the three pieces of a pipe, filled up to share `k`. */
  const lay = (mesh: Instances, i: number, pipe: (typeof pipes)[number], k: number, thick: number, z: number) => {
    const { from, to } = pipe;
    const mid = (from.y + to.y) / 2;
    const up = mid - from.y;
    const across = Math.abs(to.x - from.x);
    const total = k * (up * 2 + across);
    const a = Math.min(total, up);
    const b = Math.min(Math.max(total - up, 0), across);
    const c = Math.min(Math.max(total - up - across, 0), up);
    const way = Math.sign(to.x - from.x);
    mesh.put(i * 3, at.set(from.x, from.y + a / 2, z), null, size.set(thick, a, thick));
    mesh.put(i * 3 + 1, at.set(from.x + (way * b) / 2, mid, z), null, b > 0 ? size.set(b + thick, thick, thick) : size.setScalar(0));
    mesh.put(i * 3 + 2, at.set(to.x, mid + c / 2, z), null, size.set(c > 0 ? thick : 0, c, thick));
  };
  pipes.forEach((pipe, i) => lay(tubes, i, pipe, 1, 0.022, Z - 0.012));
  tubes.commit();

  const tints = [colors.shell, colors.accent, colors.warm, colors.paper].map((c) => new Color(c));
  const ball = new SphereGeometry(1, 16, 12);
  const tokens = new Instances(ball, solid('#FFFFFF', 0.3, 0.2), 8);
  const sparks = new Instances(ball, glow(colors.accent, 1.6), 10);
  const sockets = new Instances(new TorusGeometry(0.05, 0.012, 8, 20), mats.shell, 15);
  let socket = 0;
  for (let level = 0; level < 4; level++) TEAMS[level].forEach((_, i) => sockets.put(socket++, at.set(nodeX(level, i), HEIGHT[level], Z - 0.02), null, level === 3 ? 1.7 : 1));
  sockets.commit();

  // Champion halo, score board.
  const halo = addMesh(group, new TorusGeometry(0.13, 0.018, 10, 32), mats.lamp, [0, HEIGHT[3], Z - 0.01]);
  halo.userData.live = true;
  block(group, mats.shell, [0.54, 0.28, 0.07], [0, 1.9, Z - 0.09], 0.03);
  block(group, mats.dark, [0.48, 0.22, 0.02], [0, 1.9, Z - 0.05], 0.01);
  block(group, mats.edge, [0.05, 0.016, 0.01], [0, 1.9, Z - 0.035], 0);
  const scores = [[0, 0], [2, 1], [3, 0], [3, 2]];
  const plates = [-0.13, 0.13].map((x, side) => scores.map((pair) => {
    const plate = digit(String(pair[side]), colors.text, 0.2);
    plate.position.set(x, 1.9, Z - 0.035);
    plate.userData.live = true;
    group.add(plate);
    return plate;
  }));

  // Four bars that overtake each other.
  const HEIGHTS = [[0.2, 0.27, 0.15, 0.23], [0.34, 0.29, 0.4, 0.24], [0.4, 0.52, 0.43, 0.27], [0.66, 0.54, 0.47, 0.3]];
  const barLooks = [mats.accent, mats.cobalt, mats.warm, mats.shell];
  const bars = barLooks.map((look, i) => {
    const bar = block(group, look, [0.13, 1, 0.13], [-0.02 + i * 0.19, 0.45, 0.34], 0.02);
    bar.userData.live = true;
    return bar;
  });
  block(group, mats.dark, [0.8, 0.02, 0.2], [0.265, 0.455, 0.34], 0.005);
  const crown = new Group();
  crown.userData.live = true;
  addMesh(crown, new CylinderGeometry(0.055, 0.045, 0.035, 20), mats.lamp);
  for (let i = 0; i < 3; i++) addMesh(crown, new ConeGeometry(0.02, 0.05, 8), mats.lamp, [(i - 1) * 0.035, 0.04, 0]);
  group.add(bake(crown));

  // The intake by his hand and the chute to the first leaf.
  const mouth = new Vector3(-0.5, 1.07, 0.86);
  block(group, mats.metal, [0.07, 0.96, 0.07], [mouth.x, 0.48, mouth.z], 0.02);
  block(group, mats.shell, [0.18, 0.02, 0.18], [mouth.x, 0.01, mouth.z], 0.008);
  addMesh(group, new CylinderGeometry(0.1, 0.05, 0.09, 24, 1, true), mats.shell, [mouth.x, 1.0, mouth.z]).material = solid(colors.shell, 0.35, 0.3);
  addMesh(group, new TorusGeometry(0.1, 0.012, 8, 28), mats.edge, [mouth.x, 1.045, mouth.z], [1, 1, 1], [Math.PI / 2, 0, 0]);
  const chuteEnd = new Vector3(nodeX(0, 0), HEIGHT[0], Z);
  const down = new Vector3().subVectors(chuteEnd, mouth).setY(chuteEnd.y - 0.96);
  const chute = addMesh(group, new CylinderGeometry(0.022, 0.022, 1, 10), mats.metal, [(mouth.x + chuteEnd.x) / 2, (0.96 + chuteEnd.y) / 2, (mouth.z + chuteEnd.z) / 2]);
  chute.scale.y = down.length();
  chute.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), down.normalize());
  const token = addMesh(group, new SphereGeometry(0.05, 20, 14), mats.lamp);
  token.userData.live = true;
  group.add(tubes, lit, tokens, sparks, sockets);
  bake(group);

  const hand = createHand(0);
  const hold = palmTo(0, [0, -1, 0], [1, 0, -0.1]);
  const fist = palmTo(0, [0, 0, -1], [0, 1, 0]);
  const palmAt = new Vector3();
  const held = new Vector3();
  const low = mouth.clone().setY(0.96);
  const flip = new Quaternion();

  return {
    group,
    direct(p, out) {
      const cheer = reach(phase(p, 0.185, 0.2)) - reach(phase(p, 0.215, 0.228));
      if (cheer > 0) out.hands[0] = hand(out.at, out.heading, palmAt.set(-0.73, 1.78 + Math.sin(p * 900) * 0.025, 1.06), fist, cheer, 1);
      else {
        // over the cup, takes the token waiting in it, lifts it and lets it fall back in
        const set = reach(phase(p, 0.006, GRAB));
        const lift = reach(phase(p, 0.028, 0.038)) - reach(phase(p, 0.04, 0.05));
        const k = 0.55 + 0.45 * set - reach(phase(p, 0.062, 0.09));
        palmAt.set(mouth.x - 0.1 * (1 - set), mouth.y + 0.05 + 0.08 * lift + 0.05 * (1 - set), mouth.z);
        out.hands[0] = hand(out.at, out.heading, palmAt, hold, k, p >= GRAB && p < 0.05 ? 0.7 : 0);
      }
      out.lean = 0.14 * (1 - reach(phase(p, 0.06, 0.1)));
      if (p < 0.062) out.look.copy(mouth);
      else out.look.set(nodeX(3, 0), HEIGHT[Math.min(3, Math.max(0, Math.floor((p - START) / ROUND)))], Z);
      out.mood = p > 0.18 ? 'glad' : 'calm';
      out.nod = p > 0.195;
    },
    update({ p, time, hover, active }, palm) {
      // the token: in the cup, in his hand, back into the mouth, down the chute.
      // A neighbour never reads his hand: he is somewhere else then.
      if (p < 0.05) {
        token.position.copy(mouth);
        if (active && p > GRAB) {
          held.copy(palm(0)).y -= 0.05;
          token.position.lerp(held, reach(phase(p, GRAB, 0.032)));
        }
      }
      else if (p < 0.056) token.position.lerpVectors(mouth, low, reach(phase(p, 0.05, 0.056))).y += 0.01;
      else token.position.lerpVectors(low, chuteEnd, reach(phase(p, 0.056, START)));
      token.visible = p < START;

      pipes.forEach((pipe, i) => {
        const won = TEAMS[pipe.level + 1].includes(pipe.team);
        const k = won ? reach(phase(p, START + pipe.level * ROUND, START + (pipe.level + 0.85) * ROUND)) : 0;
        lay(lit, i, pipe, k, 0.03, Z - 0.006);
      });
      lit.commit();

      for (let team = 0; team < 8; team++) {
        let out = 0;
        at.set(nodeX(0, team), HEIGHT[0], Z + 0.02);
        for (let level = 0; level < 3; level++) {
          const k = phase(p, START + level * ROUND, START + (level + 0.85) * ROUND);
          if (k <= 0) break;
          const pipe = pipes.find((entry) => entry.level === level && entry.team === team);
          if (!pipe) break;
          if (!TEAMS[level + 1].includes(team)) { out = reach(k); break; }
          bend(pipe, reach(k), at).z += 0.02;
        }
        const arrived = team === 0 && p < START ? 0 : 1;
        const champion = team === 2 ? spring((p - START - 3 * ROUND) * 20, 2.5, 0.4) : 0;
        at.y += Math.abs(Math.sin(time * 2.2 + team * 1.7)) * 0.012 * (p < START ? 1 : 0.3);
        tokens.put(team, at, null, arrived * (0.052 * (1 - out * 0.45) + champion * 0.028), out > 0.5 ? tints[1].clone().set(colors.metal) : tints[team % 4]);
      }
      tokens.commit();
      // At rest, small lights keep running up the tree.
      for (let i = 0; i < 10; i++) {
        const run = time * 0.45 + i * 0.3;
        const k = run - Math.floor(run);
        bend(pipes[Math.floor(hash(i + Math.floor(run) * 11) * pipes.length)], k, at).z += 0.01;
        sparks.put(i, at, null, p < 0.19 ? 0.016 * Math.sin(k * Math.PI) : 0.02 * Math.sin(k * Math.PI));
      }
      sparks.commit();

      const pop = spring((p - START - 3 * ROUND) * 20, 2.5, 0.35);
      halo.scale.setScalar(Math.max(0.001, pop * (1 + 0.05 * Math.sin(time * 3))));

      plates.forEach((list) => {
        let shown = 0;
        let squash = 1;
        for (let r = 1; r < 4; r++) {
          const k = phase(p, START + r * ROUND - 0.008, START + r * ROUND + 0.006);
          if (k >= 0.5) shown = r;
          if (k > 0 && k < 1) squash = Math.abs(Math.cos(k * Math.PI));
        }
        list.forEach((plate, i) => { plate.visible = i === shown; plate.scale.y = Math.max(0.05, squash); });
      });

      let top = 0;
      let lead = 0;
      bars.forEach((bar, i) => {
        let h = HEIGHTS[0][i];
        for (let r = 1; r < 4; r++) h += (HEIGHTS[r][i] - HEIGHTS[r - 1][i]) * spring((p - START - r * ROUND + 0.008 - i * 0.003) * 20, 1.8, 0.45);
        h += Math.sin(time * 1.4 + i * 2) * 0.006;
        bar.scale.y = h;
        bar.position.y = 0.45 + h / 2;
        if (h > top) { top = h; lead = i; }
      });
      const first = p < START + ROUND + 0.004 ? 1 : p < START + 3 * ROUND + 0.004 ? 1 : 0;
      crown.position.set(bars[lead].position.x, 0.45 + top + 0.045 + (lead === first ? 0 : 0.02), 0.34);
      crown.quaternion.copy(flip.identity());
      crown.rotation.z = ring((p - START - 3 * ROUND - 0.01) * 20, 0.35, 2, 3);
      strip.scale.y = hover === 'project-techleague' ? 3 : 1;
    },
  };
}
