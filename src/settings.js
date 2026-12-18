// Persistent player settings and save progress (localStorage).
const SETTINGS_KEY = 'ar.settings.v1';
const SAVE_KEY = 'ar.save.v2';   // v2: 15-chamber campaign, secrets and logs
const SLOT_KEY = 'ar.slots.v1';

export const QUALITY_PRESETS = {
  low:    { renderScale: 0.7,  portalScale: 0.5,  recursion: 1, shadows: false, antialias: false, pixelRatioCap: 1, maxLights: 2, normalMaps: false },
  medium: { renderScale: 0.85, portalScale: 0.65, recursion: 2, shadows: false, antialias: false, pixelRatioCap: 1, maxLights: 4, normalMaps: true },
  high:   { renderScale: 1.0,  portalScale: 1.0,  recursion: 3, shadows: true,  antialias: true,  pixelRatioCap: 1.5, maxLights: 8, normalMaps: true },
};

const DEFAULTS = {
  sensitivity: 1.0,
  invertY: false,
  fov: 80,
  masterVolume: 0.8,
  sfxVolume: 0.9,
  ambienceVolume: 0.6,
  quality: 'low', // Celeron Chromebooks are the target: start conservative.
  showFps: false,
  subtitles: true,
  viewBob: true,
  portalPreview: true,  // outline where an aperture would open, before you fire
  subtitleSize: 'medium',
  voice: true,          // synthesized speech placeholder for dialogue (Web Speech API)
  voiceRate: 1.0,
  corePitch: 1.0,       // KESTREL voice: pitch multiplier
  coreRough: 1.0,       // KESTREL voice: roughness / distortion multiplier (0 = clean)
  musicVolume: 0.5,
  deviceModel: 'supplied',
  difficulty: 'brutal',  // see difficulty.js
  roboticVoice: true,   // synthesized robotic layer under PELL and WREN (KESTREL and Evelyn are human voices)
};

function read(key) {
  try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full or blocked */ }
}

export const settings = { ...DEFAULTS, ...(read(SETTINGS_KEY) || {}) };
if (!QUALITY_PRESETS[settings.quality]) settings.quality = 'low';
// the HD device model arrived after some players had picked the original rig: show it once again
// (the Settings choice still works afterwards)
// Very Hard arrived after Hard was the default: move players still on that old default up once
if (!settings.veryHardOffered) { if (settings.difficulty === 'hard') settings.difficulty = 'veryhard'; settings.veryHardOffered = true; write(SETTINGS_KEY, settings); }
// and Brutal after Very Hard: move players on that default up once too (they can pick it again in Options)
if (!settings.brutalOffered) { if (settings.difficulty === 'veryhard') settings.difficulty = 'brutal'; settings.brutalOffered = true; write(SETTINGS_KEY, settings); }
if (!settings.deviceModelHD) { settings.deviceModel = 'supplied'; settings.deviceModelHD = true; write(SETTINGS_KEY, settings); }

const listeners = new Set();
export function onSettingsChange(fn) { listeners.add(fn); }
export function saveSettings() {
  write(SETTINGS_KEY, settings);
  listeners.forEach(fn => fn(settings));
}
export function quality() { return QUALITY_PRESETS[settings.quality]; }

const uniq = (a) => [...new Set(a || [])];
// Save format v2 (three chapters of eight). v1 saves indexed the old fifteen-chamber list; their
// positions map onto the new list here (old index -> new index), so progress carries over.
// v3 inserts the underworks (eight levels) as chapter 4: levels from index 24 on move up by eight.
// v4 inserts the abandoned area (eight chapters, 64 levels) and the tube network (17 levels) as chapters 5-13:
// from index 32 on, +81.
// v5 inserts the salt mine (eight levels) as chapter 12, before the great shaft: from index 88 on, +8.
// v6 removes the tube network (17 levels at 104-120): progress inside it moves to the founders' wing (104),
// everything after it moves down by 17.
// v7 adds ten levels to every chapter (eighteen per chapter): old level p of chapter c (0-based, eight a
// chapter) moves to c * 18 + p, and the KESTREL fight (old 18-8) to the last slot of chapter 18. The bonus
// chapter of five suction-tube levels comes after chapter 4: chapters 5 on move up five more.
export const SAVE_VERSION = 7;
const V1_TO_V2 = [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14, 16, 18, 21];
const V2_TO_V3 = (i) => (typeof i === 'number' && i >= 24 ? i + 8 : i);
const V3_TO_V4 = (i) => (typeof i === 'number' && i >= 32 ? i + 81 : i);
const V4_TO_V5 = (i) => (typeof i === 'number' && i >= 88 ? i + 8 : i);
const V5_TO_V6 = (i) => (typeof i !== 'number' || i < 104 ? i : i <= 120 ? 104 : i - 17);
const V6_TO_V7 = (i) => { if (typeof i !== 'number') return i; const c = Math.floor(i / 8), p = i % 8; return (c >= 17 && p === 7 ? 17 * 18 + 17 : c * 18 + p) + (c >= 4 ? 5 : 0); };
const shiftAll = (s, f, v) => ({ ...s, v, chamber: f(s.chamber), unlocked: f(s.unlocked ?? s.chamber), completed: (s.completed || []).map(f) });
function migrate(s) {
  if ((s.v || 1) >= SAVE_VERSION) return s;
  // a level checkpoint (a position in the old level) still holds where the level index moved
  if (s.v === 6) return shiftAll(s, V6_TO_V7, SAVE_VERSION);
  if (s.v === 5) return shiftAll(s, (i) => V6_TO_V7(V5_TO_V6(i)), SAVE_VERSION);
  if (s.v === 4) return shiftAll(s, (i) => V6_TO_V7(V5_TO_V6(V4_TO_V5(i))), SAVE_VERSION);
  if (s.v === 3) return shiftAll(s, (i) => V6_TO_V7(V5_TO_V6(V4_TO_V5(V3_TO_V4(i)))), SAVE_VERSION);
  if (s.v === 2) return shiftAll(s, (i) => V6_TO_V7(V5_TO_V6(V4_TO_V5(V3_TO_V4(V2_TO_V3(i))))), SAVE_VERSION);
  const map = (i) => V6_TO_V7(V5_TO_V6(V4_TO_V5(V1_TO_V2[Math.max(0, Math.min(V1_TO_V2.length - 1, i | 0))])));
  const completed = [];
  for (let i = 0; i < Math.min(s.unlocked ?? s.chamber, 15); i++) completed.push(map(i));
  // the old finale ended the game; in v2 it is level 3-6 and the story continues past it
  return { ...s, v: SAVE_VERSION, chamber: map(s.chamber), unlocked: map(s.unlocked ?? s.chamber), finished: false, checkpoint: null, completed };
}
export function loadSave() {
  let s = read(SAVE_KEY);
  if (!s || typeof s.chamber !== 'number') return null;
  if ((s.v || 1) < SAVE_VERSION) { s = migrate(s); write(SAVE_KEY, s); }
  return { v: SAVE_VERSION, chamber: s.chamber, unlocked: Math.max(s.unlocked ?? 0, s.chamber), checkpoint: s.checkpoint ?? null, finished: !!s.finished,
    secrets: uniq(s.secrets), logs: uniq(s.logs), completed: uniq(s.completed).sort((a, b) => a - b), playTime: s.playTime || 0 };
}
// Merges into the autosave. unlocked only grows; secrets and logs accumulate.
// an online co-op guest plays the host's levels: their own save is left alone
export const saveGuard = { off: false };
export function writeSave(data) {
  if (saveGuard.off) return;
  const prev = loadSave();
  const unlocked = Math.max(prev?.unlocked ?? 0, data.chamber ?? 0, data.unlocked ?? 0);
  write(SAVE_KEY, { ...prev, ...data, v: SAVE_VERSION, unlocked, completed: uniq([...(prev?.completed || []), ...(data.completed || [])]), secrets: uniq([...(prev?.secrets || []), ...(data.secrets || [])]), logs: uniq([...(prev?.logs || []), ...(data.logs || [])]) });
}
export function clearSave() { try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SLOT_KEY); } catch {} }

// Manual save slots (pause menu). Each slot stores a full snapshot of the autosave plus a label.
export function readSlots() { const s = read(SLOT_KEY); return Array.isArray(s) ? s.concat([null, null, null]).slice(0, 3) : [null, null, null]; }
export function writeSlot(i, data) { const s = readSlots(); s[i] = { ...data, savedAt: Date.now() }; write(SLOT_KEY, s); }
export function loadSlot(i) {
  const slot = readSlots()[i];
  if (!slot) return null;
  const prev = loadSave();
  write(SAVE_KEY, { ...migrate(slot), completed: uniq([...(prev?.completed || []), ...(migrate(slot).completed || [])]), unlocked: Math.max(prev?.unlocked ?? 0, migrate(slot).unlocked ?? 0), secrets: uniq([...(prev?.secrets || []), ...(slot.secrets || [])]), logs: uniq([...(prev?.logs || []), ...(slot.logs || [])]) });
  return loadSave();
}
