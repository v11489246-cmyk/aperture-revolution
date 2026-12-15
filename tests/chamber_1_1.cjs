// Chamber 1-1 played from start to finish like a player: rise in the pod, walk the tapered
// corridor into the recovery bay, through the door into the tall hall, through the fixed
// apertures past the glass, up the stairs to the gallery and into the exit lift.
const { open } = require('./helpers.cjs');
const out = process.argv[2] || '.';
(async () => {
  const { browser, page, errs, ev } = await open(process.env.URL);
  const r = await ev(async () => {
    const g = window.__game, o = {};
    g.completeChamber = async () => { window.__completed = g.chamber; };
    window.__completed = -1; T.done = () => window.__completed === g.chamber;
    g.skipLiftRide = false;                         // play the pod rise for real
    await T.load('L1-1');
    o.spawn = T.p();
    T.run(240);
    g.skipLiftRide = true;
    o.wake = T.sig('wake'); o.locked = !!g.lockInput;
    const E = (f) => g.world.entities.filter(f);
    const jets = E(e => e.puffs).sort((a, b) => a.min[0] - b.min[0]);
    o.jets = jets.length;
    T.walkTo([-10.7, 0, 6.5], 300, 0.3);
    T.crossSteam(jets[0], [-8.45, 0, 6.5]); T.crossSteam(jets[1], [-6.25, 0, 6.5]); T.crossSteam(jets[2], [-3.6, 0, 6.5]);
    o.afterSteam = T.p(); o.hp = Math.round(g.player.health); o.deaths = g.deaths ?? null;
    // the cube in the recovery bay
    const c = g.cubes[0];
    T.walkTo([-2.4, 0, 5.5], 300, 0.3);
    o.picked = T.pickup(c);
    o.legs = [[0, 0, 3.6], [0, 0, 0.4], [-5.5, 0, -2]].map(w => T.walkTo(w, 600, 0.35));
    g.player.pitch = 0;
    o.portal = T.walkTo([-10, 0, -2], 200, 0.3);   // into the blue aperture with the cube, out of the orange one
    o.afterPortal = T.p(); o.north = o.afterPortal[2] < -7.3; o.stillHeld = g.held === c;
    T.walkTo([2, 0, -8.6], 400, 0.25); T.walkTo([2, 0, -8.7], 60, 0.1);
    g.player.yaw = 0; g.player.pitch = -0.35; T.run(40);
    g.use(); T.run(90);
    o.cube = T.cpos(c); o.plate = T.sig('stairPlate');
    g.player.pitch = 0;
    o.legs2 = [[-4.6, 0, -7.8], [-6.8, 0, -7.8], [-6.8, 4, -13.4], [-6.8, 4, -14.6]].map(w => T.walkTo(w, 900, 0.35));
    o.gallery = T.p();
    // the exit switch, then sprint for the door
    T.lookAt([-7.3, 4.9, -15.2]); g.use(); T.run(1);
    o.run = T.sig('exitRun');
    T.walkTo([4.8, 4, -15.1], 300, 0.3, ['ShiftLeft']); T.walkTo([5, 4, -18.5], 200, 0.3, ['ShiftLeft']);
    o.throughExit = T.p()[2] < -16.6;
    T.toLift(); T.run(60);
    o.end = T.p(); o.done = T.done();
    o.passed = o.wake && !o.locked && o.jets === 3 && o.hp === 100 && o.picked && o.north && o.stillHeld && o.plate && o.gallery[1] > 3.9 && o.run && o.throughExit && o.done;
    return o;
  });
  console.log(JSON.stringify(r));
  await page.evaluate(() => { const g = window.__game; T.set([-13, 0, 6.5], -Math.PI / 2, 0); g.render(0.016); });
  await page.screenshot({ path: `${out}/c11_pod.png` });
  await page.evaluate(() => { const g = window.__game; T.set([-9.8, 0, 6.5], -Math.PI / 2, 0); g.render(0.016); });
  await page.screenshot({ path: `${out}/c11_corridor.png` });
  await page.evaluate(() => { const g = window.__game; T.set([0, 0, 9.4], 0, 0.1); g.render(0.016); });
  await page.screenshot({ path: `${out}/c11_bay.png` });
  await page.evaluate(() => { const g = window.__game; T.set([6.5, 0, 1.3], 0.55, 0.25); g.render(0.016); });
  await page.screenshot({ path: `${out}/c11_hall.png` });
  await page.evaluate(() => { const g = window.__game; T.set([6, 4, -14.6], Math.PI * 0.75, -0.35); g.render(0.016); });
  await page.screenshot({ path: `${out}/c11_gallery.png` });
  console.log(r.passed ? 'PASS 1-1' : 'FAIL 1-1', 'errors:', errs.join('\n') || 'none');
  await browser.close();
  process.exit(r.passed && !errs.length ? 0 : 1);
})();
