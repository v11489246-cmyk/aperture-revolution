// Loads every chamber, simulates a few seconds, records draw calls and errors, screenshots each.
const { open } = require('./helpers.cjs');
const out = process.argv[2] || '.';
(async () => {
  const { browser, page, errs, ev } = await open();
  const n = await ev(() => window.__game.constructor && document && (window.__game, 15));
  for (let i = 0; i < n; i++) {
    const r = await ev(async (i) => {
      const g = window.__game; await T.load(i);
      T.run(120);
      g.render(0.016);
      const info = g.renderer.info;
      return { i, id: g.world && (g.chamber + 1), pos: T.p(), calls: info.render.calls, tris: info.render.triangles, geos: info.memory.geometries, tex: info.memory.textures, ents: g.world.entities.length, cubes: g.cubes.length };
    }, i);
    console.log(JSON.stringify(r));
    await page.screenshot({ path: `${out}/chamber_${String(i + 1).padStart(2, '0')}.png` });
  }
  console.log('errors:', errs.join('\n'));
  await browser.close();
})();
