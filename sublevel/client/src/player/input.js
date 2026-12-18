// Unified input: Meta Quest controllers through WebXR (xr-standard gamepad
// mapping) or keyboard + mouse on desktop. Produces hand poses in rig space.
import * as THREE from 'three';

class HandInput {
  constructor(side) {
    this.side = side; // 0 left, 1 right
    this.local = new THREE.Vector3(); this.quat = new THREE.Quaternion();
    this.rayLocal = new THREE.Vector3(); this.rayQuat = new THREE.Quaternion();
    this.present = false; this.gamepad = null; this.source = null;
    this.btn = { grip: false, trigger: false, a: false, b: false, stick: false };
    this.prev = { ...this.btn };
    this.stick = new THREE.Vector2();
  }
  down(n) { return this.btn[n] && !this.prev[n]; }
  up(n) { return !this.btn[n] && this.prev[n]; }
  pulse(intensity = 0.5, ms = 40) {
    const h = this.gamepad?.hapticActuators?.[0] || this.source?.gamepad?.hapticActuators?.[0];
    if (h?.pulse) h.pulse(Math.min(1, intensity), ms).catch?.(() => { });
    else if (h?.playEffect) h.playEffect('dual-rumble', { duration: ms, strongMagnitude: intensity, weakMagnitude: intensity }).catch?.(() => { });
  }
}

export class Input {
  constructor(renderer, rig, camera, dom) {
    this.renderer = renderer; this.rig = rig; this.camera = camera; this.dom = dom;
    this.hands = [new HandInput(0), new HandInput(1)];
    this.xr = false;
    this.keys = new Set(); this.keysPrev = new Set();
    this.mouse = { dx: 0, dy: 0, left: false, right: false, leftPrev: false, rightPrev: false, locked: false };
    this.yaw = 0; this.pitch = 0;
    this.sim = null; // test hook: {hands:[{pos,grip}], head}
    this.grips = []; this.rays = [];
    for (let i = 0; i < 2; i++) {
      const grip = renderer.xr.getControllerGrip(i); rig.add(grip);
      const ray = renderer.xr.getController(i); rig.add(ray);
      grip.addEventListener('connected', (e) => this.bind(i, e.data));
      grip.addEventListener('disconnected', () => { for (const h of this.hands) if (h.ctrl === i) { h.present = false; h.ctrl = null; } });
      this.grips.push(grip); this.rays.push(ray);
    }
    addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') return; this.keys.add(e.code); if (['Tab', 'Space'].includes(e.code)) e.preventDefault(); });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    dom.addEventListener('mousedown', (e) => { if (e.button === 0) this.mouse.left = true; if (e.button === 2) this.mouse.right = true; });
    addEventListener('mouseup', (e) => { if (e.button === 0) this.mouse.left = false; if (e.button === 2) this.mouse.right = false; });
    dom.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('mousemove', (e) => { if (this.mouse.locked) { this.mouse.dx += e.movementX; this.mouse.dy += e.movementY; } });
    document.addEventListener('pointerlockchange', () => { this.mouse.locked = document.pointerLockElement === dom; });
  }
  bind(i, source) {
    const h = this.hands[source.handedness === 'left' ? 0 : 1];
    h.ctrl = i; h.source = source; h.gamepad = source.gamepad; h.present = true;
  }
  lock() { if (!this.xr && this.dom.requestPointerLock) this.dom.requestPointerLock(); }

  key(c) { return this.keys.has(c); }
  keyDown(c) { return this.keys.has(c) && !this.keysPrev.has(c); }
  click() { return this.mouse.left && !this.mouse.leftPrev; }

  update(dt) {
    this.xr = this.renderer.xr.isPresenting;
    for (const h of this.hands) h.prev = { ...h.btn };
    if (this.xr) {
      for (const h of this.hands) {
        if (h.ctrl == null) { h.present = false; continue; }
        const g = this.grips[h.ctrl], r = this.rays[h.ctrl];
        h.local.copy(g.position); h.quat.copy(g.quaternion);
        h.rayLocal.copy(r.position); h.rayQuat.copy(r.quaternion);
        const gp = h.source?.gamepad;
        if (gp) {
          h.gamepad = gp;
          const b = (n) => !!(gp.buttons[n] && (gp.buttons[n].pressed || gp.buttons[n].value > 0.55));
          h.btn = { trigger: b(0), grip: b(1), stick: b(3), a: b(4), b: b(5) };
          h.stick.set(gp.axes[2] || 0, gp.axes[3] || 0);
          if (Math.abs(h.stick.x) < 0.15) h.stick.x = 0; if (Math.abs(h.stick.y) < 0.15) h.stick.y = 0;
        }
      }
    } else if (this.sim) {
      // automated tests drive the exact same XR code path with synthetic poses
      this.camera.position.copy(this.sim.head || new THREE.Vector3(0, 1.4, 0));
      this.sim.hands.forEach((s, i) => { const h = this.hands[i]; h.present = true; h.local.copy(s.pos); h.btn = { grip: !!s.grip, trigger: !!s.trigger, a: !!s.a, b: !!s.b, stick: false }; });
    } else {
      // desktop: mouse look, hands posed in front of the camera
      const sens = 0.0023;
      this.yaw -= this.mouse.dx * sens; this.pitch -= this.mouse.dy * sens;
      this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch));
      this.mouse.dx = this.mouse.dy = 0;
      this.camera.quaternion.setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'));
      this.hands[0].btn = { grip: this.mouse.right, trigger: false, a: false, b: false, stick: false };
      this.hands[1].btn = { grip: false, trigger: this.mouse.left, a: false, b: false, stick: false };
      for (const h of this.hands) h.present = true;
    }
  }
  endFrame() {
    this.keysPrev = new Set(this.keys);
    this.mouse.leftPrev = this.mouse.left; this.mouse.rightPrev = this.mouse.right;
  }
  // World-space aim ray for UI: right controller in XR, screen center on desktop.
  aimRay(hand = 1) {
    const o = new THREE.Vector3(), d = new THREE.Vector3(0, 0, -1);
    if (this.xr && this.hands[hand].present) {
      const r = this.rays[this.hands[hand].ctrl];
      r.getWorldPosition(o); d.applyQuaternion(r.getWorldQuaternion(new THREE.Quaternion()));
    } else { this.camera.getWorldPosition(o); d.applyQuaternion(this.camera.getWorldQuaternion(new THREE.Quaternion())); }
    return { origin: o, dir: d };
  }
}
