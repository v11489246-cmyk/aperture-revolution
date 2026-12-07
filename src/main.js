import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import './style.css';

await RAPIER.init();

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9aa6ad);
scene.fog = new THREE.Fog(0x9aa6ad, 18, 55);

const camera = new THREE.PerspectiveCamera(76, innerWidth / innerHeight, 0.05, 120);
camera.position.set(0, 1.7, 7);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.35));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xdceeff, 0x343b42, 1.65));
const key = new THREE.DirectionalLight(0xfff0d8, 2.1);
key.position.set(-5, 11, 7);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
scene.add(key);

const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
const mats = {
  panel: new THREE.MeshStandardMaterial({ color: 0xd9dedf, roughness: .78 }),
  floor: new THREE.MeshStandardMaterial({ color: 0x737d83, roughness: .92 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x252d33, roughness: .8 }),
  orange: new THREE.MeshStandardMaterial({ color: 0xf28b35, emissive: 0x6b2600, emissiveIntensity: 1.2 }),
  blue: new THREE.MeshStandardMaterial({ color: 0x29a9ff, emissive: 0x003e80, emissiveIntensity: 1.2 }),
  cube: new THREE.MeshStandardMaterial({ color: 0xb8a98b, roughness: .65 })
};

function box(name, size, pos, mat, fixed=true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), mat);
  mesh.name = name;
  mesh.position.set(...pos);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  const body = world.createRigidBody(fixed
    ? RAPIER.RigidBodyDesc.fixed().setTranslation(...pos)
    : RAPIER.RigidBodyDesc.dynamic().setTranslation(...pos).setCanSleep(false));
  world.createCollider(RAPIER.ColliderDesc.cuboid(size[0]/2, size[1]/2, size[2]/2).setFriction(.85), body);
  return { mesh, body, size };
}

// Compact modular test chamber.
box('floor', [18, .5, 22], [0, -.25, 0], mats.floor);
box('ceiling', [18, .5, 22], [0, 7.5, 0], mats.panel);
box('left wall', [.5, 7.5, 22], [-9, 3.5, 0], mats.panel);
box('right wall', [.5, 7.5, 22], [9, 3.5, 0], mats.panel);
box('back wall', [18, 7.5, .5], [0, 3.5, -11], mats.panel);
box('front wall', [18, 7.5, .5], [0, 3.5, 11], mats.panel);

// Wall ribs and industrial trim.
for (let z=-9; z<=9; z+=3) {
  box('wall rib', [.12, 7, .16], [-8.72, 3.5, z], mats.dark);
  box('wall rib', [.12, 7, .16], [8.72, 3.5, z], mats.dark);
}
for (let x=-7; x<=7; x+=2) box('ceiling strip', [1.2,.08,.12], [x,7.22,-1], mats.dark);

const portalData = [
  { color: 0x29a9ff, mat: mats.blue, pos: new THREE.Vector3(-8.72, 2.35, -2), normal: new THREE.Vector3(1,0,0), placed: false, mesh: null },
  { color: 0xf28b35, mat: mats.orange, pos: new THREE.Vector3(8.72, 2.35, 2), normal: new THREE.Vector3(-1,0,0), placed: false, mesh: null }
];
const portalGeo = new THREE.TorusGeometry(0.83, 0.075, 10, 48);
function showPortal(p) {
  if (p.mesh) scene.remove(p.mesh);
  const mesh = new THREE.Mesh(portalGeo, p.mat);
  mesh.scale.set(1, 1.55, 1);
  mesh.position.copy(p.pos);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1), p.normal);
  mesh.castShadow = false;
  scene.add(mesh);
  p.mesh = mesh;
  p.placed = true;
}
portalData.forEach(showPortal);

// Dynamic weighted cube.
const cube = box('weighted cube', [1,1,1], [0, .65, -1], mats.cube, false);
const cubeEdges = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(1.01,1.01,1.01)),
  new THREE.LineBasicMaterial({ color: 0x4a4032 })
);
scene.add(cubeEdges);

// Pressure plate and exit door.
const plate = new THREE.Mesh(new THREE.BoxGeometry(2, .12, 2), new THREE.MeshStandardMaterial({ color: 0x353c40, metalness:.55, roughness:.5 }));
plate.position.set(0,.06,-7.5); scene.add(plate);
const plateTop = new THREE.Mesh(new THREE.BoxGeometry(1.65,.035,1.65), new THREE.MeshStandardMaterial({ color:0xb7c5c9, metalness:.35 }));
plateTop.position.set(0,.13,-7.5); scene.add(plateTop);
const door = new THREE.Mesh(new THREE.BoxGeometry(3.2,4.8,.35), mats.dark);
door.position.set(0,2.4,-10.55); scene.add(door);
const doorLight = new THREE.PointLight(0xe34d32, 1.4, 5);
doorLight.position.set(0,4.7,-9.7); scene.add(doorLight);

// Player collision body: capsule standing on floor.
const playerBody = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
  .setTranslation(0,1.05,7).lockRotations().setLinearDamping(.15).setCanSleep(false));
world.createCollider(RAPIER.ColliderDesc.capsule(.48,.28).setFriction(0).setRestitution(0), playerBody);
const raycaster = new THREE.Raycaster();
const keys = new Set();
let yaw = Math.PI, pitch = 0, locked = false, selected = 0, grounded = false;
const velocity = new THREE.Vector3();
const up = new THREE.Vector3(0,1,0);
const forward = new THREE.Vector3(), right = new THREE.Vector3();
const playerRadius = .34;
const status = document.getElementById('status');
const overlay = document.getElementById('overlay');

document.getElementById('start').addEventListener('click', () => {
  renderer.domElement.requestPointerLock();
  overlay.style.display = 'none';
});
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === renderer.domElement; });
document.addEventListener('mousemove', e => {
  if (!locked) return;
  yaw -= e.movementX * .0022;
  pitch -= e.movementY * .0022;
  pitch = THREE.MathUtils.clamp(pitch, -1.45, 1.45);
});
document.addEventListener('keydown', e => {
  keys.add(e.code);
  if (e.code === 'Digit1') { selected = 0; status.textContent = 'BLUE PORTAL SELECTED'; status.style.color = '#72c9ff'; }
  if (e.code === 'Digit2') { selected = 1; status.textContent = 'ORANGE PORTAL SELECTED'; status.style.color = '#ffad60'; }
  if (e.code === 'Space') e.preventDefault();
});
document.addEventListener('keyup', e => keys.delete(e.code));

function portalBasis(p) {
  const rightVec = new THREE.Vector3().crossVectors(up, p.normal).normalize();
  const upVec = up.clone();
  return { right: rightVec, up: upVec, normal: p.normal.clone() };
}
function placePortal() {
  camera.updateMatrixWorld();
  raycaster.setFromCamera(new THREE.Vector2(0,0), camera);
  const hits = raycaster.intersectObjects(scene.children, false).filter(h => h.object.name.includes('wall'));
  // Portal surfaces are only valid on the two designated side walls in this prototype.
  const hit = hits[0];
  if (!hit) return;
  const p = portalData[selected];
  if (Math.abs(hit.face.normal.x) < .8) return;
  p.pos.copy(hit.point).addScaledVector(hit.face.normal, .08);
  p.pos.y = THREE.MathUtils.clamp(p.pos.y, 1.25, 5.9);
  p.normal.copy(hit.face.normal);
  showPortal(p);
}
document.addEventListener('mousedown', e => { if (locked && e.button === 0) placePortal(); });

function updatePlayer(dt) {
  const t = playerBody.translation();
  camera.position.set(t.x, t.y + .57, t.z);
  camera.rotation.order = 'YXZ';
  camera.rotation.set(pitch, yaw, 0);
  forward.set(-Math.sin(yaw),0,-Math.cos(yaw)).normalize();
  right.crossVectors(forward,up).normalize();
  const wish = new THREE.Vector3();
  if (keys.has('KeyW')) wish.add(forward);
  if (keys.has('KeyS')) wish.sub(forward);
  if (keys.has('KeyD')) wish.add(right);
  if (keys.has('KeyA')) wish.sub(right);
  if (wish.lengthSq()) wish.normalize().multiplyScalar(7.0);
  const v = playerBody.linvel();
  const onGround = t.y < 1.15;
  const targetX = wish.x, targetZ = wish.z;
  playerBody.setLinvel({
    x: THREE.MathUtils.lerp(v.x, targetX, Math.min(1,dt*12)),
    y: v.y,
    z: THREE.MathUtils.lerp(v.z, targetZ, Math.min(1,dt*12))
  }, true);
  if (keys.has('Space') && onGround && !grounded) {
    playerBody.setLinvel({x:v.x,y:5.2,z:v.z},true);
    grounded = true;
  }
  if (!keys.has('Space')) grounded = false;
  // Simple paired portal traversal with velocity and camera direction transformed.
  for (let i=0;i<2;i++) {
    const a = portalData[i], b = portalData[1-i];
    if (!a.placed || !b.placed) continue;
    const pos = new THREE.Vector3(t.x,t.y,t.z);
    const prev = pos.clone().sub(new THREE.Vector3(v.x,v.y,v.z).multiplyScalar(dt));
    const da = pos.clone().sub(a.pos).dot(a.normal);
    const dp = prev.clone().sub(a.pos).dot(a.normal);
    const rel = pos.clone().sub(a.pos);
    const basis = portalBasis(a);
    const within = Math.abs(rel.dot(basis.right)) < .72 && Math.abs((t.y + .0)-a.pos.y) < 1.1;
    if (dp > playerRadius && da <= playerRadius && within && v.x*a.normal.x+v.z*a.normal.z < 0) {
      const exitBasis = portalBasis(b);
      const localX = rel.dot(basis.right), localY = rel.y;
      const exit = b.pos.clone().addScaledVector(exitBasis.right, -localX).addScaledVector(up, localY).addScaledVector(b.normal, .8);
      const newVel = new THREE.Vector3(v.x,v.y,v.z);
      newVel.reflect(a.normal).applyAxisAngle(up, Math.PI);
      playerBody.setTranslation({x:exit.x,y:exit.y,z:exit.z},true);
      playerBody.setLinvel({x:newVel.x,y:newVel.y,z:newVel.z},true);
      yaw += Math.PI;
      break;
    }
  }
}

let last = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now-last)/1000, .033); last = now;
  updatePlayer(dt);
  world.timestep = dt;
  world.step();
  const cp = cube.body.translation();
  cube.mesh.position.set(cp.x,cp.y,cp.z);
  cube.mesh.quaternion.set(cube.body.rotation().x,cube.body.rotation().y,cube.body.rotation().z,cube.body.rotation().w);
  cubeEdges.position.copy(cube.mesh.position);
  cubeEdges.quaternion.copy(cube.mesh.quaternion);
  const platePressed = Math.abs(cp.x) < 1.1 && Math.abs(cp.z+7.5) < 1.1 && cp.y < .75;
  plateTop.position.y = platePressed ? .08 : .13;
  door.position.y = THREE.MathUtils.lerp(door.position.y, platePressed ? 7 : 2.4, Math.min(1,dt*2.5));
  doorLight.color.setHex(platePressed ? 0x43d17b : 0xe34d32);
  renderer.render(scene,camera);
}
requestAnimationFrame(animate);

addEventListener('resize', () => {
  camera.aspect = innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
});
