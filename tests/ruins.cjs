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
    o.settled = c0 && c0.body.translation().y < 1.2;
    // one landing on the player: hurts once (35, x1.5 on Hard = 52.5), not every frame
    T.set([4, 0, -8], 0); T.run(5);
    const p = g.player.pos; cr.area = [[p.x - 0.05, 0, p.z - 0.05], [p.x + 0.05, 9, p.z + 0.05]];
    const n = cr.chunks.length; const h0 = g.player.health; let minH = h0;
    cr.drop(); T.run(120, [], () => { minH = Math.min(minH, g.player.health); });
    o.dropped = cr.chunks.length > n; o.hurt = Math.round(h0 - minH); o.alive = g.player.health > 0 && g.state === 'playing';
    // natural rhythm: about one quake every few seconds
    cr.area = null; const before = cr.chunks.length; T.run(60 * 20);
    o.moreChunks = cr.chunks.length - before;
    o.passed = o.hasCrumble && o.shake > 0 && o.chunks >= 1 && o.settled && o.dropped && o.hurt >= 48 && o.hurt <= 58 && o.alive && o.moreChunks >= 1;
    g.skipCrumble = true;
    return o;
  });
  console.log('crumble', JSON.stringify(r));
  console.log('errors:', errs.length ? errs.slice(0, 5) : 'none');
  await browser.close();
  process.exit(r.passed ? 0 : 1);
})();
