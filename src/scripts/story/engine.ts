/**
 * engine.ts — draws every story scene with one WebGL context, because browsers
 * allow only a few. Each scene owns a plain 2D canvas and receives a copy of its
 * frame. A scene is built when it comes near and runs only while it is on screen.
 */
import { DefaultLoadingManager, MathUtils, PCFSoftShadowMap, WebGLRenderer } from 'three';
import { createFrameWatch } from '../stage/frame-watch';
import { createStoryCamera, type StoryCamera } from './camera';
import type { Colors, CreateScene, Input, SceneId, StoryScene } from './types';

const SCENES: Record<SceneId, () => Promise<{ create: CreateScene }>> = {
  csoc: () => import('./scenes/csoc'),
  review: () => import('./scenes/review'),
  rag: () => import('./scenes/rag'),
  blacklist: () => import('./scenes/blacklist'),
  ocr: () => import('./scenes/ocr'),
  research: () => import('./scenes/research'),
  contact: () => import('./scenes/contact'),
};
const STILL_STEP = 1 / 30;
const NARROW = '(max-width: 700px)';   // where StoryScene.astro makes the box upright
// While developing, ?still=12.5 freezes every scene at that second (scripts/story-stills.mjs uses it).
const FROZEN_AT = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('still')) : 0;

interface Slot {
  figure: HTMLElement;
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  eye: StoryCamera;
  paused: boolean;
  visible: boolean;
  story?: StoryScene;
}

/** Small seeded generator (mulberry32). */
function seeded(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function readColors(element: HTMLElement): Colors {
  const css = getComputedStyle(element);
  const token = (name: string) => css.getPropertyValue(name).trim();
  return {
    bg: token('--bg'), raised: token('--bg-raised'), line: token('--line'), lineStrong: token('--line-strong'),
    text: token('--text'), muted: token('--muted'), accent: token('--accent'), cobalt: token('--cobalt'), stop: token('--stop'),
  };
}

/** `still`: scenes start paused on their still, for visitors who asked for less motion. */
export function startStories(figures: HTMLElement[], still: boolean): void {
  // Throws where WebGL is missing or emulated; the page keeps the pictures.
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, failIfMajorPerformanceCaveat: true, powerPreference: 'high-performance' });
  const buffer = renderer.domElement;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.setScissorTest(true);
  const watch = createFrameWatch();
  const slots: Slot[] = [];
  let ratio = Math.min(devicePixelRatio, 1.75);
  let frame = 0;
  let last = 0;
  let stopped = false;

  const layout = ({ canvas, story, eye, figure }: Slot) => {
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (!story) return;
    eye.fit(story, readColors(figure).bg);
    // Turning the shadow map off only freezes it; without casters the materials drop it.
    if (!renderer.shadowMap.enabled) story.scene.traverse((part) => { part.castShadow = false; });
  };

  const draw = ({ canvas: { width, height }, context, story, eye }: Slot) => {
    if (!story) return;
    // The shared buffer only grows; every scene uses its lower left corner.
    if (buffer.width < width || buffer.height < height) renderer.setSize(Math.max(buffer.width, width), Math.max(buffer.height, height), false);
    renderer.setViewport(0, 0, width, height);
    renderer.setScissor(0, 0, width, height);
    renderer.render(story.scene, eye.camera);
    context.globalCompositeOperation = 'copy';
    context.drawImage(buffer, 0, buffer.height - height, width, height, 0, 0, width, height);
  };

  const step = ({ eye, story }: Slot, dt: number) => {
    eye.update(dt);
    story!.update(dt, eye.input());
  };

  // ─── The loop ───────────────────────────────────────────────────────────────
  const running = () => slots.filter((slot) => slot.story && slot.visible && !slot.paused);
  const wake = () => {
    if (frame || stopped || !running().length) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };
  const tick = (now: number) => {
    const raw = (now - last) / 1000;
    last = now;
    for (const slot of running()) {
      step(slot, MathUtils.clamp(raw, 0.001, 0.05));
      draw(slot);
    }
    const verdict = watch.measure(raw);
    if (verdict === 'stop') { stop(); return; }
    if (verdict === 'reduce') {
      ratio = 1;
      renderer.shadowMap.enabled = false;
      slots.forEach((slot) => { layout(slot); draw(slot); });
    }
    frame = running().length ? requestAnimationFrame(tick) : 0;
  };

  /** Back to the pictures: too slow, or the context is gone. */
  function stop(): void {
    stopped = true;
    cancelAnimationFrame(frame);
    for (const observer of [near, onScreen, resize]) observer.disconnect();
    slots.forEach(({ figure }) => { figure.dataset.stage = 'flat'; });
    renderer.dispose();
  }
  buffer.addEventListener('webglcontextlost', stop);

  const build = async (slot: Slot) => {
    const id = slot.figure.dataset.scene as SceneId;
    try {
      // Scenes draw letters into textures, so the site's fonts have to be there first.
      const [{ create }] = await Promise.all([SCENES[id](), ...['Mona Sans', 'JetBrains Mono'].map((name) => document.fonts.load(`600 64px "${name} Variable"`))]);
      const story = create({ colors: readColors(slot.figure), compact: matchMedia(NARROW).matches, random: seeded(7919) });
      slot.eye.fit(story, readColors(slot.figure).bg);
      await renderer.compileAsync(story.scene, slot.eye.camera);
      if (stopped) return;
      slot.story = story;
      layout(slot);
      if (slot.paused) for (let t = 0; t < (FROZEN_AT || story.still); t += STILL_STEP) step(slot, STILL_STEP);
      draw(slot);
      slot.figure.dataset.stage = '3d';
      wake();
    } catch (error) {
      slot.story = undefined;
      slot.figure.dataset.stage = 'flat';
      console.warn(`Story scene "${id}" stays a picture:`, error);
    }
  };

  // ─── Page ───────────────────────────────────────────────────────────────────
  const slotOf = (target: Element) => slots.find(({ figure }) => figure.contains(target))!;
  const near = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) if (isIntersecting) { near.unobserve(target); void build(slotOf(target)); }
  }, { rootMargin: '80% 0px' });
  const onScreen = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) slotOf(target).visible = isIntersecting;
    wake();
  });
  const resize = new ResizeObserver((entries) => {
    for (const { target } of entries) { const slot = slotOf(target); layout(slot); draw(slot); }
  });

  for (const figure of figures) {
    const canvas = figure.querySelector('canvas')!;
    const action = figure.querySelector<HTMLElement>('[data-action]')!;
    const toggle = figure.querySelector<HTMLButtonElement>('[data-toggle]')!;
    const slot: Slot = { figure, canvas, context: canvas.getContext('2d')!, eye: createStoryCamera(canvas), paused: still || FROZEN_AT > 0, visible: false };
    slots.push(slot);

    const setPaused = (paused: boolean) => {
      slot.paused = paused;
      toggle.textContent = (paused ? toggle.dataset.play : toggle.dataset.pause)!;
      wake();
    };
    const poke = (input: Input | null) => { setPaused(false); slot.story?.poke?.(input); };
    setPaused(slot.paused);
    toggle.addEventListener('click', () => setPaused(!slot.paused));
    // A link should not restart what the visitor has paused.
    action.addEventListener('click', () => { if (!(slot.paused && action instanceof HTMLAnchorElement)) poke(null); });
    canvas.addEventListener('pointermove', (event) => {
      slot.eye.track(event);
      canvas.classList.toggle('is-target', slot.eye.isOver(slot.story?.target));
    }, { passive: true });
    canvas.addEventListener('pointerleave', () => slot.eye.track(null));
    canvas.addEventListener('click', (event) => {
      const touched = !slot.eye.input().ray;   // a finger is gone before its click arrives
      slot.eye.track(event);
      if (slot.eye.isOver(slot.story?.target)) action.click();
      else poke(slot.eye.input());
      if (touched) slot.eye.track(null);
    });
    near.observe(figure);
    onScreen.observe(figure);
    resize.observe(canvas);
  }
  // The badge photo arrives after a paused scene was drawn.
  DefaultLoadingManager.onLoad = () => { if (!stopped) slots.filter((slot) => slot.paused).forEach(draw); };
}
