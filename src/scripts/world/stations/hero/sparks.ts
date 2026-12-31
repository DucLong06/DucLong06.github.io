/**
 * sparks.ts — the two DGX Sparks at the end of the stream. Each request that
 * arrives lights the bar and the vents, runs a pulse over the case, knocks the
 * machine back a little and spins the fan up.
 */
import { BoxGeometry, Color, CylinderGeometry, Group, TorusGeometry, Vector3, type MeshBasicMaterial } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { addMesh } from '../../../stage/add-mesh';
import { phase, reach, ring, spring } from '../../motion';
import { bake, block, glow, outline, solid } from '../../shapes';
import type { StationKit } from '../../types';
import { createPlinth } from './gate';
import { CLEAN_SPEED, CROSSINGS, LOOP, wrap } from './timeline';

const SIZE: [number, number, number] = [0.68, 0.24, 0.6];

export function createSparks(kit: StationKit) {
  const { colors, compact } = kit;
  const group = new Group();
  // Stacked, so both stay in sight beside Long. Requests fly into their faces.
  const [x, z] = compact ? [1.62, -0.02] : [1.9, 0.05];
  const places = [new Vector3(x, 0.68, z), new Vector3(x, 1.0, z)];
  const plinth = createPlinth(kit, 0.86, 0.55, 0.76);
  plinth.position.set(x, 0, z);
  group.add(plinth);

  const trim = solid('#D6C49C', 0.3, 0.6);
  const grill = solid(colors.dark, 0.5, 0.5);
  const accent = new Color(colors.accent);
  const machines = places.map((place) => {
    // Its own shell, so it can glow as a whole when a request arrives.
    const gold = trim.clone();
    gold.emissive.set(colors.cobalt);
    const vents = grill.clone();
    vents.emissive.set(colors.accent);
    const body = new Group();
    body.position.copy(place);
    body.rotation.y = -0.32;
    addMesh(body, new RoundedBoxGeometry(...SIZE, 4, 0.035), gold);
    block(body, vents, [0.54, 0.15, 0.014], [0, 0, SIZE[2] / 2 + 0.002], 0);
    for (let i = 0; i < 17; i++) block(body, gold, [0.012, 0.15, 0.012], [-0.256 + i * 0.032, 0, SIZE[2] / 2 + 0.012], 0);
    if (place === places[1]) addMesh(body, new TorusGeometry(0.17, 0.016, 8, 32), grill, [0, SIZE[1] / 2 + 0.004, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
    const lamp = glow(colors.accent);
    block(body, lamp, [0.56, 0.055, 0.012], [0, -0.045, SIZE[2] / 2 + 0.024], 0);
    block(body, lamp, [0.016, 0.055, 0.46], [-SIZE[0] / 2 - 0.004, -0.045, 0], 0);
    const fan = new Group();
    fan.userData.live = true;
    fan.position.y = SIZE[1] / 2 + 0.012;
    for (let i = 0; i < 5; i++) addMesh(fan, new BoxGeometry(0.145, 0.006, 0.05), grill, [Math.cos((i * Math.PI * 2) / 5) * 0.08, 0, -Math.sin((i * Math.PI * 2) / 5) * 0.08], [1, 1, 1], [0.35, (i * Math.PI * 2) / 5, 0]);
    addMesh(fan, new CylinderGeometry(0.035, 0.035, 0.02, 16), lamp);
    bake(fan);
    body.add(fan);
    bake(body);
    // A frame of light that jumps off the machine as a request lands.
    const halo = outline(SIZE[0] + 0.08, SIZE[1] + 0.08, glow(colors.accent, 2.2, 0.9), 0.022, 0.05);
    halo.userData.live = true;
    halo.position.z = SIZE[2] / 2 + 0.04;
    body.add(halo);
    // The pulse: a band of light round the case that runs from its face to its back.
    const pulse = outline(SIZE[0] + 0.02, SIZE[1] + 0.02, glow(colors.accent, 3, 0.95), 0.03, 0.045);
    pulse.userData.live = true;
    body.add(pulse);
    group.add(body);
    fan.visible = place === places[1];   // the lower one's is covered
    return { halo, pulse, gold, vents, lamp, fan, body, x: place.x, y: place.y };
  });

  /** Requests take turns: even ones go to the first machine. */
  const arrival = (i: number) => CROSSINGS[i] + places[i % 2].x / CLEAN_SPEED;

  return {
    group,
    places,
    update(s: number, time: number) {
      machines.forEach((machine, k) => {
        let level = 0;
        let spin = 0;
        let latest = LOOP;
        for (let i = k; i < CROSSINGS.length; i += 2) {
          const since = wrap(s - arrival(i));
          level = Math.max(level, spring(since, 4, 0.45) * Math.exp(-since * 0.7));
          spin += reach(since / 2.2);   // a full turn more for every request
          latest = Math.min(latest, since);
        }
        const burst = phase(latest, 0, 0.55);
        machine.halo.visible = burst < 1;
        machine.halo.scale.setScalar(1 + burst * 0.4);
        (machine.halo.material as MeshBasicMaterial).opacity = 0.9 * (1 - burst);
        const flash = reach(latest / 0.05) * Math.exp(-latest * 3.5);
        const run = phase(latest, 0.02, 0.42);
        machine.pulse.visible = run > 0 && run < 1;
        machine.pulse.position.z = SIZE[2] * (0.5 - run);
        machine.lamp.color.copy(accent).multiplyScalar(0.25 + level * 3.6 + flash * 4);
        machine.gold.emissiveIntensity = level * 0.9 + flash * 0.8;
        machine.vents.emissiveIntensity = flash * 3;
        // knocked back the way the request was going
        machine.body.position.x = machine.x + ring(latest, 0.09, 3.2, 8);
        machine.fan.rotation.y = time * 2.4 + spin * Math.PI * 2;
        machine.body.position.y = machine.y + Math.max(0, level - 0.55) * 0.02;
      });
    },
  };
}
