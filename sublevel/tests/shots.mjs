import { launch, client, g, waitFor, sleep } from './lib.mjs';
const OUT = process.env.OUT || '.';
const b = await launch();
const P = await client(b, 'SHOT');
await P.setViewportSize({ width: 1280, height: 720 });
for (const [mode, settings] of [['roam', {}], ['splash', {}], ['hunt', { map: 'foundry' }]]) {
  await g(P, ([m, s]) => __game.createPrivate(m, s), [mode, settings]);
  await waitFor(P, (m) => __game.modeId === m, mode);
  await sleep(mode === 'splash' ? 14000 : 4000);
  const info = await g(P, () => ({ calls: __game.renderer.info.render.calls, tris: __game.renderer.info.render.triangles, pos: __game.player.rig.position.toArray().map(v => +v.toFixed(1)) }));
  console.log(mode, JSON.stringify(info));
  await P.screenshot({ path: `${OUT}/${mode}.png` });
  await g(P, () => __game.leaveRoom()); await sleep(1000);
}
console.log(P.errs.join('\n'));
await b.close();
