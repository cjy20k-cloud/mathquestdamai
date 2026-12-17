/* Gym Quest 3D: small ground details so the islands are not bare lawns - grass tufts, wild flowers, mushrooms,
   rocks, bushes and dirt paths. Everything is instanced (a handful of draw calls for thousands of pieces) and placed
   only where free(x, z, pad) says the ground is empty, so plazas, stations, bridges and pads stay clear. */
import * as THREE from '../../vendor/three/three.module.min.js';
import {mergeGeometries} from '../../vendor/three/addons/utils/BufferGeometryUtils.js';
import {litMat, natural} from './kit.js';
import {standingStone, ruinArch, crystals, bakeStatic} from './islands.js';

function inst(geo, mat, items, {shadow = false, receive = true} = {}) {
  const m = new THREE.InstancedMesh(geo, mat, Math.max(1, items.length)), d = new THREE.Object3D(), c = new THREE.Color();
  items.forEach((it, i) => {
    d.position.set(it.x, it.y || 0, it.z); d.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
    d.scale.set(it.sx || it.s || 1, it.sy || it.s || 1, it.sz || it.s || 1); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (it.c) m.setColorAt(i, c.copy(natural(it.c)));
  });
  m.count = items.length; m.castShadow = shadow; m.receiveShadow = receive;
  m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  m.frustumCulled = false; return m;
}
const pick = (R, a) => a[Math.floor(R() * a.length)];

/* a tuft: five thin blades leaning out from the middle */
function tuftGeo() {
  const parts = [];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.ConeGeometry(0.05, 0.5 + (i % 3) * 0.12, 3); g.translate(0, 0.25, 0);
    const a = i / 5 * Math.PI * 2; g.rotateZ(Math.cos(a) * 0.35); g.rotateX(Math.sin(a) * 0.35); g.translate(Math.cos(a) * 0.06, 0, Math.sin(a) * 0.06);
    parts.push(g);
  }
  return mergeGeometries(parts);
}
function dirtTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#d8d8d8'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 500; i++) { const v = 150 + Math.floor(Math.random() * 105); x.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.35)'; x.beginPath(); x.arc(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 4, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/* discs: [{x, z, r}] islands to dress; free(x, z, pad): true when the spot is empty; paths: [{x1, z1, x2, z2, w}]
   returns {group, colliders: [{x, z, r}]} for the bigger pieces */
export function scatterDecor(discs, free, R, paths = []) {
  const group = new THREE.Group(), colliders = [];
  const tufts = [], flowers = [], heads = [], stems = [], caps = [], rocks = [], bushes = [];
  const GRASS = ['#5f9a3c', '#6aa845', '#4f8a35', '#7cb352', '#86b85a'], FLOWER = ['#ffffff', '#ffe36b', '#ff9cc2', '#c69cff', '#ff8a5c', '#8fc8ff'];
  const onPath = (x, z, pad) => paths.some(p => { const dx = p.x2 - p.x1, dz = p.z2 - p.z1, L2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - p.x1) * dx + (z - p.z1) * dz) / L2)); return Math.hypot(x - p.x1 - dx * t, z - p.z1 - dz * t) < p.w / 2 + pad; });
  const spot = (d, pad, edge = 2.5) => {
    for (let k = 0; k < 8; k++) {
      const a = R() * Math.PI * 2, rr = Math.sqrt(R()) * (d.r - edge), x = d.x + Math.cos(a) * rr, z = d.z + Math.sin(a) * rr;
      if (free(x, z, pad) && !onPath(x, z, pad)) return {x, z};
    }
    return null;
  };
  for (const d of discs) {
    const area = Math.PI * d.r * d.r;
    // grass tufts, often in little clumps
    for (let i = 0; i < area / 7; i++) { const p = spot(d, 0.2); if (!p) continue; const n = 1 + Math.floor(R() * 3), c = pick(R, GRASS);
      for (let j = 0; j < n; j++) tufts.push({x: p.x + (R() - 0.5) * 0.9, z: p.z + (R() - 0.5) * 0.9, ry: R() * 6.28, s: 0.7 + R() * 0.8, c}); }
    // wild flowers in patches of one colour
    for (let i = 0; i < area / 60; i++) { const p = spot(d, 0.4); if (!p) continue; const c = pick(R, FLOWER), n = 3 + Math.floor(R() * 6);
      for (let j = 0; j < n; j++) { const x = p.x + (R() - 0.5) * 2.2, z = p.z + (R() - 0.5) * 2.2, h = 0.28 + R() * 0.2;
        stems.push({x, z, sy: h / 0.4, s: 1}); heads.push({x, y: h, z, ry: R() * 6, s: 0.8 + R() * 0.5, c}); } }
    // mushrooms near the rim
    for (let i = 0; i < area / 420; i++) { const p = spot(d, 0.5); if (!p) continue; const n = 2 + Math.floor(R() * 3);
      for (let j = 0; j < n; j++) caps.push({x: p.x + (R() - 0.5) * 0.8, z: p.z + (R() - 0.5) * 0.8, s: 0.6 + R() * 0.6, c: R() < 0.7 ? '#d8452f' : '#c9a36a'}); }
    // rocks, some mossy
    for (let i = 0; i < area / 160; i++) { const p = spot(d, 1.2); if (!p) continue; const s = 0.25 + R() * R() * 1.1;
      rocks.push({x: p.x, y: s * 0.25, z: p.z, ry: R() * 6, rx: (R() - 0.5) * 0.4, sx: s * (1 + R() * 0.5), sy: s * (0.55 + R() * 0.3), sz: s, c: pick(R, ['#8d877c', '#9a9488', '#7d7a70', '#8a8d6a'])});
      if (s > 0.55) colliders.push({x: p.x, z: p.z, r: s * 0.9}); }
    // bushes: two or three overlapping balls
    for (let i = 0; i < area / 220; i++) { const p = spot(d, 1.6, 3.5); if (!p) continue; const s = 0.6 + R() * 0.6, c = pick(R, ['#3f7a34', '#4a8a3a', '#355f2c', '#5a8f3f']);
      const n = 2 + Math.floor(R() * 2); for (let j = 0; j < n; j++) bushes.push({x: p.x + (R() - 0.5) * s * 1.2, y: s * (0.55 + R() * 0.2), z: p.z + (R() - 0.5) * s * 1.2, ry: R() * 6, s: s * (0.8 + R() * 0.4), c});
      colliders.push({x: p.x, z: p.z, r: s * 1.1}); }
  }
  // landmarks from the concept art: ruined arches, standing-stone circles and glowing crystals (baked into a few meshes)
  const lm = new THREE.Group(); group.add(lm);
  for (const d of discs) {
    const area = Math.PI * d.r * d.r;
    for (let i = 0; i < area / 5200; i++) { const p = spot(d, 3.5, 6); if (!p) continue; const a = ruinArch(R); a.position.set(p.x, 0, p.z); a.rotation.y = R() * 6.28; lm.add(a); colliders.push({x: p.x - 1.3 * Math.cos(a.rotation.y), z: p.z + 1.3 * Math.sin(a.rotation.y), r: 0.6}, {x: p.x + 1.3 * Math.cos(a.rotation.y), z: p.z - 1.3 * Math.sin(a.rotation.y), r: 0.6}); }
    for (let i = 0; i < area / 7000; i++) { const p = spot(d, 4.5, 7); if (!p) continue; const n = 5 + Math.floor(R() * 3), rr = 2.6 + R() * 1.2;
      for (let j = 0; j < n; j++) { const a = j / n * 6.28, x = p.x + Math.cos(a) * rr, z = p.z + Math.sin(a) * rr, st = standingStone(R, 1.8 + R() * 1.4); st.position.set(x, 0, z); lm.add(st); colliders.push({x, z, r: 0.5}); } }
    for (let i = 0; i < area / 2600; i++) { const p = spot(d, 1.5, 4); if (!p) continue; const c = crystals(R, 0.9 + R() * 0.8); c.position.set(p.x, 0, p.z); lm.add(c); colliders.push({x: p.x, z: p.z, r: 0.7}); }
  }
  bakeStatic(lm);
  const white = '#ffffff';
  group.add(inst(tuftGeo(), litMat({color: white, roughness: 1}), tufts));
  group.add(inst(new THREE.CylinderGeometry(0.015, 0.02, 0.4, 4).translate(0, 0.2, 0), litMat({color: '#5f9a3c'}), stems));
  group.add(inst(new THREE.IcosahedronGeometry(0.075, 0), litMat({color: white, roughness: 0.7}), heads));
  const shroom = mergeGeometries([new THREE.CylinderGeometry(0.035, 0.045, 0.16, 6).translate(0, 0.08, 0), new THREE.SphereGeometry(0.1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.15, 0)]);
  group.add(inst(shroom, litMat({color: white}), caps));
  group.add(inst(new THREE.DodecahedronGeometry(1, 0), litMat({color: white, flatShading: true, roughness: 0.95}), rocks, {shadow: true}));
  group.add(inst(new THREE.IcosahedronGeometry(1, 1), litMat({color: white, flatShading: true, roughness: 0.9}), bushes, {shadow: true}));
  // dirt paths: flat ribbons just above the grass
  const tex = dirtTex();
  for (const p of paths) {
    const len = Math.hypot(p.x2 - p.x1, p.z2 - p.z1), t = tex.clone(); t.repeat.set(p.w / 3, len / 3); t.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(p.w, len), litMat({color: '#b99a70', map: t, polygonOffset: true, polygonOffsetFactor: -2}));
    m.rotation.x = -Math.PI / 2; m.rotation.z = Math.atan2(p.x2 - p.x1, p.z2 - p.z1) + Math.PI; m.position.set((p.x1 + p.x2) / 2, 0.03, (p.z1 + p.z2) / 2);
    m.receiveShadow = true; group.add(m);
  }
  return {group, colliders};
}
