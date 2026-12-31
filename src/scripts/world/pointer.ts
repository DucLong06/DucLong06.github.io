/**
 * pointer.ts — what the visitor points at and presses: hotspots in the picture
 * and their HTML twins. Listens only; it never stops an event.
 */
import { Matrix4, Plane, Raycaster, Vector2, Vector3, type Camera } from 'three';
import type { Hotspot } from './types';

const OWN_UI = '.panel, a, button, summary';

interface Options {
  camera: Camera;
  /** the active station's section and hotspots */
  target: () => { section: HTMLElement; hotspots: Hotspot[] } | null;
  press: (id: string, element: Element) => void;
  change: () => void;
}

export function createPointer({ camera, target, press, change }: Options) {
  const stop = new AbortController();
  const listen = { passive: true, signal: stop.signal };
  const ndc = new Vector2();
  const raycaster = new Raycaster();
  const plane = new Plane();
  const normal = new Vector3();
  const local = new Matrix4();
  const hit = new Vector3();
  let over = false;                       // a mouse or pen is over the picture
  let picked: string | null = null;       // under the pointer
  let held: string | null = null;         // hovered or focused in HTML
  let marked: Element | null = null;

  const element = (id: string | null) => (id ? target()?.section.querySelector(`[data-hotspot="${id}"]`) ?? null : null);
  const hotspotOf = (event: Event) => (event.target as Element).closest?.('[data-hotspot]') ?? null;

  const pick = (): string | null => {
    const spots = target()?.hotspots;
    if (!spots?.length) return null;
    raycaster.setFromCamera(ndc, camera);
    for (const spot of spots) if (raycaster.intersectObject(spot.object, true).length) return spot.id;
    return null;
  };

  const mark = () => {
    const next = element(picked ?? held);
    if (next === marked) return;
    marked?.classList.remove('is-hot');
    next?.classList.add('is-hot');
    marked = next;
    document.documentElement.style.cursor = picked ? 'pointer' : '';
    change();
  };

  const point = (event: MouseEvent) => {
    ndc.set((event.clientX / innerWidth) * 2 - 1, 1 - (event.clientY / innerHeight) * 2);
  };

  addEventListener('pointermove', (event) => {
    over = event.pointerType !== 'touch' && !(event.target as Element).closest?.(OWN_UI);
    if (over) point(event);
    picked = over ? pick() : null;
    mark();
    change();
  }, listen);
  document.documentElement.addEventListener('pointerleave', () => { over = false; picked = null; mark(); change(); }, listen);
  addEventListener('click', (event) => {
    const spot = hotspotOf(event);
    if (spot) { press(spot.getAttribute('data-hotspot')!, spot); return; }
    if ((event.target as Element).closest?.(OWN_UI)) return;
    // A finger has no hover, so look again where it came down.
    point(event);
    (element(pick()) as HTMLElement | null)?.click();
  }, listen);
  for (const [name, on] of [['pointerover', true], ['focusin', true], ['pointerout', false], ['focusout', false]] as const) {
    addEventListener(name, (event) => {
      const spot = hotspotOf(event);
      if (!spot) return;
      held = on ? spot.getAttribute('data-hotspot') : null;
      mark();
      change();
    }, listen);
  }

  return {
    ndc,
    get over() { return over; },
    get hover() { return picked ?? held; },
    /** The ray and the point under the pointer in station space; `centre` is in the world. */
    cast(toStation: Matrix4, centre: Vector3, ray: Raycaster['ray'], at: Vector3): boolean {
      if (!over) return false;
      raycaster.setFromCamera(ndc, camera);
      plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(normal), centre);
      if (!raycaster.ray.intersectPlane(plane, hit)) return false;
      local.copy(toStation);
      at.copy(hit).applyMatrix4(local);
      ray.copy(raycaster.ray).applyMatrix4(local);
      return true;
    },
    dispose() {
      stop.abort();
      marked?.classList.remove('is-hot');
      document.documentElement.style.cursor = '';
    },
  };
}
