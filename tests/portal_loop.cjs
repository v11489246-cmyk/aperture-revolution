// Endless fall: a floor portal under a ceiling portal must keep the player and a cube
// looping forever, holding terminal speed instead of stalling at the exit.
const { open } = require('./helpers.cjs');
(async () => {
  const { browser, ev, errs } = await open();
  const r = JSON.parse(await ev(async () => {
    const g = window.__game; await T.load('L1-2'); g.state = 'playing';
    const V = (...a) => new (g.player.pos.constructor)(...a);
    g.portals.place(0, V(0, 0.001, -2), V(0, 1, 0), V(0, 0, -1), { silent: true });
    g.portals.place(1, V(0, 8.999, -2), V(0, -1, 0), V(0, 0, -1), { silent: true });
    const out = {};
    // player
    T.set([0, 0, -2], 0, 0); T.run(2);
    let tele = 0, last = g.player.pos.y, minV = 0, lateSlow = 0;
    for (let k = 0; k < 900; k++) {
      T.run(1); const y = g.player.pos.y; if (y > last + 3) tele++; last = y;
      minV = Math.min(minV, g.player.vel.y); if (k > 300 && g.player.vel.y > -30) lateSlow++;
    }
    out.player = { tele, minV: +minV.toFixed(1), lateSlow, hp: Math.round(g.player.health), state: g.state };
    // cube (player parked out of the way)
    T.set([-2, 0, 5], 0, 0);
    const c = g.cubes[0];
    c.body.setTranslation({ x: 0, y: 3, z: -2 }, true); c.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    c.body.setAngvel({ x: 0, y: 0, z: 0 }, true); c.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
    c.inside = [false, false]; c.prev.set(0, 3, -2);
    let ct = 0, cl = c.pos.y, cmin = 0, cslow = 0;
    for (let k = 0; k < 900; k++) {
      T.run(1); const y = c.pos.y; if (y > cl + 3) ct++; cl = y;
      const v = c.body.linvel().y; cmin = Math.min(cmin, v); if (k > 300 && v > -25) cslow++;
    }
    out.cube = { tele: ct, minV: +cmin.toFixed(1), lateSlow: cslow, y: +c.pos.y.toFixed(2) };
    return JSON.stringify(out);
  }));
  console.log(JSON.stringify(r));
  const ok = r.player.tele >= 30 && r.player.minV <= -40 && r.player.lateSlow < 30 && r.player.state === 'playing'
    && r.cube.tele >= 25 && r.cube.lateSlow < 60;
  console.log('errors', errs.join('\n') || 'none');
  console.log(ok && !errs.length ? 'ALL PASSED' : 'FAILED');
  await browser.close(); process.exit(ok && !errs.length ? 0 : 1);
})();
