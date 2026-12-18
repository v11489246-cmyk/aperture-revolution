// LOBBY COMPUTER: an old desk terminal with a CRT monitor and a keyboard.
// Three programs: ROOM CODE (join a room, or start one with any code nobody is
// using), NAME (type your name) and COLOUR (free fur colours).
// VR: poke the keys on the desk or point the laser at them. Desktop: click the
// keys, or click the computer once and type on your real keyboard.
import * as THREE from 'three';
import { Panel } from './panel.js';
import { audio } from '../engine/audio.js';
import { surfaceMaterial } from '../engine/pbr.js';
import { lambert, glow } from '../player/avatar.js';
import { MODES, COLOR_SWATCHES, CODE_RE } from '../../../shared/config.js';

const SCREEN = { bg: 'rgba(4,14,8,0.97)', panel: '#08160c', edge: '#3cff7a', text: '#8dffb0', dim: '#3a8a52',
  btn: '#0c2414', btnHi: '#14402a', btnOn: '#3cff7a', btnTextOn: '#041008', bad: '#ff5a5a', good: '#3cff7a', mod: '#c15cff' };
const KEYS = { bg: 'rgba(20,20,18,0.98)', panel: '#1b1b18', edge: '#4a4a40', text: '#e8e2d0', dim: '#8d8a80',
  btn: '#3a3a34', btnHi: '#5a5a50', btnOn: '#d9a614', btnTextOn: '#111', bad: '#d8333a', good: '#5fd36b', mod: '#c15cff' };
const ROWS = ['1234567890', 'QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
const hex = (c) => '#' + c.toString(16).padStart(6, '0');

export class LobbyComputer {
  constructor(game, world, x, z, facing = '+z') {
    this.game = game; this.world = world;
    this.tab = 'code'; this.buf = ''; this.focused = false; this.cursorT = 0; this.mode = 'roam';
    const g = this.group = new THREE.Group(); g.position.set(x, 0, z);
    g.rotation.y = { '+z': 0, '-z': Math.PI, '+x': Math.PI / 2, '-x': -Math.PI / 2 }[facing]; world.group.add(g);
    this.buildModel(g);
    // monitor screen (shows the program; its tab/mode/colour buttons are clickable)
    this.screen = new Panel(0.62, 0.46, 900, { theme: SCREEN });
    this.screen.mesh.position.set(0, 1.32, -0.022); g.add(this.screen.mesh);
    this.screen.setBuilder((ui) => this.buildScreen(ui));
    // keyboard lying on the desk, tilted toward the user
    this.keys = new Panel(0.78, 0.3, 1000, { theme: KEYS });
    this.keys.mesh.position.set(0, 0.835, 0.22).add(new THREE.Vector3(0, 0.0195, 0).applyAxisAngle(new THREE.Vector3(1, 0, 0), 0.16)); this.keys.mesh.rotation.x = -Math.PI / 2 + 0.16; g.add(this.keys.mesh);
    this.keys.setBuilder((ui) => this.buildKeys(ui));
    world.ui.add(this.screen); world.ui.add(this.keys);
    // any press on the computer focuses it for real-keyboard typing
    for (const p of [this.screen, this.keys]) { const orig = p.press.bind(p); p.press = (b) => { orig(b); this.focus(true); }; }
    g.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(this.desk); world.physics.addStatic(bb.min, bb.max, { surface: 'wood', tag: 'nohand' });
    world.updaters.push((dt) => this.update(dt));
    this.onKey = (e) => this.key(e);
    addEventListener('keydown', this.onKey, true); // capture: runs before game controls
    const dispose = world.dispose.bind(world);
    world.dispose = () => { removeEventListener('keydown', this.onKey, true); this.focus(false); dispose(); };
  }

  buildModel(g) {
    const wood = surfaceMaterial('wood', { color: 0x8a6a48 }), metal = surfaceMaterial('metal', { seed: 3, color: 0x6a6e70 });
    const beige = surfaceMaterial('plaster', { color: 0xb8ae94, roughness: 0.6 }), dark = lambert(0x1a1a18, { roughness: 0.5 });
    const desk = this.desk = new THREE.Group(); g.add(desk);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.05, 0.75), wood); top.position.set(0, 0.8, 0); desk.add(top);
    for (const sx of [-0.6, 0.6]) for (const sz of [-0.32, 0.32]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.78, 0.05), metal); l.position.set(sx, 0.39, sz); desk.add(l); }
    const drawer = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.65), metal); drawer.position.set(0.42, 0.52, 0); desk.add(drawer);
    for (let i = 0; i < 2; i++) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.02), dark); h.position.set(0.42, 0.66 - i * 0.24, 0.335); desk.add(h); }
    // CRT monitor: chunky beige case, deep back, bezel, stand
    const mon = new THREE.Group(); mon.position.set(0, 0.83, -0.12); g.add(mon);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.06, 16), beige); stand.position.y = 0.03; mon.add(stand);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.12), beige); neck.position.y = 0.1; mon.add(neck);
    const caseM = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.58, 0.18), beige); caseM.position.set(0, 0.49, 0.0); mon.add(caseM);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.32), beige); back.position.set(0, 0.47, -0.24); mon.add(back);
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.5, 0.02), dark); bezel.position.set(0, 0.49, 0.085); mon.add(bezel);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 4), glow(0x3cff7a)); led.position.set(0.3, 0.23, 0.095); mon.add(led);
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 0.005), lambert(0x6a6450)); badge.position.set(-0.24, 0.23, 0.095); mon.add(badge);
    for (let i = 0; i < 6; i++) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.008, 0.01), dark); v.position.set(0, 0.6 - i * 0.03, -0.4); mon.add(v); }
    // keyboard body under the key panel, mouse, cable, mug, sticky notes
    const kb = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.035, 0.34), beige); kb.position.set(0, 0.835, 0.22); kb.rotation.x = 0.16; g.add(kb);
    const mouse = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), beige); mouse.scale.set(0.9, 0.5, 1.4); mouse.position.set(0.52, 0.84, 0.22); g.add(mouse);
    const cable = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.006, 4, 16, Math.PI), dark); cable.rotation.x = Math.PI / 2; cable.position.set(0.4, 0.83, 0.05); g.add(cable);
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.09, 12), lambert(0x7a2a20, { roughness: 0.3 })); mug.position.set(-0.52, 0.87, 0.1); g.add(mug);
    for (const [px, py, c] of [[-0.39, 1.62, 0xe8d040], [0.36, 1.58, 0xf08aa0]]) { const n = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.07), lambert(c)); n.position.set(px, py - 0.03, 0.066); n.rotation.z = (px > 0 ? 0.2 : -0.15); g.add(n); }
    // header sign
    const s = this.world.builder.sign(['COMPUTER'], [0, 0, 0], '+z', 0.8, 0.2, { bg: '#3cff7a' }); g.add(s); s.position.set(0, 1.86, -0.12);
  }

  focus(on) {
    if (this.focused === on) return;
    this.focused = on; this.game.typing = on;
    this.refresh();
  }
  refresh() { this.screen.refresh(); this.keys.refresh(); }
  setTab(t) { this.tab = t; this.buf = t === 'name' ? (this.game.profileName || '') : ''; this.msg = ''; this.refresh(); }
  maxLen() { return this.tab === 'name' ? 16 : 8; }
  type(ch) {
    if (this.tab === 'color') return;
    if (ch === ' ' && this.tab !== 'name') return;
    if (this.buf.length >= this.maxLen()) { audio.play('denied', { vol: 0.3 }); return; }
    this.buf += ch; this.msg = ''; this.refresh();
  }
  backspace() { this.buf = this.buf.slice(0, -1); this.refresh(); }
  enter() {
    const g = this.game;
    if (this.tab === 'code') {
      const code = this.buf.toUpperCase();
      if (!CODE_RE.test(code)) { this.msg = 'CODE MUST BE 3-8 LETTERS/NUMBERS'; audio.play('denied', { vol: 0.4 }); this.refresh(); return; }
      if (!g.net.connected) { this.msg = 'NOT CONNECTED'; this.refresh(); return; }
      g.modMenu.shutdown();
      g.net.send({ t: 'joinCode', code, create: true, mode: this.mode });
      this.msg = 'JOINING ' + code + '...'; this.focus(false);
    } else if (this.tab === 'name') {
      const n = this.buf.trim().toUpperCase().replace(/[^\w \-]/g, '').slice(0, 16);
      if (!n) { this.msg = 'TYPE A NAME FIRST'; audio.play('denied', { vol: 0.4 }); this.refresh(); return; }
      g.setName(n); this.msg = 'NAME SET: ' + n; audio.play('coin', { vol: 0.5 }); this.focus(false);
    }
    this.refresh();
  }
  setColor(c) {
    this.game.net.send({ t: 'profile', color: c });
    this.msg = c == null ? 'USING YOUR SHOP FUR' : 'COLOUR SET'; audio.play('coin', { vol: 0.4 }); this.refresh();
  }

  // real keyboard (desktop): only while the computer is focused
  key(e) {
    if (!this.focused || e.target?.tagName === 'INPUT' || this.game.world !== this.world) return;
    const k = e.key;
    if (k === 'Escape') { this.focus(false); }
    else if (k === 'Enter') this.enter();
    else if (k === 'Backspace') this.backspace();
    else if (k === 'Tab') this.setTab({ code: 'name', name: 'color', color: 'code' }[this.tab]);
    else if (k.length === 1 && /[a-zA-Z0-9 \-_]/.test(k)) { this.type(k.toUpperCase()); audio.play('ui_hover', { vol: 0.5 }); }
    else return; // let other keys through
    e.preventDefault(); e.stopImmediatePropagation();
  }

  update(dt) {
    this.cursorT += dt;
    if (this.cursorT > 0.5) { this.cursorT = 0; this.cursorOn = !this.cursorOn; if (this.tab !== 'color') this.screen.refresh(); }
    // walking away (or leaving the lobby) ends typing
    if (this.focused) { const d = this.game.player.headWorld.distanceTo(this.group.position); if (d > 6.5) this.focus(false); }
  }

  buildScreen(ui) {
    const W = ui.W, H = ui.H, g = this.game;
    // scanlines + header
    ui.custom((c) => { c.fillStyle = 'rgba(60,255,122,0.04)'; for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 2); });
    ui.text(30, 52, 'SUBLEVEL OS 2.1', { size: 30, mono: true, color: SCREEN.dim });
    ui.text(W - 30, 52, g.net.connected ? 'LINK OK' : 'NO LINK', { size: 26, mono: true, align: 'right', color: g.net.connected ? SCREEN.text : SCREEN.bad });
    [['code', 'ROOM CODE'], ['name', 'NAME'], ['color', 'COLOUR']].forEach(([id, label], i) =>
      ui.button(30 + i * 285, 76, 270, 70, label, () => this.setTab(id), { active: this.tab === id, size: 30 }));
    const cur = this.focused && this.cursorOn ? '_' : ' ';
    if (this.tab === 'code') {
      ui.text(40, 200, '> ENTER A ROOM CODE', { size: 30, mono: true });
      ui.rect(40, 220, W - 80, 90, '#020a04', 10);
      ui.text(60, 285, this.buf + cur, { size: 56, mono: true, color: SCREEN.edge });
      ui.text(40, 350, 'Same code = same room. A new code starts a room for:', { size: 22, mono: true, color: SCREEN.dim, bold: false });
      const ids = Object.keys(MODES);
      ids.forEach((m, i) => ui.button(40 + i * 205, 368, 195, 62, MODES[m].name.replace("DON'T ", "DON'T\n"), () => { this.mode = m; this.refresh(); }, { active: this.mode === m, size: MODES[m].name.length > 9 ? 20 : 24 }));
    } else if (this.tab === 'name') {
      ui.text(40, 200, '> TYPE YOUR NAME', { size: 30, mono: true });
      ui.rect(40, 220, W - 80, 90, '#020a04', 10);
      ui.text(60, 285, this.buf + cur, { size: 56, mono: true, color: SCREEN.edge });
      ui.text(40, 360, 'Now: ' + (g.profileName || '?') + '   (letters, numbers, space, max 16)', { size: 22, mono: true, color: SCREEN.dim, bold: false });
    } else {
      ui.text(40, 196, '> PICK A FUR COLOUR (FREE)', { size: 30, mono: true });
      const cur = g.account?.color ?? null;
      COLOR_SWATCHES.forEach((c, i) => {
        const x = 40 + (i % 9) * 92, y = 216 + Math.floor(i / 9) * 92;
        ui.button(x, y, 82, 82, cur === c ? '✓' : '', () => this.setColor(c), { bg: hex(c), color: hex(c), active: cur === c, textColor: c > 0x888888 ? '#000' : '#fff', size: 40, id: 'col' + i });
      });
      ui.button(40, 410, 360, 52, 'USE SHOP FUR INSTEAD', () => this.setColor(null), { active: cur == null, size: 22 });
    }
    ui.text(40, H - 22, this.msg || (this.focused ? 'TYPING... (ESC to stop, TAB = next program)' : 'Tap the keys below - or click here and type'), { size: 22, mono: true, color: this.msg ? SCREEN.edge : SCREEN.dim, bold: false });
  }

  buildKeys(ui) {
    const W = ui.W; const kw = 88, kh = 66, gap = 8;
    ROWS.forEach((row, r) => {
      const off = (W - row.length * (kw + gap)) / 2 + (r === 3 ? -60 : 0);
      [...row].forEach((ch, i) => ui.button(off + i * (kw + gap), 14 + r * (kh + gap), kw, kh, ch, () => this.type(ch), { size: 32, id: 'k' + ch, enabled: this.tab !== 'color' }));
    });
    const y4 = 14 + 3 * (kh + gap), x4 = (W - 7 * (kw + gap)) / 2 - 60 + 7 * (kw + gap);
    ui.button(x4, y4, 150, kh, 'DEL', () => this.backspace(), { size: 28, id: 'kDEL', enabled: this.tab !== 'color' });
    ui.button(x4 + 158, y4, 120, kh, 'ENTER', () => this.enter(), { size: 24, id: 'kENTER', bg: '#2a4a30', enabled: this.tab !== 'color' });
    ui.button(30, y4, 160, kh, 'SPACE', () => this.type(' '), { size: 24, id: 'kSPACE', enabled: this.tab === 'name' });
  }
}
