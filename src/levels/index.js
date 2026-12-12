// Campaign registry: nine chapters of EXACTLY eight levels each. Levels are built from the
// chamber files (chapter1-5.js hold the original fifteen chambers, chapter*_new.js the levels
// added for the eight-per-chapter structure). The flat CHAMBERS list is what saves, chapter select
// and the exit lifts index into. Each level keeps its original chamber id as `legacyId`.
import { THEMES } from '../themes.js';
import ch1 from './chapter1.js';
import ch2 from './chapter2.js';
import ch3 from './chapter3.js';
import ch4 from './chapter4.js';
import ch5 from './chapter5.js';
import N from './chapter_new.js';
import BOSS from './boss.js';
import L from './chapter_lockdown.js';
import R from './chapter_ruins.js';
import U from './chapter_deep.js';
import { CHAPTERS_ABANDONED } from './chapter_abandoned.js';

export const LEVELS_PER_CHAPTER = 8;
// take chamber i of an original chapter file, keeping that file's theme as the default
const from = (file, i, extra = {}) => ({ ...file.chambers[i], theme: file.chambers[i].theme || file.theme, legacyId: file.chambers[i].id, ...extra });

// fixed orange apertures for chapter 1 (levels 1-2 .. 1-8): position, normal, up
const ORANGE = [
  [[-4, 5.2, -14], [0, 0, 1]],                           // 1-2: north wall above the landing
  [[-10, 1.2, -8], [1, 0, 0]],                           // 1-3: west wall beside the timed switch
  [[-11.9, 6.187, -16.992], [1, 0, 0]],                  // 1-4: gallery wall
  [[-5.037, 0.99, 0], [0.5, 0.866, 0], [0.866, -0.5, 0]], // 1-5: the angled launch panel
  [[7.9, 1.17, -3.9], [-1, 0, 0]],                       // 1-6: inside the glass cage
  [[-6.9, 1.208, 1], [1, 0, 0]],                         // 1-7: the panel by the entrance
  [[0, 0.99, 5.037], [0, 0.866, -0.5], [0, -0.5, -0.866]], // 1-8: the angled launch panel
];
const blueOnly = (c, [pos, n, up = [0, 1, 0]]) => ({ ...c, gunMode: 'blue', ops: [...c.ops, ['portal', 1, pos, n, up, { fixed: true }]] });
// 2-1: the orange-aperture upgrade waits on a pedestal in the entry corridor
const upgrade = (c) => ({ ...c, gunMode: 'blue', ops: [...c.ops, ['pedestal', [0, 0, 2.2], { upgrade: true }]] });

export const CHAPTERS = [
  {
    id: 1, title: 'Reactivation', theme: 'old', intro: 'ch1_intro',
    desc: 'Wake up in the abandoned testing wing. KESTREL, a very confident expedition core, has a plan. Learn the rig, cubes, plates, momentum and sentries.',
    // chapter 1 carries the blue-only device: each level after the pickup has an orange aperture built in
    chambers: [from(ch1, 0), ...[from(ch1, 1), from(ch1, 2), { ...N.provingHall },
      from(ch2, 0, { intro: 'area_damaged' }), from(ch2, 1), from(ch2, 2), { ...N.shortcut }].map((c, i) => blueOnly(c, ORANGE[i]))],
  },
  {
    id: 2, title: 'Currents', theme: 'clean', intro: 'ch2_intro',
    desc: 'Lasers, hard-light bridges, gravity conduits and energy orbs. KESTREL keeps drawing power from the walls, and Evelyn, the Directorate, keeps warning you about it.',
    chambers: [upgrade(from(ch3, 0)), from(ch3, 1), from(ch3, 2), N.foundry,
      from(ch4, 0, { intro: 'area_pell' }), from(ch4, 1), from(ch4, 2), N.crosscurrent],
  },
  {
    id: 3, title: 'The Relay', theme: 'experimental', intro: 'ch3_intro',
    desc: 'Climb to the surface relay. Launch pads, logic halls and the Directorate core. Then plug KESTREL in, find out what it really wanted, and free the core it locked away.',
    chambers: [from(ch5, 0), N.launchPads, from(ch5, 1), N.skyworks, N.logicHall,
      from(ch5, 2), N.breach, L.vault],
  },
  {
    id: 4, title: 'The Underworks', theme: 'deep', intro: 'ch_u4_intro',
    desc: 'WREN\'s service route runs down before it runs up: through the abandoned underworks below the Annex. Dead lifts, forgotten offices, steam lines, the old pneumatic exchange and the test track, then the deep lift further down.',
    chambers: U.CH,
  },
  // chapters 5-12: the abandoned area below the underworks (chapter_abandoned.js)
  ...CHAPTERS_ABANDONED,
  {
    id: 14, title: "Founders' Wing", theme: 'ruins', intro: 'ch_r4_intro',
    desc: 'At the bottom of the deep lift: the first test labs, built long before the Annex and falling apart around you. Old blue jump gel still runs in the pipes.',
    chambers: R.CH4,
  },
  {
    id: 15, title: 'The Speedworks', theme: 'ruins', intro: 'ch_r5_intro',
    desc: 'The founders tested speed down here. Orange run gel turns a walk into a sprint you cannot stop, across trenches, through apertures and past closing doors.',
    chambers: R.CH5,
  },
  {
    id: 16, title: 'The Mirror Labs', theme: 'ruins', intro: 'ch_r6_intro',
    desc: 'Bare metal labs where nothing takes an aperture, until it is painted. Pale silver portal gel makes any solid surface an aperture surface.',
    chambers: R.CH6,
  },
  {
    id: 17, title: 'The Long Climb', theme: 'ruins', intro: 'ch_r7_intro',
    desc: 'The way back up to the Annex runs through the founders\' last labs. Blue, orange and silver together: bounce, run and paint your way to the top.',
    chambers: R.CH7,
  },
  {
    id: 18, title: 'Lockdown', theme: 'finale', intro: 'ch4_intro',
    desc: 'KESTREL has sealed the Annex and rides its rails after you. WREN, the archive core you freed, knows the way to the core chamber. The hardest chambers in the Annex, then KESTREL itself.',
    chambers: [L.lockdown, L.coolant, L.orbital, L.twinPlates, L.firewall, L.countdown, L.gauntlet, BOSS],
  },
];
for (const ch of CHAPTERS) if (!ch.bonus && ch.chambers.length !== LEVELS_PER_CHAPTER) throw new Error(`Chapter ${ch.id} has ${ch.chambers.length} levels; every chapter needs exactly ${LEVELS_PER_CHAPTER}`);

export const CHAMBERS = [];
for (const ch of CHAPTERS) {
  ch.chambers.forEach((c, i) => {
    c.legacyId = c.legacyId || null;
    c.id = `${ch.id}-${i + 1}`;
    c.chapter = ch.id;
    c.chapterTitle = ch.title;
    c.indexInChapter = i;
    c.theme = c.theme || ch.theme;
    c.areaLabel = THEMES[c.theme]?.label;
    c.intro = c.intro || (i === 0 ? ch.intro : null);
    CHAMBERS.push(c);
  });
}
CHAMBERS.forEach((c, i) => { c.number = i + 1; c.total = CHAMBERS.length; c.code = c.id; });
// after the 3-6 core swap EVELYN rides on your rig (a little screen clipped to its side)
{ const swap = CHAMBERS.findIndex(c => c.name === 'Directorate Core'); CHAMBERS.forEach((c, i) => { if (i > swap && c.rigCore === undefined) c.rigCore = true; }); }

// Arrival crusher gauntlets outside the founders' wing (which builds its own in chapter_ruins.js):
// full-width hydraulic crushers across the arrival corridor between the lift and the chamber door.
// One piston in chapter 1 (levels 5-8 that start in an arrival corridor: 1-5 starts on a ledge; the
// first four stay a gentle introduction) and chapter 2; two
// out of step, with a 1.1 m gap to wait in, in chapter 3 and chapter 18 (one in the underworks, chapter 4, from its third level). Not in the 3-6 trap room or
// the boss arena, which have their own tuning. Dying here puts you back in the lift.
const GAUNTLETS = { 1: { from: 4, period: 3.6, phases: [0] }, 2: { period: 3.2, phases: [0] }, 3: { period: 3.0, phases: [0, 0.4] }, 4: { from: 2, period: 3.4, phases: [0] }, 18: { period: 2.4, phases: [0, 0.5] } };
const NO_GAUNTLET = new Set(['Directorate Core']);
for (const c of CHAMBERS) {
  const gt = GAUNTLETS[c.chapter];
  if (!gt || c.indexInChapter < (gt.from || 0) || NO_GAUNTLET.has(c.name) || c.boss || c.ops.some(o => o[0] === 'boss')) continue;
  const arr = c.ops.find(o => o[0] === 'arrival');
  if (!arr) continue;
  const [, x, y, zDoor, length = 7] = arr;
  if (length < 7) continue;
  const z = zDoor + 0.5;   // corridor floor starts past the wall slab; the lift car fills the far 2.8 m
  const spans = gt.phases.length === 1 ? [[z + 1.1, z + 3.1]] : [[z + 0.1, z + 1.4], [z + 2.5, z + 3.8]];
  spans.forEach(([z0, z1], i) => c.ops.push(['crusher', [x - 1.6, y, z0], [x + 1.6, y + 3.4, z1], { period: gt.period, phase: gt.phases[i], height: 1.2, gauntlet: true }]));
}

export const SECRET_IDS = CHAMBERS.flatMap(c => c.ops.filter(o => o[0] === 'secret').map(o => o[1]));
export const LOG_IDS = CHAMBERS.flatMap(c => c.ops.filter(o => o[0] === 'log').map(o => o[1]));
export const chamberIndex = (id) => CHAMBERS.findIndex(c => c.id === id);
export const legacyIndex = (id) => CHAMBERS.findIndex(c => c.legacyId === id);
