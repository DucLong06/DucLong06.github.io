/**
 * hero-stage.ts — decides how the hero moves. The flat diagram starts at once;
 * the 3D stage (about 130 KB of three.js) loads when the page is idle and takes
 * over. Reduced motion, data saving, low memory or no real WebGL keep the flat
 * diagram, with a still of the operator.
 */
import { startPackets } from './gateway-packets';

const hero = document.querySelector<HTMLElement>('.hero');
const box = hero?.querySelector<HTMLElement>('.flow__box');
const flat = box?.querySelector('canvas');
const person = hero?.querySelector<HTMLButtonElement>('.flow__person');
const attackButton = hero?.querySelector<HTMLButtonElement>('.flow__attack');
const gateLabel = hero?.querySelector<HTMLElement>('.flow__at-gate');

if (hero && box && flat && person && attackButton && gateLabel) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { connection, deviceMemory } = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  let stopPackets = reduced ? () => {} : startPackets(box, flat);
  const stayFlat = () => { hero.dataset.stage = 'flat'; };

  if (reduced || connection?.saveData || (deviceMemory ?? 8) < 3) stayFlat();
  else {
    const load = async () => {
      try {
        const { mountStage } = await import('./hero-stage/stage');
        mountStage({
          hero, box, person, attackButton, gateLabel,
          onReady: () => { hero.dataset.stage = '3d'; stopPackets(); },
          onFail: () => { stayFlat(); stopPackets = startPackets(box, flat); },
        });
      } catch {
        stayFlat();
      }
    };
    const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(load, { timeout: 1500 }) : setTimeout(load, 300));
    if (document.readyState === 'complete') idle();
    else addEventListener('load', idle, { once: true });
  }
}
