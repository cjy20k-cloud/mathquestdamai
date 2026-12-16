/* Gym Quest 3D world relay: a tiny WebSocket server with no dependencies.
   Players connect to  ws(s)://host:port/?room=CLASSCODE  and every JSON text message is passed on to the
   other players in the same room. It keeps no data: nothing is stored, logged or sent anywhere else.

   Run locally:   node tools/world-relay.cjs            (port 8787, or PORT=xxxx)
   Then open:     world3d.html?server=ws://localhost:8787
   To host it for a class, run this file on any Node host (Render, Fly.io, Railway, a school server) and
   put its wss:// address in GQ_CONFIG.WORLD_SERVER (js/config.js).

   Limits: 30 players per room, 4 KB per message, 40 messages per second per player. */
'use strict';
const http = require('http'), crypto = require('crypto');
const PORT = Number(process.env.PORT) || 8787, MAX_ROOM = 30, MAX_MSG = 4096, RATE = 40;
const rooms = new Map();

const server = http.createServer((req, res) => { res.writeHead(200, {'content-type': 'text/plain'}); res.end('Gym Quest world relay is running.\n'); });

server.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (!key || (req.headers.upgrade || '').toLowerCase() !== 'websocket') return socket.destroy();
  const room = (new URL(req.url, 'http://x').searchParams.get('room') || 'public').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 32) || 'public';
  const set = rooms.get(room) || new Set();
  if (set.size >= MAX_ROOM) { socket.end('HTTP/1.1 503 Room full\r\n\r\n'); return; }
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
  socket.setNoDelay(true);
  const peer = {socket, buf: Buffer.alloc(0), count: 0, tick: Date.now()};
  set.add(peer); rooms.set(room, set);
  const drop = () => { set.delete(peer); if (!set.size) rooms.delete(room); socket.destroy(); };
  socket.on('data', chunk => {
    peer.buf = Buffer.concat([peer.buf, chunk]);
    if (peer.buf.length > MAX_MSG * 4) return drop();
    for (;;) {
      const f = readFrame(peer.buf); if (!f) break;
      peer.buf = peer.buf.subarray(f.used);
      if (f.op === 8) return drop();                                  // close
      if (f.op === 9) { socket.write(frame(f.data, 10)); continue; }  // ping -> pong
      if (f.op !== 1 || f.data.length > MAX_MSG) continue;           // text frames only
      const now = Date.now(); if (now - peer.tick > 1000) { peer.tick = now; peer.count = 0; }
      if (++peer.count > RATE) continue;
      const out = frame(f.data, 1);
      for (const p of set) if (p !== peer) p.socket.write(out);
    }
  });
  socket.on('close', drop); socket.on('error', drop);
});

function readFrame(b) {
  if (b.length < 2) return null;
  const op = b[0] & 15, masked = b[1] & 128; let len = b[1] & 127, o = 2;
  if (len === 126) { if (b.length < 4) return null; len = b.readUInt16BE(2); o = 4; }
  else if (len === 127) { if (b.length < 10) return null; len = Number(b.readBigUInt64BE(2)); o = 10; }
  const mask = masked ? b.subarray(o, o + 4) : null; if (masked) o += 4;
  if (b.length < o + len) return null;
  const data = Buffer.from(b.subarray(o, o + len));
  if (mask) for (let i = 0; i < data.length; i++) data[i] ^= mask[i & 3];
  return {op, data, used: o + len};
}
function frame(data, op) {
  const len = data.length, head = len < 126 ? Buffer.from([128 | op, len]) : Buffer.from([128 | op, 126, len >> 8, len & 255]);
  return Buffer.concat([head, data]);
}

server.listen(PORT, () => console.log('Gym Quest world relay on port ' + PORT));
