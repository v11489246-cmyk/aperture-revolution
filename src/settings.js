// Persistent player settings and save progress (localStorage).
const SETTINGS_KEY = 'ar.settings.v1';
const SAVE_KEY = 'ar.save.v1';

export const QUALITY_PRESETS = {
  low:    { renderScale: 0.7,  portalScale: 0.5,  recursion: 1, shadows: false, antialias: false, pixelRatioCap: 1, maxLights: 2 },
  medium: { renderScale: 0.85, portalScale: 0.65, recursion: 2, shadows: false, antialias: false, pixelRatioCap: 1, maxLights: 4 },
  high:   { renderScale: 1.0,  portalScale: 1.0,  recursion: 3, shadows: true,  antialias: true,  pixelRatioCap: 1.5, maxLights: 8 },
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

export function loadSave() {
  const s = read(SAVE_KEY);
  if (!s || typeof s.chamber !== 'number') return null;
  return { chamber: s.chamber, unlocked: Math.max(s.unlocked ?? 0, s.chamber), checkpoint: s.checkpoint ?? null, finished: !!s.finished };
}
export function writeSave(data) {
  const prev = loadSave();
  const unlocked = Math.max(prev?.unlocked ?? 0, data.chamber, data.unlocked ?? 0);
  write(SAVE_KEY, { ...prev, ...data, unlocked });
}
export function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch {} }
