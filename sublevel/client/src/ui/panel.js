// World-space canvas panels usable with VR hands (finger poke), controller
// laser + trigger, or desktop crosshair + click.
import * as THREE from 'three';
import { audio } from '../engine/audio.js';

export const THEME = {
  bg: 'rgba(12,14,13,0.94)', panel: '#1b1f1d', edge: '#d9a614', text: '#e8e2d0', dim: '#8d8a80',
  btn: '#2c3330', btnHi: '#3f4a44', btnOn: '#d9a614', btnTextOn: '#111', bad: '#d8333a', good: '#5fd36b', mod: '#c15cff',
};

export class Panel {
  constructor(w = 1.2, h = 0.8, px = 900, opts = {}) {
    this.w = w; this.h = h;
    this.cw = px; this.ch = Math.round(px * h / w);
    this.canvas = document.createElement('canvas'); this.canvas.width = this.cw; this.canvas.height = this.ch;
    this.g = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthTest: opts.depthTest ?? true, side: THREE.DoubleSide }));
    if (opts.renderOrder) this.mesh.renderOrder = opts.renderOrder;
    this.mesh.userData.panel = this;
    this.els = []; this.hover = null; this.dirty = true; this.visible = true; this.interactive = opts.interactive !== false;
    this.builder = null; this.theme = opts.theme || THEME; this.pressCool = 0;
    this.hoverId = null; this.hoverT = 0; this.pressId = null; this.pressT = 0;
  }
  setBuilder(fn) { this.builder = fn; this.refresh(); }
  refresh() { this.dirty = true; }
  show(v) { this.visible = v; this.mesh.visible = v; }

  draw() {
    if (!this.dirty) return;
    this.dirty = false;
    this.els = [];
    const ui = new UIBuilder(this);
    this.builder?.(ui);
    const g = this.g, T = this.theme;
    g.clearRect(0, 0, this.cw, this.ch);
    if (!ui.noBg) {
      g.fillStyle = ui.bg || T.bg; roundRect(g, 4, 4, this.cw - 8, this.ch - 8, 26); g.fill();
      g.strokeStyle = ui.edge || T.edge; g.lineWidth = 6; roundRect(g, 4, 4, this.cw - 8, this.ch - 8, 26); g.stroke();
    }
    for (const e of ui.ops) e(g);
    for (const b of this.els) {
      const hov = this.hoverId === b.id && b.enabled;
      const hk = hov ? this.hoverT : 0;                                  // 0..1 hover ease-in
      const pk = this.pressId === b.id ? Math.sin(Math.min(1, this.pressT) * Math.PI) : 0; // press bump
      const inset = pk * 5 - hk * 2;
      const x = b.x + inset, y = b.y + inset + pk * 3, w = b.w - inset * 2, h = b.h - inset * 2;
      // drop shadow (shrinks when pressed)
      if (b.enabled) { g.fillStyle = `rgba(0,0,0,${0.45 - pk * 0.3})`; roundRect(g, x + 3, y + 6 - pk * 4, w, h, 14); g.fill(); }
      const base = b.active ? (b.color || T.btnOn) : !b.enabled ? '#1a1c1b' : (b.bg || T.btn);
      const grad = g.createLinearGradient(0, y, 0, y + h);
      grad.addColorStop(0, shade(base, 0.18 + hk * 0.22 + pk * 0.3)); grad.addColorStop(1, shade(base, -0.18 + hk * 0.1));
      g.fillStyle = grad; roundRect(g, x, y, w, h, 14); g.fill();
      // bevel highlight
      if (b.enabled) { g.strokeStyle = `rgba(255,255,255,${0.12 + hk * 0.15})`; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 14, y + 2); g.lineTo(x + w - 14, y + 2); g.stroke(); }
      if (hov) { g.save(); g.shadowColor = T.edge; g.shadowBlur = 18 * hk; g.strokeStyle = T.edge; g.lineWidth = 3 + hk * 2; roundRect(g, x, y, w, h, 14); g.stroke(); g.restore(); }
      else { g.strokeStyle = b.active ? '#fff' : 'rgba(255,255,255,0.12)'; g.lineWidth = 2; roundRect(g, x, y, w, h, 14); g.stroke(); }
      if (pk > 0) { g.fillStyle = `rgba(255,240,200,${pk * 0.35})`; roundRect(g, x, y, w, h, 14); g.fill(); }
      g.fillStyle = b.active ? (b.textColor || T.btnTextOn) : b.enabled ? (b.textColor || T.text) : '#555';
      const fs = (b.size || 30) * (1 + hk * 0.04 - pk * 0.05);
      g.font = `bold ${fs}px Impact, "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const lines = String(b.label).split('\n');
      lines.forEach((l, i) => g.fillText(l, x + w / 2, y + h / 2 + (i - (lines.length - 1) / 2) * (b.size || 30) * 1.1));
      if (b.locked) { drawLock(g, x + w - 34, y + 10, 22); }
    }
    this.tex.needsUpdate = true;
  }

  // local hit test from a world point; returns {btn, z}
  localPoint(world) {
    const p = this.mesh.worldToLocal(world.clone());
    return { x: (p.x / this.w + 0.5) * this.cw, y: (0.5 - p.y / this.h) * this.ch, z: p.z };
  }
  // per-frame hover/press animation; only redraws while something is animating
  animate(dt, newHover) {
    const id = newHover?.id ?? null;
    if (id !== this.hoverId) { this.hoverId = id; this.hoverT = 0; this.dirty = true; if (id != null) { audio.play('ui_hover', { vol: 0.5 }); return true; } }
    if (this.hoverId != null && this.hoverT < 1) { this.hoverT = Math.min(1, this.hoverT + dt * 7); this.dirty = true; }
    if (this.pressT > 0) { this.pressT += dt * 5; if (this.pressT >= 1) { this.pressT = 0; this.pressId = null; } this.dirty = true; }
    return false;
  }
  buttonAt(x, y) { for (const b of this.els) if (b.enabled && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b; return null; }
  press(b) {
    if (!b || !b.enabled || this.pressCool > 0) return;
    this.pressCool = 0.25;
    this.pressId = b.id; this.pressT = 0.001;
    audio.play('ui_press', { vol: 0.7 });
    b.onClick?.();
    this.refresh();
  }
}

class UIBuilder {
  constructor(panel) { this.p = panel; this.ops = []; this.W = panel.cw; this.H = panel.ch; this.T = panel.theme; }
  text(x, y, str, o = {}) {
    this.ops.push((g) => {
      g.fillStyle = o.color || this.T.text; g.font = `${o.bold === false ? '' : 'bold '}${o.size || 28}px ${o.mono ? 'monospace' : 'Impact, "Arial Black", sans-serif'}`;
      g.textAlign = o.align || 'left'; g.textBaseline = 'alphabetic';
      if (o.wrap) {
        const words = String(str).split(' '); let line = '', yy = y;
        for (const w of words) { if (g.measureText(line + w).width > o.wrap) { g.fillText(line, x, yy); yy += (o.size || 28) * 1.25; line = ''; } line += w + ' '; }
        g.fillText(line, x, yy);
      } else g.fillText(str, x, y);
    });
  }
  title(str, sub) {
    this.rect(0, 0, this.W, 92, 'rgba(217,166,20,0.12)');
    this.text(this.W / 2, 62, str, { size: 52, align: 'center', color: this.T.edge });
    if (sub) this.text(this.W / 2, 122, sub, { size: 24, align: 'center', color: this.T.dim, bold: false });
  }
  rect(x, y, w, h, color, r = 0) { this.ops.push((g) => { g.fillStyle = color; if (r) { roundRect(g, x, y, w, h, r); g.fill(); } else g.fillRect(x, y, w, h); }); }
  bar(x, y, w, h, frac, color = '#d9a614', bg = '#222') { this.rect(x, y, w, h, bg, h / 2); this.rect(x, y, Math.max(h, w * Math.max(0, Math.min(1, frac))), h, color, h / 2); }
  lock(x, y, s = 40) { this.ops.push((g) => drawLock(g, x, y, s)); }
  custom(fn) { this.ops.push(fn); }
  button(x, y, w, h, label, onClick, o = {}) { const b = { x, y, w, h, label, onClick, enabled: o.enabled !== false, active: !!o.active, color: o.color, bg: o.bg, textColor: o.textColor, size: o.size, locked: o.locked, id: o.id || label }; this.p.els.push(b); return b; }
}

function shade(c, k) {
  const col = new THREE.Color(c.startsWith?.('#') ? c : '#2c3330');
  if (k >= 0) col.lerp(new THREE.Color(1, 1, 1), k); else col.multiplyScalar(1 + k);
  return '#' + col.getHexString();
}
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function drawLock(g, x, y, s) {
  g.save(); g.fillStyle = '#c8c2b0'; g.strokeStyle = '#c8c2b0'; g.lineWidth = s * 0.14;
  g.beginPath(); g.arc(x + s / 2, y + s * 0.42, s * 0.28, Math.PI, 0); g.stroke();
  g.fillRect(x + s * 0.12, y + s * 0.42, s * 0.76, s * 0.55);
  g.fillStyle = '#333'; g.fillRect(x + s * 0.45, y + s * 0.55, s * 0.1, s * 0.25); g.restore();
}

// Interaction manager -----------------------------------------------------------
export class UIManager {
  constructor(game) {
    this.game = game; this.panels = new Set();
    this.raycaster = new THREE.Raycaster();
    this.lasers = [0, 1].map(() => {
      const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]);
      const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffd040, transparent: true, opacity: 0.8 }));
      l.visible = false; l.frustumCulled = false; game.scene.add(l); return l;
    });
    this.dot = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe080, depthTest: false })); this.dot.renderOrder = 999; game.scene.add(this.dot);
    this.prevZ = [new Map(), new Map()];
    this.consumedClick = false;
  }
  add(p) { this.panels.add(p); return p; }
  remove(p) { this.panels.delete(p); }
  clear() { this.panels.clear(); }
  activePanels() { return [...this.panels].filter(p => p.visible && p.interactive && isShown(p.mesh)); }

  update(dt) {
    const inp = this.game.input;
    this.consumedClick = false;
    const meshes = this.activePanels().map(p => p.mesh);
    for (const p of this.panels) { p.pressCool = Math.max(0, p.pressCool - dt); if (p.visible) p.draw(); }
    for (const p of this.panels) p.hover = null;
    this.dot.visible = false;
    this._scan(meshes, inp);
    for (const p of this.panels) if (p.animate(dt, p.hover) && inp.xr) this.hoverHand?.pulse(0.15, 8);
  }
  _scan(meshes, inp) {
    this.hoverHand = null;
    if (!meshes.length) { this.lasers.forEach(l => l.visible = false); return; }
    if (inp.xr) {
      for (let i = 0; i < 2; i++) {
        const h = inp.hands[i]; const laser = this.lasers[i]; laser.visible = false;
        if (!h.present) continue;
        // finger poke
        const tip = this.game.player.fingerTip(i);
        for (const m of meshes) {
          const p = m.userData.panel; const lp = p.localPoint(tip);
          const prev = this.prevZ[i].get(p); this.prevZ[i].set(p, lp.z);
          if (lp.x < 0 || lp.x > p.cw || lp.y < 0 || lp.y > p.ch || Math.abs(lp.z) > 0.08) continue;
          const b = p.buttonAt(lp.x, lp.y);
          if (b) { p.hover = b; this.hoverHand = h; }
          if (prev !== undefined && prev > 0.004 && lp.z <= 0.004 && b) { p.press(b); h.pulse(0.6, 30); }
        }
        // laser
        const { origin, dir } = inp.aimRay(i);
        this.raycaster.set(origin, dir);
        const hit = this.raycaster.intersectObjects(meshes, false)[0];
        if (hit && hit.distance > 0.12) {
          laser.visible = true;
          laser.geometry.setFromPoints([origin, hit.point]);
          this.dot.visible = true; this.dot.position.copy(hit.point);
          const p = hit.object.userData.panel; const lp = p.localPoint(hit.point); const b = p.buttonAt(lp.x, lp.y);
          if (b) { p.hover = b; this.hoverHand = h; if (h.down('trigger')) { p.press(b); h.pulse(0.5, 25); } }
        }
      }
    } else {
      const { origin, dir } = inp.aimRay();
      this.raycaster.set(origin, dir);
      const hit = this.raycaster.intersectObjects(meshes, false)[0];
      if (hit && hit.distance < 6) {
        const p = hit.object.userData.panel; const lp = p.localPoint(hit.point); const b = p.buttonAt(lp.x, lp.y);
        if (b) { p.hover = b; this.game.hud.crosshairHot(true); if (inp.click()) { p.press(b); this.consumedClick = true; } }
        else this.game.hud.crosshairHot(false);
        if (inp.click()) this.consumedClick = true;
      } else this.game.hud.crosshairHot(false);
    }
  }
  // test/automation hook: click a button by label on any visible panel
  clickLabel(label) {
    for (const p of this.panels) { if (!p.visible) continue; p.draw(); const b = p.els.find(e => String(e.label).replace('\n', ' ') === label || e.id === label); if (b && b.enabled) { p.pressCool = 0; p.press(b); p.draw(); return true; } }
    return false;
  }
  labels() { const out = []; for (const p of this.panels) if (p.visible) { p.draw(); out.push(...p.els.filter(e => e.enabled).map(e => String(e.label).replace('\n', ' '))); } return out; }
}
function isShown(o) { while (o) { if (!o.visible) return false; o = o.parent; } return true; }
