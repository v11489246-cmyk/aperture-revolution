// EVELYN (the Directorate)'s chassis in 3-6 and the core swap.
//  - DirectorateArm: the hanging chassis (src/chassis.js, the owner's supplied model) with its own oval
//    head and a blue eye. With `hostile` she tries to kill you: the chassis turns and the head follows
//    you, a sight line locks on, and she fires bolts from her eye. Ten blue-eyed backup cores are bolted
//    to her body. Her bolts pass through apertures: one that comes back out at her knocks a backup core
//    loose, which you carry to the incinerator.
//  - Incinerator: a wall chute. Ten backup cores burned sets `signal` (cores10).
//  - CoreCradle: a transfer cradle in the floor. Its hatch opens when `signal` turns on. Bring KESTREL
//    to it (carry it, or let it hover over); with `trigger` the swap then waits for that signal (the
//    override button). The swap: KESTREL is pulled down into the pit, a ripper machine shoots up out of
//    it, tears EVELYN's head off and drags it underground, spits her core back up onto your
//    Displacement Rig, then comes back up with KESTREL and rams him into the empty socket.
import * as THREE from 'three';
import { makeChassis, HEAD_RADIUS } from './chassis.js';
import { Companion } from './companion.js';
import { runAction } from './levels/actions.js';
import { Cube } from './props.js';
import { makeCompanionModel } from './companion.js';
import { sfx } from './audio.js';
import { diff } from './difficulty.js';

// the level gives the ceiling point of the old arm model; the core hung at mount + HEAD. The chassis is
// placed so its core sits at the same x/z (its own drop sets the height).
const HEAD = new THREE.Vector3(4.343, -5.392, 0.143);
const HEAD_SCALE = HEAD_RADIUS / 0.42;                    // a core (radius 0.42 at scale 1) as big as the oval head
export const ACCENT = { evelyn: 0xffc83a, kestrel: 0x4dff6a };

export class DirectorateArm {
  constructor(game, world, mount, opts = {}) {
    this.game = game; this.world = world;
    this.chassis = makeChassis({ accent: ACCENT.evelyn });
    const off = this.chassis.socketLocal(new THREE.Vector3());
    this.group = this.chassis.root;
    this.group.position.set(mount[0] + HEAD.x - off.x, mount[1], mount[2] + HEAD.z - off.z);
    this.group.rotation.y = opts.yaw || 0;
    this.socket = this.chassis.socket;
    world.scene.add(this.group);
    this.group.updateMatrixWorld(true);
    const at = this.socket.getWorldPosition(new THREE.Vector3());
    this.head = game.directorate = new Companion(game, world, at.toArray(), {
      name: 'directorate', hang: false, follow: false, scale: HEAD_SCALE, mood: 'suspicious',
      style: { eye: 'yellow', tint: 0xd5dce6 },
    });
    this.head.mount = this.socket;
    this.head.root.visible = false;                      // inside the oval head until the swap
    this.t = 0; this.thrash = 0;
    this.light = world.pointLight(0xffc060, 10, 14, at.clone().add(new THREE.Vector3(0, -1.5, 0)));
    // the chassis turns about its ceiling point so the head swings round to face you
    this.baseYaw = this.group.rotation.y; this.yaw = this.baseYaw; this.track = opts.track ?? !!opts.hostile;
    this.hostile = !!opts.hostile;
    this.arena = opts.arena || null;           // { x: [a, b], z: [a, b] }: she only shoots you in here
    this.keepOut = opts.keepOut || null;       // the shield's footprint: loose cores never land in it
    this.avoid = opts.avoid || null;           // other footprints to keep them off (ledges)
    this.bolts = []; this.knocked = 0; this.fired = 0; this.hits = 0;
    this.mode = 'cool'; this.modeT = 3.0; this.aimAt = new THREE.Vector3(); this.salvo = 0;
    this.cores = [];
    if (this.hostile) { this.mountCores(opts.cores ?? 10); this.makeSight(); }
    this.total = this.cores.length;
    // as a boss fight: a health bar of her backup cores, a checkpoint, three phases
    this.boss = opts.boss || null;
    this.state = this.boss ? 'dormant' : 'fight';
    this.attackN = 0; this.flash = 0; this.lastPhase = 1; this.barT = 0;
  }
  // phase 1 with 7+ cores on her, phase 2 from 4 knocked off, phase 3 from 7
  phase() { return this.knocked >= 7 ? 3 : this.knocked >= 4 ? 2 : 1; }
  begin() {
    const g = this.game;
    this.state = 'fight'; this.mode = 'cool'; this.modeT = 3.2;
    this.bar = makeBossBar('EVELYN', this.total, 'evelyn');
    this.bar.classList.add('on'); this.updateBar();
    g.regenScale = diff().boss ? 0.15 : 0.35;
    if (this.boss.checkpoint) g.setCheckpoint(this.boss.checkpoint);
    g.toast('EVELYN · THE DIRECTORATE');
    g.shake = Math.max(g.shake || 0, 0.6); this.thrash = 1.5; this.flash = 0.6;
    sfx.bossCharge?.();
    g.dialogue.clear(); g.dialogue.play('c53_start');
  }
  updateBar() {
    if (!this.bar) return;
    const g = this.game, inc = this.incinerator ||= this.world.entities.find(e => e instanceof Incinerator);
    const burned = inc ? inc.count : 0, loose = g.cubes.filter(c => c.type === 'backup').length;
    this.bar.querySelectorAll('i').forEach((p, i) => {
      p.classList.toggle('on', i >= burned + loose); p.classList.toggle('loose', i >= burned && i < burned + loose);
    });
    const txt = this.bar.querySelector('.phase'), w = this.world;
    if (this.state === 'beaten') txt.textContent = 'TRANSFER IN PROGRESS · THE DIRECTORATE IS OVERRIDDEN';
    else if (w.signal('kestrelSeated')) txt.textContent = 'KESTREL IS SEATED · PRESS THE OVERRIDE IN THE MAINTENANCE ROOM (EAST DOOR)';
    else if (burned >= this.total && this.total) txt.textContent = 'ALL BACKUPS BURNED · SEAT KESTREL IN THE CRADLE';
    else if (loose) txt.textContent = `BACKUP CORE LOOSE · CARRY IT TO THE INCINERATOR · ${burned}/${this.total}`;
    else txt.textContent = `PHASE ${this.phase()} · CATCH HER BOLT IN A PORTAL · SEND IT BACK AT HER · ${burned}/${this.total}`;
  }
  onRespawn() {
    // you died: her bolts vanish and she gives you a moment; burned and loose cores stay as they are
    for (const b of this.bolts) this.world.scene.remove(b.mesh);
    this.bolts = []; this.mode = 'cool'; this.modeT = 2.8; this.salvo = 0; this.rage = 0;
    if (this.sight) this.sight.visible = false;
  }
  dispose() { this.bar?.remove(); if (this.boss) this.game.regenScale = 1; }
  headPos(v = new THREE.Vector3()) { return this.socket.getWorldPosition(v); }
  eyePos(v = new THREE.Vector3()) { return this.chassis.eyePoint.getWorldPosition(v); }

  // ten backup cores bolted round the body: found by casting rays at the body mesh from outside
  mountCores(n) {
    const body = this.chassis.body, mesh = body.children.find(c => c.isMesh);
    this.group.updateMatrixWorld(true);
    const ray = new THREE.Raycaster(), top = new THREE.Vector3(), headC = new THREE.Vector3();
    const want = [];
    for (let i = 0; want.length < n && i < 60; i++) {
      const u = 0.12 + (i % 10) / 10 * 0.62;            // from under the disc down towards the head
      const a = i * 2.399 + (i >= 10 ? 0.7 : 0);         // golden-angle spread round the body
      // the body's axis runs from under the disc to the head's top
      const axis = new THREE.Vector3(0, -0.6, 0).lerp(new THREE.Vector3(0, -4.3, 3.2), u);
      const out = new THREE.Vector3(Math.cos(a), 0.15, Math.sin(a)).normalize();
      const from = axis.clone().addScaledVector(out, 4);
      ray.set(this.group.localToWorld(from.clone()), this.group.localToWorld(axis.clone()).sub(this.group.localToWorld(from.clone())).normalize());
      const hit = ray.intersectObject(mesh, false)[0];
      if (!hit) continue;
      const p = body.worldToLocal(hit.point.clone()), o = body.worldToLocal(hit.point.clone().sub(ray.ray.direction)).sub(p).normalize();
      if (want.some(w => w.p.distanceTo(p) < 0.75)) continue;
      want.push({ p: p.addScaledVector(o, 0.2), o });
    }
    for (const w of want) {
      const holder = new THREE.Group(); holder.position.copy(w.p);
      holder.lookAt(holder.position.clone().add(w.o)); holder.rotateY(Math.PI);
      const m = makeCompanionModel({ eye: 'yellow', tint: 0xd5dce6, lite: true });
      m.jet.visible = false; m.root.scale.setScalar(0.62); holder.add(m.root);
      // a clamp ring behind each one
      const clamp = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.05, 6, 16), new THREE.MeshLambertMaterial({ color: 0x3a4248 }));
      clamp.position.z = 0.12; holder.add(clamp);
      body.add(holder);
      this.cores.push({ holder, m, phase: Math.random() * 6 });
    }
  }
  makeSight() {
    this.sight = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 8, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x8fd0ff, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.sight.visible = false; this.world.scene.add(this.sight);
    this.boltGeo = new THREE.SphereGeometry(0.2, 12, 8);
    this.boltMat = new THREE.MeshBasicMaterial({ color: 0xbfe6ff });
    this.boltGlow = new THREE.MeshBasicMaterial({ color: 0x4aaaff, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending });
  }
  inArena(p) {
    const a = this.arena; if (!a) return true;
    return p.x > a.x[0] && p.x < a.x[1] && p.z > a.z[0] && p.z < a.z[1];
  }
  // stop shooting for good (the swap has started)
  standDown() {
    if (this.bar) {
      this.state = 'beaten'; this.updateBar(); this.game.regenScale = 1;
      const bar = this.bar; setTimeout(() => bar.classList.remove('on'), 4000);
    }
    this.hostile = false; this.mode = 'cool';
    if (this.sight) this.sight.visible = false;
    for (const b of this.bolts) this.world.scene.remove(b.mesh);
    this.bolts = [];
  }

  tick(dt) {
    const g = this.game;
    this.t += dt;
    this.thrash = Math.max(0, this.thrash - dt * 0.25);
    const p = g.player.pos, chest = _c.set(p.x, p.y + 0.5, p.z);
    // turn the chassis so the head swings round towards you, and tip the head to look at you
    if (this.track) {
      const r = this.group.position, want = Math.atan2(p.x - r.x, p.z - r.z);
      let d = want - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.yaw += d * Math.min(1, dt * (this.mode === 'aim' ? 2.2 : 1.1));
      this.group.rotation.y = this.yaw;
    }
    const talk = g.dialogue?.current?.who === 'directorate' && this.chassis.head.visible ? 1 : 0;
    this.chassis.pose(this.t, { sway: 1, thrash: this.thrash, reach: this.mode === 'aim' ? 0.6 : 0, talk });
    this.group.updateMatrixWorld(true);
    if (this.track && this.chassis.head.visible) {
      const h = this.headPos(_h2), horiz = Math.hypot(chest.x - h.x, chest.z - h.z);
      const pitch = THREE.MathUtils.clamp(Math.atan2(h.y - chest.y, horiz) - 0.25, -0.2, 0.75);
      this.lookPitch = THREE.MathUtils.lerp(this.lookPitch ?? 0, pitch, Math.min(1, dt * 4));
      this.chassis.look(this.lookPitch, 0);
      this.group.updateMatrixWorld(true);
    }
    // the backup cores twitch on their clamps
    for (const c of this.cores) {
      const e = c.m.eye.state; e.bright = this.mode === 'aim' ? 1.3 : 1; e.lx = Math.sin(this.t * 2 + c.phase) * 0.5; e.ly = Math.cos(this.t * 1.7 + c.phase) * 0.3;
      c.m.eye.update(dt);
    }
    if (this.hostile) {
      this.flash = Math.max(0, this.flash - dt);
      this.chassis.glow.color.set(this.flash > 0 && Math.sin(this.t * 40) > 0 ? 0xffffff : this.phase() === 3 ? 0x8ab8ff : ACCENT.evelyn);
    }
    if (!this.hostile) return;
    if (this.state === 'dormant') {
      if (g.state === 'playing' && this.inArena(p) && p.z < (this.boss.startZ ?? 2)) this.begin();
      else return;
    }
    if ((this.barT -= dt) <= 0) { this.barT = 0.25; this.updateBar(); }
    const ph = this.phase();
    if (ph !== this.lastPhase) {
      this.lastPhase = ph; this.thrash = 2; this.flash = 1; g.shake = Math.max(g.shake || 0, 0.5);
      g.toast(ph === 2 ? 'EVELYN · PHASE 2 · SPREAD SHOTS' : 'EVELYN · PHASE 3 · SHE IS DESPERATE');
      if (this.light) this.light.color.setHex(ph === 3 ? 0xff5a4a : 0x8ab8ff);
      g.dialogue.clear(); g.dialogue.play('ev_phase' + ph);
    }
    // a backup core that came to rest on the shield's glass roof rolls off to the south
    const k = this.keepOut;
    if (k) for (const c of g.cubes) if (c.type === 'backup' && g.held !== c) {
      const q = c.pos;
      if (q.y > 2.5 && q.x > k.x[0] && q.x < k.x[1] && q.z > k.z[0] && q.z < k.z[1]) { c.body.setTranslation({ x: q.x, y: 1, z: k.z[1] + 1.5 }, true); c.body.setLinvel({ x: 0, y: 0, z: 1 }, true); }
    }
    this.updateBolts(dt);
    const live = g.state === 'playing' && this.inArena(p), H = !!diff().boss;
    // Very Hard, phase 2 on: losing a core enrages her, and a wide spray follows a moment later
    if (this.rage > 0 && live && (this.rage -= dt) <= 0) { this.fireFan(this.eyePos(_e), chest, 9); g.dialogue.bark('ev_shoot', 6); }
    if (!live) { if (this.mode === 'aim') { this.mode = 'cool'; this.modeT = 1.2; } if (this.sight) this.sight.visible = false; return; }
    this.modeT -= dt;
    if (this.mode === 'cool') {
      if (this.modeT <= 0) { this.mode = 'aim'; this.modeT = this.salvo > 0 ? (H ? 0.42 : 0.55) : (H ? 0.85 : 1.15); sfx.bossCharge?.(); }
    } else if (this.mode === 'aim') {
      // the sight follows you, then locks for the last 0.3 s: that is your moment to step aside
      if (this.modeT > 0.3) this.aimAt.copy(chest);
      const e = this.eyePos(_e), d = _d.copy(this.aimAt).sub(e), len = d.length();
      this.sight.visible = true; this.sight.scale.set(1, len, 1);
      this.sight.position.copy(e).addScaledVector(d, 0.5);
      this.sight.quaternion.setFromUnitVectors(_up, d.normalize());
      this.sight.material.color.setHex(this.modeT > 0.3 ? 0x8fd0ff : 0xffffff);
      this.sight.material.opacity = this.modeT > 0.3 ? 0.35 + Math.sin(this.t * 30) * 0.15 : 0.9;
      if (this.modeT <= 0) {
        // phase 1: single shots. Phase 2: pairs, and every third attack a fan of five.
        // Phase 3: bursts of three, and every third attack a fan of seven.
        // Very Hard: one more shot in every burst, a fan every second attack (seven, then nine bolts), and
        // much less rest between attacks
        const ph = this.phase(), fan = ph >= 2 && this.salvo === 0 && ++this.attackN % (H ? 2 : 3) === 0;
        if (fan) this.fireFan(e, this.aimAt, ph >= 3 ? (H ? 9 : 7) : (H ? 7 : 5)); else this.fire(e, this.aimAt);
        this.sight.visible = false;
        if (!fan && this.salvo + 1 < ph + (H ? 1 : 0)) { this.salvo++; this.mode = 'cool'; this.modeT = H ? 0.2 : 0.25; }
        else { this.salvo = 0; this.mode = 'cool'; this.modeT = (H ? [1.7, 1.35, 1.0] : [2.5, 2.1, 1.6])[ph - 1]; }
        if (Math.random() < 0.25) g.dialogue.bark('ev_shoot', 10);
      }
    }
  }
  fire(from, at) {
    const dir = at.clone().sub(from).normalize();
    const mesh = new THREE.Mesh(this.boltGeo, this.boltMat);
    const glow = new THREE.Mesh(this.boltGeo, this.boltGlow); glow.scale.setScalar(2.2); mesh.add(glow);
    mesh.position.copy(from); this.world.scene.add(mesh);
    this.bolts.push({ pos: from.clone(), vel: dir.multiplyScalar(BOLT.speed), age: 0, redirected: false, mesh });
    this.fired++; sfx.bossFire?.();
    this.game.effects?.burst(from, dir, 0x8fd0ff, 8);
  }
  // a fan of bolts across the room, the middle one at you
  fireFan(from, at, n) {
    const d = at.clone().sub(from);
    for (let i = 0; i < n; i++) {
      const a = (i - (n - 1) / 2) * 0.22, t = d.clone().applyAxisAngle(_up, a).add(from);
      this.fire(from, t);
    }
  }
  pop(b, at = b.pos) {
    this.world.scene.remove(b.mesh);
    this.game.effects?.burst(at, null, 0x8fd0ff, 14);
  }
  // nearest point of her (backup cores, then the body's line from the disc to the head)
  nearestCore(p) {
    let best = null, bd = 1e9;
    for (const c of this.cores) { const d = c.holder.getWorldPosition(_w2).distanceTo(p); if (d < bd) { bd = d; best = c; } }
    return { core: best, d: bd };
  }
  bodyDistance(p) {
    const a = this.group.getWorldPosition(_a2).add(_e2.set(0, -0.8, 0)), b = this.headPos(_b2);
    const ab = _d2.copy(b).sub(a), t = THREE.MathUtils.clamp(_w2.copy(p).sub(a).dot(ab) / ab.lengthSq(), 0, 1);
    return a.addScaledVector(ab, t).distanceTo(p);
  }
  updateBolts(dt) {
    const g = this.game, R = g.R, world = this.world, sys = g.portals, pl = g.player;
    this.bolts = this.bolts.filter(b => {
      b.age += dt;
      if (b.age > BOLT.life) { this.pop(b); return false; }
      // drawn into an aperture it is heading for
      if (!b.redirected && sys.linked()) {
        for (const pt of sys.portals) {
          const d = _v.copy(pt.pos).sub(b.pos), dist = d.length();
          if (dist < BOLT.pull && dist > 0.05 && pt.signedDistance(b.pos) > 0 && b.vel.dot(pt.normal) < 0)
            b.vel.lerp(d.normalize().multiplyScalar(BOLT.speed), Math.min(1, dt * 8));
        }
      }
      // one that came back out of an aperture homes onto the nearest backup core in front of it
      if (b.redirected && this.cores.length) {
        const { core } = this.nearestCore(b.pos), to = core.holder.getWorldPosition(_u).sub(b.pos).normalize();
        if (_v.copy(b.vel).normalize().dot(to) > BOLT.cone) b.vel.lerp(to.multiplyScalar(BOLT.speed), Math.min(1, dt * 6)).setLength(BOLT.speed);
      }
      // it hit her
      if (b.redirected && this.cores.length) {
        const { core, d } = this.nearestCore(b.pos);
        if (d < 0.9 || this.bodyDistance(b.pos) < 1.1 || b.pos.distanceTo(this.headPos(_h2)) < 1.3) { this.pop(b); this.knockOff(core); return false; }
      }
      // it hit you
      if (b.pos.distanceTo(_w.copy(pl.pos).setY(pl.pos.y + 0.1)) < 0.7) { this.pop(b); g.damagePlayer(BOLT.damage * (diff().boss ? 1.25 : 1), 'evelyn'); this.hits++; return false; }
      // move; through apertures; stopped by anything but glass (she shoots through her own shield)
      let remaining = b.vel.length() * dt;
      for (let k = 0; k < 3 && remaining > 1e-4; k++) {
        const dir = _v.copy(b.vel).normalize();
        const hit = world.physics.castRayAndGetNormal(new R.Ray(b.pos, dir), remaining + BOLT.r, true, R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, pl.collider, undefined,
          (col) => { const m = world.getMeta(col); return m && m.kind !== 'frame' && m.kind !== 'trigger' && m.type !== 'glass'; });
        if (!hit || hit.timeOfImpact > remaining + BOLT.r) { b.pos.addScaledVector(dir, remaining); break; }
        const travel = Math.max(0, hit.timeOfImpact - BOLT.r);
        b.pos.addScaledVector(dir, travel); remaining -= travel;
        const surf = b.pos.clone().addScaledVector(dir, BOLT.r);
        const through = sys.portalAtSurfacePoint(surf, hit.collider.handle);
        if (through !== -1) {
          b.pos.copy(surf.applyMatrix4(sys.teleportMatrix(through))).addScaledVector(sys.portals[1 - through].normal, BOLT.r + 0.1);
          b.vel.applyQuaternion(sys.teleportQuat(through)).setLength(BOLT.speed);
          b.redirected = true; sfx.enterPortal?.();
          continue;
        }
        this.pop(b, b.pos.clone()); return false;
      }
      b.mesh.position.copy(b.pos);
      return true;
    });
  }
  // a backup core blown off her body: it is flung out to land on the floor, clear of the shield
  knockOff(core) {
    const g = this.game;
    this.cores.splice(this.cores.indexOf(core), 1);
    const at = core.holder.getWorldPosition(new THREE.Vector3());
    core.holder.parent.remove(core.holder);
    this.knocked++; this.thrash = 1.6; this.flash = 0.7; this.mode = 'cool'; this.modeT = diff().boss ? 1.6 : 2.4; this.salvo = 0;
    if (diff().boss && this.phase() >= 2 && this.cores.length) this.rage = 0.9;
    if (this.sight) this.sight.visible = false;
    sfx.bossHit?.(); g.effects?.burst(at, null, 0x8fd0ff, 30); g.shake = Math.max(g.shake || 0, 0.25);
    const land = this.landingSpot(new THREE.Vector3());
    const c = new Cube(g, this.world, [at.x, at.y, at.z], { type: 'backup' });
    c.home.copy(land).setY(land.y + 0.4);
    const T = 1.3, v = land.clone().sub(at).divideScalar(T); v.y += 0.5 * 9.81 * T;
    c.body.setLinvel({ x: v.x, y: v.y, z: v.z }, true);
    c.body.setAngvel({ x: Math.random() * 4 - 2, y: Math.random() * 4 - 2, z: Math.random() * 4 - 2 }, true);
    g.cubes.push(c);
    g.toast(`BACKUP CORE KNOCKED LOOSE · ${this.cores.length} LEFT ON HER · INCINERATE IT`);
    g.dialogue.bark('ev_hit', 0);
    this.updateBar();
  }
  // somewhere on the floor between you and her, outside the shield's glass
  landingSpot(out) {
    const p = this.game.player.pos, a = this.arena || { x: [-14, 14], z: [-30, 4] }, k = this.keepOut;
    out.set(THREE.MathUtils.clamp(p.x * 0.6, a.x[0] + 2, a.x[1] - 2), 0, THREE.MathUtils.clamp(p.z * 0.6 + -16 * 0.4, a.z[0] + 2, a.z[1] - 2));
    if (k && out.x > k.x[0] && out.x < k.x[1] && out.z > k.z[0] && out.z < k.z[1]) out.z = k.z[1] + 1.5;
    if (this.avoid) for (const r of this.avoid) if (out.x > r.x[0] && out.x < r.x[1] && out.z > r.z[0] && out.z < r.z[1]) out.x = r.x[1] + 1;
    return out;
  }
}

// The incinerator: a wall chute. Push or carry a backup core into its mouth and it burns.
export class Incinerator {
  constructor(game, world, pos, opts = {}) {
    this.game = game; this.world = world; this.pos = new THREE.Vector3(...pos);
    this.normal = new THREE.Vector3(...(opts.normal || [1, 0, 0]));
    this.need = opts.need ?? 10; this.signal = opts.signal || 'cores10'; this.type = opts.type || 'backup';
    this.count = 0;
    const g = this.group = new THREE.Group(); g.position.copy(this.pos);
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), this.normal); world.scene.add(g);
    const metal = new THREE.MeshLambertMaterial({ color: 0x3b4146 }), stripe = new THREE.MeshLambertMaterial({ color: 0xd8a320 });
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
    // a heavy frame round a glowing mouth
    add(new THREE.BoxGeometry(2.4, 0.3, 0.5), metal, 0, 2.2, 0.25); add(new THREE.BoxGeometry(2.4, 0.3, 0.5), metal, 0, 0.25, 0.25);
    add(new THREE.BoxGeometry(0.3, 2.25, 0.5), metal, -1.05, 1.22, 0.25); add(new THREE.BoxGeometry(0.3, 2.25, 0.5), metal, 1.05, 1.22, 0.25);
    add(new THREE.BoxGeometry(2.4, 0.08, 0.52), stripe, 0, 2.38, 0.25); add(new THREE.BoxGeometry(2.4, 0.08, 0.52), stripe, 0, 0.42, 0.25);
    this.fireMat = new THREE.MeshBasicMaterial({ color: 0xff7a20 });
    this.mouth = add(new THREE.PlaneGeometry(1.8, 1.65), this.fireMat, 0, 1.22, 0.02);
    // grille bars in front of the fire
    for (let i = -3; i <= 3; i++) add(new THREE.BoxGeometry(0.04, 1.65, 0.04), metal, i * 0.26, 1.22, 0.06);
    // a row of lamps above: one per core burned
    this.lamps = [];
    for (let i = 0; i < this.need; i++) {
      const m = add(new THREE.BoxGeometry(0.16, 0.16, 0.06), new THREE.MeshBasicMaterial({ color: 0x2a3036 }), (i - (this.need - 1) / 2) * 0.22, 2.6, 0.05);
      this.lamps.push(m);
    }
    this.light = world.pointLight(0xff7a30, 6, 6, this.pos.clone().addScaledVector(this.normal, 1).setY(this.pos.y + 1.2));
    this.t = 0;
  }
  tick(dt) {
    const g = this.game; this.t += dt;
    const f = 0.8 + Math.sin(this.t * 17) * 0.1 + Math.sin(this.t * 6.3) * 0.1;
    this.fireMat.color.setRGB(1, 0.42 * f + 0.05, 0.1 * f);
    if (this.light) this.light.intensity = 5 + f * 2;
    // a core at the mouth burns (carried in, pushed in or dropped in)
    for (const c of g.cubes) {
      if (c.type !== this.type) continue;
      const d = _v.copy(c.pos).sub(this.pos), out = d.dot(this.normal);
      const side = d.clone().addScaledVector(this.normal, -out);
      if (out < 0.95 && Math.abs(side.x) + Math.abs(side.z) < 1.0 && c.pos.y - this.pos.y < 2.2 && c.pos.y - this.pos.y > 0) { this.burn(c); break; }
    }
  }
  burn(c) {
    const g = this.game, w = this.world;
    if (g.held === c) g.dropHeld();
    g.cubes.splice(g.cubes.indexOf(c), 1);
    w.scene.remove(c.mesh, c.clone); w.meta.delete(c.collider.handle); w.physics.removeRigidBody(c.body);
    this.count++;
    const mouth = this.pos.clone().addScaledVector(this.normal, 0.3).setY(this.pos.y + 1.2);
    g.effects?.burst(mouth, this.normal, 0xff8a30, 34); g.effects?.burst(mouth, new THREE.Vector3(0, 1, 0), 0xffd070, 18);
    sfx.orbExplode?.();
    for (let i = 0; i < this.count && i < this.lamps.length; i++) this.lamps[i].material.color.setHex(0xff8a30);
    g.toast(`BACKUP CORE INCINERATED · ${this.count} / ${this.need}`);
    if (this.count >= this.need) { w.signals.set(this.signal, true); }
    else g.dialogue.bark('ev_burn', 0);
  }
}

// The floor cradle and the swap timeline.
export class CoreCradle {
  constructor(game, world, pos, opts = {}) {
    this.game = game; this.world = world; this.pos = new THREE.Vector3(...pos);
    this.signal = opts.signal || 'override'; this.done = opts.done || 'swapDone';
    this.arm = opts.arm;           // DirectorateArm
    this.trigger = opts.trigger || null;   // with a trigger, a seated KESTREL waits for it (the override button)
    this.onDone = opts.then;       // action when the swap is complete
    const g = this.group = new THREE.Group(); g.position.copy(this.pos); world.scene.add(g);
    const dark = new THREE.MeshLambertMaterial({ color: 0x23282c }), metal = new THREE.MeshLambertMaterial({ color: 0x8c949a });
    const glow = this.glowMat = new THREE.MeshBasicMaterial({ color: 0x3a4a55 });
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.06, 28), dark); ring.position.y = 0.03; g.add(ring);
    const lit = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.05, 4, 28), glow); lit.rotation.x = Math.PI / 2; lit.position.y = 0.07; g.add(lit);
    // two hatch halves that slide apart
    this.hatch = [-1, 1].map(s => {
      const h = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.08, 2.0), metal); h.position.set(s * 0.5, 0.08, 0); g.add(h);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 2.0), new THREE.MeshBasicMaterial({ color: 0xffb020 })); stripe.position.set(-s * 0.45, 0, 0); h.add(stripe);
      return h;
    });
    // the cradle itself: a short column with a three-pronged cup, rises out of the floor
    this.cup = new THREE.Group(); g.add(this.cup);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 1.2, 12), dark); col.position.y = 0.6; this.cup.add(col);
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3, prong = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.12), metal);
      prong.position.set(Math.sin(a) * 0.42, 1.35, Math.cos(a) * 0.42); prong.rotation.set(Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35); this.cup.add(prong);
    }
    this.cup.position.y = -1.4; this.cup.visible = false;
    // transfer beam (cradle to the arm's core), shown during the swap
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    this.beam.visible = false; world.scene.add(this.beam);
    // the ripper: a telescoping piston that lives in the pit under the cradle, with a three-jaw claw.
    // On the override it drags KESTREL underground, shoots up, tears EVELYN's head off and pulls it into
    // the pit, then comes back up with KESTREL and pushes him into the empty socket.
    const rip = this.rip = new THREE.Group(); rip.position.copy(this.pos); rip.visible = false; world.scene.add(rip);
    const steel = new THREE.MeshLambertMaterial({ color: 0x5b636a }), hazard = new THREE.MeshBasicMaterial({ color: 0xffb020 });
    this.ripSegs = [0.34, 0.27, 0.2].map((r, i) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 10), i === 1 ? dark : steel); rip.add(m); return m;
    });
    const claw = this.claw = new THREE.Group(); rip.add(claw);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.3, 0.35, 10), dark); claw.add(hub);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.08, 10), hazard); band.position.y = -0.1; claw.add(band);
    this.jaws = [0, 1, 2].map(i => {
      const piv = new THREE.Group(), a = i * Math.PI * 2 / 3; piv.rotation.y = a; claw.add(piv);
      const hinge = new THREE.Group(); hinge.position.set(0, 0.15, 0.4); piv.add(hinge);
      const lower = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.9, 0.14), steel); lower.position.y = 0.45; hinge.add(lower);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.5), dark); tip.position.set(0, 0.9, -0.22); hinge.add(tip);
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.06, 0.12), hazard); tooth.position.set(0, 0.82, -0.42); hinge.add(tooth);
      return hinge;
    });
    // torn cables that hang from her neck after the rip
    this.cables = [];
    this.ripLen = 0; this.jawOpen = 1;
    this.open = 0; this.phase = 'locked'; this.t = 0;
  }
  // the ripper reaching `len` metres up out of the pit; the claw opens by `open` (0 shut, 1 wide)
  setRip(len, open = this.jawOpen) {
    this.ripLen = len; this.jawOpen = open;
    const L = Math.max(0.05, len), n = this.ripSegs.length;
    this.ripSegs.forEach((m, i) => {
      // each stage covers a third, overlapping a little, the thin ones on top
      const a = L * i / n - 0.15, b = L * (i + 1) / n;
      m.scale.y = Math.max(0.05, b - a); m.position.y = (a + b) / 2;
    });
    this.claw.position.y = L;
    for (const j of this.jaws) j.rotation.x = -0.15 - open * 0.65;
    this.rip.visible = len > -0.5;
  }
  clawTip(v = new THREE.Vector3()) { return v.set(0, this.ripLen + 1.0, 0).applyQuaternion(this.rip.quaternion).add(this.pos); }
  // world position KESTREL sits at in the cup
  seat(v = new THREE.Vector3()) { return v.copy(this.pos).add(new THREE.Vector3(0, 1.75, 0)); }
  tick(dt) {
    const g = this.game, w = this.world, k = g.companion;
    if (this.phase === 'locked') {
      if (w.signal(this.signal)) { this.phase = 'opening'; g.sfx?.liftDoor?.(); this.glowMat.color.set(0xffb020); }
    } else if (this.phase === 'opening') {
      this.open = Math.min(1, this.open + dt * 0.8);
      this.hatch.forEach((h, i) => { h.position.x = (i ? 1 : -1) * (0.5 + this.open * 0.95); });
      this.cup.visible = true; this.cup.position.y = -1.4 + this.open * 1.4;
      if (this.open >= 1) {
        this.phase = 'ready'; this.glowMat.color.set(0x6ae0ff); w.signals.set('cradleReady', true);
        // KESTREL drops off its ceiling rail and hovers low beside you, so you can grab it
        if (k) { k.rails = []; k.dist = 1.6; k.lift = 0.5; k.noHang = true; k.follow = !k.held; }
      }
    } else if (this.phase === 'ready') {
      // KESTREL close to the cup (carried, set down or hovering): the cradle grabs it
      if (k && k.pos.distanceTo(this.seat(_s)) < 1.6) {
        if (k.held) k.setDown();
        k.follow = false; k.held = false; k.wasFollowing = false; k.restAt = null;
        k.mount = this.seatObj ||= Object.assign(new THREE.Object3D(), {});
        this.seatObj.position.copy(this.seat(_s)); w.scene.add(this.seatObj);
        if (k.hanger) k.hanger.group.visible = false;
        w.signals.set('kestrelSeated', true);
        if (this.trigger) { this.phase = 'seated'; g.dialogue.play('c53_seated'); }
        else this.startSwap();
      }
    } else if (this.phase === 'seated') {
      if (w.signal(this.trigger)) this.startSwap();
    } else if (this.phase === 'swap') this.swap(dt);
  }
  startSwap() {
    this.phase = 'swap'; this.t = 0; this.sparkT = 0;
    this.arm?.standDown?.();
    if (this.arm) { this.arm.track = false; this.yaw0 = this.arm.yaw; }   // she swings back over the pit
    this.glowMat.color.set(0xff3a2a);
    sfx.alarm?.(this.pos.clone().setY(1)); sfx.liftDoor?.();
    this.game.dialogue.clear(); this.game.dialogue.play('swap_start');
  }
  // the transfer, about 10 seconds:
  //  0.0-1.3  the cradle sinks: KESTREL is pulled underground with the machine
  //  1.4-2.2  the ripper shoots up out of the pit to EVELYN's head, jaws open
  //  2.2-3.5  it clamps on and wrenches; sparks, the chassis thrashes, she screams
  //  3.5-4.5  her head tears off and is dragged down into the pit
  //  4.6-6.2  her core is spat back up out of the pit and lands on your rig
  //  5.8-8.6  the ripper comes back up with KESTREL and rams him into the empty socket
  //  8.6-10   the ripper drops back into the pit and the hatch closes
  swap(dt) {
    const g = this.game, w = this.world, k = g.companion, arm = this.arm, head = g.directorate;
    const t0 = this.t; this.t += dt; const t = this.t;
    const crossed = (s) => t0 < s && t >= s;
    const ease = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
    // the chassis swings back so her head hangs over the pit, then the ripper aims at it
    if (t < 1.4 && this.yaw0 !== undefined) {
      let d = arm.baseYaw - this.yaw0; d = Math.atan2(Math.sin(d), Math.cos(d));
      arm.yaw = this.yaw0 + d * ease(t / 1.3); arm.group.rotation.y = arm.yaw;
      arm.lookPitch = (arm.lookPitch || 0) * (1 - Math.min(1, dt * 3)); arm.chassis.look(arm.lookPitch, 0);
      arm.group.updateMatrixWorld(true);
    }
    const top = arm.headPos(_h), aim = _e3.copy(top).sub(this.pos), full = Math.max(1, aim.length() - 1.25);
    if (t < 8.6) this.rip.quaternion.setFromUnitVectors(_up, aim.normalize());
    this.glowMat.color.set(Math.sin(t * 18) > 0 ? 0xff3a2a : 0x401010);
    const sparks = (p, n = 10, c = 0xffd080) => g.effects?.burst(p, _v3.set(Math.random() - 0.5, -0.4, Math.random() - 0.5).normalize(), c, n);
    // 1: the cradle sinks with KESTREL in it
    if (t < 1.4) {
      const d = ease(t / 1.3) * 2.8;
      this.cup.position.y = -d;
      if (k && this.seatObj) { this.seatObj.position.copy(this.seat(_s)); this.seatObj.position.y -= d; }
      if (crossed(0.2) && k) { k.setMood('scared'); g.shake = Math.max(g.shake || 0, 0.35); }
    }
    if (crossed(1.3)) { if (k) k.root.visible = false; this.cup.visible = false; sfx.lock?.(); }
    // 2: the ripper shoots up
    if (t >= 1.4 && t < 2.2) this.setRip(-0.6 + (full + 0.6) * (1 - Math.pow(1 - (t - 1.4) / 0.8, 3)), 1);
    if (crossed(1.4)) { sfx.bossCharge?.(); head?.setMood('scared'); }
    // 3: clamp and wrench
    if (crossed(2.2)) {
      this.setRip(full, 0); sfx.bossHit?.(); g.shake = Math.max(g.shake || 0, 0.8);
      arm.thrash = 3; sparks(top, 24); g.dialogue.clear(); g.dialogue.play('swap_rip');
    }
    if (t >= 2.2 && t < 3.5) {
      const tug = Math.abs(Math.sin((t - 2.2) * 11)) * 0.35 * (t - 2.2);
      this.setRip(full - tug, 0); arm.thrash = Math.max(arm.thrash, 2.5);
      if (head) head.parts.eye.state.glitch = 0.8;
      arm.chassis.halo.visible = Math.random() > 0.4;
      if ((this.sparkT -= dt) <= 0) { this.sparkT = 0.12; sparks(_d.copy(top).add(_v3.set(0, 0.6, 0)), 8); sfx.spark?.(top); g.shake = Math.max(g.shake || 0, 0.3); }
    }
    // 4: the head tears off and goes down into the pit
    if (crossed(3.5)) {
      const src = arm.chassis.head; src.updateMatrixWorld(true);
      const torn = this.torn = src.clone(); torn.matrixAutoUpdate = true;
      src.matrixWorld.decompose(torn.position, torn.quaternion, torn.scale);
      w.scene.add(torn); arm.chassis.setHead(false); arm.chassis.halo.visible = false;
      this.tornOff = torn.position.clone().sub(this.clawTip(_d));
      if (arm.light) arm.light.intensity = 2;
      sfx.orbExplode?.(); sfx.bossHit?.(); g.shake = Math.max(g.shake || 0, 1.3); arm.thrash = 4;
      sparks(top, 40, 0xffc060); sparks(top, 30, 0xffffff);
      this.neck = top.clone();
      // torn cables left dangling from the neck
      const cm = new THREE.MeshLambertMaterial({ color: 0x1c1f22 });
      for (let i = 0; i < 5; i++) {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 5), cm);
        c.userData.len = 1.0 + Math.random() * 1.6; c.userData.a = Math.random() * 6.28; c.userData.r = 0.15 + Math.random() * 0.35;
        w.scene.add(c); this.cables.push(c);
      }
    }
    if (t >= 3.5 && t < 4.5) {
      const u = (t - 3.5) / 1.0, len = full * (1 - u * u * u);   // slow at first, then it yanks it down
      this.setRip(len, 0);
      if (this.torn) {
        this.torn.position.copy(this.clawTip(_d)).add(this.tornOff);
        this.torn.rotation.z += dt * 3 * Math.sin(t * 7); this.torn.rotation.x += dt * 2;
        if ((this.sparkT -= dt) <= 0) { this.sparkT = 0.08; sparks(this.torn.position, 6, 0xffc060); }
      }
    }
    if (crossed(4.5)) {
      this.setRip(-1, 1);
      if (this.torn) { w.scene.remove(this.torn); this.torn = null; }
      sfx.lock?.(); g.shake = Math.max(g.shake || 0, 0.9);
      sparks(_d.copy(this.pos).setY(this.pos.y + 0.3), 30, 0xffc060);
    }
    // the cables swing from the neck from the rip until the new head is in
    if (this.cables.length) {
      const n = arm.headPos(_e3);
      this.cables.forEach((c, i) => {
        const L = c.userData.len, sw = Math.sin(t * 2.3 + c.userData.a) * 0.25;
        c.scale.y = L; c.position.set(n.x + Math.cos(c.userData.a) * c.userData.r + sw * 0.3, n.y + 0.6 - L / 2, n.z + Math.sin(c.userData.a) * c.userData.r);
        c.rotation.set(sw, 0, sw * 0.6);
        if (Math.random() < dt * 2) sparks(_d.set(c.position.x, n.y + 0.6 - L, c.position.z), 3);
      });
    }
    // 5: EVELYN's core is spat back up out of the pit onto your rig
    if (crossed(4.6) && head) {
      head.mount = null; head.root.visible = true; this.ejectFrom = this.pos.clone().setY(this.pos.y + 0.6);
      head.parts.eye.state.glitch = 0.6; sfx.pickup?.();
      g.effects?.burst(this.ejectFrom, new THREE.Vector3(0, 1, 0), 0xffc060, 24);
    }
    if (head && this.ejectFrom && t >= 4.6 && t < 6.2) {
      const u = Math.min(1, (t - 4.6) / 1.5), cam = g.camera.position, f = g.player.forward();
      const dst = _d.copy(cam).addScaledVector(f, 0.8); dst.y -= 0.35;
      head.pos.lerpVectors(this.ejectFrom, dst, u * u); head.pos.y += Math.sin(u * Math.PI) * 3; head.anchor.copy(head.pos); head.vel.set(0, 0, 0);
      head.root.scale.setScalar(0.7 * (1 - u) + 0.12 * u);
    }
    if (crossed(6.2) && head) {
      w.scene.remove(head.root); if (head.light) head.light.visible = false; g.directorate = null;
      g.setRigCore(true); g.toast('EVELYN IS NOW CLIPPED TO YOUR RIG');
    }
    // 6: up comes the ripper again, with KESTREL in its jaws, into the empty socket
    if (t >= 5.8 && t < 8.6) {
      const u = ease((t - 5.8) / 2.6), len = -0.6 + (full + 0.6) * u;
      this.setRip(len, 0.25);
      if (k) {
        k.mount = null; k.root.visible = true;
        const p = this.clawTip(_d).addScaledVector(_v3.set(0, 1, 0).applyQuaternion(this.rip.quaternion), 0.2 + (HEAD_SCALE - 1) * 0.42 * u);
        k.pos.copy(p); k.anchor.copy(p); k.vel.set(0, 0, 0);
        k.root.scale.setScalar(1 + (HEAD_SCALE - 1) * u); k.setMood('excited');
      }
    }
    if (crossed(5.8)) sfx.bossCharge?.();
    if (crossed(8.6) && k) {
      k.mount = arm.socket; k.root.scale.setScalar(HEAD_SCALE); k.setBase('hostile'); arm.thrash = 1.5;
      arm.chassis.glow.color.set(ACCENT.kestrel); arm.chassis.halo.visible = true;
      if (arm.light) { arm.light.color.set(0x6dff7a); arm.light.intensity = 10; }   // the chassis is KESTREL's now
      g.effects?.burst(top, new THREE.Vector3(0, -1, 0), 0x6dff7a, 30); sfx.bossHit?.(); g.shake = Math.max(g.shake || 0, 0.7);
      for (const c of this.cables) w.scene.remove(c);
      this.cables = [];
      if (k.light) k.light.distance = 14;
      w.signals.set(this.done, true);
      runAction(g, this.onDone);
    }
    // 7: the ripper lets go and drops back into the pit, the hatch shuts
    if (t >= 8.6 && t < 10) {
      const u = (t - 8.6) / 1.4; this.setRip(full * (1 - u * u) - 0.6 * u, Math.min(1, u * 3));
      const c = Math.max(0, 1 - Math.max(0, t - 9.2) / 0.8);
      this.hatch.forEach((h, i) => { h.position.x = (i ? 1 : -1) * (0.5 + c * 0.95); });
    }
    if (crossed(10)) { this.setRip(-1, 1); this.glowMat.color.set(0x4dff6a); this.phase = 'done'; }
  }
}
const _s = new THREE.Vector3(), _h = new THREE.Vector3(), _d = new THREE.Vector3(), _v3 = new THREE.Vector3(), _e3 = new THREE.Vector3();
const _c = new THREE.Vector3(), _h2 = new THREE.Vector3(), _e = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _v = new THREE.Vector3(), _u = new THREE.Vector3(), _w = new THREE.Vector3();
const _w2 = new THREE.Vector3(), _a2 = new THREE.Vector3(), _b2 = new THREE.Vector3(), _d2 = new THREE.Vector3(), _e2 = new THREE.Vector3();
// EVELYN's bolts: radius, speed (m/s), damage (scaled by difficulty), life (s), aperture pull (m), homing cone (cos 75°)
const BOLT = { r: 0.2, speed: 17, damage: 16, life: 4, pull: 2.8, cone: Math.cos(75 * Math.PI / 180) };

// the boss health bar (shared look with KESTREL's in 18-18)
function makeBossBar(name, n, cls) {
  document.querySelector('#bossbar')?.remove();
  const el = document.createElement('div'); el.id = 'bossbar'; if (cls) el.classList.add(cls);
  el.innerHTML = `<div class="name">${name}</div><div class="pips">` + '<i></i>'.repeat(n) + '</div><div class="phase"></div>';
  (document.querySelector('#hud') || document.body).appendChild(el);
  return el;
}
