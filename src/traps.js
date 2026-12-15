// Traps and the crumbling old facility.
//  - Crusher: a hydraulic piston block that waits up, slams down, holds and rises again on a
//    fixed cycle. Anything under it when it comes down is crushed (the player dies, cubes respawn).
//  - Crumble: the old facility falls apart round you. The room shudders now and then (camera
//    shake, groan), and chunks of ceiling break off and fall: they are real physics bodies that
//    land and stay as rubble, hurt the player if they hit them on the way down, and are never
//    placed on the solution path (see the `avoid` boxes in a level's crumble options).
import * as THREE from 'three';
import { diff } from './difficulty.js';
import { loopAt } from './audio.js';

const inFoot = (p, min, max) => p.x > min[0] && p.x < max[0] && p.z > min[2] && p.z < max[2];
let crushMat = null, stripeMat = null, rubbleMat = null;

export class Crusher {
  // min/max: the footprint (x, z) and travel (y: max[1] = top when raised, min[1] = floor)
  constructor(game, world, min, max, opts = {}) {
    this.game = game; this.world = world; this.min = min; this.max = max;
    // Brutal runs the whole cycle faster (applied when the level is built)
    this.period = (opts.period ?? 3.2) * diff().trapSpeed; this.t = (opts.phase ?? 0) * this.period;
    this.h = opts.height ?? 1.2;                       // block thickness
    this.stopOn = opts.stopOn || null; this.gauntlet = !!opts.gauntlet;
    const sx = max[0] - min[0], sz = max[2] - min[2];
    crushMat ||= Object.assign(new THREE.MeshLambertMaterial({ color: 0x5a6066 }), { userData: { shared: true } });
    stripeMat ||= Object.assign(new THREE.MeshBasicMaterial({ color: 0xffb020 }), { userData: { shared: true } });
    this.mesh = new THREE.Group();
    const block = new THREE.Mesh(new THREE.BoxGeometry(sx, this.h, sz), crushMat); this.mesh.add(block);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(sx + 0.02, 0.12, sz + 0.02), stripeMat); stripe.position.y = -this.h / 2 + 0.1; this.mesh.add(stripe);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1, 10), crushMat); rod.position.y = this.h / 2 + 0.5; this.rod = rod; this.mesh.add(rod);
    world.scene.add(this.mesh);
    const R = game.R;
    this.body = world.physics.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation((min[0] + max[0]) / 2, max[1] - this.h / 2, (min[2] + max[2]) / 2));
    const col = world.physics.createCollider(R.ColliderDesc.cuboid(sx / 2, this.h / 2, sz / 2), this.body);
    world.setMeta(col, { kind: 'static', portalable: false, type: 'metal' });
    this.y = max[1] - this.h / 2; this.prevY = this.y;
    this.place();
  }
  // bottom of the block, as a function of the cycle position u in [0, 1)
  bottomAt(u) {
    const top = this.max[1] - this.h, floor = this.min[1];
    if (u < 0.45) return top;                                         // waiting up
    if (u < 0.53) { const k = (u - 0.45) / 0.08; return top + (floor - top) * k * k; }   // slam
    if (u < 0.70) return floor;                                       // hold
    return floor + (top - floor) * (u - 0.70) / 0.30;                // rise
  }
  place() {
    const x = (this.min[0] + this.max[0]) / 2, z = (this.min[2] + this.max[2]) / 2;
    this.body.setNextKinematicTranslation({ x, y: this.y, z });
    this.mesh.position.set(x, this.y, z);
    const len = Math.max(0.1, this.max[1] + 4 - (this.y + this.h / 2));
    this.rod.scale.y = len; this.rod.position.y = this.h / 2 + len / 2;
  }
  get down() { const u = (this.t / this.period) % 1; return u >= 0.45 && u < 0.70; }
  tick(dt) {
    // switched off (opts.stopOn signal): rise back to the top and stay there
    // (tests that are not about traps can hold the arrival gauntlets raised: game.holdGauntlets)
    if ((this.stopOn && this.world.signal(this.stopOn)) || (this.gauntlet && this.game.holdGauntlets)) {
      this.prevY = this.y; this.y = Math.min(this.max[1] - this.h / 2, this.y + dt * 3); this.place(); this.stopped = true; return;
    }
    this.t += dt;
    const u = (this.t / this.period) % 1, u0 = ((this.t - dt) / this.period) % 1;
    this.prevY = this.y; this.y = this.bottomAt(u) + this.h / 2;
    this.place();
    const g = this.game, p = g.player.pos, bottom = this.y - this.h / 2;
    // the slam is heard nearby only (the gauntlet pistons keep cycling while you work in the lab)
    if (u0 < 0.53 && u >= 0.53 && Math.hypot(p.x - (this.min[0] + this.max[0]) / 2, p.z - (this.min[2] + this.max[2]) / 2) < 14) g.sfx?.door?.();
    // the block is coming down (or resting) on someone
    if (this.y <= this.prevY && inFoot(p, this.min, this.max) && bottom < p.y + 0.9 && p.y < bottom + 0.2 + this.h) g.killPlayer('crushed');
    for (const c of g.cubes) if (!c.held && inFoot(c.pos, this.min, this.max) && bottom < c.pos.y + 0.3 && this.y < this.prevY) c.respawn?.();
  }
}

// A floor slab of the old wing that gives way: about `delay` seconds after you step on it, it shakes,
// drops and is gone. It comes back when you respawn.
export class FallingFloor {
  constructor(game, world, min, max, opts = {}) {
    this.game = game; this.world = world; this.min = min; this.max = max; this.delay = opts.delay ?? 0.7;
    const sx = max[0] - min[0], sy = max[1] - min[1], sz = max[2] - min[2];
    this.home = new THREE.Vector3((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
    this.mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), game.materials.floor);
    world.scene.add(this.mesh);
    const R = game.R;
    this.body = world.physics.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(this.home.x, this.home.y, this.home.z));
    this.col = world.physics.createCollider(R.ColliderDesc.cuboid(sx / 2, sy / 2, sz / 2).setFriction(0.8), this.body);
    world.setMeta(this.col, { kind: 'static', portalable: false, type: 'floor' });
    this.onRespawn();
  }
  onRespawn() { this.t = -1; this.drop = 0; this.v = 0; this.gone = false; this.col.setEnabled(true); this.mesh.visible = true; this.set(this.home); }
  set(p) { this.body.setNextKinematicTranslation({ x: p.x, y: p.y, z: p.z }); this.mesh.position.copy(p); }
  tick(dt) {
    if (this.gone) return;
    const p = this.game.player.pos, top = this.max[1];
    const on = p.x > this.min[0] - 0.25 && p.x < this.max[0] + 0.25 && p.z > this.min[2] - 0.25 && p.z < this.max[2] + 0.25 && Math.abs(p.y - 0.85 - top) < 0.3;
    if (this.t < 0 && on) { this.t = 0; this.game.sfx?.powerDown?.(); }
    if (this.t < 0) return;
    this.t += dt;
    const q = this.home.clone();
    // the slab only trembles visually (moving the collider would jostle whoever stands on it)
    if (this.t < this.delay * diff().floorDelay) { this.mesh.position.set(q.x + (Math.random() - 0.5) * 0.06, q.y, q.z + (Math.random() - 0.5) * 0.06); return; }
    this.v += 15 * dt; this.drop += this.v * dt; q.y -= this.drop; if (this.drop > 12) { this.gone = true; this.col.setEnabled(false); this.mesh.visible = false; }
    this.set(q);
  }
}

// Crumbling ceilings: opts { area: [min, max] (where chunks may fall), every: seconds between
// falls, avoid: [[min, max], ...] boxes chunks never land in, shake: 0..1 }
export class Crumble {
  constructor(game, world, opts = {}) {
    this.game = game; this.world = world;
    this.area = opts.area; this.every = opts.every ?? 6; this.avoid = opts.avoid || [];
    this.shakeAmt = opts.shake ?? 0.5; this.next = 2 + Math.random() * this.every; this.quake = 0;
    this.chunks = []; this.max = opts.max ?? 10;
    rubbleMat ||= Object.assign(new THREE.MeshLambertMaterial({ color: 0x6e6a5e }), { userData: { shared: true } });
  }
  // never drop onto a mechanism (plates, switches, lifts, sockets...: anything with a position) or an avoid box
  blocked(x, z) {
    if (this.avoid.some(([a, b]) => x > a[0] - 0.8 && x < b[0] + 0.8 && z > a[2] - 0.8 && z < b[2] + 0.8)) return true;
    for (const e of this.world.entities) { const p = e.pos; if (e !== this && p && p.isVector3 && Math.hypot(p.x - x, p.z - z) < 2.2) return true; }
    const sp = this.game.spawn?.pos; if (sp && Math.hypot(sp[0] - x, sp[2] - z) < 3) return true;
    return false;
  }
  tick(dt) {
    const g = this.game;
    if (g.skipCrumble) return;          // tests that need a deterministic room
    this.next -= dt;
    if (this.next <= 0) {
      this.next = this.every * diff().crumble * (0.6 + Math.random() * 0.8);
      this.quake = 1;
      g.sfx?.powerDown?.();
      if (this.chunks.length < this.max) this.drop();
    }
    this.quake = Math.max(0, this.quake - dt * 0.9);
    g.shake = Math.max(g.shake || 0, this.quake * this.shakeAmt);
    // chunks that hit the player on the way down hurt
    const p = g.player.pos;
    for (const c of this.chunks) {
      if (c.settled) continue;
      const t = c.body.translation(), v = c.body.linvel();
      c.mesh.position.set(t.x, t.y, t.z); const q = c.body.rotation(); c.mesh.quaternion.set(q.x, q.y, q.z, q.w);
      if (!c.hit && v.y < -3 && Math.hypot(t.x - p.x, t.z - p.z) < c.r + 0.5 && Math.abs(t.y - p.y) < c.r + 1) { g.damagePlayer(diff().chunk, 'rubble'); c.hit = true; }
      if (Math.abs(v.y) < 0.05 && t.y < c.startY - 1) { c.rest = (c.rest || 0) + dt; if (c.rest > 1) c.settled = true; }
    }
  }
  drop({ allowPlayer = false } = {}) {
    let area = this.area;
    const pp = this.game.player.pos;
    if (!area) {   // default: a random roofed hall of the chamber
      const hs = (this.world.halls || []).filter(h => (h.x1 - h.x0) * (h.z1 - h.z0) > 30); if (!hs.length) return;
      const h = hs[Math.floor(Math.random() * hs.length)]; area = [[h.x0 + 1, h.y0, h.z0 + 1], [h.x1 - 1, h.y1, h.z1 - 1]];
    }
    const [a, b] = area, R = this.game.R, w = this.world;
    for (let k = 0; k < 8; k++) {
      const x = a[0] + Math.random() * (b[0] - a[0]), z = a[2] + Math.random() * (b[2] - a[2]);
      if (this.blocked(x, z)) continue;
      // never aimed at you: rubble lands where you are not standing (you can still walk under it)
      if (!allowPlayer && Math.hypot(x - pp.x, z - pp.z) < 1.8) continue;
      const r = 0.25 + Math.random() * 0.35, y = b[1] - r - 0.1;
      const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), rubbleMat); mesh.position.set(x, y, z); w.scene.add(mesh);
      const body = w.physics.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, y, z).setLinvel(0, -2, 0).setAngvel({ x: Math.random() * 4, y: 0, z: Math.random() * 4 }));
      const col = w.physics.createCollider(R.ColliderDesc.ball(r * 0.85).setDensity(1.5).setFriction(0.9), body);
      w.setMeta(col, { kind: 'static', portalable: false, type: 'metal' });
      this.chunks.push({ mesh, body, r, startY: y });
      // dust puff where it broke away
      this.game.effects?.burst?.(new THREE.Vector3(x, b[1] - 0.2, z), new THREE.Vector3(0, -1, 0), 0x9a9486, 8);
      return;
    }
  }
}

// SteamJet: a ruptured service line that vents scalding steam on a cycle. The jet fills its box
// (min..max) for the `on` fraction of each period (after a short sputter warning) and burns
// whoever stands in it (`dps`, scaled by difficulty in damagePlayer) and shoves them out along
// `push`. Close the valve (`off`: a signal) and it stops for good. Cubes pass through unharmed.
let steamMat = null;
// soft, streaky steam: vertical wisps that fade out towards the top of the plume and scroll upwards
function steamTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128;
  const x = c.getContext('2d');
  for (let i = 0; i < 70; i++) {
    const px = Math.random() * 64, w = 3 + Math.random() * 9, a = 0.15 + Math.random() * 0.35;
    const g = x.createLinearGradient(px - w, 0, px + w, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(px - w, Math.random() * 128, w * 2, 20 + Math.random() * 60);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 1);
  return t;
}
function steamFade() {   // alpha: dense at the nozzle, gone at the top
  const c = document.createElement('canvas'); c.width = 4; c.height = 64;
  const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, '#000'); g.addColorStop(0.35, '#777'); g.addColorStop(0.85, '#fff'); g.addColorStop(1, '#444');
  x.fillStyle = g; x.fillRect(0, 0, 4, 64);
  return new THREE.CanvasTexture(c);
}
let puffMat = null;
function puffMaterial() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,0.8)'); g.addColorStop(0.45, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return Object.assign(new THREE.PointsMaterial({ color: 0xe4eeee, map: new THREE.CanvasTexture(c), size: 1.6, sizeAttenuation: true, transparent: true, opacity: 0.5, depthWrite: false }), { userData: { shared: true } });
}
export class SteamJet {
  constructor(game, world, min, max, opts = {}) {
    this.game = game; this.world = world; this.min = min; this.max = max;
    // Brutal: each blast lasts longer (the share of the cycle at full blast, applied when the level is built)
    this.period = opts.period ?? 3; this.on = Math.min(0.8, (opts.on ?? 0.45) * diff().steamOn); this.t = (opts.phase ?? 0) * this.period;
    this.dps = opts.dps ?? 70; this.off = opts.off || null; this.push = opts.push || null;
    this.id = 'steam' + Math.random().toString(36).slice(2, 7);
    steamMat ||= Object.assign(new THREE.MeshBasicMaterial({ color: 0xe8f0f0, map: steamTexture(), alphaMap: steamFade(), transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }), { userData: { shared: true } });
    const sx = max[0] - min[0], sy = max[1] - min[1], sz = max[2] - min[2];
    this.mesh = new THREE.Group();
    // three soft overlapping plumes
    for (let i = 0; i < 3; i++) {
      const r = Math.min(sx, sz) * (0.35 + i * 0.1);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.2, r * 0.45, sy, 10, 1, true), steamMat);
      m.position.set((i - 1) * sx * 0.18, sy / 2, (1 - i) * sz * 0.12); this.mesh.add(m);
    }
    // rising puffs (billboards): each has a phase along the plume and a drift; they swell as they rise
    puffMat ||= puffMaterial();
    const n = Math.min(48, Math.max(14, Math.round(sx * sz * 2)));
    this.puffs = Array.from({ length: n }, () => ({ u: Math.random(), x: (Math.random() - 0.5) * sx * 0.7, z: (Math.random() - 0.5) * sz * 0.7, dx: (Math.random() - 0.5) * 0.6, dz: (Math.random() - 0.5) * 0.6 }));
    this.sy = sy;
    this.puffGeo = new THREE.BufferGeometry();
    this.puffGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    this.points = new THREE.Points(this.puffGeo, puffMat); this.points.frustumCulled = false;
    this.mesh.add(this.points);
    this.mesh.position.set((min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2);
    world.scene.add(this.mesh);
    this.mesh.scale.set(1, 0.01, 1); this.mesh.visible = false;
  }
  // 0 = off, 0..1 sputter (harmless), 1 = full blast
  level(u) {
    if (u < this.on) return 1;
    if (u > 1 - 0.12) return 0.3;   // warning sputter just before it fires
    return 0;
  }
  active(tAhead = 0) { if (this.off && this.world.signal(this.off)) return false; return this.level(((this.t + tAhead) / this.period) % 1) >= 1; }
  tick(dt) {
    if (this.off && this.world.signal(this.off)) { this.mesh.visible = false; return; }
    this.t += dt;
    const u = (this.t / this.period) % 1, lv = this.level(u);
    const flick = lv >= 1 ? 0.9 + Math.random() * 0.1 : lv * (0.5 + Math.random() * 0.5);
    this.mesh.visible = lv > 0; this.mesh.scale.set(1, Math.max(0.01, flick), 1);
    if (lv > 0) {
      steamMat.map.offset.y = (performance.now() / 1000 * -0.9) % 1;
      // the group is scaled by the flicker in y; puffs live in group space, so rise to the plume top
      const arr = this.puffGeo.attributes.position.array, rise = dt * (lv >= 1 ? 1.6 : 0.8);
      this.puffs.forEach((q, i) => {
        q.u += rise; if (q.u > 1) q.u -= 1;
        const spread = 0.4 + q.u;
        arr[i * 3] = q.x * spread + q.dx * q.u; arr[i * 3 + 1] = q.u * this.sy; arr[i * 3 + 2] = q.z * spread + q.dz * q.u;
      });
      this.puffGeo.attributes.position.needsUpdate = true;
    }
    if (lv >= 1) {
      const p = this.game.player.pos;
      if (this.game.state === 'playing' && p.x > this.min[0] && p.x < this.max[0] && p.z > this.min[2] && p.z < this.max[2] && p.y > this.min[1] - 0.5 && p.y < this.max[1] + 0.9) {
        this.game.damagePlayer(this.dps * dt, 'steam');
        if (this.push) { const v = this.game.player.vel; v.x += this.push[0] * dt * 8; v.z += this.push[2] * dt * 8; }
      }
    }
    const cam = this.game.camera.position, c = this.mesh.position;
    loopAt(this.id, 'steam', c, lv > 0 ? Math.max(0, 1 - cam.distanceTo(c) / 12) * (lv >= 1 ? 0.7 : 0.25) : 0);
  }
}

// SpringRing: the button in 3-6 stands on a small safe dais inside a ring of spring plates. A plate you
// step on (or come within a step of) flashes, then leaps up on its hinge and throws you back out of the
// ring, and hurts. A plate that has just fired lies flat and dead while it re-cocks: that gap is the way
// in (bait a plate, then sprint back across it before it is armed again), or drop onto the dais from above.
export class SpringRing {
  // o: { n plates, r0 inner (dais) radius, r1 outer radius, delay, recharge, push, lift, damage }
  constructor(game, world, center, o = {}) {
    this.game = game; this.world = world; this.c = new THREE.Vector3(...center);
    const hard = !!diff().boss;
    this.n = o.n ?? 10; this.r0 = o.r0 ?? 1.5; this.r1 = o.r1 ?? 3.8;
    this.delay = o.delay ?? (hard ? 0.16 : 0.32); this.recharge = o.recharge ?? (hard ? 1.7 : 2.4);
    this.push = o.push ?? 10; this.lift = o.lift ?? 6.5; this.damage = o.damage ?? 10;
    this.pos = this.c;   // keeps the detail pass clear of the ring
    const dark = new THREE.MeshLambertMaterial({ color: 0x2a3034 });
    const dais = new THREE.Mesh(new THREE.CylinderGeometry(this.r0 - 0.05, this.r0, 0.06, 32), new THREE.MeshLambertMaterial({ color: 0xe8ecee }));
    dais.position.copy(this.c).setY(this.c.y + 0.03); world.scene.add(dais);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(this.r1 + 0.05, 0.06, 4, 48), dark); rim.rotation.x = -Math.PI / 2; rim.position.copy(this.c).setY(this.c.y + 0.03); world.scene.add(rim);
    this.plates = [];
    const span = (Math.PI * 2) / this.n, mid = (this.r0 + this.r1) / 2, depth = this.r1 - this.r0 - 0.08, width = span * mid * 0.92;
    for (let i = 0; i < this.n; i++) {
      const a = i * span;
      const hinge = new THREE.Group();                 // pivots on the plate's inner edge
      hinge.position.set(this.c.x + Math.sin(a) * (this.r0 + 0.04), this.c.y + 0.02, this.c.z + Math.cos(a) * (this.r0 + 0.04));
      hinge.rotation.y = a;
      const mat = new THREE.MeshLambertMaterial({ color: 0xd9dee1 });
      const plate = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, depth), mat); plate.position.set(0, 0.04, depth / 2); hinge.add(plate);
      const glow = new THREE.MeshBasicMaterial({ color: 0x3a4248 });
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(width * 0.7, 0.02, 0.12), glow); stripe.position.set(0, 0.09, depth - 0.25); hinge.add(stripe);
      const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 8), dark); piston.position.set(0, 0, depth * 0.6); piston.visible = false; hinge.add(piston);
      world.scene.add(hinge);
      this.plates.push({ a, hinge, glow, piston, state: 'armed', t: 0, flip: 0 });
    }
    this.throws = 0;
  }
  // which plate's sector the point is in, if it is on (or a step outside) the ring
  sector(p) {
    const dx = p.x - this.c.x, dz = p.z - this.c.z, d = Math.hypot(dx, dz);
    if (d < this.r0 - 0.15 || d > this.r1 + 0.45 || p.y > this.c.y + 2.5) return -1;
    let a = Math.atan2(dx, dz); if (a < 0) a += Math.PI * 2;
    return Math.round(a / ((Math.PI * 2) / this.n)) % this.n;
  }
  tick(dt) {
    const g = this.game, p = g.player.pos, live = g.state === 'playing';
    const k = live ? this.sector(p) : -1;
    for (let i = 0; i < this.n; i++) {
      const P = this.plates[i];
      if (P.state === 'armed') {
        P.glow.color.setHex(0x3a4248);
        if (i === k) { P.state = 'charge'; P.t = this.delay; g.sfx?.click?.(); }
      } else if (P.state === 'charge') {
        P.glow.color.setHex(Math.sin(P.t * 60) > 0 ? 0xff8a20 : 0xffe040);
        if ((P.t -= dt) <= 0) {
          P.state = 'fire'; P.t = 0.35;
          // whoever is on it now is thrown out of the ring
          if (this.sector(p) === i && live) {
            const out = new THREE.Vector3(p.x - this.c.x, 0, p.z - this.c.z); if (out.lengthSq() < 1e-4) out.set(Math.sin(P.a), 0, Math.cos(P.a)); out.normalize();
            const pl = g.player; pl.vel.x = out.x * this.push; pl.vel.z = out.z * this.push; pl.vel.y = Math.max(pl.vel.y, this.lift);
            g.damagePlayer(this.damage, 'spring'); g.shake = Math.max(g.shake || 0, 0.35); this.throws++;
          }
          g.sfx?.door?.();
        }
      } else if (P.state === 'fire') {
        P.flip = Math.min(1, P.flip + dt * 14); P.glow.color.setHex(0xff4020);
        if ((P.t -= dt) <= 0) { P.state = 'reset'; P.t = this.recharge; }
      } else if (P.state === 'reset') {
        P.flip = Math.max(0, P.flip - dt * 2.2); P.glow.color.setHex(0x101416);
        if ((P.t -= dt) <= 0) P.state = 'armed';
      }
      P.hinge.rotation.x = -P.flip * 1.15; P.piston.visible = P.flip > 0.05;
      P.piston.scale.y = 0.2 + P.flip * 1.3; P.piston.position.y = -0.1 + P.flip * 0.5;
    }
  }
  onRespawn() { for (const P of this.plates) { P.state = 'armed'; P.flip = 0; } }
}
