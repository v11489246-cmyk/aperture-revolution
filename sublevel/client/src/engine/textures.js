// Procedural canvas textures: rusted metal, damaged concrete, grating, rock,
// hazard stripes, signage and handwritten notes. Generated once and cached.
import * as THREE from 'three';

const cache = new Map();
function rng(seed) { let s = seed >>> 0 || 7; return () => ((s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x6d2b79f5 >>> 0) / 4294967296); }

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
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
    const [c, g] = canvas(256, 256);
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
    const [c, g] = canvas(256, 256);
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
    const [c, g] = canvas(128, 128);
    g.fillStyle = '#1a1a1a'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 128; i += 16) { g.fillStyle = '#555b60'; g.fillRect(i, 0, 4, 128); g.fillRect(0, i, 128, 4); }
    blotches(g, 128, 128, r, 10, 'rgba(120,58,20,A)', 18, 0.6);
    speckle(g, 128, 128, r, 600, ['#7a3e16', '#3a3e40'], 2, 0.5);
    return tex(c);
  },
  floor(r) {
    const [c, g] = canvas(256, 256);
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
    const [c, g] = canvas(256, 256);
    g.fillStyle = '#3d3732'; g.fillRect(0, 0, 256, 256);
    blotches(g, 256, 256, r, 40, 'rgba(90,80,70,A)', 40, 0.5);
    blotches(g, 256, 256, r, 30, 'rgba(20,16,14,A)', 30, 0.6);
    speckle(g, 256, 256, r, 6000, ['#2a2522', '#5a524a', '#6e655a'], 3, 0.6);
    g.strokeStyle = 'rgba(10,8,6,0.6)'; g.lineWidth = 2;
    for (let k = 0; k < 9; k++) { let x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 8; i++) { x += (r() - 0.5) * 40; y += (r() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); }
    return tex(c);
  },
  hazard() {
    const [c, g] = canvas(128, 128);
    g.fillStyle = '#d9a614'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#151515';
    for (let i = -128; i < 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 16, 0); g.lineTo(i + 16 + 128, 128); g.lineTo(i + 128, 128); g.fill(); }
    const r = rng(9); speckle(g, 128, 128, r, 800, ['#555', '#7a4a10', '#222'], 3, 0.5);
    return tex(c);
  },
  crate(r) {
    const [c, g] = canvas(128, 128);
    g.fillStyle = '#5c4a32'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 128; i += 21) { g.fillStyle = `rgb(${80 + r() * 20},${62 + r() * 15},${40 + r() * 10})`; g.fillRect(0, i + 1, 128, 19); }
    g.strokeStyle = '#2e2418'; g.lineWidth = 8; g.strokeRect(4, 4, 120, 120);
    g.beginPath(); g.moveTo(4, 4); g.lineTo(124, 124); g.stroke();
    speckle(g, 128, 128, r, 1500, ['#3a2c1a', '#7a6040'], 2, 0.5);
    return tex(c);
  },
  tile(r) {
    const [c, g] = canvas(256, 256);
    g.fillStyle = '#2a2d2c'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) for (let x = 0; x < 256; x += 32) { const v = 150 + r() * 30; g.fillStyle = `rgb(${v - 10},${v},${v - 5})`; if (r() > 0.05) g.fillRect(x + 1, y + 1, 30, 30); }
    blotches(g, 256, 256, r, 16, 'rgba(60,50,20,A)', 40, 0.5);
    blotches(g, 256, 256, r, 6, 'rgba(10,30,10,A)', 30, 0.4);
    return tex(c);
  },
  lobbyWall(r) {
    const [c, g] = canvas(256, 256);
    g.fillStyle = '#3c4a52'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#2b353b'; g.fillRect(0, 180, 256, 76);
    g.fillStyle = '#d9a614'; g.fillRect(0, 176, 256, 6);
    speckle(g, 256, 256, r, 3000, ['#2e3a40', '#4a5860'], 2, 0.4);
    blotches(g, 256, 256, r, 6, 'rgba(20,20,20,A)', 40, 0.3);
    return tex(c);
  },
};

export function getTexture(name, seed = 1) {
  const key = name + seed;
  if (!cache.has(key)) cache.set(key, GEN[name](rng(seed * 7919 + name.length)));
  return cache.get(key);
}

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
