// Small STL helpers shared by tools/convert-stl.mjs: parse binary STL, weld, split into connected parts.
import { readFileSync } from 'node:fs';
export function readStl(path) {
  const b = readFileSync(path); const n = b.readUInt32LE(80);
  if (84 + 50 * n !== b.length) throw new Error('not a binary STL: ' + path);
  const pos = new Float32Array(n * 9);
  for (let i = 0; i < n; i++) for (let k = 0; k < 9; k++) pos[i * 9 + k] = b.readFloatLE(84 + 50 * i + 12 + 4 * k);
  return pos;
}
// weld identical corners (to 1e-4 of the model size) -> { verts: Float32Array, idx: Uint32Array }
export function weld(pos) {
  let span = 0; for (const v of pos) span = Math.max(span, Math.abs(v));
  const q = span * 1e-5, map = new Map(), verts = [], idx = new Uint32Array(pos.length / 3);
  for (let i = 0; i < pos.length / 3; i++) {
    const key = `${Math.round(pos[i * 3] / q)},${Math.round(pos[i * 3 + 1] / q)},${Math.round(pos[i * 3 + 2] / q)}`;
    let j = map.get(key); if (j === undefined) { j = verts.length / 3; verts.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); map.set(key, j); }
    idx[i] = j;
  }
  return { verts: new Float32Array(verts), idx };
}
// connected parts (triangles sharing a vertex) -> array of part ids per triangle
export function parts(idx, nv) {
  const p = new Int32Array(nv).map((_, i) => i);
  const f = (x) => { while (p[x] !== x) { p[x] = p[p[x]]; x = p[x]; } return x; };
  for (let t = 0; t < idx.length; t += 3) { const a = f(idx[t]), b = f(idx[t + 1]), c = f(idx[t + 2]); p[b] = a; p[f(c)] = a; }
  const ids = new Map(), out = new Int32Array(idx.length / 3);
  for (let t = 0; t < out.length; t++) { const r = f(idx[t * 3]); if (!ids.has(r)) ids.set(r, ids.size); out[t] = ids.get(r); }
  return out;
}
