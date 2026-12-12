// Supplied fan-made meshes (weighted storage cube, sentry turret, companion core shell, the hanging chassis), converted from STL by
// tools/convert-stl.mjs and embedded as base64. decodeMesh() rebuilds a BufferGeometry with creased
// normals and one draw group per colour class (see the converter for the class numbering).
import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import cubeB64 from 'virtual:mesh/cube';
import sentryB64 from 'virtual:mesh/sentry';
import coreB64 from 'virtual:mesh/core';
import directorateB64 from 'virtual:mesh/directorate';
import chassisB64 from 'virtual:mesh/chassis';
import chassisHeadB64 from 'virtual:mesh/chassis_head';

const SRC = { cube: cubeB64, sentry: sentryB64, core: coreB64, directorate: directorateB64, chassis: chassisB64, chassis_head: chassisHeadB64 };
const cache = {};
// lite: a reduced copy for small or distant instances (vertex clustering on a grid of `lite` cells across
// the largest extent; every kept triangle keeps its colour class, so bands and handles stay in place)
export function meshGeometry(name, lite = 0) {
  const key = lite ? name + '@' + lite : name;
  if (cache[key]) return cache[key];
  const bin = Uint8Array.from(atob(SRC[name]), c => c.charCodeAt(0));
  const dv = new DataView(bin.buffer);
  let o = 0; const u32 = () => { const v = dv.getUint32(o, true); o += 4; return v; }, f32 = () => { const v = dv.getFloat32(o, true); o += 4; return v; };
  const nv = u32(), ni = u32(), ng = u32();
  const mn = [f32(), f32(), f32()], mx = [f32(), f32(), f32()];
  const counts = Array.from({ length: ng }, u32), classes = Array.from({ length: ng }, u32);
  const pos = new Float32Array(nv * 3);
  for (let i = 0; i < nv * 3; i++) { const a = i % 3; pos[i] = mn[a] + ((dv.getInt16(o, true) + 32767) / 65534) * (mx[a] - mn[a]); o += 2; }
  o += (4 - (o % 4)) % 4;
  let idx = nv >= 65536 ? new Uint32Array(bin.buffer, o, ni) : new Uint16Array(bin.buffer.slice(o, o + ni * 2));
  let counts2 = counts;
  if (lite) {
    const ext = Math.max(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]), cell = ext / lite;
    const cid = new Int32Array(nv), seen = new Map();
    for (let v = 0; v < nv; v++) {
      const k = Math.floor((pos[v * 3] - mn[0]) / cell) + ',' + Math.floor((pos[v * 3 + 1] - mn[1]) / cell) + ',' + Math.floor((pos[v * 3 + 2] - mn[2]) / cell);
      let c = seen.get(k); if (c === undefined) { c = v; seen.set(k, v); } cid[v] = c;
    }
    const out = []; counts2 = []; let start = 0;
    for (const n of counts) {
      let kept = 0;
      for (let t = start; t < start + n; t += 3) {
        const a = cid[idx[t]], b = cid[idx[t + 1]], c = cid[idx[t + 2]];
        if (a === b || b === c || a === c) continue;
        out.push(a, b, c); kept += 3;
      }
      counts2.push(kept); start += n;
    }
    idx = nv >= 65536 ? new Uint32Array(out) : new Uint16Array(out);
  }
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g = toCreasedNormals(g, Math.PI / 6);            // sharp edges stay sharp, curved rings shade smoothly
  g.clearGroups();
  let start = 0;
  counts2.forEach((n, i) => { g.addGroup(start, n, classes[i]); start += n; });
  g.computeBoundingSphere();
  g.userData.shared = true;
  return (cache[key] = g);
}
