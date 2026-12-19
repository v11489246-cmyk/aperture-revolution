// Converts the supplied fan-made STL models into compact game meshes: src/assets/models/<name>.bin.
//   cube:   "Aperture Weighted Test Cube" by TheMoongladeForgee (Thingiverse 6855361, CC BY-SA),
//           weighted_stoarge_cube_modern.stl (iris emblem on each face), chosen by the project owner
//   sentry: "Portal Aperture Science Sentry turret" by swesen (Thingiverse 2963088, CC BY-NC),
//           Full_Sentry_turret.stl decimated from 380k to ~12k triangles with tools/decimate-stl.py Each mesh is welded, placed and scaled into game units,
// and split into colour groups (STL files carry no colour), and positions are quantised to 16 bits.
//   node tools/convert-stl.mjs <weighted_stoarge_cube_modern.stl> <sentry_decimated.stl> [<core_decimated.stl>]
// Format (little endian): u32 nv, u32 ni, u32 ng, f32 min[3], f32 max[3], u32 count[ng], u32 class[ng],
// i16 pos[nv*3] (scaled into min..max), u16/u32 idx[ni] (u16 when nv < 65536), triangles sorted by class.
import { writeFileSync } from 'node:fs';
import { readStl, weld, parts } from './stl-lib.mjs';

function bounds(v) {
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < v.length; i++) { const a = i % 3; mn[a] = Math.min(mn[a], v[i]); mx[a] = Math.max(mx[a], v[i]); }
  return { mn, mx };
}
function partBounds(verts, idx, pt) {
  const B = [];
  for (let t = 0; t < pt.length; t++) {
    const b = B[pt[t]] ||= { n: 0, mn: [Infinity, Infinity, Infinity], mx: [-Infinity, -Infinity, -Infinity] }; b.n++;
    for (let k = 0; k < 3; k++) { const v = idx[t * 3 + k]; for (let a = 0; a < 3; a++) { b.mn[a] = Math.min(b.mn[a], verts[v * 3 + a]); b.mx[a] = Math.max(b.mx[a], verts[v * 3 + a]); } }
  }
  for (const b of B) b.size = b.mx.map((m, i) => m - b.mn[i]);
  return B;
}
function write(out, verts, idx, cls) {
  const nt = idx.length / 3, order = [...Array(nt).keys()].sort((a, b) => cls[a] - cls[b]);
  const groups = []; for (const t of order) { const g = groups[groups.length - 1]; if (g && g.c === cls[t]) g.n += 3; else groups.push({ c: cls[t], n: 3 }); }
  const { mn, mx } = bounds(verts), nv = verts.length / 3, ni = idx.length, big = nv >= 65536;
  const head = 12 + 24 + groups.length * 8, posBytes = nv * 6, pad = (4 - ((head + posBytes) % 4)) % 4;
  const buf = Buffer.alloc(head + posBytes + pad + ni * (big ? 4 : 2));
  let o = 0; const u32 = (x) => { buf.writeUInt32LE(x, o); o += 4; }, f32 = (x) => { buf.writeFloatLE(x, o); o += 4; };
  u32(nv); u32(ni); u32(groups.length); mn.forEach(f32); mx.forEach(f32); groups.forEach(g => u32(g.n)); groups.forEach(g => u32(g.c));
  for (let i = 0; i < verts.length; i++) { const a = i % 3, s = (mx[a] - mn[a]) || 1; buf.writeInt16LE(Math.round(((verts[i] - mn[a]) / s) * 65534 - 32767), o); o += 2; }
  o += pad;
  for (const t of order) for (let k = 0; k < 3; k++) { const v = idx[t * 3 + k]; if (big) buf.writeUInt32LE(v, o); else buf.writeUInt16LE(v, o); o += big ? 4 : 2; }
  writeFileSync(out, buf);
  console.log(out, nv, 'verts', nt, 'tris', groups.map(g => `${g.c}:${g.n / 3}`).join(' '), buf.length, 'bytes');
}

// ---- weighted storage cube: 0.64 m edge, centred. Classes: 0 pale (corner blocks, discs), 1 grey (face
// panels, chamfers), 2 dark (grooves, emblem edges), 3 glow (emblem ring, plus a ring baked round each disc)
{
  const { verts: v0, idx: i0 } = weld(readStl(process.argv[2]));
  const { mn, mx } = bounds(v0), c = mn.map((m, i) => (m + mx[i]) / 2), s = 0.64 / Math.max(...mx.map((m, i) => m - mn[i]));
  const verts = [...v0].map((v, i) => (v - c[i % 3]) * s), H = 0.32;
  const idx = [...i0], nt0 = idx.length / 3, cls = [];
  for (let t = 0; t < nt0; t++) {
    const P = [0, 1, 2].map(k => [0, 1, 2].map(a => verts[idx[t * 3 + k] * 3 + a]));
    const e1 = P[1].map((x, a) => x - P[0][a]), e2 = P[2].map((x, a) => x - P[0][a]);
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...n) || 1;
    const cen = [0, 1, 2].map(a => (P[0][a] + P[1][a] + P[2][a]) / 3);
    const ax = [0, 1, 2].reduce((b, a) => Math.abs(cen[a]) > Math.abs(cen[b]) ? a : b, 0), u = [0, 1, 2].filter(a => a !== ax);
    const depth = Math.abs(cen[ax]) / H, r = Math.hypot(cen[u[0]], cen[u[1]]) / H, flat = Math.abs(n[ax]) / l > 0.99 && Math.sign(n[ax]) === Math.sign(cen[ax]);
    if (flat && depth > 0.975 && depth < 0.995 && r < 0.4) cls.push(3);   // the emblem's raised ring glows
    else if (!flat && depth > 0.92 && r < 0.58) cls.push(2);  // emblem edges, so the iris reads
    else if (depth < 0.9) cls.push(2);                   // groove floors and inner walls
    else if (flat && depth > 0.95) cls.push(0);          // corner blocks and edge pads
    else if (flat && depth > 0.93 && r < 0.6) cls.push(0); // the raised disc
    else cls.push(1);                                    // recessed face panel and chamfers
  }
  // glow ring just above each disc (6 faces x 40 segments)
  const SEG = 40, R0 = 0.47 * H, R1 = 0.53 * H, D = 0.946 * H;
  for (let ax = 0; ax < 3; ax++) for (const sg of [1, -1]) {
    const u = (ax + 1) % 3, w = (ax + 2) % 3, base = verts.length / 3;
    for (let k = 0; k < SEG; k++) for (const R of [R0, R1]) {
      const a = (k / SEG) * Math.PI * 2, p = [0, 0, 0]; p[ax] = sg * D; p[u] = Math.cos(a) * R; p[w] = Math.sin(a) * R; verts.push(...p);
    }
    for (let k = 0; k < SEG; k++) {
      const a0 = base + k * 2, b0 = base + ((k + 1) % SEG) * 2;
      // wind so the ring faces outward along sg * axis
      if (sg > 0) idx.push(a0, a0 + 1, b0 + 1, a0, b0 + 1, b0); else idx.push(a0, b0 + 1, a0 + 1, a0, b0, b0 + 1);
      cls.push(3, 3);
    }
  }
  write('src/assets/models/cube.bin', new Float32Array(verts), Uint32Array.from(idx), Uint8Array.from(cls));
}
// ---- sentry turret: z-up STL with the eye on -y -> game y-up, eye on +z; 0.92 m tall, base at -0.40
// Classes: 0 white (egg body, side wings, legs), 1 dark (gun pods, underside, plates), 2 gunmetal (rods, cables), 3 lens
{
  let { verts, idx } = weld(readStl(process.argv[3]));
  for (let i = 0; i < verts.length; i += 3) { const y = verts[i + 1], z = verts[i + 2]; verts[i + 1] = z; verts[i + 2] = -y; }
  const { mn, mx } = bounds(verts), s = 0.92 / (mx[1] - mn[1]), cx = (mn[0] + mx[0]) / 2, cz = (mn[2] + mx[2]) / 2;
  for (let i = 0; i < verts.length; i += 3) { verts[i] = (verts[i] - cx) * s; verts[i + 1] = (verts[i + 1] - mn[1]) * s - 0.40; verts[i + 2] = (verts[i + 2] - cz) * s; }
  // the left side wing doesn't survive decimation cleanly; the model is symmetric, so mirror the right one
  {
    const pt0 = parts(idx, verts.length / 3), B0 = partBounds(verts, idx, pt0);
    const wing = (side) => B0.findIndex(b => b.size[1] > 0.3 && b.size[0] < 0.12 && (b.mn[1] + b.mx[1]) / 2 > -0.05 && Math.sign(b.mn[0] + b.mx[0]) === side && Math.abs(b.mn[0] + b.mx[0]) > 0.1);
    const L = wing(-1), R = wing(1);
    if (L >= 0 && R >= 0) {
      const keep = [], map = new Map(), add = [];
      for (let t = 0; t < pt0.length; t++) {
        if (pt0[t] === L) continue;
        keep.push(idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]);
        if (pt0[t] === R) add.push(idx[t * 3], idx[t * 3 + 2], idx[t * 3 + 1]);   // flipped winding
      }
      const vv = [...verts];
      for (const i of add) if (!map.has(i)) { map.set(i, vv.length / 3); vv.push(-verts[i * 3], verts[i * 3 + 1], verts[i * 3 + 2]); }
      verts = Float32Array.from(vv); idx = Uint32Array.from([...keep, ...add.map(i => map.get(i))]);
      console.log('  mirrored the right wing onto the left');
    }
  }
  const pt = parts(idx, verts.length / 3), B = partBounds(verts, idx, pt), nt = idx.length / 3, cls = new Uint8Array(nt);
  const role = B.map(b => {
    const [w, h, d] = b.size, c = b.mn.map((m, i) => (m + b.mx[i]) / 2);
    if (h > 0.3) return 0;                                          // egg body, side wings, back leg
    if (b.mn[1] < -0.3 && h > 0.2) return 0;                         // legs
    if (c[2] > 0.08 && w < 0.06 && h < 0.06 && Math.abs(c[0]) < 0.03) return 3;   // eye at the front
    if (Math.min(w, h, d) < 0.025 && Math.max(w, h, d) > 0.07) return 2;          // rods, cables, wires
    return 1;                                                       // gun pods, underside, plates
  });
  for (let t = 0; t < nt; t++) cls[t] = role[pt[t]];
  B.forEach((b, i) => console.log('  part', i, b.n, b.size.map(x => x.toFixed(2)).join('x'), '->', role[i]));
  write('src/assets/models/sentry.bin', verts, idx, cls);
}
// ---- companion core shell (KESTREL, WREN, the boss): "Wheatley Homepod Mini V2" by ryanfiller (Thingiverse
// 6132847, CC BY), wheatley_hq_whole.stl decimated to ~12k triangles (tools/decimate-stl.py TARGET=12000
// FLOOR=200). STL: z up, front opening on -y, sphere centred on the origin, radius ~52.5 mm -> game: y up,
// front (eye) on +z, radius 0.42. Classes: 0 shell, 1 grey bands and rings, 2 dark handles and collar.
if (process.argv[4]) {
  const { verts, idx } = weld(readStl(process.argv[4]));
  const S = 0.42 / 52.5;
  const r0 = new Float32Array(verts.length / 3);
  for (let i = 0; i < verts.length; i += 3) {
    const x = verts[i], y = verts[i + 1], z = verts[i + 2];
    r0[i / 3] = Math.hypot(x, y, z);
    verts[i] = x * S; verts[i + 1] = z * S; verts[i + 2] = -y * S;
  }
  const nt = idx.length / 3, cls = new Uint8Array(nt);
  for (let t = 0; t < nt; t++) {
    const r = (r0[idx[t * 3]] + r0[idx[t * 3 + 1]] + r0[idx[t * 3 + 2]]) / 3;
    cls[t] = r <= 53.5 ? 0 : r <= 57.5 ? 1 : 2;
  }
  write('src/assets/models/core.bin', verts, idx, cls);
}
