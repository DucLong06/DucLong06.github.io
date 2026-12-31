/**
 * scroll.ts — turns the page's scroll position into one number, g: 2i + p inside
 * station i, 2i + 1 + q on the walk after it. Also shows and hides the panels. Scrolling
 * itself is never touched.
 */
import type { Rect } from './director';
import { clamp01 } from './motion';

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
  const shown = sections.map((): boolean | null => null);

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
        const rect = rects[i];
        if (bare) { Object.assign(rect, { x: 12, y: 12, width: width - 24, height: height - 24 }); return; }
        const gap = compact ? 12 : 24;
        const full = { x: gap, y: nav + gap, width: width - 2 * gap, height: innerHeight - nav - 2 * gap };
        Object.assign(rect, full);
        // Measured closed, so opening a panel never moves the picture.
        const open = panel?.querySelectorAll<HTMLDetailsElement>('details[open]') ?? [];
        const read = panel?.scrollTop ?? 0;
        for (const details of open) details.open = false;
        const box = panel?.getBoundingClientRect();
        const top = (box?.top ?? 0) - pin.getBoundingClientRect().top;
        for (const details of open) details.open = true;
        if (panel && read) panel.scrollTop = read;
        if (!box?.width || !box.height) return;
        // A panel as wide as the screen lies under the picture, any other stands beside it.
        if (box.width > width * 0.6) Object.assign(rect, { y: nav + 8, height: top - nav - 16 });
        else Object.assign(rect, { x: box.right + gap, width: width - box.right - 2 * gap });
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
    /**
     * A panel is there or not, CSS eases between the two: a visitor who stops
     * half way never sees half a text over the picture. It leaves with the page
     * (`raw`) and comes when the camera behind it (`g`) is there too, or at once
     * after a jump from the menu.
     */
    show(raw: number, g: number) {
      for (let i = 0; i < sections.length; i++) {
        const { panel } = sections[i];
        if (!panel) continue;
        const near = (at: number) => at - 2 * i > -0.08 && at - 2 * i < 1.03;
        const show = (near(raw) && (shown[i] || near(g) || Math.abs(raw - g) > 1)) || panel.contains(document.activeElement);
        if (show === shown[i]) continue;
        shown[i] = show;
        panel.style.setProperty('--show', show ? '1' : '0');
        panel.style.pointerEvents = show ? '' : 'none';
      }
    },
    reset() {
      for (const { panel } of sections) { panel?.style.removeProperty('--show'); panel?.style.removeProperty('pointer-events'); }
    },
  };
}
export type Scroll = ReturnType<typeof createScroll>;
