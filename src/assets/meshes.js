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
export function meshGeometry(name) {
  if (cache[name]) return cache[name];
  const bin = Uint8Array.from(atob(SRC[name]), c => c.charCodeAt(0));
  const dv = new DataView(bin.buffer);
  let o = 0; const u32 = () => { const v = dv.getUint32(o, true); o += 4; return v; }, f32 = () => { const v = dv.getFloat32(o, true); o += 4; return v; };
  const nv = u32(), ni = u32(), ng = u32();
  const mn = [f32(), f32(), f32()], mx = [f32(), f32(), f32()];
  const counts = Array.from({ length: ng }, u32), classes = Array.from({ length: ng }, u32);
  const pos = new Float32Array(nv * 3);
  for (let i = 0; i < nv * 3; i++) { const a = i % 3; pos[i] = mn[a] + ((dv.getInt16(o, true) + 32767) / 65534) * (mx[a] - mn[a]); o += 2; }
  o += (4 - (o % 4)) % 4;
  const idx = nv >= 65536 ? new Uint32Array(bin.buffer, o, ni) : new Uint16Array(bin.buffer.slice(o, o + ni * 2));
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g = toCreasedNormals(g, Math.PI / 6);            // sharp edges stay sharp, curved rings shade smoothly
  g.clearGroups();
  let start = 0;
  counts.forEach((n, i) => { g.addGroup(start, n, classes[i]); start += n; });
  g.computeBoundingSphere();
  g.userData.shared = true;
  return (cache[name] = g);
}
