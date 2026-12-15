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
      async load(i) { document.querySelector('#title').classList.add('hidden'); await g.loadChamber(i); g.state = 'scripted'; document.querySelector('#card').classList.remove('on'); g.dialogue.clear(); },
      run(n, keys = []) { for (let k = 0; k < n; k++) { g.input.down = new Set(keys); g.tick(1 / 60); } },
      p() { const p = g.player.pos; return [p.x, p.y, p.z].map(v => +v.toFixed(2)); },
      set(pos, yaw = 0, pitch = 0) { g.player.respawn({ pos, yaw }); g.player.pitch = pitch; },
      cube(i, pos, yaw = 0) { const c = g.cubes[i]; c.body.setTranslation({ x: pos[0], y: pos[1], z: pos[2] }, true); c.body.setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, true); c.body.setLinvel({ x: 0, y: 0, z: 0 }, true); },
      sig(n) { return g.world.signal(n); },
      door() { const d = g.world.entities.find(e => e.requires && e.panels && e.requires.length); return d ? +d.open.toFixed(2) : null; },
    };
  });
  const shot = async (name) => { await page.evaluate(() => window.__game.render(0.016)); await page.screenshot({ path: `${out}/${name}.png` }); };
  const ev = (f) => page.evaluate(f);

  // chamber 1: no device yet; waking up opens both doors. chamber 2: the pedestal grants the device
  await ev(() => T.load('L1-1'));
  console.log('C1', JSON.stringify(await ev(() => { const g = window.__game; g.world.signals.set('wake', true); T.set([4, 0, -11.5], Math.PI / 2); T.run(60, ['KeyW']); T.run(120); return { gun: g.player.hasGun, door: g.world.entities.filter(e => e.panels).map(d => +d.open.toFixed(2)) }; })));
  await ev(() => T.load('L1-2'));
  console.log('C1b', JSON.stringify(await ev(() => { const g = window.__game; const before = g.player.hasGun; T.set([-2.5, 0, 3], 0); T.run(60, ['KeyW']); T.run(30); g.render(0.016); return { before, gun: g.player.hasGun, viewmodel: g.device.visible, sig: T.sig('gun') }; })));

  // chamber 2: cube on button opens door
  await ev(() => T.load('L1-2'));
  console.log('C2', JSON.stringify(await ev(() => { T.cube(0, [0, 4.6, -9.5]); T.run(120); return { plate: T.sig('plate'), door: T.door() }; })));

  // chamber 4: redirect cube in laser to receiver
  await ev(() => T.load('L3-1'));
  console.log('C4 before', JSON.stringify(await ev(() => { T.run(30); return { rcv: T.sig('rcv') }; })));
  console.log('C4 after', JSON.stringify(await ev(() => { T.cube(0, [-3, 0.33, -2], Math.PI); T.run(90); const l = window.__game.world.entities.find(e => e.result !== undefined); return { rcv: T.sig('rcv'), door: T.door(), segs: l.result && l.result.segs.length }; })));
  await ev(() => T.set([2, 0, 2], Math.PI / 2 + 0.6, -0.15));
  await shot('c4_laser');
  // laser hurts player
  console.log('C4 hurt', JSON.stringify(await ev(() => { const g = window.__game; T.cube(0, [-5, 4.9, -9]); T.set([6, 0, -2], 0); g.state = 'playing'; T.run(20); const h = g.player.health; g.state = 'scripted'; return { health: +h.toFixed(1), pos: T.p() }; })));
  // purge field removes portals
  console.log('C4 field', JSON.stringify(await ev(() => { const g = window.__game; g.portals.place(0, new (g.player.pos.constructor)(8.75 - 0.0, 1.2, -6), new (g.player.pos.constructor)(-1, 0, 0), new (g.player.pos.constructor)(0, 1, 0), { silent: true });
    T.set([5, 0, -17.2], 0); T.run(60, ['KeyW']); return { placed: g.portals.portals[0].placed, pos: T.p() }; })));

  // chamber 6: carry + redirect + door + ending trigger
  await ev(() => T.load('L5-2'));
  console.log('C6', JSON.stringify(await ev(() => { T.cube(0, [-5, 0.65, -21.3], Math.PI); T.run(120); return { r6: T.sig('r6'), door: T.door() }; })));

  // exit lift loads next chamber
  await ev(() => T.load('L1-2'));
  const nxt = await page.evaluate(async () => { const g = window.__game; g.state = 'playing'; T.set([0, 4, -19.9], 0); await new Promise(r => setTimeout(r, 2500)); return { chamber: g.chamber, state: g.state, save: localStorage.getItem('ar.save.v2') }; });
  console.log('Lift', JSON.stringify(nxt));
  await page.evaluate(() => { window.__game.state = 'scripted'; });
  console.log('errors:', errs.join('\n'));
  await browser.close();
})();
