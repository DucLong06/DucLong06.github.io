/**
 * answer.ts — the five documents and what they become: sheets pulled out of the
 * cloud, flown into a frame as strips, closed into one answer card.
 */
import {
  BufferAttribute, CanvasTexture, Color, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, TorusGeometry, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { addMesh } from '../../../stage/add-mesh';
import { phase, reach, ring, spring } from '../../motion';
import { block, drawn, glow, outline, plate, solid } from '../../shapes';
import type { StationKit } from '../../types';
import { AT, CARD, go } from './layout';

const SHEET = { width: 0.34, height: 0.46 };
const UP = new Vector3(0, 1, 0);
/** where each sheet waits, clear of the others, before it flies home */
const LANES = [[0.55, 2.75, -0.45], [0.0, 2.05, 0], [1.85, 2.5, -0.3], [-0.75, 2.5, -0.35], [1.2, 2.05, 0.05]];
const landsAt = (i: number): number => AT.fly + 0.85 + i * 0.12;

/** Five different documents on one texture: bars only. */
function pages(random: () => number, paper: string, ink: string, mark: string): CanvasTexture {
  return drawn(520, 140, (c) => {
    for (let i = 0; i < 5; i++) {
      const x = i * 104;
      c.fillStyle = paper;
      c.fillRect(x, 0, 104, 140);
      c.fillStyle = mark;
      c.fillRect(x + 10, 10, 40 + random() * 34, 13);
      c.fillStyle = ink;
      for (let y = 36; y < 128; y += 14) c.fillRect(x + 10, y, 46 + random() * 38, 7);
      c.fillStyle = mark;
      c.fillRect(x + 56, 76 + (i % 3) * 14 - 14, 38, 30);
    }
  });
}

export function createAnswer({ colors, blob, random }: StationKit, neighbours: Vector3[]) {
  const group = new Group();
  const map = pages(random, colors.paper, colors.dark, colors.cobalt);
  const paperLook = new MeshBasicMaterial({ map, side: DoubleSide });
  const sheets = neighbours.map((_, i) => {
    const geometry = new PlaneGeometry(SHEET.width, SHEET.height);
    const uv = geometry.getAttribute('uv') as BufferAttribute;
    for (let v = 0; v < uv.count; v++) uv.setX(v, (uv.getX(v) + i) / 5);
    const sheet = new Mesh(geometry, paperLook);
    group.add(sheet);
    return sheet;
  });

  // The frame on its stand; the card hinges on its foot.
  const foot = CARD.y - CARD.height / 2;
  const stand = new Group();
  stand.position.set(CARD.x, 0, CARD.z);
  stand.rotation.y = CARD.turn;
  const metal = solid(colors.shell, 0.32, 0.55);
  addMesh(stand, new CylinderGeometry(0.035, 0.045, foot - 0.04, 20), metal, [0, (foot - 0.04) / 2, -0.04]);
  addMesh(stand, new CylinderGeometry(0.24, 0.27, 0.05, 36), solid(colors.metal, 0.4, 0.5), [0, 0.025, -0.04]);
  addMesh(stand, new RoundedBoxGeometry(0.5, 0.05, 0.07, 2, 0.022), metal, [0, foot - 0.035, -0.03]);
  stand.add(blob(0.42));
  const card = new Group();
  card.position.y = foot;
  stand.add(card);
  const face = new Group();
  face.position.y = CARD.height / 2;
  card.add(face);
  const edgeLook = glow(colors.accent, 1, 0.8);
  face.add(outline(CARD.width + 0.05, CARD.height + 0.05, edgeLook, 0.022, 0.06));
  const backLook = glow(colors.cobalt, 0.35, 0.28);
  backLook.depthWrite = false;
  const back = plate(CARD.width, CARD.height, backLook, 0.045);
  back.position.z = -0.012;
  face.add(back);

  // The finished answer: one card with its lines, a figure and a mark of where it came from.
  const answerMap = drawn(520, 340, (c) => {
    c.fillStyle = colors.paper;
    c.beginPath();
    if (c.roundRect) c.roundRect(0, 0, 520, 340, 24);
    else c.rect(0, 0, 520, 340); // Safari below 16
    c.fill();
    c.fillStyle = colors.cobalt;
    c.beginPath();
    c.arc(58, 58, 24, 0, Math.PI * 2);
    c.fill();
    c.fillRect(100, 44, 250, 28);
    c.fillStyle = colors.dark;
    [430, 390, 446, 300].forEach((width, i) => c.fillRect(34, 114 + i * 40, width, 18));
    // Its sources: the same five pages, small.
    c.strokeStyle = colors.cobalt;
    c.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      c.drawImage(map.image as HTMLCanvasElement, i * 104, 0, 104, 140, 34 + i * 62, 262, 46, 62);
      c.strokeRect(34 + i * 62, 262, 46, 62);
    }
  });
  const answerLook = new MeshBasicMaterial({ map: answerMap, transparent: true });
  const answer = new Mesh(new PlaneGeometry(CARD.width - 0.04, CARD.height - 0.04), answerLook);
  answer.position.z = 0.022;
  face.add(answer);
  const pulse = new Mesh(new TorusGeometry(0.1, 0.008, 8, 48), glow(colors.accent, 2, 0.9));
  pulse.position.set(-CARD.width / 2, 0, 0.04);
  face.add(pulse);
  block(stand, metal, [0.1, 0.05, 0.05], [0, foot, 0], 0.015);
  group.add(stand);

  const lane = new Vector3();
  const slot = new Vector3();
  const tint = new Color(colors.accent).lerp(new Color('#FFFFFF'), 0.45);
  const white = new Color('#FFFFFF');

  return {
    group,
    /** Sheet centres, for the threads and for Long's eyes. */
    sheets,
    update(t: number, time: number) {
      let dip = 0;
      sheets.forEach((sheet, i) => {
        const born = AT.unfold + i * 0.1;
        const unfold = spring(t - born, 3, 0.55);
        const pull = go(t, born + 0.15, born + 1.8);
        const fly = go(t, AT.fly + i * 0.12, landsAt(i));
        sheet.visible = t > born && t < AT.close + 0.25;
        dip += ring(t - landsAt(i), -0.012, 5, 9);
        lane.fromArray(LANES[i]);
        lane.y += Math.sin(time * 1.3 + i * 2) * 0.025;
        slot.set(0, CARD.height / 2 + 0.3 - i * 0.15, 0.03 + i * 0.001).applyAxisAngle(UP, CARD.turn);
        slot.x += CARD.x;
        slot.y += foot;
        slot.z += CARD.z;
        sheet.position.lerpVectors(neighbours[i], lane, pull).lerp(slot, fly);
        sheet.position.y += Math.sin(Math.PI * fly) * 0.14;
        // Paper that was just yanked flutters; in the frame it lies flat as a strip.
        const flutter = ring(t - born - 0.2, 0.35, 2, 1.3) * (1 - fly);
        sheet.rotation.set(flutter * 0.6, CARD.turn * fly + flutter, flutter * 0.5 + (i - 2) * 0.06 * (1 - fly), 'YXZ');
        sheet.scale.set(Math.max(0.001, unfold * (1 + (1.2 / SHEET.width - 1) * fly)), Math.max(0.001, spring(t - born - 0.12, 3, 0.55) * (1 + (0.135 / SHEET.height - 1) * fly)), 1);
      });
      const closed = phase(t, AT.close, AT.close + 0.25);
      const tapped = t - AT.tap;
      answer.visible = closed > 0;
      answerLook.opacity = closed;
      answer.scale.setScalar(1 + 0.07 * ring(t - AT.close, 1, 2.6, 5));
      answerLook.color.copy(white).lerp(tint, reach(phase(tapped, 0, 0.2)));
      // The card gives on its hinge when it is tapped.
      card.rotation.x = ring(tapped, -0.11, 1.2, 1.8);
      card.position.y = foot + dip;
      edgeLook.color.set(colors.accent).multiplyScalar(tapped > 0 ? 2.4 : t > AT.fly ? 1.5 : 0.7);
      pulse.visible = tapped > 0 && tapped < 0.7;
      pulse.scale.setScalar(0.3 + Math.max(0, tapped) * 5);
      pulse.material.opacity = Math.max(0, 0.9 - tapped * 1.3);
    },
  };
}
