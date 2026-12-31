/**
 * registry.ts — where each station stands, how Long enters and leaves it, the
 * sky over it and how it is loaded. Also the stand-in a station starts from.
 */
import { BoxGeometry, CatmullRomCurve3, ConeGeometry, Group, IcosahedronGeometry, Mesh, Object3D, TorusGeometry, Vector3, type BufferGeometry, type Material, type Texture } from 'three';
import { addMesh } from '../stage/add-mesh';
import { route } from './motion';
import { glow, solid } from './shapes';
import type { CreateStation, Station, StationId, StationKit } from './types';

type Spot = [number, number];

export interface Place {
  id: StationId;
  /** origin and heading of station space in the world */
  x: number; z: number; heading: number;
  /** Long's feet at p = 0 and p = 1, in station space */
  enter: Spot; exit: Spot;
  compact?: { enter: Spot; exit: Spot };
  /** way points of the leg after this station, in its space */
  way: Spot[];
  horizon: string; zenith: string;
  load: () => Promise<{ create: CreateStation }>;
}

export const PLACES: Place[] = [
  { id: 'hero', x: 0, z: 0, heading: 0, enter: [0.72, 0.62], exit: [0.72, 0.62], way: [], horizon: '#2B3F8C', zenith: '#0D1126', load: () => import('./stations/hero') },
  { id: 'about', x: 6.5, z: 0.6, heading: -0.1, enter: [-1.1, 0.7], exit: [0.98, 0.85], way: [], horizon: '#31508F', zenith: '#0E1428', load: () => import('./stations/about') },
  { id: 'review', x: 16.5, z: -1, heading: 0.15, enter: [-2.45, 0.75], exit: [0.95, 0.85], way: [[3.6, 1]], horizon: '#2F4A86', zenith: '#0D1426', load: () => import('./stations/review') },
  { id: 'rag', x: 28, z: -2.5, heading: -0.1, enter: [-1.7, 0.9], exit: [-0.4, 1.4], way: [[-0.15, 0.45], [1.7, 0.4], [4.2, 2]], horizon: '#3A3A92', zenith: '#121030', load: () => import('./stations/rag') },
  { id: 'blacklist', x: 40.5, z: -0.5, heading: 0.15, enter: [-3.3, 1.2], exit: [-2.6, 2.7], compact: { enter: [-2, 1.2], exit: [-1.6, 2.3] }, way: [[4.2, 2.9]], horizon: '#1F4A7A', zenith: '#0A1526', load: () => import('./stations/blacklist') },
  { id: 'ocr', x: 49.8, z: -2.5, heading: -0.2, enter: [-1.75, 0.6], exit: [-1.75, 0.6], way: [[-1, 1.35], [2.2, 1.5]], horizon: '#4A4A6E', zenith: '#16162A', load: () => import('./stations/ocr') },
  { id: 'skills', x: 59, z: -1, heading: -0.15, enter: [-2.35, 1.45], exit: [2.3, 1.45], compact: { enter: [-1.55, 1.45], exit: [1.5, 1.45] }, way: [], horizon: '#35508F', zenith: '#0E1428', load: () => import('./stations/skills') },
  { id: 'research', x: 70.5, z: -0.5, heading: 0.15, enter: [-1.7, 1.5], exit: [-1.7, 1.5], way: [[2.8, 1.7]], horizon: '#233C9A', zenith: '#0B1030', load: () => import('./stations/research') },
  { id: 'projects', x: 82.5, z: -0.5, heading: 0, enter: [-4.4, 1.25], exit: [2.8, 1.25], way: [[4.8, 1.4]], horizon: '#3B4C94', zenith: '#10142C', load: () => import('./stations/projects') },
  { id: 'contact', x: 93.5, z: -2, heading: -0.3, enter: [-0.9, 0.45], exit: [-0.9, 0.45], way: [], horizon: '#4C67D6', zenith: '#16205A', load: () => import('./stations/contact') },
];

export const placeOf = (id: StationId): Place => PLACES.find((place) => place.id === id)!;

export const spots = (place: Place, compact: boolean): { enter: Spot; exit: Spot } => (compact && place.compact) || place;

const UP = new Vector3(0, 1, 0);
/** A floor point of a station's space, in the world. */
export const worldPoint = (place: Place, x: number, z: number, out: Vector3, y = 0): Vector3 =>
{
  out.set(x, y, z).applyAxisAngle(UP, place.heading);
  out.x += place.x;
  out.z += place.z;
  return out;
}

/** Frees everything drawn under `root`, except what carries `userData.shared`. */
export function disposeTree(root: Object3D): void {
  root.traverse((part) => {
    const mesh = part as Mesh;
    if (!mesh.geometry || part.userData.shared) return;
    if (!mesh.geometry.userData.shared) mesh.geometry.dispose();
    for (const material of ([] as Material[]).concat(mesh.material)) {
      if (material.userData.shared) continue;
      for (const value of Object.values(material)) {
        const texture = value as Texture | null;
        if (texture?.isTexture && !texture.userData.shared) texture.dispose();
      }
      material.dispose();
    }
    (mesh as Mesh & { isInstancedMesh?: boolean; dispose?: () => void }).dispose?.();
  });
}

const FORMS: Record<'box' | 'cone' | 'gem' | 'ring', () => BufferGeometry> = {
  box: () => new BoxGeometry(0.7, 0.7, 0.7),
  cone: () => new ConeGeometry(0.45, 0.8, 6),
  gem: () => new IcosahedronGeometry(0.45),
  ring: () => new TorusGeometry(0.4, 0.13, 16, 40),
};

/**
 * A stand-in station: plinth, one tinted shape, the right way in and out, three
 * shots. Each stations/<id>/index.ts starts as this and is then replaced.
 */
export function placeholder(kit: StationKit, id: StationId, form: keyof typeof FORMS, seconds: number, still: number): Station {
  const place = placeOf(id);
  const { enter, exit } = spots(place, kit.compact);
  const root = new Group();
  addMesh(root, new BoxGeometry(1.1, 0.6, 0.9), solid(kit.colors.metal, 0.5, 0.3), [0, 0.3, -0.45]);
  const shape = addMesh(root, FORMS[form](), solid(kit.colors.accent, 0.35, 0.15), [0, 1.15, -0.45]);
  addMesh(root, new BoxGeometry(1.14, 0.025, 0.94), glow(kit.colors.accent, 1.3), [0, 0.6, -0.45]);
  const blob = kit.blob(1);
  blob.position.z = -0.45;
  root.add(blob);
  const walk = route([
    { t: 0, x: enter[0], z: enter[1], heading: 0 },
    { t: 0.3, x: (enter[0] + exit[0]) / 2, z: Math.max(enter[1], exit[1]), heading: 0 },
    { t: 0.7, x: (enter[0] + exit[0]) / 2, z: Math.max(enter[1], exit[1]), heading: 0 },
    { t: 1, x: exit[0], z: exit[1], heading: 0 },
  ]);
  const view = (dx: number, width: number, yaw: number) => ({ center: [dx, 1, -0.2] as [number, number, number], width: kit.compact ? width * 0.75 : width, height: 2.8, yaw, pitch: 0.15 });
  return {
    root, seconds, still,
    shots: [{ at: 0, view: view(-0.2, 4, -0.2) }, { at: 0.5, view: view(0, 3, 0.1) }, { at: 1, view: view(0.2, 4, 0.25) }],
    direct(frame, out) {
      walk(frame.p, out);
      out.look.set(0, 1.15, -0.45);
    },
    update({ t, time }) {
      shape.rotation.y = t * 0.5 + time * 0.3;
    },
  };
}

/** The walk from each station's exit to the next one's enter, in the world. */
export function legCurves(compact: boolean): CatmullRomCurve3[] {
  return PLACES.slice(0, -1).map((place, i) => {
    const next = PLACES[i + 1];
    const points = [spots(place, compact).exit, ...place.way].map(([x, z]) => worldPoint(place, x, z, new Vector3()));
    const [x, z] = spots(next, compact).enter;
    return new CatmullRomCurve3([...points, worldPoint(next, x, z, new Vector3())], false, 'centripetal');
  });
}
