/**
 * story-stills.mjs — photographs the world on a running dev server, with nothing
 * but Chrome and Node 22+ (Node 20 needs --experimental-websocket).
 *
 *   node scripts/story-stills.mjs rag:0.05,0.3,0.95 ocr:0.6 [--phone] [--vi] [--out DIR]
 *       p from 1 to 2 is the walk after the station; `0@2.4` also sets the ambient second
 *   node scripts/story-stills.mjs --fallback    writes public/story/<id>.webp and <id>-tall.webp
 *   node scripts/story-stills.mjs --fps         scrolls down and up once and prints frame times
 *   URL=http://127.0.0.1:4700/ for another port
 */
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const STATIONS = ['hero', 'about', 'review', 'rag', 'blacklist', 'ocr', 'research', 'skills', 'projects', 'contact'];
const argv = process.argv.slice(2);
const flag = (name) => argv.includes(`--${name}`);
const folder = argv.includes('--out') ? argv[argv.indexOf('--out') + 1] : (process.env.OUT ?? tmpdir());
const marks = argv.filter((arg, i) => !arg.startsWith('--') && argv[i - 1] !== '--out');
const base = new URL(flag('vi') ? 'vi/' : '', process.env.URL ?? 'http://127.0.0.1:4321/').href;

// Vulkan, because Chrome's headless OpenGL path skips meshes at random with NVIDIA drivers.
const profile = mkdtempSync(join(tmpdir(), 'story-stills-'));
const chrome = spawn(process.env.CHROME ?? 'google-chrome', [
  '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--use-angle=vulkan', '--ignore-gpu-blocklist', '--no-first-run', '--hide-scrollbars', 'about:blank',
], { detached: true });   // its own process group, so its helpers leave with it
let failed = false;
const finish = (code) => {
  // Chrome's helpers are still writing as it leaves, so wait a moment before clearing its profile.
  chrome.once('exit', () => setTimeout(() => {
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); } catch { console.warn(`Left behind: ${profile}`); }
    process.exit(code);
  }, 500));
  process.kill(-chrome.pid);
};
setTimeout(() => { console.error('Gave up after 10 minutes.'); finish(1); }, 600_000).unref();
process.on('uncaughtException', (error) => { console.error(error); finish(1); });
process.on('SIGTERM', () => finish(1));
process.on('SIGINT', () => finish(1));

const host = await new Promise((resolve) => {
  let log = '';
  chrome.stderr.on('data', (chunk) => { log += chunk; const found = log.match(/ws:\/\/([\d.:]+)/); if (found) resolve(found[1]); });
});
const page = (await (await fetch(`http://${host}/json`)).json()).find(({ type }) => type === 'page');
const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve) => { socket.onopen = resolve; });
let id = 0;
const waiting = new Map();
const describe = (args) => args.map((arg) => arg.value ?? arg.description).join(' ');
socket.onmessage = ({ data }) => {
  const message = JSON.parse(data);
  waiting.get(message.id)?.(message.result);
  waiting.delete(message.id);
  if (message.method === 'Runtime.exceptionThrown') { failed = true; console.log('PAGE ERROR', message.params.exceptionDetails.exception?.description); }
  if (message.method === 'Runtime.consoleAPICalled' && ['warning', 'error'].includes(message.params.type)) {
    failed ||= message.params.type === 'error';
    console.log(`PAGE ${message.params.type.toUpperCase()}`, describe(message.params.args));
  }
};
const send = (method, params = {}) => new Promise((resolve) => { waiting.set(++id, resolve); socket.send(JSON.stringify({ id, method, params })); });
const run = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }))?.result?.value;
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
await send('Runtime.enable');
await send('Page.enable');
// The dev server's reload socket would restart the page whenever someone saves a file.
await send('Page.addScriptToEvaluateOnNewDocument', { source: `
  window.WebSocket = class extends EventTarget { send() {} close() {} };
  addEventListener('DOMContentLoaded', () => document.head.insertAdjacentHTML('beforeend', '<style>astro-dev-toolbar { display: none !important; }</style>'));
` });

const viewport = (width, height, deviceScaleFactor, mobile) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile });

/** Loads `query` and waits for `ready` to become true, trying twice. */
async function open(query, ready) {
  for (let attempt = 0; attempt < 2; attempt++) {
    await send('Page.navigate', { url: 'about:blank' });
    await send('Page.navigate', { url: base + query });
    for (const until = Date.now() + 15_000; Date.now() < until;) {
      await pause(100);
      if (await run(ready)) return;
    }
  }
  throw new Error(`Not ready: ${base}${query}`);
}

let shown = '';
async function shoot(station, mark, file, options = {}) {
  const [p, t] = String(mark).split('@');
  const ready = `typeof window.worldReady === 'string' && window.worldReady.startsWith('${station}@')`;
  if (shown === station) {
    await run(`worldGo(${p || null}, ${t || null})`);
    for (const until = Date.now() + 15_000; !(await run(ready));) {
      if (Date.now() > until) throw new Error(`Not ready: ${station} ${mark}`);
      await pause(30);
    }
  } else {
    const query = new URLSearchParams({ station, ...(p && { p }), ...(t && { t }), ...(options.bare && { bare: '1' }) });
    await open(`?${query}`, ready);
    shown = station;
  }
  const { data } = await send('Page.captureScreenshot', options.format ?? { format: 'png' });
  writeFileSync(file, Buffer.from(data, 'base64'));
  console.log(file);
  return Buffer.byteLength(data, 'base64');
}

async function fps() {
  await viewport(1440, 900, 1, false);
  await open('', `document.documentElement.dataset.world === '3d'`);
  await pause(1000);
  const stats = await run(`new Promise((resolve) => {
    document.documentElement.style.scrollBehavior = 'auto';
    const end = document.documentElement.scrollHeight - innerHeight;
    const start = performance.now();
    worldStats.frames.length = 0;
    const step = (now) => {
      const k = (now - start) / 20000;
      scrollTo(0, end * (k < 0.5 ? k * 2 : Math.max(0, 2 - k * 2)));
      if (k < 1) requestAnimationFrame(step);
      else resolve({ ...worldStats, world: document.documentElement.dataset.world ?? 'flat' });
    };
    requestAnimationFrame(step);
  })`);
  const times = stats.frames.sort((a, b) => a - b).map((s) => s * 1000);
  const at = (q) => times[Math.floor((times.length - 1) * q)]?.toFixed(1);
  console.log(`frames ${times.length}  median ${at(0.5)} ms  p95 ${at(0.95)} ms  tier ${['high', 'medium', 'low'][stats.tier]}  world ${stats.world}`);
  console.log(`max calls ${stats.calls}  max triangles ${stats.triangles}  geometries ${stats.geometries}  textures ${stats.textures}`);
}

async function fallback() {
  mkdirSync('public/story', { recursive: true });
  for (const [suffix, width, height, scale] of [['', 1200, 1080, 1], ['-tall', 390, 390, 2]]) {
    await viewport(width, height, scale, false);
    shown = '';
    for (const station of STATIONS) {
      const file = `public/story/${station}${suffix}.webp`;
      // Under 90 KB each.
      for (let quality = 82; quality >= 40; quality -= 14) {
        if (await shoot(station, '', file, { bare: true, format: { format: 'webp', quality } }) <= 90_000) break;
      }
    }
  }
}

try {
  if (flag('fps')) await fps();
  else if (flag('fallback')) await fallback();
  else {
    const phone = flag('phone');
    await viewport(phone ? 390 : 1440, phone ? 844 : 900, phone ? 2 : 1, phone);
    mkdirSync(folder, { recursive: true });
    for (const entry of marks) {
      const [station, list = '0'] = entry.split(':');
      for (const mark of list.split(',')) {
        await shoot(station, mark, join(folder, `${station}${phone ? '-phone' : ''}${flag('vi') ? '-vi' : ''}-${mark}.png`));
      }
    }
  }
  finish(failed ? 1 : 0);
} catch (error) {
  console.error(error.message);
  finish(1);
}
