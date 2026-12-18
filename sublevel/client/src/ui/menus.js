// Terminal menus for the main lobby + the floating pause menu.
// Every screen is a world-space panel: poke it with a finger, point + trigger,
// or aim the desktop crosshair and click.
import * as THREE from 'three';
import { Panel, THEME } from './panel.js';
import {
  MODES, MAPS, SHOP, MONSTER_TYPES, MONSTER_IDS, INFECTION_OPTIONS, LEVEL_REWARDS, MILESTONES, MAX_LEVEL, levelCost,
  MOD_UNLOCK_LEVEL, RARITY_COLORS, randomName,
} from '../../../shared/config.js';

const MODE_COLORS = { roam: '#d9a614', hunt: '#d8333a', infection: '#9dff3a', splash: '#4aa8ff' };

export class Menus {
  constructor(game) {
    this.game = game;
    this.playPage = 'main'; this.selMode = 'roam'; this.code = '';
    this.priv = { infection: { roundTime: 180, startInfected: 1, map: 'foundry', randomMonsters: false }, hunt: { map: 'facility' } };
    this.shopTab = 'pickaxe'; this.levelConfirm = false; this.settingsPage = 0;
    this.pause = null; this.pausePage = 'main';
  }
  get acc() { return this.game.account; }

  // ------------------------------------------------------------------ lobby wiring
  attachLobby(panels) {
    this.panels = panels;
    panels.play.setBuilder((ui) => this.buildPlay(ui));
    panels.shop.setBuilder((ui) => this.buildShop(ui));
    panels.level.setBuilder((ui) => this.buildLevel(ui));
    panels.quests.setBuilder((ui) => this.buildQuests(ui));
    panels.settings.setBuilder((ui) => this.buildSettings(ui));
    panels.mod.setBuilder((ui) => this.buildModShrine(ui));
  }
  refreshAll() { if (this.panels) for (const p of Object.values(this.panels)) p.refresh(); this.pause?.refresh(); }

  // ------------------------------------------------------------------ PLAY
  buildPlay(ui) {
    const g = this.game, W = ui.W;
    if (this.playPage === 'code') return this.buildKeypad(ui);
    if (this.playPage === 'private') return this.buildPrivate(ui);
    ui.title('PLAY', g.net.connected ? `ONLINE · ${g.net.rtt ? Math.round(g.net.rtt) + 'ms' : ''}` : 'CONNECTING TO SERVER...');
    Object.values(MODES).forEach((m, i) => {
      const x = 30 + (i % 2) * 475, y = 150 + Math.floor(i / 2) * 135;
      ui.button(x, y, 455, 118, m.name, () => { this.selMode = m.id; }, { active: this.selMode === m.id, color: MODE_COLORS[m.id], size: 40 });
    });
    ui.text(W / 2, 445, MODES[this.selMode].desc, { size: 24, align: 'center', color: '#c8c2b0', bold: false, wrap: 900 });
    const on = g.net.connected;
    ui.button(30, 500, 300, 110, 'PUBLIC\nMATCH', () => g.playPublic(this.selMode), { enabled: on, size: 34, bg: '#2a4a30' });
    ui.button(350, 500, 300, 110, 'CREATE\nPRIVATE', () => { if (this.selMode === 'infection' || this.selMode === 'hunt') this.playPage = 'private'; else g.createPrivate(this.selMode, {}); }, { enabled: on, size: 34 });
    ui.button(670, 500, 300, 110, 'JOIN\nCODE', () => { this.playPage = 'code'; this.code = ''; }, { enabled: on, size: 34 });
  }
  buildKeypad(ui) {
    ui.title('JOIN PRIVATE ROOM', 'Enter the 5-digit room code');
    ui.rect(300, 140, 400, 80, '#000', 12);
    ui.text(500, 200, (this.code + '_____').slice(0, 5).split('').join(' '), { size: 56, align: 'center', color: '#d9a614', mono: true });
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'DEL', '0', 'JOIN'];
    keys.forEach((k, i) => {
      const x = 250 + (i % 3) * 170, y = 240 + Math.floor(i / 3) * 95;
      ui.button(x, y, 155, 82, k, () => {
        if (k === 'DEL') this.code = this.code.slice(0, -1);
        else if (k === 'JOIN') { if (this.code.length === 5) { this.game.joinCode(this.code); this.playPage = 'main'; } }
        else if (this.code.length < 5) this.code += k;
      }, { size: 38, enabled: k !== 'JOIN' || this.code.length === 5, bg: k === 'JOIN' ? '#2a4a30' : undefined });
    });
    ui.button(30, 600, 180, 70, 'BACK', () => { this.playPage = 'main'; }, { size: 30 });
  }
  buildPrivate(ui) {
    const m = this.selMode, s = this.priv[m] || {}, W = ui.W;
    const rules = this.game.modRules();
    ui.title(`PRIVATE ${MODES[m].name}`, rules ? 'Mod Menu match-rule preset applied' : 'Room settings (host can change later)');
    let y = 160;
    const row = (label, opts, cur, set, fmt = (v) => v) => {
      ui.text(40, y + 50, label, { size: 30 });
      opts.forEach((o, i) => ui.button(330 + i * 128, y, 120, 72, String(fmt(o)), () => set(o), { active: cur === o, size: 26 }));
      y += 92;
    };
    row('MAP', MODES[m].maps, s.map, (v) => s.map = v, (v) => MAPS[v].name.replace('THE ', ''));
    if (m === 'infection') {
      row('TIMER', INFECTION_OPTIONS.roundTime, s.roundTime, (v) => s.roundTime = v, (v) => `${v / 60}m`);
      row('INFECTED', INFECTION_OPTIONS.startInfected, s.startInfected, (v) => s.startInfected = v);
      row('MONSTERS', [false, true], s.randomMonsters, (v) => s.randomMonsters = v, (v) => v ? 'RANDOM' : 'CHOICE');
    }
    ui.button(30, 600, 180, 70, 'BACK', () => { this.playPage = 'main'; }, { size: 30 });
    ui.button(W - 330, 590, 300, 85, 'CREATE ROOM', () => { this.game.createPrivate(m, { ...s }); this.playPage = 'main'; }, { size: 34, bg: '#2a4a30' });
  }

  // ------------------------------------------------------------------ LOCKER / SHOP
  buildShop(ui) {
    const a = this.acc, W = ui.W;
    ui.title('LOCKER / SHOP', a ? `⚙ ${a.bolts} BOLTS  ·  LEVEL ${a.level}` : 'OFFLINE');
    const tabs = [['pickaxe', 'PICK'], ['backpack', 'BAG'], ['lamp', 'LAMP'], ['hat', 'HATS'], ['fur', 'FUR'], ['monster', 'MONSTER']];
    tabs.forEach(([id, label], i) => ui.button(20 + i * 162, 140, 152, 62, label, () => { this.shopTab = id; this.shopPage = 0; }, { active: this.shopTab === id, size: 26 }));
    if (!a) return;
    if (this.shopTab === 'monster') {
      ui.text(W / 2, 250, 'PREFERRED MONSTER (Hunt / Infection)', { size: 28, align: 'center' });
      ['random', ...MONSTER_IDS].forEach((id, i) => {
        const M = MONSTER_TYPES[id];
        ui.button(30 + i * 240, 290, 225, 110, M ? `${M.label}\n${M.name.replace('THE ', '')}` : 'RANDOM', () => this.game.setPref(id), { active: a.monsterPref === id, size: 28 });
      });
      const M = MONSTER_TYPES[a.monsterPref];
      if (M) ui.text(40, 460, M.blurb, { size: 24, wrap: 920, bold: false, color: '#c8c2b0' });
      return;
    }
    const list = SHOP[this.shopTab];
    const per = 5, page = this.shopPage || 0, pages = Math.ceil(list.length / per);
    list.slice(page * per, page * per + per).forEach((it, i) => {
      const y = 220 + i * 84;
      const owned = a.owned[this.shopTab].includes(it.id), eq = a.equipped[this.shopTab] === it.id;
      const lockedLvl = a.level < it.level;
      ui.rect(20, y, W - 40, 76, eq ? 'rgba(217,166,20,0.18)' : 'rgba(255,255,255,0.04)', 10);
      if (it.color != null) ui.rect(34, y + 14, 48, 48, '#' + it.color.toString(16).padStart(6, '0'), 8);
      ui.text(it.color != null ? 100 : 40, y + 48, it.name, { size: 30 });
      const stat = it.damage ? `DMG ${it.damage}` : it.slots ? `${it.slots} SLOTS` : it.intensity ? `${it.range}m BEAM` : '';
      ui.text(430, y + 48, stat, { size: 24, color: '#8d8a80' });
      if (owned) ui.button(W - 230, y + 8, 200, 60, eq ? 'EQUIPPED' : 'EQUIP', () => this.game.net.send({ t: 'equip', cat: this.shopTab, id: it.id }), { active: eq, enabled: !eq, size: 26 });
      else if (it.price < 0) ui.text(W - 40, y + 48, `LEVEL ${it.level} REWARD`, { size: 24, align: 'right', color: '#c15cff' });
      else ui.button(W - 230, y + 8, 200, 60, lockedLvl ? `LVL ${it.level}` : `⚙ ${it.price}`, () => this.game.net.send({ t: 'buy', cat: this.shopTab, id: it.id }), { enabled: !lockedLvl && a.bolts >= it.price, size: 26, locked: lockedLvl, bg: '#2a4a30' });
    });
    if (pages > 1) { ui.button(20, 640, 150, 50, '< PREV', () => this.shopPage = Math.max(0, page - 1), { enabled: page > 0, size: 24 }); ui.button(W - 170, 640, 150, 50, 'NEXT >', () => this.shopPage = Math.min(pages - 1, page + 1), { enabled: page < pages - 1, size: 24 }); }
  }

  // ------------------------------------------------------------------ LEVEL SHOP
  buildLevel(ui) {
    const a = this.acc, W = ui.W;
    ui.title('LEVEL SHOP', a ? `⚙ ${a.bolts} BOLTS` : 'OFFLINE');
    if (!a) return;
    ui.text(40, 200, `LEVEL ${a.level}`, { size: 54, color: '#d9a614' });
    ui.bar(300, 168, 640, 34, a.into / a.need, '#d9a614');
    ui.text(620, 235, a.level >= MAX_LEVEL ? 'MAX LEVEL' : `${a.into} / ${a.need} XP to level ${a.level + 1}`, { size: 22, align: 'center', color: '#c8c2b0', bold: false });
    // mod menu badge
    const modX = W - 170;
    ui.rect(modX - 10, 250, 160, 120, a.modUnlocked ? 'rgba(193,92,255,0.25)' : 'rgba(255,255,255,0.05)', 14);
    if (a.modUnlocked) { ui.text(modX + 70, 305, '◆ MOD', { size: 32, align: 'center', color: '#c15cff' }); ui.text(modX + 70, 345, 'UNLOCKED', { size: 22, align: 'center', color: '#c15cff' }); }
    else { ui.lock(modX + 45, 262, 48); ui.text(modX + 70, 355, `MOD MENU · LV ${MOD_UNLOCK_LEVEL}`, { size: 18, align: 'center', color: '#8d8a80' }); }
    if (this.levelConfirm && a.nextLevelCost != null) {
      ui.rect(30, 260, W - 240, 210, 'rgba(0,0,0,0.6)', 14);
      ui.text(60, 315, `Spend ⚙ ${a.nextLevelCost} bolts to reach`, { size: 30 });
      ui.text(60, 360, `LEVEL ${a.level + 1}?  (balance after: ⚙ ${a.bolts - a.nextLevelCost})`, { size: 30, color: '#d9a614' });
      ui.button(60, 390, 280, 70, 'CONFIRM', () => { this.game.net.send({ t: 'buyLevel', expect: a.level }); this.levelConfirm = false; }, { size: 32, bg: '#2a4a30', enabled: a.bolts >= a.nextLevelCost });
      ui.button(370, 390, 280, 70, 'CANCEL', () => { this.levelConfirm = false; }, { size: 32 });
    } else if (a.nextLevelCost != null) {
      const can = a.bolts >= a.nextLevelCost;
      ui.button(30, 260, W - 240, 100, `BUY LEVEL ${a.level + 1}  ·  ⚙ ${a.nextLevelCost}`, () => { this.levelConfirm = true; }, { enabled: can, size: 38, bg: '#2a4a30' });
      ui.text(40, 400, can ? 'Optional - you also level up by playing.' : `Need ⚙ ${a.nextLevelCost - a.bolts} more bolts. Each level costs more than the last.`, { size: 22, bold: false, color: '#8d8a80' });
    }
    // upcoming rewards
    ui.text(40, 505, 'UPCOMING REWARDS', { size: 28, color: '#d9a614' });
    const ups = [];
    for (let L = a.level + 1; L <= MAX_LEVEL && ups.length < 5; L++) if (LEVEL_REWARDS[L] || L === a.level + 1) ups.push(L);
    for (const m of MILESTONES) if (m > a.level && !ups.includes(m) && ups.length < 6) ups.push(m);
    ups.sort((x, y) => x - y).slice(0, 6).forEach((L, i) => {
      const R = LEVEL_REWARDS[L]; const ms = MILESTONES.includes(L);
      const x = 30 + (i % 3) * 315, y = 525 + Math.floor(i / 3) * 80;
      ui.rect(x, y, 305, 72, ms ? 'rgba(193,92,255,0.22)' : 'rgba(255,255,255,0.05)', 10);
      ui.text(x + 12, y + 30, `LV ${L}${ms ? ' ★' : ''}`, { size: 24, color: ms ? '#c15cff' : '#d9a614' });
      const desc = R ? [R.mod ? 'MOD MENU' : null, R.bolts ? `⚙${R.bolts}` : null, ...(R.items || []).map(([c, id]) => SHOP[c].find(s => s.id === id)?.name)].filter(Boolean).join(', ') : `⚙${20 + 5 * L}`;
      ui.text(x + 12, y + 60, desc.slice(0, 30), { size: 19, bold: false, color: '#c8c2b0' });
    });
  }

  // ------------------------------------------------------------------ QUESTS & STATS
  buildQuests(ui) {
    const a = this.acc, W = ui.W;
    ui.title('DAILY QUESTS', 'Resets every day (UTC)');
    if (!a) return;
    a.quests.forEach((q, i) => {
      const y = 150 + i * 105;
      ui.rect(20, y, W - 40, 95, 'rgba(255,255,255,0.05)', 10);
      ui.text(40, y + 38, q.text, { size: 28 });
      ui.bar(40, y + 55, 560, 22, q.progress / q.target, q.progress >= q.target ? '#5fd36b' : '#d9a614');
      ui.text(620, y + 74, `${q.progress}/${q.target}`, { size: 22 });
      ui.button(W - 260, y + 15, 230, 64, q.claimed ? 'CLAIMED' : `CLAIM ⚙${q.reward}`, () => this.game.net.send({ t: 'claimQuest', id: q.id }), { enabled: !q.claimed && q.progress >= q.target, size: 26, bg: '#2a4a30' });
    });
    ui.text(40, 500, 'STATISTICS', { size: 30, color: '#d9a614' });
    const s = a.stats;
    const rows = [['Bolts recycled', s.boltsRecycled], ['Deposits mined', s.depositsMined], ['Doors opened', s.doorsOpened], ['Areas found', s.areasFound], ['Hunt survivals', s.huntSurvived], ['Catches', s.catches], ['Infections', s.infections], ['Splash rounds', s.splashRounds], ['Escapes', s.escapes], ['Levels bought', s.levelsBought]];
    rows.forEach(([k, v], i) => ui.text(40 + (i % 2) * 470, 545 + Math.floor(i / 2) * 32, `${k}: ${v || 0}`, { size: 22, bold: false }));
  }

  // ------------------------------------------------------------------ SETTINGS (shared with pause menu)
  buildSettings(ui, inPause) {
    const g = this.game, S = g.settings, V = g.voice, W = ui.W;
    if (!inPause) ui.title('SETTINGS', `NAME: ${g.profileName}`);
    const y0 = inPause ? 150 : 140;
    const tog = (x, y, label, val, fn) => ui.button(x, y, 300, 70, `${label}: ${val}`, fn, { size: 24, active: val === 'ON' });
    ui.button(30, y0, 300, 70, 'NEW NAME', () => g.setName(randomName()), { size: 26 });
    tog(350, y0, 'VOICE CHAT', V.listen ? 'ON' : 'OFF', () => V.setListen(!V.listen));
    ui.button(670, y0, 300, 70, V.micStream ? 'MIC: ON' : V.status === 'denied' ? 'MIC: BLOCKED' : 'MIC: OFF', () => V.micStream ? V.disableMic() : V.enableMic().then(() => this.refreshAll()), { size: 24, active: !!V.micStream });
    tog(30, y0 + 85, 'PUSH-TO-TALK', V.pushToTalk ? 'ON' : 'OFF', () => V.setPTT(!V.pushToTalk));
    tog(350, y0 + 85, 'SELF MUTE', V.selfMuted ? 'ON' : 'OFF', () => { V.selfMuted = !V.selfMuted; });
    tog(670, y0 + 85, 'TURN', S.smoothTurn ? 'SMOOTH' : `SNAP ${S.snapAngle}°`, () => { if (S.smoothTurn) { S.smoothTurn = false; S.snapAngle = 30; } else if (S.snapAngle === 30) S.snapAngle = 45; else S.smoothTurn = true; g.saveSettings(); });
    const vol = (x, y, label, v, set) => { ui.text(x, y + 45, `${label} ${Math.round(v * 100)}%`, { size: 26 }); ui.button(x + 220, y, 70, 64, '-', () => set(Math.max(0, v - 0.1)), { size: 34 }); ui.button(x + 300, y, 70, 64, '+', () => set(Math.min(1.5, v + 0.1)), { size: 34 }); };
    vol(30, y0 + 175, 'MASTER', S.master, (v) => { S.master = v; g.applySettings(); });
    vol(520, y0 + 175, 'VOICES', S.voice, (v) => { S.voice = v; g.applySettings(); });
    tog(30, y0 + 255, 'GRAPHICS', S.quality.toUpperCase(), () => { S.quality = { low: 'medium', medium: 'high', high: 'low' }[S.quality] || 'high'; g.applySettings(); g.toast(`GRAPHICS ${S.quality.toUpperCase()} - APPLIES AFTER RELOAD`, '#d9a614'); });
    tog(350, y0 + 255, 'MONSTER HEARING', 'ON', () => g.toast('Sound-sensitive monsters always hear open mics. Mute or use push-to-talk to stay hidden.', '#d9a614'));
    ui.text(30, y0 + 380, 'Privacy: your microphone stays off until you enable it. Voice is sent peer-to-peer', { size: 20, bold: false, color: '#8d8a80' });
    ui.text(30, y0 + 408, 'only to players in your room, is never recorded, and monsters react to its volume.', { size: 20, bold: false, color: '#8d8a80' });
    ui.text(30, y0 + 445, `Mic status: ${V.status}`, { size: 20, bold: false, color: '#8d8a80' });
  }

  buildModShrine(ui) {
    const a = this.acc, W = ui.W;
    ui.bg = 'rgba(20,8,30,0.95)'; ui.edge = '#c15cff';
    ui.title('MOD MENU');
    if (!a) return;
    if (a.modUnlocked) {
      ui.text(W / 2, 220, '◆ UNLOCKED ◆', { size: 60, align: 'center', color: '#c15cff' });
      ui.text(W / 2, 290, a.owner ? 'OWNER ACCESS - ALL MOD MENUS' : `${a.modAccess.length} categories available`, { size: 28, align: 'center' });
      ui.text(W / 2, 360, 'Press X on your LEFT controller (desktop: M)', { size: 28, align: 'center', color: '#d9a614' });
      ui.text(W / 2, 400, 'Works in the main lobby only - never inside a match.', { size: 22, align: 'center', bold: false, color: '#8d8a80' });
      ui.button(W / 2 - 200, 450, 400, 100, 'OPEN MOD MENU', () => this.game.modMenu.toggle(), { size: 36, color: '#c15cff', bg: '#3a1a50' });
    } else {
      ui.lock(W / 2 - 50, 160, 100);
      ui.text(W / 2, 330, `REACH LEVEL ${MOD_UNLOCK_LEVEL}`, { size: 44, align: 'center', color: '#c15cff' });
      ui.bar(200, 360, W - 400, 30, a.level / MOD_UNLOCK_LEVEL, '#c15cff');
      ui.text(W / 2, 430, `You are level ${a.level}. Play or buy levels in the Level Shop.`, { size: 24, align: 'center', bold: false });
      ui.text(W / 2, 470, 'Unlocks private-lobby customization + fun lobby modifiers.', { size: 22, align: 'center', bold: false, color: '#8d8a80' });
    }
  }

  // ------------------------------------------------------------------ PAUSE MENU (everywhere; Y / Tab)
  togglePause() { this.pause ? this.closePause() : this.openPause(); }
  openPause() {
    const g = this.game;
    const p = new Panel(1.3, 0.95, 1000);
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(g.player.headQuat); fwd.y = 0; fwd.normalize();
    p.mesh.position.copy(g.player.headWorld).addScaledVector(fwd, 0.85).add(new THREE.Vector3(0, -0.15, 0));
    p.mesh.lookAt(g.player.headWorld);
    g.scene.add(p.mesh); g.ui.add(p);
    this.pause = p; this.pausePage = 'main'; g.menuOpen = true;
    p.setBuilder((ui) => this.buildPause(ui));
    if (!g.input.xr) document.exitPointerLock?.();
  }
  closePause() { const g = this.game; if (!this.pause) return; g.scene.remove(this.pause.mesh); g.ui.remove(this.pause); this.pause = null; g.menuOpen = false; }
  buildPause(ui) {
    const g = this.game, room = g.net.room, W = ui.W;
    const tabs = [['main', 'MENU'], ['players', 'PLAYERS'], ['settings', 'SETTINGS']];
    if (room && !room.public && room.hostId === g.net.id) tabs.push(['room', 'ROOM']);
    tabs.forEach(([id, l], i) => ui.button(20 + i * 240, 20, 225, 70, l, () => this.pausePage = id, { active: this.pausePage === id, size: 28 }));
    if (this.pausePage === 'settings') return this.buildSettings(ui, true);
    if (this.pausePage === 'players') {
      ui.text(30, 140, room ? `ROOM ${room.code} · ${room.public ? 'PUBLIC' : 'PRIVATE'} · ${MODES[room.mode].name}` : 'NOT IN A ROOM', { size: 28, color: '#d9a614' });
      (room?.players || []).forEach((p, i) => {
        const y = 165 + i * 60, me = p.id === g.net.id;
        ui.text(40, y + 40, `${p.name}${me ? ' (YOU)' : ''}${p.id === room.hostId ? ' ★' : ''}  LV${p.look?.level || 1}`, { size: 26, color: p.connected === false ? '#555' : '#e8e2d0' });
        ui.text(520, y + 40, p.connected === false ? 'RECONNECTING' : p.role === 'monster' ? 'MONSTER' : p.role === 'spectator' ? 'SPECTATOR' : p.alive ? 'ALIVE' : 'OUT', { size: 22, color: '#8d8a80' });
        if (!me) ui.button(W - 210, y + 5, 180, 52, g.voice.muted.has(p.id) ? 'UNMUTE' : 'MUTE', () => g.voice.toggleMute(p.id), { size: 22, active: g.voice.muted.has(p.id) });
      });
      return;
    }
    if (this.pausePage === 'room') {
      const s = room.settings; let y = 140;
      ui.text(30, y + 40, `ROOM CODE ${room.code}`, { size: 34, color: '#d9a614' }); y += 70;
      const editable = ['waiting', 'lobby', 'ended', 'free'].includes(room.phase);
      Object.values(MODES).forEach((m, i) => ui.button(30 + i * 240, y, 225, 64, m.name, () => g.net.send({ t: 'settings', mode: m.id }), { active: room.mode === m.id, enabled: editable, size: 24 }));
      y += 90;
      if (MODES[room.mode].maps.length > 1) { MODES[room.mode].maps.forEach((mp, i) => ui.button(30 + i * 240, y, 225, 60, MAPS[mp].name.replace('THE ', ''), () => g.net.send({ t: 'settings', settings: { map: mp } }), { active: room.map === mp, enabled: editable, size: 24 })); y += 80; }
      if (room.mode === 'infection') {
        INFECTION_OPTIONS.roundTime.forEach((v, i) => ui.button(30 + i * 150, y, 140, 56, `${v / 60}m`, () => g.net.send({ t: 'settings', settings: { roundTime: v } }), { active: s.roundTime === v, enabled: editable, size: 24 })); y += 70;
        INFECTION_OPTIONS.startInfected.forEach((v, i) => ui.button(30 + i * 150, y, 140, 56, `${v} INF`, () => g.net.send({ t: 'settings', settings: { startInfected: v } }), { active: s.startInfected === v, enabled: editable, size: 24 }));
        ui.button(500, y, 260, 56, s.randomMonsters ? 'RANDOM MONSTERS' : 'CHOSEN MONSTERS', () => g.net.send({ t: 'settings', settings: { randomMonsters: !s.randomMonsters } }), { enabled: editable, size: 22 }); y += 70;
      }
      if (room.phase === 'lobby') ui.button(30, y, 300, 64, 'START NOW', () => g.net.send({ t: 'startNow' }), { size: 26, bg: '#2a4a30' });
      return;
    }
    // main
    ui.text(W / 2, 160, room ? `${MODES[room.mode].name} · ROOM ${room.code}` : 'MAIN LOBBY', { size: 36, align: 'center', color: '#d9a614' });
    ui.button(W / 2 - 250, 200, 500, 95, 'RESUME', () => this.closePause(), { size: 36 });
    if (room) ui.button(W / 2 - 250, 315, 500, 95, 'LEAVE TO LOBBY', () => { this.closePause(); g.leaveRoom(); }, { size: 36, bg: '#4a2020' });
    ui.button(W / 2 - 250, 430, 500, 95, g.player.lampOn ? 'HEADLAMP: ON' : 'HEADLAMP: OFF', () => g.player.toggleLamp(), { size: 32 });
    ui.text(W / 2, 600, g.input.xr ? 'Y: menu · Left grip/right grip: climb & grab · A/B: abilities' : 'WASD move · Space jump/climb · E grab/throw · R stash · T unstash · 1 pickaxe · F lamp · V push-to-talk', { size: 20, align: 'center', bold: false, color: '#8d8a80' });
  }
}
