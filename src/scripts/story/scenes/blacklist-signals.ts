/** blacklist-signals.ts — the two arcs of light: the order fanning out from his hand, and the all-clear running through the net. */
import { Mesh, RingGeometry, type Group, type Scene } from 'three';
import { glow } from '../kit';
import type { Colors } from '../types';

/** A flat half ring opening towards +x, scaled and faded as it travels. */
function createArc(parent: Scene | Group, color: string, inner: number, strength: number) {
  const mesh = new Mesh(new RingGeometry(inner, 1, 64, 1, -Math.PI / 2, Math.PI), glow(color, 0.99));
  mesh.material.depthWrite = false;
  mesh.rotation.x = -Math.PI / 2;
  mesh.visible = false;
  parent.add(mesh);
  return {
    mesh,
    /** `k` runs from 0 to 1; outside that the arc is gone. */
    show(k: number, radius: number) {
      mesh.visible = k > 0 && k < 1;
      mesh.scale.setScalar(Math.max(0.01, radius));
      mesh.material.opacity = strength * Math.sin(Math.max(0, Math.min(1, k)) * Math.PI);
    },
  };
}

export function createSignals(scene: Scene, net: Group, colors: Colors) {
  const order = createArc(scene, colors.accent, 0.86, 0.4);
  const clear = createArc(net, colors.accent, 0.93, 0.9);
  return { order, clear };
}
