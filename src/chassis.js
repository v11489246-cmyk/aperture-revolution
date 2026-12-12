// The central chassis: the ceiling-hung body of the facility's ruling core. Built here from primitives
// (an original design, no imported meshes):
//  - a ceiling hub with a bolted ring, cable glands and a slowly turning collar,
//  - a curved, segmented spine that sweeps down and forward, white vertebra shells on dark joints,
//  - a rounded torso pod on the spine with a dark waist band and armour fins,
//  - bundles of wires and ribbed hoses hanging from the hub to the torso and the neck,
//  - the head: a curved egg shell with side cheek plates, a crest over the top, a recessed eye with a
//    bezel and iris ring, a rear collar where the neck enters, and small tubes that run round its back.
//  EVELYN wears it in 3-6 with her own head (yellow eye). When KESTREL takes it over (the 3-6 swap, the
//  final boss) the head is removed and KESTREL's core sits in its place (`socket` = the head's centre).
// At scale 1 the ceiling hub's top is at the root (y 0) and the head's centre hangs 5.4 m below it,
// 3.9 m forward (+z). The head is about 1.3 m wide and 2.0 m tall.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const HEAD_CENTRE = new THREE.Vector3(0, -5.4, 3.935);
export const HEAD_RADIUS = 1.0;   // a core this big (radius, metres at scale 1) fills the head's place

let mats = null;
function materials() {
  if (mats) return mats;
  const L = (c) => Object.assign(new THREE.MeshLambertMaterial({ color: c }), { userData: { shared: true } });
  mats = { white: L(0xeceae4), grey: L(0x8f969b), dark: L(0x3c4248), cable: L(0x1d2125), hazard: L(0xd8a23a) };
  return mats;
}

// ---- geometry helpers: every part is baked into one of a few merged buffers per material
const _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = new THREE.Vector3(1, 1, 1), _y = new THREE.Vector3(0, 1, 0);
function place(geo, pos, dir = null, scale = null, spin = 0) {
  const g = geo;
  _q.identity();
  if (dir) _q.setFromUnitVectors(_y, dir.clone().normalize());
  if (spin) _q.multiply(new THREE.Quaternion().setFromAxisAngle(_y, spin));
  _m.compose(pos, _q, scale || _s);
  g.applyMatrix4(_m);
  return g;
}
// a ring whose axis is y (place() then turns y onto the direction given)
const ring = (r, tube, rs = 6, ts = 24) => new THREE.TorusGeometry(r, tube, rs, ts).rotateX(Math.PI / 2);
const strip = (g) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; };
function bake(list) { return list.length ? mergeGeometries(list.map(strip), false) : new THREE.BufferGeometry(); }
// a bulging shell turned about the y axis: radius r0 at the bottom, r1 at the top, swelling by `bulge`
function pod(len, r0, r1, bulge, seg = 18, rings = 10) {
  const pts = [];
  for (let i = 0; i <= rings; i++) {
    const u = i / rings, r = THREE.MathUtils.lerp(r0, r1, u) + Math.sin(u * Math.PI) * bulge;
    pts.push(new THREE.Vector2(Math.max(0.01, r), (u - 0.5) * len));
  }
  return new THREE.LatheGeometry(pts, seg);
}
// a hanging cable: from a to b, sagging by `sag` and pushed sideways by `side`
function cable(a, b, r, sag, side = new THREE.Vector3(), seg = 20) {
  const m1 = a.clone().lerp(b, 0.33).add(side).add(new THREE.Vector3(0, -sag, 0));
  const m2 = a.clone().lerp(b, 0.66).add(side.clone().multiplyScalar(0.7)).add(new THREE.Vector3(0, -sag * 0.8, 0));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, m1, m2, b]), seg, r, 6, false);
}

// the spine's centre line (body coordinates), from under the hub to the back of the head
const SPINE = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, -0.55, -0.1), new THREE.Vector3(0, -1.6, 0.15), new THREE.Vector3(0, -2.7, 0.85),
  new THREE.Vector3(0, -3.6, 1.95), new THREE.Vector3(0, -4.2, 2.85), new THREE.Vector3(0, -4.55, 3.35),
]);

let bodyGeo = null, headGeo = null;
// a point on the head's egg shell (the same shaping as the shell), pushed out by `out`
function egg(x, y, z, out = 1) {
  const k = 1 + 0.12 * y - 0.06 * Math.max(0, -z);
  return new THREE.Vector3(x * 0.6 * k * out, y * out, z * 0.74 * k * out);
}
// a seam line on the shell: a closed ring at height y, or a meridian at angle a
function seamRing(y, r = 0.016, out = 1.012) {
  const pts = []; const c = Math.sqrt(Math.max(0, 1 - y * y));
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; pts.push(egg(Math.sin(a) * c, y, Math.cos(a) * c, out)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 48, r, 4, true);
}
function seamMeridian(a, y0 = -0.92, y1 = 0.92, r = 0.016, out = 1.012) {
  const pts = [];
  for (let i = 0; i <= 20; i++) { const y = y0 + (y1 - y0) * i / 20, c = Math.sqrt(Math.max(0, 1 - y * y)); pts.push(egg(Math.sin(a) * c, y, Math.cos(a) * c, out)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 4, false);
}
function buildBody() {
  const W = [], G = [], D = [], C = [];
  // ceiling hub: a wide white disc, a dark ring under it, bolts, cable glands, a turning collar
  W.push(place(new THREE.CylinderGeometry(1.55, 1.6, 0.32, 32), new THREE.Vector3(0, -0.16, 0)));
  D.push(place(ring(1.45, 0.07, 6, 40), new THREE.Vector3(0, -0.34, 0)));
  D.push(place(new THREE.CylinderGeometry(0.95, 0.75, 0.42, 24), new THREE.Vector3(0, -0.5, 0)));
  G.push(place(new THREE.CylinderGeometry(0.62, 0.62, 0.16, 20), new THREE.Vector3(0, -0.76, -0.05)));
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2;
    G.push(place(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 6), new THREE.Vector3(Math.cos(a) * 1.3, -0.35, Math.sin(a) * 1.3)));
  }
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + 0.3;
    D.push(place(new THREE.CylinderGeometry(0.11, 0.13, 0.2, 10), new THREE.Vector3(Math.cos(a) * 0.82, -0.78, Math.sin(a) * 0.82)));
  }
  // vertebrae: white bulging shells on dark joint discs, following the curve
  const N = 9;
  for (let i = 0; i < N; i++) {
    const t = 0.04 + i / (N - 1) * 0.9, p = SPINE.getPointAt(t), d = SPINE.getTangentAt(t);
    const r = THREE.MathUtils.lerp(0.5, 0.36, t);
    W.push(place(pod(0.42, r * 0.82, r * 0.78, r * 0.22), p.clone(), d));
    if (i < N - 1) {
      const t2 = t + 0.45 / (N - 1), q = SPINE.getPointAt(t2), d2 = SPINE.getTangentAt(t2);
      D.push(place(new THREE.CylinderGeometry(r * 0.62, r * 0.62, 0.14, 14), q.clone(), d2));
      G.push(place(ring(r * 0.66, 0.025, 4, 18), q.clone(), d2));
    }
  }
  // the torso pod over the upper spine, with a waist band and seams
  {
    const t = 0.36, p = SPINE.getPointAt(t), d = SPINE.getTangentAt(t);
    W.push(place(pod(2.5, 0.5, 0.42, 0.55, 26, 16), p.clone(), d));
    D.push(place(new THREE.CylinderGeometry(1.0, 1.0, 0.16, 26), p.clone(), d));
    for (const k of [-0.62, 0.62]) G.push(place(new THREE.CylinderGeometry(0.93 - Math.abs(k) * 0.25, 0.93 - Math.abs(k) * 0.25, 0.05, 26), p.clone().addScaledVector(d, k), d));
    // armour fins: curved plates sweeping back from each side
    for (const s of [-1, 1]) {
      const fin = new THREE.SphereGeometry(1.0, 16, 10, 0, Math.PI * 0.55, Math.PI * 0.25, Math.PI * 0.5);
      fin.scale(0.95, 1.5, 0.95); fin.rotateY(s > 0 ? -Math.PI * 0.3 : Math.PI * 0.75);
      const n = d.clone();
      W.push(place(fin, p.clone().add(new THREE.Vector3(s * 0.12, 0, -0.1)), n));
    }
    // vents on the back of the pod
    for (let i = 0; i < 4; i++) D.push(place(new THREE.BoxGeometry(0.5, 0.06, 0.12), p.clone().addScaledVector(d, -0.45 + i * 0.3).add(new THREE.Vector3(0, 0.05, -0.92)), d));
  }
  // the neck: a dark ball joint and a short collar into the head socket
  {
    const p = SPINE.getPointAt(1), d = SPINE.getTangentAt(1);
    D.push(place(new THREE.SphereGeometry(0.34, 14, 10), p.clone()));
    G.push(place(new THREE.CylinderGeometry(0.26, 0.3, 0.3, 14), p.clone().addScaledVector(d, 0.18), d));
  }
  // wires: bundles that hang from the hub glands down to the torso and on to the neck
  const torso = SPINE.getPointAt(0.36), neck = SPINE.getPointAt(0.97);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + 0.3, from = new THREE.Vector3(Math.cos(a) * 0.82, -0.86, Math.sin(a) * 0.82);
    const side = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(0.55);
    const to = torso.clone().add(new THREE.Vector3(Math.cos(a) * 0.75, 0.35, Math.sin(a) * 0.55));
    C.push(cable(from, to, 0.045 + (i % 3) * 0.015, 0.35 + (i % 2) * 0.3, side));
  }
  for (let i = 0; i < 5; i++) {
    const s = (i - 2) * 0.22, from = torso.clone().add(new THREE.Vector3(s * 2.6, -0.6, 0.55)), to = neck.clone().add(new THREE.Vector3(s, 0.05, -0.15));
    C.push(cable(from, to, 0.035 + (i % 2) * 0.015, 0.45 + Math.abs(s), new THREE.Vector3(s * 1.4, 0, 0.2)));
  }
  // slack loops of wire hanging under the spine, from vertebra to vertebra
  for (let i = 0; i < 5; i++) {
    const t0 = 0.2 + i * 0.13, a = SPINE.getPointAt(t0), b = SPINE.getPointAt(Math.min(0.96, t0 + 0.22)), x = (i % 2 ? 1 : -1) * (0.18 + i * 0.03);
    C.push(cable(a.clone().add(new THREE.Vector3(x, -0.25, -0.1)), b.clone().add(new THREE.Vector3(-x * 0.6, -0.2, -0.1)), 0.03 + (i % 3) * 0.008, 0.7 + (i % 3) * 0.25, new THREE.Vector3(x * 0.8, 0, 0)));
  }
  // ribbed hoses: thick grey tubes with rings, from the hub's sides to the torso's flanks
  for (const s of [-1, 1]) {
    const a = new THREE.Vector3(s * 1.15, -0.4, 0.2), b = torso.clone().add(new THREE.Vector3(s * 0.95, -0.2, 0.25));
    const curve = new THREE.CatmullRomCurve3([a, a.clone().add(new THREE.Vector3(s * 0.5, -0.9, 0.2)), b.clone().add(new THREE.Vector3(s * 0.5, 0.3, 0)), b]);
    G.push(new THREE.TubeGeometry(curve, 28, 0.12, 8, false));
    for (let k = 1; k < 14; k++) {
      const u = k / 14;
      D.push(place(ring(0.135, 0.028, 4, 10), curve.getPointAt(u), curve.getTangentAt(u)));
    }
    D.push(place(new THREE.CylinderGeometry(0.17, 0.17, 0.2, 10), a.clone(), null));
  }
  // ---- more body detail
  const Y = [];   // hazard yellow
  const A = [];   // accent lights (the eye colour)
  // hub: radial ribs under the disc, a hazard band round its rim, little lamps
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; G.push(place(new THREE.BoxGeometry(0.08, 0.1, 0.62), new THREE.Vector3(Math.sin(a) * 1.1, -0.37, Math.cos(a) * 1.1), null, null, a)); }
  Y.push(place(new THREE.CylinderGeometry(1.61, 1.61, 0.07, 40, 1, true), new THREE.Vector3(0, -0.2, 0)));
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2; A.push(place(new THREE.SphereGeometry(0.05, 8, 6), new THREE.Vector3(Math.sin(a) * 1.58, -0.28, Math.cos(a) * 1.58))); }
  // hydraulic pistons along both sides of the spine, between alternate vertebrae
  for (let i = 0; i < 4; i++) {
    const ta = 0.12 + i * 0.2, tb = ta + 0.17;
    for (const sx of [-1, 1]) {
      const a = SPINE.getPointAt(ta).add(new THREE.Vector3(sx * 0.48, 0, 0)), b = SPINE.getPointAt(tb).add(new THREE.Vector3(sx * 0.42, 0, 0));
      const d = b.clone().sub(a), L = d.length(), mid = a.clone().addScaledVector(d, 0.35), mid2 = a.clone().addScaledVector(d, 0.75);
      G.push(place(new THREE.CylinderGeometry(0.07, 0.07, L * 0.6, 10), mid, d));
      W.push(place(new THREE.CylinderGeometry(0.035, 0.035, L * 0.5, 8), mid2, d));
      D.push(place(new THREE.SphereGeometry(0.09, 8, 6), a.clone())); D.push(place(new THREE.SphereGeometry(0.08, 8, 6), b.clone()));
    }
  }
  // torso: armour plates, status lights, a hazard stripe, side vents
  {
    const t = 0.36, p = SPINE.getPointAt(t), d = SPINE.getTangentAt(t);
    const side = new THREE.Vector3(1, 0, 0), front = d.clone().cross(side).normalize();   // front of the pod faces the head side
    for (let i = 0; i < 5; i++) A.push(place(new THREE.SphereGeometry(0.045, 8, 6), p.clone().addScaledVector(d, -0.5 + i * 0.25).addScaledVector(front, -0.98)));
    Y.push(place(new THREE.CylinderGeometry(0.985, 0.985, 0.05, 26, 1, true), p.clone().addScaledVector(d, 0.13), d));
    for (const sx of [-1, 1]) for (let i = 0; i < 5; i++)
      D.push(place(new THREE.BoxGeometry(0.03, 0.06, 0.4), p.clone().addScaledVector(d, -0.3 + i * 0.15).addScaledVector(side, sx * 0.99), d));
    for (const sx of [-1, 1]) {
      const plate = new THREE.SphereGeometry(1.02, 12, 8, -0.45, 0.9, Math.PI * 0.3, Math.PI * 0.4);
      G.push(place(plate, p.clone(), d, null, sx > 0 ? Math.PI / 2 : -Math.PI / 2));
    }
  }
  // clamps round the hanging wires and hoses, halfway down
  for (const geo of C.slice()) {
    const pa = geo.parameters?.path; if (!pa) continue;
    for (const u of [0.35, 0.7]) D.push(place(ring((geo.parameters.radius || 0.04) + 0.025, 0.02, 4, 10), pa.getPointAt(u), pa.getTangentAt(u)));
  }
  // extra hoses from the torso to the head's collar
  {
    const torso2 = SPINE.getPointAt(0.5), nk = SPINE.getPointAt(0.99);
    for (const sx of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([torso2.clone().add(new THREE.Vector3(sx * 0.7, -0.3, 0.3)), torso2.clone().lerp(nk, 0.5).add(new THREE.Vector3(sx * 0.75, -0.55, 0.1)), nk.clone().add(new THREE.Vector3(sx * 0.3, -0.1, 0.05))]);
      G.push(new THREE.TubeGeometry(curve, 24, 0.075, 8, false));
      for (let k = 1; k < 10; k++) D.push(place(ring(0.09, 0.02, 4, 10), curve.getPointAt(k / 10), curve.getTangentAt(k / 10)));
    }
  }
  return { white: bake(W), grey: bake(G), dark: bake(D), cable: bake(C), hazard: bake(Y), accent: bake(A) };
}

function buildHead() {
  const W = [], G = [], D = [], E = [];
  // the shell: an egg, a little fuller at the top, eye side forward (+z)
  const shell = new THREE.SphereGeometry(1, 36, 26);
  const pos = shell.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i), z = pos.getZ(i), k = 1 + 0.12 * y - 0.06 * Math.max(0, -z);
    pos.setXYZ(i, pos.getX(i) * 0.6 * k, y, z * 0.74 * k);
  }
  shell.computeVertexNormals(); W.push(shell);
  // cheek plates: curved grey shells over each side, a hand's width proud of the shell
  for (const s of [-1, 1]) {
    const c = new THREE.SphereGeometry(1, 18, 14, 0, Math.PI * 0.42, Math.PI * 0.22, Math.PI * 0.56);
    c.scale(0.66, 1.04, 0.8); c.rotateY(s > 0 ? Math.PI * 0.29 : Math.PI * 1.29);
    G.push(c);
    // a dark seam along the plate's front edge
    D.push(place(new THREE.TorusGeometry(0.98, 0.022, 4, 24, Math.PI * 0.62), new THREE.Vector3(s * 0.03, 0, 0), null, new THREE.Vector3(0.66, 1.04, 0.8)).rotateY(s > 0 ? Math.PI * 0.32 : -Math.PI * 0.32).rotateZ(Math.PI * 0.19));
  }
  // the crest: a curved fin over the top from brow to the back
  const crest = new THREE.TorusGeometry(0.98, 0.075, 6, 30, Math.PI * 0.85);
  crest.rotateY(Math.PI / 2); crest.rotateX(Math.PI * 0.08); crest.scale(1, 1.06, 0.78);
  W.push(crest);
  D.push(place(new THREE.TorusGeometry(0.93, 0.03, 4, 30, Math.PI * 0.85), new THREE.Vector3(), null).rotateY(Math.PI / 2).rotateX(Math.PI * 0.08).scale(1, 1.06, 0.78));
  // the eye: a dark recess, the glowing ball, a dark iris ring, a grey bezel
  const eyeZ = 0.7;
  D.push(place(new THREE.CylinderGeometry(0.36, 0.3, 0.2, 24), new THREE.Vector3(0, 0, eyeZ), new THREE.Vector3(0, 0, 1)));
  E.push(place(new THREE.SphereGeometry(0.2, 18, 14), new THREE.Vector3(0, 0, eyeZ + 0.07)));
  D.push(place(ring(0.24, 0.035, 6, 24), new THREE.Vector3(0, 0, eyeZ + 0.12), new THREE.Vector3(0, 0, 1)));
  G.push(place(ring(0.39, 0.06, 8, 32), new THREE.Vector3(0, 0, eyeZ + 0.08), new THREE.Vector3(0, 0, 1)));
  // faceplate ribs above and below the eye
  for (const y of [0.5, -0.5]) G.push(place(new THREE.TorusGeometry(0.55, 0.03, 4, 20, Math.PI * 0.5), new THREE.Vector3(0, y * 0.95, 0.42), null).rotateZ(y > 0 ? Math.PI * 0.25 : Math.PI * 1.25));
  // a chin lens strip
  D.push(place(new THREE.BoxGeometry(0.42, 0.06, 0.12), new THREE.Vector3(0, -0.72, 0.42)));
  // the rear collar where the neck goes in, with ribs
  const back = new THREE.Vector3(0, 0.62, -0.42), bdir = new THREE.Vector3(0, 0.7, -0.7).normalize();
  D.push(place(new THREE.CylinderGeometry(0.3, 0.36, 0.34, 16), back.clone(), bdir));
  for (let k = 0; k < 3; k++) G.push(place(ring(0.34, 0.03, 4, 16), back.clone().addScaledVector(bdir, -0.1 + k * 0.1), bdir));
  // tubes curving from the collar round the back of the head into the cheek plates
  for (const s of [-1, 1]) for (const k of [0, 1]) {
    const a = back.clone().add(new THREE.Vector3(s * (0.12 + k * 0.1), -0.05, 0)), y0 = 0.2 - k * 0.45;
    const pts = [a, new THREE.Vector3(s * 0.4, 0.45 - k * 0.2, -0.62), new THREE.Vector3(s * 0.62, y0, -0.25), new THREE.Vector3(s * 0.64, y0 - 0.15, 0.08)];
    D.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.04 + k * 0.012, 6, false));
  }
  // ---- more head detail
  // panel seams over the shell: two rings and meridians at the back and sides
  for (const y of [0.55, -0.45]) D.push(seamRing(y));
  for (const a of [Math.PI, Math.PI * 0.62, -Math.PI * 0.62]) D.push(seamMeridian(a, -0.85, 0.8));
  // eye: a shutter of six dark blades round the ball and eight bolts on the bezel
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; D.push(new THREE.BoxGeometry(0.11, 0.035, 0.03).rotateZ(a + Math.PI / 2).translate(Math.cos(a) * 0.27, Math.sin(a) * 0.27, eyeZ + 0.1)); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2; G.push(place(new THREE.CylinderGeometry(0.025, 0.025, 0.04, 6), new THREE.Vector3(Math.cos(a) * 0.46, Math.sin(a) * 0.46, eyeZ + 0.02), new THREE.Vector3(0, 0, 1))); }
  // side pods on the cheek plates: a drum with grille rings and a short antenna
  for (const s of [-1, 1]) {
    const c = new THREE.Vector3(s * 0.66, 0.05, -0.05), out = new THREE.Vector3(s, 0, 0);
    G.push(place(new THREE.CylinderGeometry(0.2, 0.24, 0.14, 18), c.clone(), out));
    for (let k = 0; k < 3; k++) D.push(place(ring(0.17 - k * 0.045, 0.012, 3, 16), c.clone().addScaledVector(out, 0.075), out));
    D.push(place(new THREE.CylinderGeometry(0.018, 0.018, 0.45, 5), c.clone().add(new THREE.Vector3(s * 0.05, 0.3, -0.1)), new THREE.Vector3(s * 0.3, 1, -0.3)));
    E.push(place(new THREE.SphereGeometry(0.035, 8, 6), c.clone().add(new THREE.Vector3(s * 0.12, 0.52, -0.2))));
  }
  // a vent grille and status lights on the back of the head
  for (let k = 0; k < 5; k++) D.push(place(new THREE.BoxGeometry(0.42, 0.03, 0.05), egg(0, -0.05 - k * 0.09, -1, 1.0).add(new THREE.Vector3(0, 0, 0.01))));
  for (let k = 0; k < 3; k++) E.push(place(new THREE.SphereGeometry(0.03, 8, 6), egg(0.18 * (k - 1), -0.62, -0.75, 1.01)));
  // a curved chin plate under the eye
  const chin = new THREE.SphereGeometry(1.0, 16, 6, -0.7, 1.4, Math.PI * 0.72, Math.PI * 0.16);
  chin.scale(0.62, 1.0, 0.77); G.push(chin);
  return { white: bake(W), grey: bake(G), dark: bake(D), eye: bake(E) };
}

// accent: colour of the head's eye (EVELYN yellow); scale: overall size
export function makeChassis({ accent = 0x4aaaff, scale = 1 } = {}) {
  const M = materials();
  bodyGeo ||= buildBody(); headGeo ||= buildHead();
  const eyeMat = new THREE.MeshBasicMaterial({ color: accent });
  const root = new THREE.Group(); root.name = 'chassis'; root.scale.setScalar(scale);
  // `body` swings about the ceiling point, so the head moves with it (the white shell first: it is the
  // mesh rays are cast at)
  const body = new THREE.Group(); root.add(body);
  for (const k of ['white', 'grey', 'dark', 'cable', 'hazard', 'accent']) {
    const m = new THREE.Mesh(bodyGeo[k], k === 'accent' ? eyeMat : M[k]); m.userData.sharedGeo = true; m.castShadow = false; body.add(m);
  }
  // the head turns about its own centre (`headPivot`), so it can follow you with its eye
  const headPivot = new THREE.Group(); headPivot.position.copy(HEAD_CENTRE); body.add(headPivot);
  const head = new THREE.Group(); head.name = 'head'; headPivot.add(head);
  for (const k of ['white', 'grey', 'dark', 'eye']) {
    const m = new THREE.Mesh(headGeo[k], k === 'eye' ? eyeMat : M[k]); m.userData.sharedGeo = true; m.castShadow = false; head.add(m);
  }
  // the eye's glow: a soft halo just in front of the eye ball
  const halo = new THREE.Mesh(new THREE.CircleGeometry(0.3, 20), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.position.set(0, 0, 0.9); halo.userData.ownMaterial = true; head.add(halo);
  const socket = new THREE.Object3D(); socket.name = 'socket'; socket.position.copy(HEAD_CENTRE); body.add(socket);
  // the eye's front, for aiming and firing from (moves with the head)
  const eyePoint = new THREE.Object3D(); eyePoint.position.set(0, 0, 0.95); head.add(eyePoint);
  return {
    root, body, head, headPivot, socket, eyeMat, halo, eyePoint,
    // the eye colour (EVELYN yellow / KESTREL green)
    glow: { color: { set: (c) => { eyeMat.color.set(c); halo.material.color.set(c); } } },
    // turn the head: pitch > 0 tips the eye down, yaw turns it sideways (radians, small)
    look(pitch, yaw = 0) { headPivot.rotation.set(pitch, yaw, 0); },
    // show the head (EVELYN) or take it off (a core goes in the socket instead)
    setHead(on) { head.visible = on; },
    // sway: idle; thrash: violent shaking; droop: 0..1 slumps the head; reach: lean forward
    pose(t, { sway = 1, thrash = 0, droop = 0, reach = 0 } = {}) {
      body.rotation.x = -reach * 0.12 + droop * 0.06 + Math.sin(t * 0.37 + 1) * 0.018 * sway + Math.sin(t * 9.7) * 0.035 * thrash;
      body.rotation.z = Math.sin(t * 0.5) * 0.025 * sway + Math.sin(t * 7.3) * 0.05 * thrash;
    },
    // socket position relative to the root, in world units, for the current pose (ignores root rotation)
    socketLocal(out = new THREE.Vector3()) {
      body.updateMatrix();
      return out.copy(HEAD_CENTRE).applyMatrix4(body.matrix).multiplyScalar(scale);
    },
  };
}
