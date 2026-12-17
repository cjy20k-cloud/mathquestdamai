/* Gym Quest 3D: the floating-island look from the concept art (gym-quest/concept/floating-islands-*.jpg).
   All code-built, no model files:
   - makeIsland: a grassy top with an uneven rim over a deep, craggy rock underside (noise-displaced, layered rock
     colours), with roots and vines hanging off it
   - waterfalls: a stream across the grass that pours off the edge, with mist where it fades out
   - cloudSea: soft cloud sprites far below and on the horizon
   - islets: small floating islands around the world with ruins, standing stones, crystals, trees or a tower
   - airships, an armillary-sphere landmark and rope bridges with plank decks and sagging rope rails
   update(dt, t) animates water, mist, islets, airships and the armillary. */
import * as THREE from '../../vendor/three/three.module.min.js';
import {mergeGeometries} from '../../vendor/three/addons/utils/BufferGeometryUtils.js';
import {litMat, natural} from './kit.js';
import {A, propMesh, fitHeight} from './assets.js';

/* ---------- value noise ---------- */
function hash3(x, y, z) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
const sm = t => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t;
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), u = sm(x - xi), v = sm(y - yi), w = sm(z - zi);
  const c = (a, b, d) => hash3(xi + a, yi + b, zi + d);
  return lerp(lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v), lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const fbm = (x, y, z) => vnoise(x, y, z) * 0.55 + vnoise(x * 2.07, y * 2.07, z * 2.07) * 0.3 + vnoise(x * 4.3, y * 4.3, z * 4.3) * 0.15;

/* ---------- materials and textures ---------- */
const M = {}; const mat = (key, p) => M[key] || (M[key] = litMat(p));
const ROCK = ['#7f6d5b', '#8e7d69', '#6e5d4d', '#8a8378', '#76695e', '#9a8a73'].map(c => natural(c));
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
let softTex = null;
function soft() {   // a soft round puff, for mist and cloud sprites
  return softTex || (softTex = canvasTex(128, 128, (x, w) => {
    for (let i = 0; i < 7; i++) { const cx = 64 + (Math.random() - 0.5) * 50, cy = 64 + (Math.random() - 0.5) * 30, r = 26 + Math.random() * 30;
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(255,255,255,0.85)'); g.addColorStop(0.6, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); }
  }));
}
function waterTex() {
  const t = canvasTex(64, 256, (x, w, h) => {
    x.fillStyle = 'rgba(175,215,240,0.8)'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { const px = Math.random() * w, len = 20 + Math.random() * 90, py = Math.random() * h, a = 0.25 + Math.random() * 0.6;
      x.fillStyle = 'rgba(255,255,255,' + a + ')'; x.fillRect(px, py, 1 + Math.random() * 3, len); x.fillRect(px, py - h, 1 + Math.random() * 3, len); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

let fadeTex = null;
function fade() {   // opaque at the top, gone at the bottom (read through uv1)
  if (fadeTex) return fadeTex;
  const c = document.createElement('canvas'); c.width = 4; c.height = 128; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#fff'); g.addColorStop(0.55, '#ddd'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 4, 128);
  fadeTex = new THREE.CanvasTexture(c); fadeTex.channel = 1; return fadeTex;
}

/* ---------- bakeStatic: merge every still, single-material mesh under root into one mesh per material ----------
   Cuts draw calls a lot (each little stone, post or crystal was its own call). Meshes with userData.keep (and
   everything under them), instanced meshes and multi-material meshes are left as they are. */
export function bakeStatic(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), byMat = new Map(), drop = [];
  (function walk(o, bob) {
    for (const c of o.children) {
      if (c.userData.keep) continue;
      const cb = c.userData.bob || bob;
      if (c.isMesh && !c.isInstancedMesh && !c.isSkinnedMesh && !Array.isArray(c.material) && c.geometry) {
        const m = new THREE.Matrix4().multiplyMatrices(inv, c.matrixWorld);
        if (!byMat.has(c.material)) byMat.set(c.material, {items: [], cast: false, recv: false});
        const e = byMat.get(c.material); e.items.push({geo: c.geometry, m, bob: cb}); e.cast = e.cast || c.castShadow; e.recv = e.recv || c.receiveShadow; drop.push(c);
      }
      walk(c, cb);
    }
  })(root, root.userData.bob);
  for (const c of drop) c.parent.remove(c);
  for (const [mat, e] of byMat) {
    const names = new Set(); e.items.forEach(i => Object.keys(i.geo.attributes).forEach(k => names.add(k)));
    if (!mat.vertexColors) names.delete('color');
    const geos = e.items.map(({geo, m}) => {
      const g = (geo.index ? geo.toNonIndexed() : geo.clone()); g.applyMatrix4(m);
      for (const k of Object.keys(g.attributes)) if (!names.has(k)) g.deleteAttribute(k);
      for (const k of names) if (!g.attributes[k]) { const ref = e.items.find(i => i.geo.attributes[k]).geo.attributes[k]; g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * ref.itemSize), ref.itemSize)); }
      g.clearGroups(); g.morphAttributes = {}; return g;
    });
    if (e.items.some(i => i.bob)) geos.forEach((g, k) => { const b = e.items[k].bob || [0, 0], n = g.attributes.position.count, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = b[0]; a[i * 2 + 1] = b[1]; } g.setAttribute('aBob', new THREE.BufferAttribute(a, 2)); });
    const merged = mergeGeometries(geos); if (!merged) continue;
    const mesh = new THREE.Mesh(merged, mat); mesh.castShadow = e.cast; mesh.receiveShadow = e.recv; root.add(mesh);
  }
  return root;
}

/* ---------- bobbing: a copy of the material that moves vertices up and down by their aBob [phase, amplitude] ---------- */
const bobTime = {value: 0};
function bobMaterial(m) {
  const b = m.clone();
  b.onBeforeCompile = sh => {
    sh.uniforms.uBobT = bobTime;
    sh.vertexShader = 'attribute vec2 aBob;\nuniform float uBobT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y += sin(uBobT * 0.35 + aBob.x) * aBob.y;');
  };
  b.customProgramCacheKey = () => 'bob';
  return b;
}

/* ---------- billboard puffs: clouds and mist in ONE instanced draw call (sprites cost a draw call each) ---------- */
/* items: [{x, y, z, sx, sy, a, pulse, ph}] in world space. Faces the camera in the vertex shader. */
function puffMesh(items, color) {
  const geo = new THREE.PlaneGeometry(1, 1), n = items.length;
  const alpha = new Float32Array(n), pulse = new Float32Array(n * 2);
  items.forEach((p, i) => { alpha[i] = p.a; pulse[i * 2] = p.pulse || 0; pulse[i * 2 + 1] = p.ph || 0; });
  geo.setAttribute('aAlpha', new THREE.InstancedBufferAttribute(alpha, 1)); geo.setAttribute('aPulse', new THREE.InstancedBufferAttribute(pulse, 2));
  const mat = new THREE.ShaderMaterial({
    uniforms: {map: {value: soft()}, uTime: {value: 0}, uCol: {value: new THREE.Color(color)}},
    vertexShader: `attribute float aAlpha; attribute vec2 aPulse; uniform float uTime; varying vec2 vUv; varying float vA;
      void main() {
        vec4 mv = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float sx = length(instanceMatrix[0].xyz), sy = length(instanceMatrix[1].xyz);
        sx *= 1.0 + sin(uTime * 0.8 + aPulse.y) * 0.08 * aPulse.x;
        mv.xy += position.xy * vec2(sx, sy);
        vUv = uv; vA = aAlpha; gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 uCol; varying vec2 vUv; varying float vA;
      void main() { vec4 t = texture2D(map, vUv); gl_FragColor = vec4(uCol * t.rgb, t.a * vA); if (gl_FragColor.a < 0.01) discard;
      #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false
  });
  const m = new THREE.InstancedMesh(geo, mat, n), d = new THREE.Object3D();
  items.forEach((p, i) => { d.position.set(p.x, p.y, p.z); d.scale.set(p.sx, p.sy, 1); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.frustumCulled = false; m.renderOrder = 2;
  return m;
}

/* ---------- one island ---------- */
/* r: radius; opts: {topMat, sideMat, seed, depth, segs, roots}. The top surface is at y = 0. */
export function makeIsland(r, opts = {}) {
  const seed = opts.seed || 1, N = opts.segs || Math.max(40, Math.min(110, Math.round(r * 2.6)));
  const rim = a => 1.015 + 0.07 * fbm(Math.cos(a) * 1.7 + seed, Math.sin(a) * 1.7, seed * 0.37);   // always >= 1: the walkable disc is never wider than what you see
  const g = new THREE.Group();
  // grassy top: a short cylinder whose outer ring follows the uneven rim
  const top = new THREE.CylinderGeometry(r, r, 1, N, 1); top.translate(0, -0.5, 0);
  const p = top.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z); if (d > r * 0.98) { const f = rim(Math.atan2(z, x)); p.setX(i, x * f); p.setZ(i, z * f); } }
  top.computeVertexNormals();
  const topMesh = new THREE.Mesh(top, opts.single ? mat('gtop1', {color: natural('#6aa845')}) : [opts.sideMat || mat('gside', {color: '#557a35'}), opts.topMat || mat('gtop', {color: '#6aa845'}), opts.sideMat || mat('gside', {color: '#557a35'})]);
  topMesh.receiveShadow = true; g.add(topMesh);
  // rock underside: a lathe profile tapering to a point, pushed in and out by noise, with layered colours
  const d = opts.depth || r * 0.8 + 6;
  const prof = [[1.0, -0.9], [0.985, -1.7], [0.95, -2.8], [0.87, -0.16 * d], [0.76, -0.3 * d], [0.62, -0.44 * d], [0.48, -0.58 * d], [0.34, -0.72 * d], [0.21, -0.85 * d], [0.1, -0.94 * d], [0.02, -d]];
  // resample the profile so the rock has many rows (short faces, not long spikes)
  const pts = [];
  for (let k = 0; k < prof.length - 1; k++) { const [f0, y0] = prof[k], [f1, y1] = prof[k + 1], n = Math.max(1, Math.round((y0 - y1) / 1.6)); for (let j = 0; j < n; j++) { const u = j / n; pts.push(new THREE.Vector2(r * (f0 + (f1 - f0) * u), y0 + (y1 - y0) * u)); } }
  pts.push(new THREE.Vector2(r * prof[prof.length - 1][0], prof[prof.length - 1][1]));
  const und = new THREE.LatheGeometry(pts, N);
  const up = und.attributes.position, cols = new Float32Array(up.count * 3), c = new THREE.Color(), soil = natural('#6a4a32');
  for (let i = 0; i < up.count; i++) {
    let x = up.getX(i), y = up.getY(i), z = up.getZ(i);
    const a = Math.atan2(z, x), t = Math.min(1, Math.max(0, (-y - 1) / d)), k = Math.min(1, t / 0.12);
    const n = fbm(x * 0.09 + seed, y * 0.16, z * 0.09), ledge = Math.round(fbm(x * 0.05, y * 0.05 + seed, z * 0.05) * 4) / 4;
    const f = rim(a) * (1 + ((n - 0.5) * 0.42 + (ledge - 0.5) * 0.18) * k);
    x *= f; z *= f; y += (fbm(x * 0.2, y * 0.2, z * 0.2 + seed) - 0.5) * 1.2 * k;
    up.setXYZ(i, x, y, z);
    const band = fbm(seed * 3 + y * 0.35, x * 0.03, z * 0.03);
    c.copy(ROCK[Math.floor(band * ROCK.length) % ROCK.length]);
    if (y > -2.7) c.lerp(soil, 0.85); else c.multiplyScalar(1 - t * 0.35);
    c.multiplyScalar(0.85 + n * 0.3);
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  und.setAttribute('color', new THREE.BufferAttribute(cols, 3)); und.computeVertexNormals();
  const underMesh = new THREE.Mesh(und, mat('rockv', {color: '#ffffff', vertexColors: true, flatShading: true, roughness: 0.95}));
  g.add(underMesh);
  // hanging roots (brown) and vines (green)
  if (opts.roots !== false) {
    const R = rng(seed * 977), roots = [], vines = [];
    const nR = Math.round(r * 0.7), nV = Math.round(r * 0.5);
    for (let i = 0; i < nR + nV; i++) {
      const vine = i >= nR, a = R() * Math.PI * 2, f = rim(a) * (vine ? 1.0 : 0.95), y0 = vine ? -0.3 : -1.4 - R() * 2.5;
      const sx = Math.cos(a) * r * f, sz = Math.sin(a) * r * f, L = (vine ? 1.5 : 2.5) + R() * (vine ? 3.5 : 6), ox = Math.cos(a), oz = Math.sin(a);
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(sx, y0, sz), new THREE.Vector3(sx + ox * 0.3 + (R() - 0.5) * 0.6, y0 - L * 0.35, sz + oz * 0.3 + (R() - 0.5) * 0.6),
        new THREE.Vector3(sx + ox * 0.1 + (R() - 0.5) * 0.9, y0 - L * 0.7, sz + oz * 0.1 + (R() - 0.5) * 0.9), new THREE.Vector3(sx + (R() - 0.5) * 1.2, y0 - L, sz + (R() - 0.5) * 1.2)]);
      (vine ? vines : roots).push(new THREE.TubeGeometry(curve, 8, vine ? 0.05 : 0.07 + R() * 0.07, 4));
    }
    if (roots.length) g.add(new THREE.Mesh(mergeGeometries(roots), mat('root', {color: '#5a4130', roughness: 1})));
    if (vines.length) g.add(new THREE.Mesh(mergeGeometries(vines), mat('vine', {color: '#4f7f36', roughness: 1})));
  }
  g.userData = {r, depth: d, rim, seed};
  return g;
}
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ---------- stone pieces (also used by decor on the big islands) ---------- */
const STONE = '#9c968a';
export function standingStone(R, h = 2.4) {
  const geo = new THREE.BoxGeometry(0.8, h, 0.5, 1, 3, 1); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h + 0.5; p.setX(i, p.getX(i) * (1 - y * 0.35) + (R() - 0.5) * 0.08); p.setZ(i, p.getZ(i) * (1 - y * 0.25)); if (y > 0.99) p.setY(i, p.getY(i) + (R() - 0.5) * 0.4); }
  geo.translate(0, h / 2 - 0.1, 0); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat('stone', {color: STONE, flatShading: true, roughness: 0.95})); m.castShadow = true; m.rotation.set((R() - 0.5) * 0.12, R() * 6, (R() - 0.5) * 0.12); return m;
}
export function ruinArch(R) {
  const g = new THREE.Group(), sm2 = mat('stone', {color: STONE, flatShading: true, roughness: 0.95});
  const pillar = x => { const h = 3 + R() * 0.4, m = new THREE.Mesh(new THREE.BoxGeometry(0.7, h, 0.7), sm2); m.position.set(x, h / 2, 0); m.castShadow = true; g.add(m); return h; };
  const h = Math.min(pillar(-1.3), pillar(1.3));
  if (R() < 0.75) { const top = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.55, 0.8), sm2); top.position.set(0, h + 0.2, 0); top.rotation.z = (R() - 0.5) * 0.1; top.castShadow = true; g.add(top); }
  else { const fallen = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.55, 0.8), sm2); fallen.position.set(0.6, 0.28, 1.2); fallen.rotation.y = 0.5; g.add(fallen); }
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3 + R() * 0.25, 0), sm2); b.position.set((R() - 0.5) * 4, 0.2, (R() - 0.5) * 3); g.add(b); }
  return g;
}
export function crystals(R, s = 1) {
  const g = new THREE.Group(), cm = mat('crystal', {color: '#d9f0ff', emissive: '#8fd0ff', emissiveIntensity: 0.55, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.88, flatShading: true});
  const n = 3 + Math.floor(R() * 4);
  for (let i = 0; i < n; i++) {
    const h = (0.6 + R() * 1.4) * s, geo = new THREE.OctahedronGeometry(1, 0); geo.scale(0.22 * s, h, 0.22 * s);
    const m = new THREE.Mesh(geo, cm); m.position.set((R() - 0.5) * 0.9 * s, h * 0.7, (R() - 0.5) * 0.9 * s); m.rotation.set((R() - 0.5) * 0.7, R() * 6, (R() - 0.5) * 0.7); g.add(m);
  }
  return g;
}
function stoneTower(R) {
  const g = new THREE.Group(), sm2 = mat('stone', {color: STONE, flatShading: true, roughness: 0.95});
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.6, 6, 8), sm2); body.position.y = 3; body.castShadow = true; g.add(body);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.4, 0.8, 8), sm2); crown.position.y = 6.3; g.add(crown);
  for (let i = 0; i < 8; i += 2) { const mer = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.5), sm2); const a = i / 8 * Math.PI * 2; mer.position.set(Math.cos(a) * 1.45, 7, Math.sin(a) * 1.45); g.add(mer); }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.7, 2.2, 8), mat('roof', {color: '#7a4a3a', roughness: 0.8})); roof.position.y = 7.9; if (R() < 0.6) g.add(roof);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.2, 0.2), mat('door', {color: '#4a3324'})); door.position.set(0, 0.6, 1.5); g.add(door);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), mat('flag', {color: '#c9883a', side: THREE.DoubleSide})); flag.position.set(0.5, 9.4, 0); g.add(flag);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6), mat('door', {color: '#4a3324'})); pole.position.set(0, 9.2, 0); g.add(pole);
  return g;
}

/* ---------- the world dressing ---------- */
/* islands: [{x, z, r, group}] the big islands (their groups from makeIsland); free(x, z, pad): empty ground test
   bridges: [{x1, z1, x2, z2}] kept clear of islets. Returns {update, wet: [{x1, z1, x2, z2, w}], ropeBridge} */
export function dressWorld(scene, islands, free, R, bridges = []) {
  const anim = [], wet = [], falls = [];   // falls: world points for the waterfall sound
  const wmat = () => litMat({color: '#ffffff', map: waterTex(), transparent: true, opacity: 0.9, roughness: 0.15, emissive: '#cfeaff', emissiveIntensity: 0.25, side: THREE.DoubleSide, depthWrite: false});
  const streamMat = wmat(), fallMat = wmat(); fallMat.alphaMap = fade(); fallMat.opacity = 1; fallMat.emissiveIntensity = 0.4;
  anim.push({map: streamMat.map, v: -0.6}, {map: fallMat.map, v: -1.6});
  const mists = [], v3 = new THREE.Vector3();
  const mistAt = (parent, x, y, z, sx, sy, a, pulse) => { parent.updateMatrixWorld(true); v3.set(x, y, z).applyMatrix4(parent.matrixWorld); mists.push({x: v3.x, y: v3.y, z: v3.z, sx, sy, a, pulse, ph: R() * 6.28}); };

  /* a stream from inland to the rim at angle a, then a waterfall down the side */
  function waterfall(isl, a, w, inland, parent) {
    const r = isl.r, rim = isl.group.userData.rim, f = rim(a), ux = Math.cos(a), uz = Math.sin(a), px = -uz, pz = ux;
    const ex = ux * r * f, ez = uz * r * f;
    if (inland > 0) {   // the stream on the grass
      const sx = ex - ux * inland, sz = ez - uz * inland;
      const geo = new THREE.PlaneGeometry(w, inland + 0.6), suv = geo.attributes.uv; for (let i = 0; i < suv.count; i++) suv.setY(i, suv.getY(i) * inland / 6);
      const s = new THREE.Mesh(geo, streamMat);
      s.rotation.x = -Math.PI / 2; s.rotation.z = Math.atan2(ux, uz) + Math.PI; s.position.set((sx + ex) / 2, 0.035, (sz + ez) / 2); parent.add(s);
      wet.push({x1: isl.x + sx, z1: isl.z + sz, x2: isl.x + ex, z2: isl.z + ez, w: w + 1.5});
      const bank = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.9, inland + 0.6), mat('bank', {color: '#5d4a36', polygonOffset: true, polygonOffsetFactor: -1})); bank.rotation.copy(s.rotation); bank.position.set(s.position.x, 0.02, s.position.z); parent.add(bank);
    }
    // the fall: a ribbon that curves out over the edge and drops, widening as it goes
    const drop = Math.min(isl.group.userData.depth * 1.15, 55), SEG = 26, geo = new THREE.PlaneGeometry(1, 1, 1, SEG), p = geo.attributes.position, uv = geo.attributes.uv, uv1 = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const across = p.getX(i), v = 0.5 - p.getY(i);   // v: 0 at the lip, 1 at the bottom
      const out = 1.8 * Math.sqrt(v) + v * 1.5, y = 0.04 - drop * Math.pow(v, 1.35), ww = w * (1 + v * 1.3);
      p.setXYZ(i, ex + ux * out + px * across * ww, y, ez + uz * out + pz * across * ww); uv1[i * 2] = across + 0.5; uv1[i * 2 + 1] = 1 - v; uv.setY(i, (1 - v) * drop / 8);
    }
    geo.setAttribute('uv1', new THREE.BufferAttribute(uv1, 2)); geo.computeVertexNormals();
    parent.add(new THREE.Mesh(geo, fallMat));
    { parent.updateMatrixWorld(true); const fp = new THREE.Vector3(ex + ux * 2, -drop * 0.3, ez + uz * 2).applyMatrix4(parent.matrixWorld); falls.push({x: fp.x, y: fp.y, z: fp.z}); }
    // mist where it fades, and a little spray at the lip
    mistAt(parent, ex + ux * 4, -drop * 0.92, ez + uz * 4, w * 6, w * 4, 0.7, 1);
    mistAt(parent, ex + ux * 1.5, -1.2, ez + uz * 1.5, w * 2.2, w * 1.6, 0.45, 0);
  }
  // waterfalls on the big islands: away from the bridges, where a stream can cross empty ground
  islands.forEach((isl, k) => {
    const want = isl.home ? 0 : isl.r > 50 ? 3 : 2; let made = 0;
    for (let tries = 0; tries < 40 && made < want; tries++) {
      const a = R() * Math.PI * 2, ux = Math.cos(a), uz = Math.sin(a);
      if (bridges.some(b => { const bx = (b.x1 + b.x2) / 2 - isl.x, bz = (b.z1 + b.z2) / 2 - isl.z, L = Math.hypot(bx, bz) || 1; return (bx * ux + bz * uz) / L > 0.93; })) continue;
      const inland = 5 + R() * 6, w = 1.6 + R() * 1.4;
      let ok = true; for (let s = 0; s <= inland + 0.5; s += 1.5) { const d = isl.r - s; if (!free(isl.x + ux * d, isl.z + uz * d, w)) { ok = false; break; } }
      if (!ok) continue;
      waterfall(isl, a, w, inland, isl.group); made++;
    }
    // mist wisps around the base of each island
    for (let i = 0; i < 4; i++) { const a = R() * 6.28, rr = isl.r * (0.25 + R() * 0.3);   // wisps near the tip, below most of the rock
      mistAt(isl.group, Math.cos(a) * rr, -isl.group.userData.depth * (0.85 + R() * 0.25), Math.sin(a) * rr, isl.r * 1.1, isl.r * 0.35, 0.3, 0); }
  });

  islands.forEach(isl => bakeStatic(isl.group));

  // the cloud sea below and cloud banks on the horizon
  const cl = [];
  for (let i = 0; i < 190; i++) { const a = R() * 6.28, rr = Math.sqrt(R()) * 600, sc = 70 + R() * 90; cl.push({x: Math.cos(a) * rr, y: -48 + R() * 14, z: Math.sin(a) * rr, sx: sc, sy: sc * 0.45, a: 1}); }
  for (let i = 0; i < 40; i++) { const a = R() * 6.28, rr = 420 + R() * 200, sc = 120 + R() * 120; cl.push({x: Math.cos(a) * rr, y: -20 + R() * 40, z: Math.sin(a) * rr, sx: sc, sy: sc * 0.4, a: 1}); }
  const clouds = puffMesh(cl, '#fffaf2'); scene.add(clouds);

  // small floating islets with something on each
  const spots = [], isletRoot = new THREE.Group(); scene.add(isletRoot);   // islets bake into a handful of meshes; the bob is done in the shader
  const clear = (x, z, y, r) => islands.every(i => Math.hypot(x - i.x, z - i.z) > i.r + r + 16) && spots.every(s => Math.hypot(x - s.x, z - s.z) > s.r + r + 10) &&
    (y < -18 || y > 16 || bridges.every(b => { const dx = b.x2 - b.x1, dz = b.z2 - b.z1, L2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - b.x1) * dx + (z - b.z1) * dz) / L2)); return Math.hypot(x - b.x1 - dx * t, z - b.z1 - dz * t) > r + 14; }));
  function islet(x, y, z, r, kind) {
    const g = makeIsland(r, {seed: Math.floor(R() * 1e6), segs: 28, depth: r * 1.3 + 3, roots: true, single: true}); g.position.set(x, y, z); isletRoot.add(g);
    g.userData.bob = [R() * 6.28, 0.4 + R() * 0.8];
    if (kind === 'tree') { const nm = R() < 0.5 ? 'tree-round' : 'tree-pine', t = propMesh(nm); if (t) { t.scale.setScalar(fitHeight(nm, 3 + r * 0.4)); g.add(t); } else g.add(crystals(R, 1.2)); }
    else if (kind === 'ruin') { const a = ruinArch(R); a.scale.setScalar(Math.min(1.2, r / 4)); g.add(a); }
    else if (kind === 'stones') { const n = 5 + Math.floor(R() * 3); for (let i = 0; i < n; i++) { const s = standingStone(R, 1.6 + R() * 1.4), a = i / n * 6.28; s.position.set(Math.cos(a) * r * 0.55, 0, Math.sin(a) * r * 0.55); g.add(s); } }
    else if (kind === 'crystal') { const c = crystals(R, 1.3 + r * 0.08); g.add(c); }
    else if (kind === 'tower') { const t = stoneTower(R); t.scale.setScalar(Math.min(1.3, r / 6)); g.add(t); }
    if (kind === 'fall' || R() < 0.25) waterfall({x, z, r, group: g}, R() * 6.28, 0.7 + r * 0.06, Math.min(3, r * 0.4), g);
    spots.push({x, z, r});
    return g;
  }
  const KINDS = ['tree', 'ruin', 'stones', 'crystal', 'tower', 'tree', 'fall', 'crystal', 'ruin'];
  for (let i = 0, made = 0; i < 400 && made < 30; i++) {
    const a = R() * 6.28, rr = 60 + Math.sqrt(R()) * 330, x = Math.cos(a) * rr, z = Math.sin(a) * rr, y = -14 + R() * 44, r = 3 + R() * R() * 10;
    if (!clear(x, z, y, r)) continue;
    islet(x, y, z, r, KINDS[made % KINDS.length]); made++;
  }
  // the landmark: a brass armillary sphere on its own islet, like the concept art
  let armillary = null;
  for (let i = 0; i < 60 && !armillary; i++) {
    const a = Math.PI * 0.25 + i * 0.6, rr = 95 + i * 3, x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    if (!clear(x, z, 6, 11)) continue;
    const g = islet(x, 6, z, 10, 'none'), brass = litMat({color: '#c9a04a', metalness: 0.55, roughness: 0.35, emissive: '#3a2a08', emissiveIntensity: 0.3});
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.4, 1.4, 8), mat('stone', {color: STONE, flatShading: true})); base.position.y = 0.7; g.add(base);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 3.2, 10), brass); stand.position.y = 3; g.add(stand);
    const sph = new THREE.Group(); sph.position.y = 9; g.add(sph);
    const rings = [];
    [[5, 0], [4.6, 1], [4.2, 2], [3.8, 3]].forEach(([rad, i]) => { const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.16, 6, 64), brass); ring.rotation.set(i * 0.7, i * 1.1, i * 0.4); ring.castShadow = true; sph.add(ring); rings.push(ring); });
    const ecl = new THREE.Mesh(new THREE.TorusGeometry(5.4, 0.28, 6, 72), brass); ecl.rotation.x = Math.PI / 2 + 0.41; sph.add(ecl);
    const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 12, 6), brass); axis.rotation.z = 0.41; sph.add(axis);
    const core = new THREE.Mesh(new THREE.SphereGeometry(1.1, 20, 14), litMat({color: '#e8c06a', metalness: 0.4, roughness: 0.3, emissive: '#6a4a10', emissiveIntensity: 0.4})); sph.add(core);
    sph.userData.keep = true;
    armillary = {sph, rings, g, y: 6};
  }

  bakeStatic(isletRoot);
  isletRoot.children.forEach(m => { if (m.isMesh && m.geometry.attributes.aBob) m.material = bobMaterial(m.material); });
  const mistMesh = puffMesh(mists, '#ffffff'); scene.add(mistMesh);

  // airships on slow loops
  const ships = [];
  for (let i = 0; i < 4; i++) {
    const s = airship(R); scene.add(s.g);
    ships.push({...s, cx: (R() - 0.5) * 200, cz: (R() - 0.5) * 200, rad: 150 + R() * 170, y: 28 + R() * 26, w: (0.012 + R() * 0.01) * (R() < 0.5 ? -1 : 1), ph: R() * 6.28});
  }

  function update(dt, t) {
    for (const a of anim) a.map.offset.y += a.v * dt * 0.25;
    mistMesh.material.uniforms.uTime.value = t;
    bobTime.value = t;
    if (armillary) { const b = armillary.g.userData.bob; armillary.g.position.y = armillary.y + Math.sin(t * 0.35 + b[0]) * b[1]; armillary.sph.rotation.y += dt * 0.15; armillary.rings.forEach((r, k) => { r.rotation.x += dt * (0.08 + k * 0.03); }); }
    clouds.rotation.y += dt * 0.003;
    for (const s of ships) {
      const T = t * s.w + s.ph, x = s.cx + Math.cos(T) * s.rad, z = s.cz + Math.sin(T) * s.rad;
      const dx = -Math.sin(T) * Math.sign(s.w), dz = Math.cos(T) * Math.sign(s.w);
      s.g.position.set(x, s.y + Math.sin(t * 0.5 + s.ph) * 1.2, z); s.g.rotation.y = Math.atan2(dx, dz); s.g.rotation.z = Math.sin(t * 0.4 + s.ph) * 0.04;
      s.props.forEach(p => p.rotation.z += dt * 12);
    }
  }
  return {update, wet, falls};
}

/* a small sailing airship with side propellers */
function airship(R) {
  const g = new THREE.Group(), wood = mat('hull', {color: '#7a5434', roughness: 0.8}), dark = mat('hulld', {color: '#5a3c26', roughness: 0.8}), sail = mat('sail', {color: '#efe4cc', side: THREE.DoubleSide, roughness: 0.9});
  const hullGeo = new THREE.CylinderGeometry(1.4, 1.4, 8, 12, 1, true, Math.PI / 2, Math.PI); hullGeo.rotateX(Math.PI / 2); hullGeo.rotateZ(Math.PI);
  const hull = new THREE.Mesh(hullGeo, wood); hull.material.side = THREE.DoubleSide; g.add(hull);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.4, 2.6, 12, 1, false, Math.PI / 2, Math.PI), wood); bow.rotation.set(Math.PI / 2, 0, Math.PI); bow.position.z = 5.3; g.add(bow);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.15, 8), dark); deck.position.y = 0.02; g.add(deck);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.1, 2), dark); cabin.position.set(0, 0.6, -2.6); g.add(cabin);
  [[0, 1.2], [0, -1.2]].forEach(([x, z], i) => {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 5.5 - i, 6), dark); mast.position.set(x, 2.75 - i / 2, z); g.add(mast);
    const sl = new THREE.Mesh(new THREE.PlaneGeometry(3.2 - i * 0.6, 3 - i * 0.5, 4, 1), sail); const p = sl.geometry.attributes.position;
    for (let k = 0; k < p.count; k++) p.setZ(k, Math.cos(p.getX(k) / 1.6 * 1.2) * 0.35);
    sl.rotation.y = Math.PI / 2; sl.position.set(x, 3 - i * 0.5, z); g.add(sl);
  });
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.4), mat('flag', {color: '#c9883a', side: THREE.DoubleSide})); flag.position.set(0, 5.6, 1.6); flag.rotation.y = Math.PI / 2; g.add(flag);
  const props = [-1, 1].map(s => { const hub = new THREE.Group(); hub.position.set(s * 1.7, 0.2, -3.2); g.add(hub);
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 1, 8), dark); pod.rotation.x = Math.PI / 2; hub.add(pod);
    const blades = new THREE.Group(); blades.position.z = -0.6; hub.add(blades);
    for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.1, 0.04), mat('brass2', {color: '#b8903e', metalness: 0.4, roughness: 0.4})); b.rotation.z = k * 2.094; b.position.set(Math.sin(k * 2.094) * 0.45, Math.cos(k * 2.094) * 0.45, 0); blades.add(b); }
    return blades; });
  props.forEach(p => p.parent.userData.keep = true);
  bakeStatic(g);
  g.scale.setScalar(1.6 + R() * 0.6);
  return {g, props};
}

/* ---------- rope bridges ---------- */
/* planks with small gaps, two beams underneath, posts every few metres and sagging rope rails. Deck top at y = 0. */
export function ropeBridge(x1, z1, x2, z2, w, R) {
  const g = new THREE.Group(), dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz), ang = Math.atan2(dx, dz);
  g.position.set(x1, 0, z1); g.rotation.y = ang;   // local +z runs along the bridge
  const plankGeo = new THREE.BoxGeometry(w + 0.5, 0.14, 0.5), n = Math.floor(len / 0.6);
  const planks = new THREE.InstancedMesh(plankGeo, litMat({color: '#ffffff', roughness: 0.85}), n), d = new THREE.Object3D(), c = new THREE.Color();
  const tones = ['#9a6b43', '#8a5e3a', '#a77a4f', '#7d5535'].map(natural);
  for (let i = 0; i < n; i++) { d.position.set((R() - 0.5) * 0.12, -0.07, (i + 0.5) * len / n); d.rotation.set(0, (R() - 0.5) * 0.05, (R() - 0.5) * 0.03); d.updateMatrix(); planks.setMatrixAt(i, d.matrix); planks.setColorAt(i, c.copy(tones[Math.floor(R() * tones.length)])); }
  planks.receiveShadow = true; planks.castShadow = true; g.add(planks);
  const beamM = mat('beam', {color: '#5a3d27', roughness: 0.9});
  [-1, 1].forEach(s => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, len), beamM); b.position.set(s * w * 0.38, -0.3, len / 2); g.add(b); });
  const posts = Math.max(2, Math.round(len / 5) + 1), ropeM = mat('rope', {color: '#b89a6a', roughness: 1}), postM = mat('post', {color: '#4e3523', roughness: 0.9});
  const ropes = [];
  [-1, 1].forEach(s => {
    const x = s * (w / 2 + 0.15);
    for (let i = 0; i < posts; i++) { const z = i / (posts - 1) * len, end = i === 0 || i === posts - 1, h = end ? 1.9 : 1.45;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(end ? 0.2 : 0.13, end ? 0.24 : 0.15, h + 0.6, 6), postM); p.position.set(x, h / 2 - 0.3, z); p.castShadow = true; g.add(p); }
    [1.25, 0.65].forEach(hy => {
      const pts = []; for (let i = 0; i <= (posts - 1) * 6; i++) { const z = i / ((posts - 1) * 6) * len, u = (i % 6) / 6; pts.push(new THREE.Vector3(x, hy - Math.sin(u * Math.PI) * 0.22, z)); }
      ropes.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, 0.045, 4));
    });
  });
  g.add(new THREE.Mesh(mergeGeometries(ropes), ropeM));
  return bakeStatic(g);
}
