/* Gym Quest 3D: things flying around the sky, all code-built (no generated models), friendly and a bit playful.
     - stunt jets in threes with coloured smoke, zooming across high up
     - airliners crossing very high with white contrails
     - friendly dragons gliding and flapping between the islands
     - eagles soaring in wide circles, seagulls gliding, parrot flocks, geese in a V
     - hot-air balloons drifting slowly with the wind
   Every flier wanders: it picks a random spot in the sky, turns towards it (banking into the turn), and picks a new one
   when it gets close, so paths never repeat. Crossers (jets, airliners, geese) fly straight over and come back from
   another side. Things face +z. */
import * as THREE from '../../vendor/three/three.module.min.js';
import {litMat} from './kit.js';

const MATS = new Map();
const mat = (c, o) => { const k = c + JSON.stringify(o || {}); if (!MATS.has(k)) MATS.set(k, litMat(Object.assign({color: c}, o || {}))); return MATS.get(k); };
function mesh(geo, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); return o; }
function lathe(profile, segs = 12) { return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segs); }
/* a lathe profile drawn along y, turned to lie along z (nose at +z) */
function body(profile, segs = 12) { const g = lathe(profile, segs); g.rotateX(Math.PI / 2); return g; }
function flatShape(pts, depth = 0.06) { const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(p => s.lineTo(p[0], p[1])); s.closePath(); const g = new THREE.ExtrudeGeometry(s, {depth, bevelEnabled: false}); g.translate(0, 0, -depth / 2); return g; }
/* a wing lying flat (in x-z), from a 2D outline given as [x (out), z (forward)] */
function wingGeo(pts, depth = 0.08) { const g = flatShape(pts.map(([x, z]) => [x, z]), depth); g.rotateX(Math.PI / 2); return g; }
const angTo = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };

/* ---------- smoke and contrails: a ring of soft points that fade out behind ---------- */
let puffTex = null;
function puff() {
  if (puffTex) return puffTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  puffTex = new THREE.CanvasTexture(c); return puffTex;
}
function trail(color, n, size) {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 4), c = new THREE.Color(color);
  for (let i = 0; i < n; i++) { col[i * 4] = c.r; col[i * 4 + 1] = c.g; col[i * 4 + 2] = c.b; col[i * 4 + 3] = 0; pos[i * 3 + 1] = -999; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({map: puff(), size, vertexColors: true, transparent: true, depthWrite: false, fog: true}));
  pts.frustumCulled = false;
  let head = 0, acc = 0;
  return {pts, emit(p, dt, every) {   // drop a puff every `every` seconds; older puffs fade
    acc += dt;
    if (acc >= every) { acc = 0; head = (head + 1) % n; pos[head * 3] = p.x; pos[head * 3 + 1] = p.y; pos[head * 3 + 2] = p.z; }
    for (let i = 0; i < n; i++) { const age = (head - i + n) % n; col[i * 4 + 3] = Math.max(0, 0.75 * (1 - age / n)); }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  }, fade(dt) { for (let i = 0; i < n; i++) col[i * 4 + 3] *= Math.max(0, 1 - dt * 0.6); geo.attributes.color.needsUpdate = true;
  }, clear() { for (let i = 0; i < n; i++) col[i * 4 + 3] = 0; geo.attributes.color.needsUpdate = true; }};
}

/* ======================= models ======================= */
function jet(main, trim) {
  const g = new THREE.Group(), m = mat(main, {roughness: 0.35, metalness: 0.3}), t = mat(trim, {roughness: 0.4});
  g.add(mesh(body([[0.01, -3], [0.42, -2.6], [0.5, -1], [0.45, 1.4], [0.25, 2.6], [0.01, 3.2]], 12), m));
  const glass = mesh(new THREE.SphereGeometry(0.34, 12, 8), mat('#3a5a8a', {roughness: 0.1, metalness: 0.5}), 0, 0.32, 1.2); glass.scale.set(0.9, 0.7, 2.1); g.add(glass);
  g.add(mesh(wingGeo([[0.3, 0.8], [3.0, -1.2], [3.0, -1.8], [0.3, -1.6]]), t)); g.add(mesh(wingGeo([[-0.3, 0.8], [-3.0, -1.2], [-3.0, -1.8], [-0.3, -1.6]]), t));
  g.add(mesh(wingGeo([[0.2, -2.0], [1.3, -2.9], [1.3, -3.2], [0.2, -3.0]]), t)); g.add(mesh(wingGeo([[-0.2, -2.0], [-1.3, -2.9], [-1.3, -3.2], [-0.2, -3.0]]), t));
  const fin = mesh(flatShape([[-1.6, 0], [-3.1, 1.5], [-3.3, 1.5], [-2.8, 0]], 0.08), t); fin.rotation.y = -Math.PI / 2; fin.position.y = 0.3; g.add(fin);
  { const nz = mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.3, 12), mat('#2a2a30'), 0, 0, -3.05); nz.rotation.x = Math.PI / 2; g.add(nz); }
  const flame = mesh(new THREE.ConeGeometry(0.26, 0.9, 10), mat('#ffb347', {emissive: '#ff8a2a', emissiveIntensity: 1.5}), 0, 0, -3.6); flame.rotation.x = -Math.PI / 2; g.add(flame);
  return g;
}
function airliner(tail) {
  const g = new THREE.Group(), white = mat('#f6f7fa', {roughness: 0.4, metalness: 0.15}), tl = mat(tail, {roughness: 0.4}), grey = mat('#b8bec8', {roughness: 0.4, metalness: 0.3});
  g.add(mesh(body([[0.01, -16], [1.0, -14.5], [2.0, -10], [2.1, 8], [1.8, 12.5], [1.0, 14.6], [0.01, 15.4]], 16), white));
  // a coloured cheat line along each side, under the windows
  for (const sd of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.08, 0.3, 22), tl, sd * 2.1, 0.15, -0.5));
  for (let i = 0; i < 18; i++) for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.06, 0.32, 0.36), mat('#2a3550'), s * 2.08, 0.7, -9 + i * 1.1));
  g.add(mesh(wingGeo([[1.6, 3], [15, -4.5], [15, -6], [1.6, -3]], 0.4), white)); g.add(mesh(wingGeo([[-1.6, 3], [-15, -4.5], [-15, -6], [-1.6, -3]], 0.4), white));
  [-6.5, 6.5].forEach(x => { const e = mesh(new THREE.CylinderGeometry(0.85, 0.75, 3.2, 14), grey, x, -1.1, 0.3); e.rotation.x = Math.PI / 2; g.add(e); });
  g.add(mesh(wingGeo([[0.8, -11.5], [6, -14.5], [6, -15.6], [0.8, -14.8]], 0.25), white)); g.add(mesh(wingGeo([[-0.8, -11.5], [-6, -14.5], [-6, -15.6], [-0.8, -14.8]], 0.25), white));
  const fin = mesh(flatShape([[-10.5, 0], [-15.5, 7], [-17.2, 7], [-15.8, 0]], 0.35), tl); fin.rotation.y = -Math.PI / 2; fin.position.y = 1.2; g.add(fin);
  g.add(mesh(new THREE.SphereGeometry(0.4, 8, 6), mat('#ff4a3a', {emissive: '#ff2a1a', emissiveIntensity: 1.2}), -15, -0.3, -5.3));
  g.add(mesh(new THREE.SphereGeometry(0.4, 8, 6), mat('#3aff6a', {emissive: '#1aff4a', emissiveIntensity: 1.2}), 15, -0.3, -5.3));
  return g;
}
/* a friendly dragon: a chain of body segments that wave, big eyes, little horns, wings that flap, a spade tail */
function dragon(main, belly, wingCol) {
  const g = new THREE.Group(), m = mat(main, {roughness: 0.6}), bm = mat(belly, {roughness: 0.7}), wm = mat(wingCol, {roughness: 0.7, side: THREE.DoubleSide});
  const segs = [];
  for (let i = 0; i < 9; i++) {   // neck to tail tip
    const r = [0.55, 0.75, 0.95, 1.0, 0.9, 0.7, 0.5, 0.35, 0.22][i], s = mesh(new THREE.SphereGeometry(r, 12, 9), m); s.scale.z = 1.4; segs.push(s); g.add(s);
    if (i >= 1 && i <= 5) { const spike = mesh(new THREE.ConeGeometry(0.18 * r + 0.06, 0.5 * r, 5), bm, 0, r * 0.95, 0); s.add(spike); }
    if (i >= 2 && i <= 4) { const b = mesh(new THREE.SphereGeometry(r * 0.85, 10, 8), bm, 0, -r * 0.25, 0); b.scale.set(0.95, 0.75, 1.3); s.add(b); }
  }
  const head = new THREE.Group(); g.add(head);
  const skull = mesh(new THREE.SphereGeometry(0.7, 14, 10), m); skull.scale.set(1, 0.9, 1.1); head.add(skull);
  const snout = mesh(new THREE.SphereGeometry(0.48, 12, 9), m, 0, -0.12, 0.7); snout.scale.set(0.9, 0.7, 1.2); head.add(snout);
  [-1, 1].forEach(s => {
    const eye = mesh(new THREE.SphereGeometry(0.22, 10, 8), mat('#ffffff', {roughness: 0.3}), s * 0.36, 0.22, 0.42); head.add(eye);
    const pupil = mesh(new THREE.SphereGeometry(0.12, 8, 6), mat('#1a1a22'), s * 0.4, 0.24, 0.6); head.add(pupil);
    const horn = mesh(new THREE.ConeGeometry(0.1, 0.55, 6), bm, s * 0.3, 0.68, -0.25); horn.rotation.x = -0.6; head.add(horn);
    const nost = mesh(new THREE.SphereGeometry(0.05, 6, 4), mat('#1a1a22'), s * 0.15, 0.02, 1.25); head.add(nost);
  });
  const wings = [-1, 1].map(s => {
    const p = new THREE.Group(); p.position.set(s * 0.8, 0.5, 0); g.add(p);
    const w = mesh(flatShape([[0, 0.8], [s * 2.2, 1.4], [s * 4.6, 0.6], [s * 4.0, -0.6], [s * 3.0, -0.3], [s * 2.2, -1.2], [s * 1.2, -0.6], [0, -1.0]], 0.05), wm);
    w.rotation.x = Math.PI / 2; p.add(w);
    const bone = mesh(new THREE.CylinderGeometry(0.05, 0.08, 3.9, 6), m, s * 2.0, 0, 0.85); bone.rotation.z = Math.PI / 2 + s * -0.12; p.add(bone);
    return p;
  });
  const spade = mesh(flatShape([[0, 0], [0.45, -0.4], [0, -0.9], [-0.45, -0.4]], 0.06), bm); g.add(spade);
  const legs = [[-0.6, 0.6], [0.6, 0.6], [-0.6, -1.2], [0.6, -1.2]].map(([x, z]) => { const l = mesh(new THREE.CapsuleGeometry(0.16, 0.5, 4, 8), m, x, -0.9, z); l.rotation.x = 0.8; g.add(l); return l; });
  void legs;
  let ph = Math.random() * 6, last = 0;
  return {g, update(dt, flapRate, glide) {   // body waves, wings flap (slowly when gliding)
    ph += dt * flapRate;
    for (let i = 0; i < segs.length; i++) { const z = 1.6 - i * 0.95, wave = Math.sin(ph * 0.5 - i * 0.7); segs[i].position.set(wave * 0.18 * i * 0.25, Math.sin(ph * 0.5 - i * 0.6) * 0.15 * (i * 0.2), z); }
    head.position.set(0, 0.55 + Math.sin(ph * 0.5 + 0.6) * 0.1, 2.75);
    const tip = segs[segs.length - 1].position; spade.position.set(tip.x, tip.y, tip.z - 0.45); spade.rotation.x = Math.PI / 2;
    const f = glide ? Math.sin(ph * 0.4) * 0.12 + 0.1 : Math.sin(ph) * 0.75;
    wings[0].rotation.z = -f; wings[1].rotation.z = f;
    const down = !glide && last > 0 && f <= 0; last = f; return down;   // true on each wing downstroke (for the whoosh)
  }};
}
function bird(kind) {
  const K = {
    eagle: {body: '#6b4a2e', head: '#f4f1e8', wing: '#5a3d26', tip: '#3a2818', beak: '#f2b632', s: 2.4, span: 1.5},
    gull: {body: '#f6f6f4', head: '#f6f6f4', wing: '#b9bec6', tip: '#2b2b30', beak: '#f2c032', s: 1.3, span: 1.25},
    parrot: {body: '#e8382e', head: '#e8382e', wing: '#2f6fd8', tip: '#f4c82e', beak: '#f4ecd8', s: 1.0, span: 0.85},
    parrotG: {body: '#3fb04f', head: '#f4c82e', wing: '#2f8fd8', tip: '#e8382e', beak: '#f4ecd8', s: 1.0, span: 0.85},
    goose: {body: '#8a7f72', head: '#22201e', wing: '#6e655a', tip: '#3a3530', beak: '#2a2622', s: 1.8, span: 1.3},
  }[kind];
  const g = new THREE.Group(), inner = new THREE.Group(); inner.scale.setScalar(K.s); g.add(inner);
  const b = mesh(new THREE.SphereGeometry(0.2, 10, 8), mat(K.body)); b.scale.set(0.9, 0.85, 2.1); inner.add(b);
  const neck = kind === 'goose' ? 0.32 : 0;
  if (neck) { const n = mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.4, 6), mat(K.head), 0, 0.06, 0.48); n.rotation.x = Math.PI / 2; inner.add(n); }
  inner.add(mesh(new THREE.SphereGeometry(0.13, 10, 8), mat(K.head), 0, 0.08, 0.42 + neck));
  const beak = mesh(new THREE.ConeGeometry(0.05, kind === 'parrot' || kind === 'parrotG' ? 0.12 : 0.2, 5), mat(K.beak), 0, 0.05, 0.6 + neck); beak.rotation.x = Math.PI / 2; inner.add(beak);
  [-1, 1].forEach(s => inner.add(mesh(new THREE.SphereGeometry(0.025, 6, 4), mat('#111111'), s * 0.08, 0.12, 0.5 + neck)));
  const tail = mesh(wingGeo([[0, -0.3], [0.16, -0.62], [-0.16, -0.62]], 0.02), mat(K.wing)); inner.add(tail);
  const wings = [-1, 1].map(s => {
    const p = new THREE.Group(); p.position.set(s * 0.12, 0.06, 0.05); inner.add(p);
    const w = mesh(wingGeo([[0, 0.12], [s * K.span * 0.55, 0.1], [s * K.span * 0.55, -0.22], [0, -0.2]], 0.03), mat(K.wing)); p.add(w);
    const outer = new THREE.Group(); outer.position.x = s * K.span * 0.55; p.add(outer);
    const t = mesh(wingGeo([[0, 0.1], [s * K.span * 0.5, -0.02], [s * K.span * 0.45, -0.2], [0, -0.22]], 0.025), mat(K.tip)); outer.add(t);
    return {p, outer};
  });
  let ph = Math.random() * 6;
  return {g, update(dt, rate, glide) {
    ph += dt * rate;
    const f = glide ? 0.08 + Math.sin(ph * 0.3) * 0.05 : Math.sin(ph) * 0.8;
    wings.forEach((w, i) => { const s = i ? 1 : -1; w.p.rotation.z = -s * f; w.outer.rotation.z = -s * (glide ? (kind === 'gull' ? 0.35 : 0.05) : f * 0.5); });
  }};
}
function balloon(cols) {
  const g = new THREE.Group();
  const c = document.createElement('canvas'); c.width = 256; c.height = 16; const x = c.getContext('2d');
  for (let i = 0; i < 12; i++) { x.fillStyle = cols[i % cols.length]; x.fillRect(i * 256 / 12, 0, 256 / 12 + 1, 16); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const env = mesh(lathe([[0.9, 0], [2.2, 1.2], [3.6, 3.4], [4.0, 5.6], [3.6, 7.6], [2.4, 9.0], [0.6, 9.6], [0.01, 9.65]], 24), litMat({map: tex, roughness: 0.6, side: THREE.DoubleSide}), 0, 3, 0); g.add(env);
  g.add(mesh(new THREE.CylinderGeometry(0.9, 0.7, 1.0, 12), mat('#9a6a3a', {roughness: 0.9}), 0, 0, 0));
  { const rim = mesh(new THREE.TorusGeometry(0.9, 0.08, 6, 16), mat('#6a4a2a'), 0, 0.5, 0); rim.rotation.x = Math.PI / 2; g.add(rim); }
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, r = mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.6, 4), mat('#5a4a3a'), Math.cos(a) * 0.85, 1.8, Math.sin(a) * 0.85); r.rotation.set(Math.sin(a) * -0.05, 0, Math.cos(a) * 0.05); g.add(r); }
  g.add(mesh(new THREE.ConeGeometry(0.3, 0.6, 8), mat('#ffb347', {emissive: '#ff8a2a', emissiveIntensity: 1.4}), 0, 3.3, 0));
  return g;
}

/* ======================= flying ======================= */
/* a wanderer: heads for a random point in the box, banking into its turns; returns the turn rate for flapping */
function wanderer(o, R, box) {
  const s = {o, pos: new THREE.Vector3(), yaw: R() * 6.283, roll: 0, pitch: 0, tgt: new THREE.Vector3(), speed: box.speed, turn: box.turn};
  const pick = () => s.tgt.set((R() - 0.5) * 2 * box.r, box.y0 + R() * (box.y1 - box.y0), (R() - 0.5) * 2 * box.r);
  s.pos.set((R() - 0.5) * 2 * box.r, box.y0 + R() * (box.y1 - box.y0), (R() - 0.5) * 2 * box.r); pick();
  s.step = dt => {
    const dx = s.tgt.x - s.pos.x, dz = s.tgt.z - s.pos.z, d = Math.hypot(dx, dz);
    if (d < 12) pick();
    const want = Math.atan2(dx, dz), tr = Math.max(-s.turn, Math.min(s.turn, angTo(s.yaw, want) * 1.5));
    s.yaw += tr * dt;
    const climb = Math.max(-0.3, Math.min(0.3, (s.tgt.y - s.pos.y) * 0.05));
    s.pos.x += Math.sin(s.yaw) * s.speed * dt; s.pos.z += Math.cos(s.yaw) * s.speed * dt; s.pos.y += climb * s.speed * dt;
    s.roll += (-tr * (box.bank || 0.6) - s.roll) * Math.min(1, dt * 2); s.pitch += (-climb - s.pitch) * Math.min(1, dt * 2);
    o.position.copy(s.pos); o.rotation.set(s.pitch, s.yaw, s.roll, 'YXZ');
    return {turn: tr, climb};
  };
  return s;
}
/* a crosser: flies straight across, then comes back from somewhere else on a new heading and height */
function crosser(o, R, box) {
  const s = {o, pos: new THREE.Vector3(), yaw: 0, speed: box.speed, wait: R() * box.gap};
  const reset = () => { const a = R() * 6.283; s.yaw = a + Math.PI + (R() - 0.5) * 0.8; s.pos.set(Math.cos(a) * box.r, box.y0 + R() * (box.y1 - box.y0), Math.sin(a) * box.r); s.wait = R() * box.gap; };
  reset(); s.pos.y = -999; o.visible = false;
  s.step = dt => {
    if (s.wait > 0) { s.wait -= dt; o.visible = false; if (s.wait <= 0) { reset(); s.wait = 0; o.visible = true; s.fresh = true; } return null; }
    s.pos.x += Math.sin(s.yaw) * s.speed * dt; s.pos.z += Math.cos(s.yaw) * s.speed * dt;
    o.position.copy(s.pos); o.rotation.set(0, s.yaw, Math.sin(performance.now() / 900) * (box.wobble || 0), 'YXZ');
    if (Math.hypot(s.pos.x, s.pos.z) > box.r + 5) { s.wait = box.gap * (0.3 + R()); o.visible = false; s.gone = true; }
    return true;
  };
  return s;
}

export function makeSkyFliers(scene, R) {
  const root = new THREE.Group(); scene.add(root);
  const live = [];   // {step(dt)}
  const noisy = [];  // {kind: 'jet' | 'airliner', o}: engines that sound.js hums while near
  const events = []; // {kind: 'roar' | 'flap' | 'eagle' | 'gull' | 'parrot' | 'goose', x, y, z}: one-shot sounds, read and cleared by sound.js each frame
  const tmp = new THREE.Vector3();

  // stunt jets in threes, each leaving coloured smoke
  [[['#e8382e', '#ffffff'], ['#ffffff', '#2f6fd8'], ['#2f6fd8', '#ffffff']], [['#f4c82e', '#2b2b30'], ['#2b2b30', '#f4c82e'], ['#f4c82e', '#2b2b30']]].forEach((team, ti) => {
    const lead = new THREE.Group(); root.add(lead);
    const smoke = ['#ff5a4a', '#ffffff', '#4a8aff'], planes = team.map(([a, b], i) => { const p = jet(a, b); p.position.set([0, -7, 7][i], 0, [0, -7, -7][i]); lead.add(p); return p; });
    const trails = planes.map((p, i) => { const t = trail(ti ? ['#ffd84a', '#ffffff', '#ffd84a'][i] : smoke[i], 70, 4.5); root.add(t.pts); return t; });
    noisy.push({kind: 'jet', o: lead});
    const c = crosser(lead, R, {r: 330, y0: 55, y1: 90, speed: 52, gap: 25 + ti * 12, wobble: 0.05});
    live.push({step(dt) { const on = c.step(dt); if (c.fresh) { trails.forEach(t => t.clear()); c.fresh = false; } if (!on) { trails.forEach(t => t.fade(dt)); return; }
      planes.forEach((p, i) => { p.getWorldPosition(tmp); tmp.addScaledVector(new THREE.Vector3(Math.sin(c.yaw), 0, Math.cos(c.yaw)), -3.6); trails[i].emit(tmp, dt, 0.06); }); }});
  });

  // airliners very high up, with long white contrails from both engines
  ['#2f6fd8', '#e8762e', '#1f9a8a'].forEach((tail, i) => {
    const p = airliner(tail); root.add(p);
    const tr = [trail('#ffffff', 90, 6), trail('#ffffff', 90, 6)]; tr.forEach(t => root.add(t.pts));
    noisy.push({kind: 'airliner', o: p});
    const c = crosser(p, R, {r: 380, y0: 115, y1: 140, speed: 32, gap: 30 + i * 20});
    live.push({step(dt) { const on = c.step(dt); if (c.fresh) { tr.forEach(t => t.clear()); c.fresh = false; } if (!on) { tr.forEach(t => t.fade(dt)); return; }
      [-6.5, 6.5].forEach((x, k) => { tmp.set(x, -1.1, -4).applyMatrix4(p.matrixWorld); tr[k].emit(tmp, dt, 0.12); }); }});
  });

  // friendly dragons
  [['#3fae6a', '#f2e2a0', '#7fd6a0'], ['#8a5ad8', '#f6d6ff', '#c9a6ff'], ['#e8a92e', '#fff0c0', '#f46a3a'], ['#2f8fd8', '#e0f4ff', '#7fc6ff']].forEach((cols) => {
    const d = dragon(...cols); d.g.scale.setScalar(1.6 + R() * 0.6); root.add(d.g);
    const w = wanderer(d.g, R, {r: 200, y0: 26, y1: 60, speed: 13 + R() * 5, turn: 0.45, bank: 0.9});
    live.push({step(dt) { const {turn, climb} = w.step(dt), p = d.g.position;
      if (d.update(dt, climb > 0.05 || Math.abs(turn) > 0.25 ? 6 : 3.2, climb < 0.02 && Math.abs(turn) < 0.2)) events.push({kind: 'flap', x: p.x, y: p.y, z: p.z});
      if (Math.random() < dt / 14) events.push({kind: 'roar', x: p.x, y: p.y, z: p.z}); }});   // a friendly roar every 14 s or so
  });

  // eagles soar in big lazy loops, flapping now and then
  for (let i = 0; i < 4; i++) {
    const b = bird('eagle'); root.add(b.g);
    const w = wanderer(b.g, R, {r: 220, y0: 30, y1: 55, speed: 9, turn: 0.35, bank: 1.1}); let t0 = R() * 10;
    live.push({step(dt) { w.step(dt); t0 += dt; b.update(dt, 7, (t0 % 9) > 2); if (Math.random() < dt / 18) events.push({kind: 'eagle', x: b.g.position.x, y: b.g.position.y, z: b.g.position.z}); }});   // a cry every 18 s or so
  }
  // seagulls glide on bent wings
  for (let i = 0; i < 8; i++) {
    const b = bird('gull'); root.add(b.g);
    const w = wanderer(b.g, R, {r: 240, y0: 14, y1: 34, speed: 10 + R() * 3, turn: 0.6, bank: 1}); let t0 = R() * 10;
    live.push({step(dt) { w.step(dt); t0 += dt; b.update(dt, 9, (t0 % 6) > 1.4); if (Math.random() < dt / 12) events.push({kind: 'gull', x: b.g.position.x, y: b.g.position.y, z: b.g.position.z}); }});
  }
  // parrot flocks: a leader and friends in a loose bunch, flapping fast
  for (let f = 0; f < 3; f++) {
    const lead = new THREE.Group(); root.add(lead);
    const w = wanderer(lead, R, {r: 200, y0: 12, y1: 30, speed: 15, turn: 0.9, bank: 1});
    const birds = []; for (let k = 0; k < 6; k++) { const b = bird(k % 2 ? 'parrot' : 'parrotG'); b.off = new THREE.Vector3((R() - 0.5) * 6, (R() - 0.5) * 2, (R() - 0.5) * 6); b.ph = R() * 6; root.add(b.g); birds.push(b); }
    let clock = 0;
    live.push({step(dt) { w.step(dt); clock += dt; for (const b of birds) { tmp.copy(b.off).applyEuler(lead.rotation); b.g.position.set(lead.position.x + tmp.x + Math.sin(clock * 1.3 + b.ph) * 0.6, lead.position.y + tmp.y + Math.sin(clock * 2 + b.ph) * 0.4, lead.position.z + tmp.z); b.g.rotation.copy(lead.rotation); b.update(dt, 16, false); } if (Math.random() < dt / 3) events.push({kind: 'parrot', x: lead.position.x, y: lead.position.y, z: lead.position.z}); }});   // the flock chatters
  }
  // geese in a V, honking their way straight across
  for (let f = 0; f < 2; f++) {
    const lead = new THREE.Group(); root.add(lead);
    const birds = []; for (let k = 0; k < 9; k++) { const b = bird('goose'), side = k % 2 ? 1 : -1, n = Math.ceil(k / 2); b.g.position.set(side * n * 2.4, 0, -n * 2.2); b.ph = k * 0.7; lead.add(b.g); birds.push(b); }
    const c = crosser(lead, R, {r: 300, y0: 24, y1: 40, speed: 12, gap: 20});
    live.push({step(dt) { if (c.step(dt)) { birds.forEach(b => b.update(dt, 8, false)); if (Math.random() < dt / 1.6) events.push({kind: 'goose', x: lead.position.x, y: lead.position.y, z: lead.position.z}); } }});   // honking as they go
  }
  // hot-air balloons drifting slowly, bobbing up and down
  const wind = new THREE.Vector2(0.8, 0.35).normalize();
  [['#e8382e', '#f4c82e'], ['#2f6fd8', '#ffffff', '#f46a3a'], ['#3fb04f', '#f4c82e', '#8a5ad8'], ['#ff7ab8', '#ffffff']].forEach((cols, i) => {
    const b = balloon(cols); b.scale.setScalar(1.3 + R() * 0.4); root.add(b);
    const s = {x: (R() - 0.5) * 360, z: (R() - 0.5) * 360, y: 35 + R() * 30, ph: R() * 6, sp: 1.2 + R() * 1.2};
    live.push({step(dt) { s.x += wind.x * s.sp * dt; s.z += wind.y * s.sp * dt; if (Math.hypot(s.x, s.z) > 260) { s.x = -s.x * 0.95; s.z = -s.z * 0.95; }
      s.ph += dt; b.position.set(s.x, s.y + Math.sin(s.ph * 0.25) * 4, s.z); b.rotation.y += dt * 0.05; }});
  });

  root.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  return {root, noisy, events, update(dt) { for (const f of live) f.step(dt); if (events.length > 40) events.splice(0, events.length - 40); }};
}
