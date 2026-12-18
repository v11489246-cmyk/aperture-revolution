// SUBLEVEL game server: WebSocket rooms, matchmaking, authoritative round logic
// for Hunt / Infection / Don't Splash, shared world state for The Base,
// WebRTC voice signaling and reconnection. Also serves the built client.
import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import {
  PROTOCOL_VERSION, MAX_PLAYERS, MODES, MONSTER_TYPES, MONSTER_IDS, HUNT, INFECTION_DEFAULTS, INFECTION_OPTIONS,
  SPLASH, REWARDS,
} from '../shared/config.js';
import { splashRoundParams } from '../shared/splashLayout.js';
import { SHOP, ITEMS, COLOR_SWATCHES, CODE_RE } from '../shared/config.js';
import * as A from './accounts.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = +(process.env.PORT || 8080);
const DIST = path.resolve(__dirname, '../client/dist');
const RECONNECT_GRACE = 20000;
// WebRTC ICE servers for voice. STUN works for most home networks; set ICE_SERVERS to
// a JSON array including a TURN server for strict NATs, e.g. [{"urls":"turn:host:3478","username":"u","credential":"p"}]
let ICE_SERVERS = [{ urls: 'stun:stun.l.google.com:19302' }];
try { if (process.env.ICE_SERVERS) ICE_SERVERS = JSON.parse(process.env.ICE_SERVERS); } catch { console.error('bad ICE_SERVERS json'); }
const log = (...a) => { if (!process.env.QUIET) console.log(new Date().toISOString().slice(11, 19), ...a); };

// ------------------------------------------------------------------ static files
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon', '.wasm': 'application/wasm' };
function serveStatic(req, res) {
  let url = decodeURIComponent((req.url || '/').split('?')[0]);
  if (url === '/health') { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ ok: true, rooms: rooms.size, players: players.size })); return; }
  if (url === '/') url = '/index.html';
  const file = path.resolve(DIST, '.' + url);
  if (!file.startsWith(DIST) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    if (!fs.existsSync(DIST)) { res.writeHead(200, { 'content-type': 'text/plain' }); res.end('SUBLEVEL server running. Build the client (npm run build) or use the Vite dev server.'); return; }
    res.writeHead(404); res.end('not found'); return;
  }
  res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'cache-control': url.startsWith('/assets/') ? 'public, max-age=31536000' : 'no-cache' });
  fs.createReadStream(file).pipe(res);
}
const server = process.env.SSL_KEY && process.env.SSL_CERT
  ? https.createServer({ key: fs.readFileSync(process.env.SSL_KEY), cert: fs.readFileSync(process.env.SSL_CERT) }, serveStatic)
  : http.createServer(serveStatic);
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 64 * 1024 });

// ------------------------------------------------------------------ state
const players = new Map(); // id -> player
const tokens = new Map();  // token -> id
const rooms = new Map();   // code -> room
let nextId = 1;

const now = () => Date.now();
const rand = (n) => Math.floor(Math.random() * n);
const pick = (arr) => arr[rand(arr.length)];
const dist = (a, b) => (a && b) ? Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) : Infinity;

function send(p, msg) { if (p && p.ws && p.ws.readyState === 1) p.ws.send(JSON.stringify(msg)); }
function broadcast(room, msg, exceptId) {
  const s = JSON.stringify(msg);
  for (const id of room.players) { if (id === exceptId) continue; const p = players.get(id); if (p && p.ws && p.ws.readyState === 1) p.ws.send(s); }
}
function roomPlayers(room) { return [...room.players].map(id => players.get(id)).filter(Boolean); }
function hostOf(room) { for (const id of room.order) { const p = players.get(id); if (p && p.connected && room.players.has(id)) return id; } return room.order[0] ?? null; }

function newCode() { let c; do { c = String(10000 + rand(90000)); } while (rooms.has(c)); return c; }

function createRoom(mode, isPublic, settings = {}, code = null) {
  const m = MODES[mode] ? mode : 'roam';
  const room = {
    code: code || newCode(), public: isPublic, mode: m, map: MODES[m].maps[0],
    players: new Set(), order: [], phase: m === 'roam' ? 'free' : 'waiting', phaseEndsAt: 0, round: 0,
    settings: { ...INFECTION_DEFAULTS, huntMap: 'facility' }, world: {}, ents: new Map(), seed: rand(1e9),
    splash: { touched: {}, reached: new Set(), roundStart: 0 }, nextSonar: 0, result: null, created: now(),
  };
  applySettings(room, settings);
  rooms.set(room.code, room);
  log('room created', room.code, room.mode, isPublic ? 'public' : 'private');
  return room;
}

function applySettings(room, s) {
  if (!s) return;
  const st = room.settings;
  if (INFECTION_OPTIONS.roundTime.includes(s.roundTime)) st.roundTime = s.roundTime;
  if (INFECTION_OPTIONS.startInfected.includes(s.startInfected)) st.startInfected = s.startInfected;
  if (typeof s.randomMonsters === 'boolean') st.randomMonsters = s.randomMonsters;
  if (s.map && MODES[room.mode].maps.includes(s.map)) room.map = s.map;
  if (room.mode === 'infection' && !s.map && st.map && MODES.infection.maps.includes(st.map)) room.map = st.map;
}

function pstate(p) {
  return {
    id: p.id, name: p.name, look: p.look, pref: p.pref, connected: p.connected,
    role: p.role, monsterType: p.monsterType, alive: p.alive, disguise: p.disguise || null, disguiseAs: p.disguiseAs || null,
    victims: (p.victims || []).map(v => ({ id: v.id, name: v.name })),
    infectedAt: p.infectedAt || 0, catches: p.catches || 0,
  };
}
function roomSnapshot(room) {
  return {
    t: 'room', code: room.code, public: room.public, mode: room.mode, map: room.map, hostId: hostOf(room),
    settings: room.settings, phase: room.phase, phaseEndsAt: room.phaseEndsAt, round: room.round, seed: room.seed,
    releaseAt: room.releaseAt || 0, result: room.result, reached: [...room.splash.reached],
    roundStart: room.splash.roundStart, players: roomPlayers(room).map(pstate), serverTime: now(),
  };
}
const pushRoom = (room) => broadcast(room, roomSnapshot(room));

function lookFor(acc) {
  const fur = SHOP.fur.find(f => f.id === acc.equipped.fur) || SHOP.fur[0];
  if (acc.color != null) return { fur: 'custom', furColor: acc.color, hat: acc.equipped.hat, bag: acc.equipped.backpack, pick: acc.equipped.pickaxe, level: A.levelOf(acc) };
  return { fur: acc.equipped.fur, furColor: fur.color, hat: acc.equipped.hat, bag: acc.equipped.backpack, pick: acc.equipped.pickaxe, level: A.levelOf(acc) };
}
function sendAccount(p, notes) { if (p.acc) { p.look = lookFor(p.acc); send(p, { t: 'account', acc: A.view(p.acc), notes: notes || [] }); } }
// Server-side reward: bolts + xp (+ optional stat) applied to the persistent account.
function grant(p, r, reason, stat) {
  if (!p.acc) return;
  A.addBolts(p.acc, r.bolts || 0);
  if (stat) A.addStat(p.acc, stat);
  const notes = A.addXp(p.acc, r.xp || 0);
  send(p, { t: 'reward', bolts: r.bolts || 0, xp: r.xp || 0, reason });
  sendAccount(p, notes);
  const room = p.room && rooms.get(p.room); if (room && notes.length) pushRoom(room);
}

function resetPlayerRound(p) { p.role = 'survivor'; p.monsterType = null; p.alive = true; p.disguise = null; p.disguiseAs = null; p.victims = []; p.cooldowns = {}; p.chargeUntil = 0; p.infectedAt = 0; p.catches = 0; }

function joinRoom(p, room) {
  if (p.room) leaveRoom(p, true);
  if (room.players.size >= MAX_PLAYERS) { send(p, { t: 'error', msg: 'Room is full' }); return false; }
  room.players.add(p.id); room.order.push(p.id); p.room = room.code;
  resetPlayerRound(p);
  // joining mid-round -> spectator until next round
  if (['select', 'release', 'active', 'intermission'].includes(room.phase)) { p.alive = false; p.role = 'spectator'; }
  send(p, roomSnapshot(room));
  send(p, { t: 'worldSnap', world: room.world, ents: [...room.ents.values()] });
  for (const k in room.splash.touched) send(p, { t: 'splashTouch', pid: +k, at: room.splash.touched[k] });
  pushRoom(room);
  log(p.name, 'joined', room.code, `(${room.players.size})`);
  return true;
}

function leaveRoom(p, silent) {
  const room = rooms.get(p.room);
  p.room = null;
  if (!room) return;
  room.players.delete(p.id); room.order = room.order.filter(i => i !== p.id);
  // drop owned entities
  for (const e of room.ents.values()) if (e.owner === p.id) { e.owner = null; e.hidden = false; broadcast(room, { t: 'entRelease', id: e.id, pos: e.pos, vel: [0, 0, 0] }); }
  broadcast(room, { t: 'left', id: p.id });
  if (room.players.size === 0) { rooms.delete(room.code); log('room closed', room.code); return; }
  checkWin(room);
  pushRoom(room);
  if (!silent) send(p, { t: 'roomLeft' });
}

// ------------------------------------------------------------------ rounds
function setPhase(room, phase, ms) { room.phase = phase; room.phaseEndsAt = ms ? now() + ms : 0; }
const activePlayers = (room) => roomPlayers(room).filter(p => p.connected);

function startSelect(room) {
  const ps = activePlayers(room);
  room.round++; room.result = null; room.seed = rand(1e9);
  for (const p of ps) resetPlayerRound(p);
  let monsters = [];
  if (room.mode === 'hunt') {
    const min = Math.min(...ps.map(p => p.timesMonster || 0));
    monsters = [pick(ps.filter(p => (p.timesMonster || 0) === min))];
  } else {
    const n = Math.min(room.settings.startInfected, ps.length - 1);
    const pool = [...ps].sort(() => Math.random() - 0.5).sort((a, b) => (a.timesMonster || 0) - (b.timesMonster || 0));
    monsters = pool.slice(0, Math.max(1, n));
  }
  for (const m of monsters) {
    m.role = 'monster'; m.timesMonster = (m.timesMonster || 0) + 1;
    m.monsterType = room.mode === 'infection' && room.settings.randomMonsters ? pick(MONSTER_IDS) : null;
    m.originalMonster = true;
  }
  for (const p of ps) if (p.role !== 'monster') p.originalMonster = false;
  const sel = room.mode === 'hunt' ? HUNT.selectTime : room.settings.selectTime;
  setPhase(room, 'select', sel * 1000);
  log(room.code, room.mode, 'round', room.round, 'monster(s):', monsters.map(m => m.name).join(','));
  pushRoom(room);
}

function startRelease(room) {
  for (const p of roomPlayers(room)) if (p.role === 'monster' && !p.monsterType) p.monsterType = MONSTER_IDS.includes(p.pref) && !(room.mode === 'infection' && room.settings.randomMonsters) ? p.pref : pick(MONSTER_IDS);
  const rel = room.mode === 'hunt' ? HUNT.releaseDelay : room.settings.releaseDelay;
  const total = room.mode === 'hunt' ? HUNT.roundTime : room.settings.roundTime;
  room.releaseAt = now() + rel * 1000;
  setPhase(room, 'active', (rel + total) * 1000);
  room.nextSonar = room.releaseAt + (room.mode === 'hunt' ? HUNT.sonarInterval : room.settings.sonarInterval) * 1000;
  broadcast(room, { t: 'transform', ids: roomPlayers(room).filter(p => p.role === 'monster').map(p => [p.id, p.monsterType]) });
  pushRoom(room);
}

function endRound(room, winner, reason) {
  if (room.phase === 'ended') return;
  room.result = { winner, reason };
  const ps = roomPlayers(room);
  for (const p of ps) {
    let r = null;
    if (room.mode === 'hunt') {
      if (p.role === 'monster') r = winner === 'monster' ? REWARDS.huntMonsterWin : REWARDS.huntMonsterLose;
      else if (p.role === 'survivor') r = p.alive ? REWARDS.huntSurvive : REWARDS.huntEliminated;
    } else if (room.mode === 'infection') {
      if (p.role === 'survivor' && p.alive) r = REWARDS.infSurvive;
      else if (p.role === 'monster') r = p.originalMonster ? (winner === 'monster' ? REWARDS.infMonsterWin : REWARDS.huntMonsterLose) : (winner === 'monster' ? REWARDS.infMonsterWin : REWARDS.infInfected);
    }
    if (r) {
      const won = (winner === 'monster') === (p.role === 'monster');
      grant(p, r, room.mode.toUpperCase() + (won ? ' WIN' : ' ROUND'), room.mode === 'hunt' && p.role === 'survivor' && p.alive ? 'huntSurvived' : null);
    }
  }
  setPhase(room, 'ended', (room.mode === 'hunt' ? HUNT.endTime : room.settings.endTime) * 1000);
  log(room.code, 'round over:', winner, reason);
  pushRoom(room);
}

function checkWin(room) {
  if (room.phase !== 'active' || !['hunt', 'infection'].includes(room.mode)) return;
  const ps = roomPlayers(room);
  const survivors = ps.filter(p => p.role === 'survivor' && p.alive);
  const monsters = ps.filter(p => p.role === 'monster');
  if (survivors.length === 0) endRound(room, 'monster', room.mode === 'hunt' ? 'All survivors were caught' : 'Everyone is infected');
  else if (monsters.length === 0) endRound(room, 'survivors', 'The monster fled');
}

// ---- splash
function startSplashRound(room, round) {
  room.round = round;
  if (round === 1) {
    room.seed = rand(1e9); room.result = null;
    for (const p of activePlayers(room)) { resetPlayerRound(p); p.role = 'runner'; }
  } else {
    for (const p of roomPlayers(room)) { p.alive = room.splash.reached.has(p.id); if (!p.alive) p.role = 'spectator'; }
  }
  room.splash = { touched: {}, reached: new Set(), roundStart: now() + 3000 };
  const P = splashRoundParams(round);
  setPhase(room, 'active', 3000 + P.timeLimit * 1000);
  broadcast(room, { t: 'splashRound', round, seed: room.seed, roundStart: room.splash.roundStart });
  pushRoom(room);
}
function endSplashRound(room) {
  const ps = roomPlayers(room);
  for (const p of ps) if (p.alive && !room.splash.reached.has(p.id)) { p.alive = false; broadcast(room, { t: 'splashed', id: p.id, pos: p.pos, reason: 'time' }); }
  const winners = ps.filter(p => room.splash.reached.has(p.id));
  for (const p of winners) grant(p, REWARDS.splashRound, `ROUND ${room.round} CLEARED`, 'splashRounds');
  if (winners.length === 0) { room.result = { winner: 'water', reason: `Everyone splashed in round ${room.round}` }; setPhase(room, 'ended', SPLASH.endTime * 1000); }
  else if (room.round >= SPLASH.rounds) {
    room.result = { winner: 'players', reason: `${winners.map(p => p.name).join(', ')} conquered all ${SPLASH.rounds} rounds!`, ids: winners.map(p => p.id) };
    for (const p of winners) grant(p, REWARDS.splashVictory, "DON'T SPLASH VICTORY");
    setPhase(room, 'ended', SPLASH.endTime * 1000);
  } else setPhase(room, 'intermission', SPLASH.intermission * 1000);
  pushRoom(room);
}

function tickRoom(room) {
  const t = now();
  const ps = activePlayers(room);
  if (room.mode === 'roam') return;
  const min = MODES[room.mode].minPlayers;
  const lobbyMs = (room.mode === 'splash' ? SPLASH.lobbyCountdown : HUNT.lobbyCountdown) * 1000;
  switch (room.phase) {
    case 'waiting':
      if (ps.length >= min) { setPhase(room, 'lobby', lobbyMs); pushRoom(room); }
      break;
    case 'lobby':
      if (ps.length < min) { setPhase(room, 'waiting'); pushRoom(room); }
      else if (t >= room.phaseEndsAt) room.mode === 'splash' ? startSplashRound(room, 1) : startSelect(room);
      break;
    case 'select':
      if (!roomPlayers(room).some(p => p.role === 'monster' && p.connected)) { setPhase(room, 'waiting'); pushRoom(room); }
      else if (t >= room.phaseEndsAt) startRelease(room);
      break;
    case 'active':
      if (room.mode === 'splash') {
        const alive = roomPlayers(room).filter(p => p.alive);
        if (t >= room.phaseEndsAt || alive.every(p => room.splash.reached.has(p.id))) endSplashRound(room);
        break;
      }
      if (t >= room.nextSonar) {
        room.nextSonar = t + (room.mode === 'hunt' ? HUNT.sonarInterval : room.settings.sonarInterval) * 1000;
        const pts = roomPlayers(room).filter(p => p.role === 'survivor' && p.alive && p.pos).map(p => ({ id: p.id, pos: p.head || p.pos }));
        for (const p of roomPlayers(room)) send(p, p.role === 'monster' ? { t: 'sonar', pts } : { t: 'sonarWarn' });
      }
      if (t >= room.phaseEndsAt) endRound(room, 'survivors', 'Time ran out');
      else checkWin(room);
      break;
    case 'intermission':
      if (t >= room.phaseEndsAt) startSplashRound(room, room.round + 1);
      break;
    case 'ended':
      if (t >= room.phaseEndsAt) {
        for (const p of roomPlayers(room)) resetPlayerRound(p);
        room.releaseAt = 0;
        if (ps.length >= min) { setPhase(room, 'lobby', 4000); } else setPhase(room, 'waiting');
        pushRoom(room);
      }
      break;
  }
}

// ------------------------------------------------------------------ messages
function onMessage(p, msg) {
  const room = p.room ? rooms.get(p.room) : null;
  switch (msg.t) {
    case 'ping': send(p, { t: 'pong', c: msg.c, s: now() }); return;
    case 'profile':
      if (typeof msg.name === 'string') { p.name = msg.name.replace(/[^\w \-]/g, '').slice(0, 16) || p.name; A.setName(p.acc, p.name); }
      if (MONSTER_IDS.includes(msg.pref) || msg.pref === 'random') { p.pref = msg.pref; A.setPref(p.acc, p.pref); }
      if (msg.color === null || COLOR_SWATCHES.includes(msg.color)) A.setColor(p.acc, msg.color);
      sendAccount(p);
      if (room) pushRoom(room);
      return;
    // ---- account / economy (server authoritative)
    case 'buy': { const err = A.buy(p.acc, msg.cat, msg.id); send(p, { t: 'shopResult', ok: !err, err, cat: msg.cat, id: msg.id }); sendAccount(p); if (room) pushRoom(room); return; }
    case 'equip': { const err = A.equip(p.acc, msg.cat, msg.id); if (err) send(p, { t: 'shopResult', ok: false, err }); sendAccount(p); if (room) pushRoom(room); return; }
    case 'buyLevel': {
      const r = A.buyLevel(p.acc, msg.expect);
      send(p, { t: 'shopResult', ok: !r.err, err: r.err, kind: 'level', cost: r.cost });
      sendAccount(p, r.notes); if (room) pushRoom(room); return;
    }
    case 'claimQuest': { const r = A.claimQuest(p.acc, msg.id); send(p, { t: 'shopResult', ok: !r.err, err: r.err, kind: 'quest', bolts: r.bolts }); sendAccount(p, r.notes); return; }
    case 'modSeen': A.markModSeen(p.acc); sendAccount(p); return;
    case 'ownerKey': { const ok = A.tryOwnerKey(p.acc, String(msg.key || '').slice(0, 128)); send(p, { t: 'shopResult', ok, err: ok ? null : 'Invalid owner key', kind: 'owner' }); sendAccount(p); return; }
    case 'stat': { const notes = A.clientStat(p.acc, msg.key, msg.area); if (notes) sendAccount(p, notes); return; }
    case 'join': { // public matchmaking
      const mode = MODES[msg.mode] ? msg.mode : 'roam';
      let best = null;
      for (const r of rooms.values()) if (r.public && r.mode === mode && r.players.size < MAX_PLAYERS && r.code !== p.room && (!best || r.players.size > best.players.size)) best = r;
      joinRoom(p, best || createRoom(mode, true));
      return;
    }
    case 'create': joinRoom(p, createRoom(msg.mode, false, msg.settings)); return;
    case 'joinCode': {
      const code = String(msg.code || '').toUpperCase();
      const r = rooms.get(code);
      if (r) joinRoom(p, r);
      // typing a code nobody is using starts a private room with that code
      else if (msg.create && CODE_RE.test(code)) joinRoom(p, createRoom(MODES[msg.mode] ? msg.mode : 'roam', false, {}, code));
      else send(p, { t: 'error', msg: 'No room with code ' + code });
      return;
    }
    case 'leave': leaveRoom(p); return;
  }
  if (!room) return;
  switch (msg.t) {
    case 'st': { // player pose state, relayed to others
      if (Array.isArray(msg.h) && msg.h.length >= 3) {
        const h = msg.h.slice(0, 3);
        if (p.head) { const dt = Math.max(0.02, (now() - p.lastStT) / 1000); const sp = dist(h, p.head) / dt; p.speed = p.speed * 0.7 + Math.min(sp, 30) * 0.3; }
        p.head = h; p.lastStT = now();
      }
      if (Array.isArray(msg.p)) p.pos = msg.p.slice(0, 3);
      p.voice = +msg.v || 0;
      msg.id = p.id;
      broadcast(room, msg, p.id);
      return;
    }
    case 'settings':
      if (hostOf(room) !== p.id || room.public || !['waiting', 'lobby', 'ended'].includes(room.phase)) return;
      if (msg.mode && MODES[msg.mode] && msg.mode !== room.mode) {
        room.mode = msg.mode; room.map = MODES[msg.mode].maps[0];
        room.phase = msg.mode === 'roam' ? 'free' : 'waiting'; room.round = 0;
        for (const q of roomPlayers(room)) resetPlayerRound(q);
      }
      applySettings(room, msg.settings);
      pushRoom(room);
      return;
    case 'startNow':
      if (hostOf(room) === p.id && room.phase === 'lobby') room.phaseEndsAt = now();
      return;
    case 'pickMonster': {
      if (!MONSTER_IDS.includes(msg.type) || p.role !== 'monster') return;
      if (room.mode === 'infection' && room.settings.randomMonsters) return;
      const late = room.mode === 'infection' && p.infectedAt && now() - p.infectedAt < (INFECTION_DEFAULTS.infectStun + 1) * 1000;
      if (room.phase !== 'select' && !late) return;
      p.monsterType = msg.type;
      if (late) broadcast(room, { t: 'transform', ids: [[p.id, p.monsterType]] });
      pushRoom(room);
      return;
    }
    case 'ability': return onAbility(p, room, msg);
    case 'catch': return onCatch(p, room, msg);
    // ---- splash
    case 'splashTouch':
      if (room.mode !== 'splash' || room.phase !== 'active' || !p.alive) return;
      if (room.splash.touched[msg.pid] == null) {
        const at = Math.max(0, (now() - room.splash.roundStart) / 1000);
        room.splash.touched[msg.pid] = at;
        broadcast(room, { t: 'splashTouch', pid: msg.pid, at });
      }
      return;
    case 'splashFall':
      if (room.mode !== 'splash' || room.phase !== 'active' || !p.alive || room.splash.reached.has(p.id)) return;
      p.alive = false; p.role = 'spectator';
      broadcast(room, { t: 'splashed', id: p.id, pos: msg.pos || p.pos, reason: 'water' });
      pushRoom(room);
      return;
    case 'splashGoal':
      if (room.mode !== 'splash' || room.phase !== 'active' || !p.alive || now() < room.splash.roundStart) return;
      room.splash.reached.add(p.id);
      broadcast(room, { t: 'splashGoal', id: p.id, at: (now() - room.splash.roundStart) / 1000 });
      pushRoom(room);
      return;
    // ---- shared world (The Base)
    case 'worldSet':
      if (typeof msg.k !== 'string' || Object.keys(room.world).length > 500) return;
      room.world[msg.k] = msg.v;
      broadcast(room, { t: 'world', k: msg.k, v: msg.v, by: p.id }, p.id);
      return;
    case 'recycle': {
      const e = room.ents.get(msg.id);
      if (room.mode !== 'roam' || !e || !(e.owner === p.id || (e.owner == null && e.lastOwner === p.id))) return;
      const val = A.recycleValue(e.kind); if (!val) return;
      room.ents.delete(e.id);
      broadcast(room, { t: 'entRemove', id: e.id, by: p.id, reason: 'recycle' });
      A.addStat(p.acc, 'boltsRecycled', val.bolts);
      if (e.kind === 'diamond') A.addStat(p.acc, 'diamondsRecycled');
      grant(p, val, 'RECYCLED ' + (ITEMS[e.kind]?.name || e.kind).toUpperCase());
      return;
    }
    case 'entSpawn': {
      if (room.ents.size > 400 || typeof msg.id !== 'string' || !ITEMS[msg.kind]) return;
      // anti-duplication budget: value a client may bring into existence per minute
      const t = now(); if (!p.budgetT || t - p.budgetT > 60000) { p.budgetT = t; p.budget = 0; }
      p.budget += ITEMS[msg.kind].value; if (p.budget > 4000) { send(p, { t: 'entRemove', id: msg.id, reason: 'budget' }); return; }
      const e = { id: msg.id, kind: String(msg.kind), pos: msg.pos, vel: msg.vel || [0, 0, 0], owner: msg.owned ? p.id : null, lastOwner: p.id, hidden: false };
      room.ents.set(e.id, e);
      broadcast(room, { t: 'entSpawn', ...e }, p.id);
      return;
    }
    case 'entClaim': {
      const e = room.ents.get(msg.id);
      if (!e) { send(p, { t: 'entDeny', id: msg.id }); return; }
      const owner = e.owner != null ? players.get(e.owner) : null;
      if (e.owner == null || !owner || !owner.connected || owner.room !== room.code) { e.owner = p.id; e.lastOwner = p.id; broadcast(room, { t: 'entOwner', id: e.id, owner: p.id }); }
      else send(p, { t: 'entDeny', id: msg.id });
      return;
    }
    case 'entMove': {
      const e = room.ents.get(msg.id);
      if (!e || e.owner !== p.id) return;
      e.pos = msg.pos; e.hidden = !!msg.hidden;
      broadcast(room, { t: 'entMove', id: e.id, pos: e.pos, q: msg.q, hidden: e.hidden }, p.id);
      return;
    }
    case 'entRelease': {
      const e = room.ents.get(msg.id);
      if (!e || e.owner !== p.id) return;
      e.owner = null; e.pos = msg.pos; e.hidden = false;
      broadcast(room, { t: 'entRelease', id: e.id, pos: e.pos, vel: msg.vel }, p.id);
      return;
    }
    case 'entRemove': {
      const e = room.ents.get(msg.id);
      if (!e || (e.owner != null && e.owner !== p.id)) return;
      room.ents.delete(msg.id);
      broadcast(room, { t: 'entRemove', id: msg.id, by: p.id, reason: msg.reason }, p.id);
      return;
    }
    // ---- roam AI relay (host authority)
    case 'ai': if (hostOf(room) === p.id) broadcast(room, msg, p.id); return;
    case 'kill': if (hostOf(room) === p.id) broadcast(room, { t: 'killed', target: msg.target, by: msg.by, pos: msg.pos }); return;
    case 'noise': { const h = players.get(hostOf(room)); if (h && h.id !== p.id) send(h, { t: 'noise', pos: msg.pos, loud: msg.loud, from: p.id }); return; }
    case 'fx': msg.id = p.id; broadcast(room, msg, p.id); return; // cosmetic one-shot effects (mining hits, recycler)
    // ---- voice signaling
    case 'rtc': {
      const to = players.get(msg.to);
      if (to && to.room === room.code) send(to, { t: 'rtc', from: p.id, d: msg.d });
      return;
    }
  }
}

function onAbility(p, room, msg) {
  if (!['hunt', 'infection'].includes(room.mode) || room.phase !== 'active' || p.role !== 'monster' || !p.monsterType) return;
  if (now() < (room.releaseAt || 0)) return;
  if (p.infectedAt && now() - p.infectedAt < INFECTION_DEFAULTS.infectStun * 1000) return;
  const M = MONSTER_TYPES[p.monsterType];
  const ab = Object.values(M.abilities).find(a => a.id === msg.name);
  if (!ab) return;
  p.cooldowns = p.cooldowns || {};
  if (ab.cooldown && now() < (p.cooldowns[ab.id] || 0)) return;
  if (ab.cooldown) p.cooldowns[ab.id] = now() + ab.cooldown * 1000 - 150;
  const out = { t: 'ability', id: p.id, name: ab.id, pos: msg.pos || p.head, dir: msg.dir || null, at: now() };
  switch (ab.id) {
    case 'charge': p.chargeUntil = now() + ab.duration * 1000; break;
    case 'roar': case 'echo': {
      const pts = roomPlayers(room).filter(q => q.role === 'survivor' && q.alive && q.head && dist(q.head, p.head) < ab.radius &&
        (ab.id === 'roar' || (q.voice || 0) > ab.voiceThreshold || (q.speed || 0) > ab.speedThreshold)).map(q => ({ id: q.id, pos: q.head }));
      for (const q of roomPlayers(room)) if (q.role === 'monster') send(q, { t: 'reveal', pts, time: ab.revealTime, by: p.id, kind: ab.id });
      break;
    }
    case 'disguise': {
      // the Shapeshifter can only wear the bodies of players it has caught this round
      const v = (p.victims || []).find(x => x.id === msg.target);
      if (!v) { p.cooldowns[ab.id] = 0; return; }
      p.disguise = v.id; p.disguiseAs = { name: v.name, look: v.look }; out.target = v.id;
      break;
    }
    case 'reveal': if (!p.disguise) return; p.disguise = null; p.disguiseAs = null; p.revealAt = now(); break;
  }
  broadcast(room, out);
  if (ab.id === 'disguise' || ab.id === 'reveal') pushRoom(room);
}

function onCatch(p, room, msg) {
  if (!['hunt', 'infection'].includes(room.mode) || room.phase !== 'active' || p.role !== 'monster') return;
  if (now() < (room.releaseAt || 0)) return;
  if (p.disguise) return; // shapeshifter must reveal first
  if (p.infectedAt && now() - p.infectedAt < INFECTION_DEFAULTS.infectStun * 1000) return;
  if (p.revealAt && now() - p.revealAt < MONSTER_TYPES.shapeshifter.abilities.reveal.transformTime * 1000 - 100) return;
  const target = players.get(msg.target);
  if (!target || target.room !== room.code || target.role !== 'survivor' || !target.alive) return;
  const M = MONSTER_TYPES[p.monsterType] || MONSTER_TYPES.brute;
  const range = M.catchRange + 1.1 + (now() < (p.chargeUntil || 0) ? 0.7 : 0);
  const d = dist(p.head, target.head);
  if (d > range) { log('catch rejected', p.name, '->', target.name, d.toFixed(2)); return; }
  p.catches = (p.catches || 0) + 1;
  if (p.monsterType === 'shapeshifter') {
    // keep a snapshot of the victim's body so it can be worn even if they leave
    p.victims = (p.victims || []).filter(v => v.id !== target.id);
    p.victims.unshift({ id: target.id, name: target.name, look: target.look });
    if (p.cooldowns) p.cooldowns.disguise = 0;
  }
  if (room.mode === 'hunt') {
    target.alive = false; target.role = 'spectator';
    broadcast(room, { t: 'eliminated', id: target.id, by: p.id, pos: target.head });
    grant(p, REWARDS.huntCatch, 'CAUGHT ' + target.name, 'catches');
  } else {
    target.role = 'monster'; target.infectedAt = now(); target.disguise = null; target.disguiseAs = null; target.victims = [];
    target.monsterType = room.settings.randomMonsters ? pick(MONSTER_IDS) : (MONSTER_IDS.includes(target.pref) ? target.pref : pick(MONSTER_IDS));
    broadcast(room, { t: 'infected', id: target.id, by: p.id, type: target.monsterType, pos: target.head, at: target.infectedAt });
    grant(p, REWARDS.infInfect, 'INFECTED ' + target.name, 'infections');
  }
  pushRoom(room);
  checkWin(room);
}

// ------------------------------------------------------------------ connections
wss.on('connection', (ws, req) => {
  let p = null;
  ws.on('message', (data) => {
    let msg; try { msg = JSON.parse(data); } catch { return; }
    if (!p) {
      if (msg.t !== 'hello') return;
      if (msg.v !== PROTOCOL_VERSION) { ws.send(JSON.stringify({ t: 'error', msg: 'Version mismatch - refresh the page' })); ws.close(); return; }
      const oldId = msg.token && tokens.get(msg.token);
      const old = oldId && players.get(oldId);
      if (old && !old.connected) { // reconnection within grace period
        p = old; p.ws = ws; p.connected = true; p.disconnectedAt = 0;
        send(p, { t: 'welcome', id: p.id, token: p.token, serverTime: now(), resumed: true });
        const room = p.room && rooms.get(p.room);
        if (room) { send(p, roomSnapshot(room)); send(p, { t: 'worldSnap', world: room.world, ents: [...room.ents.values()] }); pushRoom(room); }
        log(p.name, 'reconnected');
        return;
      }
      const { acc, secret } = A.getAccount(msg.secret);
      p = { id: nextId++, token: crypto.randomBytes(12).toString('hex'), ws, connected: true, acc, name: acc.name, look: lookFor(acc), pref: acc.monsterPref || 'random', room: null, speed: 0, voice: 0 };
      players.set(p.id, p); tokens.set(p.token, p.id);
      resetPlayerRound(p);
      send(p, { t: 'welcome', id: p.id, token: p.token, secret, serverTime: now(), ice: ICE_SERVERS });
      if (msg.ownerKey) A.tryOwnerKey(acc, String(msg.ownerKey).slice(0, 128));
      onMessage(p, { t: 'profile', name: msg.name, pref: msg.pref });
      log('connect', p.id, p.name, req.socket.remoteAddress);
      return;
    }
    try { onMessage(p, msg); } catch (e) { console.error('message error', msg.t, e); }
  });
  ws.on('close', () => {
    if (!p || p.ws !== ws) return;
    p.connected = false; p.disconnectedAt = now(); p.ws = null;
    const room = p.room && rooms.get(p.room);
    if (room) { pushRoom(room); checkWin(room); }
  });
  ws.on('error', () => {});
});

setInterval(() => {
  const t = now();
  for (const p of players.values()) {
    if (!p.connected && t - p.disconnectedAt > RECONNECT_GRACE) {
      log('timeout', p.name);
      if (p.room) leaveRoom(p, true);
      players.delete(p.id); tokens.delete(p.token);
    }
  }
  for (const room of rooms.values()) { try { tickRoom(room); } catch (e) { console.error('tick error', e); } }
}, 100);

for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { A.flush(); process.exit(0); });
server.listen(PORT, () => log(`SUBLEVEL server listening on ${process.env.SSL_KEY ? 'https' : 'http'}://0.0.0.0:${PORT}  (websocket /ws)`));
