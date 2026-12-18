// DON'T SPLASH: cross the flooded reservoir on platforms that sink after they
// are touched. Touch the water and the Drowner takes you. Seven rounds, each
// with smaller/faster-sinking platforms, more sweeper pipes, moving platforms,
// narrow bulkheads and a more aggressive Drowner that rams platforms.
import * as THREE from 'three';
import { Mode } from './base.js';
import { Drowner } from '../ai/monsters.js';
import { RESERVOIR as R, splashRoundParams } from '../../../shared/splashLayout.js';
import { SPLASH } from '../../../shared/config.js';

export class SplashMode extends Mode {
  constructor(game) { super(game); this.phase = null; this.round = 0; this.sentTouch = new Set(); this.goalSent = false; this.ramT = 8; }
  enter() {
    const g = this.game, w = g.world;
    this.drowner = new Drowner(g, 'drowner', { x0: R.x0 + 1, x1: R.x1 - 1, z0: R.startZ[1] + 1, z1: R.goalZ[0] - 1 }, R.waterY);
    g.player.teleport(this.dockSpot(), Math.PI);
    this.onRoom(this.room);
    const room = this.room;
    if (room.phase === 'active' && room.round) w.buildCourse(room.seed, room.round, room.roundStart);
  }
  exit() { super.exit(); this.drowner?.dispose(); this.game.world.clearCourse?.(); this.game.player.loco.frozen = false; }
  dockSpot(goal) { const ids = this.room.players.map(p => p.id).sort((a, b) => a - b); const i = Math.max(0, ids.indexOf(this.game.net.id)); return new THREE.Vector3(-10 + (i % 8) * 2.8, 0.6, goal ? 31 : -31 + Math.floor(i / 8) * 1.5); }
  frozen() { const r = this.room; return r.phase === 'active' && this.game.net.now() < r.roundStart && this.me?.alive; }
  onRoom(room) {
    const g = this.game, me = this.me; if (!me) return;
    if (room.phase !== this.phase) {
      this.phase = room.phase;
      if (room.phase === 'ended') this.showResult(room);
      if (room.phase === 'lobby' || room.phase === 'waiting') { g.hud.showResult(null); this.stopSpectating(); g.world.clearCourse(); if (!this.onDock()) g.player.teleport(this.dockSpot(), Math.PI); }
      if (room.phase === 'intermission') { g.hud.message(`ROUND ${room.round} COMPLETE`, `${room.reached.length} advancing to round ${room.round + 1}`, 3, '#5fd36b'); }
    }
    if (!me.alive && room.phase === 'active') this.startSpectating();
  }
  onDock() { const p = this.game.player.headWorld; return p.z < R.startZ[1] && p.y > 0; }
  showResult(room) {
    const me = this.me, r = room.result || {};
    const won = r.winner === 'players' && r.ids?.includes(this.game.net.id);
    this.game.hud.showResult({ title: won ? 'VICTORY' : r.winner === 'players' ? 'GAME OVER' : 'SPLASHED', color: won ? '#5fd36b' : '#d8333a', sub: r.reason || '', lines: [`Reached round ${room.round} of ${SPLASH.rounds}`, 'New game starting soon...'] });
    this.game.sfx(won ? 'victory' : 'defeat', null, 0.8);
  }
  onNet(m) {
    const g = this.game, w = g.world;
    switch (m.t) {
      case 'splashRound':
        w.buildCourse(m.seed, m.round, m.roundStart);
        this.sentTouch.clear(); this.goalSent = false; this.round = m.round; this.ramT = 14 - m.round * 1.3;
        this.drowner.speedMul = 1 + m.round * 0.25;
        if (this.me?.alive) { this.stopSpectating(); g.player.teleport(this.dockSpot(), Math.PI); }
        const P = splashRoundParams(m.round);
        g.hud.message(`ROUND ${m.round} / ${SPLASH.rounds}`, `Platforms sink ${P.sinkDelay.toFixed(1)}s after touch · ${P.timeLimit}s limit`, 3, '#d9a614');
        break;
      case 'splashTouch': w.touched[m.pid] = m.at; break;
      case 'fx': if (m.kind === 'ram') this.drowner.lunge(new THREE.Vector3(...m.pos).setY(R.waterY)); break;
      case 'splashed': {
        const pos = new THREE.Vector3(...(m.pos || [0, 0, 0])); pos.y = R.waterY;
        if (m.reason === 'water') this.drowner.lunge(pos);
        if (m.id !== g.net.id) { const p = this.room.players.find(q => q.id === m.id); g.hud.toast(`${p?.name || '?'} ${m.reason === 'time' ? 'RAN OUT OF TIME' : 'SPLASHED'}`, '#d8333a'); }
        break;
      }
      case 'splashGoal': if (m.id !== g.net.id) { const p = this.room.players.find(q => q.id === m.id); g.hud.toast(`${p?.name} REACHED THE GOAL (${m.at.toFixed(1)}s)`, '#5fd36b'); } break;
    }
  }
  touch(col) {
    const pl = this.game.world.platformAt(col); if (!pl) return;
    if (this.sentTouch.has(pl.id)) return;
    this.sentTouch.add(pl.id);
    if (this.game.world.touched[pl.id] == null) this.game.world.touched[pl.id] = (this.game.net.now() - this.game.world.roundStart) / 1000; // optimistic
    this.game.net.send({ t: 'splashTouch', pid: pl.id });
    this.game.sfx('impact_metal', this.game.player.loco.feetWorld, 0.4, 0.8);
  }
  onHandContact(i, col) { if (this.room.phase === 'active') this.touch(col); }
  splash(p) {
    const g = this.game;
    g.sfx('splash', p, 1); g.particles.emit(p.clone().setY(R.waterY), { count: 50, color: 0x9fd0d0, speed: 4, life: 1, size: 0.06, up: 3, gravity: -9 });
    g.world.water.userData.ripple(p.x, p.z, g.world.t);
    g.net.send({ t: 'splashFall', pos: p.toArray() });
    this.drowner.lunge(p.clone().setY(R.waterY));
    g.jumpscare('drowner');
    g.hud.message('SPLASH!', 'The Drowner got you. Spectating...', 3, '#d8333a');
    this.splashedLocal = true;
  }
  update(dt) {
    const g = this.game, room = this.room, me = this.me, pl = g.player, w = g.world; if (!room || !me) return;
    const sec = this.secondsLeft();
    pl.loco.frozen = this.frozen();
    this.drowner.animate(dt);
    switch (room.phase) {
      case 'waiting': g.hud.setTop("DON'T SPLASH · WAITING"); g.hud.setTimer(null); break;
      case 'lobby': g.hud.setTop("DON'T SPLASH · STARTING"); g.hud.setTimer(sec); this.countdownBeeps(sec); break;
      case 'active': {
        const toStart = (room.roundStart - g.net.now()) / 1000;
        if (toStart > 0) { g.hud.setTop(`ROUND ${room.round} · GET READY`); g.hud.setTimer(toStart); this.countdownBeeps(toStart, 3); if (toStart < 0.1 && !this.goShown) { this.goShown = true; } }
        else { if (this.goShown !== room.round) { this.goShown = room.round; g.sfx('go', null, 0.8); g.hud.message('GO!', '', 1, '#5fd36b'); } g.hud.setTop(`ROUND ${room.round}/${SPLASH.rounds} · ${room.players.filter(p => p.alive).length} ALIVE`); g.hud.setTimer(sec); if (sec < 10.5) this.countdownBeeps(sec, 10); }
        break;
      }
      case 'intermission': g.hud.setTop(`NEXT ROUND IN ${Math.ceil(sec)}`); g.hud.setTimer(sec); break;
      case 'ended': g.hud.setTop('GAME OVER'); g.hud.setTimer(sec); break;
    }
    g.hud.setRole(me.alive ? (room.reached.includes(me.id) ? 'SAFE - WAIT FOR OTHERS' : 'RUNNER') : 'SPECTATOR', me.alive ? '#5fd36b' : '#8d8a80');
    // gameplay checks
    if (room.phase === 'active' && me.alive && !room.reached.includes(me.id) && g.net.now() >= room.roundStart) {
      const feet = pl.loco.feetWorld, head = pl.loco.headWorld;
      if (pl.loco.grounded && pl.loco.groundCollider) this.touch(pl.loco.groundCollider);
      const inPool = feet.z > R.startZ[1] && feet.z < R.goalZ[0];
      const handWet = pl.loco.handWorld.some(h => h.y < R.waterY - 0.03 && h.z > R.startZ[1] && h.z < R.goalZ[0]);
      if (!this.splashedLocal && inPool && (feet.y - 0.2 < R.waterY || head.y < R.waterY + 0.3 || handWet)) this.splash(handWet ? pl.loco.handWorld.find(h => h.y < R.waterY) : feet);
      const hit = w.sweeperHit(head) || w.sweeperHit(pl.loco.feetWorld.clone().setY(feet.y + 0.4));
      if (hit && !this.hitCool) { pl.loco.impulse(hit); g.sfx('impact_metal', head, 1, 0.7); this.hitCool = 0.6; g.input.hands.forEach(h => h.pulse(1, 100)); }
      if (pl.loco.grounded && feet.z > R.goalZ[0] && !this.goalSent) { this.goalSent = true; g.net.send({ t: 'splashGoal' }); g.hud.message('MADE IT!', 'Wait for the round to end', 2.5, '#5fd36b'); g.sfx('coin', null, 0.8); }
    }
    this.hitCool = Math.max(0, (this.hitCool || 0) - dt) || 0;
    if (room.phase !== 'active') this.splashedLocal = false;
    // Drowner aggression: host has it ram platforms near runners in later rounds
    if (room.phase === 'active' && room.round >= 3 && g.isHost() && g.net.now() > room.roundStart && w.course) {
      this.ramT -= dt;
      if (this.ramT <= 0) {
        this.ramT = Math.max(3, 14 - room.round * 1.5);
        const runners = g.actors().filter(a => a.alive);
        const t = runners[Math.floor(Math.random() * runners.length)];
        if (t) {
          let best = null, bd = 6;
          for (const p of w.course.plats) { if (w.touched[p.p.id] != null) continue; const d = Math.hypot(p.m.position.x - t.head.x, p.m.position.z - t.head.z); if (d < bd && d > 1.5) { bd = d; best = p; } }
          if (best) { g.net.send({ t: 'splashTouch', pid: best.p.id }); g.net.send({ t: 'fx', kind: 'ram', pos: best.m.position.toArray() }); this.drowner.lunge(best.m.position.clone().setY(R.waterY)); }
        }
      }
    }
    if (room.phase !== 'active' && me.alive === false) this.stopSpectating();
    this.updateSpectator(dt);
  }
}
