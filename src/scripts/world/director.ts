/**
 * director.ts — the camera. Every shot of every station becomes a key on one
 * track over g, fitted into the part of the screen the panel leaves free.
 */
import { MathUtils, PerspectiveCamera, Vector3, type CatmullRomCurve3 } from 'three';
import { spring, track, type Key } from './motion';
import { PLACES, worldPoint } from './registry';
import type { Shot, View } from './types';

/** The free part of the screen, in CSS pixels. */
export interface Rect { x: number; y: number; width: number; height: number }

type Track = (g: number, out: number[]) => number[];

const FOV = 30;
const PARTS = 11;   // centre xyz, log height, yaw, pitch, fov, fog near and far, offset x and y
const DEFAULT_SHOTS: Shot[] = [{ at: 0, view: { center: [0, 1.1, 0], width: 5, height: 3.6, pitch: 0.12 } }, { at: 1, view: { center: [0, 1.1, 0], width: 5, height: 3.6, pitch: 0.12 } }];

export function createDirector(curves: () => CatmullRomCurve3[]) {
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 90);
  const centre = new Vector3();
  const out = new Array<number>(PARTS).fill(0);
  const before = new Array<number>(PARTS).fill(0);
  let width = 1;
  let height = 1;
  let now: Track | null = null;
  let previous: Track | null = null;
  let blend = 1;
  let since = 0;

  return {
    camera,
    centre,
    /** `frame` says what is framed: yaw, the box size and where the fog runs. */
    frame: { yaw: 0, box: 3, fogNear: 8, fogFar: 30 },
    /** `shots(i)` is null until station i has loaded. `free(i)` is where its picture may go. */
    build(w: number, h: number, shots: (i: number) => Shot[] | null, free: (i: number) => Rect, smooth: boolean) {
      width = w;
      height = h;
      const aspect = w / h;
      const keys: Key[] = [];
      const key = (t: number, at: Vector3, view: View, yaw: number, rect: Rect) => {
        const framed = Math.max(view.height / (rect.height / h), view.width / (aspect * (rect.width / w)));
        const fov = view.fov ?? FOV;
        const distance = framed / 2 / Math.tan(MathUtils.degToRad(fov / 2));
        const [near, far] = view.fog ?? [4, 24];
        keys.push({ t, v: [at.x, at.y, at.z, Math.log(framed), yaw, view.pitch ?? 0, fov, distance + near, distance + far, (rect.x + rect.width / 2) / w - 0.5, (rect.y + rect.height / 2) / h - 0.5] });
      };
      const middle = new Vector3();
      const legs = curves();
      PLACES.forEach((place, i) => {
        const list = shots(i) ?? DEFAULT_SHOTS;
        const rect = free(i);
        for (const { at, view } of list) {
          const [x, y, z] = view.center;
          key(2 * i + at, worldPoint(place, x, z, middle, y), view, place.heading + (view.yaw ?? 0), rect);
        }
        if (i < legs.length) {
          // Half way along the walk, looking ahead: the next station is already in the picture.
          const tall = w < h;
          const yaw = (place.heading + PLACES[i + 1].heading) / 2 - (tall ? 0.7 : 0.25);
          const follow = (q: number, walked: number, lead: number, wide: number) => {
            legs[i].getPointAt(Math.min(0.9, walked + lead / legs[i].getLength()), middle).y = 1.15;
            key(2 * i + 1 + q, middle, { center: [0, 0, 0], width: wide, height: 4, pitch: 0.16 }, yaw, { x: 0, y: 0, width: w, height: h });
          };
          // A tall screen is narrow, so there the camera also stays with him as he sets off.
          if (tall) follow(0.25, 0.16, 0.9, 4);
          follow(0.5, 0.5, tall ? 1.5 : 2.3, tall ? 4.4 : 7);
        }
      });
      previous = smooth ? now : null;
      now = track(keys);
      since = 0;
      blend = previous ? 0 : 1;
    },
    /** Sway is in radians. `dt` only drives the blend after a station has loaded. */
    aim(g: number, swayX: number, swayY: number, dt: number) {
      if (!now) return;
      now(g, out);
      if (previous && blend < 1) {
        since += dt;
        blend = dt ? spring(since, 4) : 1;
        previous(g, before);
        for (let j = 0; j < PARTS; j++) out[j] = before[j] + (out[j] - before[j]) * blend;
        if (blend > 0.999) previous = null;
      }
      const [x, y, z, logHeight, yaw, pitch, fov, fogNear, fogFar, offX, offY] = out;
      const framed = Math.exp(logHeight);
      const distance = framed / 2 / Math.tan(MathUtils.degToRad(fov / 2));
      const turn = yaw + swayX;
      const tilt = pitch + swayY;
      centre.set(x, y, z);
      camera.position.set(Math.sin(turn) * Math.cos(tilt), Math.sin(tilt), Math.cos(turn) * Math.cos(tilt)).multiplyScalar(distance).add(centre);
      camera.position.y = Math.max(0.15, camera.position.y);
      camera.lookAt(centre);
      camera.fov = fov;
      camera.aspect = width / height;
      camera.setViewOffset(width, height, -offX * width, -offY * height, width, height);
      camera.updateMatrixWorld();
      this.frame.yaw = yaw;
      this.frame.box = framed;
      this.frame.fogNear = fogNear;
      this.frame.fogFar = fogFar;
    },
  };
}
export type Director = ReturnType<typeof createDirector>;
