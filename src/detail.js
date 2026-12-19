// Detail pass: dresses the architecture of every chamber after it is built, so plain slabs read as built
// structures. It works from the solid boxes the level made (world.box records them) and only adds geometry
// with no collision, so it never changes how a level plays.
//  - walls (the faces that look into the level): a kick plate along the floor, structural ribs every few
//    metres, a crown trim under the ceiling, a conduit with brackets near the top, and now and then a fixture
//    (junction box, vent grille, fire point, caution plate, cable drop)
//  - ceilings: cross beams and light fittings between them (some dead in the run-down areas)
//  - floors: panel seams and, now and then, a drain grate
// Surfaces that take apertures are left plain (anything standing proud of them would cut into an aperture),
// and nothing is placed close to the level's own props, machines and signs. Everything is merged per material
// and per 24 m slice (the same slices world.cullChunks hides), so the whole pass costs a handful of draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SURF } from './world.js';

const SLICE = 24;
// Portal cut-out: detail may now stand on surfaces that take portals. Wherever a portal is open, the detail
// inside its oval (plus a small margin) is not drawn, so the portal always reads clean on its wall.
const CLIP = { inv: { value: [new THREE.Matrix4(), new THREE.Matrix4()] }, on: { value: [0, 0] } };
function clipped(mat) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.pInv = CLIP.inv; sh.uniforms.pOn = CLIP.on;
    sh.vertexShader = 'varying vec3 vDetW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvDetW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'varying vec3 vDetW;\nuniform mat4 pInv[2];\nuniform float pOn[2];\n' + sh.fragmentShader.replace('void main() {', `void main() {
      for (int i = 0; i < 2; i++) {
        if (pOn[i] < 0.5) continue;
        vec3 l = (pInv[i] * vec4(vDetW, 1.0)).xyz;
        vec2 e = l.xy / vec2(${(0.62 + 0.1).toFixed(2)}, ${(1.12 + 0.1).toFixed(2)});
        if (dot(e, e) < 1.0 && l.z > -0.1 && l.z < 0.45) discard;
      }`);
  };
  mat.customProgramCacheKey = () => 'detail-clip';
  return mat;
}
// copy where the two portals are, just before a detail mesh is drawn (every pass, portal views included)
function syncClip(game) {
  const ps = game.portals?.portals || [];
  for (let i = 0; i < 2; i++) { const p = ps[i]; CLIP.on.value[i] = p?.placed ? 1 : 0; if (p?.placed) CLIP.inv.value[i].copy(p.inv); }
}
let shared = null;
function sharedMats() {
  if (shared) return shared;
  const L = (c) => new THREE.MeshLambertMaterial({ color: c });
  shared = { steel: L(0x737d84), red: L(0x9c2c24), yellow: L(0xc9a227), cable: L(0x16191b), grate: L(0x30373b), lamps: new Map(),
    // test-chamber trim: pale grey lips, dark panel gaps, white light strips
    lip: L(0xc4c9cc), gap: L(0x3b4246), housing: L(0x8d959a), strip: new THREE.MeshBasicMaterial({ color: 0xf2f8ff }) };
  return shared;
}
function lampMat(color) {
  const S = sharedMats();
  if (!S.lamps.has(color)) S.lamps.set(color, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.45) }));
  return S.lamps.get(color);
}
// deterministic noise from a position, so a level looks the same every time it loads
const hash = (a, b, c = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return s - Math.floor(s); };

export function addDetail(game, world, def, extraClear = []) {
  if (def.detail === false || globalThis.__noDetail) return { added: 0 };
  const solids = world.solids || [];
  if (!solids.length) return { added: 0 };
  const M = game.materials, S = sharedMats(), theme = game.themeDef || {};
  const lit = lampMat(theme.lamp ?? 0xf4f7ff), dead = M.dark;
  const deadChance = Math.min(0.45, (theme.flicker || 0) * 0.7);
  const buckets = new Map();
  let added = 0;
  const why = {};
  const note = (k) => (why[k] = (why[k] || 0) + 1);
  // one vertex-coloured mesh per slice for the solid pieces and one for the lamp faces: two draw calls a slice
  const solidMat = S.solid ||= clipped(new THREE.MeshLambertMaterial({ vertexColors: true }));
  const glowMat = S.glow ||= clipped(new THREE.MeshBasicMaterial({ vertexColors: true }));
  const put = (mat, g, z) => {
    const c = mat.color || new THREE.Color(0x888888), n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const out = mat.isMeshBasicMaterial ? glowMat : solidMat, key = out.uuid + '|' + Math.floor(z / SLICE);
    (buckets.get(key) || buckets.set(key, [out, []]).get(key))[1].push(g); added++;
  };
  const box = (mat, c, s) => { const g = new THREE.BoxGeometry(s[0], s[1], s[2]); g.translate(c[0], c[1], c[2]); put(mat, g, c[2]); };
  // a cylinder along an axis ('x', 'y' or 'z')
  const cyl = (mat, c, r, len, axis, seg = 8) => {
    const g = new THREE.CylinderGeometry(r, r, len, seg, 1, true);
    if (axis === 'x') g.rotateZ(Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2);
    g.translate(c[0], c[1], c[2]); put(mat, g, c[2]);
  };

  // ---- ray casts against the level's own boxes (the physics world is not stepped yet at build time)
  const ray = (o, d, max = 80) => {
    let best = max;
    for (const b of solids) {
      let t0 = 0, t1 = best, ok = true;
      for (let a = 0; a < 3 && ok; a++) {
        if (Math.abs(d[a]) < 1e-9) { if (o[a] < b.min[a] || o[a] > b.max[a]) ok = false; continue; }
        let ta = (b.min[a] - o[a]) / d[a], tb = (b.max[a] - o[a]) / d[a];
        if (ta > tb) [ta, tb] = [tb, ta];
        t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) ok = false;
      }
      if (ok && t0 < best) best = t0;
    }
    return best;
  };
  // keep clear of everything else the level placed: props, machines, signs, lamps, doors, switches
  const clear = [...(world.keepClear || []), ...extraClear];
  for (const o of world.scene.children) {
    const p = o.position; if (p.x === 0 && p.y === 0 && p.z === 0) continue;
    if (o.isMesh || o.isGroup || o.isLOD || o.isLight) clear.push([p.x, p.y, p.z]);
  }
  for (const e of world.entities) { const p = e.pos || e.position; if (p && typeof p.x === 'number') clear.push([p.x, p.y, p.z]); }
  const near = (x, y, z, r) => { for (const c of clear) if (Math.abs(c[0] - x) < r && Math.abs(c[2] - z) < r && Math.abs(c[1] - y) < r + 1.5) return true; return false; };

  const plain = (t) => (SURF[t]?.portalable && t !== 'white' && t !== 'wfloor') || t === 'glass' || t === 'light' || t === 'hazard' || (t || '').startsWith('line_');

  // Test-chamber walls (they take portals): panel columns between pale lips and dark gaps every ~4 m, a ledge
  // band every 4 m up tall walls, and a recessed light strip in a grey housing under the ceiling. All of it is
  // cut away round an open portal (see CLIP).
  function whiteWall(P, S3, L0, L1, y0, top, ceilY, face, open) {
    const len = L1 - L0, ctr = (L0 + L1) / 2, h = top - y0;
    const n = Math.max(0, Math.round(len / 4) - 1);
    for (let i = 1; i <= n; i++) {
      const u = L0 + (len * i) / (n + 1);
      if (!open(u)) continue;
      box(S.gap, P(u, y0 + h / 2, 0.012), S3(0.07, h, 0.024));
      box(S.lip, P(u - 0.075, y0 + h / 2, 0.022), S3(0.05, h, 0.044));
      box(S.lip, P(u + 0.075, y0 + h / 2, 0.022), S3(0.05, h, 0.044));
    }
    for (let y = y0 + 4; y < top - 1.2; y += 4) {
      box(S.lip, P(ctr, y, 0.03), S3(len, 0.08, 0.06)); box(S.gap, P(ctr, y - 0.06, 0.012), S3(len, 0.04, 0.024));
    }
    if (ceilY !== null && ceilY - top < 0.05 && h > 3) {
      box(S.housing, P(ctr, top - 0.2, 0.06), S3(len - 0.1, 0.22, 0.12));
      box(S.strip, P(ctr, top - 0.24, 0.125), S3(len - 0.3, 0.07, 0.01));
    }
    box(S.lip, P(ctr, y0 + 0.06, 0.02), S3(len, 0.12, 0.04));
  }

  for (const s of solids) {
    if (plain(s.type)) { note('plain:' + s.type); continue; }
    const size = [0, 1, 2].map(a => s.max[a] - s.min[a]);
    const [sx, sy, sz] = size;
    // ------------------------------------------------ walls
    if (sy >= 2.2 && Math.min(sx, sz) <= 1.2 && Math.max(sx, sz) >= 1.6) {
      const ax = sx < sz ? 0 : 2, along = 2 - ax;          // ax: the wall's thin axis; along: its length
      for (const side of [-1, 1]) {
        const face = side < 0 ? s.min[ax] : s.max[ax];
        const L0 = s.min[along], L1 = s.max[along];
        const P = (u, y, out) => { const p = [0, y, 0]; p[ax] = face + side * out; p[along] = u; return p; };
        const S3 = (lenAlong, h, depth) => { const v = [0, h, 0]; v[ax] = depth; v[along] = lenAlong; return v; };
        // does this face look into the level? (open in front, with something to see further out)
        const dir = [0, 0, 0]; dir[ax] = side;
        // walls can run down past the floor (pit linings): look for open space at a few heights
        let y1 = null, free = 0, mid = (L0 + L1) / 2;
        probe: for (const f of [0.5, 0.3, 0.7, 0.15, 0.85]) for (const h of [1.3, 2.8, 4.3, 6, 8, 11]) {
          const y = s.min[1] + h, u = L0 + (L1 - L0) * f; if (y > s.max[1] - 0.2) break;
          free = ray(P(u, y, 0.02), dir);
          if (free >= 0.9) { y1 = y; mid = u; break probe; }
        }
        if (y1 === null || free >= 80) { note(y1 === null ? 'blocked' : 'outside'); continue; }
        note('face');
        const open = (u) => ray(P(u, y1, 0.02), dir) > 0.5;      // columns and machines stand against some walls
        // the floor at the foot of the face, and the ceiling over its top
        const down = ray(P(mid, y1, 0.35), [0, -1, 0], y1 - s.min[1] + 0.3);
        const floorY = down < y1 - s.min[1] + 0.3 ? y1 - down : null;
        const up = ray(P(mid, s.max[1] - 0.6, 0.35), [0, 1, 0], 3);
        const ceilY = up < 3 ? s.max[1] - 0.6 + up : null;
        const len = L1 - L0, ctr = (L0 + L1) / 2;
        const ribTop = Math.min(s.max[1], (floorY ?? s.min[1]) + 9);
        // kick plate
        const floorAt = (u) => { const d = ray(P(u, y1, 0.35), [0, -1, 0], y1 - s.min[1] + 0.3); return y1 - d; };
        if (s.type !== 'white' && floorY !== null && Math.abs(floorAt(L0 + 0.5) - floorY) < 0.05 && Math.abs(floorAt(L1 - 0.5) - floorY) < 0.05) box(M.trim, P(ctr, floorY + 0.12, 0.025), S3(len, 0.24, 0.05));
        const y0 = floorY ?? s.min[1];
        if (ribTop - y0 < 2.2) continue;
        if (s.type === 'white' || s.type === 'wfloor') { whiteWall(P, S3, L0, L1, y0, s.max[1], ceilY, face, open); continue; }
        // crown trim where the wall meets the ceiling
        if (ceilY !== null && ceilY - s.max[1] < 0.05) box(M.trim, P(ctr, s.max[1] - 0.09, 0.035), S3(len, 0.18, 0.07));
        // ribs every 3-4 m (never on the ends, never over a prop or sign)
        const n = Math.floor(len / 3.6);
        const ribs = [];
        for (let i = 1; i <= n; i++) {
          const u = L0 + (len * i) / (n + 1);
          if (near(...P(u, y0 + 1.4, 0), 0.9) || !open(u)) continue;
          ribs.push(u);
          box(M.trim, P(u, (y0 + ribTop) / 2, 0.05), S3(0.18, ribTop - y0, 0.1));
          box(S.steel, P(u, y0 + 0.35, 0.11), S3(0.26, 0.12, 0.04));                   // base plate
        }
        // conduit along the top, on brackets at the ribs
        const pipeY = Math.min(ribTop, s.max[1]) - 0.45;
        if (pipeY - y0 > 2.4 && len > 2.5) {
          const pc = P(ctr, pipeY, 0.2), r = 0.055 + hash(face, ctr) * 0.03;
          cyl(hash(ctr, face, 1) < 0.5 ? S.steel : M.dark, pc, r, len - 0.1, along === 0 ? 'x' : 'z');
          if (hash(ctr, face, 2) < 0.5) cyl(S.cable, P(ctr, pipeY + 0.16, 0.13), 0.025, len - 0.1, along === 0 ? 'x' : 'z', 6);
          for (const u of ribs) box(S.steel, P(u, pipeY, 0.12), S3(0.08, 0.2, 0.24));
        }
        // a fixture every 5-7 m, chosen by position
        for (let u = L0 + 2.4; u < L1 - 1.2; u += 5 + hash(u, face) * 2) {
          if (ribs.some(r => Math.abs(r - u) < 0.6) || near(...P(u, y0 + 1.4, 0), 1.3) || !open(u - 0.4) || !open(u + 0.4)) continue;
          const k = hash(u, face, 3), y = y0 + 1.5;
          if (k < 0.22) {                                       // junction box with a conduit down to the floor
            box(S.steel, P(u, y, 0.08), S3(0.34, 0.44, 0.16)); box(M.trim, P(u, y, 0.165), S3(0.28, 0.36, 0.01));
            cyl(M.dark, P(u, (y0 + y) / 2 - 0.1, 0.06), 0.025, y - y0 - 0.2, 'y', 6);
          } else if (k < 0.42) {                                // vent grille
            box(M.dark, P(u, y + 0.9, 0.02), S3(0.7, 0.42, 0.04));
            for (let j = 0; j < 4; j++) box(M.trim, P(u, y + 0.75 + j * 0.1, 0.045), S3(0.64, 0.025, 0.03));
          } else if (k < 0.56) {                                // fire point
            box(S.red, P(u, y - 0.1, 0.09), S3(0.3, 0.62, 0.18)); box(M.trim, P(u, y - 0.1, 0.185), S3(0.22, 0.5, 0.01));
          } else if (k < 0.72) {                                // caution plate
            box(S.yellow, P(u, y + 0.2, 0.01), S3(0.6, 0.3, 0.02)); box(M.dark, P(u, y + 0.2, 0.022), S3(0.5, 0.06, 0.01));
          } else if (k < 0.86 && pipeY - y0 > 2.4) {            // cable drop from the conduit
            cyl(S.cable, P(u, (y + pipeY) / 2, 0.2), 0.03, pipeY - y, 'y', 6);
            box(S.steel, P(u, y - 0.05, 0.12), S3(0.22, 0.3, 0.14));
          }
        }
      }
      continue;
    }
    // ------------------------------------------------ horizontal slabs
    if (sx < 1.6 || sz < 1.6) continue;          // slabs, and thick floor blocks beside pits
    const cx = (s.min[0] + s.max[0]) / 2, cz = (s.min[2] + s.max[2]) / 2;
    // underside: a ceiling if there is a floor some way below
    const below = ray([cx, s.min[1] - 0.02, cz], [0, -1, 0], 40);
    if (below >= 2.9 && below < 40) {
      const across = sx < sz ? 0 : 2, run = 2 - across;          // beams span the short way, repeat along the long way
      const n = Math.max(1, Math.floor((s.max[run] - s.min[run]) / 4));
      const y = s.min[1];
      // a ventilation duct along the room on hangers, off to one side, in rooms tall and wide enough
      const width = s.max[across] - s.min[across], runLen = s.max[run] - s.min[run];
      if (below > 4.2 && width > 5 && runLen > 4 && hash(cx, cz, 8) < 0.7) {
        const side = hash(cx, cz, 9) < 0.5 ? 0.27 : 0.73, dc = [0, y - 0.62, 0];
        dc[across] = s.min[across] + width * side; dc[run] = (s.min[run] + s.max[run]) / 2;
        const ds = [0, 0.4, 0]; ds[across] = 0.62; ds[run] = runLen - 0.8;
        if (!near(dc[0], dc[1], dc[2], 0.6)) {
          box(S.steel, dc, ds);
          for (let i = 0; i <= Math.floor(runLen / 2.5); i++) {          // seams every 2.5 m and a hanger at each
            const u = s.min[run] + 0.6 + i * 2.5; if (u > s.max[run] - 0.6) break;
            const sc = dc.slice(); sc[run] = u; const ss = [0, 0.44, 0]; ss[across] = 0.66; ss[run] = 0.05; box(M.trim, sc, ss);
            const hc = dc.slice(); hc[1] = y - 0.21; hc[run] = u; box(M.dark, hc, [0.04, 0.42, 0.04]);
          }
        }
      }
      for (let i = 0; i <= n; i++) {
        const u = s.min[run] + 0.6 + (s.max[run] - s.min[run] - 1.2) * (i / n);
        const c = [0, y - 0.14, 0]; c[across] = (s.min[across] + s.max[across]) / 2; c[run] = u;
        const sz3 = [0, 0.28, 0]; sz3[across] = s.max[across] - s.min[across]; sz3[run] = 0.22;
        box(M.trim, c, sz3);
        // a light fitting in every other bay
        if (i < n && i % 2 === 0 && below > 3.2) {
          const f = [0, y - 0.07, 0]; f[across] = (s.min[across] + s.max[across]) / 2; f[run] = u + (s.max[run] - s.min[run] - 1.2) / n / 2;
          if (!near(f[0], f[1] - 1, f[2], 0.8)) {
            const fs = [0, 0.1, 0]; fs[across] = Math.min(1.4, sz3[across] * 0.4); fs[run] = 0.34;
            box(M.trim, f, fs);
            const ls = [0, 0.02, 0]; ls[across] = fs[across] - 0.1; ls[run] = 0.22; const lc = f.slice(); lc[1] -= 0.06;
            box(hash(f[0], f[2], 4) < deadChance ? dead : lit, lc, ls);
          }
        }
      }
    }
    // top: a floor if it is open above (panel seams, now and then a drain)
    // (with a roof somewhere over it: the top of a roof is not a floor)
    const above = ray([cx, s.max[1] + 0.02, cz], [0, 1, 0], 40);
    if (above >= 2.2 && above < 40 && s.type !== 'dark' && s.type !== 'wfloor' && s.type !== 'white') {
      const y = s.max[1] + 0.004;
      for (let x = Math.ceil(s.min[0] / 2) * 2; x < s.max[0] - 0.3; x += 2) if (x > s.min[0] + 0.3) box(M.dark, [x, y, cz], [0.03, 0.008, sz]);
      for (let z = Math.ceil(s.min[2] / 2) * 2; z < s.max[2] - 0.3; z += 2) if (z > s.min[2] + 0.3) box(M.dark, [cx, y, z], [sx, 0.008, 0.03]);
      if (sx * sz > 24 && hash(cx, cz, 5) < 0.5) {
        const gx = cx + (hash(cx, cz, 6) - 0.5) * (sx - 2), gz = cz + (hash(cx, cz, 7) - 0.5) * (sz - 2);
        if (!near(gx, y + 0.5, gz, 1.2)) {
          box(S.grate, [gx, y + 0.002, gz], [0.6, 0.01, 0.6]);
          for (let j = -2; j <= 2; j++) box(M.dark, [gx + j * 0.1, y + 0.006, gz], [0.03, 0.006, 0.52]);
        }
      }
    }
  }

  // merge per material and slice
  for (const [mat, geos] of buckets.values()) {
    const merged = mergeGeometries(geos, false); geos.forEach(g => g.dispose());
    if (!merged) continue;
    merged.computeBoundingSphere();
    const mesh = new THREE.Mesh(merged, mat);
    mesh.matrixAutoUpdate = false; mesh.receiveShadow = true; mesh.castShadow = false;
    mesh.userData.detail = true;
    mesh.onBeforeRender = () => syncClip(game);
    world.scene.add(mesh); mesh.updateMatrixWorld(true); world.addChunk(mesh);
  }
  world.solids = null; world.keepClear = null;
  return { added, meshes: buckets.size, why };
}
