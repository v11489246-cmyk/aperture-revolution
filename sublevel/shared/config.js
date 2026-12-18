// Shared game configuration used by both the client and the server.
// Pure data / pure functions only (no three.js, no DOM, no Node APIs).

export const PROTOCOL_VERSION = 4;
export const MAX_PLAYERS = 10;
export const STATE_RATE = 20; // player state packets per second

export const MODES = {
  roam: { id: 'roam', name: 'THE BASE', desc: 'Explore the facility, mine, scavenge and recycle. Avoid what lives below.', minPlayers: 1, maps: ['facility'] },
  hunt: { id: 'hunt', name: 'HUNT', desc: 'One player becomes the monster. Survive two minutes.', minPlayers: 2, maps: ['facility', 'foundry'] },
  infection: { id: 'infection', name: 'INFECTION', desc: 'The infected spread. Caught survivors turn. Last ape standing wins.', minPlayers: 2, maps: ['foundry', 'facility'] },
  splash: { id: 'splash', name: "DON'T SPLASH", desc: 'Cross the flooded reservoir. Platforms sink. The water bites.', minPlayers: 1, maps: ['reservoir'] },
};

export const MAPS = {
  facility: { id: 'facility', name: 'THE FACILITY' },
  foundry: { id: 'foundry', name: 'THE FOUNDRY' },
  reservoir: { id: 'reservoir', name: 'THE RESERVOIR' },
};

// ---------------------------------------------------------------- monsters (playable)
// Three intentionally asymmetric hunters. Every number here is enforced by the
// server (catch range / cooldowns) and used by the client (movement physics).
export const MONSTER_TYPES = {
  brute: {
    id: 'brute', label: 'MONSTER 1', name: 'THE BRUTE',
    blurb: 'Heavy ground hunter. Fastest on open floors, long reach, a battering-ram charge and a roar that exposes nearby prey. Clumsy climber, loud footsteps.',
    catchRange: 1.9,
    loco: { jumpMult: 1.05, maxJump: 6.2, groundSpeed: 6.4, wallSlide: 2.6, gripClimb: false, stick: false, gravity: -11.5, armPower: 0.85 },
    abilities: {
      primary: { id: 'charge', name: 'CHARGE', cooldown: 10, duration: 1.3 },
      secondary: { id: 'roar', name: 'ROAR', cooldown: 24, radius: 22, revealTime: 3.5 },
    },
  },
  crawler: {
    id: 'crawler', label: 'MONSTER 2', name: 'THE CRAWLER',
    blurb: 'Silent wall-clinging stalker. Sticks to walls and ceilings, pounces across rooms, and senses survivors who move fast or talk. Short reach, slow on flat ground.',
    catchRange: 1.35,
    loco: { jumpMult: 1.35, maxJump: 8.5, groundSpeed: 4.2, wallSlide: 0, gripClimb: true, stick: true, gravity: -9.0, armPower: 1.05 },
    abilities: {
      primary: { id: 'pounce', name: 'POUNCE', cooldown: 6, speed: 12.5 },
      secondary: { id: 'echo', name: 'ECHO SENSE', cooldown: 18, radius: 38, revealTime: 4.5, voiceThreshold: 0.12, speedThreshold: 2.6 },
    },
  },
  shapeshifter: {
    id: 'shapeshifter', label: 'SHAPESHIFTER', name: 'THE SHAPESHIFTER',
    blurb: 'Deceiver. Wears the bodies of the players it catches (body, colours, cosmetics and name) to walk among the survivors, then tears out of the disguise to strike. Cannot catch while disguised.',
    catchRange: 1.6,
    loco: { jumpMult: 1.12, maxJump: 6.8, groundSpeed: 4.9, wallSlide: 1.2, gripClimb: true, stick: false, gravity: -9.8, armPower: 1.0 },
    abilities: {
      primary: { id: 'disguise', name: 'DISGUISE', cooldown: 12, transformTime: 1.1 },
      secondary: { id: 'decoy', name: 'DECOY', cooldown: 14, duration: 6 },
      reveal: { id: 'reveal', name: 'REVEAL + LUNGE', transformTime: 0.45, lungeSpeed: 9 },
    },
  },
};
// Free fur colours picked on the lobby computer (no bolts needed). Shop furs
// still exist; equipping one clears the custom colour.
export const COLOR_SWATCHES = [0x5a5149, 0x8a4a2a, 0x3c4a5a, 0x4d6a35, 0xc9c0a8, 0xd9a02a, 0x7a1a1a, 0x2a2a2a,
  0xd04040, 0xe07a20, 0xe8d040, 0x60c040, 0x30a0a0, 0x3070d0, 0x7050c0, 0xc050a0, 0xf0f0f0, 0x101014];
// Room codes typed on the lobby computer: letters and digits, 3-8 long.
export const CODE_RE = /^[A-Z0-9]{3,8}$/;
export const MONSTER_IDS = Object.keys(MONSTER_TYPES);

export const SURVIVOR_LOCO = { jumpMult: 1.15, maxJump: 7.0, groundSpeed: 5.0, wallSlide: 1.4, gripClimb: true, stick: false, gravity: -9.8, armPower: 1.0 };

// ---------------------------------------------------------------- round rules
export const HUNT = { selectTime: 10, releaseDelay: 6, roundTime: 120, sonarInterval: 15, endTime: 9, lobbyCountdown: 8 };
export const INFECTION_DEFAULTS = { roundTime: 180, startInfected: 1, map: 'foundry', randomMonsters: false, sonarInterval: 25, selectTime: 10, releaseDelay: 6, endTime: 9, lobbyCountdown: 8, infectStun: 3 };
export const INFECTION_OPTIONS = { roundTime: [90, 120, 180, 240, 300], startInfected: [1, 2, 3], map: ['foundry', 'facility'] };
export const SPLASH = { rounds: 7, lobbyCountdown: 8, intermission: 6, endTime: 10 };

// ---------------------------------------------------------------- resources & economy
// rarity: 0 common .. 4 legendary
export const ITEMS = {
  scrap:      { name: 'Scrap Metal',    value: 4,   rarity: 0, color: 0x8a8f94, xp: 2 },
  canister:   { name: 'Old Canister',   value: 7,   rarity: 0, color: 0x9b3b2f, xp: 3 },
  copper:     { name: 'Copper Ore',     value: 9,   rarity: 0, color: 0xc0703a, xp: 4 },
  iron:       { name: 'Iron Ore',       value: 13,  rarity: 1, color: 0x8c7b6e, xp: 5 },
  circuit:    { name: 'Circuit Board',  value: 18,  rarity: 1, color: 0x2f7d3c, xp: 6 },
  battery:    { name: 'Power Cell',     value: 22,  rarity: 1, color: 0xd8c23a, xp: 7 },
  silver:     { name: 'Silver Ore',     value: 26,  rarity: 2, color: 0xc9d1d9, xp: 9 },
  crystal:    { name: 'Glow Crystal',   value: 38,  rarity: 2, color: 0x56e0d0, xp: 12 },
  gold:       { name: 'Gold Ore',       value: 45,  rarity: 3, color: 0xe8b830, xp: 15 },
  goldbar:    { name: 'Gold Bar',       value: 90,  rarity: 3, color: 0xffcc33, xp: 25 },
  diamond:    { name: 'Diamond',        value: 160, rarity: 4, color: 0xbff4ff, xp: 40 },
  idol:       { name: 'Strange Idol',   value: 300, rarity: 4, color: 0x5b2d6e, xp: 80 },
  key1:       { name: 'Keycard L1',     value: 0,   rarity: 1, color: 0x35c45a, xp: 0, keycard: 1 },
  key2:       { name: 'Keycard L2',     value: 0,   rarity: 2, color: 0xe6c430, xp: 0, keycard: 2 },
  key3:       { name: 'Keycard L3',     value: 0,   rarity: 3, color: 0xd8333a, xp: 0, keycard: 3 },
};
export const RARITY_NAMES = ['COMMON', 'UNCOMMON', 'RARE', 'EPIC', 'LEGENDARY'];
export const RARITY_COLORS = ['#b9c0c6', '#5fd36b', '#4aa8ff', '#c15cff', '#ffb52e'];

// Ore deposits: hp in "hits at damage 1"
export const DEPOSITS = {
  copper:  { hp: 4,  drops: [['copper', 2, 3]], color: 0xc0703a },
  iron:    { hp: 6,  drops: [['iron', 2, 3]], color: 0x8c7b6e },
  silver:  { hp: 8,  drops: [['silver', 1, 3]], color: 0xc9d1d9 },
  crystal: { hp: 9,  drops: [['crystal', 2, 3]], color: 0x56e0d0 },
  gold:    { hp: 12, drops: [['gold', 1, 3]], color: 0xe8b830 },
  diamond: { hp: 18, drops: [['diamond', 1, 2]], color: 0xbff4ff },
  grate:   { hp: 5,  drops: [], color: 0x555a5e },
};
export const DEPOSIT_RESPAWN = 240; // seconds

export const SHOP = {
  pickaxe: [
    { id: 'pick0', name: 'Rusty Pick', price: 0, level: 1, damage: 1 },
    { id: 'pick1', name: 'Steel Pick', price: 180, level: 2, damage: 2 },
    { id: 'pick2', name: 'Titan Pick', price: 650, level: 5, damage: 3 },
    { id: 'pick3', name: 'Core Drill', price: 1800, level: 10, damage: 5 },
  ],
  backpack: [
    { id: 'bag0', name: 'Satchel', price: 0, level: 1, slots: 4 },
    { id: 'bag1', name: 'Rucksack', price: 250, level: 3, slots: 8 },
    { id: 'bag2', name: 'Hauler Frame', price: 900, level: 7, slots: 14 },
  ],
  lamp: [
    { id: 'lamp0', name: 'Dim Headlamp', price: 0, level: 1, intensity: 9, range: 13 },
    { id: 'lamp1', name: 'Work Lamp', price: 220, level: 2, intensity: 16, range: 20 },
    { id: 'lamp2', name: 'Searchlight', price: 800, level: 6, intensity: 26, range: 30 },
  ],
  hat: [
    { id: 'hat0', name: 'None', price: 0, level: 1 },
    { id: 'hardhat', name: 'Hard Hat', price: 120, level: 1 },
    { id: 'beanie', name: 'Beanie', price: 90, level: 2 },
    { id: 'goggles', name: 'Goggles', price: 200, level: 3 },
    { id: 'horns', name: 'Horns', price: 500, level: 6 },
    { id: 'crown', name: 'Rust Crown', price: 1500, level: 12 },
    { id: 'minerhelm', name: 'Miner Helm', price: -1, level: 10 },
    { id: 'visor', name: 'Hazard Visor', price: -1, level: 25 },
    { id: 'rustcrown', name: 'Crown of Rust', price: -1, level: 50 },
    { id: 'halo', name: 'Halo', price: -1, level: 75 },
    { id: 'voidcrown', name: 'Void Crown', price: -1, level: 100 },
  ],
  fur: [
    { id: 'fur0', name: 'Ash', price: 0, level: 1, color: 0x5a5149 },
    { id: 'fur1', name: 'Rust', price: 60, level: 1, color: 0x8a4a2a },
    { id: 'fur2', name: 'Slate', price: 60, level: 1, color: 0x3c4a5a },
    { id: 'fur3', name: 'Moss', price: 120, level: 2, color: 0x4d6a35 },
    { id: 'fur4', name: 'Bone', price: 150, level: 3, color: 0xc9c0a8 },
    { id: 'fur5', name: 'Hazard', price: 300, level: 4, color: 0xd9a02a },
    { id: 'fur6', name: 'Blood', price: 400, level: 5, color: 0x7a1a1a },
    { id: 'fur7', name: 'Void', price: 900, level: 8, color: 0x16141c },
    { id: 'furGold', name: 'Gold', price: -1, level: 10, color: 0xc89a2a },
    { id: 'furNeon', name: 'Neon', price: -1, level: 50, color: 0x2affc8 },
    { id: 'furChrome', name: 'Chrome', price: -1, level: 75, color: 0xd0d8e0 },
    { id: 'furPrism', name: 'Prism', price: -1, level: 100, color: 0xff40ff },
  ],
};

// ---------------------------------------------------------------- levels
export const MAX_LEVEL = 100;
export const xpForLevel = (lvl) => Math.round(60 * Math.pow(lvl, 1.35)); // xp needed to go lvl -> lvl+1
export function levelFromXp(xp) {
  let lvl = 1, need = xpForLevel(1), rest = Math.max(0, xp);
  while (rest >= need && lvl < MAX_LEVEL) { rest -= need; lvl++; need = xpForLevel(lvl); }
  return { level: lvl, into: lvl >= MAX_LEVEL ? need : rest, need };
}
export function xpAtLevelStart(level) { let x = 0; for (let l = 1; l < level; l++) x += xpForLevel(l); return x; }
// Bolt price to buy the next level (from `level` to level+1). Grows faster than linear.
export const levelCost = (level) => Math.round(120 * Math.pow(level, 1.5));

export const MILESTONES = [10, 25, 50, 75, 100];
// Rewards granted (server-side) when a level is reached. Every level also pays 20 + 5*level bolts.
export const LEVEL_REWARDS = {
  2: { items: [['hat', 'beanie']] },
  3: { items: [['fur', 'fur3']] },
  5: { items: [['pickaxe', 'pick1']] },
  8: { items: [['backpack', 'bag1']] },
  10: { bolts: 1000, items: [['hat', 'minerhelm'], ['fur', 'furGold']], title: 'DEEP DIGGER' },
  15: { items: [['lamp', 'lamp1']] },
  20: { items: [['pickaxe', 'pick2']] },
  25: { bolts: 2500, items: [['backpack', 'bag2'], ['hat', 'visor']], title: 'VETERAN SCAVENGER' },
  30: { items: [['lamp', 'lamp2']] },
  40: { items: [['pickaxe', 'pick3']] },
  50: { bolts: 5000, items: [['hat', 'rustcrown'], ['fur', 'furNeon']], mod: true, title: 'MOD MENU UNLOCKED' },
  75: { bolts: 10000, items: [['hat', 'halo'], ['fur', 'furChrome']], title: 'LEGEND OF THE DEEP' },
  100: { bolts: 25000, items: [['hat', 'voidcrown'], ['fur', 'furPrism']], title: 'SUBLEVEL ZERO' },
};
export const levelBolts = (level) => 20 + 5 * level;

// Mod Menu categories. LOBBY-ONLY: never usable inside any game mode.
export const MOD_UNLOCK_LEVEL = 50;
export const MOD_CATEGORIES = [
  { id: 'rules', name: 'MATCH RULES', level: 50, desc: 'Presets for private rooms you host (timer, mode, map, monsters).' },
  { id: 'move', name: 'MOVEMENT', level: 50, desc: 'Low gravity, moon jumps, super arms, ice floors.' },
  { id: 'avatar', name: 'AVATAR', level: 50, desc: 'Big head, tiny, giant, rainbow fur, glowing eyes.' },
  { id: 'world', name: 'WORLD FX', level: 75, desc: 'Disco lights, fog, confetti, bouncy balls.' },
  { id: 'monster', name: 'MONSTER LAB', level: 100, desc: 'Try on every monster form and its movement in the lobby.' },
];

export const REWARDS = {
  huntSurvive: { bolts: 60, xp: 80 }, huntEliminated: { bolts: 15, xp: 25 },
  huntMonsterWin: { bolts: 70, xp: 90 }, huntMonsterLose: { bolts: 20, xp: 30 }, huntCatch: { bolts: 15, xp: 20 },
  infSurvive: { bolts: 75, xp: 100 }, infInfected: { bolts: 15, xp: 25 }, infInfect: { bolts: 12, xp: 15 }, infMonsterWin: { bolts: 40, xp: 60 },
  splashRound: { bolts: 15, xp: 20 }, splashVictory: { bolts: 150, xp: 200 },
};

// Daily quests: picked deterministically per UTC date.
export const QUEST_POOL = [
  { id: 'recycle', text: 'Recycle {n} bolts of loot', stat: 'boltsRecycled', n: [150, 300, 500], reward: 80 },
  { id: 'mine', text: 'Break {n} ore deposits', stat: 'depositsMined', n: [5, 10, 15], reward: 70 },
  { id: 'huntsurv', text: 'Survive {n} Hunt rounds', stat: 'huntSurvived', n: [1, 2, 3], reward: 90 },
  { id: 'catch', text: 'Catch {n} survivors as a monster', stat: 'catches', n: [2, 4, 6], reward: 90 },
  { id: 'infect', text: 'Infect {n} players', stat: 'infections', n: [2, 4, 6], reward: 90 },
  { id: 'splash', text: 'Clear {n} Don\'t Splash rounds', stat: 'splashRounds', n: [3, 5, 8], reward: 80 },
  { id: 'doors', text: 'Open {n} keycard doors', stat: 'doorsOpened', n: [2, 4, 6], reward: 60 },
  { id: 'diamond', text: 'Recycle {n} diamonds', stat: 'diamondsRecycled', n: [1, 2, 3], reward: 150 },
  { id: 'explore', text: 'Discover {n} new areas in The Base', stat: 'areasFound', n: [2, 3, 4], reward: 70 },
  { id: 'escape', text: 'Escape {n} monster chases', stat: 'escapes', n: [1, 2, 3], reward: 90 },
];
export function dailyQuests(dateStr) {
  let h = 2166136261;
  for (const c of dateStr) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  const rnd = mulberry32(h);
  const pool = [...QUEST_POOL];
  const out = [];
  for (let i = 0; i < 3; i++) {
    const q = pool.splice(Math.floor(rnd() * pool.length), 1)[0];
    const tier = Math.floor(rnd() * q.n.length);
    out.push({ id: q.id + '_' + dateStr, stat: q.stat, target: q.n[tier], text: q.text.replace('{n}', q.n[tier]), reward: q.reward * (tier + 1) });
  }
  return out;
}

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const NAME_A = ['RUST', 'GRIM', 'MOSS', 'BOLT', 'ASH', 'IRON', 'SOOT', 'VEX', 'DUSK', 'KNUCK', 'GRUB', 'CRANK'];
export const NAME_B = ['APE', 'PAW', 'FANG', 'GRIP', 'MUNK', 'BACK', 'JAW', 'TOOTH', 'HOWL', 'SKULL'];
export function randomName(r = Math.random) {
  return NAME_A[Math.floor(r() * NAME_A.length)] + NAME_B[Math.floor(r() * NAME_B.length)] + Math.floor(r() * 90 + 10);
}
