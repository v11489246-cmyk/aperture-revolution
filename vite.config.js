// Relative asset paths so the build runs from any folder or host (including a hosted artifact).
// The device model is embedded as a lazily loaded base64 chunk ('virtual:device-glb'), because
// some hosts (such as artifact pages) don't serve .glb files.
// `vite build --mode single` makes one self-contained bundle in dist-single/ that
// tools/inline-single.mjs folds into a single offline HTML file (npm run build:single).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const GLB = fileURLToPath(new URL('./src/assets/models/device.glb', import.meta.url));
const deviceGlb = {
  name: 'device-glb',
  resolveId(id) { return id === 'virtual:device-glb' ? '\0virtual:device-glb' : null; },
  load(id) {
    if (id !== '\0virtual:device-glb') return null;
    this.addWatchFile(GLB);
    return `export default ${JSON.stringify(readFileSync(GLB).toString('base64'))};`;
  },
};

// The supplied cube and sentry meshes (src/assets/models/<name>.bin, made by tools/convert-stl.mjs)
// are small, so they're embedded in the main bundle as base64: 'virtual:mesh/cube', 'virtual:mesh/sentry'.
const meshBin = {
  name: 'mesh-bin',
  resolveId(id) { return id.startsWith('virtual:mesh/') ? '\0' + id : null; },
  load(id) {
    if (!id.startsWith('\0virtual:mesh/')) return null;
    const file = fileURLToPath(new URL(`./src/assets/models/${id.slice('\0virtual:mesh/'.length)}.bin`, import.meta.url));
    this.addWatchFile(file);
    return `export default ${JSON.stringify(readFileSync(file).toString('base64'))};`;
  },
};

// The underground model library (src/assets/library/*.glb, packed by tools/models/pack.mjs): one lazily
// loaded chunk, 'virtual:library' = { models: { name: base64 GLB }, index: index.json }.
const LIBDIR = fileURLToPath(new URL('./src/assets/library/', import.meta.url));
const libraryGlb = {
  name: 'library-glb',
  resolveId(id) { return id === 'virtual:library' ? '\0virtual:library' : null; },
  load(id) {
    if (id !== '\0virtual:library') return null;
    const index = JSON.parse(readFileSync(LIBDIR + 'index.json', 'utf8')), models = {};
    for (const name of Object.keys(index)) { const f = LIBDIR + name + '.glb'; this.addWatchFile(f); models[name] = readFileSync(f).toString('base64'); }
    return `export default ${JSON.stringify({ models, index })};`;
  },
};

export default ({ mode }) => ({
  base: './',
  plugins: [deviceGlb, meshBin, libraryGlb],
  build: mode === 'single'
    ? { outDir: 'dist-single', cssCodeSplit: false, assetsInlineLimit: Infinity, modulePreload: false,
        chunkSizeWarningLimit: 8000, rollupOptions: { output: { inlineDynamicImports: true } } }
    : { chunkSizeWarningLimit: 4000 },
});
