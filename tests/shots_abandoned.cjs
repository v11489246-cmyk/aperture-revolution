// Screenshots of the abandoned area (one per chapter, plus tube views) into docs/abandoned/.
// Run with the preview server up: node tests/shots_abandoned.cjs
const { open } = require('./helpers.cjs');
const path = require('path');
const OUT = path.join(__dirname, '..', 'docs', 'abandoned');
const views = [['5-8', 'climb'], ['6-7', 'crush'], ['7-8', 'crush'], ['8-8', 'bridge'], ['9-6', 'laser'], ['10-7', 'lift'], ['11-8', 'climb'], ['13-8', 'crush'], ['12-1', 'cart'], ['12-2', 'hoist'], ['12-3', 'ledges'], ['14-4', 'express'], ['14-9', 'relay'], ['14-17', 'express'], ['14-3', 'cargo'], ['14-1', 'rush'], ['14-1', 'drop'], ['14-2', 'switchyard']];
(async () => {
  const { browser, ev, page, errs } = await open();
  await page.setViewportSize({ width: 1280, height: 720 });
  for (const [id, type] of views) {
    await ev(async ([id, type]) => {
      const g = window.__game; await T.load(id); g.state = 'playing'; g.holdGauntlets = true;
      const m = g.def.cells.find(c => c.type === type) || g.def.cells[0];
      T.set([1.2, 0, m.z0 - 1], 0); T.run(30); T.lookAt([-1, type === 'express' || type === 'relay' ? 3.5 : 2, m.z0 - Math.min(m.L, 22)]); T.run(3);
      g.state = 'scripted'; g.dialogue.clear();
    }, [id, type]);
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(OUT, `level_${id.replace('-', '_')}_${type}.png`) });
  }
  console.log('errors', errs.join('\n') || 'none');
  await browser.close();
})();
