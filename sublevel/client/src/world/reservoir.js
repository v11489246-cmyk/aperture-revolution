// THE RESERVOIR: flooded hall for Don't Splash. The course (platforms,
// sweeper pipes, bulkheads) is rebuilt each round from a shared seed.
import * as THREE from 'three';
import { surfaceMaterial } from '../engine/pbr.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { World } from './world.js';
import { dressReservoir } from './dressing.js';
import { makeWater } from './components.js';
import { RESERVOIR as R, generateSplashCourse, platformState, sweeperAngle } from '../../../shared/splashLayout.js';
import { getTexture } from '../engine/textures.js';
import { lambert } from '../player/avatar.js';

export function buildReservoir(game) {
  const W = new World(game, 'reservoir');
  const B = W.builder;
  W.fog = { color: 0x02080a, near: 3, far: 55 };
  B.ambient.setRGB(0.06, 0.07, 0.075);
  B.room({ id: 'res', name: 'THE RESERVOIR', x0: R.x0, x1: R.x1, z0: R.z0, z1: R.z1, y: R.floorY, h: 15, wall: 'concrete:21', floor: 'rock:21', ceil: 'concrete:22', lightColor: 0xa0d8e0, lightSpacing: 10, lightIntensity: 1.6, brokenChance: 1, lightRadius: 22 });
  // docks
  B.box([R.x0, R.floorY, R.startZ[0]], [R.x1, 0.6, R.startZ[1]], 'floor:21', { surface: 'concrete' });
  B.box([R.x0, R.floorY, R.goalZ[0]], [R.x1, 0.6, R.goalZ[1]], 'floor:22', { surface: 'concrete' });
  B.box([R.x0, 0.6, R.goalZ[0]], [R.x1, 0.62, R.goalZ[0] + 0.5], 'hazard', { collide: false });
  B.box([R.x0, 0.6, R.startZ[1] - 0.5], [R.x1, 0.62, R.startZ[1]], 'hazard', { collide: false });
  B.sign(['START'], [0, 4, R.startZ[0] + 0.35], '+z', 3, 1, { bg: '#d9a614' });
  B.sign(['GOAL'], [0, 4, R.goalZ[1] - 0.35], '-z', 3, 1, { bg: '#5fd36b' });
  B.sign(["DON'T", 'SPLASH'], [R.x0 + 0.35, 6, 0], '+x', 4, 2, { stripes: true });
  for (const z of [-20, 0, 20]) B.pipe([R.x0 + 0.5, 9, z], [R.x1 - 0.5, 9, z], 0.25, 'metal:4', false);
  W.physics.addWater(R.x0, R.x1, R.startZ[1], R.goalZ[0], R.waterY);
  const water = makeWater(R.x0, R.x1, R.startZ[1], R.goalZ[0], R.waterY, 0x0a2a30, B.lights); W.group.add(water); W.waters.push(water); W.water = water;
  B.emitters.push({ pos: new THREE.Vector3(0, 0.3, 0), sound: 'water_lap', vol: 0.6 }, { pos: new THREE.Vector3(-14, 3, 0), sound: 'hum', vol: 0.2 });
  W.spawn.set(0, 0.6, -32); W.spawnYaw = Math.PI; // facing +z
  dressReservoir(W, R);
  W.finalize();

  // ---------------- dynamic course
  const platMat = surfaceMaterial('metal', { seed: 31, color: 0xa0a8a8, emissive: 0x161a1c, vertexColors: true  });
  const WHITE = new THREE.Color(1, 1, 1), WARN = new THREE.Color(2.2, 0.55, 0.45);
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
  const part = (geo, y, col) => { geo.translate(0, y, 0); const n = geo.attributes.position.count, cl = new Float32Array(n * 3); const cc = new THREE.Color(col); for (let i = 0; i < n; i++) cc.toArray(cl, i * 3); geo.setAttribute('color', new THREE.BufferAttribute(cl, 3)); return geo; };
  const platGeo = mergeGeometries([
    part(new THREE.BoxGeometry(1, 0.35, 1), -0.175, 0xffffff),
    part(new THREE.BoxGeometry(1.05, 0.1, 1.05), -0.03, 0xffc020),
    part(new THREE.CylinderGeometry(0.35, 0.4, 1.4, 8), -1, 0x8a3a20),
  ]);
  const pipeMat = surfaceMaterial('metal', { seed: 32, color: 0xc05030  });
  const wallMat = surfaceMaterial('concrete', { seed: 33, color: 0x8a8a80  });
  W.course = null; W.courseGroup = new THREE.Group(); W.group.add(W.courseGroup);
  W.touched = {}; W.roundStart = 0;
  W.buildCourse = (seed, round, roundStart) => {
    W.clearCourse();
    const c = generateSplashCourse(seed, round);
    W.course = c; W.roundStart = roundStart; W.touched = {};
    // all platforms share one InstancedMesh (unit deck + hazard rim + float, scaled per platform): 1 draw call
    const inst = new THREE.InstancedMesh(platGeo, platMat, c.platforms.length);
    inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage); inst.frustumCulled = false;
    for (let i = 0; i < c.platforms.length; i++) inst.setColorAt(i, WHITE);
    W.courseGroup.add(inst); c.inst = inst;
    c.plats = c.platforms.map(p => {
      const m = { position: new THREE.Vector3(), visible: true };
      const col = W.physics.addDynamic(new THREE.Vector3(), new THREE.Vector3(), { tag: 'platform', surface: 'metal', data: p });
      return { p, m, col, last: new THREE.Vector3() };
    });
    c.sweeps = c.sweepers.map(s => {
      const g = new THREE.Group(); g.position.set(s.x, s.y, s.z);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 4, 8), lambert(0x3a3a3a)); post.position.y = -2; g.add(post);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, s.len, 8), pipeMat); arm.rotation.z = Math.PI / 2; g.add(arm);
      W.courseGroup.add(g);
      const pc = W.physics.addDynamic(new THREE.Vector3(s.x - 0.3, -4, s.z - 0.3), new THREE.Vector3(s.x + 0.3, s.y + 0.2, s.z + 0.3), { tag: 'solid', surface: 'metal' });
      return { s, g, arm, pc };
    });
    c.wallCols = []; const wallGeos = [];
    for (const w of c.walls) for (const [a, b] of w.segs) {
      if (b - a < 0.05) continue;
      wallGeos.push(new THREE.BoxGeometry(b - a, w.h + 3.5, 0.6).translate((a + b) / 2, R.floorY + (w.h + 3.5) / 2, w.z));
      c.wallCols.push(W.physics.addDynamic(new THREE.Vector3(a, R.floorY, w.z - 0.3), new THREE.Vector3(b, R.floorY + w.h + 3.5, w.z + 0.3), { tag: 'solid', surface: 'concrete' }));
    }
    if (wallGeos.length) W.courseGroup.add(new THREE.Mesh(mergeGeometries(wallGeos), wallMat));
    W.updateCourse(0);
  };
  W.clearCourse = () => {
    if (!W.course) return;
    for (const pl of W.course.plats) W.physics.removeDynamic(pl.col);
    for (const s of W.course.sweeps) W.physics.removeDynamic(s.pc);
    for (const c of W.course.wallCols) W.physics.removeDynamic(c);
    W.courseGroup.traverse(o => { if (o.geometry !== platGeo) o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); W.courseGroup.clear(); W.course = null;
  };
  W.updateCourse = (dt) => {
    const c = W.course; if (!c) return;
    const rt = (game.net.now() - W.roundStart) / 1000;
    for (let i = 0; i < c.plats.length; i++) {
      const pl = c.plats[i];
      const st = platformState(pl.p, c.params, Math.max(0, rt), W.touched[pl.p.id]);
      pl.m.position.set(st.x, st.top, st.z);
      pl.m.visible = !st.sunk;
      _m4.compose(pl.m.position, _q, _s.set(st.sunk ? 0 : pl.p.w, st.sunk ? 0 : 1, st.sunk ? 0 : pl.p.d)); c.inst.setMatrixAt(i, _m4);
      const hw = pl.p.w / 2, hd = pl.p.d / 2;
      const prev = pl.col.min.clone();
      pl.col.set(new THREE.Vector3(st.x - hw, st.top - 0.35, st.z - hd), new THREE.Vector3(st.x + hw, st.top, st.z + hd));
      if (dt > 0) pl.col.vel.subVectors(pl.col.min, prev).divideScalar(dt);
      pl.col.enabled = !st.sunk;
      // touched platforms show red warning
      const touched = W.touched[pl.p.id] != null;
      if (touched !== pl.warn) { pl.warn = touched; c.inst.setColorAt(i, touched ? WARN : WHITE); c.inst.instanceColor.needsUpdate = true; }
    }
    c.inst.instanceMatrix.needsUpdate = true;
    for (const s of c.sweeps) {
      const a = sweeperAngle(s.s, Math.max(0, rt));
      s.g.rotation.y = a;
    }
  };
  // returns sweeper hit impulse for a point (pipes knock you away)
  W.sweeperHit = (p) => {
    const c = W.course; if (!c) return null;
    const rt = (game.net.now() - W.roundStart) / 1000;
    for (const s of c.sweeps) {
      if (Math.abs(p.y - s.s.y) > 0.55) continue;
      const a = sweeperAngle(s.s, Math.max(0, rt));
      const dir = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));
      const rel = new THREE.Vector3(p.x - s.s.x, 0, p.z - s.s.z);
      const along = rel.dot(dir);
      if (Math.abs(along) > s.s.len / 2) continue;
      const perp = rel.clone().addScaledVector(dir, -along);
      if (perp.length() < 0.45) {
        const push = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(Math.sign(s.s.speed) * Math.sign(along || 1) * 7);
        push.y = 3; return push;
      }
    }
    return null;
  };
  W.updaters.push((dt) => W.updateCourse(dt));
  W.platformAt = (col) => col?.tag === 'platform' ? col.data : null;
  return W;
}
