/* Copies the main app's maths tools (manipulatives) into gym-quest/manips/ so the 3D World can open them.
   Run from gym-quest/ after a tool changes in the main app:  node tools/sync-manips.cjs
   Each copied page gets <script src="gq-embed.js"> (kept in manips/, not overwritten), which hides the links back to the
   main app's menu and lets Esc close the tool. The list of tools and where they appear is js/w3d/tools.js. */
'use strict';
const fs = require('fs'), path = require('path');
const gq = path.join(__dirname, '..'), main = path.join(gq, '..'), out = path.join(gq, 'manips');
global.window = {}; const src = fs.readFileSync(path.join(gq, 'js/w3d/tools.js'), 'utf8');
const ids = [...src.matchAll(/\{id: '([a-z0-9-]+)'/g)].map(m => m[1]);
const SHARED = ['mtool.css', 'mtool.js', 'mp-track.js', 'challenge.js', 'icon-192.png', 'ui-system.css', 'ui-system.js', 'farm-theme.css', 'explorer-upgrade.css', 'pip-chicken.svg', 'damai-logo.png'];
fs.mkdirSync(out, {recursive: true});
let n = 0;
for (const f of SHARED) { fs.copyFileSync(path.join(main, f), path.join(out, f)); n++; }
for (const id of ids) {
  let html = fs.readFileSync(path.join(main, id + '.html'), 'utf8');
  if (!html.includes('gq-embed.js')) html = html.replace(/<\/body>/i, '<script src="gq-embed.js"></script>\n</body>');
  fs.writeFileSync(path.join(out, id + '.html'), '<!-- Copied from the main Math Reinforcement app by tools/sync-manips.cjs. Edit the original, then run the script again. -->\n' + html);
  n++;
}
console.log('Copied ' + n + ' files (' + ids.length + ' tools) into gym-quest/manips');
