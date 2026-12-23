/**
 * stream.ts — the gateway diagram in depth: the same lanes as the flat SVG,
 * bent through z, with packets running along them. Lanes and packets share one
 * ribbon shader; a packet is a short bright piece of its lane.
 */
import {
  Color, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Float32BufferAttribute,
  Mesh, ShaderMaterial, Vector2, Vector3,
} from 'three';
import { GATE, LANES, LEFT, RIGHT, laneY, levels } from '../../lib/gateway-flow';

export interface Packet { lane: number; x: number; speed: number; blocked: boolean; attack: boolean; stoppedAt: number }

const COUNT = 38;
const TAIL = 0.075;
const BLOCK_RATE = 0.14;
const FADE = 0.9; // seconds
const ATTRIBUTES = ['aY', 'aZ', 'aSpan', 'aColor'];

const vertexShader = /* glsl */ `
  attribute vec2 aAt;          // along 0..1, side -1..1
  attribute vec3 aY, aZ;       // before the gate, at the gate, after it
  attribute vec4 aSpan;        // from, to, lane phase, width in px
  attribute vec4 aColor;
  uniform float uTime;
  uniform vec2 uOrigin, uSize, uScreen;
  uniform vec4 uLimits;
  uniform vec3 uPointer;       // x, y, strength
  varying vec4 vColor;
  varying float vAlong, vGlow, vDepth;

  vec3 lane(float x) {
    float squeeze = smoothstep(uLimits.x, uLimits.y, x);
    float split = smoothstep(uLimits.z, uLimits.w, x);
    float loose = 1.0 - squeeze + split * (1.0 - split) * 1.6;
    vec3 p;
    p.x = uOrigin.x + x * uSize.x;
    p.y = uOrigin.y - mix(mix(aY.x, aY.y, squeeze), aY.z, split) * uSize.y;
    p.z = mix(mix(aZ.x, aZ.y, squeeze), aZ.z, split);
    p.z += sin(x * 9.0 - uTime * 0.7 + aSpan.z * 5.0) * 0.16 * loose;
    p.y += sin(x * 7.0 - uTime * 0.5 + aSpan.z * 3.0) * 0.022 * loose;
    vec2 away = p.xy - uPointer.xy;
    float near = exp(-dot(away, away) * 9.0) * uPointer.z;
    p.xy += normalize(away + 1e-4) * near * 0.1 * min(loose, 1.0);
    vGlow = exp(-dot(away, away) * 2.6) * uPointer.z;
    return p;
  }

  void main() {
    float x = mix(aSpan.x, aSpan.y, aAt.x);
    vec4 here = projectionMatrix * modelViewMatrix * vec4(lane(x), 1.0);
    vec4 next = projectionMatrix * modelViewMatrix * vec4(lane(x + 0.004), 1.0);
    vec2 dir = normalize((next.xy / next.w - here.xy / here.w) * uScreen);
    here.xy += vec2(-dir.y, dir.x) * aAt.y * aSpan.w / uScreen * here.w;
    gl_Position = here;
    vColor = aColor;
    vAlong = aAt.x;
    vDepth = clamp(1.0 + lane(x).z * 0.5, 0.35, 1.0);
  }
`;
const fragmentShader = /* glsl */ `
  uniform vec3 uAccent;
  uniform float uTail, uOpacity;
  varying vec4 vColor;
  varying float vAlong, vGlow, vDepth;
  void main() {
    vec3 color = mix(vColor.rgb, uAccent, vGlow * (1.0 - uTail) * 0.8);
    float alpha = vColor.a * mix(vDepth, vAlong * vAlong, uTail) * uOpacity;
    gl_FragColor = vec4(color, alpha);
  }
`;

/** sRGB channels, because the ribbon shader writes straight to the screen. */
const channels = (css: string) => new Color(css).convertLinearToSRGB();

function ribbon(count: number, steps: number): InstancedBufferGeometry {
  const geometry = new InstancedBufferGeometry();
  const at: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= steps; i++) {
    at.push(i / steps, -1, i / steps, 1);
    if (i < steps) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  geometry.setIndex(index);
  geometry.setAttribute('position', new Float32BufferAttribute(new Float32Array((steps + 1) * 6), 3));
  geometry.setAttribute('aAt', new Float32BufferAttribute(at, 2));
  for (const [name, size] of [['aY', 3], ['aZ', 3], ['aSpan', 4], ['aColor', 4]] as const) {
    geometry.setAttribute(name, new InstancedBufferAttribute(new Float32Array(count * size), size).setUsage(DynamicDrawUsage));
  }
  geometry.instanceCount = count;
  return geometry;
}

/** Depth of a lane before the gate, at the gate, and after it: an open fan, a flat pass, two round cables. */
function depths(lane: number): [number, number, number] {
  const spread = lane / (LANES - 1);
  const inBundle = (lane % (LANES / 2)) / (LANES / 2 - 1);
  return [Math.sin(spread * Math.PI) * 1.5 - 0.9, Math.sin(lane * 2.4) * 0.16, Math.sin(inBundle * Math.PI * 2) * 0.12];
}

export function createStream(colors: { line: string; accent: string; stop: string }) {
  const line = channels(colors.line);
  const accent = channels(colors.accent);
  const stop = channels(colors.stop);
  const uniforms = {
    uTime: { value: 0 }, uOrigin: { value: new Vector2() }, uSize: { value: new Vector2(1, 1) },
    uScreen: { value: new Vector2(1, 1) }, uPointer: { value: new Vector3() },
    uLimits: { value: [LEFT[0], LEFT[1], RIGHT[0], RIGHT[1]] }, uAccent: { value: accent }, uOpacity: { value: 0 },
  };
  const build = (count: number, steps: number, tail: number) => {
    const material = new ShaderMaterial({ vertexShader, fragmentShader, transparent: true, depthWrite: false, side: 2, uniforms: { ...uniforms, uTail: { value: tail } } });
    const mesh = new Mesh(ribbon(count, steps), material);
    mesh.frustumCulled = false;
    mesh.renderOrder = 1 + tail;
    return mesh;
  };
  const set = (mesh: Mesh, i: number, lane: number, from: number, to: number, width: number, color: Color, alpha: number) => {
    const { aY, aZ, aSpan, aColor } = mesh.geometry.attributes;
    aY.setXYZ(i, ...levels(lane));
    aZ.setXYZ(i, ...depths(lane));
    aSpan.setXYZW(i, from, to, lane / LANES, width);
    aColor.setXYZW(i, color.r, color.g, color.b, alpha);
  };

  const lanes = build(LANES, 120, 0);
  let end = 1;
  const traffic = build(COUNT, 14, 1);

  let now = 0;
  const spawn = (x: number): Packet => ({
    lane: Math.floor(Math.random() * LANES), x, speed: 0.07 + Math.random() * 0.08,
    blocked: x < GATE && Math.random() < BLOCK_RATE, attack: false, stoppedAt: 0,
  });
  const packets = Array.from({ length: COUNT }, () => spawn(Math.random()));

  return {
    lanes, traffic, uniforms,
    /** Where the lanes reach the machines, as a share of the width. They start off screen. */
    end(x: number) {
      end = x;
      for (let i = 0; i < LANES; i++) set(lanes, i, i, -0.25, end, 1, line, 1);
      for (const name of ATTRIBUTES) lanes.geometry.attributes[name].needsUpdate = true;
    },
    /** Sends a hostile request down the lane nearest to a point of the diagram. */
    attack(x: number, y: number): Packet {
      const from = x > GATE - 0.12 ? 0.04 : x;
      let lane = 0;
      for (let i = 1; i < LANES; i++) if (Math.abs(laneY(i, from) - y) < Math.abs(laneY(lane, from) - y)) lane = i;
      // Never recycle an attack that is still on its way.
      const slot = packets.findIndex((p) => !p.attack);
      const packet: Packet = { lane, x: from, speed: 0.34, blocked: true, attack: true, stoppedAt: 0 };
      packets[Math.max(slot, 0)] = packet;
      return packet;
    },
    /** Moves the traffic. `wall` is where the gate stands, as a share of the width. */
    update(dt: number, wall: number, onBlocked: (packet: Packet) => void, onDelivered: (spark: number) => void) {
      now += dt;
      uniforms.uTime.value = now;
      packets.forEach((packet, i) => {
        let alpha = 1;
        if (packet.stoppedAt) {
          alpha = 1 - (now - packet.stoppedAt) / FADE;
          if (alpha <= 0) { packets[i] = spawn(-Math.random() * 0.2); alpha = 0; }
        } else {
          packet.x += packet.speed * dt;
          if (packet.blocked && packet.x >= wall) { packet.x = wall; packet.stoppedAt = now; onBlocked(packet); }
          if (packet.x > end) { onDelivered(packet.lane < LANES / 2 ? 0 : 1); packets[i] = spawn(-Math.random() * 0.2); }
        }
        const p = packets[i];
        const hostile = p.attack || p.stoppedAt > 0;
        set(traffic, i, p.lane, p.x - TAIL, p.x, p.attack ? 4 : 2.2, hostile ? stop : accent, alpha);
      });
      for (const name of ATTRIBUTES) traffic.geometry.attributes[name].needsUpdate = true;
    },
  };
}
export type Stream = ReturnType<typeof createStream>;
