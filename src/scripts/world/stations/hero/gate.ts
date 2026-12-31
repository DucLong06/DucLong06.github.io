/**
 * gate.ts — the guardrail: a frame across the stream and a cobalt pane that
 * shoots up out of a floor slot. A hit leaves a coral ripple on it.
 */
import {
  BoxGeometry, Color, ConeGeometry, DoubleSide, Group, Mesh, PlaneGeometry, ShaderMaterial, SphereGeometry, TorusGeometry, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { addMesh } from '../../../stage/add-mesh';
import { bake, block, glow, icon, Instances, solid } from '../../shapes';
import type { StationKit } from '../../types';
import { IMPACT } from './timeline';

export const PANE = { width: 1.2, height: 2 };
const POST_Z = 0.66;

export function createGate({ colors, blob }: StationKit) {
  const group = new Group();
  const metal = solid(colors.shell, 0.32, 0.55);
  const base = solid(colors.metal, 0.45, 0.4);
  const strip = glow(colors.accent, 1.5);
  for (const z of [-POST_Z, POST_Z]) {
    block(group, metal, [0.16, 2.15, 0.12], [0, 1.075, z], 0.035);
    block(group, base, [0.34, 0.14, 0.24], [0, 0.07, z], 0.04);
    for (const x of [-0.085, 0.085]) block(group, strip, [0.012, 1.85, 0.03], [x, 1.12, z], 0);
    const shadow = blob(0.34);
    shadow.position.set(0, 0.008, z);
    group.add(shadow);
  }
  block(group, metal, [0.18, 0.16, POST_Z * 2 + 0.12], [0, 2.2, 0], 0.04);
  for (const x of [-0.095, 0.095]) block(group, strip, [0.012, 0.025, POST_Z * 2 - 0.1], [x, 2.2, 0], 0);
  // The sign on top says what the frame is for.
  block(group, base, [0.06, 0.4, 0.4], [0, 2.48, 0], 0.03);
  for (const side of [-1, 1]) {
    const sign = icon('shield', colors.text, 0.34);
    sign.position.set(side * 0.034, 2.49, 0);
    sign.rotation.y = side * Math.PI / 2;
    group.add(sign);
  }
  // The floor slot the pane sleeps in.
  block(group, solid(colors.dark, 0.6), [0.24, 0.02, POST_Z * 2 - 0.12], [0, 0.01, 0], 0);
  for (const x of [-0.13, 0.13]) block(group, strip, [0.014, 0.022, POST_Z * 2 - 0.12], [x, 0.012, 0], 0);
  bake(group);

  const uniforms = { uColor: { value: new Color(colors.cobalt) }, uEdge: { value: new Color(colors.accent) }, uStop: { value: new Color(colors.stop) }, uHit: { value: new Vector3(0, 0, -1) } };
  const pane = new Group();
  pane.userData.live = true;
  const face = new Mesh(new PlaneGeometry(PANE.width, PANE.height), new ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: DoubleSide,
    vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uColor, uEdge, uStop, uHit; varying vec2 vAt;
      void main() {
        vec2 size = vec2(${PANE.width.toFixed(2)}, ${PANE.height.toFixed(2)});
        vec2 rim = size * 0.5 - abs(vAt);
        float edge = exp(-min(rim.x, rim.y) * 22.0);
        vec2 cell = abs(fract(vAt * 5.0) - 0.5);
        float mesh = smoothstep(0.44, 0.5, max(cell.x, cell.y));
        float away = distance(vAt, uHit.xy);
        float live = step(0.0, uHit.z) * exp(-max(uHit.z, 0.0) * 2.4);
        float ripple = (smoothstep(0.09, 0.0, abs(away - uHit.z * 1.1)) + exp(-away * 5.0)) * live;
        vec3 color = mix(uColor * (0.9 + mesh * 0.7), uEdge * 1.6, edge);
        color = mix(color, uStop * 2.6, clamp(ripple, 0.0, 1.0));
        gl_FragColor = vec4(color, clamp(0.42 + mesh * 0.16 + edge * 0.6 + ripple, 0.0, 0.95));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  face.rotation.y = -Math.PI / 2;
  face.renderOrder = 3;
  pane.add(face);
  const lip = glow(colors.accent, 2);
  addMesh(pane, new BoxGeometry(0.05, 0.05, PANE.width), lip, [0, PANE.height / 2, 0]);
  for (const z of [-PANE.width / 2, PANE.width / 2]) addMesh(pane, new BoxGeometry(0.035, PANE.height, 0.025), lip, [0, 0, z]);
  group.add(pane);

  // The blow: a ring that runs outwards and a flash.
  const ringLook = glow(colors.stop, 2.2, 0.9);
  const ring = new Mesh(new TorusGeometry(1, 0.045, 8, 48), ringLook);
  ring.rotation.y = Math.PI / 2;
  const flashLook = glow('#FFD2C4', 2.5, 0.9);
  const flash = new Mesh(new SphereGeometry(1, 20, 14), flashLook);
  const burst = new Instances(new ConeGeometry(0.035, 1, 6).translate(0, 0.5, 0), glow(colors.stop, 1.8), 14);
  burst.userData.live = true;
  group.add(ring, flash, burst);
  const at = new Vector3();
  const long = new Vector3();
  const axis = new Vector3(1, 0, 0);
  const up = new Vector3(0, 1, 0);
  const turn = burst.quaternion.clone();
  const spread = turn.clone();

  return {
    group,
    /** `up` from paneUp(), `since` seconds after the blow, `y` and `z` where it landed. */
    update(height: number, since: number, y: number, z: number) {
      pane.position.y = -PANE.height / 2 - 0.06 + height * (PANE.height + 0.08);
      pane.visible = height > 0.01;
      uniforms.uHit.value.set(-z, y - pane.position.y, since < 1.4 ? since : -1);
      const on = since >= 0 && since < 0.55;
      ring.visible = flash.visible = burst.visible = on;
      if (!on) return;
      ring.position.set(-0.06, y, z);
      ring.scale.setScalar(0.12 + since * 1.7);
      ringLook.opacity = 0.9 * (1 - since / 0.55);
      flash.position.set(-0.08, y, z);
      flash.scale.setScalar(0.06 + since * 1.1);
      flashLook.opacity = Math.max(0, 0.9 - since * 6);
      for (let i = 0; i < 14; i++) {
        spread.setFromAxisAngle(axis, (i / 14) * Math.PI * 2 + 0.2);
        at.set(0, 1, 0).applyQuaternion(spread);
        at.x = -0.25;
        at.normalize();
        turn.setFromUnitVectors(up, at);
        long.set(1 - since / 0.55, (0.25 + (i % 3) * 0.14) * Math.max(0, 1 - since * 2.2), 1 - since / 0.55);
        at.multiplyScalar(0.18 + since * 1.6);
        at.x -= 0.05;
        at.y += y;
        at.z += z;
        burst.put(i, at, turn, long);
      }
      burst.commit();
    },
    /** Seconds since the blow at loop second `s`; negative before it. */
    since: (s: number) => s - IMPACT,
  };
}

/** A plinth for the machines, with a lit edge. */
export function createPlinth(kit: StationKit, width: number, height: number, depth: number): Group {
  const group = new Group();
  addMesh(group, new RoundedBoxGeometry(width, height, depth, 3, 0.04), solid(kit.colors.metal, 0.55, 0.35), [0, height / 2, 0]);
  addMesh(group, new BoxGeometry(width - 0.06, 0.018, 0.012), glow(kit.colors.accent, 1.3), [0, height - 0.06, depth / 2 + 0.002]);
  const shadow = kit.blob(width * 0.75);
  shadow.position.y = 0.008;
  group.add(shadow);
  return group;
}
