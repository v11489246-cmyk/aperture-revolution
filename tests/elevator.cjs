// Elevator rides: the arrival car rises into place and opens; the exit car opens as you come,
// closes behind you and rides up before the next level loads.
const { open } = require('./helpers.cjs');
const shots = process.argv[2];
(async () => {
  const { browser, page, ev, errs } = await open();
  const tickR = (n) => ev((n) => { const g = window.__game; for (let i = 0; i < n; i++) { g.tick(1 / 60); g.render(1 / 60); } }, n);
  const out = await ev(async () => {
    const g = window.__game; g.skipLiftRide = false;
    await T.load('1-3'); g.state = 'playing';
    const lift = g.world.entities.find(e => e.phase && e.rise);
    const r = { start: lift?.phase };
    for (let i = 0; i < 30; i++) g.tick(1 / 60);
    r.midRise = { phase: lift.phase, cam: +g.player.camLift.toFixed(2), locked: g.lockInput };
    return r;
  });
  if (shots) await page.screenshot({ path: shots + '/lift_rise.png' });
  const out2 = await ev(async () => {
    const g = window.__game; const lift = g.world.entities.find(e => e.phase && e.rise);
    for (let i = 0; i < 200; i++) g.tick(1 / 60);
    return { phase: lift.phase, door: lift.door, cam: g.player.camLift, locked: g.lockInput };
  });
  if (shots) await page.screenshot({ path: shots + '/lift_open.png' });
  const out3 = await ev(async () => {
    const g = window.__game;
    let done = false; g.completeChamber = async () => { done = true; };
    const ex = g.world.entities.find(e => e.ride && e.car && !e.rise);
    const p = ex.pos; T.set([p.x, p.y + 0.1, p.z + 3.5], 0); g.state = 'playing';
    for (let i = 0; i < 90; i++) g.tick(1 / 60);
    const doorNear = ex.door;
    T.walkTo([p.x, 0, p.z], 300, 0.75);
    const ph = []; for (let i = 0; i < 30; i++) { g.tick(1 / 60); }
    ph.push(ex.phase, +ex.door.toFixed(2));
    for (let i = 0; i < 80; i++) g.tick(1 / 60);
    ph.push(ex.phase, +g.player.camLift.toFixed(2));
    window.__ex = ex; window.__done = () => done;
    return { doorNear, ph, done };
  });
  if (shots) await page.screenshot({ path: shots + '/lift_ride.png' });
  const out4 = await ev(() => { const g = window.__game; for (let i = 0; i < 160; i++) g.tick(1 / 60); return { phase: window.__ex.phase, done: window.__done() }; });
  const passed = out.start === 'wait' && out.midRise.locked && out.midRise.cam < -1 && out2.phase === 'open' && !out2.locked && out3.doorNear > 0.9 && out3.ph[2] === 'riding' && out3.ph[3] > 0.5 && out4.done;
  console.log(JSON.stringify({ out, out2, out3, out4 }));
  console.log(passed ? 'ELEVATOR PASS' : 'ELEVATOR FAIL', errs);
  await browser.close();
  process.exit(passed ? 0 : 1);
})();
