// WebSocket client: connection, auto-reconnect (session token resumes your seat
// in the room), clock sync and a tiny event bus.
import { PROTOCOL_VERSION } from '../../../shared/config.js';
import { LocalSocket } from '../offline/shims/ws.js';

export class Net {
  constructor() {
    this.ws = null; this.id = null; this.connected = false; this.handlers = new Map();
    this.offset = 0; this.rtt = 0; this.room = null; this.queue = [];
    this.token = sessionStorage.getItem('sublevel.token') || null;
    this.secret = localStorage.getItem('sublevel.secret') || null;
    this.profile = {};
    this.retry = 0; this.ice = [{ urls: 'stun:stun.l.google.com:19302' }];
  }
  get inRoom() { return !!this.room; }
  on(t, fn) { if (!this.handlers.has(t)) this.handlers.set(t, []); this.handlers.get(t).push(fn); }
  emit(t, m) { for (const fn of this.handlers.get(t) || []) fn(m); for (const fn of this.handlers.get('*') || []) fn(m); }
  now() { return Date.now() + this.offset; }

  connect(url, profile) {
    this.url = url; this.profile = profile || this.profile;
    const ws = url === 'local' ? new LocalSocket() : new WebSocket(url); this.ws = ws;
    ws.onopen = () => {
      this.retry = 0;
      ws.send(JSON.stringify({ t: 'hello', v: PROTOCOL_VERSION, token: this.token, secret: this.secret, ...this.profile }));
    };
    ws.onmessage = (e) => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === 'welcome') {
        this.id = m.id; this.token = m.token; this.connected = true;
        if (m.ice) this.ice = m.ice;
        sessionStorage.setItem('sublevel.token', m.token);
        if (m.secret) { this.secret = m.secret; localStorage.setItem('sublevel.secret', m.secret); }
        this.offset = m.serverTime - Date.now();
        for (const q of this.queue) ws.send(JSON.stringify(q)); this.queue = [];
        if (!m.resumed) this.room = null;
        this.pingTimer = setInterval(() => this.send({ t: 'ping', c: Date.now() }), 2000);
      } else if (m.t === 'pong') {
        const rtt = Date.now() - m.c; this.rtt = this.rtt ? this.rtt * 0.8 + rtt * 0.2 : rtt;
        this.offset = this.offset * 0.8 + (m.s + rtt / 2 - Date.now()) * 0.2;
      } else if (m.t === 'room') { this.room = m; }
      else if (m.t === 'roomLeft') { this.room = null; }
      this.emit(m.t, m);
    };
    ws.onclose = () => {
      clearInterval(this.pingTimer);
      const was = this.connected; this.connected = false;
      if (was) this.emit('disconnected', {});
      const delay = Math.min(5000, 600 * Math.pow(1.6, this.retry++));
      setTimeout(() => this.connect(this.url), delay);
    };
    ws.onerror = () => { };
  }
  send(m) {
    if (this.ws && this.ws.readyState === 1 && this.connected) this.ws.send(JSON.stringify(m));
    else if (m.t !== 'st' && m.t !== 'entMove' && m.t !== 'ai' && this.queue.length < 50) this.queue.push(m);
  }
}
