// Game orchestrator: renderer + WebXR session, systems, map/mode switching,
// network message routing, account/progression mirror and the frame loop.
import * as THREE from 'three';
import { QUALITY, makeEnvironment } from './engine/pbr.js';
import { setTextureScale } from './engine/textures.js';
import { PhysicsWorld } from './engine/physics.js';
import { audio } from './engine/audio.js';
import { Particles, Dust } from './engine/particles.js';
import { LightPool } from './world/builder.js';
import { Input } from './player/input.js';
import { Player } from './player/player.js';
import { ItemManager, makeItemMesh } from './player/items.js';
import { buildGaunt, buildStill, buildDrowner, Avatar } from './player/avatar.js';
import { HUD } from './ui/hud.js';
import { UIManager } from './ui/panel.js';
import { Menus } from './ui/menus.js';
import { ModMenu } from './ui/modmenu.js';
import { Net } from './net/net.js';
import { Voice } from './net/voice.js';
import { Remotes } from './net/remotes.js';
import { buildLobby } from './world/lobby.js';
import { buildFacility } from './world/facility.js';
import { buildFoundry } from './world/foundry.js';
import { buildReservoir } from './world/reservoir.js';
import { LobbyMode } from './modes/lobby.js';
import { RoamMode } from './modes/roam.js';
import { HuntMode } from './modes/hunt.js';
import { InfectionMode } from './modes/infection.js';
import { SplashMode } from './modes/splash.js';
import { SHOP, randomName } from '../../shared/config.js';

const MODE_CLASS = { lobby: LobbyMode, roam: RoamMode, hunt: HuntMode, infection: InfectionMode, splash: SplashMode };
const MAP_BUILD = { lobby: buildLobby, facility: buildFacility, foundry: buildFoundry, reservoir: buildReservoir };

export class Game {
  constructor(container) {
    this.settings = Object.assign({ master: 0.9, voice: 1, quality: /Quest 2|Quest\b(?! [3P])/.test(navigator.userAgent) && /OculusBrowser/.test(navigator.userAgent) ? 'medium' : 'high', snapAngle: 45, smoothTurn: false }, JSON.parse(localStorage.getItem('sublevel.settings') || '{}'));
    if (!['low', 'medium', 'high'].includes(this.settings.quality)) this.settings.quality = 'high';
    QUALITY.level = this.settings.quality; setTextureScale(QUALITY.level === 'low' ? 1 : 2);
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: this.settings.quality !== 'low', powerPreference: 'high-performance' });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.45;
    r.shadowMap.enabled = this.settings.quality === 'high'; r.shadowMap.type = THREE.PCFShadowMap;
    r.setPixelRatio(Math.min(devicePixelRatio, this.settings.quality === 'high' ? 1.5 : 1));
    r.setSize(innerWidth, innerHeight);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.xr.enabled = true; r.xr.setReferenceSpaceType('local-floor');
    r.xr.setFoveation?.(1);
    container.appendChild(r.domElement);
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0x000000, 2, 30);
    this.scene.background = new THREE.Color(0x000000);
    this.scene.add(new THREE.HemisphereLight(0x8090a0, 0x201810, 0.12));
    if (QUALITY.level !== 'low') this.scene.environment = makeEnvironment(r);
    this.camera = new THREE.PerspectiveCamera(78, innerWidth / innerHeight, 0.03, 200);
    addEventListener('resize', () => { this.camera.aspect = innerWidth / innerHeight; this.camera.updateProjectionMatrix(); r.setSize(innerWidth, innerHeight); });

    this.physics = new PhysicsWorld();
    this.particles = new Particles(this.scene);
    this.dust = new Dust(this.scene);
    this.lightPool = new LightPool(this.scene, 4);
    // broken fixtures spit sparks that bounce on the floor
    this.lightPool.onSpark = (p) => { this.particles.emit(p, { count: 18, color: 0xffd080, speed: 3.2, life: 0.9, size: 0.025, dir: new THREE.Vector3(0, -1, 0), cone: 1.2, gravity: -9.8 }); this.sfx('spark', p, 0.5); };
    this.input = new Input(r, new THREE.Group(), this.camera, r.domElement);
    this.hud = new HUD(this);
    this.ui = new UIManager(this);
    this.net = new Net();
    this.account = null; this.worldState = {};
    this.player = new Player(this);
    this.input.rig = this.player.rig; for (const g of [...this.input.grips, ...this.input.rays]) this.player.rig.add(g);
    this.items = new ItemManager(this);
    this.remotes = new Remotes(this);
    this.voice = new Voice(this);
    this.menus = new Menus(this);
    this.modMenu = new ModMenu(this);
    this.world = null; this.mode = null; this.mapId = null; this.modeId = null;
    this.tweens = []; this.menuOpen = false; this.typing = false; this.noiseT = 0;
    this.profileName = localStorage.getItem('sublevel.name') || randomName();
    this.clock = new THREE.Clock();
    this.applySettings();
    this.wireNet();
    window.__game = this; // automation/test hook
  }

  // ------------------------------------------------------------------ boot
  start() {
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    // The single-file build runs its own server in the page unless an online
    // server address was given (?server=wss://host/ws or the start screen field).
    const url = new URLSearchParams(location.search).get('server') || (window.SUBLEVEL_OFFLINE ? (localStorage.getItem('sublevel.server') || 'local') : `${proto}://${location.host}/ws`);
    this.serverUrl = url;
    const ownerKey = new URLSearchParams(location.search).get('owner') || localStorage.getItem('sublevel.ownerKey') || undefined;
    if (new URLSearchParams(location.search).get('owner')) localStorage.setItem('sublevel.ownerKey', ownerKey);
    this.net.connect(url, { name: this.profileName, ownerKey });
    this.loadMap('lobby', 'lobby');
    this.renderer.setAnimationLoop(() => this.frame());
  }
  async enterVR() {
    audio.init();
    if (!navigator.xr) throw new Error('WebXR not available in this browser');
    const session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking', 'layers'] });
    this.renderer.xr.setFramebufferScaleFactor({ high: 1.2, medium: 1.0, low: 0.9 }[this.settings.quality] || 1);
    await this.renderer.xr.setSession(session);
    this.player.rig.rotation.y = this.input.yaw; this.input.yaw = 0; this.input.pitch = 0; this.camera.quaternion.identity();
    session.addEventListener('end', () => { this.player.rig.rotation.y = 0; });
  }
  applySettings() {
    audio.setMaster(this.settings.master); audio.setVoiceVolume(this.settings.voice);
    this.saveSettings();
  }
  saveSettings() { localStorage.setItem('sublevel.settings', JSON.stringify(this.settings)); }
  setName(n) { this.profileName = n; localStorage.setItem('sublevel.name', n); this.net.send({ t: 'profile', name: n }); this.menus.refreshAll(); }
  setPref(p) { this.net.send({ t: 'profile', pref: p }); }

  // ------------------------------------------------------------------ maps & modes
  loadMap(mapId, modeId) {
    this.mode?.exit(); this.modMenu.shutdown(); this.menus.closePause();
    this.world?.dispose();
    this.ui.clear(); this.physics.clear(); this.items.clear();
    this.player.dropAll?.(false);
    this.mapId = mapId; this.modeId = modeId;
    this.world = MAP_BUILD[mapId](this, modeId);
    this.scene.fog.color.setHex(this.world.fog.color); this.scene.fog.near = this.world.fog.near; this.scene.fog.far = this.world.fog.far;
    this.scene.background.setHex(this.world.fog.color);
    // nothing past the fog is visible anyway: a matching far plane lets frustum culling drop it (big win on Quest)
    this.camera.far = this.world.fog.far + 4; this.camera.updateProjectionMatrix();
    this.player.setForm('ape'); this.player.applyLoco(null); this.player.loco.frozen = false; this.player.spectating = false;
    // default arrival point (modes may move the player again, e.g. round spawns)
    const sp = this.world.spawns?.survivor?.length && modeId !== 'lobby' && modeId !== 'roam' && modeId !== 'splash'
      ? this.world.spawns.survivor[(this.net.id || 0) % this.world.spawns.survivor.length] : this.world.spawn;
    this.player.teleport(sp, sp === this.world.spawn ? this.world.spawnYaw : 0);
    this.mode = new MODE_CLASS[modeId](this);
    this.mode.enter();
    // apply any world state we already know (snapshot may arrive before the map loads)
    for (const k in this.worldState) this.world.applyWorld(k, this.worldState[k]);
  }
  inMainLobby() { return this.modeId === 'lobby' && !this.net.room; }
  isHost() { const r = this.net.room; return !r || r.hostId === this.net.id; }
  modRules() { return this.menus.selMode ? this.modMenu.rulesFor(this.menus.selMode) : null; }

  playPublic(mode) { this.modMenu.shutdown(); this.net.send({ t: 'join', mode }); this.toast('FINDING A MATCH...', '#d9a614'); }
  createPrivate(mode, settings) { this.modMenu.shutdown(); const rules = this.modMenu.rulesFor(mode); this.net.send({ t: 'create', mode, settings: { ...settings, ...(rules || {}) } }); }
  joinCode(code) { this.modMenu.shutdown(); this.net.send({ t: 'joinCode', code }); }
  leaveRoom() { this.net.send({ t: 'leave' }); this.net.room = null; this.onLeftRoom(); }
  onLeftRoom() { this.remotes.clear(); this.worldState = {}; this.loadMap('lobby', 'lobby'); this.hud.message('MAIN LOBBY', '', 1.5); }

  // ------------------------------------------------------------------ network
  wireNet() {
    const n = this.net;
    n.on('room', (room) => {
      const mapId = room.mode === 'roam' ? 'facility' : room.map;
      if (this.mapId !== mapId || this.modeId !== room.mode || this.roomCode !== room.code) {
        if (this.roomCode !== room.code) { this.worldState = {}; this.worldSnapReceived = false; }
        this.roomCode = room.code;
        this.remotes.clear();
        this.loadMap(mapId, room.mode);
        this.hud.message(room.public ? 'PUBLIC MATCH' : `PRIVATE ROOM ${room.code}`, `${room.players.length} player${room.players.length > 1 ? 's' : ''}`, 3, '#d9a614');
      }
      this.remotes.syncRoom(room);
      this.mode.onRoom?.(room);
      this.menus.pause?.refresh();
    });
    n.on('roomLeft', () => { if (this.modeId !== 'lobby') this.onLeftRoom(); });
    n.on('worldSnap', (m) => {
      this.worldState = { ...m.world }; this.worldSnapReceived = true;
      for (const k in m.world) this.world.applyWorld(k, m.world[k]);
      if (this.modeId === 'roam') { this.items.snapshot(m.ents); this.mode.onRoom?.(n.room); }
    });
    n.on('world', (m) => { this.worldState[m.k] = m.v; this.world?.applyWorld(m.k, m.v); });
    n.on('st', (m) => this.remotes.onState(m));
    for (const t of ['entSpawn', 'entOwner', 'entDeny', 'entMove', 'entRelease', 'entRemove']) n.on(t, (m) => { if (this.modeId === 'roam') this.items.onNet(m); });
    n.on('account', (m) => this.onAccount(m.acc, m.notes));
    n.on('reward', (m) => { this.toast(`+${m.bolts} BOLTS  +${m.xp} XP · ${m.reason}`, '#ffcc33'); this.sfx('coin', null, 0.6); });
    n.on('shopResult', (m) => { if (m.ok) { this.sfx('coin', null, 0.7); if (m.kind === 'level') this.toast('LEVEL PURCHASED', '#5fd36b'); else if (m.kind === 'owner') this.toast('OWNER ACCESS GRANTED', '#c15cff'); else if (m.kind !== 'quest') this.toast('PURCHASED', '#5fd36b'); } else { this.toast(m.err || 'FAILED', '#d8333a'); this.sfx('denied', null, 0.5); } });
    n.on('error', (m) => this.toast(m.msg, '#d8333a'));
    n.on('disconnected', () => this.toast('CONNECTION LOST - RECONNECTING...', '#d8333a'));
    n.on('welcome', (m) => { if (m.resumed) this.toast('RECONNECTED', '#5fd36b'); else if (this.modeId !== 'lobby') this.onLeftRoom(); });
    n.on('*', (m) => { if (this.mode?.onNet && !['st', 'room', 'account', 'pong', 'world'].includes(m.t)) this.mode.onNet(m); });
  }
  onAccount(acc, notes) {
    const first = !this.account;
    const prevUnlocked = this.account?.modUnlocked;
    this.account = acc;
    if (acc.name && acc.name !== this.profileName && first && !localStorage.getItem('sublevel.name')) this.profileName = acc.name;
    this.player.setEquipment(acc);
    for (const nt of notes || []) {
      if (nt.kind === 'levelup') {
        this.toast(`LEVEL UP! ${nt.level}${nt.bolts ? ` · +${nt.bolts} BOLTS` : ''}${nt.items.length ? ' · ' + nt.items.join(', ') : ''}`, '#c15cff');
        if (nt.milestone) { this.hud.message(`LEVEL ${nt.level}`, nt.title, 3.5, '#c15cff'); this.sfx('victory', null, 0.7); } else this.sfx('coin', null, 0.8);
      }
    }
    if (acc.modUnlocked && !acc.modSeen) this.modMenu.celebrate();
    this.hud.setStats({ bolts: acc.bolts, level: acc.level, frac: acc.into / acc.need, bag: `${this.player.backpack.length}/${this.player.bagSlots}`, mod: acc.modUnlocked && this.inMainLobby() });
    this.menus.refreshAll();
  }
  lookFromAccount() {
    const a = this.account; if (!a) return { fur: 'fur0', hat: 'hat0', bag: 'bag0' };
    if (a.color != null) return { fur: 'custom', furColor: a.color, hat: a.equipped.hat, bag: a.equipped.backpack };
    return { fur: a.equipped.fur, furColor: (SHOP.fur.find(f => f.id === a.equipped.fur) || SHOP.fur[0]).color, hat: a.equipped.hat, bag: a.equipped.backpack };
  }

  // ------------------------------------------------------------------ helpers
  sfx(name, pos, vol = 1, rate = 1, jitter = 0) { return audio.play(name, { pos: pos || null, vol, rate, jitter }); }
  loop(name, pos, vol = 1, rate = 1) { return audio.loop(name, { pos, vol, rate }); }
  toast(text, color) { this.hud.toast(text, color); }
  stat(key) { this.net.send({ t: 'stat', key }); }
  // pick a reverb preset for wherever the listener's head is
  acousticPreset() {
    const a = this.world.areaAt?.(this.player.headWorld), n = a?.name || '';
    if (/CAVERN|MINE/.test(n)) return 'cave';
    if (/CORRIDOR/.test(n)) return 'tunnel';
    if (/RESERVOIR|PUMP/.test(n) || this.mapId === 'reservoir') return 'water';
    if (/HALL|HUB|VAULT|SLAG/.test(n) || this.mapId === 'foundry') return 'hall';
    return 'room';
  }
  // Inspection hook (automated screenshots): lines up every body/monster/item
  // in front of a point. Returns a cleanup function.
  debugShowcase(at, kind = 'bodies') {
    const grp = new THREE.Group(); grp.position.copy(at); this.scene.add(grp);
    const avs = [];
    if (kind === 'bodies') {
      const forms = [['ape', { fur: 'fur0', bag: 'bag1' }], ['ape', { fur: 'fur2', hat: 'minerhelm', bag: 'bag2' }], ['brute'], ['crawler'], ['shapeshifter']];
      forms.forEach(([f, look], i) => { const a = new Avatar(this.scene, { form: f, look, name: f.toUpperCase() }); a.headPos.set(at.x + (i - 2) * 1.5, at.y + (f === 'brute' ? 1.9 : f === 'crawler' ? 0.7 : 1.35), at.z); a.hands[0].set(at.x + (i - 2) * 1.5 - 0.35, at.y + 0.9, at.z + 0.3); a.hands[1].set(at.x + (i - 2) * 1.5 + 0.35, at.y + 1.1, at.z + 0.35); a.yaw = 0; avs.push(a); });
    } else if (kind === 'ai') {
      [buildGaunt(), buildStill(), buildDrowner()].forEach((r, i) => { r.root.position.set((i - 1) * 2, 0, 0); grp.add(r.root); });
    } else {
      const kinds = ['scrap', 'canister', 'copper', 'iron', 'circuit', 'battery', 'silver', 'crystal', 'gold', 'goldbar', 'diamond', 'idol', 'key1', 'key2', 'key3'];
      kinds.forEach((k, i) => { const m = makeItemMesh(k); m.scale.setScalar(2.2); m.position.set(((i % 5) - 2) * 0.5, 1.4 - Math.floor(i / 5) * 0.45, 0); m.rotation.set(0.5, 0.6, 0); grp.add(m); });
    }
    const tick = (dt) => { for (const a of avs) a.update(dt); return !grp.userData.dead; };
    this.addTween(tick);
    return () => { grp.userData.dead = true; this.scene.remove(grp); avs.forEach(a => a.dispose()); };
  }
  addTween(fn) { this.tweens.push(fn); }
  // Noise the monsters can hear (local physical sounds).
  noise(pos, loud) {
    if (this.modeId !== 'roam') return;
    if (this.isHost()) this.ai?.hear(pos, loud);
    else if (performance.now() - this.noiseT > 250 && loud > 0.15) { this.noiseT = performance.now(); this.net.send({ t: 'noise', pos: pos.toArray(), loud }); }
  }
  actors() {
    const pl = this.player;
    const me = { id: this.net.id ?? 'local', head: pl.headWorld, fwd: new THREE.Vector3(0, 0, -1).applyQuaternion(pl.headQuat), hands: pl.loco.handWorld, body: pl.loco.feetWorld, alive: !pl.dead && !pl.spectating, lamp: pl.lampOn, voice: this.voice.level, role: this.mode?.me?.role, local: true };
    return [me, ...this.remotes.actors()];
  }
  onEscaped() { this.toast('YOU ESCAPED THE HUNT', '#5fd36b'); this.stat('escapes'); }
  scare(pos, type) {
    const d = pos.distanceTo(this.player.headWorld);
    if (d < 20) { this.sfx('stinger', null, 0.7 * (1 - d / 25)); this.hud.vignette('160,0,0', 0.9); setTimeout(() => this.hud.vignette('0,0,0', 0), 900); }
  }
  // Jumpscare: the monster lunges at the camera
  jumpscare(type, soft) {
    const build = { gaunt: () => buildGaunt().root, still: () => buildStill().root, drowner: () => buildDrowner().root }[type];
    let obj;
    if (build) obj = build();
    else { const av = new Avatar(new THREE.Group(), { form: ['brute', 'crawler', 'shapeshifter'].includes(type) ? type : 'brute', showName: false }); av.update(0.016, { head: new THREE.Vector3(0, 0, 0), headQuat: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI), hands: [new THREE.Vector3(-0.4, -0.2, -0.3), new THREE.Vector3(0.4, -0.2, -0.3)], speed: 0, voice: 1 }); av.attack = 1; obj = av.group; }
    const holder = new THREE.Group(); holder.add(obj); this.camera.add(holder);
    const offset = type === 'gaunt' ? new THREE.Vector3(0, -2.3, 0) : type === 'still' ? new THREE.Vector3(0, -1.6, 0) : type === 'drowner' ? new THREE.Vector3(0, 0, 0) : new THREE.Vector3(0, 0, 0);
    obj.position.copy(offset); if (type === 'gaunt' || type === 'still') obj.rotation.y = Math.PI; if (type === 'drowner') obj.rotation.y = Math.PI;
    obj.traverse(o => { if (o.material) { o.material = o.material.clone(); o.material.depthTest = false; o.material.fog = false; } o.renderOrder = 997; });
    const flash = new THREE.PointLight(0xff3020, 6, 4); holder.add(flash); flash.position.set(0, 0.3, 0.6);
    this.sfx(type === 'drowner' ? 'lunge' : 'scream', null, soft ? 0.6 : 1.0, type === 'still' ? 0.7 : 1);
    this.sfx('stinger', null, 0.9);
    for (const h of this.input.hands) h.pulse(1, 400);
    let t = 0;
    this.addTween((dt) => {
      t += dt;
      const k = Math.min(1, t / 0.35);
      holder.position.set((Math.random() - 0.5) * 0.03, 0, -2.6 + k * 2.15);
      this.hud.vignette('180,0,0', 1);
      if (t > 1.1) { this.camera.remove(holder); this.hud.vignette('0,0,0', soft ? 0 : 0.5); return false; }
      return true;
    });
  }

  // ------------------------------------------------------------------ frame
  // headlamp shadow participation: lit surfaces receive, solid things cast
  // (not the local player's own hands/held items, which would blot out the view)
  updateShadowFlags() {
    const own = this.player.rig;
    this.scene.traverse(o => {
      if (!o.isMesh || o.userData.shadowSet) return;
      o.userData.shadowSet = true;
      const basic = o.material && (o.material.isMeshBasicMaterial || o.material.transparent || o.material.isShaderMaterial);
      if (basic) return;
      o.receiveShadow = true;
      let p = o, mine = false; while (p) { if (p === own) { mine = true; break; } p = p.parent; }
      o.castShadow = !mine && !o.userData.noShadow;
    });
  }
  frame() {
    const dt = Math.min(this.clock.getDelta(), 1 / 20);
    const t = this.clock.elapsedTime;
    const inp = this.input;
    inp.update(dt);
    this.ui.update(dt);
    if (this.renderer.shadowMap.enabled && (this.shadowT = (this.shadowT || 0) - dt) <= 0) { this.shadowT = 0.5; this.updateShadowFlags(); }
    // global controls
    const xrMenu = inp.hands[0].down('b'); // left Y = pause menu (everywhere)
    if (inp.keyDown('Tab') || inp.keyDown('Escape') || xrMenu) this.menus.togglePause();
    // left X / desktop M = Mod Menu, ONLY in the main lobby. Does nothing in any match.
    if ((inp.hands[0].down('a') || inp.keyDown('KeyM')) && this.inMainLobby()) this.modMenu.toggle();
    if (inp.keyDown('KeyF') || inp.hands[0].down('stick')) this.player.toggleLamp();
    this.voice.pttHeld = inp.key('KeyV') || inp.hands[0].btn.trigger;
    this.player.update(dt);
    this.mode?.update(dt);
    const actorPos = this.actors().filter(a => a.alive).map(a => a.head.clone().setY(a.body?.y ?? a.head.y));
    if (this.ai) for (const m of this.ai.monsters) if (m.type === 'gaunt') actorPos.push(m.pos);
    this.world?.update(dt, actorPos);
    this.items.update(dt);
    this.remotes.update(dt);
    this.voice.update(dt, (id) => this.remotes.get(id)?.head);
    this.modMenu.update(dt, t);
    this.tweens = this.tweens.filter(fn => fn(dt) !== false);
    this.particles.update(dt);
    this.dust.update(dt, this.player.headWorld);
    this.lightPool.update(dt, this.player.headWorld);
    if (this.account) this.hud.setStats({ bolts: this.account.bolts, level: this.account.level, frac: this.account.into / this.account.need, bag: `${this.player.backpack.length}/${this.player.bagSlots}`, mod: this.account.modUnlocked && this.inMainLobby() });
    this.hud.update(dt);
    this.camera.updateMatrixWorld();
    audio.updateListener(this.camera);
    // distant ambience: groans, pipe knocks, far bangs, creaks (not in the lobby)
    this.ambT = (this.ambT ?? 8) - dt;
    if (this.ambT <= 0 && this.world && this.mapId !== 'lobby') {
      this.ambT = 9 + Math.random() * 16;
      const kinds = ['groan', 'pipe_knock', 'distant_bang', 'creak', 'pipe_knock', 'drip'];
      const k = kinds[Math.floor(Math.random() * kinds.length)];
      const a = Math.random() * Math.PI * 2, d = 12 + Math.random() * 18;
      const p = this.player.headWorld.clone().add(new THREE.Vector3(Math.cos(a) * d, (Math.random() - 0.3) * 4, Math.sin(a) * d));
      this.sfx(k, p, k === 'distant_bang' ? 0.7 : 0.5, 0.8 + Math.random() * 0.4);
    }
    this.acousticsT = (this.acousticsT || 0) - dt;
    if (this.acousticsT <= 0 && this.world) { this.acousticsT = 0.5; audio.setReverb(this.acousticPreset()); }
    this.renderer.render(this.scene, this.camera);
    inp.endFrame();
  }
}
