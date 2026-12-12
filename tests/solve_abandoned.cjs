// Scripted start-to-finish solutions for the abandoned area (chapters 5-13, src/levels/chapter_abandoned.js,
// the salt mine included) and the tube network bonus chapter (14). Every level is a run of puzzle rooms ("cells"); the definition
// keeps the cell list, and each cell type has a solver here that uses only player actions: walking,
// sprinting, firing apertures, carrying, dropping and using switches.
// Run with the preview server up: node tests/solve_abandoned.cjs [chapter number | level id[,id...]]
const { open } = require('./helpers.cjs');
const arg = process.argv[2];
(async () => {
  const { browser, ev, errs } = await open();
  let failed = 0, ran = 0;
  const list = [];
  for (let c = 5; c <= 14; c++) for (let i = 1; i <= (c === 14 ? 17 : 8); i++) list.push(`${c}-${i}`);
  const want = list.filter(id => !arg || (/^\d+$/.test(arg) ? id.startsWith(arg + '-') : arg.split(',').includes(id)));
  await ev(() => {
    const g = window.__game;
    g.holdGauntlets = true;
    g.completeChamber = async () => { window.__completed = g.chamber; };
    Object.assign(T, {
      start: async (id) => { await T.load(id); window.__completed = -1; g.state = 'playing'; T.run(5); },
      done: () => window.__completed === g.chamber,
      until: (pred, n = 600) => { for (let i = 0; i < n; i++) { if (pred()) return i; g.input.down = new Set(); g.tick(1 / 60); } return -1; },
      exit: (x, y, d) => { T.walkTo([x, y, -d - 2], 600, 0.4); T.walkTo([x, y, -d - 5.7], 400, 0.4); T.run(30); return T.done(); },
      grab: (c) => { const p = c.pos; T.walkTo([p.x, p.y, p.z + 1.3], 500, 0.4); for (let i = 0; i < 20; i++) { T.lookAt([p.x, p.y, p.z]); g.input.down = new Set(); g.tick(1 / 60); } return T.pickup(c); },
      near: (x, z) => g.cubes.filter(c => c.type !== 'sentry').sort((a, b) => Math.hypot(a.pos.x - x, a.pos.z - z) - Math.hypot(b.pos.x - x, b.pos.z - z))[0],
      press: (x, z) => { T.walkTo([x, 0, z + 1.2], 400, 0.25); for (let i = 0; i < 20; i++) { T.lookAt([x, 1.2, z]); g.input.down = new Set(); g.tick(1 / 60); } g.use(); T.run(6); },
      placeFacing: (c, spot, yaw, from = [0, 1]) => {
        if (g.held !== c) { if (!T.grab(c)) return false; }
        T.walkTo([spot[0] + from[0] * 1.25, spot[1], spot[2] + from[1] * 1.25], 400, 0.15);
        for (let i = 0; i < 40; i++) { T.lookAt([spot[0], spot[1] + 0.35, spot[2]]); g.input.down = new Set(); g.tick(1 / 60); }
        const want = yaw - g.player.yaw - Math.PI, step = Math.PI / 4;
        let turns = Math.round((want - g.heldRot) / step) % 8; if (turns < 0) turns += 8;
        for (let i = 0; i < turns; i++) g.rotateHeld(1);
        for (let i = 0; i < 40; i++) { T.lookAt([spot[0], spot[1] + 0.35, spot[2]]); g.input.down = new Set(); g.tick(1 / 60); }
        g.dropHeld(); T.run(40); return true;
      },
      ents: (pred) => g.world.entities.filter(pred),
      sig: (n) => !!g.world.signals.get(n),
    });
    const Z = (m, d) => m.z0 - d;
    const byZ = (list, z) => list.sort((a, b) => Math.abs((a.min[2] + a.max[2]) / 2 - z) - Math.abs((b.min[2] + b.max[2]) / 2 - z))[0];
    const steamCross = (jet, zTo) => {
      const pz = g.player.pos.z, near = jet.max[2], far = jet.min[2];
      const at = (d) => (d <= 1.2 ? Math.sqrt(2 * d / 11) : 0.47 + (d - 1.2) / 5.2);
      const t0 = Math.max(0, at(Math.abs(pz - near) - 0.4) - 0.05), t1 = at(Math.abs(pz - far) + 0.4) + 0.1;
      const w = T.until(() => { for (let s = t0; s <= t1; s += 1 / 60) if (jet.active(s)) return false; return true; }, 1200);
      T.walkTo([0, 0, zTo], 300, 0.3); return w;
    };
    const crushCross = (c, zTo) => {
      const safe = () => {
        const pz = g.player.pos.z, t0 = (pz - (c.max[2] + 0.5)) / 5.2, t1 = (pz - (c.min[2] - 0.5)) / 3.4 + 0.25;
        for (let t = Math.max(0, t0); t <= t1; t += 1 / 30) if (c.bottomAt(((c.t + t) / c.period) % 1) < 2.05) return false;
        return true;
      };
      const w = T.until(safe, 1200); T.walkTo([0, 0, zTo], 300, 0.15); return w;
    };
    // walk up behind a tube mouth (1.1 m short of it), then walk in and ride to the far landing
    const rideTube = (mx, zStart, zDone, yFloor = 0) => {
      // step in short bursts: a sideways approach can brush the intake, and then the ride must not be walked out of
      for (let k = 0; k < 100; k++) if (T.walkTo([mx, 0, zStart], 4, 0.15) >= 0 || g.player.pos.y > 0.92) break;
      g.input.down = new Set();
      if (g.player.pos.y <= 0.92) { g.player.yaw = 0; g.player.pitch = 0; T.run(40, ['KeyW']); }
      return T.until(() => g.player.pos.z < zDone && g.player.grounded && g.player.pos.y > yFloor + 0.6, 2400);
    };
    window.SOLVE = {
      plate(m) {
        const cube = m.cube || [-3, 4], btn = m.btn || [3, m.L - 3];
        const c = T.near(cube[0], Z(m, cube[1])); if (!T.grab(c)) return 'grab';
        T.dropOn([btn[0], 0, Z(m, btn[1])]); return T.sig(m.sig) || 'plate';
      },
      pair(m) {
        const a = T.near(-4, Z(m, 3)); if (!T.grab(a)) return 'grabA';
        T.dropOn([-3, 0, Z(m, m.L - 3)]);
        const b = T.near(4, Z(m, 5)); if (!T.grab(b)) return 'grabB';
        T.dropOn([3, 0, Z(m, m.L - 3)]);
        return (T.sig(m.sig + 'a') && T.sig(m.sig + 'b')) || 'plates';
      },
      climb(m) {
        const H = m.H, w = m.w;
        if (!T.fire(0, [0, 1.6, Z(m, 1)], [w, 1.4, Z(m, 3)])) return 'blue';
        if (!T.fire(1, [w - 2, 1.6, Z(m, 0.5)], [-w, H + 2.3, Z(m, 9)])) return 'red';
        T.walkTo([w - 1.6, 0, Z(m, 3)], 400, 0.3); g.player.yaw = -Math.PI / 2; g.player.pitch = 0; T.run(70, ['KeyW']); T.run(40);
        if (g.player.pos.y < H + 0.5) return 'top' + T.p();
        let c = null;
        if (m.carry) { c = T.near(-2, Z(m, 9.5)); if (!T.grab(c)) return 'grab'; }
        T.walkTo([0, H, Z(m, 12.4)], 400, 0.3); T.walkTo([0, 0, Z(m, 14.5)], 400, 0.3); T.run(30);
        if (m.carry) { if (g.held !== c) return 'held'; T.dropOn([3, 0, Z(m, m.L - 2.5)]); return T.sig(m.sig) || 'plate'; }
        return true;
      },
      steam(m) {
        const jets = T.ents(e => e.active && e.dps !== undefined);
        const items = m.jets.map(j => ['jet', j[0]]);
        if (m.valve) items.push(['switch', m.valve - 2], ['jet', m.valve]);
        items.sort((a, b) => a[1] - b[1] || (a[0] === 'switch' ? -1 : 1));
        for (const [k, d] of items) {
          if (k === 'switch') { T.press(-3, Z(m, d)); if (!T.sig(m.sig + 'v')) return 'valve'; continue; }
          const jet = byZ(jets, Z(m, d));
          T.walkTo([0, 0, Z(m, d) + 2], 300, 0.25); T.run(10);
          steamCross(jet, Z(m, d) - 1.9);
          if (g.player.health <= 0 || g.state !== 'playing') return 'steam' + d;
        }
        return true;
      },
      crush(m) {
        const crs = T.ents(e => e.bottomAt && !e.gauntlet);
        for (const [d] of [...m.cr].sort((a, b) => a[0] - b[0])) {
          const c = byZ(crs, Z(m, d));
          T.walkTo([0, 0, Z(m, d) + 1.6], 300, 0.2); T.run(5);
          crushCross(c, Z(m, d) - 1.8);
          if (g.player.health <= 0 || g.state !== 'playing') return 'crushed' + d;
        }
        return true;
      },
      laser(m) {
        const c = T.near(m.w - 1.5, Z(m, 2.5)), spot = [m.rx, 0, Z(m, m.da)];
        for (const yaw of [Math.PI, 0, Math.PI / 2, -Math.PI / 2, Math.PI / 4, -Math.PI / 4, 3 * Math.PI / 4, -3 * Math.PI / 4]) {
          if (T.sig(m.sig + 'p')) T.press(-3, Z(m, m.da + 4));   // beam off while handling the cube
          if (!T.placeFacing(c, spot, yaw, [0, 1])) return 'pick';
          T.press(-3, Z(m, m.da + 4)); T.run(20);
          if (T.sig(m.sig + 'L')) return true;
        }
        return 'aim';
      },
      bridge(m) {
        const c = T.near(3, Z(m, 1.6)); if (!T.grab(c)) return 'grab';
        T.dropOn([-3, 0.25, Z(m, 2)]); if (!T.sig(m.sig)) return 'socket';
        T.walkTo([0, 0, Z(m, 2.5)], 300, 0.2); g.player.yaw = 0; T.run(10);
        T.walkTo([0, 0, Z(m, m.L - 4)], 600, 0.3);
        return g.player.pos.y > -0.5 || 'fell';
      },
      tube(m) {
        if (m.power) { T.press(3, Z(m, 2.5)); if (!T.sig(m.sig)) return 'power'; }
        const r = rideTube(m.mx, Z(m, 0.6), Z(m, m.p1 + 2));
        return r >= 0 || 'ride' + T.p();
      },
      express(m) {
        if (m.power) { T.press(3, Z(m, 2.5)); if (!T.sig(m.sig)) return 'power'; }
        const r = rideTube(m.mx, Z(m, 0.6), Z(m, m.p1 + 2));
        return r >= 0 || 'ride' + T.p();
      },
      relay(m) {
        if (rideTube(m.mxA, Z(m, 0.6), Z(m, m.i0 + 2)) < 0) return 'rideA' + T.p();
        T.run(10);
        if (rideTube(m.mxB, Z(m, m.i0 + 5.7), Z(m, m.p1 + 2)) < 0) return 'rideB' + T.p();
        return true;
      },
      rush(m) {
        T.press(-3, Z(m, 2)); if (!T.sig(m.sig)) return 'switch';
        const r = rideTube(m.mx, Z(m, m.m0 - 0.9), Z(m, m.p1 + 2));
        return r >= 0 || 'ride' + T.p();
      },
      drop(m) {
        if (rideTube(m.mx, Z(m, 0.6), Z(m, m.dA + 0.5), m.lo) < 0) return 'down' + T.p();
        T.run(10);
        if (m.jet) {
          const jet = byZ(T.ents(e => e.active && e.dps !== undefined), Z(m, m.jet));
          T.walkTo([0, 0, Z(m, m.jet) + 2.2], 300, 0.25); T.run(10);
          steamCross(jet, Z(m, m.jet) - 2);
          if (g.player.health <= 0 || g.state !== 'playing') return 'steam';
        }
        if (rideTube(m.mxB, Z(m, m.dB - 0.9), Z(m, m.L - 4)) < 0) return 'up' + T.p();
        return true;
      },
      switchyard(m) {
        T.press(0.4, Z(m, 3.6)); if (!T.sig(m.sig)) return 'lever';
        const r = rideTube(m.xb, Z(m, 0.6), Z(m, m.p1 + 2));
        return r >= 0 || 'ride' + T.p();
      },
      lift(m) {
        T.press(-3, Z(m, 2.5)); if (!T.sig(m.sig)) return 'switch';
        const plat = T.ents(e => e.points && e.size).sort((a, b) => Math.abs(a.points[0].z - Z(m, 5.6)) - Math.abs(b.points[0].z - Z(m, 5.6)))[0];
        T.walkTo([0, 0, Z(m, 3.4)], 300, 0.2);
        // catch a fresh arrival so the whole wait is left for stepping on
        T.until(() => plat.pos.distanceTo(plat.points[0]) > 0.3, 2400); T.until(() => plat.pos.distanceTo(plat.points[0]) < 0.12, 2400);
        T.walkTo([0, 0, Z(m, 5.6)], 200, 0.3); T.run(5);
        T.until(() => plat.pos.distanceTo(plat.points[plat.points.length - 1]) < 0.12, 2400);
        T.walkTo([0, 0, Z(m, m.L - 2.5)], 300, 0.3);
        return g.player.pos.y > -0.5 || 'fell';
      },
      crumble(m) {
        T.walkTo([0, 0, Z(m, 2.5)], 300, 0.2);
        T.walkTo([0, 0, Z(m, m.p1 + 1.5)], 400, 0.3, ['ShiftLeft']);
        return g.player.pos.y > -0.5 || 'fell';
      },
      // ride a platform from its first point to its last: catch a fresh arrival, step on, wait for the far end
      ride: (plat, from, on, off) => {
        T.walkTo(from, 300, 0.2);
        T.until(() => plat.pos.distanceTo(plat.points[0]) > 0.3, 2400); T.until(() => plat.pos.distanceTo(plat.points[0]) < 0.12, 2400);
        T.walkTo(on, 200, 0.3); T.run(5);
        if (T.until(() => plat.pos.distanceTo(plat.points[plat.points.length - 1]) < 0.12, 2400) < 0) return false;
        T.walkTo(off, 300, 0.3); return true;
      },
      cart(m) {
        const c = T.near(-3, Z(m, 2)); if (!T.grab(c)) return 'grab';
        T.dropOn([3, 0, Z(m, 4.5)]); if (T.until(() => T.sig(m.sig), 120) < 0) return 'plate';
        const plat = T.ents(e => e.points && e.size).sort((a, b) => Math.abs(a.points[0].z - Z(m, m.p0 + 1.7)) - Math.abs(b.points[0].z - Z(m, m.p0 + 1.7)))[0];
        if (!SOLVE.ride(plat, [0, 0, Z(m, m.p0 - 0.8)], [0, 0, Z(m, m.p0 + 1.7)], [0, 0, Z(m, m.L - 2.5)])) return 'ride';
        return g.player.pos.y > -0.5 || 'fell' + T.p();
      },
      ledges(m) {
        T.walkTo([0, 0, Z(m, 2.5)], 300, 0.2);
        // the staggered ledges overlap down the middle: one straight sprint, no stopping
        T.walkTo([0, 0, Z(m, m.p1 + 1.5)], 400, 0.3, ['ShiftLeft']);
        return g.player.pos.y > -0.5 || 'fell' + T.p();
      },
      hoist(m) {
        T.press(-3.5, Z(m, 2)); if (!T.sig(m.sig)) return 'switch';
        let c = null;
        if (m.carry) { c = T.near(-2.4, Z(m, 1.5)); if (!T.grab(c)) return 'grab'; }
        const plat = T.ents(e => e.points && e.size).sort((a, b) => Math.abs(a.points[0].z - Z(m, m.d)) - Math.abs(b.points[0].z - Z(m, m.d)))[0];
        if (!SOLVE.ride(plat, [0, 0, Z(m, 1.6)], [0, 0, Z(m, m.d)], [0, m.H, Z(m, 9.5)])) return 'ride';
        if (g.player.pos.y < m.H - 0.5) return 'top' + T.p();
        T.walkTo([0, m.H, Z(m, 12.4)], 300, 0.3); T.walkTo([0, m.H, Z(m, 13.4)], 100, 0.2);
        T.until(() => g.player.pos.y < 1.2 && g.player.grounded, 300); T.run(20);   // step off and land before walking on
        if (m.carry) { if (g.held !== c) return 'held'; T.dropOn([3, 0, Z(m, m.L - 2.5)], [0, 1]); return T.sig(m.sig + 'b') || 'plate' + T.p(); }
        return true;
      },
      cargo(m) {
        const c = T.near(-3, Z(m, 3)); if (!T.grab(c)) return 'grab';
        T.dropOn([5, 0, Z(m, 5) + 0.7]);
        if (T.until(() => T.sig(m.sig), 600) < 0) return 'post';
        T.walkTo([0, 0, Z(m, 8)], 300, 0.25); T.run(30); T.walkTo([0, 0, Z(m, 11)], 300, 0.3);
        return true;
      },
      timed(m) {
        T.press(-3, Z(m, 2)); if (!T.sig(m.sig)) return 'switch';
        T.walkTo([0, 0, Z(m, m.L + 2.6)], 600, 0.3, ['ShiftLeft']);
        return g.player.pos.z < Z(m, m.L) || 'shut';
      },
    };
  });
  for (const id of want) {
    let r;
    try {
      r = await ev(async (id) => {
        const g = window.__game; await T.start(id); const o = { name: g.def.name, cells: [] };
        const cells = g.def.cells;
        for (let i = 0; i < cells.length; i++) {
          const m = cells[i];
          T.walkTo([0, 0, m.z0 - 0.8], 600, 0.3);   // in through the middle of the entry gap
          (o.trace ||= []).push(T.p().map(v => +v.toFixed(1)).join('/'));
          const res = SOLVE[m.type](m);
          o.cells.push(res === true ? m.type : `${m.type}:${res}`);
          if (res !== true) return { ...o, at: T.p(), trace: o.trace, hp: Math.round(g.player.health), passed: false };
          // line up on the exit gap (never walking back south through a door), then step through
          if (g.player.pos.z > m.z0 - m.L + 0.8) T.walkTo([0, 0, m.z0 - m.L + 0.8], 400, 0.3);
          if (g.player.pos.z > m.z0 - m.L - 1.2) T.walkTo([0, 0, m.z0 - m.L - 1.2], 400, 0.3);
        }
        const last = cells[cells.length - 1];
        o.hp = Math.round(g.player.health);
        o.exit = T.exit(0, 0, -(last.z0 - last.L));
        delete o.trace; return { ...o, passed: o.exit };
      }, id);
    } catch (e) { r = { passed: false, err: String(e).slice(0, 300) }; }
    ran++;
    console.log(id, r.name || '', JSON.stringify({ ...r, name: undefined }));
    if (!r.passed) failed++;
  }
  console.log('errors:', errs.join('\n') || 'none');
  console.log(failed ? `FAILED ${failed} of ${ran}` : `ALL PASSED (${ran})`);
  await browser.close();
})();
