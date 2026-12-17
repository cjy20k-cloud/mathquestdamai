/* Gym Quest 3D: the student's home island. Bricks earned from maths quizzes buy houses, gardens, maths sculptures
   and pets, placed on a 2-unit grid. A layout is small enough to send to classmates over the relay:
   {v: 1, items: [[id, gx, gz, rot 0-3, colour 0-5, free 0|1], ...]}  (at most MAX_ITEMS items; free = a starter gift, no refund).
   Everything is built from simple shapes plus the generated GLB props, so nothing extra has to load. */
import * as THREE from '../../vendor/three/three.module.min.js';
import {toon, part, textSprite, disposeSprite} from './kit.js';
import {A, propMesh, tintedPropMesh, fitWidth, fitHeight, loadProp, propRequested} from './assets.js';
import {EXTRA} from './home-extra.js';

export const HOME = {x: 620, z: 620, r: 30};   // far from the level islands; only one home island is shown at a time
export const HOME_PAD = {x: 8, z: HOME.r - 8};  // the warp pad, and where you arrive (local coordinates)
const ARRIVE_L = {x: 0, z: HOME.r - 9};
export const CELL = 2, GRID = 13, MAX_ITEMS = 80;
export const WALLS = ['#fff3d6', '#ffd6e0', '#d6ecff', '#e1ffd6', '#ffe7b3', '#e8dcff'];
export const ROOFS = ['#e5384a', '#3b6fe0', '#2f9a52', '#8a5a35', '#7b4bd6', '#ff8a1f'];

/* geometry cache, so a hundred fences share one geometry */
const GC = new Map();
const G = (k, make) => { if (!GC.has(k)) GC.set(k, make()); return GC.get(k); };
const box = (w, h, d) => G('b' + [w, h, d], () => new THREE.BoxGeometry(w, h, d));
const cyl = (rt, rb, h, s = 20) => G('c' + [rt, rb, h, s], () => new THREE.CylinderGeometry(rt, rb, h, s));
const cone = (r, h, s = 4) => G('k' + [r, h, s], () => new THREE.ConeGeometry(r, h, s));
const ball = (r, d = 1) => G('s' + [r, d], () => new THREE.IcosahedronGeometry(r, d));
const prism = (w, h, d) => G('p' + [w, h, d], () => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); const g = new THREE.ExtrudeGeometry(s, {depth: d, bevelEnabled: false}); g.translate(0, 0, -d / 2); return g; });
function add(g, geo, color, x = 0, y = 0, z = 0, ol = 0.05) { const m = part(geo, color, ol); m.position.set(x, y, z); m.receiveShadow = true; g.add(m); return m; }
function glow(g, geo, color, x, y, z) { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({color})); m.position.set(x, y, z); g.add(m); return m; }
function windows(g, w, y, z, n = 2) { for (let i = 0; i < n; i++) add(g, box(0.6, 0.6, 0.08), '#bfe6ff', (i - (n - 1) / 2) * (w / n), y, z, 0.08); }
function door(g, z, h = 1.5) { add(g, box(0.9, h, 0.1), '#8a5a35', 0, h / 2, z, 0.06); }
function glb(name, w, h) { const m = propMesh(name); if (!m) return null; m.scale.setScalar(w ? fitWidth(name, w) : fitHeight(name, h)); const g = new THREE.Group(); g.add(m); return g; }
/* a generated house model (colour 0 = as made, others tint it towards a roof colour); null if it did not load */
function house(name, c, w) { const m = tintedPropMesh(name, c ? ROOFS[c] : null, 0.6); if (!m) return null; m.scale.setScalar(fitWidth(name, w)); const g = new THREE.Group(); g.add(m); return g; }
/* a generated maths sculpture that fits inside w (widest side) and h (height); colour 0 = as made, others tint it */
function sculpt(name, c, w, h) {
  const m = tintedPropMesh(name, c ? ROOFS[c] : null, 0.7); if (!m) return null;
  m.scale.setScalar(Math.min(fitWidth(name, w), fitHeight(name, h))); const g = new THREE.Group(); g.add(m); return g;
}
/* a generated pet in a body group (so it can hop); YAW turns the model to face +z, the way pets walk */
const PET_YAW = {'pet-cat': 0, 'pet-dog': 0, 'pet-bunny': -Math.PI / 2, 'pet-chick': -Math.PI / 2, 'pet-fox': -Math.PI / 2,
  'pet-owl': -Math.PI / 2, 'pet-turtle': -Math.PI / 2, 'pet-penguin': -Math.PI / 2, 'pet-panda': -Math.PI / 2};   // Tripo models face +x
function petModel(name, col, h) {
  const m = tintedPropMesh(name, col, 0.5); if (!m) return null;
  m.scale.setScalar(fitHeight(name, h)); m.rotation.y = PET_YAW[name] || 0;
  const g = new THREE.Group(), body = new THREE.Group(); body.add(m); g.add(body); g.userData.body = body; return g;
}

/* the catalogue. size = footprint in cells (odd), pet = wanders instead of standing still */
export const CATALOG = [
  // houses (colour changes walls and roof)
  {id: 'hut', name: 'Hut', icon: '🛖', cat: 'Houses', cost: 30, size: 3, solid: 1.9, colour: true, build(c) { const m = house('house-hut', c, 3.8); if (m) return m; const g = new THREE.Group(); add(g, box(3.6, 2.4, 3.6), WALLS[c], 0, 1.2); add(g, cone(3, 1.8), ROOFS[c], 0, 3.3).rotation.y = Math.PI / 4; door(g, 1.81); windows(g, 3, 1.5, 1.81, 2); return g; }},
  {id: 'cottage', name: 'Cottage', icon: '🏡', cat: 'Houses', cost: 60, size: 3, solid: 2.4, colour: true, build(c) { const m = house('house-cottage', c, 5); if (m) return m; const g = new THREE.Group(); add(g, box(4.6, 2.8, 3.8), WALLS[c], 0, 1.4); add(g, prism(5.2, 2, 4.4), ROOFS[c], 0, 2.8); add(g, box(0.6, 1.4, 0.6), '#b8a99a', 1.4, 3.9, 0.6); door(g, 1.91); windows(g, 4.6, 1.6, 1.91, 2); return g; }},
  {id: 'tower', name: 'Tower', icon: '🗼', cat: 'Houses', cost: 80, size: 3, solid: 1.8, colour: true, build(c) { const m = house('house-tower', c, 3.6); if (m) return m; const g = new THREE.Group(); add(g, cyl(1.6, 1.7, 5.2), WALLS[c], 0, 2.6); add(g, cone(2.1, 2.4, 16), ROOFS[c], 0, 6.4); door(g, 1.66); add(g, box(0.55, 0.7, 0.08), '#bfe6ff', 0, 3.6, 1.62, 0.08); return g; }},
  {id: 'villa', name: 'Villa', icon: '🏘️', cat: 'Houses', cost: 120, size: 5, solid: 3.2, colour: true, build(c) { const m = house('home-villa', c, 7.5); if (m) return m; const g = new THREE.Group(); add(g, box(6.4, 2.8, 5), WALLS[c], 0, 1.4); add(g, box(4.6, 2.4, 3.8), WALLS[c], -0.6, 4); add(g, cone(3.7, 1.8), ROOFS[c], -0.6, 6.1).rotation.y = Math.PI / 4; add(g, box(6.8, 0.25, 5.4), ROOFS[c], 0, 2.9); door(g, 2.51); windows(g, 6.4, 1.6, 2.51, 3); windows(g, 4.6, 4.1, 1.91, 2); return g; }},
  {id: 'castle', name: 'Castle', icon: '🏰', cat: 'Houses', cost: 300, size: 5, solid: 3.6, colour: true, build(c) { const m = house('house-castle', c, 9); if (m) return m; const g = new THREE.Group(); add(g, box(5.4, 4.4, 5.4), '#d9dce8', 0, 2.2); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { add(g, cyl(1, 1.1, 6), '#cfd3e2', sx * 3, 3, sz * 3); add(g, cone(1.3, 2, 12), ROOFS[c], sx * 3, 7, sz * 3); }); for (let i = -2; i <= 2; i++) [[i, 2.7], [i, -2.7], [2.7, i], [-2.7, i]].forEach(([x, z]) => add(g, box(0.6, 0.6, 0.6), '#cfd3e2', x, 4.7, z, 0.04)); add(g, box(1.4, 2.4, 0.1), '#6b4428', 0, 1.2, 2.71); glow(g, box(0.9, 0.6, 0.02), ROOFS[c], 0, 3.4, 2.72); return g; }},
  {id: 'pavilion', name: 'Maths temple', icon: '⛩️', cat: 'Houses', cost: 90, size: 3, solid: 1.9, build() { const g = new THREE.Group(); const m = glb('pavilion', 5); if (m) g.add(m); else add(g, box(3, 3, 3), '#fff', 0, 1.5); return g; }},
  // garden
  {id: 'tree', name: 'Round tree', icon: '🌳', cat: 'Garden', cost: 10, size: 1, solid: 0.5, build() { const g = new THREE.Group(); const m = glb('tree-round', 0, 4.4); if (m) g.add(m); else { add(g, cyl(0.22, 0.3, 1.6, 8), '#8a5a35', 0, 0.8); add(g, ball(1.3, 0), '#4cc06a', 0, 2.3); } return g; }},
  {id: 'pine', name: 'Pine tree', icon: '🌲', cat: 'Garden', cost: 10, size: 1, solid: 0.5, build() { const g = new THREE.Group(); const m = glb('tree-pine', 0, 5); if (m) g.add(m); else { add(g, cyl(0.2, 0.26, 1.2, 8), '#8a5a35', 0, 0.6); add(g, cone(1.2, 3, 8), '#2f9a52', 0, 2.6); } return g; }},
  {id: 'bush', name: 'Bush', icon: '🌿', cat: 'Garden', cost: 4, size: 1, build() { const m = glb('home-bush', 1.7); if (m) return m; const g = new THREE.Group(); add(g, ball(0.75, 1), '#3fae5a', 0, 0.55); add(g, ball(0.5, 1), '#4cc06a', 0.45, 0.45, 0.2); return g; }},
  {id: 'flowers', name: 'Flower bed', icon: '🌷', cat: 'Garden', cost: 4, size: 1, colour: true, build(c) { const m = house('home-flowers', c, 1.9); if (m) return m; const g = new THREE.Group(); add(g, box(1.8, 0.3, 1.8), '#8a5a35', 0, 0.15); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(g, cyl(0.03, 0.03, 0.5, 5), '#2f9a52', Math.cos(a) * 0.55, 0.5, Math.sin(a) * 0.55, 0); add(g, ball(0.16, 0), ROOFS[(c + i) % 6], Math.cos(a) * 0.55, 0.8, Math.sin(a) * 0.55, 0.06); } return g; }},
  {id: 'fence', name: 'Fence', icon: '🪵', cat: 'Garden', cost: 3, size: 1, build() { const m = glb('home-fence', 2); if (m) { m.children[0].rotation.y = Math.PI / 2; return m; } const g = new THREE.Group(); [-0.9, 0.9].forEach(x => add(g, box(0.18, 1.1, 0.18), '#fdfdff', x, 0.55, 0)); [0.4, 0.85].forEach(y => add(g, box(2, 0.12, 0.08), '#fdfdff', 0, y, 0, 0.06)); return g; }},
  {id: 'path', name: 'Stone path', icon: '🪨', cat: 'Garden', cost: 2, size: 1, flat: true, build() { const g = new THREE.Group(); add(g, box(1.9, 0.08, 1.9), '#c9c4b8', 0, 0.04, 0, 0.03); return g; }},
  {id: 'deck', name: 'Wood deck', icon: '🟫', cat: 'Garden', cost: 2, size: 1, flat: true, build() { const g = new THREE.Group(); for (let i = 0; i < 4; i++) add(g, box(1.9, 0.08, 0.44), i % 2 ? '#c98d55' : '#b97d45', 0, 0.04, -0.72 + i * 0.48, 0.02); return g; }},
  {id: 'lamp', name: 'Lamp post', icon: '💡', cat: 'Garden', cost: 6, size: 1, solid: 0.3, build() { const m = glb('home-lamp', 0, 2.9); if (m) return m; const g = new THREE.Group(); add(g, cyl(0.08, 0.1, 2.6, 8), '#1b1f4b', 0, 1.3); glow(g, ball(0.28, 1), '#fff2a8', 0, 2.75, 0); return g; }},
  {id: 'bench', name: 'Bench', icon: '🪑', cat: 'Garden', cost: 8, size: 1, build() { const m = glb('home-bench', 1.8); if (m) return m; const g = new THREE.Group(); add(g, box(1.8, 0.12, 0.55), '#c98d55', 0, 0.5, 0); add(g, box(1.8, 0.5, 0.1), '#c98d55', 0, 0.85, -0.25); [-0.75, 0.75].forEach(x => add(g, box(0.1, 0.5, 0.5), '#1b1f4b', x, 0.25, 0, 0.03)); return g; }},
  {id: 'pond', name: 'Pond', icon: '💧', cat: 'Garden', cost: 20, size: 3, flat: true, build() { const m = glb('home-pond', 5.4); if (m) return m; const g = new THREE.Group(); glow(g, cyl(2.5, 2.5, 0.1, 28), '#5ec8ff', 0, 0.06, 0); add(g, G('pt', () => new THREE.TorusGeometry(2.55, 0.25, 6, 28)), '#b8b3a8', 0, 0.1, 0).rotation.x = Math.PI / 2; add(g, cyl(0.5, 0.5, 0.06, 10), '#4cc06a', 0.8, 0.14, 0.5, 0.04); return g; }},
  {id: 'fountain', name: 'Fountain', icon: '⛲', cat: 'Garden', cost: 50, size: 3, solid: 2.4, build() { const m = glb('home-fountain', 5); if (m) return m; const g = new THREE.Group(); add(g, cyl(2.4, 2.6, 0.7, 24), '#d9dce8', 0, 0.35); glow(g, cyl(2.1, 2.1, 0.08, 24), '#5ec8ff', 0, 0.68, 0); add(g, cyl(0.3, 0.4, 1.6, 10), '#d9dce8', 0, 1.4); add(g, cyl(1, 0.5, 0.35, 16), '#d9dce8', 0, 2.3); const w = new THREE.Mesh(cone(0.6, 1.2, 12), new THREE.MeshBasicMaterial({color: '#9fe2ff', transparent: true, opacity: 0.7})); w.position.y = 3; g.add(w); return g; }},
  // maths sculptures
  {id: 'pi', name: 'Golden π', icon: '🥇', cat: 'Maths', cost: 150, size: 3, solid: 1.6, build() { const g = new THREE.Group(); const m = glb('pi-statue', 3.4); if (m) g.add(m); else add(g, box(2, 3, 0.6), '#ffc83a', 0, 1.5); return g; }},
  {id: 'pyramid', name: 'Pyramid', icon: '🔺', cat: 'Maths', cost: 25, size: 1, solid: 0.7, colour: true, build(c) { const m = sculpt('sculpt-pyramid', c, 1.6, 2); if (m) return m; const g = new THREE.Group(); add(g, box(1.4, 0.4, 1.4), '#e7ecff', 0, 0.2); add(g, cone(0.85, 1.4, 4), ROOFS[c], 0, 1.1).rotation.y = Math.PI / 4; return g; }},
  {id: 'sphere', name: 'Sphere', icon: '🔵', cat: 'Maths', cost: 25, size: 1, solid: 0.7, colour: true, build(c) { const m = sculpt('sculpt-sphere', c, 1.6, 1.9); if (m) return m; const g = new THREE.Group(); add(g, box(1.4, 0.4, 1.4), '#e7ecff', 0, 0.2); add(g, G('sph', () => new THREE.SphereGeometry(0.6, 24, 16)), ROOFS[c], 0, 1); return g; }},
  {id: 'icosa', name: 'Icosahedron', icon: '💠', cat: 'Maths', cost: 30, size: 1, solid: 0.7, colour: true, build(c) { const m = sculpt('sculpt-icosa', c, 1.6, 2); if (m) return m; const g = new THREE.Group(); add(g, box(1.4, 0.4, 1.4), '#e7ecff', 0, 0.2); add(g, ball(0.65, 0), ROOFS[c], 0, 1.1); return g; }},
  {id: 'cubes', name: 'Counting cubes', icon: '🧊', cat: 'Maths', cost: 12, size: 1, solid: 0.6, build() { const m = sculpt('sculpt-cubes', 0, 1.3, 2.8); if (m) return m; const g = new THREE.Group(); for (let i = 0; i < 4; i++) add(g, box(0.7, 0.7, 0.7), ROOFS[i], 0, 0.35 + i * 0.7, 0, 0.06).rotation.y = i * 0.3; return g; }},
  {id: 'dice', name: 'Giant dice', icon: '🎲', cat: 'Maths', cost: 15, size: 1, solid: 0.7, build() { const m = sculpt('sculpt-dice', 0, 1.4, 1.4); if (m) return m; const g = new THREE.Group(); add(g, box(1.2, 1.2, 1.2), '#fdfdff', 0, 0.6, 0, 0.05); const pip = ball(0.1, 1), P = [[0, 0]], F = [[-0.3, -0.3], [0.3, 0.3], [0.3, -0.3], [-0.3, 0.3]];
    P.forEach(([a, b]) => glow(g, pip, '#1b1f4b', a, 1.21, b)); F.concat([[0, 0]]).forEach(([a, b]) => glow(g, pip, '#1b1f4b', a, 0.6 + b, 0.61)); [[-0.3, -0.3], [0.3, 0.3]].forEach(([a, b]) => glow(g, pip, '#1b1f4b', 0.61, 0.6 + a, b)); return g; }},
  // pets (they wander around where they were placed)
  {id: 'cat', name: 'Cat', icon: '🐱', cat: 'Pets', cost: 40, size: 1, pet: true, colour: true, build(c) { return petModel('pet-cat', c ? ['#f3a25a', '#2a2733', '#fdfdff', '#a0a0a8', '#e8c27a', '#7a4a2a'][c] : null, 0.95) || animal(['#f3a25a', '#2a2733', '#fdfdff', '#a0a0a8', '#e8c27a', '#7a4a2a'][c], 'cat'); }},
  {id: 'dog', name: 'Dog', icon: '🐶', cat: 'Pets', cost: 40, size: 1, pet: true, colour: true, build(c) { return petModel('pet-dog', c ? ['#c98d55', '#fdfdff', '#2a2733', '#e8c27a', '#a0a0a8', '#7a4a2a'][c] : null, 1) || animal(['#c98d55', '#fdfdff', '#2a2733', '#e8c27a', '#a0a0a8', '#7a4a2a'][c], 'dog'); }},
  {id: 'bunny', name: 'Bunny', icon: '🐰', cat: 'Pets', cost: 35, size: 1, pet: true, colour: true, build(c) { return petModel('pet-bunny', c ? ['#fdfdff', '#d9c2a8', '#a0a0a8', '#2a2733', '#ffd6e0', '#e8c27a'][c] : null, 1.1) || animal(['#fdfdff', '#d9c2a8', '#a0a0a8', '#2a2733', '#ffd6e0', '#e8c27a'][c], 'bunny'); }},
  {id: 'fox', name: 'Fox', icon: '🦊', cat: 'Pets', cost: 45, size: 1, pet: true, colour: true, build(c) { const C = ['#f3801f', '#fdfdff', '#a0a0a8', '#2a2733', '#e8c27a', '#b5482a']; return petModel('pet-fox', c ? C[c] : null, 0.95) || animal(C[c], 'fox'); }},
  {id: 'chick', name: 'Chicken', icon: '🐔', cat: 'Pets', cost: 30, size: 1, pet: true, build() { return petModel('pet-chick', null, 0.85) || animal('#fdfdff', 'chick'); }},
];
/* the Tripo items (home-extra.js). Their models load the first time an island or the build panel needs them;
   until then a plain crate stands in, and the island redraws itself when the model arrives (onModels). */
let modelsCb = null, modelsTimer = 0;
function needModel(name) {
  if (propRequested(name)) return;
  loadProp(name).then(r => { if (!r) return; clearTimeout(modelsTimer); modelsTimer = setTimeout(() => modelsCb && modelsCb(), 120); });
}
/* stand-in while a model loads (null once it has loaded) */
function crate(d) {
  if (A[d.model]) return null;
  needModel(d.model);
  const g = new THREE.Group(), S = d.size * CELL;
  if (d.pet) { const body = new THREE.Group(); add(body, box(0.5, 0.5, 0.6), '#e7ecff', 0, 0.25); g.add(body); g.userData.body = body; return g; }
  const h = d.flat ? 0.12 : Math.min(d.fit === 'h' ? d.fv : S * 0.5, 2.4), w = Math.min(S - 0.3, d.fit === 'w' ? d.fv : 1.4);
  add(g, box(w, h, w), '#e7ecff', 0, h / 2, 0, 0.04); return g;
}
CATALOG.push(...EXTRA.map(d => ({
  id: d.id, name: d.name, icon: d.icon, cat: d.cat, cost: d.cost, size: d.size, flat: !!d.flat, pet: !!d.pet, colour: !!d.tint && !d.pet,
  solid: d.flat || d.pet ? 0 : d.size === 1 ? 0.45 : d.size * 0.62,
  build(c) {
    const wait = crate(d); if (wait) return wait;
    if (d.pet) return petModel(d.model, null, d.fv);
    const S = d.size * CELL, m = d.tint && c ? tintedPropMesh(d.model, ROOFS[c], 0.6) : propMesh(d.model);
    m.scale.setScalar(d.fit === 'w' ? fitWidth(d.model, d.fv) : Math.min(fitHeight(d.model, d.fv), fitWidth(d.model, S * 0.95)));
    const g = new THREE.Group(); g.add(m); return g;
  }
})));
export const BY_ID = Object.fromEntries(CATALOG.map(c => [c.id, c]));
export const CATS = ['Houses', 'Garden', 'Play', 'Maths', 'Pets'];

function animal(col, kind) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  if (kind === 'chick') {
    add(body, ball(0.35, 1), col, 0, 0.42, 0); add(body, ball(0.22, 1), col, 0, 0.78, 0.18); add(body, cone(0.07, 0.16, 6), '#ff9f1a', 0, 0.76, 0.42).rotation.x = Math.PI / 2; add(body, box(0.08, 0.14, 0.14), '#e5384a', 0, 1, 0.18, 0.03);
  } else {
    const long = kind === 'dog' ? 0.75 : 0.6;
    add(body, G('cap' + long, () => new THREE.CapsuleGeometry(0.22, long, 4, 10)), col, 0, 0.42, 0).rotation.x = Math.PI / 2;
    add(body, ball(0.24, 1), col, 0, 0.62, long / 2 + 0.18);
    [[-0.13, 0.12], [0.13, 0.12], [-0.13, -0.12 - long / 2], [0.13, -0.12 - long / 2]].forEach(([x, z]) => add(body, cyl(0.06, 0.06, 0.3, 6), col, x, 0.15, z > 0 ? long / 3 : -long / 3, 0.04));
    if (kind === 'fox') { [-0.11, 0.11].forEach(x => add(body, cone(0.08, 0.2, 4), col, x, 0.88, long / 2 + 0.16)); add(body, cone(0.1, 0.18, 8), '#fdfdff', 0, 0.56, long / 2 + 0.42).rotation.x = Math.PI / 2; const t = add(body, G('foxtail', () => new THREE.CapsuleGeometry(0.11, 0.4, 4, 10)), col, 0, 0.55, -long / 2 - 0.25, 0.04); t.rotation.x = -0.9; add(body, ball(0.1, 1), '#fdfdff', 0, 0.74, -long / 2 - 0.45, 0.04); }
    if (kind === 'cat') { [-0.1, 0.1].forEach(x => add(body, cone(0.07, 0.16, 4), col, x, 0.86, long / 2 + 0.18)); add(body, cyl(0.04, 0.04, 0.6, 6), col, 0, 0.7, -long / 2 - 0.15, 0.04).rotation.x = -0.6; }
    if (kind === 'dog') { [-0.17, 0.17].forEach(x => add(body, box(0.08, 0.22, 0.14), '#7a4a2a', x, 0.62, long / 2 + 0.14, 0.03)); add(body, cyl(0.04, 0.04, 0.35, 6), col, 0, 0.62, -long / 2 - 0.1, 0.04).rotation.x = -0.9; }
    if (kind === 'bunny') { [-0.08, 0.08].forEach(x => add(body, G('ear', () => new THREE.CapsuleGeometry(0.05, 0.3, 4, 8)), col, x, 0.98, long / 2 + 0.14, 0.04)); add(body, ball(0.1, 1), '#fdfdff', 0, 0.48, -long / 2 - 0.2, 0.04); }
    [-0.08, 0.08].forEach(x => glow(body, ball(0.035, 1), '#1b1f4b', x, 0.68, long / 2 + 0.4));
  }
  g.userData.body = body;
  return g;
}

/* cells an item covers, given its centre cell */
export function cellsOf(item, gx, gz) { const h = (item.size - 1) / 2, out = []; for (let i = -h; i <= h; i++) for (let j = -h; j <= h; j++) out.push((gx + i) + ',' + (gz + j)); return out; }
export const inIsland = (item, gx, gz) => Math.hypot(gx * CELL, gz * CELL) + item.size * CELL * 0.71 <= HOME.r - 1.5;

export function cleanLayout(raw) {
  const out = {v: 1, items: []};
  if (!raw || !Array.isArray(raw.items)) return out;
  for (const it of raw.items.slice(0, MAX_ITEMS)) {
    if (!Array.isArray(it)) continue;
    const def = BY_ID[it[0]]; if (!def) continue;
    const gx = Math.round(+it[1]), gz = Math.round(+it[2]), r = ((Math.round(+it[3]) % 4) + 4) % 4, c = Math.max(0, Math.min(5, Math.round(+it[4]) || 0));
    if (!isFinite(gx) || !isFinite(gz) || Math.abs(gx) > GRID || Math.abs(gz) > GRID || !inIsland(def, gx, gz)) continue;
    out.items.push([def.id, gx, gz, r, c, it[5] ? 1 : 0]);
  }
  return out;
}

/* the island in the scene: render(layout) rebuilds it; occupancy, colliders and pets are kept up to date */
export function makeHomeIsland(scene) {
  const root = new THREE.Group(); root.position.set(HOME.x, 0, HOME.z); scene.add(root);
  const items = new THREE.Group(); root.add(items);
  // build grid, shown while building
  const gridG = new THREE.Group(); gridG.visible = false; root.add(gridG);
  const pts = [];
  for (let i = -GRID; i <= GRID + 1; i++) { const v = (i - 0.5) * CELL; pts.push(v, 0.03, -GRID * CELL - 1, v, 0.03, GRID * CELL + 1, -GRID * CELL - 1, 0.03, v, GRID * CELL + 1, 0.03, v); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  gridG.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({color: '#ffffff', transparent: true, opacity: 0.35})));
  const ring = new THREE.Mesh(new THREE.RingGeometry(HOME.r - 1.6, HOME.r - 1.4, 64), new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0.5, side: THREE.DoubleSide}));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; gridG.add(ring);
  // ghost for placing
  let ghost = null, ghostKey = '';
  const okMat = new THREE.MeshBasicMaterial({color: '#4cff8a', transparent: true, opacity: 0.35, depthWrite: false});
  const badMat = new THREE.MeshBasicMaterial({color: '#ff4c5a', transparent: true, opacity: 0.35, depthWrite: false});
  let sign = null, lastLabel = '';
  const api = {
    root, items, layout: {v: 1, items: []}, occ: new Map(), colliders: [], pets: [],
    render(layout, label) {
      if (label !== undefined) lastLabel = label; else label = lastLabel;
      api.layout = cleanLayout(layout);
      items.clear(); api.occ.clear(); api.colliders.length = 0; api.pets.length = 0;
      api.layout.items.forEach((it, idx) => {
        const def = BY_ID[it[0]], g = def.build(it[4]);
        g.position.set(it[1] * CELL, 0, it[2] * CELL); g.rotation.y = it[3] * Math.PI / 2;
        g.userData.idx = idx; g.traverse(o => { o.userData.idx = idx; });
        items.add(g);
        if (def.pet) { api.pets.push({g, hx: g.position.x, hz: g.position.z, tx: g.position.x, tz: g.position.z, wait: Math.random() * 2, hop: Math.random() * 6}); return; }
        cellsOf(def, it[1], it[2]).forEach(k => api.occ.set(k, idx));
        if (def.solid) api.colliders.push({x: HOME.x + g.position.x, z: HOME.z + g.position.z, r: def.solid});
      });
      if (sign) { root.remove(sign); disposeSprite(sign); }
      sign = textSprite([{text: label || 'My island', size: 50}, {text: '🏠 ' + api.layout.items.length + ' things built', size: 28, color: '#ffe08a', bold: false}], {height: 1.4});
      sign.position.set(0, 9, -HOME.r + 9); root.add(sign);
    },
    free(def, gx, gz, ignoreIdx = -1) {
      if (Math.abs(gx) > GRID || Math.abs(gz) > GRID || !inIsland(def, gx, gz)) return false;
      if (def.pet) return true;
      const near = (p, d) => Math.max(Math.abs(gx * CELL - p.x), Math.abs(gz * CELL - p.z)) < d + (def.size - 1);
      if (near(HOME_PAD, 3.5) || near(ARRIVE_L, 2.5)) return false;   // keep the warp pad and the arrival spot clear
      return cellsOf(def, gx, gz).every(k => !api.occ.has(k) || api.occ.get(k) === ignoreIdx);
    },
    cellAt(wx, wz) { return [Math.round((wx - HOME.x) / CELL), Math.round((wz - HOME.z) / CELL)]; },
    showGrid(on) { gridG.visible = on; },
    setGhost(def, gx, gz, rot, colour, ok) {
      if (!def) { if (ghost) { root.remove(ghost); ghost = null; ghostKey = ''; } return; }
      const key = def.id + ':' + colour;
      if (key !== ghostKey) {
        if (ghost) root.remove(ghost);
        ghost = def.build(colour); ghostKey = key;
        const pad = new THREE.Mesh(box(def.size * CELL - 0.1, 0.06, def.size * CELL - 0.1), okMat); pad.position.y = 0.05; pad.userData.pad = 1; ghost.add(pad);
        ghost.traverse(o => { if (o.isMesh && !o.userData.pad && o.material !== okMat) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.6; o.castShadow = false; } });
        root.add(ghost);
      }
      ghost.position.set(gx * CELL, 0, gz * CELL); ghost.rotation.y = rot * Math.PI / 2;
      ghost.children.forEach(o => { if (o.userData.pad) o.material = ok ? okMat : badMat; });
    },
    pick(raycaster) {
      const hit = raycaster.intersectObjects(items.children, true).find(h => h.object.userData.idx != null && h.object.material && h.object.material.side !== THREE.BackSide);
      return hit ? hit.object.userData.idx : -1;
    },
    update(dt, t) {
      for (const p of api.pets) {
        const g = p.g, dx = p.tx - g.position.x, dz = p.tz - g.position.z, d = Math.hypot(dx, dz);
        if (d < 0.1) { if ((p.wait -= dt) <= 0) { const a = Math.random() * Math.PI * 2, r = Math.random() * 5; let tx = p.hx + Math.cos(a) * r, tz = p.hz + Math.sin(a) * r; const m = Math.hypot(tx, tz); if (m > HOME.r - 3) { tx *= (HOME.r - 3) / m; tz *= (HOME.r - 3) / m; } p.tx = tx; p.tz = tz; p.wait = 1 + Math.random() * 3; } g.userData.body.position.y = 0; }
        else { const s = Math.min(d, dt * 1.4); g.position.x += dx / d * s; g.position.z += dz / d * s; g.rotation.y = Math.atan2(dx, dz); p.hop += dt * 12; g.userData.body.position.y = Math.abs(Math.sin(p.hop)) * 0.12; }
      }
    }
  };
  /* a model finished loading: redraw with it (main.js sets onRefresh to keep the player unstuck and the ghost current) */
  modelsCb = () => { api.render(api.layout); if (ghost) { root.remove(ghost); ghost = null; ghostKey = ''; } api.onRefresh && api.onRefresh(); };
  api.render(api.layout);
  return api;
}
