// Elevators: a detailed lift car (tread floor and undercarriage, ribbed and seamed back walls with
// vents, a control panel and speaker, roof lamp and vent ring, a roof hoist with cables and a beacon,
// two curved sliding glass doors with rails) in a glass-and-steel shaft with cross-braces, cable runs,
// a counterweight track and junction boxes.
//  - Elevator (exit): the doors slide open as you walk up, close behind you, and the car rides up
//    the shaft with you inside before the next level loads.
//  - ArrivalLift (spawn): every level starts with you riding up into the vestibule; the car
//    slows, settles and the doors open.
// The ride is shown by moving the car and the camera together (Player.camLift) while input is
// locked, so the player's physics body never pushes through the ceiling slabs.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// merge a group's direct mesh children (except `keep`) into one mesh per material
function bake(g, keep = new Set()) {
  const byMat = new Map();
  for (const c of [...g.children]) {
    if (!c.isMesh || keep.has(c)) continue;
    c.updateMatrix();
    const geo = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    geo.applyMatrix4(c.matrix);
    if (!byMat.has(c.material)) byMat.set(c.material, []);
    byMat.get(c.material).push(geo); g.remove(c);
  }
  for (const [mat, geos] of byMat) g.add(new THREE.Mesh(mergeGeometries(geos, false), mat));
  return g;
}

const DOOR_ARC = 1.9;          // radians of the front opening
const R = 1.3;                 // car radius
const BACK0 = Math.PI + DOOR_ARC / 2;   // back wall starts at the right door post (local -Z is the door centre)
const H = 3.0;                 // car height

const mats = {};
function M() {
  if (mats.frame) return mats;
  mats.frame = new THREE.MeshLambertMaterial({ color: 0x3b4146 });
  mats.panel = new THREE.MeshLambertMaterial({ color: 0xd9dcd8, side: THREE.DoubleSide });
  mats.rib = mats.frame;
  mats.floor = new THREE.MeshLambertMaterial({ color: 0x2b3034 });
  mats.glow = new THREE.MeshBasicMaterial({ color: 0xa8ecff });
  mats.lamp = mats.glow;
  mats.door = new THREE.MeshLambertMaterial({ color: 0xa9d8ee, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false });
  mats.shaft = new THREE.MeshLambertMaterial({ color: 0x23282c, side: THREE.BackSide });
  mats.shaftGlass = new THREE.MeshLambertMaterial({ color: 0x9fc7d6, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false });
  mats.warn = mats.glow;
  for (const m of new Set(Object.values(mats))) m.userData.shared = true;
  return mats;
}

// The car. Its local -Z is where the doors are (rotate the group to aim them).
export function makeCar() {
  const m = M(), g = new THREE.Group();
  const back0 = BACK0, backLen = Math.PI * 2 - DOOR_ARC;
  // floor plate with a lit ring and hazard rim
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.05, R + 0.05, 0.14, 28), m.floor); floor.position.y = 0.07; g.add(floor);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R - 0.12, 0.025, 4, 32), m.glow); rim.rotation.x = Math.PI / 2; rim.position.y = 0.15; g.add(rim);
  const sill = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.06, R + 0.06, 0.03, 28, 1, true, back0 + backLen, DOOR_ARC), m.warn); sill.position.y = 0.155; g.add(sill);
  // back wall: white panels below the hand rail and above head height, a glass band between
  // them so you can see out of the car all the way round as it rides
  const low = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 1.0, 28, 1, true, back0, backLen), m.panel); low.position.y = 0.5; g.add(low);
  const high = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H - 2.5, 28, 1, true, back0, backLen), m.panel); high.position.y = (H + 2.5) / 2; g.add(high);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 1.5, 28, 1, true, back0, backLen), m.door); band.position.y = 1.75; g.add(band);
  for (let i = 0; i <= 6; i++) {
    const a = back0 + (i / 6) * backLen;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.08, H, 0.08), m.rib);
    rib.position.set(Math.sin(a) * (R - 0.04), H / 2, Math.cos(a) * (R - 0.04)); g.add(rib);
  }
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.1, R - 0.1, 0.07, 28, 1, true, back0, backLen), m.rib); rail.position.y = 1.0; g.add(rail);
  // roof: thick cap, lamp disc, rim lights
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.08, R + 0.08, 0.22, 28), m.frame); roof.position.y = H + 0.11; g.add(roof);
  const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.55, 24), m.lamp); lamp.rotation.x = Math.PI / 2; lamp.position.y = H - 0.005; g.add(lamp);
  const top = new THREE.Mesh(new THREE.TorusGeometry(R + 0.02, 0.05, 6, 32), m.glow); top.rotation.x = Math.PI / 2; top.position.y = H - 0.02; g.add(top);
  // door frame posts and header
  for (const s of [-1, 1]) {
    const a = Math.PI + s * DOOR_ARC / 2;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, H, 0.16), m.frame);
    post.position.set(Math.sin(a) * R, H / 2, Math.cos(a) * R); post.rotation.y = a; g.add(post);
  }
  const header = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.04, R + 0.04, 0.3, 20, 1, true, back0 + backLen, DOOR_ARC), m.frame); header.position.y = H - 0.15; g.add(header);
  // ---- detail
  const put = (geo, mat, x, y, z, ry = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.y = ry; g.add(o); return o; };
  const onWall = (a, r = R) => [Math.sin(a) * r, Math.cos(a) * r];
  // floor tread: grooved rings and a centre plate
  for (const rr of [0.35, 0.65, 0.95]) { const t = put(new THREE.TorusGeometry(rr, 0.018, 3, 28), m.frame, 0, 0.142, 0); t.rotation.x = Math.PI / 2; }
  put(new THREE.CylinderGeometry(0.22, 0.22, 0.02, 20), m.panel, 0, 0.15, 0);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; put(new THREE.BoxGeometry(0.04, 0.012, 0.55), m.frame, Math.sin(a) * 0.65, 0.145, Math.cos(a) * 0.65, a); }
  // undercarriage: a dark cone with braces and a lamp underneath
  const under = put(new THREE.CylinderGeometry(R * 0.95, 0.35, 0.55, 24), m.frame, 0, -0.27, 0);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, b = put(new THREE.BoxGeometry(0.08, 0.5, 0.08), m.frame, Math.sin(a) * 0.8, -0.3, Math.cos(a) * 0.8, a); b.rotation.x = 0.6; }
  const ul = put(new THREE.CircleGeometry(0.22, 16), m.glow, 0, -0.56, 0); ul.rotation.x = Math.PI / 2;
  // wall seams on the white panels, vent slots up high and rail brackets
  for (const y of [0.32, 0.68, 2.62, 2.82]) put(new THREE.CylinderGeometry(R + 0.006, R + 0.006, 0.02, 28, 1, true, back0, backLen), m.frame, 0, y, 0);
  for (let i = 0; i < 6; i++) {
    const a = back0 + (i + 0.5) / 6 * backLen, [x, z] = onWall(a, R - 0.012);
    for (let k = 0; k < 3; k++) put(new THREE.BoxGeometry(0.34, 0.025, 0.02), m.frame, x, 2.68 + k * 0.05, z, a);
    const [bx, bz] = onWall(a, R - 0.06); put(new THREE.BoxGeometry(0.04, 0.05, 0.1), m.rib, bx, 1.0, bz, a);
  }
  // a control panel by the right door post: a dark plate, a lit floor display and three buttons
  { const a = back0 + 0.22, [x, z] = onWall(a, R - 0.03);
    put(new THREE.BoxGeometry(0.26, 0.5, 0.03), m.frame, x, 1.3, z, a);
    put(new THREE.BoxGeometry(0.18, 0.08, 0.035), m.glow, x, 1.47, z, a);
    for (let k = 0; k < 3; k++) put(new THREE.CylinderGeometry(0.025, 0.025, 0.04, 8), m.glow, x, 1.33 - k * 0.08, z, a).rotation.x = Math.PI / 2; }
  // speaker grille on the back wall
  { const a = back0 + backLen / 2, [x, z] = onWall(a, R - 0.012);
    for (let k = 0; k < 4; k++) put(new THREE.BoxGeometry(0.4, 0.02, 0.02), m.frame, x, 2.35 + k * 0.045, z, a); }
  // ceiling: a ring of vent slots round the lamp
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; put(new THREE.BoxGeometry(0.05, 0.01, 0.22), m.frame, Math.sin(a) * 0.8, H - 0.008, Math.cos(a) * 0.8, a); }
  // roof hoist: a crossbeam, a cable drum, four cables up, a beacon
  put(new THREE.BoxGeometry(2 * R, 0.18, 0.24), m.frame, 0, H + 0.31, 0);
  const drum = put(new THREE.CylinderGeometry(0.22, 0.22, 0.5, 14), m.rib, 0, H + 0.52, 0); drum.rotation.z = Math.PI / 2;
  for (const sx of [-0.55, 0.55]) for (const sz of [-0.07, 0.07]) put(new THREE.CylinderGeometry(0.02, 0.02, 2.2, 5), m.frame, sx, H + 1.4, sz);
  put(new THREE.BoxGeometry(0.12, 0.12, 0.12), m.glow, 0.85, H + 0.3, 0.4);
  // door header: a lit strip
  put(new THREE.CylinderGeometry(R + 0.05, R + 0.05, 0.04, 20, 1, true, back0 + backLen + 0.15, DOOR_ARC - 0.3), m.glow, 0, H - 0.27, 0);
  // two curved door leaves that slide round behind the back wall
  const half = DOOR_ARC / 2;
  const doors = [-1, 1].map(s => {
    const pivot = new THREE.Group(); g.add(pivot);
    const leaf = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.03, R + 0.03, H - 0.3, 14, 1, true, 0, half), m.door);
    leaf.position.y = (H - 0.3) / 2; leaf.renderOrder = 6;
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.06, H - 0.3, 0.07), m.frame);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.035, R + 0.035, 0.08, 14, 1, true, 0, half), m.frame); stripe.position.y = 1.05;
    const railT = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.035, R + 0.035, 0.06, 14, 1, true, 0, half), m.frame); railT.position.y = H - 0.33;
    const railB = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.035, R + 0.035, 0.1, 14, 1, true, 0, half), m.frame); railB.position.y = 0.05;
    pivot.add(leaf, edge, stripe, railT, railB);
    // closed: the leaf spans from the post (PI ± half) to the middle (PI)
    const startA = s < 0 ? Math.PI - half : Math.PI;
    leaf.rotation.y = 0; stripe.rotation.y = 0;
    const edgeA = s < 0 ? half : 0;      // the meeting edge, local to the pivot
    edge.position.set(Math.sin(edgeA) * (R + 0.03), (H - 0.3) / 2, Math.cos(edgeA) * (R + 0.03));
    bake(pivot, new Set([leaf]));   // edge + stripe: one mesh
    pivot.userData = { startA, s };
    pivot.rotation.y = startA;
    return pivot;
  });
  g.userData.setDoor = (t) => {   // 0 closed, 1 open (each leaf slides back by its own width)
    for (const p of doors) p.rotation.y = p.userData.startA + p.userData.s * t * (half + 0.05);
  };
  g.userData.setDoor(0);
  return bake(g);
}

// The shaft around the car: dark steel tube (or a glass one) with ribs and guide rails, from y0 to y1.
export function makeShaft(y0, y1, glass = false) {
  const m = M(), g = new THREE.Group(), h = y1 - y0;
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.35, R + 0.35, h, 24, 1, true), glass ? m.shaftGlass : m.shaft); tube.position.y = y0 + h / 2; g.add(tube);
  for (let y = y0 + 0.6; y < y1; y += 1.2) {           // ribs: they slide past the windows during a ride
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R + 0.3, 0.05, 4, 24), m.rib); ring.rotation.x = Math.PI / 2; ring.position.y = y; g.add(ring);
  }
  for (let y = y0 + 3; y < y1; y += 6) {
    const lamp = new THREE.Mesh(new THREE.TorusGeometry(R + 0.28, 0.04, 4, 24), m.glow); lamp.rotation.x = Math.PI / 2; lamp.position.y = y; g.add(lamp);
  }
  // cross-braces, cable runs and a counterweight track down the back of the shaft
  for (let y = y0 + 1.2; y + 1.2 < y1; y += 3.6) for (const a of [Math.PI * 0.25, Math.PI * 0.75, -Math.PI * 0.25, -Math.PI * 0.75]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.6, 0.06), m.rib);
    b.position.set(Math.sin(a) * (R + 0.31), y + 0.6, Math.cos(a) * (R + 0.31)); b.rotation.y = a; b.rotation.z = 0.7; g.add(b);
  }
  for (const a of [Math.PI * 0.12, -Math.PI * 0.12, Math.PI * 0.88]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, h, 5), m.frame);
    c.position.set(Math.sin(a) * (R + 0.27), y0 + h / 2, Math.cos(a) * (R + 0.27)); g.add(c);
  }
  for (const s of [-0.25, 0.25]) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.06, h, 0.12), m.frame);
    t.position.set(s, y0 + h / 2, R + 0.26); g.add(t);
  }
  for (let y = y0 + 1.5; y < y1; y += 4.5) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.4, 0.12), m.frame); box.position.set(Math.sin(2.2) * (R + 0.26), y, Math.cos(2.2) * (R + 0.26)); box.rotation.y = 2.2; g.add(box);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.13), m.glow); led.position.set(Math.sin(2.2) * (R + 0.25), y + 0.12, Math.cos(2.2) * (R + 0.25)); led.rotation.y = 2.2; g.add(led);
  }
  for (const a of [Math.PI / 2, -Math.PI / 2]) {
    const guide = new THREE.Mesh(new THREE.BoxGeometry(0.1, h, 0.1), m.frame);
    guide.position.set(Math.sin(a) * (R + 0.22), y0 + h / 2, Math.cos(a) * (R + 0.22)); g.add(guide);
  }
  return bake(g);
}

// The view from a glass shaft: other test chambers hanging in the dark round the shaft, plain
// boxes with dark edge frames and lit windows, joined by box corridors and held up by struts.
// `avoid` is the level's bounding box: nothing is placed where it could poke into the level.
function makeView(pos, avoid, ruins, seed) {
  let a = seed >>> 0;
  const rnd = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const panel = new THREE.MeshLambertMaterial({ color: ruins ? 0xb3a17f : 0xdde2e5 });
  const frame = new THREE.MeshLambertMaterial({ color: ruins ? 0x4a3f30 : 0x3b4146 });
  const glow = new THREE.MeshBasicMaterial({ color: ruins ? 0xffd9a0 : 0xbfeaff });
  const g = new THREE.Group(), box = new THREE.Box3(), pad = new THREE.Vector3(2, 2, 2);
  const clear = (c, s) => { box.setFromCenterAndSize(c, s).expandByVector(pad); return !box.intersectsBox(avoid) && Math.hypot(c.x - pos.x, c.z - pos.z) - Math.max(s.x, s.z) / 2 > 4; };
  const add = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); g.add(o); };
  const cubes = [];
  for (let i = 0; i < 160 && cubes.length < 26; i++) {
    const ang = rnd() * Math.PI * 2, r = 12 + rnd() * 34;
    const s = new THREE.Vector3(6 + rnd() * 8, 4 + rnd() * 5, 6 + rnd() * 8);
    const c = new THREE.Vector3(pos.x + Math.sin(ang) * r, pos.y - 6 + rnd() * 42, pos.z + Math.cos(ang) * r);
    if (!clear(c, s) || cubes.some(o => Math.abs(o.c.x - c.x) < (o.s.x + s.x) / 2 + 2 && Math.abs(o.c.y - c.y) < (o.s.y + s.y) / 2 + 2 && Math.abs(o.c.z - c.z) < (o.s.z + s.z) / 2 + 2)) continue;
    cubes.push({ c, s });
    add(new THREE.BoxGeometry(s.x, s.y, s.z), panel, c.x, c.y, c.z);
    // edge frames: the four vertical corners and the top and bottom rims
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(new THREE.BoxGeometry(0.3, s.y + 0.3, 0.3), frame, c.x + sx * s.x / 2, c.y, c.z + sz * s.z / 2);
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) add(new THREE.BoxGeometry(s.x, 0.3, 0.3), frame, c.x, c.y + sy * s.y / 2, c.z + sz * s.z / 2);
      for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.3, 0.3, s.z), frame, c.x + sx * s.x / 2, c.y + sy * s.y / 2, c.z);
    }
    // a lit observation window on the side facing the shaft
    const fx = Math.abs(pos.x - c.x) > Math.abs(pos.z - c.z);
    const sg = fx ? Math.sign(pos.x - c.x) : Math.sign(pos.z - c.z);
    const ww = (fx ? s.z : s.x) * 0.55;
    if (fx) add(new THREE.BoxGeometry(0.1, 1.1, ww), glow, c.x + sg * (s.x / 2 + 0.05), c.y + s.y * 0.15, c.z);
    else add(new THREE.BoxGeometry(ww, 1.1, 0.1), glow, c.x, c.y + s.y * 0.15, c.z + sg * (s.z / 2 + 0.05));
    // a strut down into the dark
    add(new THREE.BoxGeometry(0.6, 30, 0.6), frame, c.x, c.y - s.y / 2 - 15, c.z);
  }
  // corridors: each chamber to its nearest neighbour, as three straight box runs (x, z, then y)
  const seg = (p, q) => {
    const c = p.clone().add(q).multiplyScalar(0.5), d = q.clone().sub(p);
    const s = new THREE.Vector3(Math.abs(d.x) + 1.8, Math.abs(d.y) + 1.8, Math.abs(d.z) + 1.8);
    if (box.setFromCenterAndSize(c, s).expandByVector(pad).intersectsBox(avoid)) return false;
    add(new THREE.BoxGeometry(s.x, s.y, s.z), panel, c.x, c.y, c.z);
    return true;
  };
  for (const A of cubes) {
    let B = null, bd = Infinity;
    for (const o of cubes) { const dd = o === A ? Infinity : o.c.distanceTo(A.c); if (dd < bd) { bd = dd; B = o; } }
    if (!B || bd > 40) continue;
    const p1 = new THREE.Vector3(B.c.x, A.c.y, A.c.z), p2 = new THREE.Vector3(B.c.x, A.c.y, B.c.z);
    seg(A.c, p1) && seg(p1, p2) && seg(p2, B.c);
  }
  return bake(g);
}

const ease = (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

// Exit lift. opts.yaw aims the doors (default PI: doors face +Z, the usual approach).
export class Elevator {
  constructor(game, world, pos, opts = {}) {
    this.game = game; this.world = world; this.pos = new THREE.Vector3(...pos); this.used = false;
    this.yaw = opts.yaw ?? Math.PI;
    this.ride = opts.ride ?? 5.0;                 // seconds of ride before the next level loads
    this.car = makeCar(); this.car.position.copy(this.pos); this.car.rotation.y = this.yaw;
    // the shaft starts at the corridor ceiling: below it the room shows round the car
    // plunge (3-6): KESTREL drives the car down the shaft and it breaks; a deep shaft below for the fall
    this.plunge = !!opts.plunge;
    // down: an underworks service lift that takes you deeper (the glass shaft runs below the car)
    this.down = !!opts.down;
    // an ordinary exit shaft is glass: on the way up you see the other test chambers round it
    this.shaft = makeShaft(opts.shaftFrom ?? 3.3, 34, !this.plunge); this.shaft.position.copy(this.pos); this.shaft.rotation.y = this.yaw;
    if (this.down) { const below = makeShaft(-34, 0, true); below.position.copy(this.pos); below.rotation.y = this.yaw; world.scene.add(below); this.below = below; }
    if (this.plunge) { const deep = makeShaft(-120, 0); deep.position.copy(this.pos); deep.rotation.y = this.yaw; world.scene.add(deep); this.deep = deep; }
    this.requires = opts.requires || null;
    world.scene.add(this.car, this.shaft);
    const Rr = game.R;
    const col = world.physics.createCollider(Rr.ColliderDesc.cylinder(0.07, R + 0.05).setTranslation(this.pos.x, this.pos.y + 0.07, this.pos.z), world.fixedBody);
    world.setMeta(col, { kind: 'static', portalable: false });
    // back wall collider (a ring of thin boxes, leaving the door arc open)
    for (let i = 0; i < 7; i++) {
      const a = this.yaw + BACK0 + (i + 0.5) / 7 * (Math.PI * 2 - DOOR_ARC);
      const c = world.physics.createCollider(Rr.ColliderDesc.cuboid(0.55, H / 2, 0.06)
        .setTranslation(this.pos.x + Math.sin(a) * (R + 0.05), this.pos.y + H / 2, this.pos.z + Math.cos(a) * (R + 0.05))
        .setRotation(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, a, 0))), world.fixedBody);
      world.setMeta(c, { kind: 'static', portalable: false });
    }
    this.door = 0; this.t = 0; this.phase = 'idle';
    this.light = world.pointLight(0xdff2ff, 6, 6, new THREE.Vector3(this.pos.x, this.pos.y + 2.6, this.pos.z));
  }
  tick(dt) {
    const g = this.game, p = g.player.pos;
    const d = Math.hypot(p.x - this.pos.x, p.z - this.pos.z), dy = Math.abs(p.y - this.pos.y - 1);
    if (this.phase === 'idle') {
      const want = d < 4.5 && dy < 2 && (!this.requires || this.world.signal(this.requires)) ? 1 : 0;
      this.door += Math.sign(want - this.door) * Math.min(Math.abs(want - this.door), dt * 1.6);
      if (d < 0.8 && dy < 1.2 && this.door > 0.6) {
        this.used = true;
        if (g.skipLiftRide) { g.completeChamber(); this.phase = 'gone'; return; }
        this.phase = 'closing'; this.t = 0; g.lockInput = true; g.sfx?.liftDoor?.();
      }
    } else if (this.phase === 'closing') {
      this.t += dt; this.door = Math.max(0, 1 - this.t / 0.8);
      this.hold();
      if (this.t > 1.0) { this.phase = this.plunge ? 'plunge' : 'riding'; this.t = 0; g.sfx?.elevator?.(); if (!this.plunge) this.openView(); }
    } else if (this.phase === 'riding') {
      this.t += dt; this.hold();
      const k = Math.min(1, this.t / this.ride);
      const y = (this.down ? -1 : 1) * (20 * ease(k) + (k >= 1 ? (this.t - this.ride) * 3 : 0));
      this.car.position.y = this.pos.y + y; g.player.camLift = y;
      if (this.light) this.light.position.y = this.pos.y + 2.6 + y;
      if (this.t > this.ride + 0.15) { this.phase = 'gone'; g.completeChamber(); }
    }
    else if (this.phase === 'plunge') this.plungeTick(dt);
    this.car.userData.setDoor(this.door);
  }
  // KESTREL's push: a short rise, a jolt, then the car drops, breaks apart and you fall with it
  plungeTick(dt) {
    const g = this.game, pl = g.player, t0 = this.t; this.t += dt; const t = this.t;
    const crossed = (s) => t0 < s && t >= s;
    this.hold();
    let y = 0;
    if (t < 0.6) y = 0.4 * ease(t / 0.6);
    else if (t < 2.4) { y = 0.4 + (Math.random() - 0.5) * 0.04; }
    else if (!this.broken) { const u = t - 2.4; y = 0.4 - 4.9 * u * u; }
    else y = this.brokeY;   // after the break the camera stays put and the shaft streams past (below)
    if (crossed(0.6)) { g.dialogue.play(this.plungeLine || 'push_start'); g.sfx?.lock?.(); if (this.light) this.light.color.set(0xff4030); }
    if (crossed(2.4)) g.sfx?.elevator?.();
    // 2.4 s + 2.1 s of free fall: the brakes shear and the car comes apart round you
    if (!this.broken && t > 4.5) {
      this.broken = true; this.brokeAt = t; this.brokeY = y; this.brokeV = 9.8 * (t - 2.4);
      this.car.visible = false; if (this.light) this.light.visible = false;
      g.sfx?.orbExplode?.(); g.sfx?.powerDown?.();
      g.dialogue.play(this.fallLine || 'fall_lines');
    }
    if (!this.broken) this.car.position.y = this.pos.y + y;
    pl.camLift = y + (this.broken ? 0 : (Math.random() - 0.5) * 0.03 * Math.min(1, Math.max(0, t - 0.6)));
    pl.camRoll = this.broken ? Math.sin((t - this.brokeAt) * 1.7) * 0.35 : 0;
    // keep falling until the lines are over (at least 3 s, at most 14 s), then land in the next level
    if (this.broken && ((t - this.brokeAt > 3 && !g.dialogue.current) || t - this.brokeAt > 14)) {
      this.phase = 'gone'; pl.camRoll = 0;
      // recycle the deep shaft so the camera never leaves it
      g.completeChamber();
    }
    if (this.deep && this.broken) {
      // distance fallen since the break, wrapped to the shaft's 6 m lamp spacing: an endless shaft
      const u = t - this.brokeAt, fallen = this.brokeV * u + 6 * u * u;
      this.deep.position.y = this.pos.y + this.brokeY + 60 + (fallen % 6);   // camera mid-shaft
    }
  }
  // build the chambers outside the glass when the ride starts (the level is complete by then), and
  // push the fog back so they show; the next level sets its own fog
  openView() {
    if (this.view) return;
    const scene = this.world.scene, avoid = new THREE.Box3(), b = new THREE.Box3();
    scene.traverse(o => {
      if (!o.isMesh || o === this.car || o === this.shaft || o.parent === this.car || o.parent === this.shaft || !o.geometry) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
      if (b.getSize(new THREE.Vector3()).length() < 400) avoid.union(b);   // skip anything sky-sized
    });
    if (avoid.isEmpty()) avoid.setFromCenterAndSize(this.pos, new THREE.Vector3(1, 1, 1));
    const seed = Math.round(this.pos.x * 73 + this.pos.z * 31 + this.pos.y * 17 + (this.game.chamber || 0) * 977);
    this.view = makeView(this.down ? this.pos.clone().setY(this.pos.y - 34) : this.pos, avoid, !!this.game.themeDef?.crumble, seed);
    scene.add(this.view);
    if (scene.fog) { scene.fog.near = Math.max(scene.fog.near, 25); scene.fog.far = Math.max(scene.fog.far, 110); }
  }
  // keep the player still in the middle of the car while the doors close and it rides
  hold() {
    const pl = this.game.player;
    if (pl.vel) pl.vel.set(0, Math.min(0, pl.vel.y), 0);
  }
}

// Arrival lift at the spawn: the level opens with you riding up into place, then the doors open.
export class ArrivalLift {
  constructor(game, world, pos, opts = {}) {
    this.game = game; this.world = world; this.pos = new THREE.Vector3(...pos);
    this.yaw = opts.yaw ?? 0;                 // doors face -Z (the vestibule) by default
    this.car = makeCar(); this.car.position.copy(this.pos); this.car.rotation.y = this.yaw;
    this.shaft = makeShaft(-9, 0.2); this.shaft.position.copy(this.pos); this.shaft.rotation.y = this.yaw;
    world.scene.add(this.car, this.shaft);
    const Rr = game.R;
    const col = world.physics.createCollider(Rr.ColliderDesc.cylinder(0.07, R + 0.05).setTranslation(this.pos.x, this.pos.y + 0.07, this.pos.z), world.fixedBody);
    world.setMeta(col, { kind: 'static', portalable: false });
    this.rise = opts.rise ?? 2.2; this.t = 0; this.phase = 'wait'; this.door = 0;
    this.light = world.pointLight(0xdff2ff, 6, 6, new THREE.Vector3(this.pos.x, this.pos.y + 2.6, this.pos.z));
  }
  tick(dt) {
    const g = this.game;
    if (this.phase === 'wait') {
      // only when the level starts at this lift (not on a checkpoint respawn far away)
      const p = g.player.pos, near = Math.hypot(p.x - this.pos.x, p.z - this.pos.z) < 1.2;
      // never leave it shut: if the first tick ran before the player was placed (or on a checkpoint
      // respawn) a closed door could trap someone inside, so an arrival lift we skip is always open
      if (!near || g.skipLiftRide) { this.phase = 'open'; this.door = 1; this.car.userData.setDoor(this.door); return; }
      this.phase = 'rising'; g.lockInput = true;
    }
    if (this.phase === 'rising') {
      this.t += dt;
      const k = Math.min(1, this.t / this.rise);
      const y = -6 * (1 - ease(k));
      this.car.position.y = this.pos.y + y; g.player.camLift = y;
      if (this.light) this.light.position.y = this.pos.y + 2.6 + y;
      if (g.player.vel) g.player.vel.set(0, Math.min(0, g.player.vel.y), 0);
      if (k >= 1) { this.phase = 'opening'; this.t = 0; g.player.camLift = 0; g.sfx?.liftDoor?.(); }
    } else if (this.phase === 'opening') {
      this.t += dt; this.door = Math.min(1, this.t / 0.9);
      if (this.t > 0.35) g.lockInput = false;
      if (this.door >= 1) this.phase = 'open';
    }
    this.car.userData.setDoor(this.door);
  }
}
