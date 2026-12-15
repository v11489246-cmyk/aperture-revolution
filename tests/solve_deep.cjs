// Scripted start-to-finish solutions for the underworks (chapter 4, src/levels/chapter_deep.js).
// Only player actions: walking (into gel), jumping, firing apertures at visible surfaces, carrying,
// using. Run with the preview server up: node tests/solve_ruins.cjs [levelName]
const { open } = require('./helpers.cjs');
const only = process.argv[2];
(async () => {
  const { browser, ev, errs } = await open();
  let failed = 0;
  const run = async (name, fn) => {
    if (only && !only.split(',').includes(name)) return;
    let r; try { r = await ev(fn); } catch (e) { r = { passed: false, err: String(e).slice(0, 300) }; }
    console.log(name, JSON.stringify(r));
    if (!r.passed) failed++;
  };
  await ev(() => {
    const g = window.__game;
    g.holdGauntlets = false;   // these solves cross the arrival gauntlets for real
    g.completeChamber = async () => { window.__completed = g.chamber; };
    // cross the arrival gauntlet like a player: for each crusher (nearest first) wait until it will stay
    // up for the whole time you are under it (walking from rest: fast 5.2 m/s in, slow 3.4 m/s out),
    // then walk to the gap after it (or out into the hall)
    T.gauntlet = () => {
      const cr = g.world.entities.filter(e => e.bottomAt && e.min[2] > 4.4).sort((a, b) => b.max[2] - a.max[2]);
      const log = [];
      cr.forEach((c, i) => {
        const next = cr[i + 1], stop = next ? (c.min[2] + next.max[2]) / 2 : 3.2;
        const safe = () => {
          const pz = g.player.pos.z, t0 = (pz - (c.max[2] + 0.5)) / 5.2, t1 = (pz - (c.min[2] - 0.5)) / 3.4 + 0.25;
          for (let t = Math.max(0, t0); t <= t1; t += 1 / 30) if (c.bottomAt(((c.t + t) / c.period) % 1) < 2.05) return false;
          return true;
        };
        log.push(T.until(safe, 900));
        T.walkTo([0, 0, stop], 300, 0.15); T.run(2);
      });
      return log;
    };
    T.start = async (name) => { await T.load('@' + name); window.__completed = -1; g.state = 'playing'; T.run(5); window.__gl = T.gauntlet(); };
    T.done = () => window.__completed === g.chamber;
    T.use = () => g.use();
    T.alive = () => g.player.health > 0 && g.state === 'playing';
    T.sentries = () => g.cubes.filter(c => c.type === 'sentry');
    // walk into the exit lift at the end of the north corridor
    T.exit = (x, y, d) => { T.walkTo([x, y, -d - 2], 500, 0.4); T.toLift(); T.run(30); return T.done(); };
    T.grab = (c) => { const p = c.pos; T.walkTo([p.x, p.y, p.z + 1.3], 400, 0.4); for (let i = 0; i < 20; i++) { T.lookAt([p.x, p.y, p.z]); g.input.down = new Set(); g.tick(1 / 60); } return T.pickup(c); };
    T.leave = () => { if (g.player.pos.z > 3.5 && Math.abs(g.player.pos.x) < 1.7) T.walkTo([g.player.pos.x, g.player.pos.y, 1.5], 300, 0.4); };
    T.y = () => +g.player.pos.y.toFixed(2);
    // wait (ticking) until pred holds
    T.until = (pred, n = 600) => { for (let i = 0; i < n; i++) { if (pred()) return i; g.input.down = new Set(); g.tick(1 / 60); } return -1; };
    // carry the cube to `spot`, turn it so it faces world yaw `yaw`, set it down (as in solve_levels)
    T.placeFacing = (c, spot, yaw, from = [0, 1]) => {
      if (g.held !== c) { if (!T.grab(c)) return false; }
      T.walkTo([spot[0] + from[0] * 1.25, spot[1], spot[2] + from[1] * 1.25], 400, 0.15);
      for (let i = 0; i < 40; i++) { T.lookAt([spot[0], spot[1] + 0.35, spot[2]]); g.input.down = new Set(); g.tick(1 / 60); }
      const want = yaw - g.player.yaw - Math.PI, step = Math.PI / 4;
      let turns = Math.round((want - g.heldRot) / step) % 8; if (turns < 0) turns += 8;
      for (let i = 0; i < turns; i++) g.rotateHeld(1);
      for (let i = 0; i < 40; i++) { T.lookAt([spot[0], spot[1] + 0.35, spot[2]]); g.input.down = new Set(); g.tick(1 / 60); }
      g.dropHeld(); T.run(40);
      return true;
    };
    T.aimCube = (c, spot, sig, from = [0, 1]) => {
      for (let k = 0; k < 8; k++) { if (!T.placeFacing(c, spot, k * Math.PI / 4, from)) return 'nopick' + k; if (T.sig(sig)) return k; }
      return -1;
    };
    T.stepUntil = (yaw, pred, n = 240) => { g.player.yaw = yaw; g.player.pitch = 0; return T.run(n, ['KeyW'], () => (pred() ? 'stop' : 0)).length; };
    // run up (from no closer than 0.8 m to the edge at zEdge) across the gel at `spot` and on to zTo
    T.bounceUp = (spot, y, zEdge, zTo) => {
      for (let k = 0; k < 4 && g.player.pos.y < y + 2.6 + 0.6; k++) {
        T.walkTo([spot[0], y, Math.min(spot[1] + 3.5, zEdge - 0.8)], 400, 0.3, ['KeyC']); T.run(25, ['KeyC']); T.run(20);   // crouch: gel doesn't throw you
        T.walkTo([spot[0], y + 2.6, zTo], 300, 0.4); T.run(20);
      }
      return T.y();
    };
    T.gelAt = (x, y, z) => g.world.gel && g.world.gel.at(new g.player.pos.constructor(x, y, z));
    // first jump-gel spot in a box (xz grid at height y)
    T.gelSpot = (x0, x1, z0, z1, y, type = 'jump') => { for (let z = z0; z <= z1; z += 0.4) for (let x = x0; x <= x1; x += 0.5) if (T.gelAt(x, y, z) === type) return [+x.toFixed(1), +z.toFixed(1)]; return null; };
    // run (holding W along yaw) and jump once pred() first holds; stops when done() holds or n ticks
    T.runJump = (yaw, pred, done, n = 400) => {
      g.player.yaw = yaw; g.player.pitch = 0; let jumped = false;
      for (let i = 0; i < n; i++) { if (!jumped && pred()) { g.jumpQueued = true; jumped = true; } g.input.down = new Set(['KeyW']); g.tick(1 / 60); if (done && done()) return i; }
      return -1;
    };
    // run steering at a point (like a player keeping the crosshair on it)
    T.runAt = (t, done, n = 400) => {
      let ch = g.chamber, tp = false; const p0 = g.player.pos.clone();
      for (let i = 0; i < n; i++) {
        const p = g.player.pos; if (p.distanceTo(p0) > 3 && Math.abs(p.z - p0.z) > 3 && Math.abs(p.x - p0.x) > 0.01 && !tp && p.y > p0.y + 1.5) tp = true;   // came out of an aperture: let go
        if (!tp) { g.player.yaw = Math.atan2(-(t[0] - p.x), -(t[2] - p.z)); g.player.pitch = 0; }
        g.input.down = new Set(tp ? [] : ['KeyW']); g.tick(1 / 60); if (done && done()) return i;
      }
      return -1;
    };
    T.speed = () => +Math.hypot(g.player.vel.x, g.player.vel.z).toFixed(1);
  });

  await ev(() => {
    const g = window.__game;
    g.holdGauntlets = true;   // the arrival crushers are crossed for real in solve_ruins/ruins.cjs
    // walk through a steam jet (an entity with active()) at x, from zFrom to zTo, once it will stay off
    // (only the stretch spent inside the jet's box counts: walking from rest, ~0.45 s to top speed)
    T.steamCross = (jet, x, y, zTo) => {
      const pz = g.player.pos.z, near = pz > zTo ? jet.max[2] : jet.min[2], far = pz > zTo ? jet.min[2] : jet.max[2];
      const at = (d) => (d = Math.max(0, d), d <= 1.2 ? Math.sqrt(2 * d / 11) : 0.47 + (d - 1.2) / 5.2);
      const t0 = Math.max(0, at(Math.abs(pz - near) - 0.4) - 0.05), t1 = at(Math.abs(pz - far) + 0.4) + 0.1;
      const w = T.until(() => { for (let s = t0; s <= t1; s += 1 / 60) if (jet.active(s)) return false; return true; }, 900);
      T.walkTo([x, y, zTo], 300, 0.3); return w;
    };
    T.jets = () => g.world.entities.filter(e => e.active && e.dps !== undefined).sort((a, b) => b.max[2] - a.max[2]);
    T.plats = () => g.world.entities.filter(e => e.points && e.size);
    T.ride = (plat, i, n = 2000) => T.until(() => plat.pos.distanceTo(plat.points[i]) < 0.12, n);
  });

  // ------------------------------------------------------------------ 4-1
  await run('Lift Graveyard', async () => {
    const g = window.__game; await T.start('Lift Graveyard'); const o = {};
    o.blue = T.fire(0, [5, 1.6, -9], [10, 1.4, -9]);
    o.red = T.fire(1, [8, 1.6, -9], [-10, 6.7, -9]);   // low on the high panel, just above the balcony floor
    T.walkTo([8.4, 0, -9], 300, 0.3); g.player.yaw = -Math.PI / 2; g.player.pitch = 0; T.run(70, ['KeyW'], () => (g.player.pos.y > 5 && g.player.grounded ? 'stop' : 0));   // walk into the east panel, stop on the balcony
    T.run(40); o.balcony = T.p();
    o.grab = T.grab(g.cubes[0]);
    T.walkTo([-3, 0, -9], 400, 0.4); T.run(30); o.down = T.y();
    T.dropOn([0, 0, -14]); o.plate = T.sig('p41');
    const lift = T.plats()[0];
    o.bottom = T.ride(lift, 0);
    T.walkTo([6, 0, -18.3], 300, 0.3);
    o.top = T.ride(lift, 1);
    T.walkTo([6, 4, -22], 300, 0.4); o.ledge = T.y();
    o.exit = T.exit(0, 4, 26);
    return { ...o, passed: o.balcony[1] > 5.5 && o.plate && o.ledge > 4.5 && o.exit };
  });

  // ------------------------------------------------------------------ 4-2
  await run('First Tests', async () => {
    const g = window.__game; await T.start('First Tests'); const o = {};
    T.walkTo([-7, 0, -6], 400, 0.3);
    T.walkTo([-11.5, 0, -6], 400, 0.3, ['KeyC']); T.run(10, ['KeyC']); o.inside = T.p();
    T.run(20);   // stand up inside the store
    // the store door only stays open a few seconds: set the cube by it first, then hit the switch
    o.grab0 = T.grab(g.cubes[0]);
    T.dropOn([-10.6, 0, -10.2]);
    T.walkTo([-12, 0, -8], 300, 0.3);
    for (let i = 0; i < 20; i++) { T.lookAt([-13.2, 1.2, -8]); g.input.down = new Set(); g.tick(1 / 60); }
    T.use(); T.run(2); o.open = T.sig('closet42');
    o.grab = T.grab(g.cubes[0]);
    T.walkTo([-10.5, 0, -11], 300, 0.3); T.walkTo([-5, 0, -11], 300, 0.3); o.out = T.p();
    o.blue = T.fire(0, [0, 1.6, -5], [9, 1.3, -5]);
    o.red = T.fire(1, [6, 1.6, -14], [-8.9, 4.6, -21.5]);
    T.walkTo([7, 0, -5], 300, 0.3); g.player.yaw = -Math.PI / 2; T.run(80, ['KeyW']); T.run(40);
    o.ledge = T.y(); o.held = g.held === g.cubes[0];
    T.dropOn([3, 3, -22]); o.plate = T.sig('p42');
    o.exit = T.exit(0, 3, 24);
    return { ...o, passed: o.open && o.ledge > 3.5 && o.plate && o.exit };
  });

  // ------------------------------------------------------------------ 4-3
  await run('Observation Deck', async () => {
    const g = window.__game; await T.start('Observation Deck'); const o = {};
    const red = g.cubes[0];
    T.walkTo([8, 0, -12], 400, 0.3); T.walkTo([12, 0, -12], 400, 0.3);
    o.grab = T.grab(red);
    T.walkTo([9, 0, -12], 400, 0.3); T.walkTo([0, 0, -10.5], 400, 0.3);
    o.pf = T.placeFacing(red, [-6, 0, -12], 0); o.c1 = T.cpos(red);
    T.walkTo([-3, 0, -5.8], 300, 0.3); o.p2 = T.p(); o.held = !!g.held;
    for (let i = 0; i < 20; i++) { T.lookAt([-3, 1.2, -7]); g.input.down = new Set(); g.tick(1 / 60); }
    T.use(); T.run(20); o.pow = T.sig('pow43');
    o.aim = T.sig('r43') ? 'first' : T.aimCube(red, [-6, 0, -12], 'r43', [0, 1]);
    T.run(10); o.latched = T.sig('r43L'); o.hp = Math.round(g.player.health);
    o.exit = T.exit(4, 0, 28);
    return { ...o, passed: o.pow && o.latched && o.exit };
  });

  // ------------------------------------------------------------------ 4-4
  await run('Service Ducts', async () => {
    const g = window.__game; await T.start('Service Ducts'); const o = {};
    const cell = g.cubes[0];
    T.walkTo([-4.75, 0, 0.6], 300, 0.3);
    for (let i = 0; i < 20; i++) { T.lookAt([-4.75, 1.4, -1.5]); g.input.down = new Set(); g.tick(1 / 60); }
    o.grab = T.pickup(cell);
    const [j1, j2, j3] = T.jets().filter(j => j.max[0] - j.min[0] > 10);   // the three full-width lines (the bay 2 leak is off the route)
    T.walkTo([2, 0, -5.4], 300, 0.3); T.run(20);
    o.w1 = T.steamCross(j1, 2, 0, -8.9);
    T.dropOn([1, 0, -10]);
    T.walkTo([3.8, 0, -10], 200, 0.3);
    for (let i = 0; i < 20; i++) { T.lookAt([5, 1.1, -10]); g.input.down = new Set(); g.tick(1 / 60); }
    T.use(); T.run(10); o.valve = T.sig('valve44');
    o.regrab = T.grab(cell);
    T.walkTo([1, 0, -11.4], 200, 0.3); T.run(20);
    o.w2 = T.steamCross(j2, 1, 0, -14.9);
    T.walkTo([0, 0, -21.6], 300, 0.3);
    o.hp = Math.round(g.player.health);
    T.walkTo([0, 0, -30], 300, 0.3); o.across = T.p();
    o.held = g.held === cell;
    T.dropOn([-3, 0.25, -31.5]); o.cell = T.sig('cell44');
    o.alive = T.alive();
    o.exit = T.exit(0, 0, 34);
    return { ...o, passed: o.valve && o.cell && o.exit };
  });

  // ------------------------------------------------------------------ 4-5
  await run('Condemned Chambers', async () => {
    const g = window.__game; await T.start('Condemned Chambers'); const o = {};
    T.walkTo([-8.4, 10, 0], 400, 0.15);
    o.blue = T.fire(0, [-8.4, 11.6, 0.3], [-2, 0, 0.3]);
    o.red = T.fire(1, [-8.4, 11.6, 0], [-5.0, 0.9, 0]);
    T.walkTo([-9.5, 10, 0], 200, 0.2); g.player.yaw = -Math.PI / 2; g.player.pitch = 0;
    T.run(300, ['KeyW'], () => (g.player.pos.x > -2.6 ? 'stop' : 0)); o.drop = T.p(); T.run(30); o.mid = T.p().concat([+g.player.vel.x.toFixed(1), +g.player.vel.y.toFixed(1)]);
    T.run(240); o.land = T.p(); o.alive1 = T.alive();
    T.walkTo([17.5, 3, 0], 400, 0.4); o.past = T.p();
    T.walkTo([21, 3, 0], 400, 0.3); T.run(30);
    o.exit = T.done();
    return { ...o, passed: o.land[0] > 4 && o.land[1] > 3.5 && o.exit };
  });

  // ------------------------------------------------------------------ 4-6
  await run('Damaged Labs', async () => {
    const g = window.__game; await T.start('Damaged Labs'); const o = {};
    const cell = g.cubes.find(c => c.type === 'cell'), cube = g.cubes.find(c => c.type !== 'cell');
    T.walkTo([0, 0, 2.5], 300, 0.3);   // out of the lift mouth first: a diagonal walk can catch on its corner
    o.grabCell = T.grab(cell);
    T.dropOn([-5, 0.25, -1.5]); o.cell = T.sig('cell46');
    o.blue = T.fire(0, [4, 1.5, 0], [7.6, 1.2, 0]);
    o.red = T.fire(1, [-4, 1.5, -2], [-4, 1.2, 4]);
    o.grab = T.grab(cube);
    T.walkTo([-4, 0, 2.6], 300, 0.2); T.run(20);
    // line up on the bridge and step on square to its edge, then walk it
    for (let k = 0; k < 3 && T.p()[2] > 0; k++) { T.walkTo([-4, 0, 2.6], 200, 0.15); g.player.yaw = 0; T.run(10); T.walkTo([-4, 0.3, -1.5], 300, 0.3); }
    T.walkTo([-4, 0.3, -19.5], 500, 0.3); o.across = T.p();
    T.dropOn([0, 0.3, -21.5]); o.plate = T.sig('p46');
    T.walkTo([0, 0.3, -22.4], 200, 0.2);
    const cr = g.world.entities.find(e => e.bottomAt);
    o.wait = T.until(() => { for (let t = 0; t <= 1.3; t += 1 / 30) if (cr.bottomAt(((cr.t + t) / cr.period) % 1) < 2.2) return false; return true; }, 900);
    o.exit = T.exit(0, 0.3, 26);
    return { ...o, passed: o.cell && o.across[2] < -18 && o.plate && o.exit };
  });

  // ------------------------------------------------------------------ 4-7
  await run('Pneumatic Exchange', async () => {
    const g = window.__game; await T.start('Pneumatic Exchange'); const o = {};
    const [cubeB, cubeA] = g.cubes;
    T.walkTo([-3, 0, 1.5], 300, 0.2); g.player.yaw = 0; T.run(120, ['KeyW']); T.run(60);
    o.office = T.p();
    T.walkTo([-5.6, 5, -10.2], 300, 0.3);
    for (let i = 0; i < 20; i++) { T.lookAt([-5, 6.2, -10.8]); g.input.down = new Set(); g.tick(1 / 60); }
    T.use(); T.run(10); o.pump = T.sig('pump47');
    o.grabB = T.grab(cubeB);
    T.dropOn([-9.2, 5, -10.5]); T.run(420); o.plateA = T.sig('p47a');
    T.walkTo([-5.5, 5, -5], 300, 0.3); o.a = T.p(); T.walkTo([-1, 0, -5], 300, 0.3); T.run(30); o.b = T.p(); o.cA = T.cpos(cubeA);   // jump down
    o.grabA = T.grab(cubeA);
    T.dropOn([6, 0, -7.3]); o.cA1 = T.cpos(cubeA); T.run(420); o.cA2 = T.cpos(cubeA); o.plateB = T.sig('p47b');
    // back up and over
    T.walkTo([2, 0, 3], 300, 0.3); T.walkTo([-3, 0, 2.5], 300, 0.2); o.c = T.p(); g.player.yaw = 0; T.run(120, ['KeyW']); T.run(60); o.office2 = T.p();
    T.walkTo([-5.6, 5, -8], 300, 0.3); o.d = T.p(); g.player.yaw = -Math.PI / 2; T.run(200, ['KeyW']); T.run(60);
    o.far = T.p();
    o.exit = T.exit(0, 0, 36);
    return { ...o, passed: o.pump && o.plateA && o.plateB && o.far[2] < -24 && o.exit };
  });

  // ------------------------------------------------------------------ 4-8
  await run('The Test Track', async () => {
    const g = window.__game; await T.start('The Test Track'); const o = {};
    const [car, lift] = T.plats();
    T.walkTo([-3.8, 0, -1], 300, 0.3);
    for (let i = 0; i < 20; i++) { T.lookAt([-5, 1.2, -1]); g.input.down = new Set(); g.tick(1 / 60); }
    T.use(); T.run(5); o.track = T.sig('track48');
    o.grab = T.grab(g.cubes[0]);
    // catch a fresh arrival (not the end of a wait), so the whole 1.5 s is left for stepping on
    T.walkTo([0, 0, -3.5], 300, 0.2);   // wait at the edge of the bay: from there the step on is short
    T.until(() => car.pos.distanceTo(car.points[0]) > 0.3, 2400); o.home = T.ride(car, 0);
    o.step = T.walkTo([0, 0, -5.4], 200, 0.2);
    o.far = T.ride(car, 1, 1200); o.onCar = T.p();
    T.walkTo([0, 0, -31.5], 300, 0.3);
    T.dropOn([5, 0, -33]); o.plate = T.sig('p48');
    o.top = T.ride(lift, 0);
    T.walkTo([0, 0, -36], 300, 0.2);
    o.down = T.ride(lift, 1, 1200); o.bottom = T.y();
    const [j1, j2] = T.jets();
    T.walkTo([0, -12, -38.4], 200, 0.2); T.run(20);
    o.w1 = T.steamCross(j1, 0, -12, -40.8); T.run(10);
    o.w2 = T.steamCross(j2, 0, -12, -43.9);
    o.hp = Math.round(g.player.health);
    o.exit = T.exit(0, -12, 44);
    return { ...o, passed: o.track && o.plate && o.bottom < -10 && o.exit };
  });

  await run('Throw', async () => {
    // object throwing: carry a cube, throw it (G) and check it flies several metres and lands
    const g = window.__game; await T.start('The Test Track'); const o = {};
    const c = g.cubes[0]; o.grab = T.grab(c);
    for (let i = 0; i < 20; i++) { T.lookAt([-8, 1.6, 1.8]); g.input.down = new Set(); g.tick(1 / 60); }
    const x0 = c.pos.x; o.thrown = g.throwHeld(); o.free = g.held !== c;
    T.run(180); o.dist = +(x0 - c.pos.x).toFixed(2); o.y = +c.pos.y.toFixed(2);
    o.empty = g.throwHeld() === false;
    return { ...o, passed: o.grab && o.thrown && o.free && o.dist > 3 && o.y > -0.2 && o.y < 1 && o.empty };
  });

  console.log('errors:', errs.join('\n') || 'none');
  console.log(failed ? `FAILED ${failed}` : 'ALL PASSED');
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
