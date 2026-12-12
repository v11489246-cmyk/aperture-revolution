// Packs the library models the game uses into src/assets/library/ (bundled into the build by
// vite.config.js as 'virtual:library'). gltfpack quantises and meshopt-compresses each GLB
// (about a quarter of the size); node names, animations and extras (collision) are kept.
// Models with a LOD1 use it in game: they are seen from a distance in big underground rooms.
//   node tools/models/pack.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const LIB = path.join(root, 'public/models/underground_aperture'), OUT = path.join(root, 'src/assets/library');
const IN_GAME = JSON.parse(fs.readFileSync(path.join(root, 'tools/models/ingame.json'), 'utf8'));
const man = JSON.parse(fs.readFileSync(path.join(LIB, 'manifest.json'), 'utf8')).models;
const bin = path.join(root, 'node_modules/.bin/gltfpack');
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (f.endsWith('.glb')) fs.rmSync(path.join(OUT, f));
const index = {};
let total = 0;
for (const name of IN_GAME.models) {
  const m = man[name]; if (!m) throw new Error('not in library: ' + name);
  const useLod = m.lod1 && !IN_GAME.fullDetail.includes(name);
  const src = path.join(LIB, useLod ? m.lod1.file : m.file), dst = path.join(OUT, name + '.glb');
  execFileSync(bin, ['-i', src, '-o', dst, '-cc', '-kn', '-ke', '-km'], { stdio: 'pipe' });
  const col = path.join(LIB, m.file.replace(/\.glb$/, '.collision.json'));
  index[name] = { size: m.size, tris: useLod ? m.lod1.tris : m.tris, collision: fs.existsSync(col) ? JSON.parse(fs.readFileSync(col, 'utf8')) : [], animations: m.animations, folder: m.folder };
  total += fs.statSync(dst).size;
}
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index));
console.log(`packed ${IN_GAME.models.length} models, ${Math.round(total / 1024)} KB`);
