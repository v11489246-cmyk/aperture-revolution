// Gels: coloured coatings that change how surfaces behave.
//   jump   (blue)        - you bounce off it: landing on it throws you back up at least ~3 m, more the
//                          further you fell; a coated wall kicks you away from it. Hold crouch to stand
//                          on it without bouncing. Cubes bounce too.
//   speed  (orange-red)  - run gel: on it you build up to roughly three times sprint speed with almost no
//                          friction, and keep that momentum when you leave it (long jumps off ledges).
//   portal (pale silver) - any solid surface it coats takes apertures, even dark metal.
// Gel comes from dispensers (a pipe that pours a stream of blobs; the blobs fly through apertures,
// so you can route the stream) or is pre-painted by the level (`gel` op). Splats are flat discs drawn
// with one instanced mesh per gel type; rectangles are single planes.
import * as THREE from 'three';
import { PW, PH } from './portals.js';

export const GELS = {
  jump: { color: 0x2f8cff, label: 'JUMP GEL' },
  speed: { color: 0xff6a2a, label: 'RUN GEL' },
  portal: { color: 0xdcd8f0, label: 'PORTAL GEL' },
};
const TYPES = Object.keys(GELS);
const MAX_SPLATS = 260;
const UP = new THREE.Vector3(0, 1, 0), _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
const Z = new THREE.Vector3(0, 0, 1);
let discGeo = null, blobGeo = null;
const mats = {};
// Gel lies a centimetre proud of the surface (and is pulled forward against flicker), so it would hide
// an aperture opened on it: every gel material cuts a hole where an open aperture is (portalCut).
const portalCut = {
  gelPortalInv0: { value: new THREE.Matrix4() }, gelPortalInv1: { value: new THREE.Matrix4() },
  gelPortalOn: { value: new THREE.Vector2(0, 0) }, gelPortalSize: { value: new THREE.Vector2(PW, PH) },
};
function cutPortals(m) {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, portalCut);
    sh.vertexShader = 'varying vec3 vGelW;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 gelW = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        gelW = instanceMatrix * gelW;
      #endif
      vGelW = (modelMatrix * gelW).xyz;`);
    sh.fragmentShader = 'varying vec3 vGelW;\nuniform mat4 gelPortalInv0;\nuniform mat4 gelPortalInv1;\nuniform vec2 gelPortalOn;\nuniform vec2 gelPortalSize;\n'
      + sh.fragmentShader.replace('void main() {', `void main() {
        if (gelPortalOn.x > 0.5) { vec3 l = (gelPortalInv0 * vec4(vGelW, 1.0)).xyz; if (abs(l.z) < 0.15 && dot(l.xy / gelPortalSize, l.xy / gelPortalSize) < 1.0) discard; }
        if (gelPortalOn.y > 0.5) { vec3 l = (gelPortalInv1 * vec4(vGelW, 1.0)).xyz; if (abs(l.z) < 0.15 && dot(l.xy / gelPortalSize, l.xy / gelPortalSize) < 1.0) discard; }`);
  };
  m.customProgramCacheKey = () => 'gel-portal-cut';
  return m;
}
// keep the cut in step with the apertures (called every tick by the gel system)
function syncPortalCut(game) {
  const ps = game.portals?.portals || [];
  for (let i = 0; i < 2; i++) {
    const p = ps[i], on = !!(p && p.placed);
    portalCut.gelPortalOn.value.setComponent(i, on ? 1 : 0);
    if (on) portalCut['gelPortalInv' + i].value.copy(p.inv);
  }
}
function mat(type) {
  return mats[type] ||= Object.assign(cutPortals(new THREE.MeshLambertMaterial({
    color: GELS[type].color, emissive: GELS[type].color, emissiveIntensity: type === 'portal' ? 0.15 : 0.35,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  })), { userData: { shared: true } });
}

// One per world (created on first use): the painted patches, their meshes, and the queries.
export class GelSystem {
  constructor(game, world) {
    this.game = game; this.world = world;
    this.splats = [];                  // { type, pos, n, r }
    this.rects = [];                   // { type, min, max, n } axis-aligned patches on a face
    discGeo ||= new THREE.CircleGeometry(1, 14);
    this.inst = {};
    for (const t of TYPES) {
      const im = new THREE.InstancedMesh(discGeo, mat(t), MAX_SPLATS); im.count = 0; im.frustumCulled = false;
      world.scene.add(im); this.inst[t] = im;
    }
    this.next = 0; this.dirty = false;
  }
  // paint a disc of gel at `pos` on a surface with normal `n`
  splat(type, pos, n, r = 0.75) {
    n = n.clone().normalize();
    // a fresh splat right on top of an existing one of the same type only grows it a little
    for (const s of this.splats) if (s.type === type && s.n.dot(n) > 0.95 && s.pos.distanceTo(pos) < s.r * 0.35) { s.r = Math.min(1.4, s.r + 0.05); this.dirty = true; return s; }
    const s = { type, pos: pos.clone(), n, r, born: this.next++ };
    // gel paints over other gel: drop older splats of other types that the new one covers
    this.splats = this.splats.filter(o => o.type === type || o.n.dot(n) < 0.95 || o.pos.distanceTo(pos) > r * 0.8);
    this.splats.push(s);
    if (this.splats.length > MAX_SPLATS) this.splats.shift();
    this.dirty = true;
    return s;
  }
  // a pre-painted rectangle on an axis-aligned face (min/max share one coordinate, the face plane)
  rect(type, min, max, n) {
    const r = { type, min, max, n: new THREE.Vector3(...n) };
    this.rects.push(r);
    const sx = max[0] - min[0], sy = max[1] - min[1], sz = max[2] - min[2];
    const w = r.n.x ? sz : sx, h = r.n.y ? sz : sy;
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat(type));
    plane.position.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2).addScaledVector(r.n, 0.012);
    plane.quaternion.setFromUnitVectors(Z, r.n);
    this.world.scene.add(plane);
    return r;
  }
  // which gel (if any) covers this surface point? n: the surface normal there
  at(p, n = UP, tol = 0.16) {
    let best = null, born = -1;
    for (const s of this.splats) {
      if (s.n.dot(n) < 0.8) continue;
      _v.copy(p).sub(s.pos); const off = _v.dot(s.n);
      if (Math.abs(off) > tol) continue;
      if (_v.addScaledVector(s.n, -off).length() < s.r && s.born > born) { best = s.type; born = s.born; }
    }
    if (best) return best;
    for (const r of this.rects) {
      if (r.n.dot(n) < 0.8) continue;
      const e = 0.01;
      const inside = [0, 1, 2].every(a => {
        const v = a === 0 ? p.x : a === 1 ? p.y : p.z, nn = a === 0 ? r.n.x : a === 1 ? r.n.y : r.n.z;
        return nn ? Math.abs(v - r.min[a]) < tol : v > r.min[a] - e && v < r.max[a] + e;
      });
      if (inside) return r.type;
    }
    return null;
  }
  // render: rebuild the instance matrices when splats changed
  tick() {
    syncPortalCut(this.game);
    // cubes bounce on jump gel
    for (const c of this.game.cubes) {
      if (c.held || !c.body) continue;
      const v = c.body.linvel();
      if (v.y < -2 && this.at(_v.set(c.pos.x, c.pos.y - 0.34, c.pos.z), UP, 0.2) === 'jump') c.body.setLinvel({ x: v.x, y: -v.y * 0.9 + 1, z: v.z }, true);
    }
    if (!this.dirty) return;
    this.dirty = false;
    const counts = {}; for (const t of TYPES) counts[t] = 0;
    for (const s of this.splats) {
      const im = this.inst[s.type], i = counts[s.type]++;
      _q.setFromUnitVectors(Z, s.n);
      _m.compose(_v.copy(s.pos).addScaledVector(s.n, 0.01 + (s.born % 7) * 0.0015), _q, _s.set(s.r, s.r, 1));
      im.setMatrixAt(i, _m);
    }
    for (const t of TYPES) { this.inst[t].count = counts[t]; this.inst[t].instanceMatrix.needsUpdate = true; }
  }
}
export function gelSystem(game, world) {
  if (!world.gel) { world.gel = new GelSystem(game, world); world.addEntity(world.gel); }
  return world.gel;
}

// A pipe that pours gel. dir: launch direction; opts { requires: signal, rate: blobs/s, speed, spread }
export class GelDispenser {
  constructor(game, world, type, pos, dir = [0, -1, 0], opts = {}) {
    this.game = game; this.world = world; this.type = type;
    this.pos = new THREE.Vector3(...pos); this.dir = new THREE.Vector3(...dir).normalize();
    this.requires = opts.requires || null; this.rate = opts.rate ?? 9; this.speed = opts.speed ?? 2.5; this.spread = opts.spread ?? 0.35;
    this.gel = gelSystem(game, world);
    this.blobs = []; this.acc = 0;
    blobGeo ||= new THREE.IcosahedronGeometry(0.14, 1);
    this.im = new THREE.InstancedMesh(blobGeo, mat(type), 48); this.im.count = 0; this.im.frustumCulled = false; world.scene.add(this.im);
    // the outlet: a short dark pipe with a coloured collar, pointing along dir
    const g = new THREE.Group();
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.9, 12), new THREE.MeshLambertMaterial({ color: 0x3a3f44 }));
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.07, 6, 16), mat(type)); collar.rotation.x = Math.PI / 2; collar.position.y = -0.42;
    g.add(pipe, collar); g.position.copy(this.pos).addScaledVector(this.dir, -0.45);
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), this.dir);
    world.scene.add(g);
    const pr = new THREE.Vector3().copy(this.pos).addScaledVector(this.dir, -0.45);
    const R = game.R, col = this.col = world.physics.createCollider(R.ColliderDesc.cylinder(0.45, 0.38).setTranslation(pr.x, pr.y, pr.z).setRotation(g.quaternion), world.fixedBody);
    world.setMeta(col, { kind: 'static', portalable: false, type: 'metal' });
  }
  get on() { return !this.requires || this.world.signal(this.requires); }
  tick(dt) {
    if (this.on) {
      this.acc += dt * this.rate;
      while (this.acc >= 1 && this.blobs.length < 48) {
        this.acc -= 1;
        const v = this.dir.clone().multiplyScalar(this.speed);
        v.x += (Math.random() - 0.5) * this.spread; v.z += (Math.random() - 0.5) * this.spread; v.y += (Math.random() - 0.5) * this.spread;
        this.blobs.push({ pos: this.pos.clone(), vel: v, age: 0 });
      }
    }
    const keep = [];
    for (const b of this.blobs) { b.age += dt; if (b.age < 8 && this.step(b, dt)) keep.push(b); }
    this.blobs = keep;
    for (let i = 0; i < this.blobs.length; i++) { _m.makeTranslation(this.blobs[i].pos.x, this.blobs[i].pos.y, this.blobs[i].pos.z); this.im.setMatrixAt(i, _m); }
    this.im.count = this.blobs.length; this.im.instanceMatrix.needsUpdate = true;
  }
  // ballistic step with ray casts; passes through open apertures like an energy orb. false = splatted
  step(b, dt) {
    const R = this.game.R, w = this.world, sys = this.game.portals;
    b.vel.y -= 15 * dt;
    let remaining = b.vel.length() * dt;
    for (let k = 0; k < 3 && remaining > 1e-4; k++) {
      const d = b.vel.clone().normalize();
      const hit = w.physics.castRayAndGetNormal(new R.Ray(b.pos, d), remaining + 0.1, true, R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, undefined, undefined,
        (col) => { if (col === this.col) return false; const m = w.getMeta(col); return m && (m.kind === 'static' || m.kind === 'door' || m.kind === 'cube' || m.kind === 'platform'); });
      if (!hit || hit.timeOfImpact > remaining + 0.1) { b.pos.addScaledVector(d, remaining); return true; }
      const surf = b.pos.clone().addScaledVector(d, hit.timeOfImpact);
      const through = sys.portalAtSurfacePoint(surf, hit.collider.handle);
      if (through !== -1) {
        const T = sys.teleportMatrix(through), q = sys.teleportQuat(through);
        b.pos.copy(surf.applyMatrix4(T)).addScaledVector(sys.portals[1 - through].normal, 0.15);
        b.vel.applyQuaternion(q);
        remaining -= hit.timeOfImpact;
        continue;
      }
      const m = w.getMeta(hit.collider);
      if (m?.kind === 'static' && m.type !== 'glass') {
        const n = new THREE.Vector3(hit.normal.x, hit.normal.y, hit.normal.z);
        this.gel.splat(this.type, surf, n, 0.6 + Math.random() * 0.35);
        if (Math.random() < 0.15) this.game.sfx?.splat?.();
      }
      return false;
    }
    return true;
  }
}
