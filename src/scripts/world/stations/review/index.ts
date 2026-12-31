/**
 * stations/review — the GitLab Bot. A merge request rides in; the robot's beam
 * finds the bad line, the line is pulled out and replaced, then the card is stamped.
 */
import { BoxGeometry, BufferAttribute, BufferGeometry, Color, Group, Mesh, MeshBasicMaterial, Plane, Vector3 } from 'three';
import { drop, phase, reach, ring } from '../../motion';
import { createLever, glow } from '../../shapes';
import type { CreateStation, Frame, Shot } from '../../types';
import { createBars } from './bars';
import { createCard } from './card';
import { farHand, nearHand } from './hands';
import { directLong, FIVE_N, leverAngle, PIVOT } from './long';
import { createRobot } from './robot';
import { createConveyor } from './set';
import { createStamp } from './stamp';
import { AT, BAD, CARD, cardX, lineH, onCard, press, readAt, robotX, robotZ, rock, SECONDS, BELT_Y } from './timeline';

type Spot = [at: number, x: number, y: number, width: number, height: number, yaw: number];
const shots = (list: Spot[]): Shot[] => list.map(([at, x, y, width, height, yaw]) => ({ at, view: { center: [x, y, 0], width, height, yaw, pitch: 0.12 } }));
const WIDE = shots([
  // From the right at first, so that Long stands beside the card; then round to the lever.
  [0, -1.7, 1.35, 4, 2.7, 0.62], [0.07, -1.68, 1.35, 3.6, 2.7, -0.2], [0.09, -1.68, 1.35, 3.6, 2.7, -0.2],
  [0.2, -1.33, 1.52, 3.4, 2.45, -0.06], [0.34, -1.33, 1.52, 3.4, 2.45, -0.06],
  [0.45, -0.05, 1.15, 3.1, 2.4, -0.14], [0.62, -0.05, 1.15, 3.1, 2.4, -0.14],
  [0.73, 1.7, 1.6, 3.1, 2.7, 0.12], [0.83, 1.7, 1.6, 3.1, 2.7, 0.12],
  [0.91, 1.72, 1.4, 3.1, 2.4, 0.2], [1, 1.72, 1.4, 3.1, 2.4, 0.2],
]);
const PHONE = shots([
  [0, -1.5, 1.4, 3.6, 2.6, 0.6], [0.07, -1.75, 1.4, 2.8, 2.6, -0.2], [0.09, -1.75, 1.4, 2.8, 2.6, -0.2],
  [0.2, -1.45, 1.5, 2.75, 2.3, -0.04], [0.34, -1.45, 1.5, 2.75, 2.3, -0.04],
  [0.45, 0.24, 1.2, 3.1, 2.6, 0], [0.62, 0.24, 1.2, 3.1, 2.6, 0],
  [0.73, 1.8, 1.65, 2.4, 2.6, 0.12], [0.83, 1.8, 1.65, 2.4, 2.6, 0.12],
  [0.91, 1.86, 1.4, 2.75, 2.3, 0.2], [1, 1.86, 1.4, 2.75, 2.3, 0.2],
]);

export const create: CreateStation = (kit) => {
  const { colors } = kit;
  const root = new Group();
  const conveyor = createConveyor(kit);
  const card = createCard(kit);
  const robot = createRobot(kit);
  const bars = createBars(kit);
  const stamp = createStamp(kit);
  const lever = createLever(colors);
  lever.object.position.copy(PIVOT);
  const leverShadow = kit.blob(0.26);
  leverShadow.position.set(PIVOT.x, 0.008, PIVOT.z);
  root.add(conveyor.group, card.group, robot.group, bars.group, stamp.group, lever.object, leverShadow);

  // The beam: a fan from the eyes to the line being read, and a bright edge on it.
  const corners = new Float32Array(9);
  const fan = new BufferGeometry().setAttribute('position', new BufferAttribute(corners, 3));
  const beamLook = glow(colors.accent, 1, 0.22);
  beamLook.depthWrite = false;
  const beam = new Mesh(fan, beamLook);
  beam.frustumCulled = false;
  const scanLook = glow(colors.accent, 2, 0.75);
  const scan = new Mesh(new BoxGeometry(1.04, 0.012, 0.004), scanLook);
  // The visitor's own bug, and the proxy that makes the robot clickable.
  const bug = new Mesh(new BoxGeometry(0.4, 0.06, 0.05), glow(colors.stop, 1.6));
  const proxy = new Mesh(new BoxGeometry(0.8, 1.2, 0.5), new MeshBasicMaterial());
  proxy.visible = false;
  root.add(beam, scan, bug, proxy);

  const lamp = { at: new Vector3(), color: new Color(), intensity: 0, distance: 3.5 };
  const coral = new Color(colors.stop);
  const cool = new Color(colors.cobalt);
  const eye = new Vector3();
  const watch = new Vector3();
  const near = new Vector3();
  const far = new Vector3();
  const facing = new Vector3();
  const towards = new Vector3(0, -0.15, 1).normalize();
  const fiveFacing = FIVE_N.clone().negate();
  const target = new Vector3();
  const hovered = new Vector3();
  const plane = new Plane();
  let bugAt = -10;

  /** The point of the card under the pointer, or null. */
  const pointed = ({ ray, t }: Frame): Vector3 | null => {
    if (!ray) return null;
    onCard(target, t, 0, CARD.height / 2, 0);
    plane.setFromNormalAndCoplanarPoint(facing.set(0, Math.sin(CARD.lean), Math.cos(CARD.lean)), target);
    if (!ray.intersectPlane(plane, hovered)) return null;
    return Math.abs(hovered.x - target.x) < CARD.width / 2 && Math.abs(hovered.y - target.y) < CARD.height / 2 ? hovered : null;
  };

  return {
    root,
    seconds: SECONDS,
    still: 0.5,
    shots: kit.compact ? PHONE : WIDE,
    hotspots: [{ id: 'bug', object: proxy }],
    lamp,

    direct(frame, out) {
      directLong(frame.t, out, lever.grip);
      const at = frame.active ? pointed(frame) : null;
      if (at && out.walk < 0.1) out.look.copy(at);
    },

    update(frame) {
      const { t, time } = frame;
      const x = cardX(t);
      lever.set(leverAngle(t));
      conveyor.update(x + 1.9, time, reach(phase(t, 14.1, 15.6)));
      card.group.position.set(x, BELT_Y - press(t), CARD.z);
      card.group.rotation.x = -(CARD.lean - rock(t));
      // It lifts a little on the hit.
      card.group.position.y += 0.02 * Math.max(0, 1 - Math.abs(t - AT.crack - 0.1) * 8);
      card.update(t);
      bars.update(t);
      stamp.update(t);

      robot.group.position.set(robotX(t), 0, robotZ(t));
      proxy.position.set(robotX(t), 1.6, robotZ(t));

      // The visitor's bug drops on the card and the beam burns it off.
      const since = time - bugAt;
      const bugged = since >= 0 && since < 1.8;
      bug.visible = bugged;
      if (bugged) {
        onCard(bug.position, t, 0.05, 0.33 + drop(since, 0.8, 0.3), 0.1);
        bug.rotation.z = ring(since - 0.4, 0.2, 3, 5);
        const burn = phase(since, 1.0, 1.8);
        bug.scale.set(1 - burn, 1 + Math.sin(since * 50) * 0.2 * burn, 1);
        card.hideCheck();
      }

      // What the robot reads and watches.
      const reading = t > readAt(0) - 0.15 && t < 5.4;
      const burning = bugged && since > 0.5;
      const line = t < readAt(BAD) ? Math.max(0, Math.min(3, Math.floor((t - readAt(0)) / 0.47))) : BAD;
      const before = line === BAD ? 3 : Math.max(0, line - 1);
      const h = lineH(before) + (lineH(line) - lineH(before)) * reach(phase(t, readAt(line), readAt(line) + 0.18));
      onCard(watch, t, 0, h, CARD.depth / 2 + 0.03);
      if (burning) watch.copy(bug.position);
      const hover = frame.active ? pointed(frame) : null;
      if (hover) watch.copy(hover);
      else if (!reading && !burning) {
        if (t > AT.snap && t < AT.bin + 0.5) watch.copy(bars.coral);
        else if (t > 13.8) watch.set(0.95, 1.65, 0.85);
        else onCard(watch, t, 0, 0.5, 0);
      }
      const glad = t > AT.lift && !bugged;
      robot.face({
        time,
        narrow: reading ? 0.25 + 0.75 * reach(phase(t, AT.crack, AT.crack + 0.2)) : burning ? 0.8 : 0,
        glad,
        watch,
        lean: 0.14 * (reach(phase(t, 2, 2.5)) - reach(phase(t, 5, 5.5))) + ring(t - AT.stamp, 0.2, 2, 4),
        sway: ring(t - AT.five, -0.07, 1.4, 2.2),
      });

      nearHand(near, t, time);
      farHand(far, t, time);
      robot.arm(0, near, t > 14 ? fiveFacing : towards, 0.45);
      robot.arm(1, far, towards, 0.45);

      beam.visible = scan.visible = reading || burning;
      if (beam.visible) {
        robot.head.updateWorldMatrix(false, false);
        eye.set(0, 0, 0.26).applyQuaternion(robot.head.quaternion).add(robot.head.position).add(robot.group.position);
        const hot = burning || t > AT.crack;
        beamLook.color.set(hot ? colors.stop : colors.accent).multiplyScalar(1.3);
        scanLook.color.set(hot ? colors.stop : colors.accent).multiplyScalar(2);
        if (burning) {
          corners.set([eye.x, eye.y, eye.z, bug.position.x - 0.2, bug.position.y, bug.position.z, bug.position.x + 0.2, bug.position.y, bug.position.z]);
          scan.position.copy(bug.position).y -= 0.05;
          scan.scale.x = 0.4;
        } else {
          onCard(target, t, -0.52, h, CARD.depth / 2 + 0.04);
          corners.set([eye.x, eye.y, eye.z, target.x, target.y, target.z, target.x + 1.04, target.y, target.z]);
          onCard(scan.position, t, 0, h - 0.04, CARD.depth / 2 + 0.035);
          scan.scale.x = 1;
        }
        fan.attributes.position.needsUpdate = true;
      }

      // One point light: coral over the fault, cobalt elsewhere, a flash at the stamp.
      const alarm = (t > AT.crack && t < AT.catch + 0.8) || bugged;
      lamp.at.set(alarm ? (t > AT.toss ? bars.coral.x : x + 0.2) : x, 1.45, 0.75);
      lamp.color.copy(alarm ? coral : cool);
      lamp.intensity = alarm ? 2.6 : 1.4 + (t > AT.stamp ? 2.2 * Math.exp(-(t - AT.stamp) * 4) : 0);
    },

    press(id, { time }) {
      if (id === 'bug' && time - bugAt > 1.8) bugAt = time;
    },
  };
};
