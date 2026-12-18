// Portal pair: placement validation, render-to-texture views with oblique near-plane
// clipping and limited recursion, and the geometry/collision helpers used for traversal.
import * as THREE from 'three';
import { quality } from './settings.js';
import { sfx } from './audio.js';

const _gn = new THREE.Vector3(), _gp = new THREE.Vector3();
// the player's third-person body: seen only by portal cameras (not layers 1-2, which WebXR uses for the eyes)
export const BODY_LAYER = 4;
export const PW = 0.62;          // portal half-width (m)
export const PH = 1.12;          // portal half-height (m)
export const FRAME_DEPTH = 1.9;  // how far behind the surface an object may extend while passing through
const TUBE_DEPTH = 0.32;         // recessed render volume, keeps the view intact when the near plane crosses the surface
export const PORTAL_COLORS = [new THREE.Color(0x2f9bff), new THREE.Color(0xff2a2a)];

const ROT_Y_180 = new THREE.Matrix4().makeRotationY(Math.PI);
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion();

// ---------- shared geometry ----------
function makeTubeGeometry() {
  // Closed elliptical cylinder spanning z in [-TUBE_DEPTH, +0.004] in portal-local space.
  const g = new THREE.CylinderGeometry(1, 1, TUBE_DEPTH + 0.004, 40, 1, false);
  g.rotateX(Math.PI / 2);                     // axis -> Z (top cap faces +Z)
  g.translate(0, 0, -TUBE_DEPTH / 2 + 0.002);
  g.scale(PW, PH, 1);
  return g;
}
const tubeGeo = makeTubeGeometry();
const rimGeo = (() => { const g = new THREE.RingGeometry(0.96, 1.07, 48, 1); g.scale(PW, PH, 1); g.translate(0, 0, 0.008); return g; })();

const surfaceVert = /* glsl */`
  varying vec3 vLocal;
  void main() {
    vLocal = position / vec3(${PW.toFixed(3)}, ${PH.toFixed(3)}, 1.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;
const surfaceFrag = /* glsl */`
  uniform sampler2D map;
  uniform float hasMap;
  uniform vec4 viewport;   // the view's pixel rectangle in the framebuffer (one eye's half in VR)
  uniform vec3 color;
  uniform float time;
  uniform float open;
  varying vec3 vLocal;
  void main() {
    vec2 uv = (gl_FragCoord.xy - viewport.xy) / viewport.zw;
    float r = length(vLocal.xy);
    vec3 col;
    if (hasMap > 0.5) {
      col = texture2D(map, uv).rgb;
    } else {
      float a = atan(vLocal.y, vLocal.x);
      float sw = sin(a * 3.0 + r * 9.0 - time * 3.0) * 0.5 + 0.5;
      col = color * (0.25 + 0.45 * sw * r);
    }
    // glowing inner edge on the front face only (not on the recessed tube walls)
    float front = step(-0.002, vLocal.z);
    // energetic rim: a band whose inner boundary ripples around the ellipse, with a hot core line
    float ang = atan(vLocal.y, vLocal.x);
    float wob = 0.035 * sin(ang * 9.0 + time * 4.0) + 0.025 * sin(ang * 17.0 - time * 6.5) + 0.02 * sin(ang * 31.0 + time * 9.0);
    float edge = smoothstep(0.80 + wob, 0.97, r) * front;
    float core = smoothstep(0.93, 0.985, r) * front;
    float flick = 0.85 + 0.15 * sin(time * 7.0 + ang * 5.0);
    col = mix(col, color * 1.5 * flick, edge * 0.9);
    col = mix(col, mix(color, vec3(1.0), 0.55), core * 0.8);
    col = mix(color, col, open);
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }`;

class Portal {
  constructor(index) {
    this.index = index;
    this.color = PORTAL_COLORS[index];
    this.placed = false;
    this.pos = new THREE.Vector3();
    this.normal = new THREE.Vector3(0, 0, 1);
    this.up = new THREE.Vector3(0, 1, 0);
    this.right = new THREE.Vector3(1, 0, 0);
    this.quat = new THREE.Quaternion();
    this.matrix = new THREE.Matrix4();
    this.inv = new THREE.Matrix4();
    this.surfaceHandles = new Set();
    this.frames = [];
    this.openT = 0;
    this.uniforms = {
      map: { value: null }, hasMap: { value: 0 }, viewport: { value: new THREE.Vector4(0, 0, 1, 1) },
      color: { value: this.color.clone() }, time: { value: 0 }, open: { value: 0 },
    };
    this.surface = new THREE.Mesh(tubeGeo, new THREE.ShaderMaterial({
      uniforms: this.uniforms, vertexShader: surfaceVert, fragmentShader: surfaceFrag,
      side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    }));
    this.rim = new THREE.Mesh(rimGeo, new THREE.MeshBasicMaterial({
      color: this.color, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    this.group = new THREE.Group();
    this.group.add(this.surface, this.rim);
    this.group.matrixAutoUpdate = false;
    this.group.visible = false;
    this.surface.frustumCulled = this.rim.frustumCulled = false;
  }
  setFrame(pos, normal, up) {
    this.pos.copy(pos);
    this.normal.copy(normal).normalize();
    this.up.copy(up).addScaledVector(this.normal, -up.dot(this.normal)).normalize();
    this.right.crossVectors(this.up, this.normal).normalize();
    this.matrix.makeBasis(this.right, this.up, this.normal).setPosition(this.pos);
    this.inv.copy(this.matrix).invert();
    this.quat.setFromRotationMatrix(this.matrix);
    this.group.matrix.copy(this.matrix);
    this.group.matrixWorldNeedsUpdate = true;
  }
  toLocal(p, out = new THREE.Vector3()) { return out.copy(p).applyMatrix4(this.inv); }
  signedDistance(p) { return _v.copy(p).sub(this.pos).dot(this.normal); }
}

export class PortalSystem {
  constructor(game) {
    this.game = game;
    this.portals = [new Portal(0), new Portal(1)];
    this.vcam = new THREE.PerspectiveCamera();
    this.vcam.matrixAutoUpdate = false;
    this.vcam.layers.enable(BODY_LAYER); // the player's own body is visible through portals
    this.eyes = [newEye(), newEye()];   // per view: render targets [portal][ping-pong], size, final maps
    this.xrViews = null;
    // in VR the scene is drawn once per eye: give each draw of a surface its own eye's picture
    for (const p of this.portals) {
      p.eyeMaps = [null, null];
      p.surface.onBeforeRender = (r, sc, cam) => {
        if (!this.xrViews || !r.xr.enabled || !r.xr.isPresenting) return;
        const e = this.xrViews.indexOf(cam);
        if (e < 0) return;
        const map = p.eyeMaps[e];
        p.uniforms.hasMap.value = map ? 1 : 0;
        p.uniforms.map.value = map;
        p.uniforms.viewport.value.copy(cam.viewport);
        p.surface.material.uniformsNeedUpdate = true;
      };
    }
    this.time = 0;
    this.enabled = [true, true];
    this.stats = { passes: 0 };
  }

  attach(world) {
    this.world = world;
    for (const p of this.portals) {
      p.placed = false; p.fixed = false; p.group.visible = false; p.frames = []; p.surfaceHandles.clear();
      world.scene.add(p.group);
    }
  }

  linked() { return this.portals[0].placed && this.portals[1].placed; }

  // Matrix taking world-space points from portal i's side to the other portal's side.
  teleportMatrix(i, out = new THREE.Matrix4()) {
    const a = this.portals[i], b = this.portals[1 - i];
    return out.copy(b.matrix).multiply(ROT_Y_180).multiply(a.inv);
  }
  teleportQuat(i, out = new THREE.Quaternion()) {
    return out.setFromRotationMatrix(this.teleportMatrix(i, _m));
  }

  // ---------- placement ----------
  // point/normal (optional): portal gel makes any solid static surface portalable where it coats it
  isPortalableHit(col, point, normal) {
    const m = this.world.getMeta(col);
    if (!m || m.kind !== 'static') return false;
    if (m.portalable) return true;
    return !!(point && this.world.gel && m.type !== 'glass' && this.world.gel.at(point, normal || _gn.set(0, 1, 0), 0.08) === 'portal');
  }
  shotFilter() {
    // portal shots hit static geometry, cubes and bridges; pass through triggers/frames/player
    return (col) => {
      const m = this.world.getMeta(col);
      if (!m) return false;
      return m.kind === 'static' || m.kind === 'cube' || m.kind === 'bridge' || m.kind === 'door';
    };
  }

  // Fire portal `index` from origin along dir. Returns true when a portal was opened.
  fire(index, origin, dir, viewForward) {
    // chapter 1's device only opens the blue aperture; the red one is built into the chamber
    if (index === 1 && this.game.gunMode === 'blue') return false;
    const r = this.aim(index, origin, dir, viewForward);
    if (!r.ok) return this.failAt(r.point, index, r.normal);
    this.place(index, r.center, r.normal, r.up);
    return true;
  }
  // Where would portal `index` open if fired now? No side effects: used by fire() and by the
  // placement preview. { ok, center, normal, up } or { ok: false, point, normal }.
  aim(index, origin, dir, viewForward) {
    const R = this.game.R, physics = this.world.physics;
    physics.updateSceneQueries();
    let o = origin.clone(), d = dir.clone().normalize();
    const filter = this.shotFilter();
    for (let bounce = 0; bounce < 3; bounce++) {
      const hit = physics.castRayAndGetNormal(new R.Ray(o, d), 120, true, R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, undefined, undefined, filter);
      if (!hit) return { ok: false, point: null };
      const point = o.clone().addScaledVector(d, hit.timeOfImpact);
      const normal = new THREE.Vector3(hit.normal.x, hit.normal.y, hit.normal.z);
      // Shots may travel through an open linked portal and continue on the other side.
      const through = this.portalAtSurfacePoint(point, hit.collider.handle, index);
      if (through !== -1) {
        const T = this.teleportMatrix(through), q = new THREE.Quaternion().setFromRotationMatrix(T);
        o = point.applyMatrix4(T).addScaledVector(this.portals[1 - through].normal, 0.02);
        d.applyQuaternion(q);
        viewForward = viewForward.clone().applyQuaternion(q);
        continue;
      }
      if (!this.isPortalableHit(hit.collider, point, normal)) return { ok: false, point, normal };
      let up;
      if (Math.abs(normal.y) < 0.7) up = new THREE.Vector3(0, 1, 0);
      else up = viewForward.clone().addScaledVector(normal, -viewForward.dot(normal));
      if (up.lengthSq() < 1e-4) up = new THREE.Vector3(0, 0, -1);
      up.normalize();
      const center = this.fit(index, point, normal, up);
      if (!center) return { ok: false, point, normal };
      return { ok: true, center, normal, up };
    }
    return { ok: false, point: null };
  }

  // Which linked portal (other than `ignore`) is open at this surface point? -1 if none.
  portalAtSurfacePoint(point, colliderHandle, ignore = -1) {
    if (!this.linked()) return -1;
    for (const p of this.portals) {
      if (p.index === ignore) continue;
      if (!p.surfaceHandles.has(colliderHandle)) continue;
      const l = p.toLocal(point, _v);
      if (Math.abs(l.z) < 0.05 && (l.x / PW) ** 2 + (l.y / PH) ** 2 < 1) return p.index;
    }
    return -1;
  }

  // The portal is centred on the hit point. Only if its whole ellipse would not lie on one flat
  // portalable surface, or would overlap the other portal, is the centre slid the shortest way until it
  // does. Returns the centre or null.
  fit(index, hitPoint, normal, up) {
    const R = this.game.R, physics = this.world.physics;
    physics.updateSceneQueries();
    const right = new THREE.Vector3().crossVectors(up, normal).normalize();
    const center = hitPoint.clone();
    const other = this.portals[1 - index];
    const samples = [[0, 0]];
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; samples.push([Math.cos(a) * (PW + 0.04), Math.sin(a) * (PH + 0.04)]); }
    const staticOnly = (col) => { const m = this.world.getMeta(col); return m && (m.kind === 'static' || m.kind === 'cube' || m.kind === 'door' || m.kind === 'bridge'); };
    const p = new THREE.Vector3(), push = new THREE.Vector3(), start = new THREE.Vector3(), down = normal.clone().negate();
    const check = (c) => {
      push.set(0, 0, 0);
      let fails = 0;
      for (const [sx, sy] of samples) {
        p.copy(c).addScaledVector(right, sx).addScaledVector(up, sy);
        start.copy(p).addScaledVector(normal, 0.05);
        const hit = physics.castRayAndGetNormal(new R.Ray(start, down), 0.12, true,
          R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, undefined, undefined, staticOnly);
        const ok = hit && this.isPortalableHit(hit.collider, _gp.copy(start).addScaledVector(down, hit.timeOfImpact), normal) && Math.abs(hit.timeOfImpact - 0.05) < 0.015
          && (hit.normal.x * normal.x + hit.normal.y * normal.y + hit.normal.z * normal.z) > 0.995;
        if (!ok) {
          fails++;
          if (sx !== 0 || sy !== 0) push.addScaledVector(right, -sx / PW).addScaledVector(up, -sy / PH);
        }
      }
      // keep away from the other portal when they share a plane
      if (other.placed && other.normal.dot(normal) > 0.99 && Math.abs(_v.copy(c).sub(other.pos).dot(normal)) < 0.05) {
        const dx = _v.copy(c).sub(other.pos).dot(right), dy = _v.dot(up);
        const e = (dx / (2 * PW + 0.05)) ** 2 + (dy / (2 * PH + 0.05)) ** 2;
        if (e < 1) {
          fails++;
          if (Math.abs(dx) < 1e-3 && Math.abs(dy) < 1e-3) push.addScaledVector(right, 1);
          else push.addScaledVector(right, dx / PW).addScaledVector(up, dy / PH);
        }
      }
      return fails;
    };
    let found = false;
    for (let iter = 0; iter < 30; iter++) {
      if (check(center) === 0) { found = true; break; }
      if (push.lengthSq() < 1e-6) return null;
      center.addScaledVector(push.normalize(), 0.07);
      if (center.distanceTo(hitPoint) > 1.8) return null;
    }
    if (!found) return null;
    // No settling: the portal opens exactly where the shot lands. It only slides (as little as it can)
    // when the opening would hang off the surface or overlap the other portal.
    return center;
  }

  place(index, pos, normal, up, { silent = false } = {}) {
    const p = this.portals[index];
    const wasLinked = this.linked();
    const oldMatrix = p.placed ? p.matrix.clone() : null;
    p.setFrame(pos, normal, up);
    p.placed = true;
    p.group.visible = true;
    p.openT = silent ? 1 : 0;
    this.rebuildColliders(p);
    this.game.onPortalChanged?.(index, oldMatrix, wasLinked);
    this.game.coop?.portalChanged(index);
    if (!silent) {
      sfx.portalOpen(index);
      // impact: coloured spark burst on the surface (no ring)
      this.game.effects?.burst(pos, normal, PORTAL_COLORS[index], 16);
    }
  }

  close(index, { silent = false, force = false } = {}) {
    const p = this.portals[index];
    if (!p.placed) return;
    if (p.fixed && !force) return;   // a portal built into the chamber (chapter 1, blue-only device) stays open
    const oldMatrix = p.matrix.clone();
    const wasLinked = this.linked();
    p.placed = false;
    p.group.visible = false;
    this.removeColliders(p);
    this.game.onPortalChanged?.(index, oldMatrix, wasLinked);
    this.game.coop?.portalChanged(index);
    if (!silent) sfx.fizzle();
  }
  closeAll(silent = false) { this.close(0, { silent }); this.close(1, { silent }); }

  failAt(point, index, normal) {
    sfx.fizzle(); sfx.invalidSurface();
    if (point) {
      this.game.effects?.burst(point, normal, 0xdddddd, 10);
    }
    return false;
  }

  removeColliders(p) {
    const physics = this.world.physics;
    for (const c of p.frames) { this.world.meta.delete(c.handle); physics.removeCollider(c, false); }
    p.frames = [];
    p.surfaceHandles.clear();
  }
  rebuildColliders(p) {
    const R = this.game.R, physics = this.world.physics;
    this.removeColliders(p);
    physics.updateSceneQueries(); // colliders created this frame (e.g. during level build) must be queryable
    // Surfaces the portal is cut into: everything static within the footprint behind the plane.
    const half = FRAME_DEPTH / 2;
    // (starts right at the plane, so thin surface patches such as a 2 cm pale floor inlay count)
    const c = p.pos.clone().addScaledVector(p.normal, -half);
    physics.intersectionsWithShape(c, p.quat, new R.Cuboid(PW * 0.92, PH * 0.92, half + 0.01), (col) => {
      const m = this.world.getMeta(col);
      if (m && m.kind === 'static') p.surfaceHandles.add(col.handle);
      return true;
    });
    // Invisible tunnel walls behind the opening; only collide with objects passing through.
    const T = 0.2, IW = PW + 0.05, IH = PH + 0.08, boxes = [
      [-(IW + T), 0, -half, T, IH + 2 * T, half], [IW + T, 0, -half, T, IH + 2 * T, half],
      [0, -(IH + T), -half, IW + 2 * T, T, half], [0, IH + T, -half, IW + 2 * T, T, half],
      [0, 0, -(FRAME_DEPTH + T), IW + 2 * T, IH + 2 * T, T],
    ];
    for (const [x, y, z, hx, hy, hz] of boxes) {
      const wp = new THREE.Vector3(x, y, z).applyMatrix4(p.matrix);
      const col = physics.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(wp.x, wp.y, wp.z)
        .setRotation(p.quat).setFriction(0.2), this.world.fixedBody);
      this.world.setMeta(col, { kind: 'frame', portal: p.index });
      p.frames.push(col);
    }
  }

  // ---------- traversal helpers ----------
  // Update an entity's "inside portal" flags. `points` are the entity's extreme centres
  // (capsule segment ends, or the cube centre) and `radius` their clearance.
  updateInside(ent, center, points, radius, velocity, dt) {
    const linked = this.linked();
    for (const p of this.portals) {
      const i = p.index;
      if (!linked) { ent.inside[i] = false; continue; }
      let minZ = Infinity, ok = true;
      // The opening is an ellipse but the tunnel behind it is a rectangle, so allow some overlap
      // with the rim: capsules standing on the floor must fit through a wall portal.
      const ax = PW - radius * 0.6, ay = PH - radius * 0.6;
      for (const pt of points) {
        const q = p.toLocal(pt, _v2);
        minZ = Math.min(minZ, q.z);
        // (a squarer superellipse than the opening: the body may stand off-centre where the
        // rectangular tunnel still has room, so walking in does not need pin-point aim)
        if ((q.x / ax) ** 4 + (q.y / ay) ** 4 > 1) ok = false;
      }
      const closest = minZ - radius;                  // gap between the body and the surface
      const vn = velocity.dot(p.normal);
      const approach = Math.max(0, -vn) * dt * 2;
      const cz = p.toLocal(center, _v).z;
      if (ent.inside[i]) {
        // also leave once well clear of the opening sideways: two portals on one wall plane would
        // otherwise keep the far one's surface non-solid wherever the body touches that plane
        const lc = p.toLocal(center, _v);
        const away = Math.abs(lc.x) > PW + radius + 0.6 || Math.abs(lc.y) > PH + radius + 1.2;
        if (closest > 0.75 + approach || cz < -FRAME_DEPTH - 0.5 || away) ent.inside[i] = false;
        continue;
      }
      if (closest > 0.3 + approach || cz < -0.05) continue;
      // only enter from the front, moving towards (or resting against) the surface
      if (ok && vn < 0.5) ent.inside[i] = true;
    }
  }
  // Did `ref` cross portal i's plane (front to back) between prev and cur?
  crossed(ent, prev, cur) {
    if (!this.linked()) return -1;
    for (const p of this.portals) {
      if (!ent.inside[p.index]) continue;
      if (p.signedDistance(prev) >= 0 && p.signedDistance(cur) < 0) {
        const l = p.toLocal(cur, _v);
        if ((l.x / PW) ** 2 + (l.y / PH) ** 2 < 1.15) return p.index;
      }
    }
    return -1;
  }
  // Collision filter: should `ent` (with inside flags) collide with this collider?
  collides(ent, col) {
    const m = this.world.getMeta(col);
    if (!m) return true;
    if (m.kind === 'frame') return !!ent.inside[m.portal] && this.linked();
    if (m.kind === 'static' && this.linked()) {
      for (const p of this.portals) if (ent.inside[p.index] && p.surfaceHandles.has(col.handle ?? col)) return false;
    }
    return true;
  }
  // Clamp a point set (in portal j's frame) so it lies within the opening rectangle; returns world shift.
  // lift: for bodies leaving a wall portal, keep their underside a little above the rim (`lift`
  // metres) so they never come out resting on the edge of whatever is behind the wall below it
  clampIntoOpening(j, points, radius, lift = null) {
    const p = this.portals[j];
    const ax = PW + 0.03 - radius, ay = PH + 0.06 - radius;
    const ayLow = lift !== null && Math.abs(p.normal.y) < 0.3 ? PH - radius - lift : ay;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const pt of points) {
      const l = p.toLocal(pt, _v);
      minX = Math.min(minX, l.x); maxX = Math.max(maxX, l.x); minY = Math.min(minY, l.y); maxY = Math.max(maxY, l.y);
    }
    let sx = 0, sy = 0;
    if (maxX - minX > 2 * ax) sx = -(minX + maxX) / 2; else if (maxX > ax) sx = ax - maxX; else if (minX < -ax) sx = -ax - minX;
    if (maxY - minY > ay + ayLow) sy = -(minY + maxY) / 2; else if (maxY > ay) sy = ay - maxY; else if (minY < -ayLow) sy = -ayLow - minY;
    return new THREE.Vector3().addScaledVector(p.right, sx).addScaledVector(p.up, sy);
  }

  update(dt) {
    this.time += dt;
    const linked = this.linked();
    for (const p of this.portals) {
      p.openT = Math.min(1, p.openT + dt * 6);
      const s = 0.15 + 0.85 * easeOutBack(p.openT);
      p.group.matrix.copy(p.matrix).multiply(_m.makeScale(s, s, 1));
      p.group.matrixWorldNeedsUpdate = true;
      p.uniforms.time.value = this.time;
      p.uniforms.open.value = linked ? Math.min(1, p.openT * 1.5) : 1;
      p.rim.material.opacity = 0.65 + 0.2 * Math.sin(this.time * 5 + p.index * 2);
    }
  }

  // ---------- rendering ----------
  ensureTargets(eye, vw, vh) {
    const E = this.eyes[eye];
    const s = quality().portalScale;
    const w = Math.max(64, Math.floor(vw * s)), h = Math.max(64, Math.floor(vh * s));
    if (E.rts[0][0] && E.size.x === w && E.size.y === h) return;
    E.size.set(w, h);
    for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) {
      E.rts[i][k]?.dispose();
      const rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: true, stencilBuffer: false, generateMipmaps: false });
      rt.texture.colorSpace = THREE.SRGBColorSpace;
      rt.texture.minFilter = rt.texture.magFilter = THREE.LinearFilter;
      E.rts[i][k] = rt;
    }
  }
  get rtSize() { return this.eyes[0].size; }

  // Normalised screen rectangle [x0,y0,x1,y1] covered by portal p for a camera, or null if not visible.
  screenRect(p, camMatrixWorld, camInverse, proj) {
    const camPos = _v.setFromMatrixPosition(camMatrixWorld);
    if (_v2.copy(camPos).sub(p.pos).dot(p.normal) < -0.02) return null; // behind the portal
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    const pt = new THREE.Vector4();
    for (const z of [0.01, -TUBE_DEPTH]) for (const [cx, cy] of corners) {
      _v2.set(cx * PW * 1.08, cy * PH * 1.08, z).applyMatrix4(p.matrix).applyMatrix4(camInverse);
      if (_v2.z > -0.05) return [0, 0, 1, 1]; // corner at/behind the near plane: use the full screen
      pt.set(_v2.x, _v2.y, _v2.z, 1).applyMatrix4(proj);
      const nx = pt.x / pt.w * 0.5 + 0.5, ny = pt.y / pt.w * 0.5 + 0.5;
      x0 = Math.min(x0, nx); y0 = Math.min(y0, ny); x1 = Math.max(x1, nx); y1 = Math.max(y1, ny);
    }
    x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(1, x1); y1 = Math.min(1, y1);
    if (x1 <= x0 || y1 <= y0) return null;
    return [x0, y0, x1, y1];
  }

  // Desktop: one view filling the canvas. VR (xrCamera given): one view per eye, each into its own
  // targets; the surfaces then pick their eye's picture per draw (see onBeforeRender in the Portal).
  render(renderer, scene, camera, xrCamera = null) {
    this.stats.passes = 0;
    for (const p of this.portals) { p.uniforms.hasMap.value = 0; p.uniforms.map.value = null; p.eyeMaps = [null, null]; }
    const views = xrCamera ? xrCamera.cameras : null;
    this.xrViews = views;
    if (!this.linked()) return;
    const prevTarget = renderer.getRenderTarget();
    const xrOn = renderer.xr.enabled;
    renderer.xr.enabled = false;   // the portal passes render plain cameras into textures
    if (views) {
      for (let e = 0; e < Math.min(2, views.length); e++) {
        const c = views[e], vp = c.viewport;
        this.renderView(renderer, scene, c, e, vp.z, vp.w, Math.min(1, quality().recursion));
      }
    } else {
      const size = renderer.getDrawingBufferSize(_size);
      this.renderView(renderer, scene, camera, 0, size.x, size.y, quality().recursion);
      for (const p of this.portals) { p.uniforms.viewport.value.set(0, 0, size.x, size.y); if (p.eyeMaps[0]) { p.uniforms.hasMap.value = 1; p.uniforms.map.value = p.eyeMaps[0]; } }
    }
    renderer.xr.enabled = xrOn;
    renderer.setRenderTarget(prevTarget);
  }

  renderView(renderer, scene, camera, eye, vw, vh, maxDepth) {
    this.ensureTargets(eye, vw, vh);
    const E = this.eyes[eye], W = E.size.x, H = E.size.y;
    const vc = this.vcam;
    const baseProj = camera.projectionMatrix;
    vc.near = camera.near; vc.far = camera.far;
    const T = new THREE.Matrix4(), inv = new THREE.Matrix4();
    for (const A of this.portals) {
      const B = this.portals[1 - A.index];
      let rect = this.screenRect(A, camera.matrixWorld, camera.matrixWorldInverse, baseProj);
      if (!rect) continue;
      this.teleportMatrix(A.index, T);
      const chain = [];
      let m = camera.matrixWorld.clone();
      for (let d = 1; d <= maxDepth; d++) {
        m = T.clone().multiply(m);
        chain.push({ m, rect });
        if (d === maxDepth) break;
        inv.copy(m).invert();
        const r2 = this.screenRect(A, m, inv, baseProj);
        if (!r2) break;
        const nr = [Math.max(rect[0], r2[0]), Math.max(rect[1], r2[1]), Math.min(rect[2], r2[2]), Math.min(rect[3], r2[3])];
        if (nr[2] <= nr[0] || nr[3] <= nr[1]) break;
        rect = nr;
      }
      B.surface.visible = false;
      A.uniforms.viewport.value.set(0, 0, W, H);
      for (let d = chain.length; d >= 1; d--) {
        const target = E.rts[A.index][d & 1];
        if (d === chain.length) { A.uniforms.hasMap.value = 0; A.uniforms.map.value = null; }
        else { A.uniforms.hasMap.value = 1; A.uniforms.map.value = E.rts[A.index][(d + 1) & 1].texture; }
        vc.matrixWorld.copy(chain[d - 1].m);
        vc.matrixWorldInverse.copy(vc.matrixWorld).invert();
        setOblique(vc, baseProj, B.normal, B.pos);
        const r = chain[d - 1].rect;
        const x = Math.floor(r[0] * W) - 2, y = Math.floor(r[1] * H) - 2;
        target.scissor.set(x, y, Math.ceil((r[2] - r[0]) * W) + 4, Math.ceil((r[3] - r[1]) * H) + 4);
        target.scissorTest = true;
        target.viewport.set(0, 0, W, H);
        renderer.setRenderTarget(target);
        renderer.clear();
        renderer.render(scene, vc);
        this.stats.passes++;
      }
      B.surface.visible = true;
      A.uniforms.hasMap.value = 0; A.uniforms.map.value = null;
      A.eyeMaps[eye] = E.rts[A.index][1].texture;
    }
  }


  dispose() {
    for (const E of this.eyes) for (const row of E.rts) for (const rt of row) rt?.dispose();
    this.eyes = [newEye(), newEye()];
  }
}

// Replace the near plane with the destination portal's plane (Lengyel's oblique frustum),
// so geometry behind the exit surface never appears in the view.
const _plane = new THREE.Plane(), _clip = new THREE.Vector4(), _qv = new THREE.Vector4();
function newEye() { return { rts: [[null, null], [null, null]], size: new THREE.Vector2() }; }
const _size = new THREE.Vector2();

function setOblique(cam, baseProj, normal, point) {
  cam.projectionMatrix.copy(baseProj);
  _plane.setFromNormalAndCoplanarPoint(normal, point).applyMatrix4(cam.matrixWorldInverse);
  if (_plane.constant > -0.06) { cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); return; }
  _clip.set(_plane.normal.x, _plane.normal.y, _plane.normal.z, _plane.constant);
  const e = cam.projectionMatrix.elements;
  _qv.x = (Math.sign(_clip.x) + e[8]) / e[0];
  _qv.y = (Math.sign(_clip.y) + e[9]) / e[5];
  _qv.z = -1.0;
  _qv.w = (1.0 + e[10]) / e[14];
  _clip.multiplyScalar(2.0 / _clip.dot(_qv));
  e[2] = _clip.x; e[6] = _clip.y; e[10] = _clip.z + 1.0; e[14] = _clip.w;
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
}

function easeOutBack(t) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
