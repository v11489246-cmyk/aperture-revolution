// Playable monsters (Brute / Crawler / Shapeshifter): controls, abilities,
// catching, sonar + reveal markers, disguise/decoy, monster selection panel and
// transformation sequences. Used by both Hunt and Infection.
import * as THREE from 'three';
import { MONSTER_TYPES, MONSTER_IDS } from '../../../shared/config.js';
import { Panel } from '../ui/panel.js';
import { Avatar } from '../player/avatar.js';

const TYPE_COLOR = { brute: '#ff7a10', crawler: '#9dff3a', shapeshifter: '#ff2060' };

export class MonsterKit {
  constructor(game, mode) {
    this.game = game; this.mode = mode;
    this.markers = []; this.decoys = []; this.charging = 0; this.lungeT = 0; this.catchCool = 0;
    this.cooldowns = {}; this.select = null;
    this.markerGeo = new THREE.RingGeometry(0.35, 0.5, 24);
  }
  get me() { return this.mode.me; }
  get type() { return this.me?.monsterType; }
  isMonster() { return this.me?.role === 'monster'; }

  // ------------------------------------------------------------ selection panel
  openSelect(reason) {
    if (this.select) return;
    const g = this.game;
    const p = new Panel(1.5, 1.0, 1100);
    const cam = g.camera; const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(g.player.headQuat); fwd.y = 0; fwd.normalize();
    p.mesh.position.copy(g.player.headWorld).addScaledVector(fwd, 1.1).add(new THREE.Vector3(0, -0.1, 0));
    p.mesh.lookAt(g.player.headWorld.clone().setY(p.mesh.position.y));
    g.scene.add(p.mesh); g.ui.add(p);
    p.setBuilder((ui) => {
      ui.title('CHOOSE YOUR MONSTER', reason || 'Desktop: press 1 / 2 / 3');
      MONSTER_IDS.forEach((id, i) => {
        const M = MONSTER_TYPES[id]; const x = 30 + i * 350;
        const sel = this.type === id;
        ui.button(x, 160, 330, 110, `${M.label}\n${M.name.replace('THE ', '')}`, () => this.pick(id), { active: sel, color: TYPE_COLOR[id], size: 34 });
        ui.text(x + 6, 310, M.blurb, { size: 21, wrap: 320, bold: false, color: '#c8c2b0' });
        ui.text(x + 6, 640, `${M.abilities.primary.name} · ${M.abilities.secondary.name}`, { size: 22, color: TYPE_COLOR[id] });
      });
    });
    this.select = p;
  }
  closeSelect() { if (!this.select) return; this.game.scene.remove(this.select.mesh); this.game.ui.remove(this.select); this.select = null; }
  pick(id) { this.game.net.send({ t: 'pickMonster', type: id }); this.game.sfx('ui', null, 0.6); this.pendingPick = id; }

  // ------------------------------------------------------------ net events
  onNet(m) {
    const g = this.game;
    switch (m.t) {
      case 'transform':
        for (const [id, type] of m.ids) this.transformFx(id, type);
        break;
      case 'ability': this.abilityFx(m); break;
      case 'sonar':
        g.sfx('sonar', null, 0.8);
        for (const p of m.pts) this.addMarker(new THREE.Vector3(...p.pos), 0x40c0ff, 3.5);
        g.hud.toast(`SONAR: ${m.pts.length} SURVIVOR${m.pts.length === 1 ? '' : 'S'}`, '#40c0ff');
        break;
      case 'sonarWarn': g.sfx('sonar', null, 0.5, 0.8); g.hud.toast('SONAR PING - YOU WERE DETECTED', '#40c0ff'); g.hud.vignette('40,140,255', 0.6); setTimeout(() => g.hud.vignette('0,0,0', 0), 700); break;
      case 'reveal':
        for (const p of m.pts) this.addMarker(new THREE.Vector3(...p.pos), m.kind === 'roar' ? 0xff7a10 : 0x9dff3a, m.time);
        if (m.by === g.net.id) g.hud.toast(`${m.kind === 'roar' ? 'ROAR' : 'ECHO'}: ${m.pts.length} REVEALED`, m.kind === 'roar' ? '#ff7a10' : '#9dff3a');
        break;
    }
  }
  transformFx(id, type) {
    const g = this.game;
    const isMe = id === g.net.id;
    const pos = isMe ? g.player.headWorld : g.remotes.get(id)?.head;
    if (!pos) return;
    g.particles.emit(pos, { count: 80, color: type === 'brute' ? 0x5a2a10 : type === 'crawler' ? 0x4a6a40 : 0x4a1040, speed: 2.5, life: 1.6, size: 0.14, gravity: 0.5, drag: 2, spread: 0.8 });
    g.sfx('transform', pos, 1); setTimeout(() => g.sfx(type === 'crawler' ? 'screech' : 'roar', pos, 1), 700);
    g.remotes.get(id)?.avatar.pulseTransform();
    if (isMe) {
      const M = MONSTER_TYPES[type];
      g.hud.message(`YOU ARE ${M.name}`, M.blurb.split('.')[0], 4, TYPE_COLOR[type]);
      g.hud.vignette('200,20,20', 0.9); setTimeout(() => g.hud.vignette('0,0,0', 0.15), 1200);
      this.cooldowns = {};
    }
  }
  abilityFx(m) {
    const g = this.game;
    const isMe = m.id === g.net.id;
    const pos = isMe ? g.player.headWorld : (g.remotes.get(m.id)?.head || new THREE.Vector3(...(m.pos || [0, 0, 0])));
    switch (m.name) {
      case 'charge': g.sfx('roar', pos, 1, 1.2); g.particles.emit(pos.clone().setY(pos.y - 1), { count: 30, color: 0x7a6a50, speed: 3, life: 1, size: 0.1, gravity: -2 }); break;
      case 'roar': g.sfx('roar', pos, 1.2, 0.8); g.particles.emit(pos, { count: 40, color: 0xff7a10, speed: 6, life: 0.6, size: 0.05, gravity: 0 }); if (!isMe) { g.hud.vignette('255,120,20', 0.5); setTimeout(() => g.hud.vignette('0,0,0', 0), 500); } break;
      case 'pounce': g.sfx('screech', pos, 1); break;
      case 'echo': g.sfx('chitter', pos, 1); setTimeout(() => g.sfx('chitter', pos, 0.8, 1.2), 400); g.particles.emit(pos, { count: 50, color: 0x9dff3a, speed: 8, life: 0.5, size: 0.03, gravity: 0, drag: 0 }); break;
      case 'disguise': case 'reveal':
        g.sfx('transform', pos, 1, m.name === 'reveal' ? 1.6 : 1);
        if (m.name === 'reveal') g.sfx('scream', pos, 1, 1.2);
        g.particles.emit(pos, { count: 70, color: 0x3a1030, speed: 2, life: 1.4, size: 0.15, gravity: 0.4, drag: 2, spread: 0.6 });
        if (!isMe) { const r = g.remotes.get(m.id); r?.avatar.pulseTransform(); if (m.name === 'reveal' && r) r.avatar.revealT = 1.5; }
        break;
      case 'decoy': this.spawnDecoy(m); break;
    }
  }
  // Decoy: a fake survivor (copy of a random survivor) that runs away making noise
  spawnDecoy(m) {
    const g = this.game, room = this.mode.room;
    const survivors = room.players.filter(p => p.role === 'survivor' && p.alive);
    const src = survivors[(m.at >> 4) % Math.max(1, survivors.length)] || room.players[0];
    const av = new Avatar(g.scene, { form: 'ape', look: src.look, name: src.name });
    const start = new THREE.Vector3(...m.pos); const dir = new THREE.Vector3(...(m.dir || [0, 0, 1])); dir.y = 0; dir.normalize();
    this.decoys.push({ av, pos: start.clone(), dir, t: 0, life: MONSTER_TYPES.shapeshifter.abilities.secondary.duration, step: 0 });
  }
  addMarker(pos, color, life) {
    const m = new THREE.Mesh(this.markerGeo, new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false, side: THREE.DoubleSide }));
    m.renderOrder = 995; m.position.copy(pos); this.game.scene.add(m);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 6, 6), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, depthTest: false }));
    beam.renderOrder = 995; beam.position.copy(pos).add(new THREE.Vector3(0, 3, 0)); this.game.scene.add(beam);
    this.markers.push({ m, beam, life, max: life });
  }

  // ------------------------------------------------------------ local controls
  abilityState() {
    const M = MONSTER_TYPES[this.type]; if (!M) return [];
    const now = performance.now() / 1000, xr = this.game.input.xr;
    const list = [
      { name: M.abilities.primary.name, key: 'Q', vrKey: 'A', cd: Math.max(0, (this.cooldowns.primary || 0) - now) },
      { name: M.abilities.secondary.name, key: 'G', vrKey: 'B', cd: Math.max(0, (this.cooldowns.secondary || 0) - now) },
    ];
    if (this.type === 'shapeshifter' && this.me?.disguise) list.push({ name: 'REVEAL + LUNGE', key: 'CLICK', vrKey: 'TRIG', cd: 0 });
    else list.push({ name: 'CATCH', key: 'TOUCH/CLICK', vrKey: 'TOUCH', cd: 0 });
    return list;
  }
  use(slot) {
    const g = this.game, M = MONSTER_TYPES[this.type]; if (!M) return;
    const now = performance.now() / 1000;
    if ((this.cooldowns[slot] || 0) > now) { g.sfx('denied', null, 0.3); return; }
    const ab = M.abilities[slot];
    const pl = g.player; const head = pl.headWorld; const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(pl.headQuat);
    const msg = { t: 'ability', name: ab.id, pos: head.toArray(), dir: fwd.toArray() };
    switch (ab.id) {
      case 'charge': this.charging = ab.duration; break;
      case 'pounce': pl.loco.impulse(fwd.clone().multiplyScalar(ab.speed).add(new THREE.Vector3(0, 3, 0))); break;
      case 'disguise': {
        if (this.me?.disguise) { g.hud.toast('ALREADY DISGUISED - REVEAL FIRST', '#ff2060'); return; }
        const target = this.pickDisguiseTarget();
        if (!target) { g.hud.toast('NO VICTIMS YET - CATCH SOMEONE TO STEAL THEIR BODY', '#ff2060'); g.sfx('denied', null, 0.3); return; }
        msg.target = target.id; g.hud.toast(`DISGUISING AS ${target.name}`, '#ff2060');
        break;
      }
      case 'decoy': break;
    }
    this.cooldowns[slot] = now + ab.cooldown;
    g.net.send(msg);
  }
  // Disguises come only from this round's victims (newest first). Each use
  // moves on to the next victim so a Shapeshifter with several kills can choose.
  pickDisguiseTarget() {
    const v = this.me?.victims || []; if (!v.length) return null;
    this.victimIdx = ((this.victimIdx ?? -1) + 1) % v.length;
    if (this.lastVictimCount !== v.length) { this.lastVictimCount = v.length; this.victimIdx = 0; }
    return v[this.victimIdx];
  }
  reveal() {
    const g = this.game; if (!this.me?.disguise) return;
    g.net.send({ t: 'ability', name: 'reveal' });
    this.lungeT = MONSTER_TYPES.shapeshifter.abilities.reveal.transformTime;
  }

  update(dt, active, stunned) {
    const g = this.game, inp = g.input, pl = g.player;
    // markers
    for (const mk of this.markers) { mk.life -= dt; const k = Math.max(0, mk.life / mk.max); mk.m.material.opacity = k; mk.beam.material.opacity = k * 0.5; mk.m.lookAt(pl.headWorld); mk.m.scale.setScalar(1 + (1 - k) * 0.6); if (mk.life <= 0) { g.scene.remove(mk.m); g.scene.remove(mk.beam); } }
    this.markers = this.markers.filter(m => m.life > 0);
    // decoys
    for (const d of this.decoys) {
      d.t += dt; d.pos.addScaledVector(d.dir, 4 * dt);
      const c = d.pos.clone().setY(d.pos.y + 1.1); g.physics.resolveSphere(c, 0.3); d.pos.set(c.x, d.pos.y, c.z);
      const h = d.pos.clone().setY(d.pos.y + 1.1 + Math.abs(Math.sin(d.t * 8)) * 0.08);
      const side = new THREE.Vector3(-d.dir.z, 0, d.dir.x);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, -1), d.dir);
      d.av.update(dt, { head: h, headQuat: q, hands: [h.clone().addScaledVector(side, -0.35).add(new THREE.Vector3(0, -0.8 + Math.sin(d.t * 8) * 0.2, 0)).addScaledVector(d.dir, Math.sin(d.t * 8) * 0.3), h.clone().addScaledVector(side, 0.35).add(new THREE.Vector3(0, -0.8 - Math.sin(d.t * 8) * 0.2, 0)).addScaledVector(d.dir, -Math.sin(d.t * 8) * 0.3)], speed: 4, voice: 0 });
      d.step -= dt; if (d.step <= 0) { d.step = 0.3; g.sfx('footstep_ape', d.pos, 0.5); }
      if (d.t > d.life) { g.particles.emit(h, { count: 30, color: 0x3a1030, speed: 1.5, life: 1, size: 0.12, gravity: 0.3, drag: 2 }); d.av.dispose(); d.dead = true; }
    }
    this.decoys = this.decoys.filter(d => !d.dead);
    if (!this.isMonster() || !this.type) { g.hud.setAbilities([]); return; }
    g.hud.setAbilities(this.abilityState());
    if (!active || stunned) return;
    // inputs
    if (inp.keyDown('KeyQ') || inp.hands[1].down('a')) this.use('primary');
    if (inp.keyDown('KeyG') || inp.hands[1].down('b')) this.use('secondary');
    const disguised = !!this.me?.disguise;
    if (disguised && (inp.hands[1].down('trigger') || inp.hands[0].down('trigger') || this.clicked)) this.reveal();
    this.clicked = false;
    // brute charge: battering-ram run in look direction
    if (this.charging > 0) {
      this.charging -= dt;
      const f = new THREE.Vector3(0, 0, -1).applyQuaternion(pl.headQuat); f.y = 0; f.normalize();
      pl.loco.vel.x = f.x * 11; pl.loco.vel.z = f.z * 11; pl.loco.touching = [false, false]; pl.loco.anchor = [null, null];
      if (Math.random() < dt * 8) g.sfx('stomp', pl.loco.feetWorld, 0.8);
    }
    if (this.lungeT > 0) { this.lungeT -= dt; if (this.lungeT <= 0) { const f = new THREE.Vector3(0, 0, -1).applyQuaternion(pl.headQuat); pl.loco.impulse(f.multiplyScalar(MONSTER_TYPES.shapeshifter.abilities.reveal.lungeSpeed).add(new THREE.Vector3(0, 2, 0))); } }
    // catching: hands or body reach a survivor
    this.catchCool -= dt;
    if (!disguised && this.catchCool <= 0) {
      const M = MONSTER_TYPES[this.type];
      const reach = [pl.loco.handWorld[0], pl.loco.handWorld[1], pl.headWorld];
      for (const a of g.remotes.actors()) {
        if (a.role !== 'survivor' || !a.alive) continue;
        const near = reach.some(p => p.distanceTo(a.head) < M.catchRange * 0.75) || pl.headWorld.distanceTo(a.head) < M.catchRange;
        if (near) { g.net.send({ t: 'catch', target: a.id }); this.catchCool = 0.5; g.sfx(this.type === 'crawler' ? 'screech' : 'lunge', a.head, 0.9); for (const h of inp.hands) h.pulse(1, 120); break; }
      }
    }
  }
  onPrimaryClick() { this.clicked = true; }
  clear() {
    this.closeSelect();
    for (const mk of this.markers) { this.game.scene.remove(mk.m); this.game.scene.remove(mk.beam); }
    for (const d of this.decoys) d.av.dispose();
    this.markers = []; this.decoys = []; this.charging = 0; this.lungeT = 0;
  }
}
export { TYPE_COLOR };
