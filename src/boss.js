// Final boss: KESTREL, plugged into the Annex. It hangs from a ceiling gantry: two rails along the
// roof, a bridge beam that runs along them, a trolley on the bridge and a telescoping arm, so it can
// reach any point of the arena from above and drop on you. The same companion model, scaled up and
// transformed (blades out, brighter jagged eye, harsher voice). It cannot be shot: it falls when its
// four relay struts are overloaded, each by a portal puzzle, one per phase:
//   1 Chase      - it follows you round the arena firing bolts; reach the west ledge switch
//   2 Puzzle     - its laser comes on; bend the beam through an aperture pair into strut B
//   3 Attack     - its orb cannon opens; send an orb through apertures into strut C's catcher
//   4 Final      - the core drops and opens its intake; fetch the power cell from the east ledge
//                  and seat it in the intake socket
// Each overload stuns it (no attacks), advances the phase, and moves the checkpoint up.
// Attacks: a telegraphed charge (eye flares, arms rise, rising whine), then a homing-ish bolt.
import * as THREE from 'three';
import { makeCompanionModel, MOODS, setLids } from './companion.js';
import { Cube } from './props.js';
import { model } from './assets/models.js';
import { sfx } from './audio.js';
import { Companion } from './companion.js';

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const PHASE_LINES = { 1: 'boss_p1', 2: 'boss_p2', 3: 'boss_p3', 4: 'boss_p4' };
const HIT_LINES = { 1: 'boss_p1_hit', 2: 'boss_p2_hit', 3: 'boss_p3_hit' };
// per phase: seconds between attacks, bolt speed, bolts per volley, volleys per attack, charge time
const ATTACK = {
  1: { every: 1.3, speed: 15, spread: 1, volleys: 3, charge: 0.7 },
  2: { every: 1.5, speed: 15, spread: 3, volleys: 2, charge: 0.65 },
  3: { every: 1.5, speed: 16, spread: 3, volleys: 2, charge: 0.6 },
  4: { every: 1.5, speed: 16, spread: 5, volleys: 1, charge: 0.55 },
};
const BOLT_DAMAGE = 45;
// ceiling barrage: seconds between barrages per phase (0 = none), markers, warning time, damage
const RAIN = { every: { 1: 0, 2: 10, 3: 8, 4: 7 }, marks: { 2: 4, 3: 6, 4: 8 }, warn: 1.1, radius: 1.9, damage: 40 };
// gantry: rails at x = +-RAIL_X under the ceiling; reach limits for the core
const RAIL_X = 13.5, RAIL_Y = 19.5, REACH = { x: [-12, 12], z: [-40, -6], y: [2.6, 16] };
// crane speed (m/s) per phase; how often it jams your apertures (s, 0 = never)
const CRANE_SPEED = { 1: 7.5, 2: 5, 3: 6, 4: 7.2 };
const JAM_EVERY = { 1: 0, 2: 9, 3: 13, 4: 8 };

export class BossCore {
  // o: { home: [x,y,z], struts: { A: [x,y,z], ... }, cell: [x,y,z], socket: 'signal', checkpoints: {1..4: {pos,yaw}} }
  constructor(game, world, o) {
    this.game = game; this.world = world; this.o = o;
    this.parts = makeCompanionModel();
    this.root = this.parts.root; this.root.scale.setScalar(3.2);
    this.home = new THREE.Vector3(...o.home);
    this.pos = this.home.clone(); this.vel = new THREE.Vector3();
    this.root.position.copy(this.pos);
    world.scene.add(this.root);
    this.phase = 0; this.state = 'dormant'; this.health = 4; this.t = 0;
    this.stun = 0; this.attackT = 3; this.charge = 0; this.bolts = []; this.hits = 0; this.shots = 0;
    this.mood = 'hostile'; this.cur = { arms: 1.2, blades: 1, bright: 1.6, open: 0.6 };
    this.light = world.pointLight(0x7dff6a, 10, 26, this.pos);
    this.buildGantry(world);
    this.slam = { t: 0, under: 0, cool: 4, active: false, count: 0 };
    this.jam = { t: JAM_EVERY[2] || 12, charge: 0, count: 0 };
    this.rain = { t: 6, active: false, count: 0, marks: [] };
    const markGeo = new THREE.RingGeometry(RAIN.radius * 0.8, RAIN.radius, 28), markMat = new THREE.MeshBasicMaterial({ color: 0xff4030, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false });
    this.markMeshes = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(markGeo, markMat); m.rotation.x = -Math.PI / 2; m.visible = false; world.scene.add(m); return m; });
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40), new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
    this.ring.rotation.x = -Math.PI / 2; this.ring.visible = false; world.scene.add(this.ring);
    // cables from each strut up to the gantry rails: they go dark when the strut is overloaded
    this.cables = {};
    for (const [k, p] of Object.entries(o.struts)) {
      const m = model('relayPylon'); m.position.set(p[0], p[1], p[2]); world.scene.add(m);
      const mat = new THREE.MeshBasicMaterial({ color: 0x4dff6a });
      const a = new THREE.Vector3(p[0], p[1] + 3.2, p[2]);
      const end = new THREE.Vector3(Math.abs(p[0]) < 1 ? 0 : Math.sign(p[0]) * RAIL_X, RAIL_Y - 0.3, THREE.MathUtils.clamp(p[2], -41, -5));
      const curve = new THREE.QuadraticBezierCurve3(a, a.clone().lerp(end, 0.5).add(new THREE.Vector3(0, -1.5, 0)), end);
      const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.12, 5), mat);
      world.scene.add(cable);
      this.cables[k] = { mat, cable, done: false };
    }
    this.chargeOrb = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), new THREE.MeshBasicMaterial({ color: 0xb4ff3a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.chargeOrb.visible = false; world.scene.add(this.chargeOrb);
    this.boltGeo = new THREE.SphereGeometry(0.28, 10, 6);
    this.boltMat = new THREE.MeshBasicMaterial({ color: 0xb4ff3a });
    this.bar = makeBossBar();
    this.dim = 1;
    game.boss = this;
  }

  // ceiling gantry: two roof rails, a bridge beam riding them (z), a trolley on the bridge (x) and a
  // telescoping arm down to the core (y)
  buildGantry(world) {
    const metal = new THREE.MeshLambertMaterial({ color: 0x3b4146 }), steel = new THREE.MeshLambertMaterial({ color: 0x7a8288 });
    const hazard = new THREE.MeshLambertMaterial({ color: 0xd8a320 }), lamp = new THREE.MeshBasicMaterial({ color: 0x6dff6a });
    for (const m of [metal, steel, hazard, lamp]) m.userData.shared = false;
    const g = this.gantry = new THREE.Group();
    const add = (parent, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.userData.ownMaterial = true; parent.add(m); return m; };
    for (const sx of [-1, 1]) {          // rails: I-beam profile, with hangers to the ceiling
      add(g, new THREE.BoxGeometry(0.7, 0.12, 40), steel, sx * RAIL_X, RAIL_Y - 0.3, -23);
      add(g, new THREE.BoxGeometry(0.14, 0.5, 40), metal, sx * RAIL_X, RAIL_Y, -23);
      add(g, new THREE.BoxGeometry(0.7, 0.12, 40), steel, sx * RAIL_X, RAIL_Y + 0.3, -23);
      for (let z = -41; z <= -5; z += 6) add(g, new THREE.BoxGeometry(0.2, 0.5, 0.2), metal, sx * RAIL_X, RAIL_Y + 0.55, z);
    }
    const bridge = this.bridge = new THREE.Group(); g.add(bridge);
    add(bridge, new THREE.BoxGeometry(RAIL_X * 2 + 0.6, 0.55, 0.9), metal, 0, RAIL_Y - 0.75, 0);
    add(bridge, new THREE.BoxGeometry(RAIL_X * 2 + 0.6, 0.08, 0.92), hazard, 0, RAIL_Y - 1.05, 0);
    for (const sx of [-1, 1]) add(bridge, new THREE.BoxGeometry(1, 0.6, 1.6), steel, sx * RAIL_X, RAIL_Y - 0.6, 0);   // end trucks
    const trolley = this.trolley = new THREE.Group(); bridge.add(trolley);
    add(trolley, new THREE.BoxGeometry(1.8, 0.9, 1.6), steel, 0, RAIL_Y - 1.5, 0);
    add(trolley, new THREE.BoxGeometry(1.84, 0.12, 1.64), hazard, 0, RAIL_Y - 1.9, 0);
    this.trolleyLamp = add(trolley, new THREE.BoxGeometry(0.5, 0.12, 0.05), lamp, 0, RAIL_Y - 1.4, 0.82);
    // telescoping arm: an outer sleeve fixed under the trolley, an inner shaft scaled to the reach
    add(trolley, new THREE.CylinderGeometry(0.4, 0.4, 1.4, 10), metal, 0, RAIL_Y - 2.6, 0);
    const shaftGeo = new THREE.CylinderGeometry(0.24, 0.24, 1, 8); shaftGeo.translate(0, -0.5, 0);
    this.shaft = add(trolley, shaftGeo, steel, 0, RAIL_Y - 3.2, 0);
    this.clamp = add(trolley, new THREE.TorusGeometry(0.5, 0.12, 6, 16), metal, 0, 0, 0); this.clamp.rotation.x = Math.PI / 2;
    world.scene.add(g);
    this.vel = new THREE.Vector3();
  }
  // move the crane towards a target with a top speed (it can be outrun, but not by much)
  crane(target, dt, speed) {
    const t = _w.set(THREE.MathUtils.clamp(target.x, ...REACH.x), THREE.MathUtils.clamp(target.y, ...REACH.y), THREE.MathUtils.clamp(target.z, ...REACH.z));
    for (const ax of ['x', 'y', 'z']) {
      const max = ax === 'y' ? speed * 1.6 : speed;
      const want = THREE.MathUtils.clamp((t[ax] - this.pos[ax]) * 2.2, -max, max);
      this.vel[ax] += (want - this.vel[ax]) * Math.min(1, dt * 4);
      this.pos[ax] += this.vel[ax] * dt;
    }
  }

  setMood(m) { this.mood = m; const d = MOODS[m], s = this.parts.eye.state; s.iris = d.iris; s.pupil = d.pupil.slice(); s.glitch = d.glitch || 0; }

  // the player walked into the arena
  begin() {
    if (this.state !== 'dormant') return;
    this.state = 'fight'; this.phase = 1; this.attackT = 4;
    this.game.regenScale = 0.25;          // health comes back much slower in the arena
    this.bar.classList.add('on'); this.updateBar();
    this.game.setCheckpoint(this.o.checkpoints[1]);
    this.game.dialogue.play('boss_intro', () => this.game.dialogue.play(PHASE_LINES[1]));
  }

  strutDone(k) {
    const c = this.cables[k];
    if (!c || c.done) return false;
    c.done = true; c.mat.color.set(0x331010);
    this.game.effects?.burst(c.cable.geometry.parameters.path.getPoint(0), new THREE.Vector3(0, 1, 0), 0xff4a3a, 24);
    return true;
  }

  // overload: stun, advance the phase
  overload(k) {
    if (!this.strutDone(k)) return;
    this.health--; this.hits++;
    sfx.bossHit();
    this.bolts.forEach(b => this.world.scene.remove(b.mesh)); this.bolts = [];
    this.charge = 0; this.chargeOrb.visible = false; this.volleysLeft = 0;
    this.slam.active = false; this.ring.visible = false; this.jam.charge = 0; this.clearRain();
    this.stun = 3.0; this.setMood('stunned');
    const line = HIT_LINES[this.phase];
    this.phase++;
    this.updateBar();
    this.game.setCheckpoint(this.o.checkpoints[this.phase]);
    this.game.dialogue.clear();
    this.game.dialogue.play(line, () => this.game.dialogue.play(PHASE_LINES[this.phase]));
    // the previous phase's hardware (laser, orb cannon) shuts down; the next one powers up
    this.world.signals.set('phase' + (this.phase - 1), false);
    this.world.signals.set('phase' + this.phase, true);
    this.jam.t = JAM_EVERY[this.phase] || 99;
    if (this.phase === 4) this.spawnCell();
  }

  spawnCell() {
    const c = new Cube(this.game, this.world, this.o.cell, { type: 'cell' });
    this.game.cubes.push(c);
    this.game.toast('CORE INTAKE OPEN · DELIVER THE POWER CELL');
  }

  defeat() {
    if (this.state !== 'fight') return;
    this.state = 'defeated'; this.health = 0; this.updateBar();
    this.game.regenScale = 1; this.slam.active = false; this.ring.visible = false; this.clearRain();
    this.bolts.forEach(b => this.world.scene.remove(b.mesh)); this.bolts = [];
    this.chargeOrb.visible = false;
    this.setMood('dying'); sfx.bossHit(); sfx.powerDown();
    this.game.dialogue.clear();
    this.defeatT = 0;
    this.game.dialogue.play('boss_defeat', () => { this.dialogueDone = true; });
  }

  // Emergency power: KESTREL comes back on and hunts you; WREN blows a hole in the arena wall and
  // shows you the way out. The tunnel is too narrow for the core and its rails stop at the wall.
  reboot() {
    this.rebootStarted = true; this.state = 'rebooted'; this.dim = 1; this.health = 1;
    this.setMood('furious'); sfx.bossCharge(); this.attackT = 2.5; this.slam.cool = 3;
    this.bar.classList.add('reboot'); this.updateBar();
    this.game.dialogue.clear();
    this.game.dialogue.play('boss_reboot', () => this.game.dialogue.play('wren_breach'));
    this.game.toast('EMERGENCY POWER · GET OUT');
    // the breach: the plug in the east wall blows out and WREN flies in through it
    const B = this.o.breach;
    this.world.signals.set('breach', true);
    this.game.effects?.burst(new THREE.Vector3(B.x, 1.4, B.z), new THREE.Vector3(-1, 0, 0), 0xffb070, 40);
    sfx.orbExplode();
    this.wren = new Companion(this.game, this.world, [B.x + 2, 1.6, B.z], { name: 'wren', hang: false, follow: false, side: -1, mood: 'surprised', style: { eye: 'yellow', tint: 0xdfe4ea } });
    this.wren.anchor.set(B.x - 1.5, 1.8, B.z);
    this.game.wren = this.wren;
    this.game.setCheckpoint(this.o.checkpoints[4]);
  }
  // WREN waits at the hole until you are close, then leads you down the tunnel
  updateWren() {
    const w = this.wren, p = this.game.player.pos, B = this.o.breach;
    if (!w) return;
    if (Math.hypot(p.x - B.x, p.z - B.z) < 7) { w.follow = false; w.anchor.set(Math.max(B.x + 2, p.x + 3), 1.7, B.z); }
  }
  escape() {
    if (this.state !== 'rebooted') return;
    this.state = 'escaped';
    this.charge = 0; this.chargeOrb.visible = false; this.volleysLeft = 0; this.slam.active = false; this.ring.visible = false; this.clearRain();
    this.bolts.forEach(b => this.world.scene.remove(b.mesh)); this.bolts = [];
    this.game.regenScale = 1; this.bar.classList.remove('on');
    this.game.dialogue.clear();
    this.game.dialogue.play('boss_left_behind', () => { this.endingStarted = true; this.game.startEnding(); });
  }

  updateBar() {
    const pips = this.bar.querySelectorAll('i');
    pips.forEach((p, i) => p.classList.toggle('on', i < this.health));
    this.bar.querySelector('.phase').textContent = this.state === 'defeated' ? 'OFFLINE' : this.state === 'rebooted' ? 'EMERGENCY POWER · ESCAPE' : `PHASE ${this.phase} · ${['', 'CHASE', 'PUZZLE', 'ATTACK', 'FINAL CONFRONTATION'][this.phase] || ''}`;
  }

  tick(dt) {
    this.t += dt;
    const sig = (n) => this.world.signal(n);
    if (this.state === 'fight') {
      // strut checks (each only counts in its own phase)
      if (this.phase === 1 && sig('strutA')) this.overload('A');
      else if (this.phase === 2 && sig('strutB')) this.overload('B');
      else if (this.phase === 3 && sig('strutC')) this.overload('C');
      else if (this.phase === 4 && sig(this.o.socket)) { this.strutDone('D'); this.defeat(); }
    }
    // motion along the gantry
    const p = this.game.player.pos;
    let target = _v.copy(this.home);
    if (this.state === 'defeated') target.set(this.pos.x, 4, this.pos.z);
    else if (this.state === 'escaped') target.set(12, 3 + Math.sin(this.t * 6) * 0.6, THREE.MathUtils.clamp(this.o.breach.z, -40, -6));   // strains at the end of its rails
    else if (this.slam.active) target.set(this.slam.x, this.slam.t > 0.9 ? 2.6 : 8, this.slam.z);
    else if (this.state === 'rebooted') target.set(p.x, 5.5, p.z + 1.5);
    else if (this.state === 'fight' && this.stun <= 0) {
      // phase 1 and 4: ride the rails to stay over you; 2 and 3: patrol the arena centre, shadowing you
      if (this.phase === 1) target.set(p.x, 10, p.z + 2.5);
      else if (this.phase === 4) target.set(p.x, 6.5, p.z + 2.5);
      else target.set(p.x * 0.45, 11 + Math.sin(this.t * 0.7) * 2, -24 + (p.z + 24) * 0.45);
    }
    // enrage: every destroyed strut makes the crane 12 % faster
    const speed = this.state === 'defeated' ? 2 : this.state === 'rebooted' || this.state === 'escaped' ? 9.5 : (CRANE_SPEED[this.phase] || 5) * (1 + 0.12 * this.hits) * (this.stun > 0 ? 0.2 : 1);
    this.crane(target, dt, speed);
    if (this.state === 'defeated') {
      // it goes dark... then emergency power brings it back for one last try
      this.defeatT += dt;
      this.dim = Math.max(0.1, 1 - this.defeatT / 4);
      if (this.dialogueDone && this.defeatT > 4.5 && !this.rebootStarted) this.reboot();
      return;
    }
    if (this.state === 'escaped') { this.updateBolts(dt); return; }
    if (this.state === 'rebooted') this.updateWren();
    if (this.stun > 0) {
      this.stun -= dt;
      if (this.stun <= 0) { this.setMood(this.phase === 4 ? 'furious' : 'hostile'); this.attackT = 2.5; }
      return;
    }
    if (this.state !== 'fight' && this.state !== 'rebooted') return;
    // attacks only while the game is being played (not in menus, cutscenes or scripted tests)
    const live = this.game.state === 'playing' && !this.passive;
    const A = ATTACK[this.phase];
    if (live && !this.slam.active) {
      this.attackT -= dt;
      if (this.attackT <= 0 && this.charge <= 0) { this.charge = 0.001; sfx.bossCharge(); this.setMood('furious'); }
    }
    if (this.charge > 0) {
      this.charge += dt;
      if (this.charge >= A.charge) {
        this.fire(A); this.volleysLeft = A.volleys - 1; this.volleyT = 0.28;
        this.charge = 0; this.attackT = A.every; this.setMood(this.phase === 4 ? 'furious' : 'hostile');
        if (Math.random() < 0.35) this.game.dialogue.bark('boss_taunt', 9);
      }
    }
    if (this.volleysLeft > 0 && (this.volleyT -= dt) <= 0) { this.fire(A); this.volleysLeft--; this.volleyT = 0.28; }
    if (live) { this.updateSlam(dt); this.updateJam(dt); this.updateRain(dt); }
    this.updateBolts(dt);
  }

  fire(A = ATTACK[this.phase]) {
    const pl = this.game.player;
    const from = this.eyePoint(new THREE.Vector3());
    // lead the target so standing still is a bad idea; side bolts of a spread cut off the dodge
    // predictive lead: where you will be when the bolt arrives (70-100 %), so running in a straight
    // line gets you hit and changing direction is what dodges
    const flight = pl.pos.distanceTo(from) / A.speed;
    const aim = pl.pos.clone().addScaledVector(pl.vel, flight * (0.7 + Math.random() * 0.3)); aim.y += 0.3;
    const dir = aim.sub(from).normalize();
    for (let i = 0; i < A.spread; i++) {
      const off = A.spread === 1 ? 0 : (i - (A.spread - 1) / 2) * 0.16;
      const v = dir.clone().applyAxisAngle(UP, off).multiplyScalar(A.speed);
      const mesh = new THREE.Mesh(this.boltGeo, this.boltMat); mesh.position.copy(from);
      this.world.scene.add(mesh);
      this.bolts.push({ mesh, v, life: 6 });
      this.shots++;
    }
    sfx.bossFire();
  }

  // Slam: linger under the core and it drops on you. Red ring telegraph, then a shockwave.
  updateSlam(dt) {
    const S = this.slam, p = this.game.player.pos;
    S.cool -= dt;
    if (!S.active) {
      const under = Math.hypot(p.x - this.pos.x, p.z - this.pos.z) < 3.5;
      S.under = under ? S.under + dt : Math.max(0, S.under - dt * 2);
      if (S.under > 0.7 && S.cool <= 0 && this.charge <= 0) {
        S.active = true; S.t = 0; S.x = p.x; S.z = p.z; S.hit = false; this.ring.visible = true;
        this.ring.position.set(p.x, 0.05, p.z); sfx.bossCharge(); this.setMood('furious');
      }
      return;
    }
    S.t += dt;
    const r = Math.min(1, S.t / 0.9) * 4.5;
    this.ring.scale.setScalar(Math.max(0.1, r)); this.ring.material.opacity = 0.4 + 0.5 * Math.abs(Math.sin(S.t * 14));
    if (S.t > 1.05 && !S.hit) {
      S.hit = true; S.count++;
      sfx.bossHit(); this.game.effects?.burst(this.ring.position, UP, 0xff5a3a, 30);
      const d = Math.hypot(p.x - S.x, p.z - S.z);
      if (d < 4.5 && p.y < 2.2) {
        this.game.damagePlayer(45, 'slam');
        const pl = this.game.player, k = _v.set(p.x - S.x, 0, p.z - S.z).normalize();
        pl.vel.x += k.x * 9; pl.vel.z += k.z * 9; pl.vel.y = Math.max(pl.vel.y, 6);
      }
    }
    if (S.t > 1.7) { S.active = false; S.cool = this.phase === 4 ? 6.5 : 5; S.under = 0; this.ring.visible = false; this.setMood(this.phase === 4 ? 'furious' : 'hostile'); }
  }

  // Ceiling barrage: red marks around you (one where you stand), then bolts fall from the gantry.
  updateRain(dt) {
    const every = RAIN.every[this.phase], Rn = this.rain;
    if (!every) return;
    if (!Rn.active) {
      if ((Rn.t -= dt) > 0 || this.slam.active) return;
      const p = this.game.player.pos, n = RAIN.marks[this.phase];
      Rn.active = true; Rn.w = 0; Rn.marks = [];
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, r = i === 0 ? 0 : 2 + Math.random() * 4.5;
        const x = THREE.MathUtils.clamp(p.x + Math.cos(a) * r, -19, 19), z = THREE.MathUtils.clamp(p.z + Math.sin(a) * r, -43, -1);
        const y = this.floorAt(x, z, p.y);
        Rn.marks.push(new THREE.Vector3(x, y, z));
        const m = this.markMeshes[i]; m.position.set(x, y + 0.06, z); m.visible = true;
      }
      sfx.bossCharge();
      return;
    }
    Rn.w += dt;
    const pulse = 0.5 + 0.5 * Math.abs(Math.sin(Rn.w * 16));
    this.markMeshes.forEach(m => m.visible && m.scale.setScalar(0.6 + 0.4 * Math.min(1, Rn.w / RAIN.warn) + 0.05 * pulse));
    if (Rn.w >= RAIN.warn) {
      const p = this.game.player.pos;
      let hit = false;
      for (const m of Rn.marks) {
        this.game.effects?.burst(m, UP, 0xb4ff3a, 12);
        if (!hit && Math.hypot(p.x - m.x, p.z - m.z) < RAIN.radius && Math.abs(p.y - 0.87 - m.y) < 1.6) hit = true;
      }
      if (hit) this.game.damagePlayer(RAIN.damage, 'rain');
      sfx.bossFire(); Rn.count++;
      this.clearRain(); Rn.t = every;
    }
  }
  clearRain() { this.rain.active = false; this.markMeshes?.forEach(m => (m.visible = false)); }
  // floor height under a point (ledges count), for barrage marks
  floorAt(x, z, fallback) {
    const R = this.game.R, hit = this.world.physics.castRay(new R.Ray({ x, y: 18, z }, { x: 0, y: -1, z: 0 }), 30, true, R.QueryFilterFlags.EXCLUDE_DYNAMIC | R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, this.game.player.collider);
    return hit ? 18 - hit.timeOfImpact : Math.max(0, fallback - 0.87);
  }

  // Aperture jam: every few seconds (phases 2-4) it flares and shuts one of your apertures.
  updateJam(dt) {
    const J = this.jam, every = JAM_EVERY[this.phase];
    if (!every) return;
    const placed = this.game.portals.portals.map((pt, i) => (pt.placed ? i : -1)).filter(i => i >= 0);
    if (J.charge > 0) {
      J.charge += dt;
      if (J.charge > 1.2) {
        J.charge = 0; J.t = every;
        if (placed.length) {
          const i = placed[Math.floor(Math.random() * placed.length)];
          this.game.portals.close(i); sfx.fizzle(); J.count++;
          this.game.dialogue.bark('boss_jam', 6);
        }
      }
      return;
    }
    if ((J.t -= dt) <= 0 && placed.length) {
      J.charge = 0.001; sfx.denied(); this.game.toast('KESTREL IS JAMMING YOUR APERTURES');
    }
  }
  // front of the eye, from the simulated position (not the last rendered matrix)
  eyePoint(out) { const c = this.game.camera.position; return out.copy(c).sub(this.pos).normalize().multiplyScalar(0.5 * this.root.scale.x).add(this.pos); }

  updateBolts(dt) {
    const R = this.game.R, pl = this.game.player;
    this.bolts = this.bolts.filter(b => {
      b.life -= dt;
      const step = b.v.length() * dt, dir = _v.copy(b.v).normalize();
      const hit = this.world.physics.castRay(new R.Ray(b.mesh.position, dir), step, true, R.QueryFilterFlags.EXCLUDE_DYNAMIC | R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, pl.collider);
      b.mesh.position.addScaledVector(b.v, dt);
      if (b.mesh.position.distanceTo(pl.pos) < 0.8) {
        this.game.damagePlayer(BOLT_DAMAGE, 'bolt'); this.game.effects?.burst(b.mesh.position, null, 0xb4ff3a, 10);
        this.world.scene.remove(b.mesh); return false;
      }
      if (hit || b.life <= 0) {
        this.game.effects?.burst(b.mesh.position, null, 0xb4ff3a, 8);
        this.world.scene.remove(b.mesh); return false;
      }
      return true;
    });
  }

  // per-frame visuals
  update(dt, camPos) {
    const P = this.parts, d = MOODS[this.mood];
    const k = 1 - Math.exp(-dt * 6), c = this.cur;
    c.arms += (d.arms + (this.charge > 0 ? 0.5 : 0) - c.arms) * k;
    c.blades += ((this.state === 'defeated' ? 0 : 1 + this.hits * 0.25) - c.blades) * k;
    c.bright += ((this.state === 'defeated' ? this.dim * 0.6 : d.bright + this.charge) - c.bright) * k;
    c.open += (d.open - c.open) * k;
    this.root.position.copy(this.pos);
    if (this.stun > 0) this.root.position.y += Math.sin(this.t * 9) * 0.15;
    // gantry: bridge rides the rails in z, trolley rides the bridge in x, the arm reaches down to the core
    this.bridge.position.z = this.pos.z;
    this.trolley.position.x = this.pos.x;
    const top = RAIL_Y - 3.2, bottom = this.root.position.y + 0.55 * this.root.scale.x;
    this.shaft.scale.y = Math.max(0.05, top - bottom);
    this.clamp.position.y = bottom;
    const warn = this.charge > 0 || this.slam.active || this.jam.charge > 0 || this.rain.active;
    this.trolleyLamp.material.color.set(this.state === 'defeated' ? 0x202020 : warn && Math.sin(this.t * 30) > 0 ? 0xff3a2a : 0x6dff6a);
    if (this.jam.charge > 0) this.parts.eye.state.glitch = 0.5;
    // face the player; a defeated core slumps
    _v.copy(camPos).sub(this.pos);
    const yaw = Math.atan2(_v.x, _v.z), pitch = -Math.atan2(_v.y, Math.hypot(_v.x, _v.z));
    P.body.rotation.set(this.state === 'defeated' ? 0.7 * (1 - this.dim) + pitch * this.dim * 0.5 : pitch * 0.5 + (this.stun > 0 ? Math.sin(this.t * 7) * 0.3 : 0), yaw, this.stun > 0 ? Math.cos(this.t * 5) * 0.35 : Math.sin(this.t * 0.9) * 0.1);
    const s = P.eye.state;
    s.open = Math.max(0.05, c.open * (this.state === 'defeated' ? Math.max(0.15, this.dim) : 1)); s.bright = c.bright;
    s.lx = 0; s.ly = 0;
    // eyelids from the mood; a defeated core's lids droop shut as its power fades
    const dm = MOODS[this.mood] || MOODS.hostile, lo = this.state === 'defeated' ? Math.max(0.1, this.dim) : 1, meet = -0.08;
    setLids(P, meet + ((dm.lt ?? 0.6) - meet) * lo, (dm.st ?? 0) * lo, meet + ((dm.lb ?? -0.8) - meet) * lo, (dm.sb ?? 0) * lo);
    s.open = 1;
    for (const a of P.arms) {
      a.hinge.rotation.z = a.side * (c.arms * 0.7 + Math.sin(this.t * 3 + a.side) * 0.15);
      a.blade.scale.setScalar(0.01 + c.blades); a.fin.rotation.y = c.blades * a.side * 0.5;
    }
    P.glow.color.setRGB(0.35 * c.bright, Math.min(1, c.bright * 0.8), 0.3 * c.bright);
    P.jet.visible = this.state !== 'defeated' || this.dim > 0.3;
    if (this.light) { this.light.position.copy(this.root.position); this.light.intensity = 4 + c.bright * 5; }
    // charge-up ball in front of the eye
    this.chargeOrb.visible = this.charge > 0;
    if (this.charge > 0) { this.eyePoint(this.chargeOrb.position); this.chargeOrb.scale.setScalar(0.3 + this.charge * 1.4); }
    // facility power follows the core when it dies
    if (this.state === 'defeated') for (const l of this.world.scene.children) if (l.isLight && l !== this.light) { l.userData.base ??= l.intensity; l.intensity = l.userData.base * (0.25 + 0.75 * this.dim); }
    if (this.state === 'rebooted' || this.state === 'escaped') for (const l of this.world.scene.children) if (l.isLight && l !== this.light) { l.userData.base ??= l.intensity; l.intensity = l.userData.base * (Math.random() < 0.08 ? 0.15 : 0.45); }
    P.eye.update(dt);
  }
  dispose() { this.bar.remove(); this.game.regenScale = 1; }
}

function makeBossBar() {
  document.querySelector('#bossbar')?.remove();
  const el = document.createElement('div'); el.id = 'bossbar';
  el.innerHTML = '<div class="name">KESTREL</div><div class="pips"><i></i><i></i><i></i><i></i></div><div class="phase"></div>';
  (document.querySelector('#hud') || document.body).appendChild(el);
  return el;
}
