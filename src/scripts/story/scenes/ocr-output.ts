/** ocr-output.ts — the glass panel the type lands on, with a percentage and a bar per row. */
import { Group, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3 } from 'three';
import { drawn, glass, glow, outline, plate } from '../kit';
import type { Colors } from '../types';

export interface Panel {
  center: Vector3;
  size: [number, number];
  /** x of the two percentages, and the height of their text */
  score: { x: number; height: number; rows: [number, number] };
  bar: { from: number; to: number; rows: [number, number] };
}

export function createOutput(colors: Colors, { center, size, score, bar }: Panel) {
  const group = new Group();
  const back = plate(size[0], size[1], glass(colors.raised, 0.55), 0.05);
  const rim = outline(size[0], size[1], glow(colors.lineStrong), 0.012, 0.05);
  back.position.copy(center);
  rim.position.copy(center);
  group.add(back, rim);

  const rows = [0, 1].map((row) => {
    const canvas = drawn(320, 128, () => {});
    const context = (canvas.image as HTMLCanvasElement).getContext('2d')!;
    const text = new MeshBasicMaterial({ map: canvas, color: colors.text, transparent: true, depthWrite: false });
    const height = score.height * 1.4;
    const label = new Mesh(new PlaneGeometry(height * 2.5, height), text);
    label.position.set(score.x, score.rows[row], center.z + 0.03);

    const length = bar.to - bar.from;
    const geometry = new PlaneGeometry(length, 0.02).translate(length / 2, 0, 0);
    const track = new Mesh(geometry, glow(colors.lineStrong));
    const fill = new Mesh(geometry, glow(colors.accent));
    track.position.set(bar.from, bar.rows[row], center.z + 0.01);
    fill.position.copy(track.position).setZ(center.z + 0.015);
    group.add(label, track, fill);

    let shown = -1;
    return (percent: number, opacity: number, done: boolean, flash: number) => {
      const value = Math.round(percent);
      if (value !== shown) {
        shown = value;
        context.clearRect(0, 0, 320, 128);
        context.fillStyle = '#FFFFFF';
        context.font = '700 100px "Mona Sans Variable", sans-serif';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        if (value) context.fillText(`${value}%`, 160, 68);
        canvas.needsUpdate = true;
      }
      text.color.set(done ? colors.accent : colors.text);
      text.opacity = opacity;
      label.scale.setScalar(1 + 0.18 * flash);
      fill.scale.set(Math.max(0.001, (percent / 100) * opacity), 1 + 1.6 * flash, 1);
    };
  });

  return { group, rows };
}
