// Procedural positional audio. Every sound in the game is synthesised at load
// time into AudioBuffers (no external sound files), then played through HRTF
// panners so monsters, doors, machines and players are heard in 3D.
import * as THREE from 'three';

const SR = 22050;
const TAU = Math.PI * 2;

function noiseGen(seed = 1) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) / 4294967295) * 2 - 1; }; }
function makeBuffer(ctx, dur, fn, channels = 1) {
  const len = Math.max(1, Math.floor(dur * SR));
  const buf = ctx.createBuffer(channels, len, SR);
  for (let c = 0; c < channels; c++) {
    const d = buf.getChannelData(c);
    const st = { lp: 0, lp2: 0, hp: 0, ph: 0, ph2: 0, n: noiseGen(17 + c * 31) };
    for (let i = 0; i < len; i++) d[i] = fn(i / SR, st, i, len);
    // normalize to avoid clipping
    let peak = 0; for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(d[i]));
    if (peak > 0.95) for (let i = 0; i < len; i++) d[i] *= 0.95 / peak;
  }
  return buf;
}
const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d));
const lp = (st, key, x, k) => (st[key] += (x - st[key]) * k);

// Sound recipes ----------------------------------------------------------------
const RECIPES = {
  impact_concrete: [0.25, (t, s) => lp(s, 'lp', s.n(), 0.25) * env(t, 0.002, 0.045) * 1.6 + Math.sin(TAU * 70 * t) * env(t, 0.001, 0.05) * 0.8],
  impact_metal: [0.6, (t, s) => (Math.sin(TAU * 420 * t) * 0.4 + Math.sin(TAU * 1130 * t) * 0.25 + Math.sin(TAU * 2310 * t) * 0.12) * env(t, 0.001, 0.12) + s.n() * env(t, 0.001, 0.01) * 0.6],
  impact_wood: [0.3, (t, s) => (Math.sin(TAU * 180 * t) * 0.6 + lp(s, 'lp', s.n(), 0.4) * 0.6) * env(t, 0.001, 0.04)],
  splash: [1.1, (t, s) => { const x = s.n(); const b = lp(s, 'lp', x, 0.3) - lp(s, 'lp2', x, 0.02); return b * (env(t, 0.01, 0.22) * 1.6 + 0.4 * env(Math.max(0, t - 0.25), 0.01, 0.3) * (Math.sin(TAU * 7 * t) > 0 ? 1 : 0.4)); }],
  water_lap: [2.0, (t, s) => { const x = lp(s, 'lp', s.n(), 0.05); return x * (0.5 + 0.5 * Math.sin(TAU * 0.9 * t)) * 1.5 * Math.min(1, t * 4, (2 - t) * 4); }],
  whoosh: [0.35, (t, s) => { const k = 0.05 + 0.3 * Math.sin(Math.PI * t / 0.35); return (lp(s, 'lp', s.n(), k) - lp(s, 'lp2', s.n(), 0.01)) * Math.sin(Math.PI * t / 0.35) * 1.5; }],
  grab: [0.12, (t, s) => lp(s, 'lp', s.n(), 0.5) * env(t, 0.001, 0.025) + Math.sin(TAU * 240 * t) * env(t, 0.001, 0.02) * 0.3],
  scrape: [0.4, (t, s) => (s.n() - lp(s, 'lp', s.n(), 0.1)) * 0.5 * Math.sin(Math.PI * t / 0.4) * (0.6 + 0.4 * Math.sin(TAU * 31 * t))],
  pick_hit: [0.5, (t, s) => (Math.sin(TAU * 1650 * t) * 0.35 + Math.sin(TAU * 2470 * t) * 0.2) * env(t, 0.001, 0.08) + lp(s, 'lp', s.n(), 0.35) * env(t, 0.001, 0.06) * 1.3],
  rock_break: [0.9, (t, s) => { let g = 0; for (let k = 0; k < 6; k++) { const tt = t - k * 0.07; if (tt > 0) g += env(tt, 0.001, 0.05); } return lp(s, 'lp', s.n(), 0.2) * (g * 1.1 + env(t, 0.002, 0.25) * 0.8) + Math.sin(TAU * 55 * t) * env(t, 0.002, 0.15) * 0.7; }],
  pickup: [0.18, (t) => Math.sin(TAU * (600 + 900 * t / 0.18) * t) * env(t, 0.002, 0.07) * 0.6],
  stash: [0.3, (t, s) => (s.n() * 0.4) * (Math.sin(TAU * 40 * t) > 0 ? 1 : 0.2) * env(t, 0.01, 0.1) + Math.sin(TAU * 300 * t) * env(t, 0.002, 0.05) * 0.2],
  coin: [0.5, (t) => (Math.sin(TAU * 1318 * t) * env(t, 0.001, 0.1) + (t > 0.08 ? Math.sin(TAU * 1760 * t) * env(t - 0.08, 0.001, 0.18) : 0)) * 0.5],
  grind: [2.0, (t, s) => { const x = s.n(); return (lp(s, 'lp', x, 0.15) * 0.8 + Math.sign(Math.sin(TAU * 47 * t)) * 0.12 + Math.sin(TAU * 94 * t + Math.sin(TAU * 3 * t) * 2) * 0.25) * Math.min(1, t * 8, (2 - t) * 8); }],
  door_open: [1.6, (t, s) => { const hiss = (s.n() - lp(s, 'lp', s.n(), 0.08)) * env(t, 0.01, 0.25) * 0.8; const motor = Math.sin(TAU * (90 + 30 * t) * t) * 0.35 * Math.min(1, t * 6) * Math.max(0, 1 - t / 1.6); return hiss + motor + (Math.sin(TAU * 140 * t) > 0.9 ? 0.15 : 0) * motor; }],
  door_slam: [1.2, (t, s) => lp(s, 'lp', s.n(), 0.12) * env(t, 0.002, 0.2) * 1.8 + Math.sin(TAU * 48 * t) * env(t, 0.002, 0.35) + Math.sin(TAU * 310 * t) * env(t, 0.002, 0.3) * 0.25],
  klaxon: [1.0, (t) => (t % 0.5 < 0.35 ? Math.sign(Math.sin(TAU * (t % 0.5 < 0.17 ? 620 : 480) * t)) * 0.25 : 0)],
  beep: [0.12, (t) => Math.sin(TAU * 1400 * t) * env(t, 0.002, 0.05) * 0.5],
  denied: [0.4, (t) => Math.sign(Math.sin(TAU * 150 * t)) * 0.25 * (t < 0.15 || (t > 0.2 && t < 0.35) ? 1 : 0)],
  hum: [2.0, (t, s) => (Math.sin(TAU * 60 * t) * 0.3 + Math.sin(TAU * 120 * t) * 0.15 + lp(s, 'lp', s.n(), 0.02) * 0.3)],
  vent: [2.0, (t, s) => lp(s, 'lp', s.n(), 0.04) * 1.6 * Math.min(1, t * 4, (2 - t) * 4)],
  drip: [0.3, (t) => Math.sin(TAU * (1800 - 2600 * t) * t) * env(t, 0.001, 0.03) * 0.5],
  drone: [6.0, (t, s) => { const fade = Math.min(1, t * 2, (6 - t) * 2); return (Math.sin(TAU * 41 * t) * 0.25 + Math.sin(TAU * 41.7 * t) * 0.25 + Math.sin(TAU * 61.5 * t + Math.sin(TAU * 0.2 * t) * 3) * 0.12 + lp(s, 'lp', s.n(), 0.01) * 0.5) * fade; }],
  distant_bang: [2.5, (t, s) => lp(s, 'lp', s.n(), 0.03) * env(t, 0.01, 0.6) * 3 + Math.sin(TAU * 35 * t) * env(t, 0.01, 0.5) * 0.6],
  breath: [2.6, (t, s) => { const ph = t / 2.6; const a = ph < 0.4 ? Math.sin(Math.PI * ph / 0.4) : ph > 0.5 && ph < 0.95 ? Math.sin(Math.PI * (ph - 0.5) / 0.45) * 0.8 : 0; return (lp(s, 'lp', s.n(), 0.12) - lp(s, 'lp2', s.n(), 0.01)) * a * 2.2 + Math.sin(TAU * 85 * t) * a * 0.08; }],
  scream: [1.4, (t, s) => { const f = 380 + 260 * Math.sin(TAU * 5.5 * t) + 500 * t; return (Math.sin(TAU * f * t + Math.sin(TAU * 31 * t) * 4) * 0.5 + s.n() * 0.35) * env(t, 0.05, 0.6); }],
  creak: [0.9, (t, s) => Math.sign(Math.sin(TAU * (32 + 18 * Math.sin(TAU * 1.5 * t)) * t)) * lp(s, 'lp', s.n() * 0.5 + 0.5, 0.3) * 0.5 * Math.sin(Math.PI * t / 0.9)],
  gurgle: [1.6, (t, s) => { const b = Math.sin(TAU * (60 + 40 * Math.sin(TAU * 7 * t)) * t) * (Math.sin(TAU * 9 * t) > 0.3 ? 1 : 0.2); return (b * 0.4 + lp(s, 'lp', s.n(), 0.06) * 0.8) * Math.min(1, t * 5, (1.6 - t) * 3); }],
  lunge: [1.0, (t, s) => (lp(s, 'lp', s.n(), 0.2) * 1.4 + Math.sin(TAU * (140 - 80 * t) * t) * 0.6) * env(t, 0.01, 0.35)],
  roar: [2.0, (t, s) => { const f = 70 + 25 * Math.sin(TAU * 2 * t); const a = Math.min(1, t * 6) * Math.max(0, 1 - t / 2); return (Math.sin(TAU * f * t) * 0.5 + Math.sign(Math.sin(TAU * f * 1.5 * t)) * 0.15 + lp(s, 'lp', s.n(), 0.2) * 0.9) * a * (0.7 + 0.3 * Math.sin(TAU * 13 * t)); }],
  stomp: [0.45, (t, s) => Math.sin(TAU * (60 - 30 * t) * t) * env(t, 0.002, 0.12) * 1.2 + lp(s, 'lp', s.n(), 0.1) * env(t, 0.002, 0.06)],
  screech: [0.9, (t, s) => (Math.sin(TAU * (1900 + 900 * Math.sin(TAU * 17 * t)) * t) * 0.35 + s.n() * 0.25) * env(t, 0.02, 0.3)],
  click: [0.08, (t, s) => s.n() * env(t, 0.0005, 0.006) + Math.sin(TAU * 3200 * t) * env(t, 0.0005, 0.01) * 0.5],
  chitter: [0.8, (t, s) => { const k = Math.floor(t / 0.045); const tt = t - k * 0.045; return (s.n() * env(tt, 0.0005, 0.006) + Math.sin(TAU * (2800 + (k % 3) * 400) * tt) * env(tt, 0.0005, 0.01) * 0.4) * (k % 4 === 3 ? 0.2 : 1); }],
  transform: [1.4, (t, s) => { const f = 90 + 600 * Math.pow(t / 1.4, 2); return (Math.sin(TAU * f * t + Math.sin(TAU * 23 * t) * 6) * 0.35 + (lp(s, 'lp', s.n(), 0.3) - lp(s, 'lp2', s.n(), 0.02)) * 0.8) * Math.sin(Math.PI * t / 1.4); }],
  sonar: [1.6, (t) => (Math.sin(TAU * 880 * t) * 0.5 + Math.sin(TAU * 1320 * t) * 0.15) * env(t, 0.003, 0.35) + (t > 0.5 ? Math.sin(TAU * 880 * t) * env(t - 0.5, 0.003, 0.5) * 0.18 : 0)],
  heartbeat: [0.9, (t) => (Math.sin(TAU * 52 * t) * env(t, 0.005, 0.06) + (t > 0.22 ? Math.sin(TAU * 46 * t) * env(t - 0.22, 0.005, 0.08) * 0.7 : 0)) * 1.2],
  stinger: [2.0, (t, s) => { let v = 0; for (const f of [233, 247, 311, 466]) v += Math.sign(Math.sin(TAU * f * t * (1 + 0.01 * Math.sin(TAU * 6 * t)))) * 0.08; return (v + s.n() * 0.2 * env(t, 0.001, 0.1)) * env(t, 0.005, 0.8); }],
  infect: [1.5, (t, s) => { const f = 220 - 140 * t; return (Math.sin(TAU * f * t) * 0.4 + Math.sin(TAU * f * 1.06 * t) * 0.4 + lp(s, 'lp', s.n(), 0.1) * 0.8) * env(t, 0.01, 0.6); }],
  eliminated: [1.2, (t) => (Math.sin(TAU * (440 - 300 * t) * t) * 0.4) * env(t, 0.01, 0.5)],
  victory: [2.2, (t) => { const notes = [523, 659, 784, 1046]; const k = Math.min(3, Math.floor(t / 0.18)); const tt = t - k * 0.18; return (Math.sin(TAU * notes[k] * t) * 0.3 + Math.sin(TAU * notes[k] * 2 * t) * 0.08) * env(tt, 0.005, k === 3 ? 0.8 : 0.15); }],
  defeat: [2.4, (t) => { const notes = [392, 330, 262, 196]; const k = Math.min(3, Math.floor(t / 0.3)); const tt = t - k * 0.3; return Math.sign(Math.sin(TAU * notes[k] * t)) * 0.12 * env(tt, 0.005, k === 3 ? 1.0 : 0.25); }],
  ui: [0.08, (t) => Math.sin(TAU * 900 * t) * env(t, 0.001, 0.025) * 0.5],
  ui_hover: [0.04, (t) => Math.sin(TAU * (1800 - t * 8000) * t) * env(t, 0.001, 0.012) * 0.25],
  ui_press: [0.14, (t, s) => (Math.sin(TAU * 520 * t) * 0.6 + Math.sin(TAU * 1040 * t) * 0.3) * env(t, 0.001, 0.05) * 0.6 + (s.n() - lp(s, 'lp', s.n(), 0.2)) * env(t, 0.0005, 0.006) * 0.5],
  count: [0.2, (t) => Math.sin(TAU * 660 * t) * env(t, 0.002, 0.08) * 0.6],
  go: [0.6, (t) => Math.sin(TAU * 990 * t) * env(t, 0.002, 0.25) * 0.6],
  spark: [0.25, (t, s) => (s.n() - lp(s, 'lp', s.n(), 0.3)) * env(t, 0.001, 0.03) * (Math.random() < 0.3 ? 1 : 0.4)],
  steam: [2.0, (t, s) => { const n = s.n(); return (n - lp(s, 'lp', n, 0.35)) * (0.55 + 0.25 * Math.sin(TAU * 3.1 * t) + 0.2 * Math.sin(TAU * 7.3 * t)) * 0.9 * Math.min(1, t * 4, (2 - t) * 4); }],
  buzz: [1.0, (t, s) => (Math.sign(Math.sin(TAU * 120 * t)) * 0.12 + Math.sin(TAU * 240 * t) * 0.1 + (s.n() - lp(s, 'lp', s.n(), 0.5)) * 0.04) * Math.min(1, t * 10, (1 - t) * 10)],
  machinery: [2.4, (t, s) => { const ph = (t * 2.5) % 1; return lp(s, 'lp', s.n(), 0.05) * 0.5 + (Math.sin(TAU * 95 * t) * 0.3 + lp(s, 'lp2', s.n(), 0.3) * 0.7) * Math.exp(-ph * 14) * 0.9 + Math.sin(TAU * 50 * t) * 0.15; }],
  pipe_knock: [1.4, (t, s) => { let v = 0; for (const [d, f] of [[0, 210], [0.18, 190], [0.5, 230]]) if (t > d) v += Math.sin(TAU * f * (t - d)) * env(t - d, 0.001, 0.06) * 0.6 + s.n() * env(t - d, 0.001, 0.008) * 0.4; return v; }],
  groan: [3.0, (t, s) => { const f = 55 + 25 * Math.sin(TAU * 0.4 * t) + 8 * Math.sin(TAU * 3 * t); return (Math.sin(TAU * f * t + lp(s, 'lp', s.n(), 0.02) * 8) * 0.5 + lp(s, 'lp2', s.n(), 0.04) * 0.6) * Math.sin(Math.PI * t / 3); }],
  footstep_ape: [0.15, (t, s) => lp(s, 'lp', s.n(), 0.18) * env(t, 0.002, 0.03) * 1.2],
};

export class AudioSystem {
  constructor() {
    this.ctx = null; this.buffers = {}; this.ready = false;
    this.listenerPos = new THREE.Vector3();
    this.masterVolume = 0.9; this.voiceVolume = 1;
  }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC({ latencyHint: 'interactive' });
    this.master = this.ctx.createGain(); this.master.gain.value = this.masterVolume;
    const comp = this.ctx.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 6;
    this.master.connect(comp); comp.connect(this.ctx.destination);
    this.sfx = this.ctx.createGain(); this.sfx.connect(this.master);
    // shared room reverb: sfx -> convolver -> wet gain -> master; impulse per space
    this.verb = this.ctx.createConvolver(); this.verbWet = this.ctx.createGain(); this.verbWet.gain.value = 0;
    this.sfx.connect(this.verb); this.verb.connect(this.verbWet); this.verbWet.connect(this.master);
    this.irCache = {}; this.setReverb(this.pendingVerb || 'room');
    this.voiceBus = this.ctx.createGain(); this.voiceBus.gain.value = this.voiceVolume; this.voiceBus.connect(this.master);
    for (const [name, [dur, fn]] of Object.entries(RECIPES)) this.buffers[name] = makeBuffer(this.ctx, dur, fn);
    this.ready = true;
  }
  // Room acoustics presets: decay seconds, wet level, damping (higher = darker tail)
  setReverb(preset) {
    const P = { room: [0.6, 0.12, 0.5], hall: [1.8, 0.22, 0.35], cave: [3.2, 0.3, 0.55], tunnel: [1.4, 0.26, 0.3], water: [2.4, 0.28, 0.6], open: [0.4, 0.05, 0.6] }[preset] || [0.6, 0.12, 0.5];
    if (!this.ctx) { this.pendingVerb = preset; return; }
    if (this.verbPreset === preset) return;
    this.verbPreset = preset;
    const key = preset;
    if (!this.irCache[key]) {
      const [dec, , damp] = P, sr = this.ctx.sampleRate, n = Math.floor(sr * dec);
      const b = this.ctx.createBuffer(2, n, sr);
      for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lpv = 0; for (let i = 0; i < n; i++) { const t = i / sr; lpv += ((Math.random() * 2 - 1) - lpv) * (1 - damp * Math.min(1, t / dec + 0.2)); d[i] = lpv * Math.pow(1 - i / n, 2.2) * (i < sr * 0.012 ? 0.3 : 1); } }
      this.irCache[key] = b;
    }
    this.verb.buffer = this.irCache[key];
    this.verbWet.gain.setTargetAtTime(P[1], this.ctx.currentTime, 0.3);
  }
  setMaster(v) { this.masterVolume = v; if (this.master) this.master.gain.value = v; }
  setVoiceVolume(v) { this.voiceVolume = v; if (this.voiceBus) this.voiceBus.gain.value = v; }

  updateListener(camera) {
    if (!this.ready) return;
    const m = camera.matrixWorld;
    const p = new THREE.Vector3().setFromMatrixPosition(m);
    const f = new THREE.Vector3(0, 0, -1).transformDirection(m);
    const u = new THREE.Vector3(0, 1, 0).transformDirection(m);
    this.listenerPos.copy(p);
    const L = this.ctx.listener, t = this.ctx.currentTime;
    if (L.positionX) {
      L.positionX.setValueAtTime(p.x, t); L.positionY.setValueAtTime(p.y, t); L.positionZ.setValueAtTime(p.z, t);
      L.forwardX.setValueAtTime(f.x, t); L.forwardY.setValueAtTime(f.y, t); L.forwardZ.setValueAtTime(f.z, t);
      L.upX.setValueAtTime(u.x, t); L.upY.setValueAtTime(u.y, t); L.upZ.setValueAtTime(u.z, t);
    } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z); }
  }

  makePanner(pos, ref = 1.5, rolloff = 1.3, maxD = 60) {
    const pn = this.ctx.createPanner();
    pn.panningModel = 'HRTF'; pn.distanceModel = 'inverse';
    pn.refDistance = ref; pn.rolloffFactor = rolloff; pn.maxDistance = maxD;
    setPannerPos(pn, pos, this.ctx);
    return pn;
  }

  // One-shot. opts: pos (Vector3|null for 2D), vol, rate, ref
  play(name, opts = {}) {
    if (!this.ready) return null;
    const buf = this.buffers[name]; if (!buf) return null;
    if (opts.pos && this.listenerPos.distanceTo(opts.pos) > (opts.maxDist || 45)) return null;
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    src.playbackRate.value = (opts.rate || 1) * (opts.jitter ? 1 + (Math.random() - 0.5) * opts.jitter : 1);
    const g = this.ctx.createGain(); g.gain.value = opts.vol ?? 1;
    src.connect(g);
    if (opts.pos) { const pn = this.makePanner(opts.pos, opts.ref || 1.5, opts.rolloff || 1.3); g.connect(pn); pn.connect(this.sfx); }
    else g.connect(this.sfx);
    src.start(this.ctx.currentTime + (opts.delay || 0));
    return src;
  }

  // Looping positional emitter
  loop(name, opts = {}) {
    if (!this.ready) return new NullLoop();
    const src = this.ctx.createBufferSource(); src.buffer = this.buffers[name]; src.loop = true;
    src.playbackRate.value = opts.rate || 1;
    const g = this.ctx.createGain(); g.gain.value = opts.vol ?? 1;
    src.connect(g);
    let pn = null;
    if (opts.pos) { pn = this.makePanner(opts.pos, opts.ref || 2, opts.rolloff || 1.4); g.connect(pn); pn.connect(this.sfx); } else g.connect(this.sfx);
    src.start(this.ctx.currentTime + Math.random() * 0.5);
    const ctx = this.ctx;
    return {
      setPos(p) { if (pn) setPannerPos(pn, p, ctx); },
      setVol(v) { g.gain.setTargetAtTime(v, ctx.currentTime, 0.05); },
      setRate(r) { src.playbackRate.setTargetAtTime(r, ctx.currentTime, 0.1); },
      stop() { try { src.stop(); } catch { } src.disconnect(); },
    };
  }
}
class NullLoop { setPos() { } setVol() { } setRate() { } stop() { } }
function setPannerPos(pn, p, ctx) {
  if (pn.positionX) { pn.positionX.setValueAtTime(p.x, ctx.currentTime); pn.positionY.setValueAtTime(p.y, ctx.currentTime); pn.positionZ.setValueAtTime(p.z, ctx.currentTime); }
  else pn.setPosition(p.x, p.y, p.z);
}

export const audio = new AudioSystem();
