import { launch, client, g, waitFor, check, sleep } from './lib.mjs';
const b = await launch(['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream']);
const A = await client(b, 'INFA', { mic: true }), B = await client(b, 'INFB', { mic: true });

// ---------------- LOCOMOTION (simulated VR hands) ----------------
const y0 = await g(A, () => __game.player.rig.position.y);
// grab the floor and push down/back => body goes up/forward
const loco = await g(A, async () => {
  const G = __game, I = G.input, V = G.player.rig.position.constructor;
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const start = G.player.rig.position.clone();
  let hy = 0.6, hz = -0.3;
  I.sim = { head: new V(0, 1.5, 0), hands: [{ pos: new V(-0.25, hy, hz) }, { pos: new V(0.25, hy, hz) }] };
  // reach hands down to the floor (local coords) then sweep them backwards+down fast
  for (let i = 0; i < 20; i++) { hy -= 0.04; I.sim.hands.forEach((h, k) => h.pos.set(k ? 0.25 : -0.25, hy, hz)); await sleep(16); }
  for (let i = 0; i < 12; i++) { hy -= 0.03; hz += 0.06; I.sim.hands.forEach((h, k) => h.pos.set(k ? 0.25 : -0.25, hy, hz)); await sleep(16); }
  for (let i = 0; i < 20; i++) { hy += 0.06; hz -= 0.06; I.sim.hands.forEach((h, k) => h.pos.set(k ? 0.25 : -0.25, hy, hz)); await sleep(16); }
  const peak = G.player.rig.position.clone();
  await sleep(1200);
  I.sim = null;
  return { start: start.toArray(), peak: peak.toArray(), end: G.player.rig.position.toArray(), vel: G.player.loco.vel.toArray() };
});
console.log('loco', JSON.stringify(loco));
check(Math.hypot(loco.end[0] - loco.start[0], loco.end[2] - loco.start[2]) > 0.3 || loco.peak[1] - loco.start[1] > 0.1, 'arm push moves the body (sim hands)');

// ---------------- INFECTION ----------------
await g(A, () => __game.createPrivate('infection', { startInfected: 1, roundTime: 120 }));
await waitFor(A, () => __game.net.room?.code);
await g(B, (c) => __game.joinCode(c), await g(A, () => __game.net.room.code));
await waitFor(A, () => __game.net.room.players.length === 2 && __game.net.room.phase === 'lobby', null, 15000);
check(true, 'infection room with 2 networked players');

// ---------------- VOICE (WebRTC with fake mic) ----------------
for (const P of [A, B]) await g(P, () => __game.voice.enableMic());
await waitFor(A, () => __game.voice.stats().some(s => s.state === 'connected' && s.hasAudio), null, 20000).catch(() => {});
await sleep(2500);
const vs = { A: await g(A, () => __game.voice.stats()), B: await g(B, () => __game.voice.stats()) };
console.log('voice', JSON.stringify(vs));
check(vs.A.some(s => s.state === 'connected' && s.hasAudio) && vs.B.some(s => s.state === 'connected' && s.hasAudio), 'WebRTC voice peers connected with remote audio tracks');
check(vs.A.some(s => s.level > 0.001) || vs.B.some(s => s.level > 0.001), 'remote voice audio level measured > 0');

await g(A, () => __game.net.send({ t: 'startNow' }));
await waitFor(A, () => __game.net.room.phase === 'active', null, 30000);
const roles = await g(A, () => __game.net.room.players.map(p => [p.id, p.name, p.role]));
const monName = roles.find(r => r[2] === 'monster')[1];
const M = monName === 'INFA' ? A : B, S = M === A ? B : A;
const sid = roles.find(r => r[2] === 'survivor')[0];
// reconnection: survivor drops the socket and must resume its seat
await g(S, () => __game.net.ws.close());
await waitFor(S, () => !__game.net.connected, null, 5000).catch(() => {});
await waitFor(S, () => __game.net.connected && __game.net.room && __game.net.room.players.length === 2, null, 15000).catch(() => {});
const rs = await g(S, () => ({ c: __game.net.connected, id: __game.net.id, ps: __game.net.room?.players.map(p => [p.id, p.role]) }));
check(rs.c && rs.id === sid && rs.ps.some(p => p[0] === sid && p[1] === 'survivor'), 'reconnect resumes same player seat/role mid-round ' + JSON.stringify(rs) + ' sid ' + sid);
await waitFor(M, () => __game.net.now() >= (__game.net.room.releaseAt || 0) + 300, null, 20000);
const sp = await g(S, () => __game.player.rig.position.toArray());
await g(M, (p) => __game.player.rig.position.set(p[0] + 0.5, p[1], p[2]), sp);
await waitFor(A, (id) => __game.net.room.players.find(p => p.id === id).role === 'monster', sid, 8000).catch(() => {});
const inf = await g(A, (id) => __game.net.room.players.find(p => p.id === id), sid);
check(inf.role === 'monster' && !!inf.monsterType, 'caught survivor became infected ' + inf.monsterType);
await waitFor(A, () => __game.net.room.phase === 'ended', null, 6000).catch(() => {});
check((await g(A, () => __game.net.room.result?.winner)) === 'monster', 'infected win when no survivors remain');
for (const P of [A, B]) if (P.errs.length) console.log(P.name, 'errors:\n' + P.errs.slice(0, 8).join('\n'));
check([A, B].every(P => !P.errs.length), 'no page errors');
await b.close();
