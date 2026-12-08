// Shared Playwright harness: opens the production preview and installs window.T helpers.
const { chromium } = require('playwright');
async function open(url = 'http://localhost:4173/') {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errs = [];
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(url);
  await page.waitForFunction(() => window.__game && window.__game.state === 'title', null, { timeout: 30000 });
  await page.evaluate(() => {
    const g = window.__game;
    const V = (a) => new (g.player.pos.constructor)(a[0], a[1], a[2]);
    window.T = {
      async load(i, cp) { document.querySelector('#title').classList.add('hidden'); await g.loadChamber(i, cp); g.state = 'scripted'; document.querySelector('#card').classList.remove('on'); g.dialogue.clear(); },
      run(n, keys = [], each) { const log = []; for (let k = 0; k < n; k++) { g.input.down = new Set(keys); g.tick(1 / 60); g.dialogue.update(1 / 60); if (each) { const r = each(k); if (r === 'stop') break; log.push(r); } } g.input.down = new Set(); return log; },
      p() { const p = g.player.pos; return [p.x, p.y, p.z].map(v => +v.toFixed(2)); },
      set(pos, yaw = 0, pitch = 0) { g.player.respawn({ pos, yaw }); g.player.pitch = pitch; },
      aim(from, to) { const d = [to[0] - from[0], to[1] - from[1], to[2] - from[2]]; const L = Math.hypot(...d); return V(d.map(x => x / L)); },
      fire(i, from, to) { const d = T.aim(from, to); return g.portals.fire(i, V(from), d, d); },
      portals() { return g.portals.portals.map(p => p.placed ? [p.pos.x, p.pos.y, p.pos.z].map(v => +v.toFixed(2)) : null); },
      sig(n) { return !!g.world.signals.get(n); },
      ent(cls) { return g.world.entities.filter(e => e.constructor.name === cls); },
      cube(i = 0) { return g.cubes[i]; },
      placeCube(c, pos, yaw = 0) { c.body.setTranslation({ x: pos[0], y: pos[1], z: pos[2] }, true); c.body.setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, true); c.body.setLinvel({ x: 0, y: 0, z: 0 }, true); c.body.setAngvel({ x: 0, y: 0, z: 0 }, true); },
      cpos(c) { const p = c.pos; return [p.x, p.y, p.z].map(v => +v.toFixed(2)); },
      // walk towards a point (xz) for up to n ticks, steering each tick; stops within r
      walkTo(target, n = 600, r = 0.3, extra = []) {
        for (let k = 0; k < n; k++) {
          const p = g.player.pos, dx = target[0] - p.x, dz = target[2] - p.z;
          if (Math.hypot(dx, dz) < r) return k;
          g.player.yaw = Math.atan2(-dx, -dz);
          g.input.down = new Set(['KeyW', ...extra]); g.tick(1 / 60);
        }
        g.input.down = new Set(); return -1;
      },
      chamber() { return g.chamber; },
    };
  });
  return { browser, page, errs, ev: (f, a) => page.evaluate(f, a) };
}
module.exports = { open };
