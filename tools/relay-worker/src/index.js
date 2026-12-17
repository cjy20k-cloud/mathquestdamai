/* Gym Quest 3D world relay as a Cloudflare Worker: the same job as tools/world-relay.cjs.
   Players connect to  wss://<worker host>/?room=CLASSCODE  and each JSON text message is passed on to the
   other players in that room. Nothing is stored or logged. One Durable Object per room, using WebSocket
   hibernation so an idle room costs nothing.
   Limits: 30 players per room, 4 KB per message, 40 messages per second per player.

   Home islands (cloud save), plain HTTPS on the same host, one Isles Durable Object per class room:
     GET  /isles?room=R           -> {isles: [{id, name, n, at}]}   every saved island in the class (no layouts)
     GET  /isle?room=R&id=ID      -> {id, name, l, at}               one island's layout, for an offline visit
     POST /isle  {room, id, key, name, l}                            save my island
   The device makes a random id and secret key; the first save stores a SHA-256 of the key and later saves must
   match it, so nobody else can overwrite an island. Public rooms (public-*) are not stored: only class rooms. */
import {DurableObject} from 'cloudflare:workers';

const MAX_ROOM = 30, MAX_MSG = 4096, RATE = 40;
const MAX_ISLES = 60, MAX_ITEMS = 80, MAX_BODY = 8192, STALE_DAYS = 180;
const CORS = {'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type'};
const json = (o, status = 200) => new Response(JSON.stringify(o), {status, headers: {'content-type': 'application/json', ...CORS}});
const cleanRoom = r => String(r || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 32);

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if ((req.headers.get('Upgrade') || '').toLowerCase() === 'websocket') {
      const room = cleanRoom(url.searchParams.get('room')) || 'public';
      return env.ROOMS.get(env.ROOMS.idFromName(room)).fetch(req);
    }
    if (req.method === 'OPTIONS') return new Response(null, {status: 204, headers: CORS});
    if (url.pathname === '/isles' || url.pathname === '/isle') {
      let room = cleanRoom(url.searchParams.get('room')), body = null;
      if (req.method === 'POST') {
        const text = await req.text();
        if (text.length > MAX_BODY) return json({error: 'too big'}, 413);
        try { body = JSON.parse(text); } catch (e) { return json({error: 'bad json'}, 400); }
        room = cleanRoom(body && body.room);
      }
      if (!room || room.startsWith('public')) return json({error: 'class rooms only'}, 400);
      return env.ISLES.get(env.ISLES.idFromName(room)).fetch(new Request(url.origin + url.pathname + url.search, {method: req.method, body: body ? JSON.stringify(body) : undefined}));
    }
    return new Response('Gym Quest world relay is running.\n', {headers: {'content-type': 'text/plain', ...CORS}});
  }
};

export class Room extends DurableObject {
  async fetch(req) {
    if (this.ctx.getWebSockets().length >= MAX_ROOM) return new Response('Room full', {status: 503});
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({tick: Date.now(), count: 0});
    return new Response(null, {status: 101, webSocket: client});
  }
  webSocketMessage(ws, msg) {
    if (typeof msg !== 'string' || msg.length > MAX_MSG) return;
    const a = ws.deserializeAttachment() || {tick: 0, count: 0}, now = Date.now();
    if (now - a.tick > 1000) { a.tick = now; a.count = 0; }
    a.count++; ws.serializeAttachment(a);
    if (a.count > RATE) return;
    for (const p of this.ctx.getWebSockets()) if (p !== ws) { try { p.send(msg); } catch (e) {} }
  }
  webSocketClose(ws, code) { try { ws.close(code === 1005 ? 1000 : code, 'bye'); } catch (e) {} }
  webSocketError(ws) { try { ws.close(1011, 'error'); } catch (e) {} }
}

async function sha256(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}
/* only small, plain layouts: [[id, gx, gz, rot, colour, free], ...] (the game checks them again with cleanLayout) */
function cleanItems(l) {
  if (!Array.isArray(l)) return null;
  const out = [];
  for (const it of l.slice(0, MAX_ITEMS)) {
    if (!Array.isArray(it) || typeof it[0] !== 'string' || !/^[a-z0-9-]{1,16}$/.test(it[0])) continue;
    const n = it.slice(1, 6).map(v => Math.max(-99, Math.min(99, Math.round(+v) || 0)));
    out.push([it[0], ...n]);
  }
  return out;
}

/* one per class room; each island is one storage entry "i:<id>" = {name, l, at, kh} */
export class Isles extends DurableObject {
  async fetch(req) {
    const url = new URL(req.url), S = this.ctx.storage;
    if (req.method === 'GET' && url.pathname === '/isles') {
      const all = await S.list({prefix: 'i:'}), out = [], cutoff = Date.now() - STALE_DAYS * 864e5;
      for (const [k, v] of all) {
        if (v.at < cutoff) { await S.delete(k); continue; }   // islands not saved for half a year are tidied away
        out.push({id: k.slice(2), name: v.name, n: v.l.length, at: v.at});
      }
      out.sort((a, b) => a.name.localeCompare(b.name));
      return json({isles: out});
    }
    if (req.method === 'GET' && url.pathname === '/isle') {
      const id = String(url.searchParams.get('id') || '');
      const v = /^[a-z0-9]{8,24}$/.test(id) ? await S.get('i:' + id) : null;
      return v ? json({id, name: v.name, l: v.l, at: v.at}) : json({error: 'not found'}, 404);
    }
    if (req.method === 'POST' && url.pathname === '/isle') {
      const b = await req.json().catch(() => null) || {};
      const id = String(b.id || ''), key = String(b.key || ''), name = String(b.name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 24);
      const l = cleanItems(b.l);
      if (!/^[a-z0-9]{8,24}$/.test(id) || key.length < 16 || key.length > 64 || !name || !l) return json({error: 'bad island'}, 400);
      const k = 'i:' + id, cur = await S.get(k), kh = await sha256(key);
      if (cur && cur.kh !== kh) return json({error: 'not yours'}, 403);
      if (!cur && (await S.list({prefix: 'i:'})).size >= MAX_ISLES) return json({error: 'class full'}, 409);
      await S.put(k, {name, l, at: Date.now(), kh});
      return json({ok: true});
    }
    return json({error: 'not found'}, 404);
  }
}
