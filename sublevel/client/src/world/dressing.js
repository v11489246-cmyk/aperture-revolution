// Set dressing: the small and medium props that make every space feel used and
// then abandoned. Static props are merged into the map builder's per-material
// buckets (so hundreds of props cost a handful of draw calls and receive baked
// light); only things that move (fans, swinging lamps, steam) are separate.
import * as THREE from 'three';
import { signTexture } from '../engine/textures.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
function rng(seed) { let s = seed >>> 0 || 3; return () => ((s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x6d2b79f5 >>> 0) / 4294967296); }

export class Dresser {
  constructor(world, seed = 1) { this.W = world; this.B = world.builder; this.r = rng(seed); }
  rand(a = 0, b = 1) { return a + (b - a) * this.r(); }
  pick(arr) { return arr[Math.floor(this.r() * arr.length)]; }

  // transform + merge a geometry into a material bucket
  put(geo, mat, pos, rot = [0, 0, 0], scl = [1, 1, 1]) {
    _m.compose(_p.set(...pos), _q.setFromEuler(_e.set(...rot)), _s.set(...scl));
    geo.applyMatrix4(_m); this.B.addGeo(geo, mat); return geo;
  }
  solid(min, max, surface = 'metal') { this.W.physics.addStatic(new THREE.Vector3(...min), new THREE.Vector3(...max), { surface }); }

  // ------------------------------------------------------------ small clutter
  // Scatter of rubble, papers, cans, nuts & bolts, offcuts. Non-colliding, ankle height.
  debris(x0, z0, x1, z1, y = 0, n = 30, kinds = ['rock', 'paper', 'can', 'nut', 'chunk', 'stick']) {
    for (let i = 0; i < n; i++) {
      const x = this.rand(x0, x1), z = this.rand(z0, z1), k = this.pick(kinds), ry = this.rand(0, 6.28);
      switch (k) {
        case 'rock': { const s = this.rand(0.04, 0.14); this.put(new THREE.DodecahedronGeometry(s, 0), 'rock:' + (1 + (i % 4)), [x, y + s * 0.5, z], [this.rand(0, 3), ry, 0], [1, this.rand(0.5, 0.9), 1]); break; }
        case 'chunk': { const s = this.rand(0.1, 0.3); this.put(new THREE.BoxGeometry(s, s * 0.4, s * 0.8), 'concrete:' + (i % 5 + 1), [x, y + s * 0.18, z], [this.rand(-0.3, 0.3), ry, this.rand(-0.3, 0.3)]); break; }
        case 'paper': this.put(new THREE.PlaneGeometry(0.21, 0.29, 2, 2), 'plain:0x6a665c', [x, y + 0.006, z], [-Math.PI / 2 + this.rand(-0.08, 0.08), 0, ry]); break;
        case 'can': { if (this.r() < 0.5) this.put(new THREE.CylinderGeometry(0.033, 0.033, 0.12, 10), 'paint:' + (i % 6 + 1), [x, y + 0.033, z], [Math.PI / 2, ry, 0]); else this.put(new THREE.CylinderGeometry(0.033, 0.033, 0.12, 10), 'paint:' + (i % 6 + 1), [x, y + 0.06, z], [0, ry, 0]); break; }
        case 'nut': this.put(new THREE.CylinderGeometry(0.025, 0.025, 0.018, 6), 'steel:0x9a9a96', [x, y + 0.009, z], [0, ry, 0]); break;
        case 'stick': this.put(new THREE.BoxGeometry(this.rand(0.4, 1.1), 0.04, 0.09), 'crate', [x, y + 0.02, z], [0, ry, this.rand(-0.05, 0.05)]); break;
        case 'glass': for (let j = 0; j < 5; j++) this.put(new THREE.TetrahedronGeometry(this.rand(0.01, 0.03)), 'gloss:0xc8e0e0', [x + this.rand(-0.2, 0.2), y + 0.01, z + this.rand(-0.2, 0.2)], [this.rand(0, 3), this.rand(0, 3), 0]); break;
      }
    }
  }
  // irregular reflective puddle (flat disc with wobbly outline)
  puddle(x, z, r = 0.8, y = 0) {
    const pts = [], n = 18;
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, rr = r * (0.65 + this.r() * 0.45); pts.push(new THREE.Vector2(Math.cos(a) * rr, Math.sin(a) * rr * this.rand(0.6, 1))); }
    const geo = new THREE.ShapeGeometry(new THREE.Shape(pts));
    this.put(geo, 'wet:0x0b0d0e', [x, y + 0.004, z], [-Math.PI / 2, 0, this.rand(0, 6)]);
  }
  // dark smear / stain on the floor (oil, old blood, drag marks)
  stain(x, z, len = 1.5, y = 0, color = 0x1a0c08, ang = 0) {
    for (let i = 0; i < 6; i++) {
      const t = i / 5, w = 0.25 * (1 - t * 0.6);
      this.put(new THREE.CircleGeometry(w, 10), 'gloss:' + color, [x + Math.cos(ang) * len * t, y + 0.003 + i * 0.0003, z + Math.sin(ang) * len * t], [-Math.PI / 2, 0, 0], [1, this.rand(0.6, 1.2), 1]);
    }
  }

  // ------------------------------------------------------------ furniture & containers
  barrel(x, z, y = 0, o = {}) {
    const tipped = o.tipped ?? this.r() < 0.2, mat = o.mat || ('paint:' + (1 + Math.floor(this.r() * 6)));
    if (tipped) {
      const ry = this.rand(0, 6.28);
      const lay = (g) => { g.rotateZ(Math.PI / 2); g.rotateY(ry); g.translate(x, y + 0.3, z); return g; };
      this.B.addGeo(lay(new THREE.CylinderGeometry(0.3, 0.3, 0.88, 14)), mat);
      for (const k of [-0.41, 0, 0.41]) { const g = new THREE.TorusGeometry(0.305, 0.018, 4, 16); g.rotateY(Math.PI / 2); g.translate(k, 0, 0); g.rotateY(ry); g.translate(x, y + 0.3, z); this.B.addGeo(g, 'steel:0x555550'); }
      this.solid([x - 0.45, y, z - 0.45], [x + 0.45, y + 0.6, z + 0.45]);
      if (this.r() < 0.6) this.stain(x, z, 1.4, y, 0x10130a, this.rand(0, 6));
    } else {
      this.put(new THREE.CylinderGeometry(0.3, 0.3, 0.88, 14), mat, [x, y + 0.44, z]);
      for (const h of [0.03, 0.3, 0.6, 0.86]) this.put(new THREE.TorusGeometry(0.305, 0.018, 4, 16), 'steel:0x555550', [x, y + h, z], [Math.PI / 2, 0, 0]);
      this.put(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 8), 'steel:0x666660', [x + 0.15, y + 0.885, z + 0.05]);
      this.solid([x - 0.3, y, z - 0.3], [x + 0.3, y + 0.88, z + 0.3]);
    }
  }
  // row of tall lockers against a wall; facing: direction the doors face ('+x','-x','+z','-z')
  lockers(x, z, n, facing, y = 0) {
    const along = facing === '+x' || facing === '-x' ? 'z' : 'x', w = 0.5, d = 0.5, h = 1.95;
    const fs = facing[0] === '+' ? 1 : -1;
    const mat = 'paint:' + (2 + Math.floor(this.r() * 4));
    for (let i = 0; i < n; i++) {
      const cx = along === 'x' ? x + i * w : x, cz = along === 'z' ? z + i * w : z;
      const bw = along === 'x' ? w - 0.02 : d, bd = along === 'x' ? d : w - 0.02;
      this.put(new THREE.BoxGeometry(bw, h, bd), mat, [cx, y + h / 2, cz]);
      // door face details: vent slits + handle
      const fx = along === 'z' ? cx + fs * d / 2 : cx, fz = along === 'x' ? cz + fs * d / 2 : cz;
      const rot = along === 'z' ? [0, Math.PI / 2, 0] : [0, 0, 0];
      for (let k = 0; k < 4; k++) this.put(new THREE.BoxGeometry(0.3, 0.02, 0.012), 'plain:0x0a0a0a', [fx, y + 1.6 + k * 0.05, fz], rot);
      this.put(new THREE.BoxGeometry(0.03, 0.14, 0.03), 'steel:0x8a8a80', [fx + (along === 'x' ? 0.17 : 0), y + 1.05, fz + (along === 'z' ? 0.17 : 0)], rot);
      if (this.r() < 0.35) { // dented / name plate
        this.put(new THREE.BoxGeometry(0.12, 0.05, 0.006), 'plain:0xd8d0b0', [fx, y + 1.45, fz], rot);
      }
    }
    const len = n * w;
    if (along === 'x') this.solid([x - w / 2, y, z - d / 2], [x - w / 2 + len, y + h, z + d / 2]);
    else this.solid([x - d / 2, y, z - w / 2], [x + d / 2, y + h, z - w / 2 + len]);
  }
  table(x, z, y = 0, o = {}) {
    const w = o.w || 1.6, d = o.d || 0.8, h = 0.78, ry = o.ry || 0;
    const top = this.put(new THREE.BoxGeometry(w, 0.05, d), o.mat || 'paint:5', [x, y + h, z], [0, ry, 0]);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const lx = sx * (w / 2 - 0.06), lz = sz * (d / 2 - 0.06);
      this.put(new THREE.BoxGeometry(0.05, h, 0.05), 'steel:0x4a4a48', [x + lx * Math.cos(ry) + lz * Math.sin(ry), y + h / 2, z - lx * Math.sin(ry) + lz * Math.cos(ry)]);
    }
    this.solid([x - w / 2, y + h - 0.05, z - d / 2], [x + w / 2, y + h + 0.03, z + d / 2], 'metal');
    if (o.clutter !== false) {
      // clipboard, mug, papers, toolbox
      this.put(new THREE.BoxGeometry(0.23, 0.01, 0.31), 'crate', [x - w * 0.2, y + h + 0.03, z], [0, this.rand(-0.4, 0.4), 0]);
      this.put(new THREE.PlaneGeometry(0.21, 0.28), 'plain:0x7a7464', [x - w * 0.2, y + h + 0.037, z], [-Math.PI / 2, 0, this.rand(-0.4, 0.4)]);
      this.put(new THREE.CylinderGeometry(0.04, 0.035, 0.1, 10), 'gloss:0x6a2018', [x + w * 0.3, y + h + 0.075, z + 0.1]);
      if (this.r() < 0.5) this.toolbox(x + w * 0.1, z - 0.15, y + h + 0.025);
    }
  }
  chair(x, z, y = 0, ry = 0, fallen = false) {
    const mat = 'paint:' + (1 + Math.floor(this.r() * 6));
    if (fallen) {
      this.put(new THREE.BoxGeometry(0.45, 0.04, 0.45), mat, [x, y + 0.24, z], [Math.PI / 2, ry, 0]);
      this.put(new THREE.BoxGeometry(0.45, 0.45, 0.04), mat, [x, y + 0.04, z + 0.2], [Math.PI / 2, ry, 0]);
      return;
    }
    this.put(new THREE.BoxGeometry(0.45, 0.04, 0.45), mat, [x, y + 0.46, z], [0, ry, 0]);
    this.put(new THREE.BoxGeometry(0.45, 0.45, 0.04), mat, [x - Math.sin(ry) * 0.21, y + 0.7, z - Math.cos(ry) * 0.21], [0, ry, 0]);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) this.put(new THREE.CylinderGeometry(0.015, 0.015, 0.46, 5), 'steel:0x3a3a38', [x + sx * 0.19, y + 0.23, z + sz * 0.19]);
  }
  toolbox(x, z, y = 0) {
    this.put(new THREE.BoxGeometry(0.42, 0.18, 0.2), 'paint:4', [x, y + 0.09, z], [0, this.rand(-0.3, 0.3), 0]);
    this.put(new THREE.TorusGeometry(0.07, 0.012, 4, 10, Math.PI), 'steel:0x2a2a2a', [x, y + 0.18, z]);
  }
  crateStack(x, z, y = 0, n = 3) {
    let h = y;
    for (let i = 0; i < n; i++) {
      const s = this.rand(0.6, 1.05); const ox = this.rand(-0.15, 0.15), oz = this.rand(-0.15, 0.15);
      this.B.box([x + ox - s / 2, h, z + oz - s / 2], [x + ox + s / 2, h + s, z + oz + s / 2], 'crate', { texScale: s, surface: 'wood' });
      h += s; if (this.r() < 0.4) break;
    }
  }
  // wooden pallet with sacks / ore
  pallet(x, z, y = 0, load = 'sacks') {
    for (let i = 0; i < 5; i++) this.put(new THREE.BoxGeometry(1.2, 0.03, 0.16), 'crate', [x, y + 0.13, z - 0.45 + i * 0.225]);
    for (const k of [-0.5, 0, 0.5]) this.put(new THREE.BoxGeometry(0.1, 0.1, 1.1), 'crate', [x + k, y + 0.05, z]);
    if (load === 'sacks') for (let i = 0; i < 4; i++) this.put(new THREE.SphereGeometry(0.28, 8, 6), 'cloth', [x - 0.3 + (i % 2) * 0.6, y + 0.3 + Math.floor(i / 2) * 0.25, z - 0.2 + (i % 2) * 0.3], [0, this.rand(0, 3), 0], [1.1, 0.55, 0.8]);
    else for (let i = 0; i < 9; i++) this.put(new THREE.DodecahedronGeometry(this.rand(0.1, 0.18), 0), 'rock:3', [x + this.rand(-0.45, 0.45), y + 0.25, z + this.rand(-0.4, 0.4)]);
    this.solid([x - 0.6, y, z - 0.55], [x + 0.6, y + 0.35, z + 0.55], 'wood');
  }
  // gas cylinders chained to a wall
  cylinders(x, z, n = 3, y = 0) {
    for (let i = 0; i < n; i++) {
      const cx = x + i * 0.3;
      this.put(new THREE.CylinderGeometry(0.11, 0.11, 1.3, 12), this.pick(['gloss:0x2a4a30', 'gloss:0x6a1a14', 'gloss:0x8a8a20']), [cx, y + 0.65, z]);
      this.put(new THREE.SphereGeometry(0.11, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 'steel:0x6a6a60', [cx, y + 1.3, z]);
      this.put(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 6), 'steel:0xb08a30', [cx, y + 1.45, z]);
    }
    this.put(new THREE.TorusGeometry(0.5, 0.01, 4, 16, Math.PI), 'steel:0x444444', [x + (n - 1) * 0.15, y + 1.0, z - 0.05], [0, 0, 0], [n * 0.35, 0.2, 1]);
    this.solid([x - 0.12, y, z - 0.12], [x + (n - 1) * 0.3 + 0.12, y + 1.4, z + 0.12]);
  }

  // ------------------------------------------------------------ machinery
  // generator / control cabinet with gauges, conduit and a status lamp
  machine(x, z, w = 2, d = 1, h = 1.8, y = 0, o = {}) {
    const mat = o.mat || 'paint:' + (1 + Math.floor(this.r() * 6));
    this.B.box([x - w / 2, y, z - d / 2], [x + w / 2, y + h, z + d / 2], mat, { texScale: 1.2 });
    this.B.box([x - w / 2 - 0.05, y, z - d / 2 - 0.05], [x + w / 2 + 0.05, y + 0.12, z + d / 2 + 0.05], 'steel:0x2a2a28', { collide: false });
    const face = o.face || '+z', fs = face[0] === '+' ? 1 : -1, fx = face[1] === 'x';
    const F = (u, v, depth = 0) => fx ? [x + fs * (w / 2 + depth), y + v, z + u] : [x + u, y + v, z + fs * (d / 2 + depth)];
    const rot = fx ? [0, Math.PI / 2, 0] : [0, 0, 0];
    const span = fx ? d : w;
    // gauges
    for (let i = 0; i < 3; i++) {
      const u = -span * 0.3 + i * span * 0.3;
      this.put(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 14), 'steel:0x8a8a80', F(u, h * 0.72, 0.015), [rot[0] + Math.PI / 2, rot[1], 0]);
      this.put(new THREE.CircleGeometry(0.065, 14), 'plain:0xd8d4c0', F(u, h * 0.72, 0.032), fx ? [0, fs * Math.PI / 2, 0] : [0, fs > 0 ? 0 : Math.PI, 0]);
      this.put(new THREE.BoxGeometry(0.006, 0.055, 0.004), 'plain:0x8a1010', F(u, h * 0.72 + 0.02, 0.036), [rot[0], rot[1], this.rand(-1.2, 1.2)]);
    }
    // vents, warning plate, conduit up into the ceiling
    for (let k = 0; k < 6; k++) this.put(new THREE.BoxGeometry(fx ? 0.02 : span * 0.5, 0.025, fx ? span * 0.5 : 0.02), 'plain:0x080808', F(0, h * 0.25 + k * 0.06, 0.005));
    this.put(new THREE.BoxGeometry(fx ? 0.01 : 0.4, 0.14, fx ? 0.4 : 0.01), 'hazard', F(span * 0.25, h * 0.5, 0.008));
    if (o.conduit !== false) { const top = o.ceiling ?? (y + h + 2); this.B.pipe([x + w * 0.3, y + h, z], [x + w * 0.3, top, z], 0.07, 'metal:4', false); this.B.pipe([x - w * 0.3, y + h, z], [x - w * 0.3, top, z], 0.05, 'steel:0x3a3a36', false); }
    // status lamp (dynamic: blinks)
    const lampPos = new THREE.Vector3(...F(-span * 0.38, h * 0.9, 0.03));
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: o.lamp ?? 0x30ff50 }));
    m.position.copy(lampPos); this.W.group.add(m);
    const ph = this.rand(0, 6);
    this.W.updaters.push((dt, t) => { m.visible = Math.sin(t * 2.2 + ph) > -0.3; });
    if (o.hum !== false) this.B.emitters.push({ pos: new THREE.Vector3(x, y + 1, z), sound: 'hum', vol: 0.15, rate: this.rand(0.6, 1.0) });
  }
  // wall vent with a slowly spinning fan behind the grille; facing = into the room
  vent(x, y, z, facing, size = 0.8) {
    const fx = facing[1] === 'x', fs = facing[0] === '+' ? 1 : -1;
    const rot = fx ? [0, Math.PI / 2, 0] : [0, 0, 0];
    const at = (d) => fx ? [x + fs * d, y, z] : [x, y, z + fs * d];
    // frame
    this.put(new THREE.BoxGeometry(size + 0.12, 0.06, 0.08), 'metal:4', [...at(0.04)].map((v, i) => i === 1 ? v + size / 2 + 0.03 : v), rot);
    this.put(new THREE.BoxGeometry(size + 0.12, 0.06, 0.08), 'metal:4', [...at(0.04)].map((v, i) => i === 1 ? v - size / 2 - 0.03 : v), rot);
    for (let k = 0; k < 7; k++) this.put(new THREE.BoxGeometry(size, 0.02, 0.06), 'steel:0x5a5a58', [...at(0.05)].map((v, i) => i === 1 ? v - size / 2 + (k + 0.5) * size / 7 : v), [rot[0] + 0.5, rot[1], 0]);
    this.put(new THREE.BoxGeometry(size, size, 0.02), 'plain:0x050505', at(-0.25), rot);
    // fan (separate mesh, animated)
    const fan = new THREE.Group();
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0x3a3a38, roughness: 0.55, metalness: 0.7 });
    for (let b = 0; b < 4; b++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(size * 0.42, size * 0.14, 0.01), bladeMat); bl.position.x = size * 0.22; const piv = new THREE.Group(); piv.rotation.z = b * Math.PI / 2; bl.rotation.x = 0.4; piv.add(bl); fan.add(piv); }
    fan.position.set(...at(-0.15)); fan.rotation.y = fx ? Math.PI / 2 : 0;
    this.W.group.add(fan);
    const speed = this.rand(1.5, 5);
    this.W.updaters.push((dt) => fan.rotateZ(dt * speed));
    this.B.emitters.push({ pos: new THREE.Vector3(...at(0)), sound: 'vent', vol: 0.12, rate: 0.8 + speed * 0.05 });
  }
  // cable tray running along the ceiling with bundled cables
  cableTray(a, b, y) {
    const A = new THREE.Vector3(a[0], y, a[1]), B = new THREE.Vector3(b[0], y, b[1]), len = A.distanceTo(B), mid = A.clone().add(B).multiplyScalar(0.5);
    const ang = Math.atan2(B.x - A.x, B.z - A.z);
    this.put(new THREE.BoxGeometry(0.4, 0.02, len), 'grate', [mid.x, y, mid.z], [0, ang, 0]);
    for (const s of [-1, 1]) this.put(new THREE.BoxGeometry(0.02, 0.08, len), 'metal:2', [mid.x + Math.cos(ang) * s * 0.2, y + 0.04, mid.z - Math.sin(ang) * s * 0.2], [0, ang, 0]);
    for (let k = 0; k < 4; k++) this.put(new THREE.CylinderGeometry(0.022, 0.022, len, 5), this.pick(['rubber', 'plain:0x3a1010', 'plain:0x101a30', 'rubber']), [mid.x + Math.cos(ang) * (-0.12 + k * 0.08), y + 0.035, mid.z - Math.sin(ang) * (-0.12 + k * 0.08)], [Math.PI / 2, 0, -ang]);
    for (let t = 0.5; t < len; t += 2) { const p = A.clone().lerp(B, t / len); this.put(new THREE.BoxGeometry(0.03, 0.5, 0.03), 'steel:0x3a3a38', [p.x, y + 0.27, p.z]); }
  }
  // vertical I-beam column against a wall
  column(x, z, h, y = 0, mat = 'metal:2') {
    this.B.box([x - 0.15, y, z - 0.04], [x + 0.15, y + h, z + 0.04], mat, { collide: false });
    this.B.box([x - 0.15, y, z - 0.14], [x - 0.11, y + h, z + 0.14], mat, { collide: false });
    this.B.box([x + 0.11, y, z - 0.14], [x + 0.15, y + h, z + 0.14], mat, { collide: false });
    for (let k = 0.4; k < h; k += 1.2) this.put(new THREE.CylinderGeometry(0.02, 0.02, 0.02, 6), 'steel:0x555555', [x, y + k, z + 0.05], [Math.PI / 2, 0, 0]);
  }
  // planks nailed across (a barricaded doorway / window)
  barricade(x, z, w, h, axis = 'x', y = 0) {
    for (let i = 0; i < 4; i++) {
      const yy = y + 0.4 + i * (h - 0.6) / 3, tilt = this.rand(-0.25, 0.25);
      if (axis === 'x') this.put(new THREE.BoxGeometry(w + 0.3, 0.16, 0.04), 'crate', [x, yy, z], [0, 0, tilt]);
      else this.put(new THREE.BoxGeometry(0.04, 0.16, w + 0.3), 'crate', [x, yy, z], [tilt, 0, 0]);
    }
  }
  // fallen fluorescent tube + glass + exposed wire hanging from the ceiling
  fallenLight(x, z, ceil, y = 0) {
    this.put(new THREE.CylinderGeometry(0.018, 0.018, 1.1, 6), 'gloss:0xd8d8d0', [x, y + 0.02, z], [Math.PI / 2, 0, this.rand(0, 3)]);
    this.debris(x - 0.4, z - 0.4, x + 0.4, z + 0.4, y, 3, ['glass']);
    this.B.cable([x + 0.2, ceil, z], [x + 0.25, ceil - 1.2, z + 0.1], 0.05, 0.012);
  }
  // abandoned work spot: hard hat, lantern (weak flickering light), pickaxe leaning on wall
  campsite(x, z, y = 0, ry = 0) {
    this.put(new THREE.SphereGeometry(0.16, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), 'gloss:0xc89a18', [x + 0.4, y, z + 0.2], [Math.PI, 0, 0.3]);
    this.put(new THREE.CylinderGeometry(0.06, 0.07, 0.2, 10), 'steel:0x4a4a40', [x, y + 0.1, z]);
    const glowM = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffb050 }));
    glowM.position.set(x, y + 0.14, z); this.W.group.add(glowM);
    this.B.dynLights.push({ pos: new THREE.Vector3(x, y + 0.3, z), color: new THREE.Color(0xff9a40), intensity: 1.6, range: 4, flicker: 'flicker', mesh: glowM, seed: this.rand(0, 100) });
    this.put(new THREE.CylinderGeometry(0.02, 0.025, 0.9, 6), 'wood', [x - 0.5, y + 0.42, z - 0.3], [0.35, ry, 0.1]);
    this.put(new THREE.BoxGeometry(0.42, 0.05, 0.05), 'steel:0x5a5a58', [x - 0.5, y + 0.85, z - 0.15], [0.35, ry, 0.1]);
    this.debris(x - 0.8, z - 0.8, x + 0.8, z + 0.8, y, 6, ['paper', 'can', 'nut']);
  }
  // string of caged work bulbs (mines, tunnels): warm baked pools + a couple that flicker
  bulbString(a, b, n, color = 0xffb060) {
    const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b);
    this.B.cable(a, b, 0.35, 0.012);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, p = A.clone().lerp(Bv, t); p.y -= Math.sin(Math.PI * t) * 0.35 + 0.12;
      this.put(new THREE.SphereGeometry(0.05, 8, 6), 'emit:' + color, [p.x, p.y, p.z]);
      this.put(new THREE.CylinderGeometry(0.03, 0.045, 0.06, 8), 'steel:0x2a2a28', [p.x, p.y + 0.07, p.z]);
      if (this.r() < 0.2) this.B.dynLights.push({ pos: p.clone(), color: new THREE.Color(color), intensity: 1.2, range: 5, flicker: 'flicker', mesh: null, seed: this.rand(0, 100) });
      else this.B.light(p, color, 6, 0.75);
    }
  }
  // stencilled wall label / number (decal)
  stencil(text, center, facing, w = 1, h = 0.4, color = '#d9a614') {
    const m = this.B.decal(signTexture([text], { bg: 'rgba(0,0,0,0)', fg: color, border: 'rgba(0,0,0,0)', w: 512, h: 200 }), center, w, h, facing);
    m.material.transparent = true; m.material.depthWrite = false; m.material.polygonOffset = true; m.material.polygonOffsetFactor = -2;
    return m;
  }
  // steam vent: hissing puffs from a broken pipe joint
  steam(x, y, z, dir = [0, 1, 0]) {
    const pos = new THREE.Vector3(x, y, z), d = new THREE.Vector3(...dir);
    let t = this.rand(0, 2);
    this.W.updaters.push((dt) => {
      t -= dt;
      if (t <= 0) { t = 0.05; this.W.game.particles.emit(pos, { count: 2, color: 0x3a3c3c, speed: 1.4, life: 1.6, size: 0.22, dir: d, cone: 0.35, gravity: 0.6, drag: 1.5 }); }
    });
    this.B.emitters.push({ pos, sound: 'steam', vol: 0.18 });
  }
}

// ---------------------------------------------------------------- map-specific dressing
export function dressFoundry(W) {
  const D = new Dresser(W, 77), B = W.builder;
  // corrugated container walls + locking bars (containers are plain boxes in foundry.js)
  const cont = [[-12, -12, 0, 2], [-6, -14, 1, 1], [6, -13, 0, 1], [13, -11, 1, 2], [-14, -4, 1, 1], [14, 3, 1, 1], [-11, 12, 0, 1], [11, 13, 0, 2], [0, 15, 1, 1]];
  for (const [x, z, rot, stack] of cont) {
    const [sx, sz] = rot ? [1.3, 3] : [3, 1.3];
    for (let s = 0; s < stack; s++) {
      const y0 = s * 2.6;
      // ribs on the long faces
      const long = rot ? sz : sx;
      for (let k = -long + 0.25; k < long; k += 0.32) for (const side of [-1, 1]) {
        if (rot) D.put(new THREE.BoxGeometry(0.05, 2.4, 0.14), 'steel:0x3a3a36', [x + side * (sx + 0.02), y0 + 1.3, z + k]);
        else D.put(new THREE.BoxGeometry(0.14, 2.4, 0.05), 'steel:0x3a3a36', [x + k, y0 + 1.3, z + side * (sz + 0.02)]);
      }
      // door locking bars on one end
      for (const k of [-0.6, -0.2, 0.2, 0.6]) {
        if (rot) D.put(new THREE.CylinderGeometry(0.025, 0.025, 2.4, 6), 'steel:0x8a8a80', [x + k * sx, y0 + 1.3, z + sz + 0.04]);
        else D.put(new THREE.CylinderGeometry(0.025, 0.025, 2.4, 6), 'steel:0x8a8a80', [x + sx + 0.04, y0 + 1.3, z + k * sz]);
      }
      D.stencil(['SLX', 'MRK', 'TGU', 'OPR'][(x + z + s) & 3] + ' ' + (4400 + Math.abs(x * 37 + z * 11 + s)), rot ? [x + sx + 0.03, y0 + 2, z - 1] : [x - 1, y0 + 2, z + sz + 0.03], rot ? '+x' : '+z', 1.4, 0.35, '#e8e0d0');
    }
  }
  // furnace ring detail, ladle on chains, embers
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; D.put(new THREE.BoxGeometry(0.2, 6, 0.12), 'steel:0x2a2420', [Math.cos(a) * 3.35, 3, Math.sin(a) * 3.35], [0, -a, 0]); }
  for (const y of [1, 3, 5.3]) D.put(new THREE.TorusGeometry(3.4, 0.08, 6, 32), 'steel:0x3a3028', [0, y, 0], [Math.PI / 2, 0, 0]);
  D.put(new THREE.CylinderGeometry(1.1, 0.8, 1.2, 16, 1, true), 'metal:22:0x4a3a30', [6, 9.5, 0]);
  for (const s of [-1, 1]) B.cable([6 + s * 1, 10.1, 0], [6 + s * 0.2, 13.9, 0], 0.05, 0.03);
  const embers = new THREE.Vector3(0, 6.2, 0);
  let et = 0; W.updaters.push((dt) => { et -= dt; if (et <= 0) { et = 0.06; W.game.particles.emit(embers.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, 0, (Math.random() - 0.5) * 4)), { count: 1, color: 0xff7a20, speed: 1.6, life: 2.4, size: 0.04, dir: new THREE.Vector3(0, 1, 0), cone: 0.5, gravity: 0.8, drag: 0.6 }); } });
  // conveyor along the south wall with rollers + ore heaps
  B.box([-14, 0.9, 18.2], [14, 1.05, 19.4], 'rubber', { surface: 'metal' });
  for (let x = -13.5; x < 14; x += 0.6) D.put(new THREE.CylinderGeometry(0.07, 0.07, 1.3, 8), 'steel:0x6a6a60', [x, 0.82, 18.8], [Math.PI / 2, 0, 0]);
  for (let x = -13.5; x < 14; x += 3) for (const z of [18.25, 19.35]) D.put(new THREE.BoxGeometry(0.08, 0.9, 0.08), 'paint:4', [x, 0.45, z]);
  for (let x = -12; x < 13; x += 4.5) D.put(new THREE.DodecahedronGeometry(0.35, 0), 'rock:12', [x + D.rand(-1, 1), 1.25, 18.8], [D.rand(0, 3), D.rand(0, 3), 0], [1, 0.6, 1]);
  B.emitters.push({ pos: new THREE.Vector3(0, 1, 18.8), sound: 'machinery', vol: 0.25, rate: 0.6 });
  // molds, slag heaps, gas cylinders, lockers in the control room
  for (const [x, z] of [[-4, -4.5], [4.5, 4.2], [-4.5, 4.5]]) { D.put(new THREE.BoxGeometry(1.2, 0.35, 0.7), 'steel:0x2a2622', [x, 0.18, z]); D.put(new THREE.BoxGeometry(1.0, 0.05, 0.5), 'emit:' + 0x5a1a04, [x, 0.36, z]); }
  D.debris(-19, -19, 19, 19, 0, 120, ['rock', 'nut', 'chunk', 'can', 'stick']);
  D.debris(-19, -19, 19, -17, 4, 20, ['nut', 'paper']);
  D.cylinders(-19.6, -15, 4);
  D.lockers(20.4, 3.4, 5, '+x'); // inside the control room, beside the doorway
  D.machine(25, 5.3, 2, 0.8, 1.9, 0, { face: '-z', ceiling: 4, lamp: 0xffa020 });
  D.chair(27, -3.6, 0, Math.PI * 0.8); D.chair(27.5, 4.2, 0, 0.2, true);
  D.debris(20.5, -5.5, 29.5, 5.5, 0, 30, ['paper', 'paper', 'can', 'glass']);
  // slag pit: glowing cracks, embers, heat
  for (let k = 0; k < 9; k++) D.put(new THREE.BoxGeometry(D.rand(0.6, 1.8), 0.02, 0.06), 'emit:' + 0xff5010, [D.rand(-29, -21), 0.01, D.rand(-5.5, 5.5)], [0, D.rand(0, 3), 0]);
  D.steam(-25, 0.1, -4, [0, 1, 0]); D.steam(-28, 0.1, 2, [0, 1, 0]);
  B.dynLights.push({ pos: new THREE.Vector3(-25, 0.6, 0), color: new THREE.Color(0xff5a10), intensity: 2, range: 7, flicker: 'pulse', mesh: null, seed: 4 });
  for (const x of [-19.8, 19.8]) for (const z of [-15, -5, 5, 15]) if (Math.abs(z) > 4) D.column(x + (x > 0 ? -0.1 : 0.1), z, 14);
  D.cableTray([-15, -19.5], [15, -19.5], 12); D.cableTray([-19.5, -15], [-19.5, 15], 12.5);
  D.vent(-19.98, 11, 0, '+x', 1.4); D.vent(19.98, 11, 10, '-x', 1.4);
  D.puddle(10, -2, 0.8); D.stain(-6, 2, 3, 0, 0x0d0b08, 0.3);
}

export function dressReservoir(W, R) {
  const D = new Dresser(W, 51), B = W.builder;
  // waterline stains and algae on the walls (the water used to be higher)
  for (const [x0, x1, z0, z1] of [[R.x0 + 0.01, R.x0 + 0.02, R.z0, R.z1], [R.x1 - 0.02, R.x1 - 0.01, R.z0, R.z1]]) {
    B.box([x0, 0.0, z0], [x1, 2.2, z1], 'gloss:0x0d1410', { collide: false });
    B.box([x0 + (x0 < 0 ? 0.005 : -0.005), 2.2, z0], [x1 + (x0 < 0 ? 0.005 : -0.005), 2.35, z1], 'gloss:0x1e2a14', { collide: false });
  }
  // outfall pipes pouring into the reservoir
  for (const [x, z, dir] of [[R.x0, -12, 1], [R.x1, 14, -1]]) {
    B.pipe([x, 4.5, z], [x + dir * 1.2, 4.5, z], 0.45, 'metal:4', false);
    const pos = new THREE.Vector3(x + dir * 1.25, 4.3, z);
    let t = 0; W.updaters.push((dt) => { t -= dt; if (t <= 0) { t = 0.03; W.game.particles.emit(pos, { count: 3, color: 0x4a6a6a, speed: 1.5, life: 0.9, size: 0.09, dir: new THREE.Vector3(dir, -0.4, 0), cone: 0.15, gravity: -9.8 }); } });
    B.emitters.push({ pos: new THREE.Vector3(x + dir * 1.5, 0.3, z), sound: 'steam', vol: 0.5, rate: 0.35 });
  }
  // dock props: lockers, barrels, life rings, crates, cable reels
  D.lockers(R.x0 + 0.3, R.startZ[0] + 1, 5, '+x', 0.6);
  for (const [x, z] of [[R.x1 - 1, R.startZ[0] + 1.5], [R.x1 - 1.8, R.startZ[0] + 1], [R.x1 - 1.2, R.goalZ[1] - 1.2]]) D.barrel(x, z, 0.6, { tipped: false });
  D.crateStack(R.x0 + 1.2, R.goalZ[1] - 1.5, 0.6, 3);
  for (const [x, z, f] of [[R.x0 + 0.06, R.startZ[1] - 2, 1], [R.x1 - 0.06, R.goalZ[0] + 3, -1]]) D.put(new THREE.TorusGeometry(0.32, 0.08, 8, 16), 'gloss:0xd85a18', [x + f * 0.05, 2.2, z], [0, Math.PI / 2, 0]);
  D.debris(R.x0 + 0.5, R.startZ[0] + 0.5, R.x1 - 0.5, R.startZ[1] - 0.8, 0.6, 30, ['nut', 'paper', 'can', 'chunk']);
  D.debris(R.x0 + 0.5, R.goalZ[0] + 0.8, R.x1 - 0.5, R.goalZ[1] - 0.5, 0.6, 24, ['nut', 'paper', 'can']);
  D.puddle(-4, R.startZ[0] + 4, 1.2, 0.6); D.puddle(6, R.goalZ[0] + 3, 1.0, 0.6);
  // ladders up from the water, chains hanging from the ceiling, columns
  for (const [x, z] of [[R.x0 + 0.15, -24], [R.x1 - 0.15, 8], [R.x0 + 0.15, 22]]) { for (const s of [-0.25, 0.25]) D.put(new THREE.BoxGeometry(0.05, 6, 0.05), 'steel:0x5a4a30', [x, 0, z + s]); for (let y = -2.5; y < 3; y += 0.35) D.put(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 5), 'steel:0x5a4a30', [x, y, z], [Math.PI / 2, 0, 0]); }
  for (const [x, z] of [[-8, -10], [9, 4], [-3, 18], [5, -26]]) { const len = D.rand(3, 6); for (let k = 0; k < len / 0.12; k++) D.put(new THREE.TorusGeometry(0.04, 0.012, 4, 8), 'steel:0x3a3a36', [x, 11.5 - k * 0.12, z], [0, (k % 2) * Math.PI / 2, 0]); }
  for (const x of [R.x0 + 0.1, R.x1 - 0.1]) for (let z = R.z0 + 6; z < R.z1; z += 10) D.column(x + (x > 0 ? -0.1 : 0.1), z, 15, R.floorY);
  D.stencil('RESERVOIR 2', [R.x1 - 0.02, 7.5, -4], '-x', 4, 1, '#c8c0a8');
  D.stencil('LEVEL 0.0', [R.x0 + 0.02, 0.4, -16], '+x', 1.2, 0.3, '#d8333a');
  D.vent(R.x0 + 0.02, 10, 10, '+x', 1.5); D.vent(R.x1 - 0.02, 10, -18, '-x', 1.5);
  D.cableTray([R.x0 + 1, R.z0 + 1], [R.x0 + 1, R.z1 - 1], 12);
}

export function dressLobby(W) {
  const D = new Dresser(W, 9), B = W.builder;
  D.lockers(-8.7, 5.6, 6, '+x'); D.lockers(8.7, -0.8 - 5, 3, '-x');
  // benches
  for (const [x, z] of [[-5.8, 1], [3.6, 2]]) { D.put(new THREE.BoxGeometry(2.2, 0.06, 0.4), 'wood', [x, 0.45, z]); for (const s of [-0.9, 0.9]) D.put(new THREE.BoxGeometry(0.06, 0.45, 0.36), 'steel:0x3a3a38', [x + s, 0.225, z]); W.physics.addStatic(new THREE.Vector3(x - 1.1, 0, z - 0.2), new THREE.Vector3(x + 1.1, 0.48, z + 0.2), { surface: 'wood' }); }
  D.toolbox(-5.2, 1.05, 0.48); D.put(new THREE.SphereGeometry(0.16, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), 'gloss:0xc89a18', [3.0, 0.48, 2], [0, 0.4, 0]);
  D.cylinders(-8.6, -8.6, 2); D.crateStack(8.2, 11.2, 0, 2);
  for (const x of [-8.8, 8.8]) for (const z of [-6, 0, 6]) D.column(x + (x > 0 ? -0.1 : 0.1), z, 6);
  D.cableTray([-6.5, -8.5], [-6.5, 11.5], 5.4); D.cableTray([6.5, -8.5], [6.5, 11.5], 5.4);
  D.vent(0, 5, 11.68, '-z', 1); D.debris(-8.5, -8.5, 8.5, 11.5, 0, 25, ['nut', 'paper', 'chunk']);
  D.stencil('EQUIPMENT ROOM', [-8.68, 3.2, 8.5], '+x', 2.4, 0.5); D.stencil('L-0', [8.68, 3.2, 8.5], '-x', 0.8, 0.5);
}
