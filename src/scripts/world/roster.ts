/**
 * roster.ts — which stations exist right now: loads the near ones one at a time,
 * hides or frees the far ones, and leaves out any that fails.
 */
import { CircleGeometry, Matrix4, Mesh, MeshBasicMaterial, Quaternion, Vector3, type PerspectiveCamera, type Scene, type WebGLRenderer } from 'three';
import { seeded } from './motion';
import { disposeTree, PLACES } from './registry';
import { drawn } from './shapes';
import type { Colors, Station, StationKit } from './types';
import type { Walker } from './walker';

const UP = new Vector3(0, 1, 0);

/** The soft contact shadow that sits under standing things. */
export function createBlobs(): (radius: number) => Mesh {
  const map = drawn(128, 128, (c) => {
    const fade = c.createRadialGradient(64, 64, 4, 64, 64, 64);
    fade.addColorStop(0, 'rgba(0,0,0,0.6)');
    fade.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = fade;
    c.fillRect(0, 0, 128, 128);
  });
  const shape = new CircleGeometry(1, 32).rotateX(-Math.PI / 2);
  const look = new MeshBasicMaterial({ map, transparent: true, depthWrite: false });
  for (const shared of [map, shape, look]) shared.userData.shared = true;
  return (radius) => {
    const mesh = new Mesh(shape, look);
    mesh.scale.setScalar(radius);
    mesh.position.y = 0.006;
    return mesh;
  };
}

interface Options {
  renderer: WebGLRenderer;
  scene: Scene;
  camera: PerspectiveCamera;
  walker: Walker;
  colors: Colors;
  blob: (radius: number) => Mesh;
  compact: () => boolean;
  alive: () => boolean;
  /** a station has arrived */
  arrived: () => void;
  /** a station's code cannot be fetched at all */
  lost: () => void;
}

export function createRoster({ renderer, scene, camera, walker, colors, blob, compact, alive, arrived, lost }: Options) {
  const lowMemory = ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <= 4;
  /** world to station space */
  const toStation = PLACES.map((place) => new Matrix4().makeRotationY(place.heading).setPosition(place.x, 0, place.z).invert());
  const unturn = PLACES.map((place) => new Quaternion().setFromAxisAngle(UP, -place.heading));
  const stations: (Station | null)[] = PLACES.map(() => null);
  const failed = new Set<number>();
  let loading = false;

  const drop = (i: number) => {
    const station = stations[i];
    if (!station) return;
    scene.remove(station.root);
    disposeTree(station.root);
    station.dispose?.();
    stations[i] = null;
  };
  const fail = (i: number, error: unknown) => {
    failed.add(i);
    console.warn(`Station "${PLACES[i].id}" is left out:`, error);
    try { drop(i); } catch { stations[i] = null; }
  };
  const kitFor = (i: number): StationKit => ({
    colors, blob, compact: compact(),
    random: seeded(7919 + i),
    long: {
      palm: (side, out) => walker.actor.palm(side, out).applyMatrix4(toStation[i]),
      palmTurn: (side, out) => walker.actor.palmTurn(side, out).premultiply(unturn[i]),
    },
  });
  // A chunk can miss once; some browsers keep the failure for the whole page, so only a few tries.
  const fetchStation = async (i: number) => {
    for (let attempt = 1; ; attempt++) {
      try { return await PLACES[i].load(); } catch (error) {
        if (attempt === 3 || !alive()) throw error;
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
    }
  };
  const load = async (i: number) => {
    loading = true;
    const wide = compact();
    try {
      // Stations draw letters into textures, so the site's fonts have to be there first.
      // A blocked or missing font only changes the letters, so it must not cost the station.
      const [{ create }] = await Promise.all([
        fetchStation(i).catch((error) => { lost(); throw error; }),
        ...['Mona Sans', 'JetBrains Mono'].map((name) => document.fonts.load(`600 64px "${name} Variable"`).catch(() => {})),
      ]);
      const station = create(kitFor(i));
      station.root.position.set(PLACES[i].x, 0, PLACES[i].z);
      station.root.rotation.y = PLACES[i].heading;
      station.root.updateMatrixWorld(true);
      await renderer.compileAsync(station.root, camera, scene);
      if (!alive() || wide !== compact()) { disposeTree(station.root); station.dispose?.(); }
      else {
        stations[i] = station;
        scene.add(station.root);
        arrived();
      }
    } catch (error) {
      fail(i, error);
    }
    loading = false;
  };
  /** How far g is from the stretch of station i. */
  const away = (g: number, i: number) => Math.max(0, 2 * i - g, g - 2 * i - 1);

  return {
    stations,
    failed,
    toStation,
    fail,
    get loading() { return loading; },
    dropAll() { PLACES.forEach((_, i) => drop(i)); },
    /** Loads what is near `centre`; true while the station standing there is still missing. */
    stream(centre: number): boolean {
      let wanted = -1;
      for (let i = 0; i < PLACES.length; i++) {
        const far = away(centre, i);
        const station = stations[i];
        if (station) {
          station.root.visible = far <= 2;
          if (far > 3 && (compact() || lowMemory)) drop(i);
        } else if (far <= 2 && !failed.has(i) && (wanted < 0 || far < away(centre, wanted))) wanted = i;
      }
      if (wanted >= 0 && !loading) void load(wanted);
      return wanted >= 0 && away(centre, wanted) === 0;
    },
  };
}
