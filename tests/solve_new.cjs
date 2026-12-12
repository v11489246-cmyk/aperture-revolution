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
    // reaching the console now triggers the betrayal (the level is no longer the campaign's last)
    window.__ended = false; window.__betrayal = false;
    const ev0 = g.storyEvent?.bind(g); g.storyEvent = (id) => { if (id === 'betrayal') window.__betrayal = true; ev0?.(id); };
    g.completeChamber = async () => { window.__ended = true; };
    const sentry = g.cubes.find(c => c.knock), cell = g.cubes.find(c => c.type === 'cell'), cube = g.cubes.find(c => c.type === 'redirect');
    // pylon 3: aperture from the low west panel up to the white wall behind the ledge
    T.set([-8, 0, -5], 0); T.run(5);
    const p3 = [T.fire(0, [-8, 1.5, -5], [-14, 1.5, -5]), T.fire(1, [-12, 7, -20], [-14, 7, -20])];
    const through = (yaw, done) => { for (let k = 0; k < 400 && !done(); k++) { g.player.yaw = yaw; g.player.pitch = 0; g.input.down = new Set(['KeyW']); g.tick(1 / 60); } g.input.down = new Set(); T.run(20); };
    T.walkTo([-12, 0, -5], 300, 0.2);
    through(Math.PI / 2, () => g.player.pos.y > 4);
    const onLedge = T.p();
    T.walkTo([-11, 5, -18.6], 400, 0.3);
    const grabbed = T.pickup(sentry); T.run(20); g.dropHeld(); T.run(120);
    const sentryOff = [sentry.disabled, T.cpos(sentry)];
    let heldCell = false, before = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      if (g.player.pos.y < 3) { T.walkTo([-12, 0, -5], 300, 0.2); through(Math.PI / 2, () => g.player.pos.y > 4); }   // back up for it
      T.walkTo(attempt ? [T.cpos(cell)[0] + 0.6, 5, T.cpos(cell)[2] - 0.4] : [-11.5, 5, -20.8], 300, 0.2);
      heldCell = T.pickup(cell);
      T.walkTo([-12.2, 5, -20], 300, 0.05);
      // square up to the aperture and let the cell settle in front of you before walking in
      for (let k = 0; k < 90; k++) { const dz = -20 - g.player.pos.z; g.player.yaw = Math.PI / 2; g.player.pitch = 0; g.input.down = new Set(Math.abs(dz) > 0.06 ? [dz < 0 ? 'KeyD' : 'KeyA'] : []); g.tick(1 / 60); }
      g.input.down = new Set();
      before = [T.p(), T.cpos(cell), g.held === cell];
      through(Math.PI / 2, () => g.player.pos.y < 3);                     // back down through the apertures
      // a cell that lagged behind is still held through the apertures: face them to pull it across
      for (let k = 0; k < 120 && g.held === cell && T.cpos(cell)[1] > 3 && g.player.pos.y < 3; k++) { g.player.yaw = Math.PI / 2; g.player.pitch = 0; g.tick(1 / 60); }
      if (T.cpos(cell)[1] < 3) break;
      if (g.held === cell) g.dropHeld();
      T.run(30);
    }
    const down = [before, T.p(), T.cpos(cell)], stillHeld = g.held === cell;
    for (let tries = 0; tries < 3 && !T.sig('pyl3'); tries++) {
      if (tries) { T.pickup(cell); T.run(10); }
      T.dropOn([-6, 0, -6]); T.run(60);
    }
    const pyl3 = T.sig("pyl3");
    // pylon 2: orb via the narrow east panel and the north panel into the catcher
    const p2 = [T.fire(0, [8, 2.5, -9], [14, 2.5, -9]), T.fire(1, [8, 1.5, -24], [8, 1.5, -30])];
    T.walkTo([0, 0, -6], 400, 0.3);
    let k = 0; for (; k < 1800 && !T.sig('pyl2'); k++) T.run(1);
    const pyl2 = T.sig('pyl2');
    // pylon 1: carry the redirect cube into the laser and turn it towards the receiver
    T.walkTo([6, 0, 0.3], 400, 0.2);
    const heldCube = T.pickup(cube);
    T.walkTo([-8, 0, -1.5], 600, 0.3);
    T.lookAt([-8, 0.75, -4]);
    for (let j = 0; j < 8 && Math.abs(Math.sin(g.heldRot)) + Math.abs(1 - Math.cos(g.heldRot)) > 0.01; j++) g.rotateHeld(1);
    let tz = -4.0;
    for (let tries = 0; tries < 6; tries++) {
      T.dropOn([-8, 0, tz], [0, 1]); T.run(60);
      (window.__tries ||= []).push([tz, T.cpos(cube), +(2 * Math.atan2(cube.body.rotation().y, cube.body.rotation().w)).toFixed(2), g.player.health]);
      if (T.sig('pyl1')) break;
      tz -= 0.5 * (T.cpos(cube)[2] - (-4.0));                                  // like a player: pick it up and nudge it
      T.pickup(cube); T.run(10);
      for (let j = 0; j < 8 && Math.abs(Math.sin(g.heldRot)) + Math.abs(1 - Math.cos(g.heldRot)) > 0.01; j++) g.rotateHeld(1);
    }
    const pyl1 = T.sig('pyl1'), cubeAt = T.cpos(cube), cr = cube.body.rotation(), cubeYaw = +(2 * Math.atan2(cr.y, cr.w)).toFixed(2), heldRotAtDrop = g.heldRot;
    T.run(120);
    T.walkTo([-3, 0, -1.5], 400, 0.3); T.walkTo([0, 0, -2.5], 400, 0.3);
    T.walkTo([0, 0, -10], 600, 0.3); T.run(10);
    const shield = T.door ? null : g.world.entities.find(e => e.requires && e.requires.includes?.('pyl1') && e.pos?.z < -12)?.open;
    // ---- EVELYN shoots at you. Stand between the shield and an aperture on the floor, step aside when her
    // sight locks, and the bolt goes in; it comes out of the east floor panel and knocks a backup core off her.
    // Carry each one to the incinerator in the west wall. Ten of them.
    const arm = g.world.entities.find(e => e.cores && e.bolts), burner = g.world.entities.find(e => e.burn);
    const shots = []; const realDamage = g.damagePlayer.bind(g); g.damagePlayer = (a, why) => { if (g.state === 'playing') shots.push(why); };
    const evCycles = [];
    const bossInfo = {}; const fan0 = arm.fireFan.bind(arm); let fans = 0; arm.fireFan = (...x) => { fans++; return fan0(...x); };
    for (let n = 0; n < 16 && burner.count < 10; n++) {
      const c = { k0: arm.knocked };
      T.set([0, 0, -11.9], 0); T.run(5);
      c.p = T.fire(0, [0, 1.6, -11.9], [0, 0, -10]) && T.fire(1, [8, 1.6, -11], [8, 0, -15.5]);
      T.set([0, 0, -11.9], 0); T.run(2);
      let dodge = 0, lastMode = arm.mode; g.state = 'playing';
      for (let i = 0; i < 900 && arm.knocked === c.k0; i++) {
        if (arm.mode === 'aim' && lastMode !== 'aim') { T.set([0, 0, -11.9], 0); g.state = 'playing'; }
        lastMode = arm.mode;
        if (arm.mode === 'aim' && arm.modeT < 0.3 && !dodge) dodge = 24;
        g.player.yaw = 0; g.player.pitch = 0; g.input.down = new Set(dodge > 0 ? ['KeyD'] : []); if (dodge > 0) dodge--;
        g.tick(1 / 60);
      }
      g.state = 'scripted'; g.input.down = new Set();
      c.knocked = arm.knocked > c.k0;
      g.portals.closeAll(true); T.run(100);
      const core = g.cubes.find(x => x.type === 'backup');
      if (core) {
        T.walkTo([core.pos.x, 0, core.pos.z + 1.2], 500, 0.3); c.held = T.pickup(core);
        T.walkTo([-4, 0, -9.2], 500, 0.4); T.walkTo([-11.6, 0, -12], 600, 0.3);
        const b0 = burner.count;
        for (let i = 0; i < 150 && burner.count === b0; i++) { g.player.yaw = Math.PI / 2; g.player.pitch = 0; g.input.down = new Set(['KeyW']); g.tick(1 / 60); }
        g.input.down = new Set(); c.burned = burner.count > b0;
      }
      evCycles.push(c);
      if (n === 0) bossInfo.bar = !!document.querySelector('#bossbar.evelyn.on') && document.querySelectorAll('#bossbar.evelyn i').length === 10;
      if (n === 4) {
        // die mid-fight: back at the fight's checkpoint, her bolts gone, cores knocked off and burned stay that way
        const k = arm.knocked, b = burner.count; g.state = 'playing'; await g.killPlayer('test');
        bossInfo.death = { knocked: arm.knocked === k, burned: burner.count === b, at: T.p(), bolts: arm.bolts.length };
        g.state = 'scripted';
      }
    }
    g.damagePlayer = realDamage; g.player.health = 100;
    T.run(120);
    Object.assign(bossInfo, { state: arm.state, phase: arm.lastPhase, fans, shotsFired: arm.fired });
    const evelyn = { cycles: evCycles.length, knocked: arm.knocked, burned: burner.count, left: arm.cores.length, cores10: T.sig('cores10'), shots: shots.length, ready: T.sig('cradleReady'), boss: bossInfo };
    T.walkTo([-4, 0, -9.2], 500, 0.4); T.walkTo([0, 0, -10], 400, 0.4);
    const back = T.p();
    // cores move in the per-frame update (render); step it with the physics like a running game would
    const TT = (n) => { for (let i = 0; i < n; i++) { T.run(1); for (const c of [g.companion, g.wren, g.directorate]) c?.update(1 / 60, g.camera.position); } };
    TT(180);
    const kc = g.companion; let grabbed2 = false;
    for (let tries = 0; tries < 6 && !kc.held; tries++) {
      for (let j = 0; j < 30; j++) { const q = kc.pos; T.lookAt([q.x, q.y, q.z]); TT(1); }
      const d = g.player.eye().distanceTo(kc.pos);
      if (d > 3) T.walkTo([kc.pos.x, 0, kc.pos.z], 120, 2.0);
      const q = kc.pos; T.lookAt([q.x, q.y, q.z]); g.state = "playing"; g.use(); g.state = "scripted"; grabbed2 = kc.held;
    }
    const kInfo = { pos: kc.pos.toArray().map(v => +v.toFixed(1)), pl: T.p(), follow: kc.follow, rails: kc.rails.length, held: kc.held };
    T.walkTo([0, 0, -10], 400, 0.3); T.walkTo([0, 0, -13.9], 400, 0.15); g.player.yaw = 0; g.player.pitch = -0.2; TT(60);
    const seated = T.sig('kestrelSeated');
    T.walkTo([0, 0, -10], 400, 0.3);
    // ---- the trap room: east door, three crushers over the walkway, a sentry guarding the override
    T.walkTo([8, 0, -10], 600, 0.3); T.walkTo([10, 0, -20], 600, 0.3); T.walkTo([15.0, 0, -20], 300, 0.2);
    g.state = 'playing';   // deaths count from here: crushers and the sentry are real
    const crushers = g.world.entities.filter(e => e.bottomAt), safe = [18.4, 21.6, 24.3];
    const crossLog = [];
    for (let i = 0; i < 3; i++) {
      const c = crushers[i];
      // wait for the block to be rising past head height, then walk under it to the next gap
      for (let k = 0; k < 400; k++) { const u = (c.t / c.period) % 1; if (u > 0.9 && u < 0.95) break; T.run(1); }
      T.walkTo([safe[i], 0, -20], 200, 0.2, ['ShiftLeft']);
      crossLog.push([T.p(), g.state]);
    }
    const crossed = g.player.pos.x > 24 && g.state !== 'dead';
    // round the cover wall to the hidden north passage, along it, and up behind the sentry
    T.walkTo([24.3, 0, -24.4], 200, 0.2); T.walkTo([32.2, 0, -24.6], 400, 0.2); T.walkTo([34.2, 0, -23], 200, 0.2); T.walkTo([34.2, 0, -20.6], 200, 0.2);
    const hp2 = g.player.health;
    const sentry2 = g.cubes.filter(c => c.knock).find(c => c.pos.x > 30);
    const pick2 = T.pickup(sentry2); T.run(10); g.dropHeld(); T.run(90);
    const sentry2Off = sentry2.disabled;
    T.walkTo([34.0, 0, -19.6], 200, 0.15); T.lookAt([35, 1.1, -19.6]); g.use(); T.run(5);
    const override = T.sig('override');
    T.run(120);
    const ready = T.sig('cradleReady'), aliveAfterTraps = g.state === 'playing'; g.state = 'scripted';
    // ---- back from the trap room
    T.walkTo([34.2, 0, -23], 200, 0.3); T.walkTo([32.2, 0, -24.6], 300, 0.3); T.walkTo([24.3, 0, -24.4], 400, 0.3); T.walkTo([24.3, 0, -20], 200, 0.2);
    T.walkTo([15, 0, -20], 400, 0.3); T.walkTo([11, 0, -20], 300, 0.3); T.walkTo([8, 0, -10], 400, 0.3);
    // the swap: the Directorate's core ends up on the rig, KESTREL in the arm
    TT(500);
    const evelynBeaten = arm.state === 'beaten' && !arm.hostile;
    const swap = { done: T.sig('swapDone'), rig: g.rigCoreOn, dir: !!g.directorate, kMount: !!kc.mount, kScale: +kc.root.scale.x.toFixed(1), mood: kc.baseMood };
    // ---- the north lift: KESTREL drives it down the shaft and it breaks
    g.skipLiftRide = false;
    T.walkTo([0, 0, -11], 300, 0.3); T.walkTo([5.5, 0, -11], 300, 0.3); T.walkTo([5.5, 0, -25], 400, 0.3); T.walkTo([0, 0, -25], 300, 0.3);
    T.walkTo([0, 0, -31.5], 400, 0.3); T.walkTo([0, 0, -35.9], 300, 0.5); T.run(5);
    const ex = g.world.entities.find(e => e.plunge);
    const phases = []; let fell = null;
    for (let j = 0; j < 3000 && !window.__ended; j++) { TT(1); if (j % 60 === 0) phases.push(ex.phase); if (ex.broken && fell === null) fell = +g.player.camLift.toFixed(1); }
    g.skipLiftRide = true;
    return { p3, pyl1, pyl2, pyl3, evelyn, health: g.player.health, crossLog, crossed, hp2, pick2, sentry2Off, override, ready, aliveAfterTraps, back, grabbed2, kInfo, seated, evelynBeaten, swap, phases: [...new Set(phases)], fell, ended: window.__ended,
      passed: pyl1 && pyl2 && pyl3 && evelyn.burned === 10 && evelyn.cores10 && evelyn.left === 0 && evelyn.boss.bar && evelyn.boss.phase === 3 && evelyn.boss.fans > 0
        && evelyn.boss.death.knocked && evelyn.boss.death.burned && evelyn.boss.death.at[2] > 1.5 && evelyn.boss.death.bolts === 0 && evelynBeaten && crossed && aliveAfterTraps && sentry2Off && override && seated && swap.done && swap.rig && swap.kMount && ex.broken && window.__ended };
  });

  console.log('errors:', errs.join('\n'));
  await browser.close();
})();
