/**
 * stations/contact — Long smooths a letter on a standing table, folds it into a
 * paper plane, throws it to a far light, and waves.
 */
import { BoxGeometry, CylinderGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, Quaternion, SphereGeometry, Vector3 } from 'three';
import { addMesh } from '../../../stage/add-mesh';
import { follow, phase, reach, spring, type Follow } from '../../motion';
import { bake, block, glow, Instances, plate, solid } from '../../shapes';
import type { CreateStation, Shot, View } from '../../types';
import { createFlight, RELEASE } from './flight';
import { createLetter } from './letter';
import { createLong, FACING, from, THROWING, TOP, UP } from './long';
import { createMailbox } from './mailbox';

export const create: CreateStation = (kit) => {
  const { colors } = kit;
  const root = new Group();
  const forward = new Vector3(Math.sin(FACING), 0, Math.cos(FACING));
  const across = new Vector3().crossVectors(forward, UP);       // flat +x, to Long's right
  const flat = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(across, forward, UP));
  const centre = from(FACING, 0.4, 0, TOP + 0.012);

  // The standing table.
  const table = new Group();
  table.position.set(centre.x, 0, centre.z);
  table.rotation.y = FACING;
  const wood = solid(colors.metal, 0.6, 0.2);
  const steel = solid(colors.metal, 0.4, 0.5);
  block(table, wood, [0.66, 0.045, 0.48], [0, TOP - 0.025, 0.02], 0.018);
  block(table, glow(colors.accent, 1.3), [0.6, 0.012, 0.008], [0, TOP - 0.03, 0.262], 0);
  addMesh(table, new CylinderGeometry(0.035, 0.045, TOP - 0.08, 20), steel, [0, TOP / 2, 0.08]);
  addMesh(table, new CylinderGeometry(0.19, 0.21, 0.04, 32), steel, [0, 0.02, 0.08]);
  addMesh(table, new SphereGeometry(0.055, 16, 12), steel, [0, TOP - 0.07, 0.08]);
  bake(table);
  const shadow = kit.blob(0.45);
  shadow.position.set(centre.x, 0.008, centre.z);
  root.add(table, shadow);

  const letter = createLetter(colors);
  const spare = createLetter(colors);
  spare.fold({ corner: [0, 0], half: 0, wing: [0, 0], curl: 0, ripple: 0 });
  const mailbox = createMailbox(colors);
  const trail = new Instances(new SphereGeometry(1, 8, 6), glow(colors.warm, 1.7), 28);
  (trail.material as MeshBasicMaterial).fog = false;
  root.add(letter.group, spare.group, mailbox.group, trail);

  // Where the plane leaves the hand, and the line to the light.
  const release = from(THROWING, 0.4, -0.27, 1.66);
  const aim = new Vector3(Math.sin(THROWING), 0.22, Math.cos(THROWING)).normalize();
  const flight = createFlight(release, aim);
  const long = createLong({ letter, flight, flat, centre, forward, across, aim, release });
  const { foldAt } = long;

  // ─── The plane ──────────────────────────────────────────────────────────────
  const nose = new Vector3();
  const side = new Vector3();
  const lift = new Vector3();
  const basis = new Matrix4();
  const inHand = new Quaternion();
  const flying = new Quaternion();
  const ahead = new Vector3();
  const after = new Vector3();
  const bank = new Quaternion();
  const facingAlong = (dir: Vector3, roll: number, out: Quaternion) => {
    nose.copy(dir).normalize();
    side.crossVectors(nose, UP).normalize();
    lift.crossVectors(side, nose);
    out.setFromRotationMatrix(basis.makeBasis(side, nose, lift));
    return out.premultiply(bank.setFromAxisAngle(nose, roll));
  };
  facingAlong(aim, 0, inHand);
  const planeSpot = new Vector3();
  const step = new Vector3();

  // ─── Pointer ────────────────────────────────────────────────────────────────
  const hoverState: Follow = { x: 0, v: 0 };
  const proxy = new Mesh(new BoxGeometry(0.5, 0.16, 0.5), new MeshBasicMaterial());
  proxy.visible = false;
  root.add(proxy);
  // The envelope mark on the floor in front of the table.
  const mark = plate(0.5, 0.012, glow(colors.accent, 1, 0.7), 0.006);
  mark.rotation.set(-Math.PI / 2, 0, FACING);
  mark.position.copy(from(FACING, 0.8, 0, 0.01));
  root.add(mark);

  const view = (center: [number, number, number], width: number, height: number, yaw: number, pitch: number): View => ({ center, width, height, yaw, pitch });
  const close: [number, number, number] = [centre.x - 0.1, 1.2, centre.z - 0.06];
  const shots: Shot[] = kit.compact ? [
    { at: 0, view: view(close, 1.4, 1.35, 0.35, 0.5) },
    { at: 0.13, view: view(close, 1.3, 1.25, 0.25, 0.62) },
    { at: 0.43, view: view(close, 1.3, 1.25, 0.1, 0.55) },
    { at: 0.56, view: view([-0.7, 1.4, 0.4], 1.7, 1.8, 0.05, 0.08) },
    { at: 0.72, view: view([0.9, 1.65, -1.4], 3.6, 3.2, -0.3, 0.05) },
    { at: 0.95, view: view([0.05, 1.55, -0.6], 2.6, 2.5, -0.34, 0.05) },
    { at: 1, view: view([0.05, 1.55, -0.6], 2.6, 2.5, -0.34, 0.05) },
  ] : [
    { at: 0, view: view(close, 1.8, 1.6, 0.35, 0.42) },
    { at: 0.13, view: view(close, 1.55, 1.35, 0.25, 0.6) },
    { at: 0.43, view: view(close, 1.55, 1.35, 0.1, 0.52) },
    { at: 0.56, view: view([-0.55, 1.4, 0.35], 2.3, 2.1, 0.05, 0.08) },
    { at: 0.72, view: view([1.0, 1.75, -1.6], 4.4, 3.6, -0.28, 0.04) },
    { at: 0.95, view: view([0.3, 1.6, -0.7], 3.6, 2.9, -0.34, 0.05) },
    { at: 1, view: view([0.3, 1.6, -0.7], 3.6, 2.9, -0.34, 0.05) },
  ];

  const lamp = { at: from(FACING, 0.3, 0.5, 1.7), color: glow(colors.warm).color, intensity: 0.6, distance: 3 };
  const planeAt = new Vector3();

  return {
    root,
    seconds: 12,
    still: 0.35,
    shots,
    lamp,
    hotspots: [{ id: 'email', object: proxy }],
    direct: long.direct,
    update({ p, time, dt, hover }) {
      const lifting = follow(hoverState, hover === 'email' ? 1 : 0, 10, dt);
      letter.fold(foldAt(p, lifting));
      letter.shine(0.1 + 0.6 * phase(p, RELEASE, 0.66));
      const plane = letter.group;
      if (p < 0.445) {
        plane.position.copy(centre);
        plane.quaternion.copy(flat);
      } else if (p < RELEASE) {
        // picked up: it rides on the fingers and tips towards the light
        const taken = reach(phase(p, 0.445, 0.485));
        planeAt.copy(kit.long.palm(0, planeSpot));
        planeAt.y += 0.035;
        plane.position.lerpVectors(centre, planeAt, taken);
        plane.quaternion.slerpQuaternions(flat, inHand, taken);
      } else {
        flight.at(p, time, plane.position);
        ahead.subVectors(flight.at(Math.min(1, p + 0.012), time, after), plane.position);
        if (p > 0.84 || ahead.lengthSq() < 1e-6) ahead.set(1, 0.05, -0.25 + 0.2 * Math.sin(time * 0.9));
        const u = flight.flown(p);
        facingAlong(ahead, Math.sin(u * Math.PI * 2) * 0.55 + 0.35 * reach(phase(u, 0, 0.3)), flying);
        plane.quaternion.slerpQuaternions(inHand, flying, reach(phase(p, RELEASE, 0.625)));
        plane.position.y += Math.sin(time * 1.3) * 0.01;
      }
      // a touch larger once it is far, so that it never gets lost
      plane.scale.setScalar(1 + 0.6 * reach(phase(p, 0.64, 0.82)));
      proxy.position.copy(plane.position);

      // the trail: beads left where the plane has just been
      for (let i = 0; i < 28; i++) {
        const was = p - 0.006 - i * 0.0055;
        const on = was > RELEASE + 0.004 && p < 0.93;
        if (on) flight.at(was, time, step);
        trail.put(i, on ? step : plane.position, null, on ? 0.022 * (1 - i / 28) * (1 - phase(p, 0.86, 0.93)) : 0);
      }
      trail.commit();
      mailbox.update(p, time);

      // a fresh sheet slides onto the table for the next one
      const next = spring((p - 0.9) * 12, 1.4, 0.75);
      spare.group.visible = p > 0.9;
      spare.group.position.copy(centre).addScaledVector(across, 0.5 * (1 - next));
      spare.group.quaternion.copy(flat);
    },
  };
};
