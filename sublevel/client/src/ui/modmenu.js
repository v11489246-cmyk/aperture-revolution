// MOD MENU - unlocked at level 50 (or instantly for the owner account).
// Opened/closed with the LEFT controller X button (desktop: M) and ONLY while
// standing in the main lobby. It auto-closes and every effect is reset before
// entering any match (The Base, Hunt, Infection, Don't Splash - public or
// private), so it can never affect gameplay.
// Categories: MATCH RULES (presets for private rooms you create), MOVEMENT,
// AVATAR, WORLD FX, MONSTER LAB.
import * as THREE from 'three';
import { Panel } from './panel.js';
import { MOD_CATEGORIES, MODES, MAPS, INFECTION_OPTIONS, MONSTER_IDS, MONSTER_TYPES } from '../../../shared/config.js';
import { BAKE_SCALE } from '../world/builder.js';
import { audio } from '../engine/audio.js';

const PURPLE = { bg: 'rgba(16,6,26,0.96)', panel: '#1b1024', edge: '#c15cff', text: '#f0e6ff', dim: '#9a86b0', btn: '#2c1a3a', btnHi: '#4a2a60', btnOn: '#c15cff', btnTextOn: '#140620', bad: '#d8333a', good: '#5fd36b' };
const DEFAULT = () => ({ gravity: 1, jump: 1, arms: 1, speed: 1, ice: false, bigHead: false, size: 1, rainbow: false, glowEyes: false, disco: false, fog: 'normal', confetti: false, form: 'ape' });

export class ModMenu {
  constructor(game) {
    this.game = game; this.panel = null; this.cat = 'rules';
    this.fx = DEFAULT(); this.balls = [];
    this.rules = JSON.parse(localStorage.getItem('sublevel.modRules') || 'null') || { mode: 'infection', map: 'foundry', roundTime: 180, startInfected: 1, randomMonsters: false, enabled: false };
  }
  get acc() { return this.game.account; }
  available() { return !!this.acc?.modUnlocked; }
  // The single gate: main lobby only, never in a room / match.
  allowedHere() { return this.game.inMainLobby(); }
  hasCat(id) { return !!this.acc && (this.acc.owner || this.acc.modAccess.includes(id)); }

  toggle() { this.panel ? this.close() : this.open(); }
  open() {
    const g = this.game;
    if (!this.allowedHere()) return; // silently ignored in matches by design
    if (!this.available()) { g.toast(`MOD MENU UNLOCKS AT LEVEL 50`, '#c15cff'); g.sfx('denied', null, 0.4); return; }
    const p = new Panel(1.5, 1.0, 1100, { theme: PURPLE });
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(g.player.headQuat); fwd.y = 0; fwd.normalize();
    p.mesh.position.copy(g.player.headWorld).addScaledVector(fwd, 0.95).add(new THREE.Vector3(0, -0.12, 0));
    p.mesh.lookAt(g.player.headWorld);
    g.scene.add(p.mesh); g.ui.add(p);
    p.setBuilder((ui) => this.build(ui));
    this.panel = p; g.menuOpen = true;
    audio.play('transform', { vol: 0.35, rate: 1.8 });
    if (!g.input.xr) document.exitPointerLock?.();
  }
  close() { const g = this.game; if (!this.panel) return; g.scene.remove(this.panel.mesh); g.ui.remove(this.panel); this.panel = null; g.menuOpen = false; audio.play('ui', { vol: 0.5 }); }

  // called whenever we leave the lobby: close + undo everything
  shutdown() { this.close(); this.resetFx(); }
  resetFx() {
    this.fx = DEFAULT();
    for (const b of this.balls) this.game.scene.remove(b.mesh);
    this.balls = [];
    BAKE_SCALE.value = 1;
    this.game.lobbyForm = 'ape';
    this.apply();
  }
  apply() {
    const g = this.game, f = this.fx;
    const inLobby = this.allowedHere();
    const mods = inLobby ? { gravity: -9.8 * f.gravity, jumpMult: 1.15 * f.jump, maxJump: 7 * Math.max(f.jump, 1), armPower: f.arms, slip: f.ice ? 0.85 : 0, speedMult: f.speed, jumpBoost: f.jump } : null;
    const formType = inLobby && f.form !== 'ape' ? f.form : null;
    g.lobbyForm = inLobby ? f.form : 'ape';
    if (inLobby) { g.player.setForm(f.form); g.player.applyLoco(formType, mods); }
    if (g.world?.preview) { const s = f.size; g.world.preview.group.scale.setScalar(1); if (g.world.preview.rig) g.world.preview.rig.head.scale.setScalar(f.bigHead ? 2.2 : 1); }
    for (const h of g.player.hands) h.model.scale.setScalar(inLobby ? f.size : 1);
    if (g.scene.fog && inLobby) { g.scene.fog.near = f.fog === 'thick' ? 1 : f.fog === 'clear' ? 30 : 6; g.scene.fog.far = f.fog === 'thick' ? 9 : f.fog === 'clear' ? 200 : 40; }
    if (!f.disco) BAKE_SCALE.value = 1;
    this.panel?.refresh();
  }

  update(dt, t) {
    if (!this.allowedHere()) { if (this.panel || this.dirtyFx()) this.shutdown(); return; }
    const g = this.game, f = this.fx;
    if (f.disco) { BAKE_SCALE.value = 0.4 + 0.8 * Math.abs(Math.sin(t * 4)); for (const l of g.lightPool.lights) { l.color.setHSL((t * 0.5 + l.id * 0.13) % 1, 1, 0.5); l.intensity = 3; l.distance = 12; } }
    if (f.confetti && Math.random() < dt * 20) g.particles.emit(g.player.headWorld.clone().add(new THREE.Vector3((Math.random() - 0.5) * 8, 3, (Math.random() - 0.5) * 8)), { count: 3, color: new THREE.Color().setHSL(Math.random(), 1, 0.6).getHex(), speed: 0.5, life: 3, size: 0.04, gravity: -1.5, drag: 1 });
    if (g.world?.preview?.rig) { if (f.rainbow && g.world.preview.rig.furM) g.world.preview.rig.furM.color.setHSL((t * 0.2) % 1, 0.8, 0.5); g.world.preview.rig.head.scale.setScalar(f.bigHead ? 2.2 : 1); g.world.preview.rig.root.scale.setScalar(f.size); if (f.glowEyes) g.world.preview.rig.eyes?.forEach(e => e.material.color.setHex(0xff40ff)); }
    for (const b of this.balls) {
      b.v.y -= 9.8 * g.player.loco.params.gravity / -9.8 * dt; b.mesh.position.addScaledVector(b.v, dt);
      const n = new THREE.Vector3();
      if (g.physics.resolveSphere(b.mesh.position, 0.25, n)) { const vn = b.v.dot(n); if (vn < 0) b.v.addScaledVector(n, -vn * 1.85); }
      for (const h of g.player.loco.handWorld) { const d = b.mesh.position.distanceTo(h); if (d < 0.32) b.v.add(b.mesh.position.clone().sub(h).normalize().multiplyScalar(5)); }
    }
  }
  dirtyFx() { return JSON.stringify(this.fx) !== JSON.stringify(DEFAULT()) || this.balls.length > 0; }
  saveRules() { localStorage.setItem('sublevel.modRules', JSON.stringify(this.rules)); }
  // Used by the PLAY terminal when creating a PRIVATE room (standard host settings only).
  rulesFor(mode) { return this.available() && this.hasCat('rules') && this.rules.enabled && this.rules.mode === mode ? { map: this.rules.map, roundTime: this.rules.roundTime, startInfected: this.rules.startInfected, randomMonsters: this.rules.randomMonsters } : null; }

  build(ui) {
    const W = ui.W, a = this.acc;
    ui.rect(0, 0, W, 100, 'rgba(193,92,255,0.18)');
    ui.text(36, 66, '◆ MOD MENU', { size: 52, color: '#c15cff' });
    ui.text(W - 36, 62, a?.owner ? 'OWNER · ALL ACCESS' : `LEVEL ${a?.level}`, { size: 26, align: 'right', color: '#d9a614' });
    ui.text(W - 36, 92, 'LOBBY ONLY · auto-disabled in every match', { size: 18, align: 'right', bold: false, color: '#9a86b0' });
    MOD_CATEGORIES.forEach((c, i) => {
      const ok = this.hasCat(c.id);
      ui.button(20, 125 + i * 98, 260, 86, c.name, () => { if (ok) this.cat = c.id; }, { active: this.cat === c.id, enabled: true, locked: !ok, size: 26, textColor: ok ? undefined : '#6a5a7a' });
    });
    ui.button(20, 125 + 5 * 98 + 20, 260, 70, 'RESET ALL', () => this.resetFx(), { size: 26, bg: '#4a2020' });
    ui.button(W - 200, 640, 180, 70, 'CLOSE', () => this.close(), { size: 28 });
    const cat = MOD_CATEGORIES.find(c => c.id === this.cat);
    const X = 310;
    ui.text(X, 160, cat.name, { size: 40, color: '#c15cff' });
    ui.text(X, 195, cat.desc, { size: 22, bold: false, color: '#9a86b0' });
    if (!this.hasCat(cat.id)) { ui.lock(X + 300, 260, 90); ui.text(X + 345, 420, `UNLOCKS AT LEVEL ${cat.level}`, { size: 34, align: 'center', color: '#9a86b0' }); return; }
    const f = this.fx;
    const row = (y, label, opts, cur, set, fmt = (v) => v) => {
      ui.text(X, y + 44, label, { size: 26 });
      opts.forEach((o, i) => ui.button(X + 230 + i * 135, y, 125, 64, String(fmt(o)), () => { set(o); this.apply(); }, { active: cur === o, size: 22 }));
    };
    const tg = (y, label, key) => row(y, label, [false, true], f[key], (v) => f[key] = v, (v) => v ? 'ON' : 'OFF');
    switch (this.cat) {
      case 'rules': {
        const r = this.rules; const save = () => this.saveRules();
        row(230, 'PRESET', [false, true], r.enabled, (v) => { r.enabled = v; save(); }, (v) => v ? 'ON' : 'OFF');
        row(305, 'MODE', ['hunt', 'infection', 'splash', 'roam'], r.mode, (v) => { r.mode = v; r.map = MODES[v].maps[0]; save(); }, (v) => MODES[v].name.split(' ')[0].replace("DON'T", 'SPLASH'));
        row(380, 'MAP', MODES[r.mode].maps, r.map, (v) => { r.map = v; save(); }, (v) => MAPS[v].name.replace('THE ', ''));
        if (r.mode === 'infection') {
          row(455, 'TIMER', INFECTION_OPTIONS.roundTime, r.roundTime, (v) => { r.roundTime = v; save(); }, (v) => `${v / 60}m`);
          row(530, 'INFECTED', INFECTION_OPTIONS.startInfected, r.startInfected, (v) => { r.startInfected = v; save(); });
          row(605, 'MONSTERS', [false, true], r.randomMonsters, (v) => { r.randomMonsters = v; save(); }, (v) => v ? 'RANDOM' : 'CHOICE');
        }
        ui.text(X, 700, 'Applies only to PRIVATE rooms you create. Public matchmaking is never affected.', { size: 19, bold: false, color: '#9a86b0' });
        break;
      }
      case 'move':
        row(230, 'GRAVITY', [1, 0.5, 0.25], f.gravity, (v) => f.gravity = v, (v) => v === 1 ? 'NORMAL' : v === 0.5 ? 'LOW' : 'MOON');
        row(305, 'JUMP', [1, 1.5, 2], f.jump, (v) => f.jump = v, (v) => v + 'x');
        row(380, 'ARM POWER', [1, 1.3, 1.6], f.arms, (v) => f.arms = v, (v) => v + 'x');
        row(455, 'RUN SPEED', [1, 1.5, 2], f.speed, (v) => f.speed = v, (v) => v + 'x');
        tg(530, 'ICE FLOORS', 'ice');
        break;
      case 'avatar':
        tg(230, 'BIG HEAD', 'bigHead');
        row(305, 'SIZE', [0.5, 1, 1.6], f.size, (v) => f.size = v, (v) => v === 0.5 ? 'TINY' : v === 1 ? 'NORMAL' : 'GIANT');
        tg(380, 'RAINBOW FUR', 'rainbow');
        tg(455, 'GLOW EYES', 'glowEyes');
        ui.text(X, 580, 'Preview your look on the pedestal in front of the elevator.', { size: 20, bold: false, color: '#9a86b0' });
        break;
      case 'world':
        tg(230, 'DISCO LIGHTS', 'disco');
        row(305, 'FOG', ['normal', 'thick', 'clear'], f.fog, (v) => f.fog = v, (v) => v.toUpperCase());
        tg(380, 'CONFETTI', 'confetti');
        ui.button(X, 460, 360, 70, `SPAWN BOUNCY BALL (${this.balls.length})`, () => this.spawnBall(), { size: 24, enabled: this.balls.length < 12 });
        break;
      case 'monster':
        row(230, 'FORM', ['ape', ...MONSTER_IDS], f.form, (v) => f.form = v, (v) => v === 'ape' ? 'APE' : MONSTER_TYPES[v].label.replace('MONSTER ', 'M'));
        if (f.form !== 'ape') ui.text(X, 340, MONSTER_TYPES[f.form].blurb, { size: 21, bold: false, wrap: 740, color: '#c8b8e0' });
        ui.text(X, 480, 'Practice monster movement in the lobby climbing gym.', { size: 20, bold: false, color: '#9a86b0' });
        ui.text(X, 510, 'Abilities are disabled here; forms reset when you join a match.', { size: 20, bold: false, color: '#9a86b0' });
        break;
    }
  }
  spawnBall() {
    const g = this.game;
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12), new THREE.MeshLambertMaterial({ color: new THREE.Color().setHSL(Math.random(), 0.9, 0.55), emissive: 0x220022 }));
    m.position.copy(g.player.headWorld).add(new THREE.Vector3(0, 0.5, 0).add(new THREE.Vector3(0, 0, -1).applyQuaternion(g.player.headQuat)));
    g.scene.add(m); this.balls.push({ mesh: m, v: new THREE.Vector3(0, 2, 0) });
  }

  // Level 50 unlock celebration (first time only)
  celebrate() {
    const g = this.game;
    const p = new Panel(1.6, 0.7, 1100, { theme: PURPLE, interactive: false, depthTest: false, renderOrder: 998 });
    p.mesh.position.set(0, 0.05, -1.4); g.camera.add(p.mesh);
    let t = 0;
    p.setBuilder((ui) => {
      ui.text(ui.W / 2, 140, '◆ LEVEL 50 ◆', { size: 64, align: 'center', color: '#d9a614' });
      ui.text(ui.W / 2, 250, 'MOD MENU UNLOCKED', { size: 86, align: 'center', color: '#c15cff' });
      ui.text(ui.W / 2, 330, 'Open it in the main lobby with LEFT X (desktop: M)', { size: 30, align: 'center' });
    });
    p.draw();
    audio.play('victory', { vol: 0.9 }); setTimeout(() => audio.play('transform', { vol: 0.6, rate: 1.5 }), 500); setTimeout(() => audio.play('coin', { vol: 0.8 }), 900);
    g.addTween((dt) => {
      t += dt;
      const s = Math.min(1, t * 2.5); p.mesh.scale.setScalar(0.3 + 0.7 * (1 - Math.pow(1 - s, 3)) + Math.sin(t * 6) * 0.01);
      if (t < 2.5) for (let i = 0; i < 3; i++) g.particles.emit(g.player.headWorld.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3, -1, (Math.random() - 0.5) * 3)), { count: 2, color: Math.random() < 0.5 ? 0xc15cff : 0xffcc33, speed: 3, up: 4, life: 1.5, size: 0.05, gravity: -3 });
      if (t < 5) return true; g.camera.remove(p.mesh); return false;
    });
    g.net.send({ t: 'modSeen' });
  }
}
