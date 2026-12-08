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
    if (!opts.noCollide) {
      const col = this.physics.createCollider(
        this.R.ColliderDesc.cuboid(sx / 2, sy / 2, sz / 2).setTranslation(cx, cy, cz).setFriction(0.8), this.fixedBody);
      this.setMeta(col, { kind: 'static', portalable: surf.portalable, type });
    }
    if (!opts.invisible) {
      const g = new THREE.BoxGeometry(sx, sy, sz);
      g.translate(cx, cy, cz);
      worldUV(g, opts.uvScale ?? 0.5);
      (this.batches[surf.mat] ||= []).push(g);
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
    for (const [key, geos] of Object.entries(this.batches)) {
      const merged = mergeGeometries(geos, false);
      geos.forEach(g => g.dispose());
      const mesh = new THREE.Mesh(merged, this.mats[key]);
      mesh.matrixAutoUpdate = false;
      mesh.receiveShadow = true;
      mesh.castShadow = key !== 'glass';
      if (key === 'glass') mesh.renderOrder = 5;
      this.scene.add(mesh);
    }
    this.batches = {};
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
  };
}
