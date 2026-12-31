/** net.ts — the 364 edges between neighbouring layers: they grow outwards, then carry the beat. */
import { AdditiveBlending, BoxGeometry, Color, MeshBasicMaterial, Quaternion, Vector3 } from 'three';
import { clamp01 } from '../../motion';
import { Instances } from '../../shapes';
import type { Colors } from '../../types';
import { beatLight, type Beat } from './formations';
import { AT, FIRST, LAYERS, NET_CENTRE, NET_POINTS } from './layout';

export function createNet(colors: Colors) {
  const pairs: { from: number; to: number; layer: number }[] = [];
  for (let l = 0; l < LAYERS.length - 1; l++) {
    for (let i = 0; i < LAYERS[l]; i++) for (let j = 0; j < LAYERS[l + 1]; j++) pairs.push({ from: FIRST[l] + i, to: FIRST[l + 1] + j, layer: l });
  }
  const edges = new Instances(new BoxGeometry(1, 1, 1), new MeshBasicMaterial({ transparent: true, blending: AdditiveBlending, depthWrite: false }), pairs.length);
  const rest = new Color(colors.cobalt).multiplyScalar(0.28);
  const hot = new Color(colors.accent).multiplyScalar(0.85);
  const color = new Color();
  const x = new Vector3(1, 0, 0);
  const a = new Vector3();
  const way = new Vector3();
  const mid = new Vector3();
  const size = new Vector3();
  const turns = pairs.map(({ from, to }) => new Quaternion().setFromUnitVectors(x, way.subVectors(NET_POINTS[to], NET_POINTS[from]).normalize()));
  for (let i = 0; i < pairs.length; i++) edges.put(i, a, null, 0, rest);

  return {
    edges,
    update(t: number, beat: Beat, hover: number): void {
      edges.visible = t > AT.edges;
      if (!edges.visible) return;
      const swell = 1 + 0.025 * beat.swell;
      pairs.forEach(({ from, to, layer }, i) => {
        const k = clamp01((t - AT.edges - layer * 0.24) / 0.5);
        const picked = hover === from || hover === to;
        const light = clamp01(beatLight(beat, layer + 0.5) + (picked ? 1 : 0));
        a.copy(NET_POINTS[from]).sub(NET_CENTRE).multiplyScalar(swell).add(NET_CENTRE);
        way.subVectors(NET_POINTS[to], NET_POINTS[from]).multiplyScalar(swell * k);
        const thick = k > 0 ? 0.006 + 0.008 * light : 0;
        edges.put(i, mid.copy(a).addScaledVector(way, 0.5), turns[i], size.set(way.length(), thick, thick), color.copy(rest).lerp(hot, light));
      });
      edges.commit();
    },
  };
}
export type Net = ReturnType<typeof createNet>;
