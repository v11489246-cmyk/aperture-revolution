// Physical loot items (ores, bars, gems, junk, keycards) and the networked
// entity manager: ownership claims, throwing, stashing and synchronisation.
import * as THREE from 'three';
import { ITEMS } from '../../../shared/config.js';
import { lambert, glow } from './avatar.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const geoCache = {};
const G = (k, f) => geoCache[k] || (geoCache[k] = f());

const matCache = {};
const M = (k, f) => matCache[k] || (matCache[k] = f());
// printed keycard face: level colour band, chip, photo box, barcode, grime
const cardTex = {};
function keycardTexture(level, color) {
  if (cardTex[level]) return cardTex[level];
  const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d');
  const col = '#' + new THREE.Color(color).getHexString();
  g.fillStyle = '#e8e4d8'; g.fillRect(0, 0, 256, 160);
  g.fillStyle = col; g.fillRect(0, 0, 256, 44);
  g.fillStyle = '#111'; g.font = '900 30px Impact, sans-serif'; g.fillText('SUBLEVEL', 10, 34);
  g.fillStyle = '#fff'; g.font = '900 30px Impact, sans-serif'; g.fillText('L' + level, 200, 34);
  g.fillStyle = '#c8a840'; g.fillRect(16, 62, 44, 34); g.strokeStyle = '#7a6020'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(16, 70 + i * 9); g.lineTo(60, 70 + i * 9); g.stroke(); }
  g.fillStyle = '#9a9a90'; g.fillRect(180, 56, 62, 70); g.fillStyle = '#6a6a60'; g.beginPath(); g.arc(211, 80, 13, 0, 7); g.fill(); g.fillRect(193, 96, 36, 30);
  g.fillStyle = '#222'; g.font = '14px monospace'; g.fillText('ACCESS LEVEL ' + level, 74, 72); g.fillText('ID ' + (40210 + level * 777), 74, 92);
  for (let x = 16; x < 240; x += 3) { if (Math.random() < 0.6) g.fillRect(x, 132, Math.random() < 0.3 ? 2 : 1, 18); }
  g.fillStyle = 'rgba(80,60,30,0.25)'; for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(Math.random() * 256, Math.random() * 160, Math.random() * 20, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (cardTex[level] = t);
}
// brilliant-cut gem: crown + pavilion, flat-shaded facets
function gemGeo() {
  const crown = new THREE.CylinderGeometry(0.045, 0.07, 0.03, 10, 1); crown.translate(0, 0.015, 0);
  const pav = new THREE.ConeGeometry(0.07, 0.085, 10, 1); pav.rotateX(Math.PI); pav.translate(0, -0.0425, 0);
  const g = mergeGeometries([crown.toNonIndexed(), pav.toNonIndexed()]); g.computeVertexNormals(); return g;
}
// trapezoid ingot with bevelled edges
function ingotGeo() {
  const sh = new THREE.Shape(); sh.moveTo(-0.095, 0); sh.lineTo(0.095, 0); sh.lineTo(0.08, 0.045); sh.lineTo(-0.08, 0.045); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 }); g.translate(0, -0.022, -0.035); return g;
}

export function makeItemMesh(kind) {
  const def = ITEMS[kind] || ITEMS.scrap;
  const g = new THREE.Group();
  const add = (geo, mat, p, r) => { const m = new THREE.Mesh(geo, mat); if (p) m.position.set(...p); if (r) m.rotation.set(...r); g.add(m); return m; };
  const rock = M('rock', () => lambert(0x8a7a6a, { tex: 'rock' }));
  switch (kind) {
    case 'copper': case 'iron': case 'silver': case 'gold': {
      add(G('ore', () => new THREE.DodecahedronGeometry(0.075, 1)), rock).scale.set(1, 0.8, 1.1);
      const fleck = M('fleck' + kind, () => lambert(def.color, { roughness: kind === 'iron' ? 0.5 : 0.3, metalness: 0.55, fill: 0.18 }));
      for (let i = 0; i < 6; i++) add(G('fleck', () => new THREE.OctahedronGeometry(0.03, 0)), fleck, [Math.cos(i * 2.4) * 0.06, Math.sin(i * 1.7) * 0.05, Math.sin(i * 2.4) * 0.06], [i, i * 2, 0]).scale.set(1, 0.6, 1.3);
      break;
    }
    case 'goldbar': {
      add(G('ingot', ingotGeo), M('gold', () => lambert(0xffc23a, { roughness: 0.25, metalness: 0.6, emissive: 0x4a2c00 })));
      add(G('stamp', () => new THREE.PlaneGeometry(0.07, 0.03)), M('stampM', () => lambert(0xb08010, { roughness: 0.5, metalness: 0.6, emissive: 0x2a1a00 })), [0, 0.0235, 0], [-Math.PI / 2, 0, 0]);
      break;
    }
    case 'diamond': {
      add(G('gem', gemGeo), M('dia', () => new THREE.MeshStandardMaterial({ color: 0xe8fbff, emissive: 0x1a4a60, roughness: 0.02, metalness: 0.35, envMapIntensity: 4, flatShading: true, transparent: true, opacity: 0.88 })));
      break;
    }
    case 'crystal': for (let i = 0; i < 3; i++) add(G('cry', () => new THREE.CylinderGeometry(0.0, 0.03, 0.12, 6)), M('cryM', () => new THREE.MeshStandardMaterial({ color: 0x56e0d0, emissive: 0x1a8a80, roughness: 0.1, metalness: 0.2, flatShading: true })), [(i - 1) * 0.03, 0, 0], [0, 0, (i - 1) * 0.45]).scale.set(1, 1 + (i % 2) * 0.4, 1); break;
    case 'scrap': add(G('scr1', () => new THREE.BoxGeometry(0.16, 0.02, 0.07)), M('scrapA', () => lambert(0xb0b4b8, { tex: 'metal' })), null, [0.3, 0.4, 0]); add(G('scr2', () => new THREE.BoxGeometry(0.1, 0.02, 0.1)), M('scrapB', () => lambert(0xb06a3a, { tex: 'paint' })), [0.02, 0.02, 0], [0, 0.8, 0.5]); add(G('scr3', () => new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6)), M('bolt', () => lambert(0x9a9a90, { roughness: 0.3, metalness: 1 })), [-0.04, 0.03, 0.02], [0, 0, 1.2]); break;
    case 'canister': add(G('can', () => new THREE.CylinderGeometry(0.05, 0.05, 0.16, 16)), M('canM', () => lambert(0xc84a3a, { tex: 'paint' }))); add(G('cap', () => new THREE.CylinderGeometry(0.02, 0.02, 0.03, 10)), M('capM', () => lambert(0x333333, { roughness: 0.3, metalness: 1 })), [0, 0.095, 0]); for (const y of [-0.06, 0.06]) add(G('canRim', () => new THREE.TorusGeometry(0.05, 0.004, 4, 16)), M('capM', () => lambert(0x333333, { roughness: 0.3, metalness: 1 })), [0, y, 0], [Math.PI / 2, 0, 0]); break;
    case 'circuit': add(G('pcb', () => new THREE.BoxGeometry(0.14, 0.01, 0.1)), M('pcbM', () => lambert(0x2a8a3c, { roughness: 0.4 }))); for (let i = 0; i < 4; i++) add(G('chip', () => new THREE.BoxGeometry(0.025, 0.012, 0.025)), M('chipM', () => lambert(0x111111, { roughness: 0.3 })), [-0.04 + i * 0.03, 0.01, 0.02]); for (let i = 0; i < 6; i++) add(G('trace', () => new THREE.BoxGeometry(0.1, 0.0015, 0.002)), M('traceM', () => lambert(0xc8a040, { roughness: 0.3, metalness: 1 })), [0, 0.0058, -0.04 + i * 0.012]); add(G('led', () => new THREE.SphereGeometry(0.006, 4, 3)), glow(0xff3020), [0.05, 0.01, -0.03]); break;
    case 'battery': add(G('bat', () => new THREE.CylinderGeometry(0.04, 0.04, 0.14, 14)), M('batM', () => lambert(0xe8d23a, { roughness: 0.35 }))); add(G('bat2', () => new THREE.CylinderGeometry(0.041, 0.041, 0.05, 14)), M('bat2M', () => lambert(0x1a1a1a, { roughness: 0.35 })), [0, -0.045, 0]); add(G('batT', () => new THREE.CylinderGeometry(0.012, 0.012, 0.012, 8)), M('bolt', () => lambert(0x9a9a90, { roughness: 0.3, metalness: 1 })), [0, 0.076, 0]); add(G('batg', () => new THREE.BoxGeometry(0.02, 0.06, 0.005)), glow(0x60ff60), [0, 0.02, 0.041]); break;
    case 'idol': { const im = M('idolM', () => lambert(0x7a4a8e, { tex: 'plaster', emissive: 0x1a0420, roughness: 0.3 })); add(G('idol', () => new THREE.CylinderGeometry(0.03, 0.06, 0.16, 8)), im); add(G('idolh', () => new THREE.SphereGeometry(0.05, 12, 10)), im, [0, 0.11, 0]); for (let i = 0; i < 6; i++) add(G('idolSp', () => new THREE.ConeGeometry(0.008, 0.05, 4)), im, [Math.cos(i) * 0.04, 0.15, Math.sin(i) * 0.04], [Math.sin(i) * 0.6, 0, -Math.cos(i) * 0.6]); add(G('idole', () => new THREE.SphereGeometry(0.012, 6, 4)), glow(0xff40ff), [0, 0.115, 0.045]); break; }
    case 'key1': case 'key2': case 'key3': {
      const lvl = +kind.slice(3);
      const face = M('card' + lvl, () => new THREE.MeshStandardMaterial({ map: keycardTexture(lvl, def.color), roughness: 0.35, metalness: 0, emissive: new THREE.Color(def.color).multiplyScalar(0.12) }));
      const edge = M('cardEdge' + lvl, () => lambert(def.color, { roughness: 0.4 }));
      add(G('card', () => new THREE.BoxGeometry(0.085, 0.004, 0.055)), edge);
      add(G('cardFace', () => new THREE.PlaneGeometry(0.085, 0.055)), face, [0, 0.0022, 0], [-Math.PI / 2, 0, 0]);
      add(G('lanyard', () => new THREE.TorusGeometry(0.006, 0.0015, 4, 8)), M('bolt', () => lambert(0x9a9a90, { roughness: 0.3, metalness: 1 })), [-0.036, 0, -0.02], [Math.PI / 2, 0, 0]);
      break;
    }
    default: add(G('def', () => new THREE.BoxGeometry(0.1, 0.1, 0.1)), lambert(def.color));
  }
  // rare loot gets a soft additive halo instead of a real light (no extra light cost / shader recompiles)
  if (def.rarity >= 3) { const h = new THREE.Sprite(M('halo' + kind, () => new THREE.SpriteMaterial({ map: haloTex(), color: def.color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55 }))); h.scale.setScalar(0.45); g.add(h); }
  g.userData.kind = kind;
  return g;
}
let _halo = null;
function haloTex() {
  if (_halo) return _halo;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.25)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return (_halo = new THREE.CanvasTexture(c));
}

export const PICK_COLORS = { pick0: [0x6a4a2a, 0x6d6258], pick1: [0x4a3a2a, 0xa8b0b8], pick2: [0x2a2a30, 0x6fa8c8], pick3: [0x1a1a1a, 0xffb020] };
export function makePickaxe(tier = 'pick0') {
  const [hc, mc] = PICK_COLORS[tier] || PICK_COLORS.pick0;
  const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.62, 10), lambert(new THREE.Color(hc).multiplyScalar(1.8).getHex(), { tex: 'wood' })); handle.position.y = 0.2; g.add(handle);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.14, 10), lambert(0x2a2018, { tex: 'cloth' })); grip.position.y = -0.04; g.add(grip);
  for (const y of [0.03, -0.1]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.004, 4, 12), lambert(0x6a5030, { tex: 'skin' })); w.rotation.x = Math.PI / 2; w.position.y = y; g.add(w); }
  const head = new THREE.Group(); head.position.y = 0.5; g.add(head);
  const mat = tier === 'pick3' ? lambert(mc, { emissive: 0x402000, roughness: 0.3, metalness: 1 }) : lambert(mc, { tex: 'metal', roughness: 0.8, metalness: 1 });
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
