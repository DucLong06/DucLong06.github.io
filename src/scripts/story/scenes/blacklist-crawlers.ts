/**
 * blacklist-crawlers.ts — what the small robots do. Each runs to the nearest red
 * node nobody else is after, flicks the red off with its arm, and later walks home.
 */
import { CylinderGeometry, MathUtils, Matrix4, MeshBasicMaterial, Quaternion, Vector3, type Scene } from 'three';
import type { Colors } from '../types';
import { createCrawlerModel } from './blacklist-crawler-model';
import { TILT, type Layout } from './blacklist-layout';
import { flush, instanced, type Net } from './blacklist-net';

const SPEED = 1.9;          // at the spec's 0.9 the far side is not reached before the all-clear
const STROLL = 1.3;
const REACH = 0.19;
const FLICK = 0.25;
const RESTING = 0.3;        // heading of a crawler with nothing to do: its face to us
const SHELL_LIFE = 0.5;
const APART = 0.28;         // two robots closer than this read as one blob
const X = new Vector3(1, 0, 0);

export function createCrawlers(scene: Scene, colors: Colors, layout: Layout, compact: boolean, net: Net) {
  const model = createCrawlerModel(scene, colors, layout.docks.length);
  // The red that is flicked off has the size of the node it came from.
  const shells = instanced(scene, new CylinderGeometry(0.075, 0.075, 0.05, 24), new MeshBasicMaterial({ color: colors.stop }), compact ? 8 : 14);

  const left = layout.net.x - layout.net.width / 2;
  const onNet = (x: number) => MathUtils.clamp((x - left + 0.3) / 0.25, 0, 1);
  /** The floor at the docks, the tilted net further right. */
  const ground = (x: number, z: number) => onNet(x) * (layout.net.y - (z - layout.net.z) * Math.tan(TILT));

  const robots = layout.docks.map(([x, z]) => ({
    dock: new Vector3(x, 0, z), at: new Vector3(x, 0, z), heading: RESTING,
    target: -1, flick: 0, moving: false, homing: false, step: 0, awake: 0, scanning: false,
  }));
  type Robot = (typeof robots)[number];
  const flying = Array.from({ length: shells.instanceMatrix.count }, () => ({ from: new Vector3(), age: SHELL_LIFE }));
  let nextShell = 0;
  let clock = 0;

  const goal = new Vector3();
  const matrix = new Matrix4();
  const turn = new Quaternion();
  const at = new Vector3();
  const size = new Vector3();

  /** Walks towards `goal`; true once within `short` of it. */
  const walk = (robot: Robot, short: number, speed: number, dt: number) => {
    const dx = goal.x - robot.at.x;
    const dz = goal.z - robot.at.z;
    const gap = Math.hypot(dx, dz) - short;
    if (gap <= 0.001) return true;
    const stride = Math.min(gap, speed * dt) / (gap + short);
    robot.at.x += dx * stride;
    robot.at.z += dz * stride;
    robot.heading = Math.atan2(dx, dz);
    robot.moving = true;
    return false;
  };

  const choose = (robot: Robot) => {
    let best = Infinity;
    net.nodes.forEach((node, i) => {
      if (!node.red || robots.some((other) => other.target === i)) return;
      const distance = net.place(i, goal).distanceTo(robot.at);
      if (distance < best) { best = distance; robot.target = i; }
    });
  };

  const launch = (from: Vector3) => {
    const shell = flying[nextShell++ % flying.length];
    shell.from.copy(from);
    shell.age = 0;
  };

  const rest = (robot: Robot, dt: number) => { robot.heading = MathUtils.damp(robot.heading, RESTING, 6, dt); };

  const work = (robot: Robot, hunting: boolean, dt: number) => {
    robot.moving = false;
    if (hunting) {
      robot.homing = false;
      if (robot.target < 0) choose(robot);
    }
    if (robot.target >= 0) {
      net.place(robot.target, goal);
      if (!walk(robot, REACH, SPEED, dt)) return;
      robot.heading = Math.atan2(goal.x - robot.at.x, goal.z - robot.at.z);
      robot.flick += dt / FLICK;
      if (robot.flick < 1) return;
      launch(goal);
      net.clean(robot.target);
      robot.target = -1;
      robot.flick = 0;
    } else if (robot.homing) {
      goal.copy(robot.dock);
      if (walk(robot, 0, STROLL, dt)) rest(robot, dt);
    } else rest(robot, dt);
  };

  const spread = (dt: number) => {
    for (let a = 0; a < robots.length; a++) {
      for (let b = a + 1; b < robots.length; b++) {
        const [one, two] = [robots[a].at, robots[b].at];
        const gap = one.distanceTo(two);
        if (gap >= APART || gap < 1e-4) continue;
        at.subVectors(one, two).multiplyScalar(Math.min(APART - gap, dt * 0.6) / (2 * gap));
        one.add(at);
        two.sub(at);
      }
    }
  };

  const fly = (dt: number) => {
    flying.forEach((shell, i) => {
      shell.age = Math.min(SHELL_LIFE, shell.age + dt);
      const k = shell.age / SHELL_LIFE;
      const out = 1 - (1 - k) ** 3;
      at.copy(shell.from);
      at.y += 0.08 + out * 0.5;
      at.z -= out * 0.35;
      shells.setMatrixAt(i, matrix.compose(at, turn.setFromAxisAngle(X, k * 5), size.setScalar(1.2 * (1 - k ** 3))));
    });
    flush(shells);
  };

  return {
    /** The one the operator watches, or null when all are resting. */
    busiest: () => robots.find((robot) => robot.target >= 0)?.at ?? null,
    goHome() {
      robots.forEach((robot) => { if (robot.target < 0) robot.homing = true; });
    },
    update(dt: number, hunting: boolean) {
      clock += dt;
      spread(dt);
      robots.forEach((robot, i) => {
        work(robot, hunting, dt);
        if (robot.moving) robot.step += dt * Math.PI * 10;
        const resting = robot.at.distanceTo(robot.dock) < 0.01 && robot.target < 0;
        robot.awake = MathUtils.damp(robot.awake, hunting || !resting ? 1 : 0, 8, dt);
        robot.scanning = robot.target >= 0;
        model.place(i, robot, ground(robot.at.x, robot.at.z), TILT * onNet(robot.at.x), clock);
      });
      model.commit();
      fly(dt);
    },
  };
}
