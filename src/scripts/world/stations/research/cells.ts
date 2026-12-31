/**
 * cells.ts — the bevelled number cubes (cells and flying copies), their digits
 * on the front face and the light around them. Two draw calls for any number.
 */
import {
  AdditiveBlending, Color, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, MeshBasicMaterial, Object3D, PlaneGeometry, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { drawn } from '../../shapes';
import type { Colors } from '../../types';

export interface Tile {
  at: Vector3;
  size: number;
  color: Color;
  digit: number;   // -1 = blank
  rim: number;     // bright outline
  glow: number;    // light spilling around it
  spinX: number;
  spinY: number;
  spinZ: number;
}

export const newTile = (): Tile => ({ at: new Vector3(), size: 0, color: new Color(), digit: -1, rim: 0, glow: 0, spinX: 0, spinY: 0, spinZ: 0 });

function cubeMaterial(colors: Colors): MeshBasicMaterial {
  const atlas = drawn(1024, 512, (c) => {
    c.font = '700 88px "Mona Sans Variable", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#fff';
    for (let d = 0; d < 32; d++) c.fillText(String(d), (d % 8) * 128 + 64, Math.floor(d / 8) * 128 + 68);
  });
  const material = new MeshBasicMaterial();
  // As the map, so the shader gets the uniform and the disposal pass frees it.
  material.map = atlas;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uDark: { value: new Color(colors.bg) }, uLight: { value: new Color('#FFFFFF') }, uRim: { value: new Color(colors.accent) } });
    shader.vertexShader = `attribute vec2 aData; varying vec2 vData; varying vec3 vLocal; varying vec3 vFace; varying vec3 vView;\n${shader.vertexShader}`
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vData = aData; vLocal = position; vFace = normal; vView = normalize(normalMatrix * mat3(instanceMatrix) * normal);`);
    shader.fragmentShader = `uniform vec3 uDark, uLight, uRim; varying vec2 vData; varying vec3 vLocal; varying vec3 vFace; varying vec3 vView;\n${shader.fragmentShader}`
      .replace('#include <map_fragment>', '')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 base = diffuseColor.rgb;
        float lit = max(0.0, dot(normalize(vView), normalize(vec3(-0.35, 0.65, 0.68))));
        vec3 tile = base * (0.3 + 0.85 * lit) + pow(lit, 24.0) * 0.3;
        if (vFace.z > 0.95) {
          tile = base * (0.88 + 0.3 * (vLocal.y + 0.5));
          vec2 q = abs(vLocal.xy) - 0.36;
          float edge = smoothstep(-0.08, -0.03, length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.12);
          tile = mix(tile, mix(base * 1.4 + 0.08, uRim, vData.y), edge * (0.6 + 0.4 * vData.y));
          if (vData.x > -0.5) {
            float d = floor(vData.x + 0.5);
            vec2 uv = clamp(vLocal.xy * 1.02 + 0.5, 0.0, 1.0);
            float a = texture2D(map, vec2((mod(d, 8.0) + uv.x) / 8.0, 1.0 - (floor(d / 8.0) + 1.0 - uv.y) / 4.0), -0.6).a;
            tile = mix(tile, dot(base, vec3(0.2126, 0.7152, 0.0722)) > 0.3 ? uDark : uLight, a);
          }
        }
        diffuseColor.rgb = tile;`);
  };
  return material;
}

const dummy = new Object3D();

export function createTiles(colors: Colors, count: number) {
  const geometry = new RoundedBoxGeometry(1, 1, 0.82, 3, 0.12);
  const data = new InstancedBufferAttribute(new Float32Array(count * 2), 2).setUsage(DynamicDrawUsage);
  geometry.setAttribute('aData', data);
  const mesh = new InstancedMesh(geometry, cubeMaterial(colors), count);
  const light = drawn(128, 128, (c) => {
    const fade = c.createRadialGradient(64, 64, 8, 64, 64, 64);
    fade.addColorStop(0, 'rgba(255, 255, 255, 1)');
    fade.addColorStop(0.4, 'rgba(255, 255, 255, 0.4)');
    fade.addColorStop(1, 'rgba(255, 255, 255, 0)');
    c.fillStyle = fade;
    c.fillRect(0, 0, 128, 128);
  });
  const halo = new InstancedMesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: light, blending: AdditiveBlending, transparent: true, depthWrite: false }), count);
  mesh.frustumCulled = halo.frustumCulled = false;
  const tint = new Color();

  const set = (i: number, tile: Tile) => {
    dummy.position.copy(tile.at);
    dummy.rotation.set(tile.spinX, tile.spinY, tile.spinZ);
    dummy.scale.setScalar(tile.size);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, tile.color);
    data.setXY(i, tile.digit, tile.rim);
    dummy.position.z -= tile.size * 0.45;
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(tile.glow > 0.01 ? tile.size * 2.7 : 0);
    dummy.updateMatrix();
    halo.setMatrixAt(i, dummy.matrix);
    halo.setColorAt(i, tint.copy(tile.color).multiplyScalar(tile.glow));
  };
  /** Call after the frame's `set`s; `used` hides the rest. */
  const commit = (used = count) => {
    mesh.count = halo.count = used;
    data.needsUpdate = mesh.instanceMatrix.needsUpdate = halo.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    if (halo.instanceColor) halo.instanceColor.needsUpdate = true;
  };
  // Colour buffers must exist before the shaders are compiled.
  const blank = newTile();
  for (let i = 0; i < count; i++) set(i, blank);
  commit();

  return { meshes: [halo, mesh], set, commit };
}
export type Tiles = ReturnType<typeof createTiles>;
