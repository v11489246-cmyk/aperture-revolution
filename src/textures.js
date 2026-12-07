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
  const white = canvasTex(256, (g, s) => {
    g.fillStyle = '#e4e6e3'; g.fillRect(0, 0, s, s);
    speckle(g, s, 900, 0.06);
    g.strokeStyle = '#9da3a5'; g.lineWidth = 3;
    for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * s / 2, 0); g.lineTo(i * s / 2, s); g.stroke(); g.beginPath(); g.moveTo(0, i * s / 2); g.lineTo(s, i * s / 2); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1;
    for (let i = 0; i < 2; i++) { g.beginPath(); g.moveTo(i * s / 2 + 3, 3); g.lineTo(i * s / 2 + 3, s); g.stroke(); }
  });
  const metal = canvasTex(256, (g, s) => {
    g.fillStyle = '#454d53'; g.fillRect(0, 0, s, s);
    speckle(g, s, 1500, 0.15); speckle(g, s, 600, 0.05, true);
    g.fillStyle = '#2c3236';
    for (let y = 0; y < s; y += 32) g.fillRect(0, y, s, 3);
    g.fillStyle = '#555e63';
    for (let y = 0; y < s; y += 32) for (let x = 8; x < s; x += 64) { g.beginPath(); g.arc(x + ((y / 32) % 2) * 32, y + 16, 2.5, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(140,90,40,.07)'; // faint rust stains
    for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(Math.random() * s, Math.random() * s, 6 + Math.random() * 14, 3 + Math.random() * 6, 0, 0, 7); g.fill(); }
  });
  const floor = canvasTex(256, (g, s) => {
    g.fillStyle = '#5d6569'; g.fillRect(0, 0, s, s);
    speckle(g, s, 2000, 0.12);
    g.strokeStyle = '#3f4649'; g.lineWidth = 4;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * s / 4, 0); g.lineTo(i * s / 4, s); g.stroke(); g.beginPath(); g.moveTo(0, i * s / 4); g.lineTo(s, i * s / 4); g.stroke(); }
  });
  const whiteFloor = canvasTex(256, (g, s) => {
    g.fillStyle = '#c9ccc9'; g.fillRect(0, 0, s, s);
    speckle(g, s, 1400, 0.09);
    g.strokeStyle = '#8e9496'; g.lineWidth = 3;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * s / 4, 0); g.lineTo(i * s / 4, s); g.stroke(); g.beginPath(); g.moveTo(0, i * s / 4); g.lineTo(s, i * s / 4); g.stroke(); }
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
