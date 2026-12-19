// PELL, the little maintenance robot, as a living prop: it is terrified of KESTREL. When a hostile
// KESTREL (the crane-carried companion after the betrayal, or the boss) comes within range, PELL
// drives to its hiding spot behind cover, pulls its head down, dims its eye and shivers. When the
// threat has been gone a few seconds it peeks out, then rolls back to where it was working.
import * as THREE from 'three';
import { model } from './assets/models.js';
import { LINES } from './story.js';

const _v = new THREE.Vector3();
const SPEED = 3.2, SCARE = 11, CALM_AFTER = 3.5;

export class PellBot {
  // o: { hide: [x,y,z] hiding spot, yaw, range }
  constructor(game, world, pos, o = {}) {
    this.game = game; this.world = world;
    this.home = new THREE.Vector3(...pos); this.hideAt = new THREE.Vector3(...(o.hide || pos));
    this.pos = this.home.clone(); this.yaw = o.yaw || 0; this.range = o.range || SCARE;
    this.root = model('pell'); this.root.position.copy(this.pos); this.root.rotation.y = this.yaw;
    world.scene.add(this.root);
    this.head = this.root.getObjectByName('head');
    const eye = this.head?.getObjectByName('eye');
    if (eye) { eye.material = eye.material.clone(); eye.userData.ownMaterial = true; this.eyeMat = eye.material; this.eyeBase = eye.material.color.clone(); }
    this.state = 'work'; this.calm = 0; this.t = Math.random() * 10; this.hides = 0;
    game.pells = game.pells || []; game.pells.push(this);
  }
  threat() {
    const g = this.game, k = g.companion, b = g.boss;
    if (b && (b.state === 'fight' || b.state === 'rebooted')) return b.pos;
    if (k && /hostile|furious/.test(k.mood + k.baseMood)) return k.pos;
    return null;
  }
  tick(dt) {
    this.t += dt;
    const th = this.threat();
    const near = th && Math.hypot(th.x - this.pos.x, th.z - this.pos.z) < this.range;
    if (near) {
      if (this.state !== 'hide' && this.state !== 'hidden') {
        this.state = 'hide'; this.hides++;
        const g = this.game;
        if (!g.dialogue.current && LINES.pell_hide && (!this.lastSay || this.t - this.lastSay > 25)) { this.lastSay = this.t; g.dialogue.bark('pell_hide', 20); }
      }
      this.calm = 0;
    } else if (this.state === 'hidden' || this.state === 'hide') {
      if ((this.calm += dt) > CALM_AFTER) this.state = 'return';
    }
    const target = this.state === 'hide' || this.state === 'hidden' ? this.hideAt : this.home;
    const d = _v.copy(target).sub(this.pos); d.y = 0;
    const dist = d.length();
    if (dist > 0.05) {
      const step = Math.min(dist, SPEED * dt);
      this.pos.addScaledVector(d.normalize(), step);
      const want = Math.atan2(d.x, d.z);
      let dy = want - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.yaw += dy * Math.min(1, dt * 10);
    } else if (this.state === 'hide') this.state = 'hidden';
    else if (this.state === 'return') this.state = 'work';
  }
  // render-rate pose: duck and shiver when hiding, peek when calming down, look around when working
  update(dt) {
    const hidden = this.state === 'hidden' || this.state === 'hide';
    this.root.position.copy(this.pos);
    if (hidden) this.root.position.x += Math.sin(this.t * 40) * 0.012;
    this.root.rotation.y = this.yaw;
    if (this.head) {
      const peek = this.state === 'hidden' && this.calm > 1.2;
      const y = hidden && !peek ? 0.62 : 0.95;
      this.head.position.y += (y - this.head.position.y) * Math.min(1, dt * 8);
      this.head.rotation.y = peek ? Math.sin(this.t * 2) * 0.7 : hidden ? 0 : Math.sin(this.t * 0.9) * 0.5;
    }
    if (this.eyeMat) this.eyeMat.color.copy(this.eyeBase).multiplyScalar(hidden ? (this.calm > 1.2 ? 0.6 : 0.2) : 1);
  }
}
