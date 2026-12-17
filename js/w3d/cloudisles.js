/* Gym Quest 3D: home islands saved on the world server (tools/relay-worker, /isles and /isle), so classmates can
   visit an island while its owner is offline. Only class rooms are stored (not public-*), and only for students
   with a profile (not guests). The device keeps a random id and secret key (gq.home.cloud.v1); the server keeps a
   hash of the key, so only this device can overwrite the island. Everything here fails quietly: the island is
   still saved on the device first. */
const ID_KEY = 'gq.home.cloud.v1';
const rnd = n => { const a = new Uint8Array(n); crypto.getRandomValues(a); return [...a].map(b => (b % 36).toString(36)).join(''); };
function ident() {
  let v = null; try { v = JSON.parse(localStorage.getItem(ID_KEY)); } catch (e) {}
  if (!v || !/^[a-z0-9]{8,24}$/.test(v.id || '') || !v.key) { v = {id: rnd(16), key: rnd(32)}; try { localStorage.setItem(ID_KEY, JSON.stringify(v)); } catch (e) {} }
  return v;
}
const timeout = (p, ms = 8000) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);

/* null when cloud islands cannot be used (no server, a public room) */
export function cloudIsles(server, room) {
  if (!server || !/^wss?:\/\//.test(server) || !room || room.startsWith('public')) return null;
  const base = server.replace(/^ws/, 'http').replace(/\/$/, ''), me = ident();
  let timer = 0, pending = null, status = 'idle';   // idle | saving | saved | off (an older server) | error
  const getJSON = url => timeout(fetch(url)).then(r => r.headers.get('content-type')?.includes('json') ? r.json() : Promise.reject(new Error('old server')));
  async function push() {
    const body = pending; pending = null; if (!body) return;
    status = 'saving';
    try {
      const r = await timeout(fetch(base + '/isle', {method: 'POST', headers: {'content-type': 'text/plain'}, body: JSON.stringify(body)}));
      const isJson = r.headers.get('content-type')?.includes('json');   // an older relay answers plain text
      status = !isJson ? 'off' : r.ok ? 'saved' : 'error';
    } catch (e) { status = 'error'; }
  }
  return {
    myId: me.id,
    status: () => status,
    /* save my island a moment after the last change */
    save(name, items) { pending = {room, id: me.id, key: me.key, name: String(name || '').slice(0, 24), l: items}; clearTimeout(timer); timer = setTimeout(push, 1500); },
    /* classmates' saved islands: [{id, name, n, at}] (mine left out) */
    list: () => getJSON(base + '/isles?room=' + encodeURIComponent(room)).then(d => (d.isles || []).filter(i => i.id !== me.id)),
    get: id => getJSON(base + '/isle?room=' + encodeURIComponent(room) + '&id=' + encodeURIComponent(id))
  };
}
