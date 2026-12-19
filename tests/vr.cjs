// VR test on an emulated Meta Quest 3 (iwer, the Immersive Web Emulation Runtime): enter VR from the
// title screen, walk with the left stick, snap-turn, aim and fire portals with the controllers, check
// both eyes render the portal views, then sprint with X/Y, throw with a trigger and leave VR by clicking both sticks. No real headset is involved.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const URL = process.env.URL || 'http://localhost:4173/';
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errs = [];
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.addInitScript({ path: path.join(__dirname, '../node_modules/iwer/build/iwer.min.js') });
  await page.addInitScript(() => { const d = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); d.ipd = 0.063; window.__xr = d; });
  await page.goto(URL);
  await page.waitForFunction(() => window.__game?.state === 'title', null, { timeout: 30000 });
  const out = {};
  const ok = (name, cond, info) => { out[name] = cond ? 'PASS' : 'FAIL ' + JSON.stringify(info ?? ''); };
  await page.waitForTimeout(300);
  ok('vr button shown', await page.isVisible('#title .vr-btn'));
  await page.click('#title .vr-btn');
  await page.waitForFunction(() => window.__game.vr.presenting && window.__game.state === 'playing', null, { timeout: 60000 });
  ok('entered vr and started', true);
  // a level with the dual device and real walls
  const idx = await page.evaluate(() => window.__game.chambers.findIndex(c => c.id === '2-1'));
  await page.evaluate(async (i) => { const g = window.__game; g.skipLiftRide = true; await g.loadChamber(i); g.player.hasGun = true; g.gunMode = 'dual'; g.dialogue.clear(); }, idx);
  await page.waitForFunction(() => window.__game.state === 'playing' && !window.__game.lockInput, null, { timeout: 30000 });
  await page.waitForTimeout(800);
  const frame = () => page.evaluate(() => new Promise(r => requestAnimationFrame(() => r())));
  const st = () => page.evaluate(() => { const g = window.__game, p = g.player.pos; return { pos: [p.x, p.y, p.z], yaw: g.player.yaw, cam: g.camera.position.toArray(), eye: g.player.eye().toArray() }; });
  const s0 = await st();
  ok('camera at the eye', Math.hypot(s0.cam[0] - s0.eye[0], s0.cam[2] - s0.eye[2]) < 0.3 && Math.abs(s0.cam[1] - s0.eye[1]) < 0.15, s0);
  // left stick forward for a second
  await page.evaluate(() => window.__xr.controllers.left.updateAxes('thumbstick', 0, -1));
  await page.waitForTimeout(1000);
  await page.evaluate(() => window.__xr.controllers.left.updateAxes('thumbstick', 0, 0));
  const s1 = await st();
  const moved = Math.hypot(s1.pos[0] - s0.pos[0], s1.pos[2] - s0.pos[2]);
  ok('left stick walks', moved > 1.0, { moved });
  // walking goes where the head looks: forward is -Z of the yaw
  const dx = s1.pos[0] - s0.pos[0], dz = s1.pos[2] - s0.pos[2];
  const along = (dx * -Math.sin(s0.yaw) + dz * -Math.cos(s0.yaw)) / (moved || 1);
  ok('walks along the view', along > 0.8 || moved < 1.5, { along });
  // snap turn
  const y0 = (await st()).yaw;
  await page.evaluate(() => window.__xr.controllers.right.updateAxes('thumbstick', 1, 0));
  await page.waitForTimeout(250);
  await page.evaluate(() => window.__xr.controllers.right.updateAxes('thumbstick', 0, 0));
  await page.waitForTimeout(150);
  const y1 = (await st()).yaw;
  ok('snap turn 30°', Math.abs(Math.abs(y1 - y0) - Math.PI / 6) < 0.05, { y0, y1 });
  // aim comes from the right controller
  const aim = await page.evaluate(() => { const g = window.__game, a = g.aimRay(), r = g.vr.aim(); return { a: a.dir.toArray(), r: r && r.dir.toArray() }; });
  ok('aim follows right controller', aim.r && Math.abs(aim.a[0] - aim.r[0]) + Math.abs(aim.a[1] - aim.r[1]) + Math.abs(aim.a[2] - aim.r[2]) < 1e-3, aim);
  // turn until the controller points at a surface that takes a portal, then pull the right trigger
  const fireWith = async (hand, idx) => {
    for (let k = 0; k < 12; k++) {
      const can = await page.evaluate(() => { const g = window.__game, a = g.aimRay(); return g.portals.aim(0, a.origin, a.dir, a.dir).ok; });
      if (can) break;
      await page.evaluate(() => window.__xr.controllers.right.updateAxes('thumbstick', 1, 0)); await page.waitForTimeout(120);
      await page.evaluate(() => window.__xr.controllers.right.updateAxes('thumbstick', 0, 0)); await page.waitForTimeout(120);
    }
    const before = await page.evaluate(() => window.__game.shots || 0);
    await page.evaluate((h) => window.__xr.controllers[h].updateButtonValue('trigger', 1), hand);
    // hold until the game has seen the press (slow software rendering can take a while per frame)
    await page.waitForFunction((b) => (window.__game.shots || 0) > b, before, { timeout: 5000 }).catch(() => {});
    await page.evaluate((h) => window.__xr.controllers[h].updateButtonValue('trigger', 0), hand);
    await page.waitForTimeout(350);
    return page.evaluate(([b, i]) => ({ shots: (window.__game.shots || 0) - b, placed: window.__game.portals.portals[i].placed }), [before, idx]);
  };
  const f0 = await fireWith('right', 0);
  ok('right trigger fires blue', f0.shots === 1 && f0.placed, f0);
  // tilt the left controller a little so the orange one lands elsewhere
  await page.evaluate(() => { const g = window.__game; g.vr.turn += 1.2; });
  await page.waitForTimeout(150);
  let f1 = { shots: 0, placed: false };
  for (let k = 0; k < 10 && !f1.placed; k++) {
    // the left trigger fires along the right hand's aim too (one aiming hand)
    f1 = await fireWith('left', 1);
    if (!f1.placed) { await page.evaluate(() => { window.__game.vr.turn += 0.6; }); await page.waitForTimeout(150); }
  }
  ok('left trigger fires orange', f1.placed, f1);
  // look at the blue portal and check both eyes rendered portal views
  const look = await page.evaluate(async () => {
    const g = window.__game, P = g.portals.portals[0];
    const e = g.player.eye(), to = P.pos.clone().sub(e);
    g.vr.turn += Math.atan2(-to.x, -to.z) - g.player.yaw;
    await new Promise(r => setTimeout(r, 1200));
    return { passes: g.portals.stats.passes, maps: g.portals.portals.map(p => p.eyeMaps.map(m => !!m)), views: g.renderer.xr.getCamera().cameras.length };
  });
  ok('portal views per eye', look.views === 2 && look.passes >= 2 && look.maps[0][0] && look.maps[0][1], look);
  await page.screenshot({ path: path.join(process.env.SHOTS || '/tmp', 'vr_view.png') });
  // grip picks up / uses; A jumps
  const j = await page.evaluate(async () => {
    const g = window.__game, y = g.player.pos.y;
    window.__xr.controllers.right.updateButtonValue('a-button', 1);
    let top = y;
    for (let k = 0; k < 20; k++) { await new Promise(r => setTimeout(r, 25)); top = Math.max(top, g.player.pos.y); }
    window.__xr.controllers.right.updateButtonValue('a-button', 0);
    return top - y;
  });
  ok('A jumps', j > 0.3, { rise: j });
  // the in-headset text panel shows subtitles
  const panel = await page.evaluate(async () => { const g = window.__game; const el = document.querySelector('#subtitle'); el.querySelector('.speaker').textContent = 'KESTREL'; el.querySelector('.text').textContent = 'Test line through the portal.'; el.classList.add('on'); await new Promise(r => setTimeout(r, 600)); return { vis: g.vr.panel.visible, text: g.vr.panelText.slice(0, 60) }; });
  ok('subtitle panel', panel.vis, panel);
  // each hand is a grey box; the device replaces the box on the right hand
  const hb = await page.evaluate(() => { const v = window.__game.vr, L = v.hands.left, R = v.hands.right;
    return { left: L?.marker.geometry.type, leftVis: L?.marker.visible, rightVis: R?.marker.visible, gun: window.__game.player.hasGun }; });
  ok('grey box hands', hb.left === 'BoxGeometry' && hb.leftVis && (hb.gun ? !hb.rightVis : hb.rightVis), hb);
  // Y sprints while held
  const sp = await page.evaluate(async () => { const g = window.__game, x = window.__xr.controllers.left;
    x.updateButtonValue('y-button', 1); await new Promise(r => setTimeout(r, 150));
    const on = g.input.held('sprint'), still = g.vr.presenting;
    x.updateButtonValue('y-button', 0); await new Promise(r => setTimeout(r, 150));
    return { on, still, off: !g.input.held('sprint') }; });
  ok('Y sprints', sp.on && sp.still && sp.off, sp);
  // X sprints too
  const sx = await page.evaluate(async () => { const g = window.__game, x = window.__xr.controllers.left;
    x.updateButtonValue('x-button', 1); await new Promise(r => setTimeout(r, 150));
    const on = g.input.held('sprint');
    x.updateButtonValue('x-button', 0); await new Promise(r => setTimeout(r, 150));
    return { on, off: !g.input.held('sprint'), cubes: g.cubes.length }; });
  ok('X sprints', sx.on && sx.off, sx);
  // holding a cube, a trigger throws it (and fires no portal)
  const th = await page.evaluate(async () => { const g = window.__game, c = g.cubes[0], R = window.__xr.controllers.right;
    if (!c) return { noCube: true };
    const p = g.player.pos; c.body.setTranslation({ x: p.x, y: p.y + 1, z: p.z }, true); g.held = c; c.body.setGravityScale(0, true);
    await new Promise(r => setTimeout(r, 200));
    const shots = g.shots || 0;
    R.updateButtonValue('trigger', 1); await new Promise(r => setTimeout(r, 300));
    const thrown = g.held === null, speed = Math.hypot(...Object.values(c.body.linvel()));
    await new Promise(r => setTimeout(r, 300)); R.updateButtonValue('trigger', 0); await new Promise(r => setTimeout(r, 200));
    return { thrown, speed, shotsSame: (g.shots || 0) === shots }; });
  ok('trigger throws held cube', th.thrown && th.speed > 2 && th.shotsSame, th);
  // "back" (a controller button or the browser gesture) doesn't leave the page mid-game
  const back = await page.evaluate(async () => { const g = window.__game; window.__alive = 1; history.back();
    await new Promise(r => setTimeout(r, 600)); return { alive: window.__alive === 1, presenting: g.vr.presenting, state: g.state, guard: !!history.state?.arGuard }; });
  ok('back stays in the game', back.alive && back.presenting && back.state === 'playing' && back.guard, back);
  // clicking both sticks leaves VR and pauses
  await page.evaluate(() => { window.__xr.controllers.left.updateButtonValue('thumbstick', 1); window.__xr.controllers.right.updateButtonValue('thumbstick', 1); });
  await page.waitForFunction(() => !window.__game.vr.presenting, null, { timeout: 10000 }).catch(() => {});
  await page.evaluate(() => { window.__xr.controllers.left.updateButtonValue('thumbstick', 0); window.__xr.controllers.right.updateButtonValue('thumbstick', 0); });
  const after = await page.evaluate(() => ({ presenting: window.__game.vr.presenting, state: window.__game.state, dev: window.__game.device.parent === window.__game.vmScene }));
  ok('both sticks exit VR and pause', !after.presenting && after.state === 'paused', after);
  // desktop rendering still works afterwards
  await page.evaluate(() => window.__game.resume());
  await page.waitForTimeout(400);
  const dev = await page.evaluate(() => ({ dev: window.__game.device.parent === window.__game.vmScene, passes: window.__game.portals.stats.passes }));
  ok('back on screen', dev.dev, dev);
  const bad = errs.filter(e => !/pointer ?lock|requestPointerLock|AudioContext|favicon/i.test(e));
  ok('no errors', bad.length === 0, bad.slice(0, 5));
  console.log(JSON.stringify(out, null, 1));
  console.log(Object.values(out).every(v => v === 'PASS') ? 'ALL PASSED' : 'FAILURES');
  await browser.close();
})();
