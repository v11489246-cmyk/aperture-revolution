// Unit tests for the server-side economy (no browser needed).
import os from 'node:os'; import path from 'node:path'; import fs from 'node:fs';
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sublevel-'));
process.env.ACCOUNTS_FILE = path.join(dir, 'acc.json'); process.env.OWNER_KEY = 'unit-owner-key';
const A = await import('../server/accounts.js');
const { levelCost, MOD_UNLOCK_LEVEL } = await import('../shared/config.js');
let fails = 0; const check = (c, m) => { console.log((c ? 'ok  : ' : 'FAIL: ') + m); if (!c) fails++; };

const { acc } = A.getAccount(null);
check(A.view(acc).level === 1 && !A.view(acc).modUnlocked, 'new account: level 1, mod menu locked');
check(A.buyLevel(acc, 1).err === 'Not enough bolts', 'buyLevel refused without bolts');
A.addBolts(acc, levelCost(1));
const b0 = acc.bolts; const r = A.buyLevel(acc, 1);
check(!r.err && A.view(acc).level === 2 && acc.bolts === b0 - levelCost(1) + r.notes.reduce((s, n) => s + n.bolts, 0), 'buyLevel succeeds, charges cost, grants level-2 reward');
const b1 = acc.bolts; A.addBolts(acc, 100000);
check(A.buyLevel(acc, 1).err && A.view(acc).level === 2, 'stale/duplicate confirm (expect=1) rejected - no double purchase');
check(levelCost(2) > levelCost(1) && levelCost(40) > levelCost(10), 'level cost increases');
while (A.view(acc).level < MOD_UNLOCK_LEVEL) { const e = A.buyLevel(acc, A.view(acc).level); if (e.err) { A.addBolts(acc, 1e6); } }
const v = A.view(acc);
check(v.level === MOD_UNLOCK_LEVEL && v.modUnlocked && v.modAccess.includes('rules') && !v.modAccess.includes('monster'), `level ${MOD_UNLOCK_LEVEL} unlocks Mod Menu (categories: ${v.modAccess.join(',')})`);
check(acc.owned.hat.length > 1, 'milestone rewards granted items: ' + acc.owned.hat.join(','));
const { acc: o } = A.getAccount(null);
check(!A.tryOwnerKey(o, 'wrong-key') && !A.view(o).modUnlocked, 'wrong owner key rejected');
check(A.tryOwnerKey(o, 'unit-owner-key') && A.view(o).modAccess.length === 5 && A.view(o).level === 1, 'owner key: every mod category from level 1');
check(A.buy(o, 'hat', 'halo') !== null, 'reward-only cosmetics cannot be bought');
fs.rmSync(dir, { recursive: true, force: true });
process.exit(fails ? 1 : 0);
