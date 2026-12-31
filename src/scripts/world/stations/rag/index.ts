/**
 * stations/rag — inside the vector cloud. A question is thrown in, the five
 * nearest points light up, their documents come out and become one answer.
 */
import { BoxGeometry, Color, CylinderGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, Quaternion, Ray, Sprite, Vector3 } from 'three';
import { addMesh } from '../../../stage/add-mesh';
import { drop, hash, phase, reach, spring } from '../../motion';
import { bake, solid } from '../../shapes';
import type { CreateStation, Shot, Triple } from '../../types';
import { createAnswer } from './answer';
import { createCloud } from './cloud';
import { AT, BALL, CARD, flight, go, neighbours, Q, SECONDS, TRAY } from './layout';
import { createFive, createHaloMap, createQuestion, createShell, haloLook } from './lights';
import { directLong } from './long';

type Spot = [at: number, center: Triple, width: number, height: number, yaw: number, inside?: boolean];
const shots = (list: Spot[]): Shot[] => list.map(([at, center, width, height, yaw, inside]) => ({
  at, view: { center, width, height, yaw, pitch: inside ? 0.04 : 0.08, fov: inside ? 48 : 30, fog: inside ? [1.5, 5] : [4, 24] },
}));
const q: Triple = [Q.x, Q.y, Q.z];
const WIDE = shots([
  [0, [0.1, 2.1, -1], 5.2, 4.3, 0], [0.09, [-0.85, 1.75, 0.2], 3.4, 2.9, 0.6], [0.16, [-0.55, 2.05, 0], 3.7, 3.2, 0.6],
  [0.31, q, 1.9, 1.7, 0.35, true], [0.5, q, 2.2, 2.0, 0.75, true], [0.57, q, 2.3, 2.1, 0.75, true],
  [0.71, [0.5, 1.95, -0.2], 3.7, 2.9, 0.1], [0.77, [0.5, 1.95, -0.2], 3.7, 2.9, 0.1],
  [0.88, [0.5, 1.42, 1.1], 2.5, 2.1, 0], [1, [0.5, 1.42, 1.1], 2.5, 2.1, 0],
]);
const PHONE = shots([
  [0, [-0.55, 2.0, -0.8], 3.4, 3.8, 0], [0.09, [-1.3, 1.6, 0.6], 2.3, 2.6, 0.6], [0.16, [-0.9, 2.0, 0.2], 2.8, 3.0, 0.6],
  [0.31, q, 1.6, 1.6, 0.35, true], [0.5, q, 1.9, 2.0, 0.75, true], [0.57, q, 1.9, 2.0, 0.75, true],
  [0.71, [0.5, 1.9, -0.1], 3.1, 2.7, 0.1], [0.77, [0.5, 1.9, -0.1], 3.1, 2.7, 0.1],
  [0.88, [0.45, 1.4, 1.2], 2.2, 1.9, 0], [1, [0.45, 1.4, 1.2], 2.2, 1.9, 0],
]);

export const create: CreateStation = (kit) => {
  const { colors } = kit;
  const root = new Group();
  const halo = createHaloMap();
  const cloud = createCloud(kit);
  const near = neighbours(Q, kit.random);
  const five = createFive(halo, Q, near, '#CFE4FF', colors.warm);
  // Somewhere else in the cloud, for the next question the visitor asks.
  const second = new Vector3(-0.5, 3.25, -2.7);
  const otherNear = neighbours(second, kit.random);
  const others = createFive(halo, second, otherNear, '#A9D4FF', colors.warm);
  const shell = createShell('#8FB4FF');
  const answer = createAnswer(kit, near);
  const question = createQuestion(halo, colors.warm, colors.dark);
  const next = createQuestion(halo, colors.warm, colors.dark);
  root.add(cloud.group, five.group, others.group, shell.mesh, answer.group, question.group, next.group);

  // The tray the questions wait on.
  const table = new Group();
  table.position.set(TRAY.x, 0, TRAY.z);
  const metal = solid(colors.shell, 0.3, 0.55);
  const top = TRAY.y - BALL;
  addMesh(table, new CylinderGeometry(0.25, 0.22, 0.04, 40), metal, [0.08, top - 0.02, 0.02]);
  addMesh(table, new CylinderGeometry(0.03, 0.04, top - 0.06, 18), solid(colors.metal, 0.4, 0.5), [0.08, (top - 0.04) / 2, 0.02]);
  addMesh(table, new CylinderGeometry(0.17, 0.2, 0.04, 36), metal, [0.08, 0.02, 0.02]);
  bake(table);
  table.add(kit.blob(0.32));
  root.add(table);
  for (const [x, z] of [[0.18, -0.07], [0.13, 0.15]]) {
    const spare = createQuestion(halo, colors.warm, colors.dark);
    spare.group.position.set(TRAY.x + x, TRAY.y, TRAY.z + z);
    spare.haze.visible = false;
    spare.face(0.2);
    root.add(spare.group);
  }

  // Sparks left behind the flying question.
  const trail = Array.from({ length: 10 }, () => new Sprite(haloLook(halo, colors.warm, 0.6)));
  // Under the pointer: a point and its three nearest.
  const picked = Array.from({ length: 4 }, () => new Sprite(haloLook(halo, colors.warm, 0.9)));
  // A pulse that hops from point to point while nothing happens.
  const stray = new Sprite(haloLook(halo, '#CFE4FF', 0.8));
  root.add(...trail, ...picked, stray);

  const proxy = new Mesh(new BoxGeometry(CARD.width, CARD.height, 0.1), new MeshBasicMaterial());
  proxy.position.set(CARD.x, CARD.y, CARD.z);
  proxy.visible = false;
  root.add(proxy);

  const lamp = { at: new Vector3(), color: new Color(colors.warm), intensity: 0, distance: 3.5 };
  const warm = new Color(colors.warm);
  const cool = new Color(colors.cobalt);
  const hand = new Vector3();
  const turn = new Quaternion();
  const normal = new Vector3();
  const focus = new Vector3();
  const local = new Ray();
  const back = new Matrix4();
  const nearest = [0, 0, 0, 0];
  const away = [0, 0, 0, 0];
  let askedAt = -10;

  /** The point nearest the ray and its three nearest, or false. */
  const pick = (ray: Ray): boolean => {
    local.copy(ray).applyMatrix4(back.copy(cloud.group.matrix).invert());
    let best = 0.02;
    let found = -1;
    const { points } = cloud;
    for (let i = 0; i < points.length; i++) {
      const d = local.distanceSqToPoint(points[i]);
      if (d < best) { best = d; found = i; }
    }
    if (found < 0) return false;
    away.fill(Infinity);
    for (let i = 0; i < points.length; i++) {
      const d = points[i].distanceToSquared(points[found]);
      let k = 3;
      if (d >= away[k]) continue;
      for (; k > 0 && d < away[k - 1]; k--) { away[k] = away[k - 1]; nearest[k] = nearest[k - 1]; }
      away[k] = d;
      nearest[k] = i;
    }
    return true;
  };

  return {
    root,
    seconds: SECONDS,
    still: 0.55,
    shots: kit.compact ? PHONE : WIDE,
    hotspots: [{ id: 'ask', object: proxy }],
    lamp,

    direct({ t }, out) {
      directLong(t, out);
    },

    update({ t, time, ray, active }) {
      // The question: on the tray, in his hand, in the air, at rest among its neighbours.
      const ball = question.group.position;
      if (t < AT.grab) ball.copy(TRAY);
      else if (t < AT.release) {
        kit.long.palm(0, hand);
        kit.long.palmTurn(0, turn);
        ball.copy(hand).addScaledVector(normal.set(1, 0, 0).applyQuaternion(turn), BALL);
      } else flight(ball, t);
      if (t > 6) ball.y += Math.sin(time * 1.6) * 0.012;
      const inside = go(t, 3.2, 5) - go(t, 9.6, 11.4);
      question.face(t > 3 && t < 10 ? 0.35 + 0.4 * go(t, 5, 8) : 0.1);
      question.haze.scale.setScalar(BALL * (2.6 + 1.4 * phase(t, AT.release, 3) + 3 * phase(t, AT.release, 3) + 3 * inside + Math.sin(time * 3) * 0.6));
      trail.forEach((spark, i) => {
        const when = t - (i + 1) * 0.045;
        const fade = phase(t, AT.release, AT.release + 0.2) * (1 - phase(t, 4, 5));
        spark.visible = fade > 0 && when > AT.release;
        if (!spark.visible) return;
        flight(spark.position, when);
        spark.scale.setScalar(0.3 * (1 - i / 11) * fade);
      });

      // The search and the five that answer it.
      const reachOut = go(t, 6.3, 8.4);
      shell.set(Q, 1.0 * reachOut, (go(t, 6.3, 6.7) - go(t, 7.6, 9.2)) * 0.6);
      for (let i = 0; i < 5; i++) {
        const born = AT.unfold + i * 0.1;
        const since = t - AT.flare - i * AT.step;
        five.flare(i, since, 1 - 0.55 * go(t, born, born + 0.4) - 0.45 * go(t, AT.fly, AT.fly + 0.8));
        // The thread ties the point to the question, then hauls the sheet out taut.
        const pulled = t > born;
        five.tie(i, pulled ? answer.sheets[i].position : near[i], go(since, 0, 0.3), 1 - go(t, 11.3, AT.fly));
      }
      answer.update(t, time);

      // The visitor's own question drops in and five other points answer.
      const since = time - askedAt;
      const asking = since >= 0 && since < 2.5;
      next.group.visible = asking;
      if (asking) {
        next.group.position.copy(second).y += 2.2 * (1 - reach(phase(since, 0, 0.8))) + drop(since - 0.8 + 0.12, 0.07, 0.4);
        next.group.scale.setScalar(1 - phase(since, 2.2, 2.5));
        next.face(0.3);
      }
      for (let i = 0; i < 5; i++) {
        const lit = asking ? since - 0.85 - i * 0.14 : -1;
        const gone = 1 - phase(since, 2.1, 2.5);
        others.flare(i, lit, gone);
        others.tie(i, otherNear[i], go(lit, 0, 0.3), gone);
      }

      const hovering = active && ray !== null && pick(ray);
      picked.forEach((sprite, i) => {
        sprite.visible = hovering;
        if (!hovering) return;
        sprite.position.copy(cloud.points[nearest[i]]).applyMatrix4(cloud.group.matrix);
        sprite.scale.setScalar(i ? 0.34 : 0.55);
      });
      const hop = Math.floor(time / 0.45);
      const k = time / 0.45 - hop;
      stray.position.copy(cloud.points[Math.floor(hash(hop >> 2) * (cloud.points.length - 40)) + (hop & 3) * 8]).applyMatrix4(cloud.group.matrix);
      stray.scale.setScalar(0.26 * Math.sin(Math.PI * k));

      // Focus: the question while we are inside, then the card.
      focus.copy(Q).lerp(answer.sheets[2].position, go(t, 9.4, 12));
      if (t < 3) focus.copy(ball);
      cloud.update(time, focus, inside, 1 - 0.18 * inside - 0.4 * spring(t - AT.flare, 1) * (1 - 0.6 * go(t, 9.6, 11.4)) - 0.3 * go(t, 12, 14));

      const card = go(t, AT.fly, AT.close);
      lamp.at.copy(ball).z += 0.3;
      lamp.at.lerp(hand.set(CARD.x, 1.6, CARD.z + 0.8), card);
      lamp.color.copy(warm).lerp(cool, card);
      lamp.intensity = 0.5 + 2 * inside + card;
    },

    press(id, { time }) {
      if (id === 'ask' && time - askedAt > 2.5) askedAt = time;
    },
  };
};
