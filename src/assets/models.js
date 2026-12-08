// Procedural 3D model library (original designs). Each model is assembled from simple
// low-poly parts, then merged into ONE geometry per material and cached, so every instance
// shares GPU buffers and costs one draw call per material. Animated models keep their moving
// parts as separate named children. Sizes are in metres.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { materials } from './materials.js';

const cache = new Map();
const D2R = Math.PI / 180;

// ---- part helpers (each returns [geometry, materialKey]) ----
const box = (sx, sy, sz, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => place(new THREE.BoxGeometry(sx, sy, sz), m, x, y, z, rx, ry, rz);
const cyl = (rt, rb, h, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, seg = 10) => place(new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z, rx, ry, rz);
const sph = (r, m, x = 0, y = 0, z = 0, seg = 10) => place(new THREE.SphereGeometry(r, seg, Math.max(6, seg * 0.7 | 0)), m, x, y, z);
const tor = (r, t, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, seg = 16) => place(new THREE.TorusGeometry(r, t, 6, seg), m, x, y, z, rx, ry, rz);
function place(g, m, x, y, z, rx, ry, rz) {
  if (rx || ry || rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
  g.translate(x, y, z);
  return [g, m];
}
function tube(points, r, m, seg = 6) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  return [new THREE.TubeGeometry(curve, Math.max(4, points.length * 4), r, seg, false), m];
}

// Merge parts into one mesh per material.
function assemble(parts) {
  const groups = new Map();
  for (const [g, m] of parts) {
    const geo = g.index ? g.toNonIndexed() : g;
    if (geo !== g) g.dispose();
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    (groups.get(m) || groups.set(m, []).get(m)).push(geo);
  }
  const out = [];
  for (const [m, geos] of groups) {
    const merged = mergeGeometries(geos, false);
    geos.forEach(g => g.dispose());
    merged.computeBoundingSphere();
    out.push([merged, m]);
  }
  return out;
}

function build(key, partsFn, { lod = null, animated = null } = {}) {
  let entry = cache.get(key);
  if (!entry) {
    entry = { main: assemble(partsFn()), low: lod ? assemble(lod()) : null };
    cache.set(key, entry);
  }
  const M = materials();
  const mk = (list) => {
    const g = new THREE.Group();
    for (const [geo, m] of list) {
      const mesh = new THREE.Mesh(geo, M[m]);
      mesh.userData.sharedGeo = true;
      mesh.castShadow = m !== 'glass' && !m.startsWith('glow');
      mesh.receiveShadow = true;
      g.add(mesh);
    }
    return g;
  };
  let root;
  if (entry.low) {
    root = new THREE.LOD();
    root.addLevel(mk(entry.main), 0);
    root.addLevel(mk(entry.low), 16);
  } else root = mk(entry.main);
  root.userData.model = key;
  if (animated) animated(root);
  root.traverse(m => { if (m.isMesh && m.userData.sharedGeo === undefined) m.userData.sharedGeo = true; });
  return root;
}

// ======================================================================= catalogue
export const MODELS = {
  // ---------------- architecture
  lightStrip: () => build('lightStrip', () => [box(1.8, 0.08, 0.36, 'gunmetal'), box(1.66, 0.04, 0.24, 'glowWhite', 0, -0.04, 0)]),
  lightCage: () => build('lightCage', () => [cyl(0.16, 0.2, 0.1, 'gunmetal', 0, 0.05), sph(0.12, 'glowWarm', 0, -0.06), tor(0.16, 0.012, 'dark', 0, -0.06, 0, Math.PI / 2), tor(0.13, 0.012, 'dark', 0, -0.12, 0, 0, 0, Math.PI / 2), tor(0.13, 0.012, 'dark', 0, -0.12, 0, Math.PI / 2, Math.PI / 2, 0)]),
  pillar: (h = 6) => build('pillar' + h, () => [box(0.5, h, 0.5, 'dark', 0, h / 2), box(0.6, 0.2, 0.6, 'gunmetal', 0, 0.1), box(0.6, 0.2, 0.6, 'gunmetal', 0, h - 0.1), box(0.52, 0.1, 0.52, 'hazard', 0, 0.6)]),
  ibeam: (len = 6) => build('ibeam' + len, () => [box(len, 0.06, 0.3, 'gunmetal', 0, 0.22), box(len, 0.06, 0.3, 'gunmetal', 0, -0.22), box(len, 0.4, 0.05, 'gunmetal'), ...Array.from({ length: Math.floor(len / 1.5) }, (_, i) => box(0.04, 0.38, 0.28, 'dark', -len / 2 + 0.75 + i * 1.5, 0, 0))]),
  truss: (len = 6) => build('truss' + len, () => {
    const p = [];
    for (const y of [-0.3, 0.3]) for (const z of [-0.3, 0.3]) p.push(box(len, 0.06, 0.06, 'gunmetal', 0, y, z));
    for (let x = -len / 2; x < len / 2 - 0.1; x += 0.6) { p.push(box(0.04, 0.6, 0.04, 'gunmetal', x, 0, -0.3, 0, 0, 0.8)); p.push(box(0.04, 0.6, 0.04, 'gunmetal', x, 0, 0.3, 0, 0, -0.8)); }
    return p;
  }),
  ventGrille: () => build('ventGrille', () => [box(1.2, 0.8, 0.08, 'gunmetal'), ...Array.from({ length: 6 }, (_, i) => box(1.05, 0.05, 0.1, 'dark', 0, -0.3 + i * 0.12, 0.02, -0.5))]),
  duct: (len = 4) => build('duct' + len, () => [box(len, 0.7, 0.7, 'steel'), ...Array.from({ length: Math.floor(len / 1.2) + 1 }, (_, i) => box(0.06, 0.76, 0.76, 'gunmetal', -len / 2 + i * 1.2, 0, 0))]),
  pipe: (len = 4, r = 0.09, m = 'steel') => build(`pipe${len}_${r}_${m}`, () => [cyl(r, r, len, m, 0, 0, 0, 0, 0, Math.PI / 2, 8), ...Array.from({ length: Math.floor(len / 2) + 1 }, (_, i) => cyl(r * 1.35, r * 1.35, 0.08, 'gunmetal', -len / 2 + i * 2, 0, 0, 0, 0, Math.PI / 2, 8))]),
  pipeElbow: (r = 0.09) => build('elbow' + r, () => [tube([[0, 0, 0], [0.25, 0.05, 0], [0.4, 0.25, 0], [0.42, 0.5, 0]], r, 'steel', 8)]),
  pipeBundle: (len = 6) => build('pipeBundle' + len, () => [cyl(0.07, 0.07, len, 'steel', 0, 0, 0, 0, 0, Math.PI / 2, 8), cyl(0.05, 0.05, len, 'copper', 0, 0.16, 0.05, 0, 0, Math.PI / 2, 6), cyl(0.11, 0.11, len, 'gunmetal', 0, -0.2, 0, 0, 0, Math.PI / 2, 8), cyl(0.035, 0.035, len, 'cableRed', 0, 0.05, 0.16, 0, 0, Math.PI / 2, 5),
    ...Array.from({ length: Math.floor(len / 1.5) }, (_, i) => box(0.05, 0.55, 0.32, 'dark', -len / 2 + 0.75 + i * 1.5, -0.02, 0.04))]),
  cableRun: (len = 5, sag = 0.5) => build(`cable${len}_${sag}`, () => [tube([[-len / 2, 0, 0], [-len / 4, -sag * 0.75, 0], [0, -sag, 0], [len / 4, -sag * 0.75, 0], [len / 2, 0, 0]], 0.03, 'cable', 5),
    tube([[-len / 2, 0, 0.06], [-len / 4, -sag * 0.6, 0.06], [0, -sag * 0.85, 0.06], [len / 4, -sag * 0.6, 0.06], [len / 2, 0, 0.06]], 0.022, 'cableRed', 5)]),
  catwalk: (len = 4) => build('catwalk' + len, () => {
    const p = [box(len, 0.06, 1.4, 'grate'), box(len, 0.12, 0.08, 'gunmetal', 0, -0.03, -0.7), box(len, 0.12, 0.08, 'gunmetal', 0, -0.03, 0.7)];
    for (const z of [-0.68, 0.68]) {
      p.push(box(len, 0.05, 0.05, 'hazard', 0, 1.0, z), box(len, 0.04, 0.04, 'gunmetal', 0, 0.55, z));
      for (let x = -len / 2; x <= len / 2 + 0.01; x += 1) p.push(box(0.05, 1.0, 0.05, 'gunmetal', x, 0.5, z));
    }
    return p;
  }),
  railing: (len = 4) => build('railing' + len, () => { const p = [box(len, 0.05, 0.05, 'hazard', 0, 1.0, 0), box(len, 0.04, 0.04, 'gunmetal', 0, 0.55, 0)]; for (let x = -len / 2; x <= len / 2 + 0.01; x += 1) p.push(box(0.05, 1.0, 0.05, 'gunmetal', x, 0.5, 0)); return p; }),
  windowFrame: (w = 4, h = 2) => build(`window${w}_${h}`, () => [box(w + 0.3, 0.15, 0.4, 'dark', 0, -h / 2 - 0.075), box(w + 0.3, 0.15, 0.4, 'dark', 0, h / 2 + 0.075), box(0.15, h, 0.4, 'dark', -w / 2 - 0.075), box(0.15, h, 0.4, 'dark', w / 2 + 0.075),
    ...Array.from({ length: Math.max(0, Math.round(w / 1.5) - 1) }, (_, i) => box(0.06, h, 0.1, 'gunmetal', -w / 2 + (i + 1) * w / Math.round(w / 1.5), 0, 0)), box(w, h, 0.02, 'glassDark')]),
  ladder: (h = 4) => build('ladder' + h, () => [box(0.05, h, 0.05, 'gunmetal', -0.25, h / 2), box(0.05, h, 0.05, 'gunmetal', 0.25, h / 2), ...Array.from({ length: Math.floor(h / 0.3) }, (_, i) => cyl(0.018, 0.018, 0.5, 'steel', 0, 0.2 + i * 0.3, 0, 0, 0, Math.PI / 2, 6))]),
  hatch: () => build('hatch', () => [cyl(0.7, 0.7, 0.1, 'gunmetal', 0, 0, 0, Math.PI / 2, 0, 0, 16), tor(0.6, 0.04, 'hazard', 0, 0, 0.06), box(0.6, 0.06, 0.06, 'steel', 0, 0, 0.1), box(0.06, 0.6, 0.06, 'steel', 0, 0, 0.1)]),

  // ---------------- test equipment
  laserEmitter: () => build('laserEmitter', () => [box(0.7, 0.7, 0.36, 'white', 0, 0, -0.18), box(0.76, 0.12, 0.4, 'dark', 0, 0.34, -0.18), box(0.76, 0.12, 0.4, 'dark', 0, -0.34, -0.18), cyl(0.2, 0.26, 0.2, 'dark', 0, 0, 0.06, Math.PI / 2), tor(0.2, 0.035, 'glowRed', 0, 0, 0.17)]),
  laserReceiver: () => build('laserReceiver', () => [box(0.9, 0.9, 0.2, 'white', 0, 0, -0.05), box(0.96, 0.1, 0.24, 'dark', 0, 0.45, -0.05), box(0.96, 0.1, 0.24, 'dark', 0, -0.45, -0.05), tor(0.32, 0.04, 'dark', 0, 0, 0.06)]),
  bridgeProjector: () => build('bridgeProjector', () => [box(2.3, 0.4, 0.5, 'white', 0, -0.08, -0.25), box(2.4, 0.1, 0.55, 'dark', 0, 0.14, -0.25), box(2.0, 0.08, 0.06, 'glowCyan', 0, 0.02, 0.02), box(0.2, 0.5, 0.55, 'dark', -1.15, -0.05, -0.25), box(0.2, 0.5, 0.55, 'dark', 1.15, -0.05, -0.25)]),
  funnelProjector: () => build('funnelProjector', () => [cyl(1.25, 1.35, 0.5, 'white', 0, 0, -0.25, Math.PI / 2, 0, 0, 20), tor(1.05, 0.08, 'dark', 0, 0, 0.02, 0, 0, 0, 24), tor(0.8, 0.05, 'gunmetal', 0, 0, 0.02, 0, 0, 0, 20), cyl(0.3, 0.3, 0.2, 'dark', 0, 0, 0.0, Math.PI / 2, 0, 0, 12),
    ...[0, 1, 2, 3].map(k => box(0.12, 0.5, 0.12, 'dark', Math.cos(k * Math.PI / 2 + 0.78) * 1.2, Math.sin(k * Math.PI / 2 + 0.78) * 1.2, -0.05))]),
  orbLauncher: () => build('orbLauncher', () => [box(1.0, 1.0, 0.5, 'white', 0, 0, -0.25), box(1.06, 0.12, 0.55, 'dark', 0, 0.5, -0.25), box(1.06, 0.12, 0.55, 'dark', 0, -0.5, -0.25), cyl(0.3, 0.38, 0.25, 'dark', 0, 0, 0.06, Math.PI / 2, 0, 0, 14), tor(0.3, 0.04, 'glowPurple', 0, 0, 0.19)]),
  orbCatcher: () => build('orbCatcher', () => [box(1.1, 1.1, 0.3, 'white', 0, 0, -0.1), cyl(0.42, 0.34, 0.3, 'dark', 0, 0, 0.06, Math.PI / 2, 0, 0, 14), tor(0.42, 0.05, 'gunmetal', 0, 0, 0.2), box(1.16, 0.12, 0.34, 'dark', 0, 0.55, -0.1), box(1.16, 0.12, 0.34, 'dark', 0, -0.55, -0.1)]),
  // Floor button frame (original design): square base plate, octagonal collar, three hydraulic
  // pistons. The pad and its status lights are separate meshes animated by FloorButton.
  floorButton: () => build('floorButton', () => [
    box(2.1, 0.06, 2.1, 'gunmetal', 0, 0.03),
    box(2.0, 0.02, 2.0, 'dark', 0, 0.07),
    cyl(1.0, 1.06, 0.16, 'darker', 0, 0.12, 0, 0, Math.PI / 8, 0, 8),
    cyl(0.86, 0.86, 0.04, 'gunmetal', 0, 0.21, 0, 0, Math.PI / 8, 0, 8),
    ...[0, 1, 2].flatMap(k => { const a = k * Math.PI * 2 / 3 + Math.PI / 6, x = Math.cos(a), z = Math.sin(a); return [
      box(0.34, 0.16, 0.26, 'rubber', x * 0.98, 0.14, z * 0.98, 0, -a, 0),
      cyl(0.05, 0.05, 0.3, 'steel', x * 1.0, 0.22, z * 1.0, 0, 0, Math.PI / 2 - 0.35, 8),
      cyl(0.075, 0.075, 0.12, 'gunmetal', x * 1.07, 0.16, z * 1.07, 0, 0, 0, 8)]; }),
  ]),
  // Pedestal switch (original design): footed base, tapered square column, angled head. The red
  // button and the status strip are separate meshes animated by PedestalSwitch.
  pedestal: () => build('pedestal', () => [
    cyl(0.3, 0.34, 0.06, 'darker', 0, 0.03, 0, 0, 0, 0, 16),
    ...[0, 1, 2, 3].map(k => box(0.12, 0.05, 0.3, 'rubber', Math.cos(k * Math.PI / 2 + Math.PI / 4) * 0.3, 0.025, Math.sin(k * Math.PI / 2 + Math.PI / 4) * 0.3, 0, -(k * Math.PI / 2 + Math.PI / 4) + Math.PI / 2, 0)),
    cyl(0.13, 0.17, 0.95, 'white', 0, 0.54, 0, 0, Math.PI / 4, 0, 4),
    cyl(0.155, 0.13, 0.1, 'gunmetal', 0, 1.06, 0, 0, Math.PI / 4, 0, 4),
    box(0.27, 0.06, 0.27, 'white', 0, 1.13, 0.0, -0.3, 0, 0),
    cyl(0.1, 0.1, 0.03, 'darker', 0, 1.17, 0.02, -0.3, 0, 0, 16),
  ]),
  fieldPost: (h = 3.4) => build('fieldPost' + h, () => [box(0.3, h, 0.3, 'white', 0, h / 2), box(0.12, h - 0.4, 0.06, 'glowCyan', 0, h / 2, 0.15), box(0.36, 0.2, 0.36, 'dark', 0, 0.1), box(0.36, 0.2, 0.36, 'dark', 0, h - 0.1)]),
  dropper: () => build('dropper', () => [cyl(0.66, 0.66, 1.4, 'glass', 0, 0, 0, 0, 0, 0, 14), cyl(0.85, 0.85, 0.35, 'white', 0, 0.85, 0, 0, 0, 0, 14), tor(0.68, 0.06, 'dark', 0, -0.7, 0, Math.PI / 2), cyl(0.3, 0.3, 0.6, 'gunmetal', 0, 1.3, 0)]),
  socket: () => build('socket', () => [box(1.0, 0.25, 1.0, 'dark', 0, 0.125), box(0.8, 0.05, 0.8, 'gunmetal', 0, 0.27), ...[0, 1, 2, 3].map(k => box(0.14, 0.5, 0.14, 'white', (k & 1 ? 1 : -1) * 0.42, 0.5, (k & 2 ? 1 : -1) * 0.42))]),
  sign: () => build('signFrame', () => [box(1.3, 1.3, 0.06, 'dark', 0, 0, -0.03)]),
  liftTube: () => build('liftTube', () => [cyl(1.35, 1.35, 0.15, 'dark', 0, 3.3, 0, 0, 0, 0, 20), tor(1.3, 0.06, 'gunmetal', 0, 3.25, 0, Math.PI / 2, 0, 0, 24), tor(1.3, 0.06, 'gunmetal', 0, 0.15, 0, Math.PI / 2, 0, 0, 24),
    ...[0, 1, 2, 3, 4, 5].map(k => box(0.08, 3.2, 0.08, 'gunmetal', Math.cos(k * Math.PI / 3 + 0.3) * 1.32, 1.7, Math.sin(k * Math.PI / 3 + 0.3) * 1.32)), cyl(1.0, 1.0, 0.04, 'glowCyan', 0, 3.22, 0, 0, 0, 0, 20)]),

  // ---------------- props
  desk: () => build('desk', () => [box(1.6, 0.05, 0.8, 'offwhite', 0, 0.74), box(0.05, 0.72, 0.75, 'gunmetal', -0.75, 0.36), box(0.05, 0.72, 0.75, 'gunmetal', 0.75, 0.36), box(0.45, 0.6, 0.72, 'offwhite', 0.5, 0.4), ...[0, 1, 2].map(i => box(0.4, 0.01, 0.02, 'dark', 0.5, 0.25 + i * 0.2, 0.37)), box(1.5, 0.4, 0.03, 'gunmetal', 0, 0.45, -0.36)],
    { lod: () => [box(1.6, 0.76, 0.8, 'offwhite', 0, 0.38)] }),
  chair: () => build('chair', () => [cyl(0.03, 0.03, 0.45, 'gunmetal', 0, 0.25), ...[0, 1, 2, 3, 4].map(k => box(0.32, 0.03, 0.04, 'dark', Math.cos(k * 1.257) * 0.16, 0.04, Math.sin(k * 1.257) * 0.16, 0, -k * 1.257, 0)), box(0.46, 0.08, 0.46, 'rubber', 0, 0.5), box(0.44, 0.5, 0.06, 'rubber', 0, 0.82, 0.22, -0.12), box(0.04, 0.3, 0.04, 'gunmetal', 0, 0.6, 0.22)]),
  crt: () => build('crt', () => [box(0.42, 0.36, 0.38, 'beige', 0, 0.18), box(0.34, 0.28, 0.2, 'beige', 0, 0.18, -0.25), box(0.34, 0.26, 0.01, 'screenGreen', 0, 0.19, 0.195), box(0.2, 0.03, 0.2, 'beige', 0, 0.0)]),
  monitor: () => build('monitor', () => [box(0.56, 0.34, 0.04, 'dark', 0, 0.38), box(0.52, 0.3, 0.01, 'screenBlue', 0, 0.38, 0.021), box(0.05, 0.2, 0.05, 'dark', 0, 0.12), box(0.25, 0.02, 0.18, 'dark', 0, 0.01)]),
  keyboard: () => build('keyboard', () => [box(0.45, 0.025, 0.15, 'beige', 0, 0.012), box(0.42, 0.01, 0.12, 'dark', 0, 0.028)]),
  cabinet: () => build('cabinet', () => [box(0.5, 1.3, 0.6, 'gunmetal', 0, 0.65), ...[0, 1, 2, 3].map(i => box(0.46, 0.28, 0.02, 'steel', 0, 0.2 + i * 0.31, 0.3)), ...[0, 1, 2, 3].map(i => box(0.12, 0.03, 0.03, 'dark', 0, 0.28 + i * 0.31, 0.32))]),
  shelf: () => build('shelf', () => {
    const p = [box(0.05, 2.0, 0.5, 'gunmetal', -0.9, 1.0), box(0.05, 2.0, 0.5, 'gunmetal', 0.9, 1.0)];
    for (let i = 0; i < 4; i++) p.push(box(1.85, 0.04, 0.5, 'steel', 0, 0.15 + i * 0.6));
    const sizes = [[0.4, 0.3, 0.35], [0.3, 0.25, 0.3], [0.5, 0.35, 0.4], [0.25, 0.2, 0.25]];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const s = sizes[(i * 3 + j) % 4]; p.push(box(...s, (i * 7 + j * 3) % 2 ? 'beige' : 'paper', -0.55 + j * 0.55, 0.17 + i * 0.6 + s[1] / 2, 0)); }
    return p;
  }, { lod: () => [box(1.85, 2.0, 0.5, 'gunmetal', 0, 1.0)] }),
  crate: () => build('crate', () => [box(0.9, 0.9, 0.9, 'wood', 0, 0.45), ...[-1, 1].flatMap(s => [box(0.94, 0.08, 0.08, 'gunmetal', 0, 0.45 + s * 0.4, 0.44), box(0.08, 0.94, 0.08, 'gunmetal', s * 0.4, 0.45, 0.44)])]),
  barrel: () => build('barrel', () => [cyl(0.3, 0.3, 0.9, 'hazard', 0, 0.45, 0, 0, 0, 0, 12), tor(0.3, 0.02, 'dark', 0, 0.2, 0, Math.PI / 2, 0, 0, 14), tor(0.3, 0.02, 'dark', 0, 0.7, 0, Math.PI / 2, 0, 0, 14), cyl(0.28, 0.28, 0.02, 'dark', 0, 0.9, 0, 0, 0, 0, 12)]),
  serverRack: () => build('serverRack', () => {
    const p = [box(0.7, 2.0, 0.8, 'darker', 0, 1.0), box(0.62, 1.9, 0.02, 'glassDark', 0, 1.0, 0.41)];
    for (let i = 0; i < 9; i++) { p.push(box(0.58, 0.16, 0.02, 'gunmetal', 0, 0.15 + i * 0.2, 0.39)); p.push(box(0.03, 0.03, 0.01, i % 3 ? 'glowGreen' : 'glowOrange', -0.22, 0.15 + i * 0.2, 0.405)); p.push(box(0.03, 0.03, 0.01, 'glowBlue', -0.16, 0.15 + i * 0.2, 0.405)); }
    return p;
  }, { lod: () => [box(0.7, 2.0, 0.8, 'darker', 0, 1.0)] }),
  controlPanel: () => build('controlPanel', () => {
    const p = [box(1.6, 0.9, 0.6, 'gunmetal', 0, 0.45), box(1.6, 0.06, 0.7, 'dark', 0, 0.93, 0.03, -0.35), box(0.6, 0.4, 0.05, 'dark', -0.35, 1.25, -0.2, -0.2), box(0.54, 0.34, 0.01, 'screenAmber', -0.35, 1.25, -0.17, -0.2)];
    for (let i = 0; i < 6; i++) p.push(cyl(0.035, 0.035, 0.03, ['glowRed', 'glowGreen', 'glowOrange'][i % 3], 0.2 + (i % 3) * 0.16, 0.98, 0.0 + Math.floor(i / 3) * 0.14, -0.35));
    p.push(box(0.3, 0.02, 0.12, 'steel', -0.35, 0.97, 0.15, -0.35));
    return p;
  }),
  whiteboard: () => build('whiteboard', () => [box(2.0, 1.2, 0.04, 'white', 0, 1.5), box(2.06, 0.06, 0.08, 'gunmetal', 0, 0.9, 0.02), box(2.06, 0.05, 0.06, 'gunmetal', 0, 2.12), box(0.6, 0.01, 0.01, 'cableRed', -0.3, 1.7, 0.025, 0, 0, 0.2), box(0.8, 0.01, 0.01, 'dark', 0.3, 1.45, 0.025, 0, 0, -0.1), box(0.4, 0.01, 0.01, 'dark', 0.2, 1.3, 0.025)]),
  labBench: () => build('labBench', () => [box(2.4, 0.06, 0.8, 'dark', 0, 0.92), box(2.3, 0.86, 0.75, 'offwhite', 0, 0.44), cyl(0.06, 0.08, 0.22, 'glass', -0.6, 1.06), cyl(0.05, 0.05, 0.3, 'glass', -0.35, 1.1), sph(0.09, 'glass', 0.2, 1.04), cyl(0.012, 0.012, 0.25, 'glass', 0.2, 1.2), box(0.4, 0.25, 0.3, 'beige', 0.75, 1.07), box(0.25, 0.04, 0.01, 'screenGreen', 0.75, 1.12, 0.151)]),
  generator: () => build('generator', () => {
    const p = [box(2.2, 1.4, 1.2, 'gunmetal', 0, 0.7), box(2.3, 0.1, 1.3, 'dark', 0, 0.05), box(2.3, 0.1, 1.3, 'dark', 0, 1.4), cyl(0.5, 0.5, 0.1, 'dark', 1.11, 0.8, 0, 0, 0, Math.PI / 2, 16), box(0.3, 0.3, 0.02, 'hazard', -0.6, 1.0, 0.61)];
    for (let i = 0; i < 8; i++) p.push(box(0.04, 1.0, 0.04, 'steel', -0.9 + i * 0.18, 0.7, 0.62));
    p.push(cyl(0.12, 0.12, 0.8, 'copper', -0.6, 1.8, 0), cyl(0.12, 0.12, 0.8, 'copper', 0.0, 1.8, 0));
    return p;
  }, { lod: () => [box(2.2, 1.4, 1.2, 'gunmetal', 0, 0.7)], animated: (root) => {
    const fan = new THREE.Group(); fan.name = 'spin'; fan.userData.spin = [8, 0, 0];
    for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(BLADE, materials().dark); b.rotation.x = k * Math.PI / 2; fan.add(b); }
    fan.position.set(1.18, 0.8, 0); root.add(fan);
  } }),
  wallFan: () => build('wallFan', () => [cyl(0.62, 0.62, 0.2, 'gunmetal', 0, 0, 0, Math.PI / 2, 0, 0, 18), tor(0.58, 0.03, 'dark', 0, 0, 0.12), box(1.2, 0.03, 0.03, 'dark', 0, 0, 0.13), box(0.03, 1.2, 0.03, 'dark', 0, 0, 0.13)], { animated: (root) => {
    const fan = new THREE.Group(); fan.name = 'spin'; fan.userData.spin = [0, 0, 6];
    for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(BLADE_W, materials().steel); b.rotation.z = k * 1.2566; fan.add(b); }
    fan.position.z = 0.05; root.add(fan);
  } }),
  beacon: () => build('beacon', () => [cyl(0.1, 0.12, 0.08, 'dark', 0, 0.04), cyl(0.08, 0.08, 0.14, 'glass', 0, 0.15)], { animated: (root) => {
    const rot = new THREE.Group(); rot.name = 'spin'; rot.userData.spin = [0, 6, 0];
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.12), materials().glowOrange); lamp.position.z = 0.03; lamp.userData.sharedGeo = false;
    rot.add(lamp); rot.position.y = 0.15; root.add(rot);
  } }),
  debris: (seed = 1) => build('debris' + seed, () => {
    const p = []; let r = seed * 9301;
    const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 9; i++) p.push(box(0.2 + rnd() * 0.7, 0.03 + rnd() * 0.06, 0.2 + rnd() * 0.6, rnd() > 0.4 ? 'white' : 'concrete', (rnd() - 0.5) * 1.6, 0.03 + rnd() * 0.12, (rnd() - 0.5) * 1.6, rnd() * 0.5, rnd() * 3, rnd() * 0.5));
    for (let i = 0; i < 3; i++) p.push(box(0.04, 0.04, 0.6 + rnd(), 'gunmetal', (rnd() - 0.5) * 1.4, 0.05, (rnd() - 0.5) * 1.4, 0, rnd() * 3, 0));
    return p;
  }),
  brokenPanel: () => build('brokenPanel', () => [box(1.9, 1.9, 0.05, 'white', 0, 0, 0, 0.2, 0.1, 0.35), box(0.1, 1.2, 0.08, 'gunmetal', -0.7, 0.2, -0.05, 0, 0, 0.5)]),
  hangingWires: () => build('hangingWires', () => [tube([[0, 0, 0], [0.1, -0.6, 0.05], [-0.05, -1.2, 0.1], [0.08, -1.6, 0.0]], 0.02, 'cable', 5), tube([[0.2, 0, 0], [0.25, -0.5, -0.05], [0.35, -1.0, 0.05]], 0.018, 'cableRed', 5), tube([[-0.2, 0, 0], [-0.3, -0.7, 0.05], [-0.25, -1.3, -0.05], [-0.35, -1.5, 0]], 0.02, 'copper', 5)]),
  vines: () => build('vines', () => { const p = []; for (let i = 0; i < 5; i++) { p.push(tube([[i * 0.3, 0, 0], [i * 0.3 + 0.1, -0.8, 0.05], [i * 0.3 - 0.05, -1.6 - i * 0.2, 0.08]], 0.015, 'green', 4)); for (let k = 0; k < 4; k++) p.push(box(0.14, 0.01, 0.1, 'leaf', i * 0.3 + (k % 2 ? 0.06 : -0.04), -0.3 - k * 0.38, 0.06, 0.4, k, 0.3)); } return p; }),
  puddle: () => build('puddle', () => [cyl(0.9, 0.9, 0.005, 'glassDark', 0, 0.003, 0, 0, 0, 0, 14)]),
  toolbox: () => build('toolbox', () => [box(0.5, 0.22, 0.24, 'cableRed', 0, 0.11), box(0.3, 0.03, 0.03, 'dark', 0, 0.27), box(0.03, 0.06, 0.03, 'dark', -0.14, 0.24), box(0.03, 0.06, 0.03, 'dark', 0.14, 0.24)]),
  mug: () => build('mug', () => [cyl(0.045, 0.04, 0.1, 'white', 0, 0.05, 0, 0, 0, 0, 10), tor(0.03, 0.008, 'white', 0.05, 0.05, 0, 0, 0, 0, 8)]),
  clipboard: () => build('clipboard', () => [box(0.24, 0.005, 0.32, 'wood', 0, 0.003), box(0.21, 0.006, 0.28, 'paper', 0, 0.008, 0.01)]),
  securityCamera: () => build('securityCamera', () => [box(0.12, 0.12, 0.05, 'dark', 0, 0, -0.03), cyl(0.025, 0.025, 0.25, 'gunmetal', 0, 0, 0.12, Math.PI / 2)], { animated: (root) => {
    const head = new THREE.Group(); head.name = 'track';
    const M = materials();
    const body = new THREE.Mesh(CAM_BODY, M.white); body.position.z = 0.15; head.add(body);
    const lens = new THREE.Mesh(CAM_LENS, M.glowRed); lens.position.set(0, 0, 0.36); lens.rotation.x = Math.PI / 2; head.add(lens);
    head.position.z = 0.25; root.add(head);
  } }),
  steamVent: () => build('steamVent', () => [box(0.6, 0.06, 0.6, 'gunmetal', 0, 0.03), ...Array.from({ length: 5 }, (_, i) => box(0.5, 0.02, 0.04, 'dark', 0, 0.065, -0.2 + i * 0.1))]),

  // Archive log slate: a hand-held data tablet that hovers where a log can be collected.
  dataSlate: () => build('dataSlate', () => [box(0.34, 0.46, 0.04, 'gunmetal'), box(0.3, 0.38, 0.01, 'screenBlue', 0, 0.02, 0.021), box(0.36, 0.04, 0.05, 'glowCyan', 0, -0.25, 0)]),
  // Relay pylon: a power column for the finale; its glow strip is a named mesh so it can light up.
  relayPylon: () => build('relayPylon', () => [cyl(0.6, 0.8, 0.4, 'dark', 0, 0.2, 0, 0, 0, 0, 12), cyl(0.3, 0.4, 3.2, 'white', 0, 2.0, 0, 0, 0, 0, 12), tor(0.45, 0.06, 'gunmetal', 0, 1.2, 0, Math.PI / 2, 0, 0, 16), tor(0.42, 0.06, 'gunmetal', 0, 2.6, 0, Math.PI / 2, 0, 0, 16), cyl(0.5, 0.35, 0.3, 'dark', 0, 3.7, 0, 0, 0, 0, 12)]),

  // ---------------- characters & machines (original designs)
  // Pell: a small wheeled maintenance robot with one lens and a folding arm.
  pell: () => build('pell', () => [box(0.5, 0.36, 0.6, 'hazard', 0, 0.38), box(0.52, 0.06, 0.62, 'dark', 0, 0.2), cyl(0.12, 0.12, 0.08, 'rubber', -0.28, 0.12, 0.2, 0, 0, Math.PI / 2), cyl(0.12, 0.12, 0.08, 'rubber', 0.28, 0.12, 0.2, 0, 0, Math.PI / 2),
    cyl(0.12, 0.12, 0.08, 'rubber', -0.28, 0.12, -0.2, 0, 0, Math.PI / 2), cyl(0.12, 0.12, 0.08, 'rubber', 0.28, 0.12, -0.2, 0, 0, Math.PI / 2), cyl(0.04, 0.04, 0.35, 'gunmetal', 0, 0.72, 0), box(0.12, 0.2, 0.08, 'gunmetal', 0.18, 0.62, 0.25, 0.6)],
  { animated: (root) => {
    const M = materials();
    const head = new THREE.Group(); head.name = 'head';
    head.add(new THREE.Mesh(PELL_HEAD, M.white));
    const eye = new THREE.Mesh(PELL_EYE, M.glowCyan); eye.position.set(0, 0, 0.16); eye.rotation.x = Math.PI / 2; eye.name = 'eye'; head.add(eye);
    head.position.y = 0.95; root.add(head);
  } }),
  // Sentry: a slim tripod watcher with a single red lens (original design).
  sentry: () => build('sentry', () => [box(0.34, 0.6, 0.26, 'white', 0, 0.15), box(0.36, 0.08, 0.28, 'dark', 0, 0.42), box(0.36, 0.08, 0.28, 'dark', 0, -0.12), cyl(0.07, 0.09, 0.06, 'dark', 0, 0.22, 0.14, Math.PI / 2, 0, 0, 10),
    box(0.04, 0.5, 0.04, 'gunmetal', -0.18, -0.35, -0.1, 0.3, 0, 0.35), box(0.04, 0.5, 0.04, 'gunmetal', 0.18, -0.35, -0.1, 0.3, 0, -0.35), box(0.04, 0.5, 0.04, 'gunmetal', 0, -0.35, 0.15, -0.4, 0, 0)],
  { animated: (root) => { const lens = new THREE.Mesh(CAM_LENS, materials().glowRed.clone()); lens.userData.ownMaterial = true; lens.position.set(0, 0.22, 0.175); lens.rotation.x = Math.PI / 2; lens.name = 'lens'; root.add(lens); } }),
  // Overhead mechanical arm that rearranges panels (environmental animation).
  armRig: () => build('armRig', () => [box(0.8, 0.3, 0.8, 'dark', 0, 0), cyl(0.15, 0.15, 0.4, 'gunmetal', 0, -0.3, 0)], { animated: (root) => {
    const M = materials();
    const j1 = new THREE.Group(); j1.name = 'arm1'; j1.position.y = -0.5;
    const a1 = new THREE.Mesh(ARM_SEG, M.white); a1.position.y = -0.7; j1.add(a1);
    const j2 = new THREE.Group(); j2.name = 'arm2'; j2.position.y = -1.4; j1.add(j2);
    const a2 = new THREE.Mesh(ARM_SEG, M.white); a2.position.y = -0.7; j2.add(a2);
    const claw = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.5), M.dark); claw.position.y = -1.45; j2.add(claw);
    root.add(j1);
  } }),
  // LANTERN's housing: a hanging lamp-like core with a ring of glowing lenses.
  // LANTERN's core (original design): a hanging hexagonal lantern - glass panes between ribs,
  // a spinning warm filament inside, and a visor band that brightens while LANTERN talks.
  lanternCore: () => build('lanternCore', () => [cyl(0.05, 0.05, 2.2, 'gunmetal', 0, 1.45, 0, 0, 0, 0, 8), tor(0.12, 0.03, 'gunmetal', 0, 0.38, 0, 0, 0, 0, 12)],
  { animated: (root) => {
    const M = materials();
    const body = new THREE.Group(); body.name = 'sway'; body.position.y = 0.3;
    const part = (geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0) => { const o = new THREE.Mesh(geo, M[m]); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); body.add(o); return o; };
    part(new THREE.CylinderGeometry(0.42, 0.62, 0.22, 6), 'dark', 0, -0.12);                       // roof
    part(new THREE.CylinderGeometry(0.12, 0.42, 0.14, 6), 'gunmetal', 0, 0.04);                      // roof cap
    part(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 6), 'gunmetal', 0, -0.25);                     // top rim
    part(new THREE.CylinderGeometry(0.58, 0.58, 0.9, 6, 1, true), 'glass', 0, -0.72);                // panes
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; part(new THREE.BoxGeometry(0.07, 0.94, 0.07), 'white', Math.cos(a) * 0.6, -0.72, Math.sin(a) * 0.6, 0, -a); }
    const visor = part(new THREE.CylinderGeometry(0.64, 0.64, 0.1, 6, 1, true), 'lanternVisor', 0, -0.48); visor.name = 'visor';
    part(new THREE.CylinderGeometry(0.66, 0.66, 0.05, 6), 'white', 0, -0.41);
    part(new THREE.CylinderGeometry(0.62, 0.5, 0.12, 6), 'gunmetal', 0, -1.21);                      // base
    part(new THREE.CylinderGeometry(0.3, 0.08, 0.3, 6), 'dark', 0, -1.42);                           // finial
    part(new THREE.SphereGeometry(0.07, 8, 6), 'glowWarm', 0, -1.6);
    const fil = new THREE.Group(); fil.name = 'filament'; fil.userData.spin = [0, 1.2, 0]; fil.position.y = -0.74;
    fil.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), M.glowWarm));
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 6, 20), M.lanternVisor); coil.rotation.x = Math.PI / 2 - 0.4; fil.add(coil);
    const coil2 = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 6, 20), M.lanternVisor); coil2.rotation.x = Math.PI / 2 + 0.4; fil.add(coil2);
    body.add(fil);
    root.add(body);
    root.traverse(m => { if (m.isMesh && m.userData.sharedGeo === undefined) m.userData.sharedGeo = false; });
  } }),
  // The Directorate: a cold monolith of stacked server slabs.
  directorate: () => build('directorate', () => { const p = []; for (let i = 0; i < 6; i++) p.push(box(1.6 - i * 0.12, 0.7, 1.6 - i * 0.12, i % 2 ? 'darker' : 'dark', 0, 0.35 + i * 0.72, 0, 0, i * 0.2, 0), box(1.2 - i * 0.1, 0.05, 0.02, 'glowRed', 0, 0.35 + i * 0.72, 0.81 - i * 0.06, 0, 0, 0)); return p; }),
};

// shared sub-geometries for animated parts
const BLADE = new THREE.BoxGeometry(0.04, 0.85, 0.12);
const BLADE_W = new THREE.BoxGeometry(0.16, 0.55, 0.02); BLADE_W.translate(0, 0.28, 0);
const CAM_BODY = new THREE.BoxGeometry(0.16, 0.14, 0.34);
const CAM_LENS = new THREE.CylinderGeometry(0.045, 0.045, 0.03, 10);
const PELL_HEAD = new THREE.BoxGeometry(0.34, 0.24, 0.3);
const PELL_EYE = new THREE.CylinderGeometry(0.07, 0.07, 0.04, 12);
const ARM_SEG = new THREE.BoxGeometry(0.18, 1.4, 0.18);
for (const g of [BLADE, BLADE_W, CAM_BODY, CAM_LENS, PELL_HEAD, PELL_EYE, ARM_SEG]) g.userData = { shared: true };

export function model(name, ...args) {
  const f = MODELS[name];
  if (!f) throw new Error('Unknown model: ' + name);
  return f(...args);
}

// Animate spinning/tracking parts of every model in a scene (cheap: only named nodes).
export function animateModels(list, dt, time, camPos) {
  for (const n of list) {
    if (n.userData.spin) { const s = n.userData.spin; n.rotation.x += s[0] * dt; n.rotation.y += s[1] * dt; n.rotation.z += s[2] * dt; }
    else if (n.name === 'track' && camPos) {
      const wp = n.getWorldPosition(new THREE.Vector3());
      const local = n.parent.worldToLocal(camPos.clone());
      const yaw = Math.atan2(local.x, local.z), pitch = -Math.atan2(local.y - n.position.y, Math.hypot(local.x, local.z));
      n.rotation.y += (THREE.MathUtils.clamp(yaw, -1.2, 1.2) - n.rotation.y) * Math.min(1, dt * 3);
      n.rotation.x += (THREE.MathUtils.clamp(pitch, -0.8, 0.8) - n.rotation.x) * Math.min(1, dt * 3);
      void wp;
    } else if (n.name === 'arm1') { n.rotation.z = Math.sin(time * 0.6 + n.id) * 0.6; }
    else if (n.name === 'arm2') { n.rotation.z = Math.sin(time * 0.6 + n.id + 1.3) * 0.8; }
    else if (n.name === 'head') { n.rotation.y = Math.sin(time * 0.9 + n.id) * 0.5; }
    else if (n.name === 'sway') { n.rotation.z = Math.sin(time * 0.7) * 0.05; n.rotation.x = Math.sin(time * 0.53 + 1) * 0.04; }
  }
}
export function collectAnimated(root) {
  const out = [];
  root.traverse(n => { if (n.userData.spin || ['track', 'arm1', 'arm2', 'head', 'sway'].includes(n.name)) out.push(n); });
  return out;
}
export function modelStats() {
  let tris = 0;
  for (const e of cache.values()) for (const [g] of e.main) tris += g.attributes.position.count / 3;
  return { models: cache.size, tris: Math.round(tris) };
}
