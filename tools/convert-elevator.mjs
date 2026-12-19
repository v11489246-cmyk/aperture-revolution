// Converts the supplied fan-made elevator car (a Tinkercad design, "Terrific Jaiks.stl", supplied by the
// project owner, who says its terms allow use) into src/assets/models/elevator.bin for src/elevator.js.
// The STL holds two copies of the car side by side; the first (x < 25) is simplified from ~20.6k to 8k
// triangles first, then converted:
//   XMAX=25 TARGET=8000 python tools/simplify-stl.py Terrific_Jaiks.stl elevator_8k.stl
//   node tools/convert-elevator.mjs elevator_8k.stl
// STL: z up, floor top at z 11.6, roof cap from z ~105, radius ~38, spine on +y (doors opposite, on -y).
// Game (car-local): y up, floor top at y 0.12, doors on -z, 3.0 m from the floor to the roof cap.
// Classes: 0 white shell (base ring, roof cap, spine slab), 1 dark frame (pillars, rails, spine machinery),
// 2 floor tread. Same binary format as tools/convert-stl.mjs.
import { writeFileSync } from 'node:fs';
import { readStl, weld } from './stl-lib.mjs';

const FLOOR = 11.6, CAP = 105, S = 3.0 / (CAP - FLOOR), CX = -14.42, CY = 1.19, Y0 = 0.12;
const { verts: v0, idx: i0 } = weld(readStl(process.argv[2]));
// keep only the first copy's triangles
const keepV = new Int32Array(v0.length / 3).fill(-1), verts = [], idx = [], cls = [];
const src = [];
for (let t = 0; t < i0.length; t += 3) {
  const a = i0[t], b = i0[t + 1], c = i0[t + 2];
  if ((v0[a * 3] + v0[b * 3] + v0[c * 3]) / 3 > 25) continue;
  // the doorway (model -y, -146..-34 degrees round the car): drop the front pillar and the hand rail
  // across it, so the game's sliding doors open onto a clear way in
  {
    const mx = (v0[a * 3] + v0[b * 3] + v0[c * 3]) / 3, my = (v0[a * 3 + 1] + v0[b * 3 + 1] + v0[c * 3 + 1]) / 3, mz = (v0[a * 3 + 2] + v0[b * 3 + 2] + v0[c * 3 + 2]) / 3;
    const dg = Math.atan2(my - CY, mx - CX) * 180 / Math.PI, rr = Math.hypot(mx - CX, my - CY);
    if (dg > -146 && dg < -34 && rr > 24 && mz > 22 && mz < CAP - 1) continue;
  }
  for (const v of [a, b, c]) {
    if (keepV[v] < 0) {
      keepV[v] = verts.length / 3;
      const x = v0[v * 3], y = v0[v * 3 + 1], z = v0[v * 3 + 2];
      verts.push(-(x - CX) * S, (z - FLOOR) * S + Y0, (y - CY) * S);
    }
    idx.push(keepV[v]);
  }
  // classify in model units
  const P = [a, b, c].map(v => [v0[v * 3], v0[v * 3 + 1], v0[v * 3 + 2]]);
  const e1 = P[1].map((x, k) => x - P[0][k]), e2 = P[2].map((x, k) => x - P[0][k]);
  const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  const area = Math.hypot(...n) / 2, nz = n[2] / (2 * area || 1);
  const cen = [0, 1, 2].map(k => (P[0][k] + P[1][k] + P[2][k]) / 3);
  const r = Math.hypot(cen[0] - CX, cen[1] - CY), ang = Math.atan2(cen[1] - CY, cen[0] - CX) * 180 / Math.PI;
  const spine = ang > 55 && ang < 125 && r > 24;
  let k;
  if (Math.abs(cen[2] - FLOOR) < 0.6 && r < 31 && nz > 0.9) k = 2;              // the floor
  else if (cen[2] > 24 && cen[2] < CAP - 1) k = spine ? 0 : 1;                   // the spine white; pillars and rails dark
  else k = 0;                                                                    // base ring and roof cap
  cls.push(k);
}
const nt = idx.length / 3, order = [...Array(nt).keys()].sort((a, b) => cls[a] - cls[b]);
const groups = []; for (const t of order) { const g = groups[groups.length - 1]; if (g && g.c === cls[t]) g.n += 3; else groups.push({ c: cls[t], n: 3 }); }
const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
for (let i = 0; i < verts.length; i++) { const a = i % 3; mn[a] = Math.min(mn[a], verts[i]); mx[a] = Math.max(mx[a], verts[i]); }
const nv = verts.length / 3, ni = idx.length, big = nv >= 65536;
const head = 12 + 24 + groups.length * 8, posBytes = nv * 6, pad = (4 - ((head + posBytes) % 4)) % 4;
const buf = Buffer.alloc(head + posBytes + pad + ni * (big ? 4 : 2));
let o = 0; const u32 = (x) => { buf.writeUInt32LE(x, o); o += 4; }, f32 = (x) => { buf.writeFloatLE(x, o); o += 4; };
u32(nv); u32(ni); u32(groups.length); mn.forEach(f32); mx.forEach(f32); groups.forEach(g => u32(g.n)); groups.forEach(g => u32(g.c));
for (let i = 0; i < verts.length; i++) { const a = i % 3, s = (mx[a] - mn[a]) || 1; buf.writeInt16LE(Math.round(((verts[i] - mn[a]) / s) * 65534 - 32767), o); o += 2; }
o += pad;
for (const t of order) for (let k = 0; k < 3; k++) { const v = idx[t * 3 + k]; if (big) buf.writeUInt32LE(v, o); else buf.writeUInt16LE(v, o); o += big ? 4 : 2; }
writeFileSync('src/assets/models/elevator.bin', buf);
console.log('elevator.bin', nv, 'verts', nt, 'tris', groups.map(g => `${g.c}:${g.n / 3}`).join(' '), buf.length, 'bytes', 'bounds', mn.map(x => x.toFixed(2)), mx.map(x => x.toFixed(2)));
