// MapBuilder: assembles levels from boxes into a handful of merged meshes
// (one per material) with per-vertex baked lighting injected as an additive
// light term. Dynamic lights (headlamp, flickering emergency lights) add on
// top. This keeps draw calls tiny for standalone Quest rendering.
import * as THREE from 'three';
import { getTexture, signTexture, noteTexture, screenTexture } from '../engine/textures.js';
import { surfaceMaterial, QUALITY } from '../engine/pbr.js';

const FACES = [
  // normal axis, sign, u axis, v axis
  ['x', 1, 'z', 'y'], ['x', -1, 'z', 'y'], ['y', 1, 'x', 'z'], ['y', -1, 'x', 'z'], ['z', 1, 'x', 'y'], ['z', -1, 'x', 'y'],
];
const FACE_NAMES = ['px', 'nx', 'py', 'ny', 'pz', 'nz'];
const AX = { x: 0, y: 1, z: 2 };

const matCache = new Map();
export function bakedMaterial(texName, opts = {}) {
  const key = texName + JSON.stringify(opts) + QUALITY.level;
  if (matCache.has(key)) return matCache.get(key);
  const m = surfaceMaterial(texName || null, { seed: opts.seed || 1, color: opts.color ?? 0xffffff, env: opts.env ?? 0.8, roughness: opts.roughness, metalness: opts.metalness, normalScale: opts.normalScale });
  const pbr = !!m.isMeshStandardMaterial;
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 bake;\nvarying vec3 vBake;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBake = bake;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBake;\nuniform float bakeScale;')
      .replace('#include <opaque_fragment>', (pbr
        // baked light as diffuse irradiance + a soft specular sheen so wet/smooth surfaces catch the room lights
        ? 'outgoingLight += diffuseColor.rgb * vBake * bakeScale * (1.0 - 0.55 * metalnessFactor) + vBake * bakeScale * (0.22 * (1.0 - roughnessFactor) * (0.3 + metalnessFactor));\n'
        : 'outgoingLight += diffuseColor.rgb * vBake * bakeScale;\n') + '#include <opaque_fragment>');
    sh.uniforms.bakeScale = BAKE_SCALE;
  };
  m.customProgramCacheKey = () => 'baked';
  matCache.set(key, m);
  return m;
}
export const BAKE_SCALE = { value: 1 }; // global (used for blackout / disco effects)

export class MapBuilder {
  constructor(group, physics) {
    this.group = group; this.physics = physics;
    this.buckets = new Map(); // matKey -> {mat, pos:[], nrm:[], uv:[]}
    this.lights = []; // baked {pos, color(THREE.Color), radius, intensity, bounds}
    this.dynLights = []; // flickering / dynamic sources {pos, color, intensity, range, flicker, mesh}
    this.ambient = new THREE.Color(0.035, 0.035, 0.04);
    this.areas = []; // named areas for exploration XP {id, name, min, max}
    this.climbables = []; // grab bars {a, b, r}
    this.emitters = []; // ambient sound emitters {pos, sound, vol}
    this.anims = []; // per-frame callbacks
  }

  bucket(key) {
    let b = this.buckets.get(key);
    if (!b) {
      let mat;
      if (key.startsWith('emit:')) mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(+key.slice(5)), fog: true });
      else if (key.startsWith('plain:')) mat = bakedMaterial(null, { color: +key.slice(6) });
      // standing water / wet film: near-mirror, picks up headlamp + environment reflections
      else if (key.startsWith('wet:')) mat = bakedMaterial(null, { color: +key.slice(4), roughness: 0.03, metalness: 0.0, env: 2.2, normalScale: 0.15 });
      // glossy painted / polished plain colours: 'gloss:0xRRGGBB'
      else if (key.startsWith('gloss:')) mat = bakedMaterial(null, { color: +key.slice(6), roughness: 0.3, metalness: 0.0, env: 1.2 });
      else if (key.startsWith('steel:')) mat = bakedMaterial(null, { color: +key.slice(6), roughness: 0.3, metalness: 0.9, env: 1.2 });
      else { const [tex, seed, color] = key.split(':'); mat = bakedMaterial(tex, { seed: +seed || 1, color: color ? +color : 0xffffff }); }
      b = { key, mat, pos: [], nrm: [], uv: [], basic: key.startsWith('emit:') };
      this.buckets.set(key, b);
    }
    return b;
  }

  // Axis-aligned box. mat examples: 'concrete', 'metal:2', 'metal:1:0x886655', 'plain:0x222222', 'emit:0xff2200'
  box(min, max, mat = 'concrete', o = {}) {
    const mn = min.isVector3 ? min : new THREE.Vector3(...min), mx = max.isVector3 ? max : new THREE.Vector3(...max);
    const b = this.bucket(mat);
    const ts = o.texScale || 2.0, seg = o.seg || 1.0; // 1 m vertex grid: baked light pools stay crisp
    FACES.forEach(([na, s, ua, va], fi) => {
      if (o.skip && o.skip.includes(FACE_NAMES[fi])) return;
      const nI = AX[na], uI = AX[ua], vI = AX[va];
      const lo = [mn.x, mn.y, mn.z], hi = [mx.x, mx.y, mx.z];
      const nVal = s > 0 ? hi[nI] : lo[nI];
      const uLen = hi[uI] - lo[uI], vLen = hi[vI] - lo[vI];
      if (uLen <= 0 || vLen <= 0) return;
      const nu = Math.max(1, Math.ceil(uLen / seg)), nv = Math.max(1, Math.ceil(vLen / seg));
      const P = (iu, iv) => { const p = [0, 0, 0]; p[nI] = nVal; p[uI] = lo[uI] + uLen * iu / nu; p[vI] = lo[vI] + vLen * iv / nv; return p; };
      const nrm = [0, 0, 0]; nrm[nI] = s;
      // winding so that the face points along the normal: test with one quad
      const a0 = P(0, 0), b0 = P(1, 0), c0 = P(1, 1);
      const e1 = [b0[0] - a0[0], b0[1] - a0[1], b0[2] - a0[2]], e2 = [c0[0] - a0[0], c0[1] - a0[1], c0[2] - a0[2]];
      const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      const flip = cr[nI] * s > 0;
      for (let iu = 0; iu < nu; iu++) for (let iv = 0; iv < nv; iv++) {
        const a = P(iu, iv), bb = P(iu + 1, iv), c = P(iu + 1, iv + 1), d = P(iu, iv + 1);
        const tri = flip ? [a, bb, c, a, c, d] : [a, c, bb, a, d, c];
        for (const p of tri) {
          b.pos.push(p[0], p[1], p[2]); b.nrm.push(nrm[0], nrm[1], nrm[2]);
          const u = (p[uI] + (o.uOff || 0)) / ts, v = (p[vI] + (o.vOff || 0)) / ts;
          b.uv.push(na === 'x' ? -u * s : u * (na === 'z' ? s : 1), v);
        }
      }
    });
    let col = null;
    if (o.collide !== false) col = this.physics.addStatic(mn, mx, { tag: o.tag || 'solid', surface: o.surface || surfaceOf(mat), slip: o.slip || 0, data: o.data });
    return col;
  }

  // Free-standing mesh with its own material (props that need transforms)
  mesh(geo, mat, pos, rot, collide) {
    const m = new THREE.Mesh(geo, mat);
    if (pos) m.position.copy(pos);
    if (rot) m.rotation.set(rot.x || 0, rot.y || 0, rot.z || 0);
    this.group.add(m);
    if (collide) { m.updateMatrixWorld(); const bb = new THREE.Box3().setFromObject(m); this.physics.addStatic(bb.min, bb.max, { surface: 'metal' }); }
    return m;
  }

  light(pos, color = 0xffd9a0, radius = 9, intensity = 1, bounds = null) {
    this.lights.push({ pos: pos.clone ? pos.clone() : new THREE.Vector3(...pos), color: new THREE.Color(color), radius, intensity, bounds });
  }

  // Ceiling light fixture: emissive panel + baked light. flicker => dynamic
  fixture(x, y, z, o = {}) {
    const color = o.color ?? 0xffd9a0;
    const broken = !!o.broken;
    this.box([x - 0.6, y - 0.12, z - 0.18], [x + 0.6, y, z + 0.18], 'metal:3', { collide: false });
    if (!broken) {
      this.box([x - 0.55, y - 0.14, z - 0.13], [x + 0.55, y - 0.12, z + 0.13], 'emit:' + (o.flicker ? 0x333333 : color), { collide: false });
      if (o.flicker) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.02, 0.26), new THREE.MeshBasicMaterial({ color }));
        m.position.set(x, y - 0.13, z); this.group.add(m);
        this.dynLights.push({ pos: new THREE.Vector3(x, y - 0.4, z), color: new THREE.Color(color), intensity: o.intensity ?? 3, range: o.radius ?? 9, flicker: o.flicker, mesh: m, seed: Math.random() * 100 });
        this.emitters.push({ pos: new THREE.Vector3(x, y - 0.2, z), sound: 'buzz', vol: 0.12, rate: 1 });
      } else { this.light([x, y - 0.4, z], color, o.radius ?? 9, o.intensity ?? 1, o.bounds); if (o.beam !== false) this.beam(x, y - 0.14, z, Math.min(y - 0.3, 4.5), color, 0.55, 0.13); }
    } else {
      this.dynLights.push({ pos: new THREE.Vector3(x, y - 0.2, z), color: new THREE.Color(0xaaccff), intensity: 0, range: 3, flicker: 'spark', mesh: null, seed: Math.random() * 100 });
    }
    // hanging cable for broken fixtures
    if (broken) this.cable([x + 0.4, y, z], [x + 0.7, y - 0.9, z + 0.2], 0.2);
  }

  // Fake volumetric light shaft: a soft additive frustum under a light (merged; 1 draw call per map)
  beam(x, y, z, len, color = 0xffd9a0, topW = 0.55, topD = 0.13, spread = 1.2) {
    (this.beams ||= []).push({ x, y, z, len, color: new THREE.Color(color), topW, topD, spread });
  }
  buildBeams() {
    if (!this.beams?.length) return;
    const pos = [], col = [], idx = [];
    for (const b of this.beams) {
      const base = pos.length / 3;
      const bw = b.topW + b.len * 0.45 * b.spread, bd = b.topD + b.len * 0.45 * b.spread;
      const top = [[-b.topW, -b.topD], [b.topW, -b.topD], [b.topW, b.topD], [-b.topW, b.topD]], bot = [[-bw, -bd], [bw, -bd], [bw, bd], [-bw, bd]];
      for (const [u, v] of top) { pos.push(b.x + u, b.y, b.z + v); col.push(b.color.r, b.color.g, b.color.b, 1); }
      for (const [u, v] of bot) { pos.push(b.x + u, b.y - b.len, b.z + v); col.push(b.color.r, b.color.g, b.color.b, 0); }
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; idx.push(base + i, base + j, base + 4 + j, base + i, base + 4 + j, base + 4 + i); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx);
    const mat = new THREE.ShaderMaterial({
      uniforms: { strength: { value: 0.085 }, fogColor: { value: new THREE.Color() } },
      vertexShader: `attribute vec4 color; varying vec4 vC; varying vec3 vN; varying vec3 vV; varying float vD;
        void main(){ vC=color; vec4 mv=modelViewMatrix*vec4(position,1.0); vV=normalize(-mv.xyz); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform float strength; varying vec4 vC; varying float vD;
        void main(){ float a = vC.a*vC.a*strength*smoothstep(0.3,2.0,vD)*(1.0-smoothstep(14.0,26.0,vD)); gl_FragColor=vec4(vC.rgb*a, 1.0); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(g, mat); m.renderOrder = 5; m.userData.beams = true;
    this.group.add(m); this.beamMesh = m;
  }

  emergency(x, y, z, bounds) {
    this.box([x - 0.12, y - 0.12, z - 0.12], [x + 0.12, y + 0.12, z + 0.12], 'plain:0x222222', { collide: false });
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2210 }));
    m.position.set(x, y - 0.1, z); this.group.add(m);
    this.dynLights.push({ pos: new THREE.Vector3(x, y - 0.3, z), color: new THREE.Color(0xff2210), intensity: 2.2, range: 8, flicker: 'pulse', mesh: m, seed: Math.random() * 10 });
    this.light([x, y - 0.3, z], 0xff2a10, 6, 0.35, bounds);
  }

  // Thin box chains approximating a sagging cable
  cable(a, b, sag = 0.4, r = 0.025) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const pts = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8; const p = A.clone().lerp(B, t); p.y -= Math.sin(Math.PI * t) * sag; pts.push(p); }
    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(curve, 12, r, 4, false);
    this.addGeo(geo, 'plain:0x141414');
  }
  pipe(a, b, r = 0.12, mat = 'metal:4', collide = true) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const len = A.distanceTo(B);
    const geo = new THREE.CylinderGeometry(r, r, len, 8, Math.max(1, Math.ceil(len / 2)));
    const mid = A.clone().add(B).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    geo.applyQuaternion(q); geo.translate(mid.x, mid.y, mid.z);
    // world UVs approx
    this.addGeo(geo, mat);
    if (collide) {
      const mn = A.clone().min(B).subScalar(r), mx = A.clone().max(B).addScalar(r);
      this.physics.addStatic(mn, mx, { surface: 'metal', tag: 'solid' });
      this.climbables.push({ a: A, b: B, r: r + 0.06 });
    }
    // flanges
    for (const p of [A, B]) {
      const f = new THREE.CylinderGeometry(r * 1.35, r * 1.35, 0.06, 8); f.applyQuaternion(q); f.translate(p.x, p.y, p.z); this.addGeo(f, 'plain:0x3a3530');
    }
  }
  // Climbable bar / handhold (grab with grip)
  bar(a, b, r = 0.045) { this.pipe(a, b, r, 'metal:5:0xaaaaaa', false); this.climbables.push({ a: new THREE.Vector3(...a), b: new THREE.Vector3(...b), r: r + 0.08 }); }

  addGeo(geo, matKey) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const b = this.bucket(matKey);
    const p = g.attributes.position.array, n = g.attributes.normal.array, uv = g.attributes.uv ? g.attributes.uv.array : null;
    for (let i = 0; i < p.length / 3; i++) {
      b.pos.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); b.nrm.push(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]);
      b.uv.push(uv ? uv[i * 2] : 0, uv ? uv[i * 2 + 1] : 0);
    }
  }

  // Textured plane (signs, notes, posters) facing direction `facing` (+x,-x,+z,-z)
  decal(tex, center, w, h, facing, emissive = false) {
    const mat = emissive ? new THREE.MeshBasicMaterial({ map: tex }) : new THREE.MeshLambertMaterial({ map: tex });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(...center);
    m.rotation.y = { '+z': 0, '-z': Math.PI, '+x': Math.PI / 2, '-x': -Math.PI / 2 }[facing] ?? 0;
    this.group.add(m);
    if (!emissive) { // let decals receive baked light by approximating with emissive tint from nearest light later
      m.userData.decal = true;
    }
    return m;
  }
  sign(lines, center, facing, w = 1.6, h = 0.8, opts) { return this.decal(signTexture(lines, opts), center, w, h, facing); }
  note(title, body, center, facing) { return this.decal(noteTexture(title, body), center, 0.32, 0.4, facing); }
  screen(lines, center, facing, color) { return this.decal(screenTexture(lines, color), center, 0.7, 0.52, facing, true); }

  // ------------------------------------------------------------ rooms
  // r: {x0,x1,z0,z1,y=0,h, wall, floor, ceil, openings:[{side:'n'|'s'|'e'|'w', a, b, y0, y1}], light}
  // n = -z side (z0), s = +z (z1), w = -x (x0), e = +x (x1)
  room(r) {
    const y = r.y ?? 0, h = r.h ?? 5, t = 0.3;
    const wall = r.wall || 'concrete', floor = r.floor || 'floor', ceil = r.ceil || 'concrete:3';
    if (r.floor !== false) this.box([r.x0, y - 0.5, r.z0], [r.x1, y, r.z1], floor, { surface: r.floorSurface || 'concrete', texScale: 2.5 });
    if (r.ceil !== false) this.box([r.x0, y + h, r.z0], [r.x1, y + h + 0.4, r.z1], ceil, { texScale: 3 });
    const ops = r.openings || [];
    const side = (s, fixed, lo, hi, axis) => {
      const holes = ops.filter(o => o.side === s).sort((a, b) => a.a - b.a);
      let cur = lo;
      const seg = (a, b, y0, y1) => {
        if (b - a < 0.01 || y1 - y0 < 0.01) return;
        if (axis === 'x') this.box([a, y0, s === 'n' ? fixed - t : fixed], [b, y1, s === 'n' ? fixed : fixed + t], wall, { texScale: 2.5 });
        else this.box([s === 'w' ? fixed - t : fixed, y0, a], [s === 'w' ? fixed : fixed + t, y1, b], wall, { texScale: 2.5 });
      };
      for (const o of holes) {
        seg(cur, o.a, y, y + h);
        const oy0 = o.y0 ?? y, oy1 = o.y1 ?? (y + Math.min(h, 3.2));
        seg(o.a, o.b, oy1, y + h); // lintel
        seg(o.a, o.b, y, oy0);     // sill
        cur = o.b;
      }
      seg(cur, hi, y, y + h);
    };
    side('n', r.z0, r.x0 - t, r.x1 + t, 'x');
    side('s', r.z1, r.x0 - t, r.x1 + t, 'x');
    side('w', r.x0, r.z0, r.z1, 'z');
    side('e', r.x1, r.z0, r.z1, 'z');
    // trim: baseboard + ceiling beams
    if (r.trim !== false) {
      for (let x = r.x0 + 3; x < r.x1 - 1; x += 4) this.box([x - 0.15, y + h - 0.45, r.z0], [x + 0.15, y + h, r.z1], 'metal:2', { collide: false });
    }
    const bounds = { min: new THREE.Vector3(r.x0 - 0.2, y - 1, r.z0 - 0.2), max: new THREE.Vector3(r.x1 + 0.2, y + h + 1, r.z1 + 0.2) };
    if (r.lights !== false) {
      const nx = Math.max(1, Math.round((r.x1 - r.x0) / (r.lightSpacing || 7))), nz = Math.max(1, Math.round((r.z1 - r.z0) / (r.lightSpacing || 7)));
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const lx = r.x0 + (i + 0.5) * (r.x1 - r.x0) / nx, lz = r.z0 + (j + 0.5) * (r.z1 - r.z0) / nz;
        const k = (i * 7 + j * 13 + Math.round(r.x0 * 3 + r.z0)) % 10;
        const broken = r.dark ? k < 7 : k < (r.brokenChance ?? 2);
        const flicker = !broken && k === 9 ? 'flicker' : null;
        this.fixture(lx, y + h - 0.02, lz, { broken, flicker, color: r.lightColor, radius: r.lightRadius ?? Math.max(8, h * 1.8), intensity: r.lightIntensity ?? 1, bounds });
      }
    }
    if (r.name) this.areas.push({ id: r.id || r.name, name: r.name, min: bounds.min, max: bounds.max });
    return bounds;
  }

  // ------------------------------------------------------------ finalize
  finalize() {
    this.buildBeams();
    const tmpN = new THREE.Vector3(), tmpP = new THREE.Vector3(), L = new THREE.Vector3();
    for (const b of this.buckets.values()) {
      if (!b.pos.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nrm, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      if (!b.basic) {
        const n = b.pos.length / 3;
        const bake = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) {
          tmpP.set(b.pos[i * 3], b.pos[i * 3 + 1], b.pos[i * 3 + 2]); tmpN.set(b.nrm[i * 3], b.nrm[i * 3 + 1], b.nrm[i * 3 + 2]);
          let r = this.ambient.r, gg = this.ambient.g, bl = this.ambient.b;
          // cheap ambient occlusion toward the floor
          const ao = 0.6 + 0.4 * Math.min(1, Math.max(0, (tmpP.y + 0.5) / 2.5));
          for (const l of this.lights) {
            if (l.bounds && (tmpP.x < l.bounds.min.x || tmpP.x > l.bounds.max.x || tmpP.y < l.bounds.min.y || tmpP.y > l.bounds.max.y || tmpP.z < l.bounds.min.z || tmpP.z > l.bounds.max.z)) continue;
            L.subVectors(l.pos, tmpP); const d = L.length(); if (d > l.radius) continue;
            L.divideScalar(d || 1);
            const ndl = Math.max(0, tmpN.dot(L)); if (ndl <= 0) continue;
            const f = Math.pow(1 - d / l.radius, 2.2) * (0.2 + 0.8 * ndl) * l.intensity * 1.35;
            r += l.color.r * f; gg += l.color.g * f; bl += l.color.b * f;
          }
          bake[i * 3] = r * ao; bake[i * 3 + 1] = gg * ao; bake[i * 3 + 2] = bl * ao;
        }
        g.setAttribute('bake', new THREE.BufferAttribute(bake, 3));
      }
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, b.mat);
      mesh.matrixAutoUpdate = false;
      this.group.add(mesh);
    }
    // decals get a flat brightness from the nearest baked light
    this.group.traverse(o => {
      if (!o.userData.decal) return;
      let best = 0.06;
      for (const l of this.lights) { const d = l.pos.distanceTo(o.position); if (d < l.radius) best += Math.pow(1 - d / l.radius, 2) * l.intensity; }
      o.material.emissive = new THREE.Color(1, 1, 1); o.material.emissiveMap = o.material.map; o.material.emissiveIntensity = Math.min(0.9, best * 0.6);
    });
    this.buckets.clear();
  }
}

function surfaceOf(mat) {
  if (mat.startsWith('metal') || mat.startsWith('grate') || mat.startsWith('hazard')) return 'metal';
  if (mat.startsWith('crate')) return 'wood';
  if (mat.startsWith('rock')) return 'rock';
  return 'concrete';
}

// Dynamic light pool: assigns a fixed number of PointLights to the nearest
// flickering/dynamic sources each frame (constant light count = no shader recompiles).
export class LightPool {
  constructor(scene, n = 4) {
    this.lights = [];
    for (let i = 0; i < n; i++) { const l = new THREE.PointLight(0xffffff, 0, 8, 1.6); scene.add(l); this.lights.push(l); }
    this.sources = []; this.t = 0;
  }
  setSources(s) { this.sources = s; }
  update(dt, viewer, extraBoost = 0) {
    this.t += dt;
    const t = this.t;
    for (const s of this.sources) {
      let k = 1;
      if (s.flicker === 'flicker') { const n = Math.sin(t * 23 + s.seed) * Math.sin(t * 7.3 + s.seed * 2) + Math.sin(t * 1.3 + s.seed); k = n > 0.2 ? 1 : n > -0.4 ? 0.25 : 0; }
      else if (s.flicker === 'pulse') k = 0.35 + 0.65 * Math.max(0, Math.sin(t * 3 + s.seed));
      else if (s.flicker === 'spark') { s.sparkT = (s.sparkT || 0) - dt; if (s.sparkT <= 0 && Math.random() < dt * 0.4) { s.sparkT = 0.15; if (s.pos.distanceToSquared(viewer) < 400) this.onSpark?.(s.pos); } k = s.sparkT > 0 ? 1 : 0; s.intensity = 4; }
      else if (s.flicker === 'monster') k = Math.random() < 0.5 ? 0 : 1;
      if (s.disturb > 0) { s.disturb -= dt; k *= Math.random() < 0.5 ? 0 : 1; }
      s.k = k;
      if (s.mesh) s.mesh.visible = k > 0.2;
    }
    const sorted = this.sources.filter(s => s.pos.distanceToSquared(viewer) < 900).sort((a, b) => a.pos.distanceToSquared(viewer) - b.pos.distanceToSquared(viewer));
    this.lights.forEach((l, i) => {
      const s = sorted[i];
      if (!s) { l.intensity = 0; return; }
      l.position.copy(s.pos); l.color.copy(s.color); l.distance = s.range; l.intensity = s.intensity * (s.k ?? 1) * (1 + extraBoost);
    });
  }
}
