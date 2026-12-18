// Pooled GPU point particles (one draw call) for chips, sparks, splashes,
// smoke, transformation bursts and ambient dust.
import * as THREE from 'three';

const MAX = 3000;
export class Particles {
  constructor(scene) {
    this.pos = new Float32Array(MAX * 3); this.col = new Float32Array(MAX * 3); this.size = new Float32Array(MAX);
    this.vel = new Float32Array(MAX * 3); this.life = new Float32Array(MAX); this.maxLife = new Float32Array(MAX);
    this.grav = new Float32Array(MAX); this.drag = new Float32Array(MAX); this.size0 = new Float32Array(MAX);
    this.next = 0;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('size', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    this.geo = g;
    const mat = new THREE.ShaderMaterial({
      uniforms: { scale: { value: 600 } },
      vertexShader: `attribute float size; attribute vec3 color; varying vec3 vC;
        uniform float scale;
        void main(){ vC=color; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=size*scale/max(0.1,-mv.z); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying vec3 vC; void main(){ vec2 d=gl_PointCoord-0.5; float a=1.0-smoothstep(0.2,0.5,length(d)); if(a<0.02) discard; gl_FragColor=vec4(vC,a); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(g, mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
    this._c = new THREE.Color();
  }
  emit(p, o = {}) {
    const n = o.count || 10; const c = this._c.set(o.color ?? 0xffffff);
    for (let k = 0; k < n; k++) {
      const i = this.next; this.next = (this.next + 1) % MAX;
      const s = o.spread ?? 0.05;
      this.pos[i * 3] = p.x + (Math.random() - 0.5) * s; this.pos[i * 3 + 1] = p.y + (Math.random() - 0.5) * s; this.pos[i * 3 + 2] = p.z + (Math.random() - 0.5) * s;
      const sp = (o.speed ?? 2) * (0.4 + Math.random() * 0.6);
      let dx = Math.random() - 0.5, dy = Math.random() - 0.5, dz = Math.random() - 0.5;
      if (o.dir) { dx = o.dir.x + dx * (o.cone ?? 0.6); dy = o.dir.y + dy * (o.cone ?? 0.6); dz = o.dir.z + dz * (o.cone ?? 0.6); }
      const l = Math.hypot(dx, dy, dz) || 1;
      this.vel[i * 3] = dx / l * sp; this.vel[i * 3 + 1] = dy / l * sp + (o.up ?? 0); this.vel[i * 3 + 2] = dz / l * sp;
      const v = o.vary ?? 0.2;
      this.col[i * 3] = c.r * (1 - v + Math.random() * v); this.col[i * 3 + 1] = c.g * (1 - v + Math.random() * v); this.col[i * 3 + 2] = c.b * (1 - v + Math.random() * v);
      this.maxLife[i] = this.life[i] = (o.life ?? 0.8) * (0.6 + Math.random() * 0.4);
      this.size0[i] = this.size[i] = (o.size ?? 0.04) * (0.6 + Math.random() * 0.8);
      this.grav[i] = o.gravity ?? -9.8; this.drag[i] = o.drag ?? 0.5;
    }
  }
  update(dt) {
    for (let i = 0; i < MAX; i++) {
      if (this.life[i] <= 0) { if (this.size[i] !== 0) this.size[i] = 0; continue; }
      this.life[i] -= dt;
      const d = Math.exp(-this.drag[i] * dt);
      this.vel[i * 3] *= d; this.vel[i * 3 + 1] = this.vel[i * 3 + 1] * d + this.grav[i] * dt; this.vel[i * 3 + 2] *= d;
      this.pos[i * 3] += this.vel[i * 3] * dt; this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      this.size[i] = this.life[i] > 0 ? this.size0[i] * Math.min(1, this.life[i] / this.maxLife[i] * 2) : 0;
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.size.needsUpdate = true; this.geo.attributes.color.needsUpdate = true;
  }
}

// Floating dust motes around the viewer (normal blending so they read in dark rooms)
export class Dust {
  constructor(scene, count = 350, radius = 7) {
    this.r = radius; this.count = count;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i++) pos[i] = (Math.random() - 0.5) * radius * 2;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.pos = pos; this.geo = g;
    this.points = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xbfae90, size: 0.018, transparent: true, opacity: 0.45, depthWrite: false }));
    this.points.frustumCulled = false;
    scene.add(this.points);
    this.t = 0;
  }
  update(dt, center) {
    this.t += dt;
    const r = this.r, p = this.pos;
    for (let i = 0; i < this.count; i++) {
      p[i * 3] += Math.sin(this.t * 0.3 + i) * 0.02 * dt; p[i * 3 + 1] -= 0.03 * dt; p[i * 3 + 2] += Math.cos(this.t * 0.2 + i * 1.3) * 0.02 * dt;
      for (let a = 0; a < 3; a++) {
        const c = a === 0 ? center.x : a === 1 ? center.y : center.z;
        if (p[i * 3 + a] < c - r) p[i * 3 + a] += r * 2; else if (p[i * 3 + a] > c + r) p[i * 3 + a] -= r * 2;
      }
    }
    this.geo.attributes.position.needsUpdate = true;
  }
}
