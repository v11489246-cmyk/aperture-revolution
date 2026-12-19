// Scene + physics container for one loaded chamber. Static level geometry is batched
// into one merged mesh per material to keep draw calls low (3 scene passes per frame with portals).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { quality } from './settings.js';
import { wallNormals } from './textures.js';

export const SURF = {
  white:  { portalable: true,  mat: 'white' },
  wfloor: { portalable: true,  mat: 'wfloor' },
  metal:  { portalable: false, mat: 'metal' },
  floor:  { portalable: false, mat: 'floor' },
  hazard: { portalable: false, mat: 'hazard' },
  glass:  { portalable: false, mat: 'glass' },
  dark:   { portalable: false, mat: 'dark' },
  light:  { portalable: false, mat: 'lightPanel' },
  trim:   { portalable: false, mat: 'trim' },
};
// glowing route colours for the tube network's lines (bands, station signs, tube collars)
export const LINE_COLORS = { red: 0xff5a46, blue: 0x4aa8ff, green: 0x4ee07a, amber: 0xffb23a, violet: 0xc07cff };
for (const k of Object.keys(LINE_COLORS)) SURF['line_' + k] = { portalable: false, mat: 'line_' + k };

export class GameWorld {
  constructor(RAPIER, textures, materials) {
    this.R = RAPIER;
    this.tex = textures;
    this.mats = materials;
    this.scene = new THREE.Scene();
    this.physics = new RAPIER.World({ x: 0, y: -15, z: 0 });
    this.physics.timestep = 1 / 60;
    this.meta = new Map();          // collider handle -> { kind, portalable, owner }
    this.batches = {};              // material key -> geometries
    this.entities = [];             // objects with update(dt, game)
    this.signals = new Map();       // name -> boolean
    this.fixedBody = this.physics.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  }

  setMeta(collider, meta) { this.meta.set(collider.handle, meta); return collider; }
  getMeta(colliderOrHandle) {
    const h = typeof colliderOrHandle === 'number' ? colliderOrHandle : colliderOrHandle?.handle;
    return this.meta.get(h);
  }

  // Axis-aligned static box from min/max corners, with world-space UVs.
  box(min, max, type = 'metal', opts = {}) {
    const sx = max[0] - min[0], sy = max[1] - min[1], sz = max[2] - min[2];
    const cx = (min[0] + max[0]) / 2, cy = (min[1] + max[1]) / 2, cz = (min[2] + max[2]) / 2;
    const surf = SURF[type];
    // remembered for the detail pass (src/detail.js): solid boxes get trim, ribs, pipes and fixtures
    if (!opts.noCollide && !opts.invisible && !opts.noDetail) (this.solids ||= []).push({ min: [...min], max: [...max], type });
    else if (!opts.invisible) (this.keepClear ||= []).push([cx, cy, cz]);
    if (!opts.noCollide) {
      const col = this.physics.createCollider(
        this.R.ColliderDesc.cuboid(sx / 2, sy / 2, sz / 2).setTranslation(cx, cy, cz).setFriction(0.8), this.fixedBody);
      this.setMeta(col, { kind: 'static', portalable: surf.portalable, type });
    }
    if (!opts.invisible) {
      const g = new THREE.BoxGeometry(sx, sy, sz);
      g.translate(cx, cy, cz);
      worldUV(g, opts.uvScale ?? 0.5);
      // batched per material and per 24 m slice along z, so long levels can skip slices out of sight
      (this.batches[surf.mat + '|' + Math.floor(cz / 24)] ||= []).push(g);
    }
  }

  // Convenience: a hollow room with walls of the given types. Interior is min..max.
  room(min, max, t = {}) {
    const T = 0.5;
    const [x0, y0, z0] = min, [x1, y1, z1] = max;
    if (t.floor !== null) this.box([x0 - T, y0 - T, z0 - T], [x1 + T, y0, z1 + T], t.floor ?? 'floor');
    if (t.ceiling !== null) this.box([x0 - T, y1, z0 - T], [x1 + T, y1 + T, z1 + T], t.ceiling ?? 'metal');
    if (t.west !== null) this.box([x0 - T, y0, z0], [x0, y1, z1], t.west ?? 'metal');
    if (t.east !== null) this.box([x1, y0, z0], [x1 + T, y1, z1], t.east ?? 'metal');
    if (t.north !== null) this.box([x0 - T, y0, z0 - T], [x1 + T, y1, z0], t.north ?? 'metal');
    if (t.south !== null) this.box([x0 - T, y0, z1], [x1 + T, y1, z1 + T], t.south ?? 'metal');
  }

  finalize() {
    for (const [k, geos] of Object.entries(this.batches)) {
      const key = k.split('|')[0];
      const merged = mergeGeometries(geos, false);
      geos.forEach(g => g.dispose());
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, this.mats[key]);
      mesh.matrixAutoUpdate = false;
      mesh.receiveShadow = true;
      mesh.castShadow = key !== 'glass';
      if (key === 'glass') mesh.renderOrder = 5;
      this.scene.add(mesh);
      this.addChunk(mesh);
    }
    this.batches = {};
  }

  // Distance culling for merged slices: a slice entirely beyond the fog's far distance from the camera and
  // from both apertures (each shows the view from the other) is drawn as fog anyway, so it is hidden.
  addChunk(mesh) { const b = mesh.geometry.boundingSphere; (this.chunks ||= []).push({ mesh, c: b.center.clone().applyMatrix4(mesh.matrixWorld), r: b.radius }); }
  // Other visible objects built with the chamber (machinery, tube ends, doors, plates...) are culled the same
  // way while they stay where they were built. Anything that moves (cubes, platforms, cores, apertures) is
  // dropped from the list the first time it moves and is never hidden again. Only objects visible when the
  // chamber is built are considered, and only ones this pass hid are shown again.
  collectCullables() {
    const box = new THREE.Box3(), sph = new THREE.Sphere(), chunkMeshes = new Set((this.chunks || []).map(c => c.mesh));
    this.cullables = [];
    for (const o of this.scene.children) {
      if (!o.visible || chunkMeshes.has(o) || o.isLight || !(o.isMesh || o.isGroup || o.isLOD || o.isPoints)) continue;
      o.updateMatrixWorld(true); box.setFromObject(o);
      if (box.isEmpty()) continue;
      box.getBoundingSphere(sph);
      if (sph.radius > 30) continue;   // big or level-spanning objects stay
      this.cullables.push({ o, p: o.position.clone(), c: sph.center.clone(), r: sph.radius + 1, hid: false });
    }
  }
  cullChunks(eyes, far) {
    if (!far) return;
    const near = (c, r) => { for (const e of eyes) if (e && e.distanceTo(c) - r < far + 2) return true; return false; };
    for (const ch of this.chunks || []) ch.mesh.visible = near(ch.c, ch.r);
    if (!this.cullables) return;
    for (let i = this.cullables.length - 1; i >= 0; i--) {
      const k = this.cullables[i];
      if (!k.o.position.equals(k.p) || !k.o.parent) { if (k.hid) k.o.visible = true; this.cullables.splice(i, 1); continue; }
      const vis = near(k.c, k.r);
      if (!vis && k.o.visible) { k.o.visible = false; k.hid = true; }
      else if (vis && k.hid) { k.o.visible = true; k.hid = false; }
    }
  }

  addEntity(e) { this.entities.push(e); return e; }
  // Point lights are the most expensive thing per pixel on integrated GPUs: keep a per-quality budget.
  pointLight(color, intensity, distance, pos) {
    this.lightCount = (this.lightCount || 0) + 1;
    if (this.lightCount > quality().maxLights) return null;
    const l = new THREE.PointLight(color, intensity, distance, 1.6);
    l.position.copy(pos);
    this.scene.add(l);
    return l;
  }
  signal(name) { return !!this.signals.get(name); }

  dispose() {
    this.scene.traverse(o => {
      if (o.geometry && !o.userData.sharedGeo) o.geometry.dispose();
      if (o.material && o.userData.ownMaterial) [].concat(o.material).forEach(m => { if (m.userData.ownMap) m.map?.dispose(); m.dispose(); });
    });
    this.entities.forEach(e => e.dispose?.());
    this.physics.free();
  }
}

export function worldUV(g, scale) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i));
    let u, v;
    if (nx > 0.5) { u = p.getZ(i); v = p.getY(i); }
    else if (ny > 0.5) { u = p.getX(i); v = p.getZ(i); }
    else { u = p.getX(i); v = p.getY(i); }
    uv.setXY(i, u * scale, v * scale);
  }
  uv.needsUpdate = true;
}

export function makeMaterials(tex) {
  const M = (o) => new THREE.MeshLambertMaterial(o);
  // padded cushions and tile grooves catch the lamps on Medium/High; Low relies on baked shading
  const N = quality().normalMaps ? wallNormals() : null;
  return {
    white: M({ map: tex.white, ...(N && { normalMap: N.white, normalScale: new THREE.Vector2(0.6, 0.6) }) }),
    wfloor: M({ map: tex.whiteFloor }),
    metal: M({ map: tex.metal, ...(N && { normalMap: N.metal, normalScale: new THREE.Vector2(1, 1) }) }),
    floor: M({ map: tex.floor }),
    hazard: M({ map: tex.hazard }),
    dark: M({ color: 0x1d2327 }),
    glass: new THREE.MeshLambertMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.22, depthWrite: false }),
    trim: M({ color: 0x2a3135 }),
    lightPanel: new THREE.MeshBasicMaterial({ color: 0xf4f7ff }),
    lightWarm: new THREE.MeshBasicMaterial({ color: 0xffd9a8 }),
    ...Object.fromEntries(Object.entries(LINE_COLORS).map(([k, c]) => ['line_' + k, new THREE.MeshBasicMaterial({ color: c })])),
  };
}
