/**
 * blacklist.ts — an infected network: red spreads node by node, the operator
 * sweeps an arm, crawlers run out and flick it off. The loop is 14 seconds, but
 * the clean-up lasts as long as there is red left.
 */
import { Scene, Vector3 } from 'three';
import { createActor, type Cue, type HandGoal } from '../../stage/actor';
import { createFigure } from '../../stage/figure';
import { addLighting } from '../../stage/lighting';
import { handRotation } from '../../stage/poses';
import type { CreateScene, Input } from '../types';
import { createCrawlers } from './blacklist-crawlers';
import { COMPACT, WIDE } from './blacklist-layout';
import { createNet } from './blacklist-net';
import { createSignals } from './blacklist-signals';

const LOOP = 14;
const CREEP = [1.8, 2.4, 3, 3.6];
const AT = { enter: 1.2, raise: 4.2, sweep: 4.7, hunt: 5, cleared: 8.6, home: 10 };
const RING_TIME = 1.4;
const palm = new Vector3(0, -1, 0);

export const create: CreateScene = ({ colors, compact, random }) => {
  const layout = compact ? COMPACT : WIDE;
  const { stand, hand: reach } = layout;
  const scene = new Scene();
  const { glow, pool } = addLighting(scene, colors, layout.area);
  glow.position.set(layout.net.x, 0.9, 0.4);
  glow.intensity = 0.5;
  pool.position.set(layout.net.x * 0.5, 0, 0.1);

  const net = createNet(scene, colors, layout, compact, random);
  const crawlers = createCrawlers(scene, colors, layout, compact, net);
  const { order, clear } = createSignals(scene, net.group, colors);
  const actor = createActor(createFigure(), random);
  const { root } = actor.figure;
  root.position.set(stand.x, 0, stand.z);
  root.rotation.y = stand.heading;
  scene.add(root);

  // The all-clear starts at the net's edge nearest to him.
  const origin = new Vector3(-layout.net.width / 2 - 0.1, 0, stand.z - layout.net.z);
  const reachFar = Math.hypot(layout.net.width + 0.3, layout.net.depth);
  clear.mesh.position.copy(origin).setY(0.02);
  order.mesh.position.set(reach.from[0], 0.012, reach.from[2]);
  order.mesh.rotation.z = -0.4;

  const sweepFrom: HandGoal = { at: new Vector3(...reach.from), turn: handRotation(1, palm, new Vector3(0.45, 0, 0.89)) };
  const sweepTo: HandGoal = { at: new Vector3(...reach.to), turn: handRotation(1, palm, new Vector3(1, 0, 0)), speed: 12 };
  const look = new Vector3();
  const cue: Cue = { look, hands: [null, null], heading: stand.heading, mood: 'calm' };
  let time = 0;
  let poked = false;

  /** Moves the clock; the clean-up waits for the last red node, then skips straight to the all-clear. */
  const tick = (dt: number) => {
    const before = time;
    time += dt;
    if (before >= AT.hunt && before < AT.cleared) time = net.redCount() ? Math.min(time, AT.cleared - 0.01) : AT.cleared;
    const passed = (mark: number) => before < mark && time >= mark;
    if (passed(AT.enter)) net.enter();
    if (CREEP.some(passed)) net.creep();
    if (passed(9)) actor.nod();
    if (passed(AT.home)) { crawlers.goHome(); poked = false; }
    if (time >= LOOP) time -= LOOP;
  };

  const direct = (pointer: Vector3 | null) => {
    const hands = cue.hands!;
    hands[1] = time >= AT.raise && time < AT.sweep ? sweepFrom : time >= AT.sweep && time < AT.cleared ? sweepTo : null;
    cue.mood = (poked && time < AT.cleared) || (time >= 2 && time < AT.cleared) ? 'alert' : time >= AT.cleared && time < 11 ? 'glad' : 'calm';
    if (time >= AT.enter && time < AT.raise) net.place(net.newest(), look);
    else if (time >= AT.sweep && time < AT.hunt) look.copy(net.group.position);
    // Aimed a little our way, so that watching them does not turn his face from us.
    else if (time >= AT.hunt && time < AT.cleared) look.copy(crawlers.busiest() ?? net.group.position).setZ(1.6);
    else if (pointer) look.copy(pointer);
    else if (time >= 9.3 && time < 11) look.set(0.3, 1.5, 6);
    else look.set(0.3, 1.4, 6);
  };

  const update = (dt: number, { ray, pointer }: Input) => {
    tick(dt);
    direct(pointer);
    actor.update(dt, cue);
    const cleared = (time - AT.cleared) / RING_TIME;
    const wave = cleared > 0 && cleared < 1 ? cleared * reachFar : -9;
    clear.show(cleared, wave);
    const fan = (time - AT.sweep) / 0.9;
    order.show(fan, 0.15 + fan * 1.5);
    net.update(dt, ray, wave, origin);
    crawlers.update(dt, time >= AT.sweep && time < AT.cleared);
  };
  update(0, { ray: null, pointer: null });

  /** A node on the right half, where the net has room to fill with red. */
  const anywhere = () => {
    const right = net.nodes.flatMap((node, i) => (node.at.x > 0 && !node.red ? [i] : []));
    return right.length ? right[Math.floor(random() * right.length)] : 0;
  };

  return {
    scene, still: 6.2, wide: layout.view, tall: layout.view,
    update,
    poke(input) {
      const hit = input?.ray ? net.nearest(input.ray) : -1;
      net.infect(hit < 0 ? anywhere() : hit);
      // While they are already at work, the new red node just joins their list.
      if (time >= AT.raise && time < AT.cleared) return;
      time = AT.raise - 0.1;
      poked = true;
    },
  };
};
