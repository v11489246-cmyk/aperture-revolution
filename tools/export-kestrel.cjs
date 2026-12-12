// Exports the KESTREL companion model (built procedurally by src/companion.js) to a binary glTF:
// src/assets/models/kestrel.glb. Runs the real model builder in a headless browser through the
// Vite dev server, so the GLB matches what the game draws.
// Usage: node tools/export-kestrel.cjs   (starts and stops its own dev server on port 5199)
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

(async () => {
  const root = path.resolve(__dirname, '..');
  const vite = spawn('npx', ['vite', '--port', '5199', '--strictPort'], { cwd: root, stdio: 'ignore', detached: true });
  vite.on('exit', (c) => { if (c) { console.error('vite dev server exited with code', c); process.exit(1); } });
  // wait until the dev server answers
  for (let i = 0; i < 60; i++) { try { await fetch('http://localhost:5199/tools/blank.html'); break; } catch { await new Promise((r) => setTimeout(r, 500)); } }
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto('http://localhost:5199/tools/blank.html');
    const result = await page.evaluate(async () => {
      
      const { makeCompanionModel } = await import('/src/companion.js');
      const { GLTFExporter } = await import('/node_modules/three/examples/jsm/exporters/GLTFExporter.js');
      const parts = makeCompanionModel();
      const root = parts.root; root.name = 'KESTREL';
      root.updateMatrixWorld(true);
      let tris = 0, meshes = 0;
      root.traverse((o) => { if (o.isMesh) { meshes++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
      const buf = await new GLTFExporter().parseAsync(root, { binary: true, onlyVisible: false });
      return { bytes: Array.from(new Uint8Array(buf)), tris: Math.round(tris), meshes };
    });
    const out = path.join(root, 'src/assets/models/kestrel.glb');
    fs.writeFileSync(out, Buffer.from(result.bytes));
    console.log(`wrote ${out}: ${result.bytes.length} bytes, ${result.meshes} meshes, ${result.tris} triangles`);
  } finally { await browser.close(); try { process.kill(-vite.pid); } catch {} }
})().catch((e) => { console.error(e.message); process.exit(1); });
