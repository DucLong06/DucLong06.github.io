/**
 * story.ts — starts the story scenes. Every scene is already on the page as a
 * picture; three.js loads when the first one comes near, and the pictures stay
 * where 3D is not possible or data is being saved.
 */
import { canRender3d } from './stage/capability';

const figures = [...document.querySelectorAll<HTMLElement>('[data-scene]')];

if (figures.length && canRender3d()) {
  const near = new IntersectionObserver(async (entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    near.disconnect();
    try {
      const { startStories } = await import('./story/engine');
      startStories(figures, matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch {
      figures.forEach((figure) => { figure.dataset.stage = 'flat'; });
    }
  }, { rootMargin: '100% 0px' });
  figures.forEach((figure) => near.observe(figure));
}
