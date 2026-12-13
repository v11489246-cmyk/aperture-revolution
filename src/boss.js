// Final boss: KESTREL in the central chassis (src/chassis.js: the owner's supplied hanging body, its oval
// head replaced by KESTREL's green-eyed core). The chassis hangs from the arena's ceiling gantry: two roof
// rails, a bridge beam riding them, a trolley on the bridge and a telescoping shaft down to the chassis's
// ceiling disc, so it can follow you anywhere in the arena. Every surface of the arena is white: any wall,
// the floor and the ceiling take apertures.
//
// It cannot be shot. It throws bombs at you, and bombs are drawn to open apertures:
//   Stun    - catch one of its bombs in an aperture and send it out of the other one with KESTREL in
//             front of it (the bomb homes onto the core). The blast stuns it: the chassis sags and the
//             core drops to the floor.
//   Core    - while it is stunned a corrupted core drops in from the ceiling. Carry it to the stunned
//             KESTREL: it latches on. Eight corrupted cores, one per stun.
//   Collapse- the eighth core overloads it. The whole facility starts to break apart and explode;
//             WREN blows a hole in the east wall and you have 45 seconds to get out through the tunnel.
// Its attacks get faster with every core: bomb volleys (1 to 3 bombs), a bomb barrage from the ceiling
// (from the fourth core on) and a slam if you stand under it.
import * as THREE from 'three';
import { makeCompanionModel, MOODS, setLids } from './companion.js';
import { makeChassis, HEAD_RADIUS } from './chassis.js';
import { Cube } from './props.js';
import { sfx, sfxAt } from './audio.js';
import { Companion } from './companion.js';
import { diff } from './difficulty.js';

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _u = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
export const CORES_NEEDED = 8;
const G = 9.8;
// the chassis at this size: head (core) centre 8.1 m below the ceiling disc, 5.9 m in front of it
// The chassis is huge (about 22 m from ceiling disc to head); the core fills 3/4 of the head socket.
const CEIL = 34, CHASSIS_SCALE = 3.4, CORE_FIT = 0.75;
const CORE_SCALE = (HEAD_RADIUS / 0.42) * CHASSIS_SCALE * CORE_FIT, CORE_R = HEAD_RADIUS * CHASSIS_SCALE * CORE_FIT;
// gantry: rails at x = +-RAIL_X under the ceiling; the shaft's top; how far the disc may travel
const RAIL_X = 13.5, RAIL_Y = CEIL - 0.5, SHAFT_TOP = RAIL_Y - 3.2, MOUNT = { x: [-13, 13], z: [-42, -4] };
const HOVER_Y = 10.0, STUN_Y = CORE_R + 1.9;   // the droop pulls the core about 1 m lower
// per stage (cores attached + 1): seconds between volleys, bombs per volley, flight time, crane speed,
// seconds between ceiling barrages (0 = none) and bombs per barrage, stun length
const stageDef = (s) => diff().boss ? VERY_HARD(s) : ({
  every: 3.2 - 0.19 * (s - 1),
  volley: s < 3 ? 1 : s < 6 ? 2 : 3,
  flight: 1.75 - 0.06 * (s - 1),
  speed: 5 + 0.45 * s,
  barrage: s < 4 ? 0 : 15 - s,
  barrageN: s < 4 ? 0 : 2 + Math.floor((s - 3) / 2),
  stun: 10.5 - 0.4 * (s - 1),
  hunt: false, slamUnder: 0.7, slamCool: 6, slamDamage: 45, blast: 2.7,
});
// Very Hard (the default): volleys come faster and bigger from the start, ceiling barrages from the second
// core, shorter stuns, a quicker crane, a slam that triggers sooner and hits harder, a wider blast. From the
// fifth core on it hunts you: the crane drives straight over your head between volleys, so you have to keep moving.
const VERY_HARD = (s) => ({
  every: Math.max(1.3, 2.5 - 0.17 * (s - 1)),
  volley: s < 3 ? 2 : s < 6 ? 3 : 4,
  flight: 1.5 - 0.05 * (s - 1),
  speed: 6 + 0.5 * s,
  barrage: s < 2 ? 0 : 12 - s,
  barrageN: s < 2 ? 0 : 2 + Math.floor((s - 1) / 2),
  stun: 9 - 0.35 * (s - 1),
  hunt: s >= 5, slamUnder: 0.45, slamCool: 4, slamDamage: 70, blast: 3.2,
});
const BOMB = { r: 0.3, blast: 2.7, damage: 40, life: 7, pull: 3.4, cone: Math.cos(THREE.MathUtils.degToRad(80)), exitSpeed: 14 };
const ESCAPE_TIME = () => (diff().boss ? 36 : 45);

let bombGeo = null, bombMat = null, bandMat = null;

export class BossCore {
  // o: { home: [x,y,z], checkpoints: { fight: {pos,yaw}, collapse: {pos,yaw} }, breach: { x, z }, chutes: [[x,z], ...] }
  constructor(game, world, o) {
    this.game = game; this.world = world; this.o = o;
    // the chassis, KESTREL's core in its head socket
    this.chassis = makeChassis({ accent: 0x4dff6a, scale: CHASSIS_SCALE });
    this.chassis.setHead(false);
    world.scene.add(this.chassis.root);
    this.parts = makeCompanionModel();
    this.root = this.parts.root; this.root.scale.setScalar(CORE_SCALE);
    world.scene.add(this.root);
    this.off = this.chassis.socketLocal(new THREE.Vector3());          // rest socket offset from the disc
    this.head = new THREE.Vector3(...o.home);                           // where the crane drives the core
    this.yaw = 0;
    this.mount = new THREE.Vector3(); this.placeMount();
    this.pos = this.head.clone();                                       // the core's actual centre (after the pose)
    this.vel = new THREE.Vector3();
    this.state = 'dormant'; this.cores = 0; this.stage = 1; this.t = 0;
    this.stun = 0; this.stuns = 0; this.droop = 0; this.thrash = 0;
    this.attackT = 3; this.charge = 0; this.bombs = []; this.thrown = 0; this.redirected = 0; this.bombHits = 0;
    this.mood = 'hostile'; this.cur = { arms: 1.2, blades: 1, bright: 1.6, open: 0.6 };
    this.light = world.pointLight(0x7dff6a, 10, 26, this.pos);
    this.buildGantry(world);
    this.slam = { t: 0, under: 0, cool: 4, active: false, count: 0 };
    this.barrage = { t: 8, count: 0 };
    this.attached = [];                                                 // corrupted cores latched onto the chassis
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40), new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
    this.ring.rotation.x = -Math.PI / 2; this.ring.visible = false; world.scene.add(this.ring);
    this.chargeOrb = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff6a3a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.chargeOrb.visible = false; world.scene.add(this.chargeOrb);
    bombGeo ||= new THREE.SphereGeometry(BOMB.r, 14, 10);
    bombMat ||= new THREE.MeshLambertMaterial({ color: 0x2b2f33 });
    bandMat ||= new THREE.MeshBasicMaterial({ color: 0xff3a2a });
    this.bar = makeBossBar();
    this.dim = 1; this.collapseT = 0; this.escapeLeft = ESCAPE_TIME();
    this.debris = [];
    game.boss = this;
  }

  // ceiling gantry: two roof rails, a bridge beam riding them (z), a trolley on the bridge (x) and a
  // telescoping shaft down to the chassis's ceiling disc (y)
  buildGantry(world) {
    const metal = new THREE.MeshLambertMaterial({ color: 0x3b4146 }), steel = new THREE.MeshLambertMaterial({ color: 0x7a8288 });
    const hazard = new THREE.MeshLambertMaterial({ color: 0xd8a320 }), lamp = new THREE.MeshBasicMaterial({ color: 0x6dff6a });
    const g = this.gantry = new THREE.Group();
    const add = (parent, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.userData.ownMaterial = true; parent.add(m); return m; };
    for (const sx of [-1, 1]) {
      add(g, new THREE.BoxGeometry(0.7, 0.12, 40), steel, sx * RAIL_X, RAIL_Y - 0.3, -23);
      add(g, new THREE.BoxGeometry(0.14, 0.5, 40), metal, sx * RAIL_X, RAIL_Y, -23);
      add(g, new THREE.BoxGeometry(0.7, 0.12, 40), steel, sx * RAIL_X, RAIL_Y + 0.3, -23);
      for (let z = -41; z <= -5; z += 6) add(g, new THREE.BoxGeometry(0.2, 0.5, 0.2), metal, sx * RAIL_X, RAIL_Y + 0.55, z);
    }
    const bridge = this.bridge = new THREE.Group(); g.add(bridge);
    add(bridge, new THREE.BoxGeometry(RAIL_X * 2 + 0.6, 0.55, 0.9), metal, 0, RAIL_Y - 0.75, 0);
    add(bridge, new THREE.BoxGeometry(RAIL_X * 2 + 0.6, 0.08, 0.92), hazard, 0, RAIL_Y - 1.05, 0);
    for (const sx of [-1, 1]) add(bridge, new THREE.BoxGeometry(1, 0.6, 1.6), steel, sx * RAIL_X, RAIL_Y - 0.6, 0);
    const trolley = this.trolley = new THREE.Group(); bridge.add(trolley);
    add(trolley, new THREE.BoxGeometry(1.8, 0.9, 1.6), steel, 0, RAIL_Y - 1.5, 0);
    add(trolley, new THREE.BoxGeometry(1.84, 0.12, 1.64), hazard, 0, RAIL_Y - 1.9, 0);
    this.trolleyLamp = add(trolley, new THREE.BoxGeometry(0.5, 0.12, 0.05), lamp, 0, RAIL_Y - 1.4, 0.82);
    add(trolley, new THREE.CylinderGeometry(0.5, 0.5, 1.4, 10), metal, 0, RAIL_Y - 2.6, 0);
    const shaftGeo = new THREE.CylinderGeometry(0.32, 0.32, 1, 8); shaftGeo.translate(0, -0.5, 0);
    this.shaft = add(trolley, shaftGeo, steel, 0, SHAFT_TOP, 0);
    world.scene.add(g);
  }

  // the disc (chassis root) for the current head target and yaw, kept between the rails
  placeMount() {
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), o = this.off;
    const ox = o.x * c + o.z * s, oz = -o.x * s + o.z * c;
    this.mount.set(this.head.x - ox, this.head.y - o.y, this.head.z - oz);
    this.mount.x = THREE.MathUtils.clamp(this.mount.x, ...MOUNT.x); this.mount.z = THREE.MathUtils.clamp(this.mount.z, ...MOUNT.z);
    this.mount.y = Math.min(this.mount.y, SHAFT_TOP - 0.2);
    this.head.set(this.mount.x + ox, this.mount.y + o.y, this.mount.z + oz);
  }
  // drive the core towards a target with a top speed (it can be outrun, but not by much)
  crane(target, dt, speed) {
    for (const ax of ['x', 'y', 'z']) {
      const max = ax === 'y' ? speed * 1.6 : speed;
      const want = THREE.MathUtils.clamp((target[ax] - this.head[ax]) * 2.2, -max, max);
      this.vel[ax] += (want - this.vel[ax]) * Math.min(1, dt * 4);
      this.head[ax] += this.vel[ax] * dt;
    }
    this.placeMount();
  }
  // pose the chassis and read where the core actually is
  poseChassis() {
    const C = this.chassis;
    C.root.position.copy(this.mount); C.root.rotation.y = this.yaw;
    C.pose(this.t, { sway: 1, thrash: this.thrash, droop: this.droop, talk: this.restored && this.game.dialogue?.current?.who === 'directorate' ? 1 : 0 });
    C.root.updateMatrixWorld(true);
    C.socket.getWorldPosition(this.pos);
  }

  setMood(m) { this.mood = m; const d = MOODS[m], s = this.parts.eye.state; s.iris = d.iris; s.pupil = d.pupil.slice(); s.glitch = d.glitch || 0; }
  get def() { return stageDef(this.stage); }

  // the player walked into the arena
  begin() {
    if (this.state !== 'dormant') return;
    this.state = 'fight'; this.stage = 1; this.attackT = 4;
    this.game.regenScale = diff().boss ? 0.1 : 0.25;
    this.bar.classList.add('on'); this.updateBar();
    this.game.setCheckpoint(this.o.checkpoints.fight);
    this.game.dialogue.play('boss_intro', () => this.game.dialogue.play('boss_howto'));
  }

  // ------------------------------------------------------------------ bombs
  launch(target, from = null, flight = this.def.flight) {
    // thrown from under the core, on the side facing the target
    const p0 = from ? from.clone() : this.pos.clone().add(_v.set(target.x - this.pos.x, 0, target.z - this.pos.z).setLength(CORE_R * 0.6)).add(_u.set(0, -CORE_R - 0.4, 0));
    const v = target.clone().sub(p0).divideScalar(flight); v.y += 0.5 * G * flight;
    const mesh = new THREE.Mesh(bombGeo, bombMat);
    const band = new THREE.Mesh(new THREE.TorusGeometry(BOMB.r * 1.02, 0.045, 6, 18), bandMat); band.rotation.x = Math.PI / 2; mesh.add(band);
    mesh.position.copy(p0); this.world.scene.add(mesh);
    this.bombs.push({ pos: p0, vel: v, age: 0, redirected: false, mesh, band });
    this.thrown++;
  }
  // a volley aimed at you (leading your motion), the rest of it bracketing you
  volley() {
    const pl = this.game.player, D = this.def;
    for (let i = 0; i < D.volley; i++) {
      const lead = pl.vel.clone().setY(0).multiplyScalar(D.flight * (0.6 + Math.random() * 0.3));
      const t = pl.pos.clone().add(lead); t.y = this.floorAt(t.x, t.z, pl.pos.y - 0.87);
      if (i > 0) { const a = Math.random() * Math.PI * 2; t.x += Math.cos(a) * 2.6; t.z += Math.sin(a) * 2.6; }
      this.launch(t, null, D.flight * (1 + i * 0.12));
    }
    sfx.bossFire();
    if (Math.random() < 0.3) this.game.dialogue.bark('boss_taunt', 9);
  }
  explode(b, at = b.pos) {
    this.world.scene.remove(b.mesh); b.band.geometry.dispose();
    this.game.effects?.burst(at, UP, 0xff7a30, 26);
    this.game.effects?.burst(at, null, 0xffd070, 12);
    sfx.orbExplode();
    this.game.shake = Math.max(this.game.shake || 0, 0.35);
    const p = this.game.player.pos;
    if (at.distanceTo(_w.copy(p).setY(p.y - 0.3)) < this.def.blast && this.state !== 'escaped') this.game.damagePlayer(BOMB.damage, 'bomb');
  }
  updateBombs(dt) {
    const R = this.game.R, world = this.world, sys = this.game.portals, pl = this.game.player;
    this.bombs = this.bombs.filter(b => {
      b.age += dt;
      if (b.age > BOMB.life) { this.explode(b); return false; }
      // bombs are drawn to open apertures: one falling near an aperture curves into it
      if (!b.redirected && sys.linked()) {
        for (const pt of sys.portals) {
          const d = _v.copy(pt.pos).sub(b.pos), dist = d.length();
          if (dist < BOMB.pull && dist > 0.05 && pt.signedDistance(b.pos) > 0 && b.vel.dot(pt.normal) < 0) {
            const sp = b.vel.length();
            b.vel.lerp(d.normalize().multiplyScalar(Math.max(sp, 8)), Math.min(1, dt * 7));
          }
        }
      }
      // a redirected bomb homes onto the core if the core is in front of it
      if (b.redirected && this.state === 'fight') {
        const to = _u.copy(this.pos).sub(b.pos), d = to.length(); to.divideScalar(d || 1);
        const sp = Math.max(BOMB.exitSpeed, b.vel.length());
        if (b.vel.clone().normalize().dot(to) > BOMB.cone) b.vel.lerp(to.multiplyScalar(sp), Math.min(1, dt * 6)).setLength(sp);
      } else if (!b.redirected) b.vel.y -= G * dt;
      else b.vel.y -= G * 0.3 * dt;
      // hit the core
      if (b.redirected && this.state === 'fight' && b.pos.distanceTo(this.pos) < CORE_R + BOMB.r + 0.2) {
        this.explode(b, b.pos.clone()); this.hitByBomb(); return false;
      }
      // hit you directly
      if (b.pos.distanceTo(_w.copy(pl.pos).setY(pl.pos.y - 0.2)) < 0.75) { this.explode(b); return false; }
      // move, through apertures, exploding on anything else
      let remaining = b.vel.length() * dt;
      for (let k = 0; k < 3 && remaining > 1e-4; k++) {
        const dir = _v.copy(b.vel).normalize();
        const hit = world.physics.castRayAndGetNormal(new R.Ray(b.pos, dir), remaining + BOMB.r, true, R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, pl.collider, undefined,
          (col) => { const m = world.getMeta(col); return m && m.kind !== 'frame' && m.kind !== 'trigger'; });
        if (!hit || hit.timeOfImpact > remaining + BOMB.r) { b.pos.addScaledVector(dir, remaining); break; }
        const travel = Math.max(0, hit.timeOfImpact - BOMB.r);
        b.pos.addScaledVector(dir, travel); remaining -= travel;
        const surf = b.pos.clone().addScaledVector(dir, BOMB.r);
        const through = sys.portalAtSurfacePoint(surf, hit.collider.handle);
        if (through !== -1) {
          const T = sys.teleportMatrix(through), q = sys.teleportQuat(through);
          b.pos.copy(surf.applyMatrix4(T)).addScaledVector(sys.portals[1 - through].normal, BOMB.r + 0.1);
          b.vel.applyQuaternion(q).setLength(Math.max(BOMB.exitSpeed, b.vel.length()));
          if (!b.redirected) { b.redirected = true; this.redirected++; }
          sfx.enterPortal?.();
          continue;
        }
        this.explode(b); return false;
      }
      b.mesh.position.copy(b.pos);
      b.band.material = bandMat; bandMat.color.setHex(Math.sin(b.age * (10 + b.age * 12)) > 0 ? 0xff3a2a : 0x401010);
      return true;
    });
  }
  clearBombs() { this.bombs.forEach(b => { this.world.scene.remove(b.mesh); b.band.geometry.dispose(); }); this.bombs = []; }

  // its own bomb blew up in its face
  hitByBomb() {
    if (this.state !== 'fight' || this.stun > 0) return;
    this.bombHits++; this.stuns++;
    this.stun = this.def.stun; this.charge = 0; this.chargeOrb.visible = false;
    this.slam.active = false; this.ring.visible = false;
    this.setMood('stunned'); sfx.bossHit();
    this.game.effects?.burst(this.pos, UP, 0x4dff6a, 30);
    this.game.dialogue.clear(); this.game.dialogue.bark('boss_stunned', 0);
    this.deliverCore();
    this.updateBar();
  }
  // a corrupted core drops from the ceiling near you (unless one is already lying about)
  deliverCore() {
    const loose = this.game.cubes.find(c => c.type === 'corrupt');
    if (loose) { this.game.toast('KESTREL IS DOWN · ATTACH THE CORRUPTED CORE'); return; }
    // 7 m from KESTREL, on your side of it (you always have to carry it over)
    const p = this.game.player.pos, h = this.pos;
    const d = _v.set(p.x - h.x, 0, p.z - h.z); if (d.lengthSq() < 0.01) d.set(0, 0, 1); d.normalize();
    const at = [THREE.MathUtils.clamp(h.x + d.x * 7, -13, 13), 9, THREE.MathUtils.clamp(h.z + d.z * 7, -40, -4)];
    if (Math.hypot(at[0] - h.x, at[2] - h.z) < 5) { at[0] = THREE.MathUtils.clamp(h.x - d.x * 7, -13, 13); at[2] = THREE.MathUtils.clamp(h.z - d.z * 7, -40, -4); }
    const c = new Cube(this.game, this.world, at, { type: 'corrupt' });
    this.game.cubes.push(c);
    this.game.effects?.burst(new THREE.Vector3(at[0], 9, at[2]), new THREE.Vector3(0, -1, 0), 0xff5adc, 20);
    this.game.toast('KESTREL IS DOWN · CARRY THE CORRUPTED CORE TO IT');
  }
  // the carried (or dropped) corrupted core reached the stunned core: it latches on
  attach(c) {
    const g = this.game;
    if (g.held === c) g.dropHeld();
    g.cubes.splice(g.cubes.indexOf(c), 1);
    this.world.scene.remove(c.mesh, c.clone);
    this.world.meta.delete(c.collider.handle);
    this.world.physics.removeRigidBody(c.body);
    // a small corrupted core bolted onto the chassis round the socket
    const n = this.cores, P = c.eyes?.[0];
    const holder = new THREE.Group(), a = n * (Math.PI * 2 / CORES_NEEDED) + 0.3;
    holder.position.set(this.chassis.socket.position.x + Math.cos(a) * 1.15, this.chassis.socket.position.y + Math.sin(a) * 1.15, this.chassis.socket.position.z - 0.35);
    const m = makeCompanionModel({ eye: 'green', tint: 0xcfc8c0 });
    if (P) { m.eye.pal = P.eye.pal; m.glow.color.copy(P.glow.color); }
    m.jet.visible = false; m.root.scale.setScalar(0.55); holder.add(m.root);
    this.chassis.body.add(holder);
    this.attached.push(m);
    this.cores++; this.stage = Math.min(CORES_NEEDED, this.cores + 1);
    sfx.bossHit(); g.effects?.burst(this.pos, null, 0xff5adc, 30);
    g.dialogue.clear();
    if (this.cores >= CORES_NEEDED) { this.overload(); return; }
    // it shakes itself awake, angrier
    this.stun = 0; this.setMood('furious'); this.attackT = 2.2; this.thrash = 1;
    g.dialogue.play('boss_core' + this.cores);
    this.updateBar();
  }

  // ------------------------------------------------------------------ the end
  // eight cores: KESTREL overloads and seizes up. The north door opens on a run of traps to the
  // override; pressing it (signal 'restore') puts EVELYN back in her chassis and throws KESTREL out.
  overload() {
    const g = this.game;
    this.state = 'overload'; this.stun = 0;
    this.clearBombs(); this.slam.active = false; this.ring.visible = false; this.chargeOrb.visible = false;
    this.setMood('scared'); this.parts.eye.state.glitch = 0.9; this.thrash = 2;
    g.regenScale = diff().boss ? 0.25 : 0.5;
    this.world.signals.set('kOverload', true);
    g.toast('KESTREL OVERLOADED · REACH THE OVERRIDE');
    g.shake = Math.max(g.shake || 0, 0.8); sfx.bossHit();
    g.effects?.burst(this.pos, null, 0xff5adc, 40);
    if (this.o.checkpoints.gauntlet) g.setCheckpoint(this.o.checkpoints.gauntlet);
    g.dialogue.clear(); g.dialogue.play('boss_overload');
    this.updateBar();
  }
  // the override: EVELYN takes her chassis back
  restore() {
    if (this.state !== 'overload') return;
    const g = this.game;
    this.state = 'restoring'; this.restoreT = 0; this.restored = true;
    g.toast('OVERRIDE · EVELYN RESTORED');
    g.dialogue.clear(); g.dialogue.play('evelyn_back');
    g.setRigCore(false);   // she leaves your rig
    this.updateBar();
  }
  updateRestore(dt) {
    const g = this.game, t0 = this.restoreT; this.restoreT += dt; const t = this.restoreT;
    const at = (s) => t0 < s && t >= s;
    this.thrash = Math.max(this.thrash, t < 1.4 ? 2.5 : 0.4);
    if (at(0.6)) {
      // KESTREL is thrown out of the socket and drops to the floor
      this.ejected = true; this.kPos = this.pos.clone(); this.kVel = new THREE.Vector3((Math.random() - 0.5) * 3, 2, 3);
      this.setMood('scared'); sfx.bossHit(); g.shake = Math.max(g.shake || 0, 1);
      g.effects?.burst(this.pos, null, 0x6dff6a, 30); g.effects?.burst(this.pos, null, 0xffffff, 14);
      for (const m of this.attached) m.root.visible = false;
    }
    if (at(1.2)) {
      // her head comes back down into the socket, her yellow eye lights
      this.chassis.setHead(true); this.chassis.glow.color.set(0xffc83a);
      if (this.light) this.light.color.set(0xffc060);
      g.effects?.burst(this.pos, null, 0xffc060, 40); sfx.bossCharge();
    }
    if (t > 4.5) this.collapse();
  }
  // the grid is too far gone (KESTREL burned it through the chassis): the facility comes apart.
  // WREN opens the east wall.
  collapse() {
    const g = this.game;
    this.state = 'collapse'; this.stun = 0; this.collapseT = 0; this.escapeLeft = ESCAPE_TIME();
    this.clearBombs(); this.slam.active = false; this.ring.visible = false; this.chargeOrb.visible = false;
    if (this.restored) this.setMood('scared');
    else { this.setMood('furious'); this.parts.eye.state.glitch = 1; this.thrash = 2; }
    g.regenScale = 1;
    g.dialogue.play(this.restored ? 'boss_collapse_restored' : 'boss_collapse', () => g.dialogue.play('wren_breach'));
    g.toast('FACILITY FAILURE · GET OUT');
    sfx.powerDown?.();
    const B = this.o.breach;
    this.world.signals.set('breach', true);
    g.effects?.burst(new THREE.Vector3(B.x, 1.4, B.z), new THREE.Vector3(-1, 0, 0), 0xffb070, 40);
    sfx.orbExplode();
    this.wren = new Companion(g, this.world, [B.x + 2, 1.6, B.z], { name: 'wren', hang: false, follow: false, side: -1, mood: 'surprised', style: { eye: 'blue', tint: 0xdfe4ea } });
    this.wren.anchor.set(B.x - 1.5, 1.8, B.z);
    g.wren = this.wren;
    g.setCheckpoint(this.o.checkpoints.collapse);
    this.updateBar();
  }
  // explosions all over the arena, falling ceiling debris, flickering power
  updateCollapse(dt) {
    const g = this.game;
    this.collapseT += dt;
    // facility alarm while it comes apart
    if (Math.floor(this.collapseT / 2.2) !== Math.floor((this.collapseT - dt) / 2.2)) { const c = g.camera.position; sfxAt.alarm([c.x, c.y + 6, c.z - 8]); }
    if (this.state === 'collapse' && g.state === 'playing') {
      this.escapeLeft -= dt;
      if (this.escapeLeft <= 0) {
        // too slow: the facility goes up with you in it
        this.escapeLeft = ESCAPE_TIME();
        for (let i = 0; i < 6; i++) this.blast();
        g.killPlayer('explosion');
        return;
      }
    }
    if ((this.nextBlast = (this.nextBlast ?? 0.3) - dt) <= 0) { this.blast(); this.nextBlast = 0.18 + Math.random() * 0.45; }
    if ((this.nextDebris = (this.nextDebris ?? 0.8) - dt) <= 0) { this.dropDebris(); this.nextDebris = 0.35 + Math.random() * 0.6; }
    g.shake = Math.max(g.shake || 0, 0.25 + 0.15 * Math.sin(this.collapseT * 3));
    this.updateDebris(dt);
    if (Math.floor(this.collapseT) !== Math.floor(this.collapseT - dt)) this.updateBar();
  }
  // an explosion on a random wall or the ceiling (never in the escape tunnel)
  blast() {
    const s = Math.random(), x = -20 + Math.random() * 40, z = -44 + Math.random() * 44, y = 2 + Math.random() * (CEIL - 3);
    const at = s < 0.25 ? new THREE.Vector3(-19.8, y, z) : s < 0.5 ? new THREE.Vector3(x, y, -43.8) : s < 0.65 ? new THREE.Vector3(x, y, -0.2) : s < 0.75 ? new THREE.Vector3(19.8, y, Math.min(z, -10)) : new THREE.Vector3(x, CEIL - 0.2, z);
    this.game.effects?.burst(at, null, 0xff8a30, 30);
    this.game.effects?.burst(at, null, 0xfff0a0, 10);
    sfx.orbExplode();
    this.blasts = (this.blasts || 0) + 1;
  }
  // a chunk of ceiling falls; it hurts if it lands on you
  dropDebris() {
    const p = this.game.player.pos;
    const x = THREE.MathUtils.clamp(p.x + (Math.random() - 0.5) * 16, -19, 19), z = THREE.MathUtils.clamp(p.z + (Math.random() - 0.5) * 16, -43, -1);
    if (x > 14 && z > -9) return;   // keep WREN's hole clear
    const s = 0.4 + Math.random() * 0.7;
    const m = new THREE.Mesh(new THREE.BoxGeometry(s * 1.6, s * 0.5, s * 1.2), this.chunkMat ||= new THREE.MeshLambertMaterial({ color: 0xdcdcd6 }));
    m.position.set(x, CEIL - 0.5, z); m.rotation.set(Math.random(), Math.random(), Math.random());
    this.world.scene.add(m);
    this.debris.push({ m, vy: 0, floor: this.floorAt(x, z, 0) + s * 0.25, landed: false, spin: Math.random() * 4 });
  }
  updateDebris(dt) {
    const p = this.game.player.pos;
    for (const d of this.debris) {
      if (d.landed) continue;
      d.vy -= G * dt; d.m.position.y += d.vy * dt; d.m.rotation.x += d.spin * dt;
      if (d.m.position.y <= d.floor) {
        d.m.position.y = d.floor; d.landed = true;
        this.game.effects?.burst(d.m.position, UP, 0xcfcfc8, 8);
        if (Math.hypot(p.x - d.m.position.x, p.z - d.m.position.z) < 1.1 && p.y < d.floor + 2.2) this.game.damagePlayer(25, 'debris');
      }
    }
    if (this.debris.length > 60) { const d = this.debris.shift(); this.world.scene.remove(d.m); d.m.geometry.dispose(); }
  }
  // WREN waits at the hole until you are close, then leads you down the tunnel
  updateWren() {
    const w = this.wren, p = this.game.player.pos, B = this.o.breach;
    if (!w) return;
    if (Math.hypot(p.x - B.x, p.z - B.z) < 7) { w.follow = false; w.anchor.set(Math.max(B.x + 2, p.x + 3), 1.7, B.z); }
  }
  escape() {
    if (this.state !== 'collapse') return;
    this.state = 'escaped';
    this.game.regenScale = 1; this.bar.classList.remove('on');
    // the arena goes up behind you
    for (let i = 0; i < 8; i++) this.blast();
    this.game.shake = 1;
    this.game.dialogue.clear();
    this.game.dialogue.play('boss_left_behind', () => { this.endingStarted = true; this.game.startEnding(); });
  }

  // KESTREL thrown out of the chassis: he drops, bounces, shrinks to his own size and cowers,
  // edging away from her across the floor
  updateKestrel(dt) {
    const k = this.kPos, v = this.kVel, r = 0.42;
    v.y -= G * dt; k.addScaledVector(v, dt);
    const floor = this.floorAt(k.x, k.z, 0) + r;
    if (k.y < floor) { k.y = floor; if (v.y < -2) { v.y *= -0.35; sfx.land?.(1); } else v.y = 0; v.x *= 0.9; v.z *= 0.9; }
    // edge away from the chassis, slowly, shaking
    const away = _u.set(k.x - this.pos.x, 0, k.z - this.pos.z);
    if (away.lengthSq() > 1e-4 && k.y <= floor + 0.01) { away.setLength(0.6 * dt); if (Math.hypot(k.x, k.z + 22) < 16) k.add(away); }
    this.kScale = Math.max(1, (this.kScale ?? CORE_SCALE) - dt * CORE_SCALE * 1.2);
  }
  updateBar() {
    const pips = this.bar.querySelectorAll('i');
    pips.forEach((p, i) => p.classList.toggle('on', i < CORES_NEEDED - this.cores));
    const txt = this.bar.querySelector('.phase');
    if (this.state === 'overload') txt.textContent = 'KESTREL OVERLOADED · NORTH DOOR · REACH THE OVERRIDE';
    else if (this.state === 'restoring') txt.textContent = 'OVERRIDE · EVELYN RESTORED';
    else if (this.state === 'collapse') txt.textContent = `FACILITY FAILURE · ESCAPE · 0:${String(Math.max(0, Math.ceil(this.escapeLeft))).padStart(2, '0')}`;
    else if (this.stun > 0) txt.textContent = `STUNNED · ATTACH A CORRUPTED CORE · ${this.cores}/${CORES_NEEDED}`;
    else txt.textContent = `CORRUPTED CORES ${this.cores}/${CORES_NEEDED} · TURN ITS BOMBS BACK ON IT`;
  }

  // ------------------------------------------------------------------ per step
  tick(dt) {
    this.t += dt;
    const p = this.game.player.pos, live = this.game.state === 'playing' && !this.passive;
    // where to go
    let target = _w.copy(this.head);
    let speed = this.def.speed;
    if (this.restored) {
      target.set(Math.sin(this.t * 0.4) * 1.5, HOVER_Y, -24); speed = 3;
    } else if (this.state === 'overload') {
      target.set(Math.sin(this.t * 2.1) * 2, HOVER_Y - 2 + Math.sin(this.t * 5) * 0.8, -24 + Math.cos(this.t * 1.7) * 2); speed = 4;
    } else if (this.state === 'collapse' || this.state === 'escaped') {
      target.set(Math.sin(this.t * 1.3) * 6, HOVER_Y - 1 + Math.sin(this.t * 4) * 1.5, -24 + Math.cos(this.t * 0.9) * 8); speed = 6;
    } else if (this.stun > 0) {
      target.set(this.head.x, STUN_Y, this.head.z); speed = 9;
    } else if (this.slam.active) {
      target.set(this.slam.x, this.slam.t > 0.9 ? CORE_R + 0.8 : HOVER_Y, this.slam.z); speed = 12;
    } else if (this.state === 'fight') {
      // keep between you and the middle of the arena, so its bombs come in on an arc
      target.set(p.x * 0.5, HOVER_Y + Math.sin(this.t * 0.7) * 1.2, -24 + (p.z + 24) * 0.5);
      // Very Hard, fifth core on: it hunts you, straight over your head (so the slam keeps coming)
      if (this.def.hunt && !this.passive) target.set(p.x, HOVER_Y - 1 + Math.sin(this.t * 0.7), p.z);
    }
    // turn the chassis to face you (the core itself always looks at you)
    // (turned about 35 degrees off you, so you see the chassis's profile behind the core)
    const wantYaw = Math.atan2(p.x - this.mount.x, p.z - this.mount.z) + 0.6;
    let dy = wantYaw - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    this.yaw += dy * Math.min(1, dt * (this.stun > 0 ? 0.3 : 1.2));
    this.crane(target, dt, speed);
    this.droop += ((this.stun > 0 ? 1 : 0) - this.droop) * Math.min(1, dt * 3);
    this.thrash = Math.max(this.state === 'collapse' && !this.restored ? 1.2 : this.state === 'overload' ? 1.0 : 0, this.thrash - dt * 0.8);
    this.poseChassis();
    if (this.ejected) this.updateKestrel(dt);
    if (this.state === 'overload') {
      if (this.world.signal('restore')) this.restore();
      if ((this.sparkT = (this.sparkT ?? 0) - dt) <= 0) { this.sparkT = 0.3 + Math.random() * 0.4; this.game.effects?.burst(this.pos, null, Math.random() < 0.5 ? 0xff5adc : 0xffe080, 8); }
      return;
    }
    if (this.state === 'restoring') { this.updateRestore(dt); return; }

    if (this.state === 'collapse' || this.state === 'escaped') { this.updateCollapse(dt); this.updateWren(); this.updateBombs(dt); return; }
    if (this.state !== 'fight') return;

    // stunned: carry a corrupted core to it
    if (this.stun > 0) {
      for (const c of this.game.cubes) if (c.type === 'corrupt' && c.pos.distanceTo(this.pos) < CORE_R + 2.0) { this.attach(c); break; }
      if (this.state !== 'fight') return;
      if (this.stun > 0) {
        this.stun -= dt;
        if (this.stun <= 0) { this.setMood('hostile'); this.attackT = 2.0; this.game.dialogue.bark('boss_recover', 0); this.updateBar(); }
      }
      this.updateBombs(dt);
      return;
    }
    // attacks, only while you are playing (not in menus, cutscenes or scripted tests)
    const D = this.def;
    if (live && !this.slam.active) {
      this.attackT -= dt;
      if (this.attackT <= 0 && this.charge <= 0) { this.charge = 0.001; sfx.bossCharge(); this.setMood('furious'); }
    }
    if (this.charge > 0) {
      this.charge += dt;
      if (this.charge >= 0.6) { this.volley(); this.charge = 0; this.attackT = D.every; this.setMood('hostile'); }
    }
    if (live) { this.updateSlam(dt); this.updateBarrage(dt); }
    this.updateBombs(dt);
  }

  // bombs rain from the ceiling round you (one right where you stand)
  updateBarrage(dt) {
    const D = this.def, B = this.barrage;
    if (!D.barrage) return;
    if ((B.t -= dt) > 0) return;
    B.t = D.barrage; B.count++;
    const p = this.game.player.pos;
    for (let i = 0; i < D.barrageN; i++) {
      const a = Math.random() * Math.PI * 2, r = i === 0 ? 0 : 2.5 + Math.random() * 3.5;
      const t = new THREE.Vector3(THREE.MathUtils.clamp(p.x + Math.cos(a) * r, -19, 19), 0, THREE.MathUtils.clamp(p.z + Math.sin(a) * r, -43, -1));
      t.y = this.floorAt(t.x, t.z, 0);
      this.launch(t, new THREE.Vector3(t.x, 19, t.z), 1.6 + i * 0.15);
    }
    sfx.bossCharge(); this.game.toast('BOMBS FROM THE CEILING');
  }

  // Slam: linger under the core and it drops on you. Red ring telegraph, then a shockwave.
  updateSlam(dt) {
    const S = this.slam, p = this.game.player.pos;
    S.cool -= dt;
    if (!S.active) {
      const under = Math.hypot(p.x - this.pos.x, p.z - this.pos.z) < 4.2;
      S.under = under ? S.under + dt : Math.max(0, S.under - dt * 2);
      if (S.under > this.def.slamUnder && S.cool <= 0 && this.charge <= 0) {
        S.active = true; S.t = 0; S.x = p.x; S.z = p.z; S.hit = false; this.ring.visible = true;
        this.ring.position.set(p.x, this.floorAt(p.x, p.z, 0) + 0.05, p.z); sfx.bossCharge(); this.setMood('furious');
        this.game.dialogue.bark('boss_slam', 12);
      }
      return;
    }
    S.t += dt;
    this.ring.scale.setScalar(Math.max(0.1, Math.min(1, S.t / 0.9) * 4.5)); this.ring.material.opacity = 0.4 + 0.5 * Math.abs(Math.sin(S.t * 14));
    if (S.t > 1.05 && !S.hit) {
      S.hit = true; S.count++;
      sfx.bossHit(); this.game.effects?.burst(this.ring.position, UP, 0xff5a3a, 30);
      if (Math.hypot(p.x - S.x, p.z - S.z) < 4.5 && p.y < this.ring.position.y + 2.2) {
        this.game.damagePlayer(this.def.slamDamage, 'slam');
        const pl = this.game.player, k = _v.set(p.x - S.x, 0, p.z - S.z).normalize();
        pl.vel.x += k.x * 9; pl.vel.z += k.z * 9; pl.vel.y = Math.max(pl.vel.y, 6);
      }
    }
    if (S.t > 1.7) { S.active = false; S.cool = this.def.slamCool; S.under = 0; this.ring.visible = false; this.setMood('hostile'); }
  }
  // floor height under a point (ledges count)
  floorAt(x, z, fallback) {
    const R = this.game.R, hit = this.world.physics.castRay(new R.Ray({ x, y: 18, z }, { x: 0, y: -1, z: 0 }), 30, true, R.QueryFilterFlags.EXCLUDE_DYNAMIC | R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, this.game.player.collider);
    return hit ? 18 - hit.timeOfImpact : Math.max(0, fallback);
  }

  // ------------------------------------------------------------------ per frame
  update(dt, camPos) {
    const P = this.parts, d = MOODS[this.mood] || MOODS.hostile;
    const k = 1 - Math.exp(-dt * 6), c = this.cur;
    c.arms += (d.arms + (this.charge > 0 ? 0.5 : 0) - c.arms) * k;
    c.blades += (1 + this.cores * 0.15 - c.blades) * k;
    c.bright += (d.bright + this.charge - c.bright) * k;
    c.open += (d.open - c.open) * k;
    this.root.position.copy(this.ejected ? this.kPos : this.pos);
    if (this.ejected) { this.root.scale.setScalar(this.kScale ?? CORE_SCALE); this.root.position.x += Math.sin(this.t * 31) * 0.03; }
    if (this.stun > 0) this.root.position.y += Math.sin(this.t * 9) * 0.1;
    // gantry: the bridge rides the rails in z, the trolley the bridge in x, the shaft reaches down to the disc
    this.bridge.position.z = this.mount.z;
    this.trolley.position.x = this.mount.x;
    this.shaft.scale.y = Math.max(0.05, SHAFT_TOP - this.mount.y);
    const warn = this.charge > 0 || this.slam.active || this.state === 'collapse' || this.state === 'overload';
    this.trolleyLamp.material.color.set(warn && Math.sin(this.t * 30) > 0 ? 0xff3a2a : 0x6dff6a);
    // the core faces you; stunned it lolls
    _v.copy(camPos).sub(this.pos);
    const yaw = Math.atan2(_v.x, _v.z), pitch = -Math.atan2(_v.y, Math.hypot(_v.x, _v.z));
    P.body.rotation.set(pitch * 0.5 + (this.stun > 0 ? Math.sin(this.t * 7) * 0.3 : 0), yaw, this.stun > 0 ? Math.cos(this.t * 5) * 0.35 : Math.sin(this.t * 0.9) * 0.1);
    const s = P.eye.state;
    s.bright = c.bright; s.lx = 0; s.ly = 0;
    if ((this.state === 'collapse' || this.state === 'escaped') && !this.restored) s.glitch = 0.8;
    if (this.state === 'overload') s.glitch = 0.7;
    setLids(P, d.lt ?? 0.6, d.st ?? 0, d.lb ?? -0.8, d.sb ?? 0);
    s.open = 1;
    for (const a of P.arms) {
      a.hinge.rotation.z = a.side * (c.arms * 0.7 + Math.sin(this.t * 3 + a.side) * 0.15);
      a.blade.scale.setScalar(0.01 + c.blades); a.fin.rotation.y = c.blades * a.side * 0.5;
    }
    P.glow.color.setRGB(0.35 * c.bright, Math.min(1, c.bright * 0.8), 0.3 * c.bright);
    if (this.light) { this.light.position.copy(this.root.position); this.light.intensity = 4 + c.bright * 5; }
    this.chargeOrb.visible = this.charge > 0;
    if (this.charge > 0) { this.chargeOrb.position.copy(this.pos).add(_v.set(0, -CORE_R, 0)); this.chargeOrb.scale.setScalar(0.3 + this.charge * 1.4); }
    // the latched corrupted cores twitch and glitch
    for (const m of this.attached) {
      const e = m.eye.state; e.iris = 'jagged'; e.glitch = 0.4 + Math.random() * 0.3; e.bright = 1.3;
      m.body.rotation.y = Math.sin(this.t * 3 + m.root.id) * 0.6; m.eye.update(dt);
    }
    // power fails as the facility comes apart
    if (this.state === 'collapse' || this.state === 'escaped') for (const l of this.world.scene.children) if (l.isLight && l !== this.light) { l.userData.base ??= l.intensity; l.intensity = l.userData.base * (Math.random() < 0.1 ? 0.15 : 0.55); }
    P.eye.update(dt);
  }
  dispose() { this.bar.remove(); this.game.regenScale = 1; this.clearBombs(); }
}

function makeBossBar() {
  document.querySelector('#bossbar')?.remove();
  const el = document.createElement('div'); el.id = 'bossbar';
  el.innerHTML = '<div class="name">KESTREL</div><div class="pips">' + '<i></i>'.repeat(CORES_NEEDED) + '</div><div class="phase"></div>';
  (document.querySelector('#hud') || document.body).appendChild(el);
  return el;
}
