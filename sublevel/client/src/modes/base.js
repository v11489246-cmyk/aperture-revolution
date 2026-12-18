// Shared mode plumbing: spectator camera, phase countdown beeps, spawn picking.
import * as THREE from 'three';

export class Mode {
  constructor(game) { this.game = game; this.lastBeep = -1; }
  get room() { return this.game.net.room; }
  get me() { return this.room?.players.find(p => p.id === this.game.net.id); }
  enter() { }
  exit() { this.game.player.spectating = false; this.game.hud.showResult(null); this.game.hud.setAbilities([]); this.game.hud.setRole(null); this.game.hud.vignette('0,0,0', 0); }
  update(dt) { }
  onNet(m) { }
  onRoom(room) { }
  allowItems() { return false; }
  frozen() { return false; }
  respawn() { const w = this.game.world; this.game.player.teleport(w.spawn, w.spawnYaw); }
  secondsLeft() { return this.room?.phaseEndsAt ? (this.room.phaseEndsAt - this.game.net.now()) / 1000 : null; }
  countdownBeeps(sec, from = 5) {
    if (sec == null) return;
    const s = Math.ceil(sec);
    if (s !== this.lastBeep && s <= from && s > 0) { this.lastBeep = s; this.game.sfx('count', null, 0.6); }
    if (s <= 0 && this.lastBeep > 0) { this.lastBeep = 0; }
  }
  // deterministic spawn slot per player so players don't stack
  spawnFor(list, salt = 0) {
    const ids = this.room.players.map(p => p.id).sort((a, b) => a - b);
    const idx = (ids.indexOf(this.game.net.id) + salt) % list.length;
    return list[(idx + list.length) % list.length];
  }
  // ---- spectator: free fly, or follow a living player
  startSpectating() {
    const pl = this.game.player;
    if (pl.spectating) return;
    pl.dropAll?.(false);
    pl.spectating = true; this.followIdx = -1;
    this.game.hud.message('SPECTATING', this.game.input.xr ? 'A: follow next player · left stick: fly' : '[ / ] follow players · WASD + Space/Shift fly', 3, '#8d8a80');
  }
  stopSpectating() { this.game.player.spectating = false; }
  updateSpectator(dt) {
    const g = this.game, pl = g.player, inp = g.input;
    if (!pl.spectating) return;
    const alive = g.remotes.actors().filter(a => a.alive);
    const next = inp.keyDown('BracketRight') || inp.hands[1].down('a');
    const prev = inp.keyDown('BracketLeft');
    if (next || prev) { this.followIdx = alive.length ? ((this.followIdx + (next ? 1 : -1)) + alive.length + 1) % (alive.length + 1) - 1 : -1; if (this.followIdx < -1) this.followIdx = -1; }
    const t = alive[this.followIdx];
    g.hud.setTop(t ? `SPECTATING ${t.remote.info.name}` : 'SPECTATING (free camera)');
    if (t) {
      const back = t.fwd.clone().setY(0).normalize().multiplyScalar(-2.2);
      const want = t.head.clone().add(back).add(new THREE.Vector3(0, 0.6, 0));
      const head = pl.headWorld; pl.rig.position.add(want.sub(head).multiplyScalar(Math.min(1, dt * 4)));
    }
  }
}

export function fmtTime(s) { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
