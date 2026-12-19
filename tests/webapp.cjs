// The installable web app (webapp/, built by tools/make-webapp.mjs): manifest is valid and
// installable, the service worker caches the game so it starts offline, and launching it as the
// Quest app (?app=quest) goes straight into VR on an emulated Quest 3.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
(async () => {
  const dir = path.join(__dirname, '../webapp');
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
  const server = http.createServer((q, r) => {
    let f = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (f.endsWith('/')) f += 'index.html';
    const p = path.join(dir, f);
    if (!p.startsWith(dir) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
  }).listen(0);
  const port = server.address().port, base = `http://localhost:${port}/`;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 800, height: 450 } });
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const out = {}; const ok = (n, c, i) => { out[n] = c ? 'PASS' : 'FAIL ' + JSON.stringify(i ?? ''); };
  await page.goto(base);
  await page.waitForFunction(() => window.__game?.state === 'title', null, { timeout: 60000 });
  const man = await page.evaluate(async () => { const href = document.querySelector('link[rel=manifest]').href; const m = await (await fetch(href)).json(); const icons = await Promise.all(m.icons.map(async i => (await fetch(new URL(i.src, href))).ok)); return { m, icons }; });
  ok('manifest', man.m.name === 'Aperture Revolution' && man.m.display === 'standalone' && man.m.start_url && man.icons.every(Boolean) && man.m.icons.some(i => i.sizes === '512x512'), man);
  await page.waitForFunction(() => navigator.serviceWorker?.controller || navigator.serviceWorker?.ready.then(() => true), null, { timeout: 20000 });
  const sw = await page.evaluate(async () => { const r = await navigator.serviceWorker.ready; await new Promise(res => setTimeout(res, 1500)); const keys = await caches.keys(); const c = await caches.open(keys[0]); return { active: !!r.active, keys, cached: (await c.keys()).map(q => new URL(q.url).pathname) }; });
  ok('service worker caches the game', sw.active && sw.cached.includes('/index.html') && sw.cached.includes('/'), sw);
  // offline: stop the server and reload
  server.close(); server.closeAllConnections?.();
  await ctx.setOffline(true);
  await page.reload();
  const off = await page.waitForFunction(() => window.__game?.state === 'title', null, { timeout: 60000 }).then(() => true).catch(() => false);
  ok('starts offline', off);
  await browser.close();
  // Quest app launch: straight into VR (emulated Quest 3)
  const server2 = http.createServer((q, r) => { let f = new URL(q.url, 'http://x').pathname; if (f.endsWith('/')) f += 'index.html'; const p = path.join(dir, f); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0);
  const b2 = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p2 = await b2.newPage({ viewport: { width: 800, height: 450 } });
  p2.on('pageerror', e => errs.push(e.message));
  await p2.addInitScript({ path: path.join(__dirname, '../node_modules/iwer/build/iwer.min.js') });
  await p2.addInitScript(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); });
  await p2.goto(`http://localhost:${server2.address().port}/?app=quest`);
  const vr = await p2.waitForFunction(() => window.__game?.vr?.presenting && window.__game.state === 'playing', null, { timeout: 60000 }).then(() => true).catch(() => false);
  ok('app launch goes straight into VR', vr);
  await b2.close(); server2.close();
  const bad = errs.filter(e => !/favicon|AudioContext|pointer ?lock|ERR_INTERNET_DISCONNECTED|Failed to load resource/i.test(e));
  ok('no errors', bad.length === 0, bad.slice(0, 5));
  console.log(JSON.stringify(out, null, 1));
  console.log(Object.values(out).every(v => v === 'PASS') ? 'ALL PASSED' : 'FAILURES');
})();
