/**
 * core.ts — runs the world. Owns the renderer and the loop, loads stations as
 * they come near, poses Long, frames the camera and gives up on weak machines.
 */
import { NeutralToneMapping, PCFSoftShadowMap, Ray, Scene, Vector3, WebGLRenderer } from 'three';
import { createStats, onNext, readCapture, ready, STILL_TIME } from './capture';
import { createDirector, type Rect } from './director';
import { follow, seeded, type Follow } from './motion';
import { createPointer } from './pointer';
import { createQuality } from './quality';
import { legCurves, PLACES, spots, worldPoint } from './registry';
import { createBlobs, createRoster } from './roster';
import { createScroll } from './scroll';
import { createSet } from './set';
import { createDirection, createLeg, createWalker, resetDirection } from './walker';
import type { Colors, Frame } from './types';

const root = document.documentElement;
const TOP_SPEED = 14;  // stations are two apart, so the whole page takes under two seconds
const FLIGHT = 3;      // |dg/dt| above this is a menu jump: Long is out of sight

function readColors(): Colors {
  const css = getComputedStyle(root);
  const token = (name: string) => css.getPropertyValue(name).trim();
  return {
    bg: token('--bg'), raised: token('--bg-raised'), line: token('--line'), lineStrong: token('--line-strong'),
    text: token('--text'), muted: token('--muted'), accent: token('--accent'), cobalt: token('--cobalt'), stop: token('--stop'),
    shell: '#D9DEEA', metal: '#8B93A8', dark: '#3A4152', paper: '#F6EFE2', warm: '#FFD9A8',
  };
}

/** Resolves to what takes the world down again. */
export async function startWorld(): Promise<() => void> {
  const still = root.dataset.world === 'still';
  const capture = import.meta.env.DEV ? readCapture() : null;
  const frozen = still || capture !== null;
  const scroll = createScroll(PLACES.map((place) => place.id));
  const renderer = new WebGLRenderer({ antialias: true, failIfMajorPerformanceCaveat: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.toneMapping = NeutralToneMapping;
  renderer.info.autoReset = false;
  const canvas = renderer.domElement;
  canvas.className = 'world-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100lvh;z-index:0;pointer-events:none';
  document.body.prepend(canvas);

  const colors = readColors();
  const narrow = matchMedia('(max-width: 900px)');
  let compact = narrow.matches;
  let curves = legCurves(compact);
  const scene = new Scene();
  const set = createSet(scene, colors, curves);
  const director = createDirector(() => curves);
  const blob = createBlobs();
  const walker = createWalker(blob(0.42), seeded(11));
  scene.add(walker.object);
  const leg = createLeg();

  const direction = createDirection();
  const frame: Frame = { p: 0, t: 0, time: still ? STILL_TIME : 0, dt: 0, active: true, eye: new Vector3(), ray: null, pointer: null, hover: null };
  const ray = new Ray();
  const pointerAt = new Vector3();
  const lampAt = new Vector3();
  const state: Follow = { x: 0, v: 0 };
  const sway: [Follow, Follow] = [{ x: 0, v: 0 }, { x: 0, v: 0 }];
  let activeIndex = -1;
  let current: Element | null = null;
  let focusedId: string | null = null;
  let paused = false;
  let dirty = 2;
  let raf = 0;
  let last = 0;
  let alive = true;
  let started = false;
  let width = 0;
  let height = 0;

  let roster: ReturnType<typeof createRoster>;
  const stats = import.meta.env.DEV ? createStats() : null;
  const quality = createQuality({ renderer, scene, camera: director.camera, key: set.key, compact, stats });
  const resize = () => {
    quality.resize(width, height);
    dirty = 2;
  };

  // ─── Layout ─────────────────────────────────────────────────────────────────
  const rects: Rect[] = PLACES.map(() => ({ x: 0, y: 0, width: 1, height: 1 }));
  const frameShots = (smooth: boolean) => {
    director.build(width, height, (i) => stations[i]?.shots ?? null, (i) => rects[i], smooth);
    dirty = 2;
  };
  const layout = () => {
    scroll.measure();
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    // A phone's address bar changes the height all the time; leave the picture be.
    if (w !== width || Math.abs(h - height) >= 120) {
      width = w;
      height = h;
      resize();
    }
    scroll.free(rects, width, height, compact, capture?.bare ?? false);
    frameShots(false);
  };

  roster = createRoster({
    renderer, scene, camera: director.camera, walker, colors, blob,
    compact: () => compact,
    alive: () => alive,
    arrived: () => frameShots(started),
    lost: () => giveUp(),
  });
  const { stations, failed, toStation, fail } = roster;

  // ─── One frame ──────────────────────────────────────────────────────────────
  const stillG = () => {
    const middle = scrollY + innerHeight / 2;
    let i = 0;
    while (i < PLACES.length - 1 && scroll.sections[i + 1].top <= middle) i++;
    return 2 * i + (stations[i]?.still ?? 0);
  };
  const captureG = () => 2 * capture!.station + (capture!.p ?? stations[capture!.station]?.still ?? 0);

  const update = (dt: number) => {
    const raw = scroll.at(scrollY);
    const target = capture ? captureG() : still ? stillG() : raw;
    const before = state.x;
    if (frozen) { state.x = target; state.v = 0; }
    else {
      follow(state, target, 9, dt);
      if (Math.abs(state.x - before) > TOP_SPEED * dt) {
        state.x = before + Math.sign(state.x - before) * TOP_SPEED * dt;
        state.v = Math.sign(state.v) * TOP_SPEED;
      }
      if (Math.abs(target - state.x) < 0.0005) state.x = target;
    }
    const g = state.x;
    const speed = frozen || !dt ? 0 : Math.abs(g - before) / dt;
    if (Math.abs(g - before) > 1e-5) dirty = 2;
    const missing = roster.stream(speed > FLIGHT ? target : g);
    if (!still) scroll.show(raw, capture ? raw : g);

    const i = Math.min(Math.floor(g / 2), PLACES.length - 1);
    const k = g - 2 * i;
    const walking = k > 1 && i < PLACES.length - 1;
    const station = stations[i];
    activeIndex = walking ? -1 : i;
    // Paused, the visitor still moves the story by scrolling: he takes each pose at once.
    const posed = frozen || paused;
    const live = posed ? 0 : dt;
    frame.dt = live;
    frame.p = walking ? 1 : Math.min(1, k);
    frame.t = frame.p * (station?.seconds ?? 0);
    frame.active = !walking;
    frame.hover = pointer.hover;
    frame.eye.copy(director.camera.position).applyMatrix4(toStation[i]);
    const cast = !walking && pointer.cast(toStation[i], director.centre, ray, pointerAt);
    frame.ray = cast ? ray : null;
    frame.pointer = cast ? pointerAt : null;

    // Long: the station says what he does, or he is on the way to the next one.
    walker.object.visible = speed <= FLIGHT;
    resetDirection(direction);
    if (walking) {
      leg.walk(direction, curves[i], i, k - 1, stations[i], stations[i + 1], frame, posed);
      walker.pose(null, direction, live, posed);
    } else {
      leg.rest();
      if (station) {
        try { station.direct(frame, direction); } catch (error) { fail(i, error); }
      } else {
        const [x, z] = spots(PLACES[i], compact).enter;
        direction.at.set(x, 0, z);
      }
      walker.pose(PLACES[i], direction, live, posed);
    }

    // Stations: the active one first, then visible neighbours resting at an end.
    for (let j = 0; j < PLACES.length; j++) {
      const other = stations[j];
      if (!other?.root.visible) continue;
      const mine = j === i && !walking;
      frame.active = mine;
      frame.p = mine ? Math.min(1, k) : 2 * j < g ? 1 : 0;
      frame.t = frame.p * other.seconds;
      frame.ray = mine && cast ? ray : null;
      frame.pointer = mine && cast ? pointerAt : null;
      try { other.update(frame); } catch (error) { fail(j, error); }
    }
    frame.p = walking ? 1 : Math.min(1, k);
    frame.t = frame.p * (station?.seconds ?? 0);
    frame.active = !walking;

    const focused = (!walking && station?.focus?.(frame.p)) || null;
    if (focused !== focusedId) {
      focusedId = focused;
      const element = focused ? scroll.sections[i].element.querySelector(`[data-hotspot="${focused}"]`) : null;
      current?.classList.remove('is-active');
      element?.classList.add('is-active');
      current = element;
    }

    const lamp = station?.lamp;
    if (lamp) worldPoint(PLACES[i], lamp.at.x, lamp.at.z, lampAt, lamp.at.y);
    set.lamp(lamp, lampAt);
    const swayX = follow(sway[0], posed || !pointer.over ? 0 : pointer.ndc.x * 0.05, 4, dt);
    const swayY = follow(sway[1], posed || !pointer.over ? 0 : pointer.ndc.y * -0.03, 4, dt);
    director.aim(g, swayX, swayY, frozen ? 0 : dt);
    const { yaw, box, fogNear, fogFar } = director.frame;
    set.update(g, frame.time, director.camera.position, director.centre, yaw, box, fogNear, fogFar);
    return !missing;
  };

  let captured = 0;
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const real = (now - last) / 1000;
    last = now;
    const dt = Math.min(Math.max(real, 0), 0.05);
    if (started && !paused && !frozen) frame.time += dt;
    const complete = update(dt);
    const i = Math.min(Math.floor(state.x / 2), PLACES.length - 1);
    // Nothing to show before the station in view, or its neighbour in a capture, has arrived.
    if (!started) {
      if (!complete || (!stations[i] && !failed.has(i))) return;
      started = true;
      if (!still) root.dataset.world = '3d';
      layout();
      if (capture) scrollTo(0, scroll.yFor(2 * capture.station + (capture.p ?? 0)));
      return;
    }
    const running = !paused && !frozen;
    if (!running && dirty <= 0) return;
    dirty--;
    quality.render();
    if (capture) {
      const wanted = capture.p !== null && capture.p > 1 ? [capture.station, capture.station + 1] : [capture.station];
      if (wanted.every((j) => !PLACES[j] || stations[j] || failed.has(j)) && !roster.loading) {
        dirty = 2;
        if (++captured === 4) ready(capture, stations[capture.station]?.still ?? 0);
      }
      return;
    }
    if (!running) return;
    stats?.frames.push(real);
    if (!quality.measure(real)) giveUp();
  };

  // ─── Page ───────────────────────────────────────────────────────────────────
  const stop = new AbortController();
  const button = document.querySelector<HTMLButtonElement>('[data-world-pause]');
  const pointer = createPointer({
    camera: director.camera,
    target: () => (activeIndex < 0 ? null : { section: scroll.sections[activeIndex].element, hotspots: stations[activeIndex]?.hotspots ?? [] }),
    press(id, element) {
      const i = scroll.sections.findIndex((section) => section.element.contains(element));
      stations[i]?.press?.(id, frame);
      dirty = 2;
    },
    change: () => { dirty = 2; },
  });
  button?.addEventListener('click', () => {
    paused = !paused;
    const label = paused ? button.dataset.play : button.dataset.pause;
    if (label) button.textContent = label;
    button.toggleAttribute('data-paused', paused);
    dirty = 2;
  }, { signal: stop.signal });
  const observer = new ResizeObserver(() => { if (started) layout(); });
  observer.observe(canvas);
  observer.observe(document.body);
  for (const { panel } of scroll.sections) if (panel) observer.observe(panel);
  addEventListener('scroll', () => { dirty = 2; }, { passive: true, signal: stop.signal });
  narrow.addEventListener('change', () => {
    compact = narrow.matches;
    // shortcut: the cable keeps its first route; rebuild the set if the layouts ever differ by more.
    curves = legCurves(compact);
    roster.dropAll();
    layout();
  }, { signal: stop.signal });
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(raf);
    if (document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }, { signal: stop.signal });

  /** Back to the flat page, at the same place. */
  function giveUp(): void {
    if (!alive) return;
    // Before the world has started nothing has measured the page since it was built.
    scroll.measure();
    const section = scroll.sections[Math.min(Math.floor(scroll.at(scrollY) / 2 + 0.25), PLACES.length - 1)].element;
    alive = false;
    cancelAnimationFrame(raf);
    observer.disconnect();
    stop.abort();
    pointer.dispose();
    current?.classList.remove('is-active');
    roster.dropAll();
    quality.dispose();
    renderer.dispose();
    canvas.remove();
    scroll.reset();
    delete root.dataset.world;
    if (still) delete root.dataset.motion; // what cannot draw a still cannot move either
    section.scrollIntoView({ behavior: 'instant' });
  }
  canvas.addEventListener('webglcontextlost', giveUp);

  await quality.apply();
  if (!alive) return giveUp; // the context was lost meanwhile: no loop on the flat page
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  resize();
  scroll.free(rects, width, height, compact, capture?.bare ?? false);
  frameShots(false);
  if (capture) {
    frame.time = capture.time;
    scroll.measure();
    root.style.scrollBehavior = 'auto';
    const i = capture.station;
    scrollTo(0, scroll.yFor(2 * i + (capture.p ?? 0)));
    // The next mark of the same station, without loading the page again.
    onNext(capture, () => {
      frame.time = capture.time;
      captured = 0;
      dirty = 2;
      scrollTo(0, scroll.yFor(2 * i + (capture.p ?? 0)));
    });
  }
  last = performance.now();
  cancelAnimationFrame(raf); // coming back to the tab during the await has already started a loop
  if (!document.hidden) raf = requestAnimationFrame(tick);
  return giveUp;
}
