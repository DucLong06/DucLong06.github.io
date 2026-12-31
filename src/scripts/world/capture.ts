/**
 * capture.ts — DEV only: `?station=rag&p=0.45&t=2.6&bare=1` freezes the world at
 * one moment for scripts/story-stills.mjs, and records frame statistics.
 */
import { PLACES } from './registry';

export interface Capture {
  station: number;
  /** story progress, 1..2 is the walk after it, null is the station's still */
  p: number | null;
  time: number;
  bare: boolean;
}

export const STILL_TIME = 8.45;   // ambient seconds of every still: the hero's impact

export function readCapture(): Capture | null {
  const query = new URLSearchParams(location.search);
  const station = PLACES.findIndex((place) => place.id === query.get('station'));
  if (station < 0) return null;
  const number = (name: string) => (query.has(name) ? Number(query.get(name)) : null);
  const bare = query.has('bare');
  if (bare) {
    const style = document.createElement('style');
    style.textContent = 'html { scrollbar-gutter: auto !important; } body > :not(canvas) { visibility: hidden !important; }';
    document.head.append(style);
  }
  return { station, p: number('p'), time: number('t') ?? STILL_TIME, bare };
}

export interface Stats {
  frames: number[];
  tier: number;
  calls: number;
  triangles: number;
  geometries: number;
  textures: number;
}

export function createStats(): Stats {
  const stats: Stats = { frames: [], tier: 0, calls: 0, triangles: 0, geometries: 0, textures: 0 };
  Object.assign(window, { worldStats: stats });
  return stats;
}

/** `worldGo(p, t)` moves a capture to another moment; `worldReady` is set again when it is drawn. */
export function onNext(capture: Capture, go: () => void): void {
  Object.assign(window, { worldGo: (p: number | null, time: number | null) => {
    Object.assign(window, { worldReady: undefined });
    capture.p = p;
    capture.time = time ?? STILL_TIME;
    go();
  } });
}

export const ready = (capture: Capture, p: number): void => {
  Object.assign(window, { worldReady: `${PLACES[capture.station].id}@${capture.p ?? p}` });
};
