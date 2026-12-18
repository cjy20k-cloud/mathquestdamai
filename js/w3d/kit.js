/* Gym Quest 3D: shared look (soft lit materials, thin outlines), text sprites and the 3D characters.
   Characters are built from the same cfg as the 2D avatars (js/avatar.js):
   cfg = {sex:'M'|'F', outfit:0|1|2, hair:0-15, acc:-1|0-9, skin:0-4, hairc:0-6} */
import * as THREE from '../../vendor/three/three.module.min.js';

export const INK = 0x2e2530;   // warm dark, not navy: outlines read as soft edges, not cartoon ink
/* the "less cartoony" look: lit materials (not toon bands), colours a little less saturated, thin outlines */
export const LOOK = {sat: 0.8, outline: 0.35, rough: 0.88};
export function natural(c) { const col = new THREE.Color(c), h = {}; col.getHSL(h); col.setHSL(h.h, h.s * LOOK.sat, h.l); return col; }
export function litMat(p = {}) {
  const q = Object.assign({roughness: LOOK.rough, metalness: 0}, p); delete q.gradientMap;
  if (q.color !== undefined && !q.map) q.color = natural(q.color);
  return new THREE.MeshStandardMaterial(q);
}
const SKIN = ['#ffe3cf', '#f6cda4', '#dca775', '#aa7550', '#744a2d'];
const HAIRC = ['#2b2538', '#6a3f24', '#9a622c', '#e0a52e', '#d2482f', '#aeb4c4', '#2f6fed'];
const NAVY = '#222d70', WHITE = '#fdfdff', PE = '#ff7a1a', BLACK = '#2a2733';

const mats = new Map();
export function toon(color, opts) {
  const k = String(color) + (opts ? JSON.stringify(opts) : '');
  if (!mats.has(k)) mats.set(k, litMat(Object.assign({color}, opts || {})));
  return mats.get(k);
}
export const inkMat = new THREE.MeshBasicMaterial({color: INK, side: THREE.BackSide});
/* a toon mesh with an inverted-hull ink outline (the thick navy outline of the 2D art) */
export function part(geo, color, outline = 0.07, shadow = true) {
  const m = new THREE.Mesh(geo, toon(color));
  m.castShadow = shadow;
  if (outline) { const o = new THREE.Mesh(geo, inkMat); o.scale.setScalar(1 + outline * LOOK.outline); m.add(o); }
  return m;
}

/* canvas text -> sprite. lines: [{text, size, color, bold}] */
export function textSprite(lines, opts = {}) {
  if (typeof lines === 'string') lines = [{text: lines}];
  const pad = opts.pad ?? 18, c = document.createElement('canvas'), x = c.getContext('2d');
  const fonts = lines.map(l => `${l.bold === false ? 600 : 800} ${l.size || 44}px 'Baloo 2', Nunito, system-ui, sans-serif`);
  let w = 0, h = 0;
  lines.forEach((l, i) => { x.font = fonts[i]; w = Math.max(w, x.measureText(l.text).width); h += (l.size || 44) * 1.12; });
  c.width = Math.ceil(w + pad * 2); c.height = Math.ceil(h + pad * 1.4);
  if (opts.bg !== false) {
    x.fillStyle = opts.bg || 'rgba(27,31,75,.82)'; x.strokeStyle = opts.border || '#ffc83a'; x.lineWidth = 5;
    const r = Math.min(26, c.height / 2 - 3);
    x.beginPath(); x.roundRect(3, 3, c.width - 6, c.height - 6, r); x.fill(); if (opts.border !== 'none') x.stroke();
  }
  let y = pad * 0.7;
  lines.forEach((l, i) => {
    x.font = fonts[i]; x.textAlign = 'center'; x.textBaseline = 'top';
    if (opts.bg === false) { x.lineWidth = 8; x.strokeStyle = '#1b1f4b'; x.strokeText(l.text, c.width / 2, y); }
    x.fillStyle = l.color || '#fff'; x.fillText(l.text, c.width / 2, y); y += (l.size || 44) * 1.12;
  });
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map: tex, depthWrite: false, transparent: true, toneMapped: false}));
  const scale = (opts.height || 0.5) / c.height;
  s.scale.set(c.width * scale, c.height * scale, 1);
  s.renderOrder = 10;
  return s;
}
export function disposeSprite(s) { if (!s) return; s.material.map.dispose(); s.material.dispose(); }

/* ---------------- characters ---------------- */
const G = {
  leg: new THREE.CapsuleGeometry(0.12, 0.34, 4, 10),
  shoe: new THREE.SphereGeometry(0.14, 12, 8),
  body: new THREE.CapsuleGeometry(0.29, 0.3, 6, 14),
  arm: new THREE.CapsuleGeometry(0.085, 0.3, 4, 8),
  hand: new THREE.SphereGeometry(0.1, 10, 8),
  head: new THREE.SphereGeometry(0.4, 24, 18),
  hairCap: new THREE.SphereGeometry(0.43, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
  eye: new THREE.SphereGeometry(0.075, 12, 10),
  shine: new THREE.SphereGeometry(0.025, 8, 6),
  tail: new THREE.SphereGeometry(0.17, 14, 10),
  spike: new THREE.ConeGeometry(0.1, 0.28, 8),
  glasses: new THREE.TorusGeometry(0.085, 0.018, 6, 16),
  cap: new THREE.CylinderGeometry(0.43, 0.45, 0.16, 20),
  brim: new THREE.BoxGeometry(0.5, 0.04, 0.32),
  shadow: new THREE.CircleGeometry(0.45, 20)
};
const shadowMat = new THREE.MeshBasicMaterial({color: 0x241d3b, transparent: true, opacity: 0.22, depthWrite: false});

export function buildCharacter(cfg) {
  cfg = Object.assign({sex: 'M', outfit: 0, hair: 0, acc: -1, skin: 1, hairc: 0}, cfg || {});
  const skin = SKIN[cfg.skin % 5], hc = HAIRC[cfg.hairc % 7], fem = cfg.sex === 'F';
  const top = cfg.outfit === 0 ? WHITE : PE, legC = cfg.outfit === 1 ? NAVY : skin, shortC = cfg.outfit === 0 ? WHITE : BLACK;
  const root = new THREE.Group(), rig = new THREE.Group(); root.add(rig);
  const sh = new THREE.Mesh(G.shadow, shadowMat); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; root.add(sh);

  const legs = [-0.13, 0.13].map(x => {
    const pivot = new THREE.Group(); pivot.position.set(x, 0.62, 0);
    const leg = part(G.leg, legC, 0.08); leg.position.y = -0.3; pivot.add(leg);
    const shoe = part(G.shoe, cfg.outfit === 2 ? PE : NAVY, 0.08); shoe.scale.set(1, 0.6, 1.3); shoe.position.set(0, -0.56, 0.04); pivot.add(shoe);
    rig.add(pivot); return pivot;
  });
  const shorts = part(new THREE.CylinderGeometry(0.3, 0.33, 0.22, 16), fem && cfg.outfit === 0 ? WHITE : shortC, 0.05);
  shorts.position.y = 0.66; rig.add(shorts);
  const body = part(G.body, top, 0.06); body.position.y = 0.98; rig.add(body);
  const collar = part(new THREE.TorusGeometry(0.17, 0.04, 6, 16), cfg.outfit === 0 ? NAVY : WHITE, 0); collar.rotation.x = Math.PI / 2; collar.position.y = 1.24; rig.add(collar);
  const arms = [-1, 1].map(s => {
    const pivot = new THREE.Group(); pivot.position.set(s * 0.37, 1.18, 0);
    const sleeve = part(new THREE.SphereGeometry(0.13, 10, 8), top, 0.08); pivot.add(sleeve);
    const arm = part(G.arm, skin, 0.08); arm.position.y = -0.22; pivot.add(arm);
    const hand = part(G.hand, skin, 0.08); hand.position.y = -0.45; pivot.add(hand);
    pivot.rotation.z = s * 0.12; rig.add(pivot); return pivot;
  });
  const headG = new THREE.Group(); headG.position.y = 1.62; rig.add(headG);
  headG.add(part(G.head, skin, 0.05));
  [-0.14, 0.14].forEach(x => {
    const e = new THREE.Mesh(G.eye, toon('#2a1f2f')); e.scale.set(0.85, 1.2, 0.6); e.position.set(x, 0.0, 0.36); headG.add(e);
    const s = new THREE.Mesh(G.shine, new THREE.MeshBasicMaterial({color: 0xffffff})); s.position.set(x + 0.025, 0.04, 0.41); headG.add(s);
    const ck = new THREE.Mesh(G.shine, new THREE.MeshBasicMaterial({color: 0xff8f9a, transparent: true, opacity: 0.55})); ck.scale.set(2.4, 1.2, 1); ck.position.set(x * 1.55, -0.12, 0.34); headG.add(ck);
  });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.016, 6, 12, Math.PI), new THREE.MeshBasicMaterial({color: 0x5a2230}));
  smile.rotation.z = Math.PI; smile.position.set(0, -0.13, 0.385); headG.add(smile);

  // hair: a cap plus a few style-specific pieces (hair index picks a variant)
  const hairM = toon(hc), style = cfg.hair % 16;
  const cap = new THREE.Mesh(G.hairCap, hairM); cap.castShadow = true;
  cap.rotation.x = -0.32; cap.position.set(0, 0.03, -0.03); headG.add(cap);
  const ink = new THREE.Mesh(G.hairCap, inkMat); ink.scale.setScalar(1 + 0.05 * LOOK.outline); cap.add(ink);
  const add = (geo, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = part(geo, hc, 0.08); m.position.set(x, y, z); m.scale.set(sx, sy, sz); headG.add(m); return m; };
  if (fem) {
    if ([0, 7].includes(style)) add(G.tail, style === 7 ? 0.3 : 0, 0.12, -0.42, 0.9, 1.6, 0.9);
    else if ([1, 11, 10].includes(style)) { add(G.tail, -0.4, style === 10 ? 0.35 : -0.05, -0.1, 0.9, 1.5, 0.9); add(G.tail, 0.4, style === 10 ? 0.35 : -0.05, -0.1, 0.9, 1.5, 0.9); }
    else if ([5, 9].includes(style)) add(G.tail, 0, 0.42, -0.2, 1, 1, 1);
    else if ([3, 4, 8, 13].includes(style)) add(new THREE.CapsuleGeometry(0.36, 0.4, 4, 14), hc, -0.25, -0.12, 1.05, 1, 0.55);
    else if (style === 15) add(G.head, 0, 0.1, -0.05, 1.25, 1.15, 1.2);
  } else {
    if ([3, 10].includes(style)) for (let i = -2; i <= 2; i++) { const s = add(G.spike, i * 0.12, 0.42, -0.02 - Math.abs(i) * 0.03); s.rotation.z = -i * 0.25; }
    else if ([5, 14].includes(style)) add(G.tail, 0, 0.36, 0.22, 1.4, 0.8, 1);
    else if ([4, 8].includes(style)) add(G.head, 0, 0.18, -0.04, style === 8 ? 1.3 : 1.12, 0.95, 1.15);
    else if (style === 11) add(G.tail, 0, 0.5, -0.1, 0.8, 0.8, 0.8);
    else if ([12, 13].includes(style)) add(new THREE.CapsuleGeometry(0.36, 0.3, 4, 14), hc, -0.2, -0.12, 1.05, 1, 0.55);
  }
  // accessories: glasses / caps / headphones / bows (rough 3D versions of the 2D ones)
  const a = cfg.acc;
  const glasses = (fem && (a === 3 || a === 4)) || (!fem && a >= 0 && a <= 2);
  if (glasses) [-0.14, 0.14].forEach(x => { const g = new THREE.Mesh(G.glasses, toon(!fem && a === 2 ? '#111' : '#1b1f4b')); g.position.set(x, 0, 0.4); headG.add(g); });
  if (!fem && (a === 4 || a === 5)) { const c = part(G.cap, a === 4 ? '#e0383e' : '#5b7cff', 0.05); c.position.y = 0.3; headG.add(c); if (a === 4) { const b = part(G.brim, '#e0383e', 0.05); b.position.set(0, 0.24, 0.42); headG.add(b); } }
  if (a === 6) [-1, 1].forEach(s => { const p = part(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 14), '#2a2733', 0.06); p.rotation.z = Math.PI / 2; p.position.set(s * 0.42, 0, 0); headG.add(p); });
  if (fem && a === 0) { const b = part(new THREE.SphereGeometry(0.12, 10, 8), '#e0383e', 0.08); b.scale.set(1.6, 0.8, 0.7); b.position.set(0.22, 0.33, 0.1); headG.add(b); }
  if (fem && a === 5) { const f = part(new THREE.SphereGeometry(0.09, 10, 8), '#ff6fb1', 0.08); f.position.set(-0.3, 0.25, 0.2); headG.add(f); }

  let phase = 0, bob = 0, blend = 0;
  root.userData = {
    head: headG, anchors: {head: headG, hand: arms[1], back: rig},   // where wear.js hangs worn things
    /* speed in units/s, air = true while jumping */
    /* a goofy skip: two hops per cycle, high knees, the opposite arm flung up, a lean back and a side sway.
       onHop(side) fires on every hop (main.js uses it for the hummed notes). */
    animate(dt, speed, air) {
      const moving = speed > 0.4 && !air;
      blend += ((moving ? 1 : 0) - blend) * Math.min(1, dt * 7);
      const prev = phase;
      phase += dt * Math.PI * 2 * (moving ? 0.9 + speed * 0.07 : 0.6);
      if (moving && Math.floor(prev / Math.PI) !== Math.floor(phase / Math.PI) && root.userData.onHop) root.userData.onHop(Math.floor(phase / Math.PI) % 2);
      const w = blend, sn = Math.sin(phase), liftL = Math.max(0, sn), liftR = Math.max(0, -sn), hopY = Math.abs(sn);
      if (air) {
        legs[0].rotation.x = -0.5; legs[1].rotation.x = 0.3;
        arms[0].rotation.x = -0.4; arms[1].rotation.x = -0.4; arms[0].rotation.z = -1.0; arms[1].rotation.z = 1.0;
        rig.position.y = 0; rig.rotation.set(-0.1, 0, 0); headG.rotation.z = 0; return;
      }
      // legs hang down, so a negative x turn swings them forward
      legs[0].rotation.x = w * (-1.15 * liftL + 0.35 * liftR);
      legs[1].rotation.x = w * (-1.15 * liftR + 0.35 * liftL);
      arms[0].rotation.x = w * (-2.1 * liftR + 0.4 * liftL);   // left arm up with the right knee
      arms[1].rotation.x = w * (-2.1 * liftL + 0.4 * liftR);
      arms[0].rotation.z = -0.12 - w * 0.35; arms[1].rotation.z = 0.12 + w * 0.35;
      bob += dt * 2.2;
      rig.position.y = w * hopY * 0.32 + (1 - w) * Math.sin(bob) * 0.015;
      rig.rotation.x = -w * 0.12;                 // lean back a little, chest out
      rig.rotation.z = w * sn * 0.12;             // sway side to side
      headG.rotation.z = w * Math.sin(phase * 2) * 0.16;   // head bobble
    },
    wave(t) { arms[1].rotation.z = 2.6 + Math.sin(t * 12) * 0.35; arms[1].rotation.x = 0; },
    /* a win / lose pose (poses.js channels), applied after animate(); no elbows or knees here, so bends fold into the swing */
    pose(c) {
      [[arms[0], c.armL, -1], [arms[1], c.armR, 1]].forEach(([a, p, s]) => { a.rotation.z = s * (0.12 + p.out); a.rotation.x = -(p.fwd + p.bend * 0.35); });
      [[legs[0], c.legL, -1], [legs[1], c.legR, 1]].forEach(([l, p, s]) => { l.rotation.x = -p.fwd; l.rotation.z = s * p.out; });
      rig.position.y = c.y; rig.rotation.set(c.lean - (c.flip || 0), c.spin, -c.roll - c.tilt * 0.4);
      headG.rotation.set(c.nod, c.turnHead, -c.tilt);
    }
  };
  return root;
}
