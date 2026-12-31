/** lights.ts — the things in the cloud that glow on their own: beads with halos, threads, the search shell. */
import {
  AdditiveBlending, CanvasTexture, CylinderGeometry, DoubleSide, Group, Mesh, ShaderMaterial, SphereGeometry, Sprite, SpriteMaterial,
  Color, Vector3, type ColorRepresentation,
} from 'three';
import { spring } from '../../motion';
import { drawn, glow, icon } from '../../shapes';
import { BALL } from './layout';

export function createHaloMap(): CanvasTexture {
  return drawn(128, 128, (c) => {
    const fade = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    fade.addColorStop(0, 'rgba(255,255,255,1)');
    fade.addColorStop(0.25, 'rgba(255,255,255,0.45)');
    fade.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = fade;
    c.fillRect(0, 0, 128, 128);
  });
}

export const haloLook = (map: CanvasTexture, color: ColorRepresentation, opacity: number): SpriteMaterial =>
  new SpriteMaterial({ map, color, opacity, transparent: true, depthWrite: false, blending: AdditiveBlending });

/** A question: a warm ball with its mark and its own glow. */
export function createQuestion(map: CanvasTexture, warm: string, dark: string) {
  const group = new Group();
  const ball = new Mesh(new SphereGeometry(BALL, 32, 22), glow(warm, 1.15));
  const mark = icon('question', dark, BALL * 1.7);
  mark.material.depthTest = false;
  mark.renderOrder = 6;
  const haze = new Sprite(haloLook(map, warm, 0.55));
  haze.scale.setScalar(BALL * 7);
  group.add(ball, haze, mark);
  return {
    group,
    haze,
    /** The mark stays on the side that is seen. */
    face(yaw: number) {
      mark.rotation.y = yaw;
      mark.position.set(Math.sin(yaw) * BALL, 0, Math.cos(yaw) * BALL);
    },
  };
}

const UP = new Vector3(0, 1, 0);

/** Five points that can flare, each with a thread from `from`. */
export function createFive(map: CanvasTexture, from: Vector3, at: Vector3[], color: string, thread: string) {
  const group = new Group();
  const bead = new SphereGeometry(0.05, 24, 16);
  const look = glow(color, 2.2);
  const soft = haloLook(map, color, 0.75);
  const string = new CylinderGeometry(0.008, 0.008, 1, 6, 1, true).translate(0, 0.5, 0);
  const line = glow(thread, 1.5, 0.85);
  line.depthWrite = false;
  const parts = at.map(() => {
    const point = new Mesh(bead, look);
    const haze = new Sprite(soft);
    const tie = new Mesh(string, line);
    group.add(point, haze, tie);
    return { point, haze, tie };
  });
  const way = new Vector3();

  return {
    group,
    /** Flares point `i`, `since` seconds ago; `size` scales it away when it has given up its document. */
    flare(i: number, since: number, size: number) {
      const { point, haze } = parts[i];
      const k = since <= 0 ? 0 : spring(since, 4, 0.4) * size;
      point.visible = haze.visible = k > 0.01;
      point.position.copy(at[i]);
      point.scale.setScalar(Math.max(0.001, k));
      haze.position.copy(at[i]);
      haze.scale.setScalar(Math.max(0.001, k * (0.42 + 0.3 * Math.exp(-Math.max(0, since) * 5))));
    },
    /** Stretches thread `i` to the share `k` of the way to `end`. */
    tie(i: number, end: Vector3, k: number, width = 1) {
      const { tie } = parts[i];
      tie.visible = k > 0.001 && width > 0.01;
      way.subVectors(end, from);
      const length = way.length();
      tie.position.copy(from);
      tie.quaternion.setFromUnitVectors(UP, way.normalize());
      tie.scale.set(width, length * k, width);
    },
  };
}

/** The search: a thin shell of light that grows from the question. */
export function createShell(color: string) {
  const uniforms = { uColor: { value: new Color(color) }, uStrength: { value: 0 } };
  const mesh = new Mesh(new SphereGeometry(1, 48, 32), new ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
    vertexShader: 'varying vec3 vN, vView; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vView = -mv.xyz; gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform vec3 uColor; uniform float uStrength; varying vec3 vN, vView;
      void main() {
        float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vView))), 3.0);
        gl_FragColor = vec4(uColor, (rim * 0.75 + 0.015) * uStrength * smoothstep(0.2, 0.8, length(vView)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.renderOrder = 2;
  return {
    mesh,
    set(at: Vector3, radius: number, strength: number) {
      mesh.visible = strength > 0.005 && radius > 0.01;
      mesh.position.copy(at);
      mesh.scale.setScalar(Math.max(0.001, radius));
      uniforms.uStrength.value = strength;
    },
  };
}
