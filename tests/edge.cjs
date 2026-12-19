const { chromium } = require('playwright');
const out = process.argv[2];
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errs = [];
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  await page.goto(process.env.URL || 'http://localhost:4173/');
  await page.waitForFunction(() => window.__game && window.__game.state === 'title', null, { timeout: 30000 });
  await page.evaluate(() => {
    const g = window.__game;
    window.__game.skipLiftRide = true; window.__game.skipCrumble = true;   // instant lifts (tests/elevator.cjs covers the ride)
    window.T = {
      async load(i) { document.querySelector('#title').classList.add('hidden'); await g.loadChamber(i); g.state = 'scripted'; document.querySelector('#card').classList.remove('on'); g.dialogue.clear(); },
      run(n, keys = []) { for (let k = 0; k < n; k++) { g.input.down = new Set(keys); g.tick(1 / 60); } },
      set(pos, yaw = 0, pitch = 0) { g.player.respawn({ pos, yaw }); g.player.pitch = pitch; },
      V(...a) { return new (g.player.pos.constructor)(...a); },
    };
  });
  const shot = async (name) => { const info = await page.evaluate(() => { const g = window.__game; g.renderer.info.reset(); g.renderer.info.autoReset = false; g.render(0.016); const i = { calls: g.renderer.info.render.calls, tris: g.renderer.info.render.triangles, passes: g.portals.stats.passes }; g.renderer.info.autoReset = true; return i; }); await page.screenshot({ path: `${out}/${name}.png` }); return info; };
  await page.evaluate(() => T.load('L1-2'));
  // camera nearly touching a wall portal: must still see through, not the wall
  await page.evaluate(() => { const g = window.__game; g.portals.place(0, T.V(-9, 1.17, 0), T.V(1, 0, 0), T.V(0, 1, 0), { silent: true }); g.portals.place(1, T.V(9, 1.17, -3), T.V(-1, 0, 0), T.V(0, 1, 0), { silent: true }); g.player.hasGun = true; });
  await page.evaluate(() => { T.set([-8.68, 0, 0], Math.PI / 2, 0); T.run(1); });
  console.log('near-plane', JSON.stringify(await shot('edge_near')));
  // half-way: eye exactly 1cm in front of the plane
  await page.evaluate(() => { const g = window.__game; T.set([-8.0, 0, 0], Math.PI / 2, 0); g.player.inside = [true, false]; g.player.pos.x = -9 + 0.012; g.player.body.setTranslation(g.player.pos, true); g.player.eye(g.player.curEye); g.player.prevEye.copy(g.player.curEye); });
  console.log('at-plane', JSON.stringify(await shot('edge_plane')));
  // facing portals: recursion on high quality
  await page.evaluate(() => { const g = window.__game; g.portals.place(1, T.V(9, 1.17, 0), T.V(-1, 0, 0), T.V(0, 1, 0), { silent: true }); T.set([2, 0, 3.2], Math.PI / 2 - 0.35, 0); });
  console.log('recursion-low', JSON.stringify(await shot('edge_recursion_low')));
  await page.evaluate(() => { localStorage.setItem('ar.settings.v1', JSON.stringify({ quality: 'high' })); });
  await page.evaluate(async () => { const s = await import('/src/settings.js').catch(() => null); });
  await page.evaluate(() => { const g = window.__game; g.__q = true; });
  console.log('errors:', errs.join('\n'));
  await browser.close();
})();
