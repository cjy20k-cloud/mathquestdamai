/* Dev helper: replace or delete whole generator lines in a file.
   node gym-quest/tools/apply-line-fixes.cjs <target.cjs> <fixes.txt>
   fixes.txt has one rule per line:  NEEDLE ::: NEW LINE   (NEW LINE may be DELETE).
   The needle must match exactly one line of the target. A trailing comma is kept or added to match the old line. */
'use strict';
const fs = require('fs');
const [target, fixes] = process.argv.slice(2);
let lines = fs.readFileSync(target, 'utf8').split('\n');
for (const rule of fs.readFileSync(fixes, 'utf8').split('\n').filter(Boolean)){
  const cut = rule.indexOf(' ::: '); if (cut < 0) throw new Error('bad rule: ' + rule.slice(0, 60));
  const needle = rule.slice(0, cut), repl = rule.slice(cut + 5);
  const idx = lines.map((l, i) => l !== null && l.includes(needle) ? i : -1).filter(i => i >= 0);
  if (idx.length !== 1) throw new Error('needle matched ' + idx.length + ' lines: ' + needle);
  const i = idx[0], hadComma = /\},?\s*$/.test(lines[i]) && /,\s*$/.test(lines[i]);
  if (repl.trim() === 'KEEP') continue;
  lines[i] = repl.trim() === 'DELETE' ? null : repl.replace(/,\s*$/, '') + (hadComma ? ',' : '');
}
fs.writeFileSync(target, lines.filter(l => l !== null).join('\n'));
console.log('applied');
