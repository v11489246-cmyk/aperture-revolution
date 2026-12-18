// Interactive world pieces: sliding keycard doors, cycling hazard blast doors,
// mineable deposits, the recycler, water surfaces and terminals.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { getTexture } from '../engine/textures.js';
import { DEPOSITS, ITEMS, DEPOSIT_RESPAWN } from '../../../shared/config.js';
import { lambert, glow } from '../player/avatar.js';
import { Panel } from '../ui/panel.js';

const KEY_COLORS = [0x888888, 0x35c45a, 0xe6c430, 0xd8333a];

// ---------------------------------------------------------------- Door
// axis 'x': door plane spans x (opening in a north/south wall), center (x,z)
export class Door {
  constructor(world, o) {
    this.world = world; this.game = world.game; this.id = o.id; this.level = o.level || 0;
    this.axis = o.axis || 'x'; this.w = o.w || 4; this.h = o.h || 3.2; this.y = o.y || 0;
    this.center = new THREE.Vector3(o.x, this.y, o.z);
    this.open = 0; this.target = 0; this.openUntil = 0; this.forced = !!o.forceOpen;
    const g = new THREE.Group(); world.group.add(g); this.group = g;
    const mat = new THREE.MeshLambertMaterial({ map: getTexture('metal', 3), color: 0x8a8f90 });
    const stripe = new THREE.MeshLambertMaterial({ map: getTexture('hazard'), color: 0xffffff });
    this.leaves = [];
    for (const s of [-1, 1]) {
      const leaf = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(this.w / 2, this.h, 0.18), mat); leaf.add(body);
      const st = new THREE.Mesh(new THREE.BoxGeometry(this.w / 2 - 0.1, 0.25, 0.2), stripe); st.position.y = -this.h / 2 + 0.35; leaf.add(st);
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.2), lambert(0x101414)); win.position.set(-s * 0.4, 0.6, 0); leaf.add(win);
      if (this.axis === 'z') leaf.rotation.y = Math.PI / 2;
      g.add(leaf);
      const col = world.physics.addDynamic(new THREE.Vector3(), new THREE.Vector3(), { tag: 'door', surface: 'metal' });
      this.leaves.push({ mesh: leaf, side: s, col });
    }
    // frame + status light + readers
    const fm = lambert(0x2a2c2c);
    const along = this.axis === 'x' ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
    const top = new THREE.Mesh(new THREE.BoxGeometry(this.axis === 'x' ? this.w + 0.5 : 0.5, 0.3, this.axis === 'x' ? 0.5 : this.w + 0.5), fm);
    top.position.set(o.x, this.y + this.h + 0.15, o.z); g.add(top);
    this.lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), glow(0xff2a10)); this.lamp.position.set(o.x, this.y + this.h + 0.42, o.z); g.add(this.lamp);
    this.readers = [];
    if (this.level > 0) {
      for (const s of [-1, 1]) {
        const p = this.center.clone().addScaledVector(along, this.w / 2 + 0.45);
        const normal = this.axis === 'x' ? new THREE.Vector3(0, 0, s) : new THREE.Vector3(s, 0, 0);
        p.addScaledVector(normal, 0.35); p.y = this.y + 1.25;
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 0.22), fm); box.position.copy(p); g.add(box);
        const scr = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.24), glow(KEY_COLORS[this.level])); scr.position.copy(p).add(new THREE.Vector3(0, 0.1, 0)); g.add(scr);
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.235, 0.04, 0.235), glow(0xff2a10)); led.position.copy(p).add(new THREE.Vector3(0, -0.08, 0)); g.add(led);
        this.readers.push({ pos: p, led });
      }
      world.builder?.sign([`LEVEL ${this.level}`, 'ACCESS'], [o.x + (this.axis === 'z' ? 0.4 : 0), this.y + this.h + 0.75, o.z + (this.axis === 'x' ? 0.4 : 0)], this.axis === 'x' ? '+z' : '+x', 1.1, 0.45, { bg: ['#888', '#35c45a', '#e6c430', '#d8333a'][this.level] });
    }
    this.place();
  }
  isOpenState() { return this.forced || this.level === 0 ? this.target > 0.5 : this.game.net.now() < this.openUntil; }
  setOpenUntil(t) { this.openUntil = t; }
  tryCard(level) {
    if (this.forced) return true;
    if (level >= this.level) {
      const until = this.game.net.now() + 12000;
      this.openUntil = until;
      this.world.setWorld('door:' + this.id, until);
      this.game.sfx('beep', this.readers[0]?.pos); this.game.stat('doorsOpened');
      return true;
    }
    this.game.sfx('denied', this.readers[0]?.pos);
    return false;
  }
  place() {
    const a = this.open;
    for (const L of this.leaves) {
      const off = (this.w / 4 + a * this.w * 0.48) * L.side;
      const p = this.center.clone(); p.y += this.h / 2;
      if (this.axis === 'x') p.x += off; else p.z += off;
      L.mesh.position.copy(p);
      const hw = this.w / 4, hd = 0.09;
      const ext = this.axis === 'x' ? new THREE.Vector3(hw, this.h / 2, hd) : new THREE.Vector3(hd, this.h / 2, hw);
      L.col.set(p.clone().sub(ext), p.clone().add(ext));
    }
  }
  update(dt, players) {
    let want;
    if (this.forced) want = 1;
    else if (this.level === 0) want = players.some(p => p.distanceTo(this.center) < 3.2) ? 1 : 0;
    else want = this.game.net.now() < this.openUntil ? 1 : 0;
    // don't close on someone standing in the doorway
    if (want === 0 && this.open > 0.05 && players.some(p => Math.abs(p.x - this.center.x) < (this.axis === 'x' ? this.w / 2 : 0.6) && Math.abs(p.z - this.center.z) < (this.axis === 'z' ? this.w / 2 : 0.6))) want = 1;
    if (want !== this.target) { this.target = want; this.game.sfx(want ? 'door_open' : 'door_slam', this.center.clone().setY(this.y + 1.5), want ? 0.8 : 0.5); }
    const prev = this.open;
    this.open += Math.sign(this.target - this.open) * Math.min(Math.abs(this.target - this.open), dt * 1.4);
    if (prev !== this.open) this.place();
    const col = this.open > 0.6 ? 0x35ff60 : 0xff2a10;
    this.lamp.material.color.setHex(col);
    for (const r of this.readers) r.led.material.color.setHex(col);
  }
}

// ---------------------------------------------------------------- Hazard door
// Heavy blast door on a fixed cycle (synced to server time). Lethal while slamming.
export class HazardDoor {
  constructor(world, o) {
    this.world = world; this.game = world.game; this.id = o.id;
    this.axis = o.axis || 'x'; this.w = o.w || 4; this.h = o.h || 3.4; this.y = o.y || 0; this.center = new THREE.Vector3(o.x, this.y, o.z);
    this.period = o.period || 11; this.phase = o.phase || 0;
    const g = new THREE.Group(); world.group.add(g);
    const mat = new THREE.MeshLambertMaterial({ map: getTexture('hazard'), color: 0xbbbbbb });
    const th = 0.5;
    this.slab = new THREE.Mesh(new THREE.BoxGeometry(this.axis === 'x' ? this.w : th, this.h, this.axis === 'x' ? th : this.w), mat); g.add(this.slab);
    const teeth = new THREE.Mesh(new THREE.BoxGeometry(this.axis === 'x' ? this.w : th + 0.04, 0.12, this.axis === 'x' ? th + 0.04 : this.w), lambert(0x222222)); teeth.position.y = -this.h / 2; this.slab.add(teeth);
    this.col = world.physics.addDynamic(new THREE.Vector3(), new THREE.Vector3(), { tag: 'hazard', surface: 'metal' });
    this.lights = [];
    for (const s of [-1, 1]) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), glow(0x331100));
      l.position.copy(this.center).add(this.axis === 'x' ? new THREE.Vector3(s * (this.w / 2 + 0.3), this.h + 0.3, 0) : new THREE.Vector3(0, this.h + 0.3, s * (this.w / 2 + 0.3)));
      g.add(l); this.lights.push(l);
    }
    world.builder.sign(['DANGER', 'BLAST DOOR'], [o.x + (this.axis === 'z' ? -0.5 : 1.8 + this.w / 2), this.y + 2.2, o.z + (this.axis === 'x' ? -0.5 : 1.8 + this.w / 2)], this.axis === 'x' ? '-z' : '-x', 1.2, 0.6, { stripes: true });
    this.light = { pos: this.center.clone().setY(this.y + this.h + 0.3), color: new THREE.Color(0xff5500), intensity: 0, range: 7, flicker: null, mesh: null, seed: 0 };
    world.builder.dynLights.push(this.light);
    this.state = 'open'; this.drop = 0;
  }
  // returns {state, drop (0 = fully open, 1 = closed)}
  phaseAt(tSec) {
    const c = ((tSec + this.phase) % this.period + this.period) % this.period;
    if (c < 5) return { state: 'open', drop: 0 };
    if (c < 7) return { state: 'warn', drop: 0 };
    if (c < 7.3) return { state: 'slam', drop: (c - 7) / 0.3 };
    if (c < 10.2) return { state: 'closed', drop: 1 };
    return { state: 'rise', drop: 1 - (c - 10.2) / (this.period - 10.2) };
  }
  update(dt) {
    const { state, drop } = this.phaseAt(this.game.net.now() / 1000);
    if (state !== this.state) {
      const pos = this.center.clone().setY(this.y + 2);
      if (state === 'warn') this.game.sfx('klaxon', pos, 0.6);
      if (state === 'closed') { this.game.sfx('door_slam', pos, 1.2, 0.7); this.game.particles.emit(pos.setY(this.y + 0.1), { count: 25, color: 0x8a7a60, speed: 2.5, life: 0.8, size: 0.08, gravity: -2 }); }
      if (state === 'rise') this.game.sfx('door_open', pos, 0.7, 0.7);
      this.state = state;
    }
    this.drop = drop;
    const bottom = this.y + this.h * (1 - drop);
    const cy = bottom + this.h / 2;
    this.slab.position.set(this.center.x, cy, this.center.z);
    const hx = this.axis === 'x' ? this.w / 2 : 0.25, hz = this.axis === 'x' ? 0.25 : this.w / 2;
    this.col.set(new THREE.Vector3(this.center.x - hx, bottom, this.center.z - hz), new THREE.Vector3(this.center.x + hx, bottom + this.h, this.center.z + hz));
    this.col.vel.set(0, state === 'slam' ? -this.h / 0.3 : 0, 0);
    const flash = state === 'warn' || state === 'slam' ? (Math.sin(performance.now() / 90) > 0 ? 1 : 0) : 0;
    for (const l of this.lights) l.material.color.setHex(flash ? 0xff5500 : state === 'closed' ? 0x551100 : 0x113300);
    this.light.intensity = flash * 3;
  }
  // Is a point inside the descending door volume (lethal)?
  crushes(p, r = 0.25) {
    if (this.state !== 'slam' && !(this.state === 'closed' && this.drop > 0.99)) return false;
    const bottom = this.y + this.h * (1 - this.drop);
    const hx = this.axis === 'x' ? this.w / 2 : 0.25 + r, hz = this.axis === 'x' ? 0.25 + r : this.w / 2;
    return Math.abs(p.x - this.center.x) < hx && Math.abs(p.z - this.center.z) < hz && p.y > bottom - 0.6 && p.y < this.y + this.h && this.state === 'slam';
  }
}

// ---------------------------------------------------------------- Deposit
const DEP_MATS = new Map();
function depMat(k, make) { if (!DEP_MATS.has(k)) DEP_MATS.set(k, make()); return DEP_MATS.get(k); }

export class Deposit {
  constructor(world, o) {
    this.world = world; this.game = world.game; this.id = o.id; this.type = o.type;
    const D = DEPOSITS[o.type];
    this.maxHp = D.hp; this.hp = D.hp; this.brokenAt = 0;
    this.pos = new THREE.Vector3(o.x, o.y, o.z); this.size = o.size || 0.6;
    const g = new THREE.Group(); g.position.copy(this.pos); world.group.add(g); this.group = g;
    if (o.type === 'grate') {
      const grate = new THREE.Mesh(new THREE.BoxGeometry(o.axis === 'z' ? 0.1 : o.w, o.h, o.axis === 'z' ? o.w : 0.1), new THREE.MeshLambertMaterial({ map: getTexture('grate'), transparent: true, alphaTest: 0.1 }));
      g.add(grate); this.mesh = grate;
      const hw = o.axis === 'z' ? 0.08 : o.w / 2, hd = o.axis === 'z' ? o.w / 2 : 0.08;
      this.col = world.physics.addDynamic(this.pos.clone().sub(new THREE.Vector3(hw, o.h / 2, hd)), this.pos.clone().add(new THREE.Vector3(hw, o.h / 2, hd)), { tag: 'deposit', surface: 'metal', data: this });
      this.radius = Math.max(o.w, o.h) * 0.6;
    } else {
      // shared materials + one merged mesh for rock and one for ore: 2 draw calls per deposit
      const rockM = depMat('rock', () => new THREE.MeshLambertMaterial({ map: getTexture('rock', 2), color: 0x9a8f86 }));
      const oreM = depMat(o.type, () => o.type === 'crystal' || o.type === 'diamond' ? glow(D.color) : lambert(D.color, { emissive: new THREE.Color(D.color).multiplyScalar(0.12) }));
      const s = this.size, rocks = [], ores = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      const place = (geo, pos, rot, scl) => { m4.compose(pos, q.setFromEuler(e.set(rot[0], rot[1], rot[2])), scl); geo.applyMatrix4(m4); return geo; };
      for (let i = 0; i < 4; i++) rocks.push(place(new THREE.DodecahedronGeometry(s * (0.45 + i * 0.08), 0), new THREE.Vector3(Math.cos(i * 2.1) * s * 0.3, s * 0.2 - i * 0.05, Math.sin(i * 2.1) * s * 0.3), [i, i * 1.7, 0], new THREE.Vector3(1, 1, 1)));
      for (let i = 0; i < 7; i++) { const a = i * 0.9; ores.push(place(new THREE.OctahedronGeometry(s * 0.13, 0), new THREE.Vector3(Math.cos(a) * s * 0.42, s * (0.1 + (i % 3) * 0.18), Math.sin(a) * s * 0.42), [a, 0, a * 0.5], new THREE.Vector3(1, 1.6, 1))); }
      g.add(new THREE.Mesh(mergeGeometries(rocks), rockM), new THREE.Mesh(mergeGeometries(ores), oreM));
      this.mesh = g;
      this.col = world.physics.addDynamic(this.pos.clone().sub(new THREE.Vector3(s * 0.55, s * 0.35, s * 0.55)), this.pos.clone().add(new THREE.Vector3(s * 0.55, s * 0.6, s * 0.55)), { tag: 'deposit', surface: 'rock', data: this });
      this.radius = s * 0.75;
      if (o.type === 'crystal' || o.type === 'diamond' || o.type === 'gold') world.builder.light(this.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), D.color, 3.5, 0.5);
    }
    this.shake = 0;
  }
  get broken() { return this.hp <= 0; }
  applyState(v) {
    if (!v) return;
    this.hp = v.hp; this.brokenAt = v.brokenAt || 0;
    this.refresh();
  }
  refresh() {
    const b = this.broken;
    this.group.visible = !b; this.col.enabled = !b;
    if (!b) this.group.scale.setScalar(0.6 + 0.4 * this.hp / this.maxHp);
  }
  // returns true if broken by this hit
  hit(damage, point, dir) {
    if (this.broken) return false;
    this.hp = Math.max(0, this.hp - damage); this.shake = 0.25;
    const D = DEPOSITS[this.type];
    this.game.particles.emit(point, { count: 14, color: D.color, speed: 3, life: 0.6, size: 0.035, dir: dir, cone: 1.4, gravity: -9 });
    this.game.particles.emit(point, { count: 8, color: 0x6a6058, speed: 2, life: 0.9, size: 0.06, gravity: -2, drag: 2 });
    this.game.sfx('pick_hit', point, 0.9, 1, 0.2);
    if (this.hp <= 0) {
      this.brokenAt = this.game.net.now();
      this.game.sfx(this.type === 'grate' ? 'door_slam' : 'rock_break', point, 1);
      this.game.particles.emit(this.pos, { count: 40, color: D.color, speed: 4, life: 1, size: 0.05, gravity: -9 });
      for (const [kind, lo, hi] of D.drops) {
        const n = lo + Math.floor(Math.random() * (hi - lo + 1));
        for (let i = 0; i < n; i++) this.game.items.spawn(kind, this.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.5, (Math.random() - 0.5) * 0.4)), new THREE.Vector3((Math.random() - 0.5) * 2.5, 2.5 + Math.random() * 1.5, (Math.random() - 0.5) * 2.5));
      }
      if (this.type !== 'grate') this.game.stat('depositsMined');
    }
    this.refresh();
    this.world.setWorld('dep:' + this.id, { hp: this.hp, brokenAt: this.brokenAt });
    return this.hp <= 0;
  }
  update(dt) {
    if (this.shake > 0) { this.shake -= dt; this.group.position.set(this.pos.x + (Math.random() - 0.5) * 0.04, this.pos.y, this.pos.z + (Math.random() - 0.5) * 0.04); }
    else this.group.position.copy(this.pos);
    if (this.broken && this.type !== 'grate' && this.brokenAt && this.game.net.now() - this.brokenAt > DEPOSIT_RESPAWN * 1000) { this.hp = this.maxHp; this.brokenAt = 0; this.refresh(); }
  }
}

// ---------------------------------------------------------------- Recycler
export class Recycler {
  constructor(world, x, z, facing = '-x') {
    this.world = world; this.game = world.game;
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = { '-x': -Math.PI / 2, '+x': Math.PI / 2, '+z': 0, '-z': Math.PI }[facing]; world.group.add(g); this.group = g;
    const metal = new THREE.MeshLambertMaterial({ map: getTexture('metal', 5), color: 0x9aa0a0 });
    const dark = lambert(0x1c1e1e), haz = new THREE.MeshLambertMaterial({ map: getTexture('hazard') });
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 1.6), metal); body.position.set(0, 1.1, -0.4); g.add(body);
    // hopper: open-topped funnel at chest height
    const hop = new THREE.Group(); hop.position.set(0, 1.35, 0.75); g.add(hop);
    for (const [px, pz, sx, sz] of [[-0.75, 0, 0.1, 1.1], [0.75, 0, 0.1, 1.1], [0, 0.55, 1.6, 0.1], [0, -0.55, 1.6, 0.1]]) { const w = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.7, sz), haz); w.position.set(px, 0, pz); hop.add(w); }
    const throat = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 1.0), glow(0x200400)); throat.position.y = -0.3; hop.add(throat); this.throat = throat;
    // grinding gears visible through a window
    this.gears = [];
    for (const s of [-1, 1]) { const gear = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.2, 10), dark); gear.rotation.z = Math.PI / 2; gear.position.set(s * 0.32, 0.85, 0.42); g.add(gear); this.gears.push(gear); for (let k = 0; k < 8; k++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.1), dark); t.position.set(0, Math.cos(k / 8 * Math.PI * 2) * 0.38, Math.sin(k / 8 * Math.PI * 2) * 0.38); t.rotation.x = k / 8 * Math.PI * 2; gear.add(t); } }
    // chimney, lights, output tray
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 2, 8), metal); pipe.position.set(0.9, 3, -0.8); g.add(pipe);
    this.beacons = [];
    for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), glow(0x332200)); b.position.set(s * 1.1, 2.35, 0.3); g.add(b); this.beacons.push(b); }
    // screen
    this.screen = new Panel(1.2, 0.55, 600, { interactive: false });
    this.screen.mesh.position.set(0, 2.85, 0.42); g.add(this.screen.mesh);
    this.recent = []; this.spin = 0; this.busy = 0;
    this.screen.setBuilder((ui) => {
      const acc = this.game.account;
      ui.title('RECYCLER');
      ui.text(ui.W / 2, 160, `BALANCE  ⚙ ${acc ? acc.bolts : 0}`, { size: 40, align: 'center', color: '#ffcc33' });
      this.recent.slice(-3).reverse().forEach((r, i) => ui.text(ui.W / 2, 205 + i * 34, `${r.who}: ${r.name}  +${r.value}`, { size: 24, align: 'center', color: i ? '#8d8a80' : '#5fd36b', bold: false }));
      if (!this.recent.length) ui.text(ui.W / 2, 220, 'DROP LOOT INTO THE HOPPER', { size: 26, align: 'center', color: '#8d8a80' });
    });
    world.ui.add(this.screen);
    // physical colliders (body) + trigger zone (hopper)
    g.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(body); world.physics.addStatic(bb.min, bb.max, { surface: 'metal' });
    this.zone = new THREE.Box3().setFromCenterAndSize(hop.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.1, 0)), new THREE.Vector3(1.6, 1.0, 1.6));
    this.mouth = hop.getWorldPosition(new THREE.Vector3());
    this.hum = this.game.loop('hum', this.mouth, 0.25);
    world.builder.light(this.mouth.clone().add(new THREE.Vector3(0, 1.5, 0)), 0xffaa40, 6, 0.6);
    this.feeding = [];
  }
  contains(p) { return this.zone.containsPoint(p); }
  // Animate an item being consumed. local=true -> this client asks the server for credit.
  consume(it, local, who) {
    this.feeding.push({ it, t: 0, local });
    if (local) {
      if (this.game.items.networked) this.game.net.send({ t: 'recycle', id: it.id });
      else this.game.toast('Recycling requires an online session', '#d8333a');
    }
    const def = ITEMS[it.kind];
    this.recent.push({ who: who || 'YOU', name: def?.name || it.kind, value: def?.value || 0 }); this.screen.refresh();
    this.busy = 2.2;
    this.game.sfx('grind', this.mouth, 0.7);
  }
  update(dt) {
    this.busy = Math.max(0, this.busy - dt);
    this.spin += dt * (this.busy > 0 ? 9 : 0.6);
    this.gears[0].rotation.x = this.spin; this.gears[1].rotation.x = -this.spin;
    this.throat.material.color.setHex(this.busy > 0 ? (Math.random() < 0.5 ? 0xff5a10 : 0xffa020) : 0x200400);
    this.beacons.forEach((b, i) => b.material.color.setHex(this.busy > 0 && Math.sin(performance.now() / 120 + i * 3) > 0 ? 0xffaa00 : 0x332200));
    for (const f of this.feeding) {
      f.t += dt;
      f.it.pos.lerp(this.mouth.clone().add(new THREE.Vector3(0, -0.4, 0)), Math.min(1, dt * 4));
      f.it.mesh.scale.setScalar(Math.max(0.01, 1 - f.t));
      if (Math.random() < 0.3) this.game.particles.emit(this.mouth, { count: 3, color: 0xffa030, speed: 3, life: 0.4, size: 0.03, up: 2 });
      if (f.t > 1) { if (f.local || !this.game.items.networked) this.game.items.remove(f.it.id, 'recycle', false); else this.game.items.remove(f.it.id, 'recycle', false); f.done = true; this.game.sfx('coin', this.mouth, 0.6); }
    }
    this.feeding = this.feeding.filter(f => !f.done);
    this.screen.refresh();
  }
}

// ---------------------------------------------------------------- Water
export function makeWater(x0, x1, z0, z1, y, color = 0x0b2a2a) {
  const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, Math.ceil((x1 - x0) / 1.5), Math.ceil((z1 - z0) / 1.5));
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, col: { value: new THREE.Color(color) }, fogColor: { value: new THREE.Color(0, 0, 0) }, fogNear: { value: 1 }, fogFar: { value: 40 }, ripples: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, -99, 0)) } },
    vertexShader: `uniform float t; varying vec3 vW; varying float vH;
      void main(){ vec3 p=position; vec4 w=modelMatrix*vec4(p,1.0);
        float h=sin(w.x*0.9+t*1.3)*0.04+sin(w.z*1.3-t*1.1)*0.035+sin((w.x+w.z)*2.7+t*2.1)*0.015; w.y+=h; vH=h; vW=w.xyz;
        gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float t; uniform vec3 col; uniform vec4 ripples[4]; varying vec3 vW; varying float vH;
      void main(){ vec3 V=normalize(cameraPosition-vW); float fres=pow(1.0-max(V.y,0.0),3.0);
        float caust=sin(vW.x*3.1+t*1.7)*sin(vW.z*2.7-t*1.3); float r=0.0;
        for(int i=0;i<4;i++){ float age=t-ripples[i].z; if(age>0.0 && age<2.5){ float d=distance(vW.xz,ripples[i].xy); r+=sin(d*12.0-age*10.0)*exp(-d*1.2)*exp(-age*1.4)*0.5; } }
        vec3 c=col*(0.6+vH*4.0)+vec3(0.05,0.12,0.12)*caust*0.4+vec3(0.25,0.35,0.35)*(fres*0.6+r);
        float dist=length(cameraPosition-vW); float fog=smoothstep(4.0,38.0,dist);
        gl_FragColor=vec4(mix(c,vec3(0.0),fog),0.88); }`,
    transparent: true, depthWrite: false,
  });
  const m = new THREE.Mesh(geo, mat); m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
  m.userData.ripple = (x, z, t) => { const r = mat.uniforms.ripples.value; r.sort((a, b) => a.z - b.z); r[0].set(x, z, t, 1); };
  m.userData.tick = (t) => { mat.uniforms.t.value = t; };
  return m;
}

// ---------------------------------------------------------------- Terminal stand with a panel
export function terminal(world, x, z, facing, w = 1.3, h = 0.95, title) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = { '+z': 0, '-z': Math.PI, '+x': Math.PI / 2, '-x': -Math.PI / 2 }[facing]; world.group.add(g);
  const metal = new THREE.MeshLambertMaterial({ map: getTexture('metal', 7), color: 0x7a8080 });
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.0, 0.3), metal); post.position.y = 0.5; g.add(post);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.1), lambert(0x1a1c1c)); frame.position.set(0, 1.0 + h / 2, -0.06); frame.rotation.x = -0.25; g.add(frame);
  const panel = new Panel(w, h, 1000);
  panel.mesh.position.set(0, 1.0 + h / 2, 0.0); panel.mesh.rotation.x = -0.25; g.add(panel.mesh);
  if (title) { const s = world.builder.sign([title], [0, 0, 0], '+z', 1.0, 0.25, { bg: '#d9a614' }); g.add(s); s.position.set(0, 1.18 + h, -0.05); }
  g.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(post); world.physics.addStatic(bb.min, bb.max, { surface: 'metal', tag: 'nohand' });
  world.ui.add(panel);
  return panel;
}
