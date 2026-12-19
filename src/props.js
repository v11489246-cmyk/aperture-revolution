// Puzzle elements: cubes, floor buttons, doors, laser emitters/receivers, hard-light bridges,
// purge fields, hazards, triggers, the device pedestal and the exit lift.
import * as THREE from 'three';
import { sfx, loopVolume } from './audio.js';
import { PW, PH } from './portals.js';
import { model } from './assets/models.js';
import { materials } from './assets/materials.js';
import { meshGeometry } from './assets/meshes.js';
import { makeCompanionModel } from './companion.js';

const _snapQ = new THREE.Quaternion();
const _fq = new THREE.Vector3(), _fp = new THREE.Vector3(), _fh = new THREE.Vector3();
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
const UP = new THREE.Vector3(0, 1, 0);
const CUBE_HALF = 0.32;
// collision half-extents per carryable type
const HALF = { standard: [0.32, 0.32, 0.32], redirect: [0.32, 0.32, 0.32], cell: [0.2, 0.34, 0.2], sentry: [0.2, 0.45, 0.17], corrupt: [0.3, 0.3, 0.3], backup: [0.3, 0.3, 0.3] };
// corrupted cores (final boss): each one's eye a different sickly colour
const CORRUPT_EYES = [[255, 90, 220], [255, 140, 40], [120, 255, 240], [255, 60, 60], [200, 120, 255], [255, 230, 80], [150, 255, 90], [255, 255, 255]];
let corruptN = 0;
const CUBE_GEO = {};
function cubeGeometry(type) {
  if (CUBE_GEO[type]) return CUBE_GEO[type];
  const parts = [];
  const h = HALF[type];
  parts.push(new THREE.BoxGeometry(h[0] * 2 - 0.04, h[1] * 2 - 0.04, h[2] * 2 - 0.04));
  if (type === 'standard' || type === 'redirect') {
    // dark rails along all twelve edges (UVs pinned to the texture's dark border)
    const L = h[0] * 2 + 0.02, t = 0.07, o = h[0] - 0.012;
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      for (const [sx, sy, sz, x, y, z] of [[L, t, t, 0, a * o, b * o], [t, L, t, a * o, 0, b * o], [t, t, L, a * o, b * o, 0]]) {
        const r = new THREE.BoxGeometry(sx, sy, sz); r.translate(x, y, z);
        const uv = r.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.02, 0.02);
        parts.push(r);
      }
    }
  }
  const merged = mergeGeos(parts);
  CUBE_GEO[type] = merged;
  return merged;
}
function mergeGeos(list) {
  const out = list.map(g => { const n = g.toNonIndexed(); g.dispose(); return n; });
  const pos = [], nor = [], uv = [];
  for (const g of out) { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array); g.dispose(); }
  const m = new THREE.BufferGeometry();
  m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  m.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  m.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  m.userData.shared = true;
  return m;
}

function v3(a) { return a instanceof THREE.Vector3 ? a.clone() : new THREE.Vector3(a[0], a[1], a[2]); }
function inBox(p, min, max, pad = 0) {
  return p.x > min[0] - pad && p.x < max[0] + pad && p.y > min[1] - pad && p.y < max[1] + pad && p.z > min[2] - pad && p.z < max[2] + pad;
}

// ---------------------------------------------------------------- cubes
export class Cube {
  constructor(game, world, pos, opts = {}) {
    const R = game.R;
    this.game = game; this.world = world;
    this.type = opts.type || 'standard';
    this.half = HALF[this.type] || HALF.standard;
    this.radius = Math.max(...this.half);
    this.home = v3(pos);
    this.homeYaw = opts.yaw || 0;
    this.inside = [false, false];
    this.prev = new THREE.Vector3();
    this.body = world.physics.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(pos[0], pos[1], pos[2])
      .setRotation({ x: 0, y: Math.sin(this.homeYaw / 2), z: 0, w: Math.cos(this.homeYaw / 2) })
      .setCcdEnabled(true).setAngularDamping(0.4).setLinearDamping(0.05).setCanSleep(true));
    this.collider = world.physics.createCollider(R.ColliderDesc.cuboid(...this.half)
      .setDensity(60).setFriction(0.7).setRestitution(0.05)
      .setActiveHooks(R.ActiveHooks.FILTER_CONTACT_PAIRS), this.body);
    world.setMeta(this.collider, { kind: 'cube', owner: this });
    this.mesh = this.makeMesh(game.textures);
    this.clone = this.makeMesh(game.textures);
    this.clone.visible = false;
    this.clipA = new THREE.Plane(); this.clipB = new THREE.Plane();
    world.scene.add(this.mesh, this.clone);
    this.dissolving = 0;
  }
  makeMesh(tex) {
    const g = new THREE.Group();
    if (this.type === 'corrupt' || this.type === 'backup') {
      // a corrupted personality core (final boss) or one of EVELYN's blue-eyed backup cores (3-6):
      // the supplied core shell, scaled to carry, with a glitching eye
      const backup = this.type === 'backup';
      const P = makeCompanionModel({ eye: backup ? 'blue' : 'green', tint: backup ? 0xd5dce6 : 0xcfc8c0, lite: backup });
      if (!backup) {
        const on = CORRUPT_EYES[(this.eyeN ??= corruptN++) % CORRUPT_EYES.length];
        const pal = { on, hot: on.map(v => Math.min(255, v + 60)), dim: on.map(v => Math.round(v * 0.12)), glow: on.map(v => v / 255), hex: (on[0] << 16) | (on[1] << 8) | on[2] };
        P.eye.pal = pal; P.glow.color.setHex(pal.hex);
      }
      P.jet.visible = false;
      P.root.scale.setScalar(0.72); g.add(P.root);
      (this.eyes ||= []).push(P);
      g.userData.mat = null;
      return g;
    }
    if (this.type === 'sentry') {
      // shared model materials can't take per-instance clip planes; sentries are drawn unclipped
      const m = model('sentry'); m.position.y = -0.05; g.add(m);
      g.userData.mat = null; g.userData.lens = m.getObjectByName('lens');
      return g;
    }
    if (this.type === 'standard' || this.type === 'redirect') {
      // the supplied weighted-cube mesh: pale panels, grey bevels, dark trim and glowing emblem rings
      // (a redirection cube is tinted and its rings are red, matching its lens)
      const redirect = this.type === 'redirect';
      const L = (color) => new THREE.MeshLambertMaterial({ color, clippingPlanes: [] });
      const mats = [L(redirect ? 0xd8cbbd : 0xd9dcdb), L(redirect ? 0x8c8378 : 0x8e9597), L(0x2c3336),
        new THREE.MeshBasicMaterial({ color: redirect ? 0xff5a4a : 0x7ff0ff, clippingPlanes: [] })];
      const body = new THREE.Mesh(meshGeometry('cube'), mats);
      body.castShadow = true; body.userData.ownMaterial = true; body.userData.sharedGeo = true;
      // far away (7 m+) the simple textured cube stands in, to keep the triangle count low on slow GPUs
      const farMat = new THREE.MeshLambertMaterial({ map: tex.cube, color: redirect ? 0xd8cbbd : 0xffffff, emissive: 0xffffff, emissiveMap: tex.cubeGlow, emissiveIntensity: redirect ? 0 : 0.9, clippingPlanes: [] });
      const far = new THREE.Mesh(cubeGeometry(this.type), farMat);
      far.userData.ownMaterial = true; far.userData.sharedGeo = true;
      const lod = new THREE.LOD(); lod.addLevel(body, 0); lod.addLevel(far, 7);
      g.add(lod); g.userData.mat = [...mats, farMat];
      if (redirect) {
        // lens on the +Z face shows where a laser will be re-emitted
        const lensMat = mats[3];
        const lens = new THREE.Mesh(LENS_GEO, lensMat);
        lens.rotation.x = Math.PI / 2; lens.position.z = CUBE_HALF + 0.02; lens.userData.ownMaterial = true; lens.userData.sharedGeo = true;
        g.add(lens);
      }
      return g;
    }
    const isCube = this.type !== 'cell';
    const mat = new THREE.MeshLambertMaterial({ map: isCube ? tex.cube : null, color: isCube ? 0xffffff : 0xdfe3e0,
      ...(isCube && { emissive: 0xffffff, emissiveMap: tex.cubeGlow, emissiveIntensity: this.type === 'redirect' ? 0.0 : 0.9 }), clippingPlanes: [] });
    const body = new THREE.Mesh(cubeGeometry(this.type), mat);
    body.castShadow = true; body.userData.ownMaterial = true; body.userData.sharedGeo = true;
    g.add(body); g.userData.mat = mat;
    if (this.type === 'redirect') {
      // lens on the +Z face shows where a laser will be re-emitted
      const lensMat = new THREE.MeshBasicMaterial({ color: 0xff5a4a, clippingPlanes: [] });
      const lens = new THREE.Mesh(LENS_GEO, lensMat);
      lens.rotation.x = Math.PI / 2; lens.position.z = CUBE_HALF + 0.02; lens.userData.ownMaterial = true; lens.userData.sharedGeo = true;
      g.add(lens); g.userData.lensMat = lensMat;
      mat.color.set(0xd8cbbd);
    }
    if (this.type === 'cell') {
      // power cell: glowing core visible through slots
      const coreMat = new THREE.MeshBasicMaterial({ color: 0x6dff9c, clippingPlanes: [] });
      const core = new THREE.Mesh(CELL_CORE, coreMat); core.userData.ownMaterial = true; core.userData.sharedGeo = true;
      g.add(core); g.userData.lensMat = coreMat;
    }
    return g;
  }
  setClip(group, plane) {
    if (!group.userData.mat) return;
    const planes = plane ? [plane] : [];
    [].concat(group.userData.mat).forEach(m => { m.clippingPlanes = planes; });
    if (group.userData.lensMat) group.userData.lensMat.clippingPlanes = planes;
  }
  get pos() { const t = this.body.translation(); return _v.set(t.x, t.y, t.z); }
  forward(out = new THREE.Vector3()) { const r = this.body.rotation(); return out.set(0, 0, 1).applyQuaternion(_q.set(r.x, r.y, r.z, r.w)); }

  tick(dt) {
    const t = this.body.translation();
    this.prev.set(t.x, t.y, t.z);
    if (this.eyes) for (const P of this.eyes) {   // corrupted core: twitchy, glitching eye
      const s = P.eye.state; s.iris = 'jagged'; s.glitch = 0.35 + Math.random() * 0.3; s.bright = 1.3;
      s.lx = Math.sin((this.game.time || 0) * 7 + (this.eyeN || 0)) * 0.6; s.ly = Math.cos((this.game.time || 0) * 5.3) * 0.4;
      P.eye.update(dt);
    }
    const lv = this.body.linvel();
    const vel = new THREE.Vector3(lv.x, lv.y, lv.z);
    let changed = this.funnelIntoPortal(vel, dt);
    // terminal speed, as for the player: an endless floor-to-ceiling portal loop would otherwise
    // speed a cube up until it tunnels through the walls
    if (vel.lengthSq() > 44 * 44) { vel.setLength(44); changed = true; }
    if (changed) this.body.setLinvel(vel, true);
    this.game.portals.updateInside(this, this.prev, [this.prev], this.radius + 0.04, vel, dt);
    if (this.inside[0] || this.inside[1]) this.body.wakeUp();
    // gravity conduits switch gravity off while they hold the cube; restore when released
    if (this.funnel) this.inFunnel = true;
    else if (this.inFunnel) { this.inFunnel = false; this.body.setGravityScale(1, true); }
    // Aim assist: a redirection cube resting upright eases its yaw to the nearest 45°, so a beam
    // set by hand lands on receivers across the room instead of missing by a few degrees.
    if (this.type === 'redirect' && this.game.held !== this && !this.funnel && vel.lengthSq() < 0.04) {
      const r = this.body.rotation();
      _snapQ.set(r.x, r.y, r.z, r.w);
      const upY = 1 - 2 * (r.x * r.x + r.z * r.z);
      if (upY > 0.985) {
        const yaw = new THREE.Euler().setFromQuaternion(_snapQ, 'YXZ').y;
        const goal = Math.round(yaw / (Math.PI / 4)) * (Math.PI / 4);
        if (Math.abs(goal - yaw) > 0.002) {
          const ny = yaw + (goal - yaw) * Math.min(1, dt * 6);
          this.body.setRotation({ x: 0, y: Math.sin(ny / 2), z: 0, w: Math.cos(ny / 2) }, true);
          this.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
        }
      }
    }
    if (this.dissolving > 0) {
      this.dissolving -= dt;
      if (this.dissolving <= 0) this.respawn();
    }
  }
  // Portal funnel for loose cubes. A cube you threw or dropped in the last 3 s that is heading for an
  // open portal is steered towards the middle of the opening, so a near miss goes through instead
  // of bouncing off the rim (not a cube knocked out of your grip). A cube resting half over a floor
  // portal's rim slides in. Held cubes are
  // steered by Game.updateHeld instead. Returns true if `vel` was changed.
  funnelIntoPortal(vel, dt) {
    const sys = this.game.portals;
    if (!sys.linked() || this.game.held === this || this.funnel || this.dissolving > 0) return false;
    const pos = this.prev;
    let changed = false;
    const now = this.game.time || 0;
    for (const p of sys.portals) {
      // never steer a cube straight back into the aperture it has just come out of
      if (this.lastExit && this.lastExit.portal === p.index && now - this.lastExit.t < 1.5) continue;
      const q = p.toLocal(pos, _fq);
      if (q.z < -0.05 || q.z > 6 || Math.abs(q.x) > PW + 2.5 || Math.abs(q.y) > PH + 2.5) continue;
      // inner target box: keeps the whole cube inside the opening
      const ix = Math.max(0.05, PW - this.radius - 0.06), iy = Math.max(0.05, PH - this.radius - 0.1);
      const vn = vel.dot(p.normal);
      if (vn < -0.8 && now - (this.releasedAt ?? -Infinity) < 3) {
        // flying at it: predict where it meets the surface plane (gravity included) and steer
        // the hit point into the inner box when it would land within the catch area around it
        const t = Math.max(0.02, (q.z - this.radius * 0.5) / -vn);
        if (t > 1.6) continue;
        _fp.copy(pos).addScaledVector(vel, t); _fp.y -= 4.9 * t * t;
        const h = p.toLocal(_fp, _fh);
        const catchX = PW + 0.75, catchY = PH + 0.75;
        if (Math.abs(h.x) > catchX || Math.abs(h.y) > catchY) continue;
        const tx = THREE.MathUtils.clamp(h.x, -ix, ix), ty = THREE.MathUtils.clamp(h.y, -iy, iy);
        if (tx === h.x && ty === h.y) continue;
        const k = Math.min(1, dt * 12);
        vel.addScaledVector(p.right, (tx - h.x) / t * k).addScaledVector(p.up, (ty - h.y) / t * k);
        changed = true;
      } else if (p.normal.y > 0.7 && q.z < this.radius + 0.25 && Math.abs(vn) < 1.5) {
        // resting or sliding on a floor portal's rim: nudge it towards the centre so it drops in
        const ex = Math.abs(q.x) - ix, ey = Math.abs(q.y) - iy;
        if ((ex <= 0 && ey <= 0) || ex > this.radius + 0.35 || ey > this.radius + 0.35) continue;
        const k = Math.min(1, dt * 6);
        if (ex > 0) vel.addScaledVector(p.right, -Math.sign(q.x) * (ex * 6 + 0.6) * k);
        if (ey > 0) vel.addScaledVector(p.up, -Math.sign(q.y) * (ey * 6 + 0.6) * k);
        this.body.wakeUp();
        changed = true;
      }
    }
    return changed;
  }
  postStep() {
    const t = this.body.translation();
    const cur = new THREE.Vector3(t.x, t.y, t.z);
    const i = this.game.portals.crossed(this, this.prev, cur);
    if (i === -1) return;
    const sys = this.game.portals, T = sys.teleportMatrix(i), q = sys.teleportQuat(i);
    cur.applyMatrix4(T);
    const r = this.body.rotation();
    const rot = q.clone().multiply(_q.set(r.x, r.y, r.z, r.w));
    const lv = this.body.linvel(), av = this.body.angvel();
    const nlv = new THREE.Vector3(lv.x, lv.y, lv.z).applyQuaternion(q);
    const nav = new THREE.Vector3(av.x, av.y, av.z).applyQuaternion(q);
    // keep the cube within the exit opening
    const j = 1 - i;
    if (sys.portals[j].signedDistance(cur) < this.radius * 1.8) cur.add(sys.clampIntoOpening(j, [cur], this.radius + 0.05));
    this.body.setTranslation(cur, true);
    this.body.setRotation(rot, true);
    this.body.setLinvel(nlv, true);
    this.body.setAngvel(nav, true);
    this.inside[i] = false; this.inside[j] = true;
    this.prev.copy(cur);
    this.lastExit = { portal: j, t: this.game.time || 0 };
    sfx.enterPortal();
  }
  respawn() {
    this.dissolving = 0;
    if (this.game.held === this) this.game.dropHeld();
    this.body.setTranslation(this.home, true);
    this.body.setRotation({ x: 0, y: Math.sin(this.homeYaw / 2), z: 0, w: Math.cos(this.homeYaw / 2) }, true);
    this.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.inside = [false, false];
    this.mesh.visible = true;
  }
  dissolve() {
    if (this.dissolving > 0) return;
    if (this.game.held === this) this.game.dropHeld();
    this.dissolving = 0.8;
    sfx.dissolve();
  }
  render() {
    const t = this.body.translation(), r = this.body.rotation();
    this.mesh.position.set(t.x, t.y, t.z);
    this.mesh.quaternion.set(r.x, r.y, r.z, r.w);
    const fade = this.dissolving > 0 ? this.dissolving / 0.8 : 1;
    this.mesh.scale.setScalar(0.4 + 0.6 * fade);
    const sys = this.game.portals;
    const i = sys.linked() ? (this.inside[0] ? 0 : this.inside[1] ? 1 : -1) : -1;
    if (i === -1) { this.setClip(this.mesh, null); this.clone.visible = false; return; }
    // straddling a portal: clip the original at the entry plane, draw a clipped copy at the exit
    const a = sys.portals[i], b = sys.portals[1 - i];
    this.clipA.setFromNormalAndCoplanarPoint(a.normal, a.pos);
    this.clipB.setFromNormalAndCoplanarPoint(b.normal, b.pos);
    this.setClip(this.mesh, this.clipA);
    this.setClip(this.clone, this.clipB);
    this.mesh.updateMatrix();
    this.clone.matrixAutoUpdate = false;
    this.clone.matrix.copy(sys.teleportMatrix(i, _m)).multiply(this.mesh.matrix);
    this.clone.matrixWorldNeedsUpdate = true;
    this.clone.visible = true;
  }
}

const LENS_GEO = new THREE.CylinderGeometry(0.16, 0.2, 0.08, 14);
const CELL_CORE = (() => { const g = new THREE.CylinderGeometry(0.12, 0.12, 0.6, 10); return g; })();

// ---------------------------------------------------------------- floor button
export class FloorButton {
  constructor(game, world, pos, signal, opts = {}) {
    this.game = game; this.world = world; this.signal = signal;
    this.pos = v3(pos); this.cubeOnly = !!opts.cubeOnly; this.pressed = false;
    const R = game.R;
    const frame = model('floorButton'); frame.position.copy(this.pos);
    // ribbed red pad (sinks when pressed) and three status lights on the collar
    const padGeo = new THREE.CylinderGeometry(0.74, 0.78, 0.12, 24);
    this.top = new THREE.Mesh(padGeo, new THREE.MeshLambertMaterial({ color: 0xc4322a, emissive: 0x2a0503 }));
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.035, 6, 24), this.top.material); rib.rotation.x = Math.PI / 2; rib.position.y = 0.065;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.03, 16), this.top.material); cap.position.y = 0.07;
    this.top.add(rib, cap);
    this.top.userData.ownMaterial = true;
    this.top.position.copy(this.pos).y += 0.26;
    this.lightMat = new THREE.MeshBasicMaterial({ color: 0x5cc8ff }); this.lightMat.userData = {};
    this.lights = new THREE.Group();
    for (let k = 0; k < 3; k++) {
      const a = k * Math.PI * 2 / 3 - Math.PI / 6;
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.06), this.lightMat);
      l.position.set(Math.cos(a) * 0.9, 0.235, Math.sin(a) * 0.9); l.rotation.y = -a + Math.PI / 2;
      this.lights.add(l);
    }
    this.lights.position.copy(this.pos);
    this.lights.children[0].userData.ownMaterial = true;
    world.scene.add(frame, this.top, this.lights);
    const col = world.physics.createCollider(R.ColliderDesc.cylinder(0.11, 1.0).setTranslation(this.pos.x, this.pos.y + 0.11, this.pos.z), world.fixedBody);
    world.setMeta(col, { kind: 'static', portalable: false });
  }
  tick() {
    let down = false;
    for (const c of this.game.cubes) {
      const p = c.pos;
      if (c.dissolving <= 0 && Math.hypot(p.x - this.pos.x, p.z - this.pos.z) < 0.85 && p.y - this.pos.y < 0.9 && p.y > this.pos.y && this.game.held !== c) down = true;
    }
    if (!this.cubeOnly && !down && this.game.coop?.partnerOn(this.pos)) down = true;
    if (!this.cubeOnly && !down) {
      const pl = this.game.player, feet = pl.pos.y - pl.halfHeight - pl.radius;
      if (Math.hypot(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z) < 0.85 && feet - this.pos.y < 0.4 && feet - this.pos.y > -0.1) down = true;
    }
    if (down !== this.pressed) { this.pressed = down; down ? sfx.buttonDown() : sfx.buttonUp(); }
    this.world.signals.set(this.signal, this.pressed || this.world.signals.get(this.signal + ':or') || false);
    const ty = this.pos.y + (this.pressed ? 0.19 : 0.26);
    this.top.position.y += (ty - this.top.position.y) * 0.3;
    this.top.material.emissive.set(this.pressed ? 0x5a0c06 : 0x2a0503);
    this.lightMat.color.set(this.pressed ? 0x49e07a : 0x5cc8ff);
  }
}

// ---------------------------------------------------------------- door
export class Door {
  // axis: 'x' means the doorway spans along X (door faces ±Z); 'z' spans along Z.
  constructor(game, world, pos, opts = {}) {
    this.game = game; this.world = world;
    this.pos = v3(pos); this.axis = opts.axis || 'x';
    this.requires = opts.requires || [];
    this.w = opts.width || 2.4; this.h = opts.height || 3.0;
    this.open = 0; this.isOpen = false; this.locked = !!opts.locked;
    const R = game.R;
    const along = this.axis === 'x' ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
    this.along = along;
    const mat = new THREE.MeshLambertMaterial({ color: 0x8b949a });
    mat.userData = {};
    this.panels = [];
    for (const s of [-1, 1]) {
      const size = this.axis === 'x' ? [this.w / 2, this.h, 0.25] : [0.25, this.h, this.w / 2];
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), mat);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(...(this.axis === 'x' ? [this.w / 2 - 0.1, 0.12, 0.27] : [0.27, 0.12, this.w / 2 - 0.1])), game.materials.dark);
      stripe.position.y = 0.4; mesh.add(stripe);
      world.scene.add(mesh);
      const body = world.physics.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());
      const col = world.physics.createCollider(R.ColliderDesc.cuboid(size[0] / 2, size[1] / 2, size[2] / 2), body);
      world.setMeta(col, { kind: 'door', owner: this });
      this.panels.push({ s, mesh, body });
    }
    // frame + indicator lamps
    const fr = game.materials.trim;
    const t = 0.3;
    const frame = this.axis === 'x'
      ? [[[-this.w / 2 - t / 2, this.h / 2, 0], [t, this.h, 0.5]], [[this.w / 2 + t / 2, this.h / 2, 0], [t, this.h, 0.5]], [[0, this.h + t / 2, 0], [this.w + 2 * t, t, 0.5]]]
      : [[[0, this.h / 2, -this.w / 2 - t / 2], [0.5, this.h, t]], [[0, this.h / 2, this.w / 2 + t / 2], [0.5, this.h, t]], [[0, this.h + t / 2, 0], [0.5, t, this.w + 2 * t]]];
    for (const [p, s] of frame) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(...s), fr);
      m.position.set(this.pos.x + p[0], this.pos.y + p[1], this.pos.z + p[2]);
      world.scene.add(m);
    }
    this.lamps = this.requires.map((_, k) => {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xd8402a }));
      lamp.userData.ownMaterial = true;
      const off = (k - (this.requires.length - 1) / 2) * 0.3;
      lamp.position.copy(this.pos).addScaledVector(along, off).y += this.h + 0.15;
      const n = this.axis === 'x' ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
      lamp.position.addScaledVector(n, 0.28);
      const lamp2 = lamp.clone(); lamp2.position.addScaledVector(n, -0.56);
      lamp.userData.twin = lamp2;
      world.scene.add(lamp, lamp2);
      return lamp;
    });
    this.place();
  }
  place() {
    const e = THREE.MathUtils.smoothstep(this.open, 0, 1);
    for (const p of this.panels) {
      const off = p.s * (this.w / 4 + e * (this.w / 2 - 0.05));
      const wp = this.pos.clone().addScaledVector(this.along, off); wp.y += this.h / 2;
      p.mesh.position.copy(wp);
      p.body.setNextKinematicTranslation(wp);
      if (!this.placedOnce) p.body.setTranslation(wp, true);
    }
    this.placedOnce = true;
  }
  tick(dt) {
    const sigs = this.requires.map(s => this.world.signal(s));
    const want = !this.locked && sigs.every(Boolean);
    if (want !== this.isOpen) { this.isOpen = want; sfx.door(want); }
    this.open = THREE.MathUtils.clamp(this.open + (want ? dt : -dt) * 1.6, 0, 1);
    this.place();
    this.lamps.forEach((l, k) => { const c = sigs[k] ? 0x37b6e8 : 0xd8402a; l.material.color.set(c); l.userData.twin.material = l.material; });
  }
}

// ---------------------------------------------------------------- beam tracing (lasers & bridges)
// Traces a ray through linked portals (and optionally redirection cubes).
// distance along a ray to where it enters an axis-aligned box (Infinity if it misses, 0 if it starts inside)
function slabHit(o, d, mn, mx) {
  let t0 = 0, t1 = Infinity;
  for (const [a, k] of [['x', 0], ['y', 1], ['z', 2]]) {
    if (Math.abs(d[a]) < 1e-9) { if (o[a] < mn[k] || o[a] > mx[k]) return Infinity; continue; }
    let ta = (mn[k] - o[a]) / d[a], tb = (mx[k] - o[a]) / d[a]; if (ta > tb) [ta, tb] = [tb, ta];
    t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) return Infinity;
  }
  return t0;
}
export function traceBeam(game, origin, dir, { kind = 'laser', maxSeg = 8, maxLen = 80 } = {}) {
  const R = game.R, world = game.world, sys = game.portals;
  const segs = [];
  let o = origin.clone(), d = dir.clone().normalize(), up = null;
  let exclude;
  let result = { hit: null, meta: null };
  const pred = (col) => {
    const m = world.getMeta(col);
    if (!m) return false;
    if (m.kind === 'static') return !(kind === 'laser' && m.type === 'glass');
    if (m.kind === 'door') return true;
    if (kind === 'laser') return m.kind === 'cube' || m.kind === 'receiver' || m.kind === 'player';
    return false;
  };
  for (let s = 0; s < maxSeg; s++) {
    const hit = world.physics.castRayAndGetNormal(new R.Ray(o, d), maxLen, true, R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, exclude, undefined, pred);
    exclude = undefined;
    let len = hit ? hit.timeOfImpact : maxLen;
    // a hard-light bridge ends at an emancipation grid (so one aimed down an exit corridor stops at
    // its mouth instead of running out over the stairs)
    if (kind === 'bridge') {
      let cut = Infinity;
      for (const f of world.entities) if (f instanceof PurgeField) cut = Math.min(cut, slabHit(o, d, f.min, f.max));
      if (cut < len) {
        const e2 = o.clone().addScaledVector(d, cut);
        segs.push({ a: o.clone(), b: e2, dir: d.clone() });
        return { segs, hit: null, meta: null, point: e2 };
      }
    }
    const end = o.clone().addScaledVector(d, len);
    segs.push({ a: o.clone(), b: end.clone(), dir: d.clone() });
    if (!hit) break;
    const m = world.getMeta(hit.collider);
    const through = sys.portalAtSurfacePoint(end, hit.collider.handle);
    if (through !== -1) {
      const T = sys.teleportMatrix(through), q = sys.teleportQuat(through);
      o = end.applyMatrix4(T).addScaledVector(sys.portals[1 - through].normal, 0.01);
      d.applyQuaternion(q);
      segs[segs.length - 1].portal = through;
      continue;
    }
    if (kind === 'laser' && m?.kind === 'cube' && m.owner.type === 'redirect' && m.owner.dissolving <= 0) {
      const c = m.owner;
      d = c.forward();
      o = c.pos.clone().addScaledVector(d, CUBE_HALF + 0.02);
      exclude = c.collider;
      c.lit = true;
      continue;
    }
    result = { hit, meta: m, point: end };
    break;
  }
  result.segs = segs;
  return result;
}

export class LaserEmitter {
  constructor(game, world, pos, dir, opts = {}) {
    this.game = game; this.world = world;
    this.origin = v3(pos); this.dir = v3(dir).normalize();
    this.requires = opts.requires || null;
    this.id = 'laser' + Math.random().toString(36).slice(2, 7);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), game.materials.trim);
    housing.position.copy(this.origin).addScaledVector(this.dir, -0.3);
    housing.lookAt(housing.position.clone().add(this.dir));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 6, 16), new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
    ring.position.copy(this.origin); ring.lookAt(this.origin.clone().add(this.dir));
    world.scene.add(housing, ring);
    this.beams = [];
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffd0c8 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false });
    const coreGeo = new THREE.CylinderGeometry(0.018, 0.018, 1, 5, 1, true); coreGeo.translate(0, 0.5, 0);
    const glowGeo = new THREE.CylinderGeometry(0.06, 0.06, 1, 6, 1, true); glowGeo.translate(0, 0.5, 0);
    for (let k = 0; k < 8; k++) {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(coreGeo, coreMat), new THREE.Mesh(glowGeo, glowMat));
      g.visible = false; world.scene.add(g); this.beams.push(g);
    }
    this.hurtCooldown = 0;
  }
  tick(dt) {
    const on = !this.requires || this.world.signal(this.requires);
    if (!on) { this.beams.forEach(b => b.visible = false); this.result = null; return; }
    const r = traceBeam(this.game, this.origin, this.dir, { kind: 'laser' });
    this.result = r;
    if (r.meta?.kind === 'receiver') r.meta.owner.hitThisTick = true;
    if (r.meta?.kind === 'player') {
      const pl = this.game.player;
      const last = r.segs[r.segs.length - 1].dir;
      // push sideways out of the beam and hurt
      const side = new THREE.Vector3().crossVectors(last, UP).normalize();
      if (side.dot(_v.copy(pl.pos).sub(r.point)) < 0) side.negate();
      pl.vel.addScaledVector(side, 30 * dt).addScaledVector(last, 20 * dt);
      this.game.damagePlayer(90 * dt, 'laser');
    }
    let near = Infinity;
    const cam = this.game.camera.position;
    r.segs.forEach((s, k) => {
      const b = this.beams[k]; if (!b) return;
      const len = s.a.distanceTo(s.b);
      b.position.copy(s.a); b.quaternion.setFromUnitVectors(UP, s.dir); b.scale.set(1, len, 1); b.visible = true;
      near = Math.min(near, distToSegment(cam, s.a, s.b));
    });
    for (let k = r.segs.length; k < this.beams.length; k++) this.beams[k].visible = false;
    loopVolume(this.id, 'laser', Math.max(0, 1 - near / 6));
  }
}

export class LaserReceiver {
  constructor(game, world, pos, normal, signal) {
    this.game = game; this.world = world; this.signal = signal;
    this.pos = v3(pos); this.normal = v3(normal).normalize();
    const R = game.R;
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.3), game.materials.trim);
    this.lensMat = new THREE.MeshBasicMaterial({ color: 0x5a1a14 }); this.lensMat.userData = {};
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), this.lensMat);
    lens.rotation.x = Math.PI / 2; lens.position.z = 0.15;
    g.add(base, lens);
    g.position.copy(this.pos); g.lookAt(this.pos.clone().add(this.normal));
    world.scene.add(g);
    const col = world.physics.createCollider(R.ColliderDesc.cuboid(0.45, 0.45, 0.3).setTranslation(this.pos.x, this.pos.y, this.pos.z).setRotation(g.quaternion), world.fixedBody);
    world.setMeta(col, { kind: 'receiver', owner: this });
    this.active = false; this.hitThisTick = false; this.hold = 0;
  }
  preTick() { this.hitThisTick = false; }
  tick(dt) {
    this.hold = this.hitThisTick ? 0.15 : Math.max(0, this.hold - dt);
    const on = this.hold > 0;
    if (on !== this.active) { this.active = on; on ? sfx.activate() : sfx.deactivate(); }
    this.world.signals.set(this.signal, this.active);
    this.lensMat.color.set(this.active ? 0xff6a50 : 0x5a1a14);
  }
}

// ---------------------------------------------------------------- hard-light bridge
export class BridgeEmitter {
  constructor(game, world, pos, dir, up, opts = {}) {
    this.game = game; this.world = world;
    this.origin = v3(pos); this.dir = v3(dir).normalize(); this.up = v3(up).normalize();
    this.requires = opts.requires || null;
    this.id = 'bridge' + Math.random().toString(36).slice(2, 7);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.35, 0.5), game.materials.trim);
    housing.position.copy(this.origin).addScaledVector(this.dir, -0.2).addScaledVector(this.up, -0.12);
    housing.quaternion.setFromRotationMatrix(_m.makeBasis(new THREE.Vector3().crossVectors(this.up, this.dir), this.up, this.dir));
    world.scene.add(housing);
    this.mat = new THREE.MeshBasicMaterial({ map: game.bridgeTex, color: 0x8fdcff, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
    this.segments = [];
    this.signature = '';
  }
  tick(dt) {
    const on = !this.requires || this.world.signal(this.requires);
    let sig = 'off', r = null;
    if (on) {
      r = traceBeam(this.game, this.origin, this.dir, { kind: 'bridge', maxSeg: 4, maxLen: 60 });
      sig = r.segs.map(s => [s.a.x, s.a.y, s.a.z, s.b.x, s.b.y, s.b.z].map(n => n.toFixed(2)).join(',')).join('|');
    }
    if (sig !== this.signature) { this.signature = sig; this.rebuild(r); }
    if (this.mat.map) this.mat.map.offset.y -= dt * 0.25;
    let near = Infinity;
    for (const s of this.segments) near = Math.min(near, distToSegment(this.game.camera.position, s.a, s.b));
    loopVolume(this.id, 'bridge', Math.max(0, 1 - near / 8));
  }
  rebuild(r) {
    const R = this.game.R, world = this.world;
    for (const s of this.segments) { world.scene.remove(s.mesh); s.mesh.geometry.dispose(); world.meta.delete(s.col.handle); world.physics.removeCollider(s.col, false); }
    this.segments = [];
    if (!r) return;
    let up = this.up.clone();
    for (const s of r.segs) {
      const len = s.a.distanceTo(s.b);
      if (len > 0.05) {
        const right = new THREE.Vector3().crossVectors(up, s.dir).normalize();
        const basis = _m.makeBasis(right, up, s.dir);
        const q = new THREE.Quaternion().setFromRotationMatrix(basis);
        const mid = s.a.clone().add(s.b).multiplyScalar(0.5).addScaledVector(up, -0.03);
        const col = world.physics.createCollider(R.ColliderDesc.cuboid(1.0, 0.03, len / 2).setTranslation(mid.x, mid.y, mid.z).setRotation(q).setFriction(0.9), world.fixedBody);
        world.setMeta(col, { kind: 'bridge' });
        const geo = new THREE.PlaneGeometry(2.0, len);
        geo.rotateX(-Math.PI / 2);
        const uv = geo.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setY(k, uv.getY(k) * len / 2);
        const mesh = new THREE.Mesh(geo, this.mat);
        mesh.position.copy(mid).addScaledVector(up, 0.03); mesh.quaternion.copy(q);
        mesh.renderOrder = 4;
        world.scene.add(mesh);
        this.segments.push({ mesh, col, a: s.a, b: s.b });
      }
      if (s.portal !== undefined) up.applyQuaternion(this.game.portals.teleportQuat(s.portal));
    }
  }
}

// ---------------------------------------------------------------- purge field (removes portals, dissolves cubes)
export class PurgeField {
  // opts.when: active only while that signal is on; opts.unless: active only while it is off
  constructor(game, world, min, max, opts = {}) {
    this.game = game; this.world = world; this.min = min; this.max = max;
    this.when = opts.when || null; this.unless = opts.unless || null;
    const sx = max[0] - min[0], sy = max[1] - min[1], sz = max[2] - min[2];
    const thinX = sx < sz;
    const geo = new THREE.PlaneGeometry(thinX ? sz : sx, sy);
    if (thinX) geo.rotateY(Math.PI / 2);
    this.mesh = new THREE.Mesh(geo, game.fieldMaterial);
    this.mesh.position.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
    this.mesh.renderOrder = 6;
    world.scene.add(this.mesh);
    this.id = 'field' + Math.random().toString(36).slice(2, 7);
    this.wasIn = false;
  }
  tick() {
    const active = (!this.when || this.world.signal(this.when)) && (!this.unless || !this.world.signal(this.unless));
    this.mesh.visible = active;
    if (!active) { this.wasIn = false; loopVolume(this.id, 'field', 0); return; }
    const pl = this.game.player;
    const inside = inBox(pl.pos, this.min, this.max, pl.radius);
    if (inside && !this.wasIn && (this.game.portals.portals[0].placed || this.game.portals.portals[1].placed)) {
      this.game.portals.closeAll();
    }
    this.wasIn = inside;
    for (const c of this.game.cubes) if (inBox(c.pos, this.min, this.max, 0.2)) c.dissolve();
    const d = this.mesh.position.distanceTo(this.game.camera.position);
    loopVolume(this.id, 'field', Math.max(0, 1 - d / 7) * 0.6);
  }
}

// ---------------------------------------------------------------- volumes
export class Hazard {
  constructor(game, world, min, max, opts = {}) {
    this.game = game; this.min = min; this.max = max;
    if (opts.visual !== false) {
      const geo = new THREE.PlaneGeometry(max[0] - min[0], max[2] - min[2]); geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, game.coolantMaterial);
      mesh.position.set((min[0] + max[0]) / 2, max[1] - 0.15, (min[2] + max[2]) / 2);
      world.scene.add(mesh);
    }
  }
  tick() {
    if (inBox(this.game.player.pos, this.min, this.max)) this.game.killPlayer('coolant');
    for (const c of this.game.cubes) if (inBox(c.pos, this.min, this.max)) c.respawn();
  }
}

export class Trigger {
  constructor(game, min, max, onEnter, { once = true } = {}) {
    this.game = game; this.min = min; this.max = max; this.onEnter = onEnter; this.once = once; this.done = false; this.was = false;
  }
  tick() {
    if (this.done) return;
    const is = inBox(this.game.player.pos, this.min, this.max);
    if (is && !this.was) { this.onEnter(this.game); if (this.once) this.done = true; }
    this.was = is;
  }
}

// Device pedestal: walking up to it grants the portal device.
export class Pedestal {
  constructor(game, world, pos, o = {}) {
    this.game = game; this.pos = v3(pos); this.taken = false; this.upgrade = !!o.upgrade;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 1.0, 16), game.materials.trim);
    base.position.copy(this.pos).y += 0.5;
    this.device = makeDeviceModel();
    this.device.scale.setScalar(1.8);
    this.device.position.copy(this.pos).y += 1.25;
    world.scene.add(base, this.device);
  }
  tick(dt) {
    if (this.taken) return;
    // show the HD device model on the pedestal once it has loaded (the procedural rig until then)
    if (!this.hd && this.game.hdDevice) {
      this.hd = true;
      // centred on its own bounding box so it spins in place just above the pedestal top
      const inner = this.game.hdDevice.clone(true); inner.scale.setScalar(1.9);
      const c = new THREE.Box3().setFromObject(inner).getCenter(new THREE.Vector3());
      inner.position.sub(c);
      const m = new THREE.Group(); m.add(inner);
      m.position.copy(this.device.position); m.rotation.copy(this.device.rotation);
      this.device.parent.remove(this.device); this.device = m;
      this.game.world.scene.add(m);
      this.lift = 1.5;
    }
    // the shell's PBR material needs the same reflections as in the hand
    if (this.hd && !this.envSet && this.game.vmScene?.environment) {
      this.envSet = true;
      this.device.traverse(o => { if (o.isMesh && o.material?.isMeshStandardMaterial) { o.material.envMap = this.game.vmScene.environment; o.material.needsUpdate = true; } });
    }
    this.device.rotation.y += dt;
    this.device.position.y = this.pos.y + (this.lift || 1.25) + Math.sin(performance.now() / 500) * 0.05;
    if (this.game.player.pos.distanceTo(_v.copy(this.pos).setY(this.game.player.pos.y)) < 1.2) {
      this.taken = true;
      this.device.visible = false;
      if (this.upgrade) this.game.upgradeGun(); else this.game.giveGun();
    }
  }
}

// Exit lift: a glass tube; stepping inside completes the chamber.
export class ExitLift {
  constructor(game, world, pos) {
    this.game = game; this.pos = v3(pos); this.used = false;
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 3.2, 20, 1, true, 0.6, Math.PI * 2 - 1.2), game.materials.glass);
    glass.position.copy(this.pos).y += 1.6; glass.rotation.y = Math.PI;
    glass.renderOrder = 5;
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.12, 20), game.materials.trim);
    floor.position.copy(this.pos).y += 0.06;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.04, 6, 32), new THREE.MeshBasicMaterial({ color: 0x8fe6ff }));
    ring.rotation.x = Math.PI / 2; ring.position.copy(this.pos).y += 3.1;
    world.scene.add(glass, floor, ring);
    const R = game.R;
    const col = world.physics.createCollider(R.ColliderDesc.cylinder(0.06, 1.35).setTranslation(this.pos.x, this.pos.y + 0.06, this.pos.z), world.fixedBody);
    world.setMeta(col, { kind: 'static', portalable: false });
  }
  tick() {
    if (this.used) return;
    const p = this.game.player.pos;
    if (Math.hypot(p.x - this.pos.x, p.z - this.pos.z) < 0.8 && Math.abs(p.y - this.pos.y - 1) < 1.2) {
      this.used = true;
      this.game.completeChamber();
    }
  }
}

// Cube dispenser tube on the ceiling (visual) + respawn point for its cube.
export class Dropper {
  constructor(game, world, pos, opts = {}) {
    if (opts.visual === false) return;
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.2, 16, 1, true), game.materials.glass);
    tube.position.set(pos[0], pos[1], pos[2]);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.3, 16), game.materials.trim);
    cap.position.set(pos[0], pos[1] + 0.7, pos[2]);
    world.scene.add(tube, cap);
  }
  tick() {}
}

export function makeDeviceModel() {
  // Original handheld "Displacement Rig": white shell, dark core, glowing emitter coil.
  const g = new THREE.Group();
  const white = new THREE.MeshLambertMaterial({ color: 0xeef0ee });
  const dark = new THREE.MeshLambertMaterial({ color: 0x2a3136 });
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.095, 0.42, 12), white); shell.rotation.x = Math.PI / 2;
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.46, 10), dark); core.rotation.x = Math.PI / 2; core.position.y = 0.03;
  const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.1, 12), dark); muzzle.rotation.x = Math.PI / 2; muzzle.position.z = -0.25;
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.016, 6, 18), new THREE.MeshBasicMaterial({ color: 0x7fd0ff })); coil.position.z = -0.29;
  coil.name = 'coil';
  const prongs = new THREE.Group();
  for (const a of [0, 2.1, 4.2]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.12), dark); p.position.set(Math.cos(a) * 0.075, Math.sin(a) * 0.075, -0.32); prongs.add(p); }
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.15, 0.07), dark); grip.position.set(0, -0.11, 0.1); grip.rotation.x = 0.35;
  const barrel = new THREE.Group(); barrel.name = 'barrel';
  barrel.add(muzzle, coil, prongs);
  g.add(shell, core, barrel, grip);
  return g;
}

export function distToSegment(p, a, b) {
  const ab = _v.copy(b).sub(a); const l2 = ab.lengthSq();
  const t = l2 > 0 ? THREE.MathUtils.clamp(new THREE.Vector3().copy(p).sub(a).dot(ab) / l2, 0, 1) : 0;
  return new THREE.Vector3().copy(a).addScaledVector(ab, t).distanceTo(p);
}

export { PW, PH };
