// Procedurally synthesised sound effects and ambience (WebAudio, no sample files).
import { settings, onSettingsChange } from './settings.js';

let ctx = null, master, sfxBus, ambBus, noiseBuf;
const loops = new Map();

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  sfxBus = ctx.createGain();
  ambBus = ctx.createGain();
  sfxBus.connect(master); ambBus.connect(master); master.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  applyVolumes();
  startAmbience();
}
function applyVolumes() {
  if (!ctx) return;
  master.gain.value = settings.masterVolume;
  sfxBus.gain.value = settings.sfxVolume;
  ambBus.gain.value = settings.ambienceVolume * 0.5;
}
onSettingsChange(applyVolumes);

function env(gainNode, t, a, peak, dur) {
  const g = gainNode.gain;
  g.setValueAtTime(0.0001, t);
  g.exponentialRampToValueAtTime(peak, t + a);
  g.exponentialRampToValueAtTime(0.0001, t + dur);
}
function tone({ type = 'sine', f0 = 440, f1 = f0, dur = 0.2, vol = 0.2, attack = 0.005, delay = 0, bus = sfxBus, filter = null }) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  const g = ctx.createGain(); env(g, t, attack, vol, dur);
  let node = o;
  if (filter) { const f = ctx.createBiquadFilter(); f.type = filter.type; f.frequency.value = filter.f; f.Q.value = filter.q ?? 1; o.connect(f); node = f; }
  node.connect(g); g.connect(bus);
  o.start(t); o.stop(t + dur + 0.05);
}
function noise({ dur = 0.2, vol = 0.2, f = 1200, f1 = f, q = 1, type = 'bandpass', attack = 0.005, delay = 0, bus = sfxBus }) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const fl = ctx.createBiquadFilter(); fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  const g = ctx.createGain(); env(g, t, attack, vol, dur);
  s.connect(fl); fl.connect(g); g.connect(bus);
  s.start(t, Math.random()); s.stop(t + dur + 0.05);
}

export const sfx = {
  shoot(which) { const b = which === 0 ? 1 : 0.75; tone({ type: 'sawtooth', f0: 900 * b, f1: 260 * b, dur: 0.18, vol: 0.12, filter: { type: 'lowpass', f: 2400 } }); noise({ dur: 0.12, vol: 0.12, f: 3000, f1: 800 }); },
  portalOpen(which) { const b = which === 0 ? 1 : 0.8; tone({ f0: 220 * b, f1: 520 * b, dur: 0.35, vol: 0.12 }); noise({ dur: 0.3, vol: 0.06, f: 500, f1: 2000, delay: 0.02 }); },
  fizzle() { noise({ dur: 0.35, vol: 0.18, f: 4000, f1: 300, q: 4 }); tone({ type: 'square', f0: 160, f1: 60, dur: 0.25, vol: 0.05 }); },
  enterPortal() { noise({ dur: 0.4, vol: 0.12, f: 300, f1: 1800, q: 0.7 }); tone({ f0: 140, f1: 330, dur: 0.35, vol: 0.08 }); },
  jump() { noise({ dur: 0.08, vol: 0.05, f: 700, type: 'lowpass' }); },
  land(strength = 1) { noise({ dur: 0.12, vol: Math.min(0.25, 0.06 * strength), f: 260, type: 'lowpass' }); },
  step() { noise({ dur: 0.05, vol: 0.035, f: 900 + Math.random() * 400, q: 2 }); },
  buttonDown() { tone({ type: 'square', f0: 330, f1: 330, dur: 0.12, vol: 0.06, filter: { type: 'lowpass', f: 1500 } }); tone({ type: 'square', f0: 495, f1: 495, dur: 0.15, vol: 0.06, delay: 0.1, filter: { type: 'lowpass', f: 1500 } }); },
  buttonUp() { tone({ type: 'square', f0: 495, f1: 495, dur: 0.1, vol: 0.05, filter: { type: 'lowpass', f: 1500 } }); tone({ type: 'square', f0: 330, f1: 330, dur: 0.14, vol: 0.05, delay: 0.09, filter: { type: 'lowpass', f: 1500 } }); },
  door(open) { noise({ dur: 0.8, vol: 0.1, f: open ? 200 : 400, f1: open ? 500 : 150, q: 0.8 }); tone({ type: 'triangle', f0: open ? 80 : 120, f1: open ? 120 : 70, dur: 0.7, vol: 0.08 }); },
  pickup() { tone({ f0: 300, f1: 600, dur: 0.12, vol: 0.06 }); },
  drop() { tone({ f0: 500, f1: 250, dur: 0.12, vol: 0.05 }); },
  denied() { tone({ type: 'square', f0: 140, f1: 140, dur: 0.12, vol: 0.05, filter: { type: 'lowpass', f: 900 } }); },
  hurt() { noise({ dur: 0.15, vol: 0.12, f: 2000, q: 3 }); },
  death() { tone({ type: 'sawtooth', f0: 300, f1: 40, dur: 1.2, vol: 0.12, filter: { type: 'lowpass', f: 900 } }); },
  dissolve() { noise({ dur: 0.9, vol: 0.14, f: 6000, f1: 400, q: 6 }); },
  checkpoint() { tone({ f0: 660, f1: 660, dur: 0.12, vol: 0.06 }); tone({ f0: 990, f1: 990, dur: 0.2, vol: 0.06, delay: 0.12 }); },
  activate() { tone({ f0: 440, f1: 880, dur: 0.25, vol: 0.06 }); },
  deactivate() { tone({ f0: 660, f1: 330, dur: 0.25, vol: 0.05 }); },
  elevator() { noise({ dur: 2.5, vol: 0.08, f: 120, f1: 300, q: 0.5, attack: 0.5 }); tone({ type: 'triangle', f0: 55, f1: 70, dur: 2.5, vol: 0.1, attack: 0.4 }); },
  click() { tone({ type: 'square', f0: 1200, f1: 900, dur: 0.04, vol: 0.05, filter: { type: 'lowpass', f: 3000 } }); },
  tick() { tone({ type: 'square', f0: 1800, f1: 1800, dur: 0.025, vol: 0.035, filter: { type: 'bandpass', f: 1800, q: 4 } }); },
  lock() { noise({ dur: 0.15, vol: 0.14, f: 1400, f1: 500, q: 2 }); tone({ type: 'square', f0: 120, f1: 90, dur: 0.18, vol: 0.06, delay: 0.05, filter: { type: 'lowpass', f: 800 } }); },
  orbLaunch() { tone({ f0: 200, f1: 900, dur: 0.3, vol: 0.08 }); noise({ dur: 0.25, vol: 0.06, f: 900, f1: 3000 }); },
  orbBounce() { tone({ f0: 700, f1: 420, dur: 0.12, vol: 0.06 }); },
  orbExplode() { noise({ dur: 0.6, vol: 0.18, f: 2500, f1: 120, q: 0.8 }); tone({ type: 'sawtooth', f0: 400, f1: 50, dur: 0.5, vol: 0.06, filter: { type: 'lowpass', f: 1200 } }); },
  orbCatch() { tone({ f0: 330, f1: 660, dur: 0.4, vol: 0.07 }); tone({ f0: 495, f1: 990, dur: 0.4, vol: 0.05, delay: 0.12 }); },
  sentryAlert() { tone({ type: 'square', f0: 880, f1: 880, dur: 0.08, vol: 0.05, filter: { type: 'lowpass', f: 2000 } }); tone({ type: 'square', f0: 1320, f1: 1320, dur: 0.1, vol: 0.05, delay: 0.1, filter: { type: 'lowpass', f: 2000 } }); },
  sentryShot() { noise({ dur: 0.05, vol: 0.12, f: 2600, q: 1.5 }); },
  sentryDown() { tone({ type: 'triangle', f0: 600, f1: 90, dur: 0.6, vol: 0.06 }); },
  secret() { [523, 659, 784, 1047].forEach((f, i) => tone({ type: 'triangle', f0: f, f1: f, dur: 0.25, vol: 0.05, delay: i * 0.09 })); },
  voice(seed = 0, len = 1) {
    // Original "voice" of the facility AI: soft vocoded blips, no recordings.
    if (!ctx) return;
    const n = Math.min(14, Math.max(3, Math.round(len * 5)));
    for (let i = 0; i < n; i++) {
      const f = 210 + ((seed * 37 + i * 53) % 120);
      tone({ type: 'triangle', f0: f, f1: f * (0.9 + ((i * 7) % 3) * 0.08), dur: 0.09, vol: 0.035, delay: i * 0.11, filter: { type: 'bandpass', f: 900, q: 1.5 } });
    }
  },
};

function startAmbience() {
  // Low facility hum: two detuned oscillators through a slow-moving low-pass filter.
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 220; f.Q.value = 2;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.05;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 90; lfo.connect(lfoGain); lfoGain.connect(f.frequency); lfo.start();
  const g = ctx.createGain(); g.gain.value = 0.25;
  for (const fr of [55, 55.4, 110.3]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.connect(f); o.start(); }
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const nf = ctx.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = 400;
  const ng = ctx.createGain(); ng.gain.value = 0.08; s.connect(nf); nf.connect(ng); ng.connect(ambBus); s.start();
  f.connect(g); g.connect(ambBus);
}

// Positional-ish looping hums (laser, bridge, purge field). Volume set each frame by distance.
export function loopVolume(id, kind, vol) {
  if (!ctx) return;
  let l = loops.get(id);
  if (!l) {
    const g = ctx.createGain(); g.gain.value = 0; g.connect(sfxBus);
    const o = ctx.createOscillator();
    if (kind === 'laser') { o.type = 'sawtooth'; o.frequency.value = 180; }
    else if (kind === 'field') { o.type = 'triangle'; o.frequency.value = 520; }
    else { o.type = 'sine'; o.frequency.value = 240; }
    const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = kind === 'laser' ? 700 : 900;
    o.connect(fl); fl.connect(g); o.start();
    l = { g, o }; loops.set(id, l);
  }
  l.g.gain.setTargetAtTime(Math.max(0, vol) * 0.05, ctx.currentTime, 0.08);
}
// True spatial loops: an oscillator through a PannerNode positioned in world space. The listener
// follows the camera (setListener). vol is a 0..1 activity level; distance falloff is the panner's.
const LOOP_KINDS = {
  laser: ['sawtooth', 180, 700], field: ['triangle', 520, 900], bridge: ['sine', 240, 900],
  motor: ['sawtooth', 70, 300], funnel: ['triangle', 110, 600], orb: ['sine', 420, 1600], fan: ['sawtooth', 48, 220],
  hum: ['sine', 60, 200], steam: ['noise', 900, 2500],
};
export function loopAt(id, kind, pos, vol) {
  if (!ctx) return;
  let l = loops.get(id);
  if (!l) {
    const [type, freq, cut] = LOOP_KINDS[kind] || LOOP_KINDS.bridge;
    const g = ctx.createGain(); g.gain.value = 0;
    let src;
    if (type === 'noise') { src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true; }
    else { src = ctx.createOscillator(); src.type = type; src.frequency.value = freq; }
    const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = cut;
    let pan = null;
    if (ctx.createPanner) {
      pan = ctx.createPanner(); pan.panningModel = 'equalpower'; pan.distanceModel = 'inverse';
      pan.refDistance = 2; pan.maxDistance = 40; pan.rolloffFactor = 1.2;
    }
    src.connect(fl); fl.connect(g);
    if (pan) { g.connect(pan); pan.connect(sfxBus); } else g.connect(sfxBus);
    src.start();
    l = { g, o: src, pan }; loops.set(id, l);
  }
  if (l.pan && pos) {
    if (l.pan.positionX) { l.pan.positionX.value = pos.x; l.pan.positionY.value = pos.y; l.pan.positionZ.value = pos.z; }
    else l.pan.setPosition(pos.x, pos.y, pos.z);
  }
  // the panner already attenuates with distance; keep a soft gate so silent loops cost nothing audible
  l.g.gain.setTargetAtTime(vol > 0 ? Math.min(1, vol * 2) * 0.06 : 0, ctx.currentTime, 0.08);
}
export function setListener(pos, fwd, up) {
  if (!ctx) return;
  const L = ctx.listener;
  if (L.positionX) {
    L.positionX.value = pos.x; L.positionY.value = pos.y; L.positionZ.value = pos.z;
    L.forwardX.value = fwd.x; L.forwardY.value = fwd.y; L.forwardZ.value = fwd.z;
    L.upX.value = up.x; L.upY.value = up.y; L.upZ.value = up.z;
  } else { L.setPosition(pos.x, pos.y, pos.z); L.setOrientation(fwd.x, fwd.y, fwd.z, up.x, up.y, up.z); }
}
export function stopLoops() {
  for (const l of loops.values()) { try { l.o.stop(); l.g.disconnect(); } catch {} }
  loops.clear();
}
