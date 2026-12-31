/** review-code.ts — the stack of merge requests: glass panels and the bars that stand for code. */
import { Color, Group, InstancedMesh, MathUtils, MeshBasicMaterial, Object3D, PlaneGeometry, Vector3, type Scene } from 'three';
import { fader, glow, outline, plate } from '../kit';
import type { SceneKit } from '../types';
import { fixed, LINES, pushed, type Script } from './review-timeline';

const { clamp, lerp } = MathUtils;
export const ROWS = 11;
export const PITCH = 0.135;
const BAR = 0.045;
const GAP = 0.03;
const VARIANTS = 4;
const OPACITY = [1, 0.5, 0.35, 0.2, 0];
const QUEUED_INK = 0.6;                      // waiting code stays quiet behind the front panel
const QUEUE_STEP = new Vector3(0.18, 0.1, -0.45);

interface Bar { x: number; length: number; color: Color }

export interface Layout { centre: Vector3; width: number; left: number; code: number; queue: number }

export interface CodeState {
  script: Script;
  t: number;
  beam: number;
  scroll: number;
  /** 0..1 as the next panel comes to the front */
  step: number;
  /** 0..1 as the finished panel lifts away */
  gone: number;
  jolt: number;
  request: number;
}

export const rowY = (layout: Layout, row: number): number => layout.centre.y + 0.62 - PITCH * row;

export function createCode(scene: Scene, { colors, random }: SceneKit, layout: Layout) {
  const palette = [
    new Color(colors.muted), new Color(colors.lineStrong),
    new Color(colors.raised).lerp(new Color(colors.accent), 0.6), new Color(colors.raised).lerp(new Color(colors.text), 0.7),
  ];
  const stop = new Color(colors.stop);
  const accent = new Color(colors.accent);
  // The plate is a touch lighter than the page and all but hides the queue behind it.
  const back = new Color(colors.raised).lerp(new Color(colors.line), 0.3);
  const edge = new Color(colors.lineStrong).lerp(new Color(colors.muted), 0.6);
  const scale = layout.code / 1.15;

  const line = (indent: number, lengths: number[]): Bar[] => {
    let x = indent * 0.09 * scale;
    return lengths.map((length) => {
      const bar = { x, length: Math.min(length * scale, layout.code - x), color: palette[Math.floor(random() * palette.length)] };
      x += bar.length + GAP;
      return bar;
    }).filter((bar) => bar.length > 0.02);
  };
  const variants = Array.from({ length: VARIANTS }, () => Array.from({ length: LINES }, (_, k) => {
    // Bad lines are always two wide bars, so the red is easy to see.
    if (k === 4 || k === 7) return line(1, [0.4, 0.34]);
    const count = 1 + Math.floor(random() * 3);
    return line(Math.floor(random() * 3), Array.from({ length: count }, () => 0.08 + random() * 0.32));
  }));
  const fixes = [line(1, [0.3, 0.46]), line(1, [0.42, 0.3])];

  const panels = Array.from({ length: layout.queue + 1 }, () => {
    const group = new Group();
    group.add(plate(layout.width, 1.7, glow(back, 0.94), 0.06), outline(layout.width, 1.7, glow(edge), 0.012, 0.06));
    for (const part of group.children) part.renderOrder = -1;    // under the bands, whatever the depth sort says
    scene.add(group);
    return { group, fade: fader(group) };
  });

  const bars = new InstancedMesh(new PlaneGeometry(1, 1), new MeshBasicMaterial(), (layout.queue + 1) * (LINES * 3 + 4));
  bars.frustumCulled = false;
  scene.add(bars);
  const dummy = new Object3D();
  const color = new Color();
  const tint = new Color();
  const origin = new Vector3();
  let used = 0;

  const put = (x: number, y: number, length: number, height: number, tint: Color, opacity: number) => {
    if (height <= 0.001 || length <= 0.001 || opacity <= 0.01) return;
    dummy.position.set(x + length / 2, y, origin.z + 0.008);
    dummy.scale.set(length, height, 1);
    dummy.updateMatrix();
    bars.setMatrixAt(used, dummy.matrix);
    bars.setColorAt(used++, color.copy(back).lerp(tint, opacity));
  };

  return {
    update({ script, t, beam, scroll, step, gone, jolt, request }: CodeState) {
      used = 0;
      panels.forEach(({ group, fade }, i) => {
        const place = i + 1 - step;
        const lift = i ? 0 : gone * 0.5;
        const low = Math.floor(place);
        const opacity = lerp(OPACITY[low], OPACITY[Math.min(low + 1, 4)], place - low) * (i ? 1 : 1 - gone);
        origin.copy(layout.centre).addScaledVector(QUEUE_STEP, place);
        origin.y += lift + (i ? 0 : jolt);
        group.position.copy(origin);
        fade(opacity);
        const ink = opacity * (place > 0 ? lerp(1, QUEUED_INK, Math.min(1, place)) : 1);
        const left = origin.x + layout.left - layout.centre.x;
        const top = origin.y + 0.62;
        variants[(request + i) % VARIANTS].forEach((parts, k) => {
          const row = k - (i ? 0 : scroll - pushed(script, t, k));
          const shown = clamp(Math.min(row + 0.5, ROWS - 0.5 - row) * 2, 0, 1);
          if (!shown) return;
          const found = i ? -1 : script.bad.findIndex((bad) => bad.line === k);
          const d = found < 0 ? -1 : (t - script.bad[found].at) * script.bad[found].speed;
          const red = clamp(d / 0.12, 0, 1);
          const diff = found < 0 ? 0 : fixed(script.bad[found], t);
          const shake = d > 0 && d < 0.3 ? Math.sin(d * 90) * 0.01 : 0;
          const read = !i && beam >= k - 0.5 ? 1.2 : 1;
          const y = top - PITCH * row;
          for (const bar of parts) {
            color.copy(bar.color).multiplyScalar(read).lerp(stop, red);
            put(left + bar.x + shake, y + diff * PITCH / 2, bar.length, BAR * shown * (1 - diff / 2), tint.copy(color), ink * (1 - diff * 0.4));
          }
          if (found < 0 || diff <= 0) return;
          const wipe = diff * layout.code;
          for (const bar of fixes[found]) {
            put(left + bar.x, y - diff * PITCH / 2, clamp(wipe - bar.x, 0, bar.length), BAR * shown, accent, ink);
          }
        });
      });
      bars.count = used;
      bars.instanceMatrix.needsUpdate = true;
      if (bars.instanceColor) bars.instanceColor.needsUpdate = true;
    },
  };
}
