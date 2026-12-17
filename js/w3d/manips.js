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

/* shared: a round answer within half of its last place ("3 s.f." or "1 d.p."), so 9.43 and 9.434 are both right for 9.4339 */
function sf3(v) { if (!v) return 0; const p = Math.pow(10, Math.floor(Math.log10(Math.abs(v))) - 2); return Math.round(v / p) * p; }
function closeTo(ans, exact, place) { return isFinite(ans) && Math.abs(ans - exact) <= place / 2 + 1e-9; }
const sfPlace = v => Math.pow(10, Math.floor(Math.log10(Math.abs(v))) - 2);
const fmt3 = v => { const r = sf3(v); return Math.abs(r) >= 100 ? String(Math.round(r)) : r.toPrecision(3); };
function rod(a, b, color, r = 0.035) {   // a thick line from a to b
  const d = new THREE.Vector3().subVectors(b, a), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), toon(color));
  m.userData.own = true; m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); return m;
}

/* ---------------- 6. Bearings compass: turn the arrow clockwise from North ---------------- */
function bearings() {
  const R = 2.3, stage = new THREE.Group(), st = {b: 0}, three = b => String(((b % 360) + 360) % 360).padStart(3, '0') + '°';
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024;
  { const x = cv.getContext('2d'), m = 512; x.fillStyle = '#fffdf8'; x.beginPath(); x.arc(m, m, 508, 0, 7); x.fill(); x.strokeStyle = '#1b1f4b'; x.lineWidth = 8; x.stroke();
    for (let d = 0; d < 360; d += 5) { const a = d * Math.PI / 180, r1 = 500, r2 = d % 30 ? (d % 10 ? 478 : 462) : 440; x.lineWidth = d % 30 ? 3 : 6; x.beginPath(); x.moveTo(m + r1 * Math.sin(a), m - r1 * Math.cos(a)); x.lineTo(m + r2 * Math.sin(a), m - r2 * Math.cos(a)); x.stroke(); }
    x.fillStyle = '#1b1f4b'; x.font = '800 34px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let d = 0; d < 360; d += 30) { const a = d * Math.PI / 180; if (d % 90) x.fillText(String(d).padStart(3, '0'), m + 405 * Math.sin(a), m - 405 * Math.cos(a)); }
    x.font = '900 70px sans-serif'; [['N', 0, '#e5384a'], ['E', 90], ['S', 180], ['W', 270]].forEach(([t, d, c]) => { const a = d * Math.PI / 180; x.fillStyle = c || '#1b1f4b'; x.fillText(t, m + 395 * Math.sin(a), m - 395 * Math.cos(a)); }); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(R + 0.3, 64), new THREE.MeshToonMaterial({map: tex, gradientMap: toon('#fff').gradientMap})); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.03; disc.receiveShadow = true; stage.add(disc);
  // the arrow turns on a pivot (at A, or at B for a back bearing)
  const pivot = new THREE.Group(); pivot.position.y = 0.12; stage.add(pivot);
  const arm = new THREE.Group(); pivot.add(arm);
  const shaft = part(new THREE.BoxGeometry(0.12, 0.08, R * 0.82), '#5b7cff', 0.04); shaft.position.z = -R * 0.41; arm.add(shaft);
  const tip = part(new THREE.ConeGeometry(0.22, 0.45, 12), '#5b7cff', 0.04); tip.rotation.x = -Math.PI / 2; tip.position.z = -R * 0.84; arm.add(tip);
  const northRef = part(new THREE.BoxGeometry(0.05, 0.05, R * 0.75), '#e5384a', 0.02); northRef.position.set(0, 0, -R * 0.38); pivot.add(northRef);
  const hub = part(new THREE.CylinderGeometry(0.16, 0.16, 0.2, 16), '#1b1f4b', 0.03); pivot.add(hub);
  const post = (label, col) => { const g = new THREE.Group(); const p = part(new THREE.CylinderGeometry(0.07, 0.07, 1.1, 8), '#1b1f4b', 0.03); p.position.y = 0.55; g.add(p);
    const f = part(new THREE.BoxGeometry(0.5, 0.32, 0.04), col, 0.03); f.position.set(0.25, 0.94, 0); g.add(f); const s = textSprite(label, {height: 0.42}); s.position.y = 1.45; g.add(s); stage.add(g); return g; };
  const A = post('A', '#ffc83a'), B = post('B', '#43c46e');
  const dir = (b, r) => new THREE.Vector3(Math.sin(b * Math.PI / 180) * r, 0, -Math.cos(b * Math.PI / 180) * r);
  let task = null, msg = '', ok = false, line = null;
  function newTask() {
    let beta; do beta = rnd(1, 71) * 5; while (beta % 90 === 0);
    const kind = pick(['find', 'find', 'back']);
    task = {kind, beta, want: kind === 'back' ? (beta + 180) % 360 : beta};
    B.position.copy(dir(beta, R * 0.78)); A.position.set(0, 0, 0);
    pivot.position.set(kind === 'back' ? B.position.x : 0, 0.12, kind === 'back' ? B.position.z : 0);
    if (line) { stage.remove(line); line.geometry.dispose(); }
    const from = kind === 'back' ? B.position : A.position, to = kind === 'back' ? A.position : B.position;
    line = rod(new THREE.Vector3(from.x, 0.06, from.z), new THREE.Vector3(to.x, 0.06, to.z), '#1b1f4b', 0.018); stage.add(line);   // the line on a bearings diagram
    st.b = 0; msg = ''; ok = false;
  }
  newTask();
  const text = () => task.kind === 'back' ? 'The arrow now turns at <b>B</b>. B is on a bearing of <b>' + three(task.beta) + '</b> from A. Turn the arrow to point at <b>A</b> and give the bearing of A from B.' : 'Turn the arrow at <b>A</b> until it points at <b>B</b>. What is the bearing of B from A?';
  return {
    id: 'bearings', name: 'Bearings Compass', icon: '🧭', topic: 'Bearings: clockwise from North, three figures', stage, cam: {dist: 6.2, h: 5.6, pitch: 1.0},
    panel() {
      return '<p class="lead">A bearing is the angle measured <b>clockwise from North</b> (the red line), written with three figures, like 045°.</p>' +
        '<div class="eqn">' + three(st.b) + '</div>' +
        '<div class="stp wide"><button data-t="-10">−10</button><button data-t="-1">−1</button><span></span><button data-t="1">+1</button><button data-t="10">+10</button></div>' +
        '<button class="btn primary wide" data-c="1">Check</button>' + (msg ? '<div class="calc ' + (ok ? 'good' : 'bad') + '">' + msg + '</div>' : '') +
        (ok ? '<button class="btn wide" data-new="1">Next bearing</button>' : '') + '<div class="task">🎯 ' + text() + '</div>';
    },
    bind(root, api) {
      root.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { st.b = (st.b + +b.dataset.t + 360) % 360; msg = ''; api.redraw(); });
      root.querySelector('[data-c]').onclick = () => {
        ok = st.b === task.want;
        if (ok) { msg = task.kind === 'back' ? 'Yes! Back bearing = ' + three(task.beta) + (task.beta < 180 ? ' + 180°' : ' − 180°') + ' = <b>' + three(task.want) + '</b>.' : 'Yes! The bearing of B from A is <b>' + three(task.want) + '</b>.'; api.reward('Bearing ' + three(task.want)); }
        else { const off = ((task.want - st.b) + 540) % 360 - 180; msg = 'Not yet. ' + (Math.abs(off) > 90 ? 'Remember: start at North and turn <b>clockwise</b>.' : 'Turn a little ' + (off > 0 ? 'more clockwise' : 'back anticlockwise') + '.'); }
        api.redraw();
      };
      const n = root.querySelector('[data-new]'); if (n) n.onclick = () => { newTask(); api.redraw(); };
    },
    update(dt) { const target = -st.b * Math.PI / 180; let d = target - arm.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); arm.rotation.y += d * Math.min(1, dt * 10); }
  };
}

/* ---------------- 7. 3D problems: the space diagonal of a cuboid and its angle with the base ---------------- */
function cuboid3d() {
  const st = {l: 6, w: 4, h: 3}, lim = {l: [1, 8], w: [1, 8], h: [1, 8]}, u = 0.34;
  const stage = new THREE.Group(), g = new THREE.Group(); stage.add(g);
  let task = null, msg = '', ok = false, shown = false;
  const AC = () => Math.hypot(st.l, st.w), AG = () => Math.hypot(st.l, st.w, st.h), ANG = () => Math.atan2(st.h, AC()) * 180 / Math.PI;
  function rebuild() {
    clear(g);
    const L = st.l * u, W = st.w * u, H = st.h * u;
    const box = new THREE.Mesh(new THREE.BoxGeometry(L, H, W), new THREE.MeshToonMaterial({color: '#cfe0ff', gradientMap: toon('#fff').gradientMap, transparent: true, opacity: 0.35, depthWrite: false}));
    box.userData.own = true; box.position.y = H / 2; g.add(box);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(box.geometry), new THREE.LineBasicMaterial({color: 0x1b1f4b})); e.position.y = H / 2; e.userData.own = true; g.add(e);
    const P = {A: [-L / 2, 0, W / 2], B: [L / 2, 0, W / 2], C: [L / 2, 0, -W / 2], D: [-L / 2, 0, -W / 2]};
    ['E', 'F', 'G', 'H'].forEach((k, i) => { const b = P['ABCD'[i]]; P[k] = [b[0], H, b[2]]; });
    const V = k => new THREE.Vector3(...P[k]);
    const base = new THREE.Mesh(new THREE.PlaneGeometry(L, W), new THREE.MeshBasicMaterial({color: '#ffe08a', transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false})); base.userData.own = true; base.rotation.x = -Math.PI / 2; base.position.y = 0.01; g.add(base);
    g.add(rod(V('A'), V('C'), '#3b6fe0'), rod(V('C'), V('G'), '#2f9a52'), rod(V('A'), V('G'), '#e5384a', 0.045));
    for (const k in P) { const s = textSprite([{text: k, color: 'AGC'.includes(k) ? '#ffe08a' : '#fff'}], {height: 0.3}); const p = V(k); s.position.set(p.x * 1.12, p.y + (p.y ? 0.22 : -0.12), p.z * 1.12); g.add(s); }
    const lab = (t, x, y, z) => { const s = textSprite(t, {height: 0.26}); s.position.set(x, y, z); g.add(s); };
    lab(st.l + ' cm', 0, -0.1, W / 2 + 0.38); lab(st.w + ' cm', L / 2 + 0.55, -0.1, 0); lab(st.h + ' cm', L / 2 + 0.5, H / 2, -W / 2);
  }
  function newTask(randomise) {
    if (randomise) { st.l = rnd(3, 8); st.w = rnd(2, 6); st.h = rnd(2, 6); }
    task = pick(['AC', 'AG', 'ANG']); msg = ''; ok = false; shown = false;
  }
  newTask(false); rebuild();
  const Q = {AC: 'the length of <b>AC</b>, the diagonal of the base, in cm (3 s.f.)', AG: 'the length of the space diagonal <b>AG</b> in cm (3 s.f.)', ANG: 'the angle <b>GAC</b> between AG and the base ABCD, in degrees (1 d.p.)'};
  const exact = () => task === 'AC' ? AC() : task === 'AG' ? AG() : ANG();
  const place = () => task === 'ANG' ? 0.1 : sfPlace(exact());
  const shownVal = () => task === 'ANG' ? ANG().toFixed(1) + '°' : fmt3(exact()) + ' cm';
  function working() {
    const ac2 = st.l * st.l + st.w * st.w, ag2 = ac2 + st.h * st.h;
    let w = 'AC² = AB² + BC² = ' + st.l + '² + ' + st.w + '² = ' + ac2 + ', so AC = √' + ac2 + ' = ' + fmt3(AC()) + ' cm';
    if (task !== 'AC') w += '<br>AG² = AC² + CG² = ' + ac2 + ' + ' + st.h + '² = ' + ag2 + ', so AG = √' + ag2 + ' = ' + fmt3(AG()) + ' cm';
    if (task === 'ANG') w += '<br>tan ∠GAC = CG ÷ AC = ' + st.h + ' ÷ √' + ac2 + ', so ∠GAC = ' + ANG().toFixed(1) + '°';
    return w;
  }
  return {
    id: 'cuboid3d', name: '3D Problems Lab', icon: '🏗️', topic: 'Lengths and angles inside a cuboid', stage, cam: {dist: 6.6, h: 4.4, pitch: 0.6},
    panel() {
      return '<p class="lead">Drag to look round the cuboid. The <b style="color:#3b6fe0">blue</b> line AC lies on the base, the <b style="color:#2f9a52">green</b> edge CG stands up from it, and the <b style="color:#e5384a">red</b> space diagonal AG makes the right-angled triangle ACG.</p>' +
        stepper('l', 'Length AB', st.l, 1, 8) + stepper('w', 'Width BC', st.w, 1, 8) + stepper('h', 'Height CG', st.h, 1, 8) +
        '<div class="task">🎯 Find ' + Q[task] + '.</div>' +
        '<div class="stp"><input class="winp" id="ans3d" inputmode="decimal" placeholder="Your answer" autocomplete="off" style="flex:1;margin:0"><button class="btn primary" data-c="1" style="margin:0">Check</button></div>' +
        (msg ? '<div class="calc ' + (ok ? 'good' : 'bad') + '">' + msg + '</div>' : '') +
        (ok || shown ? '<div class="calc">' + working() + '</div><button class="btn wide" data-new="1">New cuboid</button>' : '<button class="btn ghost wide" data-show="1">Show working</button>');
    },
    bind(root, api) {
      bindSteppers(root, st, lim, () => { rebuild(); msg = ''; ok = false; shown = false; api.redraw(); });
      const inp = root.querySelector('#ans3d');
      const check = () => {
        const a = parseFloat(String(inp.value).replace(/[^0-9.\-]/g, ''));
        ok = closeTo(a, exact(), place());
        msg = ok ? 'Correct: ' + shownVal() + '.' : isFinite(a) ? 'Not quite. Check which right-angled triangle you need' + (task === 'ANG' ? ', then use tan.' : '.') : 'Type a number.';
        if (ok && !shown) api.reward(task === 'ANG' ? 'Angle ' + shownVal() : (task + ' = ' + shownVal()));
        api.redraw();
      };
      root.querySelector('[data-c]').onclick = check;
      inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') check(); });
      const s = root.querySelector('[data-show]'); if (s) s.onclick = () => { shown = true; msg = ''; api.redraw(); };
      const n = root.querySelector('[data-new]'); if (n) n.onclick = () => { newTask(true); rebuild(); api.redraw(); };
    },
    update(dt) { g.rotation.y += dt * 0.12; }
  };
}

/* ---------------- 8. Solids explorer: volume and surface area of cylinders, cones and spheres ---------------- */
function solidsExplorer() {
  const SH = ['Cylinder', 'Cone', 'Sphere', 'Hemisphere'], st = {s: 0, r: 3, h: 5}, lim = {r: [1, 6], h: [1, 10]}, u = 0.24;
  const stage = new THREE.Group(), g = new THREE.Group(); stage.add(g);
  let task = null;
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  const piStr = (n, d = 1) => { const k = gcd(n, d); n /= k; d /= k; return (d === 1 ? (n === 1 ? '' : n) : n + '/' + d) + 'π'; };
  const val = (n, d = 1) => ' ≈ ' + fmt3(Math.PI * n / d);
  const hasH = () => st.s < 2;
  function rebuild() {
    clear(g);
    const r = st.r * u, h = st.h * u, mat = new THREE.MeshToonMaterial({color: '#7d96ff', gradientMap: toon('#fff').gradientMap, transparent: true, opacity: 0.8});
    let geo, y0 = 0;
    if (st.s === 0) { geo = new THREE.CylinderGeometry(r, r, h, 40); y0 = h / 2; }
    else if (st.s === 1) { geo = new THREE.ConeGeometry(r, h, 40); y0 = h / 2; }
    else if (st.s === 2) { geo = new THREE.SphereGeometry(r, 40, 24); y0 = r; }
    else { geo = new THREE.SphereGeometry(r, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2); y0 = 0; }
    const m = new THREE.Mesh(geo, mat); m.userData.own = true; m.position.y = y0; m.castShadow = true; g.add(m);
    if (st.s === 3) { const cap = new THREE.Mesh(new THREE.CircleGeometry(r, 40), mat); cap.userData.own = true; cap.rotation.x = -Math.PI / 2; cap.position.y = 0.01; g.add(cap); }
    const cy = st.s === 2 ? r : 0.02;   // where the radius is drawn
    g.add(rod(new THREE.Vector3(0, cy, 0), new THREE.Vector3(r, cy, 0), '#ffc83a'));
    const lab = (t, x, y, z) => { const s = textSprite(t, {height: 0.28}); s.position.set(x, y, z); g.add(s); };
    lab('r = ' + st.r, r / 2, cy + 0.25, 0.2);
    if (hasH()) { g.add(rod(new THREE.Vector3(0, 0.02, 0), new THREE.Vector3(0, h, 0), '#e5384a')); lab('h = ' + st.h, -0.45, h / 2, 0.2); }
    if (st.s === 1) { g.add(rod(new THREE.Vector3(r, 0, 0), new THREE.Vector3(0, h, 0), '#2f9a52', 0.025)); lab('l', r / 2 + 0.25, h / 2 + 0.1, 0); }
  }
  // V and SA as (numerator, denominator) multiples of π
  function calc() {
    const {r, h} = st;
    if (st.s === 0) return {V: [r * r * h, 1], S: [2 * r * r + 2 * r * h, 1], vf: 'πr²h = π × ' + r + '² × ' + h, sf: '2πr² + 2πrh = 2π × ' + r + '² + 2π × ' + r + ' × ' + h};
    if (st.s === 1) { const l = Math.hypot(r, h); return {V: [r * r * h, 3], vf: '⅓πr²h = ⅓ × π × ' + r + '² × ' + h, l, sTxt: 'πr² + πrl = π × ' + r + '² + π × ' + r + ' × ' + fmt3(l) + ' = ' + fmt3(Math.PI * (r * r + r * l))}; }
    if (st.s === 2) return {V: [4 * r * r * r, 3], S: [4 * r * r, 1], vf: '⁴⁄₃πr³ = ⁴⁄₃ × π × ' + r + '³', sf: '4πr² = 4π × ' + r + '²'};
    return {V: [2 * r * r * r, 3], S: [3 * r * r, 1], vf: '⅔πr³ = ⅔ × π × ' + r + '³', sf: '3πr² (curved 2πr² + flat πr²) = 3π × ' + r + '²'};
  }
  function newTask() {
    const T = [
      () => { const r = rnd(1, 6), h = rnd(1, 10), n = r * r * h; return {text: 'Make a <b>cylinder</b> with volume <b>' + n + 'π</b> cm³.', ok: () => st.s === 0 && st.r * st.r * st.h === n}; },
      () => { const c = pick([[3, 1], [3, 2], [3, 4], [6, 1], [6, 2], [3, 5], [6, 3], [3, 7]]), n = c[0] * c[0] * c[1] / 3; return {text: 'Make a <b>cone</b> with volume <b>' + n + 'π</b> cm³.', ok: () => st.s === 1 && st.r * st.r * st.h === 3 * n}; },
      () => { const r = pick([2, 3, 4, 5, 6]); return {text: 'Make a <b>sphere</b> with surface area <b>' + 4 * r * r + 'π</b> cm².', ok: () => st.s === 2 && st.r === r}; },
      () => { const r = pick([3, 6]); return {text: 'Make a <b>sphere</b> with volume <b>' + 4 * r * r * r / 3 + 'π</b> cm³.', ok: () => st.s === 2 && st.r === r}; },
      () => { const r = rnd(1, 6), h = rnd(1, 10), n = 2 * r * h; return {text: 'Make a <b>cylinder</b> whose <b>curved</b> surface area is <b>' + n + 'π</b> cm².', ok: () => st.s === 0 && 2 * st.r * st.h === n}; },
      () => { const [r, h, l] = pick([[3, 4, 5], [6, 8, 10]]); return {text: 'Make a <b>cone</b> with slant height <b>l = ' + l + '</b> cm.', ok: () => st.s === 1 && Math.hypot(st.r, st.h) === l}; },
      () => { const r = rnd(2, 6); return {text: 'Make a <b>hemisphere</b> with total surface area <b>' + 3 * r * r + 'π</b> cm².', ok: () => st.s === 3 && st.r === r}; }
    ];
    do task = pick(T)(); while (task.ok());
  }
  newTask(); rebuild();
  return {
    id: 'solids3d', name: 'Solids Explorer', icon: '🥫', topic: 'Volume and surface area: cylinders, cones, spheres', stage, cam: {dist: 6, h: 3.6},
    panel() {
      const c = calc();
      return '<p class="lead">Pick a solid and change its radius' + (hasH() ? ' and height' : '') + '. Answers are in terms of π, then to 3 significant figures.</p>' +
        '<div class="stp wide"><button data-n="-1">◂</button><b>' + SH[st.s] + '</b><button data-n="1">▸</button></div>' +
        stepper('r', 'Radius r (cm)', st.r, 1, 6) + (hasH() ? stepper('h', 'Height h (cm)', st.h, 1, 10) : '') +
        '<div class="calc">Volume = ' + c.vf + ' = <b>' + piStr(...c.V) + '</b>' + val(...c.V) + ' cm³<br>' +
        (st.s === 1 ? 'Slant height l = √(r² + h²) = ' + fmt3(c.l) + ' cm<br>Total surface area = ' + c.sTxt + ' cm²' : 'Surface area = ' + c.sf + ' = <b>' + piStr(...c.S) + '</b>' + val(...c.S) + ' cm²') + '</div>' +
        '<div class="task">🎯 ' + task.text + '</div>';
    },
    bind(root, api) {
      const after = () => { rebuild(); if (task.ok()) { api.reward(SH[st.s] + ' r = ' + st.r + (hasH() ? ', h = ' + st.h : '')); newTask(); } api.redraw(); };
      bindSteppers(root, st, lim, after);
      root.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { st.s = (st.s + +b.dataset.n + SH.length) % SH.length; after(); });
    },
    update(dt) { g.rotation.y += dt * 0.25; }
  };
}

export function makeStations() { return [volumeBuilder(), pythagoras(), angleSpinner(), algebraBalance(), solids(), bearings(), cuboid3d(), solidsExplorer()]; }
