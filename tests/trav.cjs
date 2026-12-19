const { chromium } = require('playwright');
const out = process.argv[2];
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errs = [];
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(process.env.URL || 'http://localhost:4173/');
  await page.waitForFunction(() => window.__game && window.__game.state === 'title', null, { timeout: 30000 });
  await page.evaluate(() => {
    const g = window.__game;
    window.__game.skipLiftRide = true; window.__game.skipCrumble = true;   // instant lifts (tests/elevator.cjs covers the ride)
    window.T = {
      async load(i) { document.querySelector('#title').classList.add('hidden'); await g.loadChamber(i); g.state = 'scripted'; document.querySelector('#card').classList.remove('on'); },
      run(n, keys = [], each) { const log = []; for (let k = 0; k < n; k++) { g.input.down = new Set(keys); g.tick(1 / 60); if (each) log.push(each(k)); } return log; },
      p() { const p = g.player.pos; return [p.x, p.y, p.z].map(v => +v.toFixed(2)); },
      v() { const p = g.player.vel; return [p.x, p.y, p.z].map(v => +v.toFixed(2)); },
      set(pos, yaw = 0, pitch = 0) { g.player.respawn({ pos, yaw }); g.player.pitch = pitch; },
      aimFire(i, from, to) { const THREE = null; const o = { x: from[0], y: from[1], z: from[2] }; const d = [to[0] - from[0], to[1] - from[1], to[2] - from[2]]; const L = Math.hypot(...d);
        const V = g.player.pos.constructor; return g.portals.fire(i, new V(...from), new V(d[0] / L, d[1] / L, d[2] / L), new V(d[0] / L, d[1] / L, d[2] / L)); },
      portals() { return g.portals.portals.map(p => p.placed ? [p.pos.x, p.pos.y, p.pos.z].map(v => +v.toFixed(2)).concat(['n', p.normal.x.toFixed(2), p.normal.y.toFixed(2), p.normal.z.toFixed(2)]) : null); },
    };
  });
  const shot = async (name) => { await page.evaluate(() => window.__game.render(0.016)); await page.screenshot({ path: `${out}/${name}.png` }); };
  const ev = (f, a) => page.evaluate(f, a);

  // ---- 1. walk through pre-placed portals in chamber 1
  await ev(() => T.load('L1-1'));
  await ev(() => { window.__game.world.signals.set('wake', true); T.set([-5, 0, -2], Math.PI / 2); });
  await shot('c1_facing_blue');
  await ev(() => { T.set([0, 0, 0], Math.PI / 2 + 0.6); });
  await shot('c1_portal_angle');
  const r1 = await ev(() => { T.set([-5.5, 0, -2], Math.PI / 2); const log = T.run(90, ['KeyW'], () => T.p()); return { end: T.p(), vel: T.v(), yaw: window.__game.player.yaw.toFixed(2), log: log.filter((_, i) => i % 10 === 0) }; });
  console.log('C1 walk-through:', JSON.stringify(r1));
  await shot('c1_after');

  // ---- 2. fling in chamber 3
  await ev(() => T.load('L2-1'));
  const pl = await ev(() => [T.aimFire(0, [-2, 5, 0.3], [-2, 0, 0.3]), T.portals()]   /* orange is built into the launch panel (chapter 1) */);
  console.log('C3 portals:', JSON.stringify(pl));
  await ev(() => T.set([-11, 10, 0], -Math.PI / 2, -0.9));
  await shot('c3_from_balcony');
  const r3 = await ev(() => { T.set([-2, 9, 0.3], -Math.PI / 2); const log = T.run(240, [], () => T.p().concat(T.v())); return { end: T.p(), log: log.filter((_, i) => i % 12 === 0) }; });
  console.log('C3 fling:', JSON.stringify(r3));

  // ---- 3. carry cube through portals in chamber 2
  await ev(() => T.load('L1-2'));
  const p2 = await ev(() => [T.aimFire(0, [-5, 1.5, 0], [-9, 1.3, 0]), T.portals()]   /* orange is built into the north wall (chapter 1) */);
  console.log('C2 portals:', JSON.stringify(p2));
  const r2 = await ev(() => {
    const g = window.__game;
    g.cubes[0].body.setTranslation({ x: -6.3, y: 0.33, z: 0 }, true);
    T.set([-4.6, 0, 0], Math.PI / 2, -0.55); T.run(2); g.use();
    const held = !!g.held;
    T.run(20); g.player.pitch = 0;
    const log = T.run(150, ['KeyW'], () => T.p());
    const c = g.cubes[0].pos;
    return { held, stillHeld: !!g.held, end: T.p(), cube: [c.x, c.y, c.z].map(v => +v.toFixed(2)), log: log.filter((_, i) => i % 15 === 0) };
  });
  console.log('C2 cube carry:', JSON.stringify(r2));
  await shot('c2_after');
  const r2b = await page.evaluate(() => { const g = window.__game; T.run(60, ['KeyW']); g.dropHeld(); T.run(90); const c = g.cubes[0].pos; return { cube: [c.x, c.y, c.z].map(v => +v.toFixed(2)), player: T.p() }; });
  console.log('C2 after drop:', JSON.stringify(r2b));
  // cube carried near a portal, seen straddling
  await page.evaluate(() => { const g = window.__game; g.cubes[0].body.setTranslation({ x: -8.85, y: 1.0, z: 0 }, true); g.cubes[0].body.setLinvel({ x: -0.5, y: 0, z: 0 }, true); g.cubes[0].body.setGravityScale(0, true); T.set([-5, 0, 1.8], Math.PI / 2 + 0.5, -0.1); T.run(1); });
  await shot('c2_cube_straddle');

  // ---- 4. bridge through portals in chamber 5
  await ev(() => T.load('L3-2'));
  const p5 = await ev(() => [T.aimFire(0, [4, 1.5, 0], [7.6, 1.2, 0]), T.aimFire(1, [-4, 1.5, -2], [-4, 1.2, 4]), T.portals()]);
  const r5 = await ev(() => { T.run(3); const b = window.__game.world.entities.find(e => e.segments); return { segs: b.segments.length, ends: b.segments.map(s => [s.a.toArray().map(v => +v.toFixed(1)), s.b.toArray().map(v => +v.toFixed(1))]) }; });
  console.log('C5 portals:', JSON.stringify(p5), 'bridge:', JSON.stringify(r5));
  const r5b = await ev(() => { T.set([-4, 0, 3], 0); const log = T.run(360, ['KeyW'], () => T.p()); return { end: T.p(), log: log.filter((_, i) => i % 40 === 0) }; });
  console.log('C5 walk:', JSON.stringify(r5b));
  await ev(() => T.set([-4, 0.3, -8], Math.PI));
  await shot('c5_bridge');

  console.log('errors:', errs.join('\n'));
  await browser.close();
})();
