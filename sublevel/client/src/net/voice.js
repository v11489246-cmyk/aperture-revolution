// Proximity voice chat: WebRTC peer-to-peer audio between everyone in a room
// (signaled through the game server), rendered through HRTF panners at each
// speaker's head. Local and remote loudness feed mouth animation and
// sound-sensitive monsters. Mic is OFF until the player opts in.
import * as THREE from 'three';
import { audio } from '../engine/audio.js';

export class Voice {
  constructor(game) {
    this.game = game;
    this.listen = JSON.parse(localStorage.getItem('sublevel.voiceListen') ?? 'true');
    this.micWanted = false; this.micStream = null; this.micTrack = null;
    this.selfMuted = false; this.pushToTalk = JSON.parse(localStorage.getItem('sublevel.ptt') ?? 'false'); this.pttHeld = false;
    this.muted = new Set(JSON.parse(localStorage.getItem('sublevel.muted') || '[]'));
    this.peers = new Map(); this.level = 0; this.status = 'off';
    this.localAnalyser = null; this.buf = new Uint8Array(512);
    game.net.on('rtc', (m) => this.onSignal(m.from, m.d));
    game.net.on('room', (m) => this.syncPeers(m));
    game.net.on('roomLeft', () => this.closeAll());
    game.net.on('left', (m) => this.closePeer(m.id));
  }
  saveMutes() { localStorage.setItem('sublevel.muted', JSON.stringify([...this.muted])); }
  toggleMute(id) { this.muted.has(id) ? this.muted.delete(id) : this.muted.add(id); this.saveMutes(); const p = this.peers.get(id); if (p?.gain) p.gain.gain.value = this.muted.has(id) ? 0 : 1; }
  setListen(v) { this.listen = v; localStorage.setItem('sublevel.voiceListen', JSON.stringify(v)); if (!v) this.closeAll(); else if (this.game.net.room) this.syncPeers(this.game.net.room); }
  setPTT(v) { this.pushToTalk = v; localStorage.setItem('sublevel.ptt', JSON.stringify(v)); }

  async enableMic() {
    if (this.micStream) return true;
    if (!navigator.mediaDevices?.getUserMedia) { this.status = 'unsupported'; return false; }
    try {
      this.status = 'requesting';
      this.micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      this.micTrack = this.micStream.getAudioTracks()[0];
      audio.init();
      const src = audio.ctx.createMediaStreamSource(this.micStream);
      this.localAnalyser = audio.ctx.createAnalyser(); this.localAnalyser.fftSize = 512; src.connect(this.localAnalyser);
      this.micWanted = true; this.status = 'on';
      for (const p of this.peers.values()) this.attachMic(p);
      return true;
    } catch (e) { this.status = 'denied'; console.warn('mic denied', e); return false; }
  }
  disableMic() {
    this.micWanted = false;
    for (const p of this.peers.values()) p.sender?.replaceTrack(null).catch(() => { });
    this.micStream?.getTracks().forEach(t => t.stop());
    this.micStream = null; this.micTrack = null; this.localAnalyser = null; this.level = 0; this.status = 'off';
  }
  attachMic(p) { if (p.sender && this.micTrack) p.sender.replaceTrack(this.micTrack).catch(() => { }); }

  syncPeers(room) {
    const myId = this.game.net.id;
    const ids = new Set(room.players.filter(p => p.id !== myId && p.connected).map(p => p.id));
    for (const id of [...this.peers.keys()]) if (!ids.has(id)) this.closePeer(id);
    if (!this.listen) return;
    for (const id of ids) if (!this.peers.has(id)) this.createPeer(id);
  }
  createPeer(id) {
    const myId = this.game.net.id;
    const pc = new RTCPeerConnection({ iceServers: this.game.net.ice });
    const p = { id, pc, polite: myId > id, makingOffer: false, ignoreOffer: false, sender: null, level: 0, analyser: null, panner: null, gain: null };
    this.peers.set(id, p);
    pc.onicecandidate = ({ candidate }) => { if (candidate) this.game.net.send({ t: 'rtc', to: id, d: { cand: candidate.toJSON() } }); };
    pc.onnegotiationneeded = async () => {
      try { p.makingOffer = true; await pc.setLocalDescription(); this.game.net.send({ t: 'rtc', to: id, d: { desc: pc.localDescription.toJSON() } }); }
      catch (e) { console.warn(e); } finally { p.makingOffer = false; }
    };
    pc.ontrack = (e) => {
      if (!p.sender) { p.sender = e.transceiver.sender; e.transceiver.direction = 'sendrecv'; this.attachMic(p); }
      this.attachRemote(p, e.streams[0] || new MediaStream([e.track]));
    };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') pc.restartIce?.(); };
    // the impolite side opens the single audio transceiver; the other side adopts it in ontrack
    if (!p.polite) { const tr = pc.addTransceiver('audio', { direction: 'sendrecv' }); p.sender = tr.sender; this.attachMic(p); }
    return p;
  }
  async onSignal(from, d) {
    if (!this.listen) return;
    let p = this.peers.get(from) || this.createPeer(from);
    const pc = p.pc;
    try {
      if (d.desc) {
        const collision = d.desc.type === 'offer' && (p.makingOffer || pc.signalingState !== 'stable');
        p.ignoreOffer = !p.polite && collision;
        if (p.ignoreOffer) return;
        await pc.setRemoteDescription(d.desc);
        if (d.desc.type === 'offer') { await pc.setLocalDescription(); this.game.net.send({ t: 'rtc', to: from, d: { desc: pc.localDescription.toJSON() } }); }
      } else if (d.cand) {
        try { await pc.addIceCandidate(d.cand); } catch (e) { if (!p.ignoreOffer) console.warn(e); }
      }
    } catch (e) { console.warn('rtc', e); }
  }
  attachRemote(p, stream) {
    audio.init();
    // Chrome needs the remote stream attached to a media element before WebAudio receives samples
    const el = new Audio(); el.srcObject = stream; el.muted = true; el.play().catch(() => { }); p.el = el;
    const ctx = audio.ctx;
    const src = ctx.createMediaStreamSource(stream);
    p.analyser = ctx.createAnalyser(); p.analyser.fftSize = 512;
    p.gain = ctx.createGain(); p.gain.gain.value = this.muted.has(p.id) ? 0 : 1;
    p.panner = audio.makePanner(new THREE.Vector3(), 1.2, 1.6, 40);
    src.connect(p.analyser); src.connect(p.gain); p.gain.connect(p.panner); p.panner.connect(audio.voiceBus);
    p.connectedAt = performance.now();
  }
  closePeer(id) { const p = this.peers.get(id); if (!p) return; try { p.pc.close(); } catch { } p.gain?.disconnect(); p.panner?.disconnect(); if (p.el) p.el.srcObject = null; this.peers.delete(id); }
  closeAll() { for (const id of [...this.peers.keys()]) this.closePeer(id); }

  rms(an) { an.getByteTimeDomainData(this.buf); let s = 0; for (let i = 0; i < this.buf.length; i++) { const v = (this.buf[i] - 128) / 128; s += v * v; } return Math.sqrt(s / this.buf.length); }

  update(dt, headOf) {
    // transmit gating: self-mute, push-to-talk, spectators can still talk
    const tx = this.micTrack && !this.selfMuted && (!this.pushToTalk || this.pttHeld);
    if (this.micTrack) this.micTrack.enabled = !!tx;
    const raw = tx && this.localAnalyser ? this.rms(this.localAnalyser) : 0;
    this.level = Math.max(raw * 4, this.level - dt * 1.5); if (this.level > 1) this.level = 1;
    for (const p of this.peers.values()) {
      if (!p.analyser) continue;
      p.level = Math.min(1, Math.max(this.rms(p.analyser) * 4, p.level - dt * 1.5));
      const h = headOf(p.id);
      if (h && p.panner) { const t = audio.ctx.currentTime; if (p.panner.positionX) { p.panner.positionX.setValueAtTime(h.x, t); p.panner.positionY.setValueAtTime(h.y, t); p.panner.positionZ.setValueAtTime(h.z, t); } else p.panner.setPosition(h.x, h.y, h.z); }
    }
  }
  remoteLevel(id) { return this.peers.get(id)?.level || 0; }
  stats() { return [...this.peers.values()].map(p => ({ id: p.id, state: p.pc.connectionState, hasAudio: !!p.analyser, level: p.level })); }
}
