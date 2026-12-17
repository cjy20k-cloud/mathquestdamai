/* Gym Quest 3D: animals that live on the islands, plus birds in the sky. No new models: the dogs, cats, bunnies,
   chicks and foxes are the Tripo pet models from the home island, moved by code (gallop, hop, peck, breathe); the
   cows and birds are built from simple shapes here so their legs, heads and wings can move.
   - dogs come in pairs and chase each other, swapping who leads, with a play bow when they meet
   - cats laze in one spot for a long time (slow breathing), then stroll a few steps
   - cows wander slowly and stop to graze (head down, chewing, tail swishing)
   - bunnies hop in short bursts; chicks potter and peck; bunnies and chicks scatter when you run up to them
   - birds fly in flocks on long lazy loops over the world, flapping and gliding */
import * as THREE from '../../vendor/three/three.module.min.js';
import {litMat} from './kit.js';
import {A, propMesh, fitHeight, loadHomeAssets} from './assets.js';

const YAW = {'pet-cat': 0, 'pet-dog': 0, 'pet-bunny': -Math.PI / 2, 'pet-chick': -Math.PI / 2, 'pet-fox': -Math.PI / 2};   // turn each model to face +z
const H = {'pet-dog': 0.85, 'pet-cat': 0.62, 'pet-bunny': 0.55, 'pet-chick': 0.42, 'pet-fox': 0.75};
const angTo = (from, to) => { let d = to - from; return Math.atan2(Math.sin(d), Math.cos(d)); };
const mats = {}; const M = (c, o) => mats[c + (o ? 'f' : '')] || (mats[c + (o ? 'f' : '')] = litMat({color: c, flatShading: !!o}));

function petBody(name) {
  const m = propMesh(name); if (!m) return null;
  m.scale.setScalar(fitHeight(name, H[name])); m.rotation.y = YAW[name] || 0;
  const g = new THREE.Group(), body = new THREE.Group(); body.add(m); g.add(body); return {g, body};
}

/* a cow made of simple shapes; returns parts that move */
function cowBody(R) {
  const brown = R() < 0.35, base = brown ? '#8a5a3a' : '#f1ede4', spot = brown ? '#f1ede4' : '#2b2a2a';
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const add = (geo, col, x, y, z, parent = body) => { const m = new THREE.Mesh(geo, M(col)); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
  const torso = add(new THREE.CapsuleGeometry(0.42, 1.0, 4, 10), base, 0, 1.0, 0); torso.rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i++) { const s = add(new THREE.SphereGeometry(0.22 + R() * 0.12, 8, 6), spot, (R() < 0.5 ? -1 : 1) * 0.33, 1.0 + (R() - 0.5) * 0.4, (R() - 0.5) * 1.1); s.scale.set(0.35, 1, 1.2); }
  add(new THREE.SphereGeometry(0.16, 8, 6), '#f2a5b0', 0, 0.62, -0.35);   // udder
  const neck = new THREE.Group(); neck.position.set(0, 1.2, 0.78); body.add(neck);
  const head = add(new THREE.BoxGeometry(0.42, 0.42, 0.55), base, 0, 0, 0.3, neck);
  add(new THREE.BoxGeometry(0.36, 0.24, 0.16), '#e9a9a0', 0, -0.1, 0.62, neck);   // muzzle
  [-1, 1].forEach(s => { add(new THREE.ConeGeometry(0.05, 0.2, 5), '#e8dcc0', s * 0.17, 0.27, 0.2, neck).rotation.z = -s * 0.5; add(new THREE.BoxGeometry(0.18, 0.08, 0.1), base, s * 0.28, 0.1, 0.15, neck); add(new THREE.SphereGeometry(0.035, 6, 4), '#1b1b1b', s * 0.15, 0.08, 0.57, neck); });
  head.scale.set(1, 1, 1);
  const legs = [[-0.24, 0.5], [0.24, 0.5], [-0.24, -0.5], [0.24, -0.5]].map(([x, z]) => {
    const p = new THREE.Group(); p.position.set(x, 0.78, z); body.add(p);
    add(new THREE.CylinderGeometry(0.09, 0.08, 0.72, 6), base, 0, -0.36, 0, p); add(new THREE.CylinderGeometry(0.09, 0.09, 0.1, 6), '#3a3030', 0, -0.73, 0, p);
    return p;
  });
  const tail = new THREE.Group(); tail.position.set(0, 1.25, -0.88); body.add(tail);
  add(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 4), base, 0, -0.3, 0, tail); add(new THREE.SphereGeometry(0.06, 6, 4), spot, 0, -0.6, 0, tail);
  tail.rotation.x = 0.25;
  g.scale.setScalar(0.95);
  return {g, body, neck, legs, tail};
}

/* a bird: body, head, beak, two wings that flap and a tail */
function birdBody(col, wing) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), M(col, 1)); b.scale.set(0.9, 0.8, 2.2); g.add(b);
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), M(col, 1)); h.position.set(0, 0.06, 0.34); g.add(h);
  const k = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 4), M('#f0a020', 1)); k.rotation.x = Math.PI / 2; k.position.set(0, 0.04, 0.48); g.add(k);
  const t = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.02, 0.18), M(wing, 1)); t.position.set(0, 0.02, -0.38); g.add(t);
  const wings = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * 0.1, 0.05, 0.02); const w = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.025, 0.26), M(wing, 1)); w.position.x = s * 0.31; p.add(w);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.18), M(s ? '#3a3a3a' : wing, 1)); tip.position.x = s * 0.68; tip.position.z = -0.03; p.add(tip); g.add(p); return p; });
  return {g, wings};
}

export function makeWildlife(scene, discs, free, R) {
  const root = new THREE.Group(); scene.add(root);
  const animals = [], flocks = [];
  const inDisc = (d, x, z, m = 4) => (x - d.x) ** 2 + (z - d.z) ** 2 < (d.r - m) ** 2;
  /* a free spot on disc d, near (x, z) when given */
  function spotNear(d, x, z, range) {
    for (let k = 0; k < 12; k++) {
      let px, pz;
      if (x === undefined) { const a = R() * 6.283, rr = Math.sqrt(R()) * (d.r - 5); px = d.x + Math.cos(a) * rr; pz = d.z + Math.sin(a) * rr; }
      else { const a = R() * 6.283, rr = 1 + R() * range; px = x + Math.cos(a) * rr; pz = z + Math.sin(a) * rr; }
      if (inDisc(d, px, pz) && free(px, pz, 0.6)) return {x: px, z: pz};
    }
    return null;
  }
  function spawn(kind, d, parts, opts = {}) {
    const p = opts.at || spotNear(d); if (!p) return null;
    const a = {kind, d, ...parts, x: p.x, z: p.z, ry: R() * 6.283, tx: p.x, tz: p.z, wait: R() * 3, t: R() * 10, moving: false, speed: 0, ...opts};
    a.g.position.set(a.x, 0, a.z); root.add(a.g); animals.push(a); return a;
  }
  function retarget(a, range, speed) { const p = spotNear(a.d, a.x, a.z, range); if (p) { a.tx = p.x; a.tz = p.z; a.speed = speed; a.moving = true; } else a.wait = 1; }

  function populate() {
    discs.forEach((d, i) => {
      const hub = i === 0;
      const pet = name => petBody(name);
      // dogs: a pair that chase each other
      for (let k = 0; k < (hub ? 1 : 1); k++) {
        const a = pet('pet-dog'), b = pet('pet-dog'); if (!a || !b) break;
        const A1 = spawn('dog', d, a); if (!A1) break;
        const B1 = spawn('dog', d, b, {at: {x: A1.x + 1.5, z: A1.z}}); if (!B1) break;
        A1.mate = B1; B1.mate = A1; A1.lead = true; B1.lead = false; A1.swapT = 6 + R() * 5;
      }
      for (let k = 0; k < 2; k++) { const c = pet('pet-cat'); if (c) spawn('cat', d, c, {laze: true, wait: 5 + R() * 20}); }
      for (let k = 0; k < (hub ? 2 : 3); k++) { const c = pet('pet-bunny'); if (c) spawn('bunny', d, c); }
      const ch0 = spotNear(d);
      if (ch0) for (let k = 0; k < (hub ? 3 : 4); k++) { const c = pet('pet-chick'); if (c) spawn('chick', d, c, {at: {x: ch0.x + (R() - 0.5) * 3, z: ch0.z + (R() - 0.5) * 3}}); }
      if (!hub) {
        const herd = spotNear(d);
        if (herd) for (let k = 0; k < 3; k++) spawn('cow', d, cowBody(R), {at: free(herd.x + k * 2.6, herd.z + (R() - 0.5) * 3, 0.6) ? {x: herd.x + k * 2.6, z: herd.z + (R() - 0.5) * 3} : undefined, wait: R() * 8, graze: true});
        if (R() < 0.6) { const f = pet('pet-fox'); if (f) spawn('fox', d, f); }
      }
    });
  }

  // birds: flocks on slow loops over the world
  const KINDS = [['#f4f4f2', '#d9dadc'], ['#8a6a4a', '#6e5238'], ['#2f3440', '#262a33'], ['#e8e0d0', '#b8b0a0']];
  for (let f = 0; f < 7; f++) {
    const [col, wing] = KINDS[f % KINDS.length], n = 5 + Math.floor(R() * 5);
    const fl = {cx: (R() - 0.5) * 260, cz: (R() - 0.5) * 260, rx: 50 + R() * 90, rz: 50 + R() * 90, w: (0.03 + R() * 0.03) * (R() < 0.5 ? -1 : 1), ph: R() * 6.283, y: 16 + R() * 22, birds: []};
    for (let k = 0; k < n; k++) {
      const b = birdBody(col, wing); b.g.scale.setScalar(1.1 + R() * 0.5);
      b.off = new THREE.Vector3((R() - 0.5) * 9, (R() - 0.5) * 3, (R() - 0.5) * 9); b.ph = R() * 6.283; b.fr = 9 + R() * 4; b.prev = new THREE.Vector3(); b.roll = 0;
      root.add(b.g); fl.birds.push(b);
    }
    flocks.push(fl);
  }

  loadHomeAssets().then(populate);

  const tmp = new THREE.Vector3();
  let clock = 0;
  function moveTo(a, dt) {
    const dx = a.tx - a.x, dz = a.tz - a.z, dist = Math.hypot(dx, dz);
    if (dist < 0.3) { a.moving = false; return true; }
    const want = Math.atan2(dx, dz); a.ry += angTo(a.ry, want) * Math.min(1, dt * 6);
    const step = Math.min(dist, a.speed * dt), nx = a.x + Math.sin(a.ry) * step, nz = a.z + Math.cos(a.ry) * step;
    if (!inDisc(a.d, nx, nz, 3) || !free(nx, nz, -0.2)) { a.moving = false; a.wait = 0.3; return true; }   // something in the way: stop and choose again
    a.x = nx; a.z = nz; return false;
  }
  function update(dt, player) {
    clock += dt;
    // birds
    for (const fl of flocks) {
      const T = clock * fl.w + fl.ph, cx = fl.cx + Math.cos(T) * fl.rx, cz = fl.cz + Math.sin(T * 1.3) * fl.rz, cy = fl.y + Math.sin(T * 2.1) * 4;
      for (const b of fl.birds) {
        b.off.applyAxisAngle(THREE.Object3D.DEFAULT_UP, dt * 0.05);
        tmp.set(cx + b.off.x + Math.sin(clock * 0.7 + b.ph) * 1.5, cy + b.off.y + Math.sin(clock * 1.1 + b.ph) * 0.8, cz + b.off.z + Math.cos(clock * 0.6 + b.ph) * 1.5);
        const vx = tmp.x - b.g.position.x, vz = tmp.z - b.g.position.z;
        if (vx * vx + vz * vz > 1e-6) { const yaw = Math.atan2(vx, vz), turn = angTo(b.g.rotation.y, yaw); b.g.rotation.y += turn * Math.min(1, dt * 4); b.roll += (-turn * 2.5 - b.roll) * Math.min(1, dt * 3); b.g.rotation.z = b.roll; }
        b.g.position.copy(tmp);
        const glide = Math.sin(clock * 0.8 + b.ph) > 0.35, amp = glide ? 0.08 : 0.75, fl2 = Math.sin(clock * b.fr + b.ph) * amp;
        b.wings[0].rotation.z = -fl2 - (glide ? 0.05 : 0); b.wings[1].rotation.z = fl2 + (glide ? 0.05 : 0);
      }
    }
    // ground animals
    for (const a of animals) {
      const near = (a.x - player.x) ** 2 + (a.z - player.z) ** 2 < 130 * 130;
      a.g.visible = near; if (!near) continue;
      a.t += dt;
      const pd = Math.hypot(a.x - player.x, a.z - player.z);
      if ((a.kind === 'bunny' || a.kind === 'chick') && pd < 3.2 && !a.flee) {   // scatter away from a player who comes close
        const ax = a.x + (a.x - player.x) / Math.max(pd, 0.1) * 5, az = a.z + (a.z - player.z) / Math.max(pd, 0.1) * 5;
        if (inDisc(a.d, ax, az) && free(ax, az, 0.3)) { a.tx = ax; a.tz = az; a.speed = a.kind === 'bunny' ? 5 : 3.2; a.moving = true; a.flee = 1.2; }
      }
      if (a.flee) { a.flee -= dt; if (a.flee <= 0) a.flee = 0; }
      if (a.kind === 'dog') {
        if (a.lead) {
          a.swapT -= dt; if (a.swapT <= 0 && a.mate) { a.lead = false; a.mate.lead = true; a.mate.swapT = 6 + R() * 6; a.mate.wait = 0; }
          if (!a.moving) { a.wait -= dt; if (a.wait <= 0) { retarget(a, 12, 5 + R() * 1.5); a.wait = 0.4 + R() * 1.8; } }
        } else if (a.mate) {   // chase: run to just behind the leader
          const m = a.mate, gap = Math.hypot(m.x - a.x, m.z - a.z);
          if (gap > 2.2) { a.tx = m.x - Math.sin(m.ry) * 1.3; a.tz = m.z - Math.cos(m.ry) * 1.3; a.speed = Math.min(7.5, 3 + gap); a.moving = true; }
          else if (!m.moving) { a.moving = false; a.bow = 1; a.ry += angTo(a.ry, Math.atan2(m.x - a.x, m.z - a.z)) * Math.min(1, dt * 5); }
        }
        if (a.moving) moveTo(a, dt);
        const run = a.moving ? 1 : 0;
        a.body.position.y = run * Math.abs(Math.sin(a.t * 13)) * 0.16;
        a.body.rotation.x = run * Math.sin(a.t * 13) * 0.08 + (a.bow ? Math.max(0, a.bow) * 0.3 : 0);
        if (a.bow) a.bow -= dt * 0.8, a.bow < 0 && (a.bow = 0);
      } else if (a.kind === 'cat') {
        if (!a.moving) { a.wait -= dt; if (a.wait <= 0) { if (R() < 0.35) { retarget(a, 6, 1.1); a.wait = 20 + R() * 40; } else { a.wait = 10 + R() * 20; a.turnTo = a.ry + (R() - 0.5) * 2; } } }
        else moveTo(a, dt);
        if (!a.moving && a.turnTo !== undefined) a.ry += angTo(a.ry, a.turnTo) * Math.min(1, dt * 0.6);
        const br = a.moving ? 0 : Math.sin(a.t * 1.5) * 0.025;   // slow breathing while lazing
        a.body.scale.set(1 + br * 0.6, 1 + br, 1 + br * 0.6); a.body.position.y = a.moving ? Math.abs(Math.sin(a.t * 6)) * 0.03 : 0;
      } else if (a.kind === 'cow') {
        if (!a.moving) { a.wait -= dt; if (a.wait <= 0) { if (a.graze) { a.graze = false; retarget(a, 7, 0.8); } else { a.graze = true; a.wait = 8 + R() * 16; } } }
        else if (moveTo(a, dt)) { a.graze = true; a.wait = 8 + R() * 16; }
        const sw = a.moving ? Math.sin(a.t * 4) * 0.35 : 0;
        a.legs[0].rotation.x = sw; a.legs[3].rotation.x = sw; a.legs[1].rotation.x = -sw; a.legs[2].rotation.x = -sw;
        const down = a.graze && !a.moving ? 1 : 0; a.headDown = (a.headDown || 0) + (down - (a.headDown || 0)) * Math.min(1, dt * 1.5);
        a.neck.rotation.x = a.headDown * 0.85 + (down ? Math.sin(a.t * 5) * 0.04 : 0);
        a.tail.rotation.z = Math.sin(a.t * 1.7) * 0.35;
        a.body.position.y = a.moving ? Math.abs(Math.sin(a.t * 4)) * 0.03 : 0;
      } else if (a.kind === 'bunny') {
        if (!a.moving) { a.wait -= dt; if (a.wait <= 0) { retarget(a, 5, 2.8); a.wait = 1 + R() * 4; } }
        else moveTo(a, dt);
        a.body.position.y = a.moving ? Math.abs(Math.sin(a.t * 10)) * 0.32 : 0; a.body.rotation.x = a.moving ? -Math.sin(a.t * 10) * 0.15 : 0;
      } else if (a.kind === 'chick') {
        if (!a.moving) { a.wait -= dt; if (a.wait <= 0) { retarget(a, 3, 1.1); a.wait = 1 + R() * 3; } }
        else moveTo(a, dt);
        const peck = !a.moving && Math.sin(a.t * 3 + a.x) > 0.6;
        a.body.rotation.x = peck ? 0.6 : (a.moving ? Math.sin(a.t * 14) * 0.08 : 0);
        a.body.rotation.z = a.moving ? Math.sin(a.t * 14) * 0.1 : 0;   // waddle
      } else if (a.kind === 'fox') {
        if (!a.moving) { a.wait -= dt; if (a.wait <= 0) { retarget(a, 10, 3.2); a.wait = 3 + R() * 8; } }
        else moveTo(a, dt);
        a.body.position.y = a.moving ? Math.abs(Math.sin(a.t * 10)) * 0.08 : 0;
      }
      a.g.position.set(a.x, 0, a.z); a.g.rotation.y = a.ry;
    }
  }
  return {update, animals, flocks};
}
