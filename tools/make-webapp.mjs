// Builds webapp/: the installable web app version of the game (one HTML file plus a web app
// manifest, icons and an offline service worker). It is what the Quest app (an APK made with
// Meta's Bubblewrap) opens, and it can be hosted on any HTTPS site such as GitHub Pages.
// Run after `npm run build:single`.  Usage: node tools/make-webapp.mjs [outDir]
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.resolve(process.argv[2] || path.join(root, 'webapp'));
const src = path.join(root, 'release/aperture-revolution.html');
const assets = path.join(root, 'tools/webapp');
fs.mkdirSync(out, { recursive: true });
let html = fs.readFileSync(src, 'utf8');
const version = Date.now().toString(36);
const head = `<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#0b1218">
<link rel="icon" href="icon-192.png">
<script>if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));</script>
`;
html = html.replace(/<head>/i, '<head>\n' + head);
fs.writeFileSync(path.join(out, 'index.html'), html);
for (const f of ['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png']) fs.copyFileSync(path.join(assets, f), path.join(out, f));
fs.writeFileSync(path.join(out, 'sw.js'), fs.readFileSync(path.join(assets, 'sw.js'), 'utf8').replace('__VERSION__', version));
// Digital Asset Links: proves the Quest app (signed with the key whose fingerprint is listed) may
// open this site without a browser bar. It must be served from the site's root.
fs.mkdirSync(path.join(out, '.well-known'), { recursive: true });
fs.copyFileSync(path.join(assets, 'assetlinks.json'), path.join(out, '.well-known/assetlinks.json'));
// GitHub Pages: serve .well-known as is (no Jekyll processing)
fs.writeFileSync(path.join(out, '.nojekyll'), '');
console.log('web app written to', out, 'version', version);
