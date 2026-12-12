// The underground model library in game. tools/models/pack.mjs compresses the models listed in
// tools/models/ingame.json into src/assets/library/; vite.config.js bundles them as the lazily loaded
// 'virtual:library' (base64 GLBs plus index.json with sizes and collision primitives).
//
// loadLibrary() parses them once (awaited by main.loadChamber before a chamber that uses them).
// libModel(name) then returns a clone that shares geometry and materials with every other copy.
// Materials are converted to the game's Lambert materials (one per library material name), keeping the
// baked vertex colours, so a room full of machinery still compiles a handful of shader programs.
// Builder.decor('lib:<name>', ...) places one; static ones are merged with the chamber's other props,
// animated ones get an AnimationMixer that the world ticks (world.mixers).
import * as THREE from 'three';

let lib = null, loading = null;
const MATS = new Map();

function lambert(src) {
  let m = MATS.get(src.name);
  if (m) return m;
  m = new THREE.MeshLambertMaterial({
    color: src.color, vertexColors: true, emissive: src.emissive, emissiveIntensity: src.emissiveIntensity,
    transparent: src.transparent, opacity: src.opacity, depthWrite: src.depthWrite, side: src.side,
  });
  m.name = 'lib:' + src.name;
  MATS.set(src.name, m);
  return m;
}

export function libraryReady() { return !!lib; }
export function libraryNames() { return lib ? Object.keys(lib) : []; }

export async function loadLibrary() {
  if (lib) return lib;
  if (loading) return loading;
  loading = (async () => {
    const [{ GLTFLoader }, { MeshoptDecoder }, { default: data }] = await Promise.all([
      import('three/examples/jsm/loaders/GLTFLoader.js'), import('three/examples/jsm/libs/meshopt_decoder.module.js'), import('virtual:library')]);
    await MeshoptDecoder.ready;
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const out = {};
    await Promise.all(Object.entries(data.models).map(async ([name, b64]) => {
      const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
      const gltf = await loader.parseAsync(bin.buffer, '');
      const root = gltf.scene;
      root.traverse(o => {
        if (!o.isMesh) return;
        o.material = lambert(o.material);
        o.userData.sharedGeo = true;   // world.dispose leaves the library's geometry alone
        o.castShadow = !o.material.transparent; o.receiveShadow = true;
      });
      out[name] = { root, clips: gltf.animations, info: data.index[name] };
    }));
    lib = out;
    return lib;
  })();
  return loading;
}

// does a chamber definition place library models?
export function usesLibrary(def) {
  return def.ops.some(o => o[0] === 'decor' && typeof o[1] === 'string' && o[1].startsWith('lib:')) || def.ops.some(o => o[0] === 'dressing');
}

// A placed copy. Static models come back as a flat group of meshes (so the builder can batch them);
// animated ones keep their node tree and carry userData.clips for the mixer.
export function libModel(name) {
  if (!lib) throw new Error('model library not loaded (lib:' + name + ')');
  const e = lib[name];
  if (!e) throw new Error('Unknown library model: ' + name);
  if (e.clips.length) {
    const r = e.root.clone(true);
    r.userData.clips = e.clips;
    r.userData.libName = name;
    return r;
  }
  if (!e.flat) {
    // bake node transforms into a list of [geometry, material] once; every copy reuses them
    e.root.updateMatrixWorld(true);
    e.flat = [];
    e.root.traverse(o => { if (o.isMesh) { const g = toFloat(o.geometry).applyMatrix4(o.matrixWorld); g.userData.shared = true; e.flat.push([g, o.material]); } });
  }
  const g = new THREE.Group();
  for (const [geo, mat] of e.flat) { const m = new THREE.Mesh(geo, mat); m.userData.sharedGeo = true; m.castShadow = !mat.transparent; m.receiveShadow = true; g.add(m); }
  g.userData.libName = name;
  return g;
}

// The packed meshes are quantised (16-bit positions, 8-bit normals and colours, scaled back by the node
// transform). Before transforms are baked in, and so merged props all share one layout, expand every
// attribute to plain floats.
function toFloat(src) {
  const g = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(src.attributes)) {
    if (k === 'uv') continue;
    const n = a.itemSize, out = new Float32Array(a.count * n);
    for (let i = 0; i < a.count; i++) for (let c = 0; c < n; c++) out[i * n + c] = a.getComponent(i, c);
    g.setAttribute(k, new THREE.BufferAttribute(out, n));
  }
  if (!g.attributes.color) { const c = new Float32Array(g.attributes.position.count * 3).fill(1); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  if (g.attributes.color.itemSize === 4) {   // drop alpha so every merged colour attribute is RGB
    const a = g.attributes.color, c = new Float32Array(a.count * 3);
    for (let i = 0; i < a.count; i++) { c[i * 3] = a.getX(i); c[i * 3 + 1] = a.getY(i); c[i * 3 + 2] = a.getZ(i); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  }
  g.setIndex(src.index ? Array.from(src.index.array) : null);
  return g;
}

export function libInfo(name) { return lib?.[name]?.info || null; }
