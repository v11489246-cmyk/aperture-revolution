// Aperture Revolution — game bootstrap, main loop, chamber flow, UI and save system.
import { diff } from './difficulty.js';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import './style.css';
import { settings, saveSettings, quality, loadSave, writeSave, clearSave, readSlots, writeSlot, loadSlot } from './settings.js';
import { initAudio, sfx, stopLoops, setListener, setMusic, robotVoiceStart, robotVoiceWord, robotVoiceStop, playClipAt } from './audio.js';
import { makeTextures, themeTextures } from './textures.js';
import { materials } from './assets/materials.js';
import { theme as themeDef } from './themes.js';
import { DamageFX } from './ambience.js';
import { AmbientParticles } from './fx.js';
import { animateModels } from './assets/models.js';
import { loadLibrary, usesLibrary } from './library.js';
import { GameWorld, makeMaterials } from './world.js';
import { PortalSystem, PORTAL_COLORS, PW, PH } from './portals.js';
import { Player } from './player.js';
import { VR } from './vr.js';
import { Coop } from './coop.js';
import { CHAMBERS, CHAPTERS, SECRET_IDS, LOG_IDS } from './levels/index.js';
import { buildChamber } from './levels/interpreter.js';
import { LINES, SPEAKERS, LOG_TEXT } from './story.js';
import { makeDeviceModel, LaserEmitter } from './props.js';
import { Input, ACTIONS, bindings, setBinding, resetBindings, labelFor } from './input.js';
import { WeaponAnimator, makeMuzzleFlash } from './weapon.js';
import { EyeDisplay, EYE_PALETTES } from './companion.js';

const STEP = 1 / 60;
const $ = (s) => document.querySelector(s);
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _c = new THREE.Color();

// Subtitled dialogue queue. Lines are strings (KESTREL) or [speakerId, text]. Voices are placeholders:
// the Web Speech API reads the line when available and enabled, otherwise tonal blips play.
// Prefer a clear English synthesized voice when the browser offers one.
let _voice;
function pickVoice() {
  if (_voice !== undefined) return _voice;
  const vs = window.speechSynthesis?.getVoices?.() || [];
  if (!vs.length) return null;               // voices load asynchronously; try again next line
  _voice = vs.find(v => /^en/i.test(v.lang) && /google|natural|enhanced/i.test(v.name)) || vs.find(v => /^en/i.test(v.lang)) || null;
  return _voice;
}
const MOODS_GLITCH = (c) => (c.mood === 'stunned' ? 0.6 : c.mood === 'dying' ? 0.4 : 0);
// Per-speaker voice choice: a speaker may ask for a language variant and name hints
// (KESTREL prefers a British-English male voice). Falls back to any English voice.
const _voices = new Map();
function voiceFor(sp) {
  const key = (sp.lang || '') + (sp.voiceHint || '');
  if (_voices.has(key)) return _voices.get(key);
  const vs = window.speechSynthesis?.getVoices?.() || [];
  if (!vs.length) return null;
  let v = null;
  if (sp.lang) {
    let local = vs.filter(x => x.lang?.replace('_', '-').toLowerCase().startsWith(sp.lang.toLowerCase()));
    if (sp.female) {
      // a woman's voice in the asked-for accent, else any English one, else whatever is there
      const fem = (list) => list.filter(x => !MALE_VOICE.test(x.name) || /female|woman/i.test(x.name));
      local = fem(local).length ? fem(local) : fem(vs.filter(x => /^en/i.test(x.lang))).length ? fem(vs.filter(x => /^en/i.test(x.lang))) : local;
    }
    const hints = (sp.voiceHint || '').split('|').filter(Boolean);
    // score: natural/neural voices sound most human; then the earliest name hint that matches
    const score = (x) => {
      let s = 0;
      if (sp.human && /natural|neural|online|enhanced|premium|wavenet/i.test(x.name)) s += 10;
      const i = hints.findIndex(h => new RegExp(h, 'i').test(x.name));
      if (i >= 0) s += 5 * (1 - i / hints.length) + 1;
      if (sp.human && /espeak|robot|compact|novelty/i.test(x.name)) s -= 8;
      return s;
    };
    v = local.slice().sort((a, b) => score(b) - score(a))[0] || null;
  }
  v ||= pickVoice();
  _voices.set(key, v);
  return v;
}
// Human speakers (KESTREL) change their delivery with the mood of the line, like a person would:
// pitch and speed multipliers, plus a little variation from line to line.
const PROSODY = {
  neutral: [1, 1], confident: [1, 1.02], boast: [1.04, 0.97], excited: [1.1, 1.12], surprised: [1.14, 1.08],
  scared: [1.12, 1.16], embarrassed: [0.96, 0.94], suspicious: [0.94, 0.92], sad: [0.9, 0.86],
  hostile: [0.9, 0.98], furious: [0.86, 1.1], stunned: [0.95, 0.84], dying: [0.84, 0.78],
  // Evelyn's registers: clipped and level, firm, wry, tired, quick, and (rarely) kind
  cold: [0.98, 0.95], stern: [0.95, 0.93], dry: [0.97, 0.9], weary: [0.93, 0.86], urgent: [1.06, 1.12], warm: [1.03, 0.92],
};
// names of common male system voices: a `female` speaker never gets one while another voice exists
const MALE_VOICE = /\b(male|man|guy|ryan|thomas|daniel|george|arthur|oliver|david|mark|james|fred|alex|tom|aaron|christopher|eric|roger|andrew|brian|liam|william|reed|rocco|ralph|albert|bruce|eddy|grandpa|junior|steffan|guy|davis|tony|jason)\b/i;
// Lines may start with a mood tag, e.g. '[boast] Watch and learn.' The tag sets KESTREL's mood.
const MOOD_TAG = /^\[([a-z]+)\]\s*/;
// Characters call the device's openings "portals" (the owner's wording): every spoken line, subtitle and log
// passes through this, keeping the case ("Aperture" -> "Portal", "APERTURES" -> "PORTALS") and fixing
// "an aperture" -> "a portal". The game's title is not a line and is left alone.
export function portalWord(text) {
  if (typeof text !== 'string') return text;
  const keep = (src, word) => (src === src.toUpperCase() ? word.toUpperCase() : src[0] === src[0].toUpperCase() ? word[0].toUpperCase() + word.slice(1) : word);
  return text
    .replace(/\b(an)(\s+)(aperture)/gi, (m, a, sp, w) => keep(a, 'a') + sp + keep(w, 'portal'))
    .replace(/\baperture(s?)\b/gi, (m, pl) => keep(m, 'portal' + pl));
}
const _hv1 = new THREE.Vector3(), _hv2 = new THREE.Vector3();
class Dialogue {
  constructor(game) { this.game = game; this.queue = []; this.timer = 0; this.current = null; this.el = $('#subtitle'); }
  play(key, onDone) {
    const lines = LINES[key];
    if (!lines) { onDone?.(); return; }
    lines.forEach((l, i) => {
      let [who, text] = Array.isArray(l) ? l : ['kestrel', l];
      const m = MOOD_TAG.exec(text); let mood = null;
      if (m) { mood = m[1]; text = text.slice(m[0].length); }
      text = portalWord(text);
      this.queue.push({ text, who, key, mood, done: i === lines.length - 1 ? onDone : null });
    });
    if (!this.current) this.next();
  }
  next() {
    if (this.current?.done) this.current.done();
    const prevCore = this.current && this.game.coreFor(SPEAKERS[this.current.who]);
    if (prevCore && !this.queue.length) prevCore.setMood(prevCore.baseMood);
    if (this.current) this.stopVoice();
    this.current = this.queue.shift() || null;
    if (!this.current) { this.el.classList.remove('on'); return; }
    const sp = SPEAKERS[this.current.who] || SPEAKERS.kestrel;
    const core = this.game.coreFor(sp);
    if (core) core.setMood(this.current.mood || (sp.mood || 'neutral'), 0);
    this.timer = Math.max(2.6, this.current.text.length * 0.058) / Math.max(0.5, settings.voiceRate || 1);
    const name = this.el.querySelector('.speaker');
    name.textContent = sp.name; name.style.color = sp.color;
    this.el.querySelector('.text').textContent = this.current.text;
    this.el.dataset.size = settings.subtitleSize || 'medium';
    this.el.classList.toggle('on', settings.subtitles);
    this.speak(this.current.text, sp);
  }
  speak(text, sp) {
    const synth = window.speechSynthesis;
    if (settings.voice && synth && window.SpeechSynthesisUtterance) {
      try {
        const u = new SpeechSynthesisUtterance(text);
        const cp = sp.core ? (settings.corePitch ?? 1) : 1, cr = sp.core ? (settings.coreRough ?? 1) : 1;
        const pr = sp.human ? (PROSODY[this.current?.mood || sp.mood] || PROSODY.neutral) : [1, 1];
        const jitter = sp.human ? 1 + (Math.random() - 0.5) * 0.05 : 1;
        u.pitch = Math.min(2, sp.pitch * cp * pr[0] * jitter); u.rate = Math.min(2, sp.rate * (settings.voiceRate || 1) * pr[1]);
        u.volume = settings.masterVolume * (settings.sfxVolume ?? 1);
        const v = voiceFor(sp); if (v) u.voice = v;
        // human speakers are clean by default; the roughness slider above its middle adds a machine edge back
        const extra = sp.human ? Math.max(0, cr - 1) : 0;
        const robo = (settings.roboticVoice ?? true) ? Math.min(1, (sp.robot || 0) + extra * 0.35) : 0;
        const rough = sp.human ? extra * 0.4 : Math.min(1, (sp.rough || 0) * cr);
        if (robo) {
          u.onstart = () => robotVoiceStart({ amount: robo, pitch: sp.pitch * cp, rough, carrier: sp.carrier });
          u.onboundary = (e) => { if (!e.name || e.name === 'word') robotVoiceWord(); };
        }
        this.speaking = true;
        synth.speak(u);
        // speech usually runs longer than the reading timer: hold the line until it ends
        this.timer = Math.max(this.timer, 1.5);
        u.onend = u.onerror = () => { robotVoiceStop(); this.speaking = false; if (this.current && this.current.text === text) this.timer = Math.min(this.timer, 0.6); };
        return;
      } catch { /* fall back to blips */ }
    }
    sfx.voice(text.length, text.length / 40, (settings.roboticVoice ?? true) ? (sp.robot || 0) : 0);
  }
  stopVoice() { robotVoiceStop(); this.speaking = false; try { window.speechSynthesis?.cancel(); } catch {} }
  // One random line from a pool, only when nothing else is being said; cooldown per pool.
  bark(key, cooldown = 12) {
    // after the betrayal the friendly pools are wrong: WREN answers when she is with you, otherwise
    // a hostile KESTREL gets its own variant of the pool
    const g = this.game, hostile = g.companion && /hostile|furious/.test(g.companion.baseMood);
    if (g.wren && LINES[key + '_wren'] && (!hostile || Math.random() < 0.6)) key += '_wren';
    else if (hostile && LINES[key + '_hostile']) key += '_hostile';
    else if (hostile && /^bark_/.test(key)) return false;
    const pool = LINES[key]; if (!pool || this.current) return false;
    const now = performance.now() / 1000; this.cool ||= {};
    if (now < (this.cool[key] || 0)) return false;
    this.cool[key] = now + cooldown;
    const l = pool[Math.floor(Math.random() * pool.length)];
    let [who, text] = Array.isArray(l) ? l : ['kestrel', l];
    const m = MOOD_TAG.exec(text); let mood = null;
    if (m) { mood = m[1]; text = text.slice(m[0].length); }
    this.queue.push({ text, who, key, mood }); this.next();
    return true;
  }
  update(dt) { if (this.current && (this.timer -= dt) <= 0) this.next(); }
  skip() { if (this.current) this.next(); }
  clear() { this.stopVoice(); this.queue = []; this.current = null; this.el.classList.remove('on'); }
}

let _dot = null;
function dotTexture() {
  if (_dot) return _dot;
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d'), grd = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.4, 'rgba(255,255,255,0.8)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 32, 32);
  return (_dot = new THREE.CanvasTexture(c));
}

class Effects {
  constructor(game) { this.game = game; this.items = []; this.geo = new THREE.RingGeometry(0.2, 0.32, 24); }
  spark(point, normal, color) {
    const m = new THREE.Mesh(this.geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.position.copy(point).addScaledVector(normal || _v.set(0, 1, 0), 0.03);
    m.lookAt(m.position.clone().add(normal || new THREE.Vector3(0, 1, 0)));
    this.game.world.scene.add(m);
    this.items.push({ m, t: 0 });
  }
  // short-lived additive particle burst (sparks, orb impacts); one Points object per burst
  burst(point, normal, color, count = 10) {
    const n = Math.min(count, 24), pos = new Float32Array(n * 3), vel = [];
    const nrm = normal || _v.set(0, 1, 0);
    for (let i = 0; i < n; i++) {
      pos.set([point.x, point.y, point.z], i * 3);
      const d = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().addScaledVector(nrm, 0.8).normalize();
      vel.push(d.multiplyScalar(2 + Math.random() * 3));
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color, size: 0.07, map: dotTexture(), alphaTest: 0.01, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const m = new THREE.Points(geo, mat); m.frustumCulled = false;
    this.game.world.scene.add(m);
    this.items.push({ m, t: 0, vel, points: true });
  }
  // Energy shot: a bright bolt with a flickering, tapering trail and two spinning field rings races
  // from the muzzle to the hit point (~70 m/s), then sparks on impact (no ring on the wall).
  shot(from, to, color, normal) {
    const dir = to.clone().sub(from), dist = dir.length(); if (dist < 0.05) return;
    dir.divideScalar(dist);
    const col = new THREE.Color(color);
    const g = new THREE.Group(); g.position.copy(from);
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const add = (o) => { o.frustumCulled = false; g.add(o); return o; };
    const trailMat = new THREE.ShaderMaterial({
      uniforms: { color: { value: col }, time: { value: 0 }, fade: { value: 1 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 color; uniform float time; uniform float fade; varying vec2 vUv;
        void main(){ float head = pow(vUv.y, 1.6); float bands = 0.55 + 0.45 * sin(vUv.y * 40.0 - time * 60.0 + vUv.x * 12.566);
          float edge = 1.0 - abs(vUv.x - 0.5) * 0.6; float a = head * bands * edge * fade;
          gl_FragColor = vec4(mix(color, vec3(1.0), head * 0.5) * a * 1.6, a); }`,
    });
    const trailGeo = new THREE.CylinderGeometry(0.03, 0.09, 1, 10, 1, true); trailGeo.translate(0, -0.5, 0);   // tip at the origin, tail down -Y
    const trail = add(new THREE.Mesh(trailGeo, trailMat));
    const dot = dotTexture();
    const halo = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
    halo.scale.setScalar(0.55);
    const core = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
    core.scale.setScalar(0.2);
    const ringMat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const ringGeo = new THREE.TorusGeometry(0.16, 0.012, 4, 20); ringGeo.rotateX(Math.PI / 2);
    const rings = [add(new THREE.Mesh(ringGeo, ringMat)), add(new THREE.Mesh(ringGeo, ringMat))];
    this.game.world.scene.add(g);
    this.items.push({ shot: true, g, trail, trailMat, halo, core, rings, ringMat, ringGeo, trailGeo, from: from.clone(), dir, dist, d: 0, t: 0, done: -1, to: to.clone(), normal, color });
  }
  updateShot(it, dt) {
    const SPEED = 70, TRAIL = 3.2;
    it.t += dt;
    it.trailMat.uniforms.time.value = it.t;
    if (it.done < 0) {
      it.d = Math.min(it.dist, it.d + SPEED * dt);
      it.g.position.copy(it.from).addScaledVector(it.dir, it.d);
      if (it.d >= it.dist) { it.done = 0; it.rings.forEach(r => { r.visible = false; }); this.burst(it.to, it.normal, it.color, 14); }
    } else it.done += dt;
    // the trail stretches out behind the bolt (never past the muzzle), then drains into the impact
    const len = Math.max(0.01, Math.min(TRAIL, it.d) * (it.done < 0 ? 1 : Math.max(0, 1 - it.done / 0.14)));
    it.trail.scale.set(1, len, 1);
    const k = it.done < 0 ? 1 : Math.max(0, 1 - it.done / 0.18);
    it.trailMat.uniforms.fade.value = k;
    it.halo.material.opacity = k; it.core.material.opacity = k; it.ringMat.opacity = 0.85 * k;
    it.halo.scale.setScalar(0.5 + Math.sin(it.t * 50) * 0.08);
    it.rings.forEach((r, i) => {
      const ph = it.t * 22 + i * Math.PI;
      r.position.y = -0.25 - i * 0.35 - (Math.sin(ph) * 0.5 + 0.5) * 0.3;
      r.rotation.y = ph; r.rotation.x = Math.sin(ph * 0.7) * 0.4;
      r.scale.setScalar(1 + 0.4 * Math.sin(ph * 1.3 + i));
    });
    if (it.done > 0.2) {
      it.g.parent?.remove(it.g);
      it.trailGeo.dispose(); it.ringGeo.dispose(); it.trailMat.dispose(); it.ringMat.dispose(); it.halo.material.dispose(); it.core.material.dispose();
      return false;
    }
    return true;
  }
  update(dt) {
    this.items = this.items.filter(it => {
      if (it.shot) return this.updateShot(it, dt);
      if (it.points) {
        it.t += dt;
        const a = it.m.geometry.attributes.position;
        for (let i = 0; i < it.vel.length; i++) { it.vel[i].y -= 9 * dt; a.setXYZ(i, a.getX(i) + it.vel[i].x * dt, a.getY(i) + it.vel[i].y * dt, a.getZ(i) + it.vel[i].z * dt); }
        a.needsUpdate = true;
        it.m.material.opacity = Math.max(0, 1 - it.t / 0.6);
        if (it.t > 0.6) { it.m.parent?.remove(it.m); it.m.geometry.dispose(); it.m.material.dispose(); return false; }
        return true;
      }
      it.t += dt;
      it.m.scale.setScalar(1 + it.t * 6);
      it.m.material.opacity = Math.max(0, 1 - it.t / 0.4);
      if (it.t > 0.4) { it.m.parent?.remove(it.m); it.m.material.dispose(); return false; }
      return true;
    });
  }
}

class Game {
  constructor() {
    this.R = RAPIER;
    this.sfx = sfx;
    this.state = 'loading';
    this.input = new Input();
    this.jumpQueued = false;
    this.cubes = []; this.receivers = []; this.companion = null;
    this.held = null;
    this.chamber = 0;
    this.acc = 0; this.fireCooldown = 0;
    this.hurtLevel = 0;
    this.fps = { frames: 0, t: 0 };
    this.recoil = 0; this.lastFired = 0; this.heldRot = 0;
  }

  async init() {
    await RAPIER.init();
    const q = quality();
    this.renderer = new THREE.WebGLRenderer({ antialias: q.antialias, powerPreference: 'high-performance', stencil: false });
    this.renderer.autoClear = false;
    this.renderer.localClippingEnabled = true;
    // Low-memory devices can lose the GPU context (tab switching, memory pressure). Pause with a
    // notice instead of freezing; when the context returns, reload into the autosave.
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      if (this.state === 'playing') this.pause();
      const el = $('#loading');
      el.innerHTML = '<div style="max-width:520px;text-align:center;line-height:1.6">The graphics device was reset.<br><small>Waiting for it to come back… Your progress is saved.</small></div>';
      el.classList.remove('hidden');
    });
    this.renderer.domElement.addEventListener('webglcontextrestored', () => location.reload());
    this.renderer.shadowMap.enabled = q.shadows;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    $('#app').appendChild(this.renderer.domElement);
    this.camera = new THREE.PerspectiveCamera(settings.fov, innerWidth / innerHeight, 0.05, 300);
    this.applyQuality();

    this.textures = makeTextures();
    this.bridgeTex = makeBridgeTexture();
    this.materials = makeMaterials(this.textures);
    this.fieldMaterial = makeFieldMaterial();
    this.coolantMaterial = new THREE.MeshLambertMaterial({ color: 0x2fb7a0, emissive: 0x0c4f44, transparent: true, opacity: 0.85 });
    this.portals = new PortalSystem(this);
    this.player = new Player(this);
    this.dialogue = new Dialogue(this);
    this.effects = new Effects(this);
    this.chambers = CHAMBERS;
    this.hooks = {
      filterContactPair: (h1, h2) => {
        const m1 = this.world.getMeta(h1), m2 = this.world.getMeta(h2);
        if (m1?.kind === 'cube' && !this.cubeCollides(m1.owner, h2, m2)) return null;
        if (m2?.kind === 'cube' && !this.cubeCollides(m2.owner, h1, m1)) return null;
        return RAPIER.SolverFlags.COMPUTE_IMPULSE;
      },
      filterIntersectionPair: () => true,
    };
    this.setupViewmodel();
    this.vr = new VR(this);
    this.coop = new Coop(this);
    this.bindInput();
    this.bindUI();
    addEventListener('resize', () => this.applyQuality());
    window.__game = this; // handy for debugging from the console
    $('#loading').classList.add('hidden');
    this.showTitle();
    this.last = performance.now();
    // the renderer's loop (requestAnimationFrame on a screen, the headset's frames in VR)
    this.renderer.setAnimationLoop(t => this.frame(t));
  }

  cubeCollides(cube, otherHandle, otherMeta) {
    if (otherMeta?.kind === 'player' && this.held === cube) return false;
    return this.portals.collides(cube, otherHandle);
  }

  applyQuality() {
    const q = quality();
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, q.pixelRatioCap) * q.renderScale);
    this.renderer.setSize(innerWidth, innerHeight);
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.fov = settings.fov;
    this.camera.updateProjectionMatrix();
    if (this.vmCam) { this.vmCam.aspect = this.camera.aspect; this.vmCam.updateProjectionMatrix(); }
    if (this.renderer.shadowMap.enabled !== q.shadows) {
      this.renderer.shadowMap.enabled = q.shadows;
      this.world?.scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); });
      if (this.keyLight) this.keyLight.castShadow = q.shadows;
    }
  }

  setupViewmodel() {
    this.vmScene = new THREE.Scene();
    this.vmCam = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.01, 10);
    this.vmScene.add(new THREE.HemisphereLight(0xffffff, 0x3a4652, 1.5));
    const d = new THREE.DirectionalLight(0xffffff, 2.0); d.position.set(1.2, 1.6, 1.4); this.vmScene.add(d);
    const rim = new THREE.DirectionalLight(0xbfe4ff, 1.1); rim.position.set(-1.5, 0.6, -1.2); this.vmScene.add(rim);
    // this.device is a wrapper the viewmodel animation moves; its child is either the procedural
    // rig (fallback, always available immediately) or the user-supplied device model once loaded.
    this.device = new THREE.Group();
    this.device.position.set(0.24, -0.22, -0.5);
    this.vmScene.add(this.device);
    const rig = makeDeviceModel();
    rig.scale.setScalar(0.75); rig.rotation.y = 0.06;
    this.device.add(rig);
    this.coil = rig.getObjectByName('coil');
    this.barrel = rig.getObjectByName('barrel');
    this.muzzle = new THREE.Vector3(0, 0, -0.26);
    this.flashSprite = makeMuzzleFlash();
    this.device.add(this.flashSprite);
    if (settings.deviceModel !== 'original') loadDeviceModel().then(m => {
      if (!m) return;
      this.device.remove(rig);
      this.device.add(m.root);
      this.coil = { material: m.glow };
      this.barrel = m.barrel; this.muzzle.copy(m.muzzle);
      if (m.pbr) this.hdDevice = m.root;   // pedestals show this model too
      // PBR metal needs something to reflect: a small generated room environment, viewmodel only
      if (m.pbr) import('three/examples/jsm/environments/RoomEnvironment.js').then(({ RoomEnvironment }) => {
        const pm = new THREE.PMREMGenerator(this.renderer);
        this.vmScene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
        pm.dispose();
      });
    });
    this.weapon = new WeaponAnimator();
    this.sway = new THREE.Vector2();
    // EVELYN after the 3-6 swap: a little blue-eyed screen clipped to the side of the rig
    this.rigCore = makeRigCore(); this.rigCore.visible = false; this.device.add(this.rigCore);
  }
  setRigCore(on) { this.rigCoreOn = !!on; }
  updateRigCore(dt) {
    const rc = this.rigCore; rc.visible = !!this.rigCoreOn && this.player.hasGun;
    if (!rc.visible) return;
    const sp = this.dialogue.current && SPEAKERS[this.dialogue.current.who];
    const talking = sp?.core === 'directorate' && this.dialogue.speaking;
    const s = rc.userData.eye.state; rc.userData.t = (rc.userData.t || 0) + dt;
    const t = rc.userData.t; s.lx = Math.sin(t * 0.7) * 0.5; s.ly = -0.2 + Math.sin(t * 0.43) * 0.3;
    s.open = (t % 4.3) < 0.12 ? 0.1 : 0.85;
    s.bright = talking ? 1 + 0.4 * Math.abs(Math.sin(t * 17)) : 0.9;
    rc.userData.eye.update(dt);
  }

  // ------------------------------------------------------------ input
  bindInput() {
    const canvas = this.renderer.domElement;
    const inp = this.input;
    const gameKeys = new Set(['Space', 'ControlLeft', 'ControlRight', 'ShiftLeft', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Tab']);
    // Controller buttons (and the headset browser's back gesture) can send "back", which would close the
    // tab or the Quest app mid-game. Keep a guard entry in the history: "back" lands on it, the game
    // pauses (outside VR) and the guard goes back up. On the title screen "back" works as usual.
    this.armBackGuard = () => { if (history.state?.arGuard) return; try { history.pushState({ arGuard: true }, ''); } catch {} };
    addEventListener('popstate', () => {
      if (this.state === 'title' || this.state === 'loading') return;
      this.armBackGuard();
      if (this.state === 'playing' && !this.vr?.presenting) this.pause();
    });
    addEventListener('beforeunload', (e) => { if (this.state === 'playing' || this.state === 'paused') { e.preventDefault(); e.returnValue = ''; } });
    document.addEventListener('keydown', (e) => {
      if (/^(BrowserBack|GoBack|BrowserForward)$/.test(e.key) || /^(BrowserBack|BrowserForward)$/.test(e.code)) { e.preventDefault(); e.stopPropagation(); return; }
      if (e.target?.tagName === 'INPUT' && e.target.type === 'text' || e.target?.id === 'coop-join-code') return;   // typing a room code
      if (inp.capture) { e.preventDefault(); if (e.code !== 'Escape') inp.press(e.code); else { inp.capture = null; $('#bind-capture').textContent = ''; this.renderBindings(); } return; }
      if (this.state === 'paused' && (e.code === 'KeyP' || e.code === 'Escape') && $('#settings').classList.contains('hidden') && !e.repeat) { this.resume(); return; }
      if (this.state !== 'playing') return;
      if (gameKeys.has(e.code) || e.ctrlKey) e.preventDefault();
      if (e.code === 'Escape' && !e.repeat) { if (document.pointerLockElement) document.exitPointerLock(); this.pause(); return; }
      if (!e.repeat) inp.press(e.code);
    });
    document.addEventListener('keyup', (e) => inp.release(e.code));
    addEventListener('blur', () => inp.clear());
    document.addEventListener('mousemove', (e) => {
      if (this.state !== 'playing' || document.pointerLockElement !== canvas) return;
      const mx = THREE.MathUtils.clamp(e.movementX, -200, 200), my = THREE.MathUtils.clamp(e.movementY, -200, 200);
      this.player.look(mx, my);
      this.sway.x += mx * 0.0004; this.sway.y += my * 0.0004;
    });
    document.addEventListener('mousedown', (e) => {
      if (inp.capture && e.target.closest('#settings')) { e.preventDefault(); inp.press('Mouse' + e.button); return; }
      if (this.state !== 'playing' || e.target !== canvas) return;
      if (document.pointerLockElement !== canvas) { this.lockPointer(); return; }
      inp.press('Mouse' + e.button);
    });
    document.addEventListener('mouseup', (e) => inp.release('Mouse' + e.button));
    addEventListener('wheel', (e) => {
      const code = e.deltaY < 0 ? 'WheelUp' : 'WheelDown';
      if (inp.capture) { inp.press(code); return; }
      if (this.state === 'playing') { inp.press(code); inp.release(code); }
    }, { passive: true });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement !== canvas && this.state === 'playing' && !this.vr?.presenting) this.pause();
    });
  }
  lockPointer() {
    if (this.vr?.presenting) return;
    const c = this.renderer.domElement;
    try { const p = c.requestPointerLock(); if (p?.catch) p.catch(() => {}); } catch { /* ignored */ }
  }
  // Discrete actions, handled once per frame so short presses are never missed.
  processActions() {
    const inp = this.input;
    if (inp.pressed('pause')) { if (document.pointerLockElement) document.exitPointerLock(); this.pause(); return; }
    if (this.lockInput) { for (const a of ['jump', 'use', 'portal0', 'portal1', 'rotL', 'rotR', 'throw']) inp.pressed(a); if (inp.pressed('skip')) this.dialogue.skip(); return; }
    if (inp.pressed('jump')) this.jumpQueued = true;
    if (inp.pressed('use')) this.use();
    if (inp.pressed('reset')) this.killPlayer('reset', true);
    if (inp.pressed('skip')) this.dialogue.skip();
    if (inp.pressed('throw')) this.throwHeld();
    if (inp.pressed('rotL')) this.rotateHeld(1);
    if (inp.pressed('rotR')) this.rotateHeld(-1);
    if (this.player.hasGun) {
      if (inp.pressed('portal0')) this.fire(0);
      if (inp.pressed('portal1')) this.fire(1);
    } else { inp.pressed('portal0'); inp.pressed('portal1'); }
  }
  inputSnapshot() {
    const i = this.input;
    const s = {
      forward: i.held('forward'), back: i.held('back'), left: i.held('left'), right: i.held('right'),
      crouch: i.held('crouch'), sprint: i.held('sprint'), jumpPressed: this.jumpQueued,
      axis: this.vr?.presenting ? this.vr.axis : null,
    };
    if (this.lockInput) s.axis = null;
    if (this.lockInput) for (const k in s) s[k] = false;   // elevator rides and cutscenes
    this.jumpQueued = false;
    return s;
  }

  // ------------------------------------------------------------ UI
  bindUI() {
    document.body.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-act]');
      if (!b) return;
      initAudio();
      this.uiAction(b.dataset.act, b);
    });
    const form = $('#settings-form');
    const sync = () => {
      for (const el of form.elements) {
        if (!el.name) continue;
        if (el.type === 'checkbox') el.checked = !!settings[el.name];
        else el.value = settings[el.name];
        const out = el.parentElement.querySelector('output');
        if (out) out.textContent = el.name === 'fov' ? settings.fov + '°' : (+settings[el.name]).toFixed(2);
      }
    };
    this.syncSettings = () => { sync(); this.renderBindings(); };
    form.addEventListener('input', (e) => {
      const el = e.target;
      settings[el.name] = el.type === 'checkbox' ? el.checked : (el.type === 'range' ? +el.value : el.value);
      saveSettings(); sync(); this.applyQuality();
      $('#fps').classList.toggle('hidden', !settings.showFps);
      if (!settings.subtitles) $('#subtitle').classList.remove('on');
    });
    sync();
    $('#fps').classList.toggle('hidden', !settings.showFps);
  }

  uiAction(act, el) {
    switch (act) {
      case 'continue': { const s = loadSave(); if (s) this.startGame(s.finished ? 0 : s.chamber, s.finished ? null : s.checkpoint); break; }
      case 'new': this.startGame(0); break;
      case 'vr': initAudio(); this.vr.enter(); break;
      case 'continue-or-new': { const s = loadSave(); if (s) this.uiAction('continue'); else this.startGame(0); break; }
      case 'chapters': this.renderChapters(); $('#chapters').classList.toggle('hidden'); break;
      case 'chapter': this.startGame(+el.dataset.index); break;
      case 'settings': this.settingsReturn = this.state === 'paused' ? 'pause' : 'title'; this.syncSettings(); this.show('#settings'); break;
      case 'credits': this.creditsReturn = 'title'; $('#credits-eyebrow').textContent = 'CREDITS'; this.show('#credits'); break;
      case 'back':
        if (this.state === 'credits' && this.postCreditsPending) { this.postCreditsPending = false; this.postCredits(); break; }
        if (this.settingsReturn === 'pause' && !$('#settings').classList.contains('hidden')) { this.show('#pause'); this.settingsReturn = null; }
        else this.showTitle();
        break;
      case 'reset-save': if (confirm('Erase all saved progress?')) { clearSave(); this.toast('PROGRESS ERASED'); } break;
      case 'postcredits-done': $('#postcredits').classList.add('hidden'); this.pcEye = null; this.showTitle(); break;
      case 'resume': this.resume(); break;
      case 'checkpoint': this.resume(); this.respawnAtCheckpoint(); break;
      case 'restart': if (this.coop?.connected && this.coop.role === 'guest') { this.toast('ONLY THE HOST CAN RESTART THE CHAMBER'); break; } this.resume(); this.loadChamber(this.chamber); break;
      case 'coop': this.coopReturn = this.state === 'paused' ? 'pause' : 'title'; this.show('#coop'); break;
      case 'coop-host': initAudio(); this.coop.host(); break;
      case 'coop-join': initAudio(); this.coop.join($('#coop-join-code').value); break;
      case 'coop-leave': this.coop.leave(); break;
      case 'coop-back': this.show(this.coopReturn === 'pause' ? '#pause' : '#title'); break;
      case 'quit': this.quitToTitle(); break;
      case 'reset-binds': resetBindings(); this.renderBindings(); break;
      case 'bind': this.captureBinding(el.dataset.action, +el.dataset.slot, el); break;
      case 'save-slot': this.saveToSlot(+el.dataset.index); break;
      case 'load-slot': this.loadFromSlot(+el.dataset.index); break;
      case 'logs': this.showLogs(); break;
      case 'logs-back': this.show('#title'); $('#chapters').classList.remove('hidden'); break;
    }
  }
  renderBindings() {
    const b = bindings();
    $('#bindings').innerHTML = ACTIONS.map(([id, label]) => `<div class="bind-row"><span>${label}</span>` +
      [0, 1].map(k => `<button type="button" class="bind" data-act="bind" data-action="${id}" data-slot="${k}">${labelFor(b[id][k])}</button>`).join('') + '</div>').join('');
  }
  captureBinding(action, slot, el) {
    el.classList.add('listening'); el.textContent = 'press…';
    $('#bind-capture').textContent = 'Press a key, mouse button or wheel · Esc cancels';
    this.input.capture = (code) => { setBinding(action, slot, code); $('#bind-capture').textContent = ''; this.renderBindings(); };
  }
  show(sel) {
    for (const s of ['#title', '#pause', '#settings', '#credits', '#logs', '#coop']) $(s)?.classList.toggle('hidden', s !== sel);
  }
  showLogs() {
    const s = loadSave();
    const found = new Set(s?.logs || []);
    $('#logs-list').innerHTML = LOG_IDS.map((id, i) => found.has(id)
      ? `<article><h3>${portalWord(LOG_TEXT[id]?.title || id)}</h3>${(LINES[id] || []).map(t => `<p>${portalWord((Array.isArray(t) ? t[1] : t).replace(MOOD_TAG, ''))}</p>`).join('')}</article>`
      : `<article class="locked"><h3>LOG ${i + 1} — NOT RECOVERED</h3></article>`).join('');
    this.show('#logs');
  }
  showTitle() {
    this.state = 'title';
    this.show('#title');
    $('#hud').classList.add('hidden');
    const s = loadSave();
    $('#btn-continue').disabled = !s;
    $('#chapters').classList.add('hidden');
    $('#fade').style.opacity = 0;
    if (document.pointerLockElement) document.exitPointerLock();
  }
  renderChapters() {
    const s = loadSave();
    const unlocked = s ? s.unlocked : 0, done = new Set(s?.completed || []);
    const pct = Math.round(100 * done.size / CHAMBERS.length);
    $('#chapters').innerHTML = `<div class="campaign-pct">CAMPAIGN ${pct}% · ${done.size} / ${CHAMBERS.length} LEVELS${s?.finished ? ' · COMPLETE' : ''}</div>` + CHAPTERS.map(ch => {
      const n = ch.chambers.filter(c => done.has(c.number - 1)).length;
      const items = ch.chambers.map((c, k) => {
        const i = c.number - 1, locked = i > unlocked, ok = done.has(i);
        const cls = ok ? 'done' : locked ? 'locked' : i === unlocked ? 'current' : 'open';
        return `<button class="slot ${cls}" data-act="chapter" data-index="${i}" ${locked ? 'disabled' : ''} title="${locked ? 'Locked' : c.name}">`
          + `<span class="lv">LEVEL ${k + 1}</span><span class="nm">${locked ? 'LOCKED' : c.name}</span><span class="st">${ok ? '✓ COMPLETE' : locked ? '🔒' : i === unlocked ? 'NEXT' : 'UNLOCKED'}</span></button>`;
      }).join('');
      return `<div class="chapter-group"><div class="chapter-title">${ch.bonus ? 'BONUS' : 'CHAPTER ' + ch.id} · ${ch.title.toUpperCase()} <span class="chapter-prog">${n} / ${ch.chambers.length}</span></div>`
        + `<div class="chapter-desc">${ch.desc}</div><div class="chapter-bar"><i style="width:${n / ch.chambers.length * 100}%"></i></div><div class="slots">${items}</div></div>`;
    }).join('');
  }
  extrasSummary(s) {
    const secrets = s ? s.secrets.length : 0, logs = s ? s.logs.length : 0;
    return `<div class="extras-line">SECRETS ${secrets} / ${SECRET_IDS.length} · ARCHIVE LOGS ${logs} / ${LOG_IDS.length}${logs ? ' · <button data-act="logs">READ LOGS</button>' : ''}</div>`;
  }
  toast(text) {
    const t = $('#toast'); t.textContent = text; t.classList.add('on');
    clearTimeout(this.toastTimer); this.toastTimer = setTimeout(() => t.classList.remove('on'), 1800);
  }
  fade(to, white = false) {
    const f = $('#fade');
    f.classList.toggle('white', white);
    f.style.opacity = to;
    return new Promise(r => setTimeout(r, 620));
  }

  async startGame(index, checkpoint = null) {
    if (this.coop?.connected && this.coop.role === 'guest') { this.toast('THE HOST CHOOSES THE LEVEL'); return; }
    this.show(null);
    $('#title').classList.add('hidden');
    $('#fade').style.opacity = 1;
    await this.loadChamber(index, checkpoint);
    this.lockPointer();
  }
  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    const d = CHAMBERS[this.chamber];
    $('#pause-chamber').textContent = `${d.chapterLabel} · ${d.chapterTitle.toUpperCase()} — ${d.id} ${d.name}`;
    this.renderSlots();
    this.show('#pause');
    this.input.clear();
  }
  resume() {
    this.show(null);
    this.state = 'playing';
    this.lockPointer();
    this.last = performance.now();
  }
  quitToTitle() {
    this.dialogue.clear();
    stopLoops();
    this.showTitle();
  }

  // ------------------------------------------------------------ chambers
  // level lookup: 'L2-1' = original chamber id (legacyId), '1-5' = chapter-level id
  // the on-screen core a speaker belongs to: WREN for 'wren', KESTREL (the companion) for the others
  coreFor(sp) { if (!sp?.core) return null; return sp.core === 'wren' ? this.wren : sp.core === 'directorate' ? this.directorate : this.companion; }
  // 'chapter-slot' id, 'L<legacyId>', or '@Level Name'
  levelIndex(id) { return CHAMBERS.findIndex(c => (id[0] === '@' ? c.name === id.slice(1) : id[0] === 'L' ? c.legacyId === id.slice(1) : c.id === id)); }
  async loadChamber(index, checkpoint = null) {
    this.armBackGuard?.();
    if (typeof index === 'string') index = this.levelIndex(index);
    this.state = 'transition';
    await this.fade(1);
    this.dialogue.clear();
    stopLoops();
    if (this.held) this.held = null;
    if (this.world) { this.player.detach(); this.vr?.rig.removeFromParent(); this.world.dispose(); this.particles?.dispose(); this.particles = null; }
    this.lockInput = false; this.player.camLift = 0;
    this.cubes = []; this.receivers = []; this.companion = null; this.wren = null; this.directorate = null; this.boss = null; this.pells = []; this.regenScale = 1;
    const def = this.def = CHAMBERS[index];
    const th = this.themeDef = themeDef(def.theme);
    // per-area surface materials (cached per theme, shared by every chamber in that area)
    this.materials = this.themeMaterials(def.theme);
    const world = this.world = new GameWorld(RAPIER, this.textures, this.materials);
    const scene = world.scene;
    scene.background = new THREE.Color(th.fog[0]);
    scene.fog = new THREE.Fog(th.fog[0], th.fog[1], th.fog[2]);
    scene.add(new THREE.HemisphereLight(th.sky, th.ground, th.hemi));
    const key = this.keyLight = new THREE.DirectionalLight(th.key, th.keyI);
    key.position.set(-6, 14, 8);
    key.castShadow = quality().shadows;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 60 });
    scene.add(key, key.target);
    this.portals.attach(world);
    this.player.hasGun = false;
    let res;
    try {
      if (usesLibrary(def)) await loadLibrary();
      res = buildChamber(this, world, def);
    } catch (err) {
      console.error(err);
      this.state = 'title'; this.showTitle(); this.toast('CHAMBER FAILED TO LOAD');
      return;
    }
    world.finalize();
    world.collectCullables();
    world.entities.sort((a, b) => (b instanceof LaserEmitter) - (a instanceof LaserEmitter));
    if (th.particles) { this.particles = new AmbientParticles(th.particles, quality()); scene.add(this.particles.points); }
    world.addEntity(this.damageFx = new DamageFX(this, world, def.theme || th.name, quality()));
    this.chamber = index;
    this.spawn = res.spawn;
    this.checkpoint = checkpoint || res.spawn;
    this.player.attach(world, this.checkpoint);
    this.player.hasGun = res.gun;
    // chapter 1 levels carry the blue-only device; the red aperture comes with the upgrade in 2-1
    this.gunMode = def.gunMode || 'dual';
    $('#reticle').classList.toggle('blueonly', this.gunMode === 'blue');
    this.setRigCore(def.rigCore);
    // muzzle flash light (medium/high only: an extra per-pixel light is too much for the low preset)
    this.muzzleLight = null;
    if (quality().maxLights > 2) { this.muzzleLight = new THREE.PointLight(0xffffff, 0, 7, 1.8); world.scene.add(this.muzzleLight); }
    this.hurtLevel = 0;
    writeSave({ chamber: index, checkpoint: checkpoint || null });
    setMusic(th.music);
    $('#hud').classList.remove('hidden');
    $('#reticle').classList.toggle('nogun', !this.player.hasGun);
    this.acc = 0;
    this.state = 'playing';
    this.last = performance.now();
    // warm up shaders before the fade-in so the first frames don't hitch
    this.renderer.compile(scene, this.camera);
    await this.fade(0);
    this.showCard();
    this.coop?.onLevelLoaded();
    if (def.intro && !checkpoint) this.dialogue.play(def.intro);
  }
  themeMaterials(name) {
    this.themeMats ||= {};
    if (!this.themeMats[name]) {
      const m = makeMaterials(themeTextures(name, this.textures));
      for (const mat of Object.values(m)) mat.userData.shared = true;
      this.themeMats[name] = m;
    }
    return this.themeMats[name];
  }
  showCard() {
    const c = $('#card');
    const d = CHAMBERS[this.chamber];
    c.querySelector('.num').textContent = `${d.chapterLabel} · ${d.chapterTitle.toUpperCase()} · ${d.id}`;
    c.querySelector('.name').textContent = d.name.toUpperCase();
    c.classList.add('on');
    clearTimeout(this.cardTimer); this.cardTimer = setTimeout(() => c.classList.remove('on'), 3500);
  }
  setCheckpoint(spawn) {
    this.checkpoint = spawn;
    writeSave({ chamber: this.chamber, checkpoint: spawn });
    sfx.checkpoint();
    this.toast('CHECKPOINT');
  }
  async completeChamber() {
    if (this.state !== 'playing') return;
    // co-op: the host moves both players on; a guest at the exit asks the host to
    if (this.coop?.connected && this.coop.role === 'guest') { this.coop.guestExit(); return; }
    sfx.elevator();
    this.companion?.setMood('excited', 3);
    const next = this.chamber + 1;
    writeSave({ chamber: Math.min(next, CHAMBERS.length - 1), unlocked: Math.min(next, CHAMBERS.length - 1), checkpoint: null, completed: [this.chamber] });
    if (next < CHAMBERS.length && Math.random() < 0.5) setTimeout(() => this.dialogue.bark('bark_complete', 30), 2500);
    if (next >= CHAMBERS.length) { this.startEnding(); return; }
    await this.loadChamber(next);
  }
  async startEnding() {
    if (this.ending) return;
    this.ending = true;
    this.dialogue.play('ending', async () => {
      await this.fade(1, true);
      writeSave({ chamber: CHAMBERS.length - 1, unlocked: CHAMBERS.length - 1, finished: true, checkpoint: null, completed: [CHAMBERS.length - 1] });
      stopLoops();
      this.state = 'credits';
      if (document.pointerLockElement) document.exitPointerLock();
      $('#hud').classList.add('hidden');
      $('#credits-eyebrow').textContent = 'THE SURFACE · THANK YOU FOR PLAYING';
      this.show('#credits');
      this.postCreditsPending = true;
      this.ending = false;
      setTimeout(() => this.fade(0), 300);
    });
  }
  // Post-credits: black screen, one dim green eye flickering back on, two lines
  postCredits() {
    this.state = 'postcredits';
    this.show(null);
    const el = $('#postcredits'), line = el.querySelector('.line');
    el.classList.remove('hidden', 'done'); line.textContent = '';
    el.querySelector('canvas')?.remove();
    const eye = this.pcEye = new EyeDisplay();
    Object.assign(eye.state, { iris: 'ring', pupil: [2, 1], open: 0.2, bright: 0.05, glitch: 0.5 });
    el.prepend(eye.canvas);
    let t = 0, last = performance.now();
    const loop = (now) => {
      if (this.pcEye !== eye) return;
      const dt = Math.min(0.1, (now - last) / 1000); last = now; t += dt;
      eye.state.bright = Math.min(0.9, Math.max(0.05, (t - 1.5) * 0.3)) * (Math.random() < 0.06 ? 0.3 : 1);
      eye.state.open = Math.min(0.75, 0.2 + Math.max(0, t - 2) * 0.12);
      if (t > 9) { eye.state.iris = 'squint'; eye.state.pupil = [4, 2]; eye.state.glitch = 0.1; }
      eye.update(dt);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    const lines = LINES.post_credits || [];
    const say = (i) => {
      if (this.pcEye !== eye) return;
      if (i >= lines.length) { el.classList.add('done'); return; }
      const text = String(lines[i]).replace(/^\[\w+\]\s*/, '');
      line.textContent = text;
      this.dialogue.speak(text, SPEAKERS.kestrel); this.dialogue.speaking = false;
      setTimeout(() => say(i + 1), Math.max(3500, text.length * 75));
    };
    setTimeout(() => say(0), 2500);
  }
  foundSecret(id) {
    const s = loadSave();
    if (s?.secrets.includes(id)) return;
    writeSave({ chamber: this.chamber, secrets: [id] });
    sfx.secret();
    const n = loadSave().secrets.length;
    this.toast(`SECRET FOUND · ${n} / ${SECRET_IDS.length}`);
  }
  foundLog(id) {
    writeSave({ chamber: this.chamber, logs: [id] });
    sfx.secret();
    const n = loadSave().logs.length;
    this.toast(`ARCHIVE LOG RECOVERED · ${n} / ${LOG_IDS.length}`);
    this.dialogue.play(id);
  }
  // manual save slots
  renderSlots() {
    const el = $('#slots'); if (!el) return;
    const slots = readSlots();
    el.innerHTML = slots.map((sl, i) => {
      const label = sl ? `${CHAMBERS[sl.chamber]?.id ?? '?'} ${CHAMBERS[sl.chamber]?.name ?? ''} · ${new Date(sl.savedAt).toLocaleString()}` : 'EMPTY';
      return `<div class="slot"><span>SLOT ${i + 1} — ${label}</span><button data-act="save-slot" data-index="${i}">SAVE</button><button data-act="load-slot" data-index="${i}" ${sl ? '' : 'disabled'}>LOAD</button></div>`;
    }).join('');
  }
  saveToSlot(i) {
    const s = loadSave() || {};
    writeSlot(i, { ...s, chamber: this.chamber, checkpoint: this.checkpoint === this.spawn ? null : this.checkpoint });
    this.renderSlots(); this.toast(`SAVED TO SLOT ${i + 1}`);
  }
  async loadFromSlot(i) {
    const s = loadSlot(i);
    if (!s) return;
    this.show(null);
    await this.loadChamber(s.chamber, s.checkpoint);
    this.lockPointer();
  }
  // story beats fired by level data ({ event: 'id' })
  storyEvent(id) {
    if (id === 'betrayal' && this.companion) {
      // KESTREL leaves your side and plugs itself into the console
      this.companion.follow = false;
      this.companion.anchor.set(0, 2.6, -15.2);
      this.companion.setBase('hostile');
    }
    if (id === 'freeWren' && this.wren) { this.wren.follow = true; this.wren.setBase?.('neutral'); }
    if (id === 'bossBegin') this.boss?.begin();
    if (id === 'escape') this.boss?.escape();
  }
  flashReticle() {
    const r = $('#reticle'); if (!r) return;
    r.classList.remove('invalid'); void r.offsetWidth; r.classList.add('invalid');
  }

  upgradeGun() {
    this.gunMode = 'dual';
    $('#reticle').classList.remove('blueonly');
    this.weapon.startDeploy?.();
    sfx.activate();
    this.dialogue.play('c2_upgrade');
    this.toast('RED PORTAL UNLOCKED');
  }
  giveGun() {
    this.player.hasGun = true;
    this.weapon.startDeploy();
    $('#reticle').classList.remove('nogun');
    this.world.signals.set('gun', true);
    sfx.activate();
    this.dialogue.play('c1_device');
    this.toast('DISPLACEMENT RIG ACQUIRED');
  }

  damagePlayer(amount, source) {
    if (this.state !== 'playing') return;
    // the boss fight has its own tuning; every other hazard follows the difficulty
    if (!/slam|rain|bolt/.test(source || '')) amount *= diff().damage;
    this.player.health -= amount; this.lastHurt = this.time ?? 0;
    this.hurtLevel = Math.min(1, this.hurtLevel + amount / 40);
    if (Math.random() < 0.15) sfx.hurt();
    if (this.player.health <= 0) this.killPlayer('laser');
  }
  async killPlayer(reason, quiet = false) {
    if (this.state !== 'playing') return;
    this.state = 'dead';
    if (!quiet) sfx.death();
    this.dropHeld();
    await this.fade(1);
    this.respawnAtCheckpoint(true);
    const hostileCore = this.companion && /hostile|furious/.test(this.companion.baseMood);
    if (!quiet && !this.deathLine && !hostileCore && !this.wren) { this.deathLine = true; this.dialogue.play('death'); }
    else if (!quiet) this.dialogue.bark('bark_death', 20);
    this.companion?.setMood('scared', 2.5);
    this.state = 'playing';
    await this.fade(0);
  }
  respawnAtCheckpoint() {
    this.dropHeld();
    this.player.respawn(this.checkpoint);
    this.hurtLevel = 0;
    for (const e of this.world.entities) e.onRespawn?.();   // collapsed floors come back, etc.
  }

  // ------------------------------------------------------------ actions
  // where the device points: the right controller in VR, the view everywhere else
  aimRay() {
    const eye = this.player.eye();
    const a = this.vr?.presenting && this.vr.aim();
    if (!a) return { origin: eye, dir: this.player.forward() };
    // never fire from inside a wall: if the hand is through one, start at the eye along the hand's line
    const R = RAPIER, to = a.origin.clone().sub(eye), d = to.length();
    if (d > 1.2) return { origin: eye, dir: a.dir };
    if (d > 1e-3) {
      const hit = this.world.physics.castRay(new R.Ray(eye, to.clone().divideScalar(d)), d, true, R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, this.player.collider, undefined,
        (col) => { const m = this.world.getMeta(col); return !m || (m.kind !== 'trigger' && m.kind !== 'frame' && m.kind !== 'cube'); });
      if (hit) return { origin: eye, dir: a.dir };
    }
    return a;
  }
  fire(index) {
    if (this.fireCooldown > 0 || this.state !== 'playing') return;
    if (index === 1 && this.gunMode === 'blue') { this.flashReticle(); sfx.fizzle?.(); this.fireCooldown = 0.28; this.toast?.('THIS DEVICE ONLY OPENS BLUE PORTALS'); return; }
    if (this.held) { this.dropHeld(); return; }
    this.fireCooldown = 0.28;
    this.lastFired = index;
    this.weapon.fire(index, PORTAL_COLORS[index]);
    sfx.shoot(index); sfx.mechanism();
    const { origin, dir } = this.aimRay();
    this.shots = (this.shots || 0) + 1;
    // coloured burst just in front of the muzzle, in world space
    const right = _v.set(1, 0, 0).applyQuaternion(this.camera.quaternion);
    const mz = this.vr?.presenting ? origin.clone().addScaledVector(dir, 0.3) : this.camera.position.clone().addScaledVector(dir, 0.7).addScaledVector(right, 0.18).addScaledVector(this.camera.up, -0.12);
    this.effects.burst(mz, dir, PORTAL_COLORS[index], 8);
    // the energy shot flies from the muzzle to whatever the aim ray hits
    {
      const R = RAPIER;
      const hit = this.world.physics.castRayAndGetNormal(new R.Ray(origin, dir), 120, true, R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, this.player.collider, undefined,
        (col) => { const m = this.world.getMeta(col); return !m || (m.kind !== 'trigger' && m.kind !== 'frame'); });
      const end = origin.clone().addScaledVector(dir, hit ? hit.timeOfImpact : 60);
      const nrm = hit ? new THREE.Vector3(hit.normal.x, hit.normal.y, hit.normal.z) : dir.clone().negate();
      this.effects.shot(mz.clone().addScaledVector(dir, 0.15), end, PORTAL_COLORS[index], nrm);
    }
    const ok = this.portals.fire(index, origin, dir, dir);
    if (!ok) { this.weapon.invalid(); this.invalidShots = (this.invalidShots || 0) + 1; this.flashReticle(); if (this.invalidShots % 3 === 0) this.dialogue.bark('bark_invalid', 40); if (this.companion && !/hostile|furious/.test(this.companion.baseMood)) this.companion.setMood('embarrassed', 1.5); }
    else if (Math.random() < 0.08) this.dialogue.bark('bark_portal', 45);
  }
  use() {
    if (this.held) { this.dropHeld(); return; }
    // the cores: carry WREN or grab KESTREL, or set the carried one down
    const carried = this.heldCore();
    if (carried) { carried.setDown(); sfx.drop(); return; }
    const core = this.coreInReach();
    if (core) {
      core.pickUp(); sfx.pickup();
      this.dialogue.bark(core === this.wren ? 'bark_carry' : 'bark_grab', 20);
      return;
    }
    const R = RAPIER;
    const { origin, dir } = this.aimRay();
    const hit = this.world.physics.castRay(new R.Ray(origin, dir), 2.4, true, R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, this.player.collider, undefined,
      (col) => { const m = this.world.getMeta(col); return m && m.kind !== 'frame' && m.kind !== 'trigger'; });
    const m = hit && this.world.getMeta(hit.collider);
    if (m?.kind === 'switch') { m.owner.press(); this.coop?.switchPressed(m.owner); return; }
    if (m?.kind === 'cube' && this.coop?.partnerHolds(m.owner)) { sfx.denied(); this.toast('YOUR PARTNER IS CARRYING THAT'); return; }
    if (m?.kind === 'cube' && m.owner.dissolving <= 0 && !m.owner.locked) {
      this.held = m.owner;
      // keep the cube's current facing relative to the player
      const r = this.held.body.rotation();
      const cubeYaw = new THREE.Euler().setFromQuaternion(new THREE.Quaternion(r.x, r.y, r.z, r.w), 'YXZ').y;
      this.heldRot = Math.round((cubeYaw - this.player.yaw - Math.PI) / (Math.PI / 4)) * (Math.PI / 4);
      this.held.body.setGravityScale(0, true);
      this.held.body.wakeUp();
      sfx.pickup();
    } else sfx.denied();
  }
  // play a recorded clip from a point in the room (see audio.js playClipAt); onEnd runs when it finishes
  playClip(name, at, onEnd) { this.clip?.stop(); this.clip = playClipAt(name, at, { onEnd }); }
  // the core you are carrying (WREN or KESTREL), if any
  heldCore() { return [this.wren, this.companion].find(c => c?.held) || null; }
  // a core close enough and roughly under the crosshair (within its shell) to pick up
  coreInReach() {
    if (this.state !== 'playing' || this.heldCore()) return null;
    const { origin: e, dir: f } = this.aimRay();
    let best = null, bd = Infinity;
    for (const c of [this.wren, this.companion]) {
      if (!c || c.world !== this.world) continue;
      const to = c.root.position.clone().sub(e), d = to.length();
      if (d < 3.2 && to.dot(f) > 0 && to.clone().cross(f).length() < 0.6 * c.root.scale.x && d < bd) { best = c; bd = d; }
    }
    return best;
  }
  // Rotate the carried object about the vertical axis in 45° steps (aims redirection cubes precisely).
  rotateHeld(dir) {
    if (!this.held) return;
    this.heldRot = (this.heldRot + dir * Math.PI / 4) % (Math.PI * 2);
    sfx.step();
  }
  // Throw the carried object along the view (plus your own motion): lands about 4-6 m away
  throwHeld(speed = 8.5) {
    const c = this.held;
    if (!c) return false;
    this.dropHeld();
    const f = this.aimRay().dir, v = this.player.vel;
    c.body.setLinvel({ x: f.x * speed + v.x, y: f.y * speed + Math.max(0, v.y) + 1.5, z: f.z * speed + v.z }, true);
    sfx.drop();
    return true;
  }
  // forced: the cube was pulled out of your grip (it fell too far behind), not let go on purpose
  dropHeld(forced = false) {
    const c = this.held;
    if (!c) return;
    this.held = null;
    c.releasedAt = forced ? -Infinity : (this.time || 0);   // the portal funnel helps cubes you throw or drop
    c.body.setGravityScale(1, true);
    if (c.tumble) c.tumble(this.aimRay().dir);
    const lv = c.body.linvel();
    const max = 6, sp = Math.hypot(lv.x, lv.y, lv.z);
    if (sp > max) c.body.setLinvel({ x: lv.x / sp * max, y: lv.y / sp * max, z: lv.z / sp * max }, true);
    sfx.drop();
  }
  // Placement preview: a thin outline (blue half, red half, like the reticle) where an aperture would
  // open if you fired now. Recomputed every 4th frame; hidden on surfaces that won't take one.
  updatePortalPreview() {
    let m = this.previewMesh;
    if (!m) {
      const n = 48, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
      const a0 = PORTAL_COLORS[0], a1 = PORTAL_COLORS[1];
      for (let i = 0; i < n; i++) {
        const t = i / n * Math.PI * 2, c = Math.cos(t) < 0 ? a0 : a1;
        pos.set([Math.cos(t) * PW, Math.sin(t) * PH, 0], i * 3); col.set([c.r, c.g, c.b], i * 3);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      m = this.previewMesh = new THREE.LineLoop(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false }));
      m.renderOrder = 6; m.visible = false; m.userData.ownMaterial = true;
    }
    if (m.parent !== this.world.scene) this.world.scene.add(m);
    const on = settings.portalPreview !== false && this.player.hasGun && this.state === 'playing' && !this.held;
    if (!on) { m.visible = false; return; }
    if ((this.previewN = (this.previewN || 0) + 1) % 4 !== 0) return;
    const { origin: o, dir } = this.aimRay(), r = this.portals.aim(0, o, dir, dir);
    this.previewOk = r.ok;
    if (!r.ok) { m.visible = false; return; }
    m.visible = true;
    const right = new THREE.Vector3().crossVectors(r.up, r.normal).normalize();
    m.matrixAutoUpdate = false;
    m.matrix.makeBasis(right, r.up, r.normal).setPosition(r.center.clone().addScaledVector(r.normal, 0.03));
    m.material.opacity = 0.35 + 0.2 * Math.sin((this.time || 0) * 5);
  }
  updateHeld() {
    const c = this.held;
    if (!c) return;
    const { origin: eye, dir: fwd } = this.aimRay();
    const raw = eye.clone().addScaledVector(fwd, 1.7);
    const yawQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.player.yaw + Math.PI + this.heldRot);
    let aim = raw, rot = yawQ;
    const pos = c.pos.clone();
    let best = pos.distanceTo(raw);
    if (this.portals.linked()) {
      for (let i = 0; i < 2; i++) {
        const cand = raw.clone().applyMatrix4(this.portals.teleportMatrix(i));
        const d = pos.distanceTo(cand);
        if (d < best) { best = d; aim = cand; rot = this.portals.teleportQuat(i).multiply(yawQ); }
      }
    }
    if (best > 3.2) { this.dropHeld(true); return; }
    // carrying it into an aperture: steer it to the middle of the opening so an off-centre
    // approach does not wedge it against the rim (it slides in and comes out the other side)
    if (this.portals.linked()) {
      for (const p of this.portals.portals) {
        const q = p.toLocal(pos, _hv1), a = p.toLocal(aim, _hv2);
        if (q.z > -0.2 && q.z < 1.3 && a.z < q.z && Math.abs(q.x) < PW + 0.9 && Math.abs(q.y) < PH + 0.6) {
          const k = 1 - Math.max(0, q.z) / 1.3;          // stronger the closer it gets
          a.x *= 1 - 0.95 * k; a.y = THREE.MathUtils.lerp(a.y, THREE.MathUtils.clamp(a.y, -(PH - 0.75), PH - 0.75), k);
          aim = a.applyMatrix4(p.matrix);
          break;
        }
      }
    }
    const v = aim.sub(pos).multiplyScalar(14);
    // fast enough to keep up with a launched or flung player
    const cap = 16 + this.player.vel.length();
    if (v.length() > cap) v.setLength(cap);
    c.body.setLinvel(v, true);
    c.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    const r = c.body.rotation();
    _q.set(r.x, r.y, r.z, r.w).slerp(rot, 0.25);
    c.body.setRotation(_q, true);
  }

  onPortalChanged() {
    // An object straddling a portal that just moved/closed must not stay embedded in the wall.
    if (!this.world || !this.player.body) return;
    const sys = this.portals;
    const fix = (ent, getPos, setPos, extent) => {
      if (!ent.inside[0] && !ent.inside[1]) return;
      for (const p of sys.portals) {
        const pos = getPos();
        const d = _v.copy(pos).sub(p.pos).dot(p.normal);
        const need = extent(p.normal);
        const l = p.toLocal(pos);
        if (d < need && d > -2.2 && (l.x / PW) ** 2 + (l.y / PH) ** 2 < 1.6) setPos(pos.addScaledVector(p.normal, need - d + 0.02));
      }
      ent.inside = [false, false];
    };
    const pl = this.player;
    fix(pl, () => pl.pos.clone(), (p) => { pl.pos.copy(p); pl.body.setTranslation(p, true); pl.body.setNextKinematicTranslation(p); pl.eye(pl.curEye); pl.prevEye.copy(pl.curEye); },
      (n) => pl.radius + pl.halfHeight * Math.abs(n.y) + 0.05);
    for (const c of this.cubes) fix(c, () => c.pos.clone(), (p) => c.body.setTranslation(p, true), () => 0.5);
  }
  onPlayerTeleport() {}

  // ------------------------------------------------------------ simulation
  tick(dt) {
    const input = this.inputSnapshot();
    for (const r of this.receivers) r.preTick();
    for (const c of this.cubes) c.lit = false;
    // early entities (moving platforms, gravity conduits) run before the player so the
    // controller sees this step's platform motion and conduit forces
    this.player.funnel = null;
    for (const c of this.cubes) c.funnel = false;
    for (const e of this.world.entities) if (e.early) e.tick(dt);
    this.player.tick(dt, input);
    this.updateHeld();
    for (const c of this.cubes) c.tick(dt);
    for (const e of this.world.entities) if (!e.early) e.tick(dt);
    // Rapier only runs the contact hooks when the step is given an event queue: without one the
    // cube filter (portal surfaces turn non-solid for a cube inside an aperture) never runs
    this.eventQueue ??= new RAPIER.EventQueue(true);
    this.world.physics.step(this.eventQueue, this.hooks);
    this.eventQueue.clear();
    this.player.postStep();
    for (const c of this.cubes) c.postStep();
    if (this.player.pos.y < -40) this.killPlayer('fall');
    this.time = (this.time ?? 0) + dt;
    const D = diff();
    if (this.time - (this.lastHurt ?? -99) >= D.regenDelay) this.player.health = Math.min(100, this.player.health + dt * D.regen * (this.regenScale ?? 1));
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
  }

  frame(now) {
    this.vr?.poll();
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    this.fps.frames++; this.fps.t += dt;
    if (this.fps.t >= 0.5) { $('#fps').textContent = `${Math.round(this.fps.frames / this.fps.t)} FPS · ${this.portals.stats.passes} portal passes`; this.fps.frames = 0; this.fps.t = 0; }
    if (!this.world) return;
    const running = this.state === 'playing' || this.state === 'dead';
    if (running) {
      if (this.state === 'playing') this.processActions();
      this.acc += dt;
      let steps = 0;
      while (this.acc >= STEP && steps < 5) { this.tick(STEP); this.acc -= STEP; steps++; }
      if (steps === 5) this.acc = 0;
      this.dialogue.update(dt);
    }
    this.coop?.update(dt);
    if (this.state === 'title' || this.state === 'loading') return;
    this.render(dt, running ? this.acc / STEP : 1);
  }

  render(dt) {
    const alpha = this.acc / STEP;
    const vr = this.vr?.presenting;
    if (vr) this.vr.update(alpha);
    else this.player.updateCamera(this.camera, Math.min(1, alpha));
    // visual-only recoil kick on the camera: applied after the aim is read, never written back to the player
    if (this.weapon?.camKick && !vr) { this.camera.rotateX(this.weapon.camKick); this.camera.updateMatrixWorld(true); }
    // the old facility shuddering (traps.js Crumble sets game.shake each step)
    if (this.shake > 0.002 && settings.screenShake !== false && !vr) {
      this.camera.rotateX((Math.random() - 0.5) * 0.03 * this.shake); this.camera.rotateZ((Math.random() - 0.5) * 0.03 * this.shake);
      this.camera.updateMatrixWorld(true);
    }
    this.shake = 0;
    setListener(this.camera.position, _v.set(0, 0, -1).applyQuaternion(this.camera.quaternion), new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion));
    this.portals.update(dt);
    { const P = this.portals.portals; this.world?.cullChunks([this.camera.position, P[0].placed && P[0].pos, P[1].placed && P[1].pos], this.world.scene.fog?.far); }
    this.effects.update(dt);
    this.time = (this.time || 0) + dt;
    if (this.particles) this.particles.update(dt, this.camera);
    if (this.world.animated?.length) animateModels(this.world.animated, dt, this.time, this.camera.position);
    if (this.world.mixers) for (const mx of this.world.mixers) mx.update(dt);
    // KESTREL: motion, eye and moods; its eye brightens while it talks
    const speaker = this.dialogue.current && SPEAKERS[this.dialogue.current.who];
    for (const core of [this.companion, this.wren, this.directorate]) {
      if (!core) continue;
      const talking = this.coreFor(speaker) === core;
      core.parts.eye.state.glitch = Math.max(MOODS_GLITCH(core), talking && this.dialogue.speaking && Math.random() < 0.15 ? 0.15 : 0);
      core.talking = talking;
      core.update(dt, this.camera.position);
    }
    if (this.boss) this.boss.update(dt, this.camera.position);
    for (const p of this.pells || []) p.update(dt);
    if (this.world.flicker) for (const f of this.world.flicker) {
      // broken-ballast flicker: mostly steady, occasional dips
      const n = Math.sin(this.time * 13 + f.seed) * Math.sin(this.time * 3.1 + f.seed * 2);
      f.l.intensity = f.base * (n > 1 - f.amount ? 0.35 + Math.random() * 0.3 : 1);
    }
    for (const c of this.cubes) c.render();
    // HUD
    const halves = document.querySelectorAll('#reticle .half');
    halves[0].classList.toggle('on', this.portals.portals[0].placed);
    halves[1].classList.toggle('on', this.portals.portals[1].placed);
    this.hurtLevel = Math.max(0, this.hurtLevel - dt * 1.5);
    $('#hurt').style.opacity = this.hurtLevel.toFixed(2);
    this.updatePrompt();
    this.updatePortalPreview();
    // viewmodel
    this.device.visible = this.player.hasGun;
    this.updateRigCore(dt);
    this.sway.multiplyScalar(Math.exp(-dt * 10));
    const pl = this.player, hv = pl.vel ? Math.hypot(pl.vel.x, pl.vel.z) : 0;
    const pose = this.weaponPose = this.weapon.update(dt, { speed: Math.min(1, hv / 6), bob: pl.bob, held: !!this.held, sway: this.sway });
    // keep the device at the same place on screen whatever the window shape: the pose is authored
    // for a 16:9-ish window; narrower windows (a tall browser panel, a phone) pull it in towards the
    // centre, shrink it a little and turn it to face more forward so it never slides off the edge
    const fit = Math.min(1, this.vmCam.aspect / 1.7);
    this.device.position.set(pose.x * fit, pose.y * (0.85 + 0.15 * fit), pose.z);
    this.device.rotation.set(pose.rx, pose.ry * (0.4 + 0.6 * fit), pose.rz);
    this.device.scale.setScalar(0.72 + 0.28 * fit);
    if (vr) this.vr.poseDevice(this.device, this.player.hasGun);
    else if (this.device.parent !== this.vmScene) this.restoreDevice();
    if (this.barrel) { this.barrel.position.z = -pose.barrel; this.barrel.scale.set(1 + (pose.prong - 1) * 0.2, 1 + (pose.prong - 1) * 0.2, 1); }
    this.coil.material.color.copy(PORTAL_COLORS[this.lastFired]).multiplyScalar(Math.min(2.2, pose.glow));
    const fs = this.flashSprite;
    fs.position.copy(this.muzzle).add(_v.set(0, 0, -0.05));
    fs.material.color.copy(PORTAL_COLORS[this.lastFired]).lerp(_c.set(0xffffff), 0.35);
    fs.material.opacity = pose.flash; fs.scale.setScalar(0.001 + pose.flash * 0.22); fs.material.rotation = pose.flash * 2;
    if (this.muzzleLight) {
      this.muzzleLight.intensity = pose.flash * 6;
      this.muzzleLight.color.copy(PORTAL_COLORS[this.lastFired]);
      this.muzzleLight.position.copy(this.camera.position).addScaledVector(_v.set(0, 0, -1).applyQuaternion(this.camera.quaternion), 0.8);
    }

    const r = this.renderer;
    if (vr) {
      // headset: per-eye portal views, then the scene through the XR camera into the headset's framebuffer
      this.vr.updatePanel();
      const base = r.getRenderTarget();
      this.portals.render(r, this.world.scene, this.camera, r.xr.getCamera());
      r.setRenderTarget(base);
      r.clear();
      r.render(this.world.scene, this.vr.cam);
      return;
    }
    this.portals.render(r, this.world.scene, this.camera);
    r.setRenderTarget(null);
    r.clear();
    r.render(this.world.scene, this.camera);
    if (this.player.hasGun) { r.clearDepth(); r.render(this.vmScene, this.vmCam); }
  }

  // put the device back on the screen overlay after VR
  restoreDevice() { if (this.device.parent !== this.vmScene) this.vmScene.add(this.device); }
  updatePrompt() {
    let text = '';
    const core = this.heldCore() || this.coreInReach();
    if (this.held) text = 'E  DROP';
    else if (core) text = core.held ? (core === this.wren ? 'E  SET WREN DOWN' : 'E  LET GO OF KESTREL') : (core === this.wren ? 'E  PICK UP WREN' : 'E  GRAB KESTREL');
    else if (this.state === 'playing') {
      const R = RAPIER;
      const ar = this.aimRay();
      const hit = this.world.physics.castRay(new R.Ray(ar.origin, ar.dir), 2.4, true, R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, this.player.collider, undefined,
        (col) => { const m = this.world.getMeta(col); return m && m.kind !== 'frame'; });
      const m = hit && this.world.getMeta(hit.collider);
      if (m?.kind === 'cube' && !m.owner.locked) text = m.owner.type === 'sentry' ? 'E  PICK UP SENTRY' : m.owner.type === 'cell' ? 'E  PICK UP POWER CELL' : 'E  PICK UP';
      else if (m?.kind === 'switch') text = m.owner.toggle ? 'E  TOGGLE SWITCH' : 'E  PRESS SWITCH';
    }
    const p = $('#prompt');
    if (p.textContent !== text) p.textContent = text;
  }
}

// Loads the supplied device model (src/assets/models/device.glb, embedded at build time; converted from the STEP file in
// tools/convert-device.py). Parts are coloured by role; the core glows in the last portal colour.
async function loadDeviceModel() {
  try {
    const [{ GLTFLoader }, { default: b64 }, { mergeGeometries, toCreasedNormals }] = await Promise.all([import('three/examples/jsm/loaders/GLTFLoader.js'), import('virtual:device-glb'), import('three/examples/jsm/utils/BufferGeometryUtils.js')]);
    const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    const gltf = await new GLTFLoader().parseAsync(bin.buffer, '');
    // the textured HD model (one PBR mesh plus a glass core) has its own path; the older CAD
    // conversion (separate untextured solids) is still handled below
    if (gltf.scene.getObjectByName('portal_gun')) return buildTexturedDevice(gltf);
    // glossy white shell, satin grey metal, near-black inner barrel, glowing core (Phong: cheap highlights)
    const white = new THREE.MeshPhongMaterial({ color: 0xf2f3f2, specular: 0x9a9a9a, shininess: 70 });
    const dark = new THREE.MeshPhongMaterial({ color: 0x23282b, specular: 0x555b60, shininess: 40 });
    const grey = new THREE.MeshPhongMaterial({ color: 0x9aa2a8, specular: 0xd0d6da, shininess: 90 });
    const glow = new THREE.MeshBasicMaterial({ color: 0x5cc8ff });
    const debug = location.search.includes('deviceparts');
    // merge the CAD parts per material role: 29 parts become 4 draw calls
    const byRole = {};
    let k = 0;
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse(o => {
      if (!o.isMesh) return;
      let geo = o.geometry.clone().applyMatrix4(o.matrixWorld);
      for (const name of Object.keys(geo.attributes)) if (name !== 'position') geo.deleteAttribute(name);
      // creased normals: smooth across curved surfaces, sharp along the CAD model's hard edges
      geo = toCreasedNormals(geo, 0.55);
      const role = debug ? 'dbg' + k++ : (DEVICE_PART_ROLES[o.name] || 'dark');
      geo.computeBoundingBox();
      (byRole[role] ||= []).push(geo);
    });
    const model = new THREE.Group();
    // the emitter end (+Z in the CAD file) is split off as a 'barrel' group that slides on recoil
    const zs = Object.values(byRole).flat().map(g => g.boundingBox);
    const zMin = Math.min(...zs.map(b => b.min.z)), zMax = Math.max(...zs.map(b => b.max.z));
    const frontZ = zMin + (zMax - zMin) * 0.72;
    const barrel = new THREE.Group(); barrel.name = 'barrel'; model.add(barrel);
    const split = {};
    for (const [role, geos] of Object.entries(byRole)) for (const g of geos) {
      const front = (g.boundingBox.min.z + g.boundingBox.max.z) / 2 > frontZ;
      (split[role + (front ? '|front' : '')] ||= []).push(g);
    }
    for (const [key, geos] of Object.entries(split)) {
      const [role, front] = key.split('|');
      const mat = role.startsWith('dbg') ? new THREE.MeshLambertMaterial({ color: new THREE.Color().setHSL((+role.slice(3) * 0.137) % 1, 0.8, 0.5) })
        : role === 'white' ? white : role === 'glow' ? glow : role === 'grey' ? grey : dark;
      const mesh = new THREE.Mesh(geos.length > 1 ? mergeGeometries(geos) : geos[0], mat);
      mesh.frustumCulled = false; mesh.name = role;
      (front ? barrel : model).add(mesh);
    }
    gltf.scene = model;
    const root = new THREE.Group();
    // the CAD model's emitter faces +Z; turn it to face the view direction (-Z)
    gltf.scene.rotation.y = Math.PI;
    gltf.scene.scale.setScalar(0.74);
    gltf.scene.position.set(0.02, 0.06, -0.06);
    root.add(gltf.scene);
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const muzzle = new THREE.Vector3((box.min.x + box.max.x) / 2, (box.min.y + box.max.y) / 2 + 0.01, box.min.z);
    return { root, glow, barrel, muzzle };
  } catch (err) {
    console.warn('Device model unavailable, using the built-in rig', err);
    return null;
  }
}
// The textured HD device model (tools/convert-hd-gun.py): keep its PBR material, make the glass
// core glow in the last portal colour, centre it, point the emitter down -Z and size it to the
// viewmodel slot the previous model used (about 0.41 m long).
const DEVICE_YAW = Math.PI, DEVICE_LEN = 0.41;
function buildTexturedDevice(gltf) {
  const src = gltf.scene;
  const glow = new THREE.MeshBasicMaterial({ color: 0x5cc8ff, transparent: true, opacity: 0.88, depthWrite: false });
  src.traverse(o => {
    if (!o.isMesh) return;
    o.frustumCulled = false;
    if (o.name.includes('glass')) { o.material = glow; o.renderOrder = 2; }
    else if (o.material) { o.material.envMapIntensity = 0.9; }
  });
  const model = new THREE.Group(); model.add(src);
  model.rotation.y = DEVICE_YAW;
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const k = DEVICE_LEN / size.z;
  const root = new THREE.Group();
  model.scale.setScalar(k); model.position.set(-c.x * k + 0.02, -c.y * k + 0.06, -c.z * k - 0.06);
  root.add(model);
  const barrel = new THREE.Group(); barrel.name = 'barrel'; root.add(barrel);   // single mesh: recoil moves the whole device
  root.updateMatrixWorld(true);
  const b2 = new THREE.Box3().setFromObject(root);
  const muzzle = new THREE.Vector3((b2.min.x + b2.max.x) / 2, (b2.min.y + b2.max.y) / 2 + 0.01, b2.min.z);
  return { root, glow, barrel, muzzle, pbr: true };
}

// Part roles for the supplied model (part numbers are the STEP solids in file order).
const DEVICE_PART_ROLES = {
  part5: 'white', part6: 'white', part7: 'white', part11: 'white',
  part10: 'grey', part3: 'grey', part4: 'grey', part8: 'grey', part9: 'grey', part14: 'grey', part20: 'grey', part26: 'grey',
  part1: 'glow', part2: 'glow',
};

function makeBridgeTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(80,190,255,0.35)'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = 'rgba(200,240,255,0.9)'; g.fillRect(0, 0, 4, 64); g.fillRect(60, 0, 4, 64);
  g.fillStyle = 'rgba(160,225,255,0.6)'; for (let y = 0; y < 64; y += 16) g.fillRect(0, y, 64, 2);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function makeFieldMaterial() {
  const m = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform float time; varying vec3 vW;
      void main(){ float s = sin(vW.y*9.0 + time*3.0 + sin(vW.x*3.0+vW.z*3.0)*1.5)*0.5+0.5;
      float sp = step(0.985, fract(sin(dot(floor(vW*24.0+time*4.0), vec3(12.9898,78.233,37.719)))*43758.5453));
      gl_FragColor = vec4(vec3(0.45,0.75,1.0)*(0.10+0.18*s) + sp*0.5, 1.0); }`,
  });
  const tick = () => { m.uniforms.time.value = performance.now() / 1000; requestAnimationFrame(tick); };
  tick();
  return m;
}

// The Directorate's clip-on screen: a small housing with a 16x16 blue LED eye and a clamp.
function makeRigCore() {
  const g = new THREE.Group();
  const eye = new EyeDisplay(EYE_PALETTES.yellow);   // EVELYN rides your rig: her yellow eye
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.03, 18), new THREE.MeshStandardMaterial({ color: 0xd8dde4, roughness: 0.5 }));
  body.rotation.x = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.005, 6, 20), new THREE.MeshBasicMaterial({ color: 0xffc83a }));
  rim.position.z = 0.016;
  const screen = new THREE.Mesh(new THREE.CircleGeometry(0.032, 20), new THREE.MeshBasicMaterial({ map: eye.tex }));
  screen.position.z = 0.0155;
  const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 0.02), new THREE.MeshStandardMaterial({ color: 0x2c3034, roughness: 0.7 }));
  clamp.position.set(0.035, -0.03, -0.005);
  g.add(body, rim, screen, clamp);
  // on the left of the rig, near the back, turned to face the player
  g.position.set(-0.075, 0.06, -0.12); g.rotation.set(-0.25, -0.75, 0); g.scale.setScalar(0.8);
  g.userData.eye = eye;
  return g;
}

const game = new Game();
game.init().catch((err) => {
  console.error(err);
  $('#loading').innerHTML = `<div style="max-width:520px;text-align:center;line-height:1.6">Could not start the game.<br><small>${String(err?.message || err)}</small><br><small>A browser with WebGL and WebAssembly support is required.</small></div>`;
});
