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
    o.r1 = T.fire(1, [0, 4.2, -26], [0, 3.78, -29.97]);   // low on the tier-1 face
    o.g1 = T.until(() => T.gelSpot(1.2, 2.8, -29.6, -24.4, 2.6) || T.gelSpot(-2.8, -1.2, -29.6, -24.4, 2.6), 1200);
    const s1 = T.gelSpot(1.2, 2.8, -29.6, -24.4, 2.6) || T.gelSpot(-2.8, -1.2, -29.6, -24.4, 2.6); o.s1 = s1;   // (beside the aperture in the face)
    o.grab2 = T.grab(cube);
    if (s1) T.bounceUp(s1, 2.6, -24, -33);
    o.t2 = T.y();
    T.walkTo([8, 5.2, -33.5], 300, 0.4); g.dropHeld(); T.run(30);
    o.r2 = T.fire(1, [0, 6.8, -31], [0, 6.38, -36.97]);   // low on the tier-2 face
    o.g2 = T.until(() => T.gelSpot(1.2, 2.8, -36.6, -30.4, 5.2) || T.gelSpot(-2.8, -1.2, -36.6, -30.4, 5.2), 1200);
    const s2 = T.gelSpot(1.2, 2.8, -36.6, -30.4, 5.2) || T.gelSpot(-2.8, -1.2, -36.6, -30.4, 5.2); o.s2 = s2;
    o.grab3 = T.grab(cube);
    if (s2) T.bounceUp(s2, 5.2, -30, -38.6);
    o.t3 = T.y();
    if (g.held !== cube) { o.looseAt = T.cpos(cube); o.regrab = T.grab(cube); }   // the last bounce can shake the cube loose: pick it up again
    T.dropOn([-6, 7.8, -38.5]); o.plate = T.until(() => T.sig('p48'), 120) >= 0;
    o.exit = T.exit(0, 7.8, 40);
    return { ...o, passed: o.t1 > 3.4 && o.t2 > 6 && o.t3 > 8.6 && o.plate && o.exit };
  });

  // ------------------------------------------------------------------ chapter 5
  await run('Long Jump', async () => {
    const g = window.__game; await T.start('Long Jump'); const o = {};
    // a plain sprint-jump falls short (checked first), then the run-gel jump
    T.set([3.5, 0, -10], 0); T.run(10);
    T.runJump(0, () => g.player.pos.z < -11.6, () => g.player.pos.y < -2 || (g.player.pos.z < -23 && g.player.grounded), 200);
    o.walkJumpFails = g.player.pos.z > -22;
    await T.start('Long Jump');
    T.walkTo([0, 0, -1], 300, 0.2); T.run(10);
    o.top = 0; T.runJump(0, () => g.player.pos.z < -11.6, () => { o.top = Math.max(o.top, T.speed()); return g.player.pos.z < -23 && g.player.grounded; }, 300);
    o.across = T.p(); o.alive = T.alive();
    o.exit = T.exit(0, 0, 34);
    return { ...o, passed: o.walkJumpFails && o.top > 15 && o.alive && o.exit };
  });

  await run('Outrun', async () => {
    const g = window.__game; await T.start('Outrun'); const o = {};
    T.walkTo([0, 0, -4], 300, 0.2);
    for (let i = 0; i < 20; i++) { T.lookAt([2.4, 1, -4]); g.input.down = new Set(); g.tick(1 / 60); }
    T.use(); T.run(2); o.gate = T.sig('gate52');
    T.walkTo([0, 0, -7], 200, 0.3);
    T.walkTo([0, 0, -50], 400, 0.4);
    o.past = T.p(); o.gateNow = T.sig('gate52');
    o.exit = T.exit(0, 0, 48);
    return { ...o, passed: o.gate && o.past[2] < -49 && o.exit };
  });

  await run('High Arc', async () => {
    const g = window.__game; await T.start('High Arc'); const o = {};
    T.walkTo([0, 0, -0.5], 300, 0.2); T.run(10);
    o.top = 0; T.runJump(0, () => false, () => { o.top = Math.max(o.top, T.speed()); return (g.player.pos.z < -25 && g.player.grounded) || g.player.pos.y < -2; }, 300);
    o.land = T.p(); o.alive = T.alive();
    o.exit = T.exit(0, 2.4, 40);
    return { ...o, passed: o.land[1] > 3.2 && o.alive && o.exit };
  });

  await run('Paint the Runway', async () => {
    const g = window.__game; await T.start('Paint the Runway'); const o = {};
    T.walkTo([0, 0, 1], 300, 0.4); T.walkTo([4, 0, -6], 300, 0.4); T.walkTo([4, 0, -10.5], 300, 0.4);   // round the panel
    o.blue = T.fire(0, [3, 1.6, -5], [6, 0, -1]);
    o.red = T.fire(1, [0, 1.6, -12], [0, 1.4, -8.81]);
    o.painted = T.until(() => T.gelSpot(-1, 1, -13.8, -10.5, 0, 'speed'), 1200);
    const z = []; for (let zz = -13.8; zz < -8; zz += 0.2) if (T.gelAt(0, 0, zz) === 'speed') z.push(+zz.toFixed(1)); o.gelZ = [z[0], z[z.length - 1]];
    T.walkTo([2.5, 0, -10.2], 300, 0.2); T.walkTo([0, 0, -10.2], 300, 0.15); T.run(30);
    o.top = 0; T.runJump(0, () => g.player.pos.z < -13.6, () => { o.top = Math.max(o.top, T.speed()); return (g.player.pos.z < -22 && g.player.grounded) || g.player.pos.y < -2; }, 300);
    o.land = T.p(); o.alive = T.alive();
    o.exit = T.exit(0, 0, 36);
    return { ...o, passed: o.land[2] < -21 && o.alive && o.exit };
  });

  await run('Dash and Carry', async () => {
    const g = window.__game; await T.start('Dash and Carry'); const o = {};
    T.walkTo([0, 0, -1], 300, 0.2); T.run(10);
    T.runJump(0, () => g.player.pos.z < -11.6, () => g.player.pos.z < -24 && g.player.grounded, 300);
    o.over = T.p();
    o.grab = T.grab(g.cubes[0]);
    T.walkTo([0, 0, -33], 300, 0.3); T.run(10);
    T.runJump(Math.PI, () => g.player.pos.z > -22.4, () => g.player.pos.z > -10 && g.player.grounded, 300);
    o.back = T.p(); o.stillHeld = g.held === g.cubes[0];
    T.run(30);
    T.dropOn([4, 0, -3]); o.plate = T.sig('p55');
    T.walkTo([0, 0, -1], 300, 0.2); T.run(10);
    T.runJump(0, () => g.player.pos.z < -11.6, () => g.player.pos.z < -24 && g.player.grounded, 300);
    o.alive = T.alive();
    o.exit = T.exit(0, 0, 40);
    return { ...o, passed: o.stillHeld && o.plate && o.alive && o.exit };
  });

  await run('Express Lane', async () => {
    const g = window.__game; await T.start('Express Lane'); const o = {};
    o.blue = T.fire(0, [0, 1.6, -3], [-11.94, 1.4, -3]);
    o.red = T.fire(1, [0, 1.6, -6], [-11.94, 9.1, -24]);
    o.p = T.portals();
    T.walkTo([0, 0, 1], 300, 0.4); T.walkTo([10.9, 0, -6], 400, 0.2); T.walkTo([10.9, 0, -3], 200, 0.12); T.run(30);   // (start off the lane's end: gel underfoot makes steering overshoot)
    o.top = 0; T.runAt([-14, 0, -3], () => { o.top = Math.max(o.top, T.speed()); return (g.player.pos.x > 0.5 && g.player.pos.z < -16 && g.player.grounded) || g.player.pos.y < -2; }, 400);
    o.land = T.p(); o.alive = T.alive();
    o.exit = T.exit(7, 0, 32);
    return { ...o, passed: o.land[0] > 0 && o.land[1] > 0.5 && o.alive && o.exit };
  });

  await run('Breakneck', async () => {
    const g = window.__game; await T.start('Breakneck'); const o = {};
    o.grab = T.grab(g.cubes[0]);
    T.walkTo([0, 0, -1], 300, 0.2); T.run(10);
    o.tr = []; T.runJump(0, () => g.player.pos.z < -11.6, () => { return (g.player.pos.z < -31.5 && g.player.grounded) || g.player.pos.y < -2; }, 400);
    o.land = T.p(); o.alive = T.alive(); o.held = g.held === g.cubes[0];
    T.dropOn([3, 2.6, -36]); o.plate = T.sig('p57');
    o.exit = T.exit(0, 2.6, 42);
    return { ...o, passed: o.land[1] > 3.3 && o.held && o.plate && o.exit };
  });

  await run('The Speedworks', async () => {
    const g = window.__game; await T.start('The Speedworks'); const o = {};
    T.walkTo([0, 0, -0.5], 300, 0.2); T.run(10);
    T.runJump(0, () => g.player.pos.z < -9.6, () => g.player.pos.z < -21 && g.player.grounded, 300);
    o.over = T.p();
    o.blue = T.fire(0, [3, 1.6, -21], [6, 0, -24]);
    o.red = T.fire(1, [-4, 1.6, -24], [-9.97, 1.4, -27]);
    o.gel = T.until(() => T.gelSpot(-8.5, -3, -29.6, -26, 0), 1200);
    const sp = T.gelSpot(-8.5, -3, -29.6, -26, 0); o.sp = sp;
    if (sp) T.bounceUp(sp, 0, -30 + 8, -32);
    o.top = T.y();
    T.walkTo([1.8, 2.6, -33], 300, 0.15);
    for (let i = 0; i < 20; i++) { T.lookAt([3, 3.6, -33]); g.input.down = new Set(); g.tick(1 / 60); }
    T.use(); T.run(2); o.gate = T.sig('gate58');
    T.runAt([0, 2.6, -62], () => g.player.pos.z < -59, 300);
    o.past = T.p();
    o.exit = T.exit(0, 2.6, 58);
    return { ...o, passed: o.top > 3.4 && o.gate && o.exit };
  });

  // ------------------------------------------------------------------ chapter 6
  // step into a wall/floor aperture: stand in front of it, then walk along yaw until pred()
  await ev(() => { T.into = (stand, yaw, pred, n = 240) => { T.leave(); T.walkTo(stand, 400, 0.3); T.run(20); T.walkTo(stand, 300, 0.05, ['KeyC']); T.run(25);   // last steps crouched (slow, so they stop on the spot)
      return T.stepUntil(yaw, pred, n); }; });

  await run('First Coat', async () => {
    const g = window.__game; await T.start('First Coat'); const o = {};
    o.metalRefused = !T.fire(0, [0, 1.6, -5.5], [8.98, 1.4, -5.5]);       // bare metal takes no aperture
    o.blue = T.fire(0, [0, 1.6, -5.5], [-8.98, 1.4, -5.5]);
    o.red = T.fire(1, [0, 1.6, -2], [-5, 6.8, -25.98]);
    T.into([-7.6, 0, -5.5], Math.PI / 2, () => g.player.pos.y > 5.5); T.run(40);
    o.ledge = T.y();
    o.exit = T.exit(0, 5, 26);
    return { ...o, passed: o.blue && o.red && o.ledge > 5.8 && o.exit };
  });

  await run('Paint Job', async () => {
    const g = window.__game; await T.start('Paint Job'); const o = {};
    o.before = T.fire(0, [0, 1.6, -3], [4, 0, -8]);           // bare metal away from the pipe: refused
    o.puddle = T.until(() => T.fire(0, [0, 1.6, -3], [-3, 0, -8]), 900);
    o.red = T.fire(1, [0, 1.6, -2], [-5, 6.8, -25.98]);
    T.into([-3, 0, -5.8], 0, () => g.player.pos.y > 5.5); T.run(40);
    o.ledge = T.y();
    o.exit = T.exit(0, 5, 26);
    return { ...o, passed: !o.before && o.puddle >= 0 && o.ledge > 5.8 && o.exit };
  });

  await run('Across the Divide', async () => {
    const g = window.__game; await T.start('Across the Divide'); const o = {};
    T.walkTo([1.8, 0, -5], 300, 0.15);
    for (let i = 0; i < 20; i++) { T.lookAt([3, 1, -5]); g.input.down = new Set(); g.tick(1 / 60); }
    T.use(); T.run(2); o.spray = T.sig('spray63');
    o.blue = T.fire(0, [5, 1.6, -5.5], [9.95, 1.4, -5.5]);
    o.wall = T.until(() => T.fire(1, [0, 1.6, -8], [-9.98, 1.3, -28]), 1200);
    o.p = T.portals();
    T.into([8.6, 0, -5.5], -Math.PI / 2, () => g.player.pos.z < -24); T.run(40);
    o.far = T.p();
    o.exit = T.exit(0, 0, 36);
    return { ...o, passed: o.spray && o.wall >= 0 && o.far[2] < -24 && o.exit };
  });

  await run('Beam Splitter', async () => {
    const g = window.__game; await T.start('Beam Splitter'); const o = {};
    o.blue = T.fire(0, [0, 1.6, -6], [9.98, 1.5, -9]);
    o.red = T.fire(1, [0, 1.6, -8], [-9.98, 1.5, -26.5]);
    T.run(30); o.rcv = T.sig('r64'); o.bridge = T.sig('r64L');
    T.walkTo([0, 0, -12], 300, 0.3);
    T.walkTo([0, 0, -27], 400, 0.4);              // across the hard-light bridge
    o.across = T.p(); o.alive = T.alive();
    o.exit = T.exit(0, 0, 30);
    return { ...o, passed: o.bridge && o.across[2] < -25 && o.exit };
  });

  await run('Shelf Life', async () => {
    const g = window.__game; await T.start('Shelf Life'); const o = {};
    o.puddle = T.until(() => T.fire(0, [0, 1.6, -2], [-3, 0, -6]), 900);
    o.red = T.fire(1, [-6, 1.6, -11], [8.98, 7.6, -11]);
    T.into([-3, 0, -3.8], 0, () => g.player.pos.y > 6.2); T.run(40);
    o.shelf = T.y();
    o.grab = T.grab(g.cubes[0]);
    T.walkTo([3, 0, -11], 300, 0.4);             // off the shelf
    T.dropOn([-4, 0, -21]); o.plate = T.sig('p65');
    o.exit = T.exit(0, 0, 26);
    return { ...o, passed: o.shelf > 6.6 && o.grab && o.plate && o.exit };
  });

  await run('Fling Coat', async () => {
    const g = window.__game; await T.start('Fling Coat'); const o = {};
    o.blue = T.fire(0, [0, 9.6, -1.8], [0, 0, -7]);
    o.red = T.fire(1, [0, 9.6, -1.8], [-11.98, 6.4, -20]);
    o.p = T.portals();
    T.walkTo([0, 8, -1.2], 300, 0.12); T.run(20);
    let tp = false, minY = 99;
    g.player.yaw = 0; T.run(400, ['KeyW'], (k) => { if (g.player.pos.x < -10 && g.player.pos.y > 3) tp = true; minY = Math.min(minY, g.player.pos.y); g.input.down = new Set(tp || g.player.pos.y < 7 ? [] : ['KeyW']); return (g.player.pos.x > 0.5 && g.player.pos.z < -16 && g.player.grounded) || g.player.pos.y < -2 ? 'stop' : 0; });
    o.land = T.p(); o.alive = T.alive();
    o.exit = T.exit(7, 0, 32);
    return { ...o, passed: o.land[0] > 0 && o.land[1] > 0.5 && o.alive && o.exit };
  });

  await run('Silver Backs', async () => {
    const g = window.__game; await T.start('Silver Backs'); const o = {};
    o.blue = T.fire(0, [0, 1.6, -2], [-9.98, 1.4, -2]);
    o.red = T.fire(1, [0, 1.6, -2], [-6.5, 1.4, -29.98]);
    T.into([-8.6, 0, -2], Math.PI / 2, () => g.player.pos.z < -25); T.run(30);
    o.behind = T.p(); o.hp = Math.round(g.player.health);
    const [s1, s2] = T.sentries();
    T.walkTo([-3, 0, -23.4], 300, 0.15); o.p1 = T.pickup(s1); g.dropHeld(); T.run(90);
    T.walkTo([3, 0, -24], 300, 0.3); T.walkTo([3, 0, -23.4], 300, 0.15); o.p2 = T.pickup(s2); g.dropHeld(); T.run(90);
    o.k = [T.sig('k67a'), T.sig('k67b')]; o.alive = T.alive();
    o.exit = T.exit(0, 0, 30);
    return { ...o, passed: o.k[0] && o.k[1] && o.alive && o.exit };
  });

  await run('The Mirror Gallery', async () => {
    const g = window.__game; await T.start('The Mirror Gallery'); const o = {};
    o.grab = T.grab(g.cubes[0]);
    T.dropOn([8, 0, -14]); o.plate = T.sig('p68');
    o.puddle = T.until(() => T.fire(0, [-2, 1.6, -9], [-6, 0, -14]), 900); T.run(120); o.blue = T.fire(0, [-2, 1.6, -9], [-6, 0, -14]); o.pb = T.portals()[0];
    o.red = T.fire(1, [-4, 1.6, -2], [-7.5, 9, -37.98]);
    T.into([-6, 0, -11.6], 0, () => g.player.pos.y > 6.2); T.run(40);
    o.top = T.p(); o.hp = Math.round(g.player.health);
    const [s1, s2] = T.sentries();
    T.walkTo([-3, 6, -32.4], 300, 0.15); o.p1 = T.pickup(s1); g.dropHeld(); T.run(90);
    T.walkTo([4, 6, -33], 300, 0.3); T.walkTo([4, 6, -32.4], 300, 0.15); o.p2 = T.pickup(s2); g.dropHeld(); T.run(90);
    o.k = [T.sig('k68a'), T.sig('k68b')]; o.alive = T.alive();
    o.exit = T.exit(0, 6, 38);
    return { ...o, passed: o.plate && o.top[1] > 6.6 && o.k[0] && o.k[1] && o.alive && o.exit };
  });

  // ------------------------------------------------------------------ chapter 7
  await run('Mixed Coats', async () => {
    const g = window.__game; await T.start('Mixed Coats'); const o = {};
    T.leave(); o.red = T.fire(1, [0, 1.6, -12], [-6, 10.4, -29.98]);
    T.walkTo([0, 0, -11], 400, 0.4); T.walkTo([0, 2.4, -21], 400, 0.4);
    o.t1 = T.y();
    T.walkTo([0, 2.4, -19], 300, 0.3); T.walkTo([5, 2.4, -18.6], 300, 0.3);
    o.blue = T.fire(0, [5, 4, -18.6], [5, 2.4, -21.2]);
    T.into([5, 2.4, -18.9], 0, () => g.player.pos.y > 8); T.run(40);
    o.top = T.y();
    o.exit = T.exit(0, 7.4, 30);
    return { ...o, passed: o.t1 > 3.2 && o.top > 8.2 && o.exit };
  });

  await run('Coated Express', async () => {
    const g = window.__game; await T.start('Coated Express'); const o = {};
    o.blue = T.fire(0, [0, 1.6, -3], [-11.98, 1.4, -3]);
    o.red = T.fire(1, [0, 1.6, -6], [-11.98, 9.1, -24]);
    T.walkTo([0, 0, 1], 300, 0.4); T.walkTo([10.9, 0, -6], 400, 0.2); T.walkTo([10.9, 0, -3], 200, 0.12); T.run(30);
    T.runAt([-14, 0, -3], () => (g.player.pos.x > 0.5 && g.player.pos.z < -15 && g.player.grounded) || g.player.pos.y < -2, 400);
    o.land = T.p(); o.alive = T.alive();
    o.exit = T.exit(7, 0, 32);
    return { ...o, passed: o.land[0] > 0 && o.land[1] > 0.5 && o.alive && o.exit };
  });

  await run('Bounce House', async () => {
    const g = window.__game; await T.start('Bounce House'); const o = {};
    T.walkTo([0, 0, -0.5], 300, 0.2); T.run(10);
    T.runJump(0, () => g.player.pos.z < -33.6, () => (g.player.pos.z < -45 && g.player.grounded) || g.player.pos.y < -2, 400);
    o.land = T.p(); o.alive = T.alive();
    o.exit = T.exit(0, 2.4, 54);
    return { ...o, passed: o.land[1] > 3.2 && o.land[2] < -44 && o.alive && o.exit };
  });

  await run('Crusher Sprint', async () => {
    const g = window.__game; await T.start('Crusher Sprint'); const o = {};
    const cr = g.world.entities.filter(e => e.bottomAt);
    const u2 = () => (cr[0].t / cr[0].period) % 1;
    T.walkTo([0, 0, -3.2], 300, 0.15); T.run(10);
    T.until(() => u2() > 0.70 && u2() < 0.74, 400);     // go as they start to lift
    T.runAt([0, 0, -40], () => g.player.pos.z < -28 || !T.alive(), 300);
    o.ran = T.p(); o.alive = T.alive();
    o.exit = T.exit(0, 0, 40);
    return { ...o, passed: o.alive && o.ran[2] < -27 && o.exit };
  });

  await run('Silver Pipeworks', async () => {
    const g = window.__game; await T.start('Silver Pipeworks'); const o = {};
    o.puddle = T.until(() => T.gelAt(5.2, 0, -12.8) === 'jump', 900);
    T.leave(); T.walkTo([4.2, 0, -8], 400, 0.3);
    T.walkTo([4.2, 2.4, -19], 400, 0.4);
    o.mid = T.y();
    o.blue = T.fire(0, [5.2, 4.0, -17], [5.2, 0, -12.8]);
    o.red = T.fire(1, [0, 4.0, -17], [0, 3.7, -22.98]);
    const side = () => T.gelSpot(1.2, 2.8, -22.5, -16.4, 2.4) || T.gelSpot(-2.8, -1.2, -22.5, -16.4, 2.4);   // beside the aperture in the face
    o.midGel = T.until(side, 1500);
    const spot = side(); o.spot = spot;
    if (spot) T.bounceUp(spot, 2.4, -16, -26);
    o.top = T.y();
    o.exit = T.exit(0, 5, 28);
    return { ...o, passed: o.mid > 3.2 && o.top > 5.8 && o.exit };
  });

  await run('Long Way Round', async () => {
    const g = window.__game; await T.start('Long Way Round'); const o = {};
    o.blue = T.fire(0, [0, 1.6, -3], [-11.98, 1.4, -3]);
    o.red = T.fire(1, [-6, 1.6, -30], [-11.98, 1.4, -44]);
    T.walkTo([0, 0, 1], 300, 0.4); T.walkTo([10.9, 0, -6.5], 400, 0.2); T.walkTo([10.9, 0, -3], 200, 0.12); T.run(30);
    T.walkTo([10.9, 0, -4.6], 100, 0.1); for (let i = 0; i < 20; i++) { T.lookAt([10, 1, -6]); g.input.down = new Set(); g.tick(1 / 60); }
    T.use(); T.run(2); o.gate = T.sig('gate76');
    T.walkTo([10.9, 0, -3], 200, 0.12);
    const t0 = g.world.time ?? 0;
    T.runAt([-14, 0, -3], () => g.player.pos.z < -40, 200); o.through = T.p();
    T.walkTo([-8, 0, -47], 300, 0.4); T.walkTo([-8, 0, -50], 200, 0.4);
    o.past = T.p(); o.gateNow = T.sig('gate76'); o.hp = Math.round(g.player.health); o.state = g.state;
    o.exit = T.exit(-8, 0, 48);
    return { ...o, passed: o.gate && o.through[2] < -40 && o.exit };
  });

  await run('Up and Over', async () => {
    const g = window.__game; await T.start('Up and Over'); const o = {};
    T.walkTo([0, 0, -1], 300, 0.2); T.run(10);
    T.runJump(0, () => g.player.pos.z < -11.6, () => (g.player.pos.z < -31.5 && g.player.grounded) || g.player.pos.y < -2, 400);
    o.ledge = T.p();
    T.walkTo([5, 2.6, -33], 300, 0.3);
    o.blue = T.fire(0, [5, 4.2, -33], [5, 2.6, -37.8]);
    o.red = T.fire(1, [0, 4.2, -33], [-5, 9.4, -45.98]);   // low on the coated wall: come out just above the ledge
    T.into([5, 2.6, -35.4], 0, () => g.player.pos.y > 8.2); T.run(40);
    o.top = T.y();
    o.exit = T.exit(0, 7.6, 46);
    return { ...o, passed: o.ledge[1] > 3.3 && o.top > 8.4 && o.exit };
  });

  await run('The Long Climb', async () => {
    const g = window.__game; await T.start('The Long Climb'); const o = {};
    T.walkTo([0, 0, -11], 400, 0.4); T.walkTo([0, 2.4, -19.6], 400, 0.4);
    o.t1 = T.y();
    T.walkTo([0, 2.4, -18.8], 200, 0.15); T.run(20);
    T.runJump(0, () => g.player.pos.z < -25.6, () => (g.player.pos.z < -37 && g.player.grounded) || g.player.pos.y < -2, 300);
    o.plat = T.p();
    T.walkTo([5, 2.4, -37.4], 300, 0.3);
    o.blue = T.fire(0, [5, 4, -37.4], [5, 2.4, -40.2]);
    o.red = T.fire(1, [0, 4, -38], [-5, 9.4, -49.98]);
    T.into([5, 2.4, -37.6], 0, () => g.player.pos.y > 8); T.run(40);
    o.top = T.y();
    o.exit = T.exit(0, 7.4, 50);
    return { ...o, passed: o.t1 > 3.2 && o.plat[1] > 3.2 && o.top > 8.2 && o.exit };
  });

  console.log('errors:', errs.length ? errs.slice(0, 5) : 'none');
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
