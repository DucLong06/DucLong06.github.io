/** research-net.ts — what is drawn between the cells: axes, curve links, marker, the 364 edges. */
import {
  AdditiveBlending, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Mesh, MeshBasicMaterial, Object3D,
  PlaneGeometry, ShaderMaterial, SphereGeometry, Vector2, Vector3, type Texture,
} from 'three';
import { glow, plate, ramp } from '../kit';
import type { Colors } from '../types';
import { AT, CELLS, FIRST, LAYERS, clamp01, type Layout } from './research-layout';
import { markerAt, settled, type Heart } from './research-flight';

const EDGE_WIDTH = 0.0065;

/** Every neighbour pair as a thin ribbon, so it stays visible where a 1 px GL line would not. */
function createEdges(layout: Layout, colors: Colors) {
  const position: number[] = [];
  const along: number[] = [];
  const ends: number[] = [];
  const side = new Vector3();
  const v = new Vector3();
  for (let l = 0; l < LAYERS.length - 1; l++) {
    for (let i = FIRST[l]; i < FIRST[l + 1]; i++) for (let j = FIRST[l + 1]; j < FIRST[l + 1] + LAYERS[l + 1]; j++) {
      const [a, b] = [layout.netPoints[i], layout.netPoints[j]];
      side.set(a.y - b.y, b.x - a.x, 0).normalize().multiplyScalar(EDGE_WIDTH / 2);
      for (const [end, sign] of [[0, 1], [0, -1], [1, 1], [1, 1], [0, -1], [1, -1]]) {
        v.copy(end ? b : a).addScaledVector(side, sign);
        position.push(v.x, v.y, v.z - 0.012);
        along.push(l + end);
        ends.push(i, j);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
  geometry.setAttribute('aAt', new Float32BufferAttribute(along, 1));
  geometry.setAttribute('aEnds', new Float32BufferAttribute(ends, 2));
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide,
    uniforms: {
      uDraw: { value: 0 }, uFade: { value: 0 }, uHover: { value: -1 }, uPulse: { value: [new Vector2(), new Vector2()] },
      uRest: { value: new Color(colors.cobalt).lerp(new Color(colors.accent), 0.45) }, uHot: { value: new Color('#EEF1FF') },
    },
    vertexShader: `
      attribute float aAt; attribute vec2 aEnds; uniform float uHover; varying float vAt; varying float vPicked;
      void main() {
        vAt = aAt; vPicked = float(abs(aEnds.x - uHover) < 0.5 || abs(aEnds.y - uHover) < 0.5);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float uDraw, uFade, uHover; uniform vec2 uPulse[2]; uniform vec3 uRest, uHot; varying float vAt; varying float vPicked;
      void main() {
        float gap = min(floor(vAt), 4.0);
        if (vAt - gap > clamp((uDraw - gap * 0.32) / 0.6, 0.0, 1.0)) discard;
        float light = 0.0;
        for (int i = 0; i < 2; i++) light += uPulse[i].y * exp(-pow((vAt - uPulse[i].x) / 0.7, 2.0));
        light = clamp(max(light, vPicked), 0.0, 1.0);
        float rest = uHover < -0.5 ? 0.42 : 0.2;
        gl_FragColor = vec4(mix(uRest, uHot, light), mix(rest, 0.95, light) * uFade);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  return { mesh, uniforms: material.uniforms };
}

const dummy = new Object3D();

export function createNet(layout: Layout, colors: Colors, light: Texture) {
  const group = new Group();
  const edges = createEdges(layout, colors);

  const linkMaterial = glow(colors.muted, 0.5);
  const links = new InstancedMesh(new PlaneGeometry(1, 1), linkMaterial, CELLS - 1);
  links.frustumCulled = false;

  const axisMaterial = glow(colors.muted, 0.6);
  const { W, y0, h } = layout.loss;
  const [left, bottom] = [layout.matrix.cx - W / 2 - 0.09, y0 - 0.03];
  const axisX = plate(W + 0.16, 0.012, axisMaterial, 0.004);
  const axisY = plate(0.012, h * 1.12, axisMaterial, 0.004);
  axisX.position.set(left + (W + 0.16) / 2, bottom, -0.02);
  axisY.position.set(left, bottom + h * 0.56, -0.02);

  const radius = layout.markerRadius;
  const marker = new Group();
  const halo = new Mesh(new PlaneGeometry(radius * 9, radius * 9), new MeshBasicMaterial({ map: light, color: colors.accent, blending: AdditiveBlending, transparent: true, depthWrite: false }));
  const ball = new Mesh(new SphereGeometry(radius, 20, 14), glow('#FFFFFF'));
  marker.add(halo, ball);
  group.add(edges.mesh, links, axisX, axisY, marker);

  const drawLinks = (drawnTo: number) => {
    for (let i = 0; i < CELLS - 1; i++) {
      const [a, b] = [layout.lossPoints[i], layout.lossPoints[i + 1]];
      const k = clamp01(drawnTo - i);
      dummy.position.set(a.x + ((b.x - a.x) * k) / 2, a.y + ((b.y - a.y) * k) / 2, -0.015);
      dummy.rotation.set(0, 0, Math.atan2(b.y - a.y, b.x - a.x));
      dummy.scale.set(a.distanceTo(b) * k, k > 0 ? 0.011 : 0, 1);
      dummy.updateMatrix();
      links.setMatrixAt(i, dummy.matrix);
    }
    links.instanceMatrix.needsUpdate = true;
  };
  drawLinks(0);

  return {
    group,
    /** `fade` hides everything while a poke pulls the cells home. */
    update(t: number, fade: number, heart: Heart, hover: number): void {
      const curve = fade * (t < AT.links || t >= AT.toNet + 0.3 ? 0 : 1 - ramp(t, AT.toNet, AT.toNet + 0.3));
      const axes = ramp(t, AT.links, AT.links + 0.3);
      drawLinks((CELLS - 1) * clamp01((t - AT.links - 0.1) / 0.6));
      linkMaterial.opacity = 0.5 * curve;
      axisMaterial.opacity = 0.6 * curve * axes;
      links.visible = axisX.visible = axisY.visible = curve > 0;

      marker.visible = curve > 0 && t >= AT.marker;
      const n = markerAt(t);
      const i = Math.min(Math.floor(n), CELLS - 2);
      marker.position.lerpVectors(layout.lossPoints[i], layout.lossPoints[i + 1], n - i);
      marker.position.z = 0.07;
      marker.scale.setScalar(curve * (1 + 0.8 * settled(t)));

      const { uniforms } = edges;
      uniforms.uDraw.value = t - AT.edges;
      uniforms.uFade.value = fade * (t < AT.edges || t >= AT.toMatrix + 0.4 ? 0 : 1 - ramp(t, AT.toMatrix, AT.toMatrix + 0.4));
      uniforms.uHover.value = hover;
      heart.pulses.forEach(([at, strength], p) => (uniforms.uPulse.value as Vector2[])[p].set(at, strength));
      edges.mesh.visible = uniforms.uFade.value > 0;
      const swell = 1 + 0.012 * heart.swell;
      edges.mesh.scale.setScalar(swell);
      edges.mesh.position.copy(layout.netCentre).multiplyScalar(1 - swell);
    },
  };
}
export type Net = ReturnType<typeof createNet>;
