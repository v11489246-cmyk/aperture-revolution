// Converts the project owner's supplied hanging-chassis model into two game meshes:
//   src/assets/models/chassis.bin       the body (ceiling disc, arm segments, joints, neck rods)
//   src/assets/models/chassis_head.bin  the oval head and its eye (class 3), so the game can swap the
//                                       head for a personality core (KESTREL takes the body over)
// Source: "glados" by Ami_SweetFang on Thingiverse (https://www.thingiverse.com/thing:804856),
// CC BY-SA 3.0, file glados_fixed.stl. Supplied by the project owner.
//   node tools/convert-glados.mjs <glados_fixed.stl>
// STL: z up -> game y up; the head faces -x in the file and +z in game. The ceiling disc's top lands at
// y = 0, centred on the disc in x/z, scaled so the head's centre hangs 5.4 m below the ceiling.
// Classes: 0 white shell, 1 grey joints, 2 dark (disc, rods), 3 the eye.
// Same binary format as tools/convert-stl.mjs.
import { writeFileSync } from 'node:fs';
import { readStl, weld, parts } from './stl-lib.mjs';

let { verts, idx } = weld(readStl(process.argv[2]));
for (let i = 0; i < verts.length; i += 3) {
  const x = verts[i], y = verts[i + 1], z = verts[i + 2];   // STL
  // y up (gy = z, gz0 = -y), then turn so the head (-x) faces +z: x' = gz0, z' = -x
  verts[i] = -y; verts[i + 1] = z; verts[i + 2] = -x;
}
const nv0 = verts.length / 3, pt = parts(idx, nv0), nt0 = idx.length / 3;
const B = [];
for (let t = 0; t < nt0; t++) {
  const b = B[pt[t]] ||= { id: pt[t], n: 0, mn: [1e9, 1e9, 1e9], mx: [-1e9, -1e9, -1e9] }; b.n++;
  for (let k = 0; k < 3; k++) { const v = idx[t * 3 + k]; for (let a = 0; a < 3; a++) { b.mn[a] = Math.min(b.mn[a], verts[v * 3 + a]); b.mx[a] = Math.max(b.mx[a], verts[v * 3 + a]); } }
}
const live = B.filter(Boolean);
live.forEach(b => { b.c = b.mn.map((m, i) => (m + b.mx[i]) / 2); b.size = b.mx.map((m, i) => m - b.mn[i]); });
// the ceiling disc: the highest part; the head: the parts at the front end (+z), the eye the small ball
const disc = live.reduce((a, b) => (b.mx[1] > a.mx[1] ? b : a));
const frontZ = Math.max(...live.map(b => b.mx[2]));
const eye = live.filter(b => b.mx[2] > frontZ - 0.6 && Math.max(...b.size) < 0.8).sort((a, b) => b.n - a.n)[0];
const headIds = new Set(live.filter(b => b.c[2] > eye.c[2] - 1.0 && b.mn[2] > eye.c[2] - 2.0 && Math.max(...b.size) < 3.6).map(b => b.id));
const shell = live.filter(b => headIds.has(b.id) && b !== eye);
const hm = [1e9, 1e9, 1e9], hx = [-1e9, -1e9, -1e9];
shell.forEach(b => { for (let a = 0; a < 3; a++) { hm[a] = Math.min(hm[a], b.mn[a]); hx[a] = Math.max(hx[a], b.mx[a]); } });
const headC = hm.map((m, i) => (m + hx[i]) / 2);
const top = disc.mx[1], S = 5.4 / (top - headC[1]), cx = disc.c[0], cz = disc.c[2];
const tf = (p) => [(p[0] - cx) * S, (p[1] - top) * S, (p[2] - cz) * S];
console.log('parts', live.length, 'head parts', [...headIds].join(','), 'eye', eye.id);
console.log('head centre', tf(headC).map(v => +v.toFixed(3)), 'head size', hm.map((m, i) => +((hx[i] - m) * S).toFixed(3)));
console.log('eye centre', tf(eye.c).map(v => +v.toFixed(3)), 'eye size', +(Math.max(...eye.size) * S).toFixed(3));
console.log('total height', +((top - Math.min(...live.map(b => b.mn[1]))) * S).toFixed(3), 'scale', +S.toFixed(4));

function write(file, pick, cls) {
  const keep = [], cl = [];
  for (let t = 0; t < nt0; t++) if (pick(pt[t])) { keep.push(idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]); cl.push(cls(pt[t])); }
  const map = new Map(), vv = [], ii = [];
  for (const v of keep) { if (!map.has(v)) { map.set(v, vv.length / 3); vv.push(...tf([verts[v * 3], verts[v * 3 + 1], verts[v * 3 + 2]])); } ii.push(map.get(v)); }
  const nt = ii.length / 3, order = [...Array(nt).keys()].sort((a, b) => cl[a] - cl[b]);
  const groups = []; for (const t of order) { const g = groups[groups.length - 1]; if (g && g.c === cl[t]) g.n += 3; else groups.push({ c: cl[t], n: 3 }); }
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < vv.length; i++) { mn[i % 3] = Math.min(mn[i % 3], vv[i]); mx[i % 3] = Math.max(mx[i % 3], vv[i]); }
  const nv = vv.length / 3, ni = ii.length, head = 12 + 24 + groups.length * 8, pad = (4 - ((head + nv * 6) % 4)) % 4;
  const wide = nv >= 65536, buf = Buffer.alloc(head + nv * 6 + pad + ni * (wide ? 4 : 2));
  let o = 0; const u32 = (x) => { buf.writeUInt32LE(x, o); o += 4; }, f32 = (x) => { buf.writeFloatLE(x, o); o += 4; };
  u32(nv); u32(ni); u32(groups.length); mn.forEach(f32); mx.forEach(f32); groups.forEach(g => u32(g.n)); groups.forEach(g => u32(g.c));
  for (let i = 0; i < vv.length; i++) { const a = i % 3, s = (mx[a] - mn[a]) || 1; buf.writeInt16LE(Math.round(((vv[i] - mn[a]) / s) * 65534 - 32767), o); o += 2; }
  o += pad;
  for (const t of order) for (let k = 0; k < 3; k++) { if (wide) buf.writeUInt32LE(ii[t * 3 + k], o); else buf.writeUInt16LE(ii[t * 3 + k], o); o += wide ? 4 : 2; }
  writeFileSync(file, buf);
  console.log(file, nv, 'verts', nt, 'tris', groups.map(g => `${g.c}:${g.n / 3}`).join(' '), buf.length, 'bytes');
}
// body: disc and thin rods dark, the big shell parts white, the rest grey
const bodyCls = (id) => { const b = B[id]; if (b === disc) return 2; if (Math.min(...b.size) < 0.4 * 1) return 2; return b.n > 1000 ? 0 : 1; };
write('src/assets/models/chassis.bin', (id) => !headIds.has(id), bodyCls);
write('src/assets/models/chassis_head.bin', (id) => headIds.has(id), (id) => (B[id] === eye ? 3 : B[id].n > 1000 ? 0 : 1));
