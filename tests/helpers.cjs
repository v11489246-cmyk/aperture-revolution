// Shared Playwright harness: opens the production preview and installs window.T helpers.
const { chromium } = require('playwright');
async function open(url = process.env.URL || 'http://localhost:4173/') {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errs = [];
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  // DIFF=normal|hard|veryhard|brutal plays on that difficulty (default: the game's default, Brutal)
  if (process.env.DIFF) await page.addInitScript((d) => { const k = 'ar.settings.v1'; let s = {}; try { s = JSON.parse(localStorage.getItem(k)) || {}; } catch {} localStorage.setItem(k, JSON.stringify({ ...s, difficulty: d, veryHardOffered: true, brutalOffered: true })); }, process.env.DIFF);
  await page.goto(url);
  await page.waitForFunction(() => window.__game && window.__game.state === 'title', null, { timeout: 30000 });
  await page.evaluate(() => {
    const g = window.__game;
    const V = (a) => new (g.player.pos.constructor)(a[0], a[1], a[2]);
    g.skipCrumble = true;    // falling ceiling chunks are random; tests/ruins.cjs covers them
    g.skipLiftRide = true;
    g.holdGauntlets = true;  // arrival crushers stay raised; tests/ruins.cjs and solve_ruins.cjs run them for real   // tests teleport through lifts; tests/elevator.cjs drives the real ride
    // seeded randomness: every level load restarts Math.random from a seed taken from the level id, so a
    // run is reproducible (gel spray, sparks and barks all draw on it). Unseeded play is unchanged.
    let rs = 1; const rnd = () => { rs = (rs + 0x6D2B79F5) | 0; let t = Math.imul(rs ^ (rs >>> 15), 1 | rs); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    Math.random = rnd;
    window.T = {
      seed(n) { rs = n | 0; },
      async load(i, cp) { T.seed(typeof i === 'string' ? [...i].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7) : i + 1); document.querySelector('#title').classList.add('hidden'); await g.loadChamber(i, cp); g.state = 'scripted'; document.querySelector('#card').classList.remove('on'); g.dialogue.clear(); },
      run(n, keys = [], each) { const log = []; for (let k = 0; k < n; k++) { g.input.down = new Set(keys); g.tick(1 / 60); g.dialogue.update(1 / 60); if (each) { const r = each(k); if (r === 'stop') break; log.push(r); } } g.input.down = new Set(); return log; },
      p() { const p = g.player.pos; return [p.x, p.y, p.z].map(v => +v.toFixed(2)); },
      set(pos, yaw = 0, pitch = 0) { g.player.respawn({ pos, yaw }); g.player.pitch = pitch; },
      aim(from, to) { const d = [to[0] - from[0], to[1] - from[1], to[2] - from[2]]; const L = Math.hypot(...d); return V(d.map(x => x / L)); },
      fire(i, from, to) { const d = T.aim(from, to); return g.portals.fire(i, V(from), d, d); },
      portals() { return g.portals.portals.map(p => p.placed ? [p.pos.x, p.pos.y, p.pos.z].map(v => +v.toFixed(2)) : null); },
      sig(n) { return !!g.world.signals.get(n); },
      ent(pred) { return g.world.entities.filter(pred); },
      cube(i = 0) { return g.cubes[i]; },
      placeCube(c, pos, yaw = 0) { c.body.setTranslation({ x: pos[0], y: pos[1], z: pos[2] }, true); c.body.setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, true); c.body.setLinvel({ x: 0, y: 0, z: 0 }, true); c.body.setAngvel({ x: 0, y: 0, z: 0 }, true); },
      cpos(c) { const p = c.pos; return [p.x, p.y, p.z].map(v => +v.toFixed(2)); },
      // walk towards a point (xz) for up to n ticks, steering each tick; stops within r
      walkTo(target, n = 600, r = 0.3, extra = []) {
        for (let k = 0; k < n; k++) {
          const p = g.player.pos, dx = target[0] - p.x, dz = target[2] - p.z;
          if (Math.hypot(dx, dz) < r) return k;
          // turn like a player would (max ~6 rad/s) so a carried object can follow the view
          const want = Math.atan2(-dx, -dz); let dy = want - g.player.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
          g.player.yaw += Math.max(-0.1, Math.min(0.1, dy));
          g.input.down = new Set(Math.abs(dy) < 0.6 ? ['KeyW', ...extra] : extra); g.tick(1 / 60);
        }
        g.input.down = new Set(); return -1;
      },
      // walk to the level's exit lift and into it, the way the level lays it out (a departure records its
      // corridor, stairs and hall route on the lift); returns walkTo's result for the last leg
      toLift() {
        const L = g.world.entities.find(e => e.car && 'used' in e && !e.used);
        if (!L) return -1;
        for (const w of (L.route || [])) this.walkTo(w, 500, 0.4);
        return this.walkTo([L.pos.x, L.pos.y, L.pos.z], 400, 0.4);
      },
      // trap runs, played like a player: wait where you stand for the safe moment, then sprint across.
      // A crusher: go as its block lifts past head height. A steam vent: go just after it stops blowing.
      crossCrusher(c, dest) {
        for (let k = 0; k < 900; k++) { const u = (c.t / c.period) % 1; if (u > 0.88 && u < 0.93) break; g.input.down = new Set(); g.tick(1 / 60); }
        return T.dash(dest);
      },
      // sprint to just short of a point, then walk the last metre so you stop in the gap
      dash(dest) {
        const p = g.player.pos, dx = dest[0] - p.x, dz = dest[2] - p.z, L = Math.hypot(dx, dz);
        if (L > 1.2) T.walkTo([dest[0] - dx / L * 0.9, 0, dest[2] - dz / L * 0.9], 300, 0.3, ['ShiftLeft']);
        return T.walkTo(dest, 200, 0.3);
      },
      crossSteam(s, dest) {
        for (let k = 0; k < 900; k++) { const u = (s.t / s.period) % 1; if (u > s.on + 0.02 && u < s.on + 0.08) break; g.input.down = new Set(); g.tick(1 / 60); }
        return T.dash(dest);
      },
      // a ring of spring plates: walk straight at the middle, let a plate throw you, then as soon as you
      // land run straight back in over it (it lies flat while it re-cocks) onto the dais
      ringIn(ring) {
        const c = ring.c, t0 = ring.throws;
        for (let k = 0; k < 300 && ring.throws === t0; k++) {
          const p = g.player.pos; g.player.yaw = Math.atan2(-(c.x - p.x), -(c.z - p.z));
          g.input.down = new Set(['KeyW']); g.tick(1 / 60);
        }
        const thrown = ring.throws > t0;
        let air = 0; for (let k = 0; k < 240; k++) { g.input.down = new Set(); g.tick(1 / 60); air++; if (k > 10 && g.player.grounded) break; }
        const t1 = ring.throws;
        T.walkTo([c.x, 0, c.z], 300, ring.r0 - 0.5, ['ShiftLeft']);
        const p = g.player.pos;
        return { thrown, air, again: ring.throws - t1, onDais: Math.hypot(p.x - c.x, p.z - c.z) < ring.r0 };
      },
      chamber() { return g.chamber; },
      // look straight at a point (yaw/pitch from the eye)
      lookAt(t) { const e = g.player.eye(); const dx = t[0] - e.x, dy = t[1] - e.y, dz = t[2] - e.z; g.player.yaw = Math.atan2(-dx, -dz); g.player.pitch = Math.atan2(dy, Math.hypot(dx, dz)); },
      // carry the held object over a target and let go (held objects float 1.7 m along the view ray)
      dropOn(t, from = null) {
        const d = 1.25; const p = g.player.pos; let dx = p.x - t[0], dz = p.z - t[2]; const L = Math.hypot(dx, dz) || 1;
        if (from) { dx = from[0]; dz = from[1]; } else { dx /= L; dz /= L; }
        T.walkTo([t[0] + dx * d, t[1], t[2] + dz * d], 400, 0.15);
        for (let k = 0; k < 40; k++) { T.lookAt([t[0], t[1] + 0.35, t[2]]); g.input.down = new Set(); g.tick(1 / 60); }
        g.dropHeld(); T.run(60);
      },
      pickup(c) { const p = c.pos; T.lookAt([p.x, p.y, p.z]); g.use(); return g.held === c; },
    };
  });
  return { browser, page, errs, ev: (f, a) => page.evaluate(f, a) };
}
module.exports = { open };
