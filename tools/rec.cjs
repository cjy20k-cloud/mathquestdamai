// node tools/rec.cjs home|wear id=task ... ; then prints the next n items not yet submitted
const fs = require('fs'), [kind, ...pairs] = process.argv.slice(2);
const f = 'tools/' + kind + '-tasks.json', m = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
let n = 10; for (const p of pairs) { if (p.startsWith('n=')) { n = +p.slice(2); continue; } const [k, v] = p.split('='); m[k] = v; }
fs.writeFileSync(f, JSON.stringify(m, null, 1));
const items = JSON.parse(fs.readFileSync('tools/' + kind + '-items.json', 'utf8')), left = items.filter(o => !m[o.model]);
console.log(Object.keys(m).length + ' submitted, ' + left.length + ' left');
left.slice(0, n).forEach(o => console.log(o.model + ' | ' + (o.faces || 3000) + ' | ' + o.prompt + ' | ' + o.neg));
