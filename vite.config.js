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

export default ({ mode }) => ({
  base: './',
  plugins: [deviceGlb],
  build: mode === 'single'
    ? { outDir: 'dist-single', cssCodeSplit: false, assetsInlineLimit: Infinity, modulePreload: false,
        chunkSizeWarningLimit: 8000, rollupOptions: { output: { inlineDynamicImports: true } } }
    : { chunkSizeWarningLimit: 4000 },
});
