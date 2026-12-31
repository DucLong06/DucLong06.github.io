/**
 * scroll.ts — turns the page's scroll position into one number, g: 2i + p inside
 * station i, 2i + 1 + q on the walk after it. Also fades the panels. Scrolling
 * itself is never touched.
 */
import type { Rect } from './director';
import { clamp01, phase } from './motion';

export interface Section {
  element: HTMLElement;
  pin: HTMLElement;
  panel: HTMLElement | null;
  top: number;
  height: number;
  view: number;
}

export function createScroll(ids: string[]) {
  const sections = ids.map((id): Section => {
    const element = document.querySelector<HTMLElement>(`[data-station="${id}"]`);
    if (!element) throw new Error(`No section for station "${id}"`);
    return {
      element, top: 0, height: 0, view: 0,
      pin: element.querySelector<HTMLElement>('.station__pin') ?? element,
      panel: element.querySelector<HTMLElement>('[data-panel]'),
    };
  });
  const shown = sections.map(() => -1);

  const measure = () => {
    for (const section of sections) {
      const box = section.element.getBoundingClientRect();
      section.top = box.top + scrollY;
      section.height = box.height;
      section.view = section.pin.offsetHeight;
    }
  };
  measure();

  return {
    sections,
    measure,
    /** Writes where each station's picture may go: the screen minus the nav and its closed panel. */
    free(rects: Rect[], width: number, height: number, compact: boolean, bare: boolean) {
      const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 0;
      sections.forEach(({ panel, pin }, i) => {
        if (panel?.querySelector('details[open]')) return;
        const rect = rects[i];
        if (bare) { Object.assign(rect, { x: 12, y: 12, width: width - 24, height: height - 24 }); return; }
        const full = { x: 24, y: nav + 24, width: width - 48, height: innerHeight - nav - 48 };
        Object.assign(rect, full);
        const box = panel?.getBoundingClientRect();
        if (!box?.width || !box.height) return;
        const top = box.top - pin.getBoundingClientRect().top;
        if (compact) Object.assign(rect, { x: 12, y: nav + 8, width: width - 24, height: top - nav - 16 });
        else Object.assign(rect, { x: box.right + 24, width: width - box.right - 48 });
        if (rect.width < 160 || rect.height < 160) Object.assign(rect, full);
      });
    },
    at(y: number): number {
      let i = 0;
      while (i < sections.length - 1 && y >= sections[i + 1].top - 1) i++;
      const { top, height, view } = sections[i];
      const story = Math.max(1, height - view);
      const end = top + height - view;
      const next = sections[i + 1];
      if (!next || y < end) return 2 * i + (height - view > 1 ? clamp01((y - top) / story) : 0);
      return 2 * i + 1 + clamp01((y - end) / Math.max(1, next.top - end));
    },
    /** The scroll position that gives this g. */
    yFor(g: number): number {
      const i = Math.min(Math.floor(g / 2), sections.length - 1);
      const { top, height, view } = sections[i];
      const end = top + height - view;
      const next = sections[i + 1];
      const k = g - 2 * i;
      return k <= 1 || !next ? top + k * (height - view) : end + (k - 1) * (next.top - end);
    },
    /** A panel leaves during the first quarter of the walk and the next one arrives in the last third. */
    fade(g: number) {
      for (let i = 0; i < sections.length; i++) {
        const { panel } = sections[i];
        if (!panel) continue;
        const k = g - 2 * i;
        let show = k >= 0 && k <= 1 ? 1 : k > 1 ? 1 - phase(k, 1, 1.25) : phase(k + 2, 1.7, 2);
        if (panel.contains(document.activeElement)) show = 1;
        if (Math.abs(show - shown[i]) < 0.004) continue;
        shown[i] = show;
        panel.style.setProperty('--show', show.toFixed(3));
        panel.style.pointerEvents = show < 0.1 ? 'none' : '';
      }
    },
    reset() {
      for (const { panel } of sections) { panel?.style.removeProperty('--show'); panel?.style.removeProperty('pointer-events'); }
    },
  };
}
export type Scroll = ReturnType<typeof createScroll>;
