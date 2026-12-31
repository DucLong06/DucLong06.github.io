/**
 * quality.ts — three tiers: high (bloom, 2048 shadows), medium (1024), low (no
 * shadows, one pixel per pixel). Slow frames step down; below low there is the
 * flat page. Also draws the frame.
 */
import type { Camera, DirectionalLight, Scene, WebGLRenderer } from 'three';
import { createFrameWatch } from '../stage/frame-watch';
import type { Stats } from './capture';
import type { Bloom } from './post';

interface Options {
  renderer: WebGLRenderer;
  scene: Scene;
  camera: Camera;
  key: DirectionalLight;
  compact: boolean;
  stats: Stats | null;
}

export function createQuality({ renderer, scene, camera, key, compact, stats }: Options) {
  let tier = compact ? 1 : 0;
  let bloom: Bloom | null = null;
  let watch = createFrameWatch(true);
  let width = 0;
  let height = 0;
  let disposed = false;
  const ratio = () => (tier === 2 ? 1 : Math.min(devicePixelRatio, 1.5));

  const resize = (w: number, h: number) => {
    width = w;
    height = h;
    renderer.setPixelRatio(ratio());
    renderer.setSize(width, height, false);
    bloom?.setSize(width, height, ratio());
  };

  const apply = async () => {
    watch = createFrameWatch(true, tier < 2 ? 1 / 45 : 1 / 28);
    key.castShadow = tier < 2;
    key.shadow.mapSize.setScalar(tier === 0 ? 2048 : 1024);
    key.shadow.map?.dispose();
    key.shadow.map = null;
    bloom?.dispose();
    bloom = null;
    if (tier === 0) {
      const { createBloom } = await import('./post');
      if (!disposed && tier === 0) bloom = createBloom(renderer, scene, camera);
    }
    if (stats) stats.tier = tier;
    if (width) resize(width, height);
  };

  return {
    apply,
    resize,
    render() {
      renderer.info.reset();
      if (bloom) bloom.render();
      else renderer.render(scene, camera);
      if (stats) {
        stats.calls = Math.max(stats.calls, renderer.info.render.calls);
        stats.triangles = Math.max(stats.triangles, renderer.info.render.triangles);
        Object.assign(stats, renderer.info.memory);
      }
    },
    /** Feed every running frame; false when even the low tier is too slow. */
    measure(seconds: number): boolean {
      if (watch.measure(seconds) !== 'stop') return true;
      if (tier === 2) return false;
      tier++;
      void apply();
      return true;
    },
    dispose() {
      disposed = true;
      bloom?.dispose();
    },
  };
}
