// The founders' wing falls apart: periodic quakes, ceiling chunks that fall, settle and hurt (once)
// if they land on you. Run with the preview server up: node tests/ruins.cjs
const { open } = require('./helpers.cjs');
(async () => {
  const { browser, ev, errs } = await open();
  const r = await ev(async () => {
    const g = window.__game; g.skipCrumble = false;
    await T.load('@Wreckage'); g.state = 'playing'; T.run(5);
    const o = {};
    const cr = g.world.entities.find(e => e.chunks && e.drop);
    o.hasCrumble = !!cr; o.theme = g.themeDef?.label;
    // a quake: shake + a chunk somewhere in a roofed hall
    cr.next = 0; T.run(2);
    o.shake = +(g.shake || 0).toFixed(2); o.chunks = cr.chunks.length;
    T.run(240);
    const c0 = cr.chunks[0]; o.settledY = c0 && +c0.body.translation().y.toFixed(2);
    o.settled = c0 && Math.abs(c0.body.linvel().y) < 0.2 && c0.body.translation().y < 9;   // at rest (on the floor or a ledge)
    // one landing on the player: hurts once (35, x1.5 on Hard = 52.5), not every frame
    T.set([4, 0, -8], 0); T.run(5);
    const p = g.player.pos; cr.area = [[p.x - 0.05, 0, p.z - 0.05], [p.x + 0.05, 9, p.z + 0.05]];
    const n = cr.chunks.length; const h0 = g.player.health; let minH = h0;
    cr.drop({ allowPlayer: true }); T.run(120, [], () => { minH = Math.min(minH, g.player.health); });
    o.dropped = cr.chunks.length > n; o.hurt = Math.round(h0 - minH); o.alive = g.player.health > 0 && g.state === 'playing';
    // natural rhythm: about one quake every few seconds
    cr.area = null; const before = cr.chunks.length; T.run(60 * 20);
    o.moreChunks = cr.chunks.length - before;
    o.passed = o.hasCrumble && o.shake > 0 && o.chunks >= 1 && o.settled && o.dropped && o.hurt >= 48 && o.hurt <= 58 && o.alive && o.moreChunks >= 1;
    g.skipCrumble = true;
    return o;
  });
  console.log('crumble', JSON.stringify(r));
  // the arrival gauntlet: crushers span the corridor; walking in at the wrong moment kills you,
  // timing the run (or waiting in the gap between two) gets you through
  const gt = await ev(async () => {
    const g = window.__game, o = {};
    T.until = (pred, n = 600) => { for (let i = 0; i < n; i++) { if (pred()) return i; g.input.down = new Set(); g.tick(1 / 60); } return -1; };
    const count = async (name) => { await T.load('@' + name); return g.world.entities.filter(e => e.bottomAt && e.min[2] > 4.4).length; };
    o.counts = [await count('Wreckage'), await count('Outrun'), await count('First Coat'), await count('The Long Climb')];
    await T.load('@Outrun'); g.state = 'playing'; T.run(5);
    const cr = g.world.entities.filter(e => e.bottomAt && e.min[2] > 4.4).sort((a, b) => b.max[2] - a.max[2]);
    let died = false; const k0 = g.killPlayer.bind(g); g.killPlayer = (r, q) => { died = died || r === 'crushed'; return (window.__kp = k0(r, q)); };
    // careless: walk in late in the first crusher's up phase, so you are under it as it slams
    T.until(() => ((cr[0].t / cr[0].period) % 1) > 0.24 && ((cr[0].t / cr[0].period) % 1) < 0.28, 400);
    T.walkTo([0, 0, 3], 200, 0.3); T.run(90);
    o.blindDied = died;
    if (window.__kp) await window.__kp;
    died = false; g.state = 'playing'; T.set([0, 0, 10.1], 0); T.run(5);
    // timed: the same crossing the level solves use
    const z0 = g.player.pos.z;
    for (const [i, c] of cr.entries()) {
      const next = cr[i + 1], stop = next ? (c.min[2] + next.max[2]) / 2 : 3.2;
      T.until(() => { const pz = g.player.pos.z, t0 = (pz - (c.max[2] + 0.5)) / 5.2, t1 = (pz - (c.min[2] - 0.5)) / 3.4 + 0.25; for (let t = Math.max(0, t0); t <= t1; t += 1 / 30) if (c.bottomAt(((c.t + t) / c.period) % 1) < 2.05) return false; return true; }, 900);
      T.walkTo([0, 0, stop], 300, 0.15); T.run(2);
    }
    o.timedThrough = g.player.pos.z < 3.5 && !died && g.state === 'playing';
    o.passed = o.counts.join() === '1,2,2,2' && o.blindDied && o.timedThrough;
    return o;
  });
  console.log('gauntlet', JSON.stringify(gt));
  console.log('errors:', errs.length ? errs.slice(0, 5) : 'none');
  await browser.close();
  process.exit(r.passed && gt.passed ? 0 : 1);
})();
