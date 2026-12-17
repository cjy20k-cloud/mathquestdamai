// Which wearables / home items have a Tripo model id but no GLB yet: node tools/toexp.cjs [wear|home]
const fs = require('fs'), path = require('path'), kind = process.argv[2] || 'wear';
const t = require('./' + kind + '-tasks.json'), m = {};
fs.readFileSync(path.join(__dirname, 'task-models.txt'), 'utf8').split(/\n/).forEach(l => { const [a, b] = l.trim().split(/\s+/); if (b) m[a] = b; });
const out = Object.entries(t).filter(([k, v]) => m[v] && !fs.existsSync(path.join(__dirname, '../assets/models/' + k + '.glb'))).map(([k, v]) => k + ' ' + m[v]);
const miss = Object.entries(t).filter(([k, v]) => !m[v]).map(e => e[0]);
console.log(out.join('\n')); console.log('# to export ' + out.length + ' · no model id yet ' + miss.length + (miss.length ? ': ' + miss.join(' ') : ''));
