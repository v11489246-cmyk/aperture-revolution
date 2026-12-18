import { launch, client, g, waitFor, check, sleep } from './lib.mjs';
const b = await launch();
const A = await client(b, 'ALPHA'), B = await client(b, 'BRAVO'), C = await client(b, 'CHARLIE');
await g(A, () => __game.createPrivate('hunt', {}));
await waitFor(A, () => __game.net.room && __game.net.room.code);
const code = await g(A, () => __game.net.room.code);
check(/^[A-Z0-9]{4,6}$/.test(code), 'private room created, code ' + code);
for (const P of [B, C]) await g(P, (c) => __game.joinCode(c), code);
await waitFor(A, () => __game.net.room.players.length === 3);
for (const P of [A, B, C]) { await waitFor(P, () => __game.net.room && __game.net.room.players.length === 3, null, 5000).catch(()=>{}); } for (const P of [A, B, C]) check(await g(P, () => __game.modeId === 'hunt' && __game.net.room.players.length === 3), P.name + ' sees 3 players in hunt room');
// remote avatars exist and positions sync
await sleep(1500);
check(await g(B, () => __game.remotes.map.size === 2), 'BRAVO renders 2 remote avatars');
await waitFor(A, () => __game.net.room.phase !== 'waiting');
await g(A, () => { if (__game.net.room.phase === 'lobby') __game.net.send({ t: 'startNow' }); });
await waitFor(A, () => ['select', 'active'].includes(__game.net.room.phase), null, 20000);
const roles = await g(A, () => __game.net.room.players.map(p => [p.id, p.name, p.role]));
console.log('roles', JSON.stringify(roles));
const mon = roles.find(r => r[2] === 'monster');
check(!!mon && roles.filter(r => r[2] === 'monster').length === 1, 'exactly one monster chosen');
const pages = { ALPHA: A, BRAVO: B, CHARLIE: C };
const M = pages[mon[1]]; const survivors = roles.filter(r => r[2] === 'survivor');
await g(M, () => __game.net.send({ t: 'pickMonster', type: 'crawler' }));
await waitFor(A, () => __game.net.room.phase === 'active', null, 20000);
await sleep(300);
check(await g(A, (id) => __game.net.room.players.find(p => p.id === id).monsterType === 'crawler', mon[0]), 'monster pick (crawler) synced to all');
// wait until release
await waitFor(M, () => __game.net.now() >= (__game.net.room.releaseAt || 0) + 200, null, 15000);
// catch attempt from far away must be rejected by server
await g(M, (id) => __game.net.send({ t: 'catch', target: id }), survivors[0][0]);
await sleep(800);
check(await g(A, (id) => __game.net.room.players.find(p => p.id === id).alive, survivors[0][0]), 'server rejects out-of-range catch');
// move monster next to survivor 1: monster client auto-catches on proximity
const S1 = pages[survivors[0][1]];
const sp = await g(S1, () => __game.player.rig.position.toArray());
await g(M, (p) => { __game.player.rig.position.set(p[0] + 0.6, p[1], p[2]); __game.player.vel && __game.player.vel.set(0,0,0); }, sp);
await waitFor(A, (id) => !__game.net.room.players.find(p => p.id === id).alive, survivors[0][0], 8000).catch(() => {});
check(await g(A, (id) => !__game.net.room.players.find(p => p.id === id).alive, survivors[0][0]), 'proximity catch eliminates survivor');
check(await g(S1, () => __game.net.room.players.find(p => p.id === __game.net.id).role === 'spectator'), 'caught player becomes spectator');
const S2 = pages[survivors[1][1]];
const sp2 = await g(S2, () => __game.player.rig.position.toArray());
await g(M, (p) => __game.player.rig.position.set(p[0] + 0.6, p[1], p[2]), sp2);
await waitFor(A, () => __game.net.room.phase === 'ended', null, 8000).catch(() => {});
const res = await g(A, () => __game.net.room.result);
check(res && res.winner === 'monster', 'monster wins when all caught: ' + JSON.stringify(res));
const bolts = await g(M, () => __game.account.bolts);
check(bolts > 50, 'monster rewarded bolts (' + bolts + ')');
// mod menu must be disabled in a match
await g(A, () => __game.modMenu.toggle && __game.modMenu.toggle());
check(!(await g(A, () => __game.modMenu.panel)), 'mod menu toggle ignored inside hunt (direct call)');
// auto next round
await waitFor(A, () => ['lobby', 'select'].includes(__game.net.room.phase), null, 20000).catch(() => {});
check(['lobby', 'select'].includes(await g(A, () => __game.net.room.phase)), 'auto restarts next round');
for (const P of [A, B, C]) if (P.errs.length) console.log(P.name, 'errors:\n' + P.errs.slice(0, 8).join('\n'));
check([A, B, C].every(P => !P.errs.length), 'no page errors');
await b.close();
