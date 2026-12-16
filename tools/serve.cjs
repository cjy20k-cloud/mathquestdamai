/* Local static server for testing Gym Quest (no dependencies). Run from the repo root or gym-quest/:
   node gym-quest/tools/serve.cjs [port] [folder]   ->  http://localhost:8140/world3d.html */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[3] ? path.resolve(process.argv[3]) : path.join(__dirname, '..'), port = Number(process.argv[2]) || 8140;   // optional 3rd argument: another folder to serve
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.webp': 'image/webp'};
http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, path.normalize(p));
  if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, {'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store'}); res.end(data);
  });
}).listen(port, () => console.log('Gym Quest on http://localhost:' + port + '/world3d.html'));
