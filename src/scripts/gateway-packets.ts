/**
 * gateway-packets.ts — requests moving through the hero diagram.
 * The lanes themselves are static SVG; this only draws the packets, and only
 * while the diagram is on screen and motion is welcome.
 */
import { GATE, LANES, laneY } from '../lib/gateway-flow';

interface Packet { lane: number; x: number; speed: number; blocked: boolean; stoppedAt: number }

const COUNT = 34;
const TAIL = 0.07;       // share of the width
const STEPS = 8;         // straight pieces per tail
const BLOCK_RATE = 0.2;
const FADE_MS = 900;

function spawn(x: number): Packet {
  return {
    lane: Math.floor(Math.random() * LANES),
    x,
    speed: 0.07 + Math.random() * 0.08, // widths per second
    blocked: x < GATE && Math.random() < BLOCK_RATE,
    stoppedAt: 0,
  };
}

function start(flow: HTMLElement, canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const style = getComputedStyle(flow);
  const pass = style.getPropertyValue('--accent').trim();
  const stop = style.getPropertyValue('--stop').trim();
  const packets = Array.from({ length: COUNT }, () => spawn(Math.random()));
  let w = 0;
  let h = 0;
  let last = 0;
  let frame = 0;

  new ResizeObserver(() => {
    const ratio = Math.min(devicePixelRatio, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.lineWidth = 2;
  }).observe(canvas);

  const drawTail = ({ lane, x }: Packet, color: string, alpha: number) => {
    const from = x - TAIL;
    const fade = ctx.createLinearGradient(from * w, 0, x * w, 0);
    fade.addColorStop(0, `${color}00`); // both colours are #RRGGBB tokens
    fade.addColorStop(1, color);
    ctx.strokeStyle = fade;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(from * w, laneY(lane, from) * h);
    for (let i = 1; i <= STEPS; i++) {
      const at = from + (TAIL * i) / STEPS;
      ctx.lineTo(at * w, laneY(lane, at) * h);
    }
    ctx.stroke();
  };

  const tick = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    ctx.clearRect(0, 0, w, h);
    packets.forEach((packet, i) => {
      if (packet.stoppedAt) {
        const age = (now - packet.stoppedAt) / FADE_MS;
        if (age >= 1) { packets[i] = spawn(-Math.random() * 0.2); return; }
        drawTail(packet, stop, 1 - age);
        ctx.globalAlpha = 1 - age;
        ctx.fillStyle = stop;
        ctx.beginPath();
        ctx.arc(packet.x * w, laneY(packet.lane, packet.x) * h, 4, 0, 2 * Math.PI);
        ctx.fill();
        return;
      }
      packet.x += packet.speed * dt;
      const wall = GATE - 6 / w;
      if (packet.blocked && packet.x >= wall) { packet.x = wall; packet.stoppedAt = now; }
      if (packet.x > 1 + TAIL) packets[i] = spawn(-Math.random() * 0.2);
      else drawTail(packet, pass, 1);
    });
    ctx.globalAlpha = 1;
    frame = requestAnimationFrame(tick);
  };

  new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry.isIntersecting) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }).observe(flow);
}

const flow = document.querySelector<HTMLElement>('[data-flow]');
const canvas = flow?.querySelector('canvas');
if (flow && canvas) {
  // Lanes near the pointer light up through a CSS mask that follows it.
  flow.addEventListener('pointermove', (event) => {
    const box = flow.getBoundingClientRect();
    flow.style.setProperty('--mx', `${event.clientX - box.left}px`);
    flow.style.setProperty('--my', `${event.clientY - box.top}px`);
  });
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) start(flow, canvas);
}
