// Single-file build: everything (game, art generators, sounds and the game
// server itself) inlined into one HTML file you can open in a browser.
//   npm run build:html   ->   dist-html/sublevel.html
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { viteSingleFile } from 'vite-plugin-singlefile';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const shim = (n) => here('./src/offline/shims/' + n);
// Node modules used by server/index.js -> in-page stand-ins (also used by the
// normal build, which only loads the in-page server in the single-file build)
export const nodeShims = [
  { find: /^node:fs$/, replacement: shim('node.js') },
  { find: /^node:path$/, replacement: shim('path.js') },
  { find: /^node:crypto$/, replacement: shim('crypto.js') },
  { find: /^node:url$/, replacement: shim('url.js') },
  { find: /^node:https?$/, replacement: shim('http.js') },
  { find: /^ws$/, replacement: shim('ws.js') },
];
export default defineConfig({
  root: here('.'),
  publicDir: false,
  base: './',
  define: { 'import.meta.env.VITE_OFFLINE': '"1"' },
  resolve: { alias: nodeShims },
  plugins: [viteSingleFile({ removeViteModuleLoader: true })],
  build: { outDir: here('../dist-html'), emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 5000, assetsInlineLimit: 1e9 },
});
