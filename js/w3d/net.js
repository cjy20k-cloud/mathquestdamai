/* Gym Quest 3D: multiplayer link.
   Two transports with one interface (send / on):
   - 'ws'    : a WebSocket relay (tools/world-relay.cjs, or any server that echoes JSON to everyone else in the room).
               Used when GQ_CONFIG.WORLD_SERVER is set (for example 'wss://gq-world.example.com').
   - 'local' : BroadcastChannel, so several tabs on one device share a world. For testing without a server.
   Every message is {t: type, from: myId, to?: id, ...}. Messages with a 'to' that is not me are ignored. */

export class Net {
  constructor(room, server) {
    this.id = Math.random().toString(36).slice(2, 10);
    this.room = String(room || 'public').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 32) || 'public';
    this.handlers = {}; this.mode = server ? 'ws' : 'local'; this.ok = false; this.server = server;
    this.tries = 0;
    if (server) this.connect(); else this.openLocal();
  }
  openLocal() {
    try {
      this.bc = new BroadcastChannel('gq3d:' + this.room);
      this.bc.onmessage = e => this.recv(e.data);
      this.ok = true;
    } catch (e) { this.ok = false; }
  }
  connect() {
    let ws;
    try { ws = new WebSocket(this.server.replace(/\/$/, '') + '/?room=' + encodeURIComponent(this.room)); } catch (e) { return this.retry(); }
    this.ws = ws;
    ws.onopen = () => { this.ok = true; this.tries = 0; this.emit('status', {ok: true}); };
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (_) { return; } this.recv(m); };
    ws.onclose = () => { this.ok = false; this.emit('status', {ok: false}); this.retry(); };
    ws.onerror = () => {};
  }
  retry() { const wait = Math.min(15000, 1000 * 2 ** this.tries++); setTimeout(() => this.connect(), wait); }
  recv(m) {
    if (!m || typeof m !== 'object' || typeof m.t !== 'string' || m.from === this.id) return;
    if (m.to && m.to !== this.id) return;
    this.emit(m.t, m);
  }
  emit(t, m) { (this.handlers[t] || []).forEach(fn => { try { fn(m); } catch (e) { console.error(e); } }); }
  on(t, fn) { (this.handlers[t] = this.handlers[t] || []).push(fn); }
  send(m) {
    m.from = this.id;
    const s = JSON.stringify(m);
    if (s.length > 4000) return;
    if (this.mode === 'ws') { if (this.ws && this.ws.readyState === 1) this.ws.send(s); }
    else if (this.bc && !this.closed) this.bc.postMessage(m);
  }
  close() { try { this.send({t: 'bye'}); } catch (e) {} this.closed = true; if (this.bc) this.bc.close(); if (this.ws) { this.ws.onclose = null; this.ws.close(); } }
}

/* clean what other players send before it reaches the screen */
export function cleanName(s) { return String(s || 'Player').replace(/[\u0000-\u001f<>]/g, '').slice(0, 24) || 'Player'; }
export function num(v, lo, hi, d = 0) { v = Number(v); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; }
