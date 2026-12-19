// Render a preview screenshot of every model in the underground library, loading the exported .glb
// files with three.js's GLTFLoader in a real browser (so a preview proves the file loads):
//   node tools/models/preview.cjs [folder ...]
// Writes <name>.png next to each .glb and a contact sheet per folder to tools/models/sheets/<folder>.png.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..', '..');
const LIB = path.join(ROOT, 'public', 'models', 'underground_aperture');
const only = process.argv.slice(2);
const TYPES = { '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.json': 'application/json', '.html': 'text/html' };

const page = `<!doctype html><html><body style="margin:0;background:#20262b">
<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>
<script type="module">
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const W = 384, H = 288;
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); document.body.appendChild(r.domElement);
r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x2a3036);
scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x3a3328, 0.9));
const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(4, 7, 6); scene.add(key);
const grid = new THREE.GridHelper(40, 40, 0x48525a, 0x353d44); scene.add(grid);
const cam = new THREE.PerspectiveCamera(35, W / H, 0.01, 500);
const loader = new GLTFLoader();
window.render = async (url) => {
  const g = await loader.loadAsync(url);
  const o = g.scene; scene.add(o);
  if (g.animations.length) { const mx = new THREE.AnimationMixer(o); for (const c of g.animations) mx.clipAction(c).play(); mx.update(0.37); }
  const bb = new THREE.Box3().setFromObject(o), s = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
  grid.position.y = bb.min.y;
  const d = Math.max(s.x, s.y, s.z) * 1.55 + 0.3;
  cam.position.set(c.x + d * 0.72, c.y + d * 0.5, c.z + d * 0.92); cam.lookAt(c); cam.near = d / 100; cam.far = d * 10; cam.updateProjectionMatrix();
  r.render(scene, cam);
  scene.remove(o);
  let tris = 0, meshes = 0; o.traverse(m => { if (m.isMesh) { meshes++; tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; } });
  return { tris, meshes, anims: g.animations.length, size: s.toArray().map(v => +v.toFixed(2)) };
};
window.ready = true;
</script></body></html>`;

const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(page); }
  const f = path.join(ROOT, u);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});

(async () => {
  await new Promise(r => server.listen(0, r));
  const port = server.address().port;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist'] });
  const pg = await browser.newPage({ viewport: { width: 384, height: 288 } });
  const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto(`http://localhost:${port}/`); await pg.waitForFunction(() => window.ready);
  const manifest = JSON.parse(fs.readFileSync(path.join(LIB, 'manifest.json')));
  const report = {};
  const byFolder = {};
  for (const m of Object.values(manifest.models)) {
    if (only.length && !only.includes(m.folder)) continue;
    const info = await pg.evaluate((u) => window.render(u), `/public/models/underground_aperture/${m.file}`);
    const png = path.join(LIB, m.folder, m.name + '.png');
    await pg.locator('canvas').screenshot({ path: png });
    report[m.name] = info; (byFolder[m.folder] ||= []).push(m.name);
    process.stdout.write(`${m.file} loaded: ${info.meshes} meshes, ${info.tris} tris, ${info.anims} anims\n`);
  }
  // contact sheets (for review)
  const sheets = path.join(__dirname, 'sheets'); fs.mkdirSync(sheets, { recursive: true });
  for (const [folder, names] of Object.entries(byFolder)) {
    const imgs = names.map(n => 'data:image/png;base64,' + fs.readFileSync(path.join(LIB, folder, n + '.png')).toString('base64'));
    const cols = 4, rows = Math.ceil(imgs.length / cols);
    const sp = await browser.newPage({ viewport: { width: cols * 384, height: rows * 308 } });
    await sp.setContent(`<body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(${cols},384px);font:12px sans-serif;color:#ddd">${imgs.map((s, i) => `<div><img src="${s}" width=384 height=288><div style="height:20px">${names[i]}</div></div>`).join('')}</body>`);
    await sp.screenshot({ path: path.join(sheets, folder + '.png') }); await sp.close();
  }
  fs.writeFileSync(path.join(LIB, 'preview-report.json'), JSON.stringify({ errors: errs, models: report }, null, 1));
  console.log('errors:', errs.join('\n') || 'none');
  await browser.close(); server.close();
})();
