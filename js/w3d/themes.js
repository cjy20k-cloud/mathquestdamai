/* Gym Quest 3D: a theme for each level island, all code-built (no generated models).
     Sec 1  an elven forest: pale wood, leaf domes, glowing crystals, giant trees, mushroom rings, fireflies
     Sec 2  a mountain of the gods: marble temples, olive and cypress trees, a cloud-capped peak, braziers
     Sec 3  old Japan: vermilion shrines, cherry blossom, pines, a pagoda, stone lanterns, a gate, a snowy peak
     Sec 4  old China: palace halls with double golden roofs, red lanterns, bamboo, a gateway, a terrace palace
   For each level: THEMES[L] = {name, grass, plaza, pavilions(list), trees(list, R), landmarks(isle, R, free)}.
   pavilions() builds every gym building on that island (instanced, one draw call per part); the footprint stays the
   old one (four pillars at +-1.05, roof from ~3 m), so the leader makeovers (bunting, banners) still fit.
   Inspired by the general look of these places, not copied from any game or film. */
import * as THREE from '../../vendor/three/three.module.min.js';
import {litMat} from './kit.js';
import {bakeStatic} from './islands.js';

/* ---------- helpers ---------- */
const MATS = new Map();
const mat = (c, o) => { const k = c + JSON.stringify(o || {}); if (!MATS.has(k)) MATS.set(k, litMat(Object.assign({color: c}, o || {}))); return MATS.get(k); };
const WHITE = new THREE.Color(1, 1, 1);
/* one InstancedMesh: items {x, y, z, rx, ry, rz, s: number | [sx, sy, sz], c}; the material is white if items carry colours */
function inst(geo, material, items, {shadow = true, receive = false} = {}) {
  const m = new THREE.InstancedMesh(geo, material, Math.max(1, items.length)), d = new THREE.Object3D(), col = new THREE.Color();
  m.count = items.length;
  items.forEach((it, i) => {
    d.position.set(it.x, it.y || 0, it.z); d.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0, 'YXZ');
    const s = it.s ?? 1; if (Array.isArray(s)) d.scale.set(s[0], s[1], s[2]); else d.scale.setScalar(s);
    d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (material.userData.tint) m.setColorAt(i, it.c ? col.set(it.c) : WHITE);
  });
  m.castShadow = shadow; m.receiveShadow = receive; m.frustumCulled = false;
  return m;
}
const tintMat = o => { const m = litMat(Object.assign({color: '#ffffff'}, o || {})); m.userData.tint = true; return m; };
/* a point in a gym's own frame: ox sideways, oz towards the plaza */
const local = (g, ox, oy, oz, extra = {}) => { const c = Math.cos(g.ry), s = Math.sin(g.ry); return Object.assign({x: g.x + ox * c + oz * s, y: oy, z: g.z - ox * s + oz * c, ry: g.ry}, extra); };
const PILLARS = [[-1.05, -1.05], [1.05, -1.05], [-1.05, 1.05], [1.05, 1.05]];
/* a square roof with a concave (swooping) profile and upturned corners: lathe with 4 sides, turned to square on */
function swoopRoof(r, h, flare = 0.22, steps = 10) {
  const pts = [];
  for (let i = 0; i <= steps; i++) { const t = i / steps; pts.push(new THREE.Vector2(Math.max(0.001, r * Math.pow(1 - t, 1.7)), h * t + flare * Math.pow(1 - t, 6))); }
  const g = new THREE.LatheGeometry(pts, 4); g.rotateY(Math.PI / 4); g.computeVertexNormals(); return g;
}
function gable(w, h, d) {   // a triangular prism roof, ridge along x
  const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {depth: w, bevelEnabled: false}); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2); return g;
}
function lathe(profile, segs = 16) { return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segs); }
/* find a free spot on an island ring, starting opposite the bridge */
function spot(isle, free, rr, pad, startA, R) {
  for (let k = 0; k < 40; k++) {
    const a = startA + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.22 + (R() - 0.5) * 0.05, r = rr - (k > 20 ? 4 : 0);
    const x = isle.x + Math.cos(a) * r, z = isle.z + Math.sin(a) * r;
    if (free(x, z, pad)) return {x, z, a};
  }
  return null;
}
const back = isle => Math.atan2(isle.dz, isle.dx);              // angle from the island centre away from the hub
const front = isle => Math.atan2(-isle.dz, -isle.dx);           // towards the bridge
function place(group, o, x, z, ry = 0) { o.position.set(x, 0, z); o.rotation.y = ry; group.add(o); return o; }
function mesh(geo, m, x = 0, y = 0, z = 0, cast = true) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o; }

/* ======================================================================= */
/* Sec 1: elven forest                                                      */
/* ======================================================================= */
const ELF = {wood: '#ece4cf', moss: '#7a9a6a', stone: '#b9bfae', leaf: ['#55b98a', '#72cc9c', '#3fa37a', '#9bd88a'], gold: '#e9c45a', glow: '#bfffe8'};
function elfPavilions(list) {
  const g = new THREE.Group(), base = [], pil = [], vine = [], dome = [], tip = [], gem = [], arch = [];
  for (const p of list) {
    base.push({x: p.x, y: 0.15, z: p.z, ry: p.ry});
    PILLARS.forEach(([ox, oz], i) => { pil.push(local(p, ox, 1.45, oz, {rz: 0.04 * (i % 2 ? 1 : -1)})); vine.push(local(p, ox, 1.4, oz, {ry: p.ry + i})); });
    dome.push({x: p.x, y: 2.85, z: p.z, ry: p.ry, c: p.c});
    tip.push({x: p.x, y: 6.75, z: p.z});
    gem.push({x: p.x, y: 7.25, z: p.z, ry: p.ry});
    arch.push(local(p, 0, 2.55, 1.05, {}));
  }
  g.add(inst(new THREE.CylinderGeometry(1.75, 1.9, 0.3, 18), mat(ELF.stone), base, {receive: true}));
  g.add(inst(new THREE.CylinderGeometry(0.11, 0.2, 2.7, 9), mat(ELF.wood), pil));
  g.add(inst(new THREE.TorusGeometry(0.2, 0.05, 5, 10, Math.PI * 1.6), mat(ELF.leaf[2]), vine.map(v => Object.assign({}, v, {rx: Math.PI / 2, s: [1, 1, 6]}))));
  // a leaf-shaped dome: a lathe that swells and then narrows to a point, in the gym's colour
  const domeG = lathe([[0.01, 0], [1.7, 0.05], [1.85, 0.45], [1.55, 1.3], [0.95, 2.2], [0.4, 2.95], [0.12, 3.4], [0.02, 3.75]], 14);
  g.add(inst(domeG, tintMat({roughness: 0.7, side: THREE.DoubleSide}), dome));
  g.add(inst(new THREE.CylinderGeometry(0.02, 0.06, 0.6, 6), mat(ELF.gold), tip));
  g.add(inst(new THREE.OctahedronGeometry(0.2, 0), mat(ELF.glow, {emissive: '#7dffd2', emissiveIntensity: 1.4}), gem, {shadow: false}));
  g.add(inst(new THREE.TorusGeometry(1.05, 0.07, 6, 20, Math.PI), mat(ELF.wood), arch));
  // mossy round steps in front and four little leaf finials round the dome
  g.add(inst(new THREE.CylinderGeometry(0.75, 0.85, 0.14, 14), mat(ELF.moss), list.map(p => local(p, 0, 0.07, 1.95)), {receive: true}));
  const fin = []; list.forEach(p => PILLARS.forEach(([ox, oz]) => fin.push(local(p, ox * 1.45, 3.05, oz * 1.45, {s: [0.6, 1.4, 0.6]}))));
  g.add(inst(new THREE.ConeGeometry(0.16, 0.5, 6), mat(ELF.gold, {metalness: 0.4, roughness: 0.4}), fin));
  return g;
}
function elfTrees(list, R) {
  const g = new THREE.Group(), trunk = [], can = [], shroomS = [], shroomC = [];
  list.forEach((t, i) => {
    if (i % 5 === 4) {   // a giant glowing mushroom instead of a tree
      const s = t.s * 1.2; shroomS.push({x: t.x, y: 0.7 * s, z: t.z, s}); shroomC.push({x: t.x, y: 1.45 * s, z: t.z, s, c: ['#7fd6ff', '#c99bff', '#ffd27a'][i % 3]}); return;
    }
    const s = t.s * 1.25, h = 5.2 * s;
    trunk.push({x: t.x, y: h / 2, z: t.z, s: [s, s, s], rz: (R() - 0.5) * 0.08});
    for (let k = 0; k < 3; k++) can.push({x: t.x + (R() - 0.5) * 1.2 * s, y: h * (0.78 + k * 0.13), z: t.z + (R() - 0.5) * 1.2 * s, s: s * (1.5 - k * 0.32), c: ELF.leaf[(i + k) % 4]});
  });
  g.add(inst(new THREE.CylinderGeometry(0.16, 0.32, 5.2, 8), mat(ELF.wood), trunk));
  g.add(inst(new THREE.IcosahedronGeometry(1.4, 1), tintMat({roughness: 0.85, flatShading: true}), can));
  g.add(inst(new THREE.CylinderGeometry(0.16, 0.24, 1.4, 8), mat('#f3efe2'), shroomS));
  g.add(inst(new THREE.SphereGeometry(0.85, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), tintMat({emissive: '#ffffff', emissiveIntensity: 0.25}), shroomC));
  return g;
}
function elderTree(R) {   // the great tree at the back of the island: roots, a huge trunk, layered canopy, hanging lanterns
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(1.4, 2.4, 13, 12), mat(ELF.wood), 0, 6.5, 0));
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, r = mesh(new THREE.CylinderGeometry(0.25, 0.55, 3.6, 7), mat(ELF.wood), Math.cos(a) * 2.1, 0.7, Math.sin(a) * 2.1); r.rotation.set(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1); g.add(r); }
  for (let i = 0; i < 4; i++) { const a = i * 1.7, b = mesh(new THREE.CylinderGeometry(0.25, 0.5, 6, 7), mat(ELF.wood), Math.cos(a) * 2.2, 11.5, Math.sin(a) * 2.2); b.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); g.add(b); }
  [[0, 15, 0, 6.5], [4.2, 13.5, 1.5, 4.6], [-4, 13.8, -1.5, 4.4], [1.2, 14, -4, 4.2], [-1.5, 13.6, 4, 4.2], [0, 18, 0, 4.4]].forEach(([x, y, z, r], k) => {
    const c = mesh(new THREE.IcosahedronGeometry(r, 1), mat(ELF.leaf[k % 4], {flatShading: true}), x, y, z); c.scale.y = 0.75; g.add(c);
  });
  for (let i = 0; i < 9; i++) {   // hanging lanterns on thin chains
    const a = i / 9 * Math.PI * 2, x = Math.cos(a) * 5.2, z = Math.sin(a) * 5.2, y = 9.5 + (i % 3) * 0.6;
    g.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 2, 4), mat('#8a7a5a'), x, y + 1.1, z, false));
    const l = mesh(new THREE.SphereGeometry(0.32, 10, 8), mat('#fff2b8', {emissive: '#ffd36a', emissiveIntensity: 1.6}), x, y, z, false); g.add(l);
  }
  return g;
}
function elfArch(span) {   // a pale arch of two curving trunks with a leafy crown, over the island entrance
  const g = new THREE.Group();
  const a = mesh(new THREE.TorusGeometry(span / 2, 0.32, 8, 28, Math.PI), mat(ELF.wood), 0, 0, 0); g.add(a);
  for (let i = 0; i <= 8; i++) { const t = i / 8 * Math.PI, l = mesh(new THREE.IcosahedronGeometry(0.75 + (i % 3) * 0.2, 0), mat(ELF.leaf[i % 4], {flatShading: true}), Math.cos(t) * span / 2, Math.sin(t) * span / 2 + 0.2, 0); g.add(l); }
  const gem = mesh(new THREE.OctahedronGeometry(0.45, 0), mat(ELF.glow, {emissive: '#7dffd2', emissiveIntensity: 1.6}), 0, span / 2 + 0.9, 0, false); g.add(gem);
  return g;
}
function mushroomRing(R) {
  const g = new THREE.Group();
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, s = 0.45 + R() * 0.35, x = Math.cos(a) * 2.6, z = Math.sin(a) * 2.6;
    g.add(mesh(new THREE.CylinderGeometry(0.1 * s * 2, 0.14 * s * 2, 0.9 * s, 7), mat('#f3efe2'), x, 0.45 * s, z));
    g.add(mesh(new THREE.SphereGeometry(0.6 * s, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(['#7fd6ff', '#c99bff', '#ffd27a'][i % 3], {emissive: ['#3aa9ff', '#a36bff', '#ffb43a'][i % 3], emissiveIntensity: 0.5}), x, 0.9 * s, z)); }
  g.add(mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.5, 10), mat(ELF.stone), 0, 0.25, 0));
  g.add(mesh(new THREE.OctahedronGeometry(0.4, 0), mat(ELF.glow, {emissive: '#7dffd2', emissiveIntensity: 1.5}), 0, 1.1, 0, false));
  return g;
}
function fireflies(isle, R, n = 90) {
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, r = Math.sqrt(R()) * isle.r * 0.9; pos[i * 3] = isle.x + Math.cos(a) * r; pos[i * 3 + 1] = 0.6 + R() * 3.5; pos[i * 3 + 2] = isle.z + Math.sin(a) * r; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,210,1)'); gr.addColorStop(0.35, 'rgba(200,255,170,0.7)'); gr.addColorStop(1, 'rgba(200,255,170,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
  const tex = new THREE.CanvasTexture(c);
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({map: tex, size: 0.45, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}));
  pts.userData.keep = true; pts.frustumCulled = false;
  pts.userData.animate = t => { pts.material.size = 0.36 + Math.sin(t * 2.3) * 0.1; pts.position.y = Math.sin(t * 0.7) * 0.25; };
  return pts;
}
function elfLandmarks(isle, R, free) {
  const g = new THREE.Group(), col = [];
  const s1 = spot(isle, free, isle.r - 10, 7, back(isle), R);
  if (s1) { place(g, elderTree(R), s1.x, s1.z); col.push({x: s1.x, z: s1.z, r: 2.6}); }
  const e = entrance(isle); place(g, elfArch(9), e.x, e.z, e.ry); col.push(...e.legs(4.6, 0.45));
  for (let k = 0; k < 3; k++) { const s = spot(isle, free, isle.r - 7 - R() * 6, 4, back(isle) + 1.2 + k * 1.6, R); if (s) { place(g, mushroomRing(R), s.x, s.z); col.push({x: s.x, z: s.z, r: 0.7}); } }
  bakeStatic(g); fill(isle, R, free, 45, elfTrees, g, col); g.add(fireflies(isle, R));
  return {group: g, colliders: col};
}

/* ======================================================================= */
/* Sec 2: mountain of the gods                                              */
/* ======================================================================= */
const OLY = {marble: '#f3efe6', marble2: '#e4ddcf', gold: '#e2b84a', olive: ['#8fa877', '#9db685', '#7e9a6a'], cypress: '#3f6b48', bark: '#7a6a58', rock: '#cfc8bb'};
function olyPavilions(list) {
  const g = new THREE.Group(), step = [[], [], []], col = [], cap = [], beam = [], band = [], roof = [], wall = [];
  for (const p of list) {
    [0, 1, 2].forEach(k => step[k].push({x: p.x, y: 0.06 + k * 0.12, z: p.z, ry: p.ry, s: [1 - k * 0.07, 1, 1 - k * 0.07]}));
    PILLARS.forEach(([ox, oz]) => { col.push(local(p, ox, 1.65, oz)); cap.push(local(p, ox, 2.95, oz)); });
    beam.push({x: p.x, y: 3.22, z: p.z, ry: p.ry}); band.push({x: p.x, y: 3.42, z: p.z, ry: p.ry});
    roof.push({x: p.x, y: 3.5, z: p.z, ry: p.ry, c: p.c}); wall.push(local(p, 0, 1.75, -1.0));
  }
  step.forEach((L, k) => g.add(inst(new THREE.BoxGeometry(3.4, 0.12, 3.4), mat(k === 1 ? OLY.marble2 : OLY.marble), L, {receive: true})));
  g.add(inst(new THREE.CylinderGeometry(0.23, 0.27, 2.6, 12), mat(OLY.marble), col));
  g.add(inst(new THREE.BoxGeometry(2.1, 2.6, 0.22), mat(OLY.marble2), wall));   // the inner wall at the back   // 12 sides read as fluting
  g.add(inst(new THREE.BoxGeometry(0.5, 0.16, 0.5), mat(OLY.marble), cap));
  g.add(inst(new THREE.BoxGeometry(2.8, 0.4, 2.8), mat(OLY.marble), beam));
  g.add(inst(new THREE.BoxGeometry(2.86, 0.1, 2.86), mat(OLY.gold, {metalness: 0.5, roughness: 0.4}), band));
  g.add(inst(gable(3.1, 0.95, 3.1), tintMat({roughness: 0.7}), roof));
  // marble front steps and gold ornaments on the gable ends
  g.add(inst(new THREE.BoxGeometry(1.8, 0.18, 0.7), mat(OLY.marble2), list.map(p => local(p, 0, 0.09, 1.95)), {receive: true}));
  const orn = []; list.forEach(p => [[0, 1.55], [0, -1.55]].forEach(([ox, oz]) => orn.push(local(p, ox, 4.5, oz))));
  g.add(inst(new THREE.SphereGeometry(0.16, 10, 8), mat(OLY.gold, {metalness: 0.6, roughness: 0.35}), orn));
  return g;
}
function olyTrees(list, R) {
  const g = new THREE.Group(), trunk = [], can = [], cyp = [];
  list.forEach((t, i) => {
    if (i % 3 === 0) { cyp.push({x: t.x, y: 2.9 * t.s, z: t.z, s: [t.s, t.s * (1 + R() * 0.3), t.s]}); return; }   // tall dark cypress
    const s = t.s; trunk.push({x: t.x, y: 0.9 * s, z: t.z, s, rz: (R() - 0.5) * 0.5});
    for (let k = 0; k < 3; k++) can.push({x: t.x + (R() - 0.5) * 1.6 * s, y: (2.0 + R() * 0.5) * s, z: t.z + (R() - 0.5) * 1.6 * s, s: [s * 1.1, s * 0.7, s * 1.1], c: OLY.olive[(i + k) % 3]});
  });
  g.add(inst(new THREE.CylinderGeometry(0.16, 0.3, 1.8, 7), mat(OLY.bark), trunk));
  g.add(inst(new THREE.IcosahedronGeometry(1.0, 1), tintMat({flatShading: true, roughness: 0.9}), can));
  g.add(inst(lathe([[0.01, -2.9], [0.6, -2.4], [0.75, -1.0], [0.55, 0.8], [0.22, 2.4], [0.01, 2.9]], 9), mat(OLY.cypress, {flatShading: true}), cyp));
  return g;
}
function cloudPuff(m, x, y, z, s) { const o = mesh(new THREE.IcosahedronGeometry(s, 1), m, x, y, z, false); o.scale.y = 0.55; return o; }
function olympus(R) {   // a tall pale peak, ringed with cloud, a golden temple on top
  const g = new THREE.Group();
  const peak = new THREE.ConeGeometry(11, 22, 9, 4); const p = peak.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 10.9) { const k = 1 + (Math.sin(i * 12.9898) * 43758.5453 % 1) * 0.18; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } }
  peak.computeVertexNormals(); g.add(mesh(peak, mat(OLY.rock, {flatShading: true}), 0, 10.5, 0));
  const snow = mesh(new THREE.ConeGeometry(3.6, 6, 9), mat('#ffffff', {flatShading: true}), 0, 18.5, 0); g.add(snow);
  const cm = mat('#ffffff', {roughness: 1, emissive: '#ffffff', emissiveIntensity: 0.15});
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, r = 7.2 + R() * 1.5; g.add(cloudPuff(cm, Math.cos(a) * r, 9 + R() * 2.5, Math.sin(a) * r, 2.2 + R() * 1.3)); }
  // the temple on the summit
  const t = new THREE.Group(); t.position.y = 21.2;
  t.add(mesh(new THREE.BoxGeometry(4.4, 0.4, 3.2), mat(OLY.marble), 0, 0.2, 0));
  for (let i = 0; i < 6; i++) for (const z of [-1.2, 1.2]) t.add(mesh(new THREE.CylinderGeometry(0.15, 0.17, 2.2, 10), mat(OLY.marble), -1.8 + i * 0.72, 1.5, z));
  t.add(mesh(new THREE.BoxGeometry(4.4, 0.35, 3.0), mat(OLY.marble), 0, 2.75, 0));
  const r = mesh(gable(4.6, 0.9, 3.2), mat(OLY.gold, {metalness: 0.6, roughness: 0.35}), 0, 2.9, 0); r.rotation.y = Math.PI / 2; t.add(r);
  g.add(t);
  // a stair of white steps winding up the front
  for (let i = 0; i < 9; i++) g.add(mesh(new THREE.BoxGeometry(2.2, 0.3, 1), mat(OLY.marble2), 0, 0.15 + i * 0.3, 10.6 - i * 0.55));
  return g;
}
function brazier() { const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.18, 0.26, 1.6, 10), mat(OLY.marble), 0, 0.8, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.55, 0.25, 0.4, 12), mat(OLY.gold, {metalness: 0.6, roughness: 0.35}), 0, 1.8, 0));
  const f = mesh(new THREE.ConeGeometry(0.38, 0.9, 8), mat('#ffb347', {emissive: '#ff7a1a', emissiveIntensity: 1.6}), 0, 2.4, 0, false); g.add(f);
  return g; }
function olyGate(span) { const g = new THREE.Group();
  for (const x of [-span / 2, span / 2]) { g.add(mesh(new THREE.BoxGeometry(0.9, 0.4, 0.9), mat(OLY.marble2), x, 0.2, 0)); g.add(mesh(new THREE.CylinderGeometry(0.35, 0.4, 5.2, 12), mat(OLY.marble), x, 2.9, 0)); }
  g.add(mesh(new THREE.BoxGeometry(span + 1.6, 0.6, 1.0), mat(OLY.marble), 0, 5.8, 0));
  g.add(mesh(new THREE.BoxGeometry(span + 1.7, 0.14, 1.05), mat(OLY.gold, {metalness: 0.5, roughness: 0.4}), 0, 6.17, 0));
  g.add(mesh(gable(span + 1.8, 1.1, 1.2), mat(OLY.marble), 0, 6.24, 0));
  // a laurel wreath on top
  const w = mesh(new THREE.TorusGeometry(0.6, 0.12, 6, 18), mat('#7fa65a'), 0, 7.9, 0); g.add(w);
  return g; }
function brokenColumns(R) { const g = new THREE.Group();
  for (let i = 0; i < 5; i++) { const h = 1 + R() * 3.5, x = (i - 2) * 1.6, c = mesh(new THREE.CylinderGeometry(0.32, 0.36, h, 12), mat(OLY.marble), x, h / 2, (R() - 0.5) * 0.6); g.add(c); }
  const fallen = mesh(new THREE.CylinderGeometry(0.32, 0.36, 3, 12), mat(OLY.marble2), 0.6, 0.34, 1.6); fallen.rotation.z = Math.PI / 2; fallen.rotation.y = 0.4; g.add(fallen);
  return g; }
function olyLandmarks(isle, R, free) {
  const g = new THREE.Group(), col = [];
  const s1 = spot(isle, free, isle.r - 11, 11, back(isle), R);
  if (s1) { place(g, olympus(R), s1.x, s1.z, Math.atan2(isle.x - s1.x, isle.z - s1.z)); col.push({x: s1.x, z: s1.z, r: 10}); }
  const e = entrance(isle); place(g, olyGate(9), e.x, e.z, e.ry); col.push(...e.legs(4.5, 0.5));
  for (const side of [-1, 1]) { const b = e.at(side * 6.2, 2.2); place(g, brazier(), b.x, b.z); col.push({x: b.x, z: b.z, r: 0.5}); }
  for (let k = 0; k < 2; k++) { const s = spot(isle, free, isle.r - 7, 5, back(isle) + 1.5 + k * 3, R); if (s) { place(g, brokenColumns(R), s.x, s.z, s.a); col.push({x: s.x, z: s.z, r: 3}); } }
  bakeStatic(g); fill(isle, R, free, 32, olyTrees, g, col);
  return {group: g, colliders: col};
}

/* ======================================================================= */
/* Sec 3: old Japan                                                         */
/* ======================================================================= */
const JP = {red: '#c8402a', wood: '#5b3a29', tile: '#3d4250', stone: '#a9a59b', blossom: ['#f6b9c9', '#f9cfda', '#f3a6bd'], pine: '#3e6e4a', bark: '#4a3328'};
function jpPavilions(list) {
  const g = new THREE.Group(), stone = [], deck = [], pil = [], beam = [], roof = [], ridge = [], rope = [];
  for (const p of list) {
    stone.push({x: p.x, y: 0.1, z: p.z, ry: p.ry}); deck.push({x: p.x, y: 0.32, z: p.z, ry: p.ry});
    PILLARS.forEach(([ox, oz]) => pil.push(local(p, ox, 1.7, oz)));
    beam.push({x: p.x, y: 2.95, z: p.z, ry: p.ry}); roof.push({x: p.x, y: 3.05, z: p.z, ry: p.ry, c: p.c});
    ridge.push({x: p.x, y: 4.35, z: p.z, ry: p.ry}); rope.push(local(p, 0, 2.7, 1.12, {rz: Math.PI / 2}));
  }
  g.add(inst(new THREE.BoxGeometry(3.3, 0.2, 3.3), mat(JP.stone), stone, {receive: true}));
  g.add(inst(new THREE.BoxGeometry(2.9, 0.24, 2.9), mat(JP.wood), deck, {receive: true}));
  g.add(inst(new THREE.CylinderGeometry(0.13, 0.13, 2.7, 10), mat(JP.red), pil));
  g.add(inst(new THREE.BoxGeometry(2.6, 0.22, 2.6), mat(JP.red), beam));
  g.add(inst(swoopRoof(2.6, 1.35, 0.32), tintMat({roughness: 0.6, side: THREE.DoubleSide}), roof));   // the roof in the gym's colour
  g.add(inst(new THREE.BoxGeometry(1.5, 0.16, 0.2), mat(JP.tile), ridge));
  g.add(inst(new THREE.CylinderGeometry(0.06, 0.06, 2.1, 6), mat('#e8dcb5'), rope));   // a straw rope across the front
  // stone steps up to the deck and a pair of short crossed ridge beams on top
  g.add(inst(new THREE.BoxGeometry(1.3, 0.2, 0.6), mat(JP.stone), list.map(p => local(p, 0, 0.1, 1.85)), {receive: true}));
  const xb = []; list.forEach(p => [-1, 1].forEach(sd => xb.push(local(p, sd * 0.68, 4.42, 0, {rz: sd * 0.55}))));
  g.add(inst(new THREE.BoxGeometry(0.07, 0.42, 0.09), mat(JP.wood), xb));
  return g;
}
function jpTrees(list, R) {
  const g = new THREE.Group(), trunk = [], bloom = [], pineT = [], pad = [];
  list.forEach((t, i) => {
    const s = t.s;
    if (i % 3 === 0) {   // a pine: leaning trunk with flat layered pads
      const lean = (R() - 0.5) * 0.4; pineT.push({x: t.x, y: 1.9 * s, z: t.z, s, rz: lean});
      for (let k = 0; k < 3; k++) pad.push({x: t.x + Math.sin(-lean) * k * 0.9 * s + (R() - 0.5) * 0.8, y: (2.6 + k * 0.85) * s, z: t.z + (R() - 0.5) * 0.8, s: [s * (1.5 - k * 0.3), s * 0.35, s * (1.3 - k * 0.25)]});
      return;
    }
    trunk.push({x: t.x, y: 1.1 * s, z: t.z, s, rz: (R() - 0.5) * 0.25});
    for (let k = 0; k < 4; k++) bloom.push({x: t.x + (R() - 0.5) * 2 * s, y: (2.6 + R() * 0.9) * s, z: t.z + (R() - 0.5) * 2 * s, s: s * (0.8 + R() * 0.4), c: JP.blossom[(i + k) % 3]});
  });
  g.add(inst(new THREE.CylinderGeometry(0.16, 0.28, 2.2, 7), mat(JP.bark), trunk));
  g.add(inst(new THREE.IcosahedronGeometry(1.0, 1), tintMat({roughness: 0.85}), bloom));
  g.add(inst(new THREE.CylinderGeometry(0.14, 0.26, 3.8, 7), mat(JP.bark), pineT));
  g.add(inst(new THREE.SphereGeometry(1, 10, 6), mat(JP.pine, {flatShading: true}), pad));
  // fallen petals under the blossom trees
  const pet = []; list.forEach((t, i) => { if (i % 3) for (let k = 0; k < 6; k++) { const a = R() * 7, r = R() * 2.2; pet.push({x: t.x + Math.cos(a) * r, y: 0.04, z: t.z + Math.sin(a) * r, rx: -Math.PI / 2, rz: R() * 3, s: 0.6 + R() * 0.6}); } });
  g.add(inst(new THREE.CircleGeometry(0.22, 6), mat(JP.blossom[1]), pet, {shadow: false, receive: true}));
  return g;
}
function torii(span) { const g = new THREE.Group();
  for (const x of [-span / 2, span / 2]) { g.add(mesh(new THREE.CylinderGeometry(0.32, 0.38, 6, 12), mat(JP.red), x, 3, 0)); g.add(mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.5, 12), mat('#2b2b30'), x, 0.25, 0)); }
  g.add(mesh(new THREE.BoxGeometry(span + 0.8, 0.4, 0.45), mat(JP.red), 0, 4.8, 0));
  const top = mesh(swoopBar(span + 3, 0.45, 0.7), mat('#2b2b30'), 0, 6.0, 0); g.add(top);
  g.add(mesh(new THREE.BoxGeometry(span + 2.6, 0.35, 0.6), mat(JP.red), 0, 5.75, 0));
  g.add(mesh(new THREE.BoxGeometry(0.3, 1.0, 0.3), mat(JP.red), 0, 5.25, 0));
  return g; }
function swoopBar(w, h, d) {   // a beam that curves up at both ends (the top of a gate)
  const g = new THREE.BoxGeometry(w, h, d, 16, 1, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / (w / 2); p.setY(i, p.getY(i) + u * u * 0.55); }
  g.computeVertexNormals(); return g; }
function pagoda(tiers = 5) { const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(6.4, 0.8, 6.4), mat(JP.stone), 0, 0.4, 0));
  let y = 0.8;
  for (let i = 0; i < tiers; i++) {
    const w = 4.2 - i * 0.55, h = 2.0 - i * 0.1;
    g.add(mesh(new THREE.BoxGeometry(w, h, w), mat(i % 2 ? '#efe6d2' : JP.red), 0, y + h / 2, 0));
    const r = mesh(swoopRoof(w * 0.95 + 1.2, 0.9, 0.35), mat(JP.tile, {side: THREE.DoubleSide}), 0, y + h - 0.05, 0); g.add(r);
    y += h + 0.55;
  }
  g.add(mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.4, 8), mat('#c9a24a', {metalness: 0.5, roughness: 0.4}), 0, y + 1.4, 0));
  for (let k = 0; k < 6; k++) { const ring = mesh(new THREE.TorusGeometry(0.28, 0.05, 5, 12), mat('#c9a24a', {metalness: 0.5, roughness: 0.4}), 0, y + 0.4 + k * 0.38, 0); ring.rotation.x = Math.PI / 2; g.add(ring); }
  return g; }
function stoneLantern() { const g = new THREE.Group(), m = mat(JP.stone);
  g.add(mesh(new THREE.CylinderGeometry(0.4, 0.5, 0.3, 6), m, 0, 0.15, 0)); g.add(mesh(new THREE.CylinderGeometry(0.15, 0.18, 1.1, 8), m, 0, 0.85, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.18, 6), m, 0, 1.45, 0));
  g.add(mesh(new THREE.BoxGeometry(0.5, 0.45, 0.5), mat('#fff0c0', {emissive: '#ffc85a', emissiveIntensity: 1.1}), 0, 1.78, 0, false));
  g.add(mesh(new THREE.ConeGeometry(0.62, 0.45, 6), m, 0, 2.22, 0)); g.add(mesh(new THREE.SphereGeometry(0.12, 8, 6), m, 0, 2.5, 0));
  return g; }
function snowPeak(R) { const g = new THREE.Group();   // a far, gentle volcano-shaped peak with a white cap
  g.add(mesh(lathe([[13, 0], [10, 3], [6.5, 9], [3.2, 15], [2.2, 16], [0.01, 16]], 18), mat('#7d8aa0', {flatShading: true}), 0, 0, 0));
  g.add(mesh(lathe([[4.4, 0], [3.5, 1.6], [2.4, 3.6], [0.01, 3.8]], 18), mat('#ffffff', {flatShading: true}), 0, 12.3, 0));
  return g; }
function koiPond(R) { const g = new THREE.Group();
  const w = mesh(new THREE.CircleGeometry(3.2, 28), mat('#4f8fb5', {roughness: 0.15, metalness: 0.1}), 0, 0.06, 0, false); w.rotation.x = -Math.PI / 2; g.add(w);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.add(mesh(new THREE.DodecahedronGeometry(0.45 + R() * 0.25, 0), mat(JP.stone, {flatShading: true}), Math.cos(a) * 3.4, 0.15, Math.sin(a) * 3.4)); }
  for (let i = 0; i < 5; i++) { const f = mesh(new THREE.SphereGeometry(0.18, 8, 6), mat(i % 2 ? '#ff8a3a' : '#ffffff'), (R() - 0.5) * 3, 0.08, (R() - 0.5) * 3, false); f.scale.set(1.8, 0.4, 0.8); f.rotation.y = R() * 6; g.add(f); }
  // a little red arched footbridge across it
  const b = mesh(new THREE.TorusGeometry(2.6, 0.12, 6, 20, Math.PI), mat(JP.red), 0, -1.5, 0); g.add(b);
  const deck = mesh(new THREE.TorusGeometry(2.6, 0.4, 3, 20, Math.PI), mat(JP.wood), 0, -1.6, 0); deck.scale.z = 2; g.add(deck);
  return g; }
function jpLandmarks(isle, R, free) {
  const g = new THREE.Group(), col = [];
  const s1 = spot(isle, free, isle.r - 9, 6, back(isle), R);
  if (s1) { place(g, pagoda(5), s1.x, s1.z, Math.atan2(isle.x - s1.x, isle.z - s1.z)); col.push({x: s1.x, z: s1.z, r: 3.6}); }
  const e = entrance(isle); place(g, torii(8), e.x, e.z, e.ry); col.push(...e.legs(4, 0.45));
  for (let k = 0; k < 4; k++) { const side = k % 2 ? 1 : -1, l = e.at(side * 5.6, 2 + Math.floor(k / 2) * 5); place(g, stoneLantern(), l.x, l.z); col.push({x: l.x, z: l.z, r: 0.5}); }
  const s2 = spot(isle, free, isle.r - 8, 5, back(isle) + 2.0, R); if (s2) { place(g, koiPond(R), s2.x, s2.z, R() * 6); col.push({x: s2.x, z: s2.z, r: 3.2}); }
  bakeStatic(g); fill(isle, R, free, 30, jpTrees, g, col);
  // the snowy peak floats on its own islet behind the island, so it never blocks a path
  const a = back(isle), far = place(g, snowPeak(R), isle.x + Math.cos(a) * (isle.r + 26), isle.z + Math.sin(a) * (isle.r + 26));
  far.position.y = -6;
  return {group: g, colliders: col};
}

/* ======================================================================= */
/* Sec 4: old China                                                         */
/* ======================================================================= */
const CN = {red: '#b8282a', marble: '#ece7dc', gold: '#e7b42c', green: '#2f7a5a', bamboo: ['#6fae4e', '#83bf5c', '#5c9a42'], wall: '#a8302c'};
function cnPavilions(list) {
  const g = new THREE.Group(), terrace = [], rail = [], pil = [], beam = [], paint = [], roof1 = [], roof2 = [], drum = [], ridge = [], lant = [];
  for (const p of list) {
    terrace.push({x: p.x, y: 0.22, z: p.z, ry: p.ry}); rail.push({x: p.x, y: 0.52, z: p.z, ry: p.ry});
    PILLARS.forEach(([ox, oz]) => pil.push(local(p, ox, 1.75, oz)));
    beam.push({x: p.x, y: 2.95, z: p.z, ry: p.ry}); paint.push({x: p.x, y: 2.95, z: p.z, ry: p.ry, c: p.c});
    roof1.push({x: p.x, y: 3.05, z: p.z, ry: p.ry}); drum.push({x: p.x, y: 3.75, z: p.z, ry: p.ry});
    roof2.push({x: p.x, y: 4.0, z: p.z, ry: p.ry, c: p.c}); ridge.push({x: p.x, y: 5.05, z: p.z});
    [-1, 1].forEach(sd => lant.push(local(p, sd * 1.05, 2.45, 1.32)));
  }
  g.add(inst(new THREE.BoxGeometry(3.4, 0.44, 3.4), mat(CN.marble), terrace, {receive: true}));
  g.add(inst(new THREE.BoxGeometry(3.45, 0.16, 3.45), mat('#d9d2c2'), rail));
  g.add(inst(new THREE.CylinderGeometry(0.14, 0.15, 2.6, 10), mat(CN.red), pil));
  g.add(inst(new THREE.BoxGeometry(2.55, 0.3, 2.55), mat(CN.green), beam));
  g.add(inst(new THREE.BoxGeometry(2.6, 0.1, 2.6), tintMat(), paint));                                 // a painted band in the gym's colour
  g.add(inst(swoopRoof(2.75, 0.8, 0.4), mat(CN.gold, {roughness: 0.45, metalness: 0.2, side: THREE.DoubleSide}), roof1));   // golden lower eave
  g.add(inst(new THREE.BoxGeometry(1.4, 0.55, 1.4), mat(CN.red), drum));
  g.add(inst(swoopRoof(1.95, 1.05, 0.34), tintMat({roughness: 0.5, side: THREE.DoubleSide}), roof2));  // upper roof in the gym's colour
  g.add(inst(new THREE.SphereGeometry(0.16, 10, 8), mat(CN.gold, {metalness: 0.6, roughness: 0.3}), ridge));
  g.add(inst(new THREE.SphereGeometry(0.2, 10, 8), mat('#e83a2e', {emissive: '#ff4a2a', emissiveIntensity: 0.7}), lant.map(l => Object.assign(l, {s: [1, 1.25, 1]})), {shadow: false}));
  // marble steps, and little gold guardians at the four corners of the upper roof
  g.add(inst(new THREE.BoxGeometry(1.5, 0.22, 0.6), mat(CN.marble), list.map(p => local(p, 0, 0.11, 1.95)), {receive: true}));
  const gd = []; list.forEach(p => PILLARS.forEach(([ox, oz]) => gd.push(local(p, ox * 1.28, 4.3, oz * 1.28))));
  g.add(inst(new THREE.ConeGeometry(0.09, 0.28, 5), mat(CN.gold, {metalness: 0.5, roughness: 0.35}), gd));
  return g;
}
function cnTrees(list, R) {
  const g = new THREE.Group(), cane = [], leaf = [], trunk = [], can = [];
  list.forEach((t, i) => {
    if (i % 4 !== 3) {   // a clump of bamboo
      for (let k = 0; k < 6; k++) { const a = R() * 7, r = R() * 0.9, h = (4 + R() * 2.5) * t.s, x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r;
        cane.push({x, y: h / 2, z, s: [1, h, 1], rx: (R() - 0.5) * 0.12, rz: (R() - 0.5) * 0.12, c: CN.bamboo[k % 3]});
        for (let j = 0; j < 3; j++) leaf.push({x: x + (R() - 0.5) * 0.8, y: h * (0.7 + j * 0.12), z: z + (R() - 0.5) * 0.8, s: [0.7, 0.25, 0.7], c: CN.bamboo[(k + j) % 3]}); }
      return;
    }
    const s = t.s; trunk.push({x: t.x, y: 1.3 * s, z: t.z, s, rz: (R() - 0.5) * 0.3});   // a broad round tree
    for (let k = 0; k < 3; k++) can.push({x: t.x + (R() - 0.5) * 1.8 * s, y: (3 + R() * 0.6) * s, z: t.z + (R() - 0.5) * 1.8 * s, s: [s * 1.3, s * 0.8, s * 1.3], c: ['#3f8a52', '#4f9a5e', '#357a48'][k]});
  });
  g.add(inst(new THREE.CylinderGeometry(0.07, 0.08, 1, 6), tintMat(), cane));
  g.add(inst(new THREE.IcosahedronGeometry(0.8, 0), tintMat({flatShading: true}), leaf, {shadow: false}));
  g.add(inst(new THREE.CylinderGeometry(0.2, 0.32, 2.6, 7), mat('#5a4030'), trunk));
  g.add(inst(new THREE.IcosahedronGeometry(1.2, 1), tintMat({flatShading: true}), can));
  return g;
}
function paifang(span) {   // a gateway: four red posts, green and gold beams, three little tiled roofs
  const g = new THREE.Group();
  [-span / 2, -span / 6, span / 6, span / 2].forEach((x, i) => { const h = i === 1 || i === 2 ? 6.4 : 5; g.add(mesh(new THREE.CylinderGeometry(0.3, 0.32, h, 12), mat(CN.red), x, h / 2, 0)); g.add(mesh(new THREE.BoxGeometry(0.8, 0.5, 0.8), mat(CN.marble), x, 0.25, 0)); });
  g.add(mesh(new THREE.BoxGeometry(span / 3 + 0.8, 0.6, 0.5), mat(CN.green), 0, 5.8, 0));
  g.add(mesh(new THREE.BoxGeometry(span / 3 + 0.2, 0.9, 0.3), mat(CN.gold, {metalness: 0.4, roughness: 0.4}), 0, 5.0, 0.05));
  [-1, 1].forEach(sd => g.add(mesh(new THREE.BoxGeometry(span / 3 + 0.6, 0.5, 0.5), mat(CN.green), sd * span / 3, 4.6, 0)));
  const roofG = w => { const r = new THREE.Mesh(swoopBar(w, 0.35, 1.5), mat(CN.gold, {roughness: 0.45})); r.castShadow = true; return r; };
  const mid = roofG(span / 3 + 2.4); mid.position.set(0, 6.6, 0); g.add(mid);
  [-1, 1].forEach(sd => { const r = roofG(span / 3 + 1.4); r.position.set(sd * span / 3, 5.2, 0); g.add(r); });
  return g;
}
function redLanternPost() { const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.08, 0.1, 3, 8), mat('#3a2a22'), 0, 1.5, 0));
  g.add(mesh(new THREE.BoxGeometry(0.9, 0.08, 0.08), mat('#3a2a22'), 0.4, 2.95, 0));
  const l = mesh(new THREE.SphereGeometry(0.38, 12, 10), mat('#e83a2e', {emissive: '#ff4a2a', emissiveIntensity: 0.9}), 0.75, 2.35, 0, false); l.scale.y = 1.25; g.add(l);
  g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 10), mat(CN.gold), 0.75, 2.86, 0)); g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 10), mat(CN.gold), 0.75, 1.84, 0));
  return g; }
function palace() {   // a raised three-tier marble terrace with stairs, a long red hall and a double golden roof
  const g = new THREE.Group();
  [[16, 12, 0], [13.5, 9.8, 1.0], [11, 7.6, 2.0]].forEach(([w, d, y]) => { g.add(mesh(new THREE.BoxGeometry(w, 1, d), mat(CN.marble), 0, y + 0.5, 0)); g.add(mesh(new THREE.BoxGeometry(w + 0.2, 0.2, d + 0.2), mat('#d9d2c2'), 0, y + 1.05, 0)); });
  for (let i = 0; i < 9; i++) g.add(mesh(new THREE.BoxGeometry(3, 0.34, 0.7), mat(CN.marble), 0, 0.17 + i * 0.34, 6.3 - i * 0.42));
  g.add(mesh(new THREE.BoxGeometry(9, 3.6, 5.2), mat(CN.wall), 0, 4.8, 0));
  for (let i = 0; i < 6; i++) g.add(mesh(new THREE.CylinderGeometry(0.2, 0.22, 3.6, 10), mat(CN.red), -4 + i * 1.6, 4.8, 2.85));
  g.add(mesh(new THREE.BoxGeometry(9.6, 0.5, 5.8), mat(CN.green), 0, 6.8, 0));
  for (let i = 0; i < 3; i++) g.add(mesh(new THREE.BoxGeometry(1.0, 2.2, 0.1), mat('#5a2a1a'), -2.4 + i * 2.4, 4.1, 2.62));   // doors
  const r1 = new THREE.Mesh(swoopRoof(7.6, 1.6, 0.6), mat(CN.gold, {roughness: 0.45, side: THREE.DoubleSide})); r1.scale.z = 0.72; r1.position.y = 7.0; r1.castShadow = true; g.add(r1);
  g.add(mesh(new THREE.BoxGeometry(6.5, 1.2, 3.4), mat(CN.wall), 0, 9.0, 0));
  const r2 = new THREE.Mesh(swoopRoof(6.2, 2.2, 0.55), mat(CN.gold, {roughness: 0.45, side: THREE.DoubleSide})); r2.scale.z = 0.6; r2.position.y = 9.5; r2.castShadow = true; g.add(r2);
  g.add(mesh(new THREE.BoxGeometry(5.2, 0.4, 0.4), mat(CN.gold), 0, 11.6, 0));
  // red lanterns along the front and two stone guardian blocks by the stair
  for (let i = 0; i < 4; i++) { const l = mesh(new THREE.SphereGeometry(0.4, 12, 10), mat('#e83a2e', {emissive: '#ff4a2a', emissiveIntensity: 0.9}), -3.6 + i * 2.4, 6.1, 3.1, false); l.scale.y = 1.25; g.add(l); }
  for (const x of [-2.4, 2.4]) { g.add(mesh(new THREE.BoxGeometry(1, 1.2, 1.2), mat('#b8b2a4'), x, 0.6, 7.4)); g.add(mesh(new THREE.SphereGeometry(0.55, 10, 8), mat('#b8b2a4'), x, 1.6, 7.4)); }
  return g;
}
function moonGate() { const g = new THREE.Group();
  const s = new THREE.Shape(); s.moveTo(-4, 0); s.lineTo(4, 0); s.lineTo(4, 4.4); s.lineTo(-4, 4.4); s.closePath();
  const h = new THREE.Path(); h.absarc(0, 2.1, 1.7, 0, Math.PI * 2, true); s.holes.push(h);
  const w = mesh(new THREE.ExtrudeGeometry(s, {depth: 0.6, bevelEnabled: false}), mat('#f1ece2'), 0, 0, -0.3); g.add(w);
  const cap = mesh(swoopBar(8.8, 0.35, 1.1), mat('#3d4250'), 0, 4.6, 0); g.add(cap);
  return g; }
function cnLandmarks(isle, R, free) {
  const g = new THREE.Group(), col = [];
  const s1 = spot(isle, free, isle.r - 12, 10, back(isle), R);
  if (s1) { place(g, palace(), s1.x, s1.z, Math.atan2(isle.x - s1.x, isle.z - s1.z)); col.push({x: s1.x, z: s1.z, r: 8}); }
  const e = entrance(isle); place(g, paifang(12), e.x, e.z, e.ry); col.push(...[-6, -2, 2, 6].map(o => { const p = e.at(o, 0); return {x: p.x, z: p.z, r: 0.5}; }));
  for (let k = 0; k < 6; k++) { const side = k % 2 ? 1 : -1, l = e.at(side * 5.4, 2.5 + Math.floor(k / 2) * 4.5); place(g, redLanternPost(), l.x, l.z, side > 0 ? Math.PI : 0); col.push({x: l.x, z: l.z, r: 0.4}); }
  const s2 = spot(isle, free, isle.r - 7, 6, back(isle) + 1.8, R); if (s2) { place(g, moonGate(), s2.x, s2.z, s2.a + Math.PI / 2); col.push({x: s2.x, z: s2.z, r: 4.2}); }
  bakeStatic(g); fill(isle, R, free, 30, cnTrees, g, col);
  return {group: g, colliders: col};
}

/* extra trees of the island's own kind on free ground (not in town plazas or on paths) */
function fill(isle, R, free, n, build, g, col) {
  const list = [];
  for (let k = 0; k < n * 12 && list.length < n; k++) {
    const a = R() * Math.PI * 2, r = Math.sqrt(R()) * (isle.r - 3), x = isle.x + Math.cos(a) * r, z = isle.z + Math.sin(a) * r;
    if (!free(x, z, 2.2) || list.some(t => (t.x - x) ** 2 + (t.z - z) ** 2 < 9) || col.some(c => (c.x - x) ** 2 + (c.z - z) ** 2 < (c.r + 2) ** 2)) continue;
    list.push({x, z, s: 0.8 + R() * 0.6});
  }
  if (list.length) g.add(build(list, R));
  list.forEach(t => col.push({x: t.x, z: t.z, r: 0.5 * t.s}));
}

/* the island entrance: where the path from the bridge comes onto the island, facing in */
function entrance(isle) {   // ox runs across the path, oz goes into the island
  const d = isle.r - 3.5, x = isle.x - isle.dx * d, z = isle.z - isle.dz * d, ry = Math.atan2(isle.dx, isle.dz);
  const across = (ox, oz) => ({x: x - isle.dz * ox + isle.dx * oz, z: z + isle.dx * ox + isle.dz * oz});
  return {x, z, ry, at: across, legs: (half, r) => [-1, 1].map(sd => { const p = across(sd * half, 0); return {x: p.x, z: p.z, r}; })};
}

/* ---------- each island's own decoration across the front of a gym (in place of the flag bunting) ----------
   at(ox, oz) gives a point in the gym's frame (oz towards the plaza), ry its facing, pal the leader's colours */
function sag(at, n, y0, dip, fn) { const [ax, az] = at(-1.05, 1.08), [bx, bz] = at(1.05, 1.08); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; fn(ax + (bx - ax) * u, y0 - Math.sin(u * Math.PI) * dip, az + (bz - az) * u, i, u); } }
const GARLAND = {
  1(out, at, ry) {   // a leafy vine with little glowing gems, and two glowing lanterns hanging at the sides
    sag(at, 11, 2.75, 0.32, (x, y, z, i) => { const l = mesh(new THREE.IcosahedronGeometry(0.13, 0), mat(ELF.leaf[i % 4], {flatShading: true}), x, y, z); l.scale.set(1.3, 0.6, 1); out.add(l);
      if (i % 3 === 1) out.add(mesh(new THREE.OctahedronGeometry(0.06, 0), mat(ELF.glow, {emissive: '#7dffd2', emissiveIntensity: 1.6}), x, y - 0.14, z, false)); });
    [-1, 1].forEach(sd => { const [x, z] = at(sd * 0.55, 1.0); out.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 4), mat('#8a7a5a'), x, 2.6, z, false));
      out.add(mesh(new THREE.SphereGeometry(0.13, 10, 8), mat('#fff2b8', {emissive: '#ffd36a', emissiveIntensity: 1.5}), x, 2.3, z, false)); });
  },
  2(out, at, ry) {   // a laurel garland with gold ribbon ends
    sag(at, 14, 2.92, 0.3, (x, y, z, i) => { const l = mesh(new THREE.SphereGeometry(0.07, 6, 5), mat(i % 2 ? '#7fa65a' : '#6a9a4e'), x, y, z); l.scale.set(1.6, 0.7, 0.9); out.add(l); });
    [-1, 1].forEach(sd => { const [x, z] = at(sd * 1.05, 1.1), r = mesh(new THREE.BoxGeometry(0.06, 0.55, 0.02), mat(OLY.gold, {metalness: 0.5, roughness: 0.4}), x, 2.62, z); r.rotation.y = ry; out.add(r); });
  },
  3(out, at, ry) {   // white zigzag paper streamers hanging from the straw rope, and one red paper lantern
    [-0.7, -0.23, 0.23, 0.7].forEach(ox => { const [x, z] = at(ox, 1.13);
      for (let k = 0; k < 3; k++) { const p = mesh(new THREE.BoxGeometry(0.12, 0.13, 0.01), mat('#ffffff'), x + (k % 2 ? 0.04 : -0.04) * Math.cos(ry), 2.52 - k * 0.13, z - (k % 2 ? 0.04 : -0.04) * Math.sin(ry)); p.rotation.y = ry; out.add(p); } });
    const [x, z] = at(0, 1.0); out.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.42, 12), mat('#e8473a', {emissive: '#ff5a3a', emissiveIntensity: 0.6}), x, 2.25, z, false));
    out.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 12), mat('#2b2b30'), x, 2.48, z)); out.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 12), mat('#2b2b30'), x, 2.02, z));
  },
  4(out, at, ry) {   // red silk tassels with gold caps along the painted beam
    sag(at, 5, 2.78, 0, (x, y, z) => { out.add(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 8), mat(CN.gold, {metalness: 0.5, roughness: 0.4}), x, y, z));
      out.add(mesh(new THREE.ConeGeometry(0.07, 0.32, 8), mat('#d8302a'), x, y - 0.2, z)); });
  },
};
/* roof colours for each island: picked per gym from a small palette, so a town still looks varied but on theme */
const ROOFS = {1: ['#4f9a6a', '#5fae7c', '#3f8a72', '#7ab88a', '#4a9a8a', '#8fbf6a'], 2: ['#d9b452', '#c9a24a', '#e6c66a', '#cf8a4a'], 3: ['#3d4250', '#4a5060', '#35404e', '#5a4a48', '#2f3a40'], 4: ['#2f7a5a', '#2a6a8a', '#e7b42c', '#357a4a']};

export const THEMES = {
  1: {roof: k => ROOFS[1][k % 6], garland: GARLAND[1], name: 'Elven Forest', grass: '#5cbf72', plaza: '#dfe8cf', pavilions: elfPavilions, trees: elfTrees, landmarks: elfLandmarks},
  2: {roof: k => ROOFS[2][k % 4], garland: GARLAND[2], name: 'Mountain of the Gods', grass: '#b8cf76', plaza: '#f1ede4', pavilions: olyPavilions, trees: olyTrees, landmarks: olyLandmarks},
  3: {roof: k => ROOFS[3][k % 5], garland: GARLAND[3], name: 'Old Japan', grass: '#86c96a', plaza: '#dedad0', pavilions: jpPavilions, trees: jpTrees, landmarks: jpLandmarks},
  4: {roof: k => ROOFS[4][k % 4], garland: GARLAND[4], name: 'Old China', grass: '#9fc464', plaza: '#e3d6c2', pavilions: cnPavilions, trees: cnTrees, landmarks: cnLandmarks},
};
