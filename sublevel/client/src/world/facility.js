// THE FACILITY: the abandoned underground mining complex used by The Base and
// as a Hunt / Infection map. Sectors get deeper, darker and richer:
//   Hub -> Corridor -> Storage B1 -> Mine Shaft B2 / Security C1 (L1) -> Deep Corridor (L2) -> Cavern D1 -> vent -> Hidden Lab
//   Storage -> Blast door -> Flooded Pump Hall C2 -> (L3) Vault D2
import * as THREE from 'three';
import { World } from './world.js';
import { dressFacility } from './facilityDressing.js';
import { Door, HazardDoor, Deposit, Recycler, makeWater, terminal } from './components.js';

const NOTES = [
  ['SHIFT LOG 14', 'Pumps in C-2 failing again. Reyes went in to clear the intake and something pulled him under. Nobody goes in the water. NOBODY.'],
  ['MEMO - SAFETY', 'Reminder: the plaster training dummies are to remain in Storage. Whoever keeps moving them into the cavern, stop. It is not funny.'],
  ['FOREMAN OKOYE', 'If your lamp dies, stay still and listen. It hunts by sound. It only knows where you are if you tell it.'],
  ['LAB NOTE 3', 'The idol was found 300m below the vault seam. Since we brought it up, the miners have stopped sleeping. I hear breathing in the vents.'],
  ['SECURITY', 'Level 2 cards are kept in the back office. Level 3 card was last seen with the pump crew. Good luck getting it back.'],
  ['SCRAWLED', 'DONT LOOK AWAY FROM IT. DONT BLINK. IT MOVES WHEN YOU DONT SEE IT'],
  ['RECYCLER MANUAL', 'Drop salvage into the hopper. Credits are paid in bolts to the last handler. Do not insert limbs.'],
  ['EVAC ORDER', 'Sublevel is sealed effective immediately. Elevator power restricted to the hub. Whatever is down here stays down here.'],
];

export function buildFacility(game, mode) {
  const W = new World(game, 'facility');
  const B = W.builder;
  W.fog = { color: 0x000000, near: 1, far: 26 };
  B.ambient.setRGB(0.03, 0.03, 0.035);
  const roam = mode === 'roam';

  // ---------------------------------------------------------- HUB (safe zone)
  B.room({ id: 'hub', name: 'HUB', x0: -10, x1: 10, z0: -10, z1: 10, h: 7, wall: 'metal:1:0x9a9a90', floor: 'floor', lightColor: 0xffe0b0, lightIntensity: 1.3, brokenChance: 0,
    openings: [{ side: 's', a: -2, b: 2 }, { side: 'n', a: -1.6, b: 1.6, y1: 3.2 }] });
  // elevator alcove (exit to lobby)
  B.box([-1.6, 0, -12], [1.6, 3.2, -11.8], 'metal:6:0x707070');
  B.box([-1.9, -0.5, -12], [1.9, 0, -10], 'grate', { texScale: 1 });
  B.box([-1.9, 3.2, -12], [1.9, 3.6, -10], 'metal:2');
  B.box([-1.9, 0, -12], [-1.6, 3.2, -10], 'metal:2'); B.box([1.6, 0, -12], [1.9, 3.2, -10], 'metal:2');
  B.sign(['SECTOR A', 'HUB'], [0, 4.2, -9.68], '+z', 2.2, 1.0);
  B.sign(['ELEVATOR', 'TO LOBBY'], [0, 3.55, -9.6], '+z', 1.6, 0.35, { bg: '#d9a614' });
  // climbing scaffold on the west side
  for (let i = 0; i < 3; i++) {
    const y = 1.6 + i * 1.6;
    B.box([-10, y - 0.15, -6], [-7.5, y, 6], 'grate', { texScale: 1, surface: 'metal' });
    B.bar([-7.4, y + 0.6, -6], [-7.4, y + 0.6, 6]);
  }
  for (const z of [-6, 0, 6]) B.box([-7.6, 0, z - 0.1], [-7.4, 6.4, z + 0.1], 'metal:3');
  B.box([3, 0, 4], [5, 1.2, 6], 'crate', { texScale: 1.2 }); B.box([3.3, 1.2, 4.3], [4.7, 2.2, 5.7], 'crate', { texScale: 1.2 });
  B.box([6, 0, -9.7], [9.7, 2.4, -8.5], 'metal:4:0x6a7070'); // lockers
  B.note(...NOTES[7], [7.8, 1.6, -8.48], '+z');
  W.spawn.set(0, 0, -5); W.spawnYaw = Math.PI;
  // recycler on east wall
  if (roam) W.recycler = new Recycler(W, 8.6, 0, '-x');
  B.sign(['RECYCLER'], [9.65, 4.6, 0], '-x', 1.8, 0.5, { bg: '#d9a614' });
  // lobby exit terminal
  W.exitPanel = terminal(W, 2.6, -9.2, '+z', 0.9, 0.5, 'ELEVATOR');
  B.emitters.push({ pos: new THREE.Vector3(0, 6, 0), sound: 'vent', vol: 0.25 });

  // ---------------------------------------------------------- A2 corridor
  B.room({ id: 'corridor', name: 'SERVICE CORRIDOR', x0: -2, x1: 2, z0: 10, z1: 26, h: 4, wall: 'concrete:2', dark: false, brokenChance: 5, lightSpacing: 5,
    openings: [{ side: 'n', a: -2, b: 2, y1: 4 }, { side: 's', a: -2, b: 2, y1: 4 }] });
  B.pipe([1.7, 3.5, 10], [1.7, 3.5, 26], 0.12); B.pipe([-1.7, 3.2, 10], [-1.7, 3.2, 26], 0.08, 'metal:4:0x6a8070');
  for (let z = 12; z < 26; z += 3) B.cable([-1.9, 3.8, z], [-1.9, 3.8, z + 3], 0.25);
  B.emergency(0, 3.7, 18);
  W.drips.push({ pos: new THREE.Vector3(0.5, 3.9, 21), floor: 0, t: 1 });
  B.sign(['CAUTION', 'SECTOR B'], [-1.68, 2.2, 23], '+x', 1.2, 0.6, { stripes: true });

  // ---------------------------------------------------------- B1 storage
  B.room({ id: 'storage', name: 'STORAGE B-1', x0: -12, x1: 12, z0: 26, z1: 46, h: 8, wall: 'concrete:1', brokenChance: 4,
    openings: [{ side: 'n', a: -2, b: 2, y1: 4 }, { side: 'w', a: 34, b: 38, y1: 3.4 }, { side: 'e', a: 34, b: 38, y1: 3.4 }, { side: 's', a: -2, b: 2, y1: 3.4 }] });
  B.emergency(-11.6, 6, 30); B.emergency(11.6, 6, 42);
  // shelving rows (climbable, loot on shelves)
  const shelf = (x, z0, z1, levels) => {
    for (let i = 0; i < levels; i++) B.box([x - 0.6, 0.9 + i * 1.5, z0], [x + 0.6, 1.0 + i * 1.5, z1], 'metal:8:0x8a7a60', { texScale: 1.5 });
    for (const z of [z0, z1 - 0.1]) for (const s of [-0.55, 0.45]) B.box([x + s, 0, z], [x + s + 0.1, 1 + (levels - 1) * 1.5 + 0.05, z + 0.1], 'metal:3');
  };
  shelf(-8, 29, 36, 4); shelf(-8, 38, 44, 3); shelf(-4, 30, 37, 3); shelf(4, 30, 37, 3); shelf(8, 29, 36, 5); shelf(8, 38, 44, 3);
  for (const [x, z, s] of [[-2, 40, 1.2], [-0.6, 40.2, 1], [-1.3, 41.4, 1.1], [1.8, 43, 1.3], [5, 40, 1]]) B.box([x, 0, z], [x + s, s, z + s], 'crate', { texScale: s });
  B.box([-1.1, 1.0, 40.4], [-0.1, 2.0, 41.4], 'crate'); // stacked
  for (const [x, z] of [[10.5, 44.5], [10.8, 43.2], [-10.6, 44.6]]) { const g = new THREE.CylinderGeometry(0.35, 0.35, 1.0, 12); g.translate(x, 0.5, z); B.addGeo(g, 'metal:9:0x8a3a20'); W.physics.addStatic(new THREE.Vector3(x - 0.35, 0, z - 0.35), new THREE.Vector3(x + 0.35, 1, z + 0.35), { surface: 'metal' }); }
  B.sign(['STORAGE', 'B-1'], [0, 6, 26.32], '+z', 2, 1);
  B.sign(['MINE SHAFT 2'], [-11.68, 4, 33], '+x', 1.6, 0.4);
  B.sign(['SECURITY'], [11.68, 4, 33], '-x', 1.6, 0.4);
  B.sign(['PUMP HALL', 'NO SWIMMING'], [3.4, 3.9, 45.68], '-z', 1.8, 0.8, { stripes: true });
  B.note(...NOTES[1], [-3.39, 1.5, 33], '+x');
  B.note(...NOTES[6], [7.39, 1.6, 33], '-x');
  for (const x of [-6, 0, 6]) B.pipe([x, 7.3, 26], [x, 7.3, 46], 0.15);
  B.cable([-12, 6, 40], [12, 6, 40], 0.9, 0.03);
  W.drips.push({ pos: new THREE.Vector3(-5, 7.9, 42), floor: 0, t: 0.5 });
  B.emitters.push({ pos: new THREE.Vector3(0, 7, 36), sound: 'vent', vol: 0.2, rate: 0.8 });
  W.lootSpots.push(...[[-8, 2.5, 31], [-8, 4, 34], [-8, 1.1, 40], [-4, 2.6, 32], [4, 1.1, 35], [4, 2.6, 31], [8, 2.6, 30], [8, 5.6, 33], [8, 1.1, 42], [-0.6, 2.1, 40.9], [2.3, 1.4, 43.5]].map(p => ({ p, table: 'common' })));
  W.keySpots.push({ p: [8, 7.1, 32.5], kind: 'key1' }); // on top of the tallest shelf: climb!

  // ---------------------------------------------------------- B2 mine shaft
  B.room({ id: 'mines', name: 'MINE SHAFT 2', x0: -40, x1: -14, z0: 28, z1: 44, h: 7, wall: 'rock:1', floor: 'rock:3', ceil: 'rock:2', floorSurface: 'rock', dark: true, trim: false, lightColor: 0xffa050, lightIntensity: 1.1,
    openings: [{ side: 'e', a: 34, b: 38, y1: 3.4 }] });
  B.room({ x0: -14, x1: -12, z0: 34, z1: 38, h: 3.4, wall: 'rock:1', floor: 'rock:3', lights: false, trim: false, openings: [{ side: 'w', a: 34, b: 38, y1: 3.4 }, { side: 'e', a: 34, b: 38, y1: 3.4 }] });
  // timber supports, rubble, rails, minecart
  for (let x = -37; x < -15; x += 5) { B.box([x, 0, 28.3], [x + 0.3, 7, 28.6], 'crate'); B.box([x, 0, 43.4], [x + 0.3, 7, 43.7], 'crate'); B.box([x, 6.6, 28.3], [x + 0.3, 7, 43.7], 'crate'); }
  for (const [x, z, sx, sy, sz] of [[-36, 30, 3, 1.6, 2.5], [-24, 41, 2.5, 1.1, 2], [-31, 38, 1.6, 2.2, 1.5], [-20, 30, 2, 0.8, 1.6], [-39.5, 36, 1.4, 3, 4], [-28, 29, 2, 2.8, 1.2]]) B.box([x, 0, z], [x + sx, sy, z + sz], 'rock:2', { surface: 'rock', texScale: 1.5 });
  for (const z of [35.3, 36.7]) B.box([-38, 0, z], [-14, 0.08, z + 0.1], 'plain:0x3a3530', { collide: false });
  for (let x = -37.5; x < -14; x += 0.8) B.box([x, 0, 35], [x + 0.25, 0.05, 37], 'crate', { collide: false });
  B.box([-27, 0.15, 35.3], [-25.2, 1.1, 36.7], 'metal:11:0x6a5040', { texScale: 1 });
  B.sign(['DANGER', 'LOOSE ROCK'], [-14.4, 2.5, 33.2], '-x', 1, 0.5, { stripes: true });
  B.note(...NOTES[2], [-31.6, 1.4, 38.75], '-z');
  W.depositsDef = [
    ['m1', 'copper', -33, 0.35, 41.8], ['m2', 'copper', -18, 0.35, 42], ['m3', 'iron', -38.5, 0.35, 31], ['m4', 'iron', -22, 0.35, 29.4],
    ['m5', 'silver', -35, 2, 31.2], ['m6', 'copper', -29.5, 0.35, 32.5], ['m7', 'crystal', -39.2, 3.4, 36.5], ['m8', 'iron', -16.5, 0.35, 30],
  ];
  W.lootSpots.push(...[[-26, 1.3, 36], [-30, 2.4, 38.5], [-20, 1, 31], [-34, 1.8, 31]].map(p => ({ p, table: 'common' })));
  W.drips.push({ pos: new THREE.Vector3(-25, 6.9, 33), floor: 0, t: 0.3 }, { pos: new THREE.Vector3(-35, 6.9, 40), floor: 0, t: 1.2 });

  // ---------------------------------------------------------- C1 security (L1 door)
  B.room({ x0: 12, x1: 14, z0: 34, z1: 38, h: 3.4, wall: 'metal:2', lights: false, trim: false, openings: [{ side: 'w', a: 34, b: 38, y1: 3.4 }, { side: 'e', a: 34, b: 38, y1: 3.4 }] });
  W.doors.push(new Door(W, { id: 'sec', x: 13, z: 36, axis: 'z', w: 4, h: 3.2, level: 1 }));
  B.room({ id: 'security', name: 'SECURITY C-1', x0: 14, x1: 30, z0: 29, z1: 43, h: 4.5, wall: 'tile:2', floor: 'tile:3', lightColor: 0xc8e0ff, brokenChance: 3,
    openings: [{ side: 'w', a: 34, b: 38, y1: 3.4 }, { side: 's', a: 20, b: 24, y1: 3.6 }] });
  // desks, monitors, lockers, back office partition
  for (const [x, z] of [[17, 31], [21, 31], [17, 40], [26, 31]]) {
    B.box([x, 0.8, z], [x + 2.4, 0.9, z + 1], 'metal:12:0x7a7060'); B.box([x + 0.1, 0, z + 0.1], [x + 0.2, 0.8, z + 0.9], 'metal:3'); B.box([x + 2.2, 0, z + 0.1], [x + 2.3, 0.8, z + 0.9], 'metal:3');
    B.box([x + 0.8, 0.9, z + 0.6], [x + 1.6, 1.45, z + 0.7], 'plain:0x151515');
    B.screen(['>SYS FAULT', '>CAM 04 OFFLINE', '>MOTION: C-2', '>MOTION: D-1', '>MOTION: D-1'], [x + 1.2, 1.18, z + 0.71], '+z', '#41ff7a');
  }
  B.box([24, 0, 36], [24.3, 3.2, 43], 'tile:4'); // back office wall
  B.box([24, 0, 34], [30, 3.2, 34.3], 'tile:4');
  for (let z = 37; z < 42.5; z += 0.8) B.box([29.2, 0, z], [29.7, 2.2, z + 0.75], 'metal:13:0x4a5a5a', { texScale: 1 });
  B.sign(['SECURITY', 'C-1'], [22, 3.3, 29.32], '+z', 1.8, 0.8);
  B.note(...NOTES[4], [25, 1.4, 34.32], '+z');
  B.emergency(29.6, 4, 30);
  W.lootSpots.push(...[[18.2, 1.0, 31.4], [22, 1.0, 31.4], [27, 1.0, 31.4], [18, 1, 40.5], [27, 0.2, 40]].map(p => ({ p, table: 'tech' })));
  W.keySpots.push({ p: [28.6, 0.25, 35.2], kind: 'key2' });

  // ---------------------------------------------------------- C3 deep corridor (L2 door)
  B.room({ id: 'deepcorr', name: 'DEEP CORRIDOR', x0: 20, x1: 24, z0: 43, z1: 58, h: 4, wall: 'concrete:4', dark: true, lightSpacing: 5,
    openings: [{ side: 'n', a: 20, b: 24, y1: 3.6 }, { side: 's', a: 20, b: 24, y1: 4 }] });
  W.doors.push(new Door(W, { id: 'deep', x: 22, z: 50, axis: 'x', w: 4, h: 3.4, level: 2 }));
  B.box([20, 3.4, 49.8], [24, 4, 50.2], 'metal:2'); B.box([19.7, 0, 49.8], [20, 4, 50.2], 'metal:2'); B.box([24, 0, 49.8], [24.3, 4, 50.2], 'metal:2');
  B.emergency(21, 3.8, 54);
  B.sign(['DEEP SECTOR', 'AUTHORISED ONLY'], [23.68, 2.3, 46], '-x', 1.2, 0.6, { stripes: true });
  B.pipe([23.7, 0.4, 43], [23.7, 0.4, 58], 0.2, 'metal:4:0x5a6a60');

  // ---------------------------------------------------------- D1 cavern
  B.room({ id: 'cavern', name: 'THE CAVERN', x0: 10, x1: 38, z0: 58, z1: 82, h: 14, wall: 'rock:4', floor: 'rock:5', ceil: 'rock:6', floorSurface: 'rock', dark: true, trim: false, lightColor: 0x9ad0ff, lightIntensity: 0.9, lightSpacing: 9,
    openings: [{ side: 'n', a: 20, b: 24, y1: 4 }, { side: 'e', a: 68, b: 70, y0: 8, y1: 9.4 }] });
  // ledges up the walls (climb route to the vent) and rock pillars
  for (const [x0, y, z0, x1, z1] of [[10, 2.5, 62, 14, 66], [10, 5, 70, 13, 74], [14, 7.5, 79, 20, 82], [24, 4, 79, 30, 82], [34, 3, 74, 38, 78], [35, 5.5, 70, 38, 73], [34.5, 7.6, 66, 38, 71], [30, 10, 58, 36, 61]])
    B.box([x0, y - 0.6, z0], [x1, y, z1], 'rock:7', { surface: 'rock', texScale: 1.5 });
  for (const [x, z, h, r] of [[18, 68, 14, 1.4], [28, 72, 14, 1.8], [24, 64, 6, 1], [31, 66, 3, 1.2], [16, 76, 2.5, 1.5]]) B.box([x - r, 0, z - r], [x + r, h, z + r], 'rock:8', { surface: 'rock', texScale: 1.5 });
  B.bar([33, 6.5, 73.5], [33, 8.5, 73.5]); B.bar([36.5, 9.2, 66.2], [36.5, 9.2, 70.8]);
  B.note(...NOTES[5], [17.95, 1.5, 66.6], '-z');
  W.depositsDef.push(['c1', 'gold', 12, 2.85, 64], ['c2', 'crystal', 32, 10.35, 59.5], ['c3', 'gold', 26, 4.35, 80.5], ['c4', 'crystal', 15.2, 0.35, 80], ['c5', 'silver', 36, 3.35, 76], ['c6', 'diamond', 17, 7.85, 80.8], ['c7', 'crystal', 11.5, 5.35, 72]);
  W.lootSpots.push(...[[20, 0.3, 74], [33, 0.3, 62], [12, 2.7, 65.5]].map(p => ({ p, table: 'deep' })));
  W.drips.push({ pos: new THREE.Vector3(22, 13.9, 70), floor: 0, t: 0.2 }, { pos: new THREE.Vector3(30, 13.9, 77), floor: 0, t: 1 });
  B.emitters.push({ pos: new THREE.Vector3(24, 6, 70), sound: 'drone', vol: 0.35, rate: 0.7 });

  // ---------------------------------------------------------- vent + hidden lab
  B.box([38, 7.5, 68], [40, 8, 70], 'grate', { texScale: 1 }); B.box([38, 9.4, 67.7], [40, 9.8, 70.3], 'metal:2');
  B.box([38, 8, 67.7], [40, 9.4, 68], 'metal:2'); B.box([38, 8, 70], [40, 9.4, 70.3], 'metal:2');
  B.room({ id: 'lab', name: 'HIDDEN LAB', x0: 40, x1: 50, z0: 64, z1: 74, y: 8, h: 3.5, wall: 'tile:5', floor: 'tile:6', lightColor: 0xb080ff, brokenChance: 3,
    openings: [{ side: 'w', a: 68, b: 70, y0: 8, y1: 9.4 }] });
  B.box([44, 8, 68], [46, 9, 70], 'metal:14:0x5a5a6a'); // pedestal
  B.box([48.5, 8, 64.3], [49.7, 10.2, 73.7], 'metal:13:0x3a3a4a'); // equipment wall
  B.screen(['SPECIMEN 7', 'CONTAINMENT: ??', 'HEART RATE: 0', 'STATUS: AWAKE'], [49.69, 9.6, 69], '-x', '#c080ff');
  B.note(...NOTES[3], [44.5, 9.01, 66.5], '+z');
  W.vaultSpots = [{ p: [45, 9.2, 69], kind: 'idol' }, { p: [47.5, 8.3, 65], kind: 'diamond' }];
  W.grateDef = ['vent', 38.15, 8.7, 69, 2, 1.4, 'z'];

  // ---------------------------------------------------------- C2 flooded pump hall (blast door)
  B.room({ x0: -2, x1: 2, z0: 46, z1: 48, h: 3.6, wall: 'metal:2', lights: false, trim: false, openings: [{ side: 'n', a: -2, b: 2, y1: 3.6 }, { side: 's', a: -2, b: 2, y1: 3.6 }] });
  W.hazards.push(new HazardDoor(W, { id: 'pump', x: 0, z: 47, axis: 'x', w: 4, h: 3.6, period: 11 }));
  B.room({ id: 'pump', name: 'PUMP HALL C-2', x0: -11, x1: 11, z0: 48, z1: 72, y: -3, h: 12, wall: 'concrete:5', floor: 'rock:9', ceil: 'concrete:6', dark: true, lightColor: 0x80c0c0, lightSpacing: 8,
    openings: [{ side: 'n', a: -2, b: 2, y0: 0, y1: 3.6 }, { side: 's', a: -2, b: 2, y0: 0.5, y1: 4 }] });
  const WATER_Y = 0;
  W.physics.addWater(-11, 11, 48, 72, WATER_Y);
  const water = makeWater(-11, 11, 48, 72, WATER_Y, 0x0a2424, B.lights); W.group.add(water); W.waters.push(water);
  W.pumpWater = water;
  // catwalks (top at y=0.5) with gaps that must be jumped or swung across
  const cw = (x0, z0, x1, z1) => { B.box([x0, 0.3, z0], [x1, 0.5, z1], 'grate', { texScale: 1, surface: 'metal' }); for (const [x, z] of [[x0, z0], [x1 - 0.15, z1 - 0.15]]) B.box([x, -3, z], [x + 0.15, 0.3, z + 0.15], 'metal:3'); };
  cw(-2, 48, 2, 53); cw(-2, 53, -0.8, 56.5); cw(-6, 56.5, -0.8, 57.7); cw(-6, 57.7, -4.8, 60.5);
  cw(-4.5, 63, 4.5, 66); // central island platform (big)
  cw(4, 66, 5.2, 69); cw(2, 70, 5.2, 71.2); cw(-2, 70.2, 2, 72);
  for (const x of [-8, 0, 8]) B.pipe([x, 3.6, 48.3], [x, 3.6, 71.7], 0.13); // overhead swing pipes
  B.pipe([-11, 3.0, 61.5], [11, 3.0, 61.5], 0.12);
  B.box([-10.7, -3, 50], [-9.5, 4.5, 52], 'metal:15:0x506060'); B.box([9.5, -3, 60], [10.7, 5, 64], 'metal:15:0x506060'); // pumps
  B.emitters.push({ pos: new THREE.Vector3(0, 0.2, 60), sound: 'water_lap', vol: 0.5 }, { pos: new THREE.Vector3(10, 2, 62), sound: 'hum', vol: 0.25, rate: 0.7 });
  B.note(...NOTES[0], [-3.4, 1.4, 64.5], '+x');
  W.depositsDef.push(['p1', 'gold', 3.5, 0.85, 64.5], ['p2', 'silver', -3.8, 0.85, 63.6]);
  W.keySpots.push({ p: [0, 0.7, 65], kind: 'key3' });
  W.lootSpots.push({ p: [2, 0.7, 64], table: 'deep' });
  for (let i = 0; i < 4; i++) W.drips.push({ pos: new THREE.Vector3(-8 + i * 5, 8.9, 52 + i * 5), floor: WATER_Y, t: i });

  // ---------------------------------------------------------- D2 vault (L3 door)
  B.room({ x0: -2, x1: 2, z0: 72, z1: 74, y: 0.5, h: 3.4, wall: 'metal:2', lights: false, trim: false, openings: [{ side: 'n', a: -2, b: 2, y0: 0.5, y1: 3.9 }, { side: 's', a: -2, b: 2, y0: 0.5, y1: 3.9 }] });
  W.doors.push(new Door(W, { id: 'vault', x: 0, z: 73, axis: 'x', w: 4, h: 3.2, y: 0.5, level: 3 }));
  B.room({ id: 'vault', name: 'THE VAULT', x0: -6, x1: 6, z0: 74, z1: 86, y: 0.5, h: 4.5, wall: 'metal:16:0x8a7a50', floor: 'tile:7', lightColor: 0xffd890, lightIntensity: 1.4, brokenChance: 0,
    openings: [{ side: 'n', a: -2, b: 2, y0: 0.5, y1: 3.9 }] });
  for (const [x, z] of [[-4, 78], [4, 78], [-4, 83], [4, 83], [0, 84.5]]) B.box([x - 0.5, 0.5, z - 0.5], [x + 0.5, 1.5, z + 0.5], 'metal:17:0x6a6a6a');
  B.sign(['VAULT'], [0, 4.1, 74.32], '+z', 1.6, 0.5, { bg: '#d8333a', fg: '#fff' });
  W.vaultSpots.push({ p: [-4, 1.7, 78], kind: 'goldbar' }, { p: [4, 1.7, 78], kind: 'goldbar' }, { p: [-4, 1.7, 83], kind: 'goldbar' }, { p: [4, 1.7, 83], kind: 'diamond' }, { p: [0, 1.7, 84.5], kind: 'diamond' });

  // ---------------------------------------------------------- deposits + vent grate
  for (const [id, type, x, y, z] of W.depositsDef) W.deposits.push(new Deposit(W, { id, type, x, y, z, size: type === 'diamond' ? 0.5 : 0.65 }));
  const [gid, gx, gy, gz, gw, gh, gax] = W.grateDef;
  W.deposits.push(new Deposit(W, { id: gid, type: 'grate', x: gx, y: gy, z: gz, w: gw, h: gh, axis: gax }));

  // ---------------------------------------------------------- spawns for Hunt / Infection
  W.spawns.survivor = [[0, 0, -4], [3, 0, -2], [-3, 0, -2], [0, 0, 30], [5, 0, 40], [-5, 0, 40], [0, 0, 18], [6, 0, 3], [-5, 0, 6], [2, 0, 44]].map(a => new THREE.Vector3(...a));
  W.spawns.monster = [[-30, 0, 36], [-22, 0, 36], [-35, 0, 40]].map(a => new THREE.Vector3(...a));

  // ---------------------------------------------------------- navigation graph (AI)
  const N = (id, x, y, z) => W.navNode(id, x, y, z);
  N('corrS', 0, 0, 24); N('corrN', 0, 0, 13);
  N('stN', 0, 0, 28); N('stC', 0, 0, 37); N('stW', -10, 0, 36); N('stE', 10, 0, 36); N('stS', 0, 0, 44); N('stNW', -6, 0, 28); N('stNE', 6, 0, 28); N('stSW', -10, 0, 44); N('stSE', 10, 0, 44);
  N('mE', -13, 0, 36); N('m1', -18, 0, 36); N('m2', -24, 0, 34); N('m3', -30, 0, 36); N('m4', -36, 0, 34); N('m5', -24, 0, 40); N('m6', -34, 0, 42);
  N('sW', 13, 0, 36); N('s1', 16, 0, 36); N('s2', 20, 0, 34); N('s3', 22, 0, 38); N('s4', 27, 0, 38); N('s5', 22, 0, 42);
  N('dc1', 22, 0, 46); N('dc2', 22, 0, 54);
  N('cv1', 22, 0, 60); N('cv2', 14, 0, 62); N('cv3', 22, 0, 72); N('cv4', 32, 0, 66); N('cv5', 34, 0, 78); N('cv6', 14, 0, 78); N('cv7', 24, 0, 76);
  const L = (a, b, d) => W.navLink(a, b, d);
  L('corrN', 'corrS'); L('corrS', 'stN'); L('stN', 'stC'); L('stN', 'stNW'); L('stN', 'stNE'); L('stNW', 'stW'); L('stNE', 'stE'); L('stC', 'stW'); L('stC', 'stE'); L('stC', 'stS'); L('stW', 'stSW'); L('stE', 'stSE'); L('stS', 'stSW'); L('stS', 'stSE');
  L('stW', 'mE'); L('mE', 'm1'); L('m1', 'm2'); L('m2', 'm3'); L('m3', 'm4'); L('m1', 'm5'); L('m5', 'm3'); L('m3', 'm6'); L('m4', 'm6');
  L('stE', 'sW', 'sec'); L('sW', 's1'); L('s1', 's2'); L('s1', 's3'); L('s2', 's3'); L('s3', 's5'); L('s3', 's4');
  L('s5', 'dc1'); L('dc1', 'dc2', 'deep'); L('dc2', 'cv1'); L('cv1', 'cv2'); L('cv1', 'cv3'); L('cv1', 'cv4'); L('cv3', 'cv7'); L('cv4', 'cv5'); L('cv7', 'cv5'); L('cv7', 'cv6'); L('cv2', 'cv6'); L('cv3', 'cv6');
  W.aiZones = {
    gaunt: (n) => !['corrN'].includes(n.id) && (n.id.startsWith('st') || n.id.startsWith('m') || n.id.startsWith('corr')),
    still: (n) => n.id.startsWith('cv') || n.id.startsWith('dc') || n.id.startsWith('s'),
  };
  W.safeZone = (p) => p.x > -10 && p.x < 10 && p.z > -12 && p.z < 10.5;

  dressFacility(W);
  if (!roam) W.forceDoorsOpen(true);
  W.finalize();
  return W;
}
