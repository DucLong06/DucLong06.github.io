/**
 * stage.ts — the 3D version of the hero diagram, with the operator at the gate.
 * The page decides where things go: the gate, the floor and the figure's height
 * are read from the DOM, and the plane z = 0 matches CSS pixels exactly, so the
 * labels and the headline keep lining up with the scene.
 */
import { Color, Fog, MathUtils, PCFSoftShadowMap, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { GATE, laneY } from '../../lib/gateway-flow';
import { createAct } from './act';
import { createFigure } from './figure';
import { createGate } from './gate';
import { createSet } from './set';
import { createStream, type Packet } from './stream';

const FIGURE_HEIGHT = 1.8;
const HALF_FOV = MathUtils.degToRad(14);
const IDLE_AFTER = 5;            // seconds without a pointer before the operator watches the traffic
const SLOW_FRAME = 1 / 32;
const { damp, clamp } = MathUtils;

interface Options {
  hero: HTMLElement;
  box: HTMLElement;              // the diagram
  person: HTMLButtonElement;     // sits over the figure
  attackButton: HTMLButtonElement;
  gateLabel: HTMLElement;
  onReady: () => void;
  onFail: () => void;            // back to the flat diagram
}

export function mountStage({ hero, box, person, attackButton, gateLabel, onReady, onFail }: Options): void {
  // Throws where WebGL is missing or only emulated on the CPU; the caller keeps the flat diagram.
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, failIfMajorPerformanceCaveat: true, powerPreference: 'high-performance' });
  const canvas = renderer.domElement;
  canvas.className = 'hero__stage';
  canvas.setAttribute('aria-hidden', 'true');
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;

  const css = getComputedStyle(hero);
  const token = (name: string) => css.getPropertyValue(name).trim();
  const [bg, accent, cobalt, stop] = ['--bg', '--accent', '--cobalt', '--stop'].map(token);

  const scene = new Scene();
  const camera = new PerspectiveCamera();
  const { key, glow, pool, floorShadow, sparks } = createSet(scene, { accent, cobalt });
  const calm = new Color(cobalt);
  const alarm = new Color(stop);
  const stream = createStream({ line: '#3B3F48', accent, stop });
  const gate = createGate(cobalt, stop);
  const figure = createFigure();
  const act = createAct(figure);
  scene.add(stream.lanes, stream.traffic, gate.group, gate.sparks, figure.root);

  // ─── Layout: CSS pixels to metres ───────────────────────────────────────────
  let scale = 200;               // pixels per metre
  let gateX = 0;
  let floorY = 0;
  let width = 1;
  let height = 1;
  let distance = 1;
  let ratio = Math.min(devicePixelRatio, 1.75);
  const center = new Vector3();
  const toWorld = (x: number, y: number, out: Vector3) => out.set((x - gateX) / scale, (floorY - y) / scale, 0);

  const layout = () => {
    const outer = hero.getBoundingClientRect();
    const flow = box.getBoundingClientRect();
    width = outer.width;
    height = outer.height;
    scale = person.offsetHeight / FIGURE_HEIGHT;
    gateX = flow.left - outer.left + flow.width * GATE;
    floorY = flow.bottom - outer.top;
    toWorld(width / 2, height / 2, center);
    distance = height / scale / 2 / Math.tan(HALF_FOV);
    stream.uniforms.uOrigin.value.set((flow.left - outer.left - gateX) / scale, flow.height / scale);
    stream.uniforms.uSize.value.set(flow.width / scale, flow.height / scale);
    stream.uniforms.uScreen.value.set(width, height);
    const gutter = parseFloat(getComputedStyle(gateLabel.parentElement!).paddingRight);
    const size = Math.min(1, (flow.width * 0.11) / (0.36 * scale));
    stream.end((flow.width - gutter - 0.18 * size * scale) / flow.width);
    sparks.forEach(({ mesh }, i) => {
      mesh.scale.setScalar(size);
      mesh.position.set((flow.width * (1 - GATE) - gutter) / scale - 0.18 * size, (flow.height * (i ? 0.24 : 0.76)) / scale, size < 1 ? -0.55 : 0); // narrow screens: behind the operator
      mesh.rotation.y = -0.35;
    });
    scene.fog = new Fog(bg, distance + 0.9, distance + 5);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
  };

  /** Moves the eye but keeps the plane z = 0 still on screen, like looking through a window. */
  const eye = { x: 0, y: 0 };
  const aim = () => {
    const near = 0.5;
    const k = near / distance;
    const halfW = width / scale / 2;
    const halfH = height / scale / 2;
    camera.position.set(center.x + eye.x, center.y + eye.y, distance);
    camera.projectionMatrix.makePerspective((-halfW - eye.x) * k, (halfW - eye.x) * k, (halfH - eye.y) * k, (-halfH - eye.y) * k, near, 60);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  };

  // ─── Visitors ───────────────────────────────────────────────────────────────
  const pointer = { x: 0, y: 0, seen: -Infinity };
  let clock = 0;
  let threat: Packet | null = null;
  let labelTimer = 0;
  const label = gateLabel.textContent;

  const track = (event: PointerEvent) => { pointer.x = event.clientX; pointer.y = event.clientY; pointer.seen = clock; };
  const attack = (x: number, y: number) => { if (!threat) threat = stream.attack(x, y); };
  const onBoxClick = (event: MouseEvent) => {
    if (person.contains(event.target as Node)) return; // that click is a hello
    const flow = box.getBoundingClientRect();
    attack((event.clientX - flow.left) / flow.width, (event.clientY - flow.top) / flow.height);
  };
  const onAttackButton = () => attack(0.04, 0.2 + Math.random() * 0.6);
  addEventListener('pointermove', track, { passive: true });
  addEventListener('pointerdown', track, { passive: true });
  box.addEventListener('click', onBoxClick);
  attackButton.addEventListener('click', onAttackButton);
  person.addEventListener('click', act.wave);

  const point = new Vector3();
  const look = new Vector3();
  const packetAt = (packet: Packet, out: Vector3) =>
    out.set((packet.x - GATE) * stream.uniforms.uSize.value.x, (1 - laneY(packet.lane, packet.x)) * stream.uniforms.uSize.value.y, 0);

  const onBlocked = (packet: Packet) => {
    gate.hit(packetAt(packet, point), packet.attack);
    glow.color.copy(alarm);
    act.blocked(packet.attack);
    if (packet !== threat) return;
    glow.intensity = 4;
    threat = null;
    gateLabel.textContent = gateLabel.dataset.blocked!;
    gateLabel.classList.add('is-blocked');
    clearTimeout(labelTimer);
    labelTimer = window.setTimeout(() => {
      gateLabel.textContent = label;
      gateLabel.classList.remove('is-blocked');
    }, 1600);
  };
  const onDelivered = (i: number) => { sparks[i].heat = 1; };

  /** Where the operator looks: an attack first, then the pointer, then around. */
  const chooseLook = (rect: DOMRect, active: boolean) => {
    if (threat) return packetAt(threat, look).setZ(0.5);
    if (!act.arrived) return look.set(center.x * 0.3, 1.5, 6);
    if (active) return toWorld(pointer.x - rect.left, pointer.y - rect.top, look).setZ(1.1);
    const turn = clock % 11;
    if (turn < 4.5) return look.set(-2.2, 0.75, 0.9);
    if (turn < 6.5) return look.set(0, 0.8, 0.3);
    return look.set(0.1, 1.5, 6);
  };

  // ─── Loop ───────────────────────────────────────────────────────────────────
  let frame = 0;
  let last = 0;
  let slow = 0;
  let measured = 0;
  let alive = true;

  const tick = (now: number) => {
    const raw = (now - last) / 1000;
    const dt = clamp(raw, 0.001, 0.05);
    last = now;
    clock += dt;
    const rect = hero.getBoundingClientRect();
    const active = clock - pointer.seen < IDLE_AFTER;
    const scrolled = clamp(-rect.top / rect.height, 0, 1);

    eye.x = damp(eye.x, active ? ((pointer.x - rect.left) / width - 0.5) * 1.5 : Math.sin(clock * 0.3) * 0.25, 3, dt);
    eye.y = damp(eye.y, (active ? (0.5 - pointer.y / innerHeight) * 0.5 : 0) + scrolled * 2.4, 4, dt);
    aim();

    const { uPointer, uOpacity } = stream.uniforms;
    toWorld(pointer.x - rect.left, pointer.y - rect.top, point);
    uPointer.value.set(point.x, point.y, damp(uPointer.value.z, active ? 1 : 0, 4, dt));
    uOpacity.value = damp(uOpacity.value, 1, 2.5, dt);
    stream.update(dt, GATE - 5 / width, onBlocked, onDelivered);
    act.update(dt, chooseLook(rect, active), threat !== null);
    gate.update(dt);
    glow.intensity = damp(glow.intensity, 0.7, 3, dt);
    glow.color.lerp(calm, 1 - Math.exp(-3 * dt));
    for (const spark of sparks) {
      spark.heat = damp(spark.heat, 0, 4, dt);
      spark.lamp.color.set(accent).multiplyScalar(0.35 + spark.heat);
    }
    renderer.render(scene, camera);

    // Two chances: first fewer pixels and no shadows, then the flat diagram.
    if (++measured > 30 && raw < 0.5) slow = slow * 0.97 + (raw > SLOW_FRAME ? 0.03 : 0);
    if (slow > 0.75) {
      if (ratio === 1) { fail(); return; }
      ratio = 1;
      key.castShadow = false;
      slow = measured = 0;
      layout();
    }
    if (alive) frame = requestAnimationFrame(tick);
  };

  const resize = new ResizeObserver(layout);
  const visible = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (!entry.isIntersecting) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  });

  function fail(): void {
    alive = false;
    cancelAnimationFrame(frame);
    resize.disconnect();
    visible.disconnect();
    removeEventListener('pointermove', track);
    removeEventListener('pointerdown', track);
    box.removeEventListener('click', onBoxClick);
    canvas.remove();
    renderer.dispose();
    onFail();
  }
  canvas.addEventListener('webglcontextlost', fail);

  hero.prepend(canvas);
  layout();
  resize.observe(hero);
  visible.observe(hero);
  onReady();
  // For taking the still in public/operator.webp: hide everything but the gate and the figure.
  if (import.meta.env.DEV) Object.assign(window, { heroStageExtras: [stream.lanes, stream.traffic, gate.sparks, pool, floorShadow, ...sparks.map(({ mesh }) => mesh)] });
}
