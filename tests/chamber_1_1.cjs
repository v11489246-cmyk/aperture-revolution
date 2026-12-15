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
    o.legs = [[-9, 0, 6.5], [-2, 0, 6.5], [0, 0, 3.6], [0, 0, 0], [-5.5, 0, -2]].map(w => T.walkTo(w, 600, 0.35));
    o.atBlue = T.p();
    o.portal = T.walkTo([-10, 0, -2], 240, 0.3);   // into the blue aperture, out of the orange one
    o.afterPortal = T.p();
    o.north = o.afterPortal[2] < -7.3;
    o.legs2 = [[-4.6, 0, -8.0], [-6.8, 0, -8.1], [-6.8, 4, -13.4], [-6.8, 4, -14.6], [5, 4, -14.6]].map(w => T.walkTo(w, 700, 0.35));
    o.gallery = T.p();
    T.toLift(); T.run(60);
    o.end = T.p(); o.done = T.done();
    o.passed = o.wake && !o.locked && o.north && o.gallery[1] > 3.9 && o.done;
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
