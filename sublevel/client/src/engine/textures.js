// Procedural canvas textures: rusted metal, damaged concrete, grating, rock,
// hazard stripes, signage and handwritten notes. Generated once and cached.
import * as THREE from 'three';

const cache = new Map();
function rng(seed) { let s = seed >>> 0 || 7; return () => ((s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x6d2b79f5 >>> 0) / 4294967296); }

// Surface textures are authored in a 256px design space and rasterised at TEX_SCALE x
// (512px on medium/high quality) so they stay sharp at VR viewing distances.
let TEX_SCALE = 1;
export function setTextureScale(s) { TEX_SCALE = s; }
function canvas(w, h, scaled = false) {
  const k = scaled ? TEX_SCALE : 1;
  const c = document.createElement('canvas'); c.width = w * k; c.height = h * k;
  const g = c.getContext('2d', { willReadFrequently: true }); if (k !== 1) g.scale(k, k);
  return [c, g];
}
// fine per-pixel grain at full resolution (keeps surfaces from looking smeared up close)
function grain(c, r, amt = 10) {
  const g = c.getContext('2d'); const im = g.getImageData(0, 0, c.width, c.height); const d = im.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(im, 0, 0);
}
function tex(c, repeat = true, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
function speckle(g, w, h, r, n, colors, sizeMax = 3, alpha = 0.25) {
  for (let i = 0; i < n; i++) { g.globalAlpha = r() * alpha; g.fillStyle = colors[Math.floor(r() * colors.length)]; const s = r() * sizeMax + 0.5; g.fillRect(r() * w, r() * h, s, s); }
  g.globalAlpha = 1;
}
function blotches(g, w, h, r, n, color, rmax, alpha) {
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, rad = r() * rmax + 4;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, color.replace('A', String(alpha * (0.4 + r() * 0.6)))); gr.addColorStop(1, color.replace('A', '0'));
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
    // wrap edges for tiling
    for (const [dx, dy] of [[w, 0], [-w, 0], [0, h], [0, -h]]) { g.save(); g.translate(dx, dy); g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill(); g.restore(); }
  }
}

const GEN = {
  concrete(r) {
    const [c, g] = canvas(256, 256, SCALED);
    g.fillStyle = '#6b6862'; g.fillRect(0, 0, 256, 256);
    speckle(g, 256, 256, r, 5000, ['#504d48', '#807c74', '#5d5a55', '#8d8880'], 2.5, 0.5);
    blotches(g, 256, 256, r, 14, 'rgba(40,36,30,A)', 50, 0.35);
    blotches(g, 256, 256, r, 6, 'rgba(90,60,30,A)', 30, 0.25);
    // cracks
    g.strokeStyle = 'rgba(25,22,20,0.65)'; g.lineWidth = 1;
    for (let k = 0; k < 5; k++) { let x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 12; i++) { x += (r() - 0.5) * 22; y += (r() - 0.3) * 18; g.lineTo(x, y); } g.stroke(); }
    // form-work seams
    g.fillStyle = 'rgba(30,28,26,0.35)'; g.fillRect(0, 127, 256, 2); g.fillRect(127, 0, 2, 256);
    // water stains running down
    for (let i = 0; i < 8; i++) { const x = r() * 256; const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(30,25,15,0.35)'); gr.addColorStop(1, 'rgba(30,25,15,0)'); g.fillStyle = gr; g.fillRect(x, 0, 2 + r() * 6, 100 + r() * 156); }
    return tex(c);
  },
  metal(r) {
    const [c, g] = canvas(256, 256, SCALED);
    g.fillStyle = '#5d6266'; g.fillRect(0, 0, 256, 256);
    speckle(g, 256, 256, r, 3000, ['#4c5054', '#6d7276', '#555a5e'], 2, 0.5);
    blotches(g, 256, 256, r, 22, 'rgba(120,58,20,A)', 34, 0.55);
    blotches(g, 256, 256, r, 10, 'rgba(70,32,12,A)', 22, 0.7);
    speckle(g, 256, 256, r, 1200, ['#8a4a1c', '#5e2e10', '#a0602a'], 2, 0.6);
    // panel seams + rivets
    g.fillStyle = 'rgba(20,20,20,0.7)'; g.fillRect(0, 0, 256, 3); g.fillRect(0, 0, 3, 256);
    for (let i = 8; i < 256; i += 24) for (const [x, y] of [[i, 9], [9, i]]) { g.fillStyle = '#3b3e40'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(x - 1, y - 2, 1, 1); }
    // scratches
    g.strokeStyle = 'rgba(180,185,190,0.18)';
    for (let i = 0; i < 40; i++) { const x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 40, y + (r() - 0.5) * 8); g.stroke(); }
    return tex(c);
  },
  grate(r) {
    const [c, g] = canvas(128, 128, SCALED);
    g.fillStyle = '#070707'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 128; i += 16) { g.fillStyle = '#2e3236'; g.fillRect(i, 0, 3, 128); g.fillRect(0, i, 128, 3); g.fillStyle = 'rgba(160,165,170,0.25)'; g.fillRect(i, 0, 1, 128); g.fillRect(0, i, 128, 1); }
    blotches(g, 128, 128, r, 12, 'rgba(110,50,18,A)', 18, 0.7);
    speckle(g, 128, 128, r, 600, ['#5a2e10', '#1a1c1e'], 2, 0.5);
    return tex(c);
  },
  floor(r) {
    const [c, g] = canvas(256, 256, SCALED);
    g.fillStyle = '#4a4844'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
      g.fillStyle = `rgb(${70 + r() * 14},${68 + r() * 12},${62 + r() * 10})`; g.fillRect(x * 128 + 2, y * 128 + 2, 124, 124);
    }
    speckle(g, 256, 256, r, 4000, ['#3a3835', '#5d5a55', '#2c2a28'], 2.5, 0.5);
    blotches(g, 256, 256, r, 12, 'rgba(20,18,15,A)', 40, 0.5);
    // diamond tread pattern
    g.fillStyle = 'rgba(255,255,255,0.05)';
    for (let y = 0; y < 256; y += 12) for (let x = (y / 12) % 2 * 6; x < 256; x += 12) g.fillRect(x, y, 5, 2);
    return tex(c);
  },
  rock(r) {
    const [c, g] = canvas(256, 256, SCALED);
    g.fillStyle = '#3d3732'; g.fillRect(0, 0, 256, 256);
    blotches(g, 256, 256, r, 40, 'rgba(90,80,70,A)', 40, 0.5);
    blotches(g, 256, 256, r, 30, 'rgba(20,16,14,A)', 30, 0.6);
    speckle(g, 256, 256, r, 6000, ['#2a2522', '#5a524a', '#6e655a'], 3, 0.6);
    g.strokeStyle = 'rgba(10,8,6,0.6)'; g.lineWidth = 2;
    for (let k = 0; k < 9; k++) { let x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 8; i++) { x += (r() - 0.5) * 40; y += (r() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); }
    return tex(c);
  },
  hazard() {
    const [c, g] = canvas(128, 128, SCALED);
    g.fillStyle = '#d9a614'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#151515';
    for (let i = -128; i < 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 16, 0); g.lineTo(i + 16 + 128, 128); g.lineTo(i + 128, 128); g.fill(); }
    const r = rng(9); speckle(g, 128, 128, r, 800, ['#555', '#7a4a10', '#222'], 3, 0.5);
    return tex(c);
  },
  crate(r) {
    const [c, g] = canvas(128, 128, SCALED);
    g.fillStyle = '#5c4a32'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 128; i += 21) { g.fillStyle = `rgb(${80 + r() * 20},${62 + r() * 15},${40 + r() * 10})`; g.fillRect(0, i + 1, 128, 19); }
    g.strokeStyle = '#2e2418'; g.lineWidth = 8; g.strokeRect(4, 4, 120, 120);
    g.beginPath(); g.moveTo(4, 4); g.lineTo(124, 124); g.stroke();
    speckle(g, 128, 128, r, 1500, ['#3a2c1a', '#7a6040'], 2, 0.5);
    return tex(c);
  },
  tile(r) {
    const [c, g] = canvas(256, 256, SCALED);
    g.fillStyle = '#2a2d2c'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) for (let x = 0; x < 256; x += 32) { const v = 150 + r() * 30; g.fillStyle = `rgb(${v - 10},${v},${v - 5})`; if (r() > 0.05) g.fillRect(x + 1, y + 1, 30, 30); }
    blotches(g, 256, 256, r, 16, 'rgba(60,50,20,A)', 40, 0.5);
    blotches(g, 256, 256, r, 6, 'rgba(10,30,10,A)', 30, 0.4);
    return tex(c);
  },
  lobbyWall(r) {
    const [c, g] = canvas(256, 256, SCALED);
    g.fillStyle = '#3c4a52'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#2b353b'; g.fillRect(0, 180, 256, 76);
    g.fillStyle = '#d9a614'; g.fillRect(0, 176, 256, 6);
    speckle(g, 256, 256, r, 3000, ['#2e3a40', '#4a5860'], 2, 0.4);
    blotches(g, 256, 256, r, 6, 'rgba(20,20,20,A)', 40, 0.3);
    return tex(c);
  },
  // chipped industrial paint over rusty steel (machinery, doors, lockers). seed picks colour
  paint(r) {
    const [c, g] = canvas(256, 256, SCALED);
    const cols = ['#3f5a3a', '#7a6a1a', '#2f4a5a', '#6a2a22', '#4a4a48', '#8a5a1a'];
    const base = cols[Math.floor(r() * cols.length)];
    g.fillStyle = '#4a2e1a'; g.fillRect(0, 0, 256, 256);
    speckle(g, 256, 256, r, 2500, ['#6a3a1a', '#3a2010', '#8a4a20'], 3, 0.6);
    g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    // chips revealing rust
    for (let i = 0; i < 60; i++) { const x = r() * 256, y = r() * 256; g.fillStyle = r() < 0.5 ? '#5a3418' : '#7a4a22'; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) g.lineTo(x + (r() - 0.5) * 14, y + (r() - 0.5) * 10); g.fill(); }
    blotches(g, 256, 256, r, 18, 'rgba(20,18,14,A)', 40, 0.35);
    // rust streaks from bolts
    for (let i = 0; i < 10; i++) { const x = r() * 256, y = r() * 200; const gr = g.createLinearGradient(0, y, 0, y + 80); gr.addColorStop(0, 'rgba(120,60,20,0.6)'); gr.addColorStop(1, 'rgba(120,60,20,0)'); g.fillStyle = gr; g.fillRect(x, y, 3 + r() * 4, 80); }
    speckle(g, 256, 256, r, 3000, ['#222', '#555', base], 2, 0.3);
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, 0, 256, 2); g.fillRect(0, 128, 256, 2);
    for (let i = 10; i < 256; i += 40) { g.fillStyle = '#2a2a2a'; g.beginPath(); g.arc(i, 8, 3, 0, 7); g.arc(i, 136, 3, 0, 7); g.fill(); }
    return tex(c);
  },
  ceiling(r) { // stained acoustic tiles in a T-bar grid
    const [c, g] = canvas(256, 256, SCALED);
    g.fillStyle = '#3a3a36'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
      const v = 120 + r() * 25; g.fillStyle = `rgb(${v},${v - 4},${v - 12})`;
      if (r() < 0.12) continue; // missing tile = dark void
      g.fillRect(x * 128 + 3, y * 128 + 3, 122, 122);
    }
    speckle(g, 256, 256, r, 5000, ['#5a5850', '#7a786e', '#46443e'], 1.5, 0.5);
    blotches(g, 256, 256, r, 10, 'rgba(90,60,20,A)', 45, 0.45); // water stains
    blotches(g, 256, 256, r, 6, 'rgba(20,30,15,A)', 25, 0.4); // mould
    g.fillStyle = '#6a6a66'; g.fillRect(0, 0, 256, 3); g.fillRect(0, 0, 3, 256); g.fillRect(0, 126, 256, 3); g.fillRect(126, 0, 3, 256);
    return tex(c);
  },
  fur(r) { // dense strands, tinted by material colour (keep it light grey)
    const [c, g] = canvas(256, 256, SCALED);
    g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 9000; i++) {
      const x = r() * 256, y = r() * 256, l = 4 + r() * 9, a = Math.PI / 2 + (r() - 0.5) * 0.7, v = 90 + r() * 120 | 0;
      g.strokeStyle = `rgba(${v},${v},${v},0.55)`; g.lineWidth = 0.6 + r() * 0.8;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    blotches(g, 256, 256, r, 20, 'rgba(40,40,40,A)', 26, 0.35);
    return tex(c);
  },
  skin(r) { // leathery ape skin (palms, face)
    const [c, g] = canvas(256, 256, SCALED);
    g.fillStyle = '#8a8580'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(40,36,34,0.45)'; g.lineWidth = 0.8;
    for (let i = 0; i < 400; i++) { const x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - 0.5) * 20, y + (r() - 0.5) * 8, x + (r() - 0.5) * 30, y + (r() - 0.5) * 6); g.stroke(); }
    speckle(g, 256, 256, r, 6000, ['#6a6560', '#a09a94', '#55504c'], 1.5, 0.5);
    blotches(g, 256, 256, r, 14, 'rgba(60,40,40,A)', 30, 0.3);
    return tex(c);
  },
  hide(r) { // scarred monster hide with veins
    const [c, g] = canvas(256, 256, SCALED);
    g.fillStyle = '#7a6e66'; g.fillRect(0, 0, 256, 256);
    blotches(g, 256, 256, r, 40, 'rgba(50,30,28,A)', 30, 0.6);
    g.strokeStyle = 'rgba(70,20,30,0.55)'; g.lineWidth = 1.2;
    for (let k = 0; k < 14; k++) { let x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 10; i++) { x += (r() - 0.5) * 26; y += (r() - 0.5) * 26; g.lineTo(x, y); } g.stroke(); }
    g.strokeStyle = 'rgba(200,180,170,0.4)'; g.lineWidth = 2; // scars
    for (let k = 0; k < 6; k++) { const x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 60, y + (r() - 0.5) * 20); g.stroke(); }
    speckle(g, 256, 256, r, 7000, ['#4a3a34', '#9a8a80', '#2a1e1a'], 2, 0.5);
    return tex(c);
  },
  plaster(r) { // cracked, dirty mannequin plaster
    const [c, g] = canvas(256, 256, SCALED);
    g.fillStyle = '#d6cfc2'; g.fillRect(0, 0, 256, 256);
    blotches(g, 256, 256, r, 20, 'rgba(110,90,70,A)', 35, 0.4);
    g.strokeStyle = 'rgba(40,30,25,0.8)'; g.lineWidth = 1;
    for (let k = 0; k < 10; k++) { let x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 9; i++) { x += (r() - 0.5) * 30; y += (r() - 0.2) * 22; g.lineTo(x, y); if (r() < 0.3) { g.moveTo(x, y); } } g.stroke(); }
    blotches(g, 256, 256, r, 4, 'rgba(90,10,10,A)', 18, 0.45); // old stains
    speckle(g, 256, 256, r, 3000, ['#a89f90', '#eee6d8', '#8a8070'], 1.5, 0.4);
    return tex(c);
  },
  eel(r) { // wet scaled skin
    const [c, g] = canvas(256, 256, SCALED);
    g.fillStyle = '#26332e'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256 + 16; y += 12) for (let x = (y / 12 % 2) * 8; x < 256 + 16; x += 16) {
      const v = 40 + r() * 35 | 0; g.fillStyle = `rgb(${v - 10},${v + 8},${v})`; g.beginPath(); g.ellipse(x, y, 9, 7, 0, 0, Math.PI); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 1; g.stroke();
    }
    blotches(g, 256, 256, r, 16, 'rgba(10,20,14,A)', 35, 0.6);
    speckle(g, 256, 256, r, 1500, ['#7a9a8a', '#0a120e'], 1.5, 0.5);
    return tex(c);
  },
  wood(r) {
    const [c, g] = canvas(128, 256, SCALED);
    g.fillStyle = '#6a4a2a'; g.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 70; i++) { const x = r() * 128; const v = 60 + r() * 50 | 0; g.strokeStyle = `rgba(${v + 20},${v},${v - 25},0.6)`; g.lineWidth = 0.5 + r() * 2; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + (r() - 0.5) * 10, 80, x + (r() - 0.5) * 10, 170, x + (r() - 0.5) * 6, 256); g.stroke(); }
    for (let i = 0; i < 3; i++) { const x = r() * 128, y = r() * 256; g.fillStyle = 'rgba(40,24,10,0.7)'; g.beginPath(); g.ellipse(x, y, 4, 9, 0, 0, 7); g.fill(); }
    blotches(g, 128, 256, r, 8, 'rgba(20,14,8,A)', 30, 0.5);
    return tex(c);
  },
  cloth(r) { // canvas / backpack weave
    const [c, g] = canvas(128, 128, SCALED);
    g.fillStyle = '#7a6a48'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 128; i += 2) { g.fillStyle = `rgba(0,0,0,${0.08 + r() * 0.08})`; g.fillRect(i, 0, 1, 128); g.fillStyle = `rgba(255,255,255,${0.04 + r() * 0.05})`; g.fillRect(0, i, 128, 1); }
    blotches(g, 128, 128, r, 10, 'rgba(30,22,12,A)', 25, 0.5);
    return tex(c);
  },
  rubber(r) {
    const [c, g] = canvas(128, 128, SCALED);
    g.fillStyle = '#1c1c1c'; g.fillRect(0, 0, 128, 128);
    speckle(g, 128, 128, r, 2000, ['#2a2a2a', '#111'], 2, 0.6);
    blotches(g, 128, 128, r, 6, 'rgba(70,60,50,A)', 20, 0.3);
    return tex(c);
  },
};

export function getTexture(name, seed = 1) {
  const key = name + seed + '@' + TEX_SCALE;
  if (!cache.has(key)) {
    SCALED = true; const r = rng(seed * 7919 + name.length);
    const t = GEN[name](r); SCALED = false;
    if (TEX_SCALE > 1 && !NO_GRAIN.has(name)) { grain(t.image, r, 9); t.needsUpdate = true; }
    t.userData.name = name; t.userData.seed = seed;
    cache.set(key, t);
  }
  return cache.get(key);
}
export function hasTexture(name) { return !!GEN[name]; }
const NO_GRAIN = new Set(['hazard']);
let SCALED = false;

// Text signage (non-repeating)
export function signTexture(lines, opts = {}) {
  const w = opts.w || 512, h = opts.h || 256;
  const [c, g] = canvas(w, h);
  const r = rng(lines.join('').length * 13 + 5);
  g.fillStyle = opts.bg || '#c9b21c'; g.fillRect(0, 0, w, h);
  if (opts.stripes) { g.fillStyle = '#111'; for (let i = -h; i < w; i += 40) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 20, 0); g.lineTo(i + 20 + 30, 30); g.lineTo(i + 30, 30); g.fill(); } }
  g.strokeStyle = opts.border || '#111'; g.lineWidth = 12; g.strokeRect(10, 10, w - 20, h - 20);
  g.fillStyle = opts.fg || '#111'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const fs = opts.size || Math.min(72, (h - 60) / lines.length * 0.8);
  g.font = `900 ${fs}px Impact, "Arial Black", sans-serif`;
  lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * fs * 1.15 + (opts.stripes ? 12 : 0)));
  // grime
  blotches(g, w, h, r, 10, 'rgba(60,35,10,A)', 60, 0.45);
  speckle(g, w, h, r, 2500, ['#3a2a10', '#111', '#6a4a20'], 3, 0.35);
  return tex(c, false);
}

export function noteTexture(title, body) {
  const [c, g] = canvas(256, 320);
  const r = rng(body.length + 3);
  g.fillStyle = '#d8d0b4'; g.fillRect(0, 0, 256, 320);
  blotches(g, 256, 320, r, 8, 'rgba(120,90,40,A)', 50, 0.35);
  g.fillStyle = 'rgba(80,60,40,0.25)'; for (let y = 50; y < 320; y += 22) g.fillRect(14, y, 228, 1);
  g.fillStyle = '#2a1e12'; g.font = 'bold 20px "Courier New", monospace'; g.fillText(title, 16, 32);
  g.font = '15px "Courier New", monospace';
  const words = body.split(' '); let line = '', y = 66;
  for (const w of words) { if ((line + w).length > 24) { g.fillText(line, 16, y); y += 22; line = ''; } line += w + ' '; }
  g.fillText(line, 16, y);
  g.fillStyle = 'rgba(120,20,10,0.5)'; g.beginPath(); g.arc(200, 280, 18, 0, 7); g.fill(); // stain
  return tex(c, false);
}

export function screenTexture(lines, color = '#41ff7a') {
  const [c, g] = canvas(256, 192);
  g.fillStyle = '#031208'; g.fillRect(0, 0, 256, 192);
  g.fillStyle = color; g.font = '14px monospace';
  lines.forEach((l, i) => g.fillText(l, 10, 22 + i * 18));
  g.fillStyle = 'rgba(0,0,0,0.3)'; for (let y = 0; y < 192; y += 3) g.fillRect(0, y, 256, 1);
  return tex(c, false);
}
