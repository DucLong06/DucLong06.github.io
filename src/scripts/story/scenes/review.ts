/** review — a bot reads a merge request, finds the security bug, sees it fixed and approves it. */
import { MathUtils, Scene, Vector3 } from 'three';
import { createActor, type Cue, type HandGoal } from '../../stage/actor';
import { createFigure } from '../../stage/figure';
import { addLighting } from '../../stage/lighting';
import { handRotation } from '../../stage/poses';
import { pop, ramp } from '../kit';
import type { CreateScene, Input } from '../types';
import { createCode, PITCH, ROWS, rowY, type Layout } from './review-code';
import { createMarks } from './review-marks';
import { createRobot } from './review-robot';
import { beamLine, DOUBLE, fixed, LINES, pushed, SINGLE } from './review-timeline';

const { clamp, lerp } = MathUtils;
const LOOP = 10;
const LEAVE = 0.4;

export const create: CreateScene = (kit) => {
  const { colors, compact, random } = kit;
  const scene = new Scene();
  const lights = addLighting(scene, colors, 2.4);

  const layout: Layout = compact
    ? { centre: new Vector3(0.4, 1.45, -0.25), width: 1.4, left: -0.22, code: 0.8, queue: 2 }
    : { centre: new Vector3(0.25, 1.3, -0.25), width: 1.8, left: -0.57, code: 1.15, queue: 3 };
  const manX = compact ? -0.86 : -1.35;
  const heading = compact ? 0.5 : 0.55;
  const botX = compact ? 1.18 : 1.5;
  const wrist = compact ? { x: -0.38, low: 1.05, high: 1.6 } : { x: -0.85, low: 1.05, high: 1.62 };
  const stickerAt = new Vector3(compact ? 0.83 : 0.88, compact ? 0.85 : 0.7, -0.18);
  const pillAt = compact ? new Vector3(0.4, 2.45, -0.2) : new Vector3(0.25, 2.3, -0.2);

  const code = createCode(scene, kit, layout);
  const marks = createMarks(scene, colors, pillAt, layout.code);
  const robot = createRobot(scene, colors);
  robot.group.rotation.y = -0.5;
  robot.group.scale.setScalar(1.2);

  const actor = createActor(createFigure(), random);
  actor.figure.root.position.set(manX, 0, 0.1);
  actor.figure.root.rotation.y = heading;
  scene.add(actor.figure.root);
  lights.glow.position.set(manX + 0.45, 1.5, 0.55);
  // One pool of light as the floor under all three: him, the screen and the robot.
  lights.pool.position.x = (manX + botX) / 2;
  lights.pool.scale.set(compact ? 1.2 : 1.6, 1.2, 1);

  const middle = layout.left + layout.code / 2;
  const hand: HandGoal = { at: new Vector3(), turn: handRotation(1, new Vector3(0, -1, 0), new Vector3(0.95, 0, -0.31)), speed: 8 };
  // An open palm towards the sticker, elbow bent.
  const presenting: HandGoal = { at: new Vector3(0.36, 0.2, 0.21), space: 'chest', turn: handRotation(1, new Vector3(0, 1, 0), new Vector3(0.85, 0, 0.52)) };
  const look = new Vector3();
  const glance = new Vector3();
  const watch = new Vector3();
  const visitor = new Vector3(0, 1.5, 6);
  const cue: Cue = { look, hands: [null, null], heading, mood: 'calm' };

  let t = 0;
  let clock = 0;
  let leaving = 0;
  let request = 0;
  let script = SINGLE;
  let botY = rowY(layout, 0);
  /** this frame's moment, shared by the parts below */
  const now = { u: 0, gone: 0, jolt: 0, scroll: 0, y: botY, alarm: false, opening: false, fixing: 0 };

  const restart = (next: typeof SINGLE) => {
    t = 0;
    leaving = 0;
    request += 1;
    script = next;
  };

  /** The row under the ray, or -1. Lines below a fix sit between the usual places. */
  const rowUnder = ({ ray }: Input): number => {
    if (!ray) return -1;
    ray.at((layout.centre.z - ray.origin.z) / ray.direction.z, watch);
    if (watch.x < layout.left - 0.05 || watch.x > layout.left + layout.code + 0.05) return -1;
    const under = (rowY(layout, 0) - watch.y) / PITCH;
    for (let k = 0; k < LINES; k++) {
      const row = k - now.scroll + pushed(script, t, k);
      if (Math.abs(row - under) < 0.5 && row > -0.25 && row < ROWS - 0.75) return row;
    }
    return -1;
  };

  /** Comments, and the bands behind each red line and its fix. */
  const comments = () => {
    now.alarm = now.opening = false;
    now.fixing = 0;
    marks.comments.forEach(({ group, fade }, i) => {
      const bad = script.bad[i];
      const d = bad ? (t - bad.at) * bad.speed : -1;
      const row = bad ? bad.line - now.scroll + pushed(script, t, bad.line) : 0;
      const inside = clamp(Math.min(row + 0.5, ROWS - 0.5 - row) * 2, 0, 1);
      const lineY = rowY(layout, row);
      const diff = bad ? fixed(bad, t) : 0;
      now.alarm ||= d >= 0 && d < 0.9;
      if (d > 0.9 && d < 2.2) now.fixing = Math.max(now.fixing, diff);
      now.opening ||= d >= 0.3 && d < 0.7;
      group.position.set(0.68, lineY + now.gone * 0.5, -0.12);
      group.scale.setScalar(Math.max(0.001, pop((d - 0.3) / 0.3) * inside));
      fade(d > 0.3 && inside > 0 ? 1 - now.gone : 0);
      const red = marks.stopBands[i];
      red.visible = d > 0 && diff < 1 && inside > 0.5;
      red.position.set(middle, lineY, layout.centre.z + 0.004);
      const fix = marks.fixBands[i];
      fix.visible = diff > 0 && inside > 0.5 && now.gone < 0.5;
      fix.scale.x = Math.max(0.001, diff);
      fix.position.set(middle - (layout.code / 2) * (1 - diff), lineY - PITCH / 2 + now.gone * 0.5, layout.centre.z + 0.004);
    });
  };

  /** The sticker lands, the pill turns, a ring runs out of it. */
  const approval = () => {
    const { u, gone } = now;
    const land = clamp((u - 7.15) / 0.25, 0, 1) ** 2;
    const { group: sticker, fade } = marks.sticker;
    sticker.position.copy(stickerAt).y += gone * 0.5 + now.jolt;
    sticker.scale.setScalar(lerp(1.7, 1, land));
    sticker.rotation.z = lerp(-0.3, -0.12, land);
    fade(u > 7.15 ? Math.min(1, (u - 7.15) / 0.1) * (1 - gone) : 0);
    const approved = u > 7.5 && u < 9.2;
    marks.pill.skin.color.set(approved ? colors.accent : colors.lineStrong);
    marks.pill.title.color.set(approved ? colors.bg : colors.text);
    marks.pill.branch.color.set(approved ? colors.bg : '#FFFFFF');   // tints the drawn icon
    const ran = clamp((u - 7.5) / 0.6, 0, 1);
    marks.pill.ring.mesh.scale.set(1 + ran * 0.5, 1 + ran * 1.6, 1);
    marks.pill.ring.fade(ran > 0 && ran < 1 ? 1 - ran : 0);
  };

  const bot = (dt: number, input: Input) => {
    const { u, y } = now;
    const stamping = ramp(u, 6.95, 7.2) * (1 - ramp(u, 7.5, 8));
    const centreY = compact ? 1.35 : 1.22;
    botY = MathUtils.damp(botY, clamp(y, centreY - 0.1, centreY + 0.7), 10, dt);
    robot.group.position.set(
      lerp(botX, stickerAt.x + 0.3, stamping),
      lerp(botY, stickerAt.y + 0.25, stamping) + Math.sin(clock * Math.PI * 2.2) * 0.02,
      0.2,
    );
    const hovered = now.opening ? -1 : rowUnder(input);
    marks.hover.visible = hovered >= 0;
    if (hovered >= 0) marks.hover.position.set(middle, rowY(layout, hovered), layout.centre.z + 0.006);
    if (hovered >= 0) watch.set(middle, rowY(layout, hovered), layout.centre.z);
    else if (stamping > 0.5) watch.copy(stickerAt);
    else watch.set(middle, y, layout.centre.z);
    const blink = Math.max(0, 1 - Math.abs((clock % 3.1) - 2.9) * 12);
    robot.face({ blink, narrow: now.alarm ? 1 : 0, glad: u > 7.5 && u < 9.4, watch });
    robot.beam(t > 0.9 && t < script.arrive[LINES - 1] + 0.3 && !leaving && stamping === 0, layout.left, y, layout.centre.z + 0.012);
  };

  /** He follows the line with a hand, shows off the sticker, then looks at us. */
  const operator = (dt: number, { pointer }: Input) => {
    const { u, y, fixing } = now;
    const reading = t > 0.2 && u < 7.5;
    hand.at.set(wrist.x + fixing * 0.05, clamp(t < 1.1 ? rowY(layout, 0) : y - fixing * PITCH / 2, wrist.low, wrist.high), 0.12);
    cue.hands![1] = leaving ? null : reading ? hand : u >= 7.5 && u < 8.8 ? presenting : null;
    cue.mood = now.alarm ? 'alert' : u > 7.5 && u < 9.4 ? 'glad' : 'calm';
    if (u > 7.6 && u < 8.8) look.copy(pointer ? glance.copy(pointer).setZ(pointer.z + 1) : visitor);
    else if (u >= 7.1 && u <= 7.6) look.copy(stickerAt);
    else look.set(middle, y, layout.centre.z);
    actor.update(dt, cue);
  };

  return {
    scene,
    still: 8.1,
    view: compact
      ? { center: [0.14, 1.35, 0], width: 3.04, height: 3.8, yaw: -0.1, pitch: 0.1, fog: [0.4, 3.6] }
      : { center: [0.12, 1.22, 0], width: 4.96, height: 3.1, yaw: -0.12, pitch: 0.1, fog: [0.4, 3.6] },
    poke() { if (!leaving) leaving = 0.001; },
    update(dt, input) {
      const before = t;
      clock += dt;
      if (leaving) {
        leaving += dt;
        if (leaving >= LEAVE) restart(DOUBLE);
      } else {
        t += dt;
        if (t >= LOOP + script.delay) restart(SINGLE);
      }
      const u = t - script.delay;
      const beam = beamLine(script, t);
      now.u = u;
      now.gone = Math.max(clamp((u - 8.8) / 0.8, 0, 1) ** 2, clamp(leaving / LEAVE, 0, 1) ** 2);
      now.jolt = u > 7.4 ? -0.015 * Math.max(0, 1 - (u - 7.4) / 0.2) : 0;
      now.scroll = clamp(beam - 5, 0, 5);
      now.y = rowY(layout, beam - now.scroll + pushed(script, t, beam));
      const step = Math.max(ramp(t, 0, 0.8), leaving / LEAVE);
      code.update({ script, t, beam, scroll: now.scroll, step, gone: now.gone, jolt: now.jolt, request });
      comments();
      approval();
      if (before - script.delay < 7.5 && u >= 7.5) actor.nod();
      bot(dt, input);
      operator(dt, input);
    },
  };
};
