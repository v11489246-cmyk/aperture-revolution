// Displacement-device firing, recoil and orange-portal checks (spec section 16, tests 1-7), plus the
// chapter 1 blue-only device and the orange upgrade at the start of chapter 2.
// Run with the preview server up: node tests/weapon.cjs
const { open } = require('./helpers.cjs');
(async () => {
  const { browser, ev, errs } = await open();
  const results = await ev(async () => {
    const g = window.__game, out = {};
    await T.load('L2-1');                       // the launch chamber: pale walls all round
    g.gunMode = 'dual';                          // as after the chapter 2 upgrade
    g.player.hasGun = true; g.state = 'playing';
    const step = (n, move = {}) => { let p; for (let i = 0; i < n; i++) p = g.weapon.update(1 / 60, { speed: 0, bob: 0, sway: { x: 0, y: 0 }, ...move }); return p; };
    const hex = (c) => '#' + c.getHexString();
    const rest = step(120);
    // find a portalable wall by sweeping the view
    const tryAim = (i) => { for (let a = 0; a < 64; a++) { g.player.yaw = a * Math.PI / 32; g.player.pitch = 0; g.fireCooldown = 0; const before = g.shots || 0; const ok = g.portals.fire(i, g.player.eye(), g.player.forward(), g.player.forward()); if (ok) { g.portals.close(i, { silent: true }); return a * Math.PI / 32; } } return null; };
    const yawOk = tryAim(0);
    out.foundWall = yawOk !== null;

    // 1. firing blue
    g.player.yaw = yawOk; g.player.pitch = 0; g.fireCooldown = 0;
    const aimBefore = [g.player.yaw, g.player.pitch];
    g.fire(0);
    const p1 = step(4);
    out.blue = { placed: g.portals.portals[0].placed, color: hex(g.weapon.color), kick: p1.z > rest.z + 0.03, flash: p1.flash > 0 };
    // peak + hold, then spring return to exact rest
    const zs = []; for (let i = 0; i < 90; i++) zs.push(step(1).z);
    out.recoilPeakThenReturn = Math.max(...zs) > rest.z + 0.06 && Math.abs(zs[zs.length - 1] - rest.z) < 1e-4;

    // 2. firing orange
    const yawR = tryAim(1); g.fireCooldown = 0; g.player.yaw = yawR + 0.1; g.player.pitch = 0; g.fire(1); if (!g.portals.portals[1].placed) { g.fireCooldown = 0; g.player.yaw = yawR; g.fire(1); } step(2);
    out.red = { placed: g.portals.portals[1].placed, weaponColor: hex(g.weapon.color) };

    // 3. rapid fire: 20 shots as fast as the cooldown allows; the offset stays bounded and returns to rest
    let maxZ = -1;
    for (let s = 0; s < 20; s++) { g.fireCooldown = 0; g.fire(s % 2); for (let i = 0; i < 17; i++) { g.tick(1 / 60); maxZ = Math.max(maxZ, step(1).z); } }
    const after = step(180);
    out.rapid = { bounded: maxZ <= rest.z + 0.0751, settles: after.z === rest.z && g.weapon.recoil.value === 0 && g.weapon.recoil.phase === 'rest' && g.weapon.barrel.x === 0 };

    // 4. firing while moving and jumping: recoil adds to bob/landing and still settles
    g.player.yaw = yawOk; g.fireCooldown = 0;
    g.input.down = new Set(['KeyW', 'Space']); g.tick(1 / 60); g.input.down = new Set(['KeyW']);
    g.fire(0); let movingOk = true;
    for (let i = 0; i < 60; i++) { g.tick(1 / 60); const p = step(1, { speed: 1, bob: g.player.bob }); if (!isFinite(p.y) || !isFinite(p.z)) movingOk = false; }
    g.input.down = new Set(); for (let i = 0; i < 120; i++) g.tick(1 / 60);
    const mv = step(240, { speed: 0, bob: 0 });
    out.moving = movingOk && mv.z === rest.z && g.weapon.recoil.value === 0 && g.weapon.landSpring.x === 0;

    // 5. invalid placement: aim at the floor below a non-portalable spot or the sky; count feedback
    const inv0 = g.invalidShots || 0; let invalidSeen = false;
    for (let a = 0; a < 64 && !invalidSeen; a++) { g.player.yaw = a * Math.PI / 32; for (const pitch of [-1.2, 0, 0.6]) { g.player.pitch = pitch; g.fireCooldown = 0; g.fire(0); if ((g.invalidShots || 0) > inv0) { invalidSeen = true; break; } } }
    out.invalid = { feedback: invalidSeen, shake: g.weapon.fizzle > 0, reticle: document.querySelector('#reticle').classList.contains('invalid') };

    // 6. aiming unaffected: firing never writes to yaw/pitch, camera kick is visual only and decays
    g.player.yaw = 0.7; g.player.pitch = 0.1; g.fireCooldown = 0; g.fire(0); step(3);
    out.aim = { yaw: g.player.yaw === 0.7, pitch: g.player.pitch === 0.1, forwardSame: Math.abs(g.player.forward().y - Math.sin(0.1)) < 1e-6, camKick: g.weapon.camKick > 0 };
    step(240); out.aim.camKickReturns = g.weapon.camKick === 0;

    // 7. the second aperture is red (changed from orange at the owner's request): its colour, the device glow when it fires and the reticle's right half
    const isRed = (h) => { const c = new (g.weapon.color.constructor)(h); const hsl = {}; c.getHSL(hsl, 'srgb'); return hsl.s > 0.4 && hsl.l > 0.25 && (hsl.h < 0.03 || hsl.h > 0.97); };
    out.redPortal = isRed(out.red.weaponColor);
    out.reticleRed = isRed('#' + getComputedStyle(document.querySelector('#reticle .right')).stroke.match(/\d+/g).slice(0, 3).map(v => (+v).toString(16).padStart(2, '0')).join(''));
    // 8. chapter 1: the device only opens blue; the built-in orange aperture stays where it is
    await T.load('1-3'); g.state = 'playing';
    const fixedAt = g.portals.portals[1].pos.clone();
    g.fireCooldown = 0; g.player.yaw = Math.PI / 2; g.fire(1); g.tick(1 / 60);
    out.blueOnly = { mode: g.gunMode, orangeShot: g.portals.fire(1, g.player.eye(), g.player.forward(), g.player.forward()), stays: g.portals.portals[1].placed && g.portals.portals[1].pos.distanceTo(fixedAt) < 1e-6,
      reticle: document.querySelector('#reticle').classList.contains('blueonly') };
    // 9. 2-1: walking into the pedestal in the entry corridor unlocks the orange aperture
    await T.load('2-1'); g.state = 'playing';
    const before = g.gunMode; T.walkTo([0, 0, 1.5], 400, 0.3); T.run(10);
    out.upgrade = { before, after: g.gunMode, reticle: !document.querySelector('#reticle').classList.contains('blueonly') };
    return out;
  });
  console.log(JSON.stringify(results, null, 1));
  const pass = results.foundWall && results.blue.placed && results.blue.kick && results.blue.flash && results.recoilPeakThenReturn
    && results.red.placed && results.red.weaponColor === '#ff2a2a'
    && results.rapid.bounded && results.rapid.settles && results.moving
    && results.invalid.feedback && results.invalid.shake && results.invalid.reticle
    && results.aim.yaw && results.aim.pitch && results.aim.forwardSame && results.aim.camKick && results.aim.camKickReturns
    && results.redPortal && results.reticleRed
    && results.blueOnly.mode === 'blue' && results.blueOnly.orangeShot === false && results.blueOnly.stays && results.blueOnly.reticle
    && results.upgrade.before === 'blue' && results.upgrade.after === 'dual' && results.upgrade.reticle;
  console.log(errs.length ? 'ERRORS ' + errs.join('\n') : 'no page errors');
  console.log(pass && !errs.length ? 'WEAPON PASS' : 'WEAPON FAIL');
  await browser.close();
  process.exit(pass && !errs.length ? 0 : 1);
})();
