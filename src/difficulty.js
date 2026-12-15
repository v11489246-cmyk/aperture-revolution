// Difficulty: one table of multipliers the shared systems read every frame, so a change in the
// settings menu applies at once. Brutal is the default; Normal keeps the original tuning.
import { settings } from './settings.js';

const TABLE = {
  normal: { damage: 1, regen: 25, regenDelay: 0, sentryLock: 0.8, sentryRange: 16, sentryCone: 50, sentryDps: 80, timer: 1, floorDelay: 1, crumble: 1, chunk: 35, trapSpeed: 1, steamOn: 1 },
  // hazards hurt half again as much, health only comes back after 2 s out of danger and at half
  // speed, sentries see further and wider and fire sooner, timed switches of 5 s or more run 15% shorter, old
  // floors give way faster and the founders' wing drops rubble more often
  hard: { damage: 1.5, regen: 12, regenDelay: 2, sentryLock: 0.5, sentryRange: 20, sentryCone: 62, sentryDps: 80, timer: 0.85, floorDelay: 0.7, crumble: 0.6, chunk: 35, trapSpeed: 1, steamOn: 1 },
  // two and a half times the damage, slow healing that waits 4 s, sentries that lock on in 0.3 s and shoot
  // harder (the same sight lines as Hard, so the sneak routes past them still work), timed switches of 5 s or
  // more cut by 30%, floors that barely wait, and the founders' wing coming down round you more than twice as often
  veryhard: { damage: 2.5, regen: 6, regenDelay: 4, sentryLock: 0.3, sentryRange: 20, sentryCone: 62, sentryDps: 125, timer: 0.7, floorDelay: 0.55, crumble: 0.45, chunk: 35, boss: true, trapSpeed: 1, steamOn: 1 },
  // Brutal (the default): three and a half times the damage, healing that crawls back after 5 s, sentries
  // that lock on in 0.22 s and hit harder still (same sight lines), and crushers cycling 15% faster.
  // Steam jets, old floors and falling rubble keep Very Hard's timing: the abandoned area's three-jet steam
  // runs and the founders' collapsing bridge are already tuned to the limit of a flat-out sprint.
  // A rubble chunk still never kills from full health (25 x 3.5 = 87.5). Timed switches stay at Very Hard's cut: the tightest timed runs are tuned to it with under a second to spare.
  brutal: { damage: 3.5, regen: 4, regenDelay: 5, sentryLock: 0.22, sentryRange: 20, sentryCone: 62, sentryDps: 160, timer: 0.7, floorDelay: 0.55, crumble: 0.45, chunk: 25, boss: true, trapSpeed: 0.85, steamOn: 1 },
};
export const DIFFICULTIES = Object.keys(TABLE);
export function diff() { return TABLE[settings.difficulty] || TABLE.brutal; }
