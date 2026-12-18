// HUD: DOM overlay on desktop, a head-anchored canvas panel in VR, plus a wrist
// display on the left hand (bolts, level, backpack, Mod Menu indicator).
import * as THREE from 'three';
import { Panel } from './panel.js';

export class HUD {
  constructor(game) {
    this.game = game;
    this.el = document.getElementById('hud');
    this.q = (id) => document.getElementById(id);
    this.top = ''; this.timer = null; this.msg = null; this.toasts = []; this.abilities = []; this.role = null; this.result = null;
    this.vign = { color: '0,0,0', a: 0, target: 0 };
    this.stats = { bolts: 0, level: 1, frac: 0, bag: '0/4', mod: false };
    // VR head panel
    this.vr = new Panel(0.9, 0.45, 900, { interactive: false, depthTest: false, renderOrder: 990 });
    this.vr.mesh.position.set(0, 0.06, -1.0);
    game.camera.add(this.vr.mesh);
    this.vr.setBuilder((ui) => this.buildVR(ui));
    // wrist
    this.wrist = new Panel(0.13, 0.085, 260, { interactive: false });
    this.wristDirty = true; this.wrist.setBuilder((ui) => this.buildWrist(ui));
    this.vrDirtyT = 0;
  }
  attachWrist(handGroup) { handGroup.add(this.wrist.mesh); this.wrist.mesh.position.set(0.0, 0.035, 0.06); this.wrist.mesh.rotation.set(-Math.PI / 2.4, 0, Math.PI / 2); }

  setTop(t) { if (t !== this.top) { this.top = t; this.q('hud-top').textContent = t; this.vr.refresh(); } }
  setTimer(sec) {
    const s = sec == null ? '' : `${Math.floor(Math.max(0, sec) / 60)}:${String(Math.floor(Math.max(0, sec) % 60)).padStart(2, '0')}`;
    if (s !== this.timer) { this.timer = s; const el = this.q('hud-timer'); el.textContent = s; el.classList.toggle('urgent', sec != null && sec < 10.5); this.vr.refresh(); }
  }
  setRole(text, color) { if (text !== this.role) { this.role = text; const el = this.q('hud-role'); el.textContent = text || ''; el.style.color = color || '#e8e2d0'; this.vr.refresh(); } }
  message(title, sub = '', dur = 2.5, color = '#e8e2d0') {
    this.msg = { title, sub, t: dur, color };
    const el = this.q('hud-msg'); el.innerHTML = `<div class="t" style="color:${color}">${esc(title)}</div><div class="s">${esc(sub)}</div>`; el.style.opacity = 1;
    this.vr.refresh();
  }
  toast(text, color = '#d9a614') {
    this.toasts.push({ text, color, t: 3.5 }); if (this.toasts.length > 4) this.toasts.shift();
    const box = this.q('hud-toasts'); const d = document.createElement('div'); d.className = 'toast'; d.style.borderColor = color; d.textContent = text; box.appendChild(d);
    setTimeout(() => d.remove(), 3500); this.vr.refresh();
  }
  setStats(s) {
    const changed = JSON.stringify(s) !== JSON.stringify(this.stats);
    this.stats = s;
    if (!changed) return;
    this.q('hud-stats').innerHTML = `<b>⚙ ${s.bolts}</b> BOLTS &nbsp; LVL <b>${s.level}</b><div class="xpbar"><i style="width:${(s.frac * 100).toFixed(1)}%"></i></div>${s.mod ? '<span class="modind">MOD MENU [M]</span>' : ''}`;
    this.wrist.refresh();
  }
  setAbilities(list) {
    const key = list.map(a => a.name + Math.ceil(a.cd)).join();
    if (key === this.abKey) return; this.abKey = key; this.abilities = list;
    this.q('hud-abilities').innerHTML = list.map(a => `<div class="ab ${a.cd > 0 ? 'cd' : 'ready'}"><span class="k">${a.key}</span>${a.name}${a.cd > 0 ? ` <i>${Math.ceil(a.cd)}</i>` : ''}</div>`).join('');
    this.vr.refresh();
  }
  vignette(color, a) { this.vign.color = color; this.vign.target = a; }
  crosshairHot(v) { this.q('crosshair').classList.toggle('hot', v); }
  showResult(r) {
    this.result = r;
    const el = this.q('hud-result');
    if (!r) { el.style.display = 'none'; this.vr.refresh(); return; }
    el.style.display = 'block';
    el.innerHTML = `<div class="rt" style="color:${r.color}">${esc(r.title)}</div><div class="rs">${esc(r.sub || '')}</div>${(r.lines || []).map(l => `<div class="rl">${esc(l)}</div>`).join('')}`;
    this.vr.refresh();
  }
  setVisible(v) { this.el.style.display = v ? 'block' : 'none'; }

  update(dt) {
    if (this.msg) { this.msg.t -= dt; if (this.msg.t <= 0) { this.msg = null; this.q('hud-msg').style.opacity = 0; this.vr.refresh(); } }
    const before = this.toasts.length;
    this.toasts = this.toasts.filter(t => (t.t -= dt) > 0); if (before !== this.toasts.length) this.vr.refresh();
    this.vign.a += (this.vign.target - this.vign.a) * Math.min(1, dt * 4);
    this.q('vignette').style.background = `radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(${this.vign.color},${this.vign.a.toFixed(3)}) 100%)`;
    const xr = this.game.input.xr;
    this.vr.show(xr); this.wrist.show(xr || false);
    if (xr) { this.vrDirtyT -= dt; if (this.vrDirtyT <= 0) { this.vrDirtyT = 0.25; this.vr.refresh(); } this.vr.draw(); this.wrist.draw(); }
  }

  buildVR(ui) {
    ui.noBg = true;
    const W = ui.W;
    if (this.vign.a > 0.05) ui.rect(0, 0, W, ui.H, `rgba(${this.vign.color},${Math.min(0.25, this.vign.a * 0.3)})`);
    if (this.timer) { ui.rect(W / 2 - 90, 6, 180, 56, 'rgba(0,0,0,0.6)', 12); ui.text(W / 2, 50, this.timer, { size: 46, align: 'center', color: '#fff' }); }
    if (this.top) ui.text(W / 2, 92, this.top, { size: 26, align: 'center', color: '#e8e2d0' });
    if (this.role) ui.text(W / 2, 124, this.role, { size: 24, align: 'center', color: '#d9a614' });
    if (this.msg) { ui.rect(80, 150, W - 160, 110, 'rgba(0,0,0,0.65)', 16); ui.text(W / 2, 205, this.msg.title, { size: 48, align: 'center', color: this.msg.color }); ui.text(W / 2, 245, this.msg.sub, { size: 24, align: 'center', bold: false }); }
    if (this.result) { ui.rect(60, 140, W - 120, 260, 'rgba(0,0,0,0.85)', 18); ui.text(W / 2, 210, this.result.title, { size: 60, align: 'center', color: this.result.color }); ui.text(W / 2, 255, this.result.sub || '', { size: 26, align: 'center', bold: false }); (this.result.lines || []).slice(0, 4).forEach((l, i) => ui.text(W / 2, 295 + i * 30, l, { size: 24, align: 'center', bold: false })); }
    this.toasts.forEach((t, i) => { ui.rect(W - 330, 270 + i * 40, 320, 34, 'rgba(0,0,0,0.6)', 8); ui.text(W - 320, 296 + i * 40, t.text, { size: 20, color: t.color }); });
    this.abilities.forEach((a, i) => { ui.rect(10, 300 + i * 44, 300, 38, a.cd > 0 ? 'rgba(60,20,20,0.7)' : 'rgba(30,60,30,0.7)', 8); ui.text(20, 327 + i * 44, `${a.vrKey || a.key}  ${a.name}${a.cd > 0 ? '  ' + Math.ceil(a.cd) : ''}`, { size: 22 }); });
  }
  buildWrist(ui) {
    const s = this.stats;
    ui.rect(0, 0, ui.W, ui.H, 'rgba(10,12,10,0.92)', 14);
    ui.text(12, 50, `⚙${s.bolts}`, { size: 40, color: '#ffcc33' });
    ui.text(12, 100, `LV ${s.level}`, { size: 34 });
    ui.bar(110, 80, 136, 16, s.frac);
    ui.text(12, 150, `BAG ${s.bag}`, { size: 30, color: '#b9c0c6' });
    if (s.mod) { ui.rect(170, 118, 80, 44, '#c15cff', 10); ui.text(210, 150, 'MOD', { size: 28, align: 'center', color: '#fff' }); }
  }
}
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
