/**
 * motion.ts — how things move, as closed forms of time, so scrolling backwards
 * gives the same picture. Only type imports: scripts/motion-check.ts runs it in Node.
 */
import type { Vector3 } from 'three';
import type { Direction } from './types';

export const G = 9.81;
const TAU = Math.PI * 2;

export const clamp01 = (k: number): number => (k < 0 ? 0 : k > 1 ? 1 : k);
/** linear 0..1, for TIME only */
export const phase = (t: number, from: number, to: number): number => clamp01((t - from) / (to - from));
/** minimum jerk, for hands and heads */
export const reach = (k: number): number => { const c = clamp01(k); return c * c * c * (10 + c * (6 * c - 15)); };

/** Step response of a spring from 0 to 1. */
export function spring(t: number, hz: number, zeta = 1): number {
  if (t <= 0) return 0;
  const w = TAU * hz;
  if (zeta >= 1) return 1 - Math.exp(-w * t) * (1 + w * t);
  const wd = w * Math.sqrt(1 - zeta * zeta);
  return 1 - Math.exp(-zeta * w * t) * (Math.cos(wd * t) + ((zeta * w) / wd) * Math.sin(wd * t));
}

/** A decaying swing: recoil, rocking, pendulum. */
export const ring = (t: number, size: number, hz: number, decay: number): number =>
  t <= 0 ? 0 : size * Math.exp(-decay * t) * Math.sin(TAU * hz * t);

/** Height above rest of something let go at `height`; `bounce` is the share of speed it keeps. */
export function drop(t: number, height: number, bounce: number): number {
  if (t <= 0) return height;
  const fall = Math.sqrt((2 * height) / G);
  if (t < fall) return height - (G * t * t) / 2;
  let rest = t - fall;
  for (let speed = G * fall * bounce; speed > 0.08; speed *= bounce) {
    const hop = (2 * speed) / G;
    if (rest < hop) return speed * rest - (G * rest * rest) / 2;
    rest -= hop;
  }
  return 0;
}

/** Ballistic flight under G from `from` to `to` in `seconds`, clamped at both ends. */
export function toss(out: Vector3, from: Vector3, to: Vector3, seconds: number, t: number): Vector3 {
  const k = t < 0 ? 0 : t > seconds ? seconds : t;
  out.lerpVectors(from, to, k / seconds);
  out.y += (G / 2) * k * (seconds - k);
  return out;
}

/** Distance covered by something that starts at `speed` and slows with `drag`. */
export const coast = (t: number, speed: number, drag: number): number => (t <= 0 ? 0 : (speed / drag) * (1 - Math.exp(-drag * t)));

export interface Key { t: number; v: number[] }

/** Monotone cubic (PCHIP) through keys: smooth, never overshoots, flat where values repeat. */
export function track(keys: Key[]): (t: number, out: number[]) => number[] {
  const n = keys.length;
  const size = keys[0].v.length;
  const slopes = keys.map((_, i) => Array.from({ length: size }, (__, j) => {
    if (i === 0 || i === n - 1) return 0;
    const h0 = keys[i].t - keys[i - 1].t;
    const h1 = keys[i + 1].t - keys[i].t;
    const d0 = (keys[i].v[j] - keys[i - 1].v[j]) / h0;
    const d1 = (keys[i + 1].v[j] - keys[i].v[j]) / h1;
    if (d0 * d1 <= 0) return 0;
    const w0 = 2 * h1 + h0;
    const w1 = h1 + 2 * h0;
    return (w0 + w1) / (w0 / d0 + w1 / d1);
  }));
  return (t, out) => {
    let i = 0;
    while (i < n - 2 && t >= keys[i + 1].t) i++;
    const a = keys[i];
    const b = keys[Math.min(i + 1, n - 1)];
    const h = b.t - a.t || 1;
    const s = clamp01((t - a.t) / h);
    const s2 = s * s;
    const s3 = s2 * s;
    for (let j = 0; j < size; j++) {
      out[j] = (2 * s3 - 3 * s2 + 1) * a.v[j] + (s3 - 2 * s2 + s) * h * slopes[i][j]
        + (3 * s2 - 2 * s3) * b.v[j] + (s3 - s2) * h * slopes[Math.min(i + 1, n - 1)][j];
    }
    return out;
  };
}

/** Simulates once at 120 Hz from `state`, then replays any moment by time. */
export function record(state: Float32Array, seconds: number, step: (state: Float32Array, dt: number) => void): (t: number, out: Float32Array) => Float32Array {
  const size = state.length;
  const frames = Math.ceil(seconds * 120);
  const tape = new Float32Array((frames + 1) * size);
  tape.set(state);
  for (let i = 1; i <= frames; i++) {
    step(state, 1 / 120);
    tape.set(state, i * size);
  }
  return (t, out) => {
    const at = Math.min(Math.max(t * 120, 0), frames);
    const i = Math.min(Math.floor(at), frames - 1);
    const k = at - i;
    for (let j = 0; j < size; j++) out[j] = tape[i * size + j] * (1 - k) + tape[(i + 1) * size + j] * k;
    return out;
  };
}

export interface Follow { x: number; v: number }

/** Exact critically damped step towards `target`, in real time. */
export function follow(state: Follow, target: number, omega: number, dt: number): number {
  const off = state.x - target;
  const push = (state.v + omega * off) * dt;
  const fade = Math.exp(-omega * dt);
  state.v = (state.v - omega * push) * fade;
  state.x = target + (off + push) * fade;
  return state.x;
}

/** Turns `from` towards `to` by share `k`, the short way round. */
export const turnTo = (from: number, to: number, k: number): number =>
  from + (((((to - from + Math.PI) % TAU) + TAU) % TAU) - Math.PI) * k;

/** A walk through timed points. Equal points in a row are standing still. */
export function route(points: { t: number; x: number; z: number; heading?: number }[]): (t: number, out: Direction) => void {
  const legs = points.slice(1).map((b, i) => {
    const a = points[i];
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    const way = length > 0.01 ? Math.atan2(b.x - a.x, b.z - a.z) : null;
    return { a, b, length, way, gone: 0 };
  });
  let sum = 0;
  let facing = points[0].heading ?? legs.find((leg) => leg.way !== null)?.way ?? 0;
  const headings = [facing];
  for (const leg of legs) {
    leg.gone = sum;
    sum += leg.length;
    facing = leg.b.heading ?? leg.way ?? facing;
    headings.push(facing);
  }
  return (t, out) => {
    let i = 0;
    while (i < legs.length - 1 && t >= legs[i].b.t) i++;
    const leg = legs[i];
    if (!leg) { out.at.set(points[0].x, 0, points[0].z); out.heading = facing; out.walk = out.gone = 0; return; }
    const { a, b, length, way } = leg;
    const u = phase(t, a.t, b.t);
    const k = reach(u);
    out.at.set(a.x + (b.x - a.x) * k, 0, a.z + (b.z - a.z) * k);
    out.gone = leg.gone + length * k;
    out.walk = way === null ? 0 : clamp01((length * 30 * u * u * (1 - u) * (1 - u)) / (b.t - a.t) / 0.7);
    out.heading = way === null
      ? turnTo(headings[i], headings[i + 1], reach(u))
      : turnTo(turnTo(headings[i], way, reach(u / 0.25)), headings[i + 1], reach((u - 0.75) / 0.25));
  };
}

/** One mulberry32 step: a 0..1 number for this seed. */
function mix(seed: number): number {
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Small seeded generator (mulberry32). */
export function seeded(seed: number): () => number {
  return () => mix((seed = (seed + 0x6d2b79f5) | 0));
}

/** 0..1, variety per loop index. */
export const hash = (n: number): number => mix((Math.imul(n | 0, 0x9e3779b1) + 0x6d2b79f5) | 0);
