// THE FOUNDRY: compact vertical arena for Hunt and Infection. A central furnace,
// two catwalk rings, a container maze, swing pipes and two side rooms.
import * as THREE from 'three';
import { World } from './world.js';
import { dressFoundry } from './dressing.js';
import { HazardDoor } from './components.js';
import { glow } from '../player/avatar.js';

export function buildFoundry(game) {
  const W = new World(game, 'foundry');
  const B = W.builder;
  W.fog = { color: 0x0a0503, near: 2, far: 34 };
  B.ambient.setRGB(0.05, 0.035, 0.03);
  B.room({ id: 'hall', name: 'FOUNDRY HALL', x0: -20, x1: 20, z0: -20, z1: 20, h: 14, wall: 'metal:21:0x8a7a70', floor: 'floor:2', lightColor: 0xffb070, lightSpacing: 10, lightIntensity: 1.2, brokenChance: 3,
    openings: [{ side: 'e', a: -3, b: 3, y1: 3.5 }, { side: 'w', a: -3, b: 3, y1: 3.5 }] });
  // furnace + glowing slag
  const furnace = new THREE.CylinderGeometry(3, 3.6, 6, 16, 3); furnace.translate(0, 3, 0); B.addGeo(furnace, 'metal:22:0x4a3a30');
  W.physics.addStatic(new THREE.Vector3(-3.2, 0, -3.2), new THREE.Vector3(3.2, 6, 3.2), { surface: 'metal' });
  const slag = new THREE.Mesh(new THREE.CircleGeometry(2.7, 24), glow(0xff5a10)); slag.rotation.x = -Math.PI / 2; slag.position.y = 6.02; W.group.add(slag);
  B.light([0, 7.5, 0], 0xff6a20, 16, 1.6);
  W.updaters.push((dt, t) => slag.material.color.setHSL(0.04 + Math.sin(t * 2) * 0.01, 1, 0.45 + Math.sin(t * 3.3) * 0.05));
  W.game.lightPool && B.dynLights.push({ pos: new THREE.Vector3(0, 7, 0), color: new THREE.Color(0xff6a20), intensity: 3, range: 14, flicker: 'pulse', mesh: null, seed: 1 });
  B.emitters.push({ pos: new THREE.Vector3(0, 6, 0), sound: 'hum', vol: 0.6, rate: 0.5 });
  // catwalk rings at 4m and 8m
  for (const y of [4, 8]) {
    const w = y === 4 ? 2.5 : 2;
    B.box([-20, y - 0.2, -20], [20, y, -20 + w], 'grate', { texScale: 1 }); B.box([-20, y - 0.2, 20 - w], [20, y, 20], 'grate', { texScale: 1 });
    B.box([-20, y - 0.2, -20 + w], [-20 + w, y, 20 - w], 'grate', { texScale: 1 }); B.box([20 - w, y - 0.2, -20 + w], [20, y, 20 - w], 'grate', { texScale: 1 });
    B.bar([-20 + w, y + 1, -20 + w], [20 - w, y + 1, -20 + w]); B.bar([-20 + w, y + 1, 20 - w], [20 - w, y + 1, 20 - w]);
  }
  // climbing ladders (bars) between levels in corners
  for (const [x, z] of [[-18.8, -10], [18.8, 10], [-10, 18.8], [10, -18.8]]) for (let y = 0.6; y < 8; y += 0.55) B.bar([x - (Math.abs(x) > 18 ? 0 : 0.4), y, z - (Math.abs(z) > 18 ? 0 : 0.4)], [x + (Math.abs(x) > 18 ? 0 : 0.4), y, z + (Math.abs(z) > 18 ? 0 : 0.4)]);
  // swing pipes across the hall
  B.pipe([-17, 6, -6], [17, 6, -6], 0.14); B.pipe([-17, 6, 6], [17, 6, 6], 0.14); B.pipe([-8, 10, -17], [-8, 10, 17], 0.12); B.pipe([8, 10, -17], [8, 10, 17], 0.12);
  // container maze (north half)
  const cont = (x, z, rot, stack) => {
    const [sx, sz] = rot ? [1.3, 3] : [3, 1.3];
    for (let s = 0; s < stack; s++) B.box([x - sx, s * 2.6, z - sz], [x + sx, s * 2.6 + 2.6, z + sz], `metal:${23 + ((x + z + s) & 3)}:${[0x7a3020, 0x2a5a7a, 0x6a6a30, 0x3a6a3a][(Math.abs(x * 3 + z + s)) & 3]}`, { texScale: 2 });
  };
  cont(-12, -12, 0, 2); cont(-6, -14, 1, 1); cont(6, -13, 0, 1); cont(13, -11, 1, 2); cont(-14, -4, 1, 1); cont(14, 3, 1, 1); cont(-11, 12, 0, 1); cont(11, 13, 0, 2); cont(0, 15, 1, 1);
  // crates for hiding
  for (const [x, z, s] of [[-5, 8, 1.2], [5, -8, 1], [9, 6, 1.4], [-9, -7, 1.1], [-16, 16, 1.5], [16, -16, 1.3]]) B.box([x, 0, z], [x + s, s, z + s], 'crate', { texScale: s });
  // side rooms
  B.room({ id: 'control', name: 'CONTROL ROOM', x0: 20, x1: 30, z0: -6, z1: 6, h: 4, wall: 'tile:8', floor: 'tile:9', lightColor: 0xc0e0ff, openings: [{ side: 'w', a: -3, b: 3, y1: 3.5 }] });
  B.screen(['FURNACE TEMP: 1480C', 'CONVEYOR: STALLED', 'CREW: 0'], [29.69, 1.6, 0], '-x', '#ffa040');
  B.box([26, 0.8, -5], [29.5, 0.9, -3], 'metal:3'); B.box([26, 0.8, 3], [29.5, 0.9, 5], 'metal:3');
  B.room({ id: 'slag', name: 'SLAG PIT', x0: -30, x1: -20, z0: -6, z1: 6, h: 5, wall: 'rock:11', floor: 'rock:12', dark: true, trim: false, lightColor: 0xff7030, openings: [{ side: 'e', a: -3, b: 3, y1: 3.5 }] });
  W.hazards.push(new HazardDoor(W, { id: 'slagdoor', x: -20.15, z: 0, axis: 'z', w: 6, h: 3.5, period: 13, phase: 4 }));
  for (const [x, z] of [[-27, -3], [-24, 3]]) B.box([x - 1, 0, z - 1], [x + 1, 1.8, z + 1], 'rock:13', { surface: 'rock' });
  B.sign(['THE FOUNDRY'], [0, 11, -19.65], '+z', 4, 1.2);
  B.sign(['HOT METAL', 'KEEP CLEAR'], [0, 2.5, 3.65], '+z', 1.6, 0.8, { stripes: true });
  W.spawns.survivor = [[-6, 0, 10], [6, 0, 10], [0, 0, 18], [-15, 0, 15], [15, 0, 17], [-17, 0, -2], [3, 4.1, 18.5], [-8, 0, 3], [8, 0, -3], [0, 8.1, -19]].map(a => new THREE.Vector3(...a));
  W.spawns.monster = [[26, 0, 0], [24, 0, -3], [24, 0, 3]].map(a => new THREE.Vector3(...a));
  W.spawn.set(0, 0, 12);
  dressFoundry(W);
  W.finalize();
  return W;
}
