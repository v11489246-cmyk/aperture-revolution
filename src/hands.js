// Your own hands in VR: a skin-coloured hand on each controller in place of the old grey marker boxes.
// No arms: each hand ends at the wrist. The hand is modelled flat (palm down, fingers along -z, thumb
// on -x, wrist on +z), curled into a fist and turned into the controller's grip space, so the handle
// (grip z) runs through the curled fingers with the index finger at the front on the trigger. The
// index finger lifts off when you let go of the trigger and curls when you pull it. Static parts are
// merged into one geometry; the index finger is three jointed pieces, so a hand is four draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const SKIN = 0xd6a88c;
const _q = new THREE.Quaternion(), _y = new THREE.Vector3(0, 1, 0);

// a tapered capsule from a to b (Vector3s)
function capsule(a, b, r0, r1 = r0, seg = 8) {
  const d = b.clone().sub(a), len = d.length();
  const parts = [new THREE.CylinderGeometry(r1, r0, len, seg, 1, true), new THREE.SphereGeometry(r0, seg, 6), new THREE.SphereGeometry(r1, seg, 6)];
  parts[0].translate(0, len / 2, 0); parts[2].translate(0, len, 0);
  const m = new THREE.Matrix4().compose(a, _q.setFromUnitVectors(_y, d.normalize()), new THREE.Vector3(1, 1, 1));
  return parts.map(g => { g.deleteAttribute('uv'); return g.applyMatrix4(m); });
}
function blob(sx, sy, sz, x, y, z) { const g = new THREE.SphereGeometry(1, 14, 10); g.deleteAttribute('uv'); g.scale(sx, sy, sz); g.translate(x, y, z); return g; }

// finger joints in the flat hand: from the knuckle forward (-z), each phalanx bent down (towards the
// palm, -y) by its angle about x
function fingerPoints(base, lens, angles) {
  const pts = [base.clone()]; let a = 0; const p = base.clone();
  lens.forEach((l, i) => { a += angles[i]; p.add(new THREE.Vector3(0, -Math.sin(a) * l, -Math.cos(a) * l)); pts.push(p.clone()); });
  return pts;
}
const FINGERS = [   // x of the knuckle, phalanx lengths, radius (index first)
  [-0.029, [0.040, 0.025, 0.020], 0.0092],
  [-0.009, [0.044, 0.028, 0.021], 0.0095],
  [0.011, [0.041, 0.026, 0.020], 0.0090],
  [0.030, [0.032, 0.020, 0.017], 0.0080],
];
const KNUCKLE_Z = -0.042;

// the flat hand turned into grip space: knuckle line (x) along the handle (+z, index at the front),
// palm towards the handle, wrist up and back
const GRIP = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0))
  .premultiply(new THREE.Matrix4().makeRotationX(0.6));
const GRIP_OFFSET = new THREE.Vector3(0, 0.03, 0.045);   // in the flat hand: the point the handle runs through

export function makeHand(side = 'right', material = new THREE.MeshLambertMaterial({ color: SKIN })) {
  const g = new THREE.Group();
  const flat = new THREE.Group(); g.add(flat);
  flat.matrixAutoUpdate = false;
  flat.matrix.copy(GRIP).multiply(new THREE.Matrix4().makeTranslation(GRIP_OFFSET.x, GRIP_OFFSET.y, GRIP_OFFSET.z));
  const parts = [];
  // palm and the heel of the hand, then a short wrist that ends in a rounded cuff (no forearm)
  parts.push(blob(0.045, 0.016, 0.05, 0.001, 0, -0.004), blob(0.038, 0.018, 0.026, 0.004, 0.002, 0.03));
  parts.push(...capsule(new THREE.Vector3(0.004, 0.004, 0.045), new THREE.Vector3(0.004, 0.008, 0.07), 0.025, 0.024, 10));
  // middle, ring and little fingers curled into the fist
  for (let i = 1; i < 4; i++) {
    const [x, lens, r] = FINGERS[i];
    const pts = fingerPoints(new THREE.Vector3(x, 0, KNUCKLE_Z), lens, [1.25, 1.45, 1.1]);
    for (let k = 0; k < 3; k++) parts.push(...capsule(pts[k], pts[k + 1], r * Math.pow(0.92, k), r * Math.pow(0.92, k + 1)));
  }
  // the thumb: from the heel along the index side, folded over the front of the fist
  const t0 = new THREE.Vector3(-0.03, -0.006, 0.02), t1 = new THREE.Vector3(-0.05, -0.02, -0.006), t2 = new THREE.Vector3(-0.052, -0.032, -0.032), t3 = new THREE.Vector3(-0.04, -0.04, -0.05);
  parts.push(...capsule(t0, t1, 0.014, 0.012), ...capsule(t1, t2, 0.012, 0.0105), ...capsule(t2, t3, 0.0105, 0.0095));
  const body = new THREE.Mesh(mergeGeometries(parts, false), material);
  body.geometry.computeVertexNormals();
  flat.add(body);
  // the index finger: three jointed pieces, posed by setTrigger
  const [x, lens, r] = FINGERS[0];
  let parent = flat; const joints = [];
  lens.forEach((l, k) => {
    const j = new THREE.Group(); j.name = 'index' + k;
    if (k === 0) j.position.set(x, 0, KNUCKLE_Z); else j.position.set(0, 0, -lens[k - 1]);
    const piece = new THREE.Mesh(mergeGeometries(capsule(new THREE.Vector3(), new THREE.Vector3(0, 0, -l), r * Math.pow(0.92, k), r * Math.pow(0.92, k + 1)), false), material);
    j.add(piece); parent.add(j); joints.push(j); parent = j;
  });
  g.userData.index = joints;
  if (side === 'left') g.scale.x = -1;
  setTrigger(g, 0);
  return g;
}

// t 0 (finger lifted off the trigger, nearly straight) .. 1 (curled round it)
export function setTrigger(hand, t) {
  const j = hand.userData.index?.[0]?.isObject3D ? hand.userData.index : [0, 1, 2].map(k => hand.getObjectByName('index' + k));
  if (!j[0]) return;
  const a = [0.35 + 0.85 * t, 0.25 + 1.2 * t, 0.15 + 0.95 * t];
  j.forEach((jt, k) => jt.rotation.set(-a[k], 0, 0));
}
