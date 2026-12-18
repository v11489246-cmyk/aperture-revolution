// Physically-based surface materials built from the procedural textures.
// For every albedo texture we derive (once, cached):
//   * a normal map   - height from luminance (seams, cracks, rivets and rust pits are recessed)
//   * an ORM map     - G = roughness, B = metalness, per pixel. Rust/dirt is rough and
//                      non-metallic, bare scratched steel is smooth and metallic, glazed
//                      tile is glossy while its grout is matte, etc.
// Quality tiers:  low = Lambert (Quest 2 safe), medium = PBR, high = PBR + shadows.
import * as THREE from 'three';
import { getTexture } from './textures.js';

export const QUALITY = { level: 'high' };
export const isPBR = () => QUALITY.level !== 'low';

// per-texture surface description
const SURF = {
  concrete: { rough: 0.92, rv: 0.12, metal: 0, n: 2.2 },
  metal: { rough: 0.38, rv: 0.25, metal: 0.85, rust: true, n: 2.8 },
  grate: { rough: 0.5, rv: 0.2, metal: 0.8, rust: true, n: 3 },
  floor: { rough: 0.7, rv: 0.2, metal: 0.25, n: 2.4 },
  rock: { rough: 0.9, rv: 0.1, metal: 0, n: 4 },
  hazard: { rough: 0.6, rv: 0.2, metal: 0.1, rust: true, n: 1.4 },
  crate: { rough: 0.85, rv: 0.1, metal: 0, n: 2.5 },
  tile: { rough: 0.18, rv: 0.1, metal: 0, n: 2, grout: true },
  lobbyWall: { rough: 0.65, rv: 0.15, metal: 0.1, n: 1.5 },
  paint: { rough: 0.55, rv: 0.2, metal: 0.15, rust: true, n: 2.2 },
  ceiling: { rough: 0.95, rv: 0.05, metal: 0, n: 1.8 },
  fur: { rough: 0.85, rv: 0.15, metal: 0, n: 1.6 },
  skin: { rough: 0.6, rv: 0.2, metal: 0, n: 1.6 },
  hide: { rough: 0.55, rv: 0.25, metal: 0, n: 2.2 },
  plaster: { rough: 0.75, rv: 0.2, metal: 0, n: 2.0 },
  eel: { rough: 0.12, rv: 0.15, metal: 0.05, n: 2.6 },
  wood: { rough: 0.8, rv: 0.15, metal: 0, n: 2.2 },
  cloth: { rough: 0.95, rv: 0.05, metal: 0, n: 1.4 },
  rubber: { rough: 0.8, rv: 0.1, metal: 0, n: 1 },
};

const derived = new Map();
function derive(albedo) {
  const key = albedo.uuid;
  if (derived.has(key)) return derived.get(key);
  const name = albedo.userData.name, S = SURF[name] || { rough: 0.8, rv: 0.1, metal: 0, n: 2 };
  const img = albedo.image, w = img.width, h = img.height;
  const src = img.getContext('2d').getImageData(0, 0, w, h).data;
  const H = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) H[i] = (src[i * 4] * 0.3 + src[i * 4 + 1] * 0.59 + src[i * 4 + 2] * 0.11) / 255;
  // soften height (3x3 box) so the normal map reads as relief, not noise
  const Hs = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += H[((y + dy + h) % h) * w + ((x + dx + w) % w)];
    Hs[y * w + x] = s / 9;
  }
  const nc = document.createElement('canvas'); nc.width = w; nc.height = h;
  const oc = document.createElement('canvas'); oc.width = w; oc.height = h;
  const nd = nc.getContext('2d').createImageData(w, h), od = oc.getContext('2d').createImageData(w, h);
  const str = S.n * (w / 256);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const at = (xx, yy) => Hs[((yy + h) % h) * w + ((xx + w) % w)];
    const dx = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1));
    const dy = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1));
    let nx = -dx * str, ny = dy * str, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const i = (y * w + x) * 4;
    nd.data[i] = (nx * 0.5 + 0.5) * 255; nd.data[i + 1] = (ny * 0.5 + 0.5) * 255; nd.data[i + 2] = (nz * 0.5 + 0.5) * 255; nd.data[i + 3] = 255;
    // roughness / metalness
    const r = src[i], g = src[i + 1], b = src[i + 2], lum = H[y * w + x];
    let rough = S.rough + (0.5 - lum) * S.rv, metal = S.metal;
    if (S.rust) { const rust = Math.min(1, Math.max(0, (r - Math.max(g, b) * 1.15) / 60)); rough = rough * (1 - rust) + 0.92 * rust; metal = metal * (1 - rust) + 0.05 * rust; }
    if (S.grout && lum < 0.3) { rough = 0.9; }
    if (lum < 0.12) { rough = Math.max(rough, 0.85); metal *= 0.5; } // grime / deep seams
    od.data[i] = 255; od.data[i + 1] = Math.max(0.04, Math.min(1, rough)) * 255; od.data[i + 2] = Math.max(0, Math.min(1, metal)) * 255; od.data[i + 3] = 255;
  }
  nc.getContext('2d').putImageData(nd, 0, 0); oc.getContext('2d').putImageData(od, 0, 0);
  const mk = (c) => { const t = new THREE.CanvasTexture(c); t.wrapS = albedo.wrapS; t.wrapT = albedo.wrapT; t.anisotropy = albedo.anisotropy; t.colorSpace = THREE.NoColorSpace; return t; };
  const out = { normal: mk(nc), orm: mk(oc), n: S.n };
  derived.set(key, out);
  return out;
}

// Generic surface material. tex may be a texture name, a texture, or null (plain colour
// with a subtle generic grain so nothing renders as a flat default material).
export function surfaceMaterial(tex, o = {}) {
  const map = typeof tex === 'string' ? getTexture(tex, o.seed || 1) : tex || (isPBR() ? getTexture(o.grain || 'concrete', 91) : null);
  const plain = !tex;
  if (!isPBR()) {
    return new THREE.MeshLambertMaterial({ map: plain ? null : map, color: o.color ?? 0xffffff, emissive: o.emissive ?? 0x000000, transparent: o.transparent, opacity: o.opacity ?? 1, side: o.side, vertexColors: !!o.vertexColors, alphaTest: o.alphaTest ?? 0 });
  }
  const d = derive(map);
  const m = new THREE.MeshStandardMaterial({
    map: plain ? null : map, color: o.color ?? 0xffffff, emissive: o.emissive ?? 0x000000,
    normalMap: d.normal, normalScale: new THREE.Vector2(o.normalScale ?? (plain ? 0.35 : 1), o.normalScale ?? (plain ? 0.35 : 1)),
    roughnessMap: plain ? null : d.orm, metalnessMap: plain ? null : d.orm,
    roughness: o.roughness ?? (plain ? 0.7 : 1), metalness: o.metalness ?? (plain ? 0 : 1),
    envMapIntensity: o.env ?? 1, transparent: o.transparent, opacity: o.opacity ?? 1, side: o.side, vertexColors: !!o.vertexColors, alphaTest: o.alphaTest ?? 0,
  });
  if (plain && o.uvScale) { /* plain grain uses mesh UVs */ }
  return m;
}

// Dim, high-contrast environment for reflections: a dark room with a few hot
// fluorescent strips and a warm emergency glow. Gives metal and water believable
// glints without lifting the darkness (diffuse IBL stays tiny).
export function makeEnvironment(renderer, tint = 0xffe0b0) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x010101);
  const room = new THREE.Mesh(new THREE.BoxGeometry(20, 8, 20), new THREE.MeshBasicMaterial({ color: 0x050504, side: THREE.BackSide }));
  scene.add(room);
  const strip = (x, z, c, w = 3, i = 1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, 0.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) })); m.position.set(x, 3.9, z); scene.add(m); };
  strip(-4, -4, tint, 3, 2.5); strip(5, 2, tint, 3, 2); strip(0, 6, 0xbfd8ff, 2, 1.5);
  const em = new THREE.Mesh(new THREE.SphereGeometry(0.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff3010).multiplyScalar(1.5) })); em.position.set(-8, 2, 5); scene.add(em);
  const floorGlow = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshBasicMaterial({ color: 0x0d0b08 })); floorGlow.rotation.x = -Math.PI / 2; floorGlow.position.y = -3.9; scene.add(floorGlow);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(scene, 0.02);
  pm.dispose();
  return rt.texture;
}
