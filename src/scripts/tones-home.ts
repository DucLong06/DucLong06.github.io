/**
 * tones-home.ts — home-page behaviour: the hero ribbon and its marks, drawing a
 * tone by hand, the listen buttons, and the current section in the tone bar.
 */
import { TONES, classifyStroke, contourPath, resample, toneById, type Contour, type ToneId } from '../data/tones';
import { TONE_SECONDS, sing } from './tone-voice';
import type { Lang } from '../i18n/strings';

const $ = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;
const $$ = <T extends Element>(selector: string) => [...document.querySelectorAll<T>(selector)];
const lang = document.documentElement.lang as Lang;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

const ribbon = $<SVGPathElement>('[data-ribbon]');
const stage = $<HTMLElement>('[data-stage]');
const text = $<HTMLElement>('[data-hero-text]');
const links = $$<HTMLAnchorElement>('[data-tone-link]');

/* ── Ribbon ─────────────────────────────────────────────────────────────── */
let shown: Contour = { ...TONES[0] };
let frame = 0;

function paint(contour: Contour) {
  shown = contour;
  ribbon.setAttribute('d', contourPath(contour, 1000, 100));
}

function setTone(id: ToneId, lightBar = true) {
  const target = toneById(id);
  const from = shown;
  const began = performance.now();
  const step = (now: number) => {
    const k = still ? 1 : 1 - (1 - Math.min(1, (now - began) / 450)) ** 3;
    const mix = (a: number, b: number) => a + (b - a) * k;
    paint({ pitch: target.pitch.map((p, i) => mix(from.pitch[i], p)), gap: mix(from.gap, target.gap), end: mix(from.end, target.end) });
    if (k < 1) frame = requestAnimationFrame(step);
  };
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(step);
  $$('[data-hero-mark]').forEach((mark) => mark.classList.toggle('is-on', mark.getAttribute('data-hero-mark') === id));
  links.forEach((link) => link.classList.toggle('is-lit', lightBar && link.dataset.tone === id));
}

/* ── Running through all six ─────────────────────────────────────────────── */
let timers: number[] = [];
function stopScale() {
  timers.forEach(clearTimeout);
  timers = [];
}
function runScale(gapMs: number, each?: (id: ToneId) => void) {
  stopScale();
  TONES.forEach(({ id }, i) => timers.push(window.setTimeout(() => { setTone(id); each?.(id); }, i * gapMs)));
  timers.push(window.setTimeout(() => setTone('ngang', false), TONES.length * gapMs));
}

$('[data-listen-all]').addEventListener('click', () => runScale(TONE_SECONDS * 1000 + 250, (id) => sing(toneById(id))));

$$<HTMLButtonElement>('[data-listen]').forEach((button) =>
  button.addEventListener('click', () => {
    sing(toneById(button.dataset.listen as ToneId));
    button.classList.add('is-playing');
    setTimeout(() => button.classList.remove('is-playing'), TONE_SECONDS * 1000);
  }),
);

links.forEach((link) => {
  const show = () => { stopScale(); setTone(link.dataset.tone as ToneId, false); };
  link.addEventListener('pointerenter', show);
  link.addEventListener('focus', show);
});

/* ── Drawing a tone ──────────────────────────────────────────────────────── */
let stroke: { x: number; pitch: number }[] = [];

function addPoint(event: PointerEvent) {
  const box = stage.getBoundingClientRect();
  const pitch = 5 - ((event.clientY - box.top) / box.height) * 4;
  stroke.push({ x: (event.clientX - box.left) / box.width, pitch: Math.min(5.6, Math.max(0.4, pitch)) });
}

function paintStroke() {
  const order = [...stroke].sort((a, b) => a.x - b.x);
  ribbon.setAttribute('d', order.map((p, i) => `${i ? 'L' : 'M'}${(p.x * 1000).toFixed(1)} ${((5 - p.pitch) * 25).toFixed(1)}`).join(''));
}

function report(id: ToneId) {
  const tone = toneById(id);
  const go = document.createElement('a');
  go.href = `#${tone.section}`;
  go.textContent = `${text.dataset.go} ${tone.label[lang]}`;
  text.replaceChildren(
    text.dataset.result!.replace('{tone}', tone.name).replace('{word}', tone.word.toLowerCase()).replace('{meaning}', tone.meaning[lang]) + ' ',
    go,
  );
}

stage.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  stopScale();
  cancelAnimationFrame(frame);
  stage.setPointerCapture(event.pointerId);
  stroke = [];
  addPoint(event);
});
stage.addEventListener('pointermove', (event) => {
  if (!stroke.length) return;
  addPoint(event);
  paintStroke();
});
stage.addEventListener('pointerup', () => {
  if (!stroke.length) return;
  const xs = stroke.map((p) => p.x);
  const span = Math.max(...xs) - Math.min(...xs);
  if (span > 0.04) {
    const pitch = resample(stroke);
    const id = classifyStroke(pitch, span);
    // start the morph from the hand-drawn shape, stretched to the full staff
    shown = { pitch, gap: 0, end: 1 };
    setTone(id);
    sing(toneById(id));
    report(id);
  } else {
    setTone('ngang', false);
  }
  stroke = [];
});
// The browser took the gesture for scrolling
stage.addEventListener('pointercancel', () => { stroke = []; setTone('ngang', false); });

/* ── Current section ─────────────────────────────────────────────────────── */
const current = new IntersectionObserver(
  (entries) =>
    entries.forEach(({ target, isIntersecting }) => {
      const link = links.find((l) => l.hash === `#${target.id}`);
      if (!isIntersecting) return link?.removeAttribute('aria-current');
      link?.setAttribute('aria-current', 'true');
      // The visitor has left the hero: drop whatever the intro was lighting up
      stopScale();
      setTone('ngang', false);
    }),
  { rootMargin: '-45% 0px -54% 0px' },
);
$$('section.tone').forEach((section) => current.observe(section));

/* One pass through the six tones on arrival, under five seconds, then it rests */
if (!still && scrollY < 200) document.fonts.ready.then(() => { if (!timers.length && !stroke.length) runScale(700); });
