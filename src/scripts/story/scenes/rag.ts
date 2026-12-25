/** rag — a customer asks, documents become points, the nearest points become the answer. */
import { MathUtils, Mesh, Scene, SphereGeometry, Vector3 } from 'three';
import { createActor, type Cue, type HandGoal } from '../../stage/actor';
import { createFigure } from '../../stage/figure';
import { addLighting } from '../../stage/lighting';
import { handRotation } from '../../stage/poses';
import { glow, pop, ramp } from '../kit';
import type { CreateScene } from '../types';
import { createBubbles } from './rag-bubbles';
import { createCube } from './rag-cube';
import { createFeed, curve } from './rag-feed';

const { clamp, lerp } = MathUtils;
const LOOP = 10;
/** a poked question skips the feeding: from here straight to the search */
const SKIP_FROM = 0.5;
const SKIP_TO = 3.2;

export const create: CreateScene = (kit) => {
  const { colors, compact, random } = kit;
  const scene = new Scene();
  const lights = addLighting(scene, colors, 2.4);

  const x = compact
    ? { man: 1, customer: -1, tube: [0.22, 0.48], question: new Vector3(-0.92, 2, 0.12), docked: new Vector3(-0.62, 1.93, 0.14) }
    : { man: 1.62, customer: -1.62, tube: [0.36, 1], question: new Vector3(-1.5, 1.92, 0.12), docked: new Vector3(-1.22, 1.85, 0.14) };
  const centre = compact ? new Vector3(-0.1, 1.35, -0.1) : new Vector3(-0.1, 1.3, 0);
  const side = compact ? 0.62 : 0.9;
  const atTube = compact ? new Vector3(0.64, 1.29, 0.12) : new Vector3(1.17, 1.24, 0.18);

  const cube = createCube(scene, kit, centre, side);
  const bubbles = createBubbles(scene, colors);
  const orb = new Mesh(new SphereGeometry(1, 20, 14), glow(colors.accent));
  scene.add(orb);

  const person = (at: number, heading: number, figure = createFigure()) => {
    figure.root.position.set(at, 0, 0.1);
    figure.root.rotation.y = heading;
    scene.add(figure.root);
    return createActor(figure, random);
  };
  const facing = compact ? 0.45 : 0.5;
  const man = person(x.man, -facing);
  const customer = person(x.customer, facing,
    createFigure({ hoodie: '#5F7F96', trousers: '#59606E', skin: '#D9A27E', hair: '#4A3728', badge: false }));
  const feed = createFeed(scene, colors, cube, man, x.tube[0], x.tube[1], atTube);
  lights.glow.position.set(centre.x, 1.3, 0.9);
  lights.pool.position.x = centre.x;

  const up = new Vector3(0, 1, 0);
  const holding: HandGoal = { at: new Vector3(0.06, 0.16, 0.27), space: 'chest', turn: handRotation(1, up, new Vector3(-0.8, 0, 0.6)), speed: 12 };
  const asking: HandGoal = { at: new Vector3(0.12, 0.2, 0.34), space: 'chest', turn: handRotation(1, up, new Vector3(0.3, 0, 0.95)), speed: 12 };

  const manHead = new Vector3(x.man, 1.55, 0.1);
  const customerHead = new Vector3(x.customer, 1.55, 0.1);
  const funnel = new Vector3(x.tube[1], atTube.y, atTube.z - 0.09);
  const visitor = new Vector3(0.4, 1.5, 6);
  const thanks = new Vector3(x.customer * 0.6, 1.55, 6);     // the customer, to us, nearly face on
  const manLook = new Vector3();
  const customerLook = new Vector3();
  const glance = new Vector3();
  const manCue: Cue = { look: manLook, hands: [null, holding], mood: 'calm' };
  const customerCue: Cue = { look: customerLook, hands: [null, null], mood: 'calm' };

  const from = new Vector3();
  const over = new Vector3();
  const palm = new Vector3();

  let t = 0;
  let clock = 0;
  let loop = 0;
  let corner = 0;
  let poked = false;
  cube.ask(0);

  /** Who looks where. The pointer wins except while something is being watched. */
  const looks = (pointer: Vector3 | null, target: Vector3) => {
    const pointed = pointer ? glance.copy(pointer).setZ(pointer.z + 1) : null;
    if (t > 3.2 && t < 7.2) {
      manLook.copy(t < 5.2 || t > 6 ? orb.position : target);
      customerLook.copy(manLook);
      return;
    }
    if (t <= 3.2) {
      manLook.copy(t < 0.6 || poked ? customerHead : funnel);
      customerLook.copy(pointed ?? manHead);
      return;
    }
    // The answer first, then round to us, happy.
    const thanking = t >= 7.6 && t < 9.2;
    customerLook.copy(pointed ?? (t < 7.6 ? bubbles.answer.group.position : thanking ? thanks : manHead));
    customerCue.heading = thanking ? 0.15 : facing;
    manLook.copy(pointed ?? (t >= 8.4 ? visitor : t < 7.4 ? bubbles.answer.group.position : funnel));
  };

  /** The orb leaves the question, fetches the points and comes back as the checked answer. */
  const answer = (target: Vector3, fade: number) => {
    const rise = ramp(t, 6, 7.1);
    from.copy(x.question).y += 0.26;
    if (t < 4.2) curve(orb.position, from, over.addVectors(from, target).multiplyScalar(0.5).setY(Math.max(from.y, target.y) + 0.7), target, ramp(t, 3.2, 4.2));
    else curve(orb.position, target, over.set(centre.x, centre.y + side * 1.1, 0.2), x.docked, rise);
    orb.visible = t > 3.2 && t < 7;
    orb.scale.setScalar(t < 5.2 ? 0.05 : lerp(0.05, 0.09, ramp(t, 5.2, 6)) * (1 - ramp(t, 6.5, 7)));
    const bounce = t > 7.2 && t < 7.6 ? Math.sin((t - 7.2) * Math.PI * 2.5) * 0.08 : 0;
    bubbles.answer.group.position.copy(rise < 1 ? orb.position : x.docked);
    bubbles.answer.group.scale.setScalar(Math.max(0.001, ramp(t, 6.4, 7.1) + bounce));
    bubbles.answer.fade(t > 6.4 ? fade : 0);
    bubbles.question.group.position.copy(x.question);
    bubbles.question.group.scale.setScalar(Math.max(0.001, pop(t / 0.5)));
    bubbles.question.fade(lerp(lerp(1, 0.4, ramp(t, 3.2, 3.7)), 0.25, ramp(t, 7, 7.2)) * fade);
  };

  return {
    scene,
    still: 7.9,
    view: compact
      ? { center: [0, 1.38, 0], width: 3.08, height: 3.85, pitch: 0.08 }
      : { center: [0, 1.22, 0], width: 4.96, height: 3.1, pitch: 0.08 },
    poke() {
      t = 0;
      poked = true;
      cube.ask(++corner);
    },
    update(dt, { pointer, ray }) {
      const before = t;
      t += dt;
      clock += dt;
      if (poked && before < SKIP_FROM && t >= SKIP_FROM) t += SKIP_TO - SKIP_FROM;
      if (t >= LOOP) {
        t -= LOOP;
        if (!poked) loop += 1;
        poked = false;
        cube.ask(corner);
      }
      const passed = (at: number) => before < at && t >= at;
      const fade = 1 - ramp(t, 9.2, 9.9);

      feed.points(t, loop, poked, fade, dt);

      // The search, the orb and the answer.
      const since = t - 4.2;
      cube.update(clock, since, clamp((t - 5.2) / 0.8, 0, 1), fade, ray);
      const target = cube.group.localToWorld(palm.copy(cube.query));
      answer(target, fade);

      manCue.hands![0] = feed.reach(t, poked);
      customerCue.hands![1] = t < 4.2 ? asking : null;
      const happy = t > 7.2 && t < 9.4;
      manCue.mood = happy ? 'glad' : 'calm';
      customerCue.mood = happy ? 'glad' : 'calm';
      if (passed(7.65)) customer.nod();
      if (passed(8.4)) man.nod();
      customerCue.heading = facing;
      looks(pointer, target);
      man.update(dt, manCue);
      customer.update(dt, customerCue);

      feed.paper(t, poked);
    },
  };
};
