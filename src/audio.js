// Procedurally synthesised sound effects and ambience (WebAudio), plus recorded clips (playClipAt).
import { settings, onSettingsChange } from './settings.js';
import spawnVoiceUrl from './assets/audio/spawn-voice.mp3';

let ctx = null, master, sfxBus, ambBus, musicBus, noiseBuf;
const loops = new Map();

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  sfxBus = ctx.createGain();
  ambBus = ctx.createGain();
  musicBus = ctx.createGain();
  sfxBus.connect(master); ambBus.connect(master); musicBus.connect(master); master.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  applyVolumes();
  startAmbience();
  if (pendingMood) setMusic(pendingMood);
}
function applyVolumes() {
  if (!ctx) return;
  master.gain.value = settings.masterVolume;
  sfxBus.gain.value = settings.sfxVolume;
  ambBus.gain.value = settings.ambienceVolume * 0.5;
  musicBus.gain.value = (settings.musicVolume ?? 0.5) * 0.35;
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
  // mechanical clack of the emitter assembly cycling after each shot
  mechanism() { noise({ dur: 0.05, vol: 0.08, f: 2400, q: 3, delay: 0.03 }); tone({ type: 'square', f0: 210, f1: 140, dur: 0.06, vol: 0.04, delay: 0.05, filter: { type: 'lowpass', f: 1200 } }); noise({ dur: 0.04, vol: 0.05, f: 1600, q: 4, delay: 0.14 }); },
  portalOpen(which) { const b = which === 0 ? 1 : 0.8; tone({ f0: 220 * b, f1: 520 * b, dur: 0.35, vol: 0.12 }); noise({ dur: 0.3, vol: 0.06, f: 500, f1: 2000, delay: 0.02 }); },
  padLaunch() { noise({ dur: 0.35, vol: 0.16, f: 300, f1: 1800, q: 0.8 }); tone({ type: 'triangle', f0: 90, f1: 420, dur: 0.3, vol: 0.1 }); },
  invalidSurface() { tone({ type: 'square', f0: 260, f1: 180, dur: 0.09, vol: 0.05, filter: { type: 'lowpass', f: 1400 } }); tone({ type: 'square', f0: 180, f1: 120, dur: 0.12, vol: 0.05, delay: 0.1, filter: { type: 'lowpass', f: 1200 } }); },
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
  splat() { noise({ dur: 0.12, vol: 0.05, f: 500, f1: 200, q: 0.8 }); },
  bounce() { tone({ type: 'sine', f0: 220, f1: 660, dur: 0.22, vol: 0.12 }); noise({ dur: 0.1, vol: 0.05, f: 300, q: 0.7 }); },
  liftDoor() { noise({ dur: 0.7, vol: 0.06, f: 900, f1: 400, q: 1.2, attack: 0.05 }); tone({ type: 'sine', f0: 660, f1: 660, dur: 0.18, vol: 0.05 }); },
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
  // final boss: rising charge whine, bolt release, strut overload, facility power-down
  bossCharge() { tone({ type: 'sawtooth', f0: 180, f1: 1400, dur: 0.8, vol: 0.09, filter: { type: 'lowpass', f: 2600 } }); noise({ dur: 0.8, vol: 0.05, f: 600, f1: 4000, q: 2 }); },
  bossFire() { tone({ type: 'square', f0: 1200, f1: 200, dur: 0.22, vol: 0.09, filter: { type: 'lowpass', f: 3000 } }); noise({ dur: 0.18, vol: 0.1, f: 2400, f1: 600 }); },
  bossHit() { noise({ dur: 0.9, vol: 0.22, f: 1800, f1: 90, q: 0.7 }); tone({ type: 'sawtooth', f0: 520, f1: 60, dur: 0.9, vol: 0.1, filter: { type: 'lowpass', f: 1500 } }); },
  powerDown() { tone({ type: 'sawtooth', f0: 240, f1: 18, dur: 5, vol: 0.12, filter: { type: 'lowpass', f: 700 } }); noise({ dur: 4, vol: 0.08, f: 400, f1: 60, q: 0.6 }); },
  sentryDown() { tone({ type: 'triangle', f0: 600, f1: 90, dur: 0.6, vol: 0.06 }); },
  secret() { [523, 659, 784, 1047].forEach((f, i) => tone({ type: 'triangle', f0: f, f1: f, dur: 0.25, vol: 0.05, delay: i * 0.09 })); },
  voice(seed = 0, len = 1, robotic = 0) {
    // Original "voice" of the facility AI: soft vocoded blips, no recordings.
    if (!ctx) return;
    if (robotic) {
      const n = Math.min(18, Math.max(4, Math.round(len * 6)));
      for (let i = 0; i < n; i++) {
        const f = 150 + ((seed * 29 + i * 61) % 90);
        tone({ type: 'sawtooth', f0: f, f1: f * (0.85 + ((i * 5) % 4) * 0.1), dur: 0.07, vol: 0.03 * (0.6 + robotic), delay: i * 0.085, filter: { type: 'bandpass', f: 1100 + ((i * 3) % 4) * 250, q: 4 } });
      }
      return;
    }
    const n = Math.min(14, Math.max(3, Math.round(len * 5)));
    for (let i = 0; i < n; i++) {
      const f = 210 + ((seed * 37 + i * 53) % 120);
      tone({ type: 'triangle', f0: f, f1: f * (0.9 + ((i * 7) % 3) * 0.08), dur: 0.09, vol: 0.035, delay: i * 0.11, filter: { type: 'bandpass', f: 900, q: 1.5 } });
    }
  },
};

// ---------------------------------------------------------------- robotic voice layer
// Pages can't route speechSynthesis through WebAudio, so robotic characters get a synthesized
// layer that plays alongside their speech: a buzzy carrier through a formant band-pass with a
// ring-modulated shimmer, pulsed on every word (boundary events) and silenced when the line ends.
let robot = null;
// rough (0..1) adds a soft-clipping wave-shaper for a gravelly, slightly distorted edge.
function shaperCurve(k) {
  const n = 512, c = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = (1 + k) * x / (1 + k * Math.abs(x)); }
  return c;
}
export function robotVoiceStart({ amount = 0.6, pitch = 1, rough = 0 } = {}) {
  if (!ctx) return null;
  robotVoiceStop();
  const out = ctx.createGain(); out.gain.value = 0;
  if (rough > 0) {
    const ws = ctx.createWaveShaper(); ws.curve = shaperCurve(4 + rough * 40); ws.oversample = 'none';
    const post = ctx.createGain(); post.gain.value = 1 / (1 + rough * 1.5);
    out.connect(ws); ws.connect(post); post.connect(sfxBus);
  } else out.connect(sfxBus);
  const carrier = ctx.createOscillator(); carrier.type = 'sawtooth'; carrier.frequency.value = 118 * pitch;
  const ring = ctx.createOscillator(); ring.type = 'square'; ring.frequency.value = 47 * pitch;
  const ringGain = ctx.createGain(); ringGain.gain.value = 0;               // AM depth set below
  const mix = ctx.createGain(); mix.gain.value = 1;
  ring.connect(ringGain); ringGain.connect(mix.gain);                        // ring-mod shimmer
  const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 700; f1.Q.value = 5;
  const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1900; f2.Q.value = 7;
  carrier.connect(mix); mix.connect(f1); mix.connect(f2); f1.connect(out); f2.connect(out);
  ringGain.gain.value = 0.6 * amount;
  carrier.start(); ring.start();
  robot = { out, carrier, ring, f1, f2, amount, pitch, n: 0 };
  robotVoiceWord();
  return robot;
}
// A syllable-ish pulse with a small formant and pitch wobble, so the layer tracks the speech rhythm.
export function robotVoiceWord() {
  if (!robot || !ctx) return;
  const t = ctx.currentTime, r = robot, k = (r.n++ * 0.618) % 1;
  const v = 0.07 * r.amount * (settings.voiceVolume ?? 1);
  r.out.gain.cancelScheduledValues(t);
  r.out.gain.setTargetAtTime(v, t, 0.012);
  r.out.gain.setTargetAtTime(v * 0.35, t + 0.09, 0.05);
  r.f1.frequency.setTargetAtTime(520 + k * 520, t, 0.03);
  r.f2.frequency.setTargetAtTime(1500 + (1 - k) * 900, t, 0.03);
  r.carrier.frequency.setTargetAtTime(r.pitch * (112 + k * 26), t, 0.04);
}
export function robotVoiceStop() {
  if (!robot || !ctx) { robot = null; return; }
  const r = robot; robot = null;
  const t = ctx.currentTime;
  r.out.gain.cancelScheduledValues(t); r.out.gain.setTargetAtTime(0, t, 0.03);
  setTimeout(() => { try { r.carrier.stop(); r.ring.stop(); } catch {} r.out.disconnect(); }, 300);
}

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
  rumble: ['sawtooth', 34, 120], wind: ['noise', 260, 700], drip: ['noise', 2400, 5200],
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
// One-shot positional sounds for environmental details (drips, sparks, creaks, alarms): each runs
// through its own short-lived PannerNode at a world position.
function spatialBus(pos) {
  if (!ctx) return null;
  if (!ctx.createPanner || !pos) return sfxBus;
  const pan = ctx.createPanner(); pan.panningModel = 'equalpower'; pan.distanceModel = 'inverse';
  pan.refDistance = 2; pan.maxDistance = 40; pan.rolloffFactor = 1.1;
  if (pan.positionX) { pan.positionX.value = pos[0]; pan.positionY.value = pos[1]; pan.positionZ.value = pos[2]; } else pan.setPosition(...pos);
  pan.connect(sfxBus); setTimeout(() => { try { pan.disconnect(); } catch {} }, 3500);
  return pan;
}
export const sfxAt = {
  drip(pos) { const b = spatialBus(pos); if (!b) return; const f = 1300 + Math.random() * 1000; tone({ f0: f, f1: f * 0.42, dur: 0.08, vol: 0.05, bus: b }); },
  spark(pos) {
    const b = spatialBus(pos); if (!b) return;
    noise({ dur: 0.1, vol: 0.09, f: 5200, f1: 2200, q: 1.4, bus: b });
    noise({ dur: 0.05, vol: 0.07, f: 7000, q: 2, delay: 0.07, bus: b });
    tone({ type: 'square', f0: 60, f1: 60, dur: 0.22, vol: 0.02, bus: b, filter: { type: 'lowpass', f: 400 } });
  },
  creak(pos) {
    const b = spatialBus(pos); if (!b) return; const f = 70 + Math.random() * 50;
    tone({ type: 'sawtooth', f0: f, f1: f * 0.8, dur: 1.4, vol: 0.035, attack: 0.3, bus: b, filter: { type: 'lowpass', f: 320, q: 6 } });
    noise({ dur: 1.1, vol: 0.03, f: 180, f1: 120, q: 3, attack: 0.2, bus: b });
  },
  alarm(pos) {
    const b = spatialBus(pos); if (!b) return;
    for (let i = 0; i < 3; i++) { tone({ type: 'square', f0: 640, f1: 900, dur: 0.42, vol: 0.03, delay: i * 0.52, bus: b, filter: { type: 'lowpass', f: 1800 } }); }
  },
};

// Recorded clips (e.g. the voice recording in the spawn room), played once through a panner at a
// world position so they come from a speaker in the room and fade as you walk away.
const CLIPS = { spawnVoice: spawnVoiceUrl };
const clipBufs = new Map(), clips = new Set();
export function playClipAt(name, pos, { vol = 1, onEnd } = {}) {
  const url = CLIPS[name];
  if (!ctx || !url) { onEnd?.(); return null; }
  const h = { stopped: false, src: null, stop() { this.stopped = true; try { this.src?.stop(); } catch {} } };
  clips.add(h);
  const go = (buf) => {
    if (h.stopped) { clips.delete(h); return; }
    const src = ctx.createBufferSource(); src.buffer = buf; h.src = src;
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(g);
    if (ctx.createPanner && pos) {
      const pan = ctx.createPanner(); pan.panningModel = 'equalpower'; pan.distanceModel = 'inverse';
      pan.refDistance = 3; pan.maxDistance = 40; pan.rolloffFactor = 0.9;
      if (pan.positionX) { pan.positionX.value = pos[0]; pan.positionY.value = pos[1]; pan.positionZ.value = pos[2]; } else pan.setPosition(...pos);
      g.connect(pan); pan.connect(master);
    } else g.connect(master);
    src.onended = () => { clips.delete(h); if (!h.stopped) onEnd?.(); };
    src.start();
  };
  if (clipBufs.has(name)) go(clipBufs.get(name));
  else fetch(url).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)).then(buf => { clipBufs.set(name, buf); go(buf); })
    .catch(() => { clips.delete(h); onEnd?.(); });
  return h;
}
export function stopClips() { for (const h of clips) h.stop(); clips.clear(); }
export function stopLoops() {
  stopClips();
  for (const l of loops.values()) { try { l.o.stop(); l.g.disconnect(); } catch {} }
  loops.clear();
}

// ---------------------------------------------------------------- procedural music
// Original generative score: a slow pad walking a chord progression plus a sparse arpeggio, both
// derived from a per-area mood. Nothing is sampled; every note is synthesized at runtime.
const MOODS = {
  calm:       { root: 57, scale: [0, 2, 4, 7, 9], chords: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [4, 7, 11]], bar: 6, arp: 0.5, wave: 'triangle', cut: 1400 },
  nostalgic:  { root: 55, scale: [0, 2, 3, 7, 8], chords: [[0, 3, 7], [8, 12, 15], [5, 8, 12], [7, 10, 14]], bar: 7, arp: 0.35, wave: 'triangle', cut: 1100 },
  uneasy:     { root: 52, scale: [0, 1, 3, 6, 7], chords: [[0, 3, 6], [1, 5, 8], [0, 3, 7], [6, 9, 13]], bar: 8, arp: 0.25, wave: 'sawtooth', cut: 700 },
  industrial: { root: 45, scale: [0, 3, 5, 6, 7, 10], chords: [[0, 7, 10], [5, 12, 15], [3, 10, 13], [0, 6, 12]], bar: 4, arp: 0.6, wave: 'square', cut: 600 },
  tense:      { root: 50, scale: [0, 2, 3, 5, 7, 8], chords: [[0, 3, 7], [3, 7, 10], [8, 12, 15], [7, 11, 14]], bar: 5, arp: 0.55, wave: 'sawtooth', cut: 900 },
  finale:     { root: 48, scale: [0, 2, 3, 5, 7, 8, 10], chords: [[0, 3, 7], [8, 12, 15], [3, 7, 10], [10, 14, 17]], bar: 4, arp: 0.8, wave: 'sawtooth', cut: 1300 },
};
let pendingMood = null, music = null;
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
export function setMusic(mood) {
  pendingMood = mood;
  if (!ctx) return;
  if (music?.mood === mood) return;
  stopMusic();
  const M = MOODS[mood]; if (!M) return;
  const out = ctx.createGain(); out.gain.value = 0; out.connect(musicBus);
  out.gain.setTargetAtTime(1, ctx.currentTime, 2);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = M.cut; lp.connect(out);
  const voices = [0, 1, 2].map(() => { const o = ctx.createOscillator(); o.type = M.wave; const g = ctx.createGain(); g.gain.value = 0.05; o.connect(g); g.connect(lp); o.start(); return o; });
  let bar = 0;
  const step = () => {
    const ch = M.chords[bar % M.chords.length], t = ctx.currentTime;
    voices.forEach((o, i) => o.frequency.setTargetAtTime(midi(M.root + ch[i] - 12), t, 0.8));
    // arpeggio: a few soft plucks per bar drawn from the scale
    const notes = Math.round(M.bar * M.arp * 2);
    for (let k = 0; k < notes; k++) {
      if (Math.random() > 0.75) continue;
      const deg = M.scale[(Math.random() * M.scale.length) | 0] + (Math.random() < 0.3 ? 12 : 0);
      tone({ type: 'sine', f0: midi(M.root + 12 + deg), f1: midi(M.root + 12 + deg), dur: 1.2, vol: 0.05, attack: 0.01, delay: (k / notes) * M.bar, bus: out });
    }
    bar++;
  };
  step();
  const timer = setInterval(step, M.bar * 1000);
  music = { mood, out, voices, timer };
}
export function stopMusic() {
  if (!music) return;
  const m = music; music = null;
  clearInterval(m.timer);
  m.out.gain.setTargetAtTime(0, ctx.currentTime, 0.6);
  setTimeout(() => { m.voices.forEach(o => { try { o.stop(); } catch {} }); m.out.disconnect(); }, 2500);
}
