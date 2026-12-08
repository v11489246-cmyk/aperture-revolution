// Final boss: KESTREL, plugged into the Annex. The same companion model, scaled up and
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
import { makeCompanionModel, MOODS } from './companion.js';
import { Cube } from './props.js';
import { model } from './assets/models.js';
import { sfx } from './audio.js';

const _v = new THREE.Vector3(), _w = new THREE.Vector3();
const PHASE_LINES = { 1: 'boss_p1', 2: 'boss_p2', 3: 'boss_p3', 4: 'boss_p4' };
const HIT_LINES = { 1: 'boss_p1_hit', 2: 'boss_p2_hit', 3: 'boss_p3_hit' };
// seconds between attacks and bolt speed per phase
const ATTACK = { 1: [2.2, 10], 2: [2.6, 10], 3: [2.0, 12], 4: [1.4, 13] };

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
    // cables from each strut to the core: they go dark when the strut is overloaded
    this.cables = {};
    for (const [k, p] of Object.entries(o.struts)) {
      const m = model('relayPylon'); m.position.set(p[0], p[1], p[2]); world.scene.add(m);
      const mat = new THREE.MeshBasicMaterial({ color: 0x4dff6a });
      const a = new THREE.Vector3(p[0], p[1] + 3.2, p[2]);
      const curve = new THREE.QuadraticBezierCurve3(a, a.clone().lerp(this.home, 0.5).add(new THREE.Vector3(0, 5, 0)), this.home.clone());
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

  setMood(m) { this.mood = m; const d = MOODS[m], s = this.parts.eye.state; s.iris = d.iris; s.pupil = d.pupil.slice(); s.glitch = d.glitch || 0; }

  // the player walked into the arena
  begin() {
    if (this.state !== 'dormant') return;
    this.state = 'fight'; this.phase = 1; this.attackT = 4;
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
    this.charge = 0; this.chargeOrb.visible = false;
    this.stun = 3.5; this.setMood('stunned');
    const line = HIT_LINES[this.phase];
    this.phase++;
    this.updateBar();
    this.game.setCheckpoint(this.o.checkpoints[this.phase]);
    this.game.dialogue.clear();
    this.game.dialogue.play(line, () => this.game.dialogue.play(PHASE_LINES[this.phase]));
    // the previous phase's hardware (laser, orb cannon) shuts down; the next one powers up
    this.world.signals.set('phase' + (this.phase - 1), false);
    this.world.signals.set('phase' + this.phase, true);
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
    this.bolts.forEach(b => this.world.scene.remove(b.mesh)); this.bolts = [];
    this.chargeOrb.visible = false;
    this.setMood('dying'); sfx.bossHit(); sfx.powerDown();
    this.game.dialogue.clear();
    this.defeatT = 0;
    this.game.dialogue.play('boss_defeat', () => { this.dialogueDone = true; });
  }

  updateBar() {
    const pips = this.bar.querySelectorAll('i');
    pips.forEach((p, i) => p.classList.toggle('on', i < this.health));
    this.bar.querySelector('.phase').textContent = this.state === 'defeated' ? 'OFFLINE' : `PHASE ${this.phase} · ${['', 'CHASE', 'PUZZLE', 'ATTACK', 'FINAL CONFRONTATION'][this.phase] || ''}`;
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
    // motion
    let target = this.home;
    if (this.state === 'fight' && this.phase === 1 && this.stun <= 0) {
      const p = this.game.player.pos;   // chase: drift above the player, staying inside the arena
      target = _w.set(THREE.MathUtils.clamp(p.x, -12, 12), this.home.y, THREE.MathUtils.clamp(p.z, -36, -10));
    } else if (this.phase === 4 || this.state === 'defeated') target = _w.set(this.home.x, 3.6, this.home.z);
    const acc = _v.copy(target).sub(this.pos).multiplyScalar(this.phase === 1 ? 1.2 : 2).addScaledVector(this.vel, -1.8);
    this.vel.addScaledVector(acc, dt); this.pos.addScaledVector(this.vel, dt);
    if (this.state === 'defeated') {
      this.defeatT += dt;
      this.dim = Math.max(0, 1 - this.defeatT / 7);
      if (this.dialogueDone && this.defeatT > 7 && !this.endingStarted) { this.endingStarted = true; this.game.startEnding(); }
      return;
    }
    if (this.stun > 0) {
      this.stun -= dt;
      if (this.stun <= 0) { this.setMood(this.phase === 4 ? 'furious' : 'hostile'); this.attackT = 2.5; }
      return;
    }
    if (this.state !== 'fight') return;
    // attacks only while the game is being played (not in menus, cutscenes or scripted tests)
    const live = this.game.state === 'playing' && !this.passive;
    if (live) {
      this.attackT -= dt;
      if (this.attackT <= 0 && this.charge <= 0) { this.charge = 0.001; sfx.bossCharge(); this.setMood('furious'); }
    }
    if (this.charge > 0) {
      this.charge += dt;
      if (this.charge >= 0.8) { this.fire(); this.charge = 0; this.attackT = ATTACK[this.phase][0]; this.setMood(this.phase === 4 ? 'furious' : 'hostile'); if (Math.random() < 0.35) this.game.dialogue.bark('boss_taunt', 9); }
    }
    this.updateBolts(dt);
  }

  fire() {
    const pl = this.game.player;
    const from = this.eyePoint(new THREE.Vector3());
    // lead the target a little so standing still is a bad idea, running sideways is a good one
    const aim = pl.pos.clone().addScaledVector(pl.vel, 0.35); aim.y += 0.3;
    const speed = ATTACK[this.phase][1];
    const v = aim.sub(from).normalize().multiplyScalar(speed);
    const mesh = new THREE.Mesh(this.boltGeo, this.boltMat); mesh.position.copy(from);
    this.world.scene.add(mesh);
    this.bolts.push({ mesh, v, life: 6 });
    this.shots++;
    sfx.bossFire();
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
        this.game.damagePlayer(34, 'bolt'); this.game.effects?.burst(b.mesh.position, null, 0xb4ff3a, 10);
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
    // face the player; a defeated core slumps
    _v.copy(camPos).sub(this.pos);
    const yaw = Math.atan2(_v.x, _v.z), pitch = -Math.atan2(_v.y, Math.hypot(_v.x, _v.z));
    P.body.rotation.set(this.state === 'defeated' ? 0.7 * (1 - this.dim) + pitch * this.dim * 0.5 : pitch * 0.5 + (this.stun > 0 ? Math.sin(this.t * 7) * 0.3 : 0), yaw, this.stun > 0 ? Math.cos(this.t * 5) * 0.35 : Math.sin(this.t * 0.9) * 0.1);
    const s = P.eye.state;
    s.open = Math.max(0.05, c.open * (this.state === 'defeated' ? Math.max(0.15, this.dim) : 1)); s.bright = c.bright;
    s.lx = 0; s.ly = 0;
    const lid = (1 - s.open) * 0.17; P.lidTop.position.y = 0.19 - lid; P.lidBot.position.y = -0.19 + lid;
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
    P.eye.update(dt);
  }
  dispose() { this.bar.remove(); }
}

function makeBossBar() {
  document.querySelector('#bossbar')?.remove();
  const el = document.createElement('div'); el.id = 'bossbar';
  el.innerHTML = '<div class="name">KESTREL</div><div class="pips"><i></i><i></i><i></i><i></i></div><div class="phase"></div>';
  (document.querySelector('#hud') || document.body).appendChild(el);
  return el;
}
