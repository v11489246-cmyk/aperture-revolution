// Scripted start-to-finish solutions for the founders' wing chapters (4-7, src/levels/chapter_ruins.js).
// Only player actions: walking (into gel), jumping, firing apertures at visible surfaces, carrying,
// using. Run with the preview server up: node tests/solve_ruins.cjs [levelName]
const { open } = require('./helpers.cjs');
const only = process.argv[2];
(async () => {
  const { browser, ev, errs } = await open();
  let failed = 0;
  const run = async (name, fn) => {
    if (only && name !== only) return;
    let r; try { r = await ev(fn); } catch (e) { r = { passed: false, err: String(e).slice(0, 300) }; }
    console.log(name, JSON.stringify(r));
    if (!r.passed) failed++;
  };
  await ev(() => {
    const g = window.__game;
    g.completeChamber = async () => { window.__completed = g.chamber; };
    T.start = async (name) => { await T.load('@' + name); window.__completed = -1; g.state = 'playing'; T.run(5); };
    T.done = () => window.__completed === g.chamber;
    T.use = () => g.use();
    T.alive = () => g.player.health > 0 && g.state === 'playing';
    T.sentries = () => g.cubes.filter(c => c.type === 'sentry');
    // walk into the exit lift at the end of the north corridor
    T.exit = (x, y, d) => { T.walkTo([x, y, -d - 2], 500, 0.4); T.walkTo([x, y, -d - 5.7], 400, 0.4); T.run(30); return T.done(); };
    T.grab = (c) => { const p = c.pos; T.walkTo([p.x, p.y, p.z + 1.3], 400, 0.4); for (let i = 0; i < 20; i++) { T.lookAt([p.x, p.y, p.z]); g.input.down = new Set(); g.tick(1 / 60); } return T.pickup(c); };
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
        T.walkTo([spot[0], y, Math.min(spot[1] + 2, zEdge - 0.8)], 400, 0.3, ['KeyC']); T.run(25, ['KeyC']); T.run(20);   // crouch: gel doesn't throw you
        T.walkTo([spot[0], y + 2.6, zTo], 300, 0.4); T.run(20);
      }
      return T.y();
    };
    T.gelAt = (x, y, z) => g.world.gel && g.world.gel.at(new g.player.pos.constructor(x, y, z));
    // first jump-gel spot in a box (xz grid at height y)
    T.gelSpot = (x0, x1, z0, z1, y, type = 'jump') => { for (let z = z0; z <= z1; z += 0.4) for (let x = x0; x <= x1; x += 0.5) if (T.gelAt(x, y, z) === type) return [+x.toFixed(1), +z.toFixed(1)]; return null; };
  });

  // ------------------------------------------------------------------ chapter 4
  await run('Wreckage', async () => {
    const g = window.__game; await T.start('Wreckage'); const o = {};
    o.grab = T.grab(g.cubes[0]);
    T.walkTo([0, 0, -11], 400, 0.4);
    T.walkTo([0, 2.4, -21], 400, 0.4);     // across the gel: it throws you up onto the ledge
    o.onLedge = T.y();
    T.dropOn([3, 2.4, -21]);
    o.plate = T.sig('p41');
    o.exit = T.exit(0, 2.4, 24);
    return { ...o, passed: o.grab && o.onLedge > 3.2 && o.plate && o.exit };
  });

  await run('Pipeworks', async () => {
    const g = window.__game; await T.start('Pipeworks'); const o = {};
    o.puddle = T.until(() => g.world.gel && g.world.gel.at(new g.player.pos.constructor(5.2, 0, -12.8)) === 'jump', 900);
    T.walkTo([4.2, 0, -8], 400, 0.3);
    T.walkTo([4.2, 2.4, -19], 400, 0.4);    // (beside the outlet, not under it)    // bounce off the puddle onto the middle ledge
    o.mid = T.y();
    // floor aperture under the pipe (fired from the middle ledge), wall aperture on the top ledge's face
    o.blue = T.fire(0, [5.2, 4.0, -17], [5.2, 0, -12.8]);
    o.red = T.fire(1, [0, 4.0, -17], [0, 3.7, -22.95]);
    o.midGel = T.until(() => { for (let z = -22.5; z < -16; z += 0.4) for (let x = -2; x <= 2; x += 0.5) if (g.world.gel.at(new g.player.pos.constructor(x, 2.4, z)) === 'jump') return [x, z]; return false; }, 900);
    let spot = null; for (let z = -22.5; z < -16 && !spot; z += 0.4) for (let x = -2; x <= 2; x += 0.5) if (g.world.gel.at(new g.player.pos.constructor(x, 2.4, z)) === 'jump') { spot = [x, z]; break; }
    o.spot = spot;
    if (spot) { T.walkTo([spot[0], 2.4, -16.6], 300, 0.3); T.walkTo([spot[0], 5, -26], 400, 0.4); }
    o.top = T.y();
    o.exit = T.exit(0, 5, 28);
    return { ...o, passed: o.mid > 3.2 && o.top > 5.8 && o.exit };
  });

  await run('Stepping Stones', async () => {
    const g = window.__game; await T.start('Stepping Stones'); const o = {};
    o.grab = T.grab(g.cubes[0]);
    T.walkTo([0, 0, -2], 400, 0.3);
    g.player.yaw = 0;
    o.hops = []; T.run(240, ['KeyW'], () => { if (g.player.grounded) o.hops.push(+g.player.pos.z.toFixed(1)); return g.player.pos.z < -25.5 && g.player.grounded ? 'stop' : 0; });
    o.alive = T.alive(); o.far = T.p();
    o.hops = [...new Set(o.hops.map(z => Math.round(z)))];
    T.dropOn([3, 0, -27]);
    o.plate = T.sig('p43');
    o.exit = T.exit(0, 0, 30);
    return { ...o, passed: o.alive && o.plate && o.exit };
  });

  await run('Assembly Hall', async () => {
    const g = window.__game; await T.start('Assembly Hall'); const o = {};
    const [cA, cB] = g.cubes;
    // balcony cube: floor gel -> step gel -> balcony
    T.walkTo([0, 0, -17], 400, 0.4);
    T.walkTo([-10, 4.6, -17], 400, 0.4);
    o.balcony = T.y();
    o.grabA = T.grab(cA);
    T.walkTo([-10, 0, -9], 400, 0.4);           // step off the south end of the balcony
    T.walkTo([0, 0, -9], 400, 0.4); T.walkTo([0, 0, -26], 400, 0.4);
    T.dropOn([-3, 0, -31]); o.plateA = T.sig('p44a');
    // pillar cube: walk-in aperture on the south wall, the other high on the east wall over the pillar
    o.blue = T.fire(0, [7, 1.6, -4], [7, 1.5, 3.95]);
    o.red = T.fire(1, [-6, 1.6, -8], [11.95, 6.7, -8]);
    T.walkTo([7, 0, 1], 400, 0.2); T.walkTo([7, 0, 2.2], 400, 0.08); T.run(30);
    T.stepUntil(Math.PI, () => g.player.pos.y > 5.5); T.run(30);
    o.pillar = T.y();
    o.grabB = T.grab(cB);
    T.walkTo([4, 0, -8], 400, 0.4);             // off the pillar's west side
    T.dropOn([3, 0, -31]); o.plateB = T.sig('p44b');
    o.exit = T.exit(0, 0, 34);
    return { ...o, passed: o.balcony > 5.4 && o.plateA && o.pillar > 5.8 && o.plateB && o.exit };
  });

  await run('Crumbling Bridge', async () => {
    const g = window.__game; await T.start('Crumbling Bridge'); const o = {};
    T.walkTo([0, 0, -4], 300, 0.3);
    const floors = g.world.entities.filter(e => e.home && e.delay !== undefined && e.body);
    T.walkTo([0, 2.4, -29], 600, 0.4);
    o.fallen = floors.filter(f => f.t >= 0).length;
    o.ledge = T.y(); o.alive = T.alive();
    o.exit = T.exit(0, 2.4, 32);
    // a fall from the bridge sends you back to the near side with the slabs back in place
    await T.start('Crumbling Bridge');
    T.walkTo([0, 0, -10], 300, 0.3); T.run(90);
    const ff = g.world.entities.filter(e => e.home && e.delay !== undefined && e.body);
    T.set([0, 0.5, -9], 0); let minY = 9; T.run(90, [], () => { minY = Math.min(minY, g.player.pos.y); });
    o.fellIn = minY < -1;
    g.respawnAtCheckpoint?.(); T.run(5);
    o.restored = ff.every(f => f.t < 0 && !f.gone);
    return { ...o, passed: o.ledge > 3.2 && o.alive && o.exit && o.fallen >= 6 && o.fellIn && o.restored };
  });

  await run('Signal Tower', async () => {
    const g = window.__game; await T.start('Signal Tower'); const o = {};
    const [red, cube] = g.cubes;
    o.grabR = T.grab(red);
    T.walkTo([6, 0, -10], 400, 0.4);
    T.walkTo([6, 2.4, -22], 400, 0.4);           // bounce up with the redirection cube
    o.ledge = T.y();
    o.aim = T.aimCube(red, [7, 2.4, -25], 'r46', [0, 1]);
    o.latched = T.sig('r46L');
    T.walkTo([0, 0, -18], 400, 0.4);             // back down (walk off the west edge)
    o.grabC = T.grab(cube);
    T.dropOn([-4, 0, -24]); o.plate = T.sig('p46');
    o.alive = T.alive();
    o.exit = T.exit(0, 0, 30);
    return { ...o, passed: o.ledge > 3.2 && o.latched && o.plate && o.exit };
  });

  await run('Sentry Bounce', async () => {
    const g = window.__game; await T.start('Sentry Bounce'); const o = {};
    T.walkTo([-8.6, 0, 1], 300, 0.3);
    T.walkTo([-8.6, 2.6, -27], 600, 0.4);        // bounce onto the walkway, along behind the parapet
    o.walk = T.y(); o.hp = Math.round(g.player.health);
    T.walkTo([-3, 0, -27], 300, 0.3); T.run(20);  // drop down behind the sentries
    const [s1, s2] = T.sentries();
    T.walkTo([-3, 0, -23.4], 300, 0.15); o.p1 = T.pickup(s1); g.dropHeld(); T.run(90);
    T.walkTo([3, 0, -24], 300, 0.3); T.walkTo([3, 0, -23.4], 300, 0.15); o.p2 = T.pickup(s2); g.dropHeld(); T.run(90);
    o.k = [T.sig('k47a'), T.sig('k47b')]; o.alive = T.alive();
    o.exit = T.exit(0, 0, 30);
    return { ...o, passed: o.walk > 3.4 && o.k[0] && o.k[1] && o.alive && o.exit };
  });

  await run("Founders' Atrium", async () => {
    const g = window.__game; await T.start("Founders' Atrium"); const o = {};
    T.walkTo([7.6, 0, -14], 400, 0.2);
    for (let i = 0; i < 20; i++) { T.lookAt([9, 1, -14]); g.input.down = new Set(); g.tick(1 / 60); }
    T.use(); T.run(2); o.pump = T.sig('pump');
    const cube = g.cubes[0];
    o.grab = T.grab(cube);
    o.puddle = T.until(() => T.gelAt(6, 0, -21) === 'jump', 900);
    T.walkTo([4.6, 0, -16], 400, 0.3);
    T.walkTo([4.6, 2.6, -26.5], 400, 0.4);      // tier 1
    o.t1 = T.y();
    // set the cube down, steer the stream onto tier 1 (floor aperture under the pipe, tier-2 face)
    T.walkTo([9, 2.6, -27], 300, 0.4); g.dropHeld(); T.run(30);     // set the cube down away from the stream
    o.b1 = T.fire(0, [4.6, 4.2, -24.6], [6, 0, -21]);
    o.r1 = T.fire(1, [0, 4.2, -26], [0, 4.0, -29.97]);
    o.g1 = T.until(() => T.gelSpot(1.2, 2.8, -29.6, -24.4, 2.6) || T.gelSpot(-2.8, -1.2, -29.6, -24.4, 2.6), 1200);
    const s1 = T.gelSpot(1.2, 2.8, -29.6, -24.4, 2.6) || T.gelSpot(-2.8, -1.2, -29.6, -24.4, 2.6); o.s1 = s1;   // (beside the aperture in the face)
    o.grab2 = T.grab(cube);
    if (s1) T.bounceUp(s1, 2.6, -24, -33);
    o.t2 = T.y();
    T.walkTo([8, 5.2, -33.5], 300, 0.4); g.dropHeld(); T.run(30);
    o.r2 = T.fire(1, [0, 6.8, -31], [0, 6.6, -36.97]);
    o.g2 = T.until(() => T.gelSpot(1.2, 2.8, -36.6, -30.4, 5.2) || T.gelSpot(-2.8, -1.2, -36.6, -30.4, 5.2), 1200);
    const s2 = T.gelSpot(1.2, 2.8, -36.6, -30.4, 5.2) || T.gelSpot(-2.8, -1.2, -36.6, -30.4, 5.2); o.s2 = s2;
    o.grab3 = T.grab(cube);
    if (s2) T.bounceUp(s2, 5.2, -30, -38.6);
    o.t3 = T.y();
    T.dropOn([-6, 7.8, -38.5]); o.plate = T.sig('p48');
    o.exit = T.exit(0, 7.8, 40);
    return { ...o, passed: o.t1 > 3.4 && o.t2 > 6 && o.t3 > 8.6 && o.plate && o.exit };
  });

  console.log('errors:', errs.length ? errs.slice(0, 5) : 'none');
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
