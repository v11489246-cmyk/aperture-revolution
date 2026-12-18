// First-person kinematic character: Quake/Source-style acceleration (momentum is kept in the
// air so portal flings work), crouching, jumping, and momentum-preserving portal traversal.
import * as THREE from 'three';
import { sfx } from './audio.js';
import { settings } from './settings.js';
import { PW, PH, BODY_LAYER } from './portals.js';

const RADIUS = 0.3;
const HH_STAND = 0.55, HH_CROUCH = 0.2;          // capsule half-heights (total 1.7m / 1.0m)
const EYE_STAND = 0.62, EYE_CROUCH = 0.28;       // eye height above capsule centre
const GRAVITY = 15, TERMINAL = 42;
const WALK = 5.2, SPRINT = 7.6, CROUCH_SPEED = 2.4, ACCEL = 11, AIR_ACCEL = 14, AIR_CAP = 0.9, FRICTION = 7, STOP = 1.5;
const JUMP_V = 5.6;
// gels (gels.js): jump gel's smallest bounce (~3.2 m), run gel's top speed and its low grip
const BOUNCE_V = 9.8, RUN_GEL = 17, RUN_FRICTION = 0.6, RUN_ACCEL = 5;
const UP = new THREE.Vector3(0, 1, 0);
const _stepV = new THREE.Vector3();
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ');

export class Player {
  constructor(game) {
    this.game = game;
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.yaw = 0; this.pitch = 0;
    this.rollQ = new THREE.Quaternion();
    this.inside = [false, false];
    this.crouched = false;
    this.eyeOffset = EYE_STAND; this.eyeVisual = EYE_STAND;
    this.grounded = false;
    this.health = 100;
    this.hasGun = false;
    this.jumpBuffer = 0;
    this.coyote = 0;
    this.stepPhase = 0;
    this.bob = 0;
    this.prevEye = new THREE.Vector3();
    this.curEye = new THREE.Vector3();
    this.camQuat = new THREE.Quaternion();
    this.model = makePlayerModel();
  }

  get halfHeight() { return this.crouched ? HH_CROUCH : HH_STAND; }
  get radius() { return RADIUS; }

  attach(world, spawn) {
    const R = this.game.R;
    this.world = world;
    this.body = world.physics.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(spawn.pos[0], spawn.pos[1] + HH_STAND + RADIUS + 0.02, spawn.pos[2]));
    this.collider = world.physics.createCollider(R.ColliderDesc.capsule(HH_STAND, RADIUS).setFriction(0), this.body);
    world.setMeta(this.collider, { kind: 'player' });
    this.controller = world.physics.createCharacterController(0.02);
    this.controller.setUp({ x: 0, y: 1, z: 0 });
    this.controller.setMaxSlopeClimbAngle(50 * Math.PI / 180);
    this.controller.setMinSlopeSlideAngle(35 * Math.PI / 180);
    this.controller.enableAutostep(0.32, 0.15, false);
    this.controller.enableSnapToGround(0.25);
    this.controller.setApplyImpulsesToDynamicBodies(true);
    this.controller.setCharacterMass(60);
    world.scene.add(this.model);
    this.respawn(spawn);
  }

  respawn(spawn) {
    this.crouched = false;
    this.collider.setHalfHeight(HH_STAND);
    this.pos.set(spawn.pos[0], spawn.pos[1] + HH_STAND + RADIUS + 0.02, spawn.pos[2]);
    this.vel.set(0, 0, 0);
    this.yaw = spawn.yaw ?? 0; this.pitch = 0; this.rollQ.identity();
    this.funnel = null; this.tube = null; this.groundPlatform = null; this.landDip = 0;
    this.inside = [false, false];
    this.health = 100;
    this.eyeOffset = this.eyeVisual = EYE_STAND;
    this.body.setTranslation(this.pos, true);
    this.body.setNextKinematicTranslation(this.pos);
    this.eye(this.curEye); this.prevEye.copy(this.curEye);
  }

  eye(out = new THREE.Vector3()) { return out.copy(this.pos).addScaledVector(UP, this.eyeOffset); }
  stepIntoPortal() {
    const sys = this.game.portals;
    if (!sys?.linked?.()) return;
    const feet = this.pos.y - this.halfHeight - RADIUS;
    for (const p of sys.portals) {
      if (!p.placed || Math.abs(p.normal.y) > 0.3) continue;
      const into = -(this.vel.x * p.normal.x + this.vel.z * p.normal.z);   // speed towards the wall
      if (into < 0.8) continue;
      const l = p.toLocal(this.pos, _stepV);
      if (l.z < 0 || l.z > RADIUS + 0.45 || Math.abs(l.x) > PW + RADIUS - 0.05) continue;   // any overlap with the opening
      const rise = p.pos.y - PH + 0.03 - feet;          // lower rim of the opening above the feet
      if (rise <= 0.02 || rise > 0.8) continue;
      if (p.pos.y + PH - 0.05 < feet + rise + 2 * (this.halfHeight + RADIUS) - 0.1) continue;   // too low to stand in
      // slide sideways just enough for the body to fit through the opening
      const side = PW - RADIUS - 0.03;
      if (Math.abs(l.x) > side) { _stepV.set(Math.sign(l.x) * side, l.y, l.z).applyMatrix4(p.matrix); this.pos.x = _stepV.x; this.pos.z = _stepV.z; }
      this.pos.y += rise;
      this.body.setTranslation(this.pos, true);
      this.body.setNextKinematicTranslation(this.pos);
      this.world.physics.propagateModifiedBodyPositionsToColliders?.();
      this.world.physics.updateSceneQueries?.();
      if (this.vel.y < 0) this.vel.y = 0;
      return;
    }
  }
  capsuleEnds() {
    const hh = this.halfHeight;
    return [this.pos.clone().addScaledVector(UP, hh), this.pos.clone().addScaledVector(UP, -hh)];
  }
  forward(out = new THREE.Vector3()) { return out.set(0, 0, -1).applyQuaternion(this.cameraQuatRaw(_q2)); }

  look(dx, dy) {
    const s = 0.0022 * settings.sensitivity;
    this.yaw -= dx * s;
    this.pitch -= dy * s * (settings.invertY ? -1 : 1);
    this.pitch = THREE.MathUtils.clamp(this.pitch, -1.55, 1.55);
  }

  filter() {
    const held = this.game.held?.collider;
    return (col) => {
      if (col === this.collider || col === held) return false;
      const m = this.world.getMeta(col);
      if (m && (m.kind === 'trigger')) return false;
      return this.game.portals.collides(this, col);
    };
  }

  fits(center, hh) {
    const R = this.game.R;
    let blocked = false;
    const pred = this.filter();
    this.world.physics.intersectionsWithShape(center, { x: 0, y: 0, z: 0, w: 1 }, new R.Capsule(hh, RADIUS - 0.02), () => { blocked = true; return false; },
      R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, undefined, undefined, pred);
    return !blocked;
  }

  tick(dt, input) {
    const R = this.game.R;
    this.eye(this.prevEye);
    // riding a pneumatic tube (tubes.js): the tube sets the position, nothing else moves you
    if (this.tube) {
      this.pos.copy(this.tube.pos); this.vel.copy(this.tube.vel); this.tube = null;
      this.grounded = false; this.groundPlatform = null; this.groundGel = null; this.coyote = 0;
      this.body.setNextKinematicTranslation(this.pos);
      return;
    }
    // ---- crouch ----
    if (input.crouch && !this.crouched) {
      this.crouched = true;
      this.collider.setHalfHeight(HH_CROUCH);
      this.pos.y += this.grounded ? -(HH_STAND - HH_CROUCH) : (HH_STAND - HH_CROUCH);
      this.eyeOffset = EYE_CROUCH;
      this.eyeVisual += this.grounded ? (HH_STAND - HH_CROUCH) : -(HH_STAND - HH_CROUCH);
    } else if (!input.crouch && this.crouched) {
      const d = HH_STAND - HH_CROUCH;
      const c = this.pos.clone(); c.y += this.grounded ? d : -d;
      if (this.fits(c, HH_STAND) || (!this.grounded && this.fits(c.set(this.pos.x, this.pos.y + d, this.pos.z), HH_STAND))) {
        this.crouched = false;
        this.collider.setHalfHeight(HH_STAND);
        this.eyeVisual -= (c.y - this.pos.y);
        this.pos.copy(c);
        this.eyeOffset = EYE_STAND;
      }
    }
    this.eyeVisual = THREE.MathUtils.lerp(this.eyeVisual, this.eyeOffset, 1 - Math.exp(-dt * 14));

    // ---- wish direction ----
    const fwd = _v.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    const wish = new THREE.Vector3();
    if (input.forward) wish.add(fwd);
    if (input.back) wish.sub(fwd);
    if (input.right) wish.add(right);
    if (input.left) wish.sub(right);
    // analog stick (VR): direction and how far it is pushed
    let analog = 1;
    if (input.axis && (input.axis.x || input.axis.y)) {
      wish.addScaledVector(fwd, input.axis.y).addScaledVector(right, input.axis.x);
      analog = Math.min(1, Math.hypot(input.axis.x, input.axis.y));
    }
    let wishSpeed = wish.lengthSq() > 1e-6 ? (this.crouched ? CROUCH_SPEED : (input.sprint ? SPRINT : WALK)) : 0;
    if (wishSpeed) { wish.normalize(); wishSpeed *= Math.max(analog, 0.35); }

    if (input.jumpPressed) this.jumpBuffer = 0.15;
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    this.coyote = this.grounded ? 0.1 : Math.max(0, this.coyote - dt);

    if (this.grounded) {
      // friction (run gel: almost none, and a much higher top speed)
      const run = this.groundGel === 'speed';
      const sp = Math.hypot(this.vel.x, this.vel.z);
      if (sp > 0) {
        const drop = Math.max(sp, STOP) * (run ? RUN_FRICTION : FRICTION) * dt;
        const k = Math.max(0, sp - drop) / sp;
        this.vel.x *= k; this.vel.z *= k;
      }
      accelerate(this.vel, wish, run && wishSpeed ? RUN_GEL : wishSpeed, run ? RUN_ACCEL : ACCEL, dt);
    } else {
      accelerate(this.vel, wish, Math.min(wishSpeed, AIR_CAP), AIR_ACCEL, dt);
    }
    if (this.jumpBuffer > 0 && (this.grounded || this.coyote > 0) && !this.funnel) {
      this.vel.y = JUMP_V; this.grounded = false; this.coyote = 0; this.jumpBuffer = 0;
      sfx.jump(); this.game?.weapon?.jump();
    }
    if (this.funnel) {
      // inside a gravity conduit: drift along its axis, pulled towards the centre line, no gravity
      const f = this.funnel;
      // centring pull is gentle enough that steering (or jumping) out of the beam always works
      const target = f.dir.clone().multiplyScalar(f.speed).add(f.toAxis.multiplyScalar(2));
      target.addScaledVector(wish, wishSpeed * 0.8);
      this.vel.lerp(target, 1 - Math.exp(-dt * 4));
      this.grounded = false;
    } else {
      this.vel.y = Math.max(-TERMINAL, this.vel.y - GRAVITY * dt);
    }

    // ---- step up into a raised wall portal ----
    // Portals open exactly where they are aimed, so one shot at eye height has its lower rim off the
    // floor. Walking or running into it (on the ground, or just off a ledge) lifts you over the rim (up to
    // 0.8 m), like stepping through a raised hatch. Never in mid-jump or mid-bounce: a gel bounce beside a
    // wall portal must carry you past it, not into it.
    if ((this.grounded || this.coyote > 0) && !this.inside[0] && !this.inside[1] && !this.funnel && !this.tube && this.vel.y < 2) this.stepIntoPortal();
    // ---- portal zone + collision ----
    this.game.portals.updateInside(this, this.pos, this.capsuleEnds(), RADIUS, this.vel, dt);
    const desired = this.vel.clone().multiplyScalar(dt);
    // ride moving platforms: add the platform's motion for this tick
    if (this.groundPlatform) desired.add(this.groundPlatform.delta);
    if (this.grounded && this.vel.y <= 0 && !this.inside[0] && !this.inside[1]) this.controller.enableSnapToGround(0.25);
    else this.controller.disableSnapToGround();
    this.controller.computeColliderMovement(this.collider, desired, R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, this.filter());
    let mv = this.controller.computedMovement();
    // Edge snag: a capsule resting on a ledge corner inside the controller's skin can be refused all
    // horizontal motion even though the only contact is underfoot. Retry lifted by the skin height.
    const hWant = Math.hypot(desired.x, desired.z);
    if (this.grounded && hWant > 1e-3 && Math.hypot(mv.x, mv.z) < hWant * 0.1) {
      let support = false, wall = false;
      for (let k = 0; k < this.controller.numComputedCollisions(); k++) {
        const c = this.controller.computedCollision(k);
        if (!c) continue;
        if (c.normal1.y > 0.7) support = true; else if (Math.abs(c.normal1.y) < 0.5) wall = true;
      }
      if (support && !wall) {
        const lifted = { x: desired.x, y: desired.y + 0.03, z: desired.z };
        this.controller.computeColliderMovement(this.collider, lifted, R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, this.filter());
        const m2 = this.controller.computedMovement();
        if (Math.hypot(m2.x, m2.z) > Math.hypot(mv.x, mv.z) + 1e-4) mv = m2;
        else this.controller.computeColliderMovement(this.collider, desired, R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, this.filter());
      }
    }
    const wasGrounded = this.grounded;
    const fallSpeed = -this.vel.y;
    this.grounded = this.controller.computedGrounded();
    // the invisible tunnel behind an aperture is never ground: falling fast through a floor portal the
    // feet reach its far end in the same tick the eye crosses, and landing there would zero the speed
    // (and break an endless fall between a floor and a ceiling portal)
    if (this.grounded && (this.inside[0] || this.inside[1])) {
      let real = false;
      for (let k = 0; k < this.controller.numComputedCollisions(); k++) {
        const c = this.controller.computedCollision(k);
        if (c && c.collider && c.normal1.y > 0.6 && this.world.getMeta(c.collider)?.kind !== 'frame') { real = true; break; }
      }
      if (!real) this.grounded = false;
    }
    this.groundPlatform = null;
    if (this.grounded) {
      for (let k = 0; k < this.controller.numComputedCollisions(); k++) {
        const c = this.controller.computedCollision(k);
        if (c && c.collider && c.normal1.y > 0.6) {
          const m = this.world.getMeta(c.collider);
          if (m?.kind === 'platform') { this.groundPlatform = m.owner; break; }
        }
      }
    }
    if (Math.abs(desired.x) > 1e-5 && Math.abs(mv.x) < Math.abs(desired.x) - 1e-4) this.vel.x = mv.x / dt;
    if (Math.abs(desired.z) > 1e-5 && Math.abs(mv.z) < Math.abs(desired.z) - 1e-4) this.vel.z = mv.z / dt;
    if (desired.y > 0 && mv.y < desired.y * 0.5) this.vel.y = Math.min(this.vel.y, Math.max(0, mv.y / dt));
    if (this.grounded && this.vel.y < 0) {
      this.vel.y = 0;
      if (!wasGrounded && fallSpeed > 3) { sfx.land(fallSpeed / 4); this.game?.weapon?.land(fallSpeed / 4); this.landDip = Math.min(0.22, fallSpeed * 0.012); }
    }
    this.pos.x += mv.x; this.pos.y += mv.y; this.pos.z += mv.z;
    this.applyGels(input, fallSpeed);
    // the controller sees the platform's collider one step late; keep the feet on the deck
    const gp = this.groundPlatform;
    if (gp?.size) {
      const top = gp.pos.y + gp.size[1] / 2, minY = top + this.halfHeight + RADIUS + 0.02;
      if (this.pos.y < minY && Math.abs(this.pos.x - gp.pos.x) < gp.size[0] / 2 + RADIUS && Math.abs(this.pos.z - gp.pos.z) < gp.size[2] / 2 + RADIUS) this.pos.y = minY;
    }
    this.body.setNextKinematicTranslation(this.pos);

    // footsteps + view bob
    const hs = Math.hypot(this.vel.x, this.vel.z);
    if (this.grounded && hs > 0.5) {
      const before = this.stepPhase;
      this.stepPhase += dt * hs * 1.7;
      if (Math.floor(before / Math.PI) !== Math.floor(this.stepPhase / Math.PI)) sfx.step();
    }
    const bobTarget = this.grounded && settings.viewBob ? Math.sin(this.stepPhase * 2) * Math.min(1, hs / WALK) * 0.035 : 0;
    this.bob = THREE.MathUtils.lerp(this.bob, bobTarget, 1 - Math.exp(-dt * 12));

    this.landDip = (this.landDip || 0) * Math.exp(-dt * 9);
    this.rollQ.slerp(_q.identity(), 1 - Math.exp(-dt * 5));
  }

  // Gel underfoot / against walls (gels.js). Run gel is read by the movement code next step.
  applyGels(input, fallSpeed) {
    const gel = this.world.gel; this.groundGel = null;
    if (!gel) return;
    if (this.grounded) {
      _v.set(this.pos.x, this.pos.y - this.halfHeight - RADIUS, this.pos.z);
      this.groundGel = gel.at(_v, UP, 0.25);
      // jump gel: thrown back up, at least ~3 m and nearly as fast as you came down; crouch to stand on it
      if (this.groundGel === 'jump' && !input.crouch) {
        this.vel.y = Math.max(BOUNCE_V, fallSpeed * 0.92); this.grounded = false; this.groundGel = null;
        sfx.bounce?.(); this.game?.weapon?.jump();
      }
    }
    // jump gel on a wall kicks you off it
    for (let k = 0; k < this.controller.numComputedCollisions(); k++) {
      const c = this.controller.computedCollision(k);
      if (!c || Math.abs(c.normal1.y) > 0.5) continue;
      const n = _v.set(c.normal1.x, 0, c.normal1.z).normalize();
      const into = -(this.vel.x * n.x + this.vel.z * n.z);
      const p = new THREE.Vector3(this.pos.x - n.x * (RADIUS + 0.02), this.pos.y, this.pos.z - n.z * (RADIUS + 0.02));
      if (into > -0.5 && gel.at(p, n, 0.3) === 'jump') {
        const out = Math.max(7, into * 0.9 + 4);
        this.vel.x = n.x * out; this.vel.z = n.z * out; this.vel.y = Math.max(this.vel.y, 6);
        sfx.bounce?.(); break;
      }
    }
  }

  // Called after the physics step: teleport if the eye crossed an open portal.
  postStep() {
    const sys = this.game.portals;
    const cur = this.eye();
    const i = sys.crossed(this, this.prevEye, cur);
    this.curEye.copy(cur);
    if (i === -1) return false;
    this.teleport(i);
    return true;
  }

  teleport(i) {
    const sys = this.game.portals, j = 1 - i;
    const T = sys.teleportMatrix(i), q = sys.teleportQuat(i);
    const eye = this.eye().applyMatrix4(T);
    this.vel.applyQuaternion(q);
    // orientation: carry the full view rotation through, then keep yaw/pitch and fade out the roll
    const full = this.cameraQuatRaw(new THREE.Quaternion());
    const nq = q.clone().multiply(full);
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(nq);
    const u = new THREE.Vector3(0, 1, 0).applyQuaternion(nq);
    this.pitch = THREE.MathUtils.clamp(Math.asin(THREE.MathUtils.clamp(f.y, -1, 1)), -1.55, 1.55);
    if (Math.abs(f.y) < 0.98) this.yaw = Math.atan2(-f.x, -f.z);
    else this.yaw = f.y < 0 ? Math.atan2(-u.x, -u.z) : Math.atan2(u.x, u.z);
    const yp = _q.setFromEuler(_e.set(this.pitch, this.yaw, 0, 'YXZ'));
    this.rollQ.copy(nq).multiply(yp.clone().invert());
    // body placement: keep the eye where it emerged, body hangs below it (inside the exit tunnel if needed)
    const center = eye.clone().addScaledVector(UP, -this.eyeOffset);
    const hh = this.halfHeight;
    const ends = [center.clone().addScaledVector(UP, hh), center.clone().addScaledVector(UP, -hh)];
    if (sys.portals[j].signedDistance(center) < hh + RADIUS + 0.1) center.add(sys.clampIntoOpening(j, ends, RADIUS, 0.04));
    this.inside[i] = false; this.inside[j] = true;
    this.pos.copy(center);
    this.body.setTranslation(this.pos, true);
    this.body.setNextKinematicTranslation(this.pos);
    // move the collider now too: the next movement query must not still see the entry wall around it
    this.world.physics.propagateModifiedBodyPositionsToColliders?.();
    this.world.physics.updateSceneQueries?.();
    this.grounded = false;
    this.eye(this.curEye); this.prevEye.copy(this.curEye);
    this.teleported = true;
    sfx.enterPortal();
    this.game.onPlayerTeleport?.(i, T, q);
  }

  cameraQuatRaw(out) {
    out.setFromEuler(_e.set(this.pitch, this.yaw, 0, 'YXZ'));
    return out.premultiply(this.rollQ);
  }

  // Per-frame camera update with interpolation between physics ticks.
  updateCamera(camera, alpha) {
    if (this.teleported) { this.prevEye.copy(this.curEye); this.teleported = false; }
    const base = _v.copy(this.prevEye).lerp(this.curEye, alpha);
    base.y += (this.eyeVisual - this.eyeOffset) + this.bob - (this.landDip || 0);
    base.y += this.camLift || 0;   // elevator rides: the camera moves with the car
    camera.position.copy(base);
    this.cameraQuatRaw(this.camQuat);
    camera.quaternion.copy(this.camQuat);
    if (this.camRoll) camera.rotateZ(this.camRoll);   // falling-lift cutscene
    camera.updateMatrixWorld(true);
    // third-person body visible only to portal cameras (layer 1)
    const hh = this.halfHeight;
    this.model.position.set(this.pos.x, this.pos.y - hh - RADIUS, this.pos.z);
    this.model.rotation.set(0, this.yaw, 0);
    this.model.scale.y = this.crouched ? 0.62 : 1;
  }

  detach() {
    this.world?.scene.remove(this.model);
  }
}

function accelerate(vel, wishDir, wishSpeed, accel, dt) {
  if (wishSpeed <= 0) return;
  const current = vel.x * wishDir.x + vel.z * wishDir.z;
  const add = wishSpeed - current;
  if (add <= 0) return;
  const a = Math.min(accel * wishSpeed * dt, add);
  vel.x += a * wishDir.x; vel.z += a * wishDir.z;
}

// Simple original test-subject figure, only rendered by portal cameras.
export function makePlayerModel({ layer = BODY_LAYER, accent: accentColor = 0x3aa0c8 } = {}) {
  const g = new THREE.Group();
  const suit = new THREE.MeshLambertMaterial({ color: 0xd9dcd6 });
  const dark = new THREE.MeshLambertMaterial({ color: 0x2b3236 });
  const skin = new THREE.MeshLambertMaterial({ color: 0xc89f82 });
  const accent = new THREE.MeshLambertMaterial({ color: accentColor });
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.layers.set(layer); g.add(m); return m; };
  add(new THREE.CylinderGeometry(0.1, 0.09, 0.8, 8), dark, -0.11, 0.4, 0);
  add(new THREE.CylinderGeometry(0.1, 0.09, 0.8, 8), dark, 0.11, 0.4, 0);
  add(new THREE.CylinderGeometry(0.24, 0.2, 0.62, 10), suit, 0, 1.12, 0);
  add(new THREE.BoxGeometry(0.5, 0.06, 0.3), accent, 0, 1.0, 0);
  add(new THREE.SphereGeometry(0.14, 10, 8), skin, 0, 1.6, 0);
  add(new THREE.SphereGeometry(0.145, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), dark, 0, 1.63, 0.01);
  const arm = add(new THREE.CylinderGeometry(0.06, 0.06, 0.55, 6), suit, 0.27, 1.15, -0.12); arm.rotation.x = 1.0;
  const dev = add(new THREE.BoxGeometry(0.16, 0.16, 0.5), new THREE.MeshLambertMaterial({ color: 0xeeeeee }), 0.25, 1.2, -0.4);
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.1, 8), accent);
  tip.position.set(0, 0, -0.28); tip.rotation.x = Math.PI / 2; tip.layers.set(layer); dev.add(tip);
  g.traverse(o => { if (o.isMesh) o.userData.ownMaterial = false; });
  return g;
}
