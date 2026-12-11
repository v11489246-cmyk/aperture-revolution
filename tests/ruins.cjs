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
    o.passed = o.hasCrumble && o.shake > 0 && o.chunks >= 1 && o.settled && o.dropped && o.hurt >= 48 && o.hurt <= 74 && o.alive && o.moreChunks >= 1;
    g.skipCrumble = true;
    return o;
  });
  console.log('crumble', JSON.stringify(r));
  // the arrival gauntlet: crushers span the corridor; walking in at the wrong moment kills you,
  // timing the run (or waiting in the gap between two) gets you through
  const gt = await ev(async () => {
    const g = window.__game, o = {};
    g.holdGauntlets = false;
    T.until = (pred, n = 600) => { for (let i = 0; i < n; i++) { if (pred()) return i; g.input.down = new Set(); g.tick(1 / 60); } return -1; };
    const gaunt = () => g.world.entities.filter(e => e.bottomAt && e.gauntlet).sort((a, b) => b.max[2] - a.max[2]);
    const count = async (ref) => { await T.load(ref); return gaunt().length; };
    // founders' wing: 1 in ch4, 2 in ch5-7; elsewhere: none in 1-1..1-4, 1 in 1-6 and ch2, 2 in ch3 and ch9 (Lockdown), 1 in the underworks from 4-3,
    // none in the 3-6 trap room or the boss arena
    o.counts = [];
    for (const ref of ['@Wreckage', '@Outrun', '@First Coat', '@The Long Climb', '1-1', '1-4', '1-6', '2-1', '3-1', '3-6', '4-2', '4-3', '18-1', '18-8']) o.counts.push(await count(ref));
    let died = false; const k0 = g.killPlayer.bind(g); g.killPlayer = (r, q) => { died = died || r === 'crushed'; return (window.__kp = k0(r, q)); };
    const trial = async (ref) => {
      const t = {};
      await T.load(ref); g.state = 'playing'; T.run(5);
      const sp = g.player.pos.clone(), cr = gaunt();
      // careless: walk in late in the nearest crusher's up phase, so you are under it as it slams
      const u = (c) => ((c.t / c.period) % 1);
      const lead = (sp.z - (cr[0].min[2] + cr[0].max[2]) / 2) / 4.2 / cr[0].period;   // time to reach its middle, in cycles
      T.until(() => Math.abs(((u(cr[0]) + lead) % 1) - 0.5) < 0.02, 600);
      died = false; T.walkTo([sp.x, sp.y, cr[cr.length - 1].min[2] - 2], 200, 0.3); T.run(90);
      t.carelessDied = died;
      if (window.__kp) await window.__kp;
      died = false; g.state = 'playing'; T.set([sp.x, sp.y, sp.z], 0); T.run(5);
      // timed: wait for each crusher to stay up for the whole crossing, then walk to the gap after it
      for (const [i, c] of cr.entries()) {
        const next = cr[i + 1], stop = next ? (c.min[2] + next.max[2]) / 2 : c.min[2] - 1.2;
        T.until(() => { const pz = g.player.pos.z, t0 = (pz - (c.max[2] + 0.5)) / 5.2, t1 = (pz - (c.min[2] - 0.5)) / 3.4 + 0.25; for (let tt = Math.max(0, t0); tt <= t1; tt += 1 / 30) if (c.bottomAt(((c.t + tt) / c.period) % 1) < 2.05) return false; return true; }, 900);
        T.walkTo([sp.x, sp.y, stop], 300, 0.15); T.run(2);
      }
      t.timedThrough = g.player.pos.z < cr[cr.length - 1].min[2] && !died && g.state === 'playing';
      return t;
    };
    o.outrun = await trial('@Outrun'); o.ch2 = await trial('2-1'); o.ch8 = await trial('18-1');
    o.passed = o.counts.join() === '1,2,2,2,0,0,1,1,2,0,0,1,2,0' && [o.outrun, o.ch2, o.ch8].every(t => t.carelessDied && t.timedThrough);
    g.holdGauntlets = true;
    return o;
  });
  console.log('gauntlet', JSON.stringify(gt));
  console.log('errors:', errs.length ? errs.slice(0, 5) : 'none');
  await browser.close();
  process.exit(r.passed && gt.passed ? 0 : 1);
})();
