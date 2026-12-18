// AI creatures of The Base. The room host simulates them and streams their
// state to everyone else (10 Hz), so all players see the same monster.
//   GAUNT   - blind-ish sound hunter. Wanders, investigates noise and voices,
//             sees lamps, chases, searches the last known position.
//   STILL   - a plaster figure that only moves while NO player is looking at it.
//   DROWNER - lamprey-eel confined to flooded areas; anything in the water is prey.
import * as THREE from 'three';
import { buildGaunt, buildStill, buildDrowner, compactRig } from '../player/avatar.js';

const STATES = ['wander', 'investigate', 'chase', 'search', 'attack', 'feed', 'frozen', 'hunt', 'circle', 'lunge'];
const _v = new THREE.Vector3();

class Base {
  constructor(game, id, type) {
    this.game = game; this.id = id; this.type = type;
    this.pos = new THREE.Vector3(); this.yaw = 0; this.state = 'wander'; this.stateT = 0;
    this.target = null; this.path = []; this.netPos = null; this.netYaw = 0;
    this.lastKnown = null; this.t = Math.random() * 10;
  }
  setState(s) { if (s !== this.state) { this.state = s; this.stateT = 0; this.onState?.(s); } }
  moveToward(p, speed, dt, ground = true) {
    _v.subVectors(p, this.pos); if (ground) _v.y = 0;
    const d = _v.length(); if (d < 0.05) return d;
    const step = Math.min(d, speed * dt); _v.multiplyScalar(step / d);
    this.pos.add(_v);
    // keep out of walls
    const c = this.pos.clone().setY(this.pos.y + 0.6);
    this.game.physics.resolveSphere(c, 0.4, null, (col) => col.tag !== 'trigger' && col.tag !== 'water' && col.tag !== 'deposit');
    this.pos.x = c.x; this.pos.z = c.z;
    const want = Math.atan2(_v.x, _v.z);
    let dy = want - this.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    this.yaw += dy * Math.min(1, dt * 8);
    return d;
  }
  followPath(speed, dt) {
    if (!this.path.length) return true;
    const d = this.moveToward(this.path[0], speed, dt);
    if (d < 0.6) this.path.shift();
    return !this.path.length;
  }
  serialize() { return [this.id, r2(this.pos.x), r2(this.pos.y), r2(this.pos.z), r2(this.yaw), STATES.indexOf(this.state), this.extra || 0]; }
  apply(a) { this.netPos = new THREE.Vector3(a[1], a[2], a[3]); this.netYaw = a[4]; const s = STATES[a[5]] || 'wander'; if (s !== this.state) this.setState(s); this.extra = a[6]; }
  interp(dt) {
    if (!this.netPos) return;
    if (this.pos.distanceTo(this.netPos) > 6) this.pos.copy(this.netPos); else this.pos.lerp(this.netPos, Math.min(1, dt * 10));
    let dy = this.netYaw - this.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; this.yaw += dy * Math.min(1, dt * 10);
  }
  dispose() { this.game.scene.remove(this.model.root); this.loopSnd?.stop(); }
}
const r2 = (v) => Math.round(v * 100) / 100;

// ---------------------------------------------------------------- Gaunt
export class Gaunt extends Base {
  constructor(game, id, world, start) {
    super(game, id, 'gaunt');
    this.world = world; this.pos.copy(start);
    this.model = compactRig(buildGaunt()); game.scene.add(this.model.root);
    this.loopSnd = game.loop('breath', this.pos, 0.9, 0.8);
    this.walk = 0; this.heard = null; this.lostT = 0; this.cool = 0;
  }
  onState(s) {
    const head = this.pos.clone().setY(this.pos.y + 2.3);
    if (s === 'chase') { this.game.sfx('scream', head, 1.0, 0.9); this.game.scare(this.pos, 'gaunt'); }
    if (s === 'investigate') this.game.sfx('creak', head, 0.4, 0.6);
    if (s === 'search') this.game.sfx('breath', head, 0.8, 1.3);
  }
  hear(pos, loud) {
    if (this.state === 'chase' || this.state === 'attack' || this.state === 'feed') return;
    const d = pos.distanceTo(this.pos);
    if (d < loud * 26 && !(this.world.safeZone && this.world.safeZone(pos))) { this.heard = pos.clone(); this.path = this.world.path(this.pos, pos, this.world.aiZones.gaunt); this.path.push(pos.clone().setY(this.pos.y)); this.setState('investigate'); }
  }
  think(dt, actors) {
    this.stateT += dt; this.cool -= dt;
    const zone = this.world.aiZones.gaunt;
    // vision: lamps make you visible from far, dark players only up close
    let seen = null, sd = 1e9;
    const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const eye = this.pos.clone().setY(this.pos.y + 2.2);
    for (const a of actors) {
      if (!a.alive || this.world.safeZone?.(a.head)) continue;
      const to = a.head.clone().sub(eye); const d = to.length();
      const range = a.lamp ? 17 : 5.5;
      if (d > range) continue;
      if (to.normalize().dot(fwd) < (d < 3 ? -0.5 : 0.25)) continue;
      if (!this.game.physics.lineOfSight(eye, a.head)) continue;
      if (d < sd) { sd = d; seen = a; }
    }
    // voices carry
    for (const a of actors) if (a.alive && a.voice > 0.08) { const d = a.head.distanceTo(this.pos); if (d < a.voice * 30) this.hear(a.head, a.voice); }
    if (seen && this.state !== 'feed' && this.state !== 'attack') { this.target = seen.id; this.lastKnown = seen.head.clone(); this.lostT = 0; if (this.state !== 'chase') this.setState('chase'); }
    switch (this.state) {
      case 'wander':
        if (!this.path.length || this.stateT > 25) {
          const nodes = this.world.nav.nodes.filter(zone);
          const n = nodes[Math.floor(Math.random() * nodes.length)];
          this.path = this.world.path(this.pos, n.pos, zone); this.stateT = 0;
        }
        if (this.followPath(1.7, dt) && Math.random() < dt * 0.3) this.path = [];
        break;
      case 'investigate':
        if (this.followPath(3.4, dt)) this.setState('search');
        break;
      case 'chase': {
        const a = actors.find(x => x.id === this.target);
        if (!a || !a.alive || this.world.safeZone?.(a.head)) { this.setState('search'); break; }
        const vis = seen && seen.id === a.id;
        if (vis) { this.lastKnown = a.head.clone(); this.moveToward(a.head, 5.4, dt); }
        else {
          this.lostT += dt;
          if (!this.path.length || this.stateT % 1 < dt) this.path = [...this.world.path(this.pos, this.lastKnown, zone), this.lastKnown.clone()];
          this.followPath(5.0, dt);
          if (this.lostT > 4) { this.setState('search'); this.game.ai.escaped(a.id); break; }
        }
        // light disturbance
        for (const s of this.world.builder.dynLights) if (s.pos.distanceTo(this.pos) < 7) s.disturb = 0.5;
        const flat = Math.hypot(a.head.x - this.pos.x, a.head.z - this.pos.z);
        if (flat < 1.2 && Math.abs(a.head.y - this.pos.y - 1) < 1.8) { this.setState('attack'); this.game.ai.kill(a.id, this); }
        break;
      }
      case 'search':
        this.yaw += Math.sin(this.stateT * 2) * dt * 1.5;
        if (this.stateT > 6) { this.path = []; this.setState('wander'); }
        break;
      case 'attack': if (this.stateT > 0.6) this.setState('feed'); break;
      case 'feed': if (this.stateT > 4) { this.path = []; this.setState('wander'); } break;
    }
  }
  animate(dt) {
    this.t += dt;
    const M = this.model; M.root.position.copy(this.pos); M.root.rotation.y = this.yaw;
    const fast = this.state === 'chase' || this.state === 'investigate';
    const speed = this.state === 'chase' ? 5 : this.state === 'investigate' ? 3.4 : this.state === 'wander' ? 1.7 : 0;
    this.walk += dt * speed * 1.6;
    // chasing: drops to a lope on all fours
    const crouch = THREE.MathUtils.lerp(M.spine.rotation.x, this.state === 'chase' ? 1.0 : this.state === 'feed' ? 1.3 : 0.15, dt * 4);
    M.spine.rotation.x = crouch; M.pelvis.position.y = 1.25 - crouch * 0.35;
    M.legs.forEach((l, k) => { const ph = this.walk + k * Math.PI; l.hip.rotation.x = Math.sin(ph) * (speed ? 0.6 : 0); l.kn.rotation.x = Math.max(0, -Math.cos(ph)) * (speed ? 0.9 : 0); });
    M.arms.forEach((a, k) => { const ph = this.walk + k * Math.PI + (fast ? Math.PI : 0); a.sh.rotation.x = (this.state === 'chase' ? -1.2 : 0) + Math.sin(ph) * (fast ? 0.9 : 0.25) + (this.state === 'attack' ? -2 : 0); a.el.rotation.x = -0.3 - Math.max(0, Math.sin(ph)) * 0.5; });
    M.head.rotation.x = -crouch * 0.8 + Math.sin(this.t * 1.3) * 0.1; M.head.rotation.z = Math.sin(this.t * 0.7) * 0.25 + (this.state === 'search' ? Math.sin(this.t * 4) * 0.4 : 0);
    M.eye.material.color.setHex(this.state === 'chase' ? 0xff1a00 : this.state === 'investigate' ? 0xff7a10 : 0x601008);
    this.loopSnd.setPos(this.pos.clone().setY(this.pos.y + 2)); this.loopSnd.setRate(fast ? 1.6 : 0.8); this.loopSnd.setVol(fast ? 1.2 : 0.7);
    if (speed > 0) { this.stepT = (this.stepT || 0) - dt * speed; if (this.stepT <= 0) { this.stepT = 1.4; this.game.sfx('footstep_ape', this.pos, 0.6, 0.6); } }
  }
}

// ---------------------------------------------------------------- Still
export class Still extends Base {
  constructor(game, id, world, start) {
    super(game, id, 'still');
    this.world = world; this.pos.copy(start);
    this.model = compactRig(buildStill()); game.scene.add(this.model.root);
    this.moving = false; this.poseSeed = 1; this.applyPose(1);
    this.loopSnd = { setPos() { }, stop() { } };
  }
  applyPose(seed) {
    const r = (k) => Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453 % 1;
    const P = this.model.parts;
    P.armL.rotation.set(r(1) * 2.5, 0, -0.2 - Math.abs(r(2))); P.armR.rotation.set(r(3) * 2.5, 0, 0.2 + Math.abs(r(4)));
    P.legL.rotation.x = r(5) * 0.6; P.legR.rotation.x = -r(5) * 0.6;
    P.head.rotation.set(r(6) * 0.5, r(7) * 1.2, r(8) * 0.6);
    P.torso.rotation.z = r(9) * 0.2;
  }
  // is Still observed by any player? (in front, line of sight, and lit or close)
  observed(actors) {
    const c = this.pos.clone().setY(this.pos.y + 1.2);
    for (const a of actors) {
      if (!a.alive || !a.fwd) continue;
      const to = c.clone().sub(a.head); const d = to.length();
      if (d > 32) continue;
      if (!a.lamp && d > 4.5) continue;
      if (to.normalize().dot(a.fwd) < 0.62) continue;
      if (!this.game.physics.lineOfSight(a.head, c)) continue;
      return true;
    }
    return false;
  }
  think(dt, actors) {
    this.stateT += dt;
    const seen = this.observed(actors);
    const zone = this.world.aiZones.still;
    if (seen) { if (this.moving) { this.moving = false; this.game.sfx('creak', this.pos.clone().setY(1.4), 0.6, 0.8); } this.setState('frozen'); return; }
    if (!this.moving) { this.moving = true; this.poseSeed = Math.floor(Math.random() * 1000) + 1; this.extra = this.poseSeed; }
    // nearest live player within hunting range
    let tgt = null, td = 26;
    for (const a of actors) { if (!a.alive || this.world.safeZone?.(a.head)) continue; const d = a.head.distanceTo(this.pos); if (d < td && Math.abs(a.head.y - this.pos.y) < 6) { td = d; tgt = a; } }
    if (tgt) {
      this.setState('hunt');
      if (this.game.physics.lineOfSight(this.pos.clone().setY(this.pos.y + 1.2), tgt.head)) this.moveToward(tgt.head, 7.5, dt);
      else { if (!this.path.length || this.stateT > 1) { this.path = [...this.world.path(this.pos, tgt.head, zone), tgt.head.clone()]; this.stateT = 0; } this.followPath(7.5, dt); }
      const flat = Math.hypot(tgt.head.x - this.pos.x, tgt.head.z - this.pos.z);
      if (flat < 1.0) { this.game.ai.kill(tgt.id, this); this.pos.add(new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw)).multiplyScalar(-2)); }
    } else {
      this.setState('wander');
      if (!this.path.length) { const nodes = this.world.nav.nodes.filter(zone); this.path = this.world.path(this.pos, nodes[Math.floor(Math.random() * nodes.length)].pos, zone); }
      this.followPath(2.5, dt);
    }
  }
  apply(a) { super.apply(a); if (a[6] && a[6] !== this.poseSeed) { this.poseSeed = a[6]; this.applyPose(a[6]); } }
  animate() {
    // no animation by design: it never visibly moves - only its pose changes while unobserved
    this.model.root.position.copy(this.pos); this.model.root.rotation.y = this.yaw;
    if (this.state !== 'frozen' && this.lastPose !== this.poseSeed) { this.applyPose(this.poseSeed); this.lastPose = this.poseSeed; }
  }
}

// ---------------------------------------------------------------- Drowner
export class Drowner extends Base {
  constructor(game, id, area, waterY) {
    super(game, id, 'drowner');
    this.area = area; this.waterY = waterY;
    this.pos.set((area.x0 + area.x1) / 2, waterY - 1.4, (area.z0 + area.z1) / 2);
    this.model = compactRig(buildDrowner()); game.scene.add(this.model.root);
    this.trail = this.model.segs.map(() => this.pos.clone());
    this.loopSnd = game.loop('gurgle', this.pos, 0.5, 0.7);
    this.circleA = Math.random() * 6; this.lungeT = 0; this.lungeTarget = null; this.speedMul = 1;
  }
  inWater(p) { return p.x > this.area.x0 && p.x < this.area.x1 && p.z > this.area.z0 && p.z < this.area.z1; }
  // used by Don't Splash and by the host AI: lunge at a point
  lunge(p, victimId) {
    this.lungeTarget = p.clone(); this.lungeVictim = victimId; this.setState('lunge'); this.lungeT = 0;
    this.game.sfx('lunge', p, 1.0); this.game.sfx('splash', p, 1.0);
    this.game.particles.emit(p.clone().setY(this.waterY), { count: 60, color: 0x9fd0d0, speed: 5, life: 1.2, size: 0.06, up: 3, gravity: -9 });
  }
  think(dt, actors) {
    this.stateT += dt;
    if (this.state === 'lunge') return;
    for (const a of actors) {
      if (!a.alive || !this.inWater(a.head)) continue;
      const bodyIn = a.body && a.body.y < this.waterY + 0.05;
      const handIn = a.hands && a.hands.some(h => h.y < this.waterY - 0.02 && this.inWater(h));
      if (bodyIn) { this.lunge(a.head.clone().setY(this.waterY), a.id); this.game.ai.kill(a.id, this); return; }
      if (handIn) { a.handWet = (a.handWet || 0) + dt; if (a.handWet > 0.5) { this.lunge(a.hands.find(h => h.y < this.waterY).clone(), a.id); this.game.ai.kill(a.id, this); return; } this.setState('hunt'); this.huntP = a.head.clone(); }
    }
  }
  animate(dt) {
    this.t += dt;
    const M = this.model;
    let goal;
    if (this.state === 'lunge' && !this.lungeTarget) { this.lungeTarget = (this.netPos || this.pos).clone().setY(this.waterY); this.lungeT = 0; this.game.sfx('lunge', this.lungeTarget, 1); }
    if (this.state === 'lunge' && this.lungeTarget) {
      this.lungeT += dt;
      const k = this.lungeT < 0.5 ? this.lungeT / 0.5 : Math.max(0, 1 - (this.lungeT - 0.5) / 1.2);
      goal = this.lungeTarget.clone().setY(this.waterY - 1.5 + k * 2.6);
      this.pos.lerp(goal, Math.min(1, dt * 9));
      if (this.lungeT > 1.8) { this.setState('circle'); this.lungeTarget = null; }
    } else {
      this.circleA += dt * 0.45 * this.speedMul * (this.state === 'hunt' ? 2 : 1);
      const cx = (this.area.x0 + this.area.x1) / 2, cz = (this.area.z0 + this.area.z1) / 2;
      const rx = (this.area.x1 - this.area.x0) * 0.35, rz = (this.area.z1 - this.area.z0) * 0.35;
      goal = this.state === 'hunt' && this.huntP ? this.huntP.clone().setY(this.waterY - 0.6) : new THREE.Vector3(cx + Math.cos(this.circleA) * rx, this.waterY - 1.2 + Math.sin(this.t * 0.7) * 0.4, cz + Math.sin(this.circleA * 1.3) * rz);
      const before = this.pos.clone();
      this.pos.lerp(goal, Math.min(1, dt * 1.2 * this.speedMul));
      if (this.state === 'hunt' && this.stateT > 3) this.setState('circle');
      _v.subVectors(this.pos, before);
      if (_v.lengthSq() > 1e-6) this.yaw = Math.atan2(_v.x, _v.z);
    }
    // segment chain follows the head
    this.trail[0].copy(this.pos);
    for (let i = 1; i < this.trail.length; i++) { const d = this.trail[i].clone().sub(this.trail[i - 1]); const L = 0.42; if (d.length() > L) this.trail[i].copy(this.trail[i - 1]).add(d.setLength(L)); this.trail[i].y += Math.sin(this.t * 3 + i * 0.6) * 0.004; }
    M.segs.forEach((s, i) => { s.position.copy(this.trail[i]); const n = this.trail[i - 1] || this.trail[i].clone().add(new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw))); s.lookAt(i === 0 ? (this.lungeTarget || n) : n); });
    M.maw.scale.setScalar(this.state === 'lunge' ? 1.4 : 0.8 + Math.sin(this.t * 2) * 0.1);
    this.loopSnd.setPos(this.pos); this.loopSnd.setVol(this.state === 'hunt' || this.state === 'lunge' ? 1.2 : 0.4);
  }
}

// ---------------------------------------------------------------- Director: host simulation + sync
export class AIDirector {
  constructor(game, world) {
    this.game = game; this.world = world; this.monsters = []; this.sendT = 0;
    game.ai = this;
  }
  add(m) { this.monsters.push(m); return m; }
  get host() { return this.game.isHost(); }
  kill(id, monster) {
    const pos = monster.pos.toArray();
    if (id === this.game.net.id || id === 'local') this.game.player.die(monster.type);
    else this.game.net.send({ t: 'kill', target: id, by: monster.type, pos });
  }
  escaped(id) {
    if (id === this.game.net.id || id === 'local') this.game.onEscaped();
    else this.game.net.send({ t: 'fx', kind: 'escaped', target: id });
  }
  hear(pos, loud) { if (this.host) for (const m of this.monsters) m.hear?.(pos, loud); }
  onNet(m) { if (this.host) return; for (const a of m.m) { const mon = this.monsters.find(x => x.id === a[0]); if (mon) mon.apply(a); } }
  update(dt) {
    const actors = this.game.actors();
    if (this.host) {
      for (const m of this.monsters) m.think(dt, actors);
      this.sendT -= dt;
      if (this.sendT <= 0 && this.game.net.inRoom) { this.sendT = 0.1; this.game.net.send({ t: 'ai', m: this.monsters.map(m => m.serialize()) }); }
    } else for (const m of this.monsters) m.interp(dt);
    for (const m of this.monsters) m.animate(dt);
  }
  dispose() { for (const m of this.monsters) m.dispose(); this.monsters = []; if (this.game.ai === this) this.game.ai = null; }
}
