// Converts the project owner's supplied ceiling-arm STL (caroline.stl, supplied by the project owner, source
// unknown) into src/assets/models/directorate.bin: THE DIRECTORATE's hanging chassis in 3-6.
// The sphere on the end of the arm is dropped (a blue-eyed core replaces it in game); its centre is
// printed so src/directorate.js can mount the core there.
//   node tools/convert-arm.mjs <caroline.stl>
// STL: z up -> game y up, game z = -STL y. The ceiling mount's top lands at y = 0 (hang from the ceiling),
// 7.2 m tall, centred in x/z on the mount. Classes: 0 white arm segments, 1 grey segments, 2 dark mount.
// Same binary format as tools/convert-stl.mjs.
import { writeFileSync } from 'node:fs';
import { readStl, weld, parts } from './stl-lib.mjs';

let { verts, idx } = weld(readStl(process.argv[2]));
for (let i = 0; i < verts.length; i += 3) { const y = verts[i + 1], z = verts[i + 2]; verts[i + 1] = z; verts[i + 2] = -y; }
const nv0 = verts.length / 3, pt = parts(idx, nv0), nt0 = idx.length / 3;
const B = [];
for (let t = 0; t < nt0; t++) {
  const b = B[pt[t]] ||= { n: 0, mn: [1e9, 1e9, 1e9], mx: [-1e9, -1e9, -1e9] }; b.n++;
  for (let k = 0; k < 3; k++) { const v = idx[t * 3 + k]; for (let a = 0; a < 3; a++) { b.mn[a] = Math.min(b.mn[a], verts[v * 3 + a]); b.mx[a] = Math.max(b.mx[a], verts[v * 3 + a]); } }
}
B.forEach(b => { b.c = b.mn.map((m, i) => (m + b.mx[i]) / 2); b.size = b.mx.map((m, i) => m - b.mn[i]); });
const sphere = B.reduce((best, b, i) => (b.n > B[best].n ? i : best), 0);              // the densest part: the ball
const mount = B.reduce((best, b, i) => (b.mx[1] > B[best].mx[1] ? i : best), 0);       // the highest part: ceiling mount
const top = B[mount].mx[1], H = top - Math.min(...B.map(b => b.mn[1]));
const S = 7.2 / H, cx = B[mount].c[0], cz = B[mount].c[2];
const tf = (p) => [(p[0] - cx) * S, (p[1] - top) * S, (p[2] - cz) * S];
const keep = [], cls = [];
for (let t = 0; t < nt0; t++) {
  if (pt[t] === sphere) continue;
  keep.push(idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]);
  cls.push(pt[t] === mount ? 2 : pt[t] % 2);
}
const out = new Float32Array(verts.length);
for (let i = 0; i < nv0; i++) out.set(tf([verts[i * 3], verts[i * 3 + 1], verts[i * 3 + 2]]), i * 3);
console.log('core mount (sphere centre):', tf(B[sphere].c).map(v => +v.toFixed(3)), 'radius', +(Math.max(...B[sphere].size) / 2 * S).toFixed(3));

// write (same format as convert-stl.mjs), unused vertices compacted away
const map = new Map(), vv = [], ii = [];
for (const v of keep) { if (!map.has(v)) { map.set(v, vv.length / 3); vv.push(out[v * 3], out[v * 3 + 1], out[v * 3 + 2]); } ii.push(map.get(v)); }
const nt = ii.length / 3, order = [...Array(nt).keys()].sort((a, b) => cls[a] - cls[b]);
const groups = []; for (const t of order) { const g = groups[groups.length - 1]; if (g && g.c === cls[t]) g.n += 3; else groups.push({ c: cls[t], n: 3 }); }
const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < vv.length; i++) { mn[i % 3] = Math.min(mn[i % 3], vv[i]); mx[i % 3] = Math.max(mx[i % 3], vv[i]); }
const nv = vv.length / 3, ni = ii.length, head = 12 + 24 + groups.length * 8, pad = (4 - ((head + nv * 6) % 4)) % 4;
const buf = Buffer.alloc(head + nv * 6 + pad + ni * 2);
let o = 0; const u32 = (x) => { buf.writeUInt32LE(x, o); o += 4; }, f32 = (x) => { buf.writeFloatLE(x, o); o += 4; };
u32(nv); u32(ni); u32(groups.length); mn.forEach(f32); mx.forEach(f32); groups.forEach(g => u32(g.n)); groups.forEach(g => u32(g.c));
for (let i = 0; i < vv.length; i++) { const a = i % 3, s = (mx[a] - mn[a]) || 1; buf.writeInt16LE(Math.round(((vv[i] - mn[a]) / s) * 65534 - 32767), o); o += 2; }
o += pad;
for (const t of order) for (let k = 0; k < 3; k++) { buf.writeUInt16LE(ii[t * 3 + k], o); o += 2; }
writeFileSync('src/assets/models/directorate.bin', buf);
console.log('src/assets/models/directorate.bin', nv, 'verts', nt, 'tris', groups.map(g => `${g.c}:${g.n / 3}`).join(' '), buf.length, 'bytes');
