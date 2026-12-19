// Ambient atmosphere particles (dust, steam, embers, motes). One Points object that wraps around
// the camera in a fixed-size box, so the cost is constant whatever the chamber size.
import * as THREE from 'three';

const KINDS = {
  dust:   { color: 0xd8cdb4, size: 0.035, vel: [0, -0.03, 0], jitter: 0.05, opacity: 0.5 },
  steam:  { color: 0xe6ecef, size: 0.12, vel: [0, 0.35, 0], jitter: 0.12, opacity: 0.18 },
  embers: { color: 0xff9a3c, size: 0.05, vel: [0, 0.45, 0], jitter: 0.2, opacity: 0.85 },
  motes:  { color: 0x9fd8ff, size: 0.045, vel: [0, 0.05, 0], jitter: 0.08, opacity: 0.7 },
};
const BOX = 18;

export class AmbientParticles {
  constructor(kind, q) {
    this.k = KINDS[kind] || KINDS.dust;
    // budget scales with the quality preset (low ~ Celeron)
    const n = q.maxLights <= 2 ? 140 : q.maxLights <= 4 ? 280 : 520;
    const pos = new Float32Array(n * 3);
    this.phase = new Float32Array(n);
    for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * BOX; pos[i * 3 + 1] = (Math.random() - 0.5) * BOX * 0.6; pos[i * 3 + 2] = (Math.random() - 0.5) * BOX; this.phase[i] = Math.random() * 6.28; }
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.mat = new THREE.PointsMaterial({ color: this.k.color, size: this.k.size, transparent: true, opacity: this.k.opacity, depthWrite: false,
      blending: kind === 'embers' || kind === 'motes' ? THREE.AdditiveBlending : THREE.NormalBlending, fog: true });
    this.points = new THREE.Points(this.geo, this.mat);
    this.points.frustumCulled = false;
    this.points.userData.ownMaterial = true;
    this.t = 0;
  }
  update(dt, cam) {
    this.t += dt;
    const a = this.geo.attributes.position, v = this.k.vel, j = this.k.jitter, h = BOX / 2, hy = BOX * 0.3;
    const c = cam.position;
    for (let i = 0; i < a.count; i++) {
      const ph = this.phase[i];
      let x = a.getX(i) + (v[0] + Math.sin(this.t * 0.7 + ph) * j) * dt;
      let y = a.getY(i) + (v[1] + Math.cos(this.t * 0.5 + ph) * j * 0.5) * dt;
      let z = a.getZ(i) + (v[2] + Math.cos(this.t * 0.6 + ph * 1.3) * j) * dt;
      // wrap into the box around the camera
      if (x - c.x > h) x -= BOX; else if (x - c.x < -h) x += BOX;
      if (y - c.y > hy) y -= BOX * 0.6; else if (y - c.y < -hy) y += BOX * 0.6;
      if (z - c.z > h) z -= BOX; else if (z - c.z < -h) z += BOX;
      a.setXYZ(i, x, y, z);
    }
    a.needsUpdate = true;
  }
  dispose() { this.points.parent?.remove(this.points); this.geo.dispose(); this.mat.dispose(); }
}
