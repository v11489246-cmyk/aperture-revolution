// Lightweight collision world: axis-aligned boxes in a spatial hash, sphere
// resolution and sphere sweeps. Purpose-built for arm locomotion where hands,
// head and feet are spheres pushed out of geometry.
import * as THREE from 'three';

const CELL = 4;
const _v = new THREE.Vector3();

export class Collider {
  constructor(min, max, opts = {}) {
    this.min = min.clone(); this.max = max.clone();
    this.tag = opts.tag || 'solid';      // solid | platform | door | deposit | water ...
    this.surface = opts.surface || 'concrete'; // affects sounds & grip
    this.slip = opts.slip || 0;          // 0 = grippy, 1 = ice
    this.enabled = true;
    this.dynamic = !!opts.dynamic;
    this.data = opts.data || null;
    this.vel = new THREE.Vector3();
    this._stamp = 0;
  }
  set(min, max) { this.min.copy(min); this.max.copy(max); }
  contains(p, pad = 0) { return p.x > this.min.x - pad && p.x < this.max.x + pad && p.y > this.min.y - pad && p.y < this.max.y + pad && p.z > this.min.z - pad && p.z < this.max.z + pad; }
}

export class PhysicsWorld {
  constructor() {
    this.grid = new Map();
    this.statics = [];
    this.dynamics = [];
    this.stamp = 1;
    this.waters = []; // {x0,x1,z0,z1,y}
  }
  clear() { this.grid.clear(); this.statics = []; this.dynamics = []; this.waters = []; }

  key(x, y, z) { return (x * 73856093) ^ (y * 19349663) ^ (z * 83492791); }
  addStatic(min, max, opts) {
    const c = new Collider(min, max, opts);
    this.statics.push(c);
    const x0 = Math.floor(c.min.x / CELL), x1 = Math.floor(c.max.x / CELL);
    const y0 = Math.floor(c.min.y / CELL), y1 = Math.floor(c.max.y / CELL);
    const z0 = Math.floor(c.min.z / CELL), z1 = Math.floor(c.max.z / CELL);
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
      const k = this.key(x, y, z);
      let arr = this.grid.get(k); if (!arr) this.grid.set(k, arr = []);
      arr.push(c);
    }
    return c;
  }
  addDynamic(min, max, opts = {}) { const c = new Collider(min, max, { ...opts, dynamic: true }); this.dynamics.push(c); return c; }
  removeDynamic(c) { const i = this.dynamics.indexOf(c); if (i >= 0) this.dynamics.splice(i, 1); }
  addWater(x0, x1, z0, z1, y) { const w = { x0, x1, z0, z1, y }; this.waters.push(w); return w; }
  waterAt(x, z) { let best = null; for (const w of this.waters) if (x > w.x0 && x < w.x1 && z > w.z0 && z < w.z1 && (!best || w.y > best.y)) best = w; return best; }

  query(min, max, out) {
    out.length = 0;
    const s = ++this.stamp;
    const x0 = Math.floor(min.x / CELL), x1 = Math.floor(max.x / CELL);
    const y0 = Math.floor(min.y / CELL), y1 = Math.floor(max.y / CELL);
    const z0 = Math.floor(min.z / CELL), z1 = Math.floor(max.z / CELL);
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
      const arr = this.grid.get(this.key(x, y, z));
      if (!arr) continue;
      for (const c of arr) if (c._stamp !== s && c.enabled) { c._stamp = s; out.push(c); }
    }
    for (const c of this.dynamics) if (c.enabled && c.max.x >= min.x && c.min.x <= max.x && c.max.y >= min.y && c.min.y <= max.y && c.max.z >= min.z && c.min.z <= max.z) out.push(c);
    return out;
  }

  // Push a sphere out of all boxes. Returns the collider with the deepest
  // contact (or null). `outNormal` receives the accumulated push direction.
  resolveSphere(pos, r, outNormal, filter) {
    const cands = this._cands || (this._cands = []);
    const mn = this._mn || (this._mn = new THREE.Vector3()), mx = this._mx || (this._mx = new THREE.Vector3());
    mn.set(pos.x - r, pos.y - r, pos.z - r); mx.set(pos.x + r, pos.y + r, pos.z + r);
    this.query(mn, mx, cands);
    let hit = null, best = 0;
    if (outNormal) outNormal.set(0, 0, 0);
    for (let iter = 0; iter < 3; iter++) {
      let any = false;
      for (const c of cands) {
        if (filter && !filter(c)) continue;
        const cx = Math.max(c.min.x, Math.min(pos.x, c.max.x));
        const cy = Math.max(c.min.y, Math.min(pos.y, c.max.y));
        const cz = Math.max(c.min.z, Math.min(pos.z, c.max.z));
        let dx = pos.x - cx, dy = pos.y - cy, dz = pos.z - cz;
        let d2 = dx * dx + dy * dy + dz * dz;
        if (d2 >= r * r) continue;
        let nx, ny, nz, depth;
        if (d2 > 1e-10) {
          const d = Math.sqrt(d2); nx = dx / d; ny = dy / d; nz = dz / d; depth = r - d;
        } else { // center inside: push along the axis of least penetration
          const px = Math.min(pos.x - c.min.x, c.max.x - pos.x), py = Math.min(pos.y - c.min.y, c.max.y - pos.y), pz = Math.min(pos.z - c.min.z, c.max.z - pos.z);
          nx = ny = nz = 0;
          if (px <= py && px <= pz) { nx = (pos.x - c.min.x < c.max.x - pos.x) ? -1 : 1; depth = px + r; }
          else if (py <= pz) { ny = (pos.y - c.min.y < c.max.y - pos.y) ? -1 : 1; depth = py + r; }
          else { nz = (pos.z - c.min.z < c.max.z - pos.z) ? -1 : 1; depth = pz + r; }
        }
        pos.x += nx * depth; pos.y += ny * depth; pos.z += nz * depth;
        if (outNormal) { outNormal.x += nx; outNormal.y += ny; outNormal.z += nz; }
        if (depth > best) { best = depth; hit = c; }
        any = true;
      }
      if (!any) break;
    }
    if (outNormal && hit) outNormal.normalize();
    return hit;
  }

  // Ray vs boxes (optionally inflated by radius => approximate sphere sweep).
  raycast(origin, dir, maxDist, radius = 0, filter) {
    const end = _v.copy(dir).multiplyScalar(maxDist).add(origin);
    const mn = new THREE.Vector3(Math.min(origin.x, end.x) - radius, Math.min(origin.y, end.y) - radius, Math.min(origin.z, end.z) - radius);
    const mx = new THREE.Vector3(Math.max(origin.x, end.x) + radius, Math.max(origin.y, end.y) + radius, Math.max(origin.z, end.z) + radius);
    const cands = this.query(mn, mx, []);
    let best = null;
    for (const c of cands) {
      if (filter && !filter(c)) continue;
      let tmin = 0, tmax = maxDist, nAxis = -1, nSign = 0;
      const o = [origin.x, origin.y, origin.z], d = [dir.x, dir.y, dir.z];
      const lo = [c.min.x - radius, c.min.y - radius, c.min.z - radius], hi = [c.max.x + radius, c.max.y + radius, c.max.z + radius];
      let ok = true;
      for (let a = 0; a < 3; a++) {
        if (Math.abs(d[a]) < 1e-9) { if (o[a] < lo[a] || o[a] > hi[a]) { ok = false; break; } continue; }
        let t1 = (lo[a] - o[a]) / d[a], t2 = (hi[a] - o[a]) / d[a], s = -1;
        if (t1 > t2) { const tt = t1; t1 = t2; t2 = tt; s = 1; }
        if (t1 > tmin) { tmin = t1; nAxis = a; nSign = s; }
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) { ok = false; break; }
      }
      if (!ok || nAxis < 0) continue; // started inside or missed
      if (!best || tmin < best.dist) {
        const normal = new THREE.Vector3(); normal.setComponent(nAxis, nSign);
        best = { dist: tmin, collider: c, normal, point: new THREE.Vector3().copy(dir).multiplyScalar(tmin).add(origin) };
      }
    }
    return best;
  }

  lineOfSight(a, b, filter) {
    const dir = new THREE.Vector3().subVectors(b, a); const len = dir.length();
    if (len < 0.01) return true;
    dir.divideScalar(len);
    const hit = this.raycast(a, dir, len, 0, filter || (c => c.tag !== 'water' && c.tag !== 'trigger'));
    return !hit;
  }
}
