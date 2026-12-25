/** camera.ts — frames a scene's View box in whatever space its canvas has. */
import { Fog, MathUtils, PerspectiveCamera, Plane, Raycaster, Vector2, Vector3, type Object3D } from 'three';
import type { Input, StoryScene, View } from './types';

const FOV = 26;
const SLOPE = Math.tan(MathUtils.degToRad(FOV / 2));
const TALL = 1.1;   // aspect below which the tall view is used
const { damp } = MathUtils;

export function createStoryCamera(canvas: HTMLCanvasElement) {
  const camera = new PerspectiveCamera(FOV);
  const raycaster = new Raycaster();
  const plane = new Plane();
  const normal = new Vector3();
  const at = new Vector3();
  const hit = new Vector3();
  const eye = new Vector2();       // how far the visitor's pointer has moved the eye, in radians
  let pointer: Vector2 | null = null;
  let view: View | undefined;
  let distance = 1;
  let clock = 0;

  const aim = () => {
    if (!view) return;
    const yaw = (view.yaw ?? 0) + eye.x;
    const pitch = Math.max(0.01, (view.pitch ?? 0) + eye.y);
    at.set(...view.center);
    camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(distance).add(at);
    camera.lookAt(at);
    camera.updateMatrixWorld();
  };

  return {
    camera,
    fit(story: StoryScene, background: string) {
      camera.aspect = canvas.width / canvas.height;
      view = camera.aspect < TALL ? story.tall : story.wide;
      distance = Math.max(view.height, view.width / camera.aspect) / 2 / SLOPE;
      const [near, far] = view.fog ?? [2.5, 9];
      story.scene.fog = new Fog(background, distance + near, distance + far);
      camera.far = distance + 40;
      camera.updateProjectionMatrix();
      aim();
    },
    /** Leans towards the pointer; drifts slowly when there is none. */
    update(dt: number) {
      clock += dt;
      eye.x = damp(eye.x, pointer ? pointer.x * 0.12 : Math.sin(clock * 0.25) * 0.05, 3, dt);
      eye.y = damp(eye.y, pointer ? pointer.y * -0.05 : 0, 3, dt);
      aim();
    },
    track(event: MouseEvent | null) {
      if (!event) { pointer = null; return; }
      const box = canvas.getBoundingClientRect();
      (pointer ??= new Vector2()).set(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2);
    },
    input(): Input {
      if (!pointer || !view) return { ray: null, pointer: null };
      raycaster.setFromCamera(pointer, camera);
      plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(normal), at.set(...view.center));
      return { ray: raycaster.ray, pointer: raycaster.ray.intersectPlane(plane, hit) };
    },
    isOver(target: Object3D | undefined): boolean {
      if (!target || !pointer) return false;
      raycaster.setFromCamera(pointer, camera);
      return raycaster.intersectObject(target).length > 0;
    },
  };
}
export type StoryCamera = ReturnType<typeof createStoryCamera>;
