// Small procedural canvas textures (original artwork, generated at load; 128-256px to save memory).
import * as THREE from 'three';

function canvasTex(size, draw, repeat = true, srgb = true) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); draw(g, size);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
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

function rnd(seed) { let s = seed; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }

// ---------------------------------------------------------------- wall styles
// Dark non-portal walls: quilted, padded square cushions with deep seams (shading baked into the
// colour map so it reads even on the Low preset, plus a matching normal map for lamps to catch).
// Pale portal walls: a grid of slightly mottled square tiles with thin dark grooves.
const PAD_N = 2, TILE_N = 4;            // per 2 m texture tile: 1 m cushions / 0.5 m tiles
function padHeight(u, v) {               // u, v in [0,1) within one cushion -> 0..1 puffy pillow
  const dx = Math.min(u, 1 - u) * 2, dy = Math.min(v, 1 - v) * 2;     // 0 at the crease, 1 centre
  const sx = Math.min(1, dx / 0.55), sy = Math.min(1, dy / 0.55);      // wide, rounded shoulders
  const ease = (t) => Math.sin(t * Math.PI / 2) ** 0.8;
  return ease(sx) * ease(sy);
}
function tileHeight(u, v) {
  const e = Math.min(u, 1 - u, v, 1 - v);
  return e < 0.012 ? 0 : e < 0.03 ? (e - 0.012) / 0.018 : 1;           // narrow groove, small bevel
}
// Normal map (tangent space) from a height function sampled per cell of an n x n grid.
function normalTex(size, n, hfn, strength) {
  return canvasTex(size, (g, s) => {
    const img = g.createImageData(s, s), d = img.data, cell = s / n, e = 1 / cell;
    const h = (x, y) => { const cx = ((x / cell) % 1 + 1) % 1, cy = ((y / cell) % 1 + 1) % 1; return hfn(cx, cy); };
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const dx = (h(x + 1, y) - h(x - 1, y)) * strength, dy = (h(x, y + 1) - h(x, y - 1)) * strength;
      const l = Math.hypot(dx, dy, 1), i = (y * s + x) * 4;
      d[i] = (-dx / l * 0.5 + 0.5) * 255; d[i + 1] = (dy / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, true, false);
}
// colours as [r,g,b]
function drawPadded(g, s, { base = [54, 62, 71], seam = [12, 14, 17], gloss = 0.24, seed = 2 } = {}) {
  const img = g.createImageData(s, s), d = img.data, cell = s / PAD_N, r = rnd(seed);
  const vary = []; for (let k = 0; k < PAD_N * PAD_N; k++) vary.push(0.9 + r() * 0.18);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const cx = Math.floor(x / cell), cy = Math.floor(y / cell), u = x / cell - cx, v = y / cell - cy;
    const hgt = padHeight(u, v);
    // light from the upper left: brighten faces tilted that way, darken the lower right
    const sl = (padHeight(Math.max(0, u - 0.015), v) - padHeight(Math.min(0.999, u + 0.015), v)) + (padHeight(u, Math.max(0, v - 0.015)) - padHeight(u, Math.min(0.999, v + 0.015)));
    const shade = (0.5 + 0.5 * hgt) * vary[cy * PAD_N + cx] + sl * 2.4;
    const spec = Math.max(0, sl) * gloss * 320 + Math.max(0, 1 - Math.hypot(u - 0.36, v - 0.34) * 2.6) ** 2 * gloss * 70;
    const i = (y * s + x) * 4, t = hgt;
    for (let c = 0; c < 3; c++) d[i + c] = Math.min(255, (seam[c] + (base[c] - seam[c]) * Math.min(1, t * 3)) * shade + spec);
    d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  speckle(g, s, 500, 0.05, true);
}
function drawTiles(g, s, { base = [214, 218, 219], seam = '#4f575c', vary = 10, mottle = 0.05, seed = 4 } = {}) {
  const step = s / TILE_N, r = rnd(seed);
  for (let y = 0; y < TILE_N; y++) for (let x = 0; x < TILE_N; x++) {
    const k = (r() - 0.5) * vary;
    const grad = g.createLinearGradient(x * step, y * step, x * step + step, y * step + step);
    grad.addColorStop(0, `rgb(${base[0] + k + 6},${base[1] + k + 6},${base[2] + k + 6})`);
    grad.addColorStop(1, `rgb(${base[0] + k - 8},${base[1] + k - 8},${base[2] + k - 7})`);
    g.fillStyle = grad; g.fillRect(x * step, y * step, step, step);
  }
  // concrete-like mottling
  for (let i = 0; i < 70; i++) {
    const x = r() * s, y = r() * s, rad = 6 + r() * 26, dark = r() < 0.5;
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    grd.addColorStop(0, dark ? `rgba(60,66,70,${mottle})` : `rgba(255,255,255,${mottle})`); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  speckle(g, s, 700, 0.05);
  // bevelled tile edges: a lit top-left lip and a shaded bottom-right lip, so each panel reads as a separate plate
  for (let y = 0; y < TILE_N; y++) for (let x = 0; x < TILE_N; x++) {
    const x0 = x * step, y0 = y * step, b = Math.max(2, step * 0.045);
    g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x0 + 1.5, y0 + 1.5, step - 3, b); g.fillRect(x0 + 1.5, y0 + 1.5, b, step - 3);
    g.fillStyle = 'rgba(30,36,40,.16)'; g.fillRect(x0 + 1.5, y0 + step - 1.5 - b, step - 3, b); g.fillRect(x0 + step - 1.5 - b, y0 + 1.5, b, step - 3);
    // a fine inset groove and four small fasteners in the corners
    g.strokeStyle = 'rgba(40,46,50,.12)'; g.lineWidth = 1; g.strokeRect(x0 + step * 0.12, y0 + step * 0.12, step * 0.76, step * 0.76);
    for (const [fx, fy] of [[0.07, 0.07], [0.93, 0.07], [0.07, 0.93], [0.93, 0.93]]) {
      const cx = x0 + step * fx, cy = y0 + step * fy, r = Math.max(1.2, step * 0.022);
      g.fillStyle = 'rgba(50,56,60,.45)'; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.arc(cx - r * 0.35, cy - r * 0.35, r * 0.45, 0, Math.PI * 2); g.fill();
    }
    // now and then a faint scuff low on a panel
    if (r() < 0.25) { const sx = x0 + r() * step * 0.6, sy = y0 + step * (0.55 + r() * 0.3); g.fillStyle = `rgba(70,70,60,${0.04 + r() * 0.05})`; g.fillRect(sx, sy, step * (0.15 + r() * 0.25), 1.5 + r() * 2); }
  }
  for (let i = 0; i <= TILE_N; i++) {
    g.fillStyle = seam; g.fillRect(i * step - 1.5, 0, 3, s); g.fillRect(0, i * step - 1.5, s, 3);
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(i * step + 1.5, 0, 1, s); g.fillRect(0, i * step + 1.5, s, 1);
  }
}
const hex = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
let _normals = null;
export function wallNormals() {
  return _normals ||= { metal: normalTex(256, PAD_N, padHeight, 14), white: normalTex(256, TILE_N, tileHeight, 6) };
}

// One texture tile == 2m x 2m of surface (UVs are world-space / 2).
export function makeTextures() {
  // Portal-able panels: pale square tiles with thin grooves. Non-portal: dark padded cushions.
  const white = canvasTex(512, (g, s) => drawTiles(g, s));   // 512 px: room for the bevels and fasteners
  const metal = canvasTex(256, (g, s) => drawPadded(g, s));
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
  // Test cube face (original design): pale panel with a dark border, a recessed inset with four
  // corner bolts and a horizontal light slot. cubeGlow is the matching emissive mask.
  const cubeFace = (g, s, glow) => {
    const k = s / 128;
    g.fillStyle = glow ? '#000' : '#30373b'; g.fillRect(0, 0, s, s);                 // edge border
    if (!glow) {
      const grd = g.createLinearGradient(0, 0, s, s); grd.addColorStop(0, '#e4e7e6'); grd.addColorStop(1, '#b9bfc0');
      g.fillStyle = grd; g.fillRect(10 * k, 10 * k, s - 20 * k, s - 20 * k);
      g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(10 * k, 10 * k, s - 20 * k, 2 * k);
      g.fillStyle = '#4b5357'; g.fillRect(30 * k, 30 * k, s - 60 * k, s - 60 * k);       // inset
      g.fillStyle = '#272d30'; g.fillRect(33 * k, 33 * k, s - 66 * k, s - 66 * k);
      g.fillStyle = '#8f979b';
      for (const [x, y] of [[38, 38], [86, 38], [38, 86], [86, 86]]) { g.beginPath(); g.arc(x * k + 2 * k, y * k + 2 * k, 3 * k, 0, 7); g.fill(); }
      speckle(g, s, 260, 0.06);
    }
    g.fillStyle = glow ? '#7ff0ff' : '#56d8ef'; g.fillRect(46 * k, 58 * k, s - 92 * k, 12 * k); // light slot
    if (glow) { g.fillStyle = 'rgba(127,240,255,.35)'; g.fillRect(42 * k, 54 * k, s - 84 * k, 20 * k); }
  };
  const cube = canvasTex(128, (g, s) => cubeFace(g, s, false), false);
  const cubeGlow = canvasTex(128, (g, s) => cubeFace(g, s, true), false);
  const panelSign = canvasTex(256, (g, s) => {
    g.fillStyle = '#e9ebe8'; g.fillRect(0, 0, s, s);
  }, false);
  return { white, metal, floor, whiteFloor, hazard, cube, cubeGlow, panelSign };
}

// Text sign texture for chamber placards.
export function signTexture(lines, accent = '#e0402f') {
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
    white: (g, s) => { drawTiles(g, s, { base: [212, 204, 182], seam: '#7a705c', vary: 16, mottle: 0.08 }); stains(g, s, 6, 'rgba(120,90,40,.18)', 30); },
    wfloor: (g, s) => { tiles(g, s, 4, '#c8bfa6', '#7a705c', { vary: '90,70,30' }); },
    metal: (g, s) => { drawPadded(g, s, { base: [70, 84, 72], seam: [16, 20, 16], gloss: 0.12 }); stains(g, s, 5, 'rgba(110,70,30,.25)', 26); },
    floor: (g, s) => { const n = 8, st = s / n; for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) { g.fillStyle = (x + y) % 2 ? '#3b3a35' : '#6b675b'; g.fillRect(x * st, y * st, st, st); } speckle(g, s, 1800, 0.14); stains(g, s, 8, 'rgba(20,15,5,.3)', 30); },
  },
  damaged: {
    white: (g, s) => { drawTiles(g, s, { base: [200, 201, 196], seam: '#6f7475', vary: 18, mottle: 0.1 }); stains(g, s, 10, 'rgba(70,60,40,.3)', 40); cracks(g, s, 6); drips(g, s, 10, 'rgba(80,60,30,.15)'); },
    wfloor: (g, s) => { tiles(g, s, 4, '#b8b9b2', '#7b8081'); stains(g, s, 10, 'rgba(50,40,20,.28)', 34); cracks(g, s, 4, 8); },
    metal: (g, s) => { drawPadded(g, s, { base: [58, 55, 50], seam: [14, 12, 10], gloss: 0.1, seed: 5 }); stains(g, s, 14, 'rgba(140,80,30,.3)', 34); drips(g, s, 14, 'rgba(120,60,20,.22)'); cracks(g, s, 5, 4); },
    floor: (g, s) => { tiles(g, s, 4, '#4f5251', '#2f3233', { speckle: 2400, speckleA: 0.18 }); stains(g, s, 12, 'rgba(10,10,5,.4)', 40); cracks(g, s, 8, 11); },
  },
  maintenance: {
    white: (g, s) => { drawTiles(g, s, { base: [206, 210, 206], seam: '#737a7c' }); stains(g, s, 4, 'rgba(60,60,40,.18)', 30); },
    wfloor: (g, s) => { tiles(g, s, 4, '#bfc2bd', '#808688'); },
    metal: (g, s) => { drawPadded(g, s, { base: [92, 92, 86], seam: [22, 22, 20], gloss: 0.14 }); stains(g, s, 8, 'rgba(30,30,20,.3)', 40); },
    floor: (g, s) => { g.fillStyle = '#25292b'; g.fillRect(0, 0, s, s); g.fillStyle = '#596166'; for (let i = 0; i < s; i += 16) { g.fillRect(i, 0, 5, s); g.fillRect(0, i, s, 5); } speckle(g, s, 800, 0.2); },
  },
  industrial: {
    white: (g, s) => { drawTiles(g, s, { base: [198, 199, 192], seam: '#6c7072', vary: 14 }); stains(g, s, 8, 'rgba(90,60,30,.25)', 34); drips(g, s, 8, 'rgba(90,50,20,.2)'); },
    wfloor: (g, s) => { tiles(g, s, 4, '#b2b3ab', '#74797a'); stains(g, s, 6, 'rgba(60,40,20,.3)', 30); },
    metal: (g, s) => { drawPadded(g, s, { base: [88, 62, 44], seam: [22, 14, 8], gloss: 0.12 }); stains(g, s, 14, 'rgba(170,90,40,.3)', 30); },
    floor: (g, s) => { g.fillStyle = '#3b3e40'; g.fillRect(0, 0, s, s); speckle(g, s, 2000, 0.2); g.strokeStyle = '#2a2c2e'; g.lineWidth = 2; for (let y = 0; y < s; y += 16) for (let x = (y / 16 % 2) * 16; x < s; x += 32) { g.beginPath(); g.moveTo(x, y + 4); g.lineTo(x + 10, y + 12); g.stroke(); } stains(g, s, 8, 'rgba(10,8,5,.4)', 40); },
  },
  experimental: {
    white: (g, s) => { drawTiles(g, s, { base: [236, 241, 244], seam: '#8ea4b1', vary: 6, mottle: 0.03 }); g.strokeStyle = 'rgba(80,200,255,.35)'; g.lineWidth = 1; g.strokeRect(6, 6, s / 2 - 12, s / 2 - 12); },
    wfloor: (g, s) => { tiles(g, s, 4, '#dfe5e8', '#93a6b0', { seamW: 2 }); },
    metal: (g, s) => { drawPadded(g, s, { base: [30, 38, 46], seam: [6, 8, 10], gloss: 0.3 }); g.fillStyle = 'rgba(90,210,255,.45)'; for (let y = 0; y < s; y += 128) g.fillRect(0, y, s, 2); },
    floor: (g, s) => { tiles(g, s, 4, '#2a3138', '#151a1e', { speckle: 600, speckleA: 0.1 }); },
  },
  ruins: {
    white: (g, s) => { drawTiles(g, s, { base: [221, 211, 186], seam: '#6e604a', vary: 22, mottle: 0.12 }); stains(g, s, 12, 'rgba(110,80,40,.28)', 40); cracks(g, s, 9, 13); drips(g, s, 12, 'rgba(120,80,30,.18)', 4); },
    wfloor: (g, s) => { tiles(g, s, 4, '#cfc3a5', '#6e604a', { vary: '90,60,20', seed: 4 }); stains(g, s, 10, 'rgba(60,40,15,.3)', 34); cracks(g, s, 6, 21); },
    metal: (g, s) => { drawPadded(g, s, { base: [96, 108, 88], seam: [24, 28, 22], gloss: 0.08, seed: 9 }); stains(g, s, 16, 'rgba(150,80,30,.35)', 34); drips(g, s, 16, 'rgba(130,60,20,.25)', 12); cracks(g, s, 6, 2); },
    floor: (g, s) => { g.fillStyle = '#7a7466'; g.fillRect(0, 0, s, s); speckle(g, s, 4000, 0.22); g.strokeStyle = '#4c473d'; g.lineWidth = 3; for (let i = 0; i <= s; i += s / 2) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, s); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(s, i); g.stroke(); } stains(g, s, 14, 'rgba(20,15,5,.35)', 40); cracks(g, s, 10, 17); },
  },
  deep: {
    white: (g, s) => { drawTiles(g, s, { base: [190, 194, 188], seam: '#5d6463', vary: 20, mottle: 0.14 }); stains(g, s, 14, 'rgba(60,70,50,.3)', 44, 6); cracks(g, s, 8, 31); drips(g, s, 16, 'rgba(70,60,30,.2)', 14); },
    wfloor: (g, s) => { tiles(g, s, 4, '#b4b8b0', '#5d6463', { vary: '40,50,30', seed: 12 }); stains(g, s, 12, 'rgba(30,35,20,.35)', 36, 8); cracks(g, s, 6, 33); },
    metal: (g, s) => { g.fillStyle = '#4a4e4b'; g.fillRect(0, 0, s, s); speckle(g, s, 5000, 0.2); g.strokeStyle = 'rgba(20,22,20,.6)'; g.lineWidth = 2; for (let y = 0; y <= s; y += s / 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(s, y); g.stroke(); } g.fillStyle = 'rgba(30,30,28,.5)'; for (let x = s / 8; x < s; x += s / 4) for (let y = s / 8; y < s; y += s / 4) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } stains(g, s, 18, 'rgba(140,70,25,.3)', 36, 15); drips(g, s, 20, 'rgba(110,55,20,.25)', 16); cracks(g, s, 8, 35); },
    floor: (g, s) => { g.fillStyle = '#3d413e'; g.fillRect(0, 0, s, s); speckle(g, s, 5000, 0.25); g.strokeStyle = '#272a28'; g.lineWidth = 3; for (let i = 0; i <= s; i += s / 2) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, s); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(s, i); g.stroke(); } stains(g, s, 10, 'rgba(70,90,90,.25)', 50, 19); stains(g, s, 14, 'rgba(10,10,5,.4)', 40, 23); cracks(g, s, 12, 37); },
  },
  finale: {
    white: (g, s) => { drawTiles(g, s, { base: [210, 214, 216], seam: '#6b777e' }); stains(g, s, 4, 'rgba(120,20,20,.12)', 50); },
    wfloor: (g, s) => { tiles(g, s, 4, '#c6cacc', '#7a858b'); },
    metal: (g, s) => { drawPadded(g, s, { base: [26, 29, 33], seam: [6, 6, 8], gloss: 0.28 }); g.fillStyle = 'rgba(255,60,50,.45)'; for (let y = 0; y < s; y += 128) g.fillRect(0, y, s, 2); },
    floor: (g, s) => { tiles(g, s, 4, '#24272a', '#101214', { speckle: 1200, speckleA: 0.15 }); },
  },
};

// 3-6's arena: clean white tiles, warm grey padded metal with a thin yellow line, a light floor
THEME_TEX.core = {
  white: (g, s) => { drawTiles(g, s, { base: [236, 237, 234], seam: '#7f898e' }); },
  wfloor: (g, s) => { tiles(g, s, 4, '#d8dbd8', '#8a9396'); },
  metal: (g, s) => { drawPadded(g, s, { base: [104, 110, 116], seam: [44, 48, 52], gloss: 0.3 }); g.fillStyle = 'rgba(255,200,60,.55)'; for (let y = 0; y < s; y += 128) g.fillRect(0, y, s, 2); },
  floor: (g, s) => { tiles(g, s, 4, '#8c9194', '#555b5f', { speckle: 1500, speckleA: 0.12 }); },
};

// the abandoned area's chapters reuse the underworks surfaces with their own tint and wear
const tinted = (src, tint, extra) => {
  const out = {};
  for (const k of ['white', 'wfloor', 'metal', 'floor']) out[k] = (g, s) => {
    src[k](g, s);
    g.save(); g.globalCompositeOperation = 'soft-light'; g.fillStyle = tint; g.fillRect(0, 0, s, s); g.restore();
    if (extra) extra(g, s, k);
  };
  return out;
};
Object.assign(THEME_TEX, {
  flooded: tinted(THEME_TEX.deep, 'rgba(60,140,180,.55)', (g, s, k) => { if (k !== 'floor') stains(g, s, 6, 'rgba(40,70,80,.3)', 50, 41); else stains(g, s, 10, 'rgba(90,140,160,.25)', 60, 43); }),
  cold: tinted(THEME_TEX.deep, 'rgba(200,230,255,.6)', (g, s) => { speckle(g, s, 1500, 0.12); }),
  foundry: tinted(THEME_TEX.deep, 'rgba(200,110,40,.55)', (g, s, k) => { stains(g, s, 10, 'rgba(20,12,5,.35)', 40, 47); if (k === 'metal') drips(g, s, 12, 'rgba(160,70,20,.3)', 49); }),
  overgrown: tinted(THEME_TEX.deep, 'rgba(90,160,70,.55)', (g, s) => { stains(g, s, 14, 'rgba(50,90,30,.35)', 36, 53); }),
  vaults: tinted(THEME_TEX.deep, 'rgba(220,180,110,.55)', (g, s) => { stains(g, s, 6, 'rgba(90,70,30,.25)', 40, 57); }),
  generator: tinted(THEME_TEX.deep, 'rgba(70,190,190,.5)', (g, s, k) => { if (k === 'metal') { g.fillStyle = 'rgba(120,255,240,.35)'; for (let y = s / 8; y < s; y += s / 2) g.fillRect(0, y, s, 2); } }),
  sunken: tinted(THEME_TEX.deep, 'rgba(50,90,170,.55)', (g, s) => { stains(g, s, 12, 'rgba(20,40,70,.3)', 50, 61); cracks(g, s, 6, 63); }),
  shaft: tinted(THEME_TEX.deep, 'rgba(200,195,180,.45)', (g, s) => { cracks(g, s, 4, 67); }),
  // the salt mine: pale pink-white rock salt in bands, crusted floors, rust on every metal fitting
  salt: tinted(THEME_TEX.deep, 'rgba(255,225,215,.7)', (g, s, k) => {
    if (k === 'metal') { drips(g, s, 14, 'rgba(150,70,30,.3)', 71); return; }
    for (let y = 0, i = 0; y < s; i++) { const hgt = 6 + ((i * 37) % 23); g.fillStyle = i % 2 ? 'rgba(255,240,235,.22)' : 'rgba(170,120,110,.18)'; g.fillRect(0, y, s, hgt); y += hgt; }
    speckle(g, s, 2500, 0.18); cracks(g, s, 5, 73);
  }),
});

export function themeTextures(theme, base) {
  if (!THEME_TEX[theme]) return base;
  if (themeCache.has(theme)) return themeCache.get(theme);
  const d = THEME_TEX[theme];
  const t = { ...base };
  t.white = canvasTex(512, d.white); t.whiteFloor = canvasTex(512, d.wfloor); t.metal = canvasTex(256, d.metal); t.floor = canvasTex(256, d.floor);
  themeCache.set(theme, t);
  return t;
}
