/** rag-bubbles.ts — the question and the checked answer. */
import { Mesh, type Scene } from 'three';
import { bubble, fader, glow, icon, plate } from '../kit';
import type { Colors } from '../types';

export function createBubbles(scene: Scene, colors: Colors) {
  const make = (width: number, height: number, tail: -1 | 1) => {
    const group = bubble(width, height, glow(colors.text), tail);
    scene.add(group);
    return group;
  };
  const question = make(0.42, 0.38, 1);
  const mark = icon('question', colors.cobalt, 0.32);
  mark.position.z = 0.004;
  mark.renderOrder = 1;
  (question.userData.body as Mesh).add(mark);

  const answer = make(0.62, 0.4, -1);
  const body = answer.userData.body as Mesh;
  const check = icon('check', colors.cobalt, 0.26);
  check.position.set(-0.15, 0, 0.004);
  check.renderOrder = 1;                     // the plate fades too, so say which is on top
  body.add(check);
  for (const [y, width] of [[0.045, 0.23], [-0.045, 0.17]]) {
    const bar = plate(width, 0.045, glow(colors.lineStrong), 0.022);
    bar.position.set(width / 2 - 0.01, y, 0.004);
    bar.renderOrder = 1;
    body.add(bar);
  }
  return {
    question: { group: question, fade: fader(question) },
    answer: { group: answer, fade: fader(answer) },
  };
}
