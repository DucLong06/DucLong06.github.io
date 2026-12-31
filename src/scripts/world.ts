/**
 * world.ts — the home page's entry for the 3D world. The page decides through
 * `data-world` on <html> whether there is one; three.js is only fetched then.
 */
// Tells the page's inline script that this file arrived.
clearTimeout((window as Window & { worldBoot?: number }).worldBoot);
const root = document.documentElement;

if (root.dataset.world) {
  import('./world/core')
    .then(({ startWorld }) => startWorld())
    .catch((error) => {
      // No WebGL, or a chunk that did not arrive: the flat page is complete as it is.
      delete root.dataset.world;
      console.warn('The page stays flat:', error);
    });
}
