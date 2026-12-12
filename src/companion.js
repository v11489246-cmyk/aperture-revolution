// KESTREL: the player's companion core (original design) and, at the end, the final boss.
//
// Look: the supplied spherical core shell ("Wheatley Homepod Mini V2" by ryanfiller, CC BY; converted by
// tools/convert-stl.mjs) with handles, bands and grilles, and a round LED-matrix eye in the middle of
// the front opening (green for KESTREL, yellow for WREN) that draws its own iris, pupil and lids. The
// body turns so the eye faces the player (or a look target). Blades slide out of the sides in hostile
// moods. Moods drive the eye, the blades and body motion.
// The same model is used in every chamber and in the boss arena ('hostile' mood transforms it).
import * as THREE from 'three';
import { quality } from './settings.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { meshGeometry } from './assets/meshes.js';

const GREEN = [77, 255, 106], GREEN_HOT = [170, 255, 120], DIM = [8, 34, 14];
// Eye palettes: KESTREL's green, WREN's yellow (blue kept for older saves/tests). on / hot (bright) / dim LED colours, plus glow tint.
export const EYE_PALETTES = {
  green: { on: GREEN, hot: GREEN_HOT, dim: DIM, glow: [0.3, 1, 0.42], hex: 0x4dff6a },
  blue: { on: [70, 170, 255], hot: [160, 220, 255], dim: [6, 18, 40], glow: [0.3, 0.7, 1], hex: 0x4aaaff },
  yellow: { on: [255, 214, 60], hot: [255, 240, 150], dim: [40, 30, 6], glow: [1, 0.85, 0.25], hex: 0xffd43c },
};

// ------------------------------------------------------------------ textures
function shellTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#d9d6cc'; g.fillRect(0, 0, 256, 256);
  // panel seams
  g.strokeStyle = 'rgba(60,58,52,0.55)'; g.lineWidth = 2;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke(); g.beginPath(); g.moveTo(i * 64 + (i % 2) * 20, 0); g.lineTo(i * 64 + (i % 2) * 20, 256); g.stroke(); }
  // grime: soft dark blotches, heavier at the bottom
  for (let i = 0; i < 70; i++) {
    const x = Math.random() * 256, y = Math.random() * 256, r = 6 + Math.random() * 26;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, `rgba(70,62,48,${0.08 + (y / 256) * 0.18})`); grd.addColorStop(1, 'rgba(70,62,48,0)');
    g.fillStyle = grd; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // scratches
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * 256, y = Math.random() * 256, a = Math.random() * Math.PI, l = 4 + Math.random() * 22;
    g.strokeStyle = Math.random() < 0.6 ? 'rgba(255,255,250,0.55)' : 'rgba(40,36,30,0.45)'; g.lineWidth = Math.random() < 0.8 ? 0.7 : 1.4;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  // rivets along seams
  g.fillStyle = 'rgba(90,86,78,0.9)';
  for (let i = 0; i <= 4; i++) for (let k = 0; k < 16; k++) g.fillRect(k * 16 + 6, i * 64 - 1, 2.5, 2.5);
  // stencilled unit marking
  g.fillStyle = 'rgba(40,90,48,0.75)'; g.font = 'bold 18px monospace'; g.fillText('KS-7', 150, 120);
  g.fillStyle = 'rgba(40,90,48,0.6)'; g.fillRect(150, 126, 44, 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2;
  return t;
}

// The eye: a 16x16 LED matrix drawn into a small canvas (nearest filtering keeps it crisp).
const N = 16, CELL = 4;
export class EyeDisplay {
  constructor(palette = EYE_PALETTES.green) {
    this.pal = palette;
    this.canvas = document.createElement('canvas'); this.canvas.width = this.canvas.height = N * CELL;
    this.g = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.magFilter = THREE.NearestFilter; this.tex.minFilter = THREE.NearestFilter; this.tex.generateMipmaps = false;
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.state = { lx: 0, ly: 0, open: 1, iris: 'ring', pupil: [4, 3], bright: 1, glitch: 0 };
    this.key = ''; this.t = 0;
    this.draw();
  }
  // shapes: ring (normal), wide (thin ring, big), happy (lower arc), squint (flattened), jagged (boss), x (stunned)
  draw() {
    const s = this.state, g = this.g;
    const cx = 7.5 + s.lx * 2.2, cy = 7.5 + s.ly * 2.2;
    const hot = s.bright > 1.2, on = hot ? this.pal.hot : this.pal.on, DIM = this.pal.dim;
    const b = Math.min(1, s.bright);
    g.fillStyle = '#020604'; g.fillRect(0, 0, N * CELL, N * CELL);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = x - 7.5, dy = (y - 7.5) / Math.max(0.15, s.open);
      const r = Math.hypot(dx, dy);
      let lit = 0;
      if (Math.abs(y - 7.5) > 7.5 * s.open + 0.5) { lit = -1; }
      else {
        const ang = Math.atan2(dy, dx);
        if (s.iris === 'ring') lit = r > 3.6 && r < 6.6 ? 0.55 : 0;
        else if (s.iris === 'wide') lit = r > 5.4 && r < 7.4 ? 0.6 : 0;
        else if (s.iris === 'happy') lit = r > 3.6 && r < 6.6 && dy > -1 ? 0.6 : 0;
        else if (s.iris === 'squint') lit = r > 3.2 && r < 6.2 && Math.abs(dy) < 2.6 ? 0.6 : 0;
        else if (s.iris === 'jagged') { const rr = 5.2 + Math.sin(ang * 6 + this.t * 6) * 1.3; lit = r > rr - 1.4 && r < rr + 0.6 ? 0.85 : (r < 7.6 && (x + y + Math.floor(this.t * 8)) % 7 === 0 ? 0.25 : 0); }
        else if (s.iris === 'x') lit = Math.abs(Math.abs(dx) - Math.abs(y - 7.5)) < 0.8 && r < 6.5 ? 0.7 : 0;
        // rectangular pupil follows the look direction
        const [pw, ph] = s.pupil;
        if (s.iris !== 'x' && Math.abs(x + 0.5 - (cx + 0.5)) <= pw / 2 && Math.abs(y + 0.5 - (cy + 0.5)) <= ph / 2 * Math.max(0.3, s.open)) lit = 1;
        if (s.glitch && Math.random() < s.glitch * 0.25) lit = Math.random();
      }
      if (lit < 0) continue;
      const k = lit > 0 ? lit * b : 0;
      const col = k > 0 ? on.map((v, i) => Math.round(DIM[i] + (v - DIM[i]) * k)) : DIM;
      g.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`;
      g.fillRect(x * CELL, y * CELL, CELL - 1, CELL - 1);
    }
    this.tex.needsUpdate = true;
  }
  update(dt) {
    this.t += dt;
    const s = this.state;
    const key = [s.lx.toFixed(2), s.ly.toFixed(2), s.open.toFixed(2), s.iris, s.pupil.join(','), s.bright.toFixed(1), s.glitch > 0 || s.iris === 'jagged' ? (this.t * 15 | 0) : 0].join('|');
    if (key !== this.key) { this.key = key; this.draw(); }
  }
}

// ------------------------------------------------------------------ model
let shellTex = null;
// style: { eye: 'green' | 'blue', tint: shell colour multiplier, mast: pennant mast (KESTREL only),
//          halo: ring antenna (WREN) }
export function makeCompanionModel(style = {}) {
  shellTex ||= shellTexture();
  const pal = EYE_PALETTES[style.eye || 'green'];
  const shell = new THREE.MeshLambertMaterial({ map: shellTex, flatShading: style.smooth ? false : true, color: style.tint ?? 0xffffff });
  const metal = new THREE.MeshLambertMaterial({ color: 0x3a3f44 });
  const dark = new THREE.MeshLambertMaterial({ color: 0x1c2024 });
  const brass = new THREE.MeshLambertMaterial({ color: 0x8a7a4a });
  const cable = new THREE.MeshLambertMaterial({ color: 0x23272a });
  const cableRed = new THREE.MeshLambertMaterial({ color: 0x7a2a24 });
  const eye = new EyeDisplay(pal);
  const eyeMat = new THREE.MeshBasicMaterial({ map: eye.tex });
  const glow = new THREE.MeshBasicMaterial({ color: pal.hex });
  const pennantMat = new THREE.MeshLambertMaterial({ color: 0x3f7f4a, side: THREE.DoubleSide });

  const root = new THREE.Group(); root.name = 'kestrel';
  const body = new THREE.Group(); body.name = 'body'; root.add(body);
  const add = (parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); parent.add(m); return m; };

  // the shell: the supplied core mesh (tools/convert-stl.mjs), off-white shell, grey bands, dark handles
  const coreShell = new THREE.MeshLambertMaterial({ color: style.tint ?? 0xe9e5da });
  const bands = new THREE.MeshLambertMaterial({ color: 0xa9aeb3 }), handles = new THREE.MeshLambertMaterial({ color: 0x34383d });
  // style.lite: the reduced shell for small cores seen from a distance (EVELYN's backup cores)
  const shellMesh = new THREE.Mesh(meshGeometry('core', style.lite ? 14 : 0), [coreShell, bands, handles]);
  shellMesh.userData.sharedGeo = true; body.add(shellMesh);
  // the eye, in the middle of the front opening: a dark socket, the LED eye (round), a glowing rim
  const frame = new THREE.Group(); frame.position.z = 0.33; body.add(frame);
  add(frame, new THREE.CircleGeometry(0.335, 28), dark, 0, 0, -0.03);
  add(frame, new THREE.TorusGeometry(0.3, 0.022, 6, 32), metal, 0, 0, 0.005);
  add(frame, new THREE.TorusGeometry(0.262, 0.012, 5, 32), glow, 0, 0, 0.012);
  const panel = add(frame, new THREE.CircleGeometry(0.25, 32), eyeMat, 0, 0, 0.01); panel.name = 'eye';
  // eyelids: an upper and a lower shutter over the round eye. Each is the part of the eye disc beyond
  // a straight lid line, rebuilt when the line moves (see setLids): height and slant make expressions
  const lidMat = new THREE.MeshLambertMaterial({ color: style.lid ?? 0xc8ccd0, side: THREE.DoubleSide });
  const edgeMat = new THREE.MeshBasicMaterial({ color: 0x1a1d20 });
  const mkLid = (name) => {
    const g = new THREE.Group(); g.name = name; frame.add(g);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(LID_SEG * 9 + 9), 3));
    const m = new THREE.Mesh(geo, lidMat); m.position.z = 0.016; m.frustumCulled = false; g.add(m);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(1, 0.016, 0.008), edgeMat); edge.position.z = 0.02; g.add(edge);
    g.userData = { mesh: m, edge, key: '' };
    return g;
  };
  const lidTop = mkLid('lidTop'), lidBot = mkLid('lidBot');
  // hidden hinges at the sides: only the blades show, sliding out of the shell in hostile moods
  const arms = [];
  for (const side of [-1, 1]) {
    const hinge = new THREE.Group(); hinge.name = side < 0 ? 'armL' : 'armR'; hinge.position.set(side * 0.4, 0.0, -0.02); body.add(hinge);
    const fin = new THREE.Group(); fin.name = 'fin'; fin.position.set(side * 0.06, 0, 0); hinge.add(fin);
    const blade = add(fin, new THREE.ConeGeometry(0.04, 0.26, 4), dark, side * 0.03, -0.2, 0, Math.PI); blade.name = 'blade'; blade.scale.setScalar(0.01);
    arms.push({ hinge, fin, blade, side });
  }
  // (no mast on this shell; the pennant mesh stays hidden for the shared animation code)
  const mast = new THREE.Group(); mast.name = 'mast'; body.add(mast);
  const pg = new THREE.PlaneGeometry(0.16, 0.08, 4, 1);
  const pennant = add(mast, pg, pennantMat); pennant.name = 'pennant'; pennant.visible = false;
  // a small thruster glow under the shell
  const jet = add(body, new THREE.CylinderGeometry(0.05, 0.02, 0.1, 8), new THREE.MeshBasicMaterial({ color: pal.hex, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }), 0, -0.47, 0); jet.name = 'jet';
  // Merge every static mesh into one mesh per material within each moving group (body, frame
  // parts, lids, arm hinges, fins, mast): ~50 parts become ~14 draw calls.
  const keep = new Set([panel, pennant, jet, shellMesh, ...arms.map(a => a.blade)]);
  for (const g of [body, mast, ...arms.flatMap(a => [a.hinge, a.fin])]) bake(g, keep);
  root.traverse(o => { if (o.isMesh) { o.castShadow = false; o.userData.sharedGeo = false; } });
  const parts = { root, body, eye, eyeMat, lidTop, lidBot, arms, pennant, jet, glow, mast, pal };
  setLids(parts, 0.8, 0, -0.85, 0);
  return parts;
}

// ------------------------------------------------------------------ eyelids
const LID_R = 0.262, LID_SEG = 40;
// Lid lines in eye radii: `top` is the height of the upper lid's edge (1 = fully open, 0 = centre,
// below 0 = closing past centre), `bot` the lower lid's edge (-1 = open). Slants tilt each edge
// (positive raises its right end as seen from the front). The upper lid covers the eye above its
// line, the lower lid below its line; they never cross.
export function setLids(P, top, slTop, bot, slBot) {
  if (bot > top - 0.02) { const m = (top + bot) / 2; top = m + 0.01; bot = m - 0.01; }
  lidShape(P.lidTop, top, slTop, 1);
  lidShape(P.lidBot, bot, slBot, -1);
}
function lidShape(g, h, sl, dir) {
  const u = g.userData, key = h.toFixed(3) + sl.toFixed(3);
  if (u.key === key) return; u.key = key;
  // region of the disc where dir * (y - (h*R + sl*x)) > 0: arc points that qualify, plus the two chord ends
  const R = LID_R, c = h * R, pts = [];
  const inside = (x, y) => dir * (y - (c + sl * x)) > 0;
  let prev = null;
  for (let i = 0; i <= LID_SEG; i++) {
    const a = (i / LID_SEG) * Math.PI * 2, x = Math.cos(a) * R, y = Math.sin(a) * R, inn = inside(x, y);
    if (prev && prev.inn !== inn) {
      // edge crossing between prev and this point: solve along the arc segment (linear is close enough)
      const f1 = dir * (prev.y - (c + sl * prev.x)), f2 = dir * (y - (c + sl * x)), t = f1 / (f1 - f2);
      pts.push([prev.x + (x - prev.x) * t, prev.y + (y - prev.y) * t, 1]);
    }
    if (inn && i < LID_SEG) pts.push([x, y, 0]);
    prev = { x, y, inn };
  }
  const pos = u.mesh.geometry.attributes.position, arr = pos.array; let n = 0;
  const chord = pts.filter(p => p[2]);
  if (pts.length >= 3) {
    // order points around their centroid and fan (the region is convex)
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    pts.sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
    for (let i = 0; i < pts.length && n < LID_SEG * 3 + 3; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      arr.set([cx, cy, 0, a[0], a[1], 0, b[0], b[1], 0], n * 3); n += 3;
    }
  }
  pos.needsUpdate = true; u.mesh.geometry.setDrawRange(0, n); u.mesh.geometry.computeVertexNormals();
  u.mesh.visible = n > 0;
  // dark edge strip along the chord
  if (chord.length === 2) {
    const [a, b] = chord; u.edge.visible = true;
    u.edge.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.02);
    u.edge.scale.x = Math.hypot(b[0] - a[0], b[1] - a[1]); u.edge.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]);
  } else u.edge.visible = false;
}

// Merge `group`'s static meshes (its own children and those of plain sub-groups such as the eye
// frame) into one mesh per material, leaving named/animated sub-groups and `keep` meshes alone.
function bake(group, keep) {
  group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const byMat = new Map(), victims = [];
  const visit = (o) => {
    for (const c of [...o.children]) {
      if (c.isMesh && !keep.has(c)) {
        const geo = (c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, c.matrixWorld));
        for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
        if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
        (byMat.get(c.material) || byMat.set(c.material, []).get(c.material)).push(geo);
        victims.push(c);
      } else if (!c.isMesh && !c.name) visit(c);       // unnamed helper groups (the eye frame) are static
    }
  };
  visit(group);
  for (const v of victims) v.parent.remove(v);
  for (const [mat, geos] of byMat) group.add(new THREE.Mesh(mergeGeometries(geos, false), mat));
}

// ------------------------------------------------------------------ behaviour
// Mood presets: eye shape, lid opening, pupil size, arm pose, body motion.
export const MOODS = {
  neutral:    { iris: 'ring',   open: 0.85, pupil: [4, 3], arms: 0.15, bright: 1, lt: 0.62, st: 0,     lb: -0.8,  sb: 0 },
  confident:  { iris: 'squint', open: 0.5,  pupil: [4, 2], arms: 0.45, bright: 1, tilt: 0.35, lt: 0.28, st: 0.08,  lb: -0.72, sb: 0 },
  boast:      { iris: 'squint', open: 0.45, pupil: [5, 2], arms: 0.7,  bright: 1.1, tilt: 0.5, lt: 0.2,  st: -0.12, lb: -0.55, sb: 0.1 },
  surprised:  { iris: 'wide',   open: 1.0,  pupil: [2, 2], arms: -0.4, bright: 1.1, lt: 1.05, st: 0,     lb: -1.05, sb: 0 },
  scared:     { iris: 'wide',   open: 1.0,  pupil: [2, 2], arms: -0.7, bright: 0.9, shake: 1, lt: 1.05, st: 0.35,  lb: -0.9,  sb: -0.2 },
  excited:    { iris: 'happy',  open: 0.8,  pupil: [4, 4], arms: 0.9,  bright: 1.15, spin: 1, lt: 0.9,  st: 0,     lb: -0.2,  sb: 0 },
  embarrassed:{ iris: 'happy',  open: 0.35, pupil: [3, 2], arms: -0.2, bright: 0.7, look: [0.6, 0.7], lt: 0.35, st: 0.25,  lb: -0.25, sb: 0 },
  suspicious: { iris: 'squint', open: 0.35, pupil: [2, 3], arms: 0.0,  bright: 0.95, look: [-0.7, 0], lt: 0.18, st: -0.2,  lb: -0.35, sb: 0.15 },
  sad:        { iris: 'ring',   open: 0.55, pupil: [3, 3], arms: -0.5, bright: 0.7, look: [0, 0.6], lt: 0.42, st: 0.45,  lb: -0.75, sb: 0 },
  hostile:    { iris: 'jagged', open: 0.6,  pupil: [2, 5], arms: 1.2,  bright: 1.6, blades: 1, lt: 0.32, st: -0.6,  lb: -0.62, sb: 0 },
  furious:    { iris: 'jagged', open: 0.4,  pupil: [1, 6], arms: 1.4,  bright: 1.9, blades: 1, shake: 0.5, lt: 0.1,  st: -0.75, lb: -0.42, sb: 0.25 },
  stunned:    { iris: 'x',      open: 0.9,  pupil: [0, 0], arms: -0.9, bright: 0.8, glitch: 0.6, wobble: 1, lt: 0.55, st: 0.4,   lb: -0.5,  sb: -0.35 },
  dying:      { iris: 'ring',   open: 0.25, pupil: [2, 1], arms: -1.1, bright: 0.25, glitch: 0.4, lt: 0.05, st: 0.1,   lb: -0.3,  sb: 0 },
};

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion();
// The floating companion. In 'follow' mode it hovers near the player inside the chamber, stopping
// short of walls (ray cast against static geometry); in 'anchor' mode it hovers at a fixed point.
export class Companion {
  constructor(game, world, pos, opts = {}) {
    this.game = game; this.world = world;
    this.parts = makeCompanionModel(opts.style);
    this.root = this.parts.root;
    this.root.scale.setScalar(opts.scale || 1);
    this.name = opts.name || 'kestrel';
    this.pos = new THREE.Vector3(...pos); this.vel = new THREE.Vector3();
    this.anchor = this.pos.clone();
    this.follow = opts.follow !== false;
    this.side = opts.side ?? 1; this.dist = opts.dist ?? 2.4; this.lift = opts.lift ?? 1.3;
    this.root.position.copy(this.pos);
    world.scene.add(this.root);
    this.mood = 'neutral'; this.moodTimer = 0; this.baseMood = opts.mood || 'neutral';
    this.cur = { open: 0.85, arms: 0.15, tilt: 0, spin: 0, shake: 0, bright: 1, blades: 0, lt: 0.62, st: 0, lb: -0.8, sb: 0 };
    this.t = Math.random() * 10; this.yaw = 0; this.blink = 2 + Math.random() * 3; this.spinAngle = 0;
    // its green glow light costs a per-pixel light; skipped on the low preset
    this.light = opts.light === false || quality().maxLights <= 2 ? null : world.pointLight(this.parts.pal.hex, 3, 4, this.pos);
    this.lookTarget = null; this.setMood(this.baseMood);
    this.hanger = opts.hang === false ? null : new CeilingHanger(game, world, opts.lampColors);
    // near: rails set well in from the wall (about 0.38 of the hall's width, 2 m off the middle of a 16 m lab) and the core hangs
    // just above head height, so it stays close beside you (WREN)
    this.near = !!opts.near;
    // following cores ride fixed rails along the room ceilings, by the side wall, instead of
    // hovering in front of the player
    this.rails = this.follow && this.hanger ? buildRails(world, this.side, this.near) : null;
  }
  // mood for `dur` seconds (then back to the base mood); dur 0 = until changed
  setMood(m, dur = 0) {
    if (!MOODS[m]) return;
    this.mood = m; this.moodTimer = dur;
    const d = MOODS[m], s = this.parts.eye.state;
    s.iris = d.iris; s.pupil = d.pupil.slice(); s.glitch = d.glitch || 0;
  }
  setBase(m) { this.baseMood = m; this.setMood(m); }
  tick() {}
  // per-frame (render) update: motion and animation, never touches physics
  update(dt, camPos) {
    this.t += dt;
    if (this.moodTimer > 0 && (this.moodTimer -= dt) <= 0) this.setMood(this.baseMood);
    const d = MOODS[this.mood], c = this.cur, P = this.parts;
    const k = 1 - Math.exp(-dt * 7);
    for (const q of ['lt', 'st', 'lb', 'sb']) c[q] += ((d[q] ?? 0) - c[q]) * (1 - Math.exp(-dt * 10));
    c.open += (d.open - c.open) * k; c.arms += (d.arms - c.arms) * k; c.tilt += ((d.tilt || 0) - c.tilt) * k;
    c.shake += ((d.shake || 0) - c.shake) * k; c.bright += (d.bright - c.bright) * k; c.blades += ((d.blades || 0) - c.blades) * (1 - Math.exp(-dt * 3));
    if (this.restAt && !this.held && this.game.player && this.game.player.pos.distanceTo(this.restAt) > 9) { this.restAt = null; this.follow = this.wasFollowing !== false; }
    // mounted (the transfer cradle, the Directorate's arm): ride the mount point exactly
    if (this.mount) { this.mount.getWorldPosition(this.pos); this.anchor.copy(this.pos); this.vel.set(0, 0, 0); this.follow = false; this.noHang = true; }
    // movement: drift to a point beside and ahead of the player, at eye height plus a bit
    // a core that starts caged or parked gets its rails the first time it follows
    if (this.follow && this.hanger && !this.rails) this.rails = buildRails(this.world, this.side, this.near);
    if (this.follow && this.rails?.length && this.game.player?.world === this.world) {
      // pick the rail of the hall nearest the player, slide to the point level with them (a little ahead)
      const pl = this.game.player, p = pl.pos;
      let best = null, bd = Infinity;
      for (const r of this.rails) {
        const h = r.hall, dx = Math.max(h.x0 - p.x, 0, p.x - h.x1), dz = Math.max(h.z0 - p.z, 0, p.z - h.z1), dy = Math.max(h.y0 - p.y - 0.5, 0, p.y - h.y1);
        const d = dx + dz + dy * 2;
        if (d < bd) { bd = d; best = r; }
      }
      const r = best, ahead = _b.set(-Math.sin(pl.yaw), 0, -Math.cos(pl.yaw)).multiplyScalar(1.5).add(p);
      const ab = _a.subVectors(r.b, r.a), t = THREE.MathUtils.clamp(_c.subVectors(ahead, r.a).dot(ab) / ab.lengthSq(), 0, 1);
      this.anchor.copy(r.a).addScaledVector(ab, t);
      this.anchor.y = this.near ? Math.min(r.y - 1.0, p.y + 1.45) : Math.min(r.y - 1.0, Math.max(p.y + 2.4, r.y - 3.2));
      if (this.near) {
        // hanging low: stay a metre clear of whatever is under the rail here (ledges, tiers, pillars)
        const R = this.game.R, o = _c.set(this.anchor.x, r.y - 0.4, this.anchor.z);
        const hit = this.world.physics.castRay(new R.Ray(o, { x: 0, y: -1, z: 0 }), r.y, true, R.QueryFilterFlags.EXCLUDE_DYNAMIC | R.QueryFilterFlags.EXCLUDE_SENSORS);
        if (hit) this.anchor.y = Math.min(r.y - 1.0, Math.max(this.anchor.y, o.y - hit.timeOfImpact + 1.0));
      }
      this.rail = r;
    } else if (this.follow && this.game.player?.world === this.world) {
      const pl = this.game.player, yaw = pl.yaw;
      const sd = 1.8 * this.side, fw = this.dist;
      const want = _a.set(pl.pos.x - Math.sin(yaw) * fw + Math.cos(yaw) * sd, pl.pos.y + this.lift, pl.pos.z - Math.cos(yaw) * fw - Math.sin(yaw) * sd);
      // keep line of sight from the player's head to the target: stop short of walls
      const head = _b.set(pl.pos.x, pl.pos.y + 0.6, pl.pos.z);
      const dir = want.clone().sub(head); const L = dir.length();
      if (L > 0.01) {
        dir.divideScalar(L);
        const R = this.game.R, hit = this.world.physics.castRay(new R.Ray(head, dir), L + 0.6, true, R.QueryFilterFlags.EXCLUDE_DYNAMIC | R.QueryFilterFlags.EXCLUDE_SENSORS);
        if (hit) want.copy(head).addScaledVector(dir, Math.max(0.6, hit.timeOfImpact - 0.65));
      }
      this.anchor.copy(want);
    }
    // carried (WREN): rides in front of the camera, a little low and to the right, stopping short of walls
    if (this.held && this.game.player) {
      const pl = this.game.player, eye = pl.eye(), f = pl.forward();
      const want = _a.copy(eye).addScaledVector(f, 1.15); want.y -= 0.25;
      const dir = _c.subVectors(want, eye); const L = dir.length(); dir.divideScalar(L || 1);
      const R = this.game.R, hit = this.world.physics.castRay(new R.Ray(eye, dir), L + 0.4, true, R.QueryFilterFlags.EXCLUDE_DYNAMIC | R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, pl.collider);
      if (hit) want.copy(eye).addScaledVector(dir, Math.max(0.45, hit.timeOfImpact - 0.4));
      this.anchor.copy(want); this.pos.lerp(want, 1 - Math.exp(-dt * 18)); this.vel.set(0, 0, 0);
    }
    const bobY = this.held || this.mount ? 0 : Math.sin(this.t * 1.7) * 0.06;
    if (!this.held) {
      const acc = _b.copy(this.anchor).sub(this.pos).multiplyScalar(6).addScaledVector(this.vel, -4);
      this.vel.addScaledVector(acc, Math.min(dt, 0.05));
      this.pos.addScaledVector(this.vel, Math.min(dt, 0.05));
    }
    if (this.pos.distanceToSquared(this.anchor) > 400) this.pos.copy(this.anchor);   // teleported away: catch up instantly
    // it hangs from the ceiling crane: never rise into the trolley
    if (this.hanger && this.rail && this.follow) {
      // on a fixed rail: the room rail is drawn already; the hanger draws only trolley and arm
      this.hanger.ceil = this.rail.y + 0.14; this.hanger.open = true; this.hanger.found = true;
      const maxY = this.rail.y - 0.8 * this.root.scale.x;
      if (this.pos.y > maxY) { this.pos.y = maxY; this.vel.y = Math.min(0, this.vel.y); }
    } else if (this.hanger && !this.noHang) {
      this.hanger.probe(this.pos, dt);
      const maxY = this.hanger.ceil - 0.95 * this.root.scale.x;
      if (this.pos.y > maxY) { this.pos.y = maxY; this.vel.y = Math.min(0, this.vel.y); }
    }
    const r = this.root;
    r.position.copy(this.pos); r.position.y += bobY;
    if (this.hanger) this.hanger.group.visible = !this.held && !this.noHang;   // carried or mounted: off the crane
    if (!this.held && !this.noHang) this.hanger?.update(r.position, this.root.scale.x, dt, this.t);
    if (c.shake > 0.01) { r.position.x += (Math.random() - 0.5) * 0.03 * c.shake; r.position.y += (Math.random() - 0.5) * 0.03 * c.shake; }
    // face the player (or a look target), with a dramatic tilt while boasting
    const target = this.lookTarget || camPos;
    if (target) {
      _a.copy(target).sub(r.position);
      const wantYaw = Math.atan2(_a.x, _a.z);
      let dy = wantYaw - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.yaw += dy * (1 - Math.exp(-dt * 9));
      const pitch = -Math.atan2(_a.y, Math.hypot(_a.x, _a.z));
      if (d.spin) this.spinAngle += dt * 9; else this.spinAngle *= Math.exp(-dt * 5);
      this.pitch = (this.pitch || 0) + (THREE.MathUtils.clamp(pitch, -1.3, 1.3) - (this.pitch || 0)) * (1 - Math.exp(-dt * 9));
      // the eye looks straight at you: full yaw and pitch towards the target
      P.body.rotation.order = 'YXZ';
      P.body.rotation.set(this.pitch + (d.wobble ? Math.sin(this.t * 9) * 0.25 : 0), this.yaw + this.spinAngle, c.tilt * Math.sin(this.t * 1.3 + 0.5) + (d.wobble ? Math.cos(this.t * 7) * 0.3 : 0));
      // pupil look: residual direction in the body frame (eye tracks faster than the body turns)
      const s = P.eye.state, look = d.look;
      s.lx += ((look ? look[0] : THREE.MathUtils.clamp(-dy * 1.5, -1, 1)) - s.lx) * (1 - Math.exp(-dt * 10));
      s.ly += ((look ? look[1] : THREE.MathUtils.clamp(pitch * 0.8, -1, 1)) - s.ly) * (1 - Math.exp(-dt * 10));
    }
    // blinking shutters
    this.blink -= dt;
    let open = c.open;
    if (this.blink < 0.12 && this.mood !== 'stunned' && this.mood !== 'dying') open *= Math.abs(this.blink - 0.06) / 0.06;
    if (this.blink < 0) this.blink = 2.5 + Math.random() * 4;
    const s = P.eye.state; s.open = 1;   // the lids do the closing
    // eyelids: the mood's lid lines, both closing to just below centre on a blink
    const b = c.open > 0 ? Math.min(1, open / c.open) : 1, meet = -0.08;
    setLids(P, meet + (c.lt - meet) * b, c.st * b, meet + (c.lb - meet) * b, c.sb * b);
    s.bright = c.bright * (this.talking ? 1 + 0.25 * Math.abs(Math.sin(this.t * 17)) * Math.abs(Math.sin(this.t * 5.3)) : 1);
    // arms: independent hinge motion; blades extend in hostile moods
    for (const a of P.arms) {
      const idle = Math.sin(this.t * 2.1 + a.side * 1.7) * 0.12;
      a.hinge.rotation.z = a.side * (c.arms * 0.7 + idle) + (d.spin ? a.side * Math.sin(this.t * 14) * 0.2 : 0);
      a.hinge.rotation.x = Math.sin(this.t * 1.4 + a.side) * 0.15;
      a.blade.scale.setScalar(0.01 + c.blades);
      a.fin.rotation.y = c.blades * a.side * 0.6;
    }
    // pennant flutter, thruster glow, eye glow colour
    const pa = P.pennant.geometry.attributes.position;
    for (let i = 0; i < pa.count; i++) { const x = pa.getX(i); pa.setZ(i, Math.sin(this.t * 8 - x * 30) * x * 0.25); }
    pa.needsUpdate = true;
    P.jet.scale.y = 0.8 + Math.sin(this.t * 30) * 0.15 + c.bright * 0.2;
    const gl = P.pal.glow; P.glow.color.setRGB(Math.min(1, gl[0] * c.bright), Math.min(1, gl[1] * c.bright), Math.min(1, gl[2] * c.bright));
    if (this.light) { this.light.position.copy(r.position); this.light.intensity = 2 + c.bright * 2.5; }
    P.eye.update(dt);
  }
  // WREN and KESTREL can be carried: picked up, a core rides in front of you (KESTREL's crane lets
  // go); set down, it hovers where you left it until you walk away, then follows again
  pickUp() { this.wasFollowing = this.follow || this.wasFollowing; this.held = true; this.follow = false; this.setMood(this.name === 'wren' ? 'excited' : 'surprised', 1.2); }
  setDown() {
    this.held = false; this.anchor.copy(this.pos); this.vel.set(0, 0, 0); this.restAt = this.pos.clone();
    this.setMood('neutral');
  }
  dispose() { this.world.scene.remove(this.root); this.hanger && this.world.scene.remove(this.hanger.group); }
}

// ------------------------------------------------------------------ ceiling crane
// KESTREL is always carried by an overhead crane: a bridge beam spanning the room wall to wall
// just under the ceiling, sliding along the room (z); a trolley running along the beam (x); and a
// telescoping arm down to the core. Ceiling height and the walls are found by ray casts, so it fits
// every room without per-level data. Open shafts with no ceiling in reach get a long hanging cable.
const _up = new THREE.Vector3(0, 1, 0), _px = new THREE.Vector3(1, 0, 0), _nx = new THREE.Vector3(-1, 0, 0);
// Fixed ceiling rails, one per roofed hall big enough to need one (at least 5 m wide and tall):
// along the hall's long axis, 1.2 m in from the wall on the core's side, just under the ceiling.
function buildRails(world, side, near = false) {
  const rails = [];
  const metal = new THREE.MeshLambertMaterial({ color: 0x41474c }), hazard = new THREE.MeshLambertMaterial({ color: 0xd2a024 }), steel = new THREE.MeshLambertMaterial({ color: 0x858d93 });
  for (const h of world.halls || []) {
    const w = h.x1 - h.x0, l = h.z1 - h.z0;
    if (Math.min(w, l) < 5 || h.y1 - h.y0 < 5) continue;
    const alongZ = l >= w, y = h.y1 - 0.15;
    const inset = near ? THREE.MathUtils.clamp(Math.min(w, l) * 0.38, 1.2, 6) : 1.2;
    const a = alongZ ? new THREE.Vector3(side > 0 ? h.x1 - inset : h.x0 + inset, y, h.z1 - 1) : new THREE.Vector3(h.x0 + 1, y, near ? (side > 0 ? h.z1 - inset : h.z0 + inset) : h.z0 + 1.2);
    const b = alongZ ? new THREE.Vector3(a.x, y, h.z0 + 1) : new THREE.Vector3(h.x1 - 1, y, a.z);
    const len = a.distanceTo(b), mid = a.clone().add(b).multiplyScalar(0.5);
    const g = new THREE.Group(); g.position.copy(mid); if (!alongZ) g.rotation.y = Math.PI / 2;
    const add = (geo, mat, yy, zz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(0, yy, zz); m.userData.ownMaterial = true; g.add(m); return m; };
    add(new THREE.BoxGeometry(0.34, 0.22, len), metal, 0);
    add(new THREE.BoxGeometry(0.36, 0.04, len), hazard, -0.12);
    add(new THREE.BoxGeometry(0.6, 0.3, 0.3), steel, 0, len / 2 - 0.15);
    add(new THREE.BoxGeometry(0.6, 0.3, 0.3), steel, 0, -len / 2 + 0.15);
    world.scene.add(g);
    rails.push({ a, b, y, hall: h });
  }
  return rails;
}

class CeilingHanger {
  constructor(game, world, lampColors) {
    this.lampColors = lampColors || [0xb4ff9a, 0x4dff6a];
    this.game = game; this.world = world;
    const metal = new THREE.MeshLambertMaterial({ color: 0x41474c }), steel = new THREE.MeshLambertMaterial({ color: 0x858d93 });
    const hazard = new THREE.MeshLambertMaterial({ color: 0xd2a024 }), lamp = new THREE.MeshBasicMaterial({ color: 0x6dff6a });
    const g = this.group = new THREE.Group();
    const add = (parent, geo, mat) => { const m = new THREE.Mesh(geo, mat); m.userData.ownMaterial = true; m.castShadow = false; parent.add(m); return m; };
    // beam: unit length along x, scaled to the span
    this.beam = add(g, new THREE.BoxGeometry(1, 0.22, 0.34), metal);
    this.stripe = add(g, new THREE.BoxGeometry(1, 0.04, 0.36), hazard);
    this.ends = [add(g, new THREE.BoxGeometry(0.3, 0.3, 0.6), steel), add(g, new THREE.BoxGeometry(0.3, 0.3, 0.6), steel)];
    this.trolley = add(g, new THREE.BoxGeometry(0.5, 0.26, 0.5), steel);
    this.lamp = add(g, new THREE.BoxGeometry(0.16, 0.05, 0.02), lamp);
    this.sleeve = add(g, new THREE.CylinderGeometry(0.11, 0.11, 0.4, 8), metal);
    const shaft = new THREE.CylinderGeometry(0.06, 0.06, 1, 6); shaft.translate(0, -0.5, 0);
    this.shaft = add(g, shaft, steel);
    world.scene.add(g);
    this.ceil = 99; this.span = [-3, 3]; this.probeT = 0; this.found = false;
  }
  // ray casts (a few times a second): ceiling above the core, walls either side just under it
  probe(pos, dt) {
    if ((this.probeT -= dt) > 0 && this.found) return;
    this.probeT = 0.12;
    const R = this.game.R, ph = this.world.physics, F = R.QueryFilterFlags.EXCLUDE_DYNAMIC | R.QueryFilterFlags.EXCLUDE_SENSORS;
    const o = { x: pos.x, y: pos.y, z: pos.z };
    const up = ph.castRay(new R.Ray(o, _up), 30, true, F);
    const ceil = up ? pos.y + up.timeOfImpact : pos.y + 5;
    this.open = !up;
    // first probe snaps, later ones ease (so a doorway lintel doesn't make it jump)
    this.ceil = this.found ? this.ceil + (ceil - this.ceil) * 0.5 : ceil;
    const yb = this.ceil - 0.2, ob = { x: pos.x, y: yb, z: pos.z };
    const l = ph.castRay(new R.Ray(ob, _nx), 30, true, F), r = ph.castRay(new R.Ray(ob, _px), 30, true, F);
    this.span = [pos.x - (l ? l.timeOfImpact : 4), pos.x + (r ? r.timeOfImpact : 4)];
    this.found = true;
  }
  update(corePos, scale, dt, t) {
    const y = this.ceil - 0.14, top = corePos.y + 0.36 * scale;
    const [x0, x1] = this.span, w = Math.max(0.6, x1 - x0);
    this.beam.visible = this.stripe.visible = !this.open;
    this.ends.forEach(e => (e.visible = !this.open));
    this.beam.scale.x = w; this.beam.position.set((x0 + x1) / 2, y, corePos.z);
    this.stripe.scale.x = w; this.stripe.position.set((x0 + x1) / 2, y - 0.12, corePos.z);
    this.ends[0].position.set(x0 + 0.15, y, corePos.z); this.ends[1].position.set(x1 - 0.15, y, corePos.z);
    this.trolley.position.set(corePos.x, y - 0.24, corePos.z);
    this.lamp.position.set(corePos.x, y - 0.24, corePos.z + 0.26);
    this.lamp.material.color.setHex(Math.sin(t * 4) > 0.6 ? this.lampColors[0] : this.lampColors[1]);
    this.sleeve.position.set(corePos.x, y - 0.55, corePos.z);
    this.shaft.position.set(corePos.x, y - 0.6, corePos.z);
    this.shaft.scale.y = Math.max(0.02, y - 0.6 - top);
  }
}
