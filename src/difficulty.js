// Difficulty: one table of multipliers the shared systems read every frame, so a change in the
// settings menu applies at once. Hard is the default; Normal keeps the original tuning.
import { settings } from './settings.js';

const TABLE = {
  normal: { damage: 1, regen: 25, regenDelay: 0, sentryLock: 0.8, sentryRange: 16, sentryCone: 50, sentryDps: 80, timer: 1, floorDelay: 1, crumble: 1, chunk: 35 },
  // hazards hurt half again as much, health only comes back after 2 s out of danger and at half
  // speed, sentries see further and wider and fire sooner, timed switches of 5 s or more run 15% shorter, old
  // floors give way faster and the founders' wing drops rubble more often
  hard: { damage: 1.5, regen: 12, regenDelay: 2, sentryLock: 0.5, sentryRange: 20, sentryCone: 62, sentryDps: 80, timer: 0.85, floorDelay: 0.7, crumble: 0.6, chunk: 35 },
};
export const DIFFICULTIES = Object.keys(TABLE);
export function diff() { return TABLE[settings.difficulty] || TABLE.hard; }
