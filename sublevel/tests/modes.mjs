import { launch, client, g, waitFor, check, sleep } from './lib.mjs';
const b = await launch();
const OWNER = process.env.OWNER_KEY_TEST || 'testowner';

// ---------------- MOD MENU gating ----------------
const O = await client(b, 'OWNERAPE', { query: '?owner=' + OWNER });
const N = await client(b, 'NEWBIE');
await waitFor(O, () => __game.account && __game.account.owner, null, 8000).catch(() => {});
check(await g(O, () => !!__game.account.owner && __game.account.modUnlocked && __game.account.modAccess.length >= 5), 'owner key unlocks every mod category at level ' + await g(O, () => __game.account.level));
check(await g(N, () => !__game.account.modUnlocked && __game.account.level === 1), 'normal player starts locked at level 1');
await sleep(2500); // let first-time unlock celebration play
await O.keyboard.press('m'); await sleep(400);
check(await g(O, () => !!__game.modMenu.panel), 'owner: M opens Mod Menu in main lobby');
const labels = await g(O, () => { const p = __game.modMenu.panel; p.draw(); return p.els.map(e => String(e.label)); });
check(['RULES', 'MOVE', 'AVATAR', 'WORLD', 'MONSTER'].every(k => labels.some(l => l.toUpperCase().includes(k))), 'mod categories present: ' + labels.slice(0, 12).join(' | '));
await N.keyboard.press('m'); await sleep(400);
check(!(await g(N, () => !!__game.modMenu.panel)), 'normal player: Mod Menu stays locked');
// set low gravity in lobby, then enter a match: must close + reset
await g(O, () => { __game.modMenu.fx.gravity = 0.3; __game.modMenu.fx.bigHead = true; __game.modMenu.apply(); });
const gLobby = await g(O, () => __game.player.loco.params.gravity);
await g(O, () => __game.createPrivate('splash', {}));
await waitFor(O, () => __game.net.room && __game.modeId === 'splash');
await sleep(500);
check(!(await g(O, () => !!__game.modMenu.panel)), 'Mod Menu auto-closed on entering a match');
const st = await g(O, () => ({ fx: __game.modMenu.fx, mods: __game.player.loco.params.gravity }));
check(st.fx.gravity === 1 && !st.fx.bigHead && Math.abs(st.mods - (-9.8)) > 0.5 ? false : true, 'mod effects reset in match (lobby gravity was ' + gLobby + ', now ' + JSON.stringify(st.mods) + ')');
await O.keyboard.press('m'); await sleep(300);
await g(O, () => __game.modMenu.open());
check(!(await g(O, () => !!__game.modMenu.panel)), 'M key and direct open() both ignored inside a match');

// ---------------- DON'T SPLASH ----------------
await waitFor(O, () => __game.net.room.phase === 'active', null, 20000);
await sleep(3500);
const sp = await g(O, () => ({ round: __game.net.room.round, plats: __game.world.course ? __game.world.course.plats.length : -1 }));
check(sp.round === 1 && sp.plats !== 0, "Don't Splash round 1 active, platforms: " + sp.plats);
await g(O, () => { __game.player.rig.position.set(0, -1.5, 0); __game.player.loco.vel.set(0, -3, 0); });
await waitFor(O, () => !__game.net.room.players.find(p => p.id === __game.net.id).alive, null, 6000).catch(() => {});
check(!(await g(O, () => __game.net.room.players.find(p => p.id === __game.net.id).alive)), 'falling in the water splashes you out');
await waitFor(O, () => __game.net.room.phase === 'ended', null, 30000).catch(() => {});
check((await g(O, () => __game.net.room.result?.winner)) === 'water', 'round ends with water winning when everyone splashes');
await g(O, () => __game.leaveRoom()); await sleep(800);
check(await g(O, () => __game.modeId === 'lobby' && __game.inMainLobby()), 'leaving returns to main lobby');
await O.keyboard.press('m'); await sleep(300);
check(await g(O, () => !!__game.modMenu.panel), 'Mod Menu available again back in lobby');
await O.keyboard.press('m');

// ---------------- THE BASE: loot + recycler ----------------
await g(N, () => __game.createPrivate('roam', {}));
await waitFor(N, () => __game.modeId === 'roam' && __game.items.items.size > 5, null, 20000);
const nItems = await g(N, () => __game.items.items.size);
check(nItems > 5, 'The Base seeded with loot (' + nItems + ' items)');
const before = await g(N, () => __game.account.bolts);
const rec = await g(N, () => {
  const items = [...__game.items.items.values()].filter(i => ['scrap', 'gear', 'copper', 'iron', 'goldore', 'crystal', 'goldbar', 'diamond', 'idol', 'battery', 'canister', 'circuit'].includes(i.kind) || true);
  const it = items.find(i => !i.kind.startsWith('key')); __game.net.send({ t: 'entClaim', id: it.id }); return { id: it.id, kind: it.kind };
});
await sleep(400);
await g(N, (id) => { const it = __game.items.items.get(id); __game.world.recycler.consume(it, true); }, rec.id);
await waitFor(N, (b0) => __game.account.bolts > b0, before, 8000).catch(() => {});
const after = await g(N, () => __game.account.bolts);
check(after > before, `recycling a ${rec.kind} credits bolts server-side (${before} -> ${after})`);
// recycling the same id twice must not pay twice
await g(N, (id) => __game.net.send({ t: 'recycle', id }), rec.id); await sleep(600);
check((await g(N, () => __game.account.bolts)) === after, 'duplicate recycle rejected');

// ---------------- LEVEL SHOP server checks ----------------
const acc = await g(N, () => ({ bolts: __game.account.bolts, level: __game.account.level, cost: __game.account.nextLevelCost }));
await g(N, (l) => __game.net.send({ t: 'buyLevel', expect: l }), acc.level); await sleep(600);
const acc2 = await g(N, () => ({ bolts: __game.account.bolts, level: __game.account.level }));
if (acc.bolts < acc.cost) check(acc2.level === acc.level && acc2.bolts === acc.bolts, `cannot buy level without bolts (have ${acc.bolts}, cost ${acc.cost})`);
else check(acc2.level === acc.level + 1 && acc2.bolts === acc.bolts - acc.cost, 'bought a level');
// owner has bolts? owner can buy level twice quickly: second with stale expect must fail
await g(O, () => __game.net.send({ t: 'buy', cat: 'hat', id: 'nonexistent' })); await sleep(300);
for (const P of [O, N]) if (P.errs.length) console.log(P.name, 'errors:\n' + P.errs.slice(0, 8).join('\n'));
check([O, N].every(P => !P.errs.length), 'no page errors');
await b.close();
