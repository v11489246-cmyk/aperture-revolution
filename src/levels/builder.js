// Builder: the vocabulary chambers are written in. Every method takes plain data (arrays,
// numbers, strings, objects), so a chamber definition is just a list of [method, ...args]
// operations (see interpreter.js). Coordinates: metres, +Y up; yaw 0 faces -Z.
import { Companion } from '../companion.js';
import { BossCore } from '../boss.js';
import { PellBot } from '../pell.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Cube, FloorButton, Door, LaserEmitter, LaserReceiver, BridgeEmitter, PurgeField, Hazard, Trigger, Pedestal, ExitLift, Dropper } from '../props.js';
import { MovingPlatform, GravityConduit, OrbLauncher, OrbCatcher, PedestalSwitch, Logic, Socket, Sentry, LaunchPad, BreachPlug } from '../mechanics.js';
import { model, collectAnimated } from '../assets/models.js';
import { libModel, libInfo } from '../library.js';
import { signTexture } from '../textures.js';
import { runAction } from './actions.js';
import { Elevator, ArrivalLift, makeCar } from '../elevator.js';
import { Crusher, Crumble, FallingFloor, SteamJet, SpringRing } from '../traps.js';
import { gelSystem, GelDispenser } from '../gels.js';
import { DirectorateArm, CoreCradle, Incinerator } from '../directorate.js';
import { PneumaticTube } from '../tubes.js';
import { loopAt } from '../audio.js';

export const T = 0.5; // wall thickness

export class Builder {
  constructor(game, world, def) {
    this.game = game; this.world = world; this.def = def;
    world.animated = world.animated || [];
  }

  // corners may be given in any order
  box(a, b, type = 'metal', opts) { this.world.box(a.map((v, i) => Math.min(v, b[i])), a.map((v, i) => Math.max(v, b[i])), type, opts); }

  // Rotated static box (angled panels). rot: Euler angles in radians.
  rbox(center, size, rot, type = 'white') {
    const R = this.game.R, w = this.world;
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot));
    const col = w.physics.createCollider(R.ColliderDesc.cuboid(size[0] / 2, size[1] / 2, size[2] / 2)
      .setTranslation(...center).setRotation(q).setFriction(0.8), w.fixedBody);
    w.setMeta(col, { kind: 'static', portalable: type === 'white' || type === 'wfloor', type });
    const g = new THREE.BoxGeometry(...size);
    const uv = g.attributes.uv, n = g.attributes.normal;
    for (let i = 0; i < uv.count; i++) {
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
      const su = ax > 0.5 ? size[2] : size[0], sv = ay > 0.5 ? size[2] : size[1];
      uv.setXY(i, uv.getX(i) * su * 0.5, uv.getY(i) * sv * 0.5);
    }
    const m = new THREE.Mesh(g, this.game.materials[type === 'white' ? 'white' : type]);
    m.position.set(...center); m.quaternion.copy(q);
    w.scene.add(m);
  }

  // Circular arena: a ring wall of `n` straight segments round `c` (radius r, height h), alternating
  // portal panels and metal, with stepped tiers at its foot, a band of light panels near the top, and gaps
  // (angles in radians, 0 = +z/south, PI = -z/north; width in metres) left open for doors. Every piece is a
  // real collider; the geometry is batched with the rest of the level (world.batches), so the whole ring
  // costs a few draw calls.
  arenaRing(c, { r = 24, h = 14, n = 40, gaps = [], tiers = 3, tierStep = 0.55, tierDepth = 1.4, types = ['white', 'metal'], detail = false, ceil = null } = {}) {
    const w = this.world, R = this.game.R;
    const seg = (cx, cy, cz, sx, sy, sz, yaw, type, collide = true) => {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0));
      if (collide) {
        const col = w.physics.createCollider(R.ColliderDesc.cuboid(sx / 2, sy / 2, sz / 2).setTranslation(cx, cy, cz).setRotation(q).setFriction(0.8), w.fixedBody);
        w.setMeta(col, { kind: 'static', portalable: type === 'white', type });
      }
      const g = new THREE.BoxGeometry(sx, sy, sz), uv = g.attributes.uv, nn = g.attributes.normal;
      for (let i = 0; i < uv.count; i++) {
        const ax = Math.abs(nn.getX(i)), ay = Math.abs(nn.getY(i));
        const su = ax > 0.5 ? sz : sx, sv = ay > 0.5 ? sz : sy;
        uv.setXY(i, uv.getX(i) * su * 0.5, uv.getY(i) * sv * 0.5);
      }
      g.applyQuaternion(q); g.translate(cx, cy, cz);
      const mat = type === 'light' ? 'lightPanel' : type;
      (w.batches[mat + '|' + Math.floor(cz / 24)] ||= []).push(g);
    };
    const span = (Math.PI * 2) / n, chord = 2 * r * Math.sin(span / 2) + 0.12;
    const inGap = (a, rad) => gaps.some(([ga, gw]) => { let d = Math.atan2(Math.sin(a - ga), Math.cos(a - ga)); return Math.abs(d) * rad < gw / 2 + chord / 2 - 0.05; });
    for (let i = 0; i < n; i++) {
      const a = i * span, sa = Math.sin(a), ca = Math.cos(a);
      if (inGap(a, r)) continue;
      const P = (rad, y) => [c[0] + sa * rad, y, c[2] + ca * rad];
      const [x, , z] = P(r + 0.3, 0);
      seg(x, c[1] + h / 2, z, chord, h, 0.6, a, types[i % types.length]);
      // a band of light panels and a dark ledge under it, two thirds of the way up
      const [lx, , lz] = P(r - 0.02, 0);
      seg(lx, c[1] + h * 0.7, lz, chord * 0.8, 0.18, 0.06, a, 'light', false);
      const [kx, , kz] = P(r - 0.25, 0);
      seg(kx, c[1] + h * 0.7 - 0.22, kz, chord, 0.2, 0.5, a, 'trim');
      // stepped tiers at the foot of the wall (the arena's terraces)
      for (let t = 0; t < tiers; t++) {
        const r1 = r - t * tierDepth, r0 = r1 - tierDepth, rm = (r0 + r1) / 2, top = (tiers - t) * tierStep;
        const [tx, , tz] = P(rm, 0);
        seg(tx, c[1] + top / 2, tz, 2 * r1 * Math.sin(span / 2) + 0.12, top, tierDepth, a, t % 2 ? 'metal' : 'trim');
        if (detail) { const [ex, , ez] = P(r0 + 0.03, 0); seg(ex, c[1] + top - 0.03, ez, 2 * r0 * Math.sin(span / 2) + 0.12, 0.06, 0.08, a, 'lightWarm', false); }
      }
      if (!detail) continue;
      // pillars at the joints, a second light band low down, a cornice and a balcony rail
      const aj = a + span / 2, sj = Math.sin(aj), cj = Math.cos(aj), J = (rad) => [c[0] + sj * rad, c[2] + cj * rad];
      if (!inGap(aj, r)) {
        const [px, pz] = J(r - 0.05); seg(px, c[1] + h / 2, pz, 0.36, h, 0.3, aj, 'trim', false);
        const [bx, bz] = J(r - 0.46); seg(bx, c[1] + h * 0.7 + 0.55, bz, 0.08, 1.0, 0.08, aj, 'trim', false);
      }
      const [lx2, , lz2] = P(r - 0.02, 0); seg(lx2, c[1] + h * 0.32, lz2, chord * 0.6, 0.1, 0.05, a, 'lightWarm', false);
      const [cx2, , cz2] = P(r - 0.35, 0); seg(cx2, c[1] + h - 0.3, cz2, chord, 0.6, 0.7, a, 'metal', false);
      const [rx, , rz] = P(r - 0.46, 0); seg(rx, c[1] + h * 0.7 + 1.0, rz, chord, 0.06, 0.06, a, 'trim', false);
      const [mx, , mz] = P(r - 0.46, 0); seg(mx, c[1] + h * 0.7 + 0.55, mz, chord, 0.04, 0.04, a, 'trim', false);
    }
    if (!detail) return;
    const y = c[1], top = y + h - 0.02;
    // ceiling: radial beams from a central ring out to the wall, and two rings of light strips
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2, len = r - 3.2, mid = 3.2 + len / 2;
      seg(c[0] + Math.sin(a) * mid, top - 0.35, c[2] + Math.cos(a) * mid, 0.4, 0.7, len, a, 'metal', false);
    }
    for (const [rad, k, m] of [[3.2, 24, 'metal'], [9, 36, 'lightPanel'], [17, 56, 'lightPanel']]) {
      const sp = Math.PI * 2 / k, ch = 2 * rad * Math.sin(sp / 2) + 0.05;
      for (let i = 0; i < k; i++) {
        const a = (i + 0.5) * sp;
        if (m !== 'metal' && i % 4 === 3) continue;   // gaps where the beams cross
        seg(c[0] + Math.sin(a) * rad, top - (m === 'metal' ? 0.5 : 0.04), c[2] + Math.cos(a) * rad, ch, m === 'metal' ? 1.0 : 0.06, m === 'metal' ? 0.5 : 0.5, a, m, false);
      }
    }
    // floor: inlaid rings and radial lines
    for (const [rad, m, wd] of [[6, 'trim', 0.18], [12, 'lightWarm', 0.08], [12.4, 'trim', 0.18], [19, 'trim', 0.18]]) {
      const k = Math.round(rad * 5), sp = Math.PI * 2 / k, ch = 2 * rad * Math.sin(sp / 2) + 0.03;
      for (let i = 0; i < k; i++) {
        const a = (i + 0.5) * sp; if (inGap(a, rad) && rad > 15) continue;
        seg(c[0] + Math.sin(a) * rad, y + 0.006, c[2] + Math.cos(a) * rad, ch, 0.012, wd, a, m, false);
      }
    }
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2 + Math.PI / 8, len = 6.2, mid = 6.2 + len / 2;
      seg(c[0] + Math.sin(a) * mid, y + 0.006, c[2] + Math.cos(a) * mid, 0.14, 0.012, len, a, 'trim', false);
    }
  }

  // Wall slab along an axis with door gaps. `type` may be a string or height bands [{from,to,t}].
  wall(axis, plane, side, a0, a1, y0, y1, type, gaps = []) {
    if (type === null || type === undefined) return;
    const bands = typeof type === 'string' ? [{ from: y0, to: y1, t: type }] : type.map(b => ({ from: Math.max(y0, b.from), to: Math.min(y1, b.to), t: b.t }));
    const p0 = side < 0 ? plane - T : plane, p1 = side < 0 ? plane : plane + T;
    const mk = (s0, s1, h0, h1, t) => {
      if (s1 - s0 < 1e-3 || h1 - h0 < 1e-3) return;
      if (axis === 'x') this.box([s0, h0, p0], [s1, h1, p1], t);
      else this.box([p0, h0, s0], [p1, h1, s1], t);
    };
    const sorted = [...gaps].sort((g1, g2) => g1.c - g2.c);
    for (const b of bands) {
      let cur = a0;
      for (const g of sorted) {
        const g0 = g.c - g.w / 2, g1 = g.c + g.w / 2;
        const gy0 = g.y0 ?? y0, gy1 = g.y1 ?? (gy0 + 3);
        mk(cur, g0, b.from, b.to, b.t);
        mk(g0, g1, b.from, Math.min(b.to, gy0), b.t);
        mk(g0, g1, Math.max(b.from, gy1), b.to, b.t);
        cur = g1;
      }
      mk(cur, a1, b.from, b.to, b.t);
    }
  }

  // Room interior x0..x1, y0..y1, z0..z1. Walls n (z0), s (z1), w (x0), e (x1). null skips a side.
  hall({ x, y, z, floor = 'floor', ceil = 'metal', n = 'metal', s = 'metal', w = 'metal', e = 'metal', gaps = {} }) {
    const [x0, x1] = x, [y0, y1] = y, [z0, z1] = z;
    if (ceil) (this.world.halls ||= []).push({ x0, x1, y0, y1, z0, z1 });   // companion rails run along roofed halls
    if (floor) this.box([x0 - T, y0 - T, z0 - T], [x1 + T, y0, z1 + T], floor);
    if (ceil) this.box([x0 - T, y1, z0 - T], [x1 + T, y1 + T, z1 + T], ceil);
    this.wall('x', z0, -1, x0 - T, x1 + T, y0, y1, n, gaps.n);
    this.wall('x', z1, +1, x0 - T, x1 + T, y0, y1, s, gaps.s);
    this.wall('z', x0, -1, z0, z1, y0, y1, w, gaps.w);
    this.wall('z', x1, +1, z0, z1, y0, y1, e, gaps.e);
  }

  // Coolant pit: floor, dark surface and a lethal volume between x/z bounds, surface at y.
  pit(x, z, y = -5) {
    this.box([x[0], y - 0.5, z[0]], [x[1], y, z[1]], 'floor');
    this.box([x[0], y, z[0]], [x[1], y + 0.4, z[1]], 'dark', { noCollide: true });
    this.hazard([x[0], y - 1, z[0]], [x[1], y + 2.8, z[1]]);
  }

  lamp(x, y, z, sx = 1.6, sz = 0.4) { this.box([x - sx / 2, y - 0.06, z - sz / 2], [x + sx / 2, y, z + sz / 2], 'light', { noCollide: true }); }
  light(pos, color = 0xdfe8ff, intensity = 30, dist = 18) {
    const th = this.game.themeDef;
    // themed chambers tint white lamps towards the area's lamp colour
    if (th && color === 0xdfe8ff) color = th.lamp;
    const l = this.world.pointLight(color, intensity, dist, new THREE.Vector3(...pos));
    if (l && th?.flicker) (this.world.flicker ||= []).push({ l, base: intensity, amount: th.flicker, seed: Math.random() * 100 });
    return l;
  }
  sign(pos, rotY) {
    const d = this.def;
    const tex = signTexture([d.code, d.name.toUpperCase(), (d.areaLabel || 'HALCYON OPTICS ANNEX').toUpperCase(), 'CHAMBER ' + d.number + ' / ' + d.total]);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshLambertMaterial({ map: tex }));
    m.userData.ownMaterial = true;
    m.material.userData.ownMap = true;
    m.position.set(...pos); m.rotation.y = rotY;
    this.world.scene.add(m);
  }

  // ---- props and mechanics
  cube(pos, opts) { const c = new Cube(this.game, this.world, pos, opts); this.game.cubes.push(c); return c; }
  sentry(pos, opts = {}) { const s = new Sentry(this.game, this.world, pos, opts); this.game.cubes.push(s); return s; }
  button(pos, signal, opts) { return this.world.addEntity(new FloorButton(this.game, this.world, pos, signal, opts)); }
  door(pos, opts) { return this.world.addEntity(new Door(this.game, this.world, pos, opts)); }
  laser(pos, dir, opts) { return this.world.addEntity(new LaserEmitter(this.game, this.world, pos, dir, opts)); }
  receiver(pos, normal, signal) { const r = new LaserReceiver(this.game, this.world, pos, normal, signal); this.game.receivers.push(r); return this.world.addEntity(r); }
  bridge(pos, dir, up, opts) { return this.world.addEntity(new BridgeEmitter(this.game, this.world, pos, dir, up, opts)); }
  field(min, max, opts) { return this.world.addEntity(new PurgeField(this.game, this.world, min, max, opts)); }
  hazard(min, max, opts) { return this.world.addEntity(new Hazard(this.game, this.world, min, max, opts)); }
  platform(opts) { return this.world.addEntity(new MovingPlatform(this.game, this.world, opts)); }
  conduit(pos, dir, opts) { return this.world.addEntity(new GravityConduit(this.game, this.world, pos, dir, opts)); }
  orb(pos, dir, opts) { return this.world.addEntity(new OrbLauncher(this.game, this.world, pos, dir, opts)); }
  catcher(pos, normal, signal) { return this.world.addEntity(new OrbCatcher(this.game, this.world, pos, normal, signal)); }
  switch(pos, signal, opts) { return this.world.addEntity(new PedestalSwitch(this.game, this.world, pos, signal, opts)); }
  launchPad(pos, target, opts) { return this.world.addEntity(new LaunchPad(this.game, this.world, pos, target, opts)); }
  logic(opts) { return this.world.addEntity(new Logic(this.game, this.world, opts)); }
  // a wall section that blows out when `signal` turns on
  breachWall(min, max, signal) { return this.world.addEntity(new BreachPlug(this.game, this.world, min, max, signal)); }
  // PELL, who hides from KESTREL: pell(pos, { hide: [x,y,z], yaw })
  pell(pos, opts) { return this.world.addEntity(new PellBot(this.game, this.world, pos, opts)); }
  // final boss (src/boss.js): one per chamber, reachable as game.boss
  boss(opts) { return this.world.addEntity(new BossCore(this.game, this.world, opts)); }
  socket(pos, signal) { return this.world.addEntity(new Socket(this.game, this.world, pos, signal)); }
  // device pedestal; { upgrade: true } is the red-aperture upgrade at the start of chapter 2
  pedestal(pos, opts) { return this.world.addEntity(new Pedestal(this.game, this.world, pos, opts)); }
  // exit elevator: doors open as you come, close, and it rides up (opts.yaw aims the doors; default +Z)
  exit(pos, opts) { return this.world.addEntity(new Elevator(this.game, this.world, pos, opts)); }
  // arrival elevator: the level opens with you riding up into it (doors face -Z unless opts.yaw)
  arrivalLift(pos, opts) { return this.world.addEntity(new ArrivalLift(this.game, this.world, pos, opts)); }
  dropper(pos) { const m = model('dropper'); m.position.set(...pos); this.world.scene.add(m); return this.world.addEntity(new Dropper(this.game, this.world, pos, { visual: false })); }

  // hydraulic crusher: footprint/travel box, { period, phase, height }
  crusher(min, max, opts) { return this.world.addEntity(new Crusher(this.game, this.world, min, max, opts)); }
  // ruptured steam line venting on a cycle: { period, phase, on, dps, off: signal that shuts it, push }
  springRing(center, opts) { return this.world.addEntity(new SpringRing(this.game, this.world, center, opts)); }
  steam(min, max, opts) { return this.world.addEntity(new SteamJet(this.game, this.world, min, max, opts)); }
  // a printed notice on a wall (warning signs, maintenance notes): up to four lines
  notice(pos, rotY, lines, size = 1.0) {
    const tex = signTexture(lines.concat(['', '', '', '']).slice(0, 4));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshLambertMaterial({ map: tex }));
    m.userData.ownMaterial = true; m.material.userData.ownMap = true;
    m.position.set(...pos); m.rotation.y = rotY; this.world.scene.add(m);
    return m;
  }
  // a floor slab that gives way shortly after you step on it: { delay }
  fallingFloor(min, max, opts) { return this.world.addEntity(new FallingFloor(this.game, this.world, min, max, opts)); }
  // the old facility falling apart: { area: [min, max], every, avoid: [[min, max]...], shake }
  crumble(opts) { return this.world.addEntity(new Crumble(this.game, this.world, opts)); }
  // EVELYN's ceiling arm (mount = ceiling point) and the transfer cradle under it
  directorateArm(mount, opts) { return (this.dirArm = this.world.addEntity(new DirectorateArm(this.game, this.world, mount, opts))); }
  incinerator(pos, opts = {}) { return this.world.addEntity(new Incinerator(this.game, this.world, pos, opts)); }
  cradle(pos, opts = {}) { return this.world.addEntity(new CoreCradle(this.game, this.world, pos, { arm: this.dirArm, ...opts })); }

  // gels: pre-painted patch on an axis-aligned face ('jump' | 'speed' | 'portal'), normal n
  gel(type, min, max, n = [0, 1, 0]) { return gelSystem(this.game, this.world).rect(type, min, max, n); }
  // gel dispenser: pours blobs along dir; { requires, rate, speed, spread }
  gelPipe(type, pos, dir, opts) { return this.world.addEntity(new GelDispenser(this.game, this.world, type, pos, dir, opts)); }

  // pneumatic transport tube: points [[x,y,z]...] from intake mouth to outlet; { speed, exitSpeed, requires, signal, hold }
  tube(points, opts) { return this.world.addEntity(new PneumaticTube(this.game, this.world, points, opts)); }

  // ambient sound source (distant machinery, dripping, wind): loop kind at pos, fades out over `range`
  ambient(kind, pos, vol = 0.5, range = 22) {
    const p = new THREE.Vector3(...pos), id = 'amb' + (this.world.entities.length) + kind;
    return this.world.addEntity({ tick: () => loopAt(id, kind, p, Math.max(0, 1 - this.game.camera.position.distanceTo(p) / range) * vol) });
  }

  // ---- triggers (data actions, see actions.js)
  on(min, max, action, opts) { return this.world.addEntity(new Trigger(this.game, min, max, g => runAction(g, action), opts)); }
  // run an action once, the first time `signal` turns on
  when(signal, action) {
    const game = this.game, world = this.world;
    return world.addEntity({ done: false, tick() { if (!this.done && world.signal(signal)) { this.done = true; runAction(game, action); } } });
  }
  say(min, max, key) { return this.on(min, max, { say: key }); }
  checkpoint(min, max, spawn) { return this.on(min, max, { checkpoint: spawn }); }
  // A hidden room: entering it counts the secret once per save.
  secret(id, min, max) { return this.on(min, max, { secret: id }); }
  // Archive log: a floating data slate; touching it records the log and plays it.
  log(id, pos) {
    const slate = model('dataSlate'); slate.position.set(...pos); this.world.scene.add(slate);
    const light = this.world.pointLight(0x8ff2ff, 4, 4, new THREE.Vector3(pos[0], pos[1] + 0.5, pos[2]));
    let taken = false;
    return this.world.addEntity({ tick: (dt) => {
      if (taken) return;
      slate.rotation.y += dt; slate.position.y = pos[1] + 0.9 + Math.sin(performance.now() / 600) * 0.06;
      const p = this.game.player.pos;
      if (Math.hypot(p.x - pos[0], p.z - pos[2]) < 0.9 && Math.abs(p.y - pos[1] - 0.8) < 1.3) {
        taken = true; slate.visible = false; if (light) light.visible = false;
        this.game.foundLog(id);
      }
    } });
  }

  // ---- decoration
  // decor(name, pos, yaw, {args, scale, collide:[hx,hy,hz], light:[color,intensity,dist,dy]})
  // Names starting 'lib:' come from the underground model library (src/library.js); they bring their own
  // collision primitives (opts.collide: false to skip) and glTF animation clips (opts.clip: name, 'all' or
  // false; default the first clip, started at a random phase).
  decor(name, pos, yaw = 0, opts = {}) {
    const isLib = name.startsWith('lib:');
    // damage effects (src/ambience.js): leaks drip onto puddles; damaged wiring and cabinets spark
    // (deterministically about half of the cabinets, so not every box crackles)
    const w = this.world, hash = Math.abs(Math.sin(pos[0] * 12.9 + pos[2] * 78.2)) % 1;
    if (name === 'puddle' || name === 'lib:puddle_leak') (w.dripSources ||= []).push([pos[0], pos[1] + 0.3, pos[2]]);
    if (name === 'hangingWires') (w.sparkSources ||= []).push([pos[0], pos[1] - 1.5, pos[2]]);
    if ((name === 'lib:junction_box' || name === 'lib:breaker_panel' || name === 'lib:broken_light_fixture' || name === 'brokenPanel') && hash < 0.5)
      (w.sparkSources ||= []).push([pos[0], pos[1] + (name === 'lib:broken_light_fixture' ? -0.3 : 1.2), pos[2]]);
    const m = isLib ? libModel(name.slice(4)) : model(name, ...(opts.args || []));
    m.position.set(...pos); m.rotation.y = yaw;
    if (opts.rot) m.rotation.set(opts.rot[0], yaw, opts.rot[2] || 0);
    if (opts.scale) m.scale.setScalar(opts.scale);
    const anim = isLib ? [] : collectAnimated(m); if (anim.length) this.world.animated.push(...anim);
    if (isLib) {
      const clips = m.userData.clips || [];
      const play = opts.clip === false ? [] : opts.clip === 'all' ? clips : opts.clip ? clips.filter(c => c.name === opts.clip) : clips.slice(0, 1);
      if (play.length) {
        const mixer = new THREE.AnimationMixer(m);
        for (const c of play) { const a = mixer.clipAction(c); a.play(); a.time = (pos[0] * 7.3 + pos[2] * 3.1) % c.duration; }
        (this.world.mixers ||= []).push(mixer); anim.push(m);
      } else if (clips.length) anim.push(m);   // has moving nodes: keep it out of the static batch
      if (opts.collide !== false) this.libColliders(name.slice(4), pos, yaw, opts.scale || 1);
    }
    // static props (no moving parts, no LOD) are batched: merged per material when the chamber is built
    if (this.batching && !anim.length && !m.isLOD && m.children.every(c => c.isMesh && !c.children.length)) (this.staticProps ||= []).push(m);
    else this.world.scene.add(m);
    if (opts.collide && !isLib) {
      const R = this.game.R, [hx, hy, hz] = opts.collide;
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0));
      const col = this.world.physics.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(pos[0], pos[1] + hy, pos[2]).setRotation(q), this.world.fixedBody);
      this.world.setMeta(col, { kind: 'static', portalable: false, type: 'metal' });
    }
    if (opts.light) { const [c, i, d, dy = 0.5] = opts.light; this.world.pointLight(c, i, d, new THREE.Vector3(pos[0], pos[1] + dy, pos[2])); }
    return m;
  }
  // fixed colliders from a library model's collision primitives (box min/max, cyl r/h, sphere r, capsule r/h);
  // primitives tied to a moving node are skipped (the game drives those itself)
  libColliders(name, pos, yaw, s = 1) {
    const info = libInfo(name); if (!info) return;
    const R = this.game.R, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), P = new THREE.Vector3(...pos);
    for (const c of info.collision?.colliders || info.collision || []) {
      if (c.node) continue;
      let desc, ctr, rot = q;
      if (c.type === 'box') { const h = c.min.map((v, i) => (c.max[i] - v) / 2 * s); ctr = new THREE.Vector3(...c.min.map((v, i) => (v + c.max[i]) / 2 * s)); desc = R.ColliderDesc.cuboid(...h); }
      else if (c.type === 'cyl') { ctr = new THREE.Vector3(...c.pos).multiplyScalar(s); desc = R.ColliderDesc.cylinder(c.h / 2 * s, c.r * s); }
      else if (c.type === 'sphere') { ctr = new THREE.Vector3(...c.pos).multiplyScalar(s); desc = R.ColliderDesc.ball(c.r * s); }
      else if (c.type === 'capsule') { ctr = new THREE.Vector3(...c.pos).multiplyScalar(s); desc = R.ColliderDesc.capsule(Math.max(0.01, c.h / 2 - c.r) * s, c.r * s); if (c.axis === 'x') rot = q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2))); }
      else continue;
      ctr.applyQuaternion(q).add(P);
      const col = this.world.physics.createCollider(desc.setTranslation(ctr.x, ctr.y, ctr.z).setRotation(rot), this.world.fixedBody);
      this.world.setMeta(col, { kind: 'static', portalable: false, type: 'metal' });
    }
  }
  // Merge the batched static props: one mesh per material for the whole chamber instead of one per prop part
  flushProps() {
    const props = this.staticProps; this.staticProps = null; this.batching = false;
    if (!props?.length) return;
    const groups = new Map();
    for (const m of props) {
      m.updateMatrixWorld(true);
      const slice = Math.floor(m.position.z / 24);   // per material and per 24 m slice (world.cullChunks)
      for (const c of m.children) {
        const g = c.geometry.clone().applyMatrix4(c.matrixWorld), key = c.material.uuid + '|' + slice;
        (groups.get(key) || groups.set(key, [c.material, []]).get(key))[1].push(g);
      }
    }
    for (const [mat, geos] of groups.values()) {
      const merged = mergeGeometries(geos, false); geos.forEach(g => g.dispose());
      if (!merged) continue;
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = mat.transparent !== true; mesh.receiveShadow = true; mesh.userData.batchedProps = props.length;
      this.world.scene.add(mesh); mesh.updateMatrixWorld(true); this.world.addChunk(mesh);
    }
  }
  // Repeat a decor item along a line: from, to, count.
  decorRow(name, from, to, count, yaw = 0, opts = {}) {
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      this.decor(name, [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t], yaw, opts);
    }
  }

  // KESTREL, the companion core: { follow: true|false, mood, scale }
  companion(pos, opts = {}) { return (this.game.companion = new Companion(this.game, this.world, pos, opts)); }
  // WREN, the blue-eyed archive core: rides her own ceiling rails on your left, set in from the
  // wall and hanging just above head height so she stays close (KESTREL's rails hug the far wall)
  wren(pos, opts = {}) {
    return (this.game.wren = new Companion(this.game, this.world, pos, {
      name: 'wren', side: -1, near: true, lampColors: [0xa8d8ff, 0x4aaaff], mood: 'neutral', ...opts,
      style: { eye: 'blue', tint: 0xdfe4ea },
    }));
  }
  // a pre-placed aperture; { fixed: true } keeps it open (purge fields and the device cannot move it)
  portal(index, pos, normal, up = [0, 1, 0], opts = {}) {
    this.game.portals.place(index, new THREE.Vector3(...pos), new THREE.Vector3(...normal), new THREE.Vector3(...up), { silent: true });
    if (opts.fixed) this.game.portals.portals[index].fixed = true;
  }
  // Entry vestibule: arrival lift + short corridor, opening towards -Z at z = zDoor. Returns the spawn.
  arrival(x, y, zDoor, length = 7, gaps = undefined) {
    // bright: a glowing ceiling, lit bands low and high on the (non-portal) metal walls, lit floor edges
    const bands = [{ from: y, to: y + 0.35, t: 'metal' }, { from: y + 0.35, to: y + 0.45, t: 'light' }, { from: y + 0.45, to: y + 2.55, t: 'metal' },
      { from: y + 2.55, to: y + 2.75, t: 'light' }, { from: y + 2.75, to: y + 3.4, t: 'metal' }];
    const z0 = zDoor + T, z1 = zDoor + T + length;
    this.hall({ x: [x - 1.6, x + 1.6], y: [y, y + 3.4], z: [z0, z1], n: null, ceil: 'light', s: bands, w: bands, e: bands, gaps });
    for (let k = 0.5; k < length - 0.4; k += 1.0) this.box([x - 1.6, y + 3.32, z0 + k - 0.04], [x + 1.6, y + 3.4, z0 + k + 0.04], 'metal', { noCollide: true });   // ceiling ribs over the glow
    for (const sx of [-1, 1]) this.box([x + sx * 1.45 - 0.05, y, z0 + 0.2], [x + sx * 1.45 + 0.05, y + 0.02, z1 - 0.2], 'light', { noCollide: true });
    this.arrivalLift([x, y, zDoor + T + length - 1.4]);
    this.decor('ventGrille', [x - 1.58, y + 2.4, zDoor + T + length / 2], Math.PI / 2);
    return { pos: [x, y, zDoor + T + length - 1.4], yaw: 0 };
  }
  // Landing after the 3-6 lift plunge: you drop in from 10 m above onto a rubble heap beside the
  // wreck of the lift car. Returns the spawn (high above the heap).
  landing(x, y, z, yaw = 0) {
    const car = makeCar({ cable: 0 }); car.position.set(x + 2.6, y + 0.9, z + 1.2); car.rotation.set(0.5, 1.2, -0.35); car.scale.set(1, 0.6, 1);
    this.world.scene.add(car);
    this.decor('debris', [x, y, z], 0, { args: [9] });
    this.decor('debris', [x + 2, y, z + 1.5], 1, { args: [6] });
    this.decor('hangingWires', [x + 1, y + 9, z], 0);
    this.light([x, y + 6, z], 0xffc982, 12, 12);
    this.on([x - 3, y - 1, z - 3], [x + 3, y + 3, z + 3], { signal: 'landedSig' });
    return { pos: [x, y + 10, z], yaw, landing: true };
  }
  // Exit north of a wall at zWall (slab zWall-T..zWall): a short corridor with an emancipation grid across
  // its mouth (portals close, carried cubes dissolve), then a stairwell down (10 steps, 2.5 m) into a big
  // lift hall, 14 m across and 10 m high, with the lift standing in the middle so you see all of it,
  // roof cap, hoist and the glass shaft running up through the ceiling. `length` is kept for old level
  // data (the corridor is always 4 m now). The lift records its walking route for the tests (T.toLift).
  departure(x, y, zWall, length = 8, { field = true, exit } = {}) {
    const z1 = zWall - T, zc = z1 - 4, STEPS = 10, RISE = 0.25, RUN = 0.45;
    const zs = zc - STEPS * RUN, fy = y - STEPS * RISE, RH = 10, RD = 15, RW = 7;
    // the corridor
    this.hall({ x: [x - 1.6, x + 1.6], y: [y, y + 3.4], z: [zc, z1], s: null, n: null });
    this.lamp(x, y + 3.4, (zc + z1) / 2, 1.8, 0.5);
    if (field) this.field([x - 1.6, y, z1 - 2.1], [x + 1.6, y + 3.4, z1 - 1.9]);
    this.decor('pipeBundle', [x + 1.45, y + 2.9, (zc + z1) / 2], Math.PI / 2, { args: [4] });
    // the stairwell: steps down to the hall floor, hand rails, lights in the ceiling
    this.hall({ x: [x - 1.6, x + 1.6], y: [fy, y + 3.4], z: [zs, zc], s: null, n: null });
    for (let i = 0; i < STEPS - 1; i++) {
      const top = y - RISE * (i + 1), za = zc - RUN * (i + 1), zb = zc - RUN * i;
      this.box([x - 1.6, fy, za], [x + 1.6, top, zb], 'floor');
      this.box([x - 1.6, top - 0.02, za - 0.02], [x + 1.6, top + 0.005, za + 0.05], 'light', { noCollide: true });   // lit nosing
    }
    for (const sx of [-1, 1]) {
      const rx = x + sx * 1.45;
      for (let i = 0; i <= STEPS; i += 2) this.box([rx - 0.03, y - RISE * i, zc - RUN * i - 0.03], [rx + 0.03, y - RISE * i + 0.95, zc - RUN * i + 0.03], 'metal', { noCollide: true });
      for (let i = 0; i < STEPS; i++) this.box([rx - 0.04, y - RISE * (i + 0.5) + 0.92, zc - RUN * (i + 1)], [rx + 0.04, y - RISE * (i + 0.5) + 0.98, zc - RUN * i], 'metal', { noCollide: true });
    }
    for (let k = 0; k < 2; k++) this.lamp(x, y + 3.4, zc - 1.2 - k * 2.2, 1.2, 0.3);
    // the lift hall: white panel walls over a dark base, a lit band at head height and a glowing cornice,
    // a grid of big ceiling light panels, a white tiled floor
    const r0 = zs - RD, mid = zs - RD / 2 - 0.5, X0 = x - RW, X1 = x + RW, Y1 = fy + RH;
    const bands = [{ from: fy, to: fy + 1.0, t: 'metal' }, { from: fy + 1.0, to: fy + 2.6, t: 'white' }, { from: fy + 2.6, to: fy + 2.8, t: 'light' },
      { from: fy + 2.8, to: Y1 - 0.5, t: 'white' }, { from: Y1 - 0.5, to: Y1, t: 'light' }];
    this.hall({ x: [X0, X1], y: [fy, Y1], z: [r0, zs], floor: 'wfloor', ceil: 'white', n: bands, s: bands, w: bands, e: bands, gaps: { s: [{ c: x, w: 3.2, y0: fy, y1: y + 3.4 }] } });
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const lx = x + (i - 1) * 4.4, lz = mid + (j - 1) * 4.6;
      if (i === 1 && j === 1) continue;   // the shaft goes up through the middle
      this.box([lx - 1.5, Y1 - 0.08, lz - 0.7], [lx + 1.5, Y1, lz + 0.7], 'light', { noCollide: true });
      this.box([lx - 1.6, Y1 - 0.12, lz - 0.8], [lx + 1.6, Y1 - 0.08, lz + 0.8], 'trim', { noCollide: true });
    }
    // a lit collar where the shaft meets the ceiling, and the hoist beam and pulley block the cable runs over
    this.box([x - 1.9, Y1 - 0.3, mid - 1.9], [x + 1.9, Y1, mid - 1.6], 'trim', { noCollide: true });
    this.box([x - 1.9, Y1 - 0.3, mid + 1.6], [x + 1.9, Y1, mid + 1.9], 'trim', { noCollide: true });
    this.box([x - 1.9, Y1 - 0.3, mid - 1.6], [x - 1.6, Y1, mid + 1.6], 'trim', { noCollide: true });
    this.box([x + 1.6, Y1 - 0.3, mid - 1.6], [x + 1.9, Y1, mid + 1.6], 'trim', { noCollide: true });
    this.box([x - 1.95, Y1 - 0.36, mid - 1.95], [x + 1.95, Y1 - 0.3, mid + 1.95], 'light', { noCollide: true });
    this.box([X0, Y1 - 1.0, mid - 0.25], [X1, Y1 - 0.6, mid + 0.25], 'metal', { noCollide: true });
    this.box([x - 0.35, Y1 - 1.5, mid - 0.35], [x + 0.35, Y1 - 0.6, mid + 0.35], 'trim', { noCollide: true });
    // the lift's footing: a dark plinth ring with hazard stripes and a lit ring, and lit path strips from the stairs
    this.box([x - 2.2, fy, mid - 2.2], [x + 2.2, fy + 0.04, mid + 2.2], 'dark', { noCollide: true });
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2, cx = x + Math.sin(a) * 2.0, cz = mid + Math.cos(a) * 2.0;
      this.box([cx - 0.12, fy + 0.04, cz - 0.12], [cx + 0.12, fy + 0.06, cz + 0.12], i % 2 ? 'hazard' : 'light', { noCollide: true });
    }
    for (const sx of [-1, 1]) for (let k = 0; k < 6; k++) { const pz = zs - 0.8 - k * 0.9; this.box([x + sx * 0.9 - 0.05, fy, pz - 0.3], [x + sx * 0.9 + 0.05, fy + 0.02, pz + 0.3], 'light', { noCollide: true }); }
    // four tall pylons with light strips on both faces, braced to the walls
    for (const [px, pz] of [[-4.5, -4.5], [4.5, -4.5], [-4.5, 4.5], [4.5, 4.5]]) {
      this.box([x + px - 0.35, fy, mid + pz - 0.35], [x + px + 0.35, Y1, mid + pz + 0.35], 'metal');
      this.box([x + px - 0.45, fy, mid + pz - 0.45], [x + px + 0.45, fy + 0.6, mid + pz + 0.45], 'trim');
      for (const f of [-1, 1]) this.box([x + px - 0.06, fy + 0.8, mid + pz + f * 0.355 - 0.005], [x + px + 0.06, Y1 - 0.6, mid + pz + f * 0.355 + 0.005], 'light', { noCollide: true });
      this.box([px < 0 ? X0 : x + px + 0.35, fy + 6.2, mid + pz - 0.1], [px < 0 ? x + px - 0.35 : X1, fy + 6.45, mid + pz + 0.1], 'metal', { noCollide: true });
    }
    // wall pilasters every 3 m, cable trays and vents up high, consoles by the lift
    for (let zz = r0 + 1.5; zz < zs - 1; zz += 3) for (const sx of [-1, 1]) {
      const wx = sx < 0 ? X0 : X1;
      this.box([sx < 0 ? wx : wx - 0.25, fy, zz - 0.2], [sx < 0 ? wx + 0.25 : wx, Y1, zz + 0.2], 'metal', { noCollide: true });
      this.box([sx < 0 ? wx + 0.25 : wx - 0.26, fy + 1.8, zz - 0.06], [sx < 0 ? wx + 0.26 : wx - 0.25, fy + 2.3, zz + 0.06], 'light', { noCollide: true });
    }
    for (const sx of [-1, 1]) {
      const wx = sx < 0 ? X0 : X1;
      this.box([sx < 0 ? wx : wx - 0.3, fy + 7.4, r0 + 0.5], [sx < 0 ? wx + 0.3 : wx, fy + 7.55, zs - 0.5], 'metal', { noCollide: true });
      this.decor('ventGrille', [wx + (sx < 0 ? 0.03 : -0.03), fy + 5, mid], sx < 0 ? Math.PI / 2 : -Math.PI / 2);
      // a console facing the lift
      const cx = x + sx * 3.0, cz = mid + 2.6;
      this.box([cx - 0.45, fy, cz - 0.3], [cx + 0.45, fy + 1.0, cz + 0.3], 'trim');
      this.box([cx - 0.4, fy + 1.0, cz - 0.25], [cx + 0.4, fy + 1.04, cz + 0.25], 'light', { noCollide: true });
    }
    this.decor('pipeBundle', [x - RW + 0.4, Y1 - 1.6, mid], 0, { args: [RD - 1] });
    this.decor('pipeBundle', [x + RW - 0.4, Y1 - 1.6, mid], 0, { args: [RD - 1] });
    this.light([x, fy + RH - 1.5, mid + 3.5], 0xf2f6ff, 55, 24);
    this.light([x, fy + 3, zs - 2], 0xfff4e0, 25, 14);
    // the lift in the middle; its glass shaft starts at the hall's ceiling
    const lift = this.exit([x, fy, mid], { shaftFrom: RH, ...(exit || {}) });
    lift.route = [[x, y, z1 - 3], [x, y, zc - 0.2], [x, fy, zs - 0.6], [x, fy, mid + 3.0]];
    return lift;
  }
}
