// HUNT (Be the Monster): one player becomes Monster 1 / Monster 2 / the
// Shapeshifter. Survivors hide for two minutes; sonar pings betray them.
// Caught survivors are eliminated and spectate. Server-authoritative rounds.
import * as THREE from 'three';
import { Mode, fmtTime } from './base.js';
import { MonsterKit, TYPE_COLOR } from './monsterKit.js';
import { MONSTER_TYPES, HUNT } from '../../../shared/config.js';

export class HuntMode extends Mode {
  constructor(game) { super(game); this.kit = new MonsterKit(game, this); this.phase = null; this.stunT = 0; }
  enter() { this.game.world.forceDoorsOpen(true); this.onRoom(this.room); }
  exit() { super.exit(); this.kit.clear(); this.game.player.setForm('ape'); this.game.player.applyLoco(null); this.game.player.loco.frozen = false; }
  released() { return this.room.phase === 'active' && this.game.net.now() >= (this.room.releaseAt || 0); }
  frozen() {
    const me = this.me; if (!me) return false;
    if (this.stunT > 0) return true;
    if (me.role === 'monster') return this.room.phase === 'select' || (this.room.phase === 'active' && !this.released());
    return false;
  }
  onRoom(room) {
    const me = this.me; if (!me) return;
    const g = this.game, w = g.world;
    if (room.phase !== this.phase) {
      const prev = this.phase; this.phase = room.phase;
      if (room.phase === 'select') {
        g.hud.showResult(null); this.stopSpectating(); this.kit.clear();
        const spot = me.role === 'monster' ? this.spawnFor(w.spawns.monster) : this.spawnFor(w.spawns.survivor);
        g.player.teleport(spot, 0);
        const mon = room.players.find(p => p.role === 'monster');
        if (me.role === 'monster') { g.hud.message('YOU ARE THE MONSTER', 'Choose your form', 4, '#ff5a5a'); g.sfx('stinger', null, 0.8); this.kit.openSelect('Choose a monster - you will be released after the survivors scatter'); }
        else g.hud.message(`${mon?.name || '???'} IS THE MONSTER`, 'Get ready to run and hide', 4, '#d9a614');
      }
      if (room.phase === 'active') {
        this.kit.closeSelect();
        if (me.role === 'survivor') g.hud.message('HIDE!', `The monster is released in ${HUNT.releaseDelay}s`, 3, '#5fd36b');
      }
      if (room.phase === 'ended') this.showResult(room);
      if (room.phase === 'lobby' || room.phase === 'waiting') { g.hud.showResult(null); this.stopSpectating(); this.kit.clear(); }
      if (prev === 'active' && room.phase !== 'active') this.releasedShown = false;
    }
    // my body
    if (me.role === 'monster' && me.monsterType) { g.player.setForm(me.monsterType, !!me.disguise); g.player.applyLoco(me.monsterType); }
    else { g.player.setForm('ape'); g.player.applyLoco(null); }
    if (me.role === 'spectator' && ['select', 'active'].includes(room.phase)) this.startSpectating();
    if (this.kit.select) this.kit.select.refresh();
  }
  showResult(room) {
    const me = this.me, r = room.result || {};
    const monsterWon = r.winner === 'monster';
    const won = (me.role === 'monster') === monsterWon;
    const caught = room.players.filter(p => p.role === 'spectator' && !p.alive).length;
    const mon = room.players.find(p => p.role === 'monster');
    this.game.hud.showResult({ title: won ? 'VICTORY' : 'DEFEAT', color: won ? '#5fd36b' : '#d8333a', sub: monsterWon ? 'THE MONSTER WINS' : 'THE SURVIVORS WIN', lines: [r.reason || '', `${mon?.name || '?'} played ${MONSTER_TYPES[mon?.monsterType]?.name || '?'} · ${caught} caught`, 'Next round starting soon...'] });
    this.game.sfx(won ? 'victory' : 'defeat', null, 0.8);
  }
  onNet(m) {
    const g = this.game;
    this.kit.onNet(m);
    if (m.t === 'eliminated') {
      const pos = new THREE.Vector3(...(m.pos || [0, 0, 0]));
      g.particles.emit(pos, { count: 50, color: 0x8a1010, speed: 3, life: 1.2, size: 0.07, gravity: -6 });
      const victim = this.room.players.find(p => p.id === m.id), by = this.room.players.find(p => p.id === m.by);
      const rv = g.remotes.get(m.id), rb = g.remotes.get(m.by);
      if (rb) rb.avatar.attack = 1.5;
      if (rv) { const tw = rv.avatar.corpse(g); if (tw) g.addTween(tw); }
      if (m.by === g.net.id && this.me?.monsterType === 'shapeshifter') { g.hud.message('BODY STOLEN', `Use DISGUISE to walk around as ${victim?.name || '?'}`, 3, '#ff2060'); this.kit.cooldowns && (this.kit.cooldowns.primary = 0); }
      if (m.id === g.net.id) { g.jumpscare(by?.monsterType || 'brute'); g.sfx('eliminated', null, 0.8); setTimeout(() => this.startSpectating(), 1500); }
      else { g.sfx('scream', pos, 0.8, 1.3); g.hud.toast(`${victim?.name || '?'} WAS CAUGHT`, '#d8333a'); }
    }
  }
  onPrimary() { this.kit.onPrimaryClick(); }
  update(dt) {
    const g = this.game, room = this.room, me = this.me; if (!room || !me) return;
    const sec = this.secondsLeft();
    this.stunT = Math.max(0, this.stunT - dt);
    g.player.loco.frozen = this.frozen() && !g.player.spectating;
    const survivors = room.players.filter(p => p.role === 'survivor' && p.alive).length;
    const mon = room.players.find(p => p.role === 'monster');
    switch (room.phase) {
      case 'waiting': g.hud.setTop(`HUNT · WAITING FOR PLAYERS (${room.players.length}/2)`); g.hud.setTimer(null); break;
      case 'lobby': g.hud.setTop('HUNT · ROUND STARTING'); g.hud.setTimer(sec); this.countdownBeeps(sec); break;
      case 'select': g.hud.setTop(me.role === 'monster' ? 'CHOOSE YOUR MONSTER (1/2/3)' : `${mon?.name} IS CHOOSING A FORM...`); g.hud.setTimer(sec); this.countdownBeeps(sec, 3); break;
      case 'active': {
        const toRelease = ((room.releaseAt || 0) - g.net.now()) / 1000;
        if (toRelease > 0) { g.hud.setTop(me.role === 'monster' ? `RELEASED IN ${Math.ceil(toRelease)}` : `MONSTER RELEASED IN ${Math.ceil(toRelease)} - HIDE!`); this.countdownBeeps(toRelease, 3); }
        else {
          if (!this.releasedShown) { this.releasedShown = true; g.hud.message('THE HUNT BEGINS', '', 2, '#d8333a'); g.sfx('go', null, 0.7); if (mon) g.sfx('roar', mon.id === g.net.id ? g.player.headWorld : g.remotes.get(mon.id)?.head, 1); }
          g.hud.setTop(`SURVIVORS LEFT: ${survivors}`);
        }
        g.hud.setTimer(sec - (toRelease > 0 ? 0 : 0));
        if (sec < 10.5) this.countdownBeeps(sec, 10);
        break;
      }
      case 'ended': g.hud.setTop('ROUND OVER'); g.hud.setTimer(sec); break;
    }
    if (me.role === 'monster') g.hud.setRole(`${MONSTER_TYPES[me.monsterType]?.label || 'MONSTER'} · ${MONSTER_TYPES[me.monsterType]?.name || 'CHOOSING'}${me.disguise ? ' (DISGUISED)' : ''}`, TYPE_COLOR[me.monsterType] || '#ff5a5a');
    else if (me.role === 'survivor') g.hud.setRole('SURVIVOR', '#5fd36b');
    else g.hud.setRole('SPECTATOR', '#8d8a80');
    // desktop selection keys
    if (room.phase === 'select' && me.role === 'monster') { if (g.input.keyDown('Digit1')) this.kit.pick('brute'); if (g.input.keyDown('Digit2')) this.kit.pick('crawler'); if (g.input.keyDown('Digit3')) this.kit.pick('shapeshifter'); }
    this.kit.update(dt, this.released(), this.stunT > 0);
    // proximity dread for survivors: heartbeat when the (undisguised) monster is close
    if (me.role === 'survivor' && mon && mon.id !== g.net.id && !mon.disguise) {
      const r = g.remotes.get(mon.id);
      if (r && !r.hidden) {
        const d = r.head.distanceTo(g.player.headWorld);
        g.hud.vignette('120,0,0', d < 12 ? (1 - d / 12) * 0.8 : 0);
        this.hb = (this.hb || 0) - dt; if (d < 14 && this.hb <= 0) { this.hb = 0.4 + d * 0.06; g.sfx('heartbeat', null, Math.min(1, (14 - d) / 10)); }
      }
    } else if (me.role !== 'survivor') g.hud.vignette('0,0,0', me.role === 'monster' ? 0.35 : 0);
    // blast doors knock you down instead of killing in Hunt
    for (const h of g.world.hazards) if (h.crushes(g.player.headWorld) && this.stunT <= 0) { this.stunT = 1.5; g.player.loco.impulse(new THREE.Vector3((Math.random() - 0.5) * 4, 2, (Math.random() - 0.5) * 4)); g.hud.message('CRUSHED!', 'Stunned', 1.5, '#d8333a'); g.sfx('impact_metal', g.player.headWorld, 1); }
    this.updateSpectator(dt);
  }
}
