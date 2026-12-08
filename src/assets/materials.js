// Shared material library. Every model and level uses these instances, so a chamber with
// hundreds of props still compiles only a handful of shader programs. Created once, never disposed.
import * as THREE from 'three';

let lib = null;

function canvasTexture(size, draw, { repeat = true, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 2;
  return t;
}
function noise(g, s, n, rgba) { g.fillStyle = rgba; for (let i = 0; i < n; i++) g.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 2, 1 + Math.random() * 2); }

// Fake console text for monitors and panels.
function screenTexture(tint) {
  return canvasTexture(128, (g, s) => {
    g.fillStyle = '#04100c'; g.fillRect(0, 0, s, s);
    g.fillStyle = tint; g.font = '9px monospace';
    const words = ['SYS', 'OK', 'PWR', '0x3F', 'LNTRN', 'CHK', 'VALVE', 'TEMP', '>>', 'IDLE', 'RELAY', 'SEC4', 'ERR', 'LOG'];
    for (let y = 10; y < s; y += 11) {
      let line = '';
      for (let k = 0; k < 4; k++) line += words[(Math.random() * words.length) | 0] + ' ';
      g.globalAlpha = 0.5 + Math.random() * 0.5; g.fillText(line, 4, y);
    }
    g.globalAlpha = 1;
    g.fillStyle = 'rgba(255,255,255,0.05)'; for (let y = 0; y < s; y += 2) g.fillRect(0, y, s, 1);
  }, { repeat: false });
}

export function materials() {
  if (lib) return lib;
  const L = (o) => new THREE.MeshLambertMaterial(o);
  const brushed = canvasTexture(64, (g, s) => { g.fillStyle = '#9aa3a8'; g.fillRect(0, 0, s, s); for (let y = 0; y < s; y++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.12})`; g.fillRect(0, y, s, 1); } });
  const rust = canvasTexture(128, (g, s) => { g.fillStyle = '#6b4a33'; g.fillRect(0, 0, s, s); noise(g, s, 900, 'rgba(30,15,5,.35)'); noise(g, s, 500, 'rgba(190,120,60,.25)'); });
  const wood = canvasTexture(128, (g, s) => { g.fillStyle = '#7a5434'; g.fillRect(0, 0, s, s); for (let y = 0; y < s; y += 3) { g.fillStyle = `rgba(40,20,8,${0.1 + Math.random() * 0.2})`; g.fillRect(0, y, s, 1 + Math.random() * 2); } });
  const hazard = canvasTexture(64, (g, s) => { g.fillStyle = '#e0a417'; g.fillRect(0, 0, s, s); g.fillStyle = '#1b1b1b'; for (let i = -s; i < 2 * s; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 8, 0); g.lineTo(i + 8 - s, s); g.lineTo(i - s, s); g.fill(); } });
  const grate = canvasTexture(64, (g, s) => { g.fillStyle = '#20262a'; g.fillRect(0, 0, s, s); g.fillStyle = '#5c666c'; for (let i = 0; i < s; i += 8) { g.fillRect(i, 0, 3, s); g.fillRect(0, i, s, 3); } });
  const paper = canvasTexture(64, (g, s) => { g.fillStyle = '#e8e2cf'; g.fillRect(0, 0, s, s); g.fillStyle = '#7d776a'; for (let y = 8; y < s; y += 6) g.fillRect(6, y, 30 + Math.random() * 24, 1); }, { repeat: false });
  lib = {
    white: L({ color: 0xe9ebe8 }),
    offwhite: L({ color: 0xcfc9b8 }),
    paint: L({ color: 0xd5d9d6 }),
    dark: L({ color: 0x23292d }),
    darker: L({ color: 0x14181b }),
    steel: L({ color: 0xb3bcc1, map: brushed }),
    gunmetal: L({ color: 0x4a5258 }),
    rubber: L({ color: 0x1a1c1e }),
    rust: L({ map: rust }),
    wood: L({ map: wood }),
    beige: L({ color: 0xc8bc9c }),
    paper: L({ map: paper }),
    hazard: L({ map: hazard }),
    grate: L({ map: grate, transparent: true, alphaTest: 0.5 }),
    concrete: L({ color: 0x80817c }),
    cable: L({ color: 0x15171a }),
    cableRed: L({ color: 0x7a1d18 }),
    copper: L({ color: 0xb06a3a }),
    green: L({ color: 0x4f6b4a }),
    leaf: L({ color: 0x3f6b35, side: THREE.DoubleSide }),
    glass: new THREE.MeshLambertMaterial({ color: 0xa8dcff, transparent: true, opacity: 0.22, depthWrite: false }),
    glassDark: new THREE.MeshLambertMaterial({ color: 0x223744, transparent: true, opacity: 0.55, depthWrite: false }),
    screenGreen: new THREE.MeshBasicMaterial({ map: screenTexture('#5dff9a') }),
    screenBlue: new THREE.MeshBasicMaterial({ map: screenTexture('#7fd0ff') }),
    screenAmber: new THREE.MeshBasicMaterial({ map: screenTexture('#ffb347') }),
    screenOff: L({ color: 0x0b0f12 }),
    glowBlue: new THREE.MeshBasicMaterial({ color: 0x5cc8ff }),
    glowOrange: new THREE.MeshBasicMaterial({ color: 0xff5034 }), // warm indicator lamp, red-shifted so nothing reads as an orange portal,
    glowRed: new THREE.MeshBasicMaterial({ color: 0xff3b30 }),
    glowGreen: new THREE.MeshBasicMaterial({ color: 0x49e07a }),
    glowWhite: new THREE.MeshBasicMaterial({ color: 0xf4f7ff }),
    glowWarm: new THREE.MeshBasicMaterial({ color: 0xffd9a8 }),
    glowCyan: new THREE.MeshBasicMaterial({ color: 0x8ff2ff }),
    glowPurple: new THREE.MeshBasicMaterial({ color: 0xc58bff }),
    lanternVisor: new THREE.MeshBasicMaterial({ color: 0xb8742c, side: THREE.DoubleSide }),   // brightened by main.js while LANTERN speaks
  };
  for (const m of Object.values(lib)) m.userData.shared = true;
  return lib;
}
