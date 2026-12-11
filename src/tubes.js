// Pneumatic transport tubes: the old facility's way of moving people, cubes and paperwork between
// floors. A tube is a polyline of points; points[0] is the intake mouth (open, facing back along the
// first segment) and the last point is the outlet. Step into the mouth (or drop a cube into it)
// while the tube has power and you are blown along the whole line at `speed`, then thrown out of
// the outlet at `exitSpeed` along its last segment. Tubes are visual only (no colliders): a rider's
// position is set along the path every tick (player.tube, see player.js), so a tube may run through
// walls, floors and ceilings. Optional `signal`: switched on for `hold` seconds each time a cube
// comes out of the outlet (send a cube to another room). `requires`: the signal that powers it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { loopAt, sfx } from './audio.js';

let mats = null;
function materials() {
  if (mats) return mats;
  mats = {
    glass: new THREE.MeshLambertMaterial({ color: 0xa8d4dc, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }),
    ring: new THREE.MeshLambertMaterial({ color: 0x6d6a62 }),
    mouth: new THREE.MeshLambertMaterial({ color: 0x8a5a2a }),
    off: new THREE.MeshBasicMaterial({ color: 0x5a2a20 }),
    on: new THREE.MeshBasicMaterial({ color: 0x7dffb0 }),
  };
  return mats;
}
const ringMats = new Map();
// a line's collars: brass washed with the line colour, faintly lit
const ringMat = (c) => {
  if (!ringMats.has(c)) { const col = new THREE.Color(0x6d6a62).lerp(new THREE.Color(c), 0.55); ringMats.set(c, new THREE.MeshLambertMaterial({ color: col, emissive: c, emissiveIntensity: 0.12 })); }
  return ringMats.get(c);
};
let canGeo = null;
const UP = new THREE.Vector3(0, 1, 0);
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
let uid = 0;

export class PneumaticTube {
  constructor(game, world, points, o = {}) {
    this.game = game; this.world = world; this.early = true;
    this.pts = points.map(p => new THREE.Vector3(...p));
    this.speed = o.speed || 9; this.exitSpeed = o.exitSpeed ?? 5;
    this.requires = o.requires || null; this.signal = o.signal || null; this.hold = o.hold ?? 1.5;
    this.cargo = !!o.cargo;   // cargo tubes are too narrow for a person: cubes only
    this.radius = o.radius || (this.cargo ? 0.55 : 0.85);
    // decor lines (background traffic) take nobody and have no bells; `traffic` canisters shuttle along them
    this.decor = !!o.decor; this.ring = o.ring ?? null; this.trafficN = o.traffic || 0; this.trafficSpeed = o.trafficSpeed || 12;
    this.id = 'tube' + (uid++);
    this.lens = []; this.total = 0;
    for (let i = 1; i < this.pts.length; i++) { const l = this.pts[i].distanceTo(this.pts[i - 1]); this.lens.push(l); this.total += l; }
    this.riders = [];          // { obj: 'player' | Cube, s }
    this.cool = new Map();     // object -> seconds before it can be taken in again
    this.sigT = 0;
    this.build();
  }

  get powered() { return !this.requires || this.world.signal(this.requires); }

  // position and tangent at distance s along the line
  at(s, out, dir) {
    let i = 0;
    while (i < this.lens.length - 1 && s > this.lens[i]) { s -= this.lens[i]; i++; }
    const a = this.pts[i], b = this.pts[i + 1];
    const t = Math.min(1, Math.max(0, s / this.lens[i]));
    out.lerpVectors(a, b, t);
    if (dir) dir.subVectors(b, a).normalize();
    return out;
  }

  build() {
    const m = materials(), scene = this.world.scene, r = this.radius;
    // every glass segment and joint is merged into one mesh, every collar into another (2 draw calls a tube)
    const glassGeos = [], ringGeos = [], mx = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1);
    const tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
    const ringGeo = new THREE.TorusGeometry(r + 0.04, 0.07, 6, 16), mid = new THREE.Vector3(), rq = new THREE.Quaternion();
    for (let i = 1; i < this.pts.length; i++) {
      const a = this.pts[i - 1], b = this.pts[i], len = this.lens[i - 1];
      const d = _a.subVectors(b, a).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(UP, d);
      glassGeos.push(new THREE.CylinderGeometry(r, r, len, 16, 1, true).applyMatrix4(mx.compose(mid.lerpVectors(a, b, 0.5), q, one)));
      // brass collars every 2.5 m
      const n = Math.max(1, Math.floor(len / 2.5));
      for (let k = 0; k <= n; k++) ringGeos.push(ringGeo.clone().applyMatrix4(mx.compose(mid.lerpVectors(a, b, k / n), rq.copy(q).multiply(tilt), one)));
    }
    // joints
    for (let i = 1; i < this.pts.length - 1; i++) glassGeos.push(new THREE.SphereGeometry(r, 12, 8).applyMatrix4(mx.makeTranslation(this.pts[i].x, this.pts[i].y, this.pts[i].z)));
    const merge = (geos, mat) => { const g = mergeGeometries(geos, false); geos.forEach(x => x.dispose()); const mesh = new THREE.Mesh(g, mat); scene.add(mesh); return mesh; };
    merge(glassGeos, m.glass); merge(ringGeos, this.ring != null ? ringMat(this.ring) : m.ring); ringGeo.dispose();
    // canisters: brass capsules running the line end to end, evenly spaced, looping
    this.traffic = [];
    if (this.trafficN) {
      canGeo ||= new THREE.CapsuleGeometry(r * 0.55, r * 1.4, 4, 10).rotateX(Math.PI / 2);
      for (let k = 0; k < this.trafficN; k++) {
        const c = new THREE.Mesh(canGeo, m.mouth); scene.add(c);
        this.traffic.push({ mesh: c, s: this.total * k / this.trafficN });
      }
    }
    if (this.decor) { this.lamps = []; this.mouthDir = new THREE.Vector3(); this.outDir = new THREE.Vector3(); this.lit = true; return; }
    // intake and outlet bells with a status lamp
    const bell = (p, d, intake) => {
      const g = new THREE.Group();
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.05, r + 0.35, 0.6, 16, 1, true), m.mouth);
      cone.material = m.mouth; cone.rotation.x = Math.PI / 2; cone.position.z = 0.3; g.add(cone);
      const lip = new THREE.Mesh(new THREE.TorusGeometry(r + 0.35, 0.08, 6, 18), m.ring); lip.position.z = 0.6; g.add(lip);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), m.off); lamp.position.set(0, r + 0.45, 0.45); g.add(lamp);
      g.position.copy(p); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.clone().negate().multiplyScalar(intake ? 1 : -1));
      scene.add(g);
      return lamp;
    };
    const d0 = new THREE.Vector3().subVectors(this.pts[1], this.pts[0]).normalize();
    const n = this.pts.length, dn = new THREE.Vector3().subVectors(this.pts[n - 1], this.pts[n - 2]).normalize();
    this.lamps = [bell(this.pts[0], d0, true), bell(this.pts[n - 1], dn, false)];
    this.mouthDir = d0; this.outDir = dn;
    this.lit = null;
  }

  take(obj) {
    if (this.riders.some(r => r.obj === obj) || (this.cool.get(obj) || 0) > 0) return;
    this.riders.push({ obj, s: 0 });
    sfx.padLaunch?.();
    if (obj !== 'player' && this.game.held === obj) this.game.dropHeld?.();
  }

  onRespawn() { this.riders = this.riders.filter(r => r.obj !== 'player'); this.game.player.tube = null; }

  tick(dt) {
    for (const t of this.traffic) {
      t.s = (t.s + this.trafficSpeed * dt) % this.total;
      this.at(t.s, t.mesh.position, _b); t.mesh.lookAt(_a.copy(t.mesh.position).add(_b));
    }
    if (this.decor) return;
    const on = this.powered;
    if (this.lit !== on) { this.lit = on; for (const l of this.lamps) l.material = on ? materials().on : materials().off; }
    for (const [k, v] of this.cool) this.cool.set(k, v - dt);
    if (this.sigT > 0) { this.sigT -= dt; if (this.sigT <= 0 && this.signal) this.world.signals.set(this.signal, false); }
    const pl = this.game.player, mouth = this.pts[0];
    if (on) {
      // intake: centre of the player (or a loose cube) inside the mouth, from in front of it
      const inMouth = (p) => {
        _a.subVectors(p, mouth); const ahead = _a.dot(this.mouthDir);
        return ahead > -1.1 && ahead < 0.3 && _a.addScaledVector(this.mouthDir, -ahead).length() < this.radius + 0.25;
      };
      // a person is taken only walking into the mouth (not brushing past the back of the bell)
      if (!this.cargo && this.game.state === 'playing' && inMouth(pl.pos) && pl.vel.dot(this.mouthDir) > 0.3) this.take('player');
      for (const c of this.game.cubes) if (!c.locked && c.body && this.game.held !== c && !c.isSentry && inMouth(c.pos)) this.take(c);
      loopAt(this.id, 'fan', mouth, Math.max(0, 1 - this.game.camera.position.distanceTo(mouth) / 10) * 0.6);
    } else loopAt(this.id, 'fan', mouth, 0);
    // carry (riders already in the line keep going even if the power drops)
    for (let i = this.riders.length - 1; i >= 0; i--) {
      const r = this.riders[i];
      r.s += this.speed * dt;
      const done = r.s >= this.total;
      const pos = this.at(Math.min(r.s, this.total), new THREE.Vector3(), _b);
      if (r.obj === 'player') {
        if (this.game.state === 'dead') { this.riders.splice(i, 1); continue; }
        if (done) {
          pos.addScaledVector(this.outDir, 0.9);
          pl.tube = { pos: pos.clone(), vel: this.outDir.clone().multiplyScalar(this.exitSpeed).add(new THREE.Vector3(0, this.outDir.y > -0.5 ? 1.5 : 0, 0)) };
        } else pl.tube = { pos: pos.clone(), vel: _b.clone().multiplyScalar(this.speed) };
      } else {
        const c = r.obj;
        if (done) pos.addScaledVector(this.outDir, 0.9);
        c.body.setGravityScale(done ? 1 : 0, true);
        c.body.setTranslation(pos, true);
        c.body.setLinvel(done ? this.outDir.clone().multiplyScalar(this.exitSpeed) : _b.clone().multiplyScalar(this.speed), true);
        if (done && this.signal) { this.world.signals.set(this.signal, true); this.sigT = this.hold; }
      }
      if (done) { this.riders.splice(i, 1); this.cool.set(r.obj, 0.8); sfx.land?.(2); }
    }
  }
}
