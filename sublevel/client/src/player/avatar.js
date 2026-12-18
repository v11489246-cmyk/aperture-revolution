// Procedurally modelled + procedurally animated characters.
// Forms: 'ape' (survivor, cosmetics), 'brute', 'crawler', 'shapeshifter' (playable
// monsters) and AI creatures built by buildGaunt / buildStill / buildDrowner.
// Arms use two-bone IK from shoulder to the networked hand positions.
import * as THREE from 'three';
import { surfaceMaterial } from '../engine/pbr.js';
import { SHOP } from '../../../shared/config.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const UP = new THREE.Vector3(0, 1, 0);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _q = new THREE.Quaternion();

// Characters get a faint self-fill (5% of albedo) so silhouettes stay readable in
// pitch-dark rooms without a real light per avatar.
export const lambert = (color, o = {}) => surfaceMaterial(o.tex || null, { color, emissive: o.emissive ?? new THREE.Color(color).multiplyScalar(o.fill ?? 0.07).getHex(), ...o });
export const glow = (color) => new THREE.MeshBasicMaterial({ color });

// Unit limb: cylinder spanning y=0..1, scaled to length at runtime
function limbGeo(r0, r1, seg = 7) { const g = new THREE.CylinderGeometry(r1, r0, 1, seg, 1); g.translate(0, 0.5, 0); return g; }
export function placeLimb(mesh, a, b) {
  const d = _a.subVectors(b, a); const len = d.length();
  mesh.position.copy(a); mesh.scale.set(1, Math.max(0.01, len), 1);
  mesh.quaternion.setFromUnitVectors(UP, d.divideScalar(len || 1));
}
// two-bone IK: returns elbow position
export function solveElbow(shoulder, hand, l1, l2, pole, out) {
  const d = _b.subVectors(hand, shoulder); let len = d.length();
  const maxL = l1 + l2 - 0.001; if (len > maxL) len = maxL;
  const dir = d.normalize();
  const a = (l1 * l1 - l2 * l2 + len * len) / (2 * len);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const pv = _c.copy(pole).sub(shoulder); pv.addScaledVector(dir, -pv.dot(dir)).normalize();
  return out.copy(shoulder).addScaledVector(dir, a).addScaledVector(pv, h);
}

function nameTag(text, color = '#e8e0c8') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, 8, 256, 48);
  g.font = 'bold 30px Impact, sans-serif'; g.textAlign = 'center'; g.fillStyle = color; g.fillText(text, 128, 44);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthWrite: false, transparent: true }));
  s.scale.set(0.8, 0.2, 1); return s;
}

// ---------------------------------------------------------------- hats
export function buildHat(id) {
  const g = new THREE.Group();
  const add = (geo, mat, p, r) => { const m = new THREE.Mesh(geo, mat); if (p) m.position.set(...p); if (r) m.rotation.set(...r); g.add(m); return m; };
  switch (id) {
    case 'hardhat': case 'minerhelm':
      add(new THREE.SphereGeometry(0.17, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), lambert(id === 'hardhat' ? 0xe0b020 : 0x3a3a3a), [0, 0.08, 0]);
      add(new THREE.CylinderGeometry(0.21, 0.21, 0.02, 14), lambert(id === 'hardhat' ? 0xe0b020 : 0x3a3a3a), [0, 0.08, 0.02]);
      add(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 8), glow(0xfff2c0), [0, 0.15, 0.16], [Math.PI / 2, 0, 0]);
      break;
    case 'beanie':
      add(new THREE.SphereGeometry(0.165, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), lambert(0x9a2a2a), [0, 0.07, 0]);
      add(new THREE.SphereGeometry(0.045, 8, 6), lambert(0xddd0c0), [0, 0.24, 0]);
      break;
    case 'goggles': case 'visor':
      add(new THREE.TorusGeometry(0.165, 0.02, 6, 20), lambert(0x222222), [0, 0.04, 0], [Math.PI / 2, 0, 0]);
      for (const x of [-0.06, 0.06]) add(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 10), id === 'visor' ? glow(0xff9a20) : lambert(0x55ffee, { emissive: 0x115544 }), [x, 0.04, 0.16], [Math.PI / 2, 0, 0]);
      break;
    case 'horns':
      for (const s of [-1, 1]) add(new THREE.ConeGeometry(0.04, 0.22, 8), lambert(0xe8dcc0), [s * 0.12, 0.14, 0], [0, 0, -s * 0.5]);
      break;
    case 'crown': case 'rustcrown': case 'voidcrown': {
      const mat = id === 'voidcrown' ? lambert(0x220033, { emissive: 0x7a20ff }) : id === 'rustcrown' ? lambert(0xb5652a, { emissive: 0x331100 }) : lambert(0xd8a030, { emissive: 0x332200 });
      add(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 12, 1, true), mat, [0, 0.12, 0]);
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(new THREE.ConeGeometry(0.03, 0.09, 4), mat, [Math.cos(a) * 0.15, 0.19, Math.sin(a) * 0.15]); }
      break;
    }
    case 'halo':
      add(new THREE.TorusGeometry(0.15, 0.018, 6, 24), glow(0xfff6c0), [0, 0.3, 0], [Math.PI / 2, 0, 0]);
      break;
  }
  return g;
}

// ---------------------------------------------------------------- form builders
// All builders return a rig description consumed by Avatar.update.
function buildApe(look = {}) {
  const fur = SHOP.fur.find(f => f.id === look.fur) || { color: look.furColor ?? 0x5a5149 };
  const special = { furNeon: 0x0a6a50, furPrism: 0x400040, furGold: 0x221800, furChrome: 0x1a1d20 }[look.fur];
  const shiny = look.fur === 'furGold' || look.fur === 'furChrome';
  const furM = lambert(new THREE.Color(fur.color).multiplyScalar(1.35).getHex(), { tex: 'fur', ...(special ? { emissive: special } : {}), ...(shiny ? { roughness: 0.35, metalness: 0.8 } : {}) });
  const skinM = lambert(0x6a5a52, { tex: 'skin' });
  const eyeW = lambert(0xd8d0bc, { roughness: 0.15 }), pupil = lambert(0x0a0806, { roughness: 0.05 }), dark = lambert(0x120808, { roughness: 0.9 });
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  // broad barrel chest, hunched shoulders, pot belly
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 14), furM); torso.scale.set(1.2, 1.2, 0.92); body.add(torso);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 10), skinM); chest.position.set(0, 0.06, 0.15); chest.scale.set(1.25, 0.8, 0.55); body.add(chest);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), skinM); belly.position.set(0, -0.14, 0.13); belly.scale.set(1, 1.05, 0.6); body.add(belly);
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), furM); hump.position.set(0, 0.2, -0.08); hump.scale.set(1.45, 0.7, 1); body.add(hump);
  const head = new THREE.Group(); root.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 14), furM); skull.scale.set(1, 1.0, 1.08); head.add(skull);
  const crest = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), furM); crest.position.set(0, 0.12, -0.04); crest.scale.set(0.8, 0.7, 1.3); head.add(crest);
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), skinM); face.position.set(0, -0.03, 0.085); face.scale.set(1.1, 0.95, 0.75); head.add(face);
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10), skinM); muzzle.position.set(0, -0.075, 0.15); muzzle.scale.set(1.35, 0.8, 0.85); head.add(muzzle);
  const brow = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 8), skinM); brow.position.set(0, 0.035, 0.14); brow.scale.set(1.2, 0.32, 0.5); head.add(brow);
  for (const s of [-1, 1]) { const n = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 5), dark); n.position.set(s * 0.022, -0.055, 0.222); n.scale.set(1, 0.6, 0.6); head.add(n); }
  const eyes = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), eyeW); w.position.set(s * 0.052, 0.003, 0.172); head.add(w);
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), pupil); e.position.set(s * 0.052, 0.003, 0.192); head.add(e); eyes.push(e);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.027, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.45), skinM); lid.position.copy(w.position); lid.rotation.x = 0.25; head.add(lid);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), skinM); ear.position.set(s * 0.165, 0.0, 0.0); ear.scale.set(0.35, 1, 0.8); head.add(ear);
    const earIn = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), dark); earIn.position.set(s * 0.175, 0.0, 0.005); earIn.scale.set(0.3, 0.9, 0.7); head.add(earIn);
  }
  // fur tufts on the crown and cheeks
  for (let i = 0; i < 9; i++) { const a = (i / 9 - 0.5) * 2.4; const t = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.09, 5), furM); t.position.set(Math.sin(a) * 0.12, 0.13 + Math.cos(a) * 0.03, -0.02 - Math.abs(a) * 0.03); t.rotation.set(-0.5, 0, -a * 0.6); head.add(t); }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.07, 5), furM); t.position.set(s * 0.15, -0.06 - i * 0.03, 0.03); t.rotation.set(0, 0, s * (1.8 + i * 0.2)); head.add(t); }
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 6), dark); mouth.position.set(0, -0.11, 0.2); mouth.scale.set(1.2, 0.18, 0.4); head.add(mouth);
  const hat = buildHat(look.hat); head.add(hat);
  // backpack: canvas sack with leather straps, buckles and a rolled blanket
  const bagSize = { bag0: 0.8, bag1: 1, bag2: 1.25 }[look.bag] || 0.8;
  const canvasM = lambert(0x9a8a60, { tex: 'cloth' }), leather = lambert(0x4a3220, { tex: 'skin', roughness: 0.5 }), buckle = lambert(0xb0a070, { roughness: 0.3, metalness: 0.9 });
  const bag = new THREE.Group(); body.add(bag); bag.position.set(0, 0.05, -0.27);
  const sack = new THREE.Mesh(new THREE.BoxGeometry(0.36 * bagSize, 0.42 * bagSize, 0.2 * bagSize, 3, 3, 2), canvasM); bag.add(sack);
  const pos = sack.geometry.attributes.position; for (let i = 0; i < pos.count; i++) { const v = 1 + 0.12 * (1 - Math.abs(pos.getY(i)) / (0.21 * bagSize)); pos.setX(i, pos.getX(i) * v); pos.setZ(i, pos.getZ(i) * v); } sack.geometry.computeVertexNormals();
  const flap = new THREE.Mesh(new THREE.BoxGeometry(0.38 * bagSize, 0.12, 0.23 * bagSize), leather); flap.position.y = 0.18 * bagSize; bag.add(flap);
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.01), buckle); b.position.set(s * 0.08, 0.08 * bagSize, -0.11 * bagSize); bag.add(b); }
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.4 * bagSize, 10), lambert(0x6a2a20, { tex: 'cloth' })); roll.rotation.z = Math.PI / 2; roll.position.y = 0.28 * bagSize; bag.add(roll);
  for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.36, 0.43), leather); st.position.set(s * 0.15, 0.13, 0.1); body.add(st); }
  const arms = makeArms(root, furM, skinM, 0.09, 0.075, 'ape');
  // apes are legless: a floating torso moved by the arms, like the locomotion itself
  const legs = [];
  return { root, body, head, eyes, mouth, arms, legs, mats: [furM, skinM], shoulder: new THREE.Vector3(0.29, -0.22, 0.0), l1: 0.36, l2: 0.38, bodyDrop: 0.45, special: look.fur, furM, bag, height: 1.3 };
}

// Ape hand: padded palm, four curled fingers and a thumb (skin texture)
export function apeHand(mat, mirror = false) {
  const h = new THREE.Group();
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), mat); palm.scale.set(1.05, 0.65, 1.15); h.add(palm);
  for (let k = 0; k < 4; k++) {
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.045, 4, 8), mat); f.position.set((k - 1.5) * 0.028, -0.018, 0.07); f.rotation.x = Math.PI / 2 + 0.9; h.add(f);
    const tip = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.02, 4, 6), mat); tip.position.set((k - 1.5) * 0.028, -0.055, 0.075); tip.rotation.x = 0.4; h.add(tip);
  }
  const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.04, 4, 8), mat); th.position.set(mirror ? 0.06 : -0.06, -0.01, 0.03); th.rotation.set(Math.PI / 2, 0, mirror ? -0.9 : 0.9); h.add(th);
  return h;
}
function makeArms(root, mat, handMat, r0, r1, handType) {
  const arms = [];
  for (let s = 0; s < 2; s++) {
    const upper = new THREE.Mesh(limbGeo(r0, r0 * 0.85, 10), mat), fore = new THREE.Mesh(limbGeo(r1, r1 * 0.85, 10), mat);
    root.add(upper); root.add(fore);
    // joint caps hide the seams between IK limb segments
    const sj = new THREE.Mesh(new THREE.SphereGeometry(r0 * 1.15, 10, 8), mat), ej = new THREE.Mesh(new THREE.SphereGeometry(r1 * 1.05, 10, 8), mat);
    root.add(sj); root.add(ej);
    let hand;
    if (handType === 'ape') hand = apeHand(handMat);
    else if (handType === 'fist') { hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), handMat); hand.scale.set(1, 0.8, 1.2); }
    else if (handType === 'claw') {
      hand = new THREE.Group();
      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), handMat); hand.add(palm);
      const clawM = lambert(0xd8d0b8, { tex: 'plaster', roughness: 0.35 });
      for (let k = 0; k < 4; k++) { const cl = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.16, 6), clawM); cl.position.set((k - 1.5) * 0.028, -0.02, 0.09); cl.rotation.x = Math.PI / 2 + 0.3; hand.add(cl); }
    } else if (handType === 'maul') {
      hand = new THREE.Group();
      const fist = new THREE.Mesh(new THREE.DodecahedronGeometry(0.13, 1), handMat); hand.add(fist);
      const clawM = lambert(0xd8cfb0, { tex: 'plaster', roughness: 0.35 });
      for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.14, 6), clawM); c.position.set((k - 1.5) * 0.05, -0.05, 0.12); c.rotation.x = Math.PI / 2 + 0.5; hand.add(c); }
    }
    else { hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), handMat); }
    root.add(hand);
    arms.push({ upper, fore, hand, sj, ej, elbow: new THREE.Vector3() });
  }
  return arms;
}
function makeLegs(body, mat, r, len, footMat) {
  const legs = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(s * 0.14, -0.3, 0); body.add(pivot);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.85, len, 10), mat); leg.position.y = -len / 2; pivot.add(leg);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(r * 1.2, 10, 8), footMat || mat); foot.position.set(0, -len, 0.05); foot.scale.set(1, 0.55, 1.6); pivot.add(foot);
    legs.push(pivot);
  }
  return legs;
}

function buildBrute() {
  const hide = lambert(0x8a4a34, { tex: 'hide' }), dark = lambert(0x3a1c12, { tex: 'hide', roughness: 0.7 }), bone = lambert(0xe0d6b8, { tex: 'plaster', roughness: 0.4 });
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), hide); torso.scale.set(1.35, 1.1, 1.0); body.add(torso);
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), dark); hump.position.set(0, 0.35, -0.2); body.add(hump);
  for (let i = 0; i < 6; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.35, 5), bone); sp.position.set((i % 2 ? 1 : -1) * 0.12, 0.5 - i * 0.12, -0.38 - i * 0.03); sp.rotation.x = -0.9; body.add(sp); }
  const head = new THREE.Group(); root.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), hide); skull.scale.set(1.1, 0.8, 1.1); head.add(skull);
  const jaw = new THREE.Group(); jaw.position.set(0, -0.08, 0.05); head.add(jaw);
  const jawM = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.34), dark); jawM.position.set(0, -0.06, 0.12); jaw.add(jawM);
  for (let i = 0; i < 8; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.12, 4), bone); t.position.set(-0.17 + i * 0.048, 0.04, 0.27); jaw.add(t); }
  for (let i = 0; i < 7; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.1, 4), bone); t.position.set(-0.15 + i * 0.05, -0.1, 0.22); t.rotation.x = Math.PI; head.add(t); }
  const eyes = [];
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), glow(0xff7a10)); e.position.set(s * 0.1, 0.04, 0.2); head.add(e); eyes.push(e); }
  const arms = makeArms(root, hide, dark, 0.15, 0.13, 'maul');
  const legs = makeLegs(body, hide, 0.14, 0.45);
  return { root, body, head, jaw, eyes, arms, legs, mats: [hide, dark], shoulder: new THREE.Vector3(0.55, -0.3, 0.05), l1: 0.5, l2: 0.55, bodyDrop: 0.6, scale: 1.15, height: 1.9 };
}

function buildCrawler() {
  const skin = lambert(0xa8b8a0, { tex: 'hide' }), dark = lambert(0x4a5444, { tex: 'hide', roughness: 0.4 }), bone = lambert(0xe8e2d0, { tex: 'plaster', roughness: 0.35 });
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  // segmented thorax, stretched backwards
  for (let i = 0; i < 4; i++) { const seg = new THREE.Mesh(new THREE.SphereGeometry(0.2 - i * 0.025, 10, 8), i % 2 ? dark : skin); seg.position.set(0, -0.05 * i, -0.22 * i); seg.scale.set(1.1, 0.75, 1.2); body.add(seg); }
  // ribs
  for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.012, 4, 12, Math.PI), bone); r.position.set(0, 0, -0.1 - i * 0.12); r.rotation.y = Math.PI / 2; r.rotation.z = Math.PI; body.add(r); }
  const head = new THREE.Group(); root.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), skin); skull.scale.set(0.9, 0.7, 1.5); head.add(skull);
  const eyes = [];
  for (let i = 0; i < 6; i++) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 4), glow(0x9dff3a)); e.position.set((i % 3 - 1) * 0.045, 0.04 + Math.floor(i / 3) * 0.03, 0.17); head.add(e); eyes.push(e); }
  const mand = [];
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.18, 5), bone); m.position.set(s * 0.06, -0.06, 0.2); m.rotation.set(Math.PI / 2, 0, s * 0.3); head.add(m); mand.push(m); }
  const arms = makeArms(root, skin, dark, 0.05, 0.04, 'claw');
  // two extra spindly rear legs (animated)
  const legs = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(s * 0.15, -0.1, -0.6); body.add(pivot);
    const thigh = new THREE.Mesh(limbGeo(0.04, 0.03), skin); thigh.scale.y = 0.5; thigh.rotation.z = s * 2.2; pivot.add(thigh);
    const shin = new THREE.Mesh(limbGeo(0.03, 0.015), dark); shin.position.set(s * 0.4, 0.2, 0); shin.scale.y = 0.65; shin.rotation.z = Math.PI - s * 0.3; pivot.add(shin);
    legs.push(pivot);
  }
  return { root, body, head, eyes, mand, arms, legs, mats: [skin, dark], shoulder: new THREE.Vector3(0.2, -0.12, -0.05), l1: 0.5, l2: 0.6, bodyDrop: 0.2, horizontal: true, height: 1.0 };
}

function buildShifter() {
  const flesh = lambert(0x5a3a62, { tex: 'hide', emissive: 0x12030e, roughness: 0.35 }), vein = glow(0xc02060), inner = lambert(0x7a1020, { tex: 'skin', roughness: 0.2 });
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), flesh); torso.scale.set(1, 1.5, 0.8); body.add(torso);
  for (let i = 0; i < 5; i++) { const v = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.008, 4, 16, 2), vein); v.position.y = -0.3 + i * 0.15; v.rotation.set(Math.PI / 2, 0, i); body.add(v); }
  const tendrils = [];
  for (let i = 0; i < 6; i++) {
    const t = new THREE.Group(); t.position.set(Math.cos(i) * 0.18, -0.35, Math.sin(i) * 0.15 - 0.05); body.add(t);
    let parent = t;
    for (let k = 0; k < 4; k++) { const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.03 - k * 0.006, 0.035 - k * 0.006, 0.18, 5), flesh); seg.position.y = k === 0 ? -0.09 : -0.18; const g = new THREE.Group(); g.add(seg); seg.position.y = -0.09; g.position.y = k === 0 ? 0 : -0.18; parent.add(g); parent = g; t.userData['s' + k] = g; }
    tendrils.push(t);
  }
  const head = new THREE.Group(); root.add(head);
  // faceless head in two halves that split open on reveal
  const halves = [];
  for (const s of [-1, 1]) {
    const hg = new THREE.Group(); head.add(hg);
    const half = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10, s > 0 ? 0 : Math.PI, Math.PI), flesh); half.scale.set(1, 1.25, 1.05); hg.add(half);
    halves.push(hg);
  }
  const maw = new THREE.Group(); head.add(maw);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const t = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.07, 4), lambert(0xf0e8d8)); t.position.set(Math.cos(a) * 0.08, Math.sin(a) * 0.1, 0.08); t.lookAt(0, 0, 0.08); t.rotateX(Math.PI / 2); maw.add(t); }
  const throat = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), inner); throat.position.z = 0.04; maw.add(throat);
  const eyes = [new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 4), glow(0xff2050))]; eyes[0].position.set(0, 0.0, 0.06); maw.add(eyes[0]);
  const arms = makeArms(root, flesh, flesh, 0.06, 0.05, 'claw');
  const legs = makeLegs(body, flesh, 0.07, 0.42);
  return { root, body, head, halves, maw, eyes, tendrils, arms, legs, mats: [flesh], shoulder: new THREE.Vector3(0.28, -0.28, 0), l1: 0.42, l2: 0.46, bodyDrop: 0.55, height: 1.6 };
}

// ---------------------------------------------------------------- Avatar (networked player body)
export class Avatar {
  constructor(scene, opts = {}) {
    this.scene = scene;
    this.group = new THREE.Group(); scene.add(this.group);
    this.form = null; this.look = opts.look || {};
    this.headPos = new THREE.Vector3(0, 1.2, 0); this.headQuat = new THREE.Quaternion();
    this.hands = [new THREE.Vector3(-0.3, 0.4, 0.3), new THREE.Vector3(0.3, 0.4, 0.3)];
    this.t = Math.random() * 10; this.walk = 0; this.speed = 0; this.voice = 0;
    this.attack = 0; this.transformT = 0; this.revealT = 0; this.showName = opts.showName !== false;
    this.heldKinds = [null, null]; this.heldMeshes = [null, null];
    this.setForm(opts.form || 'ape', this.look, opts.name || '');
  }
  setForm(form, look, name) {
    const key = form + JSON.stringify(look || {});
    if (key === this.formKey) { if (name != null && name !== this.name) this.setName(name); return; }
    this.formKey = key; this.form = form; this.look = look || {};
    if (this.rig) { this.group.remove(this.rig.root); this.rig.root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    this.rig = compactRig(form === 'brute' ? buildBrute() : form === 'crawler' ? buildCrawler() : form === 'shapeshifter' ? buildShifter() : buildApe(look));
    this.group.add(this.rig.root);
    if (this.rig.scale) this.rig.root.scale.setScalar(1); // scale handled by geometry sizes
    this.heldMeshes = [null, null]; this.heldKinds = [null, null];
    if (name != null) this.setName(name); else if (this.name) { const n = this.name; this.name = null; this.setName(n); }
  }
  setName(name, color) {
    this.name = name;
    if (this.tag) this.group.remove(this.tag);
    if (!this.showName || !name) { this.tag = null; return; }
    this.tag = nameTag(name, color); this.group.add(this.tag);
  }
  setHeld(i, mesh, kind) {
    if (this.heldKinds[i] === kind) return;
    if (this.heldMeshes[i]) this.rig.arms[i].hand.remove(this.heldMeshes[i]);
    this.heldKinds[i] = kind; this.heldMeshes[i] = mesh;
    if (mesh) { this.rig.arms[i].hand.add(mesh); mesh.position.set(0, 0, 0.05); }
  }
  setVisible(v) { this.group.visible = v; }
  pulseTransform() { this.transformT = 1; }
  dispose() { this.scene.remove(this.group); }
  // Elimination: a frozen copy of the body slumps over, sinks and dissolves
  // into dark ash. Returns a tween fn for game.addTween.
  corpse(game) {
    if (!this.rig) return null;
    const ghost = this.rig.root.clone(true);
    const mats = new Map();
    ghost.traverse(o => { if (o.material && !o.isSprite) { if (!mats.has(o.material)) { const m = o.material.clone(); m.transparent = true; m.depthWrite = true; mats.set(o.material, m); } o.material = mats.get(o.material); } });
    const holder = new THREE.Group(); holder.position.copy(this.group.position); holder.quaternion.copy(this.group.quaternion);
    holder.add(ghost); this.scene.add(holder);
    const side = Math.random() < 0.5 ? -1 : 1; let t = 0;
    return (dt) => {
      t += dt;
      const fall = Math.min(1, t / 0.7), e = 1 - Math.pow(1 - fall, 3);
      ghost.rotation.x = -e * 1.35; ghost.rotation.z = side * e * 0.3; ghost.position.y = -e * 0.25;
      if (t > 1.6) { const k = Math.min(1, (t - 1.6) / 1.4); ghost.position.y = -0.25 - k * 0.35; for (const m of mats.values()) { m.opacity = 1 - k; m.color?.lerp(new THREE.Color(0x100808), dt * 2); } if (Math.random() < 0.5) game.particles.emit(holder.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.8, 0.1, (Math.random() - 0.5) * 0.8)), { count: 2, color: 0x2a1a1a, speed: 0.6, life: 1.2, size: 0.04, gravity: 1.5 }); }
      if (t > 3.1) { this.scene.remove(holder); for (const m of mats.values()) m.dispose(); return false; }
    };
  }

  // pose: head (world), headQuat, hands (world)
  update(dt, pose) {
    this.t += dt;
    if (pose) {
      this.headPos.lerp(pose.head, Math.min(1, dt * 18));
      this.headQuat.slerp(pose.headQuat, Math.min(1, dt * 18));
      for (let i = 0; i < 2; i++) this.hands[i].lerp(pose.hands[i], Math.min(1, dt * 20));
      this.speed = pose.speed ?? this.speed; this.voice = pose.voice ?? this.voice;
    }
    const R = this.rig, t = this.t;
    const head = this.headPos;
    const yaw = new THREE.Euler().setFromQuaternion(this.headQuat, 'YXZ').y;
    const yawQ = _q.setFromAxisAngle(UP, yaw);
    R.head.position.copy(head);
    R.head.quaternion.copy(this.headQuat);
    // body hangs below the head, facing the head yaw
    const breathe = 1 + Math.sin(t * (this.form === 'brute' ? 1.6 : 2.2)) * 0.025;
    R.body.position.set(head.x, head.y - R.bodyDrop, head.z);
    if (R.horizontal) R.body.position.y = head.y - 0.12;
    R.body.quaternion.copy(yawQ);
    if (R.horizontal) R.body.position.add(new THREE.Vector3(0, 0, -0.18).applyQuaternion(yawQ));
    R.body.scale.set(1, breathe, 1);
    // arms (IK)
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const sh = new THREE.Vector3(R.shoulder.x * side, R.shoulder.y, R.shoulder.z).applyQuaternion(yawQ).add(head);
      if (R.horizontal) sh.y = head.y - 0.05;
      let hand = this.hands[i];
      if (this.attack > 0) { const a = Math.sin(Math.min(1, this.attack / 1.5) * Math.PI); hand = hand.clone().lerp(_c.set(side * 0.15, -0.1, 0.75).applyQuaternion(yawQ).add(head), a * 0.8); }
      const pole = new THREE.Vector3(side * 0.6, -0.4, -0.5).applyQuaternion(yawQ).add(sh);
      const arm = R.arms[i];
      solveElbow(sh, hand, R.l1, R.l2, pole, arm.elbow);
      // clamp hand to reach for visuals
      const reach = R.l1 + R.l2; const hv = _a.subVectors(hand, sh); const handVis = hv.length() > reach ? sh.clone().add(hv.setLength(reach)) : hand;
      placeLimb(arm.upper, sh, arm.elbow); placeLimb(arm.fore, arm.elbow, handVis);
      if (arm.sj) { arm.sj.position.copy(sh); arm.ej.position.copy(arm.elbow); }
      arm.hand.position.copy(handVis);
      arm.hand.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), _b.subVectors(handVis, arm.elbow).normalize());
    }
    // legs walk cycle
    this.walk += dt * Math.min(this.speed, 8) * 2.2;
    const sw = Math.min(1, this.speed / 2) * 0.7;
    R.legs?.forEach((l, k) => { l.rotation.x = Math.sin(this.walk + k * Math.PI) * sw; if (R.horizontal) l.rotation.z = Math.sin(this.walk * 2 + k) * 0.3; });
    // voice drives mouth / jaw
    this.attack = Math.max(0, this.attack - dt * 2);
    const open = Math.min(1, this.voice * 4 + this.attack);
    if (R.mouth) R.mouth.scale.y = 1 + open * 5;
    if (R.jaw) R.jaw.rotation.x = 0.1 + open * 0.7 + Math.sin(t * 1.6) * 0.05;
    if (R.mand) R.mand.forEach((m, k) => m.rotation.z = (k ? 1 : -1) * (0.3 + Math.abs(Math.sin(t * 17)) * 0.25 + open * 0.5));
    if (R.tendrils) R.tendrils.forEach((tn, k) => { for (let s = 0; s < 4; s++) { const g = tn.userData['s' + s]; if (g) { g.rotation.x = Math.sin(t * 3 + k + s) * 0.35; g.rotation.z = Math.cos(t * 2.3 + k * 2 + s) * 0.3; } } });
    if (R.halves) { const o = Math.max(this.revealT, open * 0.6); R.halves[0].rotation.y = -o * 0.9; R.halves[1].rotation.y = o * 0.9; R.maw.scale.setScalar(0.3 + o * 0.9); }
    this.revealT = Math.max(0, this.revealT - dt * 0.8);
    if (R.eyes && this.form !== 'ape') R.eyes.forEach((e, k) => e.scale.setScalar(1 + Math.sin(t * 9 + k) * 0.15));
    if (R.special === 'furPrism') R.furM.color.setHSL((t * 0.1) % 1, 0.8, 0.5);
    // transform pulse (smoke handled by caller)
    if (this.transformT > 0) {
      this.transformT = Math.max(0, this.transformT - dt * 1.2);
      const s = 1 + Math.sin(this.transformT * Math.PI * 6) * 0.15 * this.transformT;
      R.root.scale.setScalar(s);
    } else R.root.scale.setScalar(1);
    if (this.tag) { this.tag.position.set(head.x, head.y + (this.form === 'brute' ? 0.6 : 0.38), head.z); }
  }
}

// ---------------------------------------------------------------- AI creatures
export function buildGaunt() {
  // Tall emaciated miner-thing: a broken headlamp fused into its skull, ribs, arms to its knees.
  const skin = lambert(0x9a8c80, { tex: 'skin', roughness: 0.45 }), dark = lambert(0x2a221c, { tex: 'rubber' }), bone = lambert(0xd0c4a4, { tex: 'plaster', roughness: 0.5 });
  const root = new THREE.Group();
  const pelvis = new THREE.Group(); root.add(pelvis); pelvis.position.y = 1.25;
  const spine = new THREE.Group(); pelvis.add(spine);
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.12, 0.8, 8), skin); chest.position.y = 0.45; spine.add(chest);
  for (let i = 0; i < 5; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.2 - i * 0.012, 0.012, 4, 10, Math.PI * 1.2), bone); r.position.set(0, 0.7 - i * 0.1, 0.02); r.rotation.set(Math.PI / 2, 0, -Math.PI * 0.1); spine.add(r); }
  const neck = new THREE.Group(); neck.position.y = 0.9; spine.add(neck);
  const neckM = new THREE.Mesh(limbGeo(0.05, 0.04), skin); neckM.scale.y = 0.3; neck.add(neckM);
  const head = new THREE.Group(); head.position.y = 0.35; neck.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), skin); skull.scale.set(0.9, 1.4, 1.0); head.add(skull);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.08, 10), dark); lamp.rotation.x = Math.PI / 2; lamp.position.set(0, 0.06, 0.14); head.add(lamp);
  const eye = new THREE.Mesh(new THREE.CircleGeometry(0.045, 10), glow(0xff2a10)); eye.position.set(0, 0.06, 0.185); head.add(eye);
  const maw = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.02), lambert(0x0a0505)); maw.position.set(0, -0.1, 0.15); head.add(maw);
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.24, 0.8, 0); spine.add(sh);
    const up = new THREE.Mesh(limbGeo(0.045, 0.035), skin); up.scale.y = 0.65; up.rotation.z = Math.PI; sh.add(up);
    const el = new THREE.Group(); el.position.y = -0.65; sh.add(el);
    const fo = new THREE.Mesh(limbGeo(0.035, 0.03), skin); fo.scale.y = 0.75; fo.rotation.z = Math.PI; el.add(fo);
    const hand = new THREE.Group(); hand.position.y = -0.75; el.add(hand);
    for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.22, 4), bone); f.position.set((k - 1.5) * 0.025, -0.1, 0); f.rotation.x = Math.PI; hand.add(f); }
    arms.push({ sh, el });
  }
  const legs = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * 0.12, 0, 0); pelvis.add(hip);
    const th = new THREE.Mesh(limbGeo(0.05, 0.04), skin); th.scale.y = 0.65; th.rotation.z = Math.PI; hip.add(th);
    const kn = new THREE.Group(); kn.position.y = -0.65; hip.add(kn);
    const sn = new THREE.Mesh(limbGeo(0.04, 0.03), dark); sn.scale.y = 0.62; sn.rotation.z = Math.PI; kn.add(sn);
    legs.push({ hip, kn });
  }
  return { root, pelvis, spine, neck, head, eye, arms, legs };
}

export function buildStill() {
  // A cracked plaster figure from the old safety-training displays.
  const plaster = lambert(0xf0ebe0, { tex: 'plaster' }), crack = lambert(0x2a2622), paint = lambert(0x050505, { roughness: 0.15 });
  const root = new THREE.Group();
  const parts = {};
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.65, 10), plaster); torso.position.y = 1.15; root.add(torso);
  const hips = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), plaster); hips.position.y = 0.82; hips.scale.y = 0.6; root.add(hips);
  const head = new THREE.Group(); head.position.y = 1.62; root.add(head);
  const sk = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), plaster); sk.scale.set(0.85, 1.15, 0.95); head.add(sk);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.CircleGeometry(0.025, 8), paint); e.position.set(s * 0.045, 0.02, 0.125); head.add(e); }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.006, 4, 10, Math.PI), paint); smile.position.set(0, -0.05, 0.12); smile.rotation.z = Math.PI; head.add(smile);
  // cracks
  for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.12 + Math.random() * 0.15, 0.006), crack); c.position.set((Math.random() - 0.5) * 0.3, 1 + Math.random() * 0.6, 0.17); c.rotation.z = (Math.random() - 0.5); root.add(c); }
  const joint = (x, y, len, r) => {
    const g = new THREE.Group(); g.position.set(x, y, 0); root.add(g);
    const m = new THREE.Mesh(limbGeo(r, r * 0.8), plaster); m.scale.y = len; m.rotation.z = Math.PI; g.add(m);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(r * 1.1, 8, 6), plaster); g.add(ball);
    return g;
  };
  parts.armL = joint(-0.26, 1.4, 0.62, 0.045); parts.armR = joint(0.26, 1.4, 0.62, 0.045);
  parts.legL = joint(-0.1, 0.82, 0.8, 0.06); parts.legR = joint(0.1, 0.82, 0.8, 0.06);
  parts.head = head; parts.torso = torso;
  return { root, parts };
}

export function buildDrowner() {
  // Long lamprey-eel with a ring-toothed maw and bioluminescent spots.
  const skin = lambert(0x4a6a60, { tex: 'eel', emissive: 0x020606 }), belly = lambert(0x6a7a68, { tex: 'eel', roughness: 0.2 }), lum = glow(0x3affd0);
  const root = new THREE.Group();
  const segs = [];
  const N = 14;
  for (let i = 0; i < N; i++) {
    const r = 0.42 * (1 - i / N * 0.75);
    const g = new THREE.Group(); root.add(g);
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), i % 3 === 0 ? belly : skin); m.scale.set(1, 0.85, 1.4); g.add(m);
    if (i % 2 === 0) for (const s of [-1, 1]) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.035, 5, 4), lum); d.position.set(s * r * 0.9, r * 0.3, 0); g.add(d); }
    if (i > 2 && i % 2) { const fin = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.4 * (1 - i / N), 4), skin); fin.position.y = r * 0.9; g.add(fin); }
    segs.push(g);
  }
  const head = segs[0];
  const maw = new THREE.Group(); maw.position.z = 0.5; head.add(maw);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.07, 6, 18), belly); maw.add(lip);
  const teeth = [];
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2 + ring * 0.2; const t = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.12, 4), lambert(0xe8e0c0));
    t.position.set(Math.cos(a) * (0.26 - ring * 0.08), Math.sin(a) * (0.26 - ring * 0.08), -ring * 0.08); t.rotation.z = a + Math.PI / 2; t.rotation.x = -0.6; maw.add(t); teeth.push(t);
  }
  const throat = new THREE.Mesh(new THREE.CircleGeometry(0.2, 12), glow(0x300808)); throat.position.z = -0.15; maw.add(throat);
  return { root, segs, maw };
}

// ---------------------------------------------------------------- draw-call compaction
// Procedural characters are built from many primitives. Leaf meshes that nothing
// animates individually (claws, teeth, spines, ears...) are merged per parent +
// material look, cutting draw calls several-fold on Quest. Anything referenced by
// the rig object (eyes, jaw, mandibles, tendrils, legs...) is kept as-is.
const matKey = (m) => [m.type, m.color?.getHex(), m.emissive?.getHex(), m.map?.uuid, m.transparent, m.opacity, m.side].join('|');
export function compactRig(rig, extraKeep = []) {
  const keep = new Set(), prefer = new Set();
  const visit = (v, depth) => {
    if (!v || depth > 2) return;
    if (v.isObject3D) { keep.add(v); for (const k in v.userData) if (v.userData[k]?.isObject3D) keep.add(v.userData[k]); return; }
    if (v.isMaterial) { prefer.add(v); return; }
    if (Array.isArray(v)) { v.forEach(x => visit(x, depth + 1)); return; }
    if (typeof v === 'object' && !v.isVector3) for (const k in v) visit(v[k], depth + 1);
  };
  for (const k in rig) if (k !== 'root') visit(rig[k], 0);
  extraKeep.forEach(o => keep.add(o));
  const root = rig.root || rig;
  const parents = [];
  root.traverse(o => { if (o.children.length) parents.push(o); });
  for (const p of parents) {
    const groups = new Map();
    for (const c of p.children) {
      if (!c.isMesh || c.children.length || keep.has(c) || Array.isArray(c.material) || !c.visible) continue;
      const k = matKey(c.material);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(c);
    }
    for (const list of groups.values()) {
      if (list.length < 2) continue;
      const geos = list.map(m => {
        m.updateMatrix();
        let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
        for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a);
        if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
        g.applyMatrix4(m.matrix); return g;
      });
      const merged = mergeGeometries(geos); geos.forEach(g => g.dispose());
      if (!merged) continue;
      const mat = list.map(m => m.material).find(m => prefer.has(m)) || list[0].material;
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = list[0].castShadow;
      for (const m of list) { p.remove(m); m.geometry.dispose(); }
      p.add(mesh);
    }
  }
  return rig;
}
