// Set dressing for THE FACILITY (see facility.js for the room layout).
// Everything here is decoration: it never blocks a required route.
import * as THREE from 'three';
import { Dresser } from './dressing.js';

export function dressFacility(W) {
  const D = new Dresser(W, 1337), B = W.builder;

  // ---------------------------------------------------------- HUB
  for (const x of [-9.8, 9.8]) for (const z of [-6, 0, 6]) if (!(x > 0 && z === 0)) D.column(x + (x > 0 ? -0.1 : 0.1), z, 7);
  D.cableTray([-4, -9], [-4, 9.5], 6.4); D.cableTray([4, -9], [4, 9.5], 6.6);
  D.vent(-5, 5.2, -9.68, '+z', 0.9); D.vent(9.68, 5.5, -5, '-x', 0.8);
  D.machine(5.4, 9.2, 2.2, 0.9, 1.9, 0, { face: '-z', ceiling: 7, lamp: 0x40ff60 });
  D.barrel(-5.8, 8.7, 0, { tipped: false }); D.barrel(-5.0, 9.2, 0, { tipped: false }); D.barrel(-4.4, 8.4, 0, { tipped: true });
  D.table(5.5, -5.5, 0, { w: 1.8, d: 0.9 }); D.chair(4.8, -4.7, 0, Math.PI); D.chair(6.6, -6.4, 0, 0, true);
  D.cylinders(-6.8, -9.6, 3);
  D.debris(-7, -8, 9, 9, 0, 40, ['paper', 'can', 'nut', 'chunk']);
  D.puddle(-2.5, 3.5, 1.1); D.puddle(1.5, 7.8, 0.6);
  D.stencil('A-01', [-9.68, 2.4, 8.4], '+x', 1.2, 0.45); D.stencil('SAFE ZONE', [0, 2.2, 9.68], '-z', 2.4, 0.6, '#5fd36b');
  D.stencil('LEVEL -4', [9.68, 3.2, 7], '-x', 1.6, 0.5);

  // ---------------------------------------------------------- SERVICE CORRIDOR
  D.debris(-1.9, 10.5, -1.2, 25.5, 0, 18, ['chunk', 'paper', 'rock', 'can']); D.debris(1.2, 10.5, 1.9, 25.5, 0, 14, ['chunk', 'nut', 'paper']);
  D.puddle(0.5, 21, 0.7); D.puddle(-0.6, 13.5, 0.5);
  D.fallenLight(-0.9, 15.2, 4);
  D.stain(0.2, 16, 4.5, 0, 0x2a0806, Math.PI / 2); // something was dragged towards storage
  D.vent(-1.98, 3.0, 19, '+x', 0.6);
  for (let z = 12; z < 26; z += 4) D.stencil(String(z).padStart(3, '0'), [1.98, 0.6, z], '-x', 0.5, 0.25, '#b0aa98');

  // ---------------------------------------------------------- STORAGE B-1
  D.pallet(-10.6, 28.2, 0, 'sacks'); D.pallet(10.6, 29, 0, 'ore'); D.pallet(-1.2, 44.6, 0, 'sacks');
  D.crateStack(10.6, 40.6, 0, 3); D.crateStack(-10.5, 40.8, 0, 2); D.crateStack(6.4, 44.9, 0, 2);
  D.cylinders(-11.6, 44.9 - 1.6, 3);
  D.cableTray([-3, 26.5], [-3, 45.5], 6.8); D.cableTray([3, 26.5], [3, 45.5], 6.8);
  D.vent(11.68, 5.6, 30, '-x', 1.0); D.vent(-11.68, 5.6, 42, '+x', 1.0);
  D.debris(-11.5, 26.5, 11.5, 45.5, 0, 90, ['paper', 'chunk', 'can', 'nut', 'stick', 'rock']);
  D.puddle(-5, 42, 1.3); D.puddle(2.5, 33, 0.8);
  D.fallenLight(1.2, 38.5, 8);
  for (const [x, n] of [[-8, 'R1'], [-4, 'R2'], [4, 'R3'], [8, 'R4']]) D.stencil(n, [x, 0.5, 28.95], '-z', 0.5, 0.25);

  // ---------------------------------------------------------- MINE SHAFT 2
  D.debris(-39.5, 28.5, -14.5, 43.5, 0, 120, ['rock', 'rock', 'rock', 'stick', 'nut']);
  D.pallet(-21.5, 42.8, 0, 'ore'); D.pallet(-30.5, 29.3, 0, 'ore');
  D.campsite(-26.2, 39.6, 0);
  D.puddle(-25, 33, 1.0); D.puddle(-35, 40, 0.9); D.puddle(-17, 37.5, 0.6);
  D.barrel(-15.2, 42.8, 0, { mat: 'paint:4' }); D.barrel(-15.4, 29.2, 0, { tipped: true });
  // old lamps strung along the timber supports
  D.bulbString([-38, 5.6, 29.2], [-15, 5.6, 29.2], 7); D.bulbString([-38, 5.6, 42.8], [-15, 5.6, 42.8], 7);
  D.stencil('SHAFT 2', [-14.02, 2.8, 38.6], '-x', 1, 0.35);

  // ---------------------------------------------------------- SECURITY C-1
  for (const [x, z] of [[17, 31], [21, 31], [17, 40], [26, 31]]) D.chair(x + 1.2, z + 1.5, 0, Math.PI, D.r() < 0.3);
  D.chair(19.5, 36, 0, 0.7, true);
  D.lockers(14.4, 38.9, 6, '+x');
  D.machine(16.3, 42.4, 2.0, 0.8, 2.1, 0, { face: '-z', ceiling: 4.5, lamp: 0xff3020, mat: 'paint:5' });
  D.debris(14.5, 29.5, 29.5, 42.5, 0, 70, ['paper', 'paper', 'paper', 'can', 'glass']);
  D.fallenLight(20.5, 37, 4.5);
  D.stain(27.5, 36.5, 2.0, 0, 0x2a0806, 0.6);
  D.vent(29.98, 3.6, 39, '-x', 0.6);

  // ---------------------------------------------------------- DEEP CORRIDOR
  D.debris(20.2, 43.5, 23.8, 57.5, 0, 26, ['chunk', 'rock', 'paper']);
  D.stain(21.2, 52, 5, 0, 0x2a0806, Math.PI / 2);
  D.puddle(22.6, 56, 0.8);
  D.barricade(20.05, 46, 2.5, 3, 'z');
  D.stencil('DO NOT ENTER', [20.02, 2.5, 55], '+x', 1.6, 0.5, '#d8333a');

  // ---------------------------------------------------------- CAVERN
  D.debris(10.5, 58.5, 37.5, 81.5, 0, 160, ['rock', 'rock', 'rock', 'chunk']);
  for (const [x, z, r] of [[22, 70, 1.6], [30, 77, 1.3], [14, 72, 1.0], [26, 61, 0.9]]) D.puddle(x, z, r);
  D.campsite(12.6, 59.6, 0);
  D.pallet(35.5, 61.5, 0, 'ore');
  D.bulbString([21, 3.8, 58.5], [26, 8, 70], 5, 0xffa050); D.bulbString([26, 8, 70], [31, 6, 80], 4, 0xffa050);
  D.bulbString([-14, 3.2, 35.2], [-12, 3.2, 35.2], 1);

  // ---------------------------------------------------------- HIDDEN LAB
  D.table(42.2, 66, 8, { w: 1.6, d: 0.8 }); D.table(42.2, 72.4, 8, { w: 1.6, d: 0.8 }); D.chair(43, 67, 8, Math.PI, true);
  D.debris(40.5, 64.5, 48, 73.5, 8, 40, ['paper', 'glass', 'glass', 'can']);
  D.stain(46.5, 70.5, 2, 8, 0x1a2a08, 1.1);
  // specimen tank: glass cylinder with murky glowing liquid
  const tank = new THREE.Group();
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.6, 20), new THREE.MeshBasicMaterial({ color: 0x1a4a2a, transparent: true, opacity: 0.75 }));
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 1.9, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0x9adada, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.22, envMapIntensity: 2 }));
  liquid.position.y = 0.9; glass.position.y = 1.0; tank.add(liquid, glass);
  const shape = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.6, 4, 8), new THREE.MeshBasicMaterial({ color: 0x0a1408 })); shape.position.y = 0.95; tank.add(shape);
  tank.position.set(47.5, 8, 72.6); W.group.add(tank);
  B.box([47, 8, 72.1], [48, 8.12, 73.1], 'steel:0x3a3a3a'); B.box([47, 9.9, 72.1], [48, 10.05, 73.1], 'steel:0x3a3a3a', { collide: false });
  W.physics.addStatic(new THREE.Vector3(47, 8, 72.1), new THREE.Vector3(48, 10, 73.1), { surface: 'metal' });
  W.updaters.push((dt, t) => { shape.position.y = 0.95 + Math.sin(t * 0.7) * 0.05; shape.rotation.y = Math.sin(t * 0.3) * 0.4; });
  B.dynLights.push({ pos: new THREE.Vector3(47.5, 9, 72), color: new THREE.Color(0x40ff70), intensity: 1.4, range: 4, flicker: 'pulse', mesh: null, seed: 3 });

  // ---------------------------------------------------------- PUMP HALL
  D.steam(-9.4, 3.2, 51, [1, 0.3, 0]); D.steam(9.4, 4.2, 62.5, [-1, 0.4, 0.2]);
  D.vent(-10.98, 6, 60, '+x', 1.2); D.vent(10.98, 6, 54, '-x', 1.2);
  D.stencil('C-2', [0, 6.5, 48.02], '+z', 1.4, 0.6); D.stencil('MAX WATER LEVEL', [-10.98, 1.1, 66], '+x', 2, 0.35, '#d8333a');
  for (let k = 0; k < 4; k++) B.box([-10.98, 0.95 + k * 0.001, 48 + k * 6], [-10.95, 1.0, 54 + k * 6], 'hazard', { collide: false });
  D.debris(-4.4, 63.1, 4.4, 65.9, 0.5, 18, ['nut', 'can', 'paper']);
  // floating junk that bobs on the flood water
  const floaters = [];
  for (const [x, z, kind] of [[-6, 52, 'barrel'], [6.5, 58, 'plank'], [-7, 68, 'plank'], [7, 70, 'barrel'], [-3, 60.5, 'plank']]) {
    const m = kind === 'barrel'
      ? new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.88, 14), W.builder.bucket('paint:3').mat)
      : new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 0.16), W.builder.bucket('crate').mat);
    if (kind === 'barrel') m.rotation.z = Math.PI / 2;
    m.position.set(x, 0, z); m.userData.ph = Math.random() * 6; W.group.add(m); floaters.push(m);
  }
  W.updaters.push((dt, t) => { for (const m of floaters) { m.position.y = 0.04 + Math.sin(t * 1.1 + m.userData.ph) * 0.04; m.rotation.y += dt * 0.05; m.rotation.x = Math.sin(t * 0.8 + m.userData.ph) * 0.06; } });

  // ---------------------------------------------------------- VAULT
  D.debris(-5.5, 74.5, 5.5, 85.5, 0.5, 20, ['paper', 'nut', 'chunk']);
  D.crateStack(-5.2, 85.2, 0.5, 2); D.crateStack(5.2, 75.2, 0.5, 2);
  D.stencil('AUTHORISED PERSONNEL ONLY', [0, 3.6, 85.98], '-z', 3.4, 0.4, '#d8333a');
  for (const x of [-5.9, 5.9]) for (const z of [77, 81, 85]) D.column(x + (x > 0 ? -0.1 : 0.1), z, 4.5, 0.5, 'steel:0x6a5a30');
}
