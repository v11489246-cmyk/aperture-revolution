// Online co-op for two players (PeerJS: a WebRTC data channel between the two browsers; the public
// PeerJS server only introduces them, and its relay helps when a network blocks direct links).
//
// Model: both browsers build and simulate the same level. The host is in charge of the level (which
// level is loaded, finishing it) and of every cube nobody else is carrying. Each player sends their own
// position and the cube they carry; portals (one shared pair: either player can open either colour)
// and switch presses are sent as events. Floor buttons count the partner standing on them.
//
// Messages: hello · level {i, cp} · st {p, yaw, pitch, crouch, held, hp} · cubes [[i, pos, rot, vel]]
//           portal {i, pos, n, up} | {i, close} · sw {k} · exit · bye
import * as THREE from 'three';
import { makePlayerModel } from './player.js';
import { PORTAL_COLORS } from './portals.js';
import { saveGuard } from './settings.js';

const PREFIX = 'aperture-revolution-coop-';
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const SEND_HZ = 20;

export function roomCode() { let s = ''; for (let i = 0; i < 5; i++) s += ALPHABET[Math.floor(Math.random() * ALPHABET.length)]; return s; }

// test/self-hosting hooks: ?peerHost=localhost&peerPort=9000&peerPath=/&peerSecure=0&ice=none
function peerOptions() {
  const q = new URLSearchParams(location.search), o = {};
  if (q.get('peerHost')) { o.host = q.get('peerHost'); o.port = +(q.get('peerPort') || 443); o.path = q.get('peerPath') || '/'; o.secure = q.get('peerSecure') !== '0'; }
  if (q.get('ice') === 'none') o.config = { iceServers: [] };
  return o;
}

export class Coop {
  constructor(game) {
    this.game = game;
    this.role = null;          // 'host' | 'guest' | null
    this.peer = null; this.conn = null;
    this.code = '';
    this.connected = false;
    this.remote = null;        // { pos, yaw, pitch, crouch, held, hp, at }
    this.avatar = null; this.remoteBody = null; this.remoteCollider = null;
    this.sendT = 0;
    this.applying = false;     // true while applying a partner's event (do not echo it back)
    this.stats = { sent: 0, recv: 0 };
  }
  get active() { return this.connected; }
  status(text) { const el = document.querySelector('#coop-status'); if (el) el.textContent = text; this.lastStatus = text; }

  async load() {
    if (this.Peer) return this.Peer;
    const m = await import('peerjs');
    this.Peer = m.Peer || m.default?.Peer || m.default;
    return this.Peer;
  }

  async host() {
    this.leave(true);
    const Peer = await this.load();
    this.role = 'host';
    this.code = roomCode();
    this.status('Opening a room…');
    const peer = this.peer = new Peer(PREFIX + this.code.toLowerCase(), peerOptions());
    peer.on('open', () => { this.status(`Room code ${this.code} · waiting for your partner to join`); document.querySelector('#coop-code').textContent = this.code; });
    peer.on('connection', (c) => {
      if (this.conn && this.conn.open) { c.on('open', () => { c.send({ t: 'full' }); setTimeout(() => c.close(), 200); }); return; }
      this.bind(c);
    });
    peer.on('error', (e) => this.onError(e));
  }

  async join(code) {
    code = String(code || '').trim().toUpperCase();
    if (code.length < 4) { this.status('Type the room code your partner sees'); return; }
    this.leave(true);
    const Peer = await this.load();
    this.role = 'guest';
    this.code = code;
    this.status('Connecting…');
    const peer = this.peer = new Peer(undefined, peerOptions());
    peer.on('open', () => this.bind(peer.connect(PREFIX + code.toLowerCase(), { reliable: true })));
    peer.on('error', (e) => this.onError(e));
  }

  onError(e) {
    const type = e?.type || '';
    const msg = type === 'peer-unavailable' ? 'No room with that code' : type === 'unavailable-id' ? 'That room code is taken, try again'
      : type === 'network' || type === 'server-error' || type === 'socket-error' ? 'Cannot reach the co-op server (check the internet connection)' : 'Co-op error: ' + (e?.message || type);
    this.status(msg);
    if (!this.connected) { this.peer?.destroy(); this.peer = null; this.role = null; }
  }

  bind(c) {
    this.conn = c;
    c.on('open', () => {
      this.connected = true;
      this.status(this.role === 'host' ? `Partner connected · room ${this.code}` : `Connected to room ${this.code} · the host chooses the level`);
      this.game.toast?.('PARTNER CONNECTED');
      document.body.classList.add('coop-on');
      saveGuard.off = this.role === 'guest';
      this.send({ t: 'hello', role: this.role });
      const g = this.game;
      if (this.role === 'host' && g.world && (g.state === 'playing' || g.state === 'paused' || g.state === 'dead')) this.sendLevel();
    });
    c.on('data', (m) => this.onMessage(m));
    c.on('close', () => this.onClose());
    c.on('error', () => this.onClose());
  }

  onClose() {
    if (!this.connected) return;
    this.connected = false;
    saveGuard.off = false;
    document.body.classList.remove('coop-on');
    this.removeAvatar();
    this.remote = null;
    this.game.toast?.('PARTNER DISCONNECTED');
    this.status('Partner left');
    if (this.role === 'guest') { this.peer?.destroy(); this.peer = null; this.role = null; }
  }

  leave(quiet = false) {
    if (this.conn?.open) try { this.conn.send({ t: 'bye' }); } catch { /* closing anyway */ }
    this.conn?.close(); this.peer?.destroy();
    this.conn = null; this.peer = null; this.role = null; this.connected = false;
    saveGuard.off = false;
    document.body.classList.remove('coop-on');
    this.removeAvatar(); this.remote = null;
    if (!quiet) this.status('Not connected');
    const el = document.querySelector('#coop-code'); if (el) el.textContent = '—';
  }

  send(m) { if (this.conn?.open) { this.conn.send(m); this.stats.sent++; } }

  // ---------------------------------------------------------------- level
  sendLevel() { const g = this.game; this.send({ t: 'level', i: g.chamber, cp: g.checkpoint !== g.spawn ? g.checkpoint : null }); }
  // called at the end of every level load
  onLevelLoaded() {
    this.removeAvatar();
    if (this.connected && this.role === 'host') this.sendLevel();
    if (this.connected) this.ensureAvatar();
  }
  // the guest reaching an exit finishes the level for both (the host loads the next one)
  guestExit() { this.send({ t: 'exit', i: this.game.chamber }); this.game.toast?.('EXIT REACHED · WAITING FOR THE HOST'); }

  // ---------------------------------------------------------------- per frame
  update(dt) {
    if (!this.connected) return;
    const g = this.game;
    if (!g.world || g.state === 'transition') return;
    this.ensureAvatar();
    this.updateAvatar(dt);
    this.sendT += dt;
    if (this.sendT < 1 / SEND_HZ) return;
    this.sendT = 0;
    const pl = g.player, p = pl.pos;
    const msg = { t: 'st', i: g.chamber, p: [p.x, p.y, p.z], yaw: pl.yaw, pitch: pl.pitch, crouch: !!pl.crouched, hp: pl.health, held: -1 };
    if (g.held) {
      const k = g.cubes.indexOf(g.held);
      if (k >= 0) { const b = g.held.body, t = b.translation(), r = b.rotation(); msg.held = k; msg.hc = [t.x, t.y, t.z, r.x, r.y, r.z, r.w]; }
    }
    this.send(msg);
    if (this.role === 'host') {
      const list = [];
      g.cubes.forEach((c, k) => {
        if (this.remote?.held === k) return;
        const b = c.body, t = b.translation(), r = b.rotation(), v = b.linvel();
        list.push([k, +t.x.toFixed(3), +t.y.toFixed(3), +t.z.toFixed(3), +r.x.toFixed(4), +r.y.toFixed(4), +r.z.toFixed(4), +r.w.toFixed(4), +v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)]);
      });
      this.send({ t: 'cubes', i: g.chamber, n: g.cubes.length, c: list });
    }
  }

  // ---------------------------------------------------------------- incoming
  onMessage(m) {
    this.stats.recv++;
    const g = this.game;
    switch (m.t) {
      case 'hello': break;
      case 'full': this.status('That room already has two players'); this.leave(true); break;
      case 'bye': this.onClose(); break;
      case 'level':
        if (this.role !== 'guest') break;
        this.pendingLevel = m;
        document.querySelector('#title')?.classList.add('hidden');
        g.show?.(null);
        g.loadChamber(m.i, m.cp || null).then(() => { this.pendingLevel = null; g.lockPointer?.(); });
        break;
      case 'st':
        if (m.i !== g.chamber) { this.remote = null; break; }
        this.remote = { pos: new THREE.Vector3(...m.p), yaw: m.yaw, pitch: m.pitch, crouch: m.crouch, held: m.held, hp: m.hp, at: performance.now() };
        // the cube in the partner's hands floats here too (no sag between updates)
        { const hc = m.held >= 0 ? g.cubes[m.held] : null;
          if (this.remoteHeld !== hc) { if (this.remoteHeld && g.held !== this.remoteHeld) this.remoteHeld.body.setGravityScale(1, true); this.remoteHeld = hc; if (hc) hc.body.setGravityScale(0, true); } }
        if (m.held >= 0 && m.hc && g.cubes[m.held] && g.held !== g.cubes[m.held]) {
          const b = g.cubes[m.held].body;
          b.setTranslation({ x: m.hc[0], y: m.hc[1], z: m.hc[2] }, true);
          b.setRotation({ x: m.hc[3], y: m.hc[4], z: m.hc[5], w: m.hc[6] }, true);
          b.setLinvel({ x: 0, y: 0, z: 0 }, true);
        }
        break;
      case 'cubes':
        if (this.role !== 'guest' || m.i !== g.chamber) break;
        for (const [k, x, y, z, qx, qy, qz, qw, vx, vy, vz] of m.c) {
          const c = g.cubes[k];
          if (!c || g.held === c) continue;
          const b = c.body;
          b.setTranslation({ x, y, z }, true);
          b.setRotation({ x: qx, y: qy, z: qz, w: qw }, true);
          b.setLinvel({ x: vx, y: vy, z: vz }, true);
        }
        break;
      case 'portal': {
        if (m.lv !== g.chamber || !g.world) break;
        this.applying = true;
        try {
          if (m.close) g.portals.close(m.i, { force: false });
          else g.portals.place(m.i, new THREE.Vector3(...m.pos), new THREE.Vector3(...m.n), new THREE.Vector3(...m.up));
        } finally { this.applying = false; }
        break;
      }
      case 'sw': {
        if (m.lv !== g.chamber || !g.world) break;
        const e = g.world.entities[m.k];
        if (e?.press) { this.applying = true; try { e.press(); } finally { this.applying = false; } }
        break;
      }
      case 'exit':
        if (this.role === 'host' && m.i === g.chamber && g.state === 'playing') { g.toast?.('YOUR PARTNER REACHED THE EXIT'); g.completeChamber(); }
        break;
    }
  }

  // ---------------------------------------------------------------- outgoing events
  portalChanged(index) {
    const g = this.game;
    if (!this.connected || this.applying || g.state !== 'playing') return;
    const p = g.portals.portals[index];
    if (!p.placed) this.send({ t: 'portal', lv: g.chamber, i: index, close: true });
    else this.send({ t: 'portal', lv: g.chamber, i: index, pos: p.pos.toArray(), n: p.normal.toArray(), up: p.up.toArray() });
  }
  switchPressed(owner) {
    const g = this.game;
    if (!this.connected || this.applying) return;
    const k = g.world.entities.indexOf(owner);
    if (k >= 0) this.send({ t: 'sw', lv: g.chamber, k });
  }
  // a cube the partner is carrying cannot be taken
  partnerHolds(cube) { return !!this.remote && this.remote.held >= 0 && this.game.cubes[this.remote.held] === cube; }
  // is the partner standing on a floor button at pos?
  partnerOn(pos) {
    const r = this.remote;
    if (!r || performance.now() - r.at > 1500) return false;
    const feet = r.pos.y - (r.crouch ? 0.2 : 0.55) - 0.3;
    return Math.hypot(r.pos.x - pos.x, r.pos.z - pos.z) < 0.85 && feet - pos.y < 0.4 && feet - pos.y > -0.1;
  }

  // ---------------------------------------------------------------- partner in the world
  ensureAvatar() {
    const g = this.game;
    if (!g.world || this.avatarWorld === g.world) return;
    this.removeAvatar();
    this.avatarWorld = g.world;
    // body model: visible to the main camera and through portals; orange trim marks the partner
    const m = this.avatar = makePlayerModel({ layer: 0, accent: PORTAL_COLORS[1] });
    m.traverse(o => { if (o.isMesh) o.layers.enable(4); });
    // name tag
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const x = c.getContext('2d'); x.fillStyle = 'rgba(10,14,18,.7)'; x.fillRect(0, 0, 256, 64);
    x.fillStyle = '#ffb07a'; x.font = 'bold 34px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(this.role === 'host' ? 'PARTNER' : 'HOST', 128, 33);
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true }));
    tag.scale.set(0.6, 0.15, 1); tag.position.set(0, 2.05, 0); tag.renderOrder = 8;
    m.add(tag);
    m.visible = false;
    g.world.scene.add(m);
    // a solid capsule: you can stand on each other, block lasers' targets aside, push cubes
    const R = g.R, ph = g.world.physics;
    this.remoteBody = ph.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -500, 0));
    this.remoteCollider = ph.createCollider(R.ColliderDesc.capsule(0.55, 0.3), this.remoteBody);
    g.world.setMeta(this.remoteCollider, { kind: 'remote' });
    this.shown = new THREE.Vector3(0, -500, 0);
  }
  removeAvatar() {
    const g = this.game;
    if (this.avatar) { this.avatar.removeFromParent(); this.avatar.traverse(o => { if (!o.geometry?.userData.shared) o.geometry?.dispose(); for (const mt of [].concat(o.material || [])) { mt.map?.dispose(); mt.dispose(); } }); }
    if (this.remoteBody && this.avatarWorld?.physics && this.avatarWorld === g.world) { try { this.avatarWorld.physics.removeRigidBody(this.remoteBody); } catch { /* world gone */ } }
    this.avatar = null; this.remoteBody = null; this.remoteCollider = null; this.avatarWorld = null; this.remoteHeld = null;
  }
  updateAvatar(dt) {
    const r = this.remote, m = this.avatar;
    if (!m) return;
    const live = r && performance.now() - r.at < 3000;
    m.visible = !!live;
    if (!live) { this.remoteBody?.setNextKinematicTranslation({ x: 0, y: -500, z: 0 }); return; }
    // smooth towards the latest position; jump straight there after a portal or respawn
    if (this.shown.distanceTo(r.pos) > 2.5) this.shown.copy(r.pos);
    else this.shown.lerp(r.pos, 1 - Math.exp(-dt * 14));
    const hh = r.crouch ? 0.2 : 0.55;
    m.position.set(this.shown.x, this.shown.y - hh - 0.3, this.shown.z);
    m.rotation.set(0, r.yaw, 0);
    m.scale.y = r.crouch ? 0.62 : 1;
    this.remoteCollider?.setHalfHeight(hh);
    this.remoteBody?.setNextKinematicTranslation({ x: this.shown.x, y: this.shown.y, z: this.shown.z });
  }
}
