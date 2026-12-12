// Advanced puzzle mechanics: moving platforms/lifts, gravity conduits (tractor funnels),
// energy orbs + catchers, pedestal switches (timed/toggle), logic gates, power-cell sockets,
// and sentries. Every element reads/writes named signals on the world.
import * as THREE from 'three';
import { sfx, loopAt } from './audio.js';
import { diff } from './difficulty.js';
import { Cube, traceBeam, distToSegment } from './props.js';
import { model } from './assets/models.js';
import { materials } from './assets/materials.js';

const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
const UP = new THREE.Vector3(0, 1, 0);
const v3 = (a) => (a instanceof THREE.Vector3 ? a.clone() : new THREE.Vector3(a[0], a[1], a[2]));
let uid = 0;

// ---------------------------------------------------------------- moving platform / lift
// mode: 'pingpong' (runs while active), 'toggle' (goes to the last point while active, returns when not),
// 'once' (travels to the end the first time it is activated).
export class MovingPlatform {
  constructor(game, world, o) {
    this.game = game; this.world = world; this.early = true;
    this.points = o.points.map(v3);
    this.size = o.size || [3, 0.3, 3];
    this.speed = o.speed || 2;
    this.mode = o.mode || 'pingpong';
    this.requires = o.requires || null;
    this.wait = o.wait ?? 1.2;
    this.seg = 0; this.t = 0; this.dirSign = 1; this.pause = 0;
    this.pos = this.points[0].clone();
    this.delta = new THREE.Vector3();
    const R = game.R;
    this.body = world.physics.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(this.pos.x, this.pos.y, this.pos.z));
    const col = world.physics.createCollider(R.ColliderDesc.cuboid(this.size[0] / 2, this.size[1] / 2, this.size[2] / 2).setFriction(1.0), this.body);
    world.setMeta(col, { kind: 'platform', owner: this });
    this.mesh = o.look === 'cart' ? makeCartMesh(this.size) : o.look === 'cage' ? makeCageMesh(this.size, o.cable || 0) : makePlatformMesh(this.size);
    this.mesh.position.copy(this.pos);
    world.scene.add(this.mesh);
    this.id = 'plat' + (uid++);
    this.done = false;
  }
  target() {
    const active = !this.requires || this.world.signal(this.requires);
    return active;
  }
  tick(dt) {
    const active = this.target();
    const prev = this.pos.clone();
    const last = this.points.length - 1;
    let moving = false;
    if (this.mode === 'toggle' || this.mode === 'once') {
      if (this.mode === 'once' && active) this.done = true;
      const goEnd = this.mode === 'once' ? this.done : active;
      // progress along the polyline expressed as a single parameter s in [0, last]
      this.s = this.s ?? 0;
      const goal = goEnd ? last : 0;
      if (Math.abs(this.s - goal) > 1e-4) {
        const i = Math.min(last - 1, Math.floor(this.s));
        const len = this.points[i].distanceTo(this.points[i + 1]) || 1;
        this.s += Math.sign(goal - this.s) * Math.min(Math.abs(goal - this.s), this.speed * dt / len);
        moving = true;
      }
      const i = Math.min(last - 1, Math.floor(this.s));
      this.pos.lerpVectors(this.points[i], this.points[i + 1], this.s - i);
    } else if (active) {
      if (this.pause > 0) this.pause -= dt;
      else {
        const a = this.points[this.seg], b = this.points[this.seg + this.dirSign] || a;
        const len = a.distanceTo(b) || 1;
        this.t += this.speed * dt / len;
        if (this.t >= 1) {
          this.t = 0; this.seg += this.dirSign;
          if (this.seg >= last || this.seg <= 0) { this.dirSign *= -1; this.pause = this.wait; this.seg = Math.max(0, Math.min(last, this.seg)); }
        }
        const a2 = this.points[this.seg], b2 = this.points[this.seg + this.dirSign] || a2;
        this.pos.lerpVectors(a2, b2, this.t);
        moving = true;
      }
    }
    this.delta.subVectors(this.pos, prev);
    this.body.setNextKinematicTranslation(this.pos);
    this.mesh.position.copy(this.pos);
    const d = this.pos.distanceTo(this.game.camera.position);
    loopAt(this.id, 'motor', this.pos, moving ? Math.max(0, 1 - d / 14) : 0);
  }
}
function makePlatformMesh(size) {
  const M = materials();
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), M.gunmetal);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(size[0] + 0.04, 0.06, size[2] + 0.04), M.hazard);
  trim.position.y = size[1] / 2 - 0.02;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(size[0] - 0.3, 0.02, size[2] - 0.3), M.grate);
  deck.position.y = size[1] / 2 + 0.005;
  const under = new THREE.Mesh(new THREE.BoxGeometry(size[0] * 0.5, 0.3, size[2] * 0.5), M.dark);
  under.position.y = -size[1] / 2 - 0.15;
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.2), M.glowOrange);
  lamp.position.set(size[0] / 2 - 0.2, size[1] / 2 + 0.02, size[2] / 2 - 0.2);
  for (const m of [top, trim, deck, under, lamp]) { m.castShadow = m.receiveShadow = true; g.add(m); }
  return g;
}

// salt mine ore cart: a rusted steel bed on four wheels with low side plates (the deck stays the collider)
function makeCartMesh(size) {
  const M = materials();
  const g = new THREE.Group(), [w, h, l] = size, add = (m) => { m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  add(new THREE.Mesh(new THREE.BoxGeometry(w, h, l), M.gunmetal));
  add(new THREE.Mesh(new THREE.BoxGeometry(w - 0.3, 0.02, l - 0.3), M.grate)).position.y = h / 2 + 0.005;
  for (const sx of [-1, 1]) {
    add(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, l), M.rust || M.gunmetal)).position.set(sx * (w / 2 - 0.04), h / 2 + 0.21, 0);
    for (const sz of [-1, 1]) {
      const wheel = add(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.12, 12), M.dark));
      wheel.rotation.z = Math.PI / 2; wheel.position.set(sx * (w / 2 - 0.35), -h / 2 - 0.16, sz * (l / 2 - 0.5));
    }
  }
  for (const sz of [-1, 1]) add(new THREE.Mesh(new THREE.BoxGeometry(w, 0.42, 0.08), M.rust || M.gunmetal)).position.set(0, h / 2 + 0.21, sz * (l / 2 - 0.04));
  const lamp = add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.06), M.glowOrange)); lamp.position.set(0, h / 2 + 0.3, -l / 2 - 0.02);
  return g;
}
// mine hoist cage: a floor deck with corner posts, a top frame and the winding cable up to the headgear
function makeCageMesh(size, cable) {
  const g = makePlatformMesh(size), M = materials(), [w, h, l] = size, top = 2.6;
  const add = (m) => { m.castShadow = true; g.add(m); return m; };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(new THREE.Mesh(new THREE.BoxGeometry(0.1, top, 0.1), M.gunmetal)).position.set(sx * (w / 2 - 0.05), h / 2 + top / 2, sz * (l / 2 - 0.05));
  for (const sz of [-1, 1]) add(new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, 0.1), M.gunmetal)).position.set(0, h / 2 + top, sz * (l / 2 - 0.05));
  for (const sx of [-1, 1]) add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, l), M.gunmetal)).position.set(sx * (w / 2 - 0.05), h / 2 + top, 0);
  if (cable > 0) add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, cable, 5), M.dark)).position.y = h / 2 + top + cable / 2;
  return g;
}

// ---------------------------------------------------------------- gravity conduit (tractor funnel)
// A beam volume that carries the player and objects along its axis (reversible by signal) and
// continues through portals.
export class GravityConduit {
  constructor(game, world, pos, dir, o = {}) {
    this.game = game; this.world = world; this.early = true;
    this.origin = v3(pos); this.dir = v3(dir).normalize();
    this.requires = o.requires || null; this.reverse = o.reverse || null;
    this.radius = 1.05; this.speed = o.speed || 2.6;
    this.id = 'funnel' + (uid++);
    const proj = model('funnelProjector');
    proj.position.copy(this.origin).addScaledVector(this.dir, -0.05);
    proj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), this.dir);
    world.scene.add(proj);
    this.mat = makeFunnelMaterial();
    this.mat.userData.own = true;
    this.meshes = [];
    this.segs = [];
    this.sig = '';
  }
  tick(dt) {
    const on = !this.requires || this.world.signal(this.requires);
    const rev = !!(this.reverse && this.world.signal(this.reverse));
    this.mat.uniforms.time.value += dt * (rev ? -1 : 1);
    this.mat.uniforms.tint.value.set(rev ? 0xff5a4a : 0x5cc8ff);
    let segs = [];
    if (on) {
      const r = traceBeam(this.game, this.origin, this.dir, { kind: 'bridge', maxSeg: 4, maxLen: 60 });
      segs = r.segs;
    }
    const sig = segs.map(s => s.a.toArray().concat(s.b.toArray()).map(n => n.toFixed(2)).join(',')).join('|');
    if (sig !== this.sig) { this.sig = sig; this.segs = segs; this.rebuild(); }
    if (!segs.length) return;
    // pull entities
    // An entity keeps riding the segment it is already in where beams cross (a beam bent back
    // across itself by apertures would otherwise drag it backwards at the crossing).
    const apply = (pos, prefer = -1) => {
      const order = prefer >= 0 && prefer < this.segs.length ? [prefer, ...this.segs.keys()] : this.segs.keys();
      for (const i of order) {
        const s = this.segs[i];
        const ab = _v.subVectors(s.b, s.a); const len = ab.length(); if (len < 0.05) continue;
        const t = _v2.subVectors(pos, s.a).dot(ab) / (len * len);
        if (t < -0.02 || t > 1.02) continue;
        const closest = s.a.clone().addScaledVector(ab, THREE.MathUtils.clamp(t, 0, 1));
        const off = closest.clone().sub(pos);
        if (off.length() > this.radius) continue;
        return { dir: rev ? s.dir.clone().negate() : s.dir.clone(), toAxis: off, speed: this.speed, seg: i };
      }
      return null;
    };
    const pl = this.game.player;
    const pf = apply(pl.pos, this.plSeg ?? -1);
    this.plSeg = pf ? pf.seg : -1;
    if (pf) pl.funnel = pf;
    for (const c of this.game.cubes) {
      if (this.game.held === c || c.locked) continue;
      const f = apply(c.pos, c.funnelSeg ?? -1);
      c.funnelSeg = f ? f.seg : -1;
      if (!f) continue;
      c.funnel = true;
      c.body.setGravityScale(0, true);
      const lv = c.body.linvel();
      const target = f.dir.multiplyScalar(f.speed).add(f.toAxis.multiplyScalar(3));
      const cur = new THREE.Vector3(lv.x, lv.y, lv.z).lerp(target, 1 - Math.exp(-dt * 4));
      c.body.setLinvel(cur, true);
      c.body.setAngvel({ x: 0.2, y: 0.3, z: 0 }, true);
    }
    let near = Infinity;
    for (const s of this.segs) near = Math.min(near, distToSegment(this.game.camera.position, s.a, s.b));
    loopAt(this.id, 'funnel', this.segs[0].a, Math.max(0, 1 - near / 9));
  }
  rebuild() {
    for (const m of this.meshes) { this.world.scene.remove(m); m.geometry.dispose(); }
    this.meshes = [];
    for (const s of this.segs) {
      const len = s.a.distanceTo(s.b); if (len < 0.05) continue;
      const geo = new THREE.CylinderGeometry(this.radius, this.radius, len, 18, 1, true);
      geo.translate(0, len / 2, 0);
      const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * len / 2);
      const m = new THREE.Mesh(geo, this.mat);
      m.position.copy(s.a); m.quaternion.setFromUnitVectors(UP, s.dir); m.renderOrder = 4;
      this.world.scene.add(m); this.meshes.push(m);
    }
  }
}
function makeFunnelMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, tint: { value: new THREE.Color(0x5cc8ff) } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform float time; uniform vec3 tint; varying vec2 vUv;
      void main(){ float rings = smoothstep(0.75, 1.0, sin((vUv.y - time*0.9)*12.0)*0.5+0.5);
      float swirl = sin(vUv.x*25.1327 + vUv.y*6.0 - time*3.0)*0.5+0.5;
      gl_FragColor = vec4(tint*(0.06 + 0.22*rings + 0.06*swirl), 1.0); }`,
  });
}

// ---------------------------------------------------------------- energy orbs
const ORB_GEO = new THREE.SphereGeometry(0.22, 12, 10);
export class OrbLauncher {
  constructor(game, world, pos, dir, o = {}) {
    this.game = game; this.world = world;
    this.origin = v3(pos); this.dir = v3(dir).normalize();
    this.requires = o.requires || null;
    this.speed = o.speed || 6; this.life = o.life || 14;
    const m = model('orbLauncher');
    m.position.copy(this.origin).addScaledVector(this.dir, -0.2);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), this.dir);
    world.scene.add(m);
    this.repeat = !!o.repeat;   // keep launching after a catch (levels with more than one catcher)
    this.orb = null; this.cooldown = 1.0; this.caught = false;
    this.mesh = new THREE.Mesh(ORB_GEO, materials().glowPurple);
    this.halo = new THREE.Mesh(ORB_GEO, new THREE.MeshBasicMaterial({ color: 0xc58bff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.halo.userData.ownMaterial = true;
    this.halo.scale.setScalar(1.8);
    this.mesh.add(this.halo);
    this.mesh.visible = false;
    world.scene.add(this.mesh);
    this.id = 'orb' + (uid++);
  }
  tick(dt) {
    const on = !this.requires || this.world.signal(this.requires);
    if (this.caught) return;
    if (!this.orb) {
      if (!on) return;
      this.cooldown -= dt;
      if (this.cooldown > 0) return;
      this.orb = { pos: this.origin.clone().addScaledVector(this.dir, 0.3), vel: this.dir.clone().multiplyScalar(this.speed), age: 0 };
      this.mesh.visible = true;
      sfx.orbLaunch();
    }
    const o = this.orb;
    o.age += dt;
    if (o.age > this.life) { this.explode(); return; }
    this.step(o, dt);
    if (this.orb) {
      this.mesh.position.copy(o.pos);
      const s = 1 + Math.sin(o.age * 20) * 0.08 - (o.age > this.life - 3 ? (Math.sin(o.age * 30) > 0 ? 0.3 : 0) : 0);
      this.mesh.scale.setScalar(s);
      loopAt(this.id, 'orb', o.pos, Math.max(0, 1 - o.pos.distanceTo(this.game.camera.position) / 10));
    }
  }
  step(o, dt) {
    const R = this.game.R, world = this.world, sys = this.game.portals;
    let remaining = o.vel.length() * dt;
    for (let k = 0; k < 4 && remaining > 1e-4; k++) {
      const d = o.vel.clone().normalize();
      const hit = world.physics.castRayAndGetNormal(new R.Ray(o.pos, d), remaining + 0.22, true, R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, undefined, undefined,
        (col) => { const m = world.getMeta(col); return m && m.kind !== 'frame' && m.kind !== 'trigger'; });
      if (!hit || hit.timeOfImpact > remaining + 0.22) { o.pos.addScaledVector(d, remaining); return; }
      const travel = Math.max(0, hit.timeOfImpact - 0.22);
      o.pos.addScaledVector(d, travel);
      remaining -= travel;
      const m = world.getMeta(hit.collider);
      const surf = o.pos.clone().addScaledVector(d, 0.22);
      const through = sys.portalAtSurfacePoint(surf, hit.collider.handle);
      if (through !== -1) {
        const T = sys.teleportMatrix(through), q = sys.teleportQuat(through);
        o.pos.copy(surf.applyMatrix4(T)).addScaledVector(sys.portals[1 - through].normal, 0.25);
        o.vel.applyQuaternion(q);
        continue;
      }
      if (m?.kind === 'catcher') { m.owner.capture(); this.caught = !this.repeat; this.orb = null; this.mesh.visible = false; this.cooldown = 1.0; return; }
      if (m?.kind === 'player') { this.game.killPlayer('orb'); this.explode(); return; }
      if (m?.kind === 'cube' && m.owner.type === 'sentry') m.owner.knock(d);
      const n = new THREE.Vector3(hit.normal.x, hit.normal.y, hit.normal.z);
      o.vel.reflect(n);
      sfx.orbBounce();
      this.game.effects.burst(o.pos, n, 0xc58bff, 6);
    }
  }
  explode() {
    if (this.orb) this.game.effects.burst(this.orb.pos, UP, 0xc58bff, 18);
    sfx.orbExplode();
    this.orb = null; this.mesh.visible = false; this.cooldown = 1.5;
  }
}

export class OrbCatcher {
  constructor(game, world, pos, normal, signal) {
    this.game = game; this.world = world; this.signal = signal;
    this.pos = v3(pos); this.normal = v3(normal).normalize();
    const m = model('orbCatcher');
    m.position.copy(this.pos); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), this.normal);
    world.scene.add(m);
    this.core = new THREE.Mesh(ORB_GEO, new THREE.MeshBasicMaterial({ color: 0x3a2850 }));
    this.core.userData.ownMaterial = true;
    this.core.position.copy(this.pos).addScaledVector(this.normal, 0.1);
    world.scene.add(this.core);
    const R = game.R;
    const col = world.physics.createCollider(R.ColliderDesc.cuboid(0.55, 0.55, 0.25).setTranslation(this.pos.x, this.pos.y, this.pos.z).setRotation(m.quaternion), world.fixedBody);
    world.setMeta(col, { kind: 'catcher', owner: this });
    this.active = false;
  }
  capture() {
    this.active = true; sfx.activate(); sfx.orbCatch();
    this.core.material.color.set(0xd9a8ff);
    this.game.effects.burst(this.core.position, this.normal, 0xc58bff, 14);
  }
  tick() { this.world.signals.set(this.signal, this.active); }
}

// ---------------------------------------------------------------- pedestal switch
// Press with Use. duration > 0: timed (signal on for N seconds, ticking); duration 0: momentary pulse;
// toggle: flips on each press.
export class PedestalSwitch {
  constructor(game, world, pos, signal, o = {}) {
    this.game = game; this.world = world; this.signal = signal;
    this.pos = v3(pos); this.duration = o.duration ?? 4; this.toggle = !!o.toggle;
    this.mesh = model('pedestal'); this.mesh.position.copy(this.pos); this.mesh.rotation.y = o.yaw || 0;
    world.scene.add(this.mesh);
    // red push-button on the angled head, and a status strip down the column front
    this.capRoot = new THREE.Group(); this.capRoot.position.copy(this.pos); this.capRoot.rotation.y = o.yaw || 0;
    this.cap = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.07, 16), new THREE.MeshLambertMaterial({ color: 0xd8302a, emissive: 0x3a0806 }));
    this.cap.userData.ownMaterial = true;
    this.cap.rotation.x = -0.3; this.cap.position.set(0, 1.2, 0.03);
    this.strip = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.7, 0.01), new THREE.MeshBasicMaterial({ color: 0xff4a42 }));
    this.strip.userData.ownMaterial = true;
    this.strip.position.set(0, 0.56, 0.155); this.strip.rotation.x = -0.04;
    this.capRoot.add(this.cap, this.strip);
    world.scene.add(this.capRoot);
    const R = game.R;
    const col = world.physics.createCollider(R.ColliderDesc.cylinder(0.62, 0.2).setTranslation(this.pos.x, this.pos.y + 0.62, this.pos.z), world.fixedBody);
    world.setMeta(col, { kind: 'switch', owner: this });
    this.timer = 0; this.on = false; this.lastTick = 0;
  }
  press() {
    sfx.click();
    if (this.toggle) this.on = !this.on;
    // Hard trims generous timers only: the 3-4 s ones are already at the limit of what a run allows
    else { this.timer = Math.max(this.duration >= 5 ? this.duration * diff().timer : this.duration, 0.3); this.on = true; }
  }
  tick(dt) {
    if (!this.toggle && this.timer > 0) {
      this.timer -= dt;
      const tickRate = this.timer < 1.5 ? 0.15 : 0.5;
      this.lastTick -= dt;
      if (this.duration > 0.5 && this.lastTick <= 0) { sfx.tick(); this.lastTick = tickRate; }
      if (this.timer <= 0) this.on = false;
    }
    this.world.signals.set(this.signal, this.on);
    this.cap.position.y = this.on ? 1.18 : 1.2;
    this.cap.material.emissive.set(this.on ? 0x7a140c : 0x3a0806);
    this.strip.material.color.set(this.on ? 0x49e07a : 0xff4a42);
  }
}

// ---------------------------------------------------------------- logic
// op: and | or | not | xor | latch | delay(seconds) | hold(seconds: stays on after input drops)
export class Logic {
  constructor(game, world, o) { this.world = world; this.o = o; this.state = false; this.t = 0; }
  tick(dt) {
    const { op, inputs = [], output, seconds = 1 } = this.o;
    const v = inputs.map(n => this.world.signal(n));
    let out;
    switch (op) {
      case 'and': out = v.every(Boolean); break;
      case 'or': out = v.some(Boolean); break;
      case 'not': out = !v[0]; break;
      case 'xor': out = v.filter(Boolean).length === 1; break;
      case 'latch': this.state = this.state || v.every(Boolean); out = this.state; break;
      case 'delay': this.t = v[0] ? this.t + dt : 0; out = this.t >= seconds; break;
      case 'hold': this.t = v[0] ? seconds : Math.max(0, this.t - dt); out = this.t > 0; break;
      default: out = false;
    }
    this.world.signals.set(output, out);
  }
}

// ---------------------------------------------------------------- power cell socket (mechanical lock)
export class Socket {
  constructor(game, world, pos, signal) {
    this.game = game; this.world = world; this.signal = signal; this.pos = v3(pos);
    const m = model('socket'); m.position.copy(this.pos); world.scene.add(m);
    const R = game.R;
    const col = world.physics.createCollider(R.ColliderDesc.cuboid(0.5, 0.125, 0.5).setTranslation(this.pos.x, this.pos.y + 0.125, this.pos.z), world.fixedBody);
    world.setMeta(col, { kind: 'static', portalable: false });
    this.lamp = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.04, 0.8), new THREE.MeshBasicMaterial({ color: 0x7a1d18 }));
    this.lamp.userData.ownMaterial = true;
    this.lamp.position.copy(this.pos).y += 0.3; world.scene.add(this.lamp);
    this.cell = null;
  }
  tick() {
    if (!this.cell) {
      for (const c of this.game.cubes) {
        if (c.type !== 'cell' || c.locked || this.game.held === c || c.dissolving > 0) continue;
        const p = c.pos;
        if (Math.hypot(p.x - this.pos.x, p.z - this.pos.z) < 0.6 && p.y - this.pos.y < 1.2 && p.y > this.pos.y) {
          // snap and lock the cell in place
          this.cell = c; c.locked = true;
          c.body.setBodyType(this.game.R.RigidBodyType.Fixed, true);
          c.body.setTranslation({ x: this.pos.x, y: this.pos.y + 0.62, z: this.pos.z }, true);
          c.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
          sfx.lock(); sfx.activate();
          this.lamp.material.color.set(0x49e07a);
        }
      }
    }
    this.world.signals.set(this.signal, !!this.cell);
  }
}

// ---------------------------------------------------------------- sentry
// A carryable watcher. While upright and not carried it scans a cone; on sight it locks on
// (red sight line) and then fires a damaging beam. Knock it over, carry it, or block its line of
// sight (cubes, hard light, doors) to get past.
export class Sentry extends Cube {
  constructor(game, world, pos, o = {}) {
    super(game, world, pos, { ...o, type: 'sentry' });
    this.state = 'idle'; this.lock = 0; this.disabled = false; this.signal = o.signal || null;
    const M = new THREE.LineBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.7 });
    this.sight = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, 1)]), M);
    this.sight.userData.ownMaterial = true;
    this.sight.frustumCulled = false; this.sight.visible = false;
    world.scene.add(this.sight);
    this.id = 'sentry' + (uid++);
  }
  // Set down after being carried: sentries can't balance on their own and tip over.
  // (horizontal part only: dropping one while looking down must still tip it). The push is scaled
  // by mass and applied at the top edge, so a sentry set straight down on the floor tips as well.
  tumble(dir) {
    // tip sideways: whatever the player is facing (a wall, a railing) can't prop it back up
    const l = Math.hypot(dir.x, dir.z) || 1, x = -dir.z / l, z = dir.x / l;
    const m = this.body.mass(), t = this.body.translation(), top = this.half[1] * 0.9;
    this.body.applyImpulseAtPoint({ x: x * m * 1.4, y: 0, z: z * m * 1.4 }, { x: t.x, y: t.y + top, z: t.z }, true);
  }
  knock(dir) { this.body.applyImpulse({ x: dir.x * 8, y: 3, z: dir.z * 8 }, true); this.body.applyTorqueImpulse({ x: 2, y: 0, z: 1 }, true); }
  tick(dt) {
    super.tick(dt);
    const r = this.body.rotation(); _q.set(r.x, r.y, r.z, r.w);
    const up = _v.set(0, 1, 0).applyQuaternion(_q);
    const upright = up.y > 0.75;
    if (!upright && !this.disabled && this.game.held !== this) {
      this.disabled = true; this.state = 'off'; sfx.sentryDown(); this.game.events?.('sentryDown');
    }
    if (upright && this.disabled && up.y > 0.95) this.disabled = false; // set back upright: reactivates
    if (this.signal) this.world.signals.set(this.signal, this.disabled);
    const lens = this.mesh.userData.lens;
    if (this.disabled || this.game.held === this || this.dissolving > 0 || this.game.state !== 'playing') {
      this.state = 'idle'; this.lock = 0; this.sight.visible = false;
      if (lens) lens.material.color.set(this.disabled ? 0x220808 : 0x772222);
      return;
    }
    const eyeP = this.pos.clone().addScaledVector(up, 0.17);
    const fwd = _v2.set(0, 0, 1).applyQuaternion(_q);
    const target = this.game.player.pos.clone(); target.y += 0.2;
    const to = target.clone().sub(eyeP); const dist = to.length(); to.normalize();
    const D = diff();
    let sees = dist < D.sentryRange && fwd.dot(to) > Math.cos(D.sentryCone * Math.PI / 180);
    if (sees) {
      const R = this.game.R, world = this.world;
      const hit = world.physics.castRay(new R.Ray(eyeP.clone().addScaledVector(to, 0.3), to), dist, true, R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, this.collider, undefined,
        (col) => { const m = world.getMeta(col); return m && m.kind !== 'frame' && m.kind !== 'trigger' && !(m.kind === 'static' && m.type === 'glass'); });
      sees = !!hit && world.getMeta(hit.collider)?.kind === 'player';
    }
    if (sees) {
      if (this.state === 'idle') sfx.sentryAlert();
      this.state = this.lock > D.sentryLock ? 'fire' : 'lock';
      this.lock += dt;
      this.sight.geometry.setFromPoints([eyeP, target]);
      this.sight.visible = true;
      this.sight.material.opacity = this.state === 'fire' ? 1 : 0.35 + Math.sin(this.lock * 30) * 0.2;
      if (this.state === 'fire') {
        this.game.damagePlayer(D.sentryDps * dt, 'sentry');
        if (Math.random() < dt * 14) sfx.sentryShot();
      }
    } else {
      this.lock = Math.max(0, this.lock - dt * 2);
      if (this.lock === 0) this.state = 'idle';
      this.sight.visible = false;
    }
    if (lens) lens.material.color.set(this.state === 'fire' ? 0xffffff : this.state === 'lock' ? 0xff3b30 : 0xaa2a22);
  }
}

// ---------------------------------------------------------------- launch pad
// A floor plate that throws the player (or a cube) along a fixed ballistic arc to `target`, with
// the arc's apex `apex` metres above the higher of the two ends. Apertures along the arc work as
// usual, so a pad can fire you into a portal. opts.requires gates it on a signal.
const PAD_G = 15; // must match the player's gravity
export function ballistic(from, to, apex) {
  const top = Math.max(from.y, to.y) + apex;
  const vy = Math.sqrt(2 * PAD_G * (top - from.y));
  const tUp = vy / PAD_G, tDown = Math.sqrt(2 * (top - to.y) / PAD_G), t = tUp + tDown;
  return new THREE.Vector3((to.x - from.x) / t, vy, (to.z - from.z) / t);
}
export class LaunchPad {
  constructor(game, world, pos, target, o = {}) {
    this.game = game; this.world = world; this.pos = v3(pos); this.target = v3(target);
    this.requires = o.requires || null; this.cool = 0; this.apex = o.apex ?? 3;
    this.vel = ballistic(new THREE.Vector3(this.pos.x, this.pos.y + 0.1, this.pos.z), this.target, o.apex ?? 3);
    const m = model('launchPad'); m.position.copy(this.pos);
    m.rotation.y = Math.atan2(this.vel.x, this.vel.z);
    world.scene.add(m);
    this.plate = m.getObjectByName('plate');
    // no collider: the pad is flush enough to walk over, and a raised rim would snag the controller
    this.kick = 0; this.launches = 0;
  }
  tick(dt) {
    this.cool = Math.max(0, this.cool - dt);
    this.kick = Math.max(0, this.kick - dt * 4);
    if (this.plate) this.plate.position.y = 0.12 + this.kick * 0.25;
    const on = !this.requires || this.world.signal(this.requires);
    if (!on || this.cool > 0) return;
    const pl = this.game.player, p = pl.pos;
    const feet = p.y - pl.halfHeight - (pl.radius ?? 0.35);
    if (Math.hypot(p.x - this.pos.x, p.z - this.pos.z) < 1.0 && Math.abs(feet - this.pos.y) < 0.35 && pl.vel.y <= 0.5) {
      // aim from where the player actually stepped on, so the arc always ends at the target
      pl.vel.copy(ballistic(new THREE.Vector3(p.x, feet, p.z), this.target, this.apex)); pl.grounded = false; pl.coyote = 0; pl.groundPlatform = null;
      this.fire(); return;
    }
    for (const c of this.game.cubes) {
      if (this.game.held === c || c.locked || c.dissolving > 0) continue;
      const q = c.pos;
      if (Math.hypot(q.x - this.pos.x, q.z - this.pos.z) < 0.9 && q.y - this.pos.y < 0.9 && q.y > this.pos.y) {
        const v = ballistic(new THREE.Vector3(q.x, q.y - 0.3, q.z), this.target, this.apex);
        c.body.setLinvel({ x: v.x, y: v.y, z: v.z }, true); this.fire(); return;
      }
    }
  }
  fire() { this.cool = 0.6; this.kick = 1; this.launches++; sfx.padLaunch(); }
}

// ---------------------------------------------------------------- breakable wall plug
// A section of wall that blows out when `signal` turns on (WREN's escape hole in the final arena):
// the collider is removed and the slab is replaced by a ragged frame and a scatter of debris.
export class BreachPlug {
  constructor(game, world, min, max, signal) {
    this.game = game; this.world = world; this.signal = signal; this.open = false;
    const R = game.R, c = min.map((v, i) => (v + max[i]) / 2), h = min.map((v, i) => (max[i] - v) / 2);
    this.col = world.physics.createCollider(R.ColliderDesc.cuboid(...h).setTranslation(...c), world.fixedBody);
    world.setMeta(this.col, { kind: 'static', portalable: false, type: 'metal' });
    this.mesh = new THREE.Mesh(new THREE.BoxGeometry(h[0] * 2, h[1] * 2, h[2] * 2), game.materials.metal);
    this.mesh.position.set(...c); world.scene.add(this.mesh);
    this.c = c; this.h = h;
  }
  tick() {
    if (this.open || !this.world.signal(this.signal)) return;
    this.open = true;
    this.world.physics.removeCollider(this.col, true);
    this.mesh.visible = false;
    // debris chunks thrown into the arena, and a scorched ragged rim
    const mat = new THREE.MeshLambertMaterial({ color: 0x3a3634 }); mat.userData.shared = false;
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.2 + Math.random() * 0.5, 0.1 + Math.random() * 0.3, 0.2 + Math.random() * 0.5), mat);
      m.userData.ownMaterial = true;
      m.position.set(this.c[0] - 0.8 - Math.random() * 3, 0.1, this.c[2] + (Math.random() - 0.5) * 4);
      m.rotation.set(Math.random(), Math.random() * 3, Math.random());
      this.world.scene.add(m);
    }
    const rim = new THREE.MeshBasicMaterial({ color: 0xff7a3a }); rim.userData.shared = false;
    for (const [dy, dz, sy, sz] of [[this.h[1], 0, 0.12, this.h[2] * 2.2], [0, this.h[2], this.h[1] * 2, 0.12], [0, -this.h[2], this.h[1] * 2, 0.12]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, sy, sz), rim); m.userData.ownMaterial = true;
      m.position.set(this.c[0] - this.h[0] - 0.02, this.c[1] + dy, this.c[2] + dz); this.world.scene.add(m);
    }
  }
}
