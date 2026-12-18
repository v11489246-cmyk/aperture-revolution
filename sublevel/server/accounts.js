// Server-authoritative player accounts. Bolts, XP, levels, purchases, level
// rewards, quests and Mod Menu access live here; clients only ever receive a
// read-only view, so currency cannot be duplicated client-side.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  SHOP, ITEMS, MAX_LEVEL, levelFromXp, xpAtLevelStart, levelCost, LEVEL_REWARDS, levelBolts,
  MOD_UNLOCK_LEVEL, MOD_CATEGORIES, dailyQuests,
} from '../shared/config.js';

const DB_FILE = process.env.ACCOUNTS_FILE || path.resolve(path.dirname(new URL(import.meta.url).pathname), 'data/accounts.json');
const OWNER_KEYS = (process.env.OWNER_KEY || '').split(',').map(s => s.trim()).filter(Boolean);

let db = { accounts: {} };
try { db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } catch { }
let saveTimer = null;
function save() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
    const tmp = DB_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(db));
    fs.renameSync(tmp, DB_FILE);
  }, 500);
}
export function flush() { if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; fs.mkdirSync(path.dirname(DB_FILE), { recursive: true }); fs.writeFileSync(DB_FILE, JSON.stringify(db)); } }

const today = () => new Date().toISOString().slice(0, 10);
const hash = (s) => crypto.createHash('sha256').update(s).digest('hex');

function fresh() {
  return {
    id: crypto.randomBytes(6).toString('hex'), name: 'APE', bolts: 50, xp: 0, rewardedLevel: 1,
    owned: { pickaxe: ['pick0'], backpack: ['bag0'], lamp: ['lamp0'], hat: ['hat0'], fur: ['fur0'] },
    equipped: { pickaxe: 'pick0', backpack: 'bag0', lamp: 'lamp0', hat: 'hat0', fur: 'fur0' },
    stats: {}, areas: [], quests: null, owner: false, modSeen: false, monsterPref: 'random', created: Date.now(), rate: {},
  };
}

// Accounts are looked up by a hash of a client-held secret.
export function getAccount(secret) {
  if (typeof secret === 'string' && secret.length >= 16) {
    const a = db.accounts[hash(secret)];
    if (a) return { acc: a, secret };
  }
  const s = crypto.randomBytes(24).toString('hex');
  const acc = fresh();
  db.accounts[hash(s)] = acc; save();
  return { acc, secret: s, created: true };
}

export function tryOwnerKey(acc, key) {
  if (!key || !OWNER_KEYS.length) return false;
  const ok = OWNER_KEYS.some(k => k.length === key.length && crypto.timingSafeEqual(Buffer.from(k), Buffer.from(key)));
  if (ok) { acc.owner = true; acc.modSeen = true; save(); }
  return ok;
}

function ensureQuests(acc) {
  const d = today();
  if (!acc.quests || acc.quests.date !== d) acc.quests = { date: d, base: { ...acc.stats }, claimed: [] };
  return acc.quests;
}

export const levelOf = (acc) => levelFromXp(acc.xp).level;
export const modAccess = (acc) => {
  const lvl = levelOf(acc);
  return MOD_CATEGORIES.filter(c => acc.owner || lvl >= c.level).map(c => c.id);
};

export function view(acc) {
  const lv = levelFromXp(acc.xp);
  const q = ensureQuests(acc);
  const quests = dailyQuests(q.date).map(x => ({ ...x, progress: Math.min(x.target, (acc.stats[x.stat] || 0) - (q.base[x.stat] || 0)), claimed: q.claimed.includes(x.id) }));
  return {
    id: acc.id, name: acc.name, bolts: acc.bolts, xp: acc.xp, level: lv.level, into: lv.into, need: lv.need,
    nextLevelCost: lv.level < MAX_LEVEL ? levelCost(lv.level) : null,
    owned: acc.owned, equipped: acc.equipped, color: acc.color ?? null, stats: acc.stats, quests, monsterPref: acc.monsterPref,
    owner: !!acc.owner, modUnlocked: !!acc.owner || lv.level >= MOD_UNLOCK_LEVEL, modSeen: !!acc.modSeen, modAccess: modAccess(acc),
  };
}

// Grant XP and process level-up rewards. Returns notifications.
export function addXp(acc, n) {
  const notes = [];
  acc.xp = Math.max(0, acc.xp + Math.round(n));
  const lvl = levelOf(acc);
  while (acc.rewardedLevel < lvl) {
    const L = ++acc.rewardedLevel;
    let bolts = levelBolts(L);
    const R = LEVEL_REWARDS[L];
    const items = [];
    if (R) {
      bolts += R.bolts || 0;
      for (const [cat, id] of R.items || []) if (!acc.owned[cat].includes(id)) { acc.owned[cat].push(id); items.push(itemName(cat, id)); }
    }
    acc.bolts += bolts;
    notes.push({ kind: 'levelup', level: L, bolts, items, title: R?.title || null, mod: !!R?.mod, milestone: !!R?.title });
  }
  save();
  return notes;
}
export function addBolts(acc, n) { acc.bolts = Math.max(0, acc.bolts + Math.round(n)); save(); }

export function addStat(acc, key, n = 1) { ensureQuests(acc); acc.stats[key] = (acc.stats[key] || 0) + n; save(); }

function findItem(cat, id) { return (SHOP[cat] || []).find(i => i.id === id); }
function itemName(cat, id) { return findItem(cat, id)?.name || id; }

export function buy(acc, cat, id) {
  const it = findItem(cat, id);
  if (!it) return 'Unknown item';
  if (acc.owned[cat].includes(id)) return 'Already owned';
  if (it.price < 0) return `Level ${it.level} reward only`;
  if (levelOf(acc) < it.level) return `Requires level ${it.level}`;
  if (acc.bolts < it.price) return 'Not enough bolts';
  acc.bolts -= it.price; acc.owned[cat].push(id); acc.equipped[cat] = id; if (cat === 'fur') acc.color = null; save();
  return null;
}
export function setColor(acc, c) { acc.color = c; save(); }
export function equip(acc, cat, id) {
  if (!acc.owned[cat] || !acc.owned[cat].includes(id)) return 'Not owned';
  acc.equipped[cat] = id; if (cat === 'fur') acc.color = null; save(); return null;
}
export function buyLevel(acc, expectLevel) {
  const lvl = levelOf(acc);
  if (lvl >= MAX_LEVEL) return { err: 'Max level reached' };
  if (expectLevel != null && expectLevel !== lvl) return { err: 'Level changed - confirm again' }; // stale confirm screen
  const cost = levelCost(lvl);
  if (acc.bolts < cost) return { err: 'Not enough bolts' };
  acc.bolts -= cost;
  const target = xpAtLevelStart(lvl + 1);
  const notes = addXp(acc, Math.max(0, target - acc.xp));
  addStat(acc, 'levelsBought');
  return { notes, cost };
}
export function claimQuest(acc, qid) {
  const q = ensureQuests(acc);
  const quest = dailyQuests(q.date).find(x => x.id === qid);
  if (!quest || q.claimed.includes(qid)) return { err: 'Unavailable' };
  if ((acc.stats[quest.stat] || 0) - (q.base[quest.stat] || 0) < quest.target) return { err: 'Not complete' };
  q.claimed.push(qid); acc.bolts += quest.reward;
  return { notes: addXp(acc, quest.reward), bolts: quest.reward };
}

// Low-trust client-reported progress, rate limited per account.
const CLIENT_STATS = {
  depositsMined: { every: 1200, xp: 4 },
  doorsOpened: { every: 2500, xp: 10 },
  escapes: { every: 20000, xp: 35 },
  areasFound: { every: 1000, xp: 40 },
  pickups: { every: 400, xp: 1 },
};
export function clientStat(acc, key, area) {
  const rule = CLIENT_STATS[key];
  if (!rule) return null;
  acc.rate = acc.rate || {};
  const t = Date.now();
  if (t - (acc.rate[key] || 0) < rule.every) return null;
  acc.rate[key] = t;
  if (key === 'areasFound') {
    if (typeof area !== 'string' || area.length > 24 || acc.areas.includes(area)) return null;
    acc.areas.push(area);
  }
  addStat(acc, key);
  return addXp(acc, rule.xp);
}

export function recycleValue(kind) { const it = ITEMS[kind]; return it ? { bolts: it.value, xp: it.xp } : null; }
export function setName(acc, name) { acc.name = name; save(); }
export function setPref(acc, pref) { acc.monsterPref = pref; save(); }
export function markModSeen(acc) { acc.modSeen = true; save(); }
