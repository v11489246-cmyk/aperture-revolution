// Export the underground model library: node tools/models/export.mjs [folder ...]
// For every model in tools/models/catalog/*.mjs it writes, under public/models/underground_aperture/<folder>/:
//   <name>.glb              the game-ready model (one mesh per material per moving part, shared materials,
//                           baked vertex-colour grime, animations where the model moves, extras: collision)
//   <name>_lod1.glb         a lighter version without small detail parts (models over 1500 triangles)
//   <name>.collision.json   low-cost collision primitives (boxes / cylinders) in model space
// and a manifest.json for the whole library (read by the game's loader and by tools/models/inspect.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { THREE, Kit, assemble } from './lib.mjs';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

// GLTFExporter writes binary through FileReader, which Node does not have
globalThis.FileReader ||= class { readAsArrayBuffer(b) { b.arrayBuffer().then(r => { this.result = r; this.onloadend?.(); this.onload?.({ target: this }); }); }
  readAsDataURL(b) { b.arrayBuffer().then(r => { this.result = 'data:application/octet-stream;base64,' + Buffer.from(r).toString('base64'); this.onloadend?.(); this.onload?.({ target: this }); }); } };

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(here, '..', '..', 'public', 'models', 'underground_aperture');
const only = process.argv.slice(2);

const tris = (obj) => { let t = 0; obj.traverse(o => { if (o.isMesh) t += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return t; };
const r3 = (v) => v.toArray().map(x => +x.toFixed(3));

async function toGLB(root, animations) {
  const ex = new GLTFExporter();
  return new Promise((res, rej) => ex.parse(root, (b) => res(Buffer.from(b)), rej, { binary: true, animations, onlyVisible: true }));
}

const catalogs = fs.readdirSync(path.join(here, 'catalog')).filter(f => f.endsWith('.mjs')).sort();
const manifest = fs.existsSync(path.join(ROOT, 'manifest.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'))) : { models: {} };
let n = 0;
for (const file of catalogs) {
  const cat = (await import(path.join(here, 'catalog', file))).default;
  for (const [folder, models] of Object.entries(cat)) {
    if (only.length && !only.includes(folder)) continue;
    const dir = path.join(ROOT, folder); fs.mkdirSync(dir, { recursive: true });
    for (const [name, def] of Object.entries(models)) {
      const k = new Kit(name);
      const out = def.build(k) || {};
      const animations = out.animations || [];
      const root = assemble(k, { grime: def.grime ?? 0.5, seed: n + 1 });
      const bb = new THREE.Box3().setFromObject(root), size = bb.getSize(new THREE.Vector3());
      const colliders = k.colliders.length ? k.colliders : (def.collision === 'none' ? [] : [{ type: 'box', min: r3(bb.min), max: r3(bb.max) }]);
      root.userData = { library: 'underground_aperture', folder, collision: colliders, use: def.use || '' };
      const t0 = tris(root);
      fs.writeFileSync(path.join(dir, name + '.glb'), await toGLB(root, animations));
      let lod1 = null;
      const hasDetail = Object.values(k.nodes).some(nd => Object.values(nd.parts).some(p => p.detail.length));
      if (t0 > 1500 && hasDetail) {
        const lr = assemble(k, { grime: def.grime ?? 0.5, seed: n + 1, lod: 1 }); lr.userData = root.userData;
        fs.writeFileSync(path.join(dir, name + '_lod1.glb'), await toGLB(lr, animations));
        lod1 = { file: `${folder}/${name}_lod1.glb`, tris: tris(lr) };
      }
      fs.writeFileSync(path.join(dir, name + '.collision.json'), JSON.stringify({ model: name, units: 'm', colliders }, null, 1));
      const mats = new Set(); root.traverse(o => { if (o.isMesh) mats.add(o.material.name); });
      manifest.models[name] = { name, folder, file: `${folder}/${name}.glb`, title: def.title || name, desc: def.desc, use: def.use || '',
        size: r3(size), tris: t0, materials: [...mats], nodes: Object.keys(k.nodes).filter(x => x !== 'root'), animations: animations.map(a => a.name),
        collision: colliders.length ? `${colliders.length} primitive${colliders.length > 1 ? 's' : ''}` : 'none (decor, no collision)', lod1, interactive: def.interactive || '' };
      n++;
      process.stdout.write(`${folder}/${name} ${Math.round(t0)} tris ${size.toArray().map(v => v.toFixed(2)).join('x')}${lod1 ? ' +lod1 ' + Math.round(lod1.tris) : ''}\n`);
    }
  }
}
fs.mkdirSync(ROOT, { recursive: true });
manifest.generated = 'tools/models/export.mjs'; manifest.count = Object.keys(manifest.models).length;
fs.writeFileSync(path.join(ROOT, 'manifest.json'), JSON.stringify(manifest, null, 1));
console.log(`exported ${n} models (${manifest.count} in manifest)`);
