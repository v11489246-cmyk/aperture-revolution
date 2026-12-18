// Local player: XR rig + arm locomotion, physical hands, grabbing, backpack
// stashing (reach over your shoulder), hip-holstered pickaxe mining, keycard
// swiping, headlamp, death/respawn and pose networking.
import * as THREE from 'three';
import { Locomotion } from './locomotion.js';
import { makePickaxe } from './items.js';
import { lambert, compactRig, apeHand } from './avatar.js';
import { SHOP, ITEMS, MONSTER_TYPES, STATE_RATE } from '../../../shared/config.js';

const FORM_EYE = { ape: 1.15, brute: 1.55, crawler: 0.75, shapeshifter: 1.3 };

export class Player {
  constructor(game) {
    this.game = game;
    this.rig = new THREE.Group(); game.scene.add(this.rig);
    this.rig.add(game.camera);
    this.loco = new Locomotion(game.physics, this.rig);
    this.form = 'ape';
    this.hands = [0, 1].map(i => {
      const g = new THREE.Group(); game.scene.add(g);
      const model = new THREE.Group(); g.add(model);
      return { group: g, model, held: null, pick: false, swingT: 0, cool: 0, lastHit: 0 };
    });
    this.buildHandModels();
    game.hud.attachWrist(this.hands[0].group);
    this.pickaxe = makePickaxe('pick0'); this.pickTier = 'pick0';
    game.scene.add(this.pickaxe);
    this.backpack = []; // stored items
    this.lamp = new THREE.SpotLight(0xfff1d6, 9, 13, 0.55, 0.45, 1.4);
    this.lamp.position.set(0, 0.05, 0); this.lamp.target.position.set(0, -0.15, -1);
    // headlamp shadows (high quality): monsters and props throw long shadows across the walls
    if (game.renderer.shadowMap.enabled) { this.lamp.castShadow = true; this.lamp.shadow.mapSize.set(1024, 1024); this.lamp.shadow.camera.near = 0.25; this.lamp.shadow.bias = -0.0015; this.lamp.shadow.normalBias = 0.03; }
    game.camera.add(this.lamp); game.camera.add(this.lamp.target);
    this.lampOn = true;
    this.dead = false; this.respawnT = 0; this.stateT = 0;
    this.snapCool = 0; this.yawOffset = 0;
    this.prevHead = new THREE.Vector3();
    this.loco.onHandHit = (i, col, speed, p) => this.onHandHit(i, col, speed, p);
    this.loco.onLand = (v, col) => { if (v > 3) { this.game.sfx(col.surface === 'metal' ? 'impact_metal' : 'impact_concrete', this.loco.feetWorld, Math.min(1, v * 0.12)); this.game.noise(this.loco.feetWorld, Math.min(1, v * 0.1)); } };
    this.loco.onGrip = (i) => { this.game.sfx('grab', this.loco.handWorld[i], 0.4); this.game.input.hands[i].pulse(0.3, 20); };
  }

  get headWorld() { return this.game.camera.getWorldPosition(new THREE.Vector3()); }
  get headQuat() { return this.game.camera.getWorldQuaternion(new THREE.Quaternion()); }
  get pickDamage() { return (SHOP.pickaxe.find(p => p.id === this.pickTier) || SHOP.pickaxe[0]).damage; }
  get bagSlots() { return (SHOP.backpack.find(b => b.id === (this.game.account?.equipped.backpack)) || SHOP.backpack[0]).slots; }

  buildHandModels() {
    const form = this.form;
    for (let i = 0; i < 2; i++) {
      const m = this.hands[i].model; m.clear();
      const look = this.game.lookFromAccount();
      const fur = (SHOP.fur.find(f => f.id === look.fur) || { color: look.furColor ?? SHOP.fur[0].color }).color;
      if (form === 'ape') {
        // first-person hands: same sculpted leathery hand as the body model, fingers forward (-z)
        const hand = apeHand(lambert(0x7a6658, { tex: 'skin', fill: 0.14 }), i === 0); hand.rotation.y = Math.PI; m.add(hand);
        const furM = lambert(new THREE.Color(fur).multiplyScalar(1.35).getHex(), { tex: 'fur', fill: 0.12 });
        const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.056, 0.14, 12), furM); cuff.rotation.x = Math.PI / 2; cuff.position.z = 0.1; m.add(cuff);
        for (let k = 0; k < 6; k++) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.045, 4), furM); const a = k / 6 * Math.PI * 2; t.position.set(Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0.035); t.rotation.x = -Math.PI / 2; m.add(t); }
      } else {
        const color = form === 'brute' ? 0x4a2418 : form === 'crawler' ? 0x8f9a88 : 0x2a1a2e;
        const palm = new THREE.Mesh(new THREE.SphereGeometry(form === 'brute' ? 0.09 : 0.055, 10, 8), lambert(color, { tex: 'hide', fill: 0.12 })); palm.scale.set(1, 0.7, 1.2); m.add(palm);
        for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.ConeGeometry(form === 'brute' ? 0.022 : 0.012, form === 'crawler' ? 0.2 : 0.13, 5), lambert(0xd8d0b8)); c.position.set((k - 1.5) * 0.03, -0.01, -0.1); c.rotation.x = -Math.PI / 2; m.add(c); }
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.16, 10), lambert(color, { tex: 'hide', fill: 0.12 })); arm.rotation.x = Math.PI / 2; arm.position.z = 0.11; m.add(arm);
      }
      compactRig({ root: m });
    }
  }
  setForm(form, disguised) {
    const f = disguised ? 'ape' : form;
    if (f === this.form) return;
    this.form = f; this.buildHandModels();
  }
  applyLoco(monsterType, mods) {
    const P = monsterType ? MONSTER_TYPES[monsterType].loco : {};
    this.loco.setParams(P, mods);
  }
  setEquipment(acc) {
    if (!acc) return;
    if (acc.equipped.pickaxe !== this.pickTier) {
      this.game.scene.remove(this.pickaxe); this.pickaxe = makePickaxe(acc.equipped.pickaxe); this.pickTier = acc.equipped.pickaxe; this.game.scene.add(this.pickaxe);
    }
    const lamp = SHOP.lamp.find(l => l.id === acc.equipped.lamp) || SHOP.lamp[0];
    this.lampBase = lamp.intensity * (this.game.renderer.toneMapping ? 1.5 : 1); this.lamp.intensity = this.lampOn ? this.lampBase : 0; this.lamp.distance = lamp.range;
    this.buildHandModels();
  }
  toggleLamp() { this.lampOn = !this.lampOn; this.lamp.intensity = this.lampOn ? (this.lampBase || 9) : 0; this.game.sfx('ui', null, 0.4); }

  teleport(pos, yaw = 0) {
    this.loco.teleport(pos);
    if (!this.game.input.xr) { this.game.input.yaw = yaw; this.game.input.pitch = 0; this.rig.rotation.y = 0; }
    else this.rig.rotation.y = yaw;
    this.dead = false;
  }
  fingerTip(i) {
    const h = this.hands[i].group;
    return new THREE.Vector3(0, 0, -0.09).applyQuaternion(h.quaternion).add(h.position);
  }

  // ------------------------------------------------------------ per frame
  update(dt) {
    const game = this.game, inp = game.input;
    const xr = inp.xr;
    const cam = game.camera;
    if (!xr && !inp.sim) cam.position.set(0, FORM_EYE[this.form] || 1.15, 0);
    // snap / smooth turn (VR right stick)
    this.snapCool -= dt;
    const rs = inp.hands[1].stick.x;
    if (xr && Math.abs(rs) > 0.7 && this.snapCool <= 0 && !game.menuOpen) {
      const ang = (game.settings.snapAngle || 45) * Math.PI / 180 * -Math.sign(rs);
      if (game.settings.smoothTurn) { this.rotateRig(-rs * 2.5 * dt); } else { this.rotateRig(ang); this.snapCool = 0.3; }
    }
    // hand local poses
    const hl = [new THREE.Vector3(), new THREE.Vector3()];
    if (xr || inp.sim) { hl[0].copy(inp.hands[0].local); hl[1].copy(inp.hands[1].local); }
    else this.desktopHands(dt, hl);
    const ctx = {
      headLocal: cam.position.clone(),
      hands: [0, 1].map(i => ({ local: hl[i], present: inp.hands[i].present, grip: (xr || inp.sim) ? inp.hands[i].btn.grip && !this.hands[i].held && !this.hands[i].pick : false })),
      desktop: (xr || inp.sim) ? null : this.desktopMove(),
    };
    if (this.spectating) { this.loco.noclip = true; ctx.flyY = (inp.key('Space') ? 1 : 0) - (inp.key('ShiftLeft') ? 1 : 0) + (xr ? -inp.hands[1].stick.y : 0); if (xr) ctx.desktop = { move: this.stickMove() }; }
    else this.loco.noclip = false;
    this.loco.update(dt, ctx);
    // hand visuals
    for (let i = 0; i < 2; i++) {
      const h = this.hands[i];
      h.group.position.copy(this.loco.handWorld[i]);
      const q = (xr || inp.sim) ? inp.hands[i].quat.clone().premultiply(this.rig.getWorldQuaternion(new THREE.Quaternion())) : cam.getWorldQuaternion(new THREE.Quaternion());
      h.group.quaternion.copy(q);
      h.group.visible = !this.dead && inp.hands[i].present;
    }
    if (!this.dead && !this.spectating) this.interact(dt);
    this.updatePickaxe(dt);
    for (const h of this.hands) if (h.held) { h.held.pos.copy(h.group.position).add(new THREE.Vector3(0, -0.02, -0.06).applyQuaternion(h.group.quaternion)); h.held.mesh.quaternion.copy(h.group.quaternion); game.items.syncHeld(h.held); }
    // stored items ride along (hidden) so other clients know who holds them
    for (const it of this.backpack) { it.pos.copy(this.loco.headWorld).add(new THREE.Vector3(0, -0.4, 0)); }
    // death / respawn
    if (this.dead) { this.respawnT -= dt; if (this.respawnT <= 0) game.mode?.respawn?.(); }
    // network pose
    this.stateT -= dt;
    if (this.stateT <= 0 && game.net.inRoom) { this.stateT = 1 / STATE_RATE; this.sendState(); }
  }
  rotateRig(a) {
    const head = this.headWorld;
    this.rig.rotation.y += a;
    this.rig.updateMatrixWorld(true);
    const after = this.headWorld; this.rig.position.add(head.sub(after));
  }
  stickMove() {
    const inp = this.game.input; const s = inp.hands[0].stick;
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(this.headQuat); f.y = 0; f.normalize();
    const r = new THREE.Vector3(-f.z, 0, f.x);
    return f.multiplyScalar(-s.y).add(r.multiplyScalar(s.x));
  }
  desktopMove() {
    const inp = this.game.input;
    const f = new THREE.Vector3(-Math.sin(inp.yaw), 0, -Math.cos(inp.yaw)), r = new THREE.Vector3(-f.z, 0, f.x);
    const m = new THREE.Vector3();
    if (!this.game.menuOpen && !this.game.typing) {
      if (inp.key('KeyW')) m.add(f); if (inp.key('KeyS')) m.sub(f); if (inp.key('KeyD')) m.add(r); if (inp.key('KeyA')) m.sub(r);
    }
    if (m.lengthSq() > 0) m.normalize();
    const frozen = this.game.mode?.frozen?.();
    return { move: frozen ? new THREE.Vector3() : m, jump: !frozen && inp.key('Space'), climb: !frozen && inp.key('Space'), sprint: inp.key('ShiftLeft') };
  }
  desktopHands(dt, out) {
    const inp = this.game.input, cam = this.game.camera;
    const q = cam.quaternion;
    const walk = Math.min(1, this.loco.speed / 4);
    this.walkPh = (this.walkPh || 0) + dt * this.loco.speed * 2.2;
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1;
      const h = this.hands[i];
      const swing = Math.sin(this.walkPh + i * Math.PI) * 0.12 * walk;
      const o = new THREE.Vector3(s * 0.26, -0.3 + Math.abs(swing) * 0.3, -0.42 + swing);
      if (i === 1 && h.swingT > 0) { const k = Math.sin((1 - h.swingT / 0.3) * Math.PI); o.set(0.18, -0.15 + k * 0.1 - (1 - h.swingT / 0.3) * 0.35, -0.45 - k * 0.45); }
      if (i === 0 && inp.mouse.right) o.set(-0.15, -0.1, -0.65);
      out[i].copy(o.applyQuaternion(q)).add(cam.position);
      h.swingT = Math.max(0, h.swingT - dt);
    }
  }

  // ------------------------------------------------------------ interaction
  interact(dt) {
    const game = this.game, inp = game.input, xr = inp.xr || !!inp.sim;
    const canItems = game.mode?.allowItems?.() ?? true;
    const head = this.loco.headWorld;
    if (xr) {
      for (let i = 0; i < 2; i++) {
        const H = inp.hands[i], h = this.hands[i];
        const hp = h.group.position;
        if (H.down('grip')) {
          if (h.held || h.pick) continue;
          // draw pickaxe from hip holster
          if (canItems && this.isNearHolster(hp) && !this.hands[1 - i].pick) { h.pick = true; game.sfx('grab', hp, 0.5); H.pulse(0.4, 30); continue; }
          // take from backpack
          if (canItems && this.isBackpackZone(hp)) { if (this.takeFromBackpack(i)) continue; }
          const it = canItems ? game.items.nearest(hp, 0.22) : null;
          if (it) this.grab(i, it);
        }
        if (H.up('grip')) {
          if (h.pick) { h.pick = false; game.sfx('stash', hp, 0.3); continue; }
          if (h.held) this.releaseHeld(i, this.loco.handVel[i].clone().multiplyScalar(1.15));
        }
        if (h.held && ITEMS[h.held.kind]?.keycard) this.trySwipe(h.held, hp);
      }
    } else {
      const h = this.hands[1];
      const swingKey = inp.click() && !game.ui.consumedClick && !game.menuOpen;
      if (swingKey) { h.swingT = 0.3; game.mode?.onPrimary?.(); if (h.pick) this.desktopMine(); }
      if (canItems && inp.keyDown('Digit1')) { h.pick = !h.pick; if (h.pick && h.held) this.releaseHeld(1, new THREE.Vector3()); game.sfx('grab', h.group.position, 0.5); }
      if (canItems && inp.keyDown('KeyE')) {
        if (h.held) { const f = new THREE.Vector3(0, 0, -1).applyQuaternion(this.headQuat); this.releaseHeld(1, f.multiplyScalar(4).add(new THREE.Vector3(0, 1.5, 0)).add(this.loco.vel)); }
        else {
          const f = new THREE.Vector3(0, 0, -1).applyQuaternion(this.headQuat);
          let best = null, bs = 0;
          for (const it of game.items.items.values()) {
            if (it.held || it.stored || it.hidden || (it.owner != null && it.owner !== game.net.id && game.items.networked)) continue;
            const d = it.pos.clone().sub(head); const dist = d.length(); if (dist > 2.6) continue;
            const s = d.normalize().dot(f) - dist * 0.05; if (s > 0.75 && s > bs) { bs = s; best = it; }
          }
          if (best) { h.pick = false; this.grab(1, best); }
        }
      }
      if (canItems && inp.keyDown('KeyR') && h.held) this.stash(1);
      if (canItems && inp.keyDown('KeyT') && !h.held) { h.pick = false; this.takeFromBackpack(1); }
      if (h.held && ITEMS[h.held.kind]?.keycard) this.trySwipe(h.held, h.group.position, 1.6);
    }
  }
  isNearHolster(p) { return p.distanceTo(this.holsterPos()) < 0.28; }
  holsterPos() {
    const yaw = new THREE.Euler().setFromQuaternion(this.headQuat, 'YXZ').y;
    return new THREE.Vector3(0.22, 0, 0.05).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw).add(new THREE.Vector3(this.loco.headWorld.x, this.rig.position.y + Math.max(0.35, (this.loco.headWorld.y - this.rig.position.y) * 0.45), this.loco.headWorld.z));
  }
  // reach behind/over the shoulder: hand behind the head plane and above the chest
  isBackpackZone(p) {
    const head = this.loco.headWorld; const local = p.clone().sub(head).applyQuaternion(this.headQuat.clone().invert());
    return local.z > 0.02 && local.y > -0.45 && local.y < 0.35 && Math.abs(local.x) < 0.5;
  }
  grab(i, it) {
    const h = this.hands[i];
    this.game.items.claim(it);
    it.held = { hand: i }; h.held = it; it.vel.set(0, 0, 0); it.lastHolder = this.game.net.id;
    this.game.sfx('pickup', it.pos, 0.5); this.game.input.hands[i].pulse(0.4, 30);
    this.game.mode?.onPickup?.(it);
  }
  releaseHeld(i, vel) {
    const h = this.hands[i]; const it = h.held; if (!it) return;
    h.held = null; it.held = null;
    if ((this.game.input.xr || this.game.input.sim) && this.isBackpackZone(h.group.position)) { if (this.storeItem(it)) return; }
    it.lastHolder = this.game.net.id; it.releasedAt = performance.now();
    this.game.items.release(it, vel);
    this.game.sfx('whoosh', it.pos, Math.min(0.5, vel.length() * 0.06));
  }
  stash(i) { const h = this.hands[i]; const it = h.held; if (!it) return; h.held = null; it.held = null; if (!this.storeItem(it)) this.game.items.release(it, new THREE.Vector3()); }
  storeItem(it) {
    if (this.backpack.length >= this.bagSlots) { this.game.toast('BACKPACK FULL', '#d8333a'); this.game.sfx('denied', null, 0.4); return false; }
    it.stored = true; it.mesh.visible = false; this.backpack.push(it);
    this.game.items.syncHeld(it, true); it.netT = 2; this.game.items.syncHeld(it, true);
    this.game.sfx('stash', this.loco.headWorld, 0.6);
    this.game.toast(`STASHED ${ITEMS[it.kind]?.name || it.kind} (${this.backpack.length}/${this.bagSlots})`, '#b9c0c6');
    return true;
  }
  takeFromBackpack(i) {
    const it = this.backpack.pop(); if (!it) return false;
    it.stored = false; it.mesh.visible = true; it.held = { hand: i }; this.hands[i].held = it;
    this.game.sfx('stash', this.loco.headWorld, 0.5);
    return true;
  }
  forceDrop(it) {
    for (const h of this.hands) if (h.held === it) h.held = null;
    this.backpack = this.backpack.filter(b => b !== it);
    it.held = null; it.stored = false; it.mesh.visible = true;
  }
  forget(it) { this.forceDrop(it); }
  dropAll(scatter = true) {
    const all = [...this.hands.map(h => h.held).filter(Boolean), ...this.backpack];
    for (const h of this.hands) { h.held = null; h.pick = false; }
    this.backpack = [];
    for (const it of all) { it.held = null; it.stored = false; it.mesh.visible = true; it.pos.copy(this.loco.headWorld); this.game.items.release(it, scatter ? new THREE.Vector3((Math.random() - 0.5) * 3, 2, (Math.random() - 0.5) * 3) : new THREE.Vector3()); }
    return all.length;
  }
  trySwipe(card, p, range = 0.35) {
    const w = this.game.world; if (!w) return;
    for (const d of w.doors) for (const r of d.readers) {
      if (r.pos.distanceTo(p) < range && (!d._swipeT || performance.now() - d._swipeT > 1500)) {
        d._swipeT = performance.now();
        if (d.tryCard(ITEMS[card.kind].keycard)) this.game.toast(`ACCESS GRANTED - LEVEL ${d.level}`, '#5fd36b');
        else this.game.toast(`ACCESS DENIED - NEEDS LEVEL ${d.level}`, '#d8333a');
      }
    }
  }

  // ------------------------------------------------------------ pickaxe + mining
  updatePickaxe(dt) {
    const pk = this.pickaxe;
    const hi = this.hands.findIndex(h => h.pick);
    const show = !this.dead && !this.spectating && (this.game.mode?.allowItems?.() ?? true) && this.form === 'ape';
    pk.visible = show;
    if (!show) { for (const h of this.hands) h.pick = false; return; }
    if (hi < 0) {
      const hp = this.holsterPos(); pk.position.copy(hp);
      const yaw = new THREE.Euler().setFromQuaternion(this.headQuat, 'YXZ').y;
      pk.quaternion.setFromEuler(new THREE.Euler(Math.PI, yaw, 0.3, 'YXZ'));
      return;
    }
    const h = this.hands[hi];
    pk.position.copy(h.group.position);
    // pickaxe handle points along the controller's forward; head up/forward
    pk.quaternion.copy(h.group.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, Math.PI / 2)));
    pk.updateMatrixWorld(true);
    const tip = pk.userData.tip.clone().applyMatrix4(pk.matrixWorld);
    const tipVel = this.lastTip ? tip.clone().sub(this.lastTip).divideScalar(Math.max(dt, 1e-3)) : new THREE.Vector3();
    this.lastTip = tip;
    h.cool = Math.max(0, h.cool - dt);
    if ((this.game.input.xr || this.game.input.sim) && tipVel.length() > 2.0 && h.cool <= 0) {
      for (const d of this.game.world?.deposits || []) {
        if (d.broken) continue;
        if (tip.distanceTo(d.pos) < d.radius + 0.1) {
          d.hit(this.pickDamage, tip, tipVel.clone().normalize().negate()); h.cool = 0.28;
          this.game.input.hands[hi].pulse(0.9, 60); this.game.noise(tip, 0.55);
          break;
        }
      }
    }
  }
  desktopMine() {
    const { origin, dir } = this.game.input.aimRay();
    const hit = this.game.physics.raycast(origin, dir, 2.4, 0, c => c.tag === 'deposit' || c.tag === 'solid' || c.tag === 'door');
    if (hit && hit.collider.tag === 'deposit') {
      setTimeout(() => { hit.collider.data.hit(this.pickDamage, hit.point, hit.normal); this.game.noise(hit.point, 0.55); }, 120);
    } else if (hit) setTimeout(() => this.game.sfx('impact_metal', hit.point, 0.4, 1.4), 120);
  }

  onHandHit(i, col, speed, p) {
    if (speed > 0.9) {
      const vol = Math.min(1, speed * 0.15);
      const s = col.surface === 'metal' ? 'impact_metal' : col.surface === 'wood' ? 'impact_wood' : 'impact_concrete';
      this.game.sfx(s, p, vol * (col.surface === 'metal' ? 0.5 : 0.9), 0.9 + Math.random() * 0.3);
      this.game.input.hands[i].pulse(Math.min(1, speed * 0.12), 25);
      if (speed > 2.5) this.game.particles.emit(p, { count: 4, color: 0x7a7060, speed: 1, life: 0.5, size: 0.03, gravity: -4 });
      this.game.noise(p, Math.min(1, speed * 0.09));
    }
    this.game.mode?.onHandContact?.(i, col, speed, p);
  }

  die(reason) {
    if (this.dead) return;
    this.dead = true; this.respawnT = 3.2;
    for (const h of this.hands) { h.pick = false; }
    this.game.mode?.onDeath?.(reason);
  }

  sendState() {
    const head = this.loco.headWorld, q = this.headQuat;
    const r = (v) => Math.round(v * 1000) / 1000;
    const hk = this.hands.map(h => h.held ? h.held.kind : h.pick ? 'pick:' + this.pickTier : null);
    this.game.net.send({
      t: 'st', h: [r(head.x), r(head.y), r(head.z), r(q.x), r(q.y), r(q.z), r(q.w)],
      l: this.loco.handWorld[0].toArray().map(r), r: this.loco.handWorld[1].toArray().map(r),
      p: this.rig.position.toArray().map(r), v: r(this.game.voice.level), s: r(this.loco.speed),
      hk, lamp: this.lampOn ? 1 : 0, bag: this.backpack.length,
    });
  }
}
