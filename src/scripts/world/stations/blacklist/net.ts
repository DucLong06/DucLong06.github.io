/**
 * net.ts — draws the network: pucks and hub masts, links, the coral shells and
 * their shards, packets on clean links and the cobalt ground that has been won back.
 */
import {
  BoxGeometry, Color, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, Mesh, MeshStandardMaterial, PlaneGeometry,
  Quaternion, ShaderMaterial, SphereGeometry, TetrahedronGeometry, TorusGeometry, Vector3, Vector4,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp01, drop, hash, phase, ring, spring } from '../../motion';
import { glow, Instances, solid } from '../../shapes';
import type { StationKit } from '../../types';
import type { Graph, Layout } from './graph';
import { BURST, type Plan } from './plan';

const SHARDS = 8;
const BIG = 32;
const SPOTS = 48;

function spiked() {
  const corners = new IcosahedronGeometry(1, 0).getAttribute('position');
  const parts = [new IcosahedronGeometry(0.66, 0)];
  const seen = new Set<string>();
  const way = new Vector3();
  const up = new Vector3(0, 1, 0);
  for (let i = 0; i < corners.count; i++) {
    way.fromBufferAttribute(corners, i);
    const key = way.toArray().map((v) => v.toFixed(2)).join();
    if (seen.has(key)) continue;
    seen.add(key);
    const spike = new ConeGeometry(0.24, 0.7, 7).toNonIndexed() as IcosahedronGeometry;
    spike.applyQuaternion(new Quaternion().setFromUnitVectors(up, way));
    spike.translate(way.x * 0.82, way.y * 0.82, way.z * 0.82);
    parts.push(spike);
  }
  return mergeGeometries(parts)!;
}

export function createNet({ colors }: StationKit, graph: Graph, plan: Plan, area: Layout) {
  const { nodes, edges, sick } = graph;
  const hubs = nodes.filter((n) => n.hub);
  const group = new Group();
  const threat = new MeshStandardMaterial({ color: colors.stop, emissive: colors.stop, emissiveIntensity: 0.55, roughness: 0.35, flatShading: true });
  const pucks = new Instances(new CylinderGeometry(1, 1.12, 0.06, 20), solid('#FFFFFF', 0.45, 0.15), nodes.length);
  const caps = new Instances(new TorusGeometry(0.62, 0.14, 6, 24).rotateX(Math.PI / 2), glow('#FFFFFF'), nodes.length);
  const masts = new Instances(new CylinderGeometry(0.014, 0.022, 0.35, 8).translate(0, 0.175, 0), solid(colors.shell, 0.35, 0.5), hubs.length);
  const tips = new Instances(new SphereGeometry(0.034, 10, 8), glow('#FFFFFF'), hubs.length);
  const links = new Instances(new BoxGeometry(1, 0.012, 1), glow('#FFFFFF'), edges.length);
  const creep = new Instances(new BoxGeometry(1, 0.016, 1), glow(colors.stop, 1.3), edges.length);
  const shells = new Instances(spiked(), threat, sick.length + 1);
  const shards = new Instances(new TetrahedronGeometry(0.075), threat, (sick.length - 1) * SHARDS + BIG);
  const packets = new Instances(new SphereGeometry(0.028, 8, 6), glow('#EAF0FF', 1.8), 24);
  pucks.castShadow = shells.castShadow = shards.castShadow = true;
  pucks.receiveShadow = true;

  // The ground that is clean again: the union of the discs, with a bright rim.
  const uniforms = { uSpot: { value: Array.from({ length: SPOTS }, () => new Vector3(0, 0, -1)) }, uColor: { value: new Color(colors.cobalt) }, uRim: { value: new Color(colors.accent) }, uEnd: { value: new Vector4(area.x0 - 0.2, area.x1 + 0.2, area.z0 - 0.2, area.z1 + 0.15) } };
  const ground = new Mesh(new PlaneGeometry(9, 7).rotateX(-Math.PI / 2), new ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vAt; void main() { vec4 w = vec4(position + vec3(0.6, 0.0, -0.2), 1.0); vAt = w.xz; gl_Position = projectionMatrix * modelViewMatrix * w; }',
    fragmentShader: `uniform vec3 uSpot[${SPOTS}]; uniform vec3 uColor, uRim; uniform vec4 uEnd; varying vec2 vAt;
      void main() {
        float d = 9.0;
        for (int i = 0; i < ${SPOTS}; i++) if (uSpot[i].z > 0.0) d = min(d, distance(vAt, uSpot[i].xy) - uSpot[i].z);
        // Held inside a rounded rectangle, so the rim runs along the border and no disc is sliced off.
        vec2 q = abs(vAt - (uEnd.xz + uEnd.yw) * 0.5) - (uEnd.yw - uEnd.xz) * 0.5 + 0.3;
        d = max(d, length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.3);
        float inside = smoothstep(0.02, -0.02, d);
        float rim = smoothstep(0.04, 0.0, abs(d));
        float soft = exp(-max(d, 0.0) * 12.0);
        float a = max(inside * 0.4, rim * 0.95) + (1.0 - inside) * soft * 0.18;
        gl_FragColor = vec4(mix(uColor, uRim, rim), a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  ground.position.y = 0.006;
  group.add(ground, links, creep, pucks, caps, masts, tips, shells, shards, packets);

  const idle = new Color('#A3B0DC');
  const wire = new Color('#8C9DD6');
  const [stop, accent, cobalt, white] = [colors.stop, colors.accent, colors.cobalt, '#EAF0FF'].map((c) => new Color(c));
  const tint = new Color();
  const at = new Vector3();
  const size = new Vector3();
  const turn = new Quaternion();
  const axis = new Vector3();
  const X = new Vector3(1, 0, 0);
  const Y = new Vector3(0, 1, 0);
  const lift = new Float32Array(nodes.length);

  const stretch = (mesh: Instances, i: number, a: number, b: number, k: number, wide: number, y: number, color?: Color) => {
    const dx = nodes[b].x - nodes[a].x;
    const dz = nodes[b].z - nodes[a].z;
    const length = Math.hypot(dx, dz) * k;
    turn.setFromAxisAngle(Y, Math.atan2(-dz, dx));
    at.set(nodes[a].x + (dx * k) / 2, y, nodes[a].z + (dz * k) / 2);
    mesh.put(i, at, turn, size.set(length, 1, wide), color);
  };

  return {
    group,
    /** `extra` is a node a visitor has just infected, its second of life and when it is cracked. */
    update(t: number, time: number, extra: { node: number; age: number; broken: number }) {
      let spot = 0;
      for (const i of sick) {
        if (!i) continue;
        const k = spring(t - plan.crack[i], 1.6);
        uniforms.uSpot.value[spot++].set(nodes[i].x, nodes[i].z, t > plan.crack[i] ? 0.6 * k : -1);
      }
      const wave = t - BURST;
      uniforms.uSpot.value[spot++].set(nodes[0].x, nodes[0].z, wave > 0 ? 7.5 * spring(wave, 0.45) : -1);
      while (spot < SPOTS) uniforms.uSpot.value[spot++].z = -1;

      let hub = 0;
      nodes.forEach((n, i) => {
        const bad = t >= n.bad && t < plan.crack[i];
        const won = clamp01((t - plan.clean[i]) * 4);
        const since = t - plan.clean[i];
        lift[i] = since > 0 && since < 0.6 ? Math.abs(ring(since, 0.09, 1.7, 4)) : 0;
        const r = i === 0 ? 0.24 : n.hub ? 0.14 : 0.085;
        at.set(n.x, 0.035 + lift[i], n.z);
        tint.copy(idle).lerp(cobalt, won);
        if (bad) tint.copy(stop).multiplyScalar(0.7);
        pucks.put(i, at, null, size.set(r, 1, r), tint);
        at.y += 0.033;
        tint.copy(wire).lerp(accent, won).multiplyScalar(1 + won * 0.6);
        if (bad) tint.copy(stop);
        caps.put(i, at, null, r, tint);
        if (!n.hub) return;
        // A cracked hub's mast shakes at 2 Hz.
        turn.setFromAxisAngle(X, ring(since, i === 0 ? 0.45 : 0.18, 2, 1.6));
        at.set(n.x, 0.06 + lift[i], n.z);
        masts.put(hub, at, turn, size.set(1, i === 0 ? 1.7 : 1, 1));
        at.set(0, i === 0 ? 0.6 : 0.35, 0).applyQuaternion(turn);
        at.x += n.x; at.y += 0.06 + lift[i]; at.z += n.z;
        tips.put(hub++, at, null, i === 0 ? 1.5 : 1, tint);
      });

      let grown = 0;
      edges.forEach(([a, b], i) => {
        const [first, second] = nodes[a].bad <= nodes[b].bad ? [a, b] : [b, a];
        const one = clamp01((t - plan.clean[a]) * 3);
        const two = clamp01((t - plan.clean[b]) * 3);
        const won = Math.min(one, two);
        tint.copy(wire).lerp(accent, won);
        stretch(links, i, a, b, 1, 0.022 + won * 0.008, 0.014, tint);
        // The red runs along a link from the node that was bad first.
        const from = nodes[second].bad;
        const k = phase(t, from - 0.45, from);
        if (from < Infinity && k > 0 && t < Math.min(plan.crack[first], plan.crack[second])) stretch(creep, grown++, first, second, k, 0.034, 0.024);
      });
      creep.count = grown;

      let piece = 0;
      sick.forEach((i, k) => {
        const n = nodes[i];
        const gone = t - plan.crack[i];
        const big = i === 0 ? 0.3 : 0.135;
        const born = n.bad < -1 ? 1 : spring(t - n.bad, 3, 0.3);
        const throb = 1 + Math.sin(time * 5.2 + k * 2.1) * 0.07;
        // Under a crawler's grip the shell is squeezed before it gives.
        const strain = clamp01(1 + gone * (i === 0 ? 0.9 : 2.5)) * (gone < 0 ? 1 : 0);
        at.set(n.x + Math.sin(t * 70) * 0.012 * strain * (i ? 0.4 : 1), big + 0.05, n.z);
        turn.setFromAxisAngle(Y, k * 1.7 + time * 0.25);
        const s = gone < 0 && t >= n.bad ? big * born * throb : 0;
        shells.put(k, at, turn, size.set(s * (1 + 0.2 * strain), s * (1 - 0.15 * strain), s * (1 + 0.2 * strain)));
        const count = i === 0 ? BIG : SHARDS;
        for (let j = 0; j < count; j++, piece++) {
          const h = hash(piece * 3 + 1);
          const a = (j / count) * Math.PI * 2 + h;
          const far = (i === 0 ? 0.55 + h * 0.9 : 0.16 + h * 0.3) * (1 - Math.exp(-Math.max(0, gone) * 3.5));
          const up = i === 0 ? 0.3 + h * 0.6 : 0.16 + h * 0.18;
          const height = gone < 0.18 ? big + up * Math.sin((gone / 0.18) * (Math.PI / 2)) : 0.03 + drop(gone - 0.18, big + up - 0.03, 0.3);
          at.set(n.x + Math.cos(a) * far, height, n.z + Math.sin(a) * far);
          turn.setFromAxisAngle(axis.set(h - 0.5, 0.5, 0.5 - hash(piece)).normalize(), Math.min(gone, 0.8) * 9 + j);
          const fade = gone < 0 ? 0 : 1 - phase(gone, i === 0 ? 2.2 : 1.1, i === 0 ? 3 : 1.8);
          shards.put(piece, at, turn, (i === 0 ? 1.4 : 0.9) * fade);
        }
      });
      // The one a visitor asked for, in the spare last slot.
      const asked = nodes[extra.node];
      at.set(asked.x, 0.19, asked.z);
      turn.setFromAxisAngle(Y, time);
      shells.put(sick.length, at, turn, extra.node ? 0.14 * spring(extra.age, 3, 0.3) * (extra.age < extra.broken ? 1 : 0) : 0);

      // Packets hop on links that are clean at both ends.
      let sent = 0;
      for (let k = 0; k < 48 && sent < packets.instanceMatrix.count; k++) {
        const [a, b] = edges[(k * 37) % edges.length];
        if (t < Math.max(plan.clean[a], plan.clean[b]) + 0.3) continue;
        const u = (time * 0.9 + k * 0.29) % 1;
        at.set(nodes[a].x + (nodes[b].x - nodes[a].x) * u, 0.05, nodes[a].z + (nodes[b].z - nodes[a].z) * u);
        packets.put(sent++, at, null, Math.sin(u * Math.PI) + 0.3, white);
      }
      packets.count = sent;
      for (const mesh of [pucks, caps, masts, tips, links, creep, shells, shards, packets]) mesh.commit();
    },
  };
}
