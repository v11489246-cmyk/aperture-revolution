// THE BASE (Roam): explore the facility, mine, scavenge, swipe keycards, dodge
// blast doors and monsters, and recycle loot for bolts. Shared world state,
// items and AI are synchronised across everyone in the room.
import * as THREE from 'three';
import { Mode } from './base.js';
import { AIDirector, Gaunt, Still, Drowner } from '../ai/monsters.js';
import { ITEMS } from '../../../shared/config.js';

const LOOT = {
  common: [['scrap', 5], ['canister', 3], ['copper', 2], ['circuit', 1], ['battery', 1]],
  tech: [['circuit', 4], ['battery', 3], ['scrap', 2], ['canister', 1]],
  deep: [['crystal', 3], ['gold', 2], ['battery', 2], ['silver', 2], ['goldbar', 1]],
};
const pickWeighted = (t) => { const tot = t.reduce((s, x) => s + x[1], 0); let r = Math.random() * tot; for (const [k, w] of t) if ((r -= w) <= 0) return k; return t[0][0]; };

export class RoamMode extends Mode {
  constructor(game) { super(game); this.found = new Set(JSON.parse(localStorage.getItem('sublevel.areas') || '[]')); this.restockT = 20; this.keyCheckT = 5; }
  allowItems() { return true; }
  enter() {
    const g = this.game, w = g.world;
    this.ai = new AIDirector(g, w);
    this.ai.add(new Gaunt(g, 'gaunt', w, new THREE.Vector3(-30, 0, 36)));
    this.ai.add(new Still(g, 'still', w, new THREE.Vector3(28, 0, 76)));
    this.drowner = this.ai.add(new Drowner(g, 'drowner', { x0: -11, x1: 11, z0: 48, z1: 72 }, 0));
    g.player.teleport(w.spawn, w.spawnYaw);
    g.hud.message('THE BASE', 'Explore · Mine · Recycle · Survive', 3.5, '#d9a614');
    g.hud.setRole(null);
    this.setupExit();
    this.seeded = false;
  }
  setupExit() {
    const p = this.game.world.exitPanel;
    p.setBuilder((ui) => { ui.title('ELEVATOR'); ui.button(40, 160, ui.W - 80, 120, 'RETURN TO LOBBY', () => this.game.leaveRoom(), { size: 40 }); ui.text(ui.W / 2, 340, 'Loot you carry stays down here', { size: 24, align: 'center', color: '#8d8a80' }); });
  }
  exit() { super.exit(); this.ai?.dispose(); this.game.items.clear(); this.game.player.backpack = []; for (const h of this.game.player.hands) h.held = null; }
  onRoom(room) {
    // first host in an empty world seeds loot + keycards
    if (!this.seeded && this.game.isHost() && this.game.worldSnapReceived) {
      this.seeded = true;
      if (!room.worldSeeded && !this.game.worldState.seeded) this.seedLoot(true);
    }
  }
  seedLoot(first) {
    const g = this.game, w = g.world;
    g.net.send({ t: 'worldSet', k: 'seeded', v: 1 }); g.worldState.seeded = 1;
    const spawn = (kind, p) => g.items.spawn(kind, new THREE.Vector3(...p), null);
    for (const s of w.lootSpots) if (Math.random() < 0.8) spawn(pickWeighted(LOOT[s.table]), s.p);
    for (const s of w.keySpots) spawn(s.kind, s.p);
    for (const s of w.vaultSpots) spawn(s.kind, s.p);
  }
  onNet(m) {
    const g = this.game;
    if (m.t === 'ai') this.ai.onNet(m);
    if (m.t === 'noise' && this.ai) this.ai.hear(new THREE.Vector3(...m.pos), m.loud);
    if (m.t === 'killed') {
      if (m.target === g.net.id) g.player.die(m.by);
      else { const r = g.remotes.get(m.target); if (r) { g.sfx('scream', r.head, 0.9, 1.3); g.particles.emit(r.head, { count: 40, color: 0x8a1010, speed: 3, life: 1, size: 0.06, gravity: -6 }); g.hud.toast(`${r.info.name} WAS TAKEN`, '#d8333a'); } }
    }
    if (m.t === 'fx' && m.kind === 'escaped' && m.target === g.net.id) g.onEscaped();
    if (m.t === 'fx' && m.kind === 'mine') g.sfx('pick_hit', new THREE.Vector3(...m.pos), 0.7);
  }
  onDeath(reason) {
    const g = this.game;
    const n = g.player.dropAll(true);
    g.jumpscare(reason);
    g.hud.message('YOU DIED', n ? `You dropped ${n} item${n > 1 ? 's' : ''}. Go back for them.` : 'Respawning in the hub...', 3, '#d8333a');
    g.account && g.net.send({ t: 'stat', key: 'deaths' });
  }
  respawn() { const w = this.game.world; this.game.player.teleport(w.spawn, w.spawnYaw); this.game.hud.vignette('0,0,0', 0); }
  update(dt) {
    const g = this.game, w = g.world, pl = g.player;
    this.ai?.update(dt);
    const head = pl.headWorld;
    // HUD
    const area = w.areaAt(head);
    g.hud.setTop(area ? area.name : 'THE BASE');
    g.hud.setTimer(null);
    if (area && !this.found.has(area.id)) {
      this.found.add(area.id); localStorage.setItem('sublevel.areas', JSON.stringify([...this.found]));
      g.hud.message('DISCOVERED', area.name, 2.5, '#d9a614'); g.net.send({ t: 'stat', key: 'areasFound', area: area.id });
    }
    // fear: proximity to monsters
    let dread = 0;
    for (const m of this.ai.monsters) { const d = m.pos.distanceTo(head); if (m.type !== 'drowner' || d < 6) dread = Math.max(dread, 1 - d / 14); }
    g.hud.vignette('90,0,0', Math.max(0, dread) * 0.9 + (pl.dead ? 1 : 0));
    this.hb = (this.hb || 0) - dt;
    if (dread > 0.2 && this.hb <= 0) { this.hb = 1.1 - dread * 0.7; g.sfx('heartbeat', null, dread); }
    // dangers
    if (!pl.dead) {
      for (const h of w.hazards) if (h.crushes(head) || h.crushes(pl.loco.feetWorld)) { g.sfx('door_slam', head, 1); pl.die('crushed'); }
      if (head.y < -20) pl.die('fell');
    }
    // recycler: items released by me that land in the hopper
    const rec = w.recycler;
    if (rec) for (const it of g.items.items.values()) {
      if (it.held || it.stored || it.consumed) continue;
      if (rec.contains(it.pos) && it.lastHolder === g.net.id && ITEMS[it.kind]?.value > 0) { it.consumed = true; rec.consume(it, true); }
    }
    // host restocks loot periodically and replaces lost keycards
    if (g.isHost() && g.items.networked) {
      this.restockT -= dt;
      if (this.restockT <= 0) {
        this.restockT = 300;
        if (g.items.items.size < 60) for (const s of w.lootSpots) if (Math.random() < 0.35) g.items.spawn(pickWeighted(LOOT[s.table]), new THREE.Vector3(...s.p), null);
      }
      this.keyCheckT -= dt;
      if (this.keyCheckT <= 0 && this.seeded) {
        this.keyCheckT = 30;
        for (const s of w.keySpots) if (![...g.items.items.values()].some(i => i.kind === s.kind)) g.items.spawn(s.kind, new THREE.Vector3(...s.p), null);
      }
    }
  }
  onRecycledRemote(it) { const w = this.game.world; w.recycler?.consume(it, false, 'CREW'); }
}
