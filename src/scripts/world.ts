/**
 * world.ts — the home page's entry for the 3D world. The page decides through
 * `data-world` on <html> whether there is one; three.js is only fetched then.
 * Where the device asks for less, the visitor can turn motion on: `data-motion`
 * is `offer` while the button shows, then `on`, or `off` once they pause.
 */
// Tells the page's inline script that this file arrived.
clearTimeout((window as Window & { worldBoot?: number }).worldBoot);
const root = document.documentElement;
let takeDown: (() => void) | undefined;

const start = () => import('./world/core')
  .then(async ({ startWorld }) => { takeDown = await startWorld(); })
  .catch((error) => {
    // No WebGL, or a chunk that did not arrive: the flat page is complete as it is.
    delete root.dataset.world;
    console.warn('The page stays flat:', error);
  });

/** The same context the renderer will ask for. */
const canDraw = () => {
  const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return gl !== null;
};

const choose = (on: boolean) => {
  root.dataset.motion = on ? 'on' : 'off';
  try {
    if (on) localStorage.setItem('motion', 'on');
    else localStorage.removeItem('motion');
  } catch { /* storage is blocked: the choice lasts as long as the page */ }
};

if (root.dataset.world) {
  void start().then(() => { if (root.dataset.world === 'still') root.dataset.motion = 'offer'; });
} else if (canDraw()) root.dataset.motion = 'offer';

document.querySelector('[data-motion-on]')?.addEventListener('click', () => {
  // The page changes height: stay with the section in the middle of the screen.
  const section = [...document.querySelectorAll('[data-station]')]
    .findLast((element) => element.getBoundingClientRect().top <= innerHeight / 2);
  takeDown?.();
  choose(true);
  root.dataset.world = 'pending';
  section?.scrollIntoView({ behavior: 'instant' });
  void start();
});

// This listener is older than the world's own, so `data-paused` still says how it was before the press.
const pause = document.querySelector('[data-world-pause]');
pause?.addEventListener('click', () => {
  if (root.dataset.motion) choose(pause.hasAttribute('data-paused'));
});
