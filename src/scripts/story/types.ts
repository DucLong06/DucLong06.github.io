/** types.ts — what a story scene is. engine.ts draws them; scenes/*.ts are the pictures. */
import type { Object3D, Ray, Scene, Vector3 } from 'three';

export type SceneId = 'csoc' | 'review' | 'rag' | 'blacklist' | 'ocr' | 'research' | 'contact';

/** Design tokens as read from the page, so a scene on the cobalt ground gets that ground's colours. */
export type Colors = Record<'bg' | 'raised' | 'line' | 'lineStrong' | 'text' | 'muted' | 'accent' | 'cobalt' | 'stop', string>;

/** The box, in metres, that must fit on screen, and where it is seen from (radians). */
export interface View {
  center: [number, number, number];
  width: number;
  height: number;
  yaw?: number;
  pitch?: number;
  /** where the fog starts and ends, in metres behind the centre */
  fog?: [number, number];
}

export interface Input {
  ray: Ray | null;
  /** the ray on the plane through the view's centre that faces the camera */
  pointer: Vector3 | null;
}

export interface StoryScene {
  scene: Scene;
  wide: View;
  /** used when the picture is taller than it is wide, or close to it */
  tall: View;
  /** seconds to play before taking the still */
  still: number;
  update(dt: number, input: Input): void;
  /** The action button, or a click on the picture (then `input` is where). */
  poke?(input: Input | null): void;
  /** A click on this object presses the action button, wherever else a click would only poke. */
  target?: Object3D;
}

export interface SceneKit {
  colors: Colors;
  /** narrow or touch screens: fewer instances, same story */
  compact: boolean;
  /** seeded, so the still is the same picture every time */
  random: () => number;
}
export type CreateScene = (kit: SceneKit) => StoryScene;
