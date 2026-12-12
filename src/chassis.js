// The central chassis: the ceiling-hung body of the facility's ruling core.
// Model: "glados" by Ami_SweetFang (Thingiverse 804856, CC BY-SA 3.0), supplied by the project owner and
// converted by tools/convert-glados.mjs into chassis.bin (body) and chassis_head.bin (oval head + eye).
//  - EVELYN wears it in 3-6 with its own oval head; the eye glows blue.
//  - When KESTREL takes it over (the 3-6 swap, and the final boss) the oval head is removed and
//    KESTREL's core sits in its place (`socket` = the head's centre), its eye green.
// At scale 1 the ceiling disc's top is at the root (y 0) and the head's centre hangs 5.4 m below it,
// 3.9 m forward (+z). The head is about 1.3 m wide and 2.0 m tall.
import * as THREE from 'three';
import { meshGeometry } from './assets/meshes.js';

export const HEAD_CENTRE = new THREE.Vector3(-0.009, -5.4, 3.935);
export const HEAD_RADIUS = 1.0;   // a core this big (radius, metres at scale 1) fills the head's place
let mats = null;
function materials() {
  if (mats) return mats;
  const L = (c) => Object.assign(new THREE.MeshLambertMaterial({ color: c }), { userData: { shared: true } });
  mats = [L(0xe8e7e1), L(0x8f969b), L(0x4a5056)];
  return mats;
}

// accent: colour of the head's eye (EVELYN blue); scale: overall size
export function makeChassis({ accent = 0x4aaaff, scale = 1 } = {}) {
  const [white, grey, dark] = materials();
  const eyeMat = new THREE.MeshBasicMaterial({ color: accent });
  const root = new THREE.Group(); root.name = 'chassis'; root.scale.setScalar(scale);
  // `body` swings about the ceiling point, so the head moves with it
  const body = new THREE.Group(); root.add(body);
  const bodyMesh = new THREE.Mesh(meshGeometry('chassis'), [white, grey, dark]);
  bodyMesh.userData.sharedGeo = true; body.add(bodyMesh);
  // the oval head turns about its own centre (`headPivot`), so it can follow you with its eye
  const headPivot = new THREE.Group(); headPivot.position.copy(HEAD_CENTRE); body.add(headPivot);
  const head = new THREE.Mesh(meshGeometry('chassis_head'), [white, grey, dark, eyeMat]);
  head.position.copy(HEAD_CENTRE).negate();
  head.userData.sharedGeo = true; headPivot.add(head);
  // the eye's glow: a soft halo just in front of the eye ball
  const halo = new THREE.Mesh(new THREE.CircleGeometry(0.3, 20), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.position.set(-0.023, -5.375, 4.52); halo.userData.ownMaterial = true; head.add(halo);
  const socket = new THREE.Object3D(); socket.name = 'socket'; socket.position.copy(HEAD_CENTRE); body.add(socket);
  // the eye's front, for aiming and firing from (moves with the head)
  const eyePoint = new THREE.Object3D(); eyePoint.position.set(-0.023, -5.375, 4.6); head.add(eyePoint);
  for (const m of [bodyMesh, head]) m.castShadow = false;
  return {
    root, body, head, headPivot, socket, eyeMat, halo, eyePoint,
    // the eye colour (EVELYN blue / KESTREL green)
    glow: { color: { set: (c) => { eyeMat.color.set(c); halo.material.color.set(c); } } },
    // turn the oval head: pitch > 0 tips the eye down, yaw turns it sideways (radians, small)
    look(pitch, yaw = 0) { headPivot.rotation.set(pitch, yaw, 0); },
    // show the oval head (EVELYN) or take it off (a core goes in the socket instead)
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
