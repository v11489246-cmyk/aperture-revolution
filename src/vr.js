// WebXR (VR headset) support.
//
// The headset view is rendered by a dedicated camera (this.cam) inside a rig group that follows the
// player: the rig sits so that the headset's neutral position lands on the player's eye, and turns
// with snap-turn. The player's yaw and pitch follow the head, so walking goes where you look and
// portal teleports (which change the player's yaw) turn the rig with them. The game's ordinary
// camera (game.camera) is kept as a copy of the head's world pose so every system that reads it
// (audio listener, culling, cores looking at you) works unchanged.
//
// Controls (standard WebXR gamepad layout):
//   left stick move · X or Y (or left stick click) sprint · right stick left/right snap turn 30°
//   right trigger blue portal · left trigger orange portal · either grip use / grab / drop
//   A jump · B crouch (hold) · either trigger throws a held object · click both sticks together: leave VR (the game pauses)
import * as THREE from 'three';
import { PORTAL_COLORS } from './portals.js';
import { makeHand, setTrigger } from './hands.js';

const SNAP = Math.PI / 6;
const LEAN = 0.22;          // how far your real head may move from the body before the body follows
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
const _v = new THREE.Vector3(), _f = new THREE.Vector3();

export class VR {
  constructor(game) {
    this.game = game;
    this.renderer = game.renderer;
    this.xr = this.renderer.xr;
    this.xr.enabled = true;
    this.xr.setReferenceSpaceType('local');
    this.presenting = false;
    this.supported = false;
    this.turn = 0; this.lastYaw = null;
    this.h0 = null;                       // calibrated neutral head position (rig space)
    this.axis = { x: 0, y: 0 };
    this.snapArmed = true; this.menuWas = false;
    this.rig = new THREE.Group(); this.rig.name = 'vr-rig';
    this.cam = new THREE.PerspectiveCamera(70, 1, 0.05, 300);
    this.rig.add(this.cam);
    this.anchor = new THREE.Object3D();   // interpolated eye position from the player
    this.hands = { left: null, right: null };
    this.slots = [];
    for (let i = 0; i < 2; i++) {
      const ray = this.xr.getController(i), grip = this.xr.getControllerGrip(i);
      const slot = { ray, grip, source: null, hand: null };
      ray.addEventListener('connected', (e) => {
        slot.source = e.data; slot.hand = e.data.handedness === 'left' ? 'left' : 'right';
        this.hands[slot.hand] = slot;
        slot.marker.scale.x = slot.hand === 'left' ? -1 : 1;
        slot.line.material.color.copy(PORTAL_COLORS[slot.hand === 'left' ? 1 : 0]);
      });
      ray.addEventListener('disconnected', () => { if (this.hands[slot.hand] === slot) this.hands[slot.hand] = null; slot.source = null; slot.hand = null; });
      // aim line and your hand (src/hands.js; no arm), which holds the gun on the right
      const lg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, -0.08), new THREE.Vector3(0, 0, -2.2)]);
      slot.line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false }));
      slot.line.renderOrder = 7;
      ray.add(slot.line);
      slot.marker = makeHand('right');
      grip.add(slot.marker);
      this.rig.add(ray, grip);
      this.slots.push(slot);
    }
    this.makePanel();
    this.xr.addEventListener('sessionstart', () => this.onStart());
    this.xr.addEventListener('sessionend', () => this.onEnd());
    navigator.xr?.isSessionSupported?.('immersive-vr').then((ok) => {
      this.supported = !!ok;
      for (const b of document.querySelectorAll('.vr-btn')) b.classList.toggle('hidden', !ok);
      // launched as the Quest app (start URL ?app=quest): go straight into VR once the title is up.
      // Opening the app from its icon counts as the click a headset needs to start VR; if the
      // headset still refuses, the Enter VR button on the title screen is there.
      if (ok && new URLSearchParams(location.search).get('app') === 'quest') {
        const wait = setInterval(() => { if (game.state === 'title') { clearInterval(wait); this.enter(); } }, 100);
      }
    }).catch(() => {});
  }

  async enter() {
    if (this.presenting || !navigator.xr) return;
    try {
      const session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor'] });
      await this.xr.setSession(session);
    } catch (e) {
      this.game.toast?.('VR COULD NOT START: ' + (e?.message || e));
    }
  }
  exit() { this.xr.getSession()?.end(); }

  onStart() {
    const g = this.game;
    this.presenting = true;
    this.h0 = null; this.lastYaw = null;
    document.body.classList.add('in-vr');
    if (g.state === 'title') g.uiAction('continue-or-new');
    else if (g.state === 'paused') g.resume();
  }
  onEnd() {
    const g = this.game;
    this.presenting = false;
    document.body.classList.remove('in-vr');
    this.rig.removeFromParent();
    for (const a of ['portal0', 'portal1', 'use', 'jump', 'crouch', 'throw', 'sprint']) this.set(a, false);
    this.axis.x = this.axis.y = 0;
    g.restoreDevice?.();
    if (g.player) { g.player.rollQ?.identity(); }
    if (g.state === 'playing') g.pause();
  }

  // virtual buttons: Input.held/pressed also look for 'XR:<action>'
  set(action, on) {
    const inp = this.game.input, c = 'XR:' + action;
    if (on) { if (!inp.down.has(c)) inp.edges.add(c); inp.down.add(c); } else inp.down.delete(c);
  }

  // read the controllers (once per frame, before the game handles actions)
  poll() {
    if (!this.presenting) return;
    const R = this.hands.right?.source?.gamepad, L = this.hands.left?.source?.gamepad;
    const b = (gp, i) => !!gp?.buttons?.[i]?.pressed;
    const paused = this.game.state === 'paused';
    // holding something, a trigger throws it; that trigger then fires no portal until it's let go
    const holding = !!this.game.held, tR = b(R, 0), tL = b(L, 0);
    if (!tR) this.latchR = false;
    if (!tL) this.latchL = false;
    if (holding && !paused && ((tR && !this.prevR) || (tL && !this.prevL))) { this.latchR = tR; this.latchL = tL; }
    this.prevR = tR; this.prevL = tL;
    this.set('throw', !paused && holding && (this.latchR || this.latchL));
    this.set('portal0', !paused && !holding && tR && !this.latchR);
    this.set('portal1', !paused && !holding && tL && !this.latchL);
    this.set('use', b(R, 1) || b(L, 1));
    this.set('jump', b(R, 4));
    this.set('crouch', b(R, 5));
    this.set('sprint', b(L, 4) || b(L, 5) || b(L, 3));
    for (const [sl, gp] of [[this.hands.right, R], [this.hands.left, L]]) if (sl) setTrigger(sl.marker, gp?.buttons?.[0]?.value ?? 0);
    // a trigger while paused (a headset can't show the menu) resumes
    if (paused && (b(R, 0) || b(L, 0))) this.game.resume();
    const menu = b(L, 3) && b(R, 3);
    if (menu && !this.menuWas) this.exit();
    this.menuWas = menu;
    const dz = (x) => Math.abs(x) < 0.15 ? 0 : x;
    const lx = dz(L?.axes?.[2] ?? L?.axes?.[0] ?? 0), ly = dz(L?.axes?.[3] ?? L?.axes?.[1] ?? 0);
    this.axis.x = lx; this.axis.y = -ly;
    const rx = R?.axes?.[2] ?? R?.axes?.[0] ?? 0;
    if (Math.abs(rx) > 0.65) { if (this.snapArmed) { this.turn -= Math.sign(rx) * SNAP; this.snapArmed = false; } }
    else if (Math.abs(rx) < 0.3) this.snapArmed = true;
  }

  // place the rig on the player and work out where the head is; called at the start of render()
  update(alpha) {
    const g = this.game, pl = g.player;
    const scene = g.world.scene;
    if (this.rig.parent !== scene) scene.add(this.rig);
    const cxr = this.xr.getCamera();
    // head pose in rig space (set by three.js for this XR frame)
    cxr.matrix.decompose(_p, _q, _s);
    // head centre: between the eyes
    const cs = cxr.cameras;
    if (cs.length === 2) _p.setFromMatrixPosition(cs[0].matrix).add(_v.setFromMatrixPosition(cs[1].matrix)).multiplyScalar(0.5);
    _f.set(0, 0, -1).applyQuaternion(_q);
    const headYaw = Math.abs(_f.y) < 0.99 ? Math.atan2(-_f.x, -_f.z) : 0;
    const headPitch = Math.asin(THREE.MathUtils.clamp(_f.y, -1, 1));
    if (this.lastYaw === null) this.turn = pl.yaw - headYaw;
    else this.turn += pl.yaw - this.lastYaw;          // portals and respawns turn the player
    pl.yaw = this.turn + headYaw;
    pl.pitch = THREE.MathUtils.clamp(headPitch, -1.55, 1.55);
    pl.rollQ?.identity();
    this.lastYaw = pl.yaw;
    // the body follows the head when you physically walk or lean too far
    if (!this.h0) this.h0 = _p.clone();
    _v.set(_p.x - this.h0.x, 0, _p.z - this.h0.z);
    if (_v.length() > LEAN) { _v.setLength(_v.length() - LEAN); this.h0.x += _v.x; this.h0.z += _v.z; }
    // interpolated eye (bob, landing dip and lift rides included) without the desktop camera roll
    const roll = pl.camRoll; pl.camRoll = 0;
    pl.updateCamera(this.anchor, Math.min(1, alpha));
    pl.camRoll = roll;
    this.rig.quaternion.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, this.turn);
    this.rig.position.copy(this.anchor.position).sub(_v.copy(this.h0).applyQuaternion(this.rig.quaternion));
    this.rig.updateMatrixWorld(true);
    const cam = this.cam, gc = g.camera;
    cam.near = gc.near; cam.far = gc.far;
    this.xr.updateCamera(cam);
    // mirror the head into the game camera (world space) for the rest of the game
    cam.matrixWorld.decompose(gc.position, gc.quaternion, _s);
    gc.updateMatrixWorld(true);
  }

  // aim ray from the right controller (null when there is none: aim with the head)
  aim() {
    const s = this.hands.right;
    if (!this.presenting || !s?.source) return null;
    s.ray.updateMatrixWorld(true);
    const origin = new THREE.Vector3().setFromMatrixPosition(s.ray.matrixWorld);
    const dir = new THREE.Vector3(0, 0, -1).transformDirection(s.ray.matrixWorld);
    return { origin, dir };
  }

  // the portal device rides on the right controller
  poseDevice(device, hasGun) {
    const s = this.hands.right;
    const parent = s ? s.ray : this.cam;
    if (device.parent !== parent) parent.add(device);
    if (s) { device.position.set(0, -0.035, 0.06); device.rotation.set(0, 0, 0); }
    else { device.position.set(0.22, -0.25, -0.45); device.rotation.set(0, 0, 0); }
    device.scale.setScalar(0.85);
    device.visible = hasGun;
    for (const sl of this.slots) { sl.marker.visible = !!sl.source; sl.line.visible = !!sl.source && (sl === s ? hasGun : sl === this.hands.left && hasGun && this.game.gunMode !== 'blue'); }
  }

  // ---- in-headset text: subtitles, prompts and notices (the page's HUD is not visible in VR) ----
  makePanel() {
    const c = this.canvas = document.createElement('canvas');
    c.width = 1024; c.height = 256;
    this.ctx = c.getContext('2d');
    this.tex = new THREE.CanvasTexture(c);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.panel = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.225),
      new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
    this.panel.position.set(0, -0.32, -1.1);
    this.panel.rotation.x = -0.25;
    this.panel.renderOrder = 999;
    this.panel.visible = false;
    this.cam.add(this.panel);
    this.panelText = '';
  }
  updatePanel() {
    const q = (s) => document.querySelector(s)?.textContent || '';
    const subOn = document.querySelector('#subtitle')?.classList.contains('on') && q('#subtitle .text');
    const toastOn = document.querySelector('#toast')?.classList.contains('on');
    const paused = this.game.state === 'paused';
    const lines = [];
    if (paused) lines.push(['', 'PAUSED · pull a trigger to resume · click both sticks to leave VR']);
    if (subOn) lines.push([q('#subtitle .speaker'), q('#subtitle .text')]);
    if (toastOn && q('#toast')) lines.push(['', q('#toast')]);
    const pr = q('#prompt').replace(/^E\s+/, 'GRIP  ');
    if (pr) lines.push(['', pr]);
    const key = JSON.stringify(lines);
    if (key === this.panelText) return;
    this.panelText = key;
    this.panel.visible = lines.length > 0;
    const ctx = this.ctx, W = this.canvas.width, H = this.canvas.height;
    ctx.clearRect(0, 0, W, H);
    if (!lines.length) { this.tex.needsUpdate = true; return; }
    ctx.fillStyle = 'rgba(8,12,16,0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    let y = 18;
    for (const [who, text] of lines) {
      if (who) { ctx.fillStyle = '#7fd0ff'; ctx.font = 'bold 30px sans-serif'; ctx.fillText(who, W / 2, y); y += 38; }
      ctx.fillStyle = '#f2f4f5'; ctx.font = '34px sans-serif';
      for (const l of wrap(ctx, text, W - 60)) { if (y > H - 40) break; ctx.fillText(l, W / 2, y); y += 42; }
      y += 6;
    }
    this.tex.needsUpdate = true;
  }
}

function wrap(ctx, text, max) {
  const out = []; let line = '';
  for (const w of String(text).split(/\s+/)) {
    const t = line ? line + ' ' + w : w;
    if (ctx.measureText(t).width > max && line) { out.push(line); line = w; } else line = t;
  }
  if (line) out.push(line);
  return out;
}
