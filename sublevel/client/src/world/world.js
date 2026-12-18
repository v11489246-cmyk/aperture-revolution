// Base class for playable maps: holds geometry, interactive pieces, shared
// (networked) world state, navigation graph and ambient sound emitters.
import * as THREE from 'three';
import { MapBuilder, LightPool } from './builder.js';

export class World {
  constructor(game, id) {
    this.game = game; this.id = id;
    this.physics = game.physics; this.ui = game.ui;
    this.group = new THREE.Group(); game.scene.add(this.group);
    this.builder = new MapBuilder(this.group, this.physics);
    this.doors = []; this.hazards = []; this.deposits = []; this.recycler = null;
    this.waters = []; this.loops = []; this.spawn = new THREE.Vector3(); this.spawnYaw = 0;
    this.spawns = { survivor: [], monster: [] };
    this.nav = { nodes: [] }; this.lootSpots = []; this.keySpots = [];
    this.fog = { color: 0x000000, near: 2, far: 30 }; this.ambientLevel = 0.06;
    this.updaters = []; this.t = 0; this.drips = [];
  }
  finalize() {
    this.builder.finalize();
    this.lightPool = this.game.lightPool;
    this.lightPool.setSources(this.builder.dynLights);
    this.game.player.loco.climbables = this.builder.climbables;
    for (const e of this.builder.emitters) this.loops.push(this.game.loop(e.sound, e.pos, e.vol, e.rate));
  }
  setWorld(k, v) {
    if (this.game.net.inRoom) this.game.net.send({ t: 'worldSet', k, v });
  }
  applyWorld(k, v) {
    const [type, id] = k.split(':');
    if (type === 'door') { const d = this.doors.find(d => d.id === id); if (d) d.setOpenUntil(v); }
    else if (type === 'dep') { const d = this.deposits.find(d => d.id === id); if (d) d.applyState(v); }
  }
  forceDoorsOpen(v) { for (const d of this.doors) if (d.level > 0) d.forced = v; }
  areaAt(p) { for (const a of this.builder.areas) if (p.x > a.min.x && p.x < a.max.x && p.y > a.min.y && p.y < a.max.y && p.z > a.min.z && p.z < a.max.z) return a; return null; }

  update(dt, actors) {
    this.t += dt;
    for (const d of this.doors) d.update(dt, actors);
    for (const h of this.hazards) h.update(dt);
    for (const d of this.deposits) d.update(dt);
    this.recycler?.update(dt);
    for (const w of this.waters) {
      w.userData.tick?.(this.t, this.game);
      // anything that breaks the surface (hands, feet, monsters) leaves rings + droplets
      w.userData.rT = (w.userData.rT || 0) - dt;
      if (w.userData.rT <= 0 && actors) {
        const wy = w.position.y, bb = w.geometry.boundingBox || (w.geometry.computeBoundingBox(), w.geometry.boundingBox);
        for (const a of actors) for (const p of [...(a.hands || []), a.body].filter(Boolean)) {
          if (Math.abs(p.y - wy) < 0.18 && p.x > w.position.x + bb.min.x && p.x < w.position.x + bb.max.x && p.z > w.position.z + bb.min.z && p.z < w.position.z + bb.max.z) {
            w.userData.ripple(p.x, p.z, this.t, 0.6); w.userData.rT = 0.25;
            this.game.particles.emit(p.clone().setY(wy), { count: 4, color: 0x6a8a8a, speed: 1.2, life: 0.5, size: 0.03, dir: new THREE.Vector3(0, 1, 0), cone: 0.8, gravity: -9.8 });
          }
        }
      }
    }
    for (const u of this.updaters) u(dt, this.t);
    // water drips
    for (const d of this.drips) {
      d.t -= dt;
      if (d.t <= 0) { d.t = 0.8 + Math.random() * 2.5; this.game.particles.emit(d.pos, { count: 1, color: 0x8fb0b0, speed: 0, life: 1.2, size: 0.025, gravity: -9.8, spread: 0.02 }); this.game.sfx('drip', d.pos.clone().setY(d.floor), 0.25, 0.8 + Math.random() * 0.4); }
    }
  }
  dispose() {
    this.game.scene.remove(this.group);
    for (const l of this.loops) l.stop();
    this.group.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  }

  // ---------------- navigation (A* over a waypoint graph; door-gated links)
  navNode(id, x, y, z, links = []) { this.nav.nodes.push({ id, pos: new THREE.Vector3(x, y, z), links }); }
  navLink(a, b, door) { const A = this.nav.nodes.find(n => n.id === a), B = this.nav.nodes.find(n => n.id === b); A.links.push({ to: b, door }); B.links.push({ to: a, door }); }
  nearestNode(p, filter) { let best = null, bd = 1e9; for (const n of this.nav.nodes) { if (filter && !filter(n)) continue; const d = n.pos.distanceToSquared(p) + Math.abs(n.pos.y - p.y) * 20; if (d < bd) { bd = d; best = n; } } return best; }
  path(fromP, toP, allowed) {
    const start = this.nearestNode(fromP, allowed), goal = this.nearestNode(toP, allowed);
    if (!start || !goal) return [];
    const open = new Map([[start.id, { n: start, g: 0, f: start.pos.distanceTo(goal.pos), prev: null }]]); const closed = new Map();
    while (open.size) {
      let cur = null; for (const v of open.values()) if (!cur || v.f < cur.f) cur = v;
      open.delete(cur.n.id); closed.set(cur.n.id, cur);
      if (cur.n === goal) { const out = []; let c = cur; while (c) { out.unshift(c.n.pos); c = c.prev; } return out; }
      for (const l of cur.n.links) {
        if (closed.has(l.to)) continue;
        if (l.door) { const d = this.doors.find(d => d.id === l.door); if (d && d.level > 0 && d.open < 0.6) continue; }
        const n = this.nav.nodes.find(x => x.id === l.to); if (allowed && !allowed(n)) continue;
        const g = cur.g + cur.n.pos.distanceTo(n.pos);
        const ex = open.get(n.id);
        if (!ex || g < ex.g) open.set(n.id, { n, g, f: g + n.pos.distanceTo(goal.pos), prev: cur });
      }
    }
    return [];
  }
}
