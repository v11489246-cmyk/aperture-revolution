// INFECTION: a standalone mode. One or more players start infected; every catch
// converts a survivor into a monster (their chosen or a random type) who then
// hunts with the team. Monsters win when everyone is infected; survivors win if
// anyone is left when time runs out. Room settings: starting infected, timer,
// map and random monster assignment.
import * as THREE from 'three';
import { Mode } from './base.js';
import { MonsterKit, TYPE_COLOR } from './monsterKit.js';
import { MONSTER_TYPES, INFECTION_DEFAULTS } from '../../../shared/config.js';

export class InfectionMode extends Mode {
  constructor(game) { super(game); this.kit = new MonsterKit(game, this); this.phase = null; this.stunT = 0; this.wasMonster = false; }
  enter() { this.game.world.forceDoorsOpen(true); this.onRoom(this.room); }
  exit() { super.exit(); this.kit.clear(); this.game.player.setForm('ape'); this.game.player.applyLoco(null); this.game.player.loco.frozen = false; }
  released() { return this.room.phase === 'active' && this.game.net.now() >= (this.room.releaseAt || 0); }
  infectedStun() { const me = this.me; return me?.infectedAt ? Math.max(0, INFECTION_DEFAULTS.infectStun - (this.game.net.now() - me.infectedAt) / 1000) : 0; }
  frozen() {
    const me = this.me; if (!me) return false;
    if (this.stunT > 0 || this.infectedStun() > 0) return true;
    if (me.role === 'monster' && me.originalMonster !== false) return this.room.phase === 'select' || (this.room.phase === 'active' && !this.released() && !me.infectedAt);
    return false;
  }
  onRoom(room) {
    const me = this.me; if (!me) return;
    const g = this.game, w = g.world;
    if (room.phase !== this.phase) {
      this.phase = room.phase;
      if (room.phase === 'select') {
        g.hud.showResult(null); this.stopSpectating(); this.kit.clear(); this.wasMonster = me.role === 'monster';
        g.player.teleport(me.role === 'monster' ? this.spawnFor(w.spawns.monster) : this.spawnFor(w.spawns.survivor), 0);
        const n = room.players.filter(p => p.role === 'monster').length;
        if (me.role === 'monster') { g.hud.message('YOU ARE PATIENT ZERO', `${n > 1 ? n + ' starting infected' : 'Spread the infection'}`, 4, '#9dff3a'); g.sfx('infect', null, 0.8); if (!room.settings.randomMonsters) this.kit.openSelect('Every survivor you catch joins your side'); }
        else g.hud.message('INFECTION', `${n} infected among you. Survive ${Math.round(room.settings.roundTime / 60 * 10) / 10} min`, 4, '#9dff3a');
      }
      if (room.phase === 'active') { this.kit.closeSelect(); }
      if (room.phase === 'ended') this.showResult(room);
      if (room.phase === 'lobby' || room.phase === 'waiting') { g.hud.showResult(null); this.stopSpectating(); this.kit.clear(); }
    }
    if (me.role === 'monster' && me.monsterType) { g.player.setForm(me.monsterType, !!me.disguise); g.player.applyLoco(me.monsterType); }
    else { g.player.setForm('ape'); g.player.applyLoco(null); }
    if (me.role === 'spectator' && ['select', 'active'].includes(room.phase)) this.startSpectating();
    if (this.kit.select) this.kit.select.refresh();
  }
  showResult(room) {
    const me = this.me, r = room.result || {};
    const infWon = r.winner === 'monster';
    const survivedToEnd = me.role === 'survivor' && me.alive;
    const won = infWon ? me.role === 'monster' : survivedToEnd;
    const left = room.players.filter(p => p.role === 'survivor' && p.alive).map(p => p.name);
    const top = [...room.players].sort((a, b) => (b.catches || 0) - (a.catches || 0))[0];
    this.game.hud.showResult({ title: won ? 'VICTORY' : 'DEFEAT', color: won ? '#5fd36b' : '#d8333a', sub: infWon ? 'THE INFECTION WINS' : 'THE SURVIVORS HELD OUT', lines: [r.reason || '', left.length ? `Survivors: ${left.join(', ')}` : 'No survivors remain', top?.catches ? `Top infector: ${top.name} (${top.catches})` : '', 'Next round starting soon...'] });
    this.game.sfx(won ? 'victory' : 'defeat', null, 0.8);
  }
  onNet(m) {
    const g = this.game;
    this.kit.onNet(m);
    if (m.t === 'infected') {
      const pos = new THREE.Vector3(...(m.pos || [0, 0, 0]));
      g.particles.emit(pos, { count: 90, color: 0x6aff3a, speed: 3, life: 1.5, size: 0.1, gravity: 0.5, drag: 1.5, spread: 0.5 });
      g.sfx('infect', pos, 1);
      const victim = this.room.players.find(p => p.id === m.id), by = this.room.players.find(p => p.id === m.by);
      if (m.by === g.net.id && this.me?.monsterType === 'shapeshifter') { g.hud.message('BODY STOLEN', `Use DISGUISE to walk around as ${victim?.name || '?'}`, 3, '#ff2060'); this.kit.cooldowns && (this.kit.cooldowns.primary = 0); }
      if (m.id === g.net.id) {
        g.jumpscare(by?.monsterType || 'crawler', true);
        g.hud.message('YOU HAVE BEEN INFECTED', `You are now ${MONSTER_TYPES[m.type].name}. Hunt the survivors!`, 4, '#9dff3a');
        g.player.dropAll(false);
        if (!this.room.settings.randomMonsters) this.kit.openSelect(`Change your form in the next ${INFECTION_DEFAULTS.infectStun}s (1/2/3)`);
        setTimeout(() => this.kit.closeSelect(), INFECTION_DEFAULTS.infectStun * 1000 + 600);
      } else {
        g.hud.toast(`${victim?.name || '?'} WAS INFECTED BY ${by?.name || '?'}`, '#9dff3a');
        g.remotes.get(m.id)?.avatar.pulseTransform();
        const rb = g.remotes.get(m.by); if (rb) rb.avatar.attack = 1.5;
      }
    }
  }
  onPrimary() { this.kit.onPrimaryClick(); }
  update(dt) {
    const g = this.game, room = this.room, me = this.me; if (!room || !me) return;
    const sec = this.secondsLeft();
    this.stunT = Math.max(0, this.stunT - dt);
    g.player.loco.frozen = this.frozen() && !g.player.spectating;
    const surv = room.players.filter(p => p.role === 'survivor' && p.alive).length;
    const inf = room.players.filter(p => p.role === 'monster').length;
    switch (room.phase) {
      case 'waiting': g.hud.setTop(`INFECTION · WAITING FOR PLAYERS (${room.players.length}/2)`); g.hud.setTimer(null); break;
      case 'lobby': g.hud.setTop(`INFECTION · ${room.map.toUpperCase()} · STARTING`); g.hud.setTimer(sec); this.countdownBeeps(sec); break;
      case 'select': g.hud.setTop(me.role === 'monster' ? 'CHOOSE YOUR MONSTER (1/2/3)' : 'THE INFECTED ARE CHOOSING...'); g.hud.setTimer(sec); break;
      case 'active': {
        const toRelease = ((room.releaseAt || 0) - g.net.now()) / 1000;
        g.hud.setTop(toRelease > 0 ? `INFECTED RELEASED IN ${Math.ceil(toRelease)}` : `SURVIVORS ${surv}  ·  INFECTED ${inf}`);
        if (toRelease <= 0 && !this.relShown) { this.relShown = true; g.hud.message('THE INFECTION SPREADS', '', 2, '#9dff3a'); g.sfx('go', null, 0.7); }
        g.hud.setTimer(sec); if (sec < 10.5) this.countdownBeeps(sec, 10);
        break;
      }
      case 'ended': g.hud.setTop('ROUND OVER'); g.hud.setTimer(sec); this.relShown = false; break;
    }
    const stun = this.infectedStun();
    if (me.role === 'monster') g.hud.setRole(stun > 0 ? `TRANSFORMING... ${Math.ceil(stun)}` : `INFECTED · ${MONSTER_TYPES[me.monsterType]?.name || ''}${me.disguise ? ' (DISGUISED)' : ''}`, TYPE_COLOR[me.monsterType] || '#9dff3a');
    else if (me.role === 'survivor') g.hud.setRole(`SURVIVOR · ${surv} LEFT`, '#5fd36b');
    else g.hud.setRole('SPECTATOR (joins next round)', '#8d8a80');
    if ((room.phase === 'select' || stun > 0) && me.role === 'monster' && this.kit.select) { if (g.input.keyDown('Digit1')) this.kit.pick('brute'); if (g.input.keyDown('Digit2')) this.kit.pick('crawler'); if (g.input.keyDown('Digit3')) this.kit.pick('shapeshifter'); }
    this.kit.update(dt, this.released() || (me.infectedAt && stun <= 0), stun > 0);
    // survivors: dread from nearest visible infected; infected: see teammates
    if (me.role === 'survivor') {
      let near = 1e9;
      for (const a of g.remotes.actors()) if (a.role === 'monster' && !a.remote.info.disguise) near = Math.min(near, a.head.distanceTo(g.player.headWorld));
      g.hud.vignette('60,140,20', near < 10 ? (1 - near / 10) * 0.8 : 0);
      this.hb = (this.hb || 0) - dt; if (near < 12 && this.hb <= 0) { this.hb = 0.4 + near * 0.06; g.sfx('heartbeat', null, Math.min(1, (12 - near) / 8)); }
    } else g.hud.vignette('40,120,20', me.role === 'monster' ? 0.4 : 0);
    for (const h of g.world.hazards) if (h.crushes(g.player.headWorld) && this.stunT <= 0) { this.stunT = 1.5; g.player.loco.impulse(new THREE.Vector3(0, 2, 0)); g.hud.message('CRUSHED!', 'Stunned', 1.5, '#d8333a'); }
    this.updateSpectator(dt);
  }
}
