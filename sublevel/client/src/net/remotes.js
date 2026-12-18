// Remote players: avatars driven by networked poses. The correct body is chosen
// from authoritative room state (survivor ape, Brute, Crawler, Shapeshifter, or
// a Shapeshifter wearing someone else's appearance + name).
import * as THREE from 'three';
import { Avatar, glow } from '../player/avatar.js';
import { makeItemMesh, makePickaxe } from '../player/items.js';

export class Remotes {
  constructor(game) {
    this.game = game; this.map = new Map();
  }
  get(id) { return this.map.get(id); }
  clear() { for (const r of this.map.values()) this.disposeOne(r); this.map.clear(); }
  disposeOne(r) { r.avatar.dispose(); r.breath?.stop(); }

  syncRoom(room) {
    const myId = this.game.net.id;
    const ids = new Set();
    for (const p of room.players) {
      if (p.id === myId) continue;
      ids.add(p.id);
      let r = this.map.get(p.id);
      if (!r) {
        r = { id: p.id, avatar: new Avatar(this.game.scene, { form: 'ape', look: p.look, name: p.name }), pose: null, info: p, lastSt: 0, head: new THREE.Vector3(0, -100, 0), fwd: new THREE.Vector3(0, 0, -1), hands: [new THREE.Vector3(), new THREE.Vector3()], body: new THREE.Vector3(), voice: 0, lamp: 1 };
        const lampGlow = new THREE.Mesh(new THREE.CircleGeometry(0.03, 8), glow(0xfff2c0)); r.avatar.rig.head.add(lampGlow); r.lampGlow = lampGlow;
        this.map.set(p.id, r);
      }
      r.info = p;
      this.applyLook(r);
    }
    for (const [id, r] of this.map) if (!ids.has(id)) { this.disposeOne(r); this.map.delete(id); }
  }
  // decide which body/name everyone sees for this player
  applyLook(r) {
    const p = r.info, room = this.game.net.room;
    let form = 'ape', look = p.look, name = p.name, color;
    if (p.role === 'monster' && p.monsterType) {
      form = p.monsterType;
      if (p.disguise) { const t = p.disguiseAs || room.players.find(q => q.id === p.disguise); if (t) { form = 'ape'; look = t.look; name = t.name; } }
      else color = '#ff5a5a';
    }
    // teammates see infected names in red; survivors only see a disguise
    const me = room.players.find(q => q.id === this.game.net.id);
    if (p.role === 'monster' && p.disguise && me?.role === 'monster') { name = '(' + p.name + ')'; color = '#ff9a9a'; }
    const prevForm = r.avatar.form;
    r.avatar.setForm(form, look, null);
    if (r.avatar.name !== name || r.tagColor !== color) { r.tagColor = color; r.avatar.setName(name, color); }
    if (prevForm !== form) {
      r.lampGlow = null;
      if (form === 'ape') { r.lampGlow = new THREE.Mesh(new THREE.CircleGeometry(0.03, 8), glow(0xfff2c0)); r.avatar.rig.head.add(r.lampGlow); }
      r.breath?.stop(); r.breath = null;
      if (form === 'brute' || form === 'shapeshifter') r.breath = this.game.loop('breath', r.head, form === 'brute' ? 0.9 : 0.5, form === 'brute' ? 0.6 : 1.1);
    }
    const hidden = (p.role === 'spectator' || !p.alive) && this.game.net.room.mode !== 'roam' && this.game.net.room.phase !== 'waiting' && this.game.net.room.phase !== 'lobby';
    r.avatar.setVisible(!hidden && p.connected !== false);
    r.hidden = hidden;
  }
  onState(m) {
    const r = this.map.get(m.id); if (!r) return;
    r.head.set(m.h[0], m.h[1], m.h[2]);
    r.quat = new THREE.Quaternion(m.h[3], m.h[4], m.h[5], m.h[6]);
    r.fwd.set(0, 0, -1).applyQuaternion(r.quat);
    r.hands[0].fromArray(m.l); r.hands[1].fromArray(m.r); r.body.fromArray(m.p);
    r.speed = m.s || 0; r.netVoice = m.v || 0; r.lamp = m.lamp; r.lastSt = performance.now(); r.bag = m.bag || 0;
    r.pose = { head: r.head, headQuat: r.quat, hands: r.hands, speed: r.speed, voice: 0 };
    // held items
    if (m.hk) m.hk.forEach((k, i) => {
      if (r.avatar.heldKinds[i] === k) return;
      const mesh = !k ? null : k.startsWith('pick:') ? makePickaxe(k.slice(5)) : makeItemMesh(k);
      if (mesh && k.startsWith('pick:')) { mesh.rotation.x = -Math.PI / 2; mesh.position.z = -0.05; }
      r.avatar.setHeld(i, mesh, k);
    });
  }
  update(dt) {
    const voice = this.game.voice;
    for (const r of this.map.values()) {
      if (!r.pose) continue;
      r.voice = Math.max(voice.remoteLevel(r.id), r.netVoice || 0);
      r.pose.voice = r.voice;
      r.avatar.update(dt, r.pose);
      if (r.lampGlow) r.lampGlow.visible = !!r.lamp;
      if (r.lampGlow) r.lampGlow.position.set(0, 0.06, 0.18);
      if (r.breath) r.breath.setPos(r.head);
      // footsteps: brute thuds are loud, crawler clicks, apes knuckle softly
      const f = r.avatar.form;
      if (!r.hidden && r.speed > 1.2) {
        r.stepT = (r.stepT || 0) - dt * r.speed;
        if (r.stepT <= 0) {
          r.stepT = f === 'brute' ? 2.4 : f === 'crawler' ? 0.6 : 1.6;
          const feet = r.head.clone().setY(r.body.y + 0.1);
          if (f === 'brute') { this.game.sfx('stomp', feet, 1.0); }
          else if (f === 'crawler') this.game.sfx('click', feet, 0.25, 0.9 + Math.random() * 0.3);
          else this.game.sfx('footstep_ape', feet, 0.35);
        }
      }
    }
  }
  actors() {
    const out = [];
    for (const r of this.map.values()) {
      if (!r.pose || r.hidden || performance.now() - r.lastSt > 3000) continue;
      const p = r.info;
      out.push({ id: r.id, head: r.head, fwd: r.fwd, hands: r.hands, body: r.body, alive: p.alive !== false && (p.role !== 'spectator'), lamp: !!r.lamp, voice: r.voice, role: p.role, remote: r });
    }
    return out;
  }
}
