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
  subtitleSize: 'medium',
  voice: true,          // synthesized speech placeholder for dialogue (Web Speech API)
  voiceRate: 1.0,
  musicVolume: 0.5,
  deviceModel: 'supplied',
  roboticVoice: true,   // synthesized robotic layer under LANTERN, PELL and the Directorate
};

function read(key) {
  try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full or blocked */ }
}

export const settings = { ...DEFAULTS, ...(read(SETTINGS_KEY) || {}) };
if (!QUALITY_PRESETS[settings.quality]) settings.quality = 'low';

const listeners = new Set();
export function onSettingsChange(fn) { listeners.add(fn); }
export function saveSettings() {
  write(SETTINGS_KEY, settings);
  listeners.forEach(fn => fn(settings));
}
export function quality() { return QUALITY_PRESETS[settings.quality]; }

const uniq = (a) => [...new Set(a || [])];
export function loadSave() {
  const s = read(SAVE_KEY);
  if (!s || typeof s.chamber !== 'number') return null;
  return { chamber: s.chamber, unlocked: Math.max(s.unlocked ?? 0, s.chamber), checkpoint: s.checkpoint ?? null, finished: !!s.finished,
    secrets: uniq(s.secrets), logs: uniq(s.logs), playTime: s.playTime || 0 };
}
// Merges into the autosave. unlocked only grows; secrets and logs accumulate.
export function writeSave(data) {
  const prev = loadSave();
  const unlocked = Math.max(prev?.unlocked ?? 0, data.chamber ?? 0, data.unlocked ?? 0);
  write(SAVE_KEY, { ...prev, ...data, unlocked, secrets: uniq([...(prev?.secrets || []), ...(data.secrets || [])]), logs: uniq([...(prev?.logs || []), ...(data.logs || [])]) });
}
export function clearSave() { try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SLOT_KEY); } catch {} }

// Manual save slots (pause menu). Each slot stores a full snapshot of the autosave plus a label.
export function readSlots() { const s = read(SLOT_KEY); return Array.isArray(s) ? s.concat([null, null, null]).slice(0, 3) : [null, null, null]; }
export function writeSlot(i, data) { const s = readSlots(); s[i] = { ...data, savedAt: Date.now() }; write(SLOT_KEY, s); }
export function loadSlot(i) {
  const slot = readSlots()[i];
  if (!slot) return null;
  const prev = loadSave();
  write(SAVE_KEY, { ...slot, unlocked: Math.max(prev?.unlocked ?? 0, slot.unlocked ?? 0), secrets: uniq([...(prev?.secrets || []), ...(slot.secrets || [])]), logs: uniq([...(prev?.logs || []), ...(slot.logs || [])]) });
  return loadSave();
}
