/* Gym Quest 3D: maths manipulatives that stand in the world.
   Each station: {id, name, icon, topic, stage (THREE.Group on the pedestal), cam:{dist, h}, panel(), bind(root, api), update(dt, t)}.
   api = {reward(text) -> gives a star, toast(text), redraw()}. Each station sets itself new challenges. */
import * as THREE from '../../vendor/three/three.module.min.js';
import {toon, part, textSprite, disposeSprite} from './kit.js';

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
function clear(g) { while (g.children.length) { const c = g.children.pop(); if (c.isSprite) disposeSprite(c); else c.traverse(o => { if (o.userData.own) { o.geometry.dispose(); if (o.material && o.material.map) { o.material.map.dispose(); o.material.dispose(); } } }); } }
function stepper(key, label, v, lo, hi) {
  return '<div class="stp"><span>' + label + '</span><button data-s="' + key + '" data-d="-1"' + (v <= lo ? ' disabled' : '') + '>−</button><b>' + v + '</b><button data-s="' + key + '" data-d="1"' + (v >= hi ? ' disabled' : '') + '>+</button></div>';
}
function bindSteppers(root, st, lim, after) {
  root.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const k = b.dataset.s; st[k] = Math.max(lim[k][0], Math.min(lim[k][1], st[k] + +b.dataset.d)); after(); });
}
let gridCanvas = null;
function gridTex(n) {
  if (!gridCanvas) {
    gridCanvas = document.createElement('canvas'); gridCanvas.width = gridCanvas.height = 64;
    const x = gridCanvas.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 64); x.strokeStyle = 'rgba(27,31,75,.55)'; x.lineWidth = 4; x.strokeRect(0, 0, 64, 64);
  }
  const t = new THREE.CanvasTexture(gridCanvas); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(n, n); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* ---------------- 1. Volume builder: cuboids from unit cubes ---------------- */
function volumeBuilder() {
  const st = {l: 3, w: 2, h: 2}, lim = {l: [1, 6], w: [1, 6], h: [1, 6]}, u = 0.46;
  const stage = new THREE.Group(), labels = new THREE.Group(); stage.add(labels);
  const mat = new THREE.MeshToonMaterial({color: 0xffffff, gradientMap: toon('#fff').gradientMap});
  const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(u * 0.92, u * 0.92, u * 0.92), mat, 216); inst.castShadow = true; stage.add(inst);
  const COLS = ['#5b7cff', '#ff9d1f', '#1fa84f', '#e5384a', '#a259ff', '#ffc83a'].map(c => new THREE.Color(c));
  let edges = null, task = null;
  const V = () => st.l * st.w * st.h, SA = () => 2 * (st.l * st.w + st.l * st.h + st.w * st.h);
  function rebuild() {
    const m = new THREE.Matrix4(); let k = 0;
    for (let y = 0; y < st.h; y++) for (let x = 0; x < st.l; x++) for (let z = 0; z < st.w; z++) {
      m.makeTranslation((x - (st.l - 1) / 2) * u, u / 2 + y * u, (z - (st.w - 1) / 2) * u); inst.setMatrixAt(k, m); inst.setColorAt(k, COLS[y % 6]); k++;
    }
    inst.count = k; inst.instanceMatrix.needsUpdate = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    if (edges) { stage.remove(edges); edges.geometry.dispose(); }
    edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(st.l * u, st.h * u, st.w * u)), new THREE.LineBasicMaterial({color: 0x1b1f4b}));
    edges.position.y = st.h * u / 2; stage.add(edges);
    clear(labels);
    const L = (txt, x, y, z) => { const s = textSprite(txt, {height: 0.32}); s.position.set(x, y, z); labels.add(s); };
    L('l = ' + st.l, 0, -0.05, st.w * u / 2 + 0.35); L('w = ' + st.w, st.l * u / 2 + 0.45, -0.05, 0); L('h = ' + st.h, -st.l * u / 2 - 0.45, st.h * u / 2, st.w * u / 2);
  }
  function newTask() {
    for (let tries = 0; tries < 50; tries++) {
      if (Math.random() < 0.55) {
        const h = rnd(1, 5), l = rnd(1, 6), w = rnd(1, 6), v = l * w * h;
        task = {text: 'Build a cuboid with a volume of <b>' + v + ' cubes</b> and a height of <b>' + h + '</b>.', ok: () => V() === v && st.h === h};
      } else {
        const l = rnd(1, 5), w = rnd(1, 5), h = rnd(1, 4), s = 2 * (l * w + l * h + w * h);
        task = {text: 'Build a cuboid with a total surface area of <b>' + s + ' square units</b>.', ok: () => SA() === s};
      }
      if (!task.ok()) return;
    }
  }
  newTask(); rebuild();
  return {
    id: 'volume', name: 'Volume Builder', icon: '🧊', topic: 'Volume and surface area of cuboids', stage, cam: {dist: 6, h: 3.4},
    panel() {
      return '<p class="lead">Change the length, width and height. Every cube is 1 unit by 1 unit by 1 unit.</p>' +
        stepper('l', 'Length l', st.l, 1, 6) + stepper('w', 'Width w', st.w, 1, 6) + stepper('h', 'Height h', st.h, 1, 6) +
        '<div class="calc">Volume = l × w × h = ' + st.l + ' × ' + st.w + ' × ' + st.h + ' = <b>' + V() + '</b> cubes<br>Surface area = 2(lw + lh + wh) = 2(' + st.l * st.w + ' + ' + st.l * st.h + ' + ' + st.w * st.h + ') = <b>' + SA() + '</b></div>' +
        '<div class="task">🎯 ' + task.text + '</div>';
    },
    bind(root, api) { bindSteppers(root, st, lim, () => { rebuild(); if (task.ok()) { api.reward('Cuboid ' + st.l + ' × ' + st.w + ' × ' + st.h + ' fits!'); newTask(); } api.redraw(); }); },
    update(dt, t) { inst.rotation.y = 0; }
  };
}

/* ---------------- 2. Pythagoras garden: squares on the sides of a right-angled triangle ---------------- */
function pythagoras() {
  const st = {a: 3, b: 4}, lim = {a: [1, 12], b: [1, 12]}, u = 0.12;
  const stage = new THREE.Group(), comp = new THREE.Group(); comp.position.y = 0.02; stage.add(comp);
  let task = null;
  const c2 = () => st.a * st.a + st.b * st.b, c = () => Math.sqrt(c2());
  const isInt = v => Math.abs(v - Math.round(v)) < 1e-9;
  function sq(size, color, cx, cz, rot) {
    const mat = new THREE.MeshToonMaterial({color, map: gridTex(size), gradientMap: toon('#fff').gradientMap});
    const m = new THREE.Mesh(new THREE.BoxGeometry(size * u, 0.06, size * u), mat); m.userData.own = true;
    m.position.set(cx * u, 0.03, cz * u); m.rotation.y = rot || 0; m.castShadow = true; comp.add(m); return m;
  }
  function rebuild() {
    clear(comp);
    const {a, b} = st, cc = c();
    const shape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(a * u, 0), new THREE.Vector2(0, b * u)]);
    const tri = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, {depth: 0.14, bevelEnabled: false}), toon('#ffc83a')); tri.userData.own = true;
    tri.rotation.x = -Math.PI / 2; tri.castShadow = true; comp.add(tri);
    sq(a, '#7d96ff', a / 2, a / 2); sq(b, '#ffb453', -b / 2, -b / 2);
    sq(cc, '#43c46e', (a + b) / 2, -(a + b) / 2, -Math.atan2(b, a));
    const L = (txt, x, z, col) => { const s = textSprite([{text: txt, color: col}], {height: 0.3}); s.position.set(x * u, 0.45, z * u); comp.add(s); };
    L('a² = ' + a * a, a / 2, a / 2, '#cfd8ff'); L('b² = ' + b * b, -b / 2, -b / 2, '#ffe0b8'); L('c² = ' + c2(), (a + b) / 2, -(a + b) / 2, '#c9f5d6');
    comp.position.set(-a / 2 * u, 0.02, b / 2 * u);
  }
  function newTask() {
    const T = [
      () => { const [h, A] = pick([[5, 3], [10, 6], [13, 5], [15, 9], [10, 8], [5, 4], [13, 12]]); return {text: 'Make the hypotenuse exactly <b>c = ' + h + '</b>.', ok: () => isInt(c()) && Math.round(c()) === h}; },
      () => { const v = pick([41, 85, 50, 65, 25, 100, 61, 74, 113]); return {text: 'Make the square on the hypotenuse <b>c² = ' + v + '</b>.', ok: () => c2() === v}; },
      () => { const A = rnd(2, 9); return {text: 'Keep <b>a = ' + A + '</b> and make c a whole number.', ok: () => st.a === A && isInt(c())}; }
    ];
    do task = pick(T)(); while (task.ok());
  }
  newTask(); rebuild();
  return {
    id: 'pythagoras', name: 'Pythagoras Garden', icon: '📐', topic: "Pythagoras' theorem", stage, cam: {dist: 6.5, h: 5},
    panel() {
      const cc = c();
      return '<p class="lead">The blue square sits on side a and the orange square on side b. The green square on the hypotenuse always has the same area as the other two together.</p>' +
        stepper('a', 'Side a', st.a, 1, 12) + stepper('b', 'Side b', st.b, 1, 12) +
        '<div class="calc">c² = a² + b² = ' + st.a * st.a + ' + ' + st.b * st.b + ' = <b>' + c2() + '</b><br>c = √' + c2() + ' = <b>' + (isInt(cc) ? Math.round(cc) : cc.toFixed(2)) + '</b></div>' +
        '<div class="task">🎯 ' + task.text + '</div>';
    },
    bind(root, api) { bindSteppers(root, st, lim, () => { rebuild(); if (task.ok()) { api.reward('a = ' + st.a + ', b = ' + st.b + ', c = ' + (isInt(c()) ? Math.round(c()) : c().toFixed(2))); newTask(); } api.redraw(); }); },
    update() {}
  };
}

/* ---------------- 3. Angle spinner: a protractor table with a turning arm ---------------- */
function angleSpinner() {
  const st = {deg: 40}, stage = new THREE.Group(), R = 2.3;
  let task = null, sector = null, label = null;
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024;
  { const x = cv.getContext('2d'), m = 512; x.fillStyle = '#fffdf8'; x.beginPath(); x.arc(m, m, 508, 0, 7); x.fill(); x.strokeStyle = '#1b1f4b'; x.lineWidth = 8; x.stroke();
    x.font = '800 44px Nunito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#1b1f4b';
    for (let d = 0; d < 360; d += 5) { const r = d % 30 === 0 ? 440 : d % 10 === 0 ? 465 : 480, a = d * Math.PI / 180;
      x.lineWidth = d % 30 === 0 ? 6 : 3; x.beginPath(); x.moveTo(m + Math.cos(a) * r, m - Math.sin(a) * r); x.lineTo(m + Math.cos(a) * 500, m - Math.sin(a) * 500); x.stroke();
      if (d % 30 === 0) x.fillText(d + '°', m + Math.cos(a) * 390, m - Math.sin(a) * 390); } }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const disk = new THREE.Mesh(new THREE.CircleGeometry(R, 72), new THREE.MeshToonMaterial({map: tex, gradientMap: toon('#fff').gradientMap}));
  disk.rotation.x = -Math.PI / 2; disk.position.y = 0.03; disk.receiveShadow = true; stage.add(disk);
  const armGeo = new THREE.BoxGeometry(R * 0.95, 0.12, 0.16);
  const fixed = part(armGeo, '#1b1f4b', 0.06); fixed.position.set(R * 0.475, 0.12, 0); stage.add(fixed);
  const turn = new THREE.Group(); turn.position.y = 0.2; stage.add(turn);
  const arm = part(armGeo, '#e5384a', 0.06); arm.position.x = R * 0.475; turn.add(arm);
  const hub = part(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 16), '#ffc83a', 0.08); hub.position.y = 0.15; stage.add(hub);
  let shown = st.deg;
  const kind = d => d === 0 ? 'zero' : d < 90 ? 'acute' : d === 90 ? 'right' : d < 180 ? 'obtuse' : d === 180 ? 'straight' : d < 360 ? 'reflex' : 'full turn';
  const KC = {acute: '#1fa84f', right: '#5b7cff', obtuse: '#ff9d1f', straight: '#a259ff', reflex: '#e5384a', zero: '#999', 'full turn': '#1b1f4b'};
  function drawSector(d) {
    if (sector) { stage.remove(sector); sector.geometry.dispose(); }
    if (d > 0.5) {
      sector = new THREE.Mesh(new THREE.RingGeometry(0.25, R * 0.62, 64, 1, 0, d * Math.PI / 180), new THREE.MeshBasicMaterial({color: KC[kind(Math.round(d))], transparent: true, opacity: 0.55, side: THREE.DoubleSide}));
      sector.rotation.x = -Math.PI / 2; sector.position.y = 0.06; stage.add(sector);
    } else sector = null;
  }
  function setLabel() {
    if (label) { stage.remove(label); disposeSprite(label); }
    label = textSprite([{text: st.deg + '°', size: 60}, {text: kind(st.deg) + ' angle', size: 34, color: '#ffe08a', bold: false}], {height: 0.75});
    label.position.set(0, 1.7, 0); stage.add(label);
  }
  function newTask() {
    const T = [
      () => { const a = rnd(11, 79); return {text: 'Make the <b>complement</b> of ' + a + '° (they add up to 90°).', v: 90 - a}; },
      () => { const a = rnd(21, 159); return {text: 'Make the <b>supplement</b> of ' + a + '° (angles on a straight line add up to 180°).', v: 180 - a}; },
      () => { const a = rnd(25, 160); return {text: 'Angles at a point add up to 360°. Make the angle that goes with ' + a + '°.', v: 360 - a}; },
      () => { const h = rnd(1, 5); return {text: 'Make the smaller angle between the clock hands at <b>' + h + " o'clock</b>.", v: h * 30}; },
      () => { const v = rnd(19, 34) * 10 + pick([0, 5]); return {text: 'Make a <b>reflex angle</b> of ' + v + '°.', v}; }
    ];
    do task = pick(T)(); while (task.v === st.deg);
  }
  newTask(); setLabel(); drawSector(st.deg);
  return {
    id: 'angles', name: 'Angle Spinner', icon: '🧭', topic: 'Angles: types, complements, supplements, angles at a point', stage, cam: {dist: 5.8, h: 5.2},
    panel() {
      return '<p class="lead">Turn the red arm. The coloured part shows the angle, measured anticlockwise from the dark arm.</p>' +
        '<div class="stp wide"><span>Angle</span>' + [-15, -5, -1].map(d => '<button data-a="' + d + '">' + d + '</button>').join('') + '<b>' + st.deg + '°</b>' + [1, 5, 15].map(d => '<button data-a="' + d + '">+' + d + '</button>').join('') + '</div>' +
        '<input type="range" min="0" max="360" value="' + st.deg + '" id="angR" aria-label="Angle">' +
        '<div class="calc">This is ' + (/^[aeiou]/.test(kind(st.deg)) ? 'an ' : 'a ') + '<b>' + kind(st.deg) + '</b> angle.</div>' +
        '<div class="task">🎯 ' + task.text + '</div>';
    },
    bind(root, api) {
      const set = d => { st.deg = Math.max(0, Math.min(360, d)); setLabel(); if (st.deg === task.v) { api.reward('Exactly ' + task.v + '°!'); newTask(); } api.redraw(); };
      root.querySelectorAll('[data-a]').forEach(b => b.onclick = () => set(st.deg + +b.dataset.a));
      const r = root.querySelector('#angR'); r.oninput = () => { st.deg = +r.value; setLabel(); root.querySelector('.stp b').textContent = st.deg + '°'; }; r.onchange = () => set(+r.value);
    },
    update(dt) {
      shown += (st.deg - shown) * Math.min(1, dt * 10);
      if (Math.abs(st.deg - shown) < 0.05) shown = st.deg;
      turn.rotation.y = shown * Math.PI / 180; drawSector(shown);
    }
  };
}

/* ---------------- 4. Algebra balance: solve ax + b = c by doing the same to both sides ---------------- */
function algebraBalance() {
  const stage = new THREE.Group();
  const post = part(new THREE.CylinderGeometry(0.12, 0.25, 2.2, 12), '#1b1f4b', 0.05); post.position.y = 1.1; stage.add(post);
  const beam = new THREE.Group(); beam.position.y = 2.25; stage.add(beam);
  const bar = part(new THREE.BoxGeometry(4.2, 0.14, 0.2), '#ffc83a', 0.06); beam.add(bar);
  const pans = [-1, 1].map(s => {
    const g = new THREE.Group(); stage.add(g);
    const pan = part(new THREE.CylinderGeometry(0.9, 0.75, 0.12, 24), '#e7ecff', 0.05); g.add(pan);
    const strings = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 4), toon('#1b1f4b')); strings.position.y = 0.6; g.add(strings);
    const items = new THREE.Group(); items.position.y = 0.07; g.add(items);
    return {g, items, s};
  });
  const xTexC = document.createElement('canvas'); xTexC.width = xTexC.height = 64;
  { const x = xTexC.getContext('2d'); x.fillStyle = '#ff9d1f'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#1b1f4b'; x.lineWidth = 6; x.strokeRect(0, 0, 64, 64); x.fillStyle = '#fff'; x.font = 'italic 900 44px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('x', 32, 30); }
  const xTex = new THREE.CanvasTexture(xTexC); xTex.colorSpace = THREE.SRGBColorSpace;
  const crateGeo = new THREE.BoxGeometry(0.36, 0.36, 0.36), crateMat = new THREE.MeshToonMaterial({map: xTex, gradientMap: toon('#fff').gradientMap});
  const cubeGeo = new THREE.BoxGeometry(0.2, 0.2, 0.2);
  let eq, tilt = 0, tiltT = 0, warn = '';
  function newEq() { const x = rnd(1, 6), a = rnd(1, 4), b = rnd(1, 8); eq = {a, b, c: a * x + b, x, solved: false}; warn = ''; fill(); }
  function fillPan(p, xs, ones) {
    clear(p.items);
    for (let i = 0; i < xs; i++) { const m = new THREE.Mesh(crateGeo, crateMat); m.castShadow = true; m.position.set(-0.45 + (i % 3) * 0.42, 0.18 + Math.floor(i / 3) * 0.38, -0.25); p.items.add(m); }
    for (let i = 0; i < ones; i++) { const m = new THREE.Mesh(cubeGeo, toon('#5b7cff')); m.castShadow = true; const col = i % 6, row = Math.floor(i / 6) % 2, lay = Math.floor(i / 12);
      m.position.set(-0.5 + col * 0.21, 0.1 + lay * 0.21, (xs ? 0.2 : -0.2) + row * 0.21); p.items.add(m); }
  }
  function fill() { fillPan(pans[0], eq.a, eq.b); fillPan(pans[1], 0, eq.c); }
  newEq();
  const eqText = () => (eq.a === 1 ? '' : eq.a) + 'x' + (eq.b ? ' + ' + eq.b : '') + ' = ' + eq.c;
  return {
    id: 'balance', name: 'Algebra Balance', icon: '⚖️', topic: 'Solving linear equations', stage, cam: {dist: 6.2, h: 3.6},
    panel() {
      const can = {sub: eq.b > 0, div: eq.b === 0 && eq.a > 1};
      return '<p class="lead">Each orange crate holds the same unknown number of blue cubes, <i>x</i>. Keep the scales balanced: whatever you do to one side, do to the other.</p>' +
        '<div class="eqn">' + eqText() + '</div>' +
        (eq.solved ? '<div class="calc good">Solved! <b>x = ' + eq.c + '</b>. Check: ' + eq.oa + ' × ' + eq.c + ' + ' + eq.ob + ' = ' + (eq.oa * eq.c + eq.ob) + ' ✔</div><button class="btn primary wide" data-b="new">New equation</button>' :
          '<div class="acts"><button class="btn" data-b="both"' + (can.sub ? '' : ' disabled') + '>Take 1 cube off <b>both</b> sides</button>' +
          '<button class="btn ghost" data-b="left"' + (can.sub ? '' : ' disabled') + '>Take 1 cube off the left only</button>' +
          '<button class="btn" data-b="div"' + (can.div ? '' : ' disabled') + '>Share both sides into ' + eq.a + ' equal groups</button></div>') +
        (warn ? '<div class="calc bad">' + warn + '</div>' : '');
    },
    bind(root, api) {
      root.querySelectorAll('[data-b]').forEach(b => b.onclick = () => {
        const k = b.dataset.b; warn = '';
        if (eq.oa == null) { eq.oa = eq.a; eq.ob = eq.b; }
        if (k === 'new') newEq();
        else if (k === 'both') { eq.b--; eq.c--; fill(); }
        else if (k === 'left') { tilt = 0.28; tiltT = 1.4; fillPan(pans[0], eq.a, eq.b - 1); warn = 'The scales tip! Taking cubes from one side only breaks the balance. The cube goes back.'; setTimeout(() => { fill(); }, 1300); }
        else if (k === 'div') { if (eq.c % eq.a) { warn = 'The cubes on the right do not share equally.'; } else { eq.c /= eq.a; eq.a = 1; fill(); } }
        if (!eq.solved && eq.a === 1 && eq.b === 0) { eq.solved = true; api.reward('x = ' + eq.c); }
        api.redraw();
      });
    },
    update(dt) {
      if (tiltT > 0) tiltT -= dt; const target = tiltT > 0 ? tilt : 0;
      beam.rotation.z += (target - beam.rotation.z) * Math.min(1, dt * 6);
      pans.forEach(p => { const a = beam.rotation.z, d = 1.95 * p.s; p.g.position.set(Math.cos(a) * d, beam.position.y + Math.sin(a) * d - 1.25, 0); });
    }
  };
}

/* ---------------- 5. Solid shapes: count faces, vertices and edges (Euler's formula) ---------------- */
function solids() {
  const LIST = [
    ['Cube', () => new THREE.BoxGeometry(1.6, 1.6, 1.6), 6, 8, 12], ['Cuboid', () => new THREE.BoxGeometry(2.2, 1.2, 1.4), 6, 8, 12],
    ['Triangular prism', () => new THREE.CylinderGeometry(1.1, 1.1, 1.8, 3), 5, 6, 9], ['Square-based pyramid', () => new THREE.ConeGeometry(1.3, 1.8, 4), 5, 5, 8],
    ['Tetrahedron', () => new THREE.TetrahedronGeometry(1.3), 4, 4, 6], ['Pentagonal prism', () => new THREE.CylinderGeometry(1, 1, 1.5, 5), 7, 10, 15],
    ['Hexagonal prism', () => new THREE.CylinderGeometry(1, 1, 1.3, 6), 8, 12, 18], ['Octahedron', () => new THREE.OctahedronGeometry(1.3), 8, 6, 12],
    ['Hexagonal pyramid', () => new THREE.ConeGeometry(1.2, 1.8, 6), 7, 7, 12]
  ];
  const stage = new THREE.Group(), holder = new THREE.Group(); holder.position.y = 1.7; stage.add(holder);
  const st = {i: 0, F: 0, V: 0, E: 0, done: {}}, lim = {F: [0, 20], V: [0, 20], E: [0, 30]};
  const dotGeo = new THREE.SphereGeometry(0.07, 10, 8);
  function show() {
    holder.children.forEach(c => c.traverse(o => o.geometry && o.geometry !== dotGeo && o.geometry.dispose())); holder.clear();
    const geo = LIST[st.i][1]();
    const m = new THREE.Mesh(geo, new THREE.MeshToonMaterial({color: '#7d96ff', gradientMap: toon('#fff').gradientMap, transparent: true, opacity: 0.85, flatShading: true})); m.castShadow = true; holder.add(m);
    const eg = new THREE.EdgesGeometry(geo, 15); holder.add(new THREE.LineSegments(eg, new THREE.LineBasicMaterial({color: 0x1b1f4b})));
    const p = eg.attributes.position, seen = new Set();
    for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join(); if (seen.has(k)) continue; seen.add(k);
      const d = new THREE.Mesh(dotGeo, toon('#ffc83a')); d.position.set(p.getX(i), p.getY(i), p.getZ(i)); holder.add(d); }
    st.F = st.V = st.E = 0; st.msg = '';
  }
  show();
  return {
    id: 'solids', name: 'Solid Shapes Lab', icon: '🔷', topic: 'Faces, vertices and edges of solids', stage, cam: {dist: 6, h: 3.2},
    panel() {
      const s = LIST[st.i];
      return '<p class="lead">Drag to look all round the solid. Count its faces (flat sides), vertices (gold corners) and edges (dark lines).</p>' +
        '<div class="stp wide"><button data-n="-1">◂</button><b>' + s[0] + (st.done[st.i] ? ' ✅' : '') + '</b><button data-n="1">▸</button></div>' +
        stepper('F', 'Faces F', st.F, 0, 20) + stepper('V', 'Vertices V', st.V, 0, 20) + stepper('E', 'Edges E', st.E, 0, 30) +
        '<button class="btn primary wide" data-c="1">Check my counts</button>' + (st.msg ? '<div class="calc ' + (st.ok ? 'good' : 'bad') + '">' + st.msg + '</div>' : '') +
        '<div class="task">🎯 Count all ' + LIST.length + ' solids. Done: ' + Object.keys(st.done).length + '/' + LIST.length + '</div>';
    },
    bind(root, api) {
      bindSteppers(root, st, lim, () => { st.msg = ''; api.redraw(); });
      root.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { st.i = (st.i + +b.dataset.n + LIST.length) % LIST.length; show(); api.redraw(); });
      root.querySelector('[data-c]').onclick = () => {
        const [, , F, V, E] = LIST[st.i], wrong = [['faces', st.F, F], ['vertices', st.V, V], ['edges', st.E, E]].filter(w => w[1] !== w[2]).map(w => w[0]);
        st.ok = !wrong.length;
        st.msg = st.ok ? 'All correct! F + V − E = ' + F + ' + ' + V + ' − ' + E + ' = 2. (Euler found this works for every solid like this.)' : 'Count your ' + wrong.join(' and ') + ' again.';
        if (st.ok && !st.done[st.i]) { st.done[st.i] = 1; api.reward(LIST[st.i][0] + ' counted'); }
        api.redraw();
      };
    },
    update(dt) { holder.rotation.y += dt * 0.35; holder.position.y = 1.7 + Math.sin(performance.now() / 700) * 0.06; }
  };
}

export function makeStations() { return [volumeBuilder(), pythagoras(), angleSpinner(), algebraBalance(), solids()]; }
