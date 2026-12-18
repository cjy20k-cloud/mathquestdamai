/* Gym Quest 3D: the gym leaders and their themed gyms.
   Every gym has its own leader, a funny and wholesome character tied to the gym's topic. The leader is a generated model
   (Higgsfield, Hyper3D Rodin Gen-2.5 Fast, shrunk to about 200 KB in assets/leaders/<f>.glb) loaded only when the
   player comes near the town. The gym gets a makeover in the same theme: roof and bunting in the leader's colours, an
   emblem sign, a welcome rug and a few code-built props.
   A gym without an entry here keeps the old generic expert.
   Design fields: f = model file, name, title, line (their catchphrase), pal = [main, accent, light], emblem (emoji),
   props = names from PROPS below, act = greeting move (ACTS below), toss = the emoji they toss or show while greeting.
   The designs live in leaders-data.js, built by tools/build-leaders.cjs from tools/leader-designs.cjs. */
import * as THREE from '../../vendor/three/three.module.min.js';
import {GLTFLoader} from '../../vendor/three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '../../vendor/three/addons/libs/meshopt_decoder.module.js';
import {litMat, textSprite} from './kit.js';

export {LEADERS} from './leaders-data.js';

/* ---------- models ---------- */
const HEIGHT = 2.1, cache = new Map(); let loader = null;
function load(f) {
  if (!cache.has(f)) {
    loader = loader || new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    cache.set(f, loader.loadAsync('assets/leaders/' + f + '.glb').then(g => {
      const o = g.scene, box = new THREE.Box3().setFromObject(o), size = box.getSize(new THREE.Vector3()), s = HEIGHT / size.y;
      const wrap = new THREE.Group(); o.scale.setScalar(s); o.position.set(-(box.min.x + size.x / 2) * s, -box.min.y * s, -(box.min.z + size.z / 2) * s); wrap.add(o);
      o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = false; } });
      return wrap;
    }).catch(() => null));
  }
  return cache.get(f);
}
/* ---------- greeting moves ----------
   The models are single rigid meshes, so a move turns, squashes and bounces the whole leader about their feet (piv),
   plus a little emoji they toss or show (fx). When a player opens the gym, the leader does their move, then crouches
   into an eager "ready for you!" pose. Each act: (t, piv, fx, H) with t in seconds; returns false when done. */
const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x), S = Math.sin, PI = Math.PI;
const emojiTex = new Map();
function emojiSprite(e) {
  if (!emojiTex.has(e)) { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d');
    x.font = '76px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, 48, 54);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; emojiTex.set(e, t); }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: emojiTex.get(e), transparent: true, depthWrite: false})); sp.scale.setScalar(0.55); return sp;
}
const hopY = (t, n, h) => Math.abs(S(t * PI * n)) * h;   // n hops per second
export const ACTS = {
  flip(t, p, fx, H) {   // flips a coin high, watches it spin, catches it
    const up = t > 0.25 && t < 1.35 ? (t - 0.25) / 1.1 : -1;
    p.position.y = t < 0.25 ? 0 : t < 0.45 ? hopY(t - 0.25, 2.5, 0.15) : 0; p.scale.y = t < 0.2 ? 1 - S(t / 0.2 * PI) * 0.1 : 1;
    p.rotation.x = up >= 0 ? -0.25 * S(up * PI) : 0;   // looks up at the coin
    fx[0].visible = up >= 0; if (up >= 0) { fx[0].position.set(0.35, H * 0.85 + S(up * PI) * 1.6, 0.3); fx[0].scale.set(0.5 * Math.cos(t * 22), 0.5, 1); }
    return t < 1.5;
  },
  juggle(t, p, fx, H) {   // three things go round and round above the head
    fx.forEach((f, i) => { const a = t * 5 + i * 2.1; f.visible = t < 2; f.position.set(S(a) * 0.45, H + 0.2 + Math.abs(Math.cos(a)) * 0.7, 0.3); });
    p.rotation.z = S(t * 10) * 0.05; p.position.y = hopY(t, 2.5, 0.04); return t < 2;
  },
  spin(t, p, fx, H) { const k = ease(t / 1.1); p.rotation.y = k * PI * 2; p.position.y = S(Math.min(1, t / 1.1) * PI) * 0.35; fxPop(fx, t, H); return t < 1.3; },
  hop(t, p, fx, H) { const n = Math.floor(t / 0.42), u = (t % 0.42) / 0.42; p.position.y = n < 3 ? S(u * PI) * 0.45 : 0; p.scale.y = n < 3 ? (u < 0.12 || u > 0.88 ? 0.85 : 1.08) : 1; p.scale.x = p.scale.z = 2 - p.scale.y; fxPop(fx, t, H); return t < 1.3; },
  dash(t, p, fx, H) { const k = S(t * PI * 2.5) * Math.max(0, 1 - t / 1.4); p.position.x = k * 0.6; p.rotation.z = -k * 0.25; p.position.y = hopY(t, 5, 0.06); fxPop(fx, t, H); return t < 1.4; },
  puff(t, p, fx, H) { const k = Math.max(0, S(t * PI * 1.6)) * (t < 1.3 ? 1 : 0); p.scale.set(1 + k * 0.28, 1 + k * 0.18, 1 + k * 0.28); fxPop(fx, t, H); return t < 1.3; },
  wave(t, p, fx, H) {   // a magic flourish: tilt, sparkle, ta-da
    p.rotation.z = S(t * 7) * 0.12 * Math.max(0, 1 - t / 1.5); p.position.y = t > 0.9 && t < 1.3 ? S((t - 0.9) / 0.4 * PI) * 0.25 : 0;
    fx.forEach((f, i) => { const u = (t - i * 0.25) / 0.9; f.visible = u > 0 && u < 1; if (f.visible) { const a = i * 2.1 + u * 3; f.position.set(S(a) * 0.7, H * 0.9 + u * 0.9, 0.3 + Math.cos(a) * 0.3); f.scale.setScalar(0.45 * S(u * PI)); } });
    return t < 1.6;
  },
  peek(t, p, fx, H) { const k = ease(t / 0.3) * (1 - ease((t - 1.3) / 0.3)); p.rotation.x = 0.22 * k; p.rotation.y = S(t * 4) * 0.5 * k; fxPop(fx, t, H); return t < 1.6; },
  strum(t, p, fx, H) {   // bobs to the beat, notes float up
    p.position.y = hopY(t, 3, 0.06); p.rotation.z = S(t * PI * 3) * 0.06;
    fx.forEach((f, i) => { const u = ((t + i * 0.45) % 1.3) / 1.3; f.visible = t < 1.8; f.position.set(0.3 + S(u * 6 + i) * 0.25, H * 0.7 + u * 1.1, 0.3); f.scale.setScalar(0.4 * S(u * PI)); });
    return t < 1.8;
  },
  sway(t, p, fx, H) { const k = S(Math.min(1, t / 1.8) * PI); p.scale.y = 1 + k * 0.12; p.scale.x = p.scale.z = 1 - k * 0.05; p.rotation.z = S(t * 2) * 0.08; fxPop(fx, t, H); return t < 1.8; },   // a big slow stretch
  flex(t, p, fx, H) { const k = Math.max(0, S(t * PI * 1.6)); p.scale.set(1 + k * 0.1, 1 - k * 0.12 + (t > 0.6 ? k * 0.2 : 0), 1 + k * 0.1); p.rotation.z = t > 0.8 ? S(t * 30) * 0.03 : 0; fxPop(fx, t, H); return t < 1.3; },
  bow(t, p, fx, H) { p.rotation.x = S(Math.min(1, t / 1.2) * PI) * 0.55; fxPop(fx, t, H); return t < 1.3; },
  wobble(t, p, fx, H) { const d = Math.max(0, 1 - t / 1.5), w = S(t * 18) * d; p.scale.set(1 + w * 0.12, 1 - w * 0.12, 1 + w * 0.12); p.rotation.z = S(t * 9) * 0.08 * d; fxPop(fx, t, H); return t < 1.5; },
  wiggle(t, p, fx, H) { const d = Math.max(0, 1 - t / 1.5); p.rotation.z = S(t * 14) * 0.16 * d; p.rotation.y = S(t * 7) * 0.3 * d; fxPop(fx, t, H); return t < 1.5; },
  stack(t, p, fx, H) { p.rotation.z = S(t * 11) * 0.07 * Math.max(0, 1 - t / 1.4); p.position.y = hopY(t, 2, 0.05); fxPop(fx, t, H); return t < 1.4; },
};
function fxPop(fx, t, H) {   // their thing pops up over the head and floats away
  const u = t / 1.2; fx[0].visible = u > 0 && u < 1;
  if (fx[0].visible) { fx[0].position.set(0, H + 0.15 + u * 0.7, 0.2); fx[0].scale.setScalar(0.6 * Math.min(1, u * 5) * (1 - Math.max(0, u - 0.7) / 0.3)); fx[0].material.rotation = S(u * 9) * 0.3; }
}
/* the eager "ready!" pose after the move: leans in, knees bent (a squash), bouncing on the spot */
function ready(t, p) { const k = ease(t / 0.25) * (1 - ease((t - 1.6) / 0.4)); p.rotation.x = 0.16 * k; p.scale.y = 1 - 0.07 * k + Math.abs(S(t * 9)) * 0.03 * k; p.scale.x = p.scale.z = 1 + 0.04 * k; p.position.y = Math.abs(S(t * 9)) * 0.05 * k; return t < 2; }

/* a copy of the leader with an idle bob, and greet(): their move, then the ready pose */
export async function leaderModel(design) {
  const src = await load(design.f); if (!src) return null;
  const o = src.clone(true), inner = o.children[0], piv = new THREE.Group(), ph = Math.random() * 6;
  o.remove(inner); piv.add(inner); o.add(piv);
  const H = HEIGHT, act = ACTS[design.act] || ACTS.hop, toss = design.toss || design.emblem;
  const fx = (design.act === 'juggle' || design.act === 'wave' || design.act === 'strum' ? [0, 1, 2] : [0]).map(() => { const f = emojiSprite(toss); f.visible = false; o.add(f); return f; });
  let g = null;   // {t, phase: 'act' | 'ready'}
  const rest = () => { piv.position.set(0, 0, 0); piv.rotation.set(0, 0, 0); piv.scale.set(1, 1, 1); fx.forEach(f => { f.visible = false; f.material.rotation = 0; f.scale.setScalar(0.55); }); };
  o.userData.greet = () => { g = {t: 0, phase: 'act'}; };
  o.userData.animate = (dt) => {
    if (g) {
      g.t += dt; rest();
      if (g.phase === 'act' && !act(g.t, piv, fx, H)) { rest(); g = {t: 0, phase: 'ready'}; }
      if (g.phase === 'ready' && !ready(g.t, piv)) { rest(); g = null; }
      return;
    }
    const k = performance.now() / 1000 + ph; piv.position.y = Math.abs(S(k * 2.2)) * 0.05; piv.rotation.z = S(k * 1.1) * 0.04;
  };
  return o;
}
/* a head-and-shoulders picture of the leader for the quiz panel, rendered once with the game's renderer */
const portraits = new Map();
export function portrait(renderer, design, model) {
  if (portraits.has(design.f)) return portraits.get(design.f);
  const W = 192, rt = new THREE.WebGLRenderTarget(W, W, {colorSpace: THREE.SRGBColorSpace}), sc = new THREE.Scene();
  sc.add(new THREE.HemisphereLight('#dfe9ff', '#7a6248', 2.2)); const sun = new THREE.DirectionalLight('#fff1dc', 2.6); sun.position.set(2, 3, 4); sc.add(sun);
  const m = model.clone(true); m.rotation.set(0, 0, 0); m.position.set(0, 0, 0); sc.add(m);
  const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 20); cam.position.set(0, HEIGHT * 0.78, 3.1); cam.lookAt(0, HEIGHT * 0.68, 0);
  const prevT = renderer.getRenderTarget(), prevC = renderer.getClearColor(new THREE.Color()), prevA = renderer.getClearAlpha();
  renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sc, cam);
  const px = new Uint8Array(W * W * 4); renderer.readRenderTargetPixels(rt, 0, 0, W, W, px);
  renderer.setRenderTarget(prevT); renderer.setClearColor(prevC, prevA); rt.dispose();
  const cv = document.createElement('canvas'); cv.width = cv.height = W; const ctx = cv.getContext('2d'), img = ctx.createImageData(W, W);
  for (let y = 0; y < W; y++) img.data.set(px.subarray((W - 1 - y) * W * 4, (W - y) * W * 4), y * W * 4);   // WebGL rows are bottom-up
  ctx.putImageData(img, 0, 0);
  const url = cv.toDataURL('image/png'); portraits.set(design.f, url); return url;
}

/* ---------- the gym makeover ---------- */
const M = {}; const mat = (c, extra) => { const k = c + JSON.stringify(extra || {}); return M[k] || (M[k] = litMat(Object.assign({color: c}, extra))); };
function mesh(geo, c, x, y, z, extra) { const m = new THREE.Mesh(geo, mat(c, extra)); m.position.set(x, y, z); m.castShadow = true; return m; }
/* code-built props, each about 1-2 units across, standing on y = 0 */
const PROPS = {
  blocks(p) { const g = new THREE.Group(); [[0, 0, p[0]], [0.62, 0, p[2]], [0.3, 0.6, p[1]], [-0.6, 0, '#5b7cff'], [-0.3, 0.6, '#ffc83a'], [0, 1.2, p[2]]].forEach(([x, y, c], i) => { const b = mesh(new THREE.BoxGeometry(0.56, 0.56, 0.56), c, x, y + 0.28, 0); b.rotation.y = i * 0.3; g.add(b); }); return g; },
  beakers(p) { const g = new THREE.Group(), glass = {transparent: true, opacity: 0.45, roughness: 0.1};
    g.add(mesh(new THREE.BoxGeometry(1.8, 0.08, 0.7), '#8a6a4a', 0, 0.8, 0)); [[-0.7, 0.8], [0.7, 0.8], [-0.7, -0.8], [0.7, -0.8]].forEach(([x, z]) => g.add(mesh(new THREE.BoxGeometry(0.08, 0.8, 0.08), '#6a4e36', x * 1.1, 0.4, z * 0.35)));
    [[-0.5, '#7fe08a'], [0, '#ff7ab0'], [0.5, '#7ac8ff']].forEach(([x, c]) => { g.add(mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.5, 12), '#ffffff', x, 1.09, 0, glass)); g.add(mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.28, 12), c, x, 0.98, 0, {emissive: c, emissiveIntensity: 0.5})); }); return g; },
  books(p) { const g = new THREE.Group(); [p[0], p[2], '#5b7cff', p[1], '#9b6bff'].forEach((c, i) => { const b = mesh(new THREE.BoxGeometry(0.9 - i * 0.06, 0.16, 0.65), c, (i % 2) * 0.06, 0.08 + i * 0.16, 0); b.rotation.y = (i % 3 - 1) * 0.18; g.add(b); }); return g; },
  cones(p) { const g = new THREE.Group(); [[-0.6, 0], [0, 0.3], [0.6, 0]].forEach(([x, z]) => { g.add(mesh(new THREE.ConeGeometry(0.24, 0.7, 14), '#ff7a1f', x, 0.35, z)); g.add(mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.1, 14), '#ffffff', x, 0.38, z)); g.add(mesh(new THREE.BoxGeometry(0.55, 0.05, 0.55), '#ff7a1f', x, 0.025, z)); }); return g; },
  checkflag(p) { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 8), '#d9d9d9', 0, 1.2, 0));
    const c = document.createElement('canvas'); c.width = 64; c.height = 40; const x = c.getContext('2d'); for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { x.fillStyle = (i + j) % 2 ? '#222' : '#fff'; x.fillRect(i * 8, j * 8, 8, 8); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter;
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.62, 6, 1), litMat({map: t, side: THREE.DoubleSide})); f.position.set(0.5, 2.05, 0); g.add(f); return g; },
  tyres(p) { const g = new THREE.Group(); [0, 1, 2].forEach(i => { const t = mesh(new THREE.TorusGeometry(0.36, 0.15, 10, 22), '#2b2b30', (i === 2 ? 0.1 : 0), 0.15 + i * 0.28, 0); t.rotation.x = Math.PI / 2; g.add(t); }); const band = mesh(new THREE.TorusGeometry(0.36, 0.05, 6, 22), p[0], 0.1, 0.72, 0); band.rotation.x = Math.PI / 2; g.add(band); return g; },
  awning(p) { const g = new THREE.Group(); [-1, 1].forEach(s => g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8), '#6a4e36', s * 1.1, 1.1, 0.5)));
    for (let i = 0; i < 6; i++) { const st = mesh(new THREE.BoxGeometry(0.38, 0.05, 1.1), i % 2 ? p[1] : p[0], -0.95 + i * 0.38, 2.15, 0.05); st.rotation.x = -0.35; g.add(st); }
    g.add(mesh(new THREE.BoxGeometry(2.1, 0.8, 0.7), '#a7794e', 0, 0.4, 0.2)); return g; },
  pies(p) { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.08, 20), '#8a6a4a', 0, 0.8, 0)); g.add(mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.8, 8), '#6a4e36', 0, 0.4, 0));
    [[-0.35, 0], [0.35, 0.05], [0, -0.35]].forEach(([x, z], i) => { g.add(mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.12, 16, 1, false, 0, i === 1 ? Math.PI * 1.5 : Math.PI * 2), '#e0a35a', x, 0.9, z)); g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 16, 1, false, 0, i === 1 ? Math.PI * 1.5 : Math.PI * 2), p[0], x, 0.97, z)); }); return g; },
  crates(p) { const g = new THREE.Group(); [[0, 0, 0], [0.75, 0, 0.1], [0.35, 0.68, 0.05]].forEach(([x, y, z], i) => { const c = mesh(new THREE.BoxGeometry(0.66, 0.66, 0.66), '#b9894f', x, y + 0.33, z); c.rotation.y = i * 0.25; g.add(c); }); return g; },
  abacus(p) { const g = new THREE.Group(); [-0.7, 0.7].forEach(x => g.add(mesh(new THREE.BoxGeometry(0.1, 1.3, 0.1), '#8a6a4a', x, 0.65, 0))); g.add(mesh(new THREE.BoxGeometry(1.5, 0.1, 0.14), '#8a6a4a', 0, 1.3, 0)); g.add(mesh(new THREE.BoxGeometry(1.5, 0.1, 0.14), '#8a6a4a', 0, 0.12, 0));
    [0.4, 0.65, 0.9].forEach((y, r) => { const rod = mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.4, 6), '#ddd', 0, y, 0); rod.rotation.z = Math.PI / 2; g.add(rod);
      for (let i = 0; i < 5; i++) { const b = mesh(new THREE.SphereGeometry(0.09, 10, 8), [p[0], p[2], '#ffc83a'][r], -0.5 + i * 0.12 + (i > 2 - r ? 0.35 : 0), y, 0); b.scale.x = 0.7; g.add(b); } }); return g; },
  anchor(p) { const g = new THREE.Group(), c = '#56606e'; g.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.4, 8), c, 0, 0.95, 0)); const ring = mesh(new THREE.TorusGeometry(0.16, 0.05, 8, 16), c, 0, 1.75, 0); g.add(ring);
    const bar = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 8), c, 0, 1.45, 0); bar.rotation.z = Math.PI / 2; g.add(bar); const arc = mesh(new THREE.TorusGeometry(0.5, 0.07, 8, 20, Math.PI), c, 0, 0.55, 0); arc.rotation.z = Math.PI; g.add(arc);
    { const m_ = mesh(new THREE.TorusGeometry(0.55, 0.06, 8, 24), '#c9a46a', 0, 0.06, 0.5); m_.rotation.x = Math.PI / 2; g.add(m_); } return g; },
  plants(p) { const g = new THREE.Group(); [[-0.5, 0, 0.9], [0.3, 0.2, 1.2], [0.75, -0.3, 0.7]].forEach(([x, z, h]) => { g.add(mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.34, 12), p[2], x, 0.17, z));
    for (let i = 0; i < 5; i++) { const l = mesh(new THREE.SphereGeometry(0.2, 8, 6), '#4f9a4a', x + Math.cos(i * 1.3) * 0.12, 0.34 + h * (0.3 + i * 0.13), z + Math.sin(i * 1.3) * 0.12); l.scale.set(0.8, 1.3, 0.8); g.add(l); } }); return g; },
  lanterns(p) { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8), '#6a4e36', -0.8, 1.1, 0)); g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8), '#6a4e36', 0.8, 1.1, 0));
    const rope = mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.6, 4), '#444', 0, 2.1, 0); rope.rotation.z = Math.PI / 2; g.add(rope);
    [-0.45, 0, 0.45].forEach((x, i) => { const l = mesh(new THREE.SphereGeometry(0.17, 12, 10), [p[0], p[2], '#ffc83a'][i], x, 1.85, 0, {emissive: [p[0], p[2], '#ffc83a'][i], emissiveIntensity: 0.6}); l.scale.y = 1.25; g.add(l); }); return g; },
  telescope(p) { const g = new THREE.Group(); [[-0.25, 0.25], [0.25, 0.25], [0, -0.3]].forEach(([x, z]) => { const leg = mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 6), '#6a4e36', x * 0.5, 0.62, z * 0.5); leg.rotation.set(z * 0.5, 0, -x * 0.8); g.add(leg); });
    const tube = mesh(new THREE.CylinderGeometry(0.1, 0.15, 1.2, 14), p[0], 0, 1.35, 0); tube.rotation.x = 1.0; g.add(tube); { const m_ = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 14), '#d8b45a', 0, 1.6, 0.4); m_.rotation.x = 1.0; g.add(m_); } return g; },
  compass(p) { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.8, 8), '#6a4e36', 0, 0.4, 0)); const face = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 24), '#f4ecd8', 0, 0.85, 0); g.add(face);
    { const m_ = mesh(new THREE.TorusGeometry(0.5, 0.05, 8, 28), '#d8b45a', 0, 0.9, 0); m_.rotation.x = Math.PI / 2; g.add(m_); }
    const n = mesh(new THREE.ConeGeometry(0.07, 0.4, 4), '#e0383e', 0, 0.93, -0.18); n.rotation.x = -Math.PI / 2; g.add(n); const s = mesh(new THREE.ConeGeometry(0.07, 0.4, 4), '#3a4a6b', 0, 0.93, 0.18); s.rotation.x = Math.PI / 2; g.add(s); return g; },
  balloons(p) { const g = new THREE.Group(); [[-0.2, 1.9, p[0]], [0.15, 2.15, p[2]], [0.35, 1.8, '#ffc83a'], [-0.05, 2.4, '#5b7cff']].forEach(([x, y, c]) => { const b = mesh(new THREE.SphereGeometry(0.24, 14, 12), c, x, y, 0, {roughness: 0.3}); b.scale.y = 1.2; g.add(b);
    const st = mesh(new THREE.CylinderGeometry(0.008, 0.008, y - 0.3, 4), '#eee', x * 0.5, (y - 0.3) / 2 + 0.3, 0); st.rotation.z = x * 0.15; g.add(st); }); g.add(mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), '#a7794e', 0, 0.15, 0)); return g; },
  dice(p) { const g = new THREE.Group(); [[0, 0.3, 0, p[0], 0.6], [0.7, 0.22, 0.2, '#ffffff', 0.44], [0.3, 0.82, 0.05, p[2], 0.44]].forEach(([x, y, z, c, s], i) => { const d = mesh(new THREE.BoxGeometry(s, s, s), c, x, y, z); d.rotation.set(i * 0.3, i * 0.7, 0); g.add(d);
    for (let k = 0; k < 3; k++) { const dot = mesh(new THREE.SphereGeometry(s * 0.09, 6, 6), c === '#ffffff' ? '#222' : '#fff', (k - 1) * s * 0.28, (k - 1) * s * 0.28, s / 2); d.add(dot); dot.position.set((k - 1) * s * 0.28, (1 - k) * s * 0.28, s / 2); } }); return g; },
  easel(p) { const g = new THREE.Group(); [[-0.4, 0.15], [0.4, 0.15], [0, -0.45]].forEach(([x, z]) => { const l = mesh(new THREE.BoxGeometry(0.07, 2, 0.07), '#8a6a4a', x, 1, z); l.rotation.set(z * 0.35, 0, -x * 0.15); g.add(l); });
    g.add(mesh(new THREE.BoxGeometry(1.1, 0.8, 0.05), '#ffffff', 0, 1.35, 0.22)); [[-0.25, p[0]], [0.05, p[2]], [0.3, '#5b7cff']].forEach(([x, c], i) => g.add(mesh(new THREE.BoxGeometry(0.18, 0.2 + i * 0.18, 0.02), c, x, 1.08 + (0.2 + i * 0.18) / 2, 0.25))); return g; },
  scale(p) { const g = new THREE.Group(), gold = '#d8b45a'; g.add(mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.12, 16), gold, 0, 0.06, 0)); g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 8), gold, 0, 0.8, 0));
    const beam = mesh(new THREE.BoxGeometry(1.4, 0.06, 0.06), gold, 0, 1.5, 0); beam.rotation.z = 0.08; g.add(beam);
    [[-0.65, 1.15, p[0]], [0.65, 1.25, p[2]]].forEach(([x, y, c]) => { g.add(mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.06, 16), gold, x, y, 0)); g.add(mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), c, x, y + 0.13, 0)); }); return g; },
  coins(p) { const g = new THREE.Group(); [[0, 0, 7], [0.45, 0.15, 4], [-0.35, 0.3, 5]].forEach(([x, z, n]) => { for (let i = 0; i < n; i++) g.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 16), '#f2c230', x + (i % 2) * 0.02, 0.04 + i * 0.065, z, {metalness: 0.4, roughness: 0.3})); }); return g; },
  shapes(p) { const g = new THREE.Group(); { const m_ = mesh(new THREE.ConeGeometry(0.4, 0.8, 4), p[0], -0.5, 0.4, 0); m_.rotation.y = 0.6; g.add(m_); } g.add(mesh(new THREE.SphereGeometry(0.3, 16, 12), p[2], 0.25, 0.3, 0.3));
    g.add(mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.7, 16), '#5b7cff', 0.5, 0.35, -0.3)); g.add(mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), '#ffc83a', -0.1, 0.22, -0.45)); return g; },
  barchart(p) { const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(1.5, 0.08, 0.5), '#8a6a4a', 0, 0.04, 0)); [0.5, 1.1, 0.8, 1.5].forEach((h, i) => g.add(mesh(new THREE.BoxGeometry(0.26, h, 0.3), [p[0], p[2], '#5b7cff', '#ffc83a'][i], -0.54 + i * 0.36, 0.08 + h / 2, 0))); return g; },
  clock(p) { const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(0.7, 2, 0.45), '#8a5a3a', 0, 1, 0)); { const m_ = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 24), '#f4ecd8', 0, 1.6, 0.24); m_.rotation.x = Math.PI / 2; g.add(m_); }
    const h1 = mesh(new THREE.BoxGeometry(0.03, 0.2, 0.02), '#222', 0, 1.67, 0.27); g.add(h1); const h2 = mesh(new THREE.BoxGeometry(0.03, 0.15, 0.02), '#222', 0.05, 1.6, 0.27); h2.rotation.z = -1.2; g.add(h2);
    g.add(mesh(new THREE.SphereGeometry(0.1, 10, 8), '#d8b45a', 0, 0.8, 0.24)); return g; },
  scroll(p) { const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(1.3, 0.75, 0.6), '#a7794e', 0, 0.37, 0)); const sh = mesh(new THREE.BoxGeometry(1.1, 0.02, 0.6), '#f4ecd8', 0, 0.76, 0); g.add(sh);
    [-0.55, 0.55].forEach(x => { const r = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.7, 10), '#e8dcc0', x, 0.8, 0); r.rotation.x = Math.PI / 2; g.add(r); }); const ink = mesh(new THREE.BoxGeometry(0.1, 0.12, 0.1), '#222', 0.35, 0.83, 0.2); g.add(ink); return g; },
  globe(p) { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.3, 0.35, 0.1, 16), '#6a4e36', 0, 0.05, 0)); g.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 8), '#6a4e36', 0, 0.35, 0));
    const ball = mesh(new THREE.SphereGeometry(0.42, 20, 16), '#4a8fd1', 0, 1.05, 0); ball.rotation.z = 0.4; g.add(ball); [[0.2, 0.25], [-0.25, -0.1], [0.05, -0.3]].forEach(([x, y]) => { const l = mesh(new THREE.SphereGeometry(0.16, 8, 6), '#6fb54a', x, y, 0.32); l.scale.z = 0.4; ball.add(l); });
    { const m_ = mesh(new THREE.TorusGeometry(0.48, 0.03, 6, 28, Math.PI), '#d8b45a', 0, 1.05, 0); m_.rotation.y = Math.PI / 2; g.add(m_); } return g; },
  mushrooms(p) { const g = new THREE.Group(); [[0, 0, 0.6, p[0]], [0.45, 0.2, 0.4, '#e0383e'], [-0.4, 0.25, 0.35, p[2]]].forEach(([x, z, h, c]) => { g.add(mesh(new THREE.CylinderGeometry(0.08, 0.11, h, 10), '#f4ecd8', x, h / 2, z));
    const cap = mesh(new THREE.SphereGeometry(h * 0.55, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), c, x, h, z); g.add(cap); for (let i = 0; i < 4; i++) cap.add(mesh(new THREE.SphereGeometry(h * 0.08, 6, 6), '#ffffff', Math.cos(i * 1.6) * h * 0.3, h * 0.38, Math.sin(i * 1.6) * h * 0.3)); }); return g; },
  music(p) { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 6), '#333', 0, 0.65, 0)); const st = mesh(new THREE.BoxGeometry(0.8, 0.55, 0.04), '#333', 0, 1.35, 0); st.rotation.x = -0.3; g.add(st);
    [[-0.3, 1.9, p[0]], [0.15, 2.15, p[2]], [0.4, 1.85, '#5b7cff']].forEach(([x, y, c]) => { g.add(mesh(new THREE.SphereGeometry(0.1, 10, 8), c, x, y, 0)); g.add(mesh(new THREE.BoxGeometry(0.03, 0.35, 0.03), c, x + 0.09, y + 0.17, 0)); }); return g; },
  pencil(p) { const g = new THREE.Group(); const body = mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.8, 6), '#ffc83a', 0, 1.05, 0); g.add(body); { const m_ = mesh(new THREE.ConeGeometry(0.16, 0.3, 6), '#f0d2a8', 0, 0.0 + 0.15, 0); m_.rotation.x = Math.PI; g.add(m_); }
    g.add(mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.14, 6), '#c9c9c9', 0, 1.98, 0)); g.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.18, 6), '#ff8aa8', 0, 2.14, 0)); g.position.y = 0.0; return g; },
};

const bannerTexs = new Map();
function bannerTex(d) {
  if (bannerTexs.has(d.f)) return bannerTexs.get(d.f);
  const c = document.createElement('canvas'); c.width = 128; c.height = 310; const x = c.getContext('2d');
  x.fillStyle = d.pal[0]; x.beginPath(); x.moveTo(0, 0); x.lineTo(128, 0); x.lineTo(128, 270); x.lineTo(64, 310); x.lineTo(0, 270); x.closePath(); x.fill();
  x.fillStyle = d.pal[2]; x.fillRect(0, 14, 128, 10); x.fillRect(0, 236, 128, 10);
  x.fillStyle = d.pal[1]; x.beginPath(); x.arc(64, 130, 48, 0, Math.PI * 2); x.fill();
  x.font = '64px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(d.emblem, 64, 134);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; bannerTexs.set(d.f, t); return t;
}
/* rug, bunting between the front pillars, an emblem sign and props either side. gv: {gx, gz, ry, x, z}; out: a Group */
export function dressGym(design, gv, out, garland) {   // garland(out, at, ry, pal): the island theme's decoration (themes.js), else flag bunting
  const p = design.pal, ry = gv.ry, c = Math.cos(ry), s = Math.sin(ry);
  const at = (ox, oz) => [gv.gx + ox * c + oz * s, gv.gz - ox * s + oz * c];   // gym-local offsets (oz points at the plaza)
  const rug = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.04, 28), mat(p[0])); rug.position.set(gv.x, 0.15, gv.z); out.add(rug);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.07, 6, 32), mat(p[2])); rim.rotation.x = Math.PI / 2; rim.position.set(gv.x, 0.17, gv.z); out.add(rim);
  // bunting: a sagging line of little flags in the leader's colours across the front of the pavilion
  const [ax, az] = at(-1.05, 1.05), [bx, bz] = at(1.05, 1.05), n = 9;
  if (garland) garland(out, at, ry, p);
  else for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, f = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 3), mat([p[0], p[2], p[1]][i % 3])); f.position.set(ax + (bx - ax) * u, 2.95 - Math.sin(u * Math.PI) * 0.35, az + (bz - az) * u); f.rotation.set(Math.PI, ry, 0); out.add(f); }
  // tall cloth banners on the two front pillars: the leader's colour with their emblem
  const tex = bannerTex(design); [-1, 1].forEach(side => { const [x, z] = at(side * 1.05, 1.32), b = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 1.5), litMat({map: tex, side: THREE.DoubleSide, roughness: 0.9})); b.position.set(x, 1.85, z); b.rotation.y = ry; out.add(b); });
  // the emblem on a post in front, with the leader's name and title
  const [sx, sz] = at(1.9, 1.6), post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.6, 8), mat('#6a4e36')); post.position.set(sx, 0.8, sz); out.add(post);
  const sign = textSprite([{text: design.emblem + ' ' + design.name, size: 40}, {text: design.title, size: 26, color: '#ffe08a', bold: false}], {height: 0.75}); sign.position.set(sx, 1.95, sz); out.add(sign);
  // props either side of the pavilion
  design.props.forEach((name, i) => { const build = PROPS[name]; if (!build) return; const o = build(p), [x, z] = at([-2.4, 2.4, -2.1][i % 3], [0.2, -0.4, -1.8][i % 3]); o.position.set(x, 0, z); o.rotation.y = ry + (i - 1) * 0.5; out.add(o); });
  return out;
}
