// Chamber definitions. Each chamber is built from simple boxes (batched by material) plus
// puzzle props. Coordinates: metres, +Y up; a yaw of 0 faces -Z.
import * as THREE from 'three';
import { Cube, FloorButton, Door, LaserEmitter, LaserReceiver, BridgeEmitter, PurgeField, Hazard, Trigger, Pedestal, ExitLift, Dropper } from './props.js';
import { signTexture } from './textures.js';
import { CHAMBER_NAMES } from './story.js';

const T = 0.5; // wall thickness

export class Builder {
  constructor(game, world) { this.game = game; this.world = world; this.lights = 0; }

  box(min, max, type = 'metal', opts) { this.world.box(min, max, type, opts); }

  // Rotated static box (for angled panels). rot: Euler angles in radians.
  rbox(center, size, rot, type = 'white') {
    const R = this.game.R, w = this.world;
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot));
    const col = w.physics.createCollider(R.ColliderDesc.cuboid(size[0] / 2, size[1] / 2, size[2] / 2)
      .setTranslation(...center).setRotation(q).setFriction(0.8), w.fixedBody);
    w.setMeta(col, { kind: 'static', portalable: type === 'white' || type === 'wfloor', type });
    const g = new THREE.BoxGeometry(...size);
    // UVs scaled by face size so the panel texture tiles at the same density as everything else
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

  // Room interior x0..x1, y0..y1, z0..z1. Walls n (z0), s (z1), w (x0), e (x1). Pass null to skip a side.
  hall({ x, y, z, floor = 'floor', ceil = 'metal', n = 'metal', s = 'metal', w = 'metal', e = 'metal', gaps = {} }) {
    const [x0, x1] = x, [y0, y1] = y, [z0, z1] = z;
    if (floor) this.box([x0 - T, y0 - T, z0 - T], [x1 + T, y0, z1 + T], floor);
    if (ceil) this.box([x0 - T, y1, z0 - T], [x1 + T, y1 + T, z1 + T], ceil);
    this.wall('x', z0, -1, x0 - T, x1 + T, y0, y1, n, gaps.n);
    this.wall('x', z1, +1, x0 - T, x1 + T, y0, y1, s, gaps.s);
    this.wall('z', x0, -1, z0, z1, y0, y1, w, gaps.w);
    this.wall('z', x1, +1, z0, z1, y0, y1, e, gaps.e);
  }

  lamp(x, y, z, sx = 1.6, sz = 0.4) { this.box([x - sx / 2, y - 0.06, z - sz / 2], [x + sx / 2, y, z + sz / 2], 'light', { noCollide: true }); }
  light(pos, color = 0xdfe8ff, intensity = 30, dist = 18) {
    const l = new THREE.PointLight(color, intensity, dist, 1.6);
    l.position.set(...pos); this.world.scene.add(l); this.lights++;
    return l;
  }
  sign(pos, rotY, index) {
    const tex = signTexture([String(index + 1).padStart(2, '0'), CHAMBER_NAMES[index].toUpperCase(), 'HALCYON OPTICS ANNEX', 'TEST TRACK  ' + String(index + 1) + ' / ' + CHAMBER_NAMES.length]);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshLambertMaterial({ map: tex }));
    m.userData.ownMaterial = true;
    m.position.set(...pos); m.rotation.y = rotY;
    this.world.scene.add(m);
  }
  cube(pos, opts) { const c = new Cube(this.game, this.world, pos, opts); this.game.cubes.push(c); return c; }
  button(pos, signal, opts) { return this.world.addEntity(new FloorButton(this.game, this.world, pos, signal, opts)); }
  door(pos, opts) { return this.world.addEntity(new Door(this.game, this.world, pos, opts)); }
  laser(pos, dir, opts) { return this.world.addEntity(new LaserEmitter(this.game, this.world, pos, dir, opts)); }
  receiver(pos, normal, signal) { const r = new LaserReceiver(this.game, this.world, pos, normal, signal); this.game.receivers.push(r); return this.world.addEntity(r); }
  bridge(pos, dir, up, opts) { return this.world.addEntity(new BridgeEmitter(this.game, this.world, pos, dir, up, opts)); }
  field(min, max) { return this.world.addEntity(new PurgeField(this.game, this.world, min, max)); }
  hazard(min, max, opts) { return this.world.addEntity(new Hazard(this.game, this.world, min, max, opts)); }
  trigger(min, max, fn, opts) { return this.world.addEntity(new Trigger(this.game, min, max, fn, opts)); }
  say(min, max, key) { return this.trigger(min, max, g => g.dialogue.play(key)); }
  checkpoint(min, max, spawn) { return this.trigger(min, max, g => g.setCheckpoint(spawn)); }
  pedestal(pos) { return this.world.addEntity(new Pedestal(this.game, this.world, pos)); }
  exit(pos) { return this.world.addEntity(new ExitLift(this.game, this.world, pos)); }
  dropper(pos) { return this.world.addEntity(new Dropper(this.game, this.world, pos)); }
  portal(index, pos, normal, up = [0, 1, 0]) {
    this.game.portals.place(index, new THREE.Vector3(...pos), new THREE.Vector3(...normal), new THREE.Vector3(...up), { silent: true });
  }
  // Entry vestibule: the arrival lift, a short corridor, opening towards -Z at z = zDoor.
  arrival(x, y, zDoor, length = 7) {
    this.hall({ x: [x - 1.6, x + 1.6], y: [y, y + 3.4], z: [zDoor + T, zDoor + T + length], n: null, ceil: 'metal' });
    this.lamp(x, y + 3.4, zDoor + T + length / 2, 1.8, 0.5);
    this.box([x - 1.35, y, zDoor + length - 1.6], [x + 1.35, y + 0.08, zDoor + length + 0.4], 'trim', { noCollide: true });
    return { pos: [x, y, zDoor + T + length - 1.4], yaw: 0 };
  }
  // Exit corridor north of a wall at zWall (wall slab occupies zWall-T..zWall), with the lift at its end.
  departure(x, y, zWall, length = 8, { field = false } = {}) {
    const z1 = zWall - T, z0 = z1 - length;
    this.hall({ x: [x - 1.6, x + 1.6], y: [y, y + 3.4], z: [z0, z1], s: null });
    this.lamp(x, y + 3.4, (z0 + z1) / 2, 1.8, 0.5);
    if (field) this.field([x - 1.6, y, z1 - 2.1], [x + 1.6, y + 3.4, z1 - 1.9]);
    this.exit([x, y, z0 + 1.6]);
  }
}

// ---------------------------------------------------------------- chambers
export const CHAMBERS = [
  // 1. Awakening: walk through fixed portals, collect the device.
  {
    ambient: 0x8fa2b0, fog: [0x1a2228, 14, 46],
    build(b) {
      // recovery room
      b.hall({ x: [-3, 3], y: [0, 3.2], z: [2.5, 10], n: null, floor: 'floor' });
      b.lamp(0, 3.2, 6.5, 2, 0.6);
      b.light([0, 2.8, 6.5], 0xffe2bd, 14, 10);
      b.box([-2.6, 0, 7.6], [-0.9, 0.55, 9.8], 'trim'); // bed
      b.box([-2.5, 0.55, 7.7], [-1.0, 0.7, 9.7], 'white', { noCollide: true });
      // main hall
      b.hall({ x: [-8, 8], y: [0, 7], z: [-16, 2], w: 'white', e: 'white', n: 'metal', s: 'metal', ceil: 'metal',
        gaps: { s: [{ c: 0, w: 2.4 }], n: [{ c: 0, w: 2.4 }] } });
      b.door([0, 0, 2.25], { axis: 'x', requires: ['wake'] });
      b.box([-8, 0, -7.25], [8, 7, -6.75], 'glass');
      for (const z of [-2, -10]) for (const x of [-4, 4]) b.lamp(x, 7, z, 2.2, 0.5);
      b.light([0, 6, -2], 0xdfe8ff, 26, 18);
      b.light([0, 6, -11], 0xdfe8ff, 26, 18);
      b.portal(0, [-8, 1.17, -2], [1, 0, 0]);
      b.portal(1, [8, 1.17, -11], [-1, 0, 0]);
      b.pedestal([0, 0, -11.5]);
      b.door([0, 0, -16.25], { axis: 'x', requires: ['gun'] });
      b.sign([2.6, 1.8, 2.01], 0, 0);
      b.departure(0, 0, -16, 8);
      b.trigger([-3, 0, 2.5], [3, 3, 10], g => { g.dialogue.play('c1_wake', () => g.world.signals.set('wake', true)); });
      b.say([-8, 0, -6], [8, 7, 1.5], 'c1_hall');
      b.say([-1.6, 0, -24], [1.6, 3, -17], 'c1_exit');
      return { spawn: { pos: [0, 0, 8.4], yaw: 0 }, gun: false };
    },
  },
  // 2. Upper Landing: portal onto a ledge, carry the cube, weigh down the plate.
  {
    ambient: 0x93a5b1, fog: [0x1b232a, 16, 50],
    build(b) {
      const spawn = b.arrival(0, 0, 4, 7);
      b.hall({ x: [-9, 9], y: [0, 9], z: [-14, 4], w: 'white', e: 'white', n: 'white', s: 'metal', floor: 'floor',
        gaps: { s: [{ c: 0, w: 3.2, y1: 3.4 }], n: [{ c: 0, w: 2.4, y0: 4, y1: 7 }] } });
      b.box([-9, 0, -14], [9, 4, -6], 'floor');              // landing (unclimbable, non-portalable face)
      b.cube([5, 0.4, 0]);
      b.dropper([5, 8.3, 0]);
      b.button([0, 4, -9.5], 'plate');
      b.door([0, 4, -14.25], { axis: 'x', requires: ['plate'] });
      b.departure(0, 4, -14, 7);
      for (const z of [-10, -2]) for (const x of [-5, 5]) b.lamp(x, 9, z, 2.2, 0.5);
      b.light([0, 7.5, -1], 0xdfe8ff, 32, 22);
      b.light([0, 7.5, -10], 0xdfe8ff, 22, 16);
      b.sign([-1.9, 1.7, 3.99], 0, 1);
      b.say([-9, 0, -6], [9, 9, 4], 'c2_start');
      b.trigger([-9, 4, -14], [9, 8, -6], g => { g.setCheckpoint({ pos: [0, 4, -7.2], yaw: 0 }); g.dialogue.play('c2_up'); });
      b.trigger([-1.6, 4, -21.5], [1.6, 7.4, -14.5], g => g.dialogue.play('c2_done'));
      return { spawn, gun: true };
    },
  },
  // 3. Momentum: drop into a floor portal, launch off the angled panel across the coolant.
  {
    ambient: 0x8b9fae, fog: [0x172026, 18, 60],
    build(b) {
      // corridor arriving at balcony height from the west
      b.hall({ x: [-20, -14.5], y: [10, 13.4], z: [-1.6, 1.6], e: null });
      b.lamp(-17, 13.4, 0, 2, 0.5);
      const spawn = { pos: [-18.5, 10, 0], yaw: -Math.PI / 2 };
      b.hall({ x: [-14, 22], y: [0, 15], z: [-6, 6], floor: null, n: 'metal', s: [{ from: 0, to: 9.5, t: 'metal' }, { from: 9.5, to: 15, t: 'white' }], w: 'metal', e: 'metal',
        gaps: { w: [{ c: 0, w: 3.2, y0: 10, y1: 13.4 }] } });
      b.box([-14.5, -0.5, -6.5], [-8, 0, 6.5], 'floor');
      b.box([-8, -0.5, -6.5], [2, 0, 6.5], 'wfloor');        // portalable well floor
      b.box([-14, 0, -6], [-8, 10, 6], 'floor');              // balcony
      b.box([-14, 10, 5.9], [-8.4, 15, 6], 'white');          // recovery panel above the balcony
      b.rbox([-5.0, 0.68, 0], [3.4, 0.5, 4.6], [0, 0, -Math.PI / 6], 'white'); // 30° launch panel facing +X/up
      // coolant chasm
      b.box([2, -5.5, -6.5], [7, -5, 6.5], 'floor');
      b.box([2, -5, -6.5], [7, 0, -6], 'metal');
      b.box([2, -5, 6], [7, 0, 6.5], 'metal');
      b.box([2, -5, -6], [7, -4.6, 6], 'dark', { noCollide: true });
      b.hazard([2, -6, -6], [7, -2.2, 6]);
      b.box([7, -5, -6.5], [22.5, 3, 6.5], 'floor');          // goal ledge, top y = 3
      b.box([1.6, -5, -6], [2, 0, 6], 'metal');               // chasm wall under the well edge
      b.exit([18, 3, 0]);
      b.light([-4, 12, 0], 0xdfe8ff, 40, 26);
      b.light([14, 10, 0], 0xcfe0ff, 30, 22);
      for (const x of [-4, 6, 16]) b.lamp(x, 15, 0, 2.4, 0.6);
      b.sign([-13.99, 11.6, -2.6], Math.PI / 2, 2);
      b.say([-14.5, 10, -1.6], [-8, 13, 1.6], 'c3_start');
      b.checkpoint([-14, 10, -6], [-8, 13, 6], { pos: [-11, 10, 0], yaw: -Math.PI / 2 });
      b.trigger([7, 3, -6], [22, 8, 6], g => { g.dialogue.play('c3_land'); g.setCheckpoint({ pos: [10, 3, 0], yaw: -Math.PI / 2 }); });
      return { spawn, gun: true };
    },
  },
  // 4. Redirection: fetch the redirection cube from the shelf, bend the laser into the receiver.
  {
    ambient: 0x93a0aa, fog: [0x1a2025, 16, 48],
    build(b) {
      const spawn = b.arrival(0, 0, 4, 7);
      b.hall({ x: [-9, 9], y: [0, 9], z: [-16, 4], floor: 'floor',
        w: [{ from: 0, to: 4.5, t: 'metal' }, { from: 4.5, to: 9, t: 'white' }], e: 'white', n: 'metal', s: 'metal',
        gaps: { s: [{ c: 0, w: 3.2, y1: 3.4 }], n: [{ c: 5, w: 2.4 }] } });
      b.box([-9, 0, -12], [-5, 4.5, -6], 'metal');              // shelf
      b.cube([-7, 4.85, -9], { type: 'redirect' });
      b.laser([8.65, 0.36, -2], [-1, 0, 0]);
      b.receiver([-3, 0.5, -15.8], [0, 0, 1], 'rcv');
      b.door([5, 0, -16.25], { axis: 'x', requires: ['rcv'] });
      b.departure(5, 0, -16, 8, { field: true });
      for (const z of [-10, -2]) for (const x of [-4, 4]) b.lamp(x, 9, z, 2.2, 0.5);
      b.light([0, 7.5, -2], 0xdfe8ff, 30, 20);
      b.light([0, 7.5, -11], 0xffd6c2, 22, 16);
      b.sign([-1.9, 1.7, 3.99], 0, 3);
      b.say([-9, 0, -8], [9, 9, 4], 'c4_start');
      b.say([3.4, 0, -20], [6.6, 3, -16.5], 'c4_field');
      return { spawn, gun: true };
    },
  },
  // 5. Hard Light: re-aim the bridge through portals, carry the cube across the coolant.
  {
    ambient: 0x8d9fb0, fog: [0x162027, 18, 56],
    build(b) {
      const spawn = b.arrival(0, 0, 4, 7);
      b.hall({ x: [-8, 8], y: [-8, 8], z: [-26, 4], floor: null, w: 'metal',
        e: 'metal', n: 'metal', s: [{ from: -8, to: 0, t: 'metal' }, { from: 0, to: 8, t: 'white' }],
        gaps: { s: [{ c: 0, w: 3.2, y0: 0, y1: 3.4 }], n: [{ c: 0, w: 2.4, y0: 0.3, y1: 3.3 }] } });
      b.box([-8.5, -8, -4], [8.5, 0, 4.5], 'floor');                       // start floor
      b.box([7.6, 0, -4], [8, 8, 4], 'white');                              // white east panel
      b.box([-8.5, -8, -26.5], [8.5, 0.3, -18], 'floor');                   // goal floor (y = 0.3)
      b.box([-8.5, -8.5, -18], [8.5, -8, -4], 'floor');
      b.box([-8, -8, -18], [8, -7.6, -4], 'dark', { noCollide: true });
      b.hazard([-8, -9, -18], [8, -4, -4]);
      b.bridge([-7.7, 0.3, 0], [1, 0, 0], [0, 1, 0]);
      b.cube([4, 0.4, 2.5]);
      b.button([0, 0.3, -21.5], 'b5');
      b.door([0, 0.3, -26.25], { axis: 'x', requires: ['b5'] });
      b.departure(0, 0.3, -26, 7);
      for (const z of [-21, -11, -1]) b.lamp(0, 8, z, 3, 0.6);
      b.light([0, 6.5, 0], 0xdfe8ff, 28, 18);
      b.light([0, 6.5, -21], 0xdfe8ff, 26, 18);
      b.light([0, 2, -11], 0x6fe0ff, 18, 16);
      b.sign([-1.9, 1.7, 3.99], 0, 4);
      b.say([-8, 0, -4], [8, 6, 4], 'c5_start');
      b.say([-8, -2, -14], [8, 6, -8], 'c5_mid');
      b.checkpoint([-8, 0, -26], [8, 5, -18], { pos: [0, 0.3, -19], yaw: 0 });
      return { spawn, gun: true };
    },
  },
  // 6. The Relay: bridge across, then redirect the laser to open the relay door.
  {
    ambient: 0x8a96a3, fog: [0x141b20, 16, 54],
    build(b) {
      const spawn = b.arrival(0, 0, 4, 7);
      b.hall({ x: [-10, 10], y: [-8, 9], z: [-28, 4], floor: null, n: 'metal', e: 'metal', w: 'white',
        s: [{ from: -8, to: 0, t: 'metal' }, { from: 0, to: 9, t: 'white' }],
        gaps: { s: [{ c: 0, w: 3.2, y0: 0, y1: 3.4 }], n: [{ c: -5, w: 2.4, y0: 0.3, y1: 3.3 }] } });
      b.box([-10.5, -8, -4], [10.5, 0, 4.5], 'floor');
      b.box([-10.5, -8, -28.5], [10.5, 0.3, -17], 'floor');
      b.box([-10.5, -8.5, -17], [10.5, -8, -4], 'floor');
      b.box([-10, -8, -17], [10, -7.6, -4], 'dark', { noCollide: true });
      b.hazard([-10, -9, -17], [10, -4, -4]);
      b.box([-10, -8, -17], [-9.6, 9, -4], 'metal');                 // non-portalable west wall over the chasm
      b.box([-10, 0.3, -28], [-9.6, 9, -17], 'metal');               // and on the island
      b.bridge([9.7, 0.3, 2], [-1, 0, 0], [0, 1, 0]);
      b.cube([-4, 0.4, -2], { type: 'redirect' });
      b.laser([9.65, 0.66, -21], [-1, 0, 0]);
      b.receiver([-5, 0.8, -27.8], [0, 0, 1], 'r6');
      b.door([-5, 0.3, -28.25], { axis: 'x', requires: ['r6'] });
      // relay room
      b.hall({ x: [-8, -2], y: [0.3, 6], z: [-38, -28.5], s: null, floor: 'floor' });
      const relay = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, 3.2, 12), b.game.materials.trim);
      relay.position.set(-5, 1.9, -35); b.world.scene.add(relay);
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), new THREE.MeshBasicMaterial({ color: 0x9fe8ff }));
      core.position.set(-5, 3.8, -35); b.world.scene.add(core);
      b.light([-5, 4.5, -34], 0x9fe8ff, 20, 12);
      b.trigger([-8, 0.3, -36], [-2, 4, -31], g => g.startEnding());
      for (const z of [-22, -11, -1]) b.lamp(0, 9, z, 3, 0.6);
      b.light([0, 7, 0], 0xdfe8ff, 28, 20);
      b.light([0, 7, -22], 0xffd0b8, 26, 20);
      b.sign([-1.9, 1.7, 3.99], 0, 5);
      b.say([-10, 0, -4], [10, 6, 4], 'c6_start');
      b.trigger([-7, 0.3, -28.6], [-3, 3.3, -27.5], g => g.dialogue.play('c6_open'));
      b.checkpoint([-10, 0.3, -28], [10, 5, -17], { pos: [0, 0.3, -18.5], yaw: 0 });
      return { spawn, gun: true };
    },
  },
];
