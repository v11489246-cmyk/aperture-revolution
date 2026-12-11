// Five documentation screenshots per Underworks level (entrance, wide, machinery detail, puzzle,
// gameplay) into docs/underworks/. Run with the preview server up: node tests/shots_deep.cjs [4-3]
// Each view: [kind, player floor position, look-at point, optional setup run in the page first].
const { open } = require('./helpers.cjs');
const path = require('path');
const only = process.argv[2];
const OUT = path.join(__dirname, '..', 'docs', 'underworks');
const V = {
  '4-1': [
    ['entrance', [0, 0, 1.5], [0, 3, -20]],
    ['wide', [8, 4, -25], [-6, 2, -2]],
    ['machinery', [5, 0, -15], [7.5, 1.6, -20]],
    ['puzzle', [2, 0, -6], [-8, 6, -10]],
    ['gameplay', [6, 0, -9], [-9.9, 7, -9], 'p41'],
  ],
  '4-2': [
    ['entrance', [0, 0, 1.5], [0, 2, -18]],
    ['wide', [7, 3, -22.5], [-6, 1, -4]],
    ['machinery', [-11.5, 0, -6.5], [-13.2, 1.2, -8]],
    ['puzzle', [4, 0, -6], [-9, 1.5, -11]],
    ['gameplay', [6, 0, -14], [-8.9, 4.6, -21.5], 'p42'],
  ],
  '4-3': [
    ['entrance', [0, 0, 1.5], [0, 3, -20]],
    ['wide', [8, 0, -26], [-6, 3, -4]],
    ['machinery', [-12, 0, -9], [-15.6, 0.6, -12]],
    ['puzzle', [0, 0, -9], [-6, 0.6, -33]],
    ['gameplay', [-6, 0, -12], [-6, 0.5, -34], 'r43'],
  ],
  '4-4': [
    ['entrance', [0, 0, 1.5], [0, 1.5, -16]],
    ['wide', [4, 0, -2], [-2, 0.5, -22]],
    ['machinery', [2, 0, -3], [-4.7, 0.8, -1.5]],
    ['puzzle', [3, 0, -4], [0, 1.2, -13]],
    ['gameplay', [0, 0, -16], [-3, 0.5, -31], 'valve44'],
  ],
  '4-5': [
    ['entrance', [-18.5, 10, 0], [0, 4, 0]],
    ['wide', [-14, 10, 5.5], [14, 0, -4]],
    ['machinery', [10, 3, 3], [16, 1, -2]],
    ['puzzle', [-11, 10, 3], [3, -2, -1]],
    ['gameplay', [-8.4, 10, 0.8], [-2, 0, 0.3], 'fire45'],
  ],
  '4-6': [
    ['entrance', [0, 0.3, 3], [0, 2, -18]],
    ['wide', [6, 0.3, 4], [-4, 1, -22]],
    ['machinery', [0, 0.3, -18], [0, 2.2, -24.5]],
    ['puzzle', [-2, 0.3, 4], [-7.7, 0.4, -6]],
    ['gameplay', [-2, 0, 2.5], [-4, 0.3, -16], 'cell46'],
  ],
  '4-7': [
    ['entrance', [0, 0, 1.5], [0, 4, -20]],
    ['wide', [8, 0, -2], [-6, 5, -28]],
    ['machinery', [3, 0, -4], [6, 3, -9.5]],
    ['puzzle', [-6, 5, -6], [-1, 5, -24]],
    ['gameplay', [4, 0, -24], [4, 1.5, -30], 'p47'],
  ],
  '4-8': [
    ['entrance', [0, 0, 3], [0, 0, -18]],
    ['wide', [6, 0, 2], [-3, -6, -30]],
    ['machinery', [0, 0, -31], [-2.3, 1, -34]],
    ['puzzle', [-3, 0, 1], [0, 0, -16]],
    ['gameplay', [1.5, 0, -3], [0, -1, -30], 'p48'],
  ],
};
(async () => {
  const { browser, ev, page, errs } = await open();
  await page.setViewportSize({ width: 1280, height: 720 });
  let n = 0;
  for (const [id, views] of Object.entries(V)) {
    if (only && id !== only) continue;
    for (const [kind, pos, look, setup] of views) {
      await ev(async ([id, pos, look, setup]) => {
        const g = window.__game; await T.load(id); g.state = 'playing';
        T.set(pos, 0); T.run(60); T.lookAt(look);
        // gameplay views: put the level in a mid-solve state (portals placed, a cube carried, power on)
        const S = g.world.signals;
        if (setup === 'p41') { T.fire(0, [5, 1.6, -9], [10, 1.4, -9]); T.fire(1, [8, 1.6, -9], [-10, 7, -9]); }
        if (setup === 'p42') { T.fire(0, [0, 1.6, -5], [9, 1.3, -5]); T.fire(1, [6, 1.6, -14], [-8.9, 4.6, -21.5]); }
        if (setup === 'r43') S.set('pow43', true);
        if (setup === 'valve44') S.set('valve44', true);
        if (setup === 'fire45') { T.fire(0, [-8.4, 11.6, 0.3], [-2, 0, 0.3]); T.fire(1, [-8.4, 11.6, 0], [-5.0, 0.9, 0]); }
        if (setup === 'cell46') { S.set('cell46', true); T.fire(0, [4, 1.5, 0], [7.6, 1.2, 0]); T.fire(1, [-4, 1.5, -2], [-4, 1.2, 4]); }
        if (setup === 'p47') S.set('pump47', true);
        if (setup === 'p48') { S.set('track48', true); S.set('p48', true); }
        const c = g.cubes[0];
        if (setup && c) {   // carry the nearest cube into view
          T.placeCube(c, [pos[0], pos[1] + 1.2, pos[2] - 1.5]); T.run(4); T.lookAt([c.pos.x, c.pos.y, c.pos.z]); g.use();
        }
        T.run(40); T.lookAt(look); T.run(20);
        g.state = 'scripted'; g.dialogue.clear();
      }, [id, pos, look, setup]);
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(OUT, `level_${id.replace('-', '_')}_${kind}.png`) });
      n++;
    }
  }
  console.log('shots', n, 'errors', errs.join('\n') || 'none');
  await browser.close();
})();
