// Small procedural canvas textures (original artwork, generated at load; 128-256px to save memory).
import * as THREE from 'three';

function canvasTex(size, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); draw(g, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 2;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
function speckle(g, s, n, alpha, light = false) {
  for (let i = 0; i < n; i++) {
    const v = light ? 255 : 0;
    g.fillStyle = `rgba(${v},${v},${v},${Math.random() * alpha})`;
    g.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
}

// One texture tile == 2m x 2m of surface (UVs are world-space / 2).
export function makeTextures() {
  // Portal-able panels: big, bright, slightly bevelled squares with thin dark seams - the surface
  // should read as "you can shoot this" from across a room.
  const white = canvasTex(256, (g, s) => {
    const h = s / 2;
    for (let py = 0; py < 2; py++) for (let px = 0; px < 2; px++) {
      const x = px * h, y = py * h;
      const grad = g.createLinearGradient(x, y, x + h, y + h);
      const tint = 238 - ((px + py * 2) * 7) % 10;
      grad.addColorStop(0, `rgb(${tint + 8},${tint + 9},${tint + 9})`); grad.addColorStop(1, `rgb(${tint - 10},${tint - 9},${tint - 8})`);
      g.fillStyle = grad; g.fillRect(x, y, h, h);
      g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x + 3, y + 3, h - 6, 2); g.fillRect(x + 3, y + 3, 2, h - 6);
      g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(x + 3, y + h - 5, h - 6, 2); g.fillRect(x + h - 5, y + 3, 2, h - 6);
    }
    speckle(g, s, 500, 0.035);
    g.fillStyle = '#5e6569';
    for (let i = 0; i <= 2; i++) { g.fillRect(i * h - 1.5, 0, 3, s); g.fillRect(0, i * h - 1.5, s, 3); }
  });
  // Non-portal surfaces: dark charcoal plating with vertical seams and vent slots.
  const metal = canvasTex(256, (g, s) => {
    g.fillStyle = '#30363a'; g.fillRect(0, 0, s, s);
    speckle(g, s, 1400, 0.14); speckle(g, s, 500, 0.04, true);
    for (let x = 0; x < s; x += 64) {
      const grad = g.createLinearGradient(x, 0, x + 64, 0);
      grad.addColorStop(0, 'rgba(255,255,255,.05)'); grad.addColorStop(0.5, 'rgba(255,255,255,0)'); grad.addColorStop(1, 'rgba(0,0,0,.12)');
      g.fillStyle = grad; g.fillRect(x, 0, 64, s);
      g.fillStyle = '#1b1f22'; g.fillRect(x, 0, 3, s);
    }
    g.fillStyle = '#1b1f22'; g.fillRect(0, s / 2 - 2, s, 4);
    g.fillStyle = '#4a5358';
    for (let x = 0; x < s; x += 64) for (const y of [10, s / 2 + 10]) { g.fillRect(x + 8, y, 4, 4); g.fillRect(x + 52, y, 4, 4); }
    g.fillStyle = '#15191b';
    for (let k = 0; k < 5; k++) g.fillRect(150, 200 + k * 9, 40, 4);
  });
  const floor = canvasTex(256, (g, s) => {
    g.fillStyle = '#3d4448'; g.fillRect(0, 0, s, s);
    speckle(g, s, 2400, 0.12); speckle(g, s, 400, 0.05, true);
    g.strokeStyle = '#25292c'; g.lineWidth = 4;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * s / 4, 0); g.lineTo(i * s / 4, s); g.stroke(); g.beginPath(); g.moveTo(0, i * s / 4); g.lineTo(s, i * s / 4); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 1;
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(i * s / 4 + 3, 3); g.lineTo(i * s / 4 + s / 4 - 3, 3); g.stroke(); }
  });
  const whiteFloor = canvasTex(256, (g, s) => {
    g.fillStyle = '#dadddb'; g.fillRect(0, 0, s, s);
    speckle(g, s, 900, 0.07);
    const q = s / 4;
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = `rgba(0,0,0,${((x + y) % 2) * 0.03})`; g.fillRect(x * q, y * q, q, q); }
    g.fillStyle = '#7d8487';
    for (let i = 0; i <= 4; i++) { g.fillRect(i * q - 1.5, 0, 3, s); g.fillRect(0, i * q - 1.5, s, 3); }
  });
  const hazard = canvasTex(128, (g, s) => {
    g.fillStyle = '#d8a31c'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#222';
    for (let i = -s; i < s * 2; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 16, 0); g.lineTo(i + 16 - s, s); g.lineTo(i - s, s); g.fill(); }
  });
  const cube = canvasTex(128, (g, s) => {
    g.fillStyle = '#8f9599'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#c3c8ca'; g.fillRect(12, 12, s - 24, s - 24);
    g.fillStyle = '#555c60'; g.fillRect(0, 0, 18, 18); g.fillRect(s - 18, 0, 18, 18); g.fillRect(0, s - 18, 18, 18); g.fillRect(s - 18, s - 18, 18, 18);
    g.strokeStyle = '#6b7276'; g.lineWidth = 6; g.beginPath(); g.arc(s / 2, s / 2, 26, 0, 7); g.stroke();
    g.fillStyle = '#4fa6d6'; g.beginPath(); g.arc(s / 2, s / 2, 12, 0, 7); g.fill();
  }, false);
  const panelSign = canvasTex(256, (g, s) => {
    g.fillStyle = '#e9ebe8'; g.fillRect(0, 0, s, s);
  }, false);
  return { white, metal, floor, whiteFloor, hazard, cube, panelSign };
}

// Text sign texture for chamber placards.
export function signTexture(lines, accent = '#e0782f') {
  return canvasTex(256, (g, s) => {
    g.fillStyle = '#eceeeb'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#20262a'; g.fillRect(14, 14, s - 28, 6);
    g.font = 'bold 96px Arial'; g.fillText(lines[0], 18, 112);
    g.font = 'bold 20px Arial'; g.fillStyle = '#454c50'; g.fillText(lines[1] || '', 20, 150);
    g.fillStyle = accent; g.fillRect(14, s - 70, s - 28, 4);
    g.font = '16px Arial'; g.fillStyle = '#20262a'; g.fillText(lines[2] || '', 20, s - 40);
    g.fillText(lines[3] || '', 20, s - 20);
  }, false);
}

// ---------------------------------------------------------------- area themes
// Each theme gets its own variants of the four structural surfaces. Generated lazily, cached.
const themeCache = new Map();
function rnd(seed) { let s = seed; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }

function tiles(g, s, n, base, seam, opts = {}) {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  speckle(g, s, opts.speckle ?? 900, opts.speckleA ?? 0.06);
  const step = s / n;
  if (opts.vary) { const r = rnd(opts.seed || 7); for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) { g.fillStyle = `rgba(${opts.vary},${r() * 0.12})`; g.fillRect(x * step, y * step, step, step); } }
  g.strokeStyle = seam; g.lineWidth = opts.seamW ?? 3;
  for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * step, 0); g.lineTo(i * step, s); g.stroke(); g.beginPath(); g.moveTo(0, i * step); g.lineTo(s, i * step); g.stroke(); }
}
function stains(g, s, n, color, maxR, seed = 3) {
  const r = rnd(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * s, y = r() * s, rad = 4 + r() * maxR;
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    grd.addColorStop(0, color); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
}
function cracks(g, s, n, seed = 5) {
  const r = rnd(seed);
  g.strokeStyle = 'rgba(40,40,40,.55)'; g.lineWidth = 1;
  for (let i = 0; i < n; i++) {
    let x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 30; y += (r() - 0.5) * 30; g.lineTo(x, y); }
    g.stroke();
  }
}
function drips(g, s, n, color, seed = 9) {
  const r = rnd(seed);
  g.fillStyle = color;
  for (let i = 0; i < n; i++) { const x = r() * s; g.fillRect(x, 0, 1 + r() * 2, 20 + r() * s * 0.6); }
}

const THEME_TEX = {
  clean: null, // uses the original textures
  old: {
    white: (g, s) => { tiles(g, s, 4, '#d9cfb4', '#8a7f68', { vary: '120,90,40', speckleA: 0.08 }); stains(g, s, 6, 'rgba(120,90,40,.18)', 30); },
    wfloor: (g, s) => { tiles(g, s, 4, '#c8bfa6', '#7a705c', { vary: '90,70,30' }); },
    metal: (g, s) => { g.fillStyle = '#4c5a4f'; g.fillRect(0, 0, s, s); speckle(g, s, 1500, 0.15); g.fillStyle = '#3a453c'; for (let x = 0; x < s; x += 64) g.fillRect(x, 0, 4, s); g.fillStyle = '#6f7d72'; for (let y = 12; y < s; y += 48) for (let x = 10; x < s; x += 64) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } stains(g, s, 5, 'rgba(110,70,30,.25)', 26); },
    floor: (g, s) => { const n = 8, st = s / n; for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) { g.fillStyle = (x + y) % 2 ? '#3b3a35' : '#6b675b'; g.fillRect(x * st, y * st, st, st); } speckle(g, s, 1800, 0.14); stains(g, s, 8, 'rgba(20,15,5,.3)', 30); },
  },
  damaged: {
    white: (g, s) => { tiles(g, s, 2, '#cfd0cb', '#868b8c', { speckleA: 0.1 }); stains(g, s, 10, 'rgba(70,60,40,.3)', 40); cracks(g, s, 6); drips(g, s, 10, 'rgba(80,60,30,.15)'); },
    wfloor: (g, s) => { tiles(g, s, 4, '#b8b9b2', '#7b8081'); stains(g, s, 10, 'rgba(50,40,20,.28)', 34); cracks(g, s, 4, 8); },
    metal: (g, s) => { g.fillStyle = '#3c3a36'; g.fillRect(0, 0, s, s); speckle(g, s, 2000, 0.2); stains(g, s, 14, 'rgba(140,80,30,.35)', 34); drips(g, s, 14, 'rgba(120,60,20,.25)'); g.fillStyle = '#2a2826'; for (let y = 0; y < s; y += 32) g.fillRect(0, y, s, 3); },
    floor: (g, s) => { tiles(g, s, 4, '#4f5251', '#2f3233', { speckle: 2400, speckleA: 0.18 }); stains(g, s, 12, 'rgba(10,10,5,.4)', 40); cracks(g, s, 8, 11); },
  },
  maintenance: {
    white: (g, s) => { tiles(g, s, 2, '#d3d6d2', '#8d9496'); stains(g, s, 4, 'rgba(60,60,40,.18)', 30); },
    wfloor: (g, s) => { tiles(g, s, 4, '#bfc2bd', '#808688'); },
    metal: (g, s) => { g.fillStyle = '#6a6a64'; g.fillRect(0, 0, s, s); speckle(g, s, 3000, 0.15); speckle(g, s, 1500, 0.08, true); g.strokeStyle = 'rgba(40,40,40,.4)'; g.lineWidth = 2; for (let y = 0; y < s; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(s, y); g.stroke(); } stains(g, s, 8, 'rgba(30,30,20,.3)', 40); },
    floor: (g, s) => { g.fillStyle = '#25292b'; g.fillRect(0, 0, s, s); g.fillStyle = '#596166'; for (let i = 0; i < s; i += 16) { g.fillRect(i, 0, 5, s); g.fillRect(0, i, s, 5); } speckle(g, s, 800, 0.2); },
  },
  industrial: {
    white: (g, s) => { tiles(g, s, 2, '#cbccc6', '#7d8183'); stains(g, s, 8, 'rgba(90,60,30,.25)', 34); drips(g, s, 8, 'rgba(90,50,20,.2)'); },
    wfloor: (g, s) => { tiles(g, s, 4, '#b2b3ab', '#74797a'); stains(g, s, 6, 'rgba(60,40,20,.3)', 30); },
    metal: (g, s) => { g.fillStyle = '#5a3f2c'; g.fillRect(0, 0, s, s); speckle(g, s, 2500, 0.25); stains(g, s, 18, 'rgba(170,90,40,.35)', 30); stains(g, s, 10, 'rgba(20,10,5,.4)', 40, 7); g.fillStyle = 'rgba(30,20,10,.6)'; for (let x = 0; x < s; x += 85) g.fillRect(x, 0, 5, s); },
    floor: (g, s) => { g.fillStyle = '#3b3e40'; g.fillRect(0, 0, s, s); speckle(g, s, 2000, 0.2); g.strokeStyle = '#2a2c2e'; g.lineWidth = 2; for (let y = 0; y < s; y += 16) for (let x = (y / 16 % 2) * 16; x < s; x += 32) { g.beginPath(); g.moveTo(x, y + 4); g.lineTo(x + 10, y + 12); g.stroke(); } stains(g, s, 8, 'rgba(10,8,5,.4)', 40); },
  },
  experimental: {
    white: (g, s) => { tiles(g, s, 2, '#f1f4f6', '#9fb3bf', { seamW: 2 }); g.strokeStyle = 'rgba(80,200,255,.35)'; g.lineWidth = 1; g.strokeRect(6, 6, s / 2 - 12, s / 2 - 12); },
    wfloor: (g, s) => { tiles(g, s, 4, '#dfe5e8', '#93a6b0', { seamW: 2 }); },
    metal: (g, s) => { g.fillStyle = '#1d2329'; g.fillRect(0, 0, s, s); speckle(g, s, 600, 0.1, true); g.fillStyle = 'rgba(90,210,255,.55)'; for (let y = 0; y < s; y += 64) g.fillRect(0, y, s, 2); for (let x = 0; x < s; x += 128) g.fillRect(x, 0, 2, s); },
    floor: (g, s) => { tiles(g, s, 4, '#2a3138', '#151a1e', { speckle: 600, speckleA: 0.1 }); },
  },
  finale: {
    white: (g, s) => { tiles(g, s, 2, '#d6d9da', '#7f8b92'); stains(g, s, 4, 'rgba(120,20,20,.12)', 50); },
    wfloor: (g, s) => { tiles(g, s, 4, '#c6cacc', '#7a858b'); },
    metal: (g, s) => { g.fillStyle = '#16191c'; g.fillRect(0, 0, s, s); speckle(g, s, 800, 0.08, true); g.fillStyle = 'rgba(255,60,50,.5)'; for (let y = 0; y < s; y += 64) g.fillRect(0, y, s, 2); },
    floor: (g, s) => { tiles(g, s, 4, '#24272a', '#101214', { speckle: 1200, speckleA: 0.15 }); },
  },
};

export function themeTextures(theme, base) {
  if (!THEME_TEX[theme]) return base;
  if (themeCache.has(theme)) return themeCache.get(theme);
  const d = THEME_TEX[theme];
  const t = { ...base };
  t.white = canvasTex(256, d.white); t.whiteFloor = canvasTex(256, d.wfloor); t.metal = canvasTex(256, d.metal); t.floor = canvasTex(256, d.floor);
  themeCache.set(theme, t);
  return t;
}
