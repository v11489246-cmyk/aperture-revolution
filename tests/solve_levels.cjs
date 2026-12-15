// Scripted start-to-finish solutions for the levels added in the 3x8 campaign restructure and for
// the final boss. Each step uses only actions a player has (firing apertures at visible surfaces,
// walking, jumping, using, carrying); positions are teleported only to stand where a player could
// walk. Run with the preview server up: node tests/solve_levels.cjs [levelId]
const { open } = require('./helpers.cjs');
const only = process.argv[2];
(async () => {
  const { browser, ev, errs } = await open();
  let failed = 0;
  const run = async (name, fn) => {
    if (only && name !== only) return;
    const r = await ev(fn);
    console.log(name, JSON.stringify(r));
    if (!r.passed) failed++;
  };
  await ev(() => {
    const g = window.__game;
    // exit reached: the level's ExitLift calls completeChamber; record instead of loading the next
    g.completeChamber = async () => { window.__completed = g.chamber; };
    T.reset = () => { window.__completed = -1; };
    T.done = () => window.__completed === g.chamber;
    T.v = () => { const v = g.player.vel; return [v.x, v.y, v.z].map(x => +x.toFixed(2)); };
    T.use = () => g.use();
    T.sentries = () => g.cubes.filter(c => c.type === 'sentry');
    T.runTo = (target, n = 600, r = 0.3) => T.walkTo(target, n, r);
    // drop a redirection cube on a spot; if the signal stays off, pick it up, turn 45 degrees, retry
    // carry the cube to `spot`, turn it (Z/X, 45-degree steps) so it faces world yaw `yaw`, set it down
    T.placeFacing = (c, spot, yaw, from = [0, 1]) => {
      if (g.held !== c) { const p = c.pos; T.walkTo([p.x + from[0] * 1.2, p.y, p.z + from[1] * 1.2], 300, 0.3); if (!T.pickup(c)) return false; }
      T.walkTo([spot[0] + from[0] * 1.25, spot[1], spot[2] + from[1] * 1.25], 400, 0.15);
      for (let i = 0; i < 40; i++) { T.lookAt([spot[0], spot[1] + 0.35, spot[2]]); g.input.down = new Set(); g.tick(1 / 60); }
      const want = yaw - g.player.yaw - Math.PI, step = Math.PI / 4;
      let turns = Math.round((want - g.heldRot) / step) % 8; if (turns < 0) turns += 8;
      for (let i = 0; i < turns; i++) g.rotateHeld(1);
      for (let i = 0; i < 40; i++) { T.lookAt([spot[0], spot[1] + 0.35, spot[2]]); g.input.down = new Set(); g.tick(1 / 60); }
      g.dropHeld(); T.run(40);
      return true;
    };
    // try each of the eight facings until the signal comes on (a player turning the cube until the beam lands)
    T.aimCube = (c, spot, sig, from = [0, 1]) => {
      for (let k = 0; k < 8; k++) { if (!T.placeFacing(c, spot, k * Math.PI / 4, from)) return 'nopick' + k; if (T.sig(sig)) return k; }
      return -1;
    };
    // step forward into whatever is ahead until pred() holds
    T.stepUntil = (yaw, pred, n = 240) => { g.player.yaw = yaw; g.player.pitch = 0; return T.run(n, ['KeyW'], () => (pred() ? 'stop' : 0)).length; };
  });

  await run('1-4', async () => {
    const g = window.__game; await T.load('1-4'); T.reset();
    const out = {};
    T.set([8, 0, -8], 0);
    out.blue = T.fire(0, [8, 1.6, -8], [11.95, 1.5, -8]);              // east wall, floor level
    out.red = !!g.portals.portals[1].fixed;                            // orange: built into the gallery wall
    T.walkTo([10.6, 0, -8], 300, 0.2); g.player.yaw = -Math.PI / 2;
    T.run(120, ['KeyW'], () => (g.player.pos.y > 4 ? 'stop' : 0));      // step into the east aperture
    T.run(20);
    out.onGallery = T.p();
    const c1 = g.cubes[0];
    T.walkTo([-8, 5, -18.6], 300, 0.2);
    out.preHold = [T.p(), T.cpos(c1)]; out.held1 = T.pickup(c1);
    T.walkTo([-5.4, 5, -20], 300, 0.2); T.run(40, ['KeyW']);           // walk off the gallery edge with it
    T.dropOn([-3, 0, -20]);
    out.plateA = T.sig('plateA');
    // back up through the east aperture and fire into the glass room from the gallery
    T.walkTo([10.6, 0, -8], 600, 0.2); g.player.yaw = -Math.PI / 2; T.run(90, ['KeyW']);
    T.set([-7, 5, -20], Math.PI / 2);
    out.blue2 = T.fire(0, [-7, 6.6, -20], [11.95, 1.8, -22]);   // low on the wall: step back in over its rim
    out.redAt = T.portals()[1];
    T.set([-10.3, 5, T.portals()[1][2]], Math.PI / 2);
    T.run(90, ['KeyW']);                                               // into the gallery-wall aperture
    out.inGlass = T.p();
    const c2 = g.cubes[1];
    out.held2 = T.pickup(c2);
    T.walkTo([10.6, 0, -22], 300, 0.2); T.lookAt([12, 1.6, -22]); T.run(90, ['KeyW']);
    out.backOnGallery = T.p();
    T.walkTo([-5.4, 5, -20], 300, 0.2); T.run(40, ['KeyW']);
    T.dropOn([3, 0, -20]);
    out.plateB = T.sig('plateB');
    T.walkTo([0, 0, -24], 400, 0.3); T.walkTo([0, 0, -32], 400, 0.4);
    T.run(30);
    if (!T.done()) { T.toLift(); T.run(30); } out.end = T.p(); out.passed = T.done() && out.plateA && out.plateB;
    return out;
  });

  await run('1-8', async () => {
    const g = window.__game; await T.load('1-8'); T.reset();
    const out = {};
    out.blue = T.fire(0, [0.3, 5, 2], [0.3, 0, 2]);
    out.red = !!g.portals.portals[1].fixed;                            // orange: built into the launch panel
    T.set([0.3, 9, 2], 0);
    T.run(240);
    out.landed = T.p();
    const s = T.sentries()[0];
    T.walkTo([5, 3, -14], 400, 0.3); T.walkTo([5, 3, -17.5], 300, 0.3);
    out.heldSentry = T.pickup(s);
    T.walkTo([5, 3, -13], 200, 0.3);
    g.dropHeld(); T.run(120);
    out.sentryOff = s.disabled;
    T.walkTo([-1.8, 3, -17.5], 400, 0.25);
    out.atSwitch = T.p(); T.lookAt([-3, 4.1, -17.5]); T.use(); T.run(2);
    out.gate = T.sig('gate');
    T.walkTo([0, 3, -20], 200, 0.3); T.walkTo([0, 3, -29], 300, 0.4);
    T.run(30);
    if (!T.done()) { T.toLift(); T.run(30); } out.end = T.p(); out.passed = T.done() && out.sentryOff && out.gate;
    return out;
  });

  await run('2-4', async () => {
    const g = window.__game; await T.load('2-4'); T.reset();
    const out = {}, c = g.cubes[0];
    T.walkTo([7, 0, 0], 400, 0.3);
    out.held = T.pickup(c);
    out.cubeTurns = T.aimCube(c, [-8, 0, -6], 'rA', [0.7, -0.7]);
    out.rA = T.sig('rA'); out.cubeAt = T.cpos(c);
    T.set([0, 0, -12], 0);
    out.blue = T.fire(0, [0, 1.6, -12], [-13.9, 6, -26]);
    out.red = T.fire(1, [8, 1.6, -10], [13.9, 1.35, -10]);
    T.run(10);
    out.rB = T.sig('rB'); out.bridge = T.sig('bridgeOn');
    T.walkTo([0, 0, -13.5], 300, 0.3); T.walkTo([0, 0, -24], 600, 0.3); T.walkTo([0, 0, -39.5], 600, 0.4);
    T.run(20);
    if (!T.done()) { T.toLift(); T.run(30); } out.end = T.p(); out.passed = T.done() && out.rA && out.rB;
    return out;
  });

  await run('2-8', async () => {
    const g = window.__game; await T.load('2-8'); T.reset();
    const out = {};
    out.blue = T.fire(0, [4, 1.6, -1.5], [7.9, 1.5, 0]);
    out.red = T.fire(1, [-2, 1.6, -5], [-7.9, 1.5, -30]);
    T.run(10); out.power = T.sig('power'); out.revBefore = T.sig('rev');
    T.run(150); out.flipped = T.sig('kflipped'); out.revAfterFlip = T.sig('rev');
    // climb to the switch: red on the ledge panel, step into the east panel
    out.blue2 = T.fire(0, [5.5, 1.6, 0.5], [5.5, 1.5, 3.95]);
    out.red2 = T.fire(1, [6, 1.6, -4], [-7.95, 6.6, -4]);
    T.set([T.portals()[0][0], 0, 2.6], Math.PI);
    T.stepUntil(Math.PI, () => g.player.pos.y > 4); T.run(20);
    out.onLedge = T.p();
    T.walkTo([-4.9, 5, -4], 300, 0.2); T.lookAt([-6, 6.1, -4]); T.use(); T.run(2);
    out.sw = T.sig('sw');
    out.blue3 = T.fire(0, [-5, 6.6, -3], [7.9, 1.5, 0]);
    out.red3 = T.fire(1, [-5, 6.6, -3], [-7.9, 1.5, -30]);
    T.run(10); out.p3 = T.portals(); out.powerAgain = T.sig('power'); out.revNow = T.sig('rev');
    // fetch the cube and ride the conduit
    T.walkTo([-2, 5, -4], 200, 0.3); T.walkTo([1, 0, -4], 200, 0.4);
    const c = g.cubes[0];
    T.walkTo([5.3, 0, 2], 400, 0.3); out.held = T.pickup(c);
    T.walkTo([3, 0, -4.5], 300, 0.25);
    let maxZ = 0; T.run(900, [], () => { maxZ = g.player.pos.z; return g.player.pos.z < -30 ? 'stop' : 0; });
    out.rode = T.p();
    T.run(60, ['KeyA']); T.run(60);
    out.landed = T.p(); out.stillHeld = g.held === c;
    T.dropOn([-4, 0, -30]); out.plate = T.sig('farPlate');
    T.walkTo([0, 0, -33], 300, 0.3); T.walkTo([0, 0, -41], 300, 0.4); T.run(20);
    if (!T.done()) { T.toLift(); T.run(30); } out.end = T.p(); out.passed = T.done() && out.flipped && !out.revAfterFlip && out.sw && out.plate;
    return out;
  });

  await run('3-2', async () => {
    const g = window.__game; await T.load('3-2'); T.reset();
    const out = {};
    T.walkTo([0, 0, -4], 400, 0.2); g.player.yaw = 0; T.run(20, ['KeyW']);
    T.run(150);
    out.mid = T.p();
    out.blue = T.fire(0, [2, 1.6, -22], [7.9, 2.5, -24]);
    out.red = T.fire(1, [6, 1.6, -24], [-7, 7, -35.9]);
    T.walkTo([0.3, 0, -24], 300, 0.15); g.player.yaw = -Math.PI / 2; T.run(10, ['KeyW']);
    T.run(200, [], () => (g.player.pos.x < -3 && g.player.pos.y > 4.5 && g.player.grounded ? 'stop' : 0));
    out.onLedge = T.p();
    T.walkTo([-4.2, 5, -33], 400, 0.3); T.walkTo([-4.2, 5, -42], 400, 0.4); T.run(20);
    if (!T.done()) { T.toLift(); T.run(30); } out.end = T.p(); out.passed = T.done();
    return out;
  });

  await run('3-4', async () => {
    const g = window.__game; await T.load('3-4'); T.reset();
    const out = {};
    out.blue = T.fire(0, [0, 1.6, -1], [-13.95, 1.5, -1]);
    out.red = T.fire(1, [-12, 1.6, -2], [13.95, 6.5, -2]);
    T.set([-12.4, 0, T.portals()[0][2]], Math.PI / 2);
    T.stepUntil(Math.PI / 2, () => g.player.pos.y > 4); T.run(20);
    out.onShelf = T.p();
    const c = g.cubes[0];
    T.walkTo([12, 5, -2], 300, 0.3); out.held = T.pickup(c);
    T.walkTo([6, 0, -1], 300, 0.4); out.down = T.p(); T.walkTo([-2, 0, -0.5], 400, 0.3); out.prePad = [T.p(), g.held === c];
    T.walkTo([-2, 0, -2.2], 400, 0.2); g.player.yaw = 0; T.run(20, ['KeyW']);
    out.fly = []; T.run(150, [], (k) => { if (k % 15 === 0) out.fly.push(T.p().concat([g.held === c])); });
    out.island = T.p(); out.stillHeld = g.held === c;
    out.turns = T.aimCube(c, [-2, 0, -22], 'sky');
    out.sky = T.sig('sky');
    { const L = g.world.entities.find(e => e.beams && e.result !== undefined); out.cubeAt = T.cpos(c); out.segs = (L.result?.segs || []).map(s => [s.a, s.b].map(v => [v.x, v.y, v.z].map(n => +n.toFixed(1)))); out.pl = T.p(); }
    T.walkTo([-4.6, 0, -20.8], 300, 0.3); T.walkTo([-4.2, 0, -25.5], 300, 0.3); out.walk = []; for (let i = 0; i < 40; i++) { T.walkTo([-4, 0, -34], 10, 0.3); out.walk.push(T.sig('sky')); }
    out.walk = out.walk.every(Boolean); T.walkTo([-4, 0, -47], 600, 0.4); T.run(20);
    if (!T.done()) { T.toLift(); T.run(30); } out.end = T.p(); out.passed = T.done() && out.sky;
    return out;
  });

  await run('3-5', async () => {
    const g = window.__game; await T.load('3-5'); T.reset();
    const out = {};
    out.blue = T.fire(0, [0, 1.6, -14], [-11.95, 2, -14]);
    out.red = T.fire(1, [-6, 1.6, 0], [-6, 2, 3.95]);
    T.run(600, [], () => (T.sig('cO') ? 'stop' : 0));
    out.cO = T.sig('cO');
    const c = g.cubes[0];
    T.walkTo([7, 0, -1], 300, 0.3); out.held = T.pickup(c);
    out.turns = T.aimCube(c, [6, 0, -21], 'rL');
    out.rL = T.sig('rL'); out.orbOff = !T.sig('orbPower');
    T.run(10); out.cOStill = T.sig('cO');
    T.walkTo([0, 0, -26], 400, 0.3); T.walkTo([0, 0, -35], 400, 0.4); T.run(20);
    if (!T.done()) { T.toLift(); T.run(30); } out.end = T.p(); out.passed = T.done() && out.cO && out.rL;
    return out;
  });

  await run('3-7', async () => {
    const g = window.__game; await T.load('@The Breach'); T.reset();
    const out = {};
    out.blue = T.fire(0, [-7, 1.6, 0], [-7, 1.5, 3.95]);
    out.red = T.fire(1, [-7, 1.6, 0], [-6.5, 4.5, -18.05]);
    T.set([-7, 0, 2.6], Math.PI);
    T.stepUntil(Math.PI, () => g.player.pos.z < -10); T.run(60);
    out.behind = T.p();
    const [s1, s2] = T.sentries();
    T.walkTo([-4, 0, -17.6], 300, 0.25); out.h1 = T.pickup(s1); T.walkTo([-6, 0, -15], 200, 0.3); g.dropHeld(); T.run(90);
    T.walkTo([4, 0, -17.6], 400, 0.25); out.h2 = T.pickup(s2); T.walkTo([6, 0, -15], 200, 0.3); g.dropHeld(); T.run(90);
    out.sentriesOff = [s1.disabled, s2.disabled];
    T.walkTo([0, 0, -17], 300, 0.3); T.walkTo([0, 0, -22], 300, 0.3);
    out.portalsAfterField = T.portals();
    out.blue2 = T.fire(0, [0, 1.6, -22], [-9.95, 2, -26]);
    out.red2 = T.fire(1, [6, 1.6, -24], [6, 2, -18.65]);
    T.run(600, [], () => (T.sig('cpow') ? 'stop' : 0));
    out.cpow = T.sig('cpow');
    T.walkTo([0, 0, -28.4], 300, 0.2);
    T.run(600, [], () => (g.player.pos.y > 9.6 ? 'stop' : 0));
    out.top = T.p();
    g.player.yaw = 0; T.run(60, ['KeyW']); T.run(30);
    out.onLedge = T.p();
    T.walkTo([3, 8, -34.8], 300, 0.2); T.lookAt([3, 9.1, -36]); T.use(); T.run(2);
    out.kdoor = T.sig('kdoor');
    T.walkTo([0, 8, -42], 200, 0.3); T.walkTo([0, 8, -51], 300, 0.4); T.run(20);
    if (!T.done()) { T.toLift(); T.run(30); } out.end = T.p(); out.passed = T.done() && out.cpow && out.kdoor;
    return out;
  });

  // ---------------------------------------------------------------- 3-8 and chapter 4 (chapter_lockdown.js)
  await run('3-8', async () => {
    const g = window.__game; await T.load('@Archive Vault'); T.reset();
    const out = {};
    out.wrenCaged = !!g.wren && !g.wren.follow;
    out.blue = T.fire(0, [-7, 1.6, 0], [-7, 1.5, 3.95]);
    out.red = T.fire(1, [-8, 1.6, -12], [9.95, 7, -19]);
    T.set([-7, 0, 2.6], Math.PI); T.stepUntil(Math.PI, () => g.player.pos.y > 4); T.run(40);
    out.onShelf = T.p();
    const c = g.cubes.find(k => k.type !== 'redirect'), r = g.cubes.find(k => k.type === 'redirect');
    T.walkTo([8.4, 5, -19], 300, 0.2); out.held = T.pickup(c);
    T.walkTo([2, 0, -17], 400, 0.3); T.dropOn([-3, 0, -13]); out.vB = T.sig('vB');
    out.turns = T.aimCube(r, [3, 0, -6], 'vA');
    T.run(30); out.open = T.sig('vaultOpen'); out.wrenFree = !!g.wren && g.wren.follow;
    T.walkTo([0, 0, -28], 400, 0.3); T.walkTo([0, 0, -37], 400, 0.4); T.run(20);
    if (!T.done()) { T.toLift(); T.run(30); } out.end = T.p(); out.passed = T.done() && out.wrenCaged && out.open && out.wrenFree;
    return out;
  });

  await run('4-1', async () => {
    const g = window.__game; await T.load('@Lockdown'); T.reset();
    const out = { hostile: g.companion?.baseMood, wren: !!g.wren };
    const c = g.cubes.find(k => k.type !== 'sentry');
    T.walkTo([6, 0, 1.3], 300, 0.3); out.held = T.pickup(c);
    T.dropOn([6, 0, -30]); out.p1 = T.sig('p1');
    T.walkTo([-7, 0, 1], 400, 0.3);
    out.blue = T.fire(0, [-7, 1.6, 0], [-7, 1.5, 3.95]);
    out.red = T.fire(1, [-7, 1.6, 0], [-9.95, 7, -28]);
    T.set([-7, 0, 2.6], Math.PI); T.stepUntil(Math.PI, () => g.player.pos.y > 4); T.run(40);
    out.onLedge = T.p();
    T.walkTo([-5.9, 5, -24], 300, 0.2); T.lookAt([-7, 6.1, -24]); T.use(); T.run(2);
    out.s1 = T.sig('s1'); const t0 = g.time || 0;
    T.walkTo([-3, 0, -25], 200, 0.4, ['ShiftLeft']); T.walkTo([0, 0, -35], 300, 0.4, ['ShiftLeft']); T.walkTo([0, 0, -38], 100, 0.4, ['ShiftLeft']);
    out.through = T.p();
    T.walkTo([0, 0, -45], 300, 0.4); T.run(20);
    if (!T.done()) { T.toLift(); T.run(30); } out.end = T.p(); out.passed = T.done() && out.p1 && out.s1 && out.hostile === 'hostile' && out.wren;
    return out;
  });

  await run('4-2', async () => {
    const g = window.__game; await T.load('@Coolant'); T.reset();
    const out = {};
    out.b1 = T.fire(0, [-4, 1.6, 1], [-9.95, 1.5, 1]);
    out.r1 = T.fire(1, [-8, 1.6, 2], [9.95, 7, 2]);
    T.set([-8.4, 0, 1], Math.PI / 2); T.stepUntil(Math.PI / 2, () => g.player.pos.y > 4); T.run(40);
    out.onShelf = T.p();
    const c = g.cubes[0];
    T.walkTo([7.4, 5, 2], 300, 0.2); out.held = T.pickup(c);
    T.walkTo([3, 0, -2], 400, 0.3); g.dropHeld(); T.run(60);
    out.b2 = T.fire(0, [0, 1.6, -4], [9.95, 1.5, -6]);
    out.r2 = T.fire(1, [0, 1.6, -4], [-9.95, 1.5, -34]);
    T.run(30); out.bpow = T.sig('bpow');
    T.walkTo([c.pos.x, 0, c.pos.z + 1.2], 300, 0.3); out.held2 = T.pickup(c);
    T.walkTo([0, 0, -7], 300, 0.3); T.walkTo([0, 0, -29], 600, 0.3);
    out.across = T.p();
    T.dropOn([-5, 0, -31]); out.plate = T.sig('plate');
    T.walkTo([0, 0, -39], 300, 0.3); T.walkTo([0, 0, -48], 300, 0.4); T.run(20);
    if (!T.done()) { T.toLift(); T.run(30); } out.end = T.p(); out.passed = T.done() && out.bpow && out.plate;
    return out;
  });

  await run('4-3', async () => {
    const g = window.__game; await T.load('@Orbital'); T.reset();
    const out = {};
    T.walkTo([0, 0, -6], 300, 0.3);
    out.b = T.fire(0, [0, 1.6, -6], [-9.95, 2, -12]);
    out.rA = T.fire(1, [0, 1.6, -6], [6, 2, 3.95]);
    T.run(900, [], () => (T.sig('cA') ? 'stop' : 0)); out.cA = T.sig('cA');
    out.rB = T.fire(1, [0, 1.6, -6], [-6, 2, 3.95]);
    T.run(900, [], () => (T.sig('cB') ? 'stop' : 0)); out.cB = T.sig('cB');
    T.walkTo([0, 0, -24.4], 400, 0.2);
    T.run(600, [], () => (g.player.pos.y > 9.6 ? 'stop' : 0)); out.top = T.p();
    g.player.yaw = 0; T.run(60, ['KeyW']); T.run(30); out.onLedge = T.p();
    T.walkTo([0, 8, -34], 300, 0.3); T.walkTo([0, 8, -43], 300, 0.4); T.run(20);
    if (!T.done()) { T.toLift(); T.run(30); } out.end = T.p(); out.passed = T.done() && out.cA && out.cB;
    return out;
  });

  await run('4-4', async () => {
    const g = window.__game; await T.load('@Twin Plates'); T.reset();
    const out = {};
    const [a, b] = g.cubes;
    T.walkTo([-6, 0, -0.8], 300, 0.3); out.heldA = T.pickup(a);
    T.walkTo([0, 0, -3.6], 400, 0.2); g.player.yaw = 0; T.run(30, ['KeyW']); T.run(150);
    out.island = T.p(); out.stillHeld = g.held === a;
    T.dropOn([2.2, 0, -20]); out.p1 = T.sig('p1');
    T.walkTo([0, 0, -22.8], 300, 0.2); g.player.yaw = 0; T.run(20, ['KeyW']); T.run(150);
    out.gantry = T.p();
    out.blue = T.fire(0, [-4, 1.6, -36], [-11.95, 1.5, -37]);
    out.red = T.fire(1, [-8, 1.6, -36], [11.95, 7, -38.5]);
    T.set([-10.4, 0, -37], Math.PI / 2); T.stepUntil(Math.PI / 2, () => g.player.pos.y > 4); T.run(40);
    out.onShelf = T.p();
    T.walkTo([7.6, 5, -38.5], 300, 0.2); out.heldB = T.pickup(b);
    T.walkTo([2, 0, -36], 400, 0.3); T.dropOn([-5, 0, -35]); out.p2 = T.sig('p2');
    T.walkTo([0, 0, -41], 300, 0.3); T.walkTo([0, 0, -50], 300, 0.4); T.run(20);
    if (!T.done()) { T.toLift(); T.run(30); } out.end = T.p(); out.passed = T.done() && out.p1 && out.p2;
    return out;
  });

  await run('4-5', async () => {
    const g = window.__game; await T.load('@Firewall'); T.reset();
    const out = {};
    T.walkTo([0, 0, -2], 300, 0.3);
    out.blue = T.fire(0, [0, 1.6, -2], [-9.95, 1.5, -6]);
    out.red = T.fire(1, [0, 1.6, -2], [7, 1.5, 3.95]);
    T.run(30); out.r1 = T.sig('r1');
    const c = g.cubes.find(k => k.type !== 'sentry');
    T.walkTo([-7, 0, -0.8], 300, 0.3); out.held = T.pickup(c);
    T.walkTo([-5, 0, -15], 400, 0.3); T.walkTo([-5, 0, -24], 400, 0.3);
    out.through = T.p(); out.stillHeld = g.held === c; out.portalsKept = T.portals().every(Boolean);
    T.dropOn([5, 0, -28]); out.p1 = T.sig('p1');
    T.walkTo([0, 0, -35], 300, 0.3); T.walkTo([0, 0, -44], 300, 0.4); T.run(20);
    if (!T.done()) { T.toLift(); T.run(30); } out.end = T.p(); out.passed = T.done() && out.r1 && out.p1 && out.stillHeld;
    return out;
  });

  await run('4-6', async () => {
    const g = window.__game; await T.load('@Countdown'); T.reset();
    const out = {};
    T.walkTo([-4, 0, -3.8], 300, 0.2); T.lookAt([-4, 1.1, -5]); T.use(); T.run(2);
    out.go = T.sig('go');
    T.walkTo([3, 0, -9.6], 300, 0.3);
    out.board = T.p();
    T.run(600, [], () => (g.player.pos.z < -26 ? 'stop' : 0)); out.ride = T.p();
    T.walkTo([3, 0, -31], 300, 0.3); out.far = T.p();
    out.blue = T.fire(0, [0, 1.6, -31], [-9.95, 2, -34]);
    out.red = T.fire(1, [0, 1.6, -31], [-6, 2, -41.95]);
    T.run(1200, [], () => (T.sig('cpow') ? 'stop' : 0)); out.cpow = T.sig('cpow');
    T.walkTo([0, 0, -41], 300, 0.3); T.walkTo([0, 0, -50], 300, 0.4); T.run(20);
    if (!T.done()) { T.toLift(); T.run(30); } out.end = T.p(); out.passed = T.done() && out.go && out.cpow;
    return out;
  });

  await run('4-7', async () => {
    const g = window.__game; await T.load('@Gauntlet'); T.reset();
    const out = {};
    const r = g.cubes.find(k => k.type === 'redirect');
    out.turns = T.aimCube(r, [3, 0, -4], 'r1'); out.r1 = T.sig('r1');
    T.walkTo([-3, 0, -12], 400, 0.3); T.walkTo([-3, 0, -26], 600, 0.3); out.mid = T.p();
    out.blue = T.fire(0, [-3, 1.6, -26], [-9.95, 2, -29]);
    out.red = T.fire(1, [-3, 1.6, -26], [-6, 2, 3.95]);
    T.run(1200, [], () => (T.sig('cpow') ? 'stop' : 0)); out.cpow = T.sig('cpow');
    T.walkTo([0, 0, -32.4], 300, 0.2);
    T.run(600, [], () => (g.player.pos.y > 9.6 ? 'stop' : 0)); out.top = T.p();
    g.player.yaw = 0; T.run(60, ['KeyW']); T.run(30); out.onLedge = T.p();
    T.walkTo([3, 8, -38.8], 300, 0.2); T.lookAt([3, 9.1, -40]); T.use(); T.run(2); out.kdoor = T.sig('kdoor');
    T.walkTo([0, 8, -46], 200, 0.3); T.walkTo([0, 8, -56], 300, 0.4); T.run(20);
    if (!T.done()) { T.toLift(); T.run(30); } out.end = T.p(); out.passed = T.done() && out.r1 && out.cpow && out.kdoor;
    return out;
  });

  // Final boss: eight stuns with KESTREL's own bombs (caught in an aperture, sent back out of the other
  // one), eight corrupted cores carried to it, the facility collapse, WREN's breach, the escape, the
  // ending, credits, post-credits.
  await run('4-8', async () => {
    const g = window.__game; await T.load('@The Core Chamber'); T.reset();
    const out = { cycles: [] }, b = g.boss;
    T.walkTo([0, 0, -6], 400, 0.3);
    out.started = b.state === 'fight';
    out.arenaWhite = (() => {
      // every arena surface takes an aperture: floor, ceiling and all four walls
      const shots = [[[0, 1.6, -12], [3, 0, -16]], [[0, 1.6, -12], [0, 34, -16]], [[0, 1.6, -12], [-20, 3, -16]], [[0, 1.6, -12], [20, 3, -20]], [[0, 1.6, -12], [4, 3, -44]], [[0, 1.6, -20], [6, 3, 0]]];
      return shots.every(([f, t]) => T.fire(0, f, t));
    })();
    // damage is recorded by source instead of applied, so the scripted player survives the whole fight
    const hits = []; const realDamage = g.damagePlayer.bind(g);
    g.damagePlayer = (amount, why) => { if (g.state === 'playing') hits.push(why); };
    const THREE_clamp = (v, m) => Math.max(-m, Math.min(m, v));
    const live = (n, each) => { g.state = 'playing'; g.input.down = new Set(); for (let i = 0; i < n; i++) { g.tick(1 / 60); if (each && each() === 'stop') break; } g.state = 'scripted'; };
    for (let k = 0; k < 20 && b.state === 'fight'; k++) {   // a missed stun is retried, as a player would
      const c = {};
      // one aperture on the floor beside you (it catches the bombs), the other on the floor under KESTREL
      T.set([0, 0, -12], 0); T.run(5);
      c.p = T.fire(0, [0, 1.6, -12], [2.2, 0, -12.5]) && T.fire(1, [0, 1.6, -12], [0, 0, -18]);
      const s0 = b.stuns, r0 = b.redirected; c.cores0 = b.cores;
      live(2400, () => (b.stuns > s0 ? 'stop' : 0));
      c.stunned = b.stun > 0; c.redirected = b.redirected > r0;
      live(120);
      c.low = +b.pos.y.toFixed(1);
      const core = g.cubes.find(x => x.type === 'corrupt');
      c.core = !!core;
      if (core) {
        T.walkTo([core.pos.x, 0, core.pos.z + 1.2], 400, 0.3); c.held = T.pickup(core);
        // close the apertures first so the walk to the head can't drop you through the floor one
        g.portals.closeAll(true);
        const h = b.pos; T.walkTo([h.x, 0, h.z + 2.2], 400, 0.5);
        // look up at the head, the way a player would, to lift the core into it
        for (let i = 0; i < 90 && b.cores === c.cores0; i++) {
          const y0 = g.player.yaw, p0 = g.player.pitch; T.lookAt([h.x, h.y, h.z]);
          const dy = Math.atan2(Math.sin(g.player.yaw - y0), Math.cos(g.player.yaw - y0));
          g.player.yaw = y0 + THREE_clamp(dy, 0.08); g.player.pitch = p0 + THREE_clamp(g.player.pitch - p0, 0.04); g.tick(1 / 60);
        }
        live(30);
        if (b.cores === c.cores0) c.miss = { d: +core.pos.distanceTo(b.pos).toFixed(2), stun: +b.stun.toFixed(2), cy: +core.pos.y.toFixed(2), by: +b.pos.y.toFixed(2), pl: T.p(), held: g.held === core };
      }
      c.cores = b.cores;
      out.cycles.push(c);
    }
    out.cores = b.cores; out.state = b.state;
    // Very Hard: a stun can be missed (the volley lands before a bomb comes back out); the next try goes on from there
    out.hitCycles = out.cycles.filter(c => c.stunned); out.missed = out.cycles.length - out.hitCycles.length;
    out.bombHits = hits.filter(h => h === 'bomb').length;
    out.attached = b.attached.length;
    out.pellHides = (g.pells || []).reduce((n, pl) => n + pl.hides, 0);
    // ---- eight cores: KESTREL seizes up and the north door opens on the override run (live, traps kill)
    out.overload = b.state === 'overload' && T.sig('kOverload');
    g.damagePlayer = realDamage; g.player.health = 100;
    let deaths = 0; const k0 = g.killPlayer.bind(g); g.killPlayer = (r, q) => { deaths++; out.lastDeath = r; return k0(r, q); };
    const E = (f) => g.world.entities.filter(f);
    const cr = (x, z) => E(e => e.bottomAt).find(c => Math.abs((c.min[0] + c.max[0]) / 2 - x) < 0.3 && Math.abs((c.min[2] + c.max[2]) / 2 - z) < 0.3);
    const st = (x, z) => E(e => e.puffs).find(c => Math.abs((c.min[0] + c.max[0]) / 2 - x) < 0.3 && Math.abs((c.min[2] + c.max[2]) / 2 - z) < 0.3);
    const ring = E(e => e.plates)[0];
    T.walkTo([0, 0, -38], 500, 0.3); T.walkTo([0, 0, -45.2], 300, 0.3);
    g.state = 'playing'; out.run = [];
    const L = (k) => out.run.push([k, T.p(), Math.round(g.player.health)]);
    T.crossCrusher(cr(0, -47), [0, 0, -49]); L('c1');
    T.crossCrusher(cr(0, -51), [0, 0, -54.5]); L('c2');
    T.walkTo([3.2, 0, -54.5], 200, 0.3);
    T.crossSteam(st(6, -54.5), [8.25, 0, -54.5]); L('s1');
    T.crossSteam(st(10.5, -54.5), [12.75, 0, -54.5]); L('s2');
    T.crossSteam(st(15, -54.5), [17.3, 0, -54.5]); L('s3');
    T.walkTo([28, 0, -54.5], 300, 0.3, ['ShiftLeft']); L('pit');
    T.walkTo([29.5, 0, -54.5], 200, 0.3); T.walkTo([29.5, 0, -49], 300, 0.3);
    T.crossCrusher(cr(29.5, -46), [29.5, 0, -44]); L('c3');
    T.crossCrusher(cr(29.5, -42), [29.5, 0, -40]); L('c4');
    T.crossCrusher(cr(29.5, -38), [29.5, 0, -35.5]); L('c5');
    T.crossSteam(st(29.5, -33), [29.5, 0, -30.5]); L('s4');
    T.crossSteam(st(29.5, -28), [29.5, 0, -25]); L('s5');
    T.walkTo([29.5, 0, -22], 200, 0.3); T.walkTo([29.5, 0, -19], 200, 0.3);
    out.routeDeaths = deaths;
    const hp0 = g.player.health; out.plates = T.ringIn(ring); out.plates.hurt = Math.round(hp0 - g.player.health);
    T.lookAt([27, 1.1, -14]); g.use(); T.run(5);
    out.pressed = T.sig('restore'); out.restoring = b.state === 'restoring'; out.rigAfter = g.rigCoreOn;
    // ---- EVELYN takes her chassis back; KESTREL is thrown out and cowers; then the collapse
    live(300);
    out.evelyn = { head: b.chassis.head.visible, ejected: !!b.ejected, kOnFloor: b.kPos ? +b.kPos.y.toFixed(2) : null, kScale: +(b.kScale || 0).toFixed(2), mood: b.mood };
    out.state = b.state;
    out.wren = !!g.wren && g.wren.name === 'wren'; out.breachOpen = T.sig('breach');
    live(120); out.blasts = b.blasts || 0; out.debris = b.debris.length; out.timer = +b.escapeLeft.toFixed(1);
    g.player.health = 100;
    T.walkTo([29, 0, -10], 300, 0.3); T.walkTo([29, 0, -6], 300, 0.3);
    out.inTunnel = T.p();
    T.walkTo([34, 0, -6], 400, 0.3); T.run(10);
    out.escaped = b.state === 'escaped';
    for (let i = 0; i < 40 && !b.endingStarted; i++) { g.dialogue.skip(); T.run(30); }
    out.endingStarted = !!b.endingStarted;
    for (let i = 0; i < 10; i++) { g.dialogue.skip(); await new Promise(r => setTimeout(r, 50)); }
    await new Promise(r => setTimeout(r, 1500));
    out.credits = g.state === 'credits' && !document.querySelector('#credits').classList.contains('hidden');
    out.finished = JSON.parse(localStorage.getItem('ar.save.v2') || '{}').finished;
    g.uiAction('back');
    out.postcredits = g.state === 'postcredits' && !document.querySelector('#postcredits').classList.contains('hidden');
    await new Promise(r => setTimeout(r, 3000));
    out.pcLine = document.querySelector('#postcredits .line').textContent.slice(0, 30);
    g.uiAction('postcredits-done');
    out.passed = out.started && out.arenaWhite && out.hitCycles.every(c => c.p && c.redirected)   // every stun came from a redirected bomb; a core you fail to catch is fought for again (cores/attached === 8 below)
      && out.cores === 8 && out.attached === 8 && out.overload && out.routeDeaths === 0 && out.run.length === 11 && out.plates.thrown && out.plates.onDais && out.pressed && out.restoring && !out.rigAfter
      && out.evelyn.head && out.evelyn.ejected && out.evelyn.kOnFloor < 1 && out.evelyn.kScale <= 1.01 && out.evelyn.mood === 'scared'
      && out.state === 'collapse' && out.wren && out.breachOpen && out.pellHides > 0 && out.blasts > 0 && out.debris > 0 && out.timer < 45
      && out.escaped && out.endingStarted && out.credits && out.finished && out.postcredits && !!out.pcLine;
    return out;
  });

  // Boss attacks (live play): telegraph -> bomb volley -> blast damage; a bomb that is not sent back
  // does nothing to KESTREL; the slam; stunned it does not attack; the ceiling barrage from the 4th core;
  // too slow in the collapse and the facility kills you; dying keeps the cores attached.
  await run('4-8-attacks', async () => {
    const g = window.__game; await T.load('@The Core Chamber'); T.reset();
    const out = {}, b = g.boss;
    T.walkTo([0, 0, -4], 400, 0.3);
    const hits = []; const realDamage = g.damagePlayer.bind(g);
    g.damagePlayer = (amount, why) => { if (g.state === 'playing') hits.push([why, amount]); };
    const live = (n, each) => { g.state = 'playing'; g.input.down = new Set(); for (let i = 0; i < n; i++) { g.tick(1 / 60); if (each && each() === 'stop') break; } g.state = 'scripted'; };
    out.railStart = [+b.bridge.position.z.toFixed(1), +b.trolley.position.x.toFixed(1)];
    // no apertures: bombs land on you and hurt; KESTREL is untouched
    T.set([0, 0, -12], 0);
    let charged = false;
    live(600, () => { if (b.charge > 0) charged = true; return b.thrown ? 'stop' : 0; });
    out.telegraph = charged; out.thrown = b.thrown;
    live(240);
    out.bombHits = hits.filter(h => h[0] === 'bomb').length; out.stunsNoPortals = b.stuns; out.regenScale = g.regenScale;
    // slam: stand still under it
    g.player.health = 100; T.set([b.pos.x, 0, b.pos.z], 0);
    let ring = false; const slams0 = b.slam.count; b.slam.cool = 0;
    live(900, () => { if (b.ring.visible) ring = true; T.set([b.pos.x, 0, b.pos.z], 0); return b.slam.count > slams0 ? 'stop' : 0; });
    out.slamRing = ring; out.slams = b.slam.count - slams0; out.slamHit = hits.some(h => h[0] === 'slam');
    b.update(1 / 60, g.camera.position);
    out.railFollow = Math.abs(b.bridge.position.z - b.mount.z) < 1e-6 && Math.abs(b.trolley.position.x - b.mount.x) < 1e-6;
    // stunned: no attacks
    b.hitByBomb();
    let chargedWhileStunned = false;
    live(150, () => { if (b.stun > 0 && b.charge > 0) chargedWhileStunned = true; });
    out.stunBlocks = !chargedWhileStunned; out.coreDelivered = g.cubes.some(c => c.type === 'corrupt');
    // four cores on: the ceiling barrage starts
    const cores0 = b.cores;
    for (let i = 0; i < 4; i++) { b.stun = 1; const c = g.cubes.find(x => x.type === 'corrupt') || (b.deliverCore(), g.cubes.find(x => x.type === 'corrupt')); b.attach(c); }
    out.stage = b.stage; out.cores0 = cores0;
    T.set([0, 0, -12], 0); b.barrage.t = 0.5; const thrown0 = b.thrown;
    live(120); out.barrages = b.barrage.count; out.barrageBombs = b.thrown - thrown0;
    // dying keeps the cores and puts you back at the arena mouth
    g.damagePlayer = realDamage;
    g.state = 'playing'; await g.killPlayer('test'); g.state = 'scripted';
    out.afterDeath = { cores: b.cores, pos: T.p() };
    // the collapse: run out of time and the facility kills you
    for (let i = b.cores; i < 8; i++) { b.stun = 1; b.deliverCore(); b.attach(g.cubes.find(x => x.type === 'corrupt')); }
    out.overload = b.state;
    b.restore(); live(320);
    out.collapse = b.state;
    let died = false; const k0 = g.killPlayer.bind(g); g.killPlayer = (r, q) => { if (r === 'explosion') died = true; return k0(r, q); };
    b.escapeLeft = 0.5; live(60);
    out.timeoutKills = died;
    out.passed = out.telegraph && out.thrown > 0 && out.bombHits > 0 && out.stunsNoPortals === 0 && out.slamRing && out.slams > 0 && out.slamHit
      && out.railFollow && out.stunBlocks && out.coreDelivered && out.stage === cores0 + 5 && out.cores0 === 0 && out.barrages > 0 && out.barrageBombs >= 2
      && out.afterDeath.cores === cores0 + 4 && out.overload === 'overload' && out.collapse === 'collapse' && out.timeoutKills;
    return out;
  });

  console.log(errs.length ? 'ERRORS\n' + errs.join('\n') : 'no page errors');
  console.log(failed || errs.length ? 'LEVELS FAIL' : 'LEVELS PASS');
  await browser.close();
  process.exit(failed || errs.length ? 1 : 0);
})();
