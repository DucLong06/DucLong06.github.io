/**
 * story-stills.mjs — photographs the story scenes on a running dev server, with
 * nothing but Chrome and Node 22+ (built-in WebSocket).
 *
 *   npm run dev
 *   node scripts/story-stills.mjs                     writes public/story/*.webp (wide and tall)
 *   node scripts/story-stills.mjs research 5.45,14    writes PNGs of those seconds to $OUT (default: the temp folder)
 *   add --phone for the narrow layout, URL=... for another port
 */
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const URL_BASE = process.env.URL ?? 'http://127.0.0.1:4321/';
const SCENES = ['csoc', 'review', 'rag', 'blacklist', 'ocr', 'research', 'contact'];
const args = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
const phone = process.argv.includes('--phone');
const [only, seconds] = args;

// Vulkan, because Chrome's headless OpenGL path skips meshes at random with NVIDIA drivers.
const profile = mkdtempSync(join(tmpdir(), 'story-stills-'));
const chrome = spawn(process.env.CHROME ?? 'google-chrome', [
  '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--use-angle=vulkan', '--ignore-gpu-blocklist', '--no-first-run', '--hide-scrollbars', 'about:blank',
]);
const finish = (code) => {
  chrome.once('exit', () => { rmSync(profile, { recursive: true, force: true, maxRetries: 5 }); process.exit(code); });
  chrome.kill();
};
setTimeout(() => { console.error('Gave up after 100 seconds.'); finish(1); }, 100_000);

const host = await new Promise((resolve) => {
  let log = '';
  chrome.stderr.on('data', (chunk) => { log += chunk; const found = log.match(/ws:\/\/([\d.:]+)/); if (found) resolve(found[1]); });
});
const page = (await (await fetch(`http://${host}/json`)).json()).find(({ type }) => type === 'page');
const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve) => { socket.onopen = resolve; });
let id = 0;
const waiting = new Map();
socket.onmessage = ({ data }) => {
  const message = JSON.parse(data);
  waiting.get(message.id)?.(message.result);
  waiting.delete(message.id);
  if (message.method === 'Runtime.exceptionThrown') console.log('PAGE ERROR', message.params.exceptionDetails.exception?.description);
  if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'warning') console.log('PAGE WARNING', message.params.args.map((arg) => arg.value ?? arg.description).join(' '));
};
const send = (method, params = {}) => new Promise((resolve) => { waiting.set(++id, resolve); socket.send(JSON.stringify({ id, method, params })); });
const run = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }))?.result?.value;
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
await send('Runtime.enable');
await send('Page.enable');
// Without a second, scenes stop on their own still, as they do for visitors who want less motion.
if (!only) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });

async function open(scene, second, tall) {
  await send('Emulation.setDeviceMetricsOverride', { width: tall ? 390 : 1440, height: tall ? 844 : 900, deviceScaleFactor: tall ? 2 : 1, mobile: tall });
  await send('Page.navigate', { url: 'about:blank' });
  await send('Page.navigate', { url: second ? `${URL_BASE}?still=${second}` : URL_BASE });
  const figure = `document.querySelector('[data-scene=${scene}]')`;
  // A dev server reloads the page when a file changes, so keep asking for the scene.
  for (let tries = 0; tries < 60; tries++) {
    if (await run(`(() => { document.documentElement.style.scrollBehavior = 'auto'; const f = ${figure}; f?.scrollIntoView({ block: 'center' }); return f?.dataset.stage; })()`) === '3d') { await pause(700); return figure; }
    await pause(150);
  }
  throw new Error(`"${scene}" did not become 3D at ${second}s`);
}

try {
  if (only) {
    const folder = process.env.OUT ?? tmpdir();
    for (const second of seconds.split(',')) {
      const figure = await open(only, second, phone);
      const clip = await run(`(() => { const r = ${figure}.getBoundingClientRect(); return { x: r.x, y: r.y + scrollY, width: r.width, height: r.height, scale: 1 }; })()`);
      const { data } = await send('Page.captureScreenshot', { format: 'png', clip, captureBeyondViewport: true });
      const file = join(folder, `${only}${phone ? '-phone' : ''}-${second}.png`);
      writeFileSync(file, Buffer.from(data, 'base64'));
      console.log(file);
    }
  } else {
    mkdirSync('public/story', { recursive: true });
    for (const tall of [false, true]) for (const scene of SCENES) {
      const figure = await open(scene, '', tall);
      const image = await run(`${figure}.querySelector('canvas').toDataURL('image/webp', 0.82)`);
      const file = `public/story/${scene}${tall ? '-tall' : ''}.webp`;
      writeFileSync(file, Buffer.from(image.split(',')[1], 'base64'));
      console.log(file);
    }
  }
  finish(0);
} catch (error) {
  console.error(error.message);
  finish(1);
}
