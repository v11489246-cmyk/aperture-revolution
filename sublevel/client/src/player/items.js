// Physical loot items (ores, bars, gems, junk, keycards) and the networked
// entity manager: ownership claims, throwing, stashing and synchronisation.
import * as THREE from 'three';
import { ITEMS } from '../../../shared/config.js';
import { lambert, glow } from './avatar.js';

const geoCache = {};
const G = (k, f) => geoCache[k] || (geoCache[k] = f());

export function makeItemMesh(kind) {
  const def = ITEMS[kind] || ITEMS.scrap;
  const g = new THREE.Group();
  const add = (geo, mat, p, r) => { const m = new THREE.Mesh(geo, mat); if (p) m.position.set(...p); if (r) m.rotation.set(...r); g.add(m); return m; };
  switch (kind) {
    case 'copper': case 'iron': case 'silver': case 'gold': {
      add(G('ore', () => new THREE.DodecahedronGeometry(0.075, 0)), lambert(0x4a423a));
      const fleck = kind === 'gold' ? lambert(def.color, { emissive: 0x403000 }) : kind === 'silver' ? lambert(def.color, { emissive: 0x202428 }) : lambert(def.color);
      for (let i = 0; i < 5; i++) add(G('fleck', () => new THREE.OctahedronGeometry(0.03, 0)), fleck, [Math.cos(i * 2.4) * 0.055, Math.sin(i * 1.7) * 0.05, Math.sin(i * 2.4) * 0.055], [i, i * 2, 0]);
      break;
    }
    case 'goldbar': add(G('bar', () => { const b = new THREE.CylinderGeometry(0.06, 0.08, 0.05, 4, 1); b.rotateY(Math.PI / 4); b.scale(1.8, 1, 0.9); return b; }), lambert(0xffc830, { emissive: 0x5a3c00 })); break;
    case 'diamond': add(G('dia', () => new THREE.OctahedronGeometry(0.07, 0)), new THREE.MeshLambertMaterial({ color: 0xd8f8ff, emissive: 0x3a7a90, transparent: true, opacity: 0.9 }), null, [0, 0, 0]).scale.set(1, 1.3, 1); break;
    case 'crystal': for (let i = 0; i < 3; i++) add(G('cry', () => new THREE.OctahedronGeometry(0.04, 0)), glow(0x56e0d0), [(i - 1) * 0.035, 0, 0], [0, 0, (i - 1) * 0.4]).scale.set(0.7, 2, 0.7); break;
    case 'scrap': add(G('scr1', () => new THREE.BoxGeometry(0.16, 0.02, 0.07)), lambert(0x7a7f84), null, [0.3, 0.4, 0]); add(G('scr2', () => new THREE.BoxGeometry(0.1, 0.02, 0.1)), lambert(0x8a4a1c), [0.02, 0.02, 0], [0, 0.8, 0.5]); break;
    case 'canister': add(G('can', () => new THREE.CylinderGeometry(0.05, 0.05, 0.16, 10)), lambert(0x9b3b2f)); add(G('cap', () => new THREE.CylinderGeometry(0.02, 0.02, 0.03, 8)), lambert(0x222222), [0, 0.095, 0]); break;
    case 'circuit': add(G('pcb', () => new THREE.BoxGeometry(0.14, 0.01, 0.1)), lambert(0x1f6a2c)); for (let i = 0; i < 4; i++) add(G('chip', () => new THREE.BoxGeometry(0.025, 0.012, 0.025)), lambert(0x111111), [-0.04 + i * 0.03, 0.01, 0.02]); add(G('led', () => new THREE.SphereGeometry(0.006, 4, 3)), glow(0xff3020), [0.05, 0.01, -0.03]); break;
    case 'battery': add(G('bat', () => new THREE.CylinderGeometry(0.04, 0.04, 0.14, 10)), lambert(0xd8c23a)); add(G('bat2', () => new THREE.CylinderGeometry(0.041, 0.041, 0.05, 10)), lambert(0x1a1a1a), [0, -0.045, 0]); add(G('batg', () => new THREE.BoxGeometry(0.02, 0.06, 0.005)), glow(0x60ff60), [0, 0.02, 0.041]); break;
    case 'idol': add(G('idol', () => new THREE.CylinderGeometry(0.03, 0.06, 0.16, 6)), lambert(0x5b2d6e, { emissive: 0x1a0420 })); add(G('idolh', () => new THREE.SphereGeometry(0.05, 8, 6)), lambert(0x5b2d6e, { emissive: 0x1a0420 }), [0, 0.11, 0]); add(G('idole', () => new THREE.SphereGeometry(0.012, 4, 3)), glow(0xff40ff), [0, 0.115, 0.045]); break;
    case 'key1': case 'key2': case 'key3':
      add(G('card', () => new THREE.BoxGeometry(0.085, 0.006, 0.055)), lambert(def.color, { emissive: new THREE.Color(def.color).multiplyScalar(0.25) }));
      add(G('stripe', () => new THREE.BoxGeometry(0.085, 0.007, 0.012)), lambert(0x111111), [0, 0, -0.015]);
      add(G('chipk', () => new THREE.BoxGeometry(0.016, 0.008, 0.014)), lambert(0xd8b040), [-0.025, 0, 0.01]);
      break;
    default: add(G('def', () => new THREE.BoxGeometry(0.1, 0.1, 0.1)), lambert(def.color));
  }
  // rarity shimmer for rare+
  if (def.rarity >= 3) { const s = new THREE.PointLight(def.color, 0.6, 1.2); g.add(s); }
  g.userData.kind = kind;
  return g;
}

export const PICK_COLORS = { pick0: [0x6a4a2a, 0x6d6258], pick1: [0x4a3a2a, 0xa8b0b8], pick2: [0x2a2a30, 0x6fa8c8], pick3: [0x1a1a1a, 0xffb020] };
export function makePickaxe(tier = 'pick0') {
  const [hc, mc] = PICK_COLORS[tier] || PICK_COLORS.pick0;
  const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.62, 7), lambert(hc)); handle.position.y = 0.2; g.add(handle);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.14, 7), lambert(0x1a1410)); grip.position.y = -0.04; g.add(grip);
  const head = new THREE.Group(); head.position.y = 0.5; g.add(head);
  const mat = tier === 'pick3' ? lambert(mc, { emissive: 0x402000 }) : lambert(mc);
  const blade = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.26, 5), mat); blade.rotation.z = -Math.PI / 2; blade.position.x = 0.13; head.add(blade);
  const back = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.16, 5), mat); back.rotation.z = Math.PI / 2; back.position.x = -0.08; head.add(back);
  const col = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.06), mat); head.add(col);
  g.userData.tip = new THREE.Vector3(0.25, 0.5, 0); // local tip position
  return g;
}

let counter = 0;
export class ItemManager {
  constructor(game) {
    this.game = game; this.items = new Map();
    this.group = new THREE.Group(); game.scene.add(this.group);
    this._n = new THREE.Vector3();
  }
  get net() { return this.game.net; }
  get networked() { return this.net.inRoom && this.net.room?.mode === 'roam'; }
  clear() { for (const it of this.items.values()) this.group.remove(it.mesh); this.items.clear(); }

  spawn(kind, pos, vel, o = {}) {
    const id = o.id || `${this.net.id || 0}-${++counter}-${Math.floor(Math.random() * 1e6)}`;
    if (this.items.has(id)) return this.items.get(id);
    const mesh = makeItemMesh(kind);
    mesh.position.copy(pos);
    this.group.add(mesh);
    const it = { id, kind, mesh, pos: mesh.position, vel: (vel || new THREE.Vector3()).clone(), spin: new THREE.Vector3(Math.random() * 4, Math.random() * 4, 0), owner: o.owner ?? null, held: null, stored: false, sleep: 0, target: null, hidden: false, glowT: 0 };
    this.items.set(id, it);
    if (!o.remote && this.networked) this.net.send({ t: 'entSpawn', id, kind, pos: pos.toArray().map(r3), vel: it.vel.toArray().map(r3), owned: it.owner != null });
    return it;
  }
  remove(id, reason, local = true) {
    const it = this.items.get(id); if (!it) return;
    this.group.remove(it.mesh); this.items.delete(id);
    if (local && this.networked && reason !== 'recycle') this.net.send({ t: 'entRemove', id, reason });
    return it;
  }
  nearest(p, radius, filter) {
    let best = null, bd = radius;
    for (const it of this.items.values()) {
      if (it.held || it.stored || it.hidden) continue;
      if (it.owner != null && it.owner !== this.net.id && this.networked) continue;
      if (filter && !filter(it)) continue;
      const d = it.pos.distanceTo(p); if (d < bd) { bd = d; best = it; }
    }
    return best;
  }
  // local player takes ownership
  claim(it) {
    it.owner = this.net.id ?? -1; it.target = null; it.sleep = 0;
    if (this.networked) this.net.send({ t: 'entClaim', id: it.id });
  }
  release(it, vel) {
    it.held = null; it.vel.copy(vel || new THREE.Vector3()); it.sleep = 0; it.stored = false; it.mesh.visible = true;
    if (this.networked) this.net.send({ t: 'entRelease', id: it.id, pos: it.pos.toArray().map(r3), vel: it.vel.toArray().map(r3) });
    it.owner = null;
  }
  syncHeld(it, hidden) {
    if (!this.networked) return;
    it.netT = (it.netT || 0) + 1;
    if (it.netT % 3) return; // ~24 Hz at 72 fps
    this.net.send({ t: 'entMove', id: it.id, pos: it.pos.toArray().map(r3), hidden: !!hidden });
  }

  // ---- network events
  onNet(m) {
    switch (m.t) {
      case 'entSpawn': { const it = this.spawn(m.kind, new THREE.Vector3(...m.pos), new THREE.Vector3(...(m.vel || [0, 0, 0])), { id: m.id, remote: true, owner: m.owner }); break; }
      case 'entOwner': { const it = this.items.get(m.id); if (it) { it.owner = m.owner; if (m.owner !== this.net.id && it.held) this.game.player.forceDrop(it); } break; }
      case 'entDeny': { const it = this.items.get(m.id); if (it && it.held) this.game.player.forceDrop(it); break; }
      case 'entMove': { const it = this.items.get(m.id); if (it) { it.target = new THREE.Vector3(...m.pos); it.hidden = !!m.hidden; it.mesh.visible = !m.hidden; } break; }
      case 'entRelease': { const it = this.items.get(m.id); if (it) { it.owner = null; it.target = null; it.hidden = false; it.mesh.visible = true; it.pos.set(...m.pos); it.vel.set(...(m.vel || [0, 0, 0])); it.sleep = 0; } break; }
      case 'entRemove': { const it = this.items.get(m.id); if (it) { if (it.held || it.stored) this.game.player.forget(it); this.remove(m.id, m.reason, false); if (m.reason === 'recycle') this.game.world?.onRecycledRemote?.(it); } break; }
    }
  }
  snapshot(ents) {
    this.clear();
    for (const e of ents) { const it = this.spawn(e.kind, new THREE.Vector3(...e.pos), null, { id: e.id, remote: true, owner: e.owner }); it.hidden = !!e.hidden; it.mesh.visible = !e.hidden; }
  }

  update(dt) {
    const phys = this.game.physics;
    for (const it of this.items.values()) {
      if (it.held || it.stored) continue;
      if (it.target) { it.pos.lerp(it.target, Math.min(1, dt * 15)); continue; }
      if (it.sleep > 1) continue;
      it.vel.y -= 9.8 * dt;
      const w = phys.waterAt(it.pos.x, it.pos.z);
      if (w && it.pos.y < w.y) { it.vel.multiplyScalar(Math.exp(-4 * dt)); it.vel.y += 8.5 * dt; }
      it.pos.addScaledVector(it.vel, dt);
      const col = phys.resolveSphere(it.pos, 0.07, this._n, (c) => c.tag !== 'trigger' && c.tag !== 'water');
      if (col) {
        const vn = it.vel.dot(this._n);
        if (vn < 0) { it.vel.addScaledVector(this._n, -vn * 1.35); if (-vn > 1.5) this.game.sfx('impact_metal', it.pos, Math.min(0.5, -vn * 0.08), 1.6); }
        if (this._n.y > 0.6) { it.vel.x *= 0.9; it.vel.z *= 0.9; }
        it.mesh.rotation.x += it.spin.x * dt * 0.3;
      } else { it.mesh.rotation.x += it.spin.x * dt; it.mesh.rotation.y += it.spin.y * dt; }
      if (it.vel.lengthSq() < 0.02 && col) it.sleep += dt; else it.sleep = 0;
      if (it.pos.y < -60) { it.pos.set(0, 2, 0); it.vel.set(0, 0, 0); }
    }
  }
}
const r3 = (v) => Math.round(v * 1000) / 1000;
