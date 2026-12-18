// Shapeshifter can only disguise as players it has caught (server-checked),
// and other players then see the victim's body and name.
import { launch, client, g, waitFor, check, sleep } from './lib.mjs';
const b = await launch();
const A = await client(b, 'ALPHA'), B = await client(b, 'BRAVO'), C = await client(b, 'CHARLIE');
await g(A, () => __game.createPrivate('hunt', {}));
await waitFor(A, () => __game.net.room && __game.net.room.code);
const code = await g(A, () => __game.net.room.code);
for (const P of [B, C]) await g(P, (c) => __game.joinCode(c), code);
await waitFor(A, () => __game.net.room.players.length === 3);
await waitFor(A, () => __game.net.room.phase !== 'waiting');
await g(A, () => { if (__game.net.room.phase === 'lobby') __game.net.send({ t: 'startNow' }); });
await waitFor(A, () => ['select', 'active'].includes(__game.net.room.phase), null, 20000);
const roles = await g(A, () => __game.net.room.players.map(p => [p.id, p.name, p.role]));
const pages = { ALPHA: A, BRAVO: B, CHARLIE: C };
const mon = roles.find(r => r[2] === 'monster'); const M = pages[mon[1]];
const [v1, w1] = roles.filter(r => r[2] === 'survivor');
const V = pages[v1[1]], W = pages[w1[1]];
await g(M, () => __game.net.send({ t: 'pickMonster', type: 'shapeshifter' }));
await waitFor(A, () => __game.net.room.phase === 'active', null, 20000);
await waitFor(M, () => __game.net.now() >= (__game.net.room.releaseAt || 0) + 200, null, 20000);
const meOf = (P, id) => g(P, (id) => __game.net.room.players.find(p => p.id === id), id);
// 1. no victims yet: a forged disguise request for a living survivor is refused
await g(M, (id) => __game.net.send({ t: 'ability', name: 'disguise', target: id }), v1[0]);
await sleep(800);
check(!(await meOf(W, mon[0])).disguise, 'server refuses disguise before any catch');
// 2. catch the first survivor
const sp = await g(V, () => __game.player.rig.position.toArray());
await g(M, (p) => __game.player.rig.position.set(p[0] + 0.6, p[1], p[2]), sp);
await waitFor(A, (id) => !__game.net.room.players.find(p => p.id === id).alive, v1[0], 8000).catch(() => {});
await g(M, () => __game.player.rig.position.set(40, 0, 40));
const mstate = await meOf(M, mon[0]);
check(mstate.victims?.length === 1 && mstate.victims[0].id === v1[0], 'caught player recorded as a victim: ' + JSON.stringify(mstate.victims));
// 3. cannot copy the survivor who is still alive
await g(M, (id) => __game.net.send({ t: 'ability', name: 'disguise', target: id }), w1[0]);
await sleep(800);
check(!(await meOf(W, mon[0])).disguise, 'server refuses disguise as someone not caught');
// 4. disguise through the real ability path
await g(M, () => { __game.mode.kit.cooldowns = {}; __game.mode.kit.use('primary'); });
await waitFor(W, (id) => __game.net.room.players.find(p => p.id === id).disguise, mon[0], 8000).catch(() => {});
const seen = await g(W, (id) => { const r = __game.remotes.get(id); return { form: r?.avatar.form, name: r?.avatar.name, dis: __game.net.room.players.find(p => p.id === id).disguiseAs?.name }; }, mon[0]);
check(seen.form === 'ape' && seen.name === v1[1] && seen.dis === v1[1], `other survivor sees the shapeshifter as ${v1[1]}: ` + JSON.stringify(seen));
for (const P of [A, B, C]) check(P.errs.length === 0, P.name + ' no page errors ' + P.errs.join(' | '));
await b.close();
