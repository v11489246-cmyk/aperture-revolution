// Arm locomotion. Hands are physical spheres that cannot enter the world: when
// a hand meets a surface it sticks there and the BODY moves instead, so pushing
// down lifts you, pulling back drives you forward, and releasing after a fast
// push launches you with the momentum you built. Grip anchors a hand for
// climbing ledges, pipes and bars (swing by pulling and letting go).
import * as THREE from 'three';
import { SURVIVOR_LOCO } from '../../../shared/config.js';

const HAND_R = 0.075, HEAD_R = 0.2, FEET_R = 0.26, BODY_R = 0.24;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3();

export class Locomotion {
  constructor(physics, rig) {
    this.physics = physics; this.rig = rig;
    this.vel = new THREE.Vector3();
    this.params = { ...SURVIVOR_LOCO };
    this.handWorld = [new THREE.Vector3(), new THREE.Vector3()];
    this.touching = [false, false]; this.normal = [new THREE.Vector3(), new THREE.Vector3()];
    this.collider = [null, null]; this.anchor = [null, null]; this.anchorKind = [null, null];
    this.history = []; this.grounded = false; this.groundCollider = null;
    this.headWorld = new THREE.Vector3(); this.feetWorld = new THREE.Vector3();
    this.noclip = false; this.frozen = false; this.initialized = false;
    this.climbables = [];
    this.onHandHit = null; this.onLand = null; this.onGrip = null;
    this.lastHandWorld = [new THREE.Vector3(), new THREE.Vector3()];
    this.handSpeed = [0, 0]; this.handVel = [new THREE.Vector3(), new THREE.Vector3()];
    this.airTime = 0; this.speed = 0;
  }
  setParams(p, mods) { this.params = { ...SURVIVOR_LOCO, ...p, ...(mods || {}) }; }
  teleport(pos) {
    this.rig.position.copy(pos); this.vel.set(0, 0, 0); this.history.length = 0;
    this.touching = [false, false]; this.anchor = [null, null]; this.initialized = false;
  }
  impulse(v, replace = true) {
    if (replace) this.vel.copy(v); else this.vel.add(v);
    this.touching = [false, false]; this.anchor = [null, null]; this.history.length = 0; this.grounded = false;
  }
  isTouching() { return this.touching[0] || this.touching[1]; }

  // ctx: {headLocal, hands:[{local, present, grip}], desktop:{move:Vector3, jump, climb, sprint}|null}
  update(dt, ctx) {
    dt = Math.min(dt, 1 / 30);
    const P = this.params, rig = this.rig;
    rig.updateMatrixWorld(true);
    const prev = rig.position.clone();
    if (this.frozen) { this.vel.set(0, 0, 0); this.updateHandsFree(ctx); return; }
    if (this.noclip) {
      const m = ctx.desktop?.move || new THREE.Vector3();
      rig.position.addScaledVector(m, 7 * dt);
      if (ctx.flyY) rig.position.y += ctx.flyY * 5 * dt;
      this.updateHandsFree(ctx); this.speed = m.length() * 7; return;
    }
    const wasTouching = this.isTouching();
    // ---- 1. integrate
    if (!wasTouching) { this.vel.y += P.gravity * dt; this.airTime += dt; }
    if (ctx.desktop) this.desktopControl(dt, ctx.desktop);
    if (this.vel.length() > 18) this.vel.setLength(18);
    const steps = Math.max(1, Math.ceil(this.vel.length() * dt / 0.15));
    for (let s = 0; s < steps; s++) { rig.position.addScaledVector(this.vel, dt / steps); this.resolveBody(ctx); }
    // ---- 2. hands
    rig.updateMatrixWorld(true);
    let corr = new THREE.Vector3(), nCorr = 0;
    const desired = [new THREE.Vector3(), new THREE.Vector3()];
    for (let i = 0; i < 2; i++) {
      const h = ctx.hands[i];
      if (!h || !h.present) { this.touching[i] = false; this.anchor[i] = null; continue; }
      desired[i].copy(h.local).applyMatrix4(rig.matrixWorld);
      if (!this.initialized) this.handWorld[i].copy(desired[i]);
      if (ctx.desktop && !ctx.desktop.handPhysics) { this.handWorld[i].copy(desired[i]); this.touching[i] = false; continue; }
      const c = this.solveHand(i, desired[i], h, dt);
      if (c) { corr.add(c); nCorr++; }
    }
    this.initialized = true;
    if (nCorr) rig.position.addScaledVector(corr, 1 / nCorr);
    // ---- 3. body after hands
    this.resolveBody(ctx);
    rig.updateMatrixWorld(true);
    // free hands follow the controller
    for (let i = 0; i < 2; i++) {
      const h = ctx.hands[i];
      if (!h || !h.present) continue;
      if (!this.touching[i]) {
        _a.copy(h.local).applyMatrix4(rig.matrixWorld);
        // keep the free hand out of geometry visually
        this.physics.resolveSphere(_a, HAND_R * 0.8);
        this.handWorld[i].copy(_a);
      }
      this.handVel[i].subVectors(this.handWorld[i], this.lastHandWorld[i]).divideScalar(dt);
      this.handSpeed[i] = this.handVel[i].length();
      this.lastHandWorld[i].copy(this.handWorld[i]);
    }
    // ---- 4. velocity from arm motion
    const disp = _b.subVectors(rig.position, prev).divideScalar(dt);
    const nowTouching = this.isTouching();
    if (nowTouching) {
      this.history.push(disp.clone()); if (this.history.length > 6) this.history.shift();
      this.vel.copy(disp).multiplyScalar(ctx.desktop ? 1 : 0.0); // sticky hands own the body while touching
      this.airTime = 0;
    } else if (wasTouching && this.history.length) {
      // release: launch with averaged arm velocity
      const avg = new THREE.Vector3(); for (const v of this.history) avg.add(v); avg.divideScalar(this.history.length);
      avg.multiplyScalar(P.jumpMult * (P.armPower || 1));
      if (avg.length() > P.maxJump) avg.setLength(P.maxJump);
      if (avg.length() > 0.6) this.vel.copy(avg); else this.vel.set(0, Math.min(0, this.vel.y), 0);
      this.history.length = 0;
    }
    this.speed = disp.length();
  }

  solveHand(i, desired, h, dt) {
    const P = this.params;
    // gripping: climbables first, then any touched surface if this body can grip-climb
    if (h.grip && !this.anchor[i]) {
      const hold = this.findHold(desired);
      if (hold) { this.anchor[i] = hold; this.anchorKind[i] = 'bar'; this.onGrip?.(i, hold); }
      else if (P.gripClimb && this.touching[i]) { this.anchor[i] = this.handWorld[i].clone(); this.anchorKind[i] = 'surface'; this.onGrip?.(i, this.anchor[i]); }
    }
    if (!h.grip && this.anchor[i]) { this.anchor[i] = null; this.anchorKind[i] = null; this.touching[i] = false; }
    if (this.anchor[i]) {
      this.touching[i] = true; this.normal[i].set(0, 1, 0);
      this.handWorld[i].copy(this.anchor[i]);
      return this.anchor[i].clone().sub(desired);
    }
    if (this.touching[i]) {
      const d = _a.subVectors(desired, this.handWorld[i]);
      const along = d.dot(this.normal[i]);
      const release = P.stick ? 0.14 : 0.035;
      if (along > release || d.length() > 0.6) this.touching[i] = false;
      else {
        // wall slide: un-gripped hands slowly slip down vertical surfaces
        if (Math.abs(this.normal[i].y) < 0.5 && P.wallSlide > 0) this.handWorld[i].y -= P.wallSlide * dt * 0.35;
        // slippery surfaces let the hand slide tangentially
        const slip = this.collider[i]?.slip || P.slip || 0;
        if (slip > 0) { const tang = d.clone().addScaledVector(this.normal[i], -along); this.handWorld[i].addScaledVector(tang, slip); }
        // moving platforms carry the hand
        const col = this.collider[i];
        if (col && col.dynamic && col.vel) this.handWorld[i].addScaledVector(col.vel, dt);
        if (col && !col.enabled) { this.touching[i] = false; return null; }
        return this.handWorld[i].clone().sub(desired);
      }
    }
    // free hand: sweep from last position to the desired one
    const from = this.handWorld[i];
    const dir = _a.subVectors(desired, from); const len = dir.length();
    let contact = null, normal = null, collider = null;
    if (len > 1e-4) {
      dir.divideScalar(len);
      const hit = this.physics.raycast(from, dir, len, HAND_R, (c) => c.tag !== 'trigger' && c.tag !== 'water' && c.tag !== 'nohand');
      if (hit) { contact = hit.point.addScaledVector(hit.normal, 0.002); normal = hit.normal; collider = hit.collider; }
    }
    if (!contact) {
      const p = desired.clone();
      const col = this.physics.resolveSphere(p, HAND_R, _n, (c) => c.tag !== 'trigger' && c.tag !== 'water' && c.tag !== 'nohand');
      if (col) { contact = p; normal = _n.clone(); collider = col; }
    }
    if (!contact) return null;
    this.touching[i] = true; this.normal[i].copy(normal); this.collider[i] = collider;
    const speed = len / Math.max(dt, 1e-3);
    this.handWorld[i].copy(contact);
    this.onHandHit?.(i, collider, speed, contact, normal);
    return contact.clone().sub(desired);
  }

  findHold(p) {
    let best = null, bd = 1e9;
    for (const c of this.climbables) {
      const ab = _b.subVectors(c.b, c.a); const t = Math.max(0, Math.min(1, _n.subVectors(p, c.a).dot(ab) / ab.lengthSq()));
      const q = c.a.clone().addScaledVector(ab, t);
      const d = q.distanceTo(p);
      if (d < c.r + 0.05 && d < bd) { bd = d; best = q; }
    }
    return best;
  }

  resolveBody(ctx) {
    const rig = this.rig; rig.updateMatrixWorld(true);
    const headL = ctx.headLocal;
    const head = this.headWorld.copy(headL).applyMatrix4(rig.matrixWorld);
    // head
    const ph = head.clone();
    if (this.physics.resolveSphere(ph, HEAD_R, _n, (c) => c.tag !== 'trigger' && c.tag !== 'water')) {
      rig.position.add(ph.sub(head)); this.killInto(_n);
    }
    // feet (stand on the floor below the head)
    rig.updateMatrixWorld(true);
    head.copy(headL).applyMatrix4(rig.matrixWorld);
    const feetY = rig.position.y + FEET_R;
    const feet = this.feetWorld.set(head.x, Math.min(feetY, head.y - 0.1), head.z);
    const pf = feet.clone();
    const col = this.physics.resolveSphere(pf, FEET_R, _n, (c) => c.tag !== 'trigger' && c.tag !== 'water');
    const wasGrounded = this.grounded;
    this.grounded = false;
    if (col) {
      rig.position.add(pf.sub(feet)); this.killInto(_n);
      if (_n.y > 0.55) {
        this.grounded = true; this.groundCollider = col;
        if (col.dynamic && col.vel) rig.position.addScaledVector(col.vel, 1 / 72);
        if (!wasGrounded && this.airTime > 0.25) this.onLand?.(-Math.min(0, this.vel.y) + this.airTime * 2, col);
      }
    }
    // chest between head and feet keeps the body out of low obstacles
    rig.updateMatrixWorld(true);
    head.copy(headL).applyMatrix4(rig.matrixWorld);
    const chest = new THREE.Vector3(head.x, (head.y + rig.position.y) * 0.5 + 0.1, head.z);
    if (head.y - rig.position.y > 0.8) {
      const pc = chest.clone();
      if (this.physics.resolveSphere(pc, BODY_R, _n, (c) => c.tag !== 'trigger' && c.tag !== 'water')) { pc.y = chest.y; rig.position.add(pc.sub(chest)); this.killInto(_n); }
    }
    if (this.grounded && !this.isTouching() && !ctx.desktop) {
      const f = Math.exp(-7 * (1 / 72)); this.vel.x *= f; this.vel.z *= f;
    }
  }
  killInto(n) { const d = this.vel.dot(n); if (d < 0) this.vel.addScaledVector(n, -d); }

  desktopControl(dt, d) {
    const P = this.params;
    const sp = P.groundSpeed * (d.sprint ? 1.35 : 1) * (P.speedMult || 1);
    const target = d.move.clone().multiplyScalar(sp);
    const acc = this.grounded ? 28 : 5;
    const k = 1 - Math.exp(-acc * dt);
    this.vel.x += (target.x - this.vel.x) * k; this.vel.z += (target.z - this.vel.z) * k;
    if (d.jump && this.grounded) { this.vel.y = Math.min(P.maxJump, 5.4 * Math.sqrt(P.jumpMult / 1.15) * (P.jumpBoost || 1)); this.grounded = false; }
    // climbing walls by pushing into them while holding jump (simulates arm climbing)
    if (d.climb && !this.grounded) {
      const head = this.headWorld.clone(); const p = head.clone();
      const look = d.move.lengthSq() > 0 ? d.move.clone().normalize() : null;
      if (look) {
        p.addScaledVector(look, 0.25);
        if (this.physics.resolveSphere(p, HEAD_R, _n) && Math.abs(_n.y) < 0.5) { this.vel.y = P.stick ? 4.2 : 3.2; this.wallClimb = true; }
      }
    }
    if (P.stick && !this.grounded) { // crawler on desktop: cling while touching walls
      const p = this.headWorld.clone();
      if (this.physics.resolveSphere(p, HEAD_R + 0.08, _n) && Math.abs(_n.y) < 0.6 && !d.jump) this.vel.y = Math.max(this.vel.y, d.climb ? 4 : 0);
    }
  }

  updateHandsFree(ctx) {
    this.rig.updateMatrixWorld(true);
    for (let i = 0; i < 2; i++) { const h = ctx.hands[i]; if (h && h.present) { this.handWorld[i].copy(h.local).applyMatrix4(this.rig.matrixWorld); this.touching[i] = false; } }
    this.headWorld.copy(ctx.headLocal).applyMatrix4(this.rig.matrixWorld);
  }
}
