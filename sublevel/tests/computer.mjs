// Lobby computer: type a name, pick a free colour, and type a room code that
// starts a room another player can join by typing the same code.
import { launch, client, g, waitFor, check, sleep } from './lib.mjs';
const b = await launch();
const A = await client(b, 'ALPHA'), B = await client(b, 'BRAVO');
const press = (P, id) => g(P, (id) => __game.ui.clickLabel(id), id);
// NAME via on-screen keys
await press(A, 'NAME');
await g(A, () => { __game.world.computer.buf = ''; });
for (const k of ['G', 'R', 'U', 'B', 'kSPACE', '7']) await press(A, k.length === 1 ? 'k' + k : k);
await press(A, 'kENTER');
await waitFor(A, () => __game.account?.name === 'GRUB 7', null, 8000).catch(() => {});
check(await g(A, () => __game.account.name === 'GRUB 7' && __game.profileName === 'GRUB 7'), 'name typed on the computer is saved on the server');
// NAME via the real keyboard (desktop): focus by pressing a key, then type
await press(A, 'NAME'); await g(A, () => { __game.world.computer.buf = ''; });
await A.keyboard.type('mossy'); await A.keyboard.press('Enter');
await waitFor(A, () => __game.account?.name === 'MOSSY', null, 8000).catch(() => {});
check(await g(A, () => __game.account.name), 'real keyboard typing works: ' + await g(A, () => __game.account.name));
check(await g(A, () => !__game.world.computer.focused && !__game.typing), 'Enter ends typing, controls return');
// COLOUR
await press(A, 'COLOUR'); await press(A, 'col13');
await waitFor(A, () => __game.account?.color === 0x3070d0, null, 8000).catch(() => {});
check(await g(A, () => __game.account.color === 0x3070d0 && __game.lookFromAccount().furColor === 0x3070d0), 'free colour applied to account and avatar look');
await g(A, () => __game.net.send({ t: 'profile', color: 0x123456 })); await sleep(600);
check(await g(A, () => __game.account.color === 0x3070d0), 'server ignores colours that are not on the palette');
// ROOM CODE: A types a new code -> room created; B types the same code -> same room
await press(A, 'ROOM CODE'); await g(A, () => { __game.world.computer.buf = ''; });
for (const k of 'APE42') await press(A, 'k' + k);
await press(A, 'kENTER');
await waitFor(A, () => __game.net.room?.code === 'APE42', null, 10000).catch(() => {});
check(await g(A, () => __game.net.room?.code === 'APE42' && __game.modeId === 'roam'), 'typing a new code starts a room with that code');
await press(B, 'ROOM CODE'); await g(B, () => { __game.world.computer.buf = ''; });
for (const k of 'APE42') await press(B, 'k' + k);
await press(B, 'kENTER');
await waitFor(A, () => __game.net.room?.players.length === 2, null, 10000).catch(() => {});
check(await g(B, () => __game.net.room?.code === 'APE42' && __game.net.room.players.length === 2), 'second player typing the same code joins the same room');
const look = await g(B, () => { const r = [...__game.remotes.map.values()][0]; return r?.info?.look?.furColor; });
check(look === 0x3070d0, 'other player sees the chosen colour');
for (const P of [A, B]) check(P.errs.length === 0, P.name + ' no page errors ' + P.errs.join(' | '));
await b.close();
