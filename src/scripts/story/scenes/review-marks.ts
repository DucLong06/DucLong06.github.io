/** review-marks.ts — what gets said about the code: comment, approval sticker, merge-request pill, row bands. */
import { CircleGeometry, Group, Mesh, type Scene, type Vector3 } from 'three';
import { bubble, fader, glow, icon, outline, plate } from '../kit';
import type { Colors } from '../types';

function comment(colors: Colors) {
  const group = bubble(0.44, 0.3, glow(colors.text), -1);
  const body = group.userData.body as Mesh;
  const cross = icon('cross', colors.stop, 0.19);
  cross.position.set(-0.11, 0, 0.004);
  cross.renderOrder = 1;                     // the plate fades too, so say which is on top
  body.add(cross);
  for (const [y, width] of [[0.035, 0.19], [-0.04, 0.13]]) {
    const bar = plate(width, 0.035, glow(colors.lineStrong), 0.017);
    bar.position.set(-0.02 + width / 2, y, 0.004);
    bar.renderOrder = 1;
    body.add(bar);
  }
  return group;
}

export function createMarks(scene: Scene, colors: Colors, pillAt: Vector3, rowWidth: number) {
  const comments = [comment(colors), comment(colors)].map((group) => {
    scene.add(group);
    return { group, fade: fader(group) };
  });

  const sticker = new Group();
  const tick = icon('check', colors.bg, 0.26);
  tick.position.z = 0.004;
  tick.renderOrder = 1;
  sticker.add(new Mesh(new CircleGeometry(0.15, 40), glow(colors.accent)), tick);
  scene.add(sticker);

  const pill = new Group();
  const skin = glow(colors.lineStrong);
  const branch = icon('branch', colors.text, 0.15);
  branch.position.set(-0.22, 0, 0.004);
  const ink = glow(colors.text);
  const title = plate(0.34, 0.04, ink, 0.02);
  title.position.set(0.07, 0, 0.004);
  pill.add(plate(0.7, 0.18, skin, 0.09), branch, title);
  pill.position.copy(pillAt);
  const ring = outline(0.7, 0.18, glow(colors.accent), 0.014, 0.09);
  ring.position.copy(pillAt);
  scene.add(pill, ring);

  const band = (color: string, opacity: number) => {
    const mesh = plate(rowWidth + 0.08, 0.1, glow(color, opacity), 0.02);
    scene.add(mesh);
    return mesh;
  };

  return {
    comments,
    sticker: { group: sticker, fade: fader(sticker) },
    pill: { skin, title: ink, branch: branch.material, ring: { mesh: ring, fade: fader(ring) } },
    stopBands: [band(colors.stop, 0.22), band(colors.stop, 0.22)],
    fixBands: [band(colors.accent, 0.14), band(colors.accent, 0.14)],
    hover: band(colors.accent, 0.1),
  };
}
