// In-page WebSocket server. LocalSocket (below) is what the client uses instead
// of a real WebSocket; both ends deliver messages asynchronously like a network.
let server = null;
class End {
  constructor() { this.readyState = 1; this.l = { message: [], close: [], error: [] }; this.peer = null; }
  on(ev, fn) { (this.l[ev] ||= []).push(fn); }
  send(data) { const p = this.peer; if (this.readyState !== 1) return; setTimeout(() => p.deliver(String(data)), 0); }
  deliver(d) { if (this.readyState === 1) for (const fn of this.l.message) fn(d); }
  close() { if (this.readyState !== 1) return; this.readyState = 3; for (const fn of this.l.close) fn(); this.peer.close(); }
}
export class WebSocketServer {
  constructor() { this.l = []; server = this; }
  on(ev, fn) { if (ev === 'connection') this.l.push(fn); }
}
export class LocalSocket {
  constructor() {
    this.readyState = 0; this.onopen = this.onmessage = this.onclose = this.onerror = null;
    const srv = new End(), me = this;
    const cli = { readyState: 1, deliver: (d) => me.onmessage?.({ data: d }), close: () => { if (me.readyState === 3) return; me.readyState = 3; me.onclose?.({}); } };
    srv.peer = cli; this._srv = srv;
    setTimeout(() => { if (!server) { this.readyState = 3; this.onclose?.({}); return; } for (const fn of server.l) fn(srv, { socket: { remoteAddress: 'local' } }); this.readyState = 1; this.onopen?.({}); }, 0);
  }
  send(d) { if (this.readyState === 1) setTimeout(() => this._srv.deliver(String(d)), 0); }
  close() { this._srv.close(); }
}
export default { WebSocketServer };
