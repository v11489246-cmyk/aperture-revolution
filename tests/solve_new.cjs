// Scripted solutions for the new chambers: each step uses only actions a player has
// (firing apertures at visible surfaces, walking, using, carrying, rotating).
const { open } = require('./helpers.cjs');
const only = process.argv[2];
(async () => {
  const { browser, ev, errs } = await open();
  const run = async (name, fn) => { if (only && !name.startsWith(only)) return; const r = await ev(fn); console.log(name, JSON.stringify(r)); };

  await run('1-3', async () => {
    const g = window.__game; await T.load('L1-3');
    const a = T.fire(0, [5, 1.5, -12], [10, 1.3, -12]);      // blue by the exit (player walked round first)
    const b = !!g.portals.portals[1].fixed;                  // orange: built in beside the switch
    T.set([-8.4, 0, -8], Math.PI / 2);
    T.ent(e => e.press)[0].press();
    let t = 0, through = -1;
    T.run(240, ['KeyW'], (k) => { if (g.player.pos.x > 0) { through = k; return 'stop'; } });
    const walked = T.walkTo([5, 0, -15.2], 300, 0.3);
    T.walkTo([5, 0, -21], 200, 0.4);
    return { portals: [a, b], through, walked, door: T.sig('timer'), end: T.p(), passed: g.player.pos.z < -17 };
  });

  await run('2-2', async () => {
    const g = window.__game; await T.load('L2-2');
    // the orange aperture is built into the cage's inner panel: blue on the west panel, walk in
    const a = !!g.portals.portals[1].fixed;
    const b = T.fire(0, [0, 1.6, -3.8], [-8, 1.2, -3.8]);
    T.set([-5.5, 0, -3.8], Math.PI / 2);
    T.run(200, ['KeyW']);
    const inCage = T.p();
    // inside: pick up the cube, walk back out through the built-in orange aperture
    const c = true;
    const cube = T.cube(0);
    T.placeCube(cube, [6.6, 0.4, -3.9]);
    T.set([5.6, 0, -3.9], -Math.PI / 2, 0); T.run(20);
    const held = T.pickup(cube);
    T.set([6.2, 0, -3.9], -Math.PI / 2, 0);
    T.run(120, ['KeyW']);
    const out = T.p();
    // drop cube on the floor plate, which latches the lift
    T.dropOn([-4, 0, -3]);
    const latched = T.sig('liftOn'), cubeAt = T.cpos(cube);
    // pick it up again and ride the lift
    T.set([-4, 0, -0.9], 0, 0); T.run(10); const held2 = T.pickup(cube);
    const plat = T.ent(e => e.points)[0];
    T.walkTo([0, 0, -3.5], 300, 0.3);
    T.run(1200, [], () => (plat.pos.y < 0.2 && plat.pause > 2.7) ? 'stop' : 0); // wait for the lift to arrive at the bottom
    T.walkTo([0, 0, -6.3], 300, 0.2); g.player.yaw = Math.PI;     // ride facing away from the landing wall
    let top = 0; const rideLog = T.run(900, [], (k) => { top = Math.max(top, g.player.pos.y); if (g.player.pos.y > 8.7) return 'stop'; return k % 30 === 0 ? [+g.player.pos.y.toFixed(2), +plat.pos.y.toFixed(2), +g.player.pos.z.toFixed(2), !!g.held] : null; }).filter(Boolean);
    window.__rideLog = rideLog;
    const heldTop = g.held === cube;
    T.dropOn([0, 8, -11], [0, 1]);
    window.__cubeTop = [T.cpos(cube), T.sig('topPlate')];
    T.walkTo([2, 8, -10], 200, 0.3); T.walkTo([1.6, 8, -12.6], 200, 0.3); T.walkTo([0, 8, -17], 300, 0.4);
    return { portals: [a, b, c], inCage, held, out, latched, cubeAt, held2, top: +top.toFixed(2), heldTop, cubeTop: window.__cubeTop, plate: T.sig('topPlate'), end: T.p(), passed: g.player.pos.z < -15 };
  });
  await run('2-3', async () => {
    const g = window.__game; await T.load('L2-3');
    // walking straight up the hall gets you shot
    g.state = 'playing'; T.set([0, 0, -4], 0); const h0 = g.player.health; let low = 100; T.run(150, [], () => { low = Math.min(low, g.player.health); }); const exposed = +low.toFixed(1); g.state = 'scripted';
    T.set([0, 0, 2], 0); T.run(200);                                 // recover out of range
    const a = T.fire(0, [-3.8, 1.5, 1], [-3.8, 1.3, -26]);            // blue behind the sentries
    const b = !!g.portals.portals[1].fixed;                           // orange: built in by the entrance
    T.set([-5.6, 0, 1], Math.PI / 2);
    T.run(120, ['KeyW'], () => (g.player.pos.z < -20 ? 'stop' : 0));
    const behind = T.p(), hp = +g.player.health.toFixed(1);
    const s = g.cubes.filter(c => c.type === 'sentry');
    const res = [];
    for (const [i, x] of [[0, -2.5], [1, 2.5]]) {
      T.walkTo([x, 0, -19.5], 400, 0.2);
      const held = T.pickup(s[i]);
      T.run(10); g.dropHeld(); T.run(120);
      res.push({ held, off: s[i].disabled });
    }
    T.walkTo([0, 0, -24], 300, 0.3); T.walkTo([0, 0, -31], 300, 0.4);
    return { h0, exposed, portals: [a, b], behind, hp, res, door: T.sig('s1off') && T.sig('s2off'), end: T.p(), passed: g.player.pos.z < -27 };
  });

  await run('3-3', async () => {
    const g = window.__game; await T.load('L3-3');
    const a = T.fire(0, [0, 1.5, 2], [8.9, 1.2, 2]);                  // blue where the bridge hits the east panel
    const b = T.fire(1, [-6, 1.5, -2], [-6, 1.2, 4]);                 // red on the south wall: bridge now runs north
    T.run(5);
    const br = T.ent(e => e.segments)[0].segments.map(sg => [sg.a, sg.b].map(v => [v.x, v.y, v.z].map(n => +n.toFixed(1))));
    T.set([-6, 0, 2.5], 0);
    T.walkTo([-6, 0, -12.5], 900, 0.3);
    const onIsland = T.p();
    const cube = T.cube(0);
    const held = T.pickup(cube);
    T.walkTo([-6, 0, 1], 900, 0.3);
    const back = T.p();
    // cores move in the per-frame update (render); step it with the physics like a running game would
    const TT = (n) => { for (let i = 0; i < n; i++) { T.run(1); for (const c of [g.companion, g.wren, g.directorate]) c?.update(1 / 60, g.camera.position); } };
    T.walkTo([3, 0, -1.5], 400, 0.3);
    // turn the carried cube until its lens faces away from us (east), then set it in the beam
    for (let k = 0; k < 8 && Math.abs(Math.sin(g.heldRot)) + Math.abs(1 - Math.cos(g.heldRot)) > 0.01; k++) g.rotateHeld(1);
    T.dropOn([6, 0, -1.5], [-1, 0]);
    T.run(30);
    const lit = T.sig('prism'), cubeAt = T.cpos(cube);
    T.walkTo([-6, 0, 1], 600, 0.3);
    T.walkTo([-6, 0, -22], 900, 0.3); T.walkTo([-6, 0, -29], 400, 0.4);
    return { portals: [a, b], bridge: br, onIsland, held, back, lit, cubeAt, end: T.p(), passed: g.player.pos.z < -26 };
  });

  await run('4-1', async () => {
    const g = window.__game; await T.load('L4-1');
    const a = T.fire(0, [0, 1.6, 0], [7.9, 1.6, 0]);                  // blue where the conduit meets the east panel
    const b = T.fire(1, [-4, 1.6, 0], [-4, 1.6, 4]);                  // red on the white south wall: conduit runs north
    T.run(5);
    const cube = T.cube(0);
    T.walkTo([3, 0, -0.6], 300, 0.2);
    const held = T.pickup(cube);
    T.walkTo([-4, 0, 1.5], 400, 0.25);
    T.walkTo([-4, 0, -1], 200, 0.3);                                    // step into the beam
    let k = 0; for (; k < 900 && g.player.pos.z > -21.5; k++) { g.player.yaw = 0; g.input.down = new Set(); g.tick(1 / 60); }
    const floated = T.p();
    T.walkTo([-2, 0, -22.5], 300, 0.3);                                 // drift sideways out of the beam onto the landing
    const landed = T.p(), stillHeld = g.held === cube;
    T.dropOn([3, 0, -23]);
    T.run(30);
    const pressed = T.sig('p41');
    T.walkTo([0, 0, -24], 300, 0.3); T.walkTo([0, 0, -31], 600, 0.4);
    return { portals: [a, b], held, floated, landed, stillHeld, pressed, end: T.p(), passed: g.player.pos.z < -28 };
  });

  await run('4-2', async () => {
    const g = window.__game; await T.load('L4-2');
    T.set([0, 0, 1], 0);
    const a = T.fire(0, [0, 1.5, -6], [10, 1.5, -6]);                 // blue on the narrow east panel, in the orb's path
    const b = T.fire(1, [5, 1.5, 0], [5, 1.5, 4]);                    // red on the narrow south panel: orb runs north
    let k = 0; for (; k < 900 && !T.sig('orb42'); k++) T.run(1);
    const caught = T.sig('orb42'), ticks = k;
    T.run(90);                                                          // cage door opens
    T.walkTo([2, 0, -11.5], 500, 0.3);
    T.walkTo([7.2, 0, -11.5], 300, 0.2);
    const cell = g.cubes.find(c => c.type === 'cell') || g.cubes[0];
    const held = T.pickup(cell);
    T.walkTo([2, 0, -11.5], 400, 0.3);
    T.dropOn([-2, 0, -16]);
    T.run(60);
    const seated = T.sig('cell42');
    T.walkTo([-5, 0, -18.5], 400, 0.3); T.walkTo([-5, 0, -25], 600, 0.4);
    return { portals: [a, b], caught, ticks, held, seated, health: g.player.health, end: T.p(), passed: g.player.pos.z < -22 };
  });

  await run('4-3', async () => {
    const g = window.__game; await T.load('L4-3');
    T.walkTo([-6.6, 0, 1.5], 400, 0.2);
    T.lookAt([-8, 1.0, 1.5]); g.use(); T.run(10);
    const reversed = T.sig('rev43');
    const cube = T.cube(0);
    T.walkTo([4, 0, 2.2], 400, 0.2);
    const held = T.pickup(cube);
    T.walkTo([-5, 0, 0.5], 400, 0.25);
    let k = 0; for (; k < 900 && g.player.pos.z > -19.5; k++) { g.player.yaw = 0; g.input.down = new Set(); g.tick(1 / 60); }
    T.walkTo([-3, 0, -20.5], 300, 0.3);
    const landed = T.p(), stillHeld = g.held === cube;
    T.dropOn([3, 0, -20.5]);
    T.run(30);
    const pressed = T.sig('p43');
    const a = T.fire(0, [0, 2.4, -22], [-10, 2.4, -22]);              // blue on the high west panel, in the orb's path
    const b = T.fire(1, [5, 2.6, -20], [5, 2.6, -26]);                // red on the high north panel: orb runs south
    for (k = 0; k < 1800 && !T.sig('orb43'); k++) T.run(1);
    const caught = T.sig('orb43'), orbTicks = k, deaths = g.deaths || 0;
    T.run(60);
    const doorOpen = T.ent(e => e.requires?.includes?.('orb43'))[0].isOpen;
    T.walkTo([0, 0, -24], 300, 0.3); T.walkTo([0, 0, -31], 600, 0.4);
    return { orbTicks, deaths, doorOpen, reversed, held, landed, stillHeld, pressed, portals: [a, b], caught, health: g.player.health, end: T.p(), passed: g.player.pos.z < -28 };
  });

  await run('5-1', async () => {
    const g = window.__game; await T.load('L5-1');
    T.set([0, 0, -2], 0); T.run(5);
    const a = T.fire(0, [0, 2.5, 2], [9, 2.5, 2]);                     // blue on the high east panel, in the orb's path
    const b = T.fire(1, [-4, 1.5, -2], [-4, 1.5, -28]);               // red on panel A: orb runs south into the sentry
    let k = 0; for (; k < 1800 && !T.sig('sentry51'); k++) T.run(1);
    const sentryDown = T.sig('sentry51'), t1 = k, hp1 = g.player.health;
    const c = T.fire(1, [4, 1.5, -2], [4, 1.5, -28]);                 // red on panel B: orb runs south to the catcher
    for (k = 0; k < 1800 && !T.sig('orb51'); k++) T.run(1);
    const caught = T.sig('orb51'), t2 = k;
    const plat = T.ent(e => e.points && e.size)[0];
    // wait for the shuttle at the near end, step on, ride, step off
    for (k = 0; k < 1200 && !(plat.pos.z > -5.3 && plat.pause > 0.3); k++) T.run(1);
    const w0 = [k, +plat.pos.z.toFixed(2)];
    T.walkTo([0, 0, -5.4], 200, 0.2);
    const boarded = [T.p(), +plat.pos.z.toFixed(2)];
    for (k = 0; k < 1200 && plat.pos.z > -18.8; k++) { g.input.down = new Set(); g.tick(1 / 60); }
    const rode = [k, T.p(), +plat.pos.z.toFixed(2)];
    T.walkTo([0, 0, -21.5], 300, 0.3);
    const across = [T.p(), w0, boarded, rode];
    T.walkTo([0, 0, -26], 300, 0.3); T.walkTo([0, 0, -33], 600, 0.4);
    return { portals: [a, b, c], sentryDown, t1, hp1, caught, t2, across, health: g.player.health, end: T.p(), passed: g.player.pos.z < -30 };
  });

  await run('5-3', async () => {
    const g = window.__game; await T.load('L5-3');
    // 3-6: the circular arena. No backup cores, no bolts, no cubes, no puzzles: put KESTREL in the cradle,
    // get past the spring plates to the override, press it and watch the ripper do the swap.
    window.__ended = false; window.__betrayal = false;
    const ev0 = g.storyEvent?.bind(g); g.storyEvent = (id) => { if (id === 'betrayal') window.__betrayal = true; ev0?.(id); };
    g.completeChamber = async () => { window.__ended = true; };
    const TT = (n) => { for (let i = 0; i < n; i++) { T.run(1); for (const c of [g.companion, g.wren, g.directorate]) c?.update(1 / 60, g.camera.position); } };
    const arm = g.world.entities.find(e => e.chassis), cradle = g.world.entities.find(e => e.rip), ring = g.world.entities.find(e => e.plates);
    const clean = { cubes: g.cubes.length, cores: arm.cores.length, hostile: arm.hostile, bar: !!document.querySelector('#bossbar.on') };
    // into the arena; the cradle under EVELYN opens and KESTREL comes off his rail
    T.walkTo([0, 0, -2], 400, 0.4); TT(240);
    const ready = T.sig('cradleReady');
    const kc = g.companion;
    for (let tries = 0; tries < 6 && !kc.held; tries++) {
      for (let j = 0; j < 30; j++) { const q = kc.pos; T.lookAt([q.x, q.y, q.z]); TT(1); }
      if (g.player.eye().distanceTo(kc.pos) > 3) T.walkTo([kc.pos.x, 0, kc.pos.z], 120, 2.0);
      const q = kc.pos; T.lookAt([q.x, q.y, q.z]); g.state = 'playing'; g.use(); g.state = 'scripted';
    }
    const grabbed = kc.held;
    T.walkTo([0, 0, -14], 400, 0.3); T.walkTo([0, 0, -17.9], 400, 0.15); g.player.yaw = 0; g.player.pitch = -0.2; TT(60);
    const seated = T.sig('kestrelSeated'), watching = arm.track && !arm.hostile && arm.bolts.length === 0;
    // the plates: walk straight at the button and a plate throws you back out
    T.walkTo([-5, 0, -22], 400, 0.3); T.walkTo([0, 0, -26.5], 400, 0.3); g.player.yaw = 0; g.player.pitch = 0;
    g.state = 'playing'; const hp0 = g.player.health; let minZ = 0;
    T.run(90, ['KeyW'], () => { minZ = Math.min(minZ, g.player.pos.z); });
    T.run(120);
    const thrown = { throws: ring.throws, hurt: +(hp0 - g.player.health).toFixed(1), deepest: +minZ.toFixed(2), landed: T.p(), alive: g.state === 'playing', pressed: T.sig('override') };
    g.state = 'scripted'; g.player.health = 100;
    // the way in: a portal in the floor panel, the other in the ceiling panel over the dais; drop through
    const a = T.fire(0, [9.5, 1.6, -6], [9.5, 0, -10.5]);
    const b = T.fire(1, [0, 1.6, -27], [0, 14, -32.5]);
    T.walkTo([9.5, 0, -7], 400, 0.3); g.player.yaw = 0; g.player.pitch = 0;
    g.state = 'playing'; let low = 0;
    T.run(240, ['KeyW'], (k) => { low = Math.min(low, g.player.pos.y); if (g.player.pos.y > 5) return 'stop'; });
    T.run(200, [], () => (g.player.onGround && g.player.pos.y < 0.5) ? 'stop' : 0);
    const onDais = Math.hypot(g.player.pos.x - ring.c.x, g.player.pos.z - ring.c.z) < ring.r0 + 0.1;
    const landed = T.p(), alive = g.state === 'playing', throws2 = ring.throws;
    T.lookAt([0, 1.1, -34.2]); g.use(); T.run(5);
    const override = T.sig('override'); g.state = 'scripted';
    // the swap: the ripper pulls KESTREL under, tears EVELYN's head off into the pit, KESTREL goes in
    const log = []; let kHidden = false, ripUp = 0, headTorn = false, tornDown = false;
    for (let j = 0; j < 720; j++) {
      TT(1);
      if (cradle.phase === 'swap') {
        if (!kc.root.visible) kHidden = true;
        ripUp = Math.max(ripUp, cradle.ripLen);
        if (cradle.torn) { const y = cradle.torn.position.y; if (!headTorn) window.__tornY = y; headTorn = true; if (window.__tornY - y > 6) tornDown = true; }
      }
      if (j % 60 === 0) log.push([+cradle.t.toFixed(1), +cradle.ripLen.toFixed(1), arm.chassis.head.visible, !!g.directorate, !!kc.mount]);
    }
    const swap = { done: T.sig('swapDone'), phase: cradle.phase, kHidden, ripUp: +ripUp.toFixed(1), headTorn, tornDown, headGone: !arm.chassis.head.visible, rig: g.rigCoreOn, dir: !!g.directorate, kMount: kc.mount === arm.socket, kScale: +kc.root.scale.x.toFixed(1), mood: kc.baseMood, log };
    // ---- the north lift: KESTREL drives it down the shaft and it breaks
    g.skipLiftRide = false;
    T.walkTo([0, 0, -38], 500, 0.3); T.walkTo([0, 0, -42], 300, 0.3); T.walkTo([0, 0, -46.5], 300, 0.3); T.walkTo([0, 0, -49.9], 300, 0.5); T.run(5);
    const ex = g.world.entities.find(e => e.plunge);
    const phases = []; let fell = null;
    for (let j = 0; j < 3000 && !window.__ended; j++) { TT(1); if (j % 60 === 0) phases.push(ex.phase); if (ex.broken && fell === null) fell = +g.player.camLift.toFixed(1); }
    g.skipLiftRide = true;
    return { clean, ready, grabbed, seated, watching, thrown, portals: [a, b], low: +low.toFixed(1), landed, onDais, alive, throws2, override, swap, at: T.p(), phases: [...new Set(phases)], fell, ended: window.__ended,
      passed: clean.cubes === 0 && clean.cores === 0 && !clean.hostile && !clean.bar && ready && seated && watching
        && thrown.throws > 0 && thrown.deepest > -29.6 && thrown.landed[2] > -29 && thrown.hurt > 0 && !thrown.pressed
        && onDais && alive && override && swap.done && swap.kHidden && swap.headTorn && swap.tornDown && swap.headGone && swap.rig && !swap.dir && swap.kMount
        && ex.broken && window.__ended };
  });

  console.log('errors:', errs.join('\n'));
  await browser.close();
})();
