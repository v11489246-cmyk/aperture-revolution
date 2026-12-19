// Folds dist-single/ (one JS bundle + one CSS file) into release/aperture-revolution.html:
// a single file that runs offline by double-clicking it - no server, no install.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';

const dir = 'dist-single';
let html = readFileSync(`${dir}/index.html`, 'utf8');
const assets = readdirSync(`${dir}/assets`);
for (const f of assets) {
  const body = readFileSync(`${dir}/assets/${f}`, 'utf8');
  if (f.endsWith('.js')) {
    const re = new RegExp(`<script[^>]*src="\\./assets/${f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*></script>`);
    // a literal "</script" inside the code would end the inline tag early
    html = html.replace(re, () => `<script type="module">${body.replace(/<\/script/gi, '<\\/script')}</script>`);
  } else if (f.endsWith('.css')) {
    const re = new RegExp(`<link[^>]*href="\\./assets/${f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>`);
    html = html.replace(re, () => `<style>${body}</style>`);
  }
}
if (/src="\.\/assets\/|href="\.\/assets\//.test(html)) throw new Error('an asset was not inlined');
mkdirSync('release', { recursive: true });
writeFileSync('release/aperture-revolution.html', html);
console.log(`release/aperture-revolution.html  ${(html.length / 1048576).toFixed(2)} MB`);
