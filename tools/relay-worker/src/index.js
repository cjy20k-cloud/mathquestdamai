/* Gym Quest 3D world relay as a Cloudflare Worker: the same job as tools/world-relay.cjs.
   Players connect to  wss://<worker host>/?room=CLASSCODE  and each JSON text message is passed on to the
   other players in that room. Nothing is stored or logged. One Durable Object per room, using WebSocket
   hibernation so an idle room costs nothing.
   Limits: 30 players per room, 4 KB per message, 40 messages per second per player. */
import {DurableObject} from 'cloudflare:workers';

const MAX_ROOM = 30, MAX_MSG = 4096, RATE = 40;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if ((req.headers.get('Upgrade') || '').toLowerCase() !== 'websocket')
      return new Response('Gym Quest world relay is running.\n', {headers: {'content-type': 'text/plain'}});
    const room = (url.searchParams.get('room') || 'public').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 32) || 'public';
    return env.ROOMS.get(env.ROOMS.idFromName(room)).fetch(req);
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
