// The central chassis: the ceiling-hung body of the facility's ruling core. Built here from primitives
// (an original design, no imported meshes). White panels on near-black joints, with lights in the
// eye colour (EVELYN yellow, KESTREL green):
//  - a big ceiling mount: a stepped white crown with a lit ring, bolts, cable glands, loose cable loops
//    hanging from it, and three jointed service arms (claw, lamp, probe) that sway on their own,
//  - a sleek torso: a slim pod with a pinched waist, swept shoulder fins and a lit seam,
//  - a long, snake-like neck of fourteen tapering vertebrae on black joints, each with a running light,
//    wires and ribbed hoses down its length,
//  - the head: a smooth teardrop that tapers back into the neck, a visor plate, a brow ridge, swept
//    cheek fins, and a big eye: glowing lens ring, iris ring, shutter blades, bezel and a bright halo.
//  It sways slowly and smoothly; while EVELYN is speaking her head tilts and nods (`pose(..., { talk })`).
//  EVELYN wears it in 3-6 with her own head (yellow eye). When KESTREL takes it over (the 3-6 swap, the
//  final boss) the head is removed and KESTREL's core sits in its place (`socket` = the head's centre).
// At scale 1 the mount's top is at the root (y 0) and the head's centre hangs 5.4 m below it,
// 3.9 m forward (+z). The head is about 1.3 m wide and 1.8 m tall.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const HEAD_CENTRE = new THREE.Vector3(0, -5.4, 3.935);
export const HEAD_RADIUS = 1.0;   // a core this big (radius, metres at scale 1) fills the head's place

let mats = null;
function materials() {
  if (mats) return mats;
  const L = (c) => Object.assign(new THREE.MeshLambertMaterial({ color: c }), { userData: { shared: true } });
  mats = { white: L(0xf5f5f1), grey: L(0x9aa1a6), dark: L(0x16181b), cable: L(0x0f1113), hazard: L(0xd8a23a) };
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
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// a ring whose axis is y (place() then turns y onto the direction given)
const ring = (r, tube, rs = 6, ts = 24) => new THREE.TorusGeometry(r, tube, rs, ts).rotateX(Math.PI / 2);
const strip = (g) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; };
function bake(list) { return list.length ? mergeGeometries(list.map(strip), false) : new THREE.BufferGeometry(); }
// a shell turned about the y axis from a radius profile f(u), u 0 (bottom) .. 1 (top)
function lathe(len, f, seg = 20, rings = 14) {
  const pts = [];
  for (let i = 0; i <= rings; i++) { const u = i / rings; pts.push(new THREE.Vector2(Math.max(0.01, f(u)), (u - 0.5) * len)); }
  return new THREE.LatheGeometry(pts, seg);
}
const pod = (len, r0, r1, bulge, seg = 18, rings = 10) => lathe(len, (u) => THREE.MathUtils.lerp(r0, r1, u) + Math.sin(u * Math.PI) * bulge, seg, rings);
// a hanging cable: from a to b, sagging by `sag` and pushed sideways by `side`
function cable(a, b, r, sag, side = new THREE.Vector3(), seg = 20) {
  const m1 = a.clone().lerp(b, 0.33).add(side).add(V(0, -sag, 0));
  const m2 = a.clone().lerp(b, 0.66).add(side.clone().multiplyScalar(0.7)).add(V(0, -sag * 0.8, 0));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, m1, m2, b]), seg, r, 6, false);
}

// the spine's centre line (body coordinates): down from the mount, a slight S back and then a long
// neck curving forward and down into the back of the head
const SPINE = new THREE.CatmullRomCurve3([
  V(0, -0.75, -0.05), V(0, -1.55, -0.3), V(0, -2.35, -0.05), V(0, -2.95, 0.7),
  V(0, -3.35, 1.6), V(0, -3.75, 2.35), V(0, -4.2, 2.85), V(0, -4.6, 3.22),
]);
const TORSO_T = 0.2;

let bodyGeo = null, headGeo = null, armGeo = null;
// the head's teardrop: a sphere squeezed and drawn out behind into the neck (eye side +z)
function tear(x, y, z) {
  const back = Math.max(0, -z), k = 1 - 0.32 * back, top = 1 + 0.08 * y;
  return V(x * 0.64 * k * top, y * 0.9 * (1 - 0.18 * back) + back * back * 0.32, z * (z < 0 ? 0.98 : 0.84));
}
// a point on the shell pushed out by `out`
const shellPt = (x, y, z, out = 1) => tear(x, y, z).multiplyScalar(out);
function seamRing(y, r = 0.014, out = 1.012) {
  const pts = []; const c = Math.sqrt(Math.max(0, 1 - y * y));
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; pts.push(shellPt(Math.sin(a) * c, y, Math.cos(a) * c, out)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 48, r, 4, true);
}
function seamMeridian(a, y0 = -0.92, y1 = 0.92, r = 0.014, out = 1.012) {
  const pts = [];
  for (let i = 0; i <= 20; i++) { const y = y0 + (y1 - y0) * i / 20, c = Math.sqrt(Math.max(0, 1 - y * y)); pts.push(shellPt(Math.sin(a) * c, y, Math.cos(a) * c, out)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 4, false);
}

function buildBody() {
  const W = [], G = [], D = [], C = [], Y = [], A = [];
  // ---- the ceiling mount: a stepped crown, 2.4 m across
  W.push(place(new THREE.CylinderGeometry(2.3, 2.4, 0.3, 40), V(0, -0.15, 0)));
  D.push(place(new THREE.CylinderGeometry(2.25, 2.25, 0.08, 40), V(0, -0.34, 0)));
  W.push(place(new THREE.CylinderGeometry(1.7, 2.05, 0.34, 36), V(0, -0.55, 0)));
  D.push(place(ring(1.72, 0.06, 6, 40), V(0, -0.72, 0)));
  W.push(place(new THREE.CylinderGeometry(0.95, 1.4, 0.3, 30), V(0, -0.88, 0)));
  G.push(place(new THREE.CylinderGeometry(0.62, 0.7, 0.22, 20), V(0, -1.1, -0.04)));
  Y.push(place(new THREE.CylinderGeometry(2.41, 2.41, 0.06, 40, 1, true), V(0, -0.22, 0)));
  // a lit ring round the crown's rim and a second, inner one
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; A.push(place(new THREE.BoxGeometry(0.16, 0.05, 0.05), V(Math.sin(a) * 2.36, -0.32, Math.cos(a) * 2.36), null, null, a)); }
  A.push(place(ring(1.45, 0.025, 4, 40), V(0, -1.03, 0)));
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2 + 0.13; G.push(place(new THREE.CylinderGeometry(0.045, 0.045, 0.08, 6), V(Math.cos(a) * 1.95, -0.38, Math.sin(a) * 1.95))); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; D.push(place(new THREE.BoxGeometry(0.07, 0.32, 0.5), V(Math.sin(a) * 1.85, -0.55, Math.cos(a) * 1.85), null, null, a)); }
  // cable glands under the crown
  const glands = [];
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2 + 0.2, p = V(Math.cos(a) * 1.15, -1.0, Math.sin(a) * 1.15);
    D.push(place(new THREE.CylinderGeometry(0.1, 0.12, 0.2, 10), p.clone())); glands.push(p.add(V(0, -0.08, 0)));
  }
  // ---- the spine: upper vertebrae (thick) through the torso, then the long thin neck
  const N = 18;
  for (let i = 0; i < N; i++) {
    const t = 0.02 + i / (N - 1) * 0.95, p = SPINE.getPointAt(t), d = SPINE.getTangentAt(t);
    const r = t < 0.3 ? THREE.MathUtils.lerp(0.42, 0.34, t / 0.3) : THREE.MathUtils.lerp(0.3, 0.2, (t - 0.3) / 0.7);
    W.push(place(pod(0.3, r * 0.78, r * 0.74, r * 0.22, 16, 6), p.clone(), d));
    // a running light on the back of each vertebra
    const back = d.clone().cross(V(1, 0, 0)).normalize();
    A.push(place(new THREE.SphereGeometry(0.035, 6, 4), p.clone().addScaledVector(back, r * 0.98)));
    if (i < N - 1) {
      const t2 = t + 0.5 / (N - 1), q = SPINE.getPointAt(t2), d2 = SPINE.getTangentAt(t2);
      D.push(place(new THREE.CylinderGeometry(r * 0.6, r * 0.6, 0.09, 14), q.clone(), d2));
      G.push(place(ring(r * 0.64, 0.018, 4, 16), q.clone(), d2));
    }
  }
  // ---- the torso: a slim pod with a pinched waist
  {
    const p = SPINE.getPointAt(TORSO_T), d = SPINE.getTangentAt(TORSO_T);
    const prof = (u) => 0.5 + 0.28 * Math.sin(u * Math.PI) - 0.16 * Math.exp(-Math.pow((u - 0.42) / 0.09, 2)) + (u > 0.85 ? -(u - 0.85) * 1.2 : 0);
    W.push(place(lathe(2.4, prof, 28, 22), p.clone(), d));
    D.push(place(new THREE.CylinderGeometry(0.62, 0.62, 0.1, 28), p.clone().addScaledVector(d, (0.42 - 0.5) * 2.4), d));
    A.push(place(ring(0.63, 0.02, 4, 28), p.clone().addScaledVector(d, (0.42 - 0.5) * 2.4 + 0.07), d));
    for (const k of [-0.75, 0.55]) G.push(place(ring(0.68 - Math.abs(k) * 0.12, 0.022, 4, 28), p.clone().addScaledVector(d, k), d));
    // swept shoulder fins
    for (const s of [-1, 1]) {
      const fin = new THREE.SphereGeometry(1.0, 18, 10, 0, Math.PI * 0.4, Math.PI * 0.18, Math.PI * 0.5);
      fin.scale(0.85, 1.55, 0.6); fin.rotateY(s > 0 ? -Math.PI * 0.22 : Math.PI * 0.82);
      W.push(place(fin, p.clone().add(V(s * 0.08, 0.15, -0.12)), d));
      D.push(place(new THREE.BoxGeometry(0.04, 1.2, 0.05), p.clone().add(V(s * 0.74, 0.2, -0.2)), d));
    }
    // vents and status lights on the torso
    for (let i = 0; i < 5; i++) D.push(place(new THREE.BoxGeometry(0.42, 0.05, 0.1), p.clone().addScaledVector(d, -0.25 + i * 0.2).add(V(0, 0, -0.7)), d));
    const front = d.clone().cross(V(1, 0, 0)).normalize().negate();
    for (let i = 0; i < 6; i++) A.push(place(new THREE.SphereGeometry(0.04, 8, 6), p.clone().addScaledVector(d, -0.6 + i * 0.22).addScaledVector(front, 0.72)));
    for (const sx of [-1, 1]) for (let i = 0; i < 4; i++)
      D.push(place(new THREE.BoxGeometry(0.03, 0.05, 0.36), p.clone().addScaledVector(d, 0.15 + i * 0.13).add(V(sx * 0.74, 0, 0)), d));
  }
  // the neck's end: a dark ball joint and a short collar into the back of the head
  {
    const p = SPINE.getPointAt(1), d = SPINE.getTangentAt(1);
    D.push(place(new THREE.SphereGeometry(0.27, 14, 10), p.clone()));
    G.push(place(new THREE.CylinderGeometry(0.2, 0.25, 0.26, 14), p.clone().addScaledVector(d, 0.14), d));
  }
  // hydraulic pistons along both sides of the neck
  for (let i = 0; i < 5; i++) {
    const ta = 0.3 + i * 0.13, tb = ta + 0.11;
    for (const sx of [-1, 1]) {
      const a = SPINE.getPointAt(ta).add(V(sx * 0.33, 0, 0)), b = SPINE.getPointAt(tb).add(V(sx * 0.28, 0, 0));
      const dd = b.clone().sub(a), L = dd.length();
      G.push(place(new THREE.CylinderGeometry(0.05, 0.05, L * 0.6, 8), a.clone().addScaledVector(dd, 0.32), dd));
      W.push(place(new THREE.CylinderGeometry(0.026, 0.026, L * 0.5, 6), a.clone().addScaledVector(dd, 0.75), dd));
      D.push(place(new THREE.SphereGeometry(0.06, 8, 6), a.clone())); D.push(place(new THREE.SphereGeometry(0.055, 8, 6), b.clone()));
    }
  }
  // ---- cables: from the glands to the torso, down the neck, and loose loops hanging off the crown
  const torso = SPINE.getPointAt(TORSO_T), neck = SPINE.getPointAt(0.97);
  for (let i = 0; i < 6; i++) {
    const g = glands[i], a = Math.atan2(g.z, g.x);
    const to = torso.clone().add(V(Math.cos(a) * 0.55, 0.4, Math.sin(a) * 0.45));
    C.push(cable(g.clone(), to, 0.04 + (i % 3) * 0.012, 0.4 + (i % 2) * 0.35, V(Math.cos(a), 0, Math.sin(a)).multiplyScalar(0.5)));
  }
  for (let i = 0; i < 4; i++) {   // loose loops between neighbouring glands, sagging well down
    const a = glands[6 + i], b = glands[(7 + i) % 10];
    C.push(cable(a.clone(), b.clone(), 0.035, 1.2 + i * 0.5, a.clone().add(b).setY(0).normalize().multiplyScalar(0.6)));
  }
  for (let i = 0; i < 4; i++) {   // and a few from the crown's rim
    const a0 = i / 4 * Math.PI * 2 + 0.6, a1 = a0 + 0.9;
    C.push(cable(V(Math.cos(a0) * 1.9, -0.75, Math.sin(a0) * 1.9), V(Math.cos(a1) * 1.9, -0.75, Math.sin(a1) * 1.9), 0.03, 0.9 + (i % 2) * 0.8, V(Math.cos(a0 + 0.45), 0, Math.sin(a0 + 0.45)).multiplyScalar(0.35)));
  }
  for (let i = 0; i < 4; i++) {   // down the neck
    const s = (i - 1.5) * 0.2, from = torso.clone().add(V(s * 2.2, -0.9, 0.35)), to = neck.clone().add(V(s * 0.8, 0.05, -0.12));
    C.push(cable(from, to, 0.028 + (i % 2) * 0.012, 0.3 + Math.abs(s), V(s * 1.2, 0, 0.1)));
  }
  // clamps on the cables
  for (const geo of C.slice()) {
    const pa = geo.parameters?.path; if (!pa) continue;
    for (const u of [0.3, 0.7]) D.push(place(ring((geo.parameters.radius || 0.04) + 0.02, 0.016, 4, 10), pa.getPointAt(u), pa.getTangentAt(u)));
  }
  // ribbed hoses: crown to torso, torso to head
  const hose = (pts, r, n) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    G.push(new THREE.TubeGeometry(curve, 28, r, 8, false));
    for (let k = 1; k < n; k++) D.push(place(ring(r + 0.016, r * 0.2, 4, 10), curve.getPointAt(k / n), curve.getTangentAt(k / n)));
  };
  for (const s of [-1, 1]) {
    const a = V(s * 1.25, -0.95, 0.25), b = torso.clone().add(V(s * 0.66, -0.1, 0.2));
    hose([a, a.clone().add(V(s * 0.4, -0.7, 0.15)), b.clone().add(V(s * 0.35, 0.3, 0)), b], 0.1, 14);
    const n0 = SPINE.getPointAt(0.42), n1 = SPINE.getPointAt(0.99);
    hose([n0.clone().add(V(s * 0.45, -0.2, 0.15)), n0.clone().lerp(n1, 0.5).add(V(s * 0.5, -0.45, 0.05)), n1.clone().add(V(s * 0.22, -0.08, 0.02))], 0.06, 12);
  }
  return { white: bake(W), grey: bake(G), dark: bake(D), cable: bake(C), hazard: bake(Y), accent: bake(A) };
}

// a service arm: upper and lower segments (each hangs along -y from its joint) and three tool heads
function buildArm() {
  const seg = (len, r) => {
    const W = [], D = [];
    D.push(new THREE.SphereGeometry(r * 1.25, 12, 8));
    W.push(place(pod(len, r * 0.9, r * 0.75, r * 0.25, 14, 6), V(0, -len / 2, 0)));
    for (const v of [0.25, 0.75]) D.push(place(ring(r * 1.0, r * 0.18, 4, 14), V(0, -len * v, 0)));
    for (const sx of [-1, 1]) D.push(place(new THREE.CylinderGeometry(r * 0.22, r * 0.22, len * 0.7, 6), V(sx * r * 1.0, -len / 2, 0)));
    return { white: bake(W), dark: bake(D) };
  };
  const tool = (kind) => {
    const D = [], A = [];
    D.push(new THREE.SphereGeometry(0.13, 10, 8));
    D.push(place(new THREE.CylinderGeometry(0.12, 0.09, 0.22, 10), V(0, -0.15, 0)));
    if (kind === 0) for (let i = 0; i < 3; i++) {   // claw: three curved fingers
      const a = i / 3 * Math.PI * 2, f = new THREE.TorusGeometry(0.16, 0.03, 4, 10, Math.PI * 0.6);
      f.rotateZ(Math.PI * 0.95); f.translate(0.16, -0.3, 0); f.rotateY(a); D.push(f);
    } else if (kind === 1) {                         // lamp: a cone with a lit lens
      D.push(place(new THREE.CylinderGeometry(0.2, 0.1, 0.22, 14), V(0, -0.35, 0)));
      A.push(place(new THREE.CircleGeometry(0.17, 14), V(0, -0.465, 0), V(0, -1, 0)));
    } else {                                          // probe: a needle with a lit tip
      D.push(place(new THREE.CylinderGeometry(0.025, 0.04, 0.5, 6), V(0, -0.5, 0)));
      A.push(place(new THREE.SphereGeometry(0.04, 6, 4), V(0, -0.76, 0)));
    }
    return { dark: bake(D), accent: bake(A) };
  };
  return { upper: seg(1.5, 0.13), lower: seg(1.25, 0.1), tools: [0, 1, 2].map(tool) };
}

function buildHead() {
  const W = [], G = [], D = [], E = [];
  // the shell: a teardrop drawn back into the neck, eye side forward (+z)
  const shell = new THREE.SphereGeometry(1, 40, 28);
  const pos = shell.attributes.position;
  for (let i = 0; i < pos.count; i++) { const p = tear(pos.getX(i), pos.getY(i), pos.getZ(i)); pos.setXYZ(i, p.x, p.y, p.z); }
  shell.computeVertexNormals(); W.push(shell);
  // a part of a unit sphere wrapped onto the shell, `out` proud of it
  const conform = (geo, out) => { const q = geo.attributes.position; for (let i = 0; i < q.count; i++) { const v = shellPt(q.getX(i), q.getY(i), q.getZ(i), out); q.setXYZ(i, v.x, v.y, v.z); } geo.computeVertexNormals(); return geo; };
  // a line over the shell: from angle a0 to a1 round the y axis at heights y(u)
  const along = (a0, a1, y, out, r) => { const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20, a = a0 + (a1 - a0) * u, yy = y(u), c = Math.sqrt(Math.max(0, 1 - yy * yy)); pts.push(shellPt(Math.sin(a) * c, yy, Math.cos(a) * c, out)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 5, false); };
  // the visor: a grey plate round the eye with dark edges
  G.push(conform(new THREE.SphereGeometry(1, 28, 12, Math.PI / 2 - 0.75, 1.5, Math.PI * 0.29, Math.PI * 0.42), 1.025));
  for (const y of [0.63, -0.63]) D.push(along(-0.75, 0.75, () => y, 1.03, 0.02));
  // the brow ridge: a white arch over the visor, highest in the middle
  W.push(along(-0.85, 0.85, (u) => 0.66 + Math.sin(u * Math.PI) * 0.1, 1.04, 0.055));
  // the eye: a lens barrel out of the visor, a big dark recess, the glowing ball, a glowing lens ring,
  // a dark iris ring, a grey bezel, shutter blades and bolts
  const eyeZ = 0.78;
  G.push(place(new THREE.CylinderGeometry(0.52, 0.56, 0.42, 32), V(0, 0, eyeZ - 0.17), V(0, 0, 1)));
  D.push(place(new THREE.CylinderGeometry(0.46, 0.4, 0.06, 28), V(0, 0, eyeZ + 0.03), V(0, 0, 1)));
  E.push(place(new THREE.SphereGeometry(0.27, 20, 16), V(0, 0, eyeZ - 0.06)));
  D.push(place(ring(0.31, 0.03, 6, 28), V(0, 0, eyeZ + 0.06), V(0, 0, 1)));
  E.push(place(ring(0.39, 0.018, 4, 32), V(0, 0, eyeZ + 0.06), V(0, 0, 1)));
  G.push(place(ring(0.5, 0.065, 8, 36), V(0, 0, eyeZ + 0.05), V(0, 0, 1)));
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; D.push(new THREE.BoxGeometry(0.13, 0.035, 0.03).rotateZ(a + Math.PI / 2).translate(Math.cos(a) * 0.35, Math.sin(a) * 0.35, eyeZ + 0.07)); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + 0.1; G.push(place(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 6), V(Math.cos(a) * 0.5, Math.sin(a) * 0.5, eyeZ + 0.1), V(0, 0, 1))); }
  for (const z of [-0.05, -0.25]) D.push(place(ring(0.545, 0.018, 4, 32), V(0, 0, eyeZ + z), V(0, 0, 1)));
  // swept cheek fins: white blades wrapped on each side running back, with dark edges and a sensor
  for (const s of [-1, 1]) {
    const a0 = s > 0 ? 0.95 : -0.95, a1 = s > 0 ? 2.75 : -2.75;
    W.push(conform(new THREE.SphereGeometry(1, 18, 10, Math.PI / 2 - Math.max(a0, a1), Math.abs(a1 - a0), Math.PI * 0.36, Math.PI * 0.3), 1.03));
    for (const y of [0.42, -0.36]) D.push(along(a0, a1, (u) => y * (1 - 0.35 * u), 1.035, 0.016));
    E.push(place(new THREE.SphereGeometry(0.035, 8, 6), shellPt(Math.sin(a0 + s * 0.2), 0.02, Math.cos(a0 + s * 0.2), 1.05)));
  }
  // seams over the shell
  for (const y of [0.62, -0.55]) D.push(seamRing(y));
  D.push(seamMeridian(Math.PI, -0.8, 0.8));
  // the rear collar where the neck goes in (top of the tapered back), with ribs
  const back = V(0, 0.62, -0.5), bdir = V(0, 0.72, -0.69).normalize();
  D.push(place(new THREE.CylinderGeometry(0.24, 0.3, 0.3, 16), back.clone(), bdir));
  for (let k = 0; k < 3; k++) G.push(place(ring(0.28, 0.024, 4, 16), back.clone().addScaledVector(bdir, -0.08 + k * 0.09), bdir));
  // tubes from the collar round the back of the head into the fins
  for (const s of [-1, 1]) for (const k of [0, 1]) {
    const a = back.clone().add(V(s * (0.1 + k * 0.09), -0.05, 0)), y0 = 0.18 - k * 0.4;
    const pts = [a, V(s * 0.33, 0.4 - k * 0.2, -0.75), V(s * 0.52, y0, -0.35), V(s * 0.6, y0 - 0.1, 0.0)];
    D.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.032 + k * 0.01, 6, false));
  }
  // vents and lights on the back, a chin lens
  for (let k = 0; k < 4; k++) D.push(place(new THREE.BoxGeometry(0.3, 0.025, 0.04), shellPt(0, -0.12 - k * 0.09, -1, 1.0).add(V(0, 0, 0.02))));
  for (let k = 0; k < 3; k++) E.push(place(new THREE.SphereGeometry(0.028, 8, 6), shellPt(0.15 * (k - 1), -0.55, -0.8, 1.01)));
  D.push(place(new THREE.BoxGeometry(0.34, 0.05, 0.1), V(0, -0.66, 0.5)));
  return { white: bake(W), grey: bake(G), dark: bake(D), eye: bake(E) };
}

// accent: colour of the head's eye and the body lights (EVELYN yellow); scale: overall size
export function makeChassis({ accent = 0x4aaaff, scale = 1 } = {}) {
  const M = materials();
  bodyGeo ||= buildBody(); headGeo ||= buildHead(); armGeo ||= buildArm();
  const eyeMat = new THREE.MeshBasicMaterial({ color: accent });
  const root = new THREE.Group(); root.name = 'chassis'; root.scale.setScalar(scale);
  const mesh = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.userData.sharedGeo = true; m.castShadow = false; if (!geo.attributes.position) m.visible = false; return m; };
  // `body` swings about the ceiling point, so the head moves with it (the white shell first: it is the
  // mesh rays are cast at)
  const body = new THREE.Group(); root.add(body);
  for (const k of ['white', 'grey', 'dark', 'cable', 'hazard', 'accent']) body.add(mesh(bodyGeo[k], k === 'accent' ? eyeMat : M[k]));
  // three service arms hang from the crown and sway on their own
  const arms = [];
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2 + Math.PI / 3;
    const shoulder = new THREE.Group(); shoulder.position.set(Math.sin(a) * 1.75, -0.72, Math.cos(a) * 1.75); shoulder.rotation.y = a; root.add(shoulder);
    shoulder.add(mesh(armGeo.upper.white, M.white), mesh(armGeo.upper.dark, M.dark));
    const elbow = new THREE.Group(); elbow.position.y = -1.5; shoulder.add(elbow);
    elbow.add(mesh(armGeo.lower.white, M.white), mesh(armGeo.lower.dark, M.dark));
    const wrist = new THREE.Group(); wrist.position.y = -1.25; elbow.add(wrist);
    wrist.add(mesh(armGeo.tools[i].dark, M.dark), mesh(armGeo.tools[i].accent, eyeMat));
    arms.push({ shoulder, elbow, wrist, phase: i * 2.1 });
  }
  // the head turns about its own centre (`headPivot`), so it can follow you with its eye
  const headPivot = new THREE.Group(); headPivot.position.copy(HEAD_CENTRE); body.add(headPivot);
  const head = new THREE.Group(); head.name = 'head'; headPivot.add(head);
  for (const k of ['white', 'grey', 'dark', 'eye']) head.add(mesh(headGeo[k], k === 'eye' ? eyeMat : M[k]));
  // the eye's glow: a bright halo just in front of the eye ball
  const halo = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.position.set(0, 0, 0.95); halo.userData.ownMaterial = true; head.add(halo);
  const socket = new THREE.Object3D(); socket.name = 'socket'; socket.position.copy(HEAD_CENTRE); body.add(socket);
  // the eye's front, for aiming and firing from (moves with the head)
  const eyePoint = new THREE.Object3D(); eyePoint.position.set(0, 0, 1.0); head.add(eyePoint);
  let pitch0 = 0, yaw0 = 0, talk = 0;
  const tilt = { x: 0, y: 0, z: 0 };
  const applyHead = () => headPivot.rotation.set(pitch0 + tilt.x, yaw0 + tilt.y, tilt.z);
  return {
    root, body, head, headPivot, socket, eyeMat, halo, eyePoint, arms,
    // the eye colour (EVELYN yellow / KESTREL green)
    glow: { color: { set: (c) => { eyeMat.color.set(c); halo.material.color.set(c); } } },
    // turn the head: pitch > 0 tips the eye down, yaw turns it sideways (radians, small)
    look(pitch, yaw = 0) { pitch0 = pitch; yaw0 = yaw; applyHead(); },
    // show the head (EVELYN) or take it off (a core goes in the socket instead)
    setHead(on) { head.visible = on; },
    // sway: idle; thrash: violent shaking; droop: 0..1 slumps the head; reach: lean forward;
    // talk: 0..1 while she speaks (the head tilts and nods)
    pose(t, { sway = 1, thrash = 0, droop = 0, reach = 0, talk: tk = 0 } = {}) {
      talk += (tk - talk) * 0.08;
      // slow, smooth, layered sway (no single sine, so it never looks mechanical)
      body.rotation.x = -reach * 0.12 + droop * 0.06 + (Math.sin(t * 0.31 + 1) * 0.022 + Math.sin(t * 0.53) * 0.01) * sway + Math.sin(t * 9.7) * 0.035 * thrash;
      body.rotation.z = (Math.sin(t * 0.42) * 0.028 + Math.sin(t * 0.71 + 2) * 0.01) * sway + Math.sin(t * 7.3) * 0.05 * thrash;
      body.rotation.y = Math.sin(t * 0.23) * 0.05 * sway;
      // head: a gentle idle drift; while talking, a curious tilt and little nods
      tilt.x = Math.sin(t * 0.6) * 0.03 + talk * (Math.sin(t * 3.1) * 0.05 + Math.sin(t * 5.3) * 0.02);
      tilt.y = Math.sin(t * 0.37 + 1) * 0.04 + talk * Math.sin(t * 0.9) * 0.08;
      tilt.z = Math.sin(t * 0.45) * 0.04 + talk * (0.16 * Math.sin(t * 1.1) + 0.04 * Math.sin(t * 2.7));
      applyHead();
      for (const a of arms) {
        const p = a.phase;
        a.shoulder.rotation.x = -0.35 + Math.sin(t * 0.5 + p) * 0.12 + Math.sin(t * 8.1 + p) * 0.12 * thrash;
        a.shoulder.rotation.z = Math.sin(t * 0.37 + p * 1.3) * 0.08;
        a.elbow.rotation.x = 0.6 + Math.sin(t * 0.63 + p) * 0.18 + talk * Math.sin(t * 1.4 + p) * 0.1;
        a.wrist.rotation.x = 0.25 + Math.sin(t * 0.9 + p) * 0.2;
        a.wrist.rotation.y = t * 0.4 + p;
      }
    },
    // socket position relative to the root, in world units, for the current pose (ignores root rotation)
    socketLocal(out = new THREE.Vector3()) {
      body.updateMatrix();
      return out.copy(HEAD_CENTRE).applyMatrix4(body.matrix).multiplyScalar(scale);
    },
  };
}
