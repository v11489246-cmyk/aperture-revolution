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
    // one landing on the player: hurts once (35, x1.5 on Hard = 52.5, x2.5 on Very Hard = 87.5, 25 x3.5 on Brutal = 87.5), not every frame
    T.set([4, 0, -8], 0); T.run(5);
    const p = g.player.pos; cr.area = [[p.x - 0.05, 0, p.z - 0.05], [p.x + 0.05, 9, p.z + 0.05]];
    const n = cr.chunks.length; const h0 = g.player.health; let minH = h0;
    cr.drop({ allowPlayer: true }); T.run(120, [], () => { minH = Math.min(minH, g.player.health); });
    o.dropped = cr.chunks.length > n; o.hurt = Math.round(h0 - minH); o.alive = g.player.health > 0 && g.state === 'playing';
    // natural rhythm: about one quake every few seconds
    cr.area = null; const before = cr.chunks.length; T.run(60 * 20);
    o.moreChunks = cr.chunks.length - before;
    o.passed = o.hasCrumble && o.shake > 0 && o.chunks >= 1 && o.settled && o.dropped && o.hurt >= 48 && o.hurt <= 90 && o.alive && o.moreChunks >= 1;
    g.skipCrumble = true;
    return o;
  });
  console.log('crumble', JSON.stringify(r));
  // the arrival gauntlets were removed at the owner's request: no level starts with pistons
  const gt = await ev(async () => {
    const g = window.__game, o = { counts: [] };
    const gaunt = () => g.world.entities.filter(e => e.bottomAt && e.gauntlet).length;
    for (const ref of ['@Wreckage', '@Outrun', '@First Coat', '@The Long Climb', '1-1', '1-4', '1-6', '2-1', '3-1', '4-3', '9-1', '18-1', '18-18', '12-1']) { await T.load(ref); o.counts.push(gaunt()); }
    o.passed = o.counts.every(n => n === 0);
    return o;
  });
  console.log('gauntlet', JSON.stringify(gt));
  console.log('errors:', errs.length ? errs.slice(0, 5) : 'none');
  await browser.close();
  process.exit(r.passed && gt.passed ? 0 : 1);
})();
