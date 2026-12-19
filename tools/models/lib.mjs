// Shared toolkit for the underground model library (tools/models/catalog/*.mjs).
// Every model is original geometry built here from three.js primitives, profiles and extrusions,
// then merged per material (one mesh per material per part) so each model costs a handful of draw
// calls. Materials are shared by name across the whole library; colour variation and grime are
// baked into vertex colours (no texture downloads). Models are built in metres, +Y up, facing +Z.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export { THREE };
const PI = Math.PI;

// ---------------------------------------------------------------- materials (shared by name)
// [colour, roughness, metalness, extra]
const MAT_DEFS = {
  concrete: [0x8d8b84, 0.95, 0], concrete_dark: [0x5f5e59, 0.95, 0], concrete_stained: [0x7a7466, 0.97, 0],
  paint_offwhite: [0xd9d6cc, 0.7, 0.05], paint_grey: [0x7b8186, 0.65, 0.2], paint_green: [0x4f6b58, 0.7, 0.1],
  paint_yellow: [0xd8a62a, 0.6, 0.1], paint_red: [0x9c2b22, 0.6, 0.1], paint_blue: [0x2f5d8a, 0.6, 0.1], paint_cream: [0xcbbd98, 0.75, 0.05],
  portal_panel: [0xe9e8e2, 0.85, 0], metal_dark: [0x3b4044, 0.55, 0.6], metal_steel: [0x9aa1a6, 0.35, 0.85],
  metal_rust: [0x7a4a2c, 0.9, 0.35], metal_galv: [0xa7aca8, 0.5, 0.7], brass: [0xb08a3e, 0.35, 0.9], copper: [0xb0683a, 0.4, 0.9],
  rubber: [0x1d1f21, 0.9, 0], plastic_white: [0xe6e6e0, 0.45, 0], plastic_dark: [0x2a2d31, 0.5, 0], bakelite: [0x3a2618, 0.5, 0],
  wood: [0x6e4a2c, 0.8, 0], wood_dark: [0x3e2a1a, 0.8, 0], fabric: [0x55604f, 0.95, 0], leather: [0x4a3022, 0.8, 0], paper: [0xe8e2cf, 0.95, 0],
  glass: [0x9fc8d4, 0.08, 0, { transparent: true, opacity: 0.28, depthWrite: false }], glass_dirty: [0x8a9a8a, 0.4, 0, { transparent: true, opacity: 0.45, depthWrite: false }],
  screen: [0x0f2a1a, 0.3, 0, { emissive: 0x2a8a4a, emissiveIntensity: 0.6 }], screen_off: [0x14181a, 0.25, 0],
  light_white: [0xffffff, 0.5, 0, { emissive: 0xf4f6ff, emissiveIntensity: 1.6 }], light_warm: [0xfff2d8, 0.5, 0, { emissive: 0xffd9a0, emissiveIntensity: 1.4 }],
  light_red: [0xff4030, 0.5, 0, { emissive: 0xff2a1a, emissiveIntensity: 1.6 }], light_blue: [0x60b0ff, 0.5, 0, { emissive: 0x3a9aff, emissiveIntensity: 1.6 }],
  light_green: [0x70ff9a, 0.5, 0, { emissive: 0x3aff7a, emissiveIntensity: 1.6 }], light_amber: [0xffb040, 0.5, 0, { emissive: 0xff9a20, emissiveIntensity: 1.5 }],
  light_orange: [0xff9a40, 0.5, 0, { emissive: 0xff8a1e, emissiveIntensity: 1.6 }], light_dead: [0x6a6a66, 0.6, 0],
  hazard: [0xd6a21e, 0.6, 0.1], hazard_black: [0x1c1c1c, 0.6, 0.1],
  rock: [0x5c574f, 0.98, 0], rock_dark: [0x3c3832, 0.98, 0], salt: [0xe6dcd2, 0.6, 0, { emissive: 0x201814, emissiveIntensity: 0.2 }], salt_pink: [0xd9b3a6, 0.55, 0],
  dirt: [0x4a3f33, 1, 0], water: [0x1e4a5a, 0.05, 0.1, { transparent: true, opacity: 0.7, depthWrite: false }],
  gel_blue: [0x2f8cff, 0.15, 0, { emissive: 0x0a3a8a, emissiveIntensity: 0.5 }], gel_orange: [0xff6a2a, 0.15, 0, { emissive: 0x8a2a0a, emissiveIntensity: 0.5 }],
  gel_white: [0xf0eef8, 0.2, 0, { emissive: 0x302e3a, emissiveIntensity: 0.3 }],
  hardlight: [0x7ad8ff, 0.2, 0, { emissive: 0x4ac8ff, emissiveIntensity: 1.2, transparent: true, opacity: 0.6, depthWrite: false }],
  laser: [0xff3a3a, 0.3, 0, { emissive: 0xff2020, emissiveIntensity: 2 }], eye_green: [0x5aff8a, 0.3, 0, { emissive: 0x3aff6a, emissiveIntensity: 2 }],
  eye_dark: [0x0b1a10, 0.4, 0],
};
const MATS = {};
export function mat(name) {
  if (MATS[name]) return MATS[name];
  const d = MAT_DEFS[name]; if (!d) throw new Error('unknown material ' + name);
  const [color, roughness, metalness, extra = {}] = d;
  const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, vertexColors: true, ...extra });
  if (extra.transparent) m.side = THREE.DoubleSide;   // glass, water, hard light: both faces visible
  m.name = name;
  if (extra.emissive !== undefined) m.emissive = new THREE.Color(extra.emissive);
  return (MATS[name] = m);
}
export const MATERIAL_NAMES = Object.keys(MAT_DEFS);

// ---------------------------------------------------------------- part collection
// A Kit collects geometry per material (and per node, for moving parts), plus colliders.
export class Kit {
  constructor(name) { this.name = name; this.nodes = { root: { parent: null, pos: [0, 0, 0], parts: {} } }; this.colliders = []; this.cur = 'root'; this.meta = {}; }
  // start a child node (a moving part with its own pivot); geometry added after is relative to that pivot
  node(name, pos = [0, 0, 0], parent = 'root') { this.nodes[name] = { parent, pos, parts: {} }; this.cur = name; return this; }
  at(name) { this.cur = name; return this; }
  add(geo, matName, { detail = false } = {}) {
    const n = this.nodes[this.cur];
    if (!geo.index) geo = mergeVertices(geo);
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    if (!geo.attributes.normal) geo.computeVertexNormals();
    ((n.parts[matName] ||= { main: [], detail: [] })[detail ? 'detail' : 'main']).push(geo);
    return geo;
  }
  collide(c) { this.colliders.push(c); return this; }
}

// transform helper: position, rotation (euler xyz), scale
export function xf(geo, pos = [0, 0, 0], rot = [0, 0, 0], scl) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...(scl || [1, 1, 1])));
  return geo.applyMatrix4(m);
}

// ---------------------------------------------------------------- primitives (add to the kit's current node)
// box by size and centre; r > 0 rounds the edges (RoundedBoxGeometry)
export function box(k, size, pos, m, { rot, r = 0, detail } = {}) {
  const g = r > 0 ? new RoundedBoxGeometry(size[0], size[1], size[2], 2, Math.min(r, ...size.map(s => s / 2 - 1e-3))) : new THREE.BoxGeometry(...size);
  return k.add(xf(g, pos, rot), m, { detail });
}
// box from min/max corners
export function boxMM(k, a, b, m, o) { return box(k, [b[0] - a[0], b[1] - a[1], b[2] - a[2]], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], m, o); }
// cylinder along Y (rot to re-orient); r1 top, r2 bottom
export function cyl(k, r1, r2, h, pos, m, { rot, seg = 16, open = false, detail, thetaStart = 0, thetaLength = PI * 2 } = {}) {
  return k.add(xf(new THREE.CylinderGeometry(r1, r2, h, seg, 1, open, thetaStart, thetaLength), pos, rot), m, { detail });
}
export function sphere(k, r, pos, m, { seg = 16, rings = 10, rot, scl, detail, phiStart = 0, phiLength = PI * 2, thetaStart = 0, thetaLength = PI } = {}) {
  return k.add(xf(new THREE.SphereGeometry(r, seg, rings, phiStart, phiLength, thetaStart, thetaLength), pos, rot, scl), m, { detail });
}
export function torus(k, r, tube, pos, m, { rot, seg = 20, tseg = 8, arc = PI * 2, detail } = {}) {
  return k.add(xf(new THREE.TorusGeometry(r, tube, tseg, seg, arc), pos, rot), m, { detail });
}
// lathe a profile [[r, y], ...] around Y
// both: also add the inside surface (for open bells, horns and funnels seen from within)
export function lathe(k, prof, pos, m, { rot, seg = 20, detail, both = false } = {}) {
  if (both) k.add(xf(new THREE.LatheGeometry([...prof].reverse().map(([r, y]) => new THREE.Vector2(Math.max(0.001, r - 0.004), y)), seg), pos, rot), m, { detail });
  return k.add(xf(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg), pos, rot), m, { detail });
}
// extrude a 2D outline (XY plane) by depth along +Z, centred on z
export function extrude(k, pts, depth, pos, m, { rot, holes = [], bevel = 0, detail } = {}) {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 10 });
  g.translate(0, 0, -depth / 2);
  return k.add(xf(g, pos, rot), m, { detail });
}
// a tube along points (pipes, cables, hoses)
export function tube(k, pts, r, m, { seg = 8, tseg, closed = false, curve = 'catmullrom', detail } = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed, curve, 0.2);
  return k.add(new THREE.TubeGeometry(c, tseg || Math.max(8, pts.length * 6), r, seg, closed), m, { detail });
}
// straight pipe between two points, with optional flanges at both ends
export function pipe(k, a, b, r, m, { flange = 0, flangeMat = m, seg = 12, detail } = {}) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  const mk = (g, t) => { g.applyQuaternion(q); const p = A.clone().lerp(B, t); g.translate(p.x, p.y, p.z); return g; };
  k.add(mk(new THREE.CylinderGeometry(r, r, len, seg, 1, false), 0.5), m, { detail });
  if (flange) for (const t of [0, 1]) {
    const g = new THREE.CylinderGeometry(r + flange, r + flange, 0.05, seg); g.translate(0, t ? -0.013 : 0.013, 0);
    k.add(mk(g, t), flangeMat, { detail });
    const bore = new THREE.CircleGeometry(r * 0.82, seg); bore.rotateX(t ? -PI / 2 : PI / 2); bore.translate(0, t ? 0.0135 : -0.0135, 0);
    k.add(mk(bore, t), 'metal_dark', { detail });
  }
}
// bolt heads in a ring or row
export function bolts(k, list, r, h, m, { axis = 'z', detail = true } = {}) {
  const rot = axis === 'z' ? [PI / 2, 0, 0] : axis === 'x' ? [0, 0, PI / 2] : [0, 0, 0];
  for (const p of list) cyl(k, r, r, h, p, m, { rot, seg: 6, detail });
}
export const ring = (n, r, f) => Array.from({ length: n }, (_, i) => f(Math.cos(i / n * PI * 2) * r, Math.sin(i / n * PI * 2) * r, i));
// a flat grille of slats inside a w x h rectangle (in the XY plane at z)
// a grille of slats inside a w x h rectangle: in the XY plane at z (walls), or with flat: true in the
// XZ plane (floors, drains; w along x, h along z)
export function grille(k, w, h, z, slats, t, m, { vertical = false, flat = false, pos = [0, 0, 0], detail = true } = {}) {
  for (let i = 0; i < slats; i++) {
    const u = (i + 0.5) / slats - 0.5;
    if (flat) { if (vertical) box(k, [t, t, h], [pos[0] + u * w, pos[1], pos[2]], m, { detail }); else box(k, [w, t, t], [pos[0], pos[1], pos[2] + u * h], m, { detail }); }
    else if (vertical) box(k, [t, h, t], [pos[0] + u * w, pos[1], pos[2] + z], m, { detail });
    else box(k, [w, t, t], [pos[0], pos[1] + u * h, pos[2] + z], m, { detail });
  }
}
// a noisy rock lump: an icosphere pushed in and out
export function rock(k, r, pos, m, { seed = 1, detail = 1, squash = [1, 1, 1], rough = 0.28, rot } = {}) {
  const g = new THREE.IcosahedronGeometry(r, detail);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = noise3(v.x * 1.7 + seed, v.y * 1.7, v.z * 1.7 - seed) * rough + noise3(v.x * 4 + seed, v.y * 4, v.z * 4) * rough * 0.35;
    v.multiplyScalar(1 + n); v.set(v.x * squash[0], v.y * squash[1], v.z * squash[2]);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.deleteAttribute('normal'); const mg = mergeVertices(g); mg.computeVertexNormals();
  return k.add(xf(mg, pos, rot), m);
}

// ---------------------------------------------------------------- noise and grime
function hash(x, y, z) { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }
export function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf_ = x - xi, yf = y - yi, zf = z - zi;
  const s = (t) => t * t * (3 - 2 * t), u = s(xf_), v = s(yf), w = s(zf);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash(xi + dx, yi + dy, zi + dz);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w) * 2 - 1;
}
// bake grime into vertex colours: darker low down and in noisy patches. amount 0 = clean
function bakeColors(geo, amount, seed, baseY) {
  const p = geo.attributes.position, n = p.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const patch = noise3(x * 1.3 + seed, y * 1.3, z * 1.3) * 0.5 + 0.5, fine = noise3(x * 6, y * 6 + seed, z * 6) * 0.5 + 0.5;
    const low = Math.max(0, 1 - (y - baseY) / 1.2);
    const v = Math.max(0.35, 1 - amount * (0.38 * patch * patch + 0.14 * fine + 0.3 * low));
    col[i * 3] = v; col[i * 3 + 1] = v * (1 - amount * 0.02); col[i * 3 + 2] = v * (1 - amount * 0.05);
  }
  // 8-bit normalised colour: a quarter of the size of floats, exact enough for grime
  const c8 = new Uint8Array(n * 3); for (let i = 0; i < n * 3; i++) c8[i] = Math.round(col[i] * 255);
  geo.setAttribute('color', new THREE.BufferAttribute(c8, 3, true));
}

// ---------------------------------------------------------------- assembly
// Build a THREE.Group from a kit: one mesh per material per node (LOD0 includes detail parts; LOD1 leaves them out)
export function assemble(k, { grime = 0.5, lod = 0, seed = 1 } = {}) {
  const groups = {}; let minY = Infinity;
  for (const n of Object.values(k.nodes)) for (const pr of Object.values(n.parts)) for (const g of [...pr.main, ...pr.detail]) { g.computeBoundingBox(); minY = Math.min(minY, g.boundingBox.min.y + 0); }
  if (!isFinite(minY)) minY = 0;
  for (const [name, n] of Object.entries(k.nodes)) {
    const grp = new THREE.Group(); grp.name = name; grp.position.set(...n.pos); groups[name] = grp;
    for (const [mname, pr] of Object.entries(n.parts)) {
      const list = lod ? pr.main : [...pr.main, ...pr.detail];
      if (!list.length) continue;
      const merged = mergeGeometries(list.map(g => g.clone()), false);
      if (merged) merged.deleteAttribute('uv');   // untextured (materials + baked vertex colour): no UVs to ship
      if (!merged) throw new Error(`${k.name}: merge failed for ${mname}`);
      const mt = mat(mname);
      bakeColors(merged, mt.transparent || mname.startsWith('light_') || mname.startsWith('gel_') ? 0 : grime, seed, minY);
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, mt); mesh.name = `${name}_${mname}`;
      grp.add(mesh);
    }
  }
  const root = groups.root; root.name = k.name;
  for (const [name, n] of Object.entries(k.nodes)) if (name !== 'root') groups[n.parent].add(groups[name]);
  return root;
}

// rotation animation for a node: axis 'x'|'y'|'z', turns per second (or an oscillation)
// spin: full turns about an axis. With duration, it makes `turns` whole turns in that time (meshing gears)
export function spin(nodeName, axis, rps, { duration, turns = 1 } = {}) {
  const T = duration || (rps ? 1 / Math.abs(rps) : 2), steps = 8 * turns, times = [], vals = [];
  const ax = new THREE.Vector3(axis === 'x' ? 1 : 0, axis === 'y' ? 1 : 0, axis === 'z' ? 1 : 0);
  for (let i = 0; i <= steps; i++) {
    times.push(T * i / steps);
    const q = new THREE.Quaternion().setFromAxisAngle(ax, Math.sign(rps) * PI * 2 * turns * i / steps);
    vals.push(q.x, q.y, q.z, q.w);
  }
  return new THREE.QuaternionKeyframeTrack(`${nodeName}.quaternion`, times, vals);
}
export function swing(nodeName, axis, amp, period) {
  const steps = 12, times = [], vals = [];
  const ax = new THREE.Vector3(axis === 'x' ? 1 : 0, axis === 'y' ? 1 : 0, axis === 'z' ? 1 : 0);
  for (let i = 0; i <= steps; i++) { times.push(period * i / steps); const q = new THREE.Quaternion().setFromAxisAngle(ax, Math.sin(i / steps * PI * 2) * amp); vals.push(q.x, q.y, q.z, q.w); }
  return new THREE.QuaternionKeyframeTrack(`${nodeName}.quaternion`, times, vals);
}
export function slide(nodeName, from, to, period) {
  const times = [0, period * 0.5, period], vals = [...from, ...to, ...from];
  return new THREE.VectorKeyframeTrack(`${nodeName}.position`, times, vals);
}
export const clip = (name, tracks) => new THREE.AnimationClip(name, -1, tracks);
export { PI };
