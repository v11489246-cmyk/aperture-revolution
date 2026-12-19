// Portals open exactly where the shot lands: the centre is the hit point (wall portals no longer
// drop down to the floor; floor and ceiling portals never moved). Only an opening that would hang off its surface slides, and then only as far as it must.
const { open } = require('./helpers.cjs');
(async () => {
  const { browser, ev, errs } = await open();
  const r = JSON.parse(await ev(async () => {
    const g = window.__game; await T.load('L1-2'); g.state = 'playing';
    const V = (...a) => new (g.player.pos.constructor)(...a);
    const shot = (from, to, idx = 0) => {
      const o = V(...from), d = V(...to).sub(o).normalize();
      const fwd = V(d.x, 0, d.z).normalize();
      const a = g.portals.aim(idx, o, d, fwd.lengthSq() > 0 ? fwd : V(0, 0, -1));
      if (!a.ok) return { ok: false };
      // where the ray meets the surface
      const ray = new g.R.Ray(o, d); const h = g.world.physics.castRay(ray, 120, true);
      const hit = o.clone().addScaledVector(d, h.timeOfImpact);
      return { ok: true, off: +a.center.distanceTo(hit).toFixed(4), c: [a.center.x, a.center.y, a.center.z].map(v => +v.toFixed(2)), hit: [hit.x, hit.y, hit.z].map(v => +v.toFixed(2)) };
    };
    g.portals.close(0, { silent: true, force: true }); g.portals.close(1, { silent: true, force: true });
    return JSON.stringify({
      wallHigh: shot([0, 1.6, 0], [-9, 3.4, 0.4]),
      wallMid: shot([0, 1.6, 0], [-9, 2.2, -1.3]),
      wallLow: shot([0, 1.6, 0], [-9, 0.4, 0]),   // would hang below the floor: slides up just enough
    });
  }));
  console.log(JSON.stringify(r));
  const exact = ['wallHigh', 'wallMid'].every(k => r[k].ok && r[k].off < 0.01);
  const low = r.wallLow.ok && r.wallLow.c[1] > 1.1 && r.wallLow.c[1] < 1.4 && Math.abs(r.wallLow.c[2] - r.wallLow.hit[2]) < 0.05;
  const ok = exact && low && !errs.length;
  console.log('errors', errs.join('\n') || 'none'); console.log(ok ? 'ALL PASSED' : 'FAILED');
  await browser.close(); process.exit(ok ? 0 : 1);
})();
