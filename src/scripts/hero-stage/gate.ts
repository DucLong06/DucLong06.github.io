/**
 * gate.ts — the guardrail: a cobalt pane standing across the stream. A stopped
 * request leaves a ripple on it and a handful of sparks.
 */
import { BoxGeometry, Color, DynamicDrawUsage, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, ShaderMaterial, Vector3 } from 'three';

export const GATE_HEIGHT = 0.98;
export const GATE_DEPTH = 0.6;
export const GATE_TURN = 0.5; // radians, so the side facing the stream can be seen
const SPARKS = 48;

export function createGate(cobaltHex: string, stopHex: string) {
  const group = new Group();
  group.rotation.y = GATE_TURN;
  const cobalt = new Color(cobaltHex);
  const stop = new Color(stopHex);
  const uniforms = {
    uCobalt: { value: cobalt.clone().convertLinearToSRGB() }, uStop: { value: stop.clone().convertLinearToSRGB() },
    uHit: { value: new Vector3(0, 0, 9) }, uSize: { value: [GATE_DEPTH, GATE_HEIGHT] },
  };
  const pane = new Mesh(new PlaneGeometry(GATE_DEPTH, GATE_HEIGHT), new ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: 2,
    vertexShader: 'varying vec2 vAt; uniform vec2 uSize; void main() { vAt = uv * uSize; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      varying vec2 vAt;
      uniform vec3 uCobalt, uStop, uHit;   // uHit: depth, height, seconds since
      void main() {
        float away = distance(vAt, uHit.xy);
        float fade = exp(-uHit.z * 2.6);
        float ring = smoothstep(0.045, 0.0, abs(away - uHit.z * 0.75)) * fade + exp(-away * 13.0) * fade;
        vec3 color = mix(uCobalt, uStop, clamp(ring, 0.0, 1.0));
        gl_FragColor = vec4(color, clamp(0.34 + 0.2 * vAt.y + ring * 0.75, 0.0, 1.0));
      }`,
  }));
  pane.rotation.y = -Math.PI / 2;
  pane.position.y = GATE_HEIGHT / 2;
  pane.renderOrder = 3;
  group.add(pane);

  const frame = new MeshBasicMaterial({ color: cobalt });
  const bar = (h: number, d: number, y: number, z: number) => {
    const mesh = new Mesh(new BoxGeometry(0.022, h, d), frame);
    mesh.position.set(0, y, z);
    mesh.castShadow = true;
    group.add(mesh);
  };
  bar(0.022, GATE_DEPTH, GATE_HEIGHT, 0);
  bar(GATE_HEIGHT, 0.022, GATE_HEIGHT / 2, GATE_DEPTH / 2);
  bar(GATE_HEIGHT, 0.022, GATE_HEIGHT / 2, -GATE_DEPTH / 2);

  const sparks = new InstancedMesh(new BoxGeometry(0.016, 0.016, 0.016), new MeshBasicMaterial({ color: stop }), SPARKS);
  sparks.instanceMatrix.setUsage(DynamicDrawUsage);
  sparks.frustumCulled = false;
  const bits = Array.from({ length: SPARKS }, () => ({ at: new Vector3(), speed: new Vector3(), life: 0 }));
  const matrix = new Matrix4();
  let next = 0;

  return {
    group, sparks,
    /** World point where a request hit the pane. */
    hit(point: Vector3, strong: boolean) {
      const local = group.worldToLocal(point.clone());
      uniforms.uHit.value.set(local.z + GATE_DEPTH / 2, local.y, 0);
      for (let i = 0; i < (strong ? 26 : 5); i++) {
        const bit = bits[next++ % SPARKS];
        bit.at.copy(point);
        bit.speed.set(-0.4 - Math.random() * 1.7, Math.random() * 1.9 - 0.3, Math.random() * 1.6 - 0.5);
        bit.life = 0.5 + Math.random() * 0.6;
      }
    },
    update(dt: number) {
      uniforms.uHit.value.z += dt;
      bits.forEach((bit, i) => {
        bit.life = Math.max(0, bit.life - dt);
        bit.speed.y -= 4.2 * dt;
        bit.at.addScaledVector(bit.speed, dt);
        const size = Math.min(1, bit.life * 3);
        sparks.setMatrixAt(i, matrix.makeScale(size, size, size).setPosition(bit.at));
      });
      sparks.instanceMatrix.needsUpdate = true;
    },
  };
}
