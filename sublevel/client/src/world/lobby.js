// MAIN LOBBY: the locker-room hub outside of any match. Terminals for Play,
// Shop, Level Shop, Quests/Stats, Settings and the Mod Menu shrine. This is the
// ONLY place the Mod Menu can be used.
import * as THREE from 'three';
import { World } from './world.js';
import { dressLobby } from './dressing.js';
import { Deposit, terminal } from './components.js';
import { Avatar, glow } from '../player/avatar.js';
import { LobbyComputer } from '../ui/computer.js';

export function buildLobby(game) {
  const W = new World(game, 'lobby');
  const B = W.builder;
  W.fog = { color: 0x050505, near: 6, far: 40 };
  B.ambient.setRGB(0.09, 0.085, 0.08);
  B.room({ id: 'lobby', name: 'LOBBY', x0: -9, x1: 9, z0: -9, z1: 12, h: 6, wall: 'lobbyWall', floor: 'floor:41', lightColor: 0xffe2b8, lightIntensity: 1.5, brokenChance: 0, lightSpacing: 6 });
  B.sign(['SUBLEVEL'], [0, 4.6, -8.68], '+z', 5, 1.2, { bg: '#151515', fg: '#d9a614', border: '#d9a614' });
  // elevator doors (decor)
  B.box([-1.5, 0, -8.75], [1.5, 3.2, -8.6], 'metal:41:0x9a9a90'); B.box([-0.03, 0, -8.6], [0.03, 3.2, -8.55], 'plain:0x111111', { collide: false });
  W.panels = {
    play: terminal(W, -4.2, -7.9, '+z', 1.5, 1.05, 'PLAY'),
    shop: terminal(W, 4.2, -7.9, '+z', 1.5, 1.05, 'LOCKER / SHOP'),
    level: terminal(W, 7.9, -3, '-x', 1.5, 1.05, 'LEVEL SHOP'),
    quests: terminal(W, 7.9, 2.5, '-x', 1.5, 1.05, 'QUESTS & STATS'),
    settings: terminal(W, -7.9, -3, '+x', 1.5, 1.05, 'SETTINGS'),
    mod: terminal(W, -7.9, 2.5, '+x', 1.5, 1.05, 'MOD MENU'),
  };
  // lobby computer: room codes, name, free fur colours
  W.computer = new LobbyComputer(game, W, 3.2, -2.6, '+z');
  B.light([3.2, 3.2, -2.2], 0xd8ffe0, 3.5, 0.8);
  // mod menu shrine emblem
  const emblem = new THREE.Group(); emblem.position.set(-8.4, 4.1, 2.5); W.group.add(emblem);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 8, 32), glow(0x444444)); ring.rotation.y = Math.PI / 2; emblem.add(ring);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), glow(0x444444)); emblem.add(gem);
  W.emblem = { group: emblem, ring, gem };
  W.updaters.push((dt, t) => { gem.rotation.y = t; const on = game.account?.modUnlocked; const c = on ? new THREE.Color().setHSL(0.78 + Math.sin(t) * 0.05, 0.9, 0.6) : new THREE.Color(0x3a3a3a); ring.material.color.copy(c); gem.material.color.copy(c); });
  // avatar preview pedestal
  B.box([-0.8, 0, -5.8], [0.8, 0.5, -4.2], 'metal:42:0x707070');
  W.preview = new Avatar(W.group, { form: 'ape', look: {}, showName: false });
  W.updaters.push((dt, t) => {
    const look = game.lookFromAccount();
    W.preview.setForm(game.lobbyForm || 'ape', look, '');
    const a = t * 0.6, hp = new THREE.Vector3(0, 1.65, -5);
    W.preview.update(dt, { head: hp, headQuat: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a), hands: [new THREE.Vector3(-0.4, 0.75, -5).applyAxisAngle(new THREE.Vector3(0, 1, 0), 0).add(new THREE.Vector3(Math.sin(a) * 0, 0, 0)), new THREE.Vector3(0.4, 0.75, -5)], speed: 0, voice: 0 });
  });
  B.light([0, 4, -5], 0xfff0d0, 5, 1.2);
  // climbing gym (practice arm movement)
  B.sign(['CLIMB GYM'], [0, 4.5, 11.68], '-z', 2.4, 0.7);
  for (const [x, z, s, h] of [[-6, 6, 2, 1], [-3.5, 7, 1.5, 2], [-1, 8, 1.5, 3], [2, 9, 2, 3.8], [5, 7, 1.6, 1.6]]) B.box([x, 0, z], [x + s, h, z + s], 'crate', { texScale: s });
  B.box([5.5, 3.5, 9.5], [9, 3.7, 12], 'grate', { texScale: 1 });
  B.bar([-8, 2.4, 4], [-4, 2.4, 4]); B.bar([-8, 2.6, 2.5], [-8, 2.6, 0.5]);
  B.pipe([-9, 4.6, 6], [9, 4.6, 6], 0.1); B.pipe([-9, 4.6, 9], [9, 4.6, 9], 0.1);
  for (let y = 0.6; y < 3.6; y += 0.5) B.bar([8.7, y, 8], [8.7, y, 9]);
  // practice deposit (local only)
  W.deposits.push(new Deposit(W, { id: 'practice', type: 'copper', x: 6.5, y: 0.35, z: 3, size: 0.6 }));
  B.sign(['MINING', 'PRACTICE'], [6.5, 2.2, 1.6], '+z', 1, 0.5);
  W.spawn.set(0, 0, 0); W.spawnYaw = 0;
  W.spawns.survivor = [W.spawn.clone()];
  B.emitters.push({ pos: new THREE.Vector3(0, 5, 0), sound: 'hum', vol: 0.12, rate: 1.2 });
  dressLobby(W);
  W.finalize();
  return W;
}
