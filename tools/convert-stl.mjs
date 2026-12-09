// Converts the supplied fan-made STL models (weighted storage cube, sentry turret) into compact
// game meshes: src/assets/models/<name>.bin. Each mesh is welded, placed and scaled into game units,
// and split into colour groups (STL files carry no colour), and positions are quantised to 16 bits.
//   node tools/convert-stl.mjs <cube.stl> <sentry.stl>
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

// ---- weighted storage cube: 0.64 m edge, centred. Classes: 0 pale panel, 1 grey bevel, 2 dark trim, 3 glow
{
  const { verts, idx } = weld(readStl(process.argv[2]));
  const { mn, mx } = bounds(verts), c = mn.map((m, i) => (m + mx[i]) / 2), s = 0.64 / Math.max(...mx.map((m, i) => m - mn[i]));
  for (let i = 0; i < verts.length; i++) verts[i] = (verts[i] - c[i % 3]) * s;
  const pt = parts(idx, verts.length / 3), B = partBounds(verts, idx, pt), nt = idx.length / 3, cls = new Uint8Array(nt);
  for (let t = 0; t < nt; t++) {
    const b = B[pt[t]], wide = Math.max(...b.size), thin = Math.min(...b.size);
    if (wide > 0.5) {                                   // the bevelled body: flat faces pale, chamfers grey
      const p = [0, 1, 2].map(k => idx[t * 3 + k] * 3), e1 = [0, 1, 2].map(a => verts[p[1] + a] - verts[p[0] + a]), e2 = [0, 1, 2].map(a => verts[p[2] + a] - verts[p[0] + a]);
      const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...n) || 1;
      cls[t] = Math.max(...n.map(x => Math.abs(x) / l)) > 0.99 ? 0 : 1;
    } else if (wide < 0.07 && thin < 0.02 && b.n <= 12) cls[t] = 2;   // corner tabs
    else {                                              // emblem rings, outermost to centre dot
      const d = wide / 0.64;
      cls[t] = d > 0.37 ? 2 : d > 0.3 ? 0 : d > 0.2 ? 3 : d > 0.12 ? 0 : 3;
    }
  }
  write('src/assets/models/cube.bin', verts, idx, cls);
}
// ---- sentry turret: z-up STL with the eye on +y -> game y-up, eye on +z; 0.92 m tall, base at -0.40
// Classes: 0 white shell, 1 dark trim, 2 gunmetal, 3 lens
{
  const { verts, idx } = weld(readStl(process.argv[3]));
  for (let i = 0; i < verts.length; i += 3) { const x = verts[i], y = verts[i + 1], z = verts[i + 2]; verts[i] = -x; verts[i + 1] = z; verts[i + 2] = y; }
  const { mn, mx } = bounds(verts), s = 0.92 / (mx[1] - mn[1]), cx = (mn[0] + mx[0]) / 2, cz = (mn[2] + mx[2]) / 2;
  for (let i = 0; i < verts.length; i += 3) { verts[i] = (verts[i] - cx) * s; verts[i + 1] = (verts[i + 1] - mn[1]) * s - 0.40; verts[i + 2] = (verts[i + 2] - cz) * s; }
  const pt = parts(idx, verts.length / 3), B = partBounds(verts, idx, pt), nt = idx.length / 3, cls = new Uint8Array(nt);
  // parts by role (sizes in metres after scaling)
  const role = B.map(b => {
    const [w, h, d] = b.size, cy = (b.mn[1] + b.mx[1]) / 2;
    if (h > 0.8) return 0;                                         // shell
    if (b.n >= 2000) return 3;                                     // eye dome
    if (w > 0.25 && d > 0.25 && h < 0.06) return 1;                // bands round the shell
    if (w > 0.15 && h > 0.15 && d < 0.06 && b.n < 400) return 1;   // eye socket ring
    if (h > 0.35 && b.n <= 12) return 0;                           // side wings
    if (b.n <= 12) return 1;                                       // wing trim, foot pads
    if (b.n >= 1000) return 1;                                     // ball feet
    return 2;                                                      // barrels and legs
  });
  for (let t = 0; t < nt; t++) cls[t] = role[pt[t]];
  write('src/assets/models/sentry.bin', verts, idx, cls);
}
