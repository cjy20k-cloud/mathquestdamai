/* Gym Quest 3D World: walk sky islands, use 3D maths manipulatives, challenge gym experts and duel other players.
   Layout: a central Hub island (spawn + manipulatives) with bridges to four level islands (Sec 1 north, Sec 2 east,
   Sec 3 south, Sec 4 west). Each topic is a town plaza; each sub topic is a gym pavilion with its expert.
   Progress uses the same storage as the 2D app (gq.profile.v1, gq.progress.v1), so badges are shared. */
import * as THREE from '../../vendor/three/three.module.min.js';
import {toon, litMat, natural, LOOK, inkMat, part, textSprite, disposeSprite, buildCharacter} from './kit.js';
import {Net, cleanName, num} from './net.js';
import {runQuiz, rich, esc, shuffle, fmtAns} from './quiz.js';
import {makeStations} from './manips.js';
import {cloudIsles} from './cloudisles.js';
import {scatterDecor} from './decor.js';
import {makeWildlife} from './animals.js';
import {makeSkyFliers} from './skyfliers.js';
import {makeIsland, dressWorld, ropeBridge} from './islands.js';
import {LEADERS, leaderModel, portrait, dressGym} from './leaders.js';
import {makeSound} from './sound.js';
import {makeCelShade} from './celshade.js';
import {THEMES} from './themes.js';
import {POSES, MOVES, poseFrame, pickPose} from './poses.js';
import {HOME, HOME_PAD, CELL as HCELL, CATALOG, BY_ID, CATS, WALLS, ROOFS, MAX_ITEMS, makeHomeIsland, cleanLayout} from './home.js';
import {WEAR, SLOTS, WEAR_BY_ID, priceOf, loadWear, saveWear, wornList, cleanWorn, wornKey, dress} from './wear.js';
import {TOOLS, TOOL_GROUPS, TOOL_BY_ID, toolsForTown} from './tools.js';
import {MOUNTS, MOUNT_BY_ID, loadMounts, saveMounts, makeMount, ridePose} from './mounts.js';
import {A, loadAssets, loadHomeAssets, homeAssetsReady, instanceProp, propMesh, fitWidth, fitHeight, modelCharacter, hasStudents} from './assets.js';

const WORLD = window.GQ_WORLD, BANKS = window.GQ_BANKS || {}, AV = window.GQAvatar, PER = window.GQPersona, BE = window.GQBackend;
const $ = s => document.querySelector(s);
const load = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const params = new URLSearchParams(location.search);
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
let toastT; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2800); }

const LEVELS = ['', 'Sec 1 Meadow', 'Sec 2 Ridge', 'Sec 3 Highlands', 'Sec 4 Summit'];
const DIRS = [null, [0, -1], [1, 0], [0, 1], [-1, 0]];
const NAMES = {M: ['Ethan', 'Marcus', 'Daniel', 'Aiden', 'Jun Wei', 'Kai', 'Ravi', 'Haziq', 'Zhi Hao', 'Isaac'], F: ['Mei Ling', 'Sarah', 'Aisha', 'Priya', 'Chloe', 'Jia Hui', 'Nur', 'Hannah', 'Ruby', 'Kavya']};
const EMOTES = ['👋 Hi!', '⚔️ Duel me!', '👏 Nice one!', '🤝 Good game!'];
const HUB_R = 40, BRIDGE = 26, CELL = 28;

/* ---------------- profile ---------------- */
let profile = load('gq.profile.v1', null), guest = false;
const progKey = () => guest ? 'gq.w3d.guestprog' : 'gq.progress.v1';
let prog, stats = load('gq.w3d.stats.v1', {stars: 0, wins: 0, duels: 0});

function startScreen() {
  return new Promise(resolve => {
    if (profile && profile.locked && !params.has('guest')) { resolve(); return; }
    const el = $('#start'); el.hidden = false;
    const g = load('gq.w3d.guest', {name: '', stream: 'G2', level: 1, char: null});
    el.innerHTML = '<div class="startcard"><h1>Gym Quest <span>3D World</span></h1>' +
      '<p>' + (profile ? 'Playing as a guest.' : 'No Gym Quest profile on this device yet. <a href="index.html">Make your profile</a> to keep badges and coins, or try the world as a guest.') + '</p>' +
      '<label>Name<input id="gName" maxlength="20" value="' + esc(g.name) + '" placeholder="Your name"></label>' +
      '<div class="row"><label>Stream<select id="gStream">' + ['G1', 'G2', 'G3'].map(s => '<option' + (s === g.stream ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></label>' +
      '<label>Level<select id="gLevel">' + [1, 2, 3, 4].map(l => '<option value="' + l + '"' + (l === g.level ? ' selected' : '') + '>Sec ' + l + '</option>').join('') + '</select></label></div>' +
      '<button class="btn primary wide" id="gGo">Enter the world</button></div>';
    $('#gGo').onclick = () => {
      const name = $('#gName').value.trim().slice(0, 20); if (!name) { $('#gName').focus(); return; }
      const p = {name, stream: $('#gStream').value, level: +$('#gLevel').value, char: AV.randomCfg(name)};
      save('gq.w3d.guest', p); profile = p; guest = true; el.hidden = true; resolve();
    };
  });
}

/* ---------------- renderer and scene ---------------- */
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// golden-hour look: filmic tone mapping, a low warm sun, cool sky fill and a warm haze that matches the horizon
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
const SUN_DIR = new THREE.Vector3(0.62, 0.42, 0.66).normalize();   // low in the sky, so shadows are long
scene.fog = new THREE.Fog('#f1dcbd', 70, 400);
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 2000);
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
const cel = makeCelShade(renderer, scene, camera);   // optional cel shaded look with ink outlines (the 🎨 button)

scene.add(new THREE.HemisphereLight('#c3d8f2', '#7a6248', 1.55));
const sun = new THREE.DirectionalLight('#ffcf94', 3.6);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, {left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 220}); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3;
scene.add(sun, sun.target);

const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: {top: {value: new THREE.Color('#5d8fd0')}, mid: {value: new THREE.Color('#f3d2a2')}, bot: {value: new THREE.Color('#f6e6cf')}, sunDir: {value: SUN_DIR}, sunCol: {value: new THREE.Color('#ffd08a')}},
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform vec3 top, mid, bot, sunDir, sunCol; varying vec3 vP; void main(){ vec3 d = normalize(vP); float h = d.y; vec3 c = h > 0.0 ? mix(mid, top, pow(smoothstep(0.0, 0.7, h), 0.8)) : mix(mid, bot, smoothstep(0.0, -0.45, h)); float s = max(dot(d, sunDir), 0.0); c += sunCol * (pow(s, 6.0) * 0.35 + pow(s, 60.0) * 0.6) + vec3(1.0, 0.95, 0.85) * smoothstep(0.9993, 0.9997, s); gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}'
}));
scene.add(sky);

/* ---------------- world data ---------------- */
const walk = {discs: [], bridges: []};   // where you can stand
const colliders = [];                     // {x, z, r} you cannot walk through
const interact = [];                      // {kind, x, z, r, ...}
const townViews = [];                     // for culling and badge updates
const themeAnim = [];                    // themed things that move (fireflies)
const islands = [];                       // {L, x, z, r} for map labels
const pads = [];                          // warp pads: {x, z, big, label, gv}
let gymIndex = {};

function instanced(geo, items, color, outline = 0.06, opts = {}) {
  const grp = new THREE.Group();
  if (!items.length) return grp;
  const mat = color ? toon(color) : litMat({color: 0xffffff});
  const m = new THREE.InstancedMesh(geo, mat, items.length), o = outline ? new THREE.InstancedMesh(geo, inkMat, items.length) : null;
  const d = new THREE.Object3D(), col = new THREE.Color();
  items.forEach((it, i) => {
    d.position.set(it.x, it.y || 0, it.z); d.rotation.set(0, it.ry || 0, 0); d.scale.set(...(it.s || [1, 1, 1])); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (it.c) m.setColorAt(i, col.set(it.c));
    if (o) { d.scale.multiplyScalar(1 + outline * LOOK.outline); d.updateMatrix(); o.setMatrixAt(i, d.matrix); }
  });
  m.castShadow = opts.shadow !== false; m.receiveShadow = !!opts.receive; m.frustumCulled = false; grp.add(m);
  if (o) { o.frustumCulled = false; grp.add(o); }
  return grp;
}

/* soft grass: a mottled light/dark texture tinted by the island colour (one canvas, cloned per repeat) */
let grassCanvas = null;
function grassTex(r) {
  if (!grassCanvas) {
    const c = grassCanvas = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#e6e6e6'; x.fillRect(0, 0, 256, 256);
    const R = rng(7);
    for (let i = 0; i < 900; i++) { const v = 170 + Math.floor(R() * 85), a = 0.08 + R() * 0.14; x.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + a + ')'; x.beginPath(); x.arc(R() * 256, R() * 256, 4 + R() * 22, 0, 7); x.fill(); }
    for (let i = 0; i < 2600; i++) { const v = R() < 0.5 ? 120 : 255; x.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.18)'; x.fillRect(R() * 256, R() * 256, 1.5, 3 + R() * 4); }
  }
  const t = new THREE.CanvasTexture(grassCanvas); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(r / 7, r / 7); t.anisotropy = 4;
  return t;
}
const bigIslands = [];   // {x, z, r, group, home} for waterfalls and islets
function island(x, z, r, grass, y = 0) {   // y > 0: one of the small isles floating above a level island
  const g = makeIsland(r, {seed: (hashStr('isle:' + x + ',' + z) % 9973) + 1, topMat: litMat({color: natural(grass).multiplyScalar(0.92), map: grassTex(r)}), sideMat: litMat({color: natural(grass).multiplyScalar(0.7)})});
  g.position.set(x, y, z); scene.add(g); walk.discs.push({x, z, r, y, small: y > 0});
  if (!y) bigIslands.push({x, z, r, group: g});   // waterfalls and islets only round the big islands
  return g;
}

function bridge(x1, z1, x2, z2, w, locked, level, y1 = 0, y2 = 0) {   // y1 -> y2: a bridge that climbs up to a small isle
  const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz), ang = Math.atan2(dx, dz), cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
  if (y1 === y2) scene.add(ropeBridge(x1, z1, x2, z2, w, rng(hashStr('bridge:' + x1 + ',' + z1))));
  else {   // build it straight along local +z with its sloped length, then tip it up
    const l3 = Math.hypot(len, y2 - y1), rb = ropeBridge(0, 0, 0, l3, w, rng(hashStr('bridge:' + x1 + ',' + z1)));
    const holder = new THREE.Group(); holder.position.set(x1, y1, z1); holder.rotation.order = 'YXZ'; holder.rotation.set(-Math.atan2(y2 - y1, len), ang, 0);
    holder.add(rb); scene.add(holder);
  }
  const b = {cx, cz, ang, hl: len / 2, hw: w / 2 - 0.4, locked, level, y1, y2};
  walk.bridges.push(b);
  if (locked) {
    const gate = new THREE.Mesh(new THREE.PlaneGeometry(w, 4), new THREE.MeshBasicMaterial({color: '#ffc83a', transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false}));
    gate.position.set(x1 + dx * 0.04, 2, z1 + dz * 0.04); gate.rotation.y = ang; scene.add(gate); b.gate = gate;
    const sign = textSprite([{text: '🔒 ' + LEVELS[level]}, {text: 'Opens at Sec ' + level, size: 32, color: '#ffe08a', bold: false}], {height: 1.3});
    sign.position.set(gate.position.x, 4.8, gate.position.z); scene.add(sign);
  }
  return b;
}
function inBridge(b, x, z, pad = 0) {
  const dx = x - b.cx, dz = z - b.cz, c = Math.cos(b.ang), s = Math.sin(b.ang);
  const along = dx * s + dz * c, across = dx * c - dz * s;
  return Math.abs(along) <= b.hl + pad && Math.abs(across) <= b.hw;
}
function groundAt(x, z) {   // the height you stand at here, or null over the sky
  for (const d of walk.discs) if ((x - d.x) ** 2 + (z - d.z) ** 2 < (d.r - 0.4) ** 2) return d.y || 0;
  for (const b of walk.bridges) if (!b.locked && inBridge(b, x, z)) {
    if (!b.y1 && !b.y2) return 0;
    const along = (x - b.cx) * Math.sin(b.ang) + (z - b.cz) * Math.cos(b.ang), u = Math.max(0, Math.min(1, (along + b.hl) / (2 * b.hl)));
    return b.y1 + (b.y2 - b.y1) * u;
  }
  return null;
}
function blocked(x, z) {
  for (const b of walk.bridges) if (b.locked && inBridge(b, x, z, -1)) return true;
  return false;
}

/* ---------------- build the world ---------------- */
let stations = [];
function buildWorld() {
  const cont = WORLD.continents.find(c => c.stream === profile.stream) || WORLD.continents[0];
  const R = rng(hashStr('world:' + cont.stream));
  // hub
  island(0, 0, HUB_R, '#86d86f');
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 0.2, 48), toon('#f3e6c8')); plaza.position.y = 0.05; plaza.receiveShadow = true; scene.add(plaza);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(14, 0.25, 6, 64), toon('#ffc83a')); ring.rotation.x = Math.PI / 2; ring.position.y = 0.16; scene.add(ring);
  // centre statue: a golden pi on a plinth
  const plinth = part(new THREE.CylinderGeometry(2.2, 2.6, 1.4, 8), '#e7ecff', 0.04); plinth.position.y = 0.7; scene.add(plinth);
  const statue = propMesh('pi-statue'); if (statue) { statue.scale.setScalar(fitWidth('pi-statue', 5.4)); statue.rotation.y = Math.PI / 2; scene.add(statue); plinth.visible = false; }
  const piG = new THREE.Group(); piG.position.y = 2.6; scene.add(piG); piG.visible = !statue;
  const gold = '#ffc83a';
  const bar = part(new THREE.BoxGeometry(3.2, 0.5, 0.6), gold, 0.05); bar.position.y = 1.2; piG.add(bar);
  [-0.8, 0.8].forEach((x, i) => { const leg = part(new THREE.BoxGeometry(0.5, 2.4, 0.6), gold, 0.05); leg.position.set(x, 0, 0); leg.rotation.z = i ? -0.12 : 0.04; piG.add(leg); });
  colliders.push({x: 0, z: 0, r: 2.8});
  const title = textSprite([{text: 'Gym Quest World', size: 56}, {text: 'Walk to a station or cross a bridge', size: 30, color: '#ffe08a', bold: false}], {height: 1.6});
  title.position.set(0, 8.4, 0); scene.add(title);

  // manipulative stations around the hub plaza
  stations = makeStations();
  // inner ring at r = 21; the outer ring (r = 33) keeps clear of the bridges (on the axes) and the Tool Library (at 315°)
  const angs = [0.25, 0.75, 1.25, 1.75, 0.75, 0.25, 1.25, 0.375].map(k => Math.PI * k);
  stations.forEach((st, i) => {
    const a = angs[i], r = i >= 4 ? 33 : 21, x = Math.cos(a) * r, z = Math.sin(a) * r;
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.atan2(-x, -z); scene.add(g);
    const ped = part(new THREE.CylinderGeometry(3.1, 3.4, 1, 32), '#e7ecff', 0.03); ped.position.y = 0.5; ped.receiveShadow = true; g.add(ped);
    const pm = propMesh('pedestal', {receive: true}); if (pm) { const w = fitWidth('pedestal', 7); pm.scale.set(w, 1.02 / A.pedestal.size.y, w); g.add(pm); ped.visible = false; }
    const rim = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.12, 6, 48), toon('#5b7cff')); rim.rotation.x = Math.PI / 2; rim.position.y = 1.0; g.add(rim);
    st.stage.position.y = 1.02; g.add(st.stage);
    const label = textSprite([{text: st.icon + ' ' + st.name, size: 46}, {text: st.topic, size: 26, color: '#ffe08a', bold: false}], {height: 1.2});
    label.position.y = 5.2; g.add(label); st.label = label;
    st.group = g; st.x = x; st.z = z;
    colliders.push({x, z, r: 3.4});
    interact.push({kind: 'station', st, x, z, r: 5.2});
  });

  // level islands, bridges, towns
  const byLevel = {1: [], 2: [], 3: [], 4: []};
  cont.towns.forEach(t => byLevel[t.level] && byLevel[t.level].push(t));
  const pav = {pillar: [], roof: [], base: [], plaza: [], sign: [], gyms: []};
  const trees = [];
  const isleBuilds = [];   // small isles: {pav, y, trees, disc}
  for (let L = 1; L <= 4; L++) {
    const all = byLevel[L]; if (!all.length) continue;
    const [dx, dz] = DIRS[L], px = -dz, pz = dx;
    // up to 4 towns move onto small isles around the main island, later chapters first (higher up = further on);
    // towns with 2-3 gyms are picked first; at least one town stays on the main island
    const nIsle = Math.min(4, all.length - 1);
    const pick = [...all].reverse().sort((a, b) => (+!(a.gyms.length >= 2 && a.gyms.length <= 3)) - (+!(b.gyms.length >= 2 && b.gyms.length <= 3))).slice(0, nIsle);
    const isleTowns = all.filter(t => pick.includes(t)), list = all.filter(t => !pick.includes(t));
    const cols = Math.ceil(Math.sqrt(list.length)), rows = Math.ceil(list.length / cols);
    const IR = Math.hypot(cols * CELL / 2, rows * CELL / 2) + 2;
    const D = HUB_R + BRIDGE + IR, cx = dx * D, cz = dz * D;
    island(cx, cz, IR, THEMES[L].grass); islands.push({L, x: cx, z: cz, r: IR, dx, dz});
    const locked = false;   // every level island is open to everyone (17 Dec 2026)
    bridge(dx * (HUB_R - 1.5), dz * (HUB_R - 1.5), dx * (D - IR + 1.5), dz * (D - IR + 1.5), 7, locked, L);
    const lsign = textSprite([{text: LEVELS[L], size: 54}, {text: THEMES[L].name + ' · ' + all.length + ' towns', size: 30, color: '#ffe08a', bold: false}], {height: 1.6});
    lsign.position.set(dx * (D - IR + 6), 6, dz * (D - IR + 6)); scene.add(lsign);
    if (!locked) addPad(dx * (D - IR + 5) + px * 4.5, dz * (D - IR + 5) + pz * 4.5, true, LEVELS[L]);
    list.forEach((t, i) => {
      const r = Math.floor(i / cols), c = i % cols;
      const u = (r - (rows - 1) / 2) * CELL, v = (c - (cols - 1) / 2) * CELL;
      const tx = cx + dx * u + px * v, tz = cz + dz * u + pz * v;
      buildTown(t, tx, tz, L, pav);
    });
    // trees around the rim of the island
    for (let k = 0; k < 26; k++) {
      const a = R() * Math.PI * 2, rr = IR - 3 - R() * 4, x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr;
      if (Math.abs((x - dx * (D - IR)) * px + (z - dz * (D - IR)) * pz) < 6 && ((x - cx) * dx + (z - cz) * dz) < 0) continue;  // keep the bridge entrance clear
      if (isleTowns.length && ((x - cx) * dx + (z - cz) * dz) > IR * 0.25 && rr > IR - 8) continue;   // leave the outer rim free for the bounce pads and climbing bridges
      trees.push({x, z, s: 0.8 + R() * 0.7, L});
    }
    // the small isles: outward-facing, at different heights, each with a climbing rope bridge and a bounce pad up
    const SR = 15, GAP = 20, HEIGHTS = [4, 7, 10, 13], dist = IR + GAP + SR;
    const step = Math.max(0.42, 2 * Math.asin(Math.min(1, (SR + 4) / dist)));   // neighbouring isles never touch, however small the main island
    const base = Math.atan2(dx, dz);
    isleTowns.forEach((t, i) => {
      const a = base + (i - (isleTowns.length - 1) / 2) * step, ux = Math.sin(a), uz = Math.cos(a);
      const h = HEIGHTS[(i * 3 + L) % 4], sx = cx + ux * dist, sz = cz + uz * dist;
      island(sx, sz, SR, THEMES[L].grass, h);
      const pv = {pillar: [], roof: [], base: [], plaza: [], sign: [], gyms: []};
      // the town on the isle, turned so it faces back towards the main island
      buildTown(t, sx, sz, L, pv, h);
      // climbing rope bridge from the main island's rim to the isle's rim, a bounce pad beside it on each end
      bridge(cx + ux * (IR - 1.5), cz + uz * (IR - 1.5), sx - ux * (SR - 1.5), sz - uz * (SR - 1.5), 5, false, L, 0, h);
      const qx = -uz, qz = ux;
      const from = {x: cx + ux * (IR - 6) + qx * 5, z: cz + uz * (IR - 6) + qz * 5, y: 0}, to = {x: sx - ux * (SR - 4.5) + qx * 5, z: sz - uz * (SR - 4.5) + qz * 5, y: h};
      jumpPads.push({...from, to, up: true}, {...to, to: from, up: false});
      colliders.push(...[]);
      const tl = [];
      for (let k = 0; k < 9; k++) { const ta = R() * Math.PI * 2, tr = SR - 2 - R() * 2.2, x = sx + Math.cos(ta) * tr, z = sz + Math.sin(ta) * tr;
        if (Math.abs((x - sx) * qx + (z - sz) * qz) < 8 && ((x - sx) * ux + (z - sz) * uz) < 0) continue;   // keep the bridge end and pad clear
        tl.push({x, z, s: 0.7 + R() * 0.5, L}); }
      isleBuilds.push({pav: pv, y: h, trees: tl, L, disc: walk.discs[walk.discs.length - 1]});
    });
  }
  for (let k = 0; k < 22; k++) { const a = R() * Math.PI * 2; if (DIRS.slice(1).some(([dx, dz]) => Math.abs(Math.cos(a) * dz - Math.sin(a) * dx) < 0.14 && Math.cos(a) * dx + Math.sin(a) * dz > 0)) continue; const rr = HUB_R - 3 - R() * 4, tx = Math.cos(a) * rr, tz = Math.sin(a) * rr; if (stations.some(o => (o.x - tx) ** 2 + (o.z - tz) ** 2 < 36)) continue; trees.push({x: tx, z: tz, s: 0.8 + R() * 0.6}); }
  // shared instanced meshes for every pavilion, plaza and tree
  // each level island has its own style of gym building (themes.js); a small isle gets its own set, raised to its height
  function pavGroup(pv, y) {
    const g = new THREE.Group(); g.position.y = y;
    for (let L = 1; L <= 4; L++) { const list = pv.gyms.filter(p => p.L === L); if (list.length) g.add(THEMES[L].pavilions(list)); }
    if (pv.plaza.length) g.add(instanced(new THREE.CylinderGeometry(11, 11, 0.2, 40), pv.plaza, null, 0, {receive: true, shadow: false}));
    if (!pv.sign.length) return g;
    if (A.signpost) { const h = fitHeight('signpost', 4.2); g.add(instanceProp('signpost', pv.sign.map(p => ({x: p.x, z: p.z, ry: p.ry || 0, sx: h})))); }
    else g.add(instanced(new THREE.CylinderGeometry(0.12, 0.12, 4, 8), pv.sign, '#1b1f4b', 0));
    return g;
  }
  scene.add(pavGroup(pav, 0));
  for (const ib of isleBuilds) {
    scene.add(pavGroup(ib.pav, ib.y));
    if (ib.trees.length) { const tg = THEMES[ib.L].trees(ib.trees, R); tg.position.y = ib.y; scene.add(tg); ib.trees.forEach(t => colliders.push({x: t.x, z: t.z, r: 0.5 * t.s})); }
  }
  buildJumpPads();
  for (let L = 1; L <= 4; L++) { const list = trees.filter(t => t.L === L); if (list.length) scene.add(THEMES[L].trees(list, R)); }
  const hubTrees = trees.filter(t => !t.L);
  if (A['tree-round'] && A['tree-pine']) {
    const hr = fitHeight('tree-round', 4.6), hp = fitHeight('tree-pine', 5.2);
    scene.add(instanceProp('tree-round', hubTrees.filter((t, i) => i % 3).map(t => ({x: t.x, z: t.z, ry: t.x * 3, sx: hr * t.s}))));
    scene.add(instanceProp('tree-pine', hubTrees.filter((t, i) => !(i % 3)).map(t => ({x: t.x, z: t.z, ry: t.z * 3, sx: hp * t.s}))));
  } else {
  scene.add(instanced(new THREE.CylinderGeometry(0.22, 0.3, 1.6, 8), hubTrees.map(t => ({x: t.x, y: 0.8 * t.s, z: t.z, s: [t.s, t.s, t.s]})), '#8a5a35', 0.08));
  scene.add(instanced(new THREE.IcosahedronGeometry(1.3, 0), hubTrees.map(t => ({x: t.x, y: 2.3 * t.s, z: t.z, ry: t.x, s: [t.s, t.s * 1.1, t.s], c: ['#3fae5a', '#4cc06a', '#2f9a52'][Math.abs(Math.round(t.x * 7)) % 3]})), null, 0.06));
  }
  trees.forEach(t => colliders.push({x: t.x, z: t.z, r: 0.5 * t.s}));
  // each level island's landmarks: a great tree, a temple peak, a pagoda, a palace; a gateway over each entrance
  for (const isle of islands) { const th = THEMES[isle.L].landmarks(isle, R, freeGround); scene.add(th.group); colliders.push(...th.colliders); th.group.traverse(o => { if (o.userData.animate) themeAnim.push(o); }); }

  buildHomeIsland();
  buildToolLibrary();
  addPad(-6, 15, true, 'Hub');
  buildPads();

  // ground details (tufts, flowers, rocks, bushes) and dirt paths from the hub plaza to each bridge
  const paths = [];
  for (const b of walk.bridges) {
    const ux = Math.sin(b.ang), uz = Math.cos(b.ang), sx = b.cx - ux * b.hl, sz = b.cz - uz * b.hl, ex = b.cx + ux * b.hl, ez = b.cz + uz * b.hl;
    paths.push({x1: ux * 14.6, z1: uz * 14.6, x2: sx + ux * 0.6, z2: sz + uz * 0.6, w: 4.5}, {x1: ex - ux * 0.6, z1: ez - uz * 0.6, x2: ex + ux * 9, z2: ez + uz * 9, w: 4.5});
  }
  bigIslands.forEach(b => { b.home = !!walk.discs.find(d => d.home && d.x === b.x && d.z === b.z); });
  world = dressWorld(scene, bigIslands, freeGround, R, walk.bridges.map(b => ({x1: b.cx - Math.sin(b.ang) * b.hl, z1: b.cz - Math.cos(b.ang) * b.hl, x2: b.cx + Math.sin(b.ang) * b.hl, z2: b.cz + Math.cos(b.ang) * b.hl})));
  wet.push(...world.wet);
  const dec = scatterDecor(walk.discs.filter(d => !d.home && !d.small), freeGround, R, paths);
  scene.add(dec.group); colliders.push(...dec.colliders);
  for (const ib of isleBuilds) { const dd = scatterDecor([ib.disc], freeGround, R, []); dd.group.position.y = ib.y; scene.add(dd.group); colliders.push(...dd.colliders); }
  wildlife = makeWildlife(scene, walk.discs.filter(d => !d.home && !d.small), freeGround, R);
  fliers = makeSkyFliers(scene, R);   // jets, airliners, dragons, eagles, gulls, parrots, geese, balloons

  // floating maths symbols (the cloud sea is in islands.js)
  const SYM = ['π', '√', 'Σ', 'x²', '÷', '∞', '%', '=', '+', 'θ', '△', '½'];
  for (let k = 0; k < 28; k++) {
    const s = textSprite([{text: SYM[k % SYM.length], size: 90, color: ['#ffc83a', '#ffffff', '#8fb0ff'][k % 3]}], {bg: false, height: 3 + R() * 3});
    const a = R() * Math.PI * 2, rr = 30 + R() * 200; s.position.set(Math.cos(a) * rr, 12 + R() * 30, Math.sin(a) * rr); s.userData.bob = R() * 6; scene.add(s); floaters.push(s);
  }
}
const sound = makeSound();
let clouds = null, wildlife = null, world = null, fliers = null; const floaters = [], wet = [];
/* true when nothing stands at (x, z): no plaza, town, station, collider, warp pad or bridge entrance within pad */
function freeGround(x, z, pad = 0) {
  if (Math.hypot(x, z) < 16 + pad) return false;
  for (const p of wet) { const dx = p.x2 - p.x1, dz = p.z2 - p.z1, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - p.x1) * dx + (z - p.z1) * dz) / L2)); if (Math.hypot(x - p.x1 - dx * t, z - p.z1 - dz * t) < p.w / 2 + pad) return false; }
  for (const tv of townViews) if ((x - tv.x) ** 2 + (z - tv.z) ** 2 < (12.5 + pad) ** 2) return false;
  for (const c of colliders) if ((x - c.x) ** 2 + (z - c.z) ** 2 < (c.r + 0.6 + pad) ** 2) return false;
  for (const it of interact) if ((x - it.x) ** 2 + (z - it.z) ** 2 < (it.r + pad) ** 2) return false;
  for (const b of walk.bridges) {
    const dx = x - b.cx, dz = z - b.cz, c = Math.cos(b.ang), s = Math.sin(b.ang);
    if (Math.abs(dx * s + dz * c) <= b.hl + 10 && Math.abs(dx * c - dz * s) <= b.hw + 3 + pad) return false;
  }
  return true;
}

function gymHue(g) { return hashStr(g.id) % 360; }
function expertFor(g) { const h = hashStr('expert:' + g.id), cfg = AV.randomCfg('expert:' + g.id), nm = NAMES[cfg.sex], leader = LEADERS[g.id]; return {name: leader ? leader.name : nm[(h >>> 4) % nm.length], cfg, leader}; }
/* the face in the gym and quiz panels: the leader's rendered portrait, or the old 2D avatar */
function coachFace(gv) { return gv.portrait ? '<img class="lportrait" src="' + gv.portrait + '" alt="' + esc(gv.info.name) + '">' : AV.svg(gv.info.cfg, {bust: true, label: gv.info.name}); }

function buildTown(t, tx, tz, L, pav, y = 0) {
  const hue = (hashStr(t.id) % 360) / 360;
  pav.plaza.push({x: tx, y: 0.02, z: tz, c: new THREE.Color(THEMES[L].plaza).offsetHSL((hue - 0.5) * 0.04, 0, (hue - 0.5) * 0.04).getStyle()});
  pav.sign.push({x: tx, y: 2, z: tz, ry: Math.atan2(-tx, -tz) + Math.PI / 2});
  colliders.push({x: tx, z: tz, r: 0.5});
  const detail = new THREE.Group(); detail.position.y = y; scene.add(detail);   // everything in the town (leaders, signs, kiosks) rides at the isle's height
  const tv = {t, x: tx, z: tz, y, detail, gyms: [], sign: null};
  const k = t.gyms.length;
  t.gyms.forEach((g, j) => {
    g.town = t;
    const a = (j / k) * Math.PI * 2 + Math.PI / Math.max(2, k), gx = tx + Math.cos(a) * 7.6, gz = tz + Math.sin(a) * 7.6;
    const ry = Math.atan2(tx - gx, tz - gz);
    const leader = LEADERS[g.id], col = leader ? leader.pal[0] : new THREE.Color().setHSL(gymHue(g) / 360, 0.7, 0.58).getStyle();
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const ox = sx * 1.05, oz = sz * 1.05, c = Math.cos(ry), s = Math.sin(ry);
      pav.pillar.push({x: gx + ox * c + oz * s, y: 1.6, z: gz - ox * s + oz * c});
    });
    pav.roof.push({x: gx, y: 3.5, z: gz, ry: ry + Math.PI / 4, c: col});
    pav.base.push({x: gx, y: 0.15, z: gz, ry: ry + Math.PI / 4}); pav.gyms.push({x: gx, z: gz, ry, c: THEMES[L].roof(hashStr(g.id)), L});   // roof in the island's own colours
    colliders.push({x: gx, z: gz, r: 1.7});
    const ex = tx + Math.cos(a) * 5.2, ez = tz + Math.sin(a) * 5.2, info = expertFor(g);
    const gv = {g, x: ex, z: ez, ry, info, col, char: null, marker: null, hasBank: !!BANKS[g.id], gx, gz};
    tv.gyms.push(gv); gymIndex[g.id] = gv;
    colliders.push({x: ex, z: ez, r: 0.45});
    interact.push({kind: 'gym', gv, x: ex, z: ez, r: 2.6});
    gv.pad = addPad(tx + Math.cos(a) * 3, tz + Math.sin(a) * 3, false, '', gv, y);
    if (leader) dressGym(leader, gv, detail, THEMES[L].garland);   // the gym's makeover in its leader's theme
  });
  buildTownTools(tv); townViews.push(tv);
  refreshTown(tv);
}
function refreshTown(tv) {
  const have = tv.gyms.filter(gv => prog.badges[gv.g.id]).length;
  if (tv.sign) { tv.detail.remove(tv.sign); disposeSprite(tv.sign); }
  tv.sign = textSprite([{text: tv.t.name, size: 46}, {text: 'Chapter ' + tv.t.chNo + ' · 🏅 ' + have + '/' + tv.gyms.length, size: 30, color: have === tv.gyms.length ? '#9cf0b0' : '#ffe08a', bold: false}], {height: 1.25});
  tv.sign.position.set(tv.x, 4.7, tv.z); tv.detail.add(tv.sign);
  tv.gyms.forEach(gv => {
    if (gv.marker) { tv.detail.remove(gv.marker); disposeSprite(gv.marker); }
    const badge = prog.badges[gv.g.id];
    gv.marker = textSprite([{text: !gv.hasBank ? '🔒' : badge ? '🏅' : '❗', size: 64}], {bg: false, height: 0.9});
    gv.marker.position.set(gv.x, 2.75, gv.z); tv.detail.add(gv.marker);
  });
}
function cullTowns() {
  for (const tv of townViews) {
    const near = (tv.x - player.pos.x) ** 2 + (tv.z - player.pos.z) ** 2 < 75 * 75;
    tv.detail.visible = near;
    if (near) tv.gyms.forEach(gv => {
      if (!gv.char && gv.info.leader) {   // generated leader model, loaded the first time the town is near
        gv.char = new THREE.Group(); gv.char.userData.animate = () => {}; gv.char.position.set(gv.x, 0, gv.z); gv.char.rotation.y = gv.ry; tv.detail.add(gv.char);   // generated models face +z
        const holder = gv.char;
        leaderModel(gv.info.leader).then(m => {
          if (!m) { const c = buildCharacter(gv.info.cfg); holder.add(c); holder.userData.animate = c.userData.animate; return; }
          holder.add(m); holder.userData.animate = m.userData.animate; holder.userData.greet = m.userData.greet;
          try { gv.portrait = portrait(renderer, gv.info.leader, m); } catch (e) {}
        });
      }
      if (!gv.char) { gv.char = buildCharacter(gv.info.cfg); gv.char.position.set(gv.x, 0, gv.z); gv.char.rotation.y = gv.ry + Math.PI; tv.detail.add(gv.char); gv.char.traverse(o => { o.castShadow = false; }); }
    });
  }
}

/* ---------------- characters ---------------- */
const wear = loadWear();   // things to wear: what this player owns and has on (wear.js)
/* everyone is a 3D student; the old code-built avatar was removed on 18 Dec 2026 and is only a backup for when the
   student models could not be downloaded, so nobody is left without a body */
function makeChar(cfg) { return (hasStudents() && modelCharacter(cfg && cfg.sex)) || buildCharacter(cfg); }

/* ---------------- player and camera ---------------- */
const player = {pos: new THREE.Vector3(0, 0, 18), vel: new THREE.Vector3(), ry: Math.PI, speed: 0, air: false, safe: new THREE.Vector3(0, 0, 18), char: null, tag: null, bubble: null, bubbleT: 0, waveT: 0};
const cam = {yaw: 0, pitch: 0.38, dist: 9, focus: null, target: new THREE.Vector3()};
const keys = {};
let busy = false;   // a panel is open: no walking

addEventListener('keydown', e => {
  if (e.target && /input|select|textarea/i.test(e.target.tagName)) return;
  if (e.key === 'Escape') { if (toolOpen) closeTool(); else if (build) exitBuild(); else if (wardrobe) closeWardrobe(); else if (stable) closeStable(); else closeAll(); return; }
  if (build) { if (e.code === 'KeyR') { build.rot = (build.rot + 1) % 4; ghostAt(); } if (e.code === 'KeyB') exitBuild(); return; }
  if (wardrobe) { if (e.code === 'KeyC') closeWardrobe(); return; }
  if (stable) return;
  if (busy) return;
  keys[e.code] = true;
  if (e.code === 'KeyE') doAction('E');
  if (e.code === 'KeyF') doAction('F');
  if (e.code === 'KeyM') toggleMap();
  if (e.code === 'KeyB') $('#bIsland').click();
  if (e.code === 'KeyC') $('#bWear').click();
  if (e.code === 'KeyR') toggleRide();
  if (e.code === 'KeyV') { if (nearPlayer) visit(nearPlayer); else openIsles(); }
  if (/^Digit[1-4]$/.test(e.code)) emote(+e.code.slice(5) - 1);
  if (/^Digit[5-9]$/.test(e.code)) doMove(MOVES[+e.code.slice(5) - 5]);
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

// camera drag (mouse or touch on the right half)
let drag = null;
canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && e.clientX < innerWidth * 0.4) return; drag = {id: e.pointerId, x: e.clientX, y: e.clientY}; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => {
  if (!drag || drag.id !== e.pointerId) return;
  cam.yaw -= (e.clientX - drag.x) * 0.006; cam.pitch = Math.max(-0.1, Math.min(1.25, cam.pitch + (e.clientY - drag.y) * 0.005));
  drag.x = e.clientX; drag.y = e.clientY;
});
canvas.addEventListener('pointerup', () => { drag = null; });
canvas.addEventListener('wheel', e => { if (build && cam.focus) { cam.focus.dist = Math.max(16, Math.min(80, cam.focus.dist + Math.sign(e.deltaY) * 4)); e.preventDefault(); return; } cam.dist = Math.max(4, Math.min(18, cam.dist + Math.sign(e.deltaY) * 0.8)); e.preventDefault(); }, {passive: false});

// touch joystick
const joy = {x: 0, y: 0, id: null};
const joyEl = $('#joy'), knob = $('#joy i');
joyEl.addEventListener('pointerdown', e => { joy.id = e.pointerId; joyEl.setPointerCapture(e.pointerId); joyMove(e); });
joyEl.addEventListener('pointermove', e => { if (joy.id === e.pointerId) joyMove(e); });
joyEl.addEventListener('pointerup', () => { joy.id = null; joy.x = joy.y = 0; knob.style.transform = ''; });
function joyMove(e) {
  const r = joyEl.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let x = (e.clientX - cx) / (r.width / 2), y = (e.clientY - cy) / (r.height / 2); const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
  joy.x = x; joy.y = y; knob.style.transform = `translate(${x * 34}px, ${y * 34}px)`;
}
$('#bJump').onclick = () => { keys.jumpTap = true; };
$('#bJump').addEventListener('pointerdown', () => { keys.rise = true; });   // held down on a flying mount: climb
for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) $('#bJump').addEventListener(ev, () => { keys.rise = false; });
$('#bAct').onclick = () => doAction('E');
$('#bDuel').onclick = () => doAction('F');
$('#bMap').onclick = () => toggleMap();
$('#mini').onclick = () => toggleMap();
$('#bHome').onclick = () => { try { net && net.close(); } catch (e) {} location.href = 'index.html#me'; };   // My profile: badges, coins, class code (the 2D map is gone)
$('#emotes').addEventListener('click', e => { const b = e.target.closest('[data-e]'); if (b) emote(+b.dataset.e); });
/* the 💃 moves menu: five animations (poses.js MOVES), also on keys 5-9 */
$('#moves').innerHTML = MOVES.map((k, i) => '<button data-m="' + k + '" title="Key ' + (i + 5) + '">' + POSES[k].icon + ' <span>' + POSES[k].label + '</span></button>').join('');
$('#bMoves').onclick = e => { e.stopPropagation(); $('#moves').hidden = !$('#moves').hidden; };
$('#moves').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) { doMove(b.dataset.m); $('#moves').hidden = true; } });
addEventListener('pointerdown', e => { if (!e.target.closest('#moves, #bMoves')) $('#moves').hidden = true; });

function updatePlayer(dt) {
  let ix = 0, iz = 0;
  if (!busy) {
    if (keys.KeyW || keys.ArrowUp) iz -= 1; if (keys.KeyS || keys.ArrowDown) iz += 1;
    if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1;
    ix += joy.x; iz += joy.y;
  }
  const m = Math.min(1, Math.hypot(ix, iz));
  // running is the normal pace; Shift (or the stick pushed right out) sprints
  const sprint = keys.ShiftLeft || keys.ShiftRight || Math.hypot(joy.x, joy.y) > 0.92;
  const sp = m * (riding ? riding.def.speed * (sprint ? 1.15 : 1) : sprint ? 14 : 10.5);   // a mount runs faster
  let mx = 0, mz = 0;
  if (m > 0.05) {
    const a = Math.atan2(ix, iz) + cam.yaw;   // camera-relative
    mx = Math.sin(a) * sp; mz = Math.cos(a) * sp;
    let d = Math.atan2(mx, mz) - player.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); player.ry += d * Math.min(1, dt * 12);
  }
  const p = player.pos;
  const nx = p.x + mx * dt, nz = p.z + mz * dt;
  const hit = c => (nx2 - c.x) ** 2 + (nz2 - c.z) ** 2 < (c.r + 0.45) ** 2; let nx2 = 0, nz2 = 0;
  const high = riding && riding.def.fly && p.y - (groundAt(p.x, p.z) ?? -99) > 2.2;   // flying over the trees and roofs
  const tryMove = (x, z) => { nx2 = x; nz2 = z; return !blocked(x, z) && (high || (!colliders.some(hit) && !(home && home.colliders.some(hit)))); };
  if (player.fly) { p.x += player.fly.vx * dt; p.z += player.fly.vz * dt; player.fly.t -= dt; }   // bouncing between isles: the arc steers, not the keys
  else if (tryMove(nx, nz)) { p.x = nx; p.z = nz; } else if (tryMove(nx, p.z)) p.x = nx; else if (tryMove(p.x, nz)) p.z = nz;
  // gravity and jumping
  const gy = groundAt(p.x, p.z);
  if ((keys.Space || keys.jumpTap) && !player.air && !busy) { player.vel.y = 9.5; player.air = true; }
  keys.jumpTap = false;
  if (riding && riding.def.fly && !player.fly) {   // a flying mount: hold Space to climb, let go to glide down slowly
    if ((keys.Space || keys.rise) && !busy && p.y < 42) { player.vel.y = Math.min(7, Math.max(player.vel.y, 0) + 30 * dt); player.air = true; }
    player.vel.y -= 24 * dt; if (player.vel.y < -3.5) player.vel.y = -3.5;
  } else player.vel.y -= 24 * dt;
  p.y += player.vel.y * dt;
  if (gy !== null && p.y <= gy && player.vel.y <= 0 && p.y > gy - 1.2) { p.y = gy; player.vel.y = 0; player.air = false; player.safe.copy(p); if (player.fly) { player.fly = null; burst(p.x, p.y + 0.3, p.z); } }
  else if (gy === null || p.y > gy + 0.01) player.air = true;
  if (player.fly && player.fly.t < -1.5) player.fly = null;   // never stuck in a bounce
  checkBounce();
  if (p.y < -45) {   // fell off an island: float back
    p.copy(player.safe); const back = new THREE.Vector3(-p.x, 0, -p.z).normalize().multiplyScalar(1.5); p.add(back); player.vel.set(0, 0, 0);
    toast('Whoosh! A cloud carried you back.');
  }
  player.speed = player.air ? 0 : Math.hypot(p.x - (player.lastX ?? p.x), p.z - (player.lastZ ?? p.z)) / Math.max(dt, 1e-4);
  player.lastX = p.x; player.lastZ = p.z;
  player.char.position.copy(p); player.char.rotation.y = player.ry;
  if (riding) rideFrame(player, riding, dt);
  else player.char.userData.animate(dt, player.speed, player.air);
  if (player.pose && (player.speed > 0.5 || player.air)) endPose(player); else stepPose(player, dt);
  if (player.waveT > 0) { player.waveT -= dt; player.char.userData.wave(player.waveT); }
}

const tmpV = new THREE.Vector3();
function updateCamera(dt) {
  const ov = window.__gqCam; if (ov) { camera.position.set(ov[0], ov[1], ov[2]); camera.lookAt(ov[3], ov[4], ov[5]); sky.position.copy(camera.position); return; }   // test hook: a fixed camera for screenshots
  let tgt, dist = cam.dist, pitch = cam.pitch;
  if (cam.focus) { tgt = tmpV.set(cam.focus.x, 2.2, cam.focus.z); dist = cam.focus.dist; pitch = Math.max(pitch, cam.focus.pitch || 0.45); }
  else tgt = tmpV.set(player.pos.x, player.pos.y + 1.7, player.pos.z);
  cam.target.lerp(tgt, Math.min(1, dt * (cam.focus ? 4 : 10)));
  const cx = cam.target.x + Math.sin(cam.yaw) * Math.cos(pitch) * dist, cz = cam.target.z + Math.cos(cam.yaw) * Math.cos(pitch) * dist, cy = cam.target.y + Math.sin(pitch) * dist;
  camera.position.lerp(new THREE.Vector3(cx, Math.max(cy, cam.target.y - 1), cz), Math.min(1, dt * 8));
  camera.lookAt(cam.target);
  sky.position.copy(camera.position);
  sun.position.set(player.pos.x + SUN_DIR.x * 90, SUN_DIR.y * 90, player.pos.z + SUN_DIR.z * 90); sun.target.position.set(player.pos.x, 0, player.pos.z);
}

/* ---------------- interactions ---------------- */
let near = null, nearPlayer = null;
function findNear() {
  near = null; nearPlayer = null; let best = 1e9;
  for (const it of interact) { const d = (it.x - player.pos.x) ** 2 + (it.z - player.pos.z) ** 2; if (d < it.r * it.r && d < best) { best = d; near = it; } }
  let bp = 3.2 * 3.2;
  for (const rp of remotes.values()) { if (!rp.char.visible) continue; const d = (rp.pos.x - player.pos.x) ** 2 + (rp.pos.z - player.pos.z) ** 2; if (d < bp) { bp = d; nearPlayer = rp; } }
  const pr = $('#prompt'); let html = '';
  if (!busy) {
    if (near && near.kind === 'gym') { const g = near.gv.g; html += '<span><kbd>E</kbd> ' + (near.gv.hasBank ? 'Challenge ' + esc(near.gv.info.name) + ': ' : 'Coming soon: ') + esc(g.name) + '</span>'; }
    if (near && near.kind === 'station') html += '<span><kbd>E</kbd> Use the ' + esc(near.st.name) + '</span>';
    if (near && near.kind === 'warp') html += '<span><kbd>E</kbd> ✨ Warp to any gym</span>';
    if (near && near.kind === 'tool') html += '<span><kbd>E</kbd> ' + near.tool.icon + ' Use ' + esc(near.tool.name) + '</span>';
    if (near && near.kind === 'library') html += '<span><kbd>E</kbd> 🧰 Open the Maths Tool Library</span>';
    if (near && near.kind === 'home') html += '<span><kbd>E</kbd> 🏡 Go to my island</span>';
    if (nearPlayer) html += '<span><kbd>F</kbd> Duel ' + esc(nearPlayer.name) + '</span><span><kbd>V</kbd> Visit ' + esc(nearPlayer.name) + '\'s island</span>';
    else if (homeOwner === 'me' && home && onHome() && !near) html += '<span><kbd>B</kbd> 🔨 Build on your island</span>';
  }
  pr.innerHTML = html; pr.hidden = !html;
  $('#bAct').hidden = !near || busy; $('#bDuel').hidden = !nearPlayer || busy;
}
function doAction(k) {
  if (busy) return;
  if (k === 'E' && near) { if (near.kind === 'gym') openGym(near.gv); else if (near.kind === 'warp') openWarp(); else if (near.kind === 'home') goHome(); else if (near.kind === 'tool') openTool(near.tool); else if (near.kind === 'library') openLibrary(); else openStation(near.st); }
  if (k === 'F' && nearPlayer) challenge(nearPlayer);
}
const panel = $('#panel');
function setBusy(b) { busy = b; for (const k in keys) keys[k] = false; document.body.classList.toggle('busy', b); findNear(); }
let activeStation = null, activeQuiz = null;
function closeAll() {
  if (activeQuiz) return;   // the quiz has its own leave button
  if (build) { exitBuild(); return; }
  if (wardrobe) { closeWardrobe(); return; }
  if ($('#bigmap').hidden === false) { toggleMap(); return; }
  if (!panel.hidden) { panel.hidden = true; panel.innerHTML = ''; activeStation = null; cam.focus = null; stations.forEach(o => o.label.visible = true); setBusy(false); }
}

/* ---------------- manipulative stations ---------------- */
function openStation(st) {
  activeStation = st; setBusy(true); stations.forEach(o => o.label.visible = o !== st);
  cam.focus = {x: st.x, z: st.z, dist: st.cam.dist, pitch: st.cam.pitch};
  cam.yaw = Math.atan2(player.pos.x - st.x, player.pos.z - st.z);
  const draw = () => {
    panel.hidden = false; panel.className = 'panel station';
    panel.innerHTML = '<div class="phead"><h2>' + st.icon + ' ' + esc(st.name) + '</h2><button class="x" aria-label="Close">✕</button></div><div class="pbody">' + st.panel() + '</div><p class="hint">Drag the scene to look around. Esc to leave.</p>';
    panel.querySelector('.x').onclick = closeAll;
    st.bind(panel, api);
  };
  const api = {reward(text) { stats.stars++; save('gq.w3d.stats.v1', stats); hud(); toast('⭐ +1 star: ' + text); burst(st.x, 3, st.z); }, toast, redraw: () => { if (activeStation === st) draw(); }};
  draw();
}

/* ---------------- gym challenges ---------------- */
function drawMix(list, n, nWord) { const w = shuffle(list.filter(q => q.word)).slice(0, nWord); return w.concat(shuffle(list.filter(q => !q.word)).slice(0, n - w.length)); }
function pickQuiz(bank, level) {
  const typed = bank.every(q => q.t === 'blank');
  if (!typed && level === 2) return shuffle(drawMix(bank.filter(q => q.t === 'mcq'), 5, 1).concat(drawMix(bank.filter(q => q.t === 'blank'), 5, 2)));
  return shuffle(drawMix(bank, 10, 3));
}
function firstName() { return profile.name.split(' ')[0]; }
function openGym(gv) {
  const g = gv.g; setBusy(true);
  if (gv.char && gv.char.userData.greet) gv.char.userData.greet();   // the leader's own greeting move, then their ready pose
  cam.focus = {x: gv.x, z: gv.z, dist: 6};
  const tv0 = townViews.find(tv => tv.t === g.town); if (tv0) cam.yaw = Math.atan2(tv0.x - gv.x, tv0.z - gv.z) + 0.75;   // off to one side, so a player standing in front does not hide the expert
  panel.hidden = false; panel.className = 'panel gym';
  const badge = prog.badges[g.id], best = prog.best[g.id];
  const say = gv.info.leader ? gv.info.leader.line : PER ? PER.say(g.id, 'greet', 'w3d', firstName()) : 'Ready for my challenge?';
  panel.innerHTML = '<div class="phead"><h2>' + esc(g.name) + '</h2><button class="x" aria-label="Close">✕</button></div>' +
    '<div class="coach"><div class="cav">' + coachFace(gv) + '</div><div class="say"><small>' + esc(gv.info.name) + ' · ' + esc(gv.info.leader ? gv.info.leader.title : 'Gym expert') + '</small>' + esc(say) + '</div></div>' +
    '<div class="pbody"><p class="lead">' + esc(g.town.name) + ' town · ' + LEVELS[g.town.level] + '</p>' +
    (gv.hasBank ? '<p>Answer <b>all 10</b> questions right to earn this gym\'s badge.</p><div class="calc">' + (badge ? '🏅 Badge earned' : '❗ No badge yet') + (best != null ? ' · Best score ' + best + '/10' : '') + '</div><button class="btn primary wide" id="gStart">' + (badge ? 'Play again' : 'Start the challenge') + '</button>'
      : '<p>This gym\'s questions are still being written. Try another gym in this town.</p>') + '</div>';
  panel.querySelector('.x').onclick = closeAll;
  panel.querySelector('#gStart')?.addEventListener('click', () => startGymQuiz(gv));
}
function startGymQuiz(gv) {
  const g = gv.g, items = pickQuiz(BANKS[g.id], g.town.level), seed = Math.random().toString(36).slice(2), said = {};
  activeQuiz = runQuiz({
    root: panel, title: g.name, items,
    coach: {name: gv.info.name, svg: coachFace(gv), line: (kind, i) => said[kind + i] || (said[kind + i] = PER ? PER.say(g.id, kind, seed + ':' + i, firstName()) : '')},
    onDone: (results) => { activeQuiz = null; gymResult(gv, items, results); },
    onQuit: () => { activeQuiz = null; panel.hidden = true; cam.focus = null; setBusy(false); }
  });
}
function gymResult(gv, items, results) {
  const g = gv.g, n = items.length, score = results.filter(r => r && r.ok).length, passed = score === n, first = passed && !prog.badges[g.id];
  prog.attempts[g.id] = (prog.attempts[g.id] || 0) + 1; prog.best[g.id] = Math.max(prog.best[g.id] || 0, score);
  if (first) prog.badges[g.id] = {at: Date.now(), score};
  save(progKey(), prog);
  let coin = null;
  if (!guest) {
    if (window.GQCoins) coin = GQCoins.quiz(g.id, score, n);
    sendClass(g, items, results, score, n, passed, coin);
    if (first && BE) BE.score({name: profile.name, stream: profile.stream, level: profile.level, gyms: Object.keys(prog.badges), avatar: profile.char});
  }
  refreshTown(townViews.find(tv => tv.t === g.town)); hud();
  panel.hidden = false; panel.className = 'panel gym';
  const rev = items.map((q, i) => { const r = results[i]; return '<div class="rv' + (r.ok ? '' : ' no') + '"><b>' + (r.ok ? '✅' : '❌') + ' Q' + (i + 1) + '.</b> ' + rich(q.q) + (r.ok ? '' : '<br><b>Answer:</b> ' + (q.t === 'mcq' ? rich(q.opts[q.a]) : rich('$' + (+q.a) + '$')) + (q.w ? '<br>' + rich(q.w) : '')) + '</div>'; }).join('');
  panel.innerHTML = '<div class="phead"><h2>' + (passed ? (first ? '🏅 Badge earned!' : '🌟 Perfect again!') : 'So close!') + '</h2><button class="x" aria-label="Close">✕</button></div>' +
    '<div class="pbody"><div class="bigscore">' + score + '/' + n + '</div><p class="lead">' + (passed ? 'All ' + n + ' right in the ' + esc(g.name) + ' gym.' : 'You need all ' + n + ' right for the badge. Study the answers and try a fresh set.') + '</p>' +
    (coin && coin.coins ? '<div class="calc good">🪙 +' + coin.coins + ' coins</div>' : '') +
    '<div class="row"><button class="btn" id="rBack">Back to the world</button><button class="btn primary" id="rAgain">' + (passed ? 'Play again' : 'Try again') + '</button></div><h3>Review</h3><div class="review">' + rev + '</div></div>';
  panel.querySelector('.x').onclick = closeAll; panel.querySelector('#rBack').onclick = closeAll;
  panel.querySelector('#rAgain').onclick = () => startGymQuiz(gv);
  if (passed) { burst(gv.x, 3, gv.z); toast(first ? '🏅 New badge: ' + g.name : 'Perfect!'); emoteSelf('🏅'); }
  playPose(passed); if (gv.char && gv.char.userData.greet) gv.char.userData.greet();
}
function sendClass(g, items, results, score, n, passed, coin) {
  if (!window.GQClass || !profile.classCode) return;
  const right = [], wrong = [];
  items.forEach((q, i) => { const r = results[i]; if (!r) return; if (r.ok) right.push(q.id); else wrong.push({id: q.id, q: String(q.q).slice(0, 400), a: (q.t === 'mcq' ? String(q.opts[q.a]) : String(+q.a)).slice(0, 120), g: String(r.shown ?? '').slice(0, 60)}); });
  const all = WORLD.continents.find(c => c.stream === profile.stream).towns.filter(t => t.level <= profile.level).reduce((a, t) => a + t.gyms.length, 0);
  GQClass.result({classCode: profile.classCode, name: profile.name, stream: profile.stream, level: profile.level, gymsTotal: all, gym: g.id, gymName: g.name, town: g.town.name, lv: g.town.level, ord: 0, score, total: n, passed, badges: Object.keys(prog.badges).length, coins: coin ? coin.coins : 0, coinTotal: window.GQCoins ? GQCoins.earned() : 0, wrong, right, via: '3d'});
}

/* ---------------- effects ---------------- */
const bursts = [];
function burst(x, y, z) {
  const geo = new THREE.OctahedronGeometry(0.15), cols = ['#ffc83a', '#5b7cff', '#e5384a', '#1fa84f', '#ffffff'];
  for (let i = 0; i < 40; i++) {
    const m = new THREE.Mesh(geo, toon(cols[i % 5])); m.position.set(x, y, z);
    m.userData.v = new THREE.Vector3((Math.random() - 0.5) * 8, 4 + Math.random() * 6, (Math.random() - 0.5) * 8); m.userData.t = 1.6;
    scene.add(m); bursts.push(m);
  }
}
function updateBursts(dt) {
  for (let i = bursts.length - 1; i >= 0; i--) {
    const m = bursts[i]; m.userData.t -= dt; m.userData.v.y -= 14 * dt; m.position.addScaledVector(m.userData.v, dt); m.rotation.x += dt * 5;
    if (m.userData.t <= 0) { scene.remove(m); bursts.splice(i, 1); }
  }
}
function wrapLines(text, max = 24, rows = 3) {
  const out = []; let line = '';
  for (const w of String(text).split(' ')) {
    if ((line + ' ' + w).trim().length > max && line) { out.push(line); line = w; } else line = (line + ' ' + w).trim();
    while (line.length > max) { out.push(line.slice(0, max)); line = line.slice(max); }
  }
  if (line) out.push(line);
  if (out.length > rows) { out.length = rows; out[rows - 1] = out[rows - 1].slice(0, max - 1) + '…'; }
  return out;
}
/* win / lose poses (poses.js): played on your character after a duel or a gym challenge, and shown to the other players */
function playPose(win) { const name = pickPose(win); player.pose = {name, t: 0}; net && net.send({t: 'pose', k: name}); return POSES[name].label; }
let lastMove = 0;
function doMove(name) {   // play one of the 💃 moves on your character (walking stops it) and show it to the other players
  if (!POSES[name] || busy || !player.char || performance.now() - lastMove < 600) return; lastMove = performance.now();
  if (riding) hopOff(true);
  if (player.pose) endPose(player);
  player.pose = {name, t: 0, snd: sound.move(name, player.pos.x, player.pos.y + 1, player.pos.z)}; net && net.send({t: 'pose', k: name});
}
function stepPose(h, dt) {
  if (!h.pose || !h.char || !h.char.userData.pose) return;
  h.pose.t += dt; const P = POSES[h.pose.name];
  if (!P || h.pose.t >= P.dur) return endPose(h);
  const c = poseFrame(h.pose.name, h.pose.t); h.char.userData.pose(c);
  if (h === player && c.drift) {   // the moonwalk: glide backwards, but only onto open ground (never off an edge, into water or a wall)
    const p = player.pos, d = c.drift * dt, nx = p.x - Math.sin(player.ry) * d, nz = p.z - Math.cos(player.ry) * d;
    if (groundAt(nx, nz) !== null && !blocked(nx, nz) && !colliders.some(o => (nx - o.x) ** 2 + (nz - o.z) ** 2 < (o.r + 0.4) ** 2)) {
      p.x = nx; p.z = nz; player.lastX = nx; player.lastZ = nz; player.char.position.copy(p);   // lastX/Z too, so the glide is not taken for walking
    }
  }
}
function endPose(h) { if (h.char && h.char.userData.pose) h.char.userData.pose(poseFrame('', 0)); if (h.pose && h.pose.snd) h.pose.snd.stop(); h.pose = null; }
function setBubble(holder, text, secs = 3) {
  if (holder.bubble) { holder.char.remove(holder.bubble); disposeSprite(holder.bubble); }
  const lines = wrapLines(text);
  holder.bubble = textSprite(lines.map(t => ({text: t, size: 40, color: '#1b1f4b'})), {bg: '#fffdf8', border: '#1b1f4b', height: 0.2 + 0.42 * lines.length});
  holder.bubble.position.y = 2.95 + 0.2 * lines.length; holder.char.add(holder.bubble); holder.bubbleT = secs;
}
function emoteSelf(text) { setBubble(player, text); }
let lastEmote = 0;
function emote(i) {
  if (performance.now() - lastEmote < 1200) return; lastEmote = performance.now();
  setBubble(player, EMOTES[i]); if (i === 0) player.waveT = 1.2;
  net && net.send({t: 'emo', k: i});
}

/* ---------------- multiplayer ---------------- */
let net = null, cloud = null; const remotes = new Map();
function nameTag(name, lv, wins, color = '#fff') {
  return textSprite([{text: name, size: 40, color}, {text: 'Sec ' + lv + (wins ? ' · 🏆 ' + wins : ''), size: 28, color: '#ffe08a', bold: false}], {height: 0.62});
}
function startNet() {
  const server = params.get('server') || (window.GQ_CONFIG && GQ_CONFIG.WORLD_SERVER) || '';
  const room = params.get('room') || profile.classCode || 'public-' + profile.stream;
  net = new Net(room, server);
  cloud = guest ? null : cloudIsles(server, net.room);   // class rooms only: islands saved for offline visits
  net.on('s', m => {
    let rp = remotes.get(m.from);
    const name = cleanName(m.n), lv = num(m.lv, 1, 4, 1), wins = num(m.w, 0, 9999, 0);
    if (!rp) {
      const cfg = m.c && typeof m.c === 'object' ? {sex: m.c.sex === 'F' ? 'F' : 'M', outfit: num(m.c.outfit, 0, 2), hair: num(m.c.hair, 0, 15), acc: num(m.c.acc, -1, 9, -1), skin: num(m.c.skin, 0, 4, 1), hairc: num(m.c.hairc, 0, 6)} : AV.randomCfg(name);
      rp = {id: m.from, name, lv, wins: -1, wk: '', char: makeChar(cfg), pos: new THREE.Vector3(), tpos: new THREE.Vector3(), ry: 0, try: 0, speed: 0, last: 0, tag: null, bubble: null, bubbleT: 0};
      rp.char.add(new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 24), new THREE.MeshBasicMaterial({color: '#5b7cff', side: THREE.DoubleSide})).rotateX(-Math.PI / 2).translateZ(0.03));
      scene.add(rp.char); remotes.set(m.from, rp);
      rp.pos.set(num(m.p?.[0], -1e4, 1e4), num(m.p?.[1], -100, 100), num(m.p?.[2], -1e4, 1e4));
      toast('👋 ' + name + ' joined the world'); hud();
    }
    if (rp.wins !== wins || rp.lv !== lv) { rp.wins = wins; rp.lv = lv; if (rp.tag) { rp.char.remove(rp.tag); disposeSprite(rp.tag); } rp.tag = nameTag(name, lv, wins, '#cfe0ff'); rp.tag.position.y = 2.55; rp.char.add(rp.tag); }
    const won = cleanWorn(m.wr), wk = wornKey(won); if (wk !== rp.wk) { rp.wk = wk; dress(rp.char, won); }
    const mt = typeof m.mt === 'string' && MOUNT_BY_ID[m.mt] ? m.mt : null; if (mt !== (rp.mt || null)) setRemoteMount(rp, mt);
    rp.tpos.set(num(m.p?.[0], -1e4, 1e4), num(m.p?.[1], -100, 100), num(m.p?.[2], -1e4, 1e4)); rp.try = num(m.r, -10, 10); rp.speed = num(m.v, 0, 20); rp.air = !!m.a; rp.busy = !!m.b; rp.hi = typeof m.hi === 'string' ? m.hi.slice(0, 12) : ''; rp.last = performance.now();
  });
  net.on('bye', m => dropRemote(m.from));
  net.on('pose', m => { const rp = remotes.get(m.from); if (rp && POSES[m.k]) { if (rp.pose) endPose(rp); rp.pose = {name: m.k, t: 0, snd: POSES[m.k].win === null ? sound.move(m.k, rp.pos.x, rp.pos.y + 1, rp.pos.z) : null}; } });   // other players' moves are heard nearby too
  net.on('emo', m => { const rp = remotes.get(m.from); if (rp) setBubble(rp, EMOTES[num(m.k, 0, 3)]); });
  net.on('inv', onInvite); net.on('acc', onAccept); net.on('dec', onDecline); net.on('prog', onProg); net.on('fin', onFin);
  net.on('status', () => hud());
  net.on('hreq', onHomeReq); net.on('home', onHomeData); net.on('hupd', onHomeUpdate);
  addEventListener('pagehide', () => net.close());
  setInterval(sendState, 100);
}
function dropRemote(id) {
  const rp = remotes.get(id); if (!rp) return;
  scene.remove(rp.char); if (rp.ride) scene.remove(rp.ride.group); rp.mt = null; remotes.delete(id); toast(rp.name + ' left'); hud();
  if (duel && duel.opp === id) onFin({from: id, did: duel.did, quit: true, score: -1, ms: 0});
}
function sendState() {
  if (!net) return;
  const p = player.pos;
  net.send({t: 's', n: profile.name, c: profile.char || undefined, lv: profile.level, w: stats.wins, p: [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)], r: +player.ry.toFixed(2), mt: riding ? riding.id : undefined, v: +player.speed.toFixed(1), a: player.air ? 1 : 0, b: busy ? 1 : 0, m3: hasStudents() ? 1 : 0, hi: onHome() ? homeId() : undefined, wr: wornList(wear.on)});
}
function updateRemotes(dt) {
  const now = performance.now();
  for (const rp of remotes.values()) {
    if (now - rp.last > 6000) { dropRemote(rp.id); continue; }
    rp.pos.lerp(rp.tpos, Math.min(1, dt * 10));
    let d = rp.try - rp.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); rp.ry += d * Math.min(1, dt * 10);
    rp.char.position.copy(rp.pos); rp.char.rotation.y = rp.ry;
    if (rp.ride) rideFrame(rp, rp.ride, dt); else rp.char.userData.animate(dt, rp.speed, rp.air);
    if (rp.pose && rp.speed > 0.5) endPose(rp); else stepPose(rp, dt);
    rp.char.visible = !onHome(rp.pos.x, rp.pos.z) || rp.hi === homeId();
    if (rp.ride) rp.ride.group.visible = rp.char.visible;   // everyone's island sits in the same place: show only those on the island I see
    if (rp.bubble) { rp.bubbleT -= dt; if (rp.bubbleT <= 0) { rp.char.remove(rp.bubble); disposeSprite(rp.bubble); rp.bubble = null; } }
  }
}

/* ---------------- duels ---------------- */
let duel = null, pendingInvite = null, incoming = null;
const DUEL_N = 10, MAX_TOPICS = 10;
const gymOfQ = id => String(id).replace(/\.q\d+$/, '');
function findQ(id) { const g = gymOfQ(id), q = BANKS[g] && BANKS[g].find(x => x.id === id); return q ? Object.assign({}, q, {gym: g}) : null; }
const townById = id => { for (const c of WORLD.continents) for (const t of c.towns) if (t.id === id) return t; return null; };
const gymById = id => { for (const c of WORLD.continents) for (const t of c.towns) for (const g of t.gyms) if (g.id === id) return g; return null; };
/* topics for a duel: every town of the stream that has questions (levels are all open) */
function duelTopics(oppLevel) {
  const cont = WORLD.continents.find(c => c.stream === profile.stream) || WORLD.continents[0];
  return cont.towns.map(t => ({t, qs: t.gyms.flatMap(g => BANKS[g.id] || [])})).filter(x => x.qs.length >= 3);
}
/* 10 questions shared out across the chosen topics as evenly as possible */
function pickDuelIds(topics) {
  const pools = shuffle(topics).map(x => shuffle(x.qs)), out = [];
  for (let round = 0; out.length < DUEL_N && pools.some(p => p.length); round++) for (const p of pools) { if (out.length >= DUEL_N) break; const q = p.shift(); if (q && !out.includes(q.id)) out.push(q.id); }
  return shuffle(out);
}
const topicLabel = ids => { const ts = ids.map(townById).filter(Boolean); return ts.length === 1 ? ts[0].name : ts.length + ' topics'; };
function challenge(rp) {
  if (duel || pendingInvite) { toast('Finish your current duel first.'); return; }
  if (rp.busy) { toast(rp.name + ' is busy right now.'); return; }
  const topics = duelTopics(rp.lv); if (!topics.length) { toast('No shared topics with questions yet.'); return; }
  const S = {mode: 'one', sel: new Set()};
  setBusy(true); panel.hidden = false; panel.className = 'panel duel dsetup';
  const draw = () => {
    const n = S.sel.size, ok = S.mode === 'random' || (S.mode === 'one' ? n === 1 : n >= 2 && n <= MAX_TOPICS);
    const help = S.mode === 'one' ? 'Pick one topic.' : S.mode === 'pick' ? 'Pick 2 to ' + MAX_TOPICS + ' topics (' + n + ' picked).' : 'A random mix of topics you both have.';
    panel.innerHTML = '<div class="phead"><h2>⚔️ Duel ' + esc(rp.name) + '</h2><button class="x" aria-label="Close">✕</button></div><div class="pbody">' +
      '<p class="lead">' + DUEL_N + ' questions. You both start together. Most correct answers wins; if you both get them all right, the faster one wins.</p>' +
      '<div class="dmodes">' + [['one', 'One topic'], ['pick', 'Choose topics'], ['random', 'Random mix']].map(([k, l]) => '<button data-m="' + k + '" class="' + (S.mode === k ? 'on' : '') + '">' + l + '</button>').join('') + '</div>' +
      '<p class="hint">' + help + '</p>' +
      (S.mode === 'random' ? '' : '<div class="tlist">' + topics.map(x => '<button data-t="' + esc(x.t.id) + '" class="' + (S.sel.has(x.t.id) ? 'on' : '') + '"><b>' + esc(x.t.name) + '</b><small>Sec ' + x.t.level + ' · ' + x.qs.length + ' questions</small></button>').join('') + '</div>') +
      '<button class="btn primary wide" id="dSend"' + (ok ? '' : ' disabled') + '>Send challenge</button></div>';
    panel.querySelector('.x').onclick = closeAll;
    panel.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { S.mode = b.dataset.m; if (S.mode === 'one' && S.sel.size > 1) S.sel.clear(); draw(); });
    panel.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
      const id = b.dataset.t;
      if (S.mode === 'one') { S.sel.clear(); S.sel.add(id); } else if (S.sel.has(id)) S.sel.delete(id); else if (S.sel.size < MAX_TOPICS) S.sel.add(id); else toast('Up to ' + MAX_TOPICS + ' topics.');
      draw();
    });
    panel.querySelector('#dSend').onclick = () => {
      let chosen = topics.filter(x => S.sel.has(x.t.id));
      if (S.mode === 'random') { const k = Math.min(topics.length, 2 + Math.floor(Math.random() * 4)); chosen = shuffle(topics).slice(0, k); }
      if (!chosen.length) return;
      sendChallenge(rp, chosen);
    };
  };
  draw();
}
function sendChallenge(rp, chosen) {
  const ids = pickDuelIds(chosen), tp = chosen.map(x => x.t.id);
  if (ids.length < 5) { toast('Not enough questions in those topics.'); return; }
  closeAll();
  if (!remotes.has(rp.id)) { toast(rp.name + ' has left.'); return; }
  const did = Math.random().toString(36).slice(2, 10);
  pendingInvite = {did, to: rp.id, q: ids, tp, t: setTimeout(() => { if (pendingInvite && pendingInvite.did === did) { pendingInvite = null; toast(rp.name + ' did not answer.'); } }, 20000)};
  net.send({t: 'inv', to: rp.id, did, q: ids, tp, n: profile.name});
  emote(1); toast('⚔️ Challenge sent to ' + rp.name + '…');
}
function onInvite(m) {
  const from = remotes.get(m.from), name = from ? from.name : cleanName(m.n);
  const ids = Array.isArray(m.q) ? m.q.slice(0, DUEL_N).map(String) : [], items = ids.map(findQ).filter(Boolean);
  const tp = Array.isArray(m.tp) ? m.tp.slice(0, MAX_TOPICS).map(String) : [];
  if (busy || duel || incoming || items.length < 3 || items.length !== ids.length) { net.send({t: 'dec', to: m.from, did: m.did, why: 'busy'}); return; }
  const label = tp.length ? topicLabel(tp) : (gymById(items[0].gym) || {}).name || 'Maths';
  const names = tp.map(townById).filter(Boolean).map(t => t.name);
  const el = $('#invite'); el.hidden = false;
  el.innerHTML = '<b>⚔️ ' + esc(name) + ' challenges you to a maths duel!</b><span>' + esc(names.length > 1 ? names.slice(0, 4).join(', ') + (names.length > 4 ? ' and ' + (names.length - 4) + ' more' : '') : label) + ' · ' + items.length + ' questions · most right wins, then fastest</span><div class="row"><button class="btn" id="iNo">Not now</button><button class="btn primary" id="iYes">Accept</button></div>';
  const clear = () => { el.hidden = true; el.innerHTML = ''; clearTimeout(incoming?.t); incoming = null; };
  incoming = {m, t: setTimeout(() => { net.send({t: 'dec', to: m.from, did: m.did}); clear(); }, 15000)};
  $('#iNo').onclick = () => { net.send({t: 'dec', to: m.from, did: m.did}); clear(); };
  $('#iYes').onclick = () => { if (busy) { closeAll(); } net.send({t: 'acc', to: m.from, did: m.did}); clear(); startDuel(m.did, m.from, name, label, items); };
}
function onAccept(m) {
  if (!pendingInvite || pendingInvite.did !== m.did) return;
  clearTimeout(pendingInvite.t);
  const items = pendingInvite.q.map(findQ).filter(Boolean), label = topicLabel(pendingInvite.tp);
  const rp = remotes.get(m.from); pendingInvite = null;
  if (busy) closeAll();
  startDuel(m.did, m.from, rp ? rp.name : 'Opponent', label, items);
}
function onDecline(m) { if (pendingInvite && pendingInvite.did === m.did) { clearTimeout(pendingInvite.t); const rp = remotes.get(m.from); pendingInvite = null; toast((rp ? rp.name : 'They') + (m.why === 'busy' ? ' is busy.' : ' said not now.')); } }
function startDuel(did, opp, oppName, gymName, items) {
  duel = {did, opp, oppName, gymName, items, opRes: [], me: null, them: null};
  setBusy(true); panel.hidden = false; panel.className = 'panel duel';
  let n = 3;
  const tick = () => {
    if (!duel || duel.did !== did) return;
    panel.innerHTML = '<div class="countdown"><small>Duel vs ' + esc(oppName) + '</small><b>' + (n || 'Go!') + '</b><span>' + esc(gymName) + '</span></div>';
    if (n-- > 0) setTimeout(tick, 800); else setTimeout(go, 500);
  };
  const go = () => {
    activeQuiz = runQuiz({
      root: panel, title: '⚔️ Duel: ' + gymName, items, duel: {opp: oppName},
      onAnswer: (i, ok) => net.send({t: 'prog', to: opp, did, i, ok: ok ? 1 : 0}),
      onDone: (res, ms) => { activeQuiz = null; const score = res.filter(r => r && r.ok).length; duel.me = {score, ms, res}; net.send({t: 'fin', to: opp, did, score, ms: Math.round(ms)}); duelWait(); },
      onQuit: () => { activeQuiz = null; duel.me = {score: -1, ms: 0, res: [], quit: true}; net.send({t: 'fin', to: opp, did, score: -1, ms: 0, quit: true}); duelEnd(); }
    });
    activeQuiz.setOpp(duel.opRes);
  };
  tick();
}
function onProg(m) { if (!duel || duel.did !== m.did) return; duel.opRes[num(m.i, 0, DUEL_N - 1)] = {ok: !!m.ok}; activeQuiz && activeQuiz.setOpp(duel.opRes.slice()); if (!activeQuiz && duel.me) duelWait(); }
function onFin(m) {
  if (!duel || duel.did !== m.did) return;
  duel.them = {score: m.quit ? -1 : num(m.score, 0, 20), ms: num(m.ms, 0, 3600000), quit: !!m.quit};
  if (duel.me) duelEnd(); else if (activeQuiz) toast(duel.oppName + ' has finished!');
}
function duelWait() {
  if (!duel) return; if (duel.them) return duelEnd();
  panel.innerHTML = '<div class="countdown"><small>You scored ' + duel.me.score + '/' + duel.items.length + '</small><b>⏳</b><span>Waiting for ' + esc(duel.oppName) + ' to finish… (' + duel.opRes.filter(Boolean).length + '/' + duel.items.length + ' answered)</span></div>';
  clearTimeout(duel.waitT); duel.waitT = setTimeout(() => { if (duel && !duel.them) { duel.them = {score: -1, ms: 0, quit: true}; duelEnd(); } }, 120000);
}
function duelEnd() {
  const d = duel; if (!d) return; clearTimeout(d.waitT);
  const me = d.me, th = d.them || {score: -1, ms: 0, quit: true};
  const win = me.score > th.score || (me.score === th.score && me.score >= 0 && me.ms < th.ms);
  const draw = me.score === th.score && Math.abs(me.ms - th.ms) < 1;
  stats.duels++; if (win && !draw && !me.quit) stats.wins++; save('gq.w3d.stats.v1', stats); hud();
  // coins for a won (or drawn) duel; GQCoins.duel keeps the daily limit and the 'at least half right' rule
  const dc = !guest && !me.quit && window.GQCoins && GQCoins.duel ? GQCoins.duel(draw ? 'draw' : win ? 'win' : 'lose', me.score, d.items.length, d.oppName) : null;
  if (dc && dc.coins) hud();   // the coin chip
  const coinLine = dc && dc.coins ? '<div class="calc good">🪙 +' + dc.coins + ' coins' + (dc.left ? '' : ' (that was today\'s last paid duel)') + '</div>' : dc && dc.why === 'limit' ? '<p class="hint">No coins this time: you have had today\'s ' + GQCoins.DUEL.perDay + ' paid duels. Come back tomorrow!</p>' : dc && dc.why === 'half' ? '<p class="hint">Get at least half right to win duel coins.</p>' : (guest && win && !draw ? '<p class="hint">Make a Gym Quest profile to win coins in duels.</p>' : '');
  const f = s => s < 0 ? 'left' : s + '/' + d.items.length, t = ms => ms ? (ms / 1000).toFixed(1) + ' s' : '';
  panel.hidden = false; panel.className = 'panel duel';
  const flagged = qFlagged();
  const rev = me.res && me.res.length ? d.items.map((q, i) => { const r = me.res[i]; if (!r) return '';
    return '<div class="rv' + (r.ok ? '' : ' no') + '" data-qi="' + i + '"><b>' + (r.ok ? '✅' : '❌') + ' Q' + (i + 1) + '.</b> ' + rich(q.q) +
      '<div class="ra"><span>Your answer: ' + (q.t === 'mcq' ? rich(String(r.shown)) : esc(String(r.shown))) + '</span><span>Answer key: ' + fmtAns(q) + '</span></div>' +
      (r.ok || !q.w ? '' : '<div class="rw">' + rich(q.w) + '</div>') +
      '<button class="qflag' + (flagged.has(q.id) ? ' done' : '') + '" data-flag="' + i + '"' + (flagged.has(q.id) ? ' disabled' : '') + '>' + (flagged.has(q.id) ? '🚩 Flagged' : '🚩 Flag a wrong answer') + '</button></div>'; }).join('') : '';
  panel.innerHTML = '<div class="phead"><h2>' + (me.quit ? 'You left the duel' : draw ? '🤝 A draw!' : win ? '🏆 You win!' : 'Good try!') + '</h2><button class="x" aria-label="Close">✕</button></div>' +
    '<div class="pbody"><div class="vs"><div><small>You</small><b>' + f(me.score) + '</b><em>' + t(me.ms) + '</em></div><i>vs</i><div><small>' + esc(d.oppName) + '</small><b>' + f(th.score) + '</b><em>' + t(th.ms) + '</em></div></div>' +
    coinLine + '<p class="lead">Duels won: 🏆 ' + stats.wins + ' of ' + stats.duels + '</p><button class="btn primary wide" id="dBack">Back to the world</button>' + (rev ? '<h3>Review</h3><p class="hint">Think an answer key is wrong? Flag it and your teacher will check it.</p><div class="review">' + rev + '</div>' : '') + '</div>';
  duel = null;
  panel.querySelector('.x').onclick = closeAll; panel.querySelector('#dBack').onclick = closeAll;
  panel.querySelectorAll('[data-flag]').forEach(b => b.onclick = () => flagForm(b, d.items[+b.dataset.flag], me.res[+b.dataset.flag]));
  if (win && !draw) { burst(player.pos.x, 3, player.pos.z); emoteSelf('🏆'); }
  if (!me.quit) playPose(win || draw);
}

/* ---------------- flagging a question whose answer looks wrong ----------------
   Kept on this device (gq.w3d.qflags) and, for students with a class code, sent to the teacher dashboard. */
const QF_KEY = 'gq.w3d.qflags', QF_REASONS = {key: 'The answer key is wrong', question: 'The question has a mistake', other: 'Something else'};
const qFlagged = () => new Set(load(QF_KEY, []).map(f => f.qid));
function flagForm(btn, q, r) {
  const box = btn.closest('.rv'); if (!box || box.querySelector('.flagf')) return;
  const f = document.createElement('div'); f.className = 'flagf';
  f.innerHTML = '<b>What is wrong?</b>' + Object.entries(QF_REASONS).map(([k, l], i) => '<label><input type="radio" name="fr' + q.id + '" value="' + k + '"' + (i ? '' : ' checked') + '> ' + l + '</label>').join('') +
    '<input class="fnote" maxlength="120" placeholder="What should the answer be? (optional)"><div class="row"><button class="btn" data-c>Cancel</button><button class="btn primary" data-s>Send flag</button></div>';
  box.appendChild(f); btn.hidden = true;
  f.querySelector('[data-c]').onclick = () => { f.remove(); btn.hidden = false; };
  f.querySelector('[data-s]').onclick = () => {
    const reason = (f.querySelector('input[type=radio]:checked') || {}).value || 'key', note = f.querySelector('.fnote').value.replace(/[<>]/g, '').trim().slice(0, 120);
    const gym = gymById(q.gym || gymOfQ(q.id)) || {};
    const rec = {qid: q.id, gym: q.gym || gymOfQ(q.id), gymName: gym.name || '', q: String(q.q).slice(0, 300), key: q.t === 'mcq' ? String(q.opts[q.a]).slice(0, 120) : String(q.a), given: String(r && r.shown != null ? r.shown : '').slice(0, 60), reason, note, at: Date.now()};
    const list = load(QF_KEY, []); list.push(rec); save(QF_KEY, list.slice(-200));
    let sent = false;
    if (!guest && profile.classCode && window.GQClass && GQClass.qflag) { GQClass.qflag(Object.assign({classCode: profile.classCode, who: profile.name, stream: profile.stream, level: profile.level}, rec)); sent = true; }
    f.remove(); btn.hidden = false; btn.disabled = true; btn.classList.add('done'); btn.textContent = '🚩 Flagged';
    toast(sent ? 'Thanks! Your teacher will check this question.' : 'Thanks! Flag saved on this device.');
  };
}

/* ---------------- HUD and map ---------------- */
function islandBtn() { const ib = $('#bIsland'); if (!ib || !home) return; const mine = homeOwner === 'me' && onHome(), txt = mine ? (build ? '✅' : '🔨') : '🏡'; if (ib.textContent !== txt) { ib.textContent = txt; ib.title = mine ? (build ? 'Done building (B)' : 'Build on your island (B)') : 'My island (B)'; } }
function hud() {
  const badges = Object.keys(prog.badges).length, coins = !guest && window.GQCoins ? GQCoins.balance() : null;
  const face = !guest && window.ProfilePhoto && ProfilePhoto.get() ? ProfilePhoto.html(54) : AV.svg(profile.char || AV.randomCfg(profile.name), {bust: true, label: profile.name});
  $('#me').innerHTML = '<div class="av">' + face + '</div><div><b>' + esc(profile.name) + (guest ? ' <small>(guest)</small>' : '') + '</b><span>' + profile.stream + ' · Sec ' + profile.level + '</span>' +
    '<div class="chips"><i title="Stars from the maths stations">⭐ ' + stats.stars + '</i><i title="Gym badges">🏅 ' + badges + '</i><i title="Duels won">🏆 ' + stats.wins + '</i>' + (coins != null ? '<i title="Coins to spend on your island">🪙 ' + coins + '</i>' : '') + '</div></div>';
  islandBtn();
  const online = net ? remotes.size : 0;
  $('#online').innerHTML = '<i class="dot ' + (net && net.ok ? 'on' : '') + '"></i>' + (net && net.mode === 'local' ? 'Local test mode' : net && net.ok ? 'Online' : 'Connecting…') + ' · ' + (online + 1) + ' here · room <b>' + esc(net ? net.room : '') + '</b>';
}
const mini = $('#mini'), mctx = mini.getContext('2d'), big = $('#bigmap canvas');
function drawMap(ctx, w, h, cx, cz, scale, labels) {
  ctx.clearRect(0, 0, w, h);
  const big = labels;
  const X = x => w / 2 + (x - cx) * scale, Z = z => h / 2 + (z - cz) * scale;
  ctx.fillStyle = 'rgba(27,31,75,.75)'; ctx.fillRect(0, 0, w, h);
  for (const d of walk.discs) { ctx.fillStyle = '#7fcf6e'; ctx.beginPath(); ctx.arc(X(d.x), Z(d.z), d.r * scale, 0, 7); ctx.fill(); }
  for (const b of walk.bridges) { ctx.save(); ctx.translate(X(b.cx), Z(b.cz)); ctx.rotate(-b.ang); ctx.fillStyle = b.locked ? '#9a8a6a' : '#e0a060'; ctx.fillRect(-b.hw * scale, -b.hl * scale, b.hw * 2 * scale, b.hl * 2 * scale); ctx.restore(); }
  for (const tv of townViews) {
    const all = tv.gyms.every(gv => prog.badges[gv.g.id]);
    ctx.fillStyle = all ? '#ffc83a' : '#fffdf8'; ctx.beginPath(); ctx.arc(X(tv.x), Z(tv.z), Math.max(2.5, 10 * scale), 0, 7); ctx.fill();
    if (labels) {   // chapter number when zoomed out, the town name once there is room for it
      ctx.fillStyle = '#1b1f4b'; ctx.textAlign = 'center';
      if (scale < 2.6) { ctx.font = '800 ' + Math.max(9, Math.min(14, scale * 7)) + 'px Nunito, sans-serif'; ctx.fillText(String(tv.t.chNo), X(tv.x), Z(tv.z) + 4); }
      else {   // wrap the name into at most two lines that fit the town's own cell
        const fs = Math.min(15, scale * 3.6), maxW = CELL * scale * 0.92; ctx.font = '800 ' + fs + 'px Nunito, sans-serif'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,253,248,.9)';
        const rows = []; let ln = '';
        for (const w of tv.t.name.split(' ')) { const tr = (ln + ' ' + w).trim(); if (ctx.measureText(tr).width > maxW && ln) { rows.push(ln); ln = w; } else ln = tr; }
        rows.push(ln); if (rows.length > 2) { rows.length = 2; rows[1] += '…'; }
        rows.forEach((r, i) => { const y = Z(tv.z) + 10 * scale + (fs + 2) * (i + 1); ctx.strokeText(r, X(tv.x), y); ctx.fillText(r, X(tv.x), y); });
      }
    }
  }
  if (big && scale >= 4.5) for (const tv of townViews) for (const gv of tv.gyms) { ctx.fillStyle = prog.badges[gv.g.id] ? '#ffc83a' : gv.hasBank ? '#e5384a' : '#9aa0c0'; ctx.beginPath(); ctx.arc(X(gv.x), Z(gv.z), 3, 0, 7); ctx.fill(); }
  for (const pd of pads) if (pd.big || (big && scale >= 2.5)) { ctx.fillStyle = '#38d6ff'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(X(pd.x), Z(pd.z), pd.big ? 5 : 3, 0, 7); ctx.fill(); ctx.stroke(); }
  for (const st of stations) { ctx.fillStyle = '#5b7cff'; ctx.beginPath(); ctx.arc(X(st.x), Z(st.z), Math.max(2.5, 3 * scale), 0, 7); ctx.fill(); }
  if (big && scale >= 3) { ctx.fillStyle = '#fff'; ctx.font = '700 12px Nunito, sans-serif'; ctx.textAlign = 'center'; for (const st of stations) ctx.fillText(st.name, X(st.x), Z(st.z) - 3 * scale - 4); }
  if (big) for (const rp of remotes.values()) { ctx.fillStyle = '#ffd2a8'; ctx.font = '800 12px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(rp.name, X(rp.pos.x), Z(rp.pos.z) - 8); }
  for (const rp of remotes.values()) { ctx.fillStyle = '#ff7a1a'; ctx.beginPath(); ctx.arc(X(rp.pos.x), Z(rp.pos.z), 4, 0, 7); ctx.fill(); }
  ctx.save(); ctx.translate(X(player.pos.x), Z(player.pos.z)); ctx.rotate(-player.ry + Math.PI);
  ctx.fillStyle = '#e5384a'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(6, 6); ctx.lineTo(-6, 6); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  if (labels) {
    ctx.textAlign = 'center'; ctx.font = '800 20px "Baloo 2", sans-serif'; ctx.lineWidth = 5; ctx.strokeStyle = '#1b1f4b'; ctx.fillStyle = '#fff';
    const lab = (t, x, z) => { ctx.strokeText(t, x, z); ctx.fillText(t, x, z); };
    lab('Hub', X(0), Z(0) - HUB_R * scale - 8);
    for (const isl of islands) lab(LEVELS[isl.L] + '', X(isl.x), Z(isl.z) - isl.r * scale - 8);
  }
}
/* the big world map: fills the screen, live, drag to move, scroll / pinch / buttons to zoom */
const mapV = {cx: 0, cz: 0, scale: 1, fit: 1};
function sizeBig() { const dpr = Math.min(2, devicePixelRatio || 1), w = big.clientWidth, h = big.clientHeight; big.width = Math.round(w * dpr); big.height = Math.round(h * dpr); big.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0); }
function fitMap() { let ext = 0; walk.discs.forEach(d => !d.home && (ext = Math.max(ext, Math.abs(d.x) + d.r, Math.abs(d.z) + d.r))); mapV.cx = 0; mapV.cz = 0; mapV.fit = mapV.scale = Math.min(big.clientWidth, big.clientHeight) / (ext * 2.08); }
function drawBig() { drawMap(big.getContext('2d'), big.clientWidth, big.clientHeight, mapV.cx, mapV.cz, mapV.scale, true); }
function zoomAt(k, sx, sy) {
  const w = big.clientWidth, h = big.clientHeight, s = Math.max(mapV.fit * 0.6, Math.min(16, mapV.scale * k));
  const wx = mapV.cx + (sx - w / 2) / mapV.scale, wz = mapV.cz + (sy - h / 2) / mapV.scale;
  mapV.scale = s; mapV.cx = wx - (sx - w / 2) / s; mapV.cz = wz - (sy - h / 2) / s; drawBig();
}
function toggleMap() {
  const el = $('#bigmap'); el.hidden = !el.hidden;
  if (!el.hidden) { sizeBig(); fitMap(); drawBig(); }
}
$('#bigmap .mbtns').addEventListener('click', e => {
  const b = e.target.closest('[data-z]'); if (!b) return; const z = b.dataset.z, w = big.clientWidth, h = big.clientHeight;
  if (z === 'in') zoomAt(1.5, w / 2, h / 2); else if (z === 'out') zoomAt(1 / 1.5, w / 2, h / 2);
  else if (z === 'fit') { fitMap(); drawBig(); } else if (z === 'me') { mapV.scale = Math.max(mapV.scale, 4); mapV.cx = player.pos.x; mapV.cz = player.pos.z; drawBig(); } else toggleMap();
});
const mapPtr = new Map(); let pinch0 = 0;
big.addEventListener('pointerdown', e => { big.setPointerCapture(e.pointerId); mapPtr.set(e.pointerId, {x: e.offsetX, y: e.offsetY}); if (mapPtr.size === 2) { const [a, b] = [...mapPtr.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); } });
big.addEventListener('pointermove', e => {
  const p = mapPtr.get(e.pointerId); if (!p) return;
  if (mapPtr.size === 1) { mapV.cx -= (e.offsetX - p.x) / mapV.scale; mapV.cz -= (e.offsetY - p.y) / mapV.scale; p.x = e.offsetX; p.y = e.offsetY; drawBig(); return; }
  p.x = e.offsetX; p.y = e.offsetY; const [a, b] = [...mapPtr.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
  if (pinch0 > 0) { zoomAt(d / pinch0, (a.x + b.x) / 2, (a.y + b.y) / 2); pinch0 = d; }
});
const mapUp = e => { mapPtr.delete(e.pointerId); pinch0 = 0; };
big.addEventListener('pointerup', mapUp); big.addEventListener('pointercancel', mapUp);
big.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.offsetX, e.offsetY); }, {passive: false});
addEventListener('resize', () => { if (!$('#bigmap').hidden) { sizeBig(); drawBig(); } });

/* shift the picture away from the side panel so the station or expert stays in view */
let lastOff = '';
function viewOffset() {
  const w = innerWidth, h = innerHeight; let ox = 0, oy = 0;
  if (!panel.hidden) { const r = panel.getBoundingClientRect(); if (w > 700) ox = (w - r.left) / 2; else oy = (h - r.top) / 2; }
  const key = ox + ',' + oy + ',' + w + ',' + h; if (key === lastOff) return; lastOff = key;
  if (ox || oy) camera.setViewOffset(w, h, ox, oy, w, h); else camera.clearViewOffset();
}

/* ---------------- main loop ---------------- */
const clock = new THREE.Clock();
let t = 0, cullT = 0, nearT = 0, mapT = 0;
/* 0 in the middle of an island, rising to 1 at its edge and on bridges (for the wind) */
function edgeNear(x, z) {
  let m = -1; for (const d of walk.discs) { const r = d.r - Math.hypot(x - d.x, z - d.z); if (r > m) m = r; }
  return m < 0 ? 1 : Math.max(0, Math.min(1, 1 - m / 14));
}
function soundBtn() { const b = $('#bSound'); if (b) { b.textContent = sound.muted ? '🔇' : '🔊'; b.title = sound.muted ? 'Sound off (click to turn on)' : 'Sound on (click to mute)'; } }
function frame() {
  const dt = Math.min(0.05, clock.getDelta()); t += dt;
  updatePlayer(dt); updateRemotes(dt); updateCamera(dt); updateBursts(dt);
  if (player.bubble) { player.bubbleT -= dt; if (player.bubbleT <= 0) { player.char.remove(player.bubble); disposeSprite(player.bubble); player.bubble = null; } }
  for (const st of stations) if ((st.x - camera.position.x) ** 2 + (st.z - camera.position.z) ** 2 < 90 * 90) st.update(dt, t);
  for (const tv of townViews) if (tv.detail.visible) for (const gv of tv.gyms) { if (gv.char) gv.char.userData.animate(dt, 0, false); if (gv.marker) gv.marker.position.y = 2.75 + Math.sin(t * 2 + gv.x) * 0.12; }
  floaters.forEach(s => { s.position.y += Math.sin(t + s.userData.bob) * dt * 0.6; });
  for (const o of themeAnim) o.userData.animate(t);
  if (clouds) clouds.rotation.y += dt * 0.004;
  if (wildlife) wildlife.update(dt, player.pos);
  if (world) world.update(dt, t);
  if (fliers) fliers.update(dt);
  // (the skip used to hum a note on every hop; the humming was removed on 18 Dec 2026)
  sound.update(dt, {x: player.pos.x, y: player.pos.y, z: player.pos.z, yaw: cam.yaw + Math.PI, edge: edgeNear(player.pos.x, player.pos.z),
    falls: world ? world.falls : null, animals: wildlife ? wildlife.animals : null, flocks: wildlife ? wildlife.flocks : null, noisy: fliers ? fliers.noisy : null, skyEvents: fliers ? fliers.events : null});
  if (home && onHome(camera.position.x, camera.position.z)) home.update(dt, t);
  for (const k of toolKiosks) if (k.ic.parent && k.ic.parent.visible !== false) k.ic.position.y = k.y0 + Math.sin(t * 2 + k.ph) * 0.15;
  if (homePortal) homePortal.userData.film.material.opacity = 0.45 + Math.sin(t * 2.5) * 0.15;
  if ((cullT -= dt) <= 0) { cullT = 0.5; cullTowns(); islandBtn(); }
  if ((nearT -= dt) <= 0) { nearT = 0.1; findNear(); }
  if ((mapT -= dt) <= 0) { mapT = 0.15; drawMap(mctx, mini.width, mini.height, player.pos.x, player.pos.z, 0.9, false); if (!$('#bigmap').hidden) drawBig(); }
  if (padRing) { padRing.material.opacity = 0.55 + Math.sin(t * 3) * 0.3; padRing.rotation.y += dt * 0.6; padBeams.forEach(b => b.material.opacity = 0.16 + Math.sin(t * 2) * 0.06); }
  viewOffset();
  cel.render();   // the normal draw, or the cel shaded look when it is switched on
  requestAnimationFrame(frame);
}

/* ---------------- bounce pads: launch you in an arc between a level island and its small isles ---------------- */
const jumpPads = [];   // {x, z, y, to: {x, z, y}, up}
let padGlow = null;
function buildJumpPads() {
  if (!jumpPads.length) return;
  const n = jumpPads.length, d = new THREE.Object3D();
  const disc = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.25, 1.4, 0.3, 24), litMat({color: '#ffc83a', emissive: '#ff9a1f', emissiveIntensity: 0.35}), n);
  const glow = new THREE.InstancedMesh(new THREE.TorusGeometry(1.0, 0.1, 6, 28), new THREE.MeshBasicMaterial({color: '#fff3b0', transparent: true, opacity: 0.85, depthWrite: false}), n);
  jumpPads.forEach((p, i) => {
    d.position.set(p.x, p.y + 0.15, p.z); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); d.updateMatrix(); disc.setMatrixAt(i, d.matrix);
    d.position.y = p.y + 0.34; d.rotation.set(Math.PI / 2, 0, 0); d.updateMatrix(); glow.setMatrixAt(i, d.matrix);
    const lab = textSprite([{text: p.up ? '⬆ Bounce up' : '⬇ Bounce down', size: 34}], {height: 0.55}); lab.position.set(p.x, p.y + 2.3, p.z); scene.add(lab);
    interact.push({kind: 'bounce', x: p.x, z: p.z, r: 1.4});   // keeps decor and trees off the pad
  });
  disc.receiveShadow = true; scene.add(disc, glow); padGlow = glow;
}
/* standing on a bounce pad launches you: a ballistic arc that lands on the target pad in about 1.3 s */
function checkBounce() {
  if (player.air || busy || player.fly) return;
  const p = player.pos, lk = player.padLock;
  if (lk && (p.x - lk.x) ** 2 + (p.z - lk.z) ** 2 > 2.5 ** 2) player.padLock = null;   // you landed on the far pad: it works again once you step off
  for (const jp of jumpPads) {
    if ((p.x - jp.x) ** 2 + (p.z - jp.z) ** 2 > 1.1 ** 2 || Math.abs(p.y - jp.y) > 0.6 || player.padLock === jp) continue;
    const T = jp.up ? 1.35 : 1.1, g = 24, t = jp.to;
    player.fly = {vx: (t.x - p.x) / T, vz: (t.z - p.z) / T, t: T}; player.padLock = jumpPads.find(q => q.x === t.x && q.z === t.z) || null;
    player.vel.y = (t.y - p.y + 0.5 * g * T * T) / T; player.air = true;
    player.ry = Math.atan2(t.x - p.x, t.z - p.z);
    if (player.pose) endPose(player);
    sound.voice('flap', p.x, p.y, p.z, 30); burst(p.x, p.y + 0.5, p.z);
    return;
  }
}

/* ---------------- warp pads ---------------- */
let padRing = null; const padBeams = [];
function addPad(x, z, bigPad, label, gv, y = 0) {
  const pd = {x, z, y, big: bigPad, label, gv};
  pads.push(pd); interact.push({kind: 'warp', pad: pd, x, z, r: bigPad ? 1.9 : 1.15});
  return pd;
}
function buildPads() {
  const d = new THREE.Object3D(), n = pads.length;
  const disc = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 0.08, 28), new THREE.MeshBasicMaterial({color: '#38d6ff', transparent: true, opacity: 0.6, depthWrite: false}), n);
  const ring = new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.07, 6, 36), new THREE.MeshBasicMaterial({color: '#e6fbff', transparent: true, opacity: 0.8, depthWrite: false}), n);
  pads.forEach((p, i) => {
    const s = p.big ? 1.7 : 0.95;
    d.position.set(p.x, (p.y || 0) + 0.07, p.z); d.rotation.set(0, 0, 0); d.scale.set(s, 1, s); d.updateMatrix(); disc.setMatrixAt(i, d.matrix);
    d.position.y = (p.y || 0) + 0.14; d.rotation.set(Math.PI / 2, 0, 0); d.scale.set(s * 0.8, s * 0.8, 1); d.updateMatrix(); ring.setMatrixAt(i, d.matrix);
    if (p.big) {
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 7, 24, 1, true), new THREE.MeshBasicMaterial({color: '#7fe6ff', transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false}));
      beam.position.set(p.x, 3.5, p.z); scene.add(beam); padBeams.push(beam);
      const lab = textSprite([{text: '✨ Warp', size: 46}, {text: 'to any gym', size: 28, color: '#bff4ff', bold: false}], {height: 1.0});
      lab.position.set(p.x, 4.4, p.z); scene.add(lab);
    }
  });
  [disc, ring].forEach(m => { m.frustumCulled = false; scene.add(m); });
  padRing = ring;
}
function openWarp() {
  setBusy(true); cam.focus = null;
  panel.hidden = false; panel.className = 'panel warp';
  const cont = WORLD.continents.find(c => c.stream === profile.stream) || WORLD.continents[0];
  panel.innerHTML = '<div class="phead"><h2>✨ Warp</h2><button class="x" aria-label="Close">✕</button></div><div class="pbody">' +
    '<p class="lead">Pick a gym to jump straight into its challenge.</p>' +
    '<input class="winp" id="wq" type="search" placeholder="Search a topic, gym or chapter…" autocomplete="off">' +
    '<div class="wquick"><button class="btn" data-hub="1">🏝️ Hub</button><button class="btn" data-lib="1">🧰 Tool Library</button><button class="btn" data-myhome="1">🏡 My island</button>' + islands.map(i => '<button class="btn" data-isl="' + i.L + '">' + esc(LEVELS[i.L]) + '</button>').join('') + '</div>' +
    '<div id="wlist"></div></div>';
  panel.querySelector('.x').onclick = closeAll;
  const list = panel.querySelector('#wlist'), q = panel.querySelector('#wq');
  const draw = () => {
    const term = q.value.trim().toLowerCase(); let html = '';
    for (let L = 1; L <= 4; L++) {
      const towns = cont.towns.filter(t => t.level === L).sort((a, b) => (a.chNo || 0) - (b.chNo || 0)); if (!towns.length) continue;
      let part = '';
      for (const t of towns) {
        const hitTown = !term || (t.name + ' ch' + t.chNo + ' chapter ' + t.chNo).toLowerCase().includes(term);
        const gyms = t.gyms.map(g => gymIndex[g.id]).filter(gv => gv && (hitTown || gv.g.name.toLowerCase().includes(term)));
        if (!gyms.length) continue;
        part += '<div class="wtown"><b>Ch ' + t.chNo + ' · ' + esc(t.name) + '</b><div class="wgyms">' + gyms.map(gv => {
          const st = prog.badges[gv.g.id] ? '🏅' : gv.hasBank ? '❗' : '🔒';
          return '<button class="wg' + (prog.badges[gv.g.id] ? ' done' : '') + '" data-g="' + esc(gv.g.id) + '"' + (gv.hasBank ? '' : ' disabled title="Questions coming soon"') + '>' + st + ' ' + esc(gv.g.name) + '</button>';
        }).join('') + '</div></div>';
      }
      if (part) html += '<h3>' + esc(LEVELS[L]) + '</h3>' + part;
    }
    list.innerHTML = html || '<p class="muted">No gym matches that. Try another word.</p>';
  };
  q.addEventListener('input', draw); draw();
  panel.addEventListener('click', e => {
    const g = e.target.closest('[data-g]'), hub = e.target.closest('[data-hub]'), isl = e.target.closest('[data-isl]');
    if (g && !g.disabled) warpTo(gymIndex[g.dataset.g]);
    else if (hub) warpSpot(pads.find(p => p.label === 'Hub'));
    else if (e.target.closest('[data-myhome]')) goHome();
    else if (e.target.closest('[data-lib]')) { panel.hidden = true; setBusy(false); jumpTo(20.5, -20.5, Math.atan2(2.8, -2.8)); }
    else if (isl) warpSpot(pads.find(p => p.label === LEVELS[+isl.dataset.isl]));
  });
  if (matchMedia('(pointer:fine)').matches) setTimeout(() => q.focus(), 50);
}
function jumpTo(x, z, face) {
  const fx = document.getElementById('warpfx'); if (fx) { fx.classList.remove('on'); void fx.offsetWidth; fx.classList.add('on'); }
  const gy = groundAt(x, z) ?? 0; player.pos.set(x, gy, z); player.vel.set(0, 0, 0); player.fly = null; player.safe.copy(player.pos); player.lastX = x; player.lastZ = z;
  if (face != null) player.ry = face;
  cam.yaw = player.ry + Math.PI; cam.target.set(x, gy + 1.7, z);
  camera.position.set(x + Math.sin(cam.yaw) * cam.dist, gy + 1.7 + cam.dist * 0.4, z + Math.cos(cam.yaw) * cam.dist);
  cullTowns(); burst(x, 1.5, z); sendState();
}
function warpSpot(pd) { if (!pd) return; panel.hidden = true; panel.innerHTML = ''; setBusy(false); jumpTo(pd.x, pd.z + 2.2, Math.PI); toast('✨ Warped to ' + pd.label); }
function warpTo(gv) {
  if (!gv) return;
  panel.hidden = true; panel.innerHTML = ''; setBusy(false);
  const p = gv.pad || {x: gv.x, z: gv.z};
  jumpTo(p.x, p.z, Math.atan2(gv.x - p.x, gv.z - p.z));
  toast('✨ Warped to ' + gv.g.name);
  setTimeout(() => { openGym(gv); if (gv.hasBank) startGymQuiz(gv); }, 380);
}

/* ---------------- home island: build with coins, visit classmates ---------------- */
let home = null, homeOwner = 'me', homeName = '', build = null, visitWait = null, savedPitch = 0.38;
const HOME_KEY = () => guest ? 'gq.w3d.guesthome' : 'gq.home.v1';
const ARRIVE = () => ({x: HOME.x, z: HOME.z + HOME.r - 9});
function starterLayout() {   // a free starter hut, a path and a little garden, so the island is never empty
  const it = [['hut', 0, -3, 0, 0, 1], ['tree', -4, -4, 0, 0, 1], ['pine', 4, -4, 0, 0, 1], ['flowers', -2, 0, 0, 0, 1], ['flowers', 2, 0, 0, 3, 1]];
  for (let z = 0; z <= 8; z++) it.push(['path', 0, z, 0, 0, 1]);
  return {v: 1, items: it};
}
function myLayout() { return cleanLayout(load(HOME_KEY(), null) || starterLayout()); }
function homeId() { return homeOwner === 'me' ? (net ? net.id : 'me') : homeOwner; }
function onHome(x = player.pos.x, z = player.pos.z) { return (x - HOME.x) ** 2 + (z - HOME.z) ** 2 < (HOME.r + 6) ** 2; }
function coinsLeft() { return !guest && window.GQCoins ? GQCoins.balance() : 0; }
function buildHomeIsland() {
  island(HOME.x, HOME.z, HOME.r, '#8fe07a'); walk.discs[walk.discs.length - 1].home = true;
  home = makeHomeIsland(scene);
  home.onRefresh = () => { if (onHome() && !build) unstick(); ghostAt(); };   // a home model finished loading and the island was redrawn
  addPad(HOME.x + HOME_PAD.x, HOME.z + HOME_PAD.z, true, 'My island');
  // the portal on the Hub
  const px = 7, pz = 15, arch = new THREE.Group(); arch.position.set(px, 0, pz); scene.add(arch);
  const rim = part(new THREE.TorusGeometry(1.9, 0.28, 10, 40, Math.PI), '#ffc83a', 0.05); rim.position.y = 0.2; arch.add(rim);
  [-1.9, 1.9].forEach(x => { const leg = part(new THREE.CylinderGeometry(0.28, 0.32, 0.4, 10), '#ffc83a', 0.05); leg.position.set(x, 0.2, 0); arch.add(leg); });
  const film = new THREE.Mesh(new THREE.CircleGeometry(1.75, 40, 0, Math.PI), new THREE.MeshBasicMaterial({color: '#9a7bff', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false})); film.position.y = 0.2; arch.add(film);
  arch.userData.film = film; homePortal = arch;
  const lab = textSprite([{text: '🏡 My island', size: 46}, {text: 'Build with your coins', size: 28, color: '#ffe08a', bold: false}], {height: 1.0}); lab.position.set(px, 3.4, pz); scene.add(lab);
  colliders.push({x: px - 1.9, z: pz, r: 0.35}, {x: px + 1.9, z: pz, r: 0.35});
  interact.push({kind: 'home', x: px, z: pz, r: 2.4});
}
let homePortal = null;
function showHome(owner, layout, name) {
  homeOwner = owner; homeName = name;
  const label = (owner === 'me' ? profile.name : name) + "'s island";
  home.render(layout, label);
  if (!homeAssetsReady()) loadHomeAssets().then(() => { if (homeOwner === owner && !build) { home.render(home.layout, label); unstick(); } });
  sendState();
}
function goHome() {
  if (build) exitBuild();
  showHome('me', myLayout(), profile.name);
  closeAll(); const a = ARRIVE(); jumpTo(a.x, a.z, Math.PI);
  toast('🏡 Welcome home! Press B (or 🔨) to build.' + (guest ? '' : ' You have 🪙 ' + coinsLeft() + '.'));
  hud();
}
function visit(rp) {
  if (!net || !rp) return;
  if (visitWait) clearTimeout(visitWait.t);
  visitWait = {id: rp.id, t: setTimeout(() => { visitWait = null; toast(rp.name + ' did not answer.'); }, 6000)};
  net.send({t: 'hreq', to: rp.id}); toast('🏡 Asking to visit ' + rp.name + "'s island…");
}
function onHomeReq(m) { net.send({t: 'home', to: m.from, l: myLayout().items, n: profile.name}); }
function onHomeData(m) {
  if (!visitWait || visitWait.id !== m.from) return;
  clearTimeout(visitWait.t); visitWait = null;
  const rp = remotes.get(m.from), name = cleanName(m.n || (rp && rp.name));
  if (build) exitBuild();
  showHome(m.from, {items: m.l}, name); closeAll();
  const a = ARRIVE(); jumpTo(a.x, a.z, Math.PI); toast('🏡 Visiting ' + name + "'s island");
}
function onHomeUpdate(m) {   // the owner changed their island while I am visiting it
  if (homeOwner !== m.from) return;
  home.render({items: m.l}, homeName + "'s island"); unstick();
}
function saveHome(layout) {
  save(HOME_KEY(), layout); showHome('me', layout, profile.name);
  if (net) net.send({t: 'hupd', l: layout.items});
  if (cloud) cloud.save(profile.name, layout.items);
}
/* classmates' islands saved on the server: visit one even when its owner is offline (V with nobody next to you) */
function openIsles() {
  if (activeQuiz || build) return;
  setBusy(true); cam.focus = null;
  panel.hidden = false; panel.className = 'panel warp';
  const head = '<div class="phead"><h2>🏝️ Classmates\u2019 islands</h2><button class="x" aria-label="Close">✕</button></div><div class="pbody">';
  const near = '<p class="muted">To visit someone who is online, stand next to them and press <kbd>V</kbd>.</p>';
  panel.innerHTML = head + (cloud ? '<p class="lead">Loading…</p>' : '<p class="lead">' + (guest ? 'Make a Gym Quest profile with your class code to save your island and visit classmates\u2019 islands.' : 'Add your class code (My profile in Gym Quest) to save your island and visit classmates\u2019 islands while they are offline.') + '</p>' + near) + '</div>';
  panel.querySelector('.x').onclick = closeAll;
  if (!cloud) return;
  cloud.list().then(list => {
    if (panel.hidden || !panel.classList.contains('warp')) return;
    const body = panel.querySelector('.pbody');
    body.innerHTML = '<p class="lead">Islands saved by your class (room <b>' + esc(net.room) + '</b>). Yours is saved each time you build.</p>' +
      (list.length ? '<div class="wgyms">' + list.map(i => '<button class="wg" data-isle="' + esc(i.id) + '" data-name="' + esc(i.name) + '">🏡 ' + esc(i.name) + ' <span class="muted">· ' + i.n + (i.n === 1 ? ' item' : ' items') + '</span></button>').join('') + '</div>' : '<p class="muted">No classmate has saved an island yet.</p>') + near;
    body.onclick = e => { const b = e.target.closest('[data-isle]'); if (b) visitCloud(b.dataset.isle, b.dataset.name); };
  }, () => { const body = panel.querySelector('.pbody'); if (body) body.innerHTML = '<p class="lead">Saved islands are not available right now. Try again later.</p>' + near; });
}
function visitCloud(id, name) {
  toast('🏡 Flying to ' + name + "'s island…");
  cloud.get(id).then(d => {
    if (build) exitBuild();
    const nm = cleanName(d.name || name);
    showHome('cloud:' + id, {items: d.l}, nm); closeAll();
    const a = ARRIVE(); jumpTo(a.x, a.z, Math.PI); toast('🏡 Visiting ' + nm + "'s island");
  }, () => toast('That island could not be loaded.'));
}
function unstick() { const p = player.pos; if (home.colliders.some(c => (p.x - c.x) ** 2 + (p.z - c.z) ** 2 < (c.r + 0.45) ** 2)) { const a = ARRIVE(); jumpTo(a.x, a.z, Math.PI); } }

/* wardrobe: things to wear, bought with coins (wear.js). Picking something tries it on; buying keeps it. */
/* ---------------- mounts: buy one in the 🐴 stable, R to hop on or off ---------------- */
const mounts = loadMounts();
let riding = null, stable = false;   // riding: {id, def, group, seatY, update, stepT}
/* one frame of a rider (you or another player): the mount under the feet, the rider sitting on it */
function rideFrame(h, r, dt) {
  const p = h === player ? player.pos : h.pos, t = performance.now() / 1000;
  r.group.position.copy(p); r.group.rotation.y = h === player ? player.ry : h.ry;
  // how fast this rider really moves (players in the air read speed 0) and climbs: drives the legs, wings and sounds
  const sp = Math.min(1, Math.hypot(p.x - (h.sndX ?? p.x), p.z - (h.sndZ ?? p.z)) / Math.max(dt, 1e-4) / r.def.speed);
  const climb = h === player ? player.vel.y : (h.sndClimb = (h.sndClimb || 0) * 0.85 + 0.15 * (p.y - (h.sndY ?? p.y)) / Math.max(dt, 1e-4));
  h.sndX = p.x; h.sndY = p.y; h.sndZ = p.z;
  const beat = r.update(dt, sp * r.def.speed, h.air, t, climb);   // true on each wing downstroke
  {   // mount sounds for you and for the other riders you can hear (sound.js fly / ground; others get a memory object and no loops)
    const st = {kind: r.id, air: h.air, speed: sp, climb, beat, x: p.x, y: p.y + 1, z: p.z}, mem = h === player ? undefined : (h.sndMem || (h.sndMem = sound.rideMem()));
    if (r.def.fly) sound.fly(dt, st, mem); else sound.ground(dt, st, mem);
  }
  h.char.userData.animate(dt, 0, false);   // the idle loop underneath, then the sitting pose on top
  if (h.pose) return;
  const c = ridePose(r.def, t, poseFrame('', 0));
  h.char.position.y = p.y + r.body.position.y - (r.def.hover || 0) + (r.def.sit === 'stand' ? r.seatY : r.seatY - (0.95 + c.y));
  if (h.char.userData.pose) h.char.userData.pose(c);
  if (h === player) {
    r.stepT -= dt;
    if (r.def.fly && r.stepT <= 0 && h.speed > 2 && !h.air) { sound.ride(r.def.snd, 'step', p.x, p.y + 1, p.z); r.stepT = r.def.snd === 'hoof' ? 0.34 : r.def.snd === 'flap' ? 0.7 : 0.45; }
  }
}
async function hopOn(id) {
  if (busy || !mounts.own.has(id) || !player.char) return;
  if (riding && riding.id === id) return;
  if (riding) hopOff(true);
  if (player.pose) endPose(player);
  const want = id; mounts.on = id; saveMounts(mounts);
  toast(MOUNT_BY_ID[id].icon + ' Calling your ' + MOUNT_BY_ID[id].name.toLowerCase() + '…');
  const m = await makeMount(id);
  if (!m) { toast('That mount could not load. Try again in a moment.'); return; }
  if (mounts.on !== want || (riding && riding.id === id)) return;   // you picked another one while this loaded
  riding = {id, ...m, stepT: 0}; scene.add(m.group);
  if (m.def.fly) sound.ride(m.def.snd, 'on', player.pos.x, player.pos.y + 1, player.pos.z);   // ground mounts play their own call (sound.ground) burst(player.pos.x, player.pos.y + 0.4, player.pos.z);
  toast(m.def.icon + ' Riding your ' + m.def.name.toLowerCase() + (m.def.fly ? ' · hold Space (or ⤒) to fly up' : '') + ' · R to hop off');
  hud(); if (stable) drawStable();
}
function hopOff(quiet) {
  if (!riding) return;
  scene.remove(riding.group); riding = null; sound.fly(0, null); sound.ground(0, null);
  if (player.char && player.char.userData.pose) player.char.userData.pose(poseFrame('', 0));
  if (!quiet) { sound.ride('', 'off', player.pos.x, player.pos.y + 1, player.pos.z); toast('You hopped off.'); }
  if (player.air) player.vel.y = Math.min(player.vel.y, 0);
  hud(); if (stable) drawStable();
}
function toggleRide() {
  if (riding) { hopOff(); return; }
  const id = mounts.on && mounts.own.has(mounts.on) ? mounts.on : [...mounts.own][0];
  if (id) hopOn(id); else openStable();
}
async function setRemoteMount(rp, id) {
  rp.mt = id; rp.sndMem = null;   // a fresh memory, so the new mount's call plays
  if (rp.ride) { scene.remove(rp.ride.group); rp.ride = null; if (rp.char.userData.pose) rp.char.userData.pose(poseFrame('', 0)); }
  if (!id) return;
  const m = await makeMount(id);
  if (!m || rp.mt !== id || !remotes.has(rp.id)) return;   // changed again, or left, while loading
  rp.ride = {id, ...m}; scene.add(m.group);
}
$('#bMount').onclick = () => stable ? closeStable() : openStable();
function openStable() {
  if (busy) return;
  stable = true; setBusy(true); drawStable();
}
function drawStable() {
  if (!stable) return;
  const coins = coinsLeft();
  panel.hidden = false; panel.className = 'panel build wear';
  panel.innerHTML = '<div class="phead"><h2>🐴 Stable</h2><button class="x" aria-label="Done">✕</button></div><div class="pbody">' +
    '<div class="bcoins">' + (guest ? 'Guests can ride the free pelican. <a href="index.html">Make a Gym Quest profile</a> to earn coins and unlock the others.' : '🪙 <b>' + coins + '</b> coins · earn more in gym challenges') + '</div>' +
    '<div class="bgrid">' + MOUNTS.map(d => {
      const own = mounts.own.has(d.id), on = riding && riding.id === d.id;
      return '<button class="bitem' + (on ? ' on' : '') + '" data-mt="' + d.id + '"' + (!own && (guest || d.cost > coins) ? ' data-poor="1"' : '') + '><span>' + d.icon + '</span><b>' + esc(d.name) + '</b><i>' +
        (on ? '✅ Riding' : own ? (d.cost ? '✓ Ride it' : '🎁 Free · ride it') : '🔒 🪙 ' + d.cost) + '</i><small>' + (d.fly ? '🪽 flies' : '💨 fast') + '</small></button>';
    }).join('') + '</div>' +
    (riding ? '<div class="bsel"><b>' + riding.def.icon + ' ' + esc(riding.def.name) + '</b><button class="btn" data-off="1">Hop off</button></div>' : '') +
    '<p class="hint">Ground mounts run faster · flying ones climb while you hold Space · R hops on or off · Esc when done</p></div>';
  panel.querySelector('.x').onclick = closeStable;
  panel.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.off) { hopOff(); return; }
    const d = MOUNT_BY_ID[b.dataset.mt]; if (!d) return;
    if (!mounts.own.has(d.id)) {
      if (guest || !window.GQCoins || !GQCoins.spend(d.cost)) { toast('You need 🪙 ' + d.cost + ' coins. Win gym challenges to earn more!'); return; }
      mounts.own.add(d.id); saveMounts(mounts); toast('🎉 The ' + d.name.toLowerCase() + ' is yours!'); hud();
    }
    closeStable(); hopOn(d.id);
  };
}
function closeStable() {
  if (!stable) return;
  stable = false; panel.hidden = true; panel.innerHTML = ''; panel.onclick = null; setBusy(false);
}

let wardrobe = null;
$('#bWear').onclick = () => wardrobe ? closeWardrobe() : openWardrobe();
function openWardrobe() {
  if (busy) return;
  wardrobe = {slot: 'head', pick: null, try: {...wear.on}};
  setBusy(true); savedPitch = cam.pitch; cam.yaw = player.ry; cam.focus = {x: player.pos.x, z: player.pos.z, dist: 5.5, pitch: 0.2};
  drawWardrobe();
}
function tryOn(on) { wardrobe.try = on; dress(player.char, on); }
function drawWardrobe() {
  const w = wardrobe; if (!w) return;
  const coins = coinsLeft(), keep = panel.className === 'panel build wear' ? panel.scrollTop : 0, pick = w.pick && WEAR_BY_ID[w.pick];
  panel.hidden = false; panel.className = 'panel build wear';
  panel.innerHTML = '<div class="phead"><h2>👕 Wardrobe</h2><button class="x" aria-label="Done">✕</button></div><div class="pbody">' +
    '<div class="bcoins">' + (guest ? 'Guests can wear the free things. <a href="index.html">Make a Gym Quest profile</a> to earn coins.' : '🪙 <b>' + coins + '</b> coins · earn more in gym challenges') + '</div>' +
    '<div class="btabs">' + SLOTS.map(([k, l]) => '<button class="' + (k === w.slot ? 'on' : '') + '" data-slot="' + k + '">' + l + '</button>').join('') + '</div>' +
    '<div class="bgrid">' + WEAR.filter(x => x.slot === w.slot).map(x => {
      const own = wear.own.has(x.id), p = priceOf(x), on = w.try[x.slot] === x.id;
      return '<button class="bitem' + (on ? ' on' : '') + '" data-wear="' + x.id + '"' + (!own && (guest || p > coins) ? ' data-poor="1"' : '') + '><span>' + x.icon + '</span><b>' + esc(x.name) + '</b><i>' + (own ? (on ? '✅ Wearing' : '✓ Yours') : p ? '🪙 ' + p : 'Free') + '</i></button>';
    }).join('') + '</div>' +
    (pick ? '<div class="bsel"><b>' + pick.icon + ' ' + esc(pick.name) + '</b>' + (wear.own.has(pick.id) ? '<button class="btn" data-off="1">Take off</button>'
      : '<button class="btn" data-buy="1"' + (guest && priceOf(pick) ? ' disabled' : '') + '>' + (priceOf(pick) ? 'Buy for 🪙 ' + priceOf(pick) : 'Get it free') + '</button><span class="lead">Trying it on: buy it to keep it.</span>') + '</div>' : '') +
    '<p class="hint">One thing per slot · drag to look around · C or Esc when done</p></div>';
  panel.scrollTop = keep;
  panel.querySelector('.x').onclick = closeWardrobe;
  panel.onclick = e => {
    const t = e.target.closest('button'); if (!t || t.disabled) return;
    if (t.dataset.slot) { w.slot = t.dataset.slot; w.pick = null; drawWardrobe(); return; }
    if (t.dataset.wear) {
      const x = WEAR_BY_ID[t.dataset.wear], on = {...w.try};
      if (on[x.slot] === x.id && w.pick === x.id) { delete on[x.slot]; w.pick = null; } else { on[x.slot] = x.id; w.pick = x.id; }
      tryOn(on); if (wear.own.has(x.id)) keepOutfit(); drawWardrobe(); return;
    }
    if (t.dataset.off) { const on = {...w.try}; delete on[pick.slot]; w.pick = null; tryOn(on); keepOutfit(); drawWardrobe(); return; }
    if (t.dataset.buy) {
      const p = priceOf(pick);
      if (p && (guest || !window.GQCoins || !GQCoins.spend(p))) { toast('You need 🪙 ' + p + ' coins. Win gym challenges to earn more!'); return; }
      wear.own.add(pick.id); keepOutfit(); toast('🎉 ' + pick.name + ' is yours!'); drawWardrobe(); hud();
    }
  };
}
/* save what is on, keeping only owned things (anything still being tried on comes off when the wardrobe closes) */
function keepOutfit() { const on = {}; for (const [s] of SLOTS) if (wear.own.has(wardrobe.try[s])) on[s] = wardrobe.try[s]; wear.on = on; saveWear(wear); }
function closeWardrobe() {
  if (!wardrobe) return;
  wardrobe = null; dress(player.char, wear.on);
  cam.pitch = savedPitch; cam.focus = null; panel.hidden = true; panel.innerHTML = ''; panel.onclick = null; setBusy(false);
}

/* build mode: pick an item, colour and turn it, then click a free spot on the grid */
function openBuild() {
  if (homeOwner !== 'me' || !onHome()) { goHome(); return; }
  build = {cat: 'Houses', def: null, rot: 0, col: 0, tool: 'place', carry: null, gx: 0, gz: 0};
  setBusy(true); home.showGrid(true);
  savedPitch = cam.pitch; cam.pitch = 1.05; cam.focus = {x: HOME.x, z: HOME.z, dist: 48};
  drawBuild();
}
function drawBuild() {
  const b = build; if (!b) return;
  const coins = coinsLeft();
  const items = CATALOG.filter(c => c.cat === b.cat), keepScroll = panel.className === 'panel build' ? panel.scrollTop : 0;
  panel.hidden = false; panel.className = 'panel build';
  panel.innerHTML = '<div class="phead"><h2>🔨 Build</h2><button class="x" aria-label="Done">✕</button></div><div class="pbody">' +
    '<div class="bcoins">' + (guest ? 'Guests can move the starter things around. <a href="index.html">Make a Gym Quest profile</a> to earn coins.' : '🪙 <b>' + coins + '</b> coins to spend · earn more in gym challenges') + '</div>' +
    '<div class="btools">' + [['place', '➕ Add'], ['move', '✋ Move'], ['remove', '🗑️ Remove']].map(([k, l]) => '<button class="btn' + (b.tool === k ? ' on' : '') + '" data-tool="' + k + '">' + l + '</button>').join('') + '</div>' +
    (b.tool === 'place' ? '<div class="btabs">' + CATS.map(c => '<button class="' + (c === b.cat ? 'on' : '') + '" data-cat="' + c + '">' + c + '</button>').join('') + '</div>' +
      '<div class="bgrid">' + items.map(c => '<button class="bitem' + (b.def === c ? ' on' : '') + '" data-item="' + c.id + '"' + (!guest && c.cost > coins ? ' data-poor="1"' : '') + '><span>' + c.icon + '</span><b>' + esc(c.name) + '</b><i>🪙 ' + c.cost + '</i></button>').join('') + '</div>' : '') +
    (b.tool === 'move' ? '<p class="lead">' + (b.carry ? 'Click a free spot to put the <b>' + esc(b.def.name) + '</b> down.' : 'Click something on your island to pick it up.') + '</p>' : '') +
    (b.tool === 'remove' ? '<p class="lead">Click something to take it away. You get its coins back (starter gifts give none).</p>' : '') +
    (b.def && (b.tool === 'place' || b.carry) ? '<div class="bsel"><b>' + b.def.icon + ' ' + esc(b.def.name) + '</b>' +
      (b.def.colour ? '<div class="swatch">' + WALLS.map((w, i) => '<button style="background:linear-gradient(135deg,' + w + ' 50%,' + ROOFS[i] + ' 50%)" class="' + (b.col === i ? 'on' : '') + '" data-col="' + i + '" aria-label="Colour ' + (i + 1) + '"></button>').join('') + '</div>' : '') +
      (b.def.size > 1 || !b.def.pet ? '<button class="btn" data-rot="1">↻ Turn (R)</button>' : '') + '</div>' : '') +
    '<p class="hint">' + home.layout.items.length + ' of ' + MAX_ITEMS + ' things · drag to look around · scroll to zoom · Esc when done</p></div>';
  panel.scrollTop = keepScroll;
  panel.querySelector('.x').onclick = exitBuild;
  panel.onclick = e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.tool) { b.tool = t.dataset.tool; b.carry = null; b.def = null; home.setGhost(null); drawBuild(); }
    else if (t.dataset.cat) { b.cat = t.dataset.cat; drawBuild(); }
    else if (t.dataset.item) { b.def = BY_ID[t.dataset.item]; drawBuild(); }
    else if (t.dataset.col) { b.col = +t.dataset.col; drawBuild(); ghostAt(); }
    else if (t.dataset.rot) { b.rot = (b.rot + 1) % 4; ghostAt(); }
  };
}
function exitBuild() {
  if (!build) return;
  if (build.carry) { const L = home.layout; L.items.push(build.carry.item); saveHome(L); }   // put a carried thing back where it was
  build = null; home.setGhost(null); home.showGrid(false);
  cam.pitch = savedPitch; cam.focus = null; panel.hidden = true; panel.innerHTML = ''; panel.onclick = null; setBusy(false);
  unstick(); hud();
}
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitP = new THREE.Vector3();
function aim(e) { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, camera); }
function ghostAt() { const b = build; if (!b) return; home.setGhost(b.def && (b.tool === 'place' || b.carry) ? b.def : null, b.gx, b.gz, b.rot, b.col, b.def && home.free(b.def, b.gx, b.gz)); }
let bDown = null;
canvas.addEventListener('pointermove', e => {
  if (!build) return; aim(e);
  if (ray.ray.intersectPlane(ground, hitP)) { const [gx, gz] = home.cellAt(hitP.x, hitP.z); if (gx !== build.gx || gz !== build.gz) { build.gx = gx; build.gz = gz; ghostAt(); } }
});
canvas.addEventListener('pointerdown', e => { if (build) bDown = {x: e.clientX, y: e.clientY}; });
canvas.addEventListener('pointerup', e => {
  if (!build || !bDown) return; const moved = Math.hypot(e.clientX - bDown.x, e.clientY - bDown.y); bDown = null;
  if (moved > 6) return;   // that was a camera drag
  aim(e); if (ray.ray.intersectPlane(ground, hitP)) { [build.gx, build.gz] = home.cellAt(hitP.x, hitP.z); }
  buildClick();
});
function buildClick() {
  const b = build, L = home.layout;
  if (b.tool === 'remove' || (b.tool === 'move' && !b.carry)) {
    let idx = home.pick(ray);
    if (idx < 0) idx = home.occ.get(b.gx + ',' + b.gz) ?? -1;
    if (idx < 0) { toast(b.tool === 'move' ? 'Click on something to pick it up.' : 'Click on something to take it away.'); return; }
    const it = L.items[idx], def = BY_ID[it[0]];
    L.items.splice(idx, 1);
    if (b.tool === 'remove') { if (!it[5] && !guest && window.GQCoins) GQCoins.refund(def.cost); saveHome(L); toast('🗑️ ' + def.name + ' taken away' + (it[5] || guest ? '.' : ': +' + def.cost + ' coins back.')); drawBuild(); hud(); return; }
    b.carry = {item: it}; b.def = def; b.rot = it[3]; b.col = it[4]; saveHome(L); ghostAt(); drawBuild(); return;
  }
  if (!b.def) { toast('Pick something to build first.'); return; }
  if (!home.free(b.def, b.gx, b.gz)) { toast('That spot is taken or off the edge.'); return; }
  if (b.carry) {
    const it = b.carry.item; it[1] = b.gx; it[2] = b.gz; it[3] = b.rot; it[4] = b.col;
    L.items.push(it); b.carry = null; b.def = null; home.setGhost(null); saveHome(L); drawBuild(); return;
  }
  if (L.items.length >= MAX_ITEMS) { toast('Your island is full (' + MAX_ITEMS + ' things). Take something away first.'); return; }
  if (guest) { toast('Make a Gym Quest profile to earn coins for new things.'); return; }
  if (!window.GQCoins || !GQCoins.spend(b.def.cost)) { toast('You need 🪙 ' + b.def.cost + ' coins. Win gym challenges to earn more!'); return; }
  L.items.push([b.def.id, b.gx, b.gz, b.rot, b.col, 0]); saveHome(L);
  burst(HOME.x + b.gx * HCELL, 1.5, HOME.z + b.gz * HCELL); toast('🎉 ' + b.def.name + ' built! −' + b.def.cost + ' coins');
  drawBuild(); ghostAt(); hud();
}
function celBtn() { const b = $('#bCel'); if (b) { b.classList.toggle('on', cel.on); b.title = 'Cel shaded look: ' + (cel.on ? 'on' : 'off'); } }
if ($('#bCel')) { celBtn(); $('#bCel').onclick = () => { cel.set(!cel.on); celBtn(); toast(cel.on ? '🎨 Cel shaded look on' : '🎨 Normal look'); }; }
if ($('#bSound')) { soundBtn(); $('#bSound').onclick = () => { sound.start(); sound.setMuted(!sound.muted); soundBtn(); }; }
$('#bIsland').onclick = () => { if (homeOwner === 'me' && onHome()) (build ? exitBuild() : openBuild()); else goHome(); };

/* ---------------- maths tools from the main app (manips/), in towns and in the Hub's Tool Library ---------------- */
const toolKiosks = [];   // {x, z, spin}
function kiosk(parent, x, z, icon, big, name, face) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  if (face != null) g.rotation.y = face;
  const s = big ? 1.6 : 1, m = propMesh('tool-kiosk');
  let top;
  if (m) { m.scale.setScalar(fitHeight('tool-kiosk', 2.7 * s)); g.add(m); top = 2.7 * s; }   // generated stand (Tripo)
  else {
    const base = part(new THREE.CylinderGeometry(0.9 * s, 1.05 * s, 0.5, 6), '#e7ecff', 0.04); base.position.y = 0.25; g.add(base);
    const post = part(new THREE.CylinderGeometry(0.16 * s, 0.16 * s, 1.4 * s, 8), '#5b7cff', 0.05); post.position.y = 0.5 + 0.7 * s; g.add(post);
    const box = part(new THREE.BoxGeometry(1.5 * s, 1.1 * s, 0.25 * s), '#ffc83a', 0.05); box.position.y = 0.5 + 1.4 * s + 0.5 * s; g.add(box);
    top = 0.5 + 1.9 * s;
  }
  const ic = textSprite(name ? [{text: icon, size: 70}, {text: '🧰 ' + name, size: 34}] : [{text: icon, size: 90}], name ? {height: 1.15} : {bg: false, height: 0.9 * s});
  ic.position.y = top + (name ? 1.25 : 1.0) * s; g.add(ic);
  toolKiosks.push({ic, y0: ic.position.y, ph: x * 0.3 + z});
  return g;
}
function buildToolLibrary() {
  const x = 23.3, z = -23.3, m = propMesh('tool-library');
  let h = 6.4, r = 1.6;
  if (m) {   // generated library building (Tripo), facing the Hub centre
    m.scale.setScalar(fitWidth('tool-library', 6.5)); m.position.set(x, 0, z); m.rotation.y = Math.atan2(-x, -z); scene.add(m);
    h = A['tool-library'].size.y * fitWidth('tool-library', 6.5) + 1.6; r = 3;
  } else kiosk(scene, x, z, '🧰', true);
  const lab = textSprite([{text: '🧰 Maths Tool Library', size: 46}, {text: TOOLS.length + ' tools from the main app', size: 28, color: '#ffe08a', bold: false}], {height: 1.2});
  lab.position.set(x, h, z); scene.add(lab);
  colliders.push({x, z, r});
  interact.push({kind: 'library', x, z, r: r + 1.8});
}
function buildTownTools(tv) {
  const list = toolsForTown(tv.t); if (!list.length) return;
  const k = tv.t.gyms.length, base = Math.PI / Math.max(2, k) + Math.PI / Math.max(1, k);   // between the first two gyms (opposite a lone gym)
  list.forEach((tool, i) => {
    const a = base + (i - (list.length - 1) / 2) * 0.42, x = tv.x + Math.cos(a) * 11.3, z = tv.z + Math.sin(a) * 11.3;
    kiosk(tv.detail, x, z, tool.icon, false, tool.name, Math.atan2(tv.x - x, tv.z - z));
    colliders.push({x, z, r: 1.0});
    interact.push({kind: 'tool', tool, x, z, r: 2.4});
  });
}
let toolOpen = null;
function openLibrary(filter) {
  setBusy(true); cam.focus = null;
  panel.hidden = false; panel.className = 'panel warp';
  panel.innerHTML = '<div class="phead"><h2>🧰 Maths Tool Library</h2><button class="x" aria-label="Close">✕</button></div><div class="pbody">' +
    '<p class="lead">The hands-on tools from Math Reinforcement. Each one also stands in the towns it belongs to. Every correct answer in a tool earns a ⭐.</p>' +
    '<input class="winp" id="tq" type="search" placeholder="Search a tool…" autocomplete="off" value="' + esc(filter || '') + '"><div id="tlist"></div></div>';
  panel.querySelector('.x').onclick = closeAll;
  const q = panel.querySelector('#tq'), list = panel.querySelector('#tlist');
  const draw = () => {
    const term = q.value.trim().toLowerCase(); let html = '';
    for (const grp of TOOL_GROUPS) {
      const ts = TOOLS.filter(t => t.group === grp && (!term || (t.name + ' ' + grp).toLowerCase().includes(term))); if (!ts.length) continue;
      html += '<h3>' + grp + '</h3><div class="wgyms">' + ts.map(t => '<button class="wg" data-tool="' + t.id + '">' + t.icon + ' ' + esc(t.name) + '</button>').join('') + '</div>';
    }
    list.innerHTML = html || '<p class="muted">No tool matches that.</p>';
  };
  q.addEventListener('input', draw); draw();
  panel.onclick = e => { const b = e.target.closest('[data-tool]'); if (b) openTool(TOOL_BY_ID[b.dataset.tool]); };
}
function openTool(tool) {
  if (!tool) return;
  panel.hidden = true; panel.innerHTML = ''; panel.onclick = null; setBusy(true);
  const w = $('#toolwin'); w.hidden = false;
  w.querySelector('.tname').textContent = tool.icon + ' ' + tool.name;
  const fr = w.querySelector('iframe'); fr.src = 'manips/' + tool.id + '.html';
  toolOpen = {tool, seen: new Set(), stars: 0, obs: null};
  w.querySelector('.tstars').textContent = '';
  fr.onload = () => watchTool(fr);
}
/* a correct check in a tool shows a ".msg.ok" box starting "Correct": each new one earns a star (at most 10 each time a tool is opened) */
function watchTool(fr) {
  const to = toolOpen; if (!to) return;
  let doc; try { doc = fr.contentDocument; } catch (e) { return; }
  if (!doc || !doc.body) return;
  const check = () => {
    doc.querySelectorAll('.msg.ok, .msg.good, .feedback.ok').forEach(el => {
      const txt = (el.textContent || '').trim(); if (!/^(correct|well done|yes|right)/i.test(txt)) return;
      const key = txt.slice(0, 160) + '|' + (el.closest('[data-mpq]')?.dataset.mpq || ''); if (to.seen.has(key)) return;
      to.seen.add(key); if (to.stars >= 10) return;
      to.stars++; stats.stars++; save('gq.w3d.stats.v1', stats); hud();
      $('#toolwin .tstars').textContent = '⭐ +' + to.stars;
    });
  };
  to.obs = new MutationObserver(() => { clearTimeout(to.t); to.t = setTimeout(check, 120); });
  to.obs.observe(doc.body, {subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class']});
}
function closeTool() {
  if (!toolOpen) return;
  if (toolOpen.obs) toolOpen.obs.disconnect();
  const n = toolOpen.stars, name = toolOpen.tool.name; toolOpen = null;
  const w = $('#toolwin'); w.hidden = true; w.querySelector('iframe').src = 'about:blank';
  setBusy(false); if (n) toast('⭐ +' + n + ' stars from ' + name);
}
$('#toolwin .x').onclick = closeTool;
addEventListener('message', e => { if (e.origin === location.origin && e.data && e.data.gqTool === 'close') closeTool(); });

/* ---------------- boot ---------------- */
(async function boot() {
  await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]);
  const models = loadAssets((d, n) => { $('#loading span').textContent = 'Loading 3D models ' + d + '/' + n + '…'; });
  await startScreen();
  $('#loading').hidden = false; await models;
  prog = load(progKey(), {badges: {}, attempts: {}}); prog.best = prog.best || {}; prog.attempts = prog.attempts || {}; prog.badges = prog.badges || {};
  if (!profile.char) profile.char = AV.randomCfg(profile.name);
  buildWorld();
  player.char = makeChar(profile.char); scene.add(player.char); dress(player.char, wear.on);
  player.tag = nameTag(profile.name, profile.level, 0, '#ffffff'); player.tag.position.y = 2.55; player.char.add(player.tag);
  cam.yaw = 0; cam.target.set(0, 1.7, 18); camera.position.set(0, 6, 27);
  startNet(); hud(); cullTowns();
  if (cloud) cloud.save(profile.name, myLayout().items);   // keep the saved copy up to date (and save islands built before cloud save)
  $('#loading').hidden = true; $('#hud').hidden = false;
  setTimeout(() => loadHomeAssets(), 4000);   // home-island models load in the background once the world is up
  if (!load('gq.w3d.seenhelp', false)) { $('#help').hidden = false; save('gq.w3d.seenhelp', true); }
  $('#helpBtn').onclick = () => { $('#help').hidden = !$('#help').hidden; };
  $('#help').onclick = () => { $('#help').hidden = true; };
  window.__gq3d = {cel, walk, jumpPads, mounts, hopOn, hopOff, get riding() { return riding; }, player, cam, playPose, fliers: () => fliers, remotes, wildlife: () => wildlife, world: () => world, sound, stations, townViews, openStation, openGym, net: () => net, scene, camera, renderer, stats, teleport: (x, z) => { player.pos.set(x, groundAt(x, z) ?? 0, z); player.vel.set(0, 0, 0); player.safe.copy(player.pos); }, pads, warpTo, openWarp, toggleMap, mapV, gymIndex, home: () => home, goHome, openBuild, exitBuild, visit, build: () => build, openTool, openLibrary, closeTool, toolOpen: () => toolOpen, openIsles, cloud: () => cloud};
  frame();
})();
