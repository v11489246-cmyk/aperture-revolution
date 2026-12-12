// Living damage: the abandoned facility drips, sparks, creaks and (in the lockdown) sounds alarms.
//  - Drips: drops fall from the ceiling onto puddles (every 'puddle' decor and library leak) and, in
//    damp areas, at random spots around you; each lands with a ripple ring and a quiet plip.
//  - Sparks: damaged wiring and electrical cabinets crackle and throw sparks now and then.
//  - Creaks: old structures groan somewhere nearby every so often.
//  - Alarms: a two-tone alarm repeats in lockdown areas.
// All sounds are positional (sfxAt). Everything is pooled and budgeted by the quality preset.
import * as THREE from 'three';
import { sfxAt } from './audio.js';

const DAMP = new Set(['old', 'ruins', 'deep', 'flooded', 'sunken', 'overgrown', 'shaft', 'cold', 'salt', 'pump', 'vaults', 'generator', 'network']);
const CREAKY = new Set(['ruins', 'deep', 'shaft', 'sunken', 'flooded', 'salt', 'pump', 'foundry', 'generator', 'old']);
const ALARM = new Set(['finale']);
const G = 9.8;

export class DamageFX {
  constructor(game, world, themeName, q) {
    this.game = game; this.world = world; this.theme = themeName;
    const low = !q || q.maxLights <= 2;
    this.maxDrops = low ? 10 : 24; this.randomEvery = DAMP.has(themeName) ? (low ? 1.4 : 0.8) : 0;
    this.drips = (world.dripSources || []).map(p => ({ p: new THREE.Vector3(...p), t: Math.random() * 3, top: null }));
    this.sparks = (world.sparkSources || []).map(p => ({ p: new THREE.Vector3(...p), t: 1 + Math.random() * 5 }));
    this.creakT = 8 + Math.random() * 10; this.alarmT = 3; this.randT = 1;
    const dropGeo = new THREE.SphereGeometry(0.025, 6, 4); dropGeo.scale(1, 2.6, 1);
    const dropMat = new THREE.MeshBasicMaterial({ color: 0xbfd8e6, transparent: true, opacity: 0.75, depthWrite: false });
    this.drops = []; this.rings = [];
    for (let i = 0; i < this.maxDrops; i++) {
      const m = new THREE.Mesh(dropGeo, dropMat); m.visible = false; world.scene.add(m);
      this.drops.push({ m, vel: 0, floor: 0, live: false });
    }
    const ringGeo = new THREE.RingGeometry(0.85, 1, 24); ringGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < this.maxDrops; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xd6e8f2, transparent: true, opacity: 0, depthWrite: false });
      const m = new THREE.Mesh(ringGeo, mat); m.visible = false; m.renderOrder = 3; world.scene.add(m);
      this.rings.push({ m, t: 1, live: false });
    }
    this.counts = { drops: 0, ripples: 0, sparks: 0, creaks: 0, alarms: 0 };
  }
  // ceiling above / floor below a point (static geometry only); null if open sky above
  probe(p) {
    const R = this.game.R, ph = this.world.physics, f = (col) => this.world.getMeta(col)?.kind === 'static';
    const up = ph.castRay(new R.Ray({ x: p.x, y: p.y + 0.2, z: p.z }, { x: 0, y: 1, z: 0 }), 30, true, R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, undefined, undefined, f);
    const dn = ph.castRay(new R.Ray({ x: p.x, y: p.y + 0.2, z: p.z }, { x: 0, y: -1, z: 0 }), 30, true, R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, undefined, undefined, f);
    if (!up || !dn) return null;
    return { top: p.y + 0.2 + up.timeOfImpact - 0.05, floor: p.y + 0.2 - dn.timeOfImpact };
  }
  drop(x, z, top, floor) {
    const d = this.drops.find(d => !d.live); if (!d) return;
    d.live = true; d.vel = 0; d.floor = floor; d.m.visible = true; d.m.position.set(x, top, z);
    this.counts.drops++;
  }
  ripple(x, y, z, size = 0.35) {
    const r = this.rings.find(r => !r.live); if (!r) return;
    r.live = true; r.t = 0; r.size = size; r.m.visible = true; r.m.position.set(x, y + 0.012, z);
    this.counts.ripples++;
  }
  tick(dt) {
    const cam = this.game.camera.position;
    // drips over puddles and leaks
    for (const s of this.drips) {
      if ((s.t -= dt) > 0) continue;
      s.t = 1.2 + Math.random() * 2.8;
      if (s.p.distanceTo(cam) > 26) continue;
      if (s.top === null) { const h = this.probe(s.p); s.top = h ? h.top : false; s.floor = h ? h.floor : s.p.y; }
      if (s.top) this.drop(s.p.x + (Math.random() - 0.5) * 0.6, s.p.z + (Math.random() - 0.5) * 0.6, s.top, s.floor);
    }
    // damp areas: the odd drip anywhere around you
    if (this.randomEvery && (this.randT -= dt) <= 0) {
      this.randT = this.randomEvery * (0.5 + Math.random());
      for (let k = 0; k < 3; k++) {          // a few tries: many spots near you are inside a wall or under open sky
        const a = Math.random() * Math.PI * 2, r = 1.5 + Math.random() * 7;
        const p = new THREE.Vector3(cam.x + Math.cos(a) * r, cam.y, cam.z + Math.sin(a) * r);
        const h = this.probe(p);
        if (h && h.top - h.floor > 2.2 && h.top - h.floor < 28) { this.drop(p.x, p.z, h.top, h.floor); break; }
      }
    }
    for (const d of this.drops) {
      if (!d.live) continue;
      d.vel += G * dt; d.m.position.y -= d.vel * dt;
      if (d.m.position.y <= d.floor + 0.02) {
        d.live = false; d.m.visible = false;
        this.ripple(d.m.position.x, d.floor, d.m.position.z);
        if (d.m.position.distanceTo(cam) < 14) sfxAt.drip(d.m.position.toArray());
      }
    }
    for (const r of this.rings) {
      if (!r.live) continue;
      r.t += dt; const u = r.t / 0.9;
      r.m.scale.setScalar(0.05 + u * r.size); r.m.material.opacity = 0.55 * (1 - u);
      if (u >= 1) { r.live = false; r.m.visible = false; }
    }
    // sparks from damaged wiring
    for (const s of this.sparks) {
      if ((s.t -= dt) > 0) continue;
      s.t = 2 + Math.random() * 6;
      if (s.p.distanceTo(cam) > 24) continue;
      const n = 5 + (Math.random() * 8 | 0);
      this.game.effects?.burst(s.p, new THREE.Vector3(Math.random() - 0.5, -0.6, Math.random() - 0.5).normalize(), Math.random() < 0.5 ? 0xffe08a : 0xbfe0ff, n);
      if (Math.random() < 0.5) setTimeout(() => this.game.effects?.burst(s.p, null, 0xfff0b0, 4), 90);
      sfxAt.spark(s.p.toArray()); this.counts.sparks++;
    }
    // old structures groan
    if (CREAKY.has(this.theme) && (this.creakT -= dt) <= 0) {
      this.creakT = 14 + Math.random() * 18;
      const a = Math.random() * Math.PI * 2;
      sfxAt.creak([cam.x + Math.cos(a) * 8, cam.y + 3, cam.z + Math.sin(a) * 8]); this.counts.creaks++;
    }
    // lockdown alarms
    if (ALARM.has(this.theme) && (this.alarmT -= dt) <= 0) {
      this.alarmT = 16 + Math.random() * 8;
      sfxAt.alarm([cam.x + 10, cam.y + 4, cam.z - 10]); this.counts.alarms++;
    }
  }
  dispose() {
    for (const d of this.drops) this.world.scene.remove(d.m);
    for (const r of this.rings) { this.world.scene.remove(r.m); r.m.material.dispose(); }
  }
}
