/* Shrink the textures inside GLB models (for the 3D world on school networks and Chromebooks).
   Every embedded image is re-encoded as a JPEG no larger than MAX pixels with ffmpeg; the geometry is copied as is.
   Usage: node tools/shrink-glb.cjs <max px> <in.glb> <out.glb>
   ffmpeg: set FFMPEG to its path (on this machine the one bundled with Python's imageio_ffmpeg). */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), {execFileSync} = require('child_process');
const [maxArg, inF, outF] = process.argv.slice(2);
const MAX = Number(maxArg) || 1024, FF = process.env.FFMPEG || 'ffmpeg';
const b = fs.readFileSync(inF);
if (b.readUInt32LE(0) !== 0x46546c67) throw new Error('not a GLB: ' + inF);
const jLen = b.readUInt32LE(12), json = JSON.parse(b.subarray(20, 20 + jLen).toString());
const binStart = 20 + jLen + 8, bin = b.subarray(binStart, binStart + b.readUInt32LE(20 + jLen));
const imgViews = new Set((json.images || []).filter(i => i.bufferView != null).map(i => i.bufferView));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'glb-'));
const parts = []; let off = 0;
json.bufferViews.forEach((v, i) => {
  let data = bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
  if (imgViews.has(i)) {
    const src = path.join(tmp, 'in' + i), dst = path.join(tmp, 'out' + i + '.jpg');
    fs.writeFileSync(src, data);
    execFileSync(FF, ['-loglevel', 'error', '-y', '-i', src, '-vf', `scale='min(${MAX},iw)':'min(${MAX},ih)':force_original_aspect_ratio=decrease`, '-q:v', '4', dst]);
    data = fs.readFileSync(dst);
    json.images.filter(im => im.bufferView === i).forEach(im => { im.mimeType = 'image/jpeg'; });
  }
  const pad = (4 - (data.length % 4)) % 4;
  v.byteOffset = off; v.byteLength = data.length; parts.push(data, Buffer.alloc(pad)); off += data.length + pad;
});
json.buffers = [{byteLength: off}];
const newBin = Buffer.concat(parts);
let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 0x20)]);
const head = Buffer.alloc(12); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + newBin.length, 8);
const ch = (len, type) => { const h = Buffer.alloc(8); h.writeUInt32LE(len, 0); h.writeUInt32LE(type, 4); return h; };
fs.writeFileSync(outF, Buffer.concat([head, ch(js.length, 0x4E4F534A), js, ch(newBin.length, 0x004E4942), newBin]));
fs.rmSync(tmp, {recursive: true, force: true});
console.log(path.basename(outF), (b.length / 1024).toFixed(0) + 'KB ->', (fs.statSync(outF).size / 1024).toFixed(0) + 'KB');
