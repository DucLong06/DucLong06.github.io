/**
 * stations/projects — four working dioramas in a row. Long walks along the
 * front and sets each one going; the camera rests on one at a time.
 */
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { route } from '../../motion';
import type { CreateStation, Shot } from '../../types';
import { createAlqac } from './alqac';
import { createBooking } from './booking';
import { createMaterials } from './common';
import { createFace } from './face';
import { createTechleague } from './techleague';

const AT = [-3.6, -1.2, 1.2, 3.6];
const IDS = ['project-techleague', 'project-booking-duongcam-art', 'project-face-detection-ml-system', 'project-alqac-2023'];
const which = (p: number) => (p < 0.255 ? 0 : p < 0.505 ? 1 : p < 0.755 ? 2 : 3);

export const create: CreateStation = (kit) => {
  const root = new Group();
  const mats = createMaterials(kit);
  const sets = [createTechleague, createBooking, createFace, createAlqac].map((make) => make(kit, mats));
  const unseen = new MeshBasicMaterial();
  const hotspots = sets.map((set, i) => {
    set.group.position.x = AT[i];
    const proxy = new Mesh(new BoxGeometry(1.5, 1.6, 1.2), unseen);
    proxy.position.set(AT[i], 0.9, -0.1);
    proxy.visible = false;
    root.add(set.group, proxy);
    return { id: IDS[i], object: proxy };
  });

  // Two equal shots per diorama, so the camera rests.
  // `aside` moves the camera left, so that Long stands clear of the panel; `near` comes closer.
  const view = (i: number, aside = 0, near = 1) => ({
    center: [AT[i] - (kit.compact ? 0.3 : 0.15) - aside, kit.compact ? 1 : 1.1, 0.1] as [number, number, number],
    width: 2.5 * near, height: (kit.compact ? 2.6 : 2.05) * near,
    yaw: [0.3, 0.26, 0.34, 0.24][i], pitch: i === 1 ? 0.36 : 0.22,
  });
  const first = view(0, kit.compact ? 0.12 : 0.28, 1.04);
  const heads = view(2, kit.compact ? -0.12 : 0, 0.92);
  // The last one is framed tighter on its right, so the rack of the one before stays out.
  const last = { ...view(3), center: [AT[3] - 0.26, kit.compact ? 1 : 1.13, 0.1] as [number, number, number], width: kit.compact ? 2.55 : 2.18, height: kit.compact ? 2.75 : 1.95 };
  const shots: Shot[] = [
    { at: 0, view: first }, { at: 0.215, view: first },
    { at: 0.285, view: view(1) }, { at: 0.465, view: view(1) },
    { at: 0.535, view: heads }, { at: 0.715, view: heads },
    { at: 0.785, view: last }, { at: 0.965, view: last },
    // a step aside as he comes forward to leave
    { at: 1, view: kit.compact ? last : { ...last, center: [AT[3] - 0.42, 1.13, 0.1], width: 2.35 } },
  ];

  const walk = route([
    { t: 0, x: -4.4, z: 1.25, heading: 2.1 },
    { t: 0.025, x: -4.58, z: 0.86, heading: 1.2 },
    { t: 0.228, x: -4.58, z: 0.86, heading: 1.2 },
    { t: 0.25, x: -3.5, z: 1.4 },
    { t: 0.275, x: -2.14, z: 0.9, heading: 1.3 },
    { t: 0.466, x: -2.14, z: 0.9, heading: 1.3 },
    { t: 0.493, x: -0.9, z: 1.4 },
    { t: 0.522, x: 0.34, z: 0.48, heading: 1.9 },
    { t: 0.716, x: 0.34, z: 0.48, heading: 1.9 },
    { t: 0.735, x: 0.4, z: 1.3 },
    // Up to the left side of the last one, where the first book and the cup are.
    { t: 0.752, x: 2.4, z: 1.2 },
    { t: 0.767, x: 2.58, z: 0.55, heading: 0.6 },
    { t: 0.962, x: 2.58, z: 0.55, heading: 0.6 },
    { t: 0.98, x: 2.62, z: 1.2 },
    { t: 1, x: 2.8, z: 1.25, heading: 0 },
  ].map((point) => ({ ...point, t: point.t * 20 })));   // route() reads its pace in seconds

  const palmAt = new Vector3();
  let here = 0;
  const palm = (side: 0 | 1) => { kit.long.palm(side, palmAt).x -= AT[here]; return palmAt; };

  return {
    root,
    seconds: 20,
    still: 0.12,
    shots,
    hotspots,
    direct({ p, t }, out) {
      const i = which(p);
      walk(t, out);
      out.at.x -= AT[i];
      sets[i].direct(p, out);
      out.at.x += AT[i];
      out.look.x += AT[i];
      for (const goal of out.hands) if (goal) goal.at.x += AT[i];
    },
    update(frame) {
      // Each plays its own part of the story, and rests at an end outside it.
      sets.forEach((set, i) => { here = i; set.update(frame, palm); });
    },
    focus: (p) => IDS[which(p)],
  };
};
