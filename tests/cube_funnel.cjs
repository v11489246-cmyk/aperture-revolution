// Loose cubes should go through portals on a near miss: thrown off-centre at a wall portal,
// dropped off-centre onto a floor portal, or left resting on a floor portal's rim.
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  const errs = [];
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  await page.goto(process.env.URL || 'http://localhost:4173/');
  await page.waitForFunction(() => window.__game && window.__game.state === 'title', null, { timeout: 30000 });
  await page.evaluate(() => {
    const g = window.__game;
    g.skipLiftRide = true; g.skipCrumble = true;
    window.T = {
      async load(i) { document.querySelector('#title').classList.add('hidden'); await g.loadChamber(i); g.state = 'scripted'; document.querySelector('#card').classList.remove('on'); g.dialogue.clear(); },
      run(n) { for (let k = 0; k < n; k++) { g.input.down = new Set(); g.tick(1 / 60); } },
      V(...a) { return new (g.player.pos.constructor)(...a); },
      // portal 0 at `a` facing `na`, portal 1 on the east wall; cube at pos with velocity vel
      trial(a, na, up, pos, vel, frames = 150) {
        g.portals.place(0, T.V(...a), T.V(...na), T.V(...up), { silent: true });
        g.portals.place(1, T.V(8.9, 1.17, -3), T.V(-1, 0, 0), T.V(0, 1, 0), { silent: true });
        g.player.respawn({ pos: [-2, 0, 5], yaw: 0 });
        const c = g.cubes[0];
        c.body.setTranslation({ x: pos[0], y: pos[1], z: pos[2] }, true);
        c.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
        c.body.setLinvel({ x: vel[0], y: vel[1], z: vel[2] }, true);
        c.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
        c.inside = [false, false]; c.prev.set(...pos);
        c.releasedAt = g.time || 0;   // as if the player had just thrown or dropped it
        let through = false;
        for (let k = 0; k < frames; k++) { T.run(1); if (c.pos.x > 5 && Math.abs(c.pos.z + 3) < 2.5) through = true; }
        const p = c.pos; return { through, end: [p.x, p.y, p.z].map(v => +v.toFixed(2)) };
      },
    };
  });
  await page.evaluate(() => T.load('L1-2'));
  const cases = {
    'wall throw, 0.85 m off-centre': () => T.trial([-8.9, 1.17, 0], [1, 0, 0], [0, 1, 0], [-5, 1.4, 0.85], [-9, 1.2, 0]),
    'wall throw, 0.6 m high':        () => T.trial([-8.9, 1.17, 0], [1, 0, 0], [0, 1, 0], [-5, 2.2, 0], [-9, 1.5, 0]),
    'floor drop, 0.75 m off-centre': () => T.trial([0, 0.01, -4], [0, 1, 0], [0, 0, -1], [0.75, 3, -4], [0, 0, 0]),
    'resting on floor-portal rim':   () => T.trial([0, 0.01, -4], [0, 1, 0], [0, 0, -1], [0.55, 0.35, -4], [0, 0, 0], 240),
  };
  let fail = 0;
  for (const [name, fn] of Object.entries(cases)) {
    const r = await page.evaluate(fn);
    if (!r.through) fail++;
    console.log((r.through ? 'PASS ' : 'FAIL ') + name, JSON.stringify(r.end));
  }
  console.log(fail ? `FAILED ${fail}` : 'ALL PASSED', 'errors:', errs.join('\n') || 'none');
  await browser.close();
  process.exit(fail || errs.length ? 1 : 0);
})();
