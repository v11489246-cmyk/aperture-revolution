// Displacement-device viewmodel animation: recoil, firing effects and idle motion.
// Everything here is delta-time driven and purely visual: it never changes the player's aim
// (Player.yaw/pitch) or the ray the portals are fired along.
import * as THREE from 'three';

// Recoil timeline per shot: a fast kick to peak, a short hold at the peak, then a damped spring
// back to rest. A shot fired during the return re-kicks from the current value (it never adds up
// beyond the peak), and the spring always settles at exactly zero, so there is no lasting offset.
export const RECOIL = {
  kickTime: 0.045,   // s from current value to peak
  holdTime: 0.05,    // s held at peak
  stiffness: 170,    // spring constant for the return
  damping: 19,       // slightly under critical (2*sqrt(170) ≈ 26) for a small mechanical overshoot
  back: 0.075,       // m the device moves towards the camera at peak
  up: 0.022,         // m the device rises at peak
  pitch: 0.17,       // rad muzzle climb at peak
  roll: 0.05,        // rad maximum random roll
  camPitch: 0.011,   // rad visual-only camera kick at peak
  barrel: 0.035,     // m the barrel/emitter assembly slides back (lags the body)
  prongs: 0.35,      // fraction the prongs spread
};

export class Spring {
  constructor(k, c) { this.k = k; this.c = c; this.x = 0; this.v = 0; }
  step(dt, target = 0) {
    // semi-implicit Euler in small sub-steps: stable at any frame rate a Chromebook produces
    let t = Math.min(dt, 0.1);
    while (t > 1e-6) {
      const h = Math.min(t, 1 / 240);
      this.v += (-this.k * (this.x - target) - this.c * this.v) * h;
      this.x += this.v * h;
      t -= h;
    }
    if (Math.abs(this.x - target) < 1e-5 && Math.abs(this.v) < 1e-4) { this.x = target; this.v = 0; }
    return this.x;
  }
}

export class Recoil {
  constructor() {
    this.phase = 'rest'; this.t = 0; this.value = 0; this.from = 0;
    this.spring = new Spring(RECOIL.stiffness, RECOIL.damping);
    this.rollDir = 1; this.shots = 0;
  }
  fire() {
    this.from = this.value; this.phase = 'kick'; this.t = 0; this.shots++;
    this.rollDir = Math.random() < 0.5 ? -1 : 1;
  }
  update(dt) {
    dt = Math.max(0, Math.min(dt, 0.1));
    if (this.phase === 'kick') {
      this.t += dt;
      const u = Math.min(1, this.t / RECOIL.kickTime);
      this.value = this.from + (1 - this.from) * (1 - (1 - u) * (1 - u) * (1 - u)); // ease-out cubic
      if (u >= 1) { this.phase = 'hold'; this.t = 0; this.value = 1; }
    } else if (this.phase === 'hold') {
      this.t += dt; this.value = 1;
      if (this.t >= RECOIL.holdTime) { this.phase = 'return'; this.spring.x = 1; this.spring.v = 0; }
    } else if (this.phase === 'return') {
      this.value = this.spring.step(dt, 0);
      if (this.value === 0 && this.spring.v === 0) this.phase = 'rest';
    }
    return this.value;
  }
}

// Drives the device group, its moving parts and the firing effects.
export class WeaponAnimator {
  constructor() {
    this.recoil = new Recoil();
    this.barrel = new Spring(260, 22);     // barrel slide follows the body with a lag
    this.prong = new Spring(120, 9);       // prongs ring a little longer
    this.landSpring = new Spring(90, 12);  // jump/land dip
    this.deploy = 1;                       // 1 = lowered, eases to 0 when the device is acquired
    this.flash = 0; this.color = new THREE.Color(0x2f9bff);
    this.idleT = 0; this.runBlend = 0; this.camKick = 0;
    this.fizzle = 0; this.lastIndex = 0;
  }
  fire(index, color) {
    this.recoil.fire();
    this.flash = 1; this.lastIndex = index;
    this.color.set(color);
    this.barrel.v -= 6; this.prong.v += 9;
  }
  invalid() { this.fizzle = 1; }
  land(strength) { this.landSpring.v -= Math.min(2.5, strength * 0.6); }
  jump() { this.landSpring.v += 0.8; }
  startDeploy() { this.deploy = 1; }

  // Returns a pose for this frame; `move` = { speed (0..1 of run speed), bob, grounded, held, sway }
  update(dt, move) {
    dt = Math.max(0, Math.min(dt, 0.1));
    const r = this.recoil.update(dt);
    this.barrel.step(dt, -r);
    this.prong.step(dt, 0);
    this.landSpring.step(dt, 0);
    this.deploy = Math.max(0, this.deploy - dt * 2.2);
    this.flash = Math.max(0, this.flash - dt * 14);
    this.fizzle = Math.max(0, this.fizzle - dt * 3);
    this.idleT += dt;
    this.runBlend += ((move.speed || 0) - this.runBlend) * (1 - Math.exp(-dt * 8));
    this.camKick = r * RECOIL.camPitch;
    const d = this.deploy * this.deploy * (3 - 2 * this.deploy);
    const idle = 1 - this.runBlend;
    const breathe = Math.sin(this.idleT * 1.6) * 0.004 * idle;
    const shake = this.fizzle > 0 ? Math.sin(this.idleT * 70) * 0.006 * this.fizzle : 0;
    const sway = move.sway || { x: 0, y: 0 };
    const land = this.landSpring.x;
    return {
      x: 0.17 - sway.x * 0.5 + shake + Math.sin(this.idleT * 7) * 0.01 * this.runBlend,
      y: -0.185 + sway.y * 0.5 + (move.bob || 0) * 0.6 + breathe + land * 0.05 - (move.held ? 0.05 : 0) + r * RECOIL.up - d * 0.35,
      z: -0.46 + r * RECOIL.back,
      rx: 0.06 + r * RECOIL.pitch + land * 0.1 - d * 0.9,
      ry: 0.14 + sway.x,
      rz: r * RECOIL.roll * this.recoil.rollDir + Math.sin(this.idleT * 3.5) * 0.02 * this.runBlend,
      barrel: this.barrel.x * RECOIL.barrel,
      prong: 1 + Math.max(-0.2, this.prong.x * 0.04 + r * RECOIL.prongs),
      flash: this.flash,
      glow: 1 + this.flash * 1.5 + Math.sin(this.idleT * 4) * 0.08,
    };
  }
}

// Additive muzzle flash for the viewmodel scene: a star sprite plus a cone of light.
export function makeMuzzleFlash() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.25, 'rgba(255,255,255,0.7)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 3;
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.beginPath(); g.moveTo(32, 32); g.lineTo(32 + Math.cos(a) * 30, 32 + Math.sin(a) * 30); g.stroke(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, opacity: 0 });
  const s = new THREE.Sprite(mat); s.renderOrder = 10; s.scale.setScalar(0.001);
  return s;
}
