// EVELYN (the Directorate)'s chassis in 3-6 and the core swap.
//  - DirectorateArm: the hanging chassis (src/chassis.js, the owner's supplied model) with its own oval
//    head and a blue eye. EVELYN's core sits hidden inside the head; in the swap it is pulled out, the
//    oval head comes off, and KESTREL's green-eyed core takes its place in the socket.
//  - CoreCradle: a transfer cradle in the floor. Its hatch opens when `signal` turns on (the override
//    button in the trap room). Bring KESTREL to it (carry it, or let it hover over) and the swap runs:
//    the Directorate's core is ejected onto your Displacement Rig, KESTREL rides a beam up into the arm
//    and takes over the facility.
import * as THREE from 'three';
import { makeChassis, HEAD_RADIUS } from './chassis.js';
import { Companion } from './companion.js';
import { runAction } from './levels/actions.js';

// the level gives the ceiling point of the old arm model; the core hung at mount + HEAD. The chassis is
// placed so its core sits at the same x/z (its own drop sets the height).
const HEAD = new THREE.Vector3(4.343, -5.392, 0.143);
const HEAD_SCALE = HEAD_RADIUS / 0.42;                    // a core (radius 0.42 at scale 1) as big as the oval head
export const ACCENT = { evelyn: 0x4aaaff, kestrel: 0x4dff6a };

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
      style: { eye: 'blue', tint: 0xd5dce6 },
    });
    this.head.mount = this.socket;
    this.head.root.visible = false;                      // inside the oval head until the swap
    this.t = 0; this.thrash = 0;
    this.light = world.pointLight(0x6ab8ff, 10, 14, at.clone().add(new THREE.Vector3(0, -1.5, 0)));
  }
  headPos(v = new THREE.Vector3()) { return this.socket.getWorldPosition(v); }
  tick(dt) {
    this.t += dt;
    this.thrash = Math.max(0, this.thrash - dt * 0.25);
    this.chassis.pose(this.t, { sway: 1, thrash: this.thrash });
    this.group.updateMatrixWorld(true);
  }
}

// The floor cradle and the swap timeline.
export class CoreCradle {
  constructor(game, world, pos, opts = {}) {
    this.game = game; this.world = world; this.pos = new THREE.Vector3(...pos);
    this.signal = opts.signal || 'override'; this.done = opts.done || 'swapDone';
    this.arm = opts.arm;           // DirectorateArm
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
    this.open = 0; this.phase = 'locked'; this.t = 0;
  }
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
        this.phase = 'swap'; this.t = 0; w.signals.set('kestrelSeated', true);
        g.dialogue.play('swap_start');
      }
    } else if (this.phase === 'swap') this.swap(dt);
  }
  // the transfer, about 9 seconds
  swap(dt) {
    const g = this.game, w = this.world, k = g.companion, arm = this.arm, head = g.directorate;
    const t0 = this.t; this.t += dt; const t = this.t;
    const crossed = (s) => t0 < s && t >= s;
    const top = arm.headPos(_h);
    // beam from the cup up to the arm's core
    if (t > 0.8 && t < 7.0) {
      const a = this.seat(_s), len = top.y - a.y;
      this.beam.visible = true; this.beam.scale.set(1, len, 1); this.beam.position.set((a.x + top.x) / 2, (a.y + top.y) / 2, (a.z + top.z) / 2);
      this.beam.lookAt(top); this.beam.rotateX(Math.PI / 2);
      this.beam.material.opacity = 0.25 + Math.sin(t * 20) * 0.08;
    }
    if (crossed(1.0)) { head?.setMood('scared'); arm.thrash = 1; g.sfx?.activate?.(); }
    if (head && t > 1 && t < 3) { head.parts.eye.state.glitch = 0.5; arm.chassis.halo.visible = Math.random() > 0.35; }
    if (crossed(3.0)) arm.chassis.halo.visible = true;
    // 3.0 s: the Directorate's core is pulled out and flies to the rig
    if (crossed(3.0) && head) {
      head.mount = null; this.ejectFrom = head.pos.clone(); g.sfx?.pickup?.();
      head.root.visible = true; arm.chassis.setHead(false);   // the oval head comes off; EVELYN's core flies out
      g.effects?.burst(this.ejectFrom, new THREE.Vector3(0, -1, 0), 0x6ab8ff, 24);
    }
    if (head && this.ejectFrom && t < 4.6) {
      const u = Math.min(1, (t - 3.0) / 1.5), cam = g.camera.position, f = g.player.forward();
      const dst = _d.copy(cam).addScaledVector(f, 0.8); dst.y -= 0.35;
      head.pos.lerpVectors(this.ejectFrom, dst, u * u); head.pos.y += Math.sin(u * Math.PI) * 2.5; head.anchor.copy(head.pos); head.vel.set(0, 0, 0);
      head.root.scale.setScalar(HEAD_SCALE * (1 - u) + 0.12 * u);
    }
    if (crossed(4.6) && head) {
      w.scene.remove(head.root); if (head.light) head.light.visible = false; g.directorate = null;
      g.setRigCore(true); g.toast('EVELYN IS NOW CLIPPED TO YOUR RIG');
    }
    // 4.8 - 7.0 s: KESTREL rides the beam up into the arm and grows into the socket
    if (k && t > 4.8 && t < 7.0) {
      const u = Math.min(1, (t - 4.8) / 2.2), e = u * u * (3 - 2 * u);
      k.mount = null; k.pos.lerpVectors(this.seat(_s), top, e); k.anchor.copy(k.pos); k.vel.set(0, 0, 0);
      k.root.scale.setScalar(1 + (HEAD_SCALE - 1) * e); k.setMood('excited');
    }
    if (crossed(7.0) && k) {
      k.mount = arm.socket; k.root.scale.setScalar(HEAD_SCALE); k.setBase('hostile'); arm.thrash = 1.5;
      arm.chassis.glow.color.set(ACCENT.kestrel); if (arm.light) arm.light.color.set(0x6dff7a);   // the chassis is KESTREL's now
      this.beam.visible = false; g.sfx?.hit?.();
      if (k.light) k.light.distance = 14;
      w.signals.set(this.done, true);
      runAction(g, this.onDone);
    }
  }
}
const _s = new THREE.Vector3(), _h = new THREE.Vector3(), _d = new THREE.Vector3();
