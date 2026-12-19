// Online co-op between two browsers through a local PeerJS server (the game normally uses the public
// one). Hosts a room, joins it, then checks level sync, the partner's avatar, shared portals, floor
// buttons, cubes (both directions), switches, the guest finishing a level, the guest's save, leaving.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
(async () => {
  const BASE = process.env.URL || 'http://localhost:4173/';
  const PORT = 9000 + Math.floor(Math.random() * 500);
  const server = spawn(process.execPath, [path.join(__dirname, '../node_modules/peer/dist/bin/peerjs.js'), '--port', String(PORT), '--host', '127.0.0.1', '--path', '/'], { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 1500));
  const url = `${BASE}?peerHost=127.0.0.1&peerPort=${PORT}&peerPath=/&peerSecure=0&ice=none`;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const errs = [];
  const open = async (name) => {
    const ctx = await browser.newContext({ viewport: { width: 800, height: 450 } });
    const page = await ctx.newPage();
    page.on('pageerror', e => errs.push(name + ' pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errs.push(name + ': ' + m.text()); });
    await page.goto(url);
    await page.waitForFunction(() => window.__game?.state === 'title', null, { timeout: 30000 });
    await page.evaluate(() => { window.__game.skipLiftRide = true; });
    return page;
  };
  const host = await open('host'), guest = await open('guest');
  const out = {};
  const ok = (n, c, info) => { out[n] = c ? 'PASS' : 'FAIL ' + JSON.stringify(info ?? ''); };
  const wait = (ms) => new Promise(r => setTimeout(r, ms));
  try {
    // the guest has a save of their own that co-op must not touch
    await guest.evaluate(() => localStorage.setItem('ar.save.marker', '1'));
    const guestSave0 = await guest.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([k]) => /save/i.test(k)))));
    await host.click('#title [data-act="coop"]');
    await host.click('[data-act="coop-host"]');
    await host.waitForFunction(() => /^[A-Z0-9]{5}$/.test(document.querySelector('#coop-code').textContent), null, { timeout: 15000 });
    const code = await host.textContent('#coop-code');
    await guest.click('#title [data-act="coop"]');
    await guest.fill('#coop-join-code', code.toLowerCase());
    await guest.click('[data-act="coop-join"]');
    await Promise.all([host, guest].map(p => p.waitForFunction(() => window.__game.coop.connected, null, { timeout: 20000 })));
    ok('connect by room code', true);
    // find a level with a floor button that people can press and a cube
    let lvl = -1;
    for (const id of ['1-2', '1-3', '1-4', '1-5', '1-6', '1-7', '2-2', '2-3']) {
      const r = await host.evaluate(async (id) => {
        const g = window.__game, i = g.chambers.findIndex(c => c.id === id);
        document.querySelector('#coop').classList.add('hidden');
        await g.loadChamber(i);
        const b = g.world.entities.find(e => e.cubeOnly === false && e.signal && e.top);
        return { i, ok: !!b && g.cubes.length > 0 };
      }, id);
      if (r.ok) { lvl = r.i; break; }
    }
    ok('found a test level', lvl >= 0, lvl);
    await guest.waitForFunction((i) => window.__game.chamber === i && window.__game.state === 'playing', lvl, { timeout: 30000 });
    ok('guest follows the host into the level', true);
    await Promise.all([host, guest].map(p => p.evaluate(() => { const g = window.__game; g.player.hasGun = true; g.gunMode = 'dual'; g.dialogue.clear(); })));
    // the guest moves somewhere; the host sees the partner there
    const spot = await host.evaluate(() => { const s = window.__game.spawn.pos; return [s[0] + 1.5, s[1], s[2] - 1]; });
    await guest.evaluate((s) => window.__game.player.respawn({ pos: s, yaw: 0 }), spot);
    await wait(900);
    const av = await host.evaluate(() => { const c = window.__game.coop, a = c.avatar; return a ? { vis: a.visible, p: a.position.toArray(), body: !!c.remoteBody } : null; });
    ok('partner avatar where the guest stands', av && av.vis && Math.hypot(av.p[0] - spot[0], av.p[2] - spot[2]) < 0.3, { av, spot });
    // portals: the host opens blue, the guest opens red; each appears for the other
    const fire = (page, i) => page.evaluate((i) => {
      const g = window.__game, V = g.player.pos.constructor, e = g.player.eye();
      for (let yaw = 0; yaw < 6.3; yaw += 0.1) for (const py of [0, 0.15, -0.15, 0.3]) {
        const d = new V(-Math.sin(yaw + i * 2), py, -Math.cos(yaw + i * 2)).normalize();
        const r = g.portals.aim(i, e, d, d);
        if (r.ok) { g.portals.place(i, r.center, r.normal, r.up); return r.center.toArray(); }
      }
      return null;
    }, i);
    const blue = await fire(host, 0);
    await wait(500);
    const gBlue = await guest.evaluate(() => { const p = window.__game.portals.portals[0]; return p.placed ? p.pos.toArray() : null; });
    ok('host portal opens for the guest', blue && gBlue && Math.hypot(blue[0] - gBlue[0], blue[1] - gBlue[1], blue[2] - gBlue[2]) < 1e-3, { blue, gBlue });
    const red = await fire(guest, 1);
    await wait(500);
    const hRed = await host.evaluate(() => { const p = window.__game.portals.portals[1]; return p.placed ? p.pos.toArray() : null; });
    ok('guest portal opens for the host', red && hRed && Math.hypot(red[0] - hRed[0], red[1] - hRed[1], red[2] - hRed[2]) < 1e-3, { red, hRed });
    ok('host keeps its own blue portal', await host.evaluate(() => window.__game.portals.portals[0].placed));
    // floor button: the guest stands on it, the host's button goes down
    const btn = await host.evaluate(() => { const b = window.__game.world.entities.find(e => e.cubeOnly === false && e.signal && e.top); return { pos: b.pos.toArray(), signal: b.signal }; });
    // keep cubes off it first
    await host.evaluate((p) => { const g = window.__game; for (const c of g.cubes) if (Math.hypot(c.pos.x - p[0], c.pos.z - p[2]) < 1.5) c.body.setTranslation({ x: p[0] + 3, y: p[1] + 1, z: p[2] + 3 }, true); }, btn.pos);
    await wait(600);
    const before = await host.evaluate((b) => window.__game.world.entities.find(e => e.signal === b.signal && e.top).pressed, btn);
    await guest.evaluate((p) => window.__game.player.respawn({ pos: p, yaw: 0 }), [btn.pos[0], btn.pos[1] + 0.21, btn.pos[2]]);
    await wait(900);
    const after = await host.evaluate((b) => ({ pressed: window.__game.world.entities.find(e => e.signal === b.signal && e.top).pressed, sig: !!window.__game.world.signals.get(b.signal) }), btn);
    ok('partner presses a floor button', !before && after.pressed && after.sig, { before, after });
    await guest.evaluate((s) => window.__game.player.respawn({ pos: s, yaw: 0 }), spot);
    // cubes: the host's cube moves for the guest
    const h0 = await host.evaluate(() => { const g = window.__game, c = g.cubes[0], h = c.home; c.body.setTranslation({ x: h.x + 0.4, y: h.y + 1.2, z: h.z + 0.3 }, true); c.body.setLinvel({ x: 0, y: 0, z: 0 }, true); return [h.x + 0.4, h.z + 0.3]; });
    await wait(1500);
    const hc = await host.evaluate(() => { const p = window.__game.cubes[0].pos; return [p.x, p.y, p.z]; });
    const gc = await guest.evaluate(() => { const p = window.__game.cubes[0].pos; return [p.x, p.y, p.z]; });
    ok('host cube moves for the guest', Math.hypot(hc[0] - h0[0], hc[2] - h0[1]) < 0.6 && Math.hypot(gc[0] - hc[0], gc[1] - hc[1], gc[2] - hc[2]) < 0.25, { h0, hc, gc });
    // the guest carries the cube: the host sees it in the guest's hands and cannot take it
    await guest.evaluate(() => { const g = window.__game; const h = g.cubes[0].home; g.player.respawn({ pos: [h.x + 1.7, h.y - 0.5, h.z], yaw: Math.PI / 2 }); g.held = g.cubes[0]; g.held.body.setGravityScale(0, true); });
    await guest.evaluate(() => { const g = window.__game; for (let k = 0; k < 30; k++) g.tick(1 / 60); });
    await wait(900);
    const carry = await Promise.all([guest, host].map(p => p.evaluate(() => { const c = window.__game.cubes[0].pos; return [c.x, c.y, c.z]; })));
    const blocked = await host.evaluate(() => window.__game.coop.partnerHolds(window.__game.cubes[0]));
    ok('guest-carried cube follows on the host', Math.hypot(carry[0][0] - carry[1][0], carry[0][1] - carry[1][1], carry[0][2] - carry[1][2]) < 0.3, carry);
    ok('host cannot grab the cube the guest carries', blocked);
    await guest.evaluate(() => window.__game.dropHeld());
    // switch presses travel too (if the level has a pedestal switch)
    const sw = await host.evaluate(() => { const g = window.__game, k = g.world.entities.findIndex(e => typeof e.press === 'function' && 'toggle' in e); return k; });
    if (sw >= 0) {
      await guest.evaluate((k) => { const g = window.__game, e = g.world.entities[k]; e.press(); g.coop.switchPressed(e); }, sw);
      await wait(400);
      ok('switch press reaches the partner', await host.evaluate((k) => window.__game.world.entities[k].on, sw));
    }
    // the guest reaches the exit: both move on to the next level
    await guest.evaluate(() => window.__game.completeChamber());
    await Promise.all([host, guest].map(p => p.waitForFunction((i) => window.__game.chamber === i + 1 && window.__game.state === 'playing', lvl, { timeout: 30000 })));
    ok('guest at the exit moves both on', true);
    const guestSave1 = await guest.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([k]) => /save/i.test(k)))));
    ok("guest's own save untouched", guestSave0 === guestSave1, { guestSave0, guestSave1 });
    // the guest cannot pick levels
    const pick = await guest.evaluate(async () => { const g = window.__game, c = g.chamber; await g.startGame(0); return g.chamber === c; });
    ok('only the host picks levels', pick);
    // leaving
    await host.evaluate(() => window.__game.coop.leave());
    await guest.waitForFunction(() => !window.__game.coop.connected, null, { timeout: 15000 });
    const gone = await guest.evaluate(() => ({ av: !!window.__game.coop.avatar, st: window.__game.state }));
    ok('partner leaving is handled', !gone.av && gone.st === 'playing', gone);
  } catch (e) { out.exception = String(e).slice(0, 400); }
  const bad = errs.filter(e => !/pointer ?lock|AudioContext|favicon|GL Driver/i.test(e));
  ok('no errors', bad.length === 0, bad.slice(0, 6));
  console.log(JSON.stringify(out, null, 1));
  console.log(Object.values(out).every(v => v === 'PASS') ? 'ALL PASSED' : 'FAILURES');
  await browser.close();
  server.kill();
})();
