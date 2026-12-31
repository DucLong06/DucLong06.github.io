/** types.ts — the contract between the world's core and its stations. */
import type { Color, Group, Mesh, Object3D, Quaternion, Ray, Vector3 } from 'three';
import type { HandGoal } from '../stage/actor';

export type StationId = 'hero' | 'about' | 'review' | 'rag' | 'blacklist' | 'ocr' | 'research' | 'skills' | 'projects' | 'contact';
export type Triple = [number, number, number];
export type Colors = Record<'bg' | 'raised' | 'line' | 'lineStrong' | 'text' | 'muted' | 'accent' | 'cobalt' | 'stop'
  | 'shell' | 'metal' | 'dark' | 'paper' | 'warm', string>;

/** A box in station space that must fit the free part of the screen. */
export interface View { center: Triple; width: number; height: number; yaw?: number; pitch?: number; fov?: number /* degrees, default 30 */; fog?: [number, number] /* behind the centre */ }
/** `at` is story progress. First shot at 0, last at 1. Two equal views in a row hold the camera still. */
export interface Shot { at: number; view: View }

export interface Frame {
  p: number;                 // story progress 0..1
  t: number;                 // p * seconds
  time: number;              // ambient seconds; stops while paused, fixed in captures
  dt: number;                // real seconds since the last frame, 0 when frozen. Only for springs that answer the visitor
  active: boolean;           // false for a visible neighbour (p is then 0 or 1)
  eye: Vector3;              // station space, where the camera is
  ray: Ray | null;           // station space
  pointer: Vector3 | null;   // station space, on the plane through the shot centre facing the camera
  hover: string | null;      // hotspot id under the pointer, or whose HTML element is hovered or focused
}

/** Where Long is and what he does. The core resets every field to its default before each call. */
export interface Direction {
  at: Vector3;               // feet, station space, y ignored
  heading: number;           // station space, 0 = +z
  walk: number; gone: number; // 0..1 and metres walked in this station; route() fills both
  look: Vector3;             // station space
  hands: [HandGoal | null, HandGoal | null];   // 0 right (-x), 1 left (+x); goals in station space
  seat: number; crouch: number; lean: number;
  mood: 'calm' | 'glad' | 'alert'; wave: boolean; nod: boolean;   // nod fires on the rising edge
}

export interface Lamp { at: Vector3; color: Color; intensity: number; distance: number }

/** `id` equals `data-hotspot` on an HTML link, button or summary inside the same section. */
export interface Hotspot { id: string; object: Object3D }

export interface Station {
  root: Group;               // everything the station draws, in station space; the core places it
  seconds: number;
  still: number;
  shots: Shot[];             // for the layout given by kit.compact
  hotspots?: Hotspot[];
  lamp?: Lamp;               // mutate it in update()
  direct(frame: Frame, out: Direction): void;   // called first; may run without update()
  update(frame: Frame): void;                   // called after Long is posed, so kit.long is current
  focus?(p: number): string | null;             // hotspot id to mark `.is-active` in the panel
  press?(id: string, frame: Frame): void;       // 3D click or HTML click, once per click
  dispose?(): void;          // only for things not reachable from root
}

export interface StationKit {
  colors: Colors;
  compact: boolean;          // true up to 900px wide; crossing it rebuilds every station
  random: () => number;      // seeded per station
  long: { palm(side: 0 | 1, out: Vector3): Vector3; palmTurn(side: 0 | 1, out: Quaternion): Quaternion }; // station space
  blob(radius: number): Mesh;                    // shared soft contact shadow
}
export type CreateStation = (kit: StationKit) => Station;   // each stations/<id>/index.ts exports `create`
