/* Challenge problems (Lower / Upper Sec G3 question banks): multi-step problems written as templates.

   Each template says how to read one bank wording (re, get), how to make a fresh one (gen), the question text (text), and the worked steps (solve),
   so the same template serves three places:
     - revision-manip.js   CH.read(tool, plainText) -> {tab:'ch', q:{id, v}} to open the tool's "Challenge problems" tab on the question's own numbers
     - each tool's tab     CH.mount(section, tool) builds the tab (problem picker, plan board, step-by-step working, hints, Show the working)
     - tools/revision/ch-verify.cjs   checks every bank question a template reads against the bank's own answer

   Template fields: id, tool (the tool kind in tiles-link.js), name (picker text), re (RegExp on the plain question text), get(match) -> vars | null,
   gen() -> vars, text(vars), solve(vars) -> {given:[..], steps:[{label,sub,ans,tol,hint,choice?}], final, work, ans}, ask (the practice prompt), draw(svg, G, showAnswers, vars) optional.
   Browser: <script src="challenge.js"> after mtool.js (global CH).  Node: require('./challenge.js'). */
(function (root) {
  'use strict';
  var NODE = typeof module !== 'undefined' && module.exports;
  var CH = { T: {}, order: [] };
  var N = parseFloat;

  /* ---------- helpers shared by the templates ---------- */
  function nn(x) { x = Math.round(x * 1e6) / 1e6; return Math.abs(x - Math.round(x)) < 1e-9 ? String(Math.round(x)) : String(x); }
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); return b ? gcd(b, a % b) : a; }
  /* a numeric step: tolerance is exact for whole numbers, half a unit in the last shown place otherwise (1 d.p. unless dp given) */
  function S(label, sub, ans, hint, dp) { return { label: label, sub: sub || '', ans: ans, tol: Math.abs(ans - Math.round(ans)) < 1e-9 ? 1e-9 : 0.5 * Math.pow(10, -(dp == null ? 2 : dp)) + 1e-9, hint: hint, dp: dp == null ? 2 : dp }; }
  function C(label, sub, opts, ans, hint) { return { label: label, sub: sub || '', choice: opts, ans: ans, hint: hint }; }
  function reg(t) { CH.T[t.id] = t; CH.order.push(t.id); }
  CH.h = { nn: nn, ri: ri, pick: pick, gcd: gcd, S: S, C: C };
  CH.reg = reg;

  /* ---------- reading a bank question ---------- */
  /* text is the plain text; raw is the bank's LaTeX, for templates (rawre) whose maths does not survive conversion to plain text */
  CH.match = function (tool, text, raw) {
    for (var i = 0; i < CH.order.length; i++) {
      var t = CH.T[CH.order[i]];
      if (t.tool !== tool) continue;
      var m = t.re.exec(text) || (t.rawre && raw ? t.rawre.exec(raw) : null);
      if (!m) continue;
      var v = t.get(m);
      if (v) return { id: t.id, v: v };
    }
    return null;
  };
  CH.read = function (tool, text, raw) { var r = CH.match(tool, text, raw); return r ? { tab: 'ch', q: r } : null; };
  CH.list = function (tool) { return CH.order.filter(function (id) { return CH.T[id].tool === tool; }).map(function (id) { return CH.T[id]; }); };
  CH.gen = function (id) { var t = CH.T[id]; return { id: id, v: t.gen() }; };

  /* ---------- the worked solution ---------- */
  CH.make = function (id, v) {
    var t = CH.T[id], R = t.solve(v), G = { id: id, text: t.text(v), steps: R.steps, final: R.final, work: R.work, ans: R.ans, given: R.given || [], v: v };
    G.facts = t.facts || '';
    G.pr = { ask: t.ask || 'Find the answer.', idx: R.pr != null ? R.pr : R.steps.length - 1 };
    G.draw = function (sa) { if (!CH._svg) return; (t.draw || CH.board)(CH._svg, G, sa, v); };
    return G;
  };

  function W() { return [].slice.call(arguments).map(function (l) { return '<div>' + l + '</div>'; }).join(''); }
  var D = '(\\d+(?:\\.\\d+)?)';   /* a number in a regex */
  CH.h.W = W;

  /* ================= Direct and inverse proportion (s2-proportion) ================= */
  reg({ id: 'prop-dinc', tool: 'prop', name: 'Direct: y from a rise in x',
    re: /^y is directly proportional to x\. Increasing x from (\d+) to (\d+) increases y by (\d+)\. Find y when x\s*=\s*(\d+)/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), d: N(m[3]), c: N(m[4]) }; },
    gen: function () { var a = ri(2, 5), b = a + ri(2, 5), k = ri(2, 6); return { a: a, b: b, d: k * (b - a), c: ri(2, 9) }; },
    text: function (v) { return 'y is directly proportional to x. Increasing x from ' + v.a + ' to ' + v.b + ' increases y by ' + v.d + '. Find y when x=' + v.c + '.'; },
    ask: 'Find y.', facts: '<b>Direct proportion:</b> y = kx, so y ÷ x is always the same number k. An increase in x of Δx gives an increase in y of k × Δx.',
    solve: function (v) { var dx = v.b - v.a, k = v.d / dx, y = k * v.c; return {
      given: ['y is directly proportional to x', 'x goes from ' + v.a + ' to ' + v.b + ', so y goes up by ' + v.d, 'find y when x = ' + v.c],
      steps: [S('Increase in x', v.b + ' − ' + v.a, dx, nn(v.b) + ' − ' + nn(v.a) + '.'), S('The constant k in y = kx', 'k = (increase in y) ÷ (increase in x)', k, 'k = ' + nn(v.d) + ' ÷ ' + nn(dx) + '.'), S('y when x = ' + v.c, 'k × ' + v.c, y, 'y = ' + nn(k) + ' × ' + nn(v.c) + '.')],
      final: 'y = ' + nn(y) + '.', work: W('Δx = ' + nn(dx) + '. k = ' + nn(v.d) + ' ÷ ' + nn(dx) + ' = ' + nn(k) + '.', 'y = ' + nn(k) + ' × ' + nn(v.c) + ' = <b>' + nn(y) + '</b>.'), ans: y }; } });

  reg({ id: 'prop-notebooks', tool: 'prop', name: 'Direct: cost, payment and change',
    re: /^The cost of (\d+) identical notebooks is \$(\d+)\. A buyer pays \$(\d+) for notebooks and receives \$(\d+) change\. How many notebooks were bought/i,
    get: function (m) { return { n: N(m[1]), c: N(m[2]), p: N(m[3]), r: N(m[4]) }; },
    gen: function () { var n = ri(2, 6), pr = ri(2, 6), k = ri(2, 9), sp = k * pr, pay = sp + ri(1, 8); return { n: n, c: n * pr, p: pay, r: pay - sp }; },
    text: function (v) { return 'The cost of ' + v.n + ' identical notebooks is $' + v.c + '. A buyer pays $' + v.p + ' for notebooks and receives $' + v.r + ' change. How many notebooks were bought?'; },
    ask: 'How many notebooks?', facts: '<b>Unitary method:</b> find the cost of 1, then divide the money spent by that price.',
    solve: function (v) { var pr = v.c / v.n, sp = v.p - v.r, k = sp / pr; return {
      given: [v.n + ' notebooks cost $' + v.c, 'paid $' + v.p + ', change $' + v.r, 'how many notebooks?'],
      steps: [S('Cost of 1 notebook ($)', '$' + v.c + ' ÷ ' + v.n, pr, nn(v.c) + ' ÷ ' + nn(v.n) + '.'), S('Money spent on notebooks ($)', 'paid − change', sp, '$' + nn(v.p) + ' − $' + nn(v.r) + '.'), S('Number of notebooks', 'money spent ÷ price of 1', k, nn(sp) + ' ÷ ' + nn(pr) + '.')],
      final: nn(k) + ' notebooks.', work: W('1 notebook costs ' + nn(v.c) + ' ÷ ' + nn(v.n) + ' = $' + nn(pr) + '. Spent = ' + nn(v.p) + ' − ' + nn(v.r) + ' = $' + nn(sp) + '.', 'Number = ' + nn(sp) + ' ÷ ' + nn(pr) + ' = <b>' + nn(k) + '</b>.'), ans: k }; } });

  reg({ id: 'prop-triarea', tool: 'prop', name: 'Direct: area under the graph',
    re: /^A direct-proportion graph passes through \(0,\s*0\) and \((\d+),\s*(\d+)\)\. Together with x\s*=\s*(\d+) and the x-axis it encloses a triangle\. Find its area/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), c: N(m[3]) }; },
    gen: function () { var a = ri(2, 5), k = ri(2, 5); return { a: a, b: a * k, c: a + ri(1, 4) }; },
    text: function (v) { return 'A direct-proportion graph passes through (0,0) and (' + v.a + ',' + v.b + '). Together with x=' + v.c + ' and the x-axis it encloses a triangle. Find its area.'; },
    ask: 'Find the area.', facts: '<b>Direct proportion graph:</b> a straight line through the origin with gradient k = y ÷ x. The triangle has base c along the x-axis and height k × c.',
    solve: function (v) { var k = v.b / v.a, h = k * v.c, ar = 0.5 * v.c * h; return {
      given: ['the line y = kx passes through (' + v.a + ', ' + v.b + ')', 'the triangle is between the line, x = ' + v.c + ' and the x-axis', 'find its area'],
      steps: [S('Gradient k', v.b + ' ÷ ' + v.a, k, 'k = y ÷ x = ' + nn(v.b) + ' ÷ ' + nn(v.a) + '.'), S('Height of the triangle at x = ' + v.c, 'k × ' + v.c, h, nn(k) + ' × ' + nn(v.c) + '.'), S('Area of the triangle', '½ × base × height', ar, '½ × ' + nn(v.c) + ' × ' + nn(h) + '.')],
      final: 'Area = ' + nn(ar) + '.', work: W('k = ' + nn(v.b) + ' ÷ ' + nn(v.a) + ' = ' + nn(k) + '. At x = ' + nn(v.c) + ', y = ' + nn(h) + '.', 'Area = ½ × ' + nn(v.c) + ' × ' + nn(h) + ' = <b>' + nn(ar) + '</b>.'), ans: ar }; },
    draw: function (svg, G, sa, v) {
      MT.clear(svg); svg.setAttribute('viewBox', '0 0 900 300');
      var k = v.b / v.a, Y = k * v.c, u = Math.min(560 / Math.max(v.c, v.a), 210 / Math.max(Y, v.b)), x0 = 120, y0 = 262;
      function P(x, y) { return [x0 + x * u, y0 - y * u]; }
      svg.appendChild(el('line', { x1: x0, y1: 24, x2: x0, y2: y0, stroke: '#302e20', 'stroke-width': 2 })); svg.appendChild(el('line', { x1: x0, y1: y0, x2: 800, y2: y0, stroke: '#302e20', 'stroke-width': 2 }));
      var A = P(0, 0), B = P(v.c, 0), C = P(v.c, Y), Q = P(v.a, v.b);
      svg.appendChild(el('polygon', { points: [A, B, C].join(' '), fill: sa ? '#cfe8ff' : '#f1f3f5', 'fill-opacity': 0.75, stroke: '#1c6fb8', 'stroke-width': 3 }));
      svg.appendChild(el('circle', { cx: Q[0], cy: Q[1], r: 6, fill: '#d6336c', stroke: '#fff', 'stroke-width': 2 }));
      tx(svg, Q[0] - 10, Q[1] - 12, '(' + v.a + ', ' + v.b + ')', { a: 'end', s: 14, f: '#d6336c' }); tx(svg, B[0], B[1] + 22, 'x = ' + v.c, { s: 14 }); tx(svg, C[0] + 8, C[1] - 6, sa ? 'y = ' + nn(Y) : 'y = ?', { a: 'start', s: 14, f: sa ? '#2f9e55' : '#d6336c' });
      tx(svg, 640, 60, sa ? 'Area = ' + nn(G.ans) : 'Area = ?', { s: 22, f: sa ? '#2f9e55' : '#d6336c', w: 900 });
    } });

  reg({ id: 'prop-ykx', tool: 'prop', name: 'Direct: a point with y − x given',
    re: /^The line y\s*=\s*kx passes through \((\d+),\s*(\d+)\)\. A point on the line has y-x\s*=\s*(\d+)\. Find its x-coordinate/i,
    get: function (m) { return N(m[2]) / N(m[1]) > 1 ? { a: N(m[1]), b: N(m[2]), d: N(m[3]) } : null; },
    gen: function () { var a = ri(2, 6), k = ri(2, 5), x = ri(2, 9); return { a: a, b: a * k, d: (k - 1) * x }; },
    text: function (v) { return 'The line y=kx passes through (' + v.a + ',' + v.b + '). A point on the line has y−x=' + v.d + '. Find its x-coordinate.'; },
    ask: 'Find x.', facts: '<b>y = kx:</b> on the line, y = kx, so y − x = kx − x = (k − 1)x.',
    solve: function (v) { var k = v.b / v.a, x = v.d / (k - 1); return {
      given: ['the line y = kx passes through (' + v.a + ', ' + v.b + ')', 'a point on it has y − x = ' + v.d, 'find its x-coordinate'],
      steps: [S('The constant k', v.b + ' ÷ ' + v.a, k, 'k = y ÷ x = ' + nn(v.b) + ' ÷ ' + nn(v.a) + '.'), S('k − 1', 'y − x = (k − 1)x', k - 1, nn(k) + ' − 1.'), S('The x-coordinate', '(y − x) ÷ (k − 1)', x, nn(v.d) + ' ÷ ' + nn(k - 1) + '.')],
      final: 'x = ' + nn(x) + '.', work: W('k = ' + nn(v.b) + ' ÷ ' + nn(v.a) + ' = ' + nn(k) + '. y − x = (k − 1)x = ' + nn(k - 1) + 'x.', nn(k - 1) + 'x = ' + nn(v.d) + ', so x = <b>' + nn(x) + '</b>.'), ans: x }; } });

  reg({ id: 'prop-sq', tool: 'prop', name: 'Direct: y ∝ x², an increase',
    re: /^y is proportional to x²\. When x\s*=\s*(\d+),\s*y\s*=\s*(\d+)\. Find the increase in y when x changes from (\d+) to (\d+)/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), c: N(m[3]), d: N(m[4]) }; },
    gen: function () { var a = ri(2, 6), k = ri(1, 5), c = ri(2, 5); return { a: a, b: k * a * a, c: c, d: c + ri(2, 6) }; },
    text: function (v) { return 'y is proportional to x². When x=' + v.a + ', y=' + v.b + '. Find the increase in y when x changes from ' + v.c + ' to ' + v.d + '.'; },
    ask: 'Find the increase in y.', facts: '<b>y ∝ x²:</b> y = kx². Find k first, then work out y for each x (square x BEFORE multiplying by k).',
    solve: function (v) { var k = v.b / (v.a * v.a), y1 = k * v.c * v.c, y2 = k * v.d * v.d, inc = y2 - y1; return {
      given: ['y is proportional to x²', 'x = ' + v.a + ' gives y = ' + v.b, 'x changes from ' + v.c + ' to ' + v.d],
      steps: [S('The constant k in y = kx²', v.b + ' ÷ ' + v.a + '²', k, 'k = y ÷ x² = ' + nn(v.b) + ' ÷ ' + nn(v.a * v.a) + '.'), S('y when x = ' + v.c, 'k × ' + v.c + '²', y1, nn(k) + ' × ' + nn(v.c * v.c) + '.'), S('y when x = ' + v.d, 'k × ' + v.d + '²', y2, nn(k) + ' × ' + nn(v.d * v.d) + '.'), S('The increase in y', 'new y − old y', inc, nn(y2) + ' − ' + nn(y1) + '.')],
      final: 'Increase = ' + nn(inc) + '.', work: W('k = ' + nn(v.b) + ' ÷ ' + nn(v.a * v.a) + ' = ' + nn(k) + '.', 'y(' + v.c + ') = ' + nn(y1) + ', y(' + v.d + ') = ' + nn(y2) + '.', 'Increase = ' + nn(y2) + ' − ' + nn(y1) + ' = <b>' + nn(inc) + '</b>.'), ans: inc }; } });

  reg({ id: 'prop-cube', tool: 'prop', name: 'Direct: y ∝ x³, find x',
    re: /^y is proportional to x³\. When x\s*=\s*(\d+),\s*y\s*=\s*(\d+)\. What positive x gives y\s*=\s*(\d+)/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), c: N(m[3]) }; },
    gen: function () { var a = ri(2, 5), k = ri(1, 4), x = ri(2, 7); return { a: a, b: k * a * a * a, c: k * x * x * x }; },
    text: function (v) { return 'y is proportional to x³. When x=' + v.a + ', y=' + v.b + '. What positive x gives y=' + v.c + '?'; },
    ask: 'Find x.', facts: '<b>y ∝ x³:</b> y = kx³. Find k, then solve kx³ = y by dividing and taking the cube root.',
    solve: function (v) { var k = v.b / (v.a * v.a * v.a), x3 = v.c / k, x = Math.round(Math.cbrt(x3) * 1e6) / 1e6; return {
      given: ['y is proportional to x³', 'x = ' + v.a + ' gives y = ' + v.b, 'find the positive x when y = ' + v.c],
      steps: [S('The constant k in y = kx³', v.b + ' ÷ ' + v.a + '³', k, 'k = y ÷ x³ = ' + nn(v.b) + ' ÷ ' + nn(v.a * v.a * v.a) + '.'), S('x³ when y = ' + v.c, v.c + ' ÷ k', x3, nn(v.c) + ' ÷ ' + nn(k) + '.'), S('x', 'the cube root of x³', x, 'Find the number that multiplied by itself three times gives ' + nn(x3) + '.')],
      final: 'x = ' + nn(x) + '.', work: W('k = ' + nn(v.b) + ' ÷ ' + nn(v.a * v.a * v.a) + ' = ' + nn(k) + '.', 'x³ = ' + nn(v.c) + ' ÷ ' + nn(k) + ' = ' + nn(x3) + ', so x = <b>' + nn(x) + '</b>.'), ans: x }; } });

  reg({ id: 'prop-machines', tool: 'prop', name: 'Direct: machines joining a job',
    re: /^(\d+) identical machines finish a job in (\d+) hours\. After (\d+) hours, (\d+) more identical machines join\. How many further hours are needed/i,
    get: function (m) { return { n: N(m[1]), T: N(m[2]), t: N(m[3]), m: N(m[4]) }; },
    gen: function () { var n = ri(2, 6), T = ri(8, 18); return { n: n, T: T, t: ri(2, Math.min(5, T - 3)), m: n * ri(1, 2) }; },
    text: function (v) { return v.n + ' identical machines finish a job in ' + v.T + ' hours. After ' + v.t + ' hours, ' + v.m + ' more identical machines join. How many further hours are needed?'; },
    ask: 'How many further hours?', facts: '<b>Work and time:</b> more machines, less time (inverse proportion). Treat the whole job as 1 and use the fraction of the job still to do.',
    solve: function (v) { var done = v.t / v.T, left = 1 - done, tot = v.n + v.m, rate = 1 / (v.n * v.T), further = left / (tot * rate); return {
      given: [v.n + ' machines finish the job in ' + v.T + ' hours', 'after ' + v.t + ' hours, ' + v.m + ' more machines join', 'how many further hours?'],
      steps: [S('Fraction of the job still to do', '1 − ' + v.t + '/' + v.T, left, 'In ' + nn(v.t) + ' hours the machines do ' + nn(v.t) + '/' + nn(v.T) + ' of the job, so ' + nn(v.T - v.t) + '/' + nn(v.T) + ' is left.', 4), S('Machine-hours to do the whole job', v.n + ' × ' + v.T, v.n * v.T, 'The whole job is ' + nn(v.n) + ' machines × ' + nn(v.T) + ' hours.'), S('Machine-hours still needed', 'fraction left × whole job', left * v.n * v.T, nn(left) + ' × ' + nn(v.n * v.T) + '.', 3), S('Further hours with ' + tot + ' machines', 'machine-hours ÷ ' + tot, further, nn(left * v.n * v.T) + ' ÷ ' + nn(tot) + '.')],
      final: nn(further) + ' further hours.', work: W('Left = ' + nn(v.T - v.t) + '/' + nn(v.T) + ' of the job. Whole job = ' + nn(v.n * v.T) + ' machine-hours.', 'Still needed = ' + nn(left * v.n * v.T) + ' machine-hours.', 'With ' + nn(tot) + ' machines: ' + nn(left * v.n * v.T) + ' ÷ ' + nn(tot) + ' = <b>' + nn(further) + ' hours</b>.'), ans: further }; } });

  reg({ id: 'prop-inv1', tool: 'prop', name: 'Inverse: how much x increases',
    re: /^y is inversely proportional to x\. When x\s*=\s*(\d+),\s*y\s*=\s*(\d+)\. If y is reduced to (\d+), by how much does x increase/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), c: N(m[3]) }; },
    gen: function () { var a = ri(2, 6), c = ri(2, 5), f = ri(2, 5); return { a: a, b: c * f, c: c }; },
    text: function (v) { return 'y is inversely proportional to x. When x=' + v.a + ', y=' + v.b + '. If y is reduced to ' + v.c + ', by how much does x increase?'; },
    ask: 'By how much does x increase?', facts: '<b>Inverse proportion:</b> y = k ÷ x, so x × y is always the same number k.',
    solve: function (v) { var k = v.a * v.b, x2 = k / v.c, inc = x2 - v.a; return {
      given: ['y is inversely proportional to x', 'x = ' + v.a + ' gives y = ' + v.b, 'y is reduced to ' + v.c, 'by how much does x increase?'],
      steps: [S('The constant k in xy = k', v.a + ' × ' + v.b, k, 'k = x × y = ' + nn(v.a) + ' × ' + nn(v.b) + '.'), S('The new x when y = ' + v.c, 'k ÷ ' + v.c, x2, nn(k) + ' ÷ ' + nn(v.c) + '.'), S('The increase in x', 'new x − old x', inc, nn(x2) + ' − ' + nn(v.a) + '.')],
      final: 'x increases by ' + nn(inc) + '.', work: W('k = ' + nn(v.a) + ' × ' + nn(v.b) + ' = ' + nn(k) + '. New x = ' + nn(k) + ' ÷ ' + nn(v.c) + ' = ' + nn(x2) + '.', 'Increase = ' + nn(x2) + ' − ' + nn(v.a) + ' = <b>' + nn(inc) + '</b>.'), ans: inc }; } });

  reg({ id: 'prop-inv2', tool: 'prop', name: 'Inverse: y ∝ 1/x², find y',
    re: /^y is inversely proportional to x²\. When x\s*=\s*(\d+),\s*y\s*=\s*(\d+)\. Find y when x\s*=\s*(\d+)\.?$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), c: N(m[3]) }; },
    gen: function () { var a = ri(2, 5), m = ri(2, 4), c = a * m; return { a: a, b: ri(1, 4) * m * m, c: c }; },
    text: function (v) { return 'y is inversely proportional to x². When x=' + v.a + ', y=' + v.b + '. Find y when x=' + v.c + '.'; },
    ask: 'Find y.', facts: '<b>y ∝ 1/x²:</b> y = k ÷ x², so x² × y = k. Square x first.',
    solve: function (v) { var k = v.a * v.a * v.b, y = k / (v.c * v.c); return {
      given: ['y is inversely proportional to x²', 'x = ' + v.a + ' gives y = ' + v.b, 'find y when x = ' + v.c],
      steps: [S('The constant k in x²y = k', v.a + '² × ' + v.b, k, 'k = x² × y = ' + nn(v.a * v.a) + ' × ' + nn(v.b) + '.'), S('x² when x = ' + v.c, v.c + '²', v.c * v.c, nn(v.c) + ' × ' + nn(v.c) + '.'), S('y', 'k ÷ x²', y, nn(k) + ' ÷ ' + nn(v.c * v.c) + '.')],
      final: 'y = ' + nn(y) + '.', work: W('k = ' + nn(v.a * v.a) + ' × ' + nn(v.b) + ' = ' + nn(k) + '.', 'y = ' + nn(k) + ' ÷ ' + nn(v.c * v.c) + ' = <b>' + nn(y) + '</b>.'), ans: y }; } });

  reg({ id: 'prop-inv2b', tool: 'prop', name: 'Inverse: y ∝ 1/x², find the new x',
    re: /^y is inversely proportional to x²\. The value of y falls from (\d+) to (\d+)\. If the original positive x is (\d+), find the new x/i,
    get: function (m) { return { b: N(m[1]), c: N(m[2]), a: N(m[3]) }; },
    gen: function () { var a = ri(2, 5), m = ri(2, 4), c = ri(1, 5); return { a: a, b: c * m * m, c: c }; },
    text: function (v) { return 'y is inversely proportional to x². The value of y falls from ' + v.b + ' to ' + v.c + '. If the original positive x is ' + v.a + ', find the new x.'; },
    ask: 'Find the new x.', facts: '<b>y ∝ 1/x²:</b> x²y is constant. A smaller y needs a bigger x²; take the square root at the end.',
    solve: function (v) { var k = v.a * v.a * v.b, x2 = k / v.c, x = Math.round(Math.sqrt(x2) * 1e6) / 1e6; return {
      given: ['y is inversely proportional to x²', 'y falls from ' + v.b + ' to ' + v.c, 'the original positive x is ' + v.a, 'find the new x'],
      steps: [S('The constant k in x²y = k', v.a + '² × ' + v.b, k, 'k = ' + nn(v.a * v.a) + ' × ' + nn(v.b) + '.'), S('The new x²', 'k ÷ ' + v.c, x2, nn(k) + ' ÷ ' + nn(v.c) + '.'), S('The new x', 'the positive square root', x, 'Find the positive number whose square is ' + nn(x2) + '.')],
      final: 'The new x is ' + nn(x) + '.', work: W('k = ' + nn(v.a * v.a) + ' × ' + nn(v.b) + ' = ' + nn(k) + '.', 'New x² = ' + nn(k) + ' ÷ ' + nn(v.c) + ' = ' + nn(x2) + ', so new x = <b>' + nn(x) + '</b>.'), ans: x }; } });

  /* ================= Congruence, similarity and scale (s2-congruence-similarity) ================= */
  var SGN = function (s) { return s === '-' || s === '−' ? -1 : 1; };
  reg({ id: 'cong-perimdiff', tool: 'cong', name: 'Similar triangles: perimeters differ',
    re: /^Two similar triangles have corresponding sides (\d+) cm and (\d+) cm\. Their perimeters differ by (\d+) cm\. Find the smaller perimeter/i,
    get: function (m) { return N(m[2]) > N(m[1]) ? { a: N(m[1]), b: N(m[2]), d: N(m[3]) } : null; },
    gen: function () { var a = ri(2, 6), k = ri(2, 4); return { a: a, b: a * k, d: (k - 1) * ri(5, 14) }; },
    text: function (v) { return 'Two similar triangles have corresponding sides ' + v.a + ' cm and ' + v.b + ' cm. Their perimeters differ by ' + v.d + ' cm. Find the smaller perimeter.'; },
    ask: 'Find the smaller perimeter.', facts: '<b>Similar shapes:</b> lengths (including perimeters) are in the same ratio as the corresponding sides. Perimeter of the larger = k × perimeter of the smaller.',
    solve: function (v) { var k = v.b / v.a, P = v.d / (k - 1); return {
      given: ['two similar triangles, corresponding sides ' + v.a + ' cm and ' + v.b + ' cm', 'the perimeters differ by ' + v.d + ' cm', 'find the smaller perimeter'],
      steps: [S('Length scale factor k', v.b + ' ÷ ' + v.a, k, 'k = ' + nn(v.b) + ' ÷ ' + nn(v.a) + '.'), S('How many times the smaller perimeter is the difference?', 'k − 1', k - 1, 'Larger = k × smaller, so the difference = (k − 1) × smaller.'), S('The smaller perimeter (cm)', 'difference ÷ (k − 1)', P, nn(v.d) + ' ÷ ' + nn(k - 1) + '.')],
      final: 'The smaller perimeter is ' + nn(P) + ' cm.', work: W('k = ' + nn(v.b) + ' ÷ ' + nn(v.a) + ' = ' + nn(k) + '. Difference = (k − 1) × smaller = ' + nn(k - 1) + ' × smaller.', 'Smaller = ' + nn(v.d) + ' ÷ ' + nn(k - 1) + ' = <b>' + nn(P) + ' cm</b>.'), ans: P }; } });

  reg({ id: 'cong-recarea', tool: 'cong', name: 'Similar rectangles: side from areas',
    re: /^Similar rectangles have areas (\d+) and (\d+) cm²\. A side of the smaller rectangle is (\d+) cm\. Find the corresponding larger side/i,
    get: function (m) { return N(m[2]) > N(m[1]) ? { a1: N(m[1]), a2: N(m[2]), s: N(m[3]) } : null; },
    gen: function () { var p = ri(1, 4), q = p + ri(1, 3), g = ri(1, 4); return { a1: g * p * p, a2: g * q * q, s: ri(2, 9) * p }; },
    text: function (v) { return 'Similar rectangles have areas ' + v.a1 + ' and ' + v.a2 + ' cm². A side of the smaller rectangle is ' + v.s + ' cm. Find the corresponding larger side.'; },
    ask: 'Find the larger side.', facts: '<b>Area and length scale factors:</b> area scale factor = (length scale factor)², so the length scale factor is the square root of the area ratio.',
    solve: function (v) { var ra = v.a2 / v.a1, k = Math.sqrt(ra), L = k * v.s; return {
      given: ['similar rectangles with areas ' + v.a1 + ' and ' + v.a2 + ' cm²', 'a side of the smaller is ' + v.s + ' cm', 'find the corresponding larger side'],
      steps: [S('Area scale factor', v.a2 + ' ÷ ' + v.a1, ra, nn(v.a2) + ' ÷ ' + nn(v.a1) + '.'), S('Length scale factor', 'the square root of the area scale factor', k, 'k² = ' + nn(ra) + ', so k = √' + nn(ra) + '.'), S('The larger side (cm)', v.s + ' × k', L, nn(v.s) + ' × ' + nn(k) + '.')],
      final: 'The larger side is ' + nn(L) + ' cm.', work: W('Area factor = ' + nn(v.a2) + ' ÷ ' + nn(v.a1) + ' = ' + nn(ra) + '. Length factor = √' + nn(ra) + ' = ' + nn(k) + '.', 'Larger side = ' + nn(v.s) + ' × ' + nn(k) + ' = <b>' + nn(L) + ' cm</b>.'), ans: L }; } });

  reg({ id: 'cong-mappark', tool: 'cong', name: 'Map: a park’s real area',
    re: /^A map scale is 1:(\d+)\. A rectangular park is (\d+) cm by (\d+) cm on the map\. Find its real area in hectares/i,
    get: function (m) { return { n: N(m[1]), a: N(m[2]), b: N(m[3]) }; },
    gen: function () { return { n: ri(2, 6) * 10000, a: ri(2, 6), b: ri(2, 5) }; },
    text: function (v) { return 'A map scale is 1:' + v.n + '. A rectangular park is ' + v.a + ' cm by ' + v.b + ' cm on the map. Find its real area in hectares (1 hectare = 10 000 m²).'; },
    ask: 'Find the real area in hectares.', facts: '<b>Map scales:</b> 1:n means 1 cm on the map is n cm in real life. 100 cm = 1 m, and 1 hectare = 10 000 m².',
    solve: function (v) { var L = v.a * v.n / 100, B = v.b * v.n / 100, A = L * B, ha = A / 10000; return {
      given: ['map scale 1:' + v.n, 'the park is ' + v.a + ' cm by ' + v.b + ' cm on the map', 'real area in hectares?'],
      steps: [S('Real length (m)', v.a + ' × ' + v.n + ' cm ÷ 100', L, nn(v.a) + ' × ' + nn(v.n) + ' = ' + nn(v.a * v.n) + ' cm = ' + nn(L) + ' m.'), S('Real width (m)', v.b + ' × ' + v.n + ' cm ÷ 100', B, nn(v.b) + ' × ' + nn(v.n) + ' = ' + nn(v.b * v.n) + ' cm = ' + nn(B) + ' m.'), S('Real area (m²)', 'length × width', A, nn(L) + ' × ' + nn(B) + '.'), S('Real area (hectares)', 'm² ÷ 10 000', ha, nn(A) + ' ÷ 10 000.')],
      final: nn(ha) + ' hectares.', work: W('Real length = ' + nn(L) + ' m, real width = ' + nn(B) + ' m.', 'Area = ' + nn(L) + ' × ' + nn(B) + ' = ' + nn(A) + ' m² = <b>' + nn(ha) + ' hectares</b>.'), ans: ha }; } });

  reg({ id: 'cong-maplake', tool: 'cong', name: 'Map: a lake’s real area',
    re: /^A route is (\d+) km long\. It measures (\d+) cm on a map\. A lake occupies (\d+) cm² on the same map\. Find the lake.s real area in km²/i,
    get: function (m) { return { R: N(m[1]), r: N(m[2]), A: N(m[3]) }; },
    gen: function () { var r = ri(2, 6), f = ri(2, 6); return { R: r * f, r: r, A: ri(2, 6) }; },
    text: function (v) { return 'A route is ' + v.R + ' km long. It measures ' + v.r + ' cm on a map. A lake occupies ' + v.A + ' cm² on the same map. Find the lake’s real area in km².'; },
    ask: 'Find the real area in km².', facts: '<b>Scale for areas:</b> if 1 cm stands for f km, then 1 cm² stands for f² km².',
    solve: function (v) { var f = v.R / v.r, ar = f * f, A = v.A * ar; return {
      given: ['a ' + v.R + ' km route measures ' + v.r + ' cm on the map', 'a lake covers ' + v.A + ' cm² on the map', 'real area in km²?'],
      steps: [S('Real km for 1 cm on the map', v.R + ' ÷ ' + v.r, f, nn(v.R) + ' ÷ ' + nn(v.r) + '.'), S('Real km² for 1 cm² on the map', 'f × f', ar, 'Square the length scale: ' + nn(f) + ' × ' + nn(f) + '.'), S('The lake’s real area (km²)', v.A + ' × (km² per cm²)', A, nn(v.A) + ' × ' + nn(ar) + '.')],
      final: 'The lake covers ' + nn(A) + ' km².', work: W('1 cm = ' + nn(f) + ' km, so 1 cm² = ' + nn(ar) + ' km².', 'Area = ' + nn(v.A) + ' × ' + nn(ar) + ' = <b>' + nn(A) + ' km²</b>.'), ans: A }; } });

  reg({ id: 'cong-angle', tool: 'cong', name: 'Congruent triangles: an angle',
    re: /^Triangles ABC and PQR are congruent in that order\. Angle A\s*=\s*(\d+)° and angle Q\s*=\s*(\d+)°\. Find angle R/i,
    get: function (m) { return N(m[1]) + N(m[2]) < 180 ? { a: N(m[1]), q: N(m[2]) } : null; },
    gen: function () { return { a: ri(25, 80), q: ri(35, 75) }; },
    text: function (v) { return 'Triangles ABC and PQR are congruent in that order. Angle A=' + v.a + '° and angle Q=' + v.q + '°. Find angle R.'; },
    ask: 'Find angle R.', facts: '<b>Congruent in that order:</b> A matches P, B matches Q, C matches R, and matching angles are equal. The angles of a triangle add up to 180°.',
    solve: function (v) { var c = 180 - v.a - v.q; return {
      given: ['triangle ABC is congruent to triangle PQR in that order', 'angle A = ' + v.a + '°, angle Q = ' + v.q + '°', 'find angle R'],
      steps: [S('Angle B (matches Q)', 'B corresponds to Q', v.q, 'A→P, B→Q, C→R, so angle B = angle Q = ' + nn(v.q) + '°.'), S('Angle C in triangle ABC', '180° − A − B', c, '180 − ' + nn(v.a) + ' − ' + nn(v.q) + '.'), S('Angle R (matches C)', 'R corresponds to C', c, 'C→R, so angle R = angle C.')],
      final: 'Angle R = ' + nn(c) + '°.', work: W('B matches Q, so angle B = ' + nn(v.q) + '°. Angle C = 180 − ' + nn(v.a) + ' − ' + nn(v.q) + ' = ' + nn(c) + '°.', 'R matches C, so angle R = <b>' + nn(c) + '°</b>.'), ans: c }; } });

  reg({ id: 'cong-modelarea', tool: 'cong', name: 'Similar models: perimeter from area',
    re: /^A model has an area (\d+) times that of a similar small model\. Its perimeter exceeds the small model.s perimeter by (\d+(?:\.\d+)?) cm\. Find the small model.s perimeter/i,
    get: function (m) { var r = Math.sqrt(N(m[1])); return Math.abs(r - Math.round(r)) < 1e-9 && r > 1 ? { k2: N(m[1]), d: N(m[2]) } : null; },
    gen: function () { var k = ri(2, 6); return { k2: k * k, d: (k - 1) * ri(1, 6) }; },
    text: function (v) { return 'A model has an area ' + v.k2 + ' times that of a similar small model. Its perimeter exceeds the small model’s perimeter by ' + v.d + ' cm. Find the small model’s perimeter.'; },
    ask: 'Find the small perimeter.', facts: '<b>Area and perimeter:</b> area scale factor = k², so the length (perimeter) scale factor is k = the square root of the area factor.',
    solve: function (v) { var k = Math.sqrt(v.k2), P = v.d / (k - 1); return {
      given: ['the model’s area is ' + v.k2 + ' times the small model’s', 'its perimeter is ' + v.d + ' cm longer', 'find the small model’s perimeter'],
      steps: [S('Length scale factor k', 'the square root of ' + v.k2, k, 'k² = ' + nn(v.k2) + ', so k = √' + nn(v.k2) + '.'), S('The difference as a multiple of the small perimeter', 'k − 1', k - 1, 'Large = k × small, so large − small = (k − 1) × small.'), S('The small perimeter (cm)', 'difference ÷ (k − 1)', P, nn(v.d) + ' ÷ ' + nn(k - 1) + '.')],
      final: 'The small perimeter is ' + nn(P) + ' cm.', work: W('k = √' + nn(v.k2) + ' = ' + nn(k) + '. Difference = (k − 1) × small = ' + nn(k - 1) + ' × small.', 'Small = ' + nn(v.d) + ' ÷ ' + nn(k - 1) + ' = <b>' + nn(P) + ' cm</b>.'), ans: P }; } });

  reg({ id: 'cong-photo', tool: 'cong', name: 'Scale factors in two stages',
    re: /^A photo is enlarged by scale factor (\d+), then reduced so its final width is (\d+) times its original width\. Find the second length scale factor\.?(?: Give your answer to (\d) decimal places?\.?)?/i,
    get: function (m) { return { f: N(m[1]), w: N(m[2]), dp: m[3] ? N(m[3]) : 0 }; },
    gen: function () { var w = ri(2, 6), f = pick([w * 2, w * 3, ri(8, 24)]); return { f: f, w: w, dp: (w / f) * 1000 % 1 === 0 && w / f * 2 === Math.round(w / f * 2) ? 0 : 3 }; },
    text: function (v) { return 'A photo is enlarged by scale factor ' + v.f + ', then reduced so its final width is ' + v.w + ' times its original width. Find the second length scale factor.' + (v.dp ? ' Give your answer to ' + v.dp + ' decimal places.' : ''); },
    ask: 'Find the second scale factor.', facts: '<b>Two scale factors multiply:</b> first factor × second factor = overall factor.',
    solve: function (v) { var k = v.w / v.f; return {
      given: ['enlarged by scale factor ' + v.f, 'then reduced', 'the final width is ' + v.w + ' times the original', 'find the second scale factor'],
      steps: [S('The overall scale factor', 'final width ÷ original width', v.w, 'The final width is ' + nn(v.w) + ' times the original, so overall = ' + nn(v.w) + '.'), S('The second scale factor', 'overall ÷ first factor', k, 'first × second = overall, so second = ' + nn(v.w) + ' ÷ ' + nn(v.f) + '.', v.dp || 4)],
      final: 'The second scale factor is ' + nn(Math.round(k * Math.pow(10, v.dp || 4)) / Math.pow(10, v.dp || 4)) + '.', work: W('first × second = overall: ' + nn(v.f) + ' × second = ' + nn(v.w) + '.', 'Second = ' + nn(v.w) + ' ÷ ' + nn(v.f) + ' = <b>' + nn(Math.round(k * Math.pow(10, v.dp || 4)) / Math.pow(10, v.dp || 4)) + '</b>.'), ans: k }; } });

  reg({ id: 'cong-xperim', tool: 'cong', name: 'Congruent triangles: find x, then the perimeter',
    re: /^Triangles ABC and DEF are congruent in that order\. AB\s*=\s*(\d+),\s*BC\s*=\s*(\d+),\s*CA\s*=\s*(\d+) cm\. DE\s*=\s*(\d+)x\s*([+-])\s*(\d+)\. Find x, then the perimeter of DEF/i,
    get: function (m) { var p = N(m[4]), q = SGN(m[5]) * N(m[6]), x = (N(m[1]) - q) / p; return p > 0 && x > 0 && Math.abs(x - Math.round(x)) < 1e-9 ? { ab: N(m[1]), bc: N(m[2]), ca: N(m[3]), p: p, q: q } : null; },
    gen: function () { var p = ri(2, 4), x = ri(2, 6), q = pick([-1, 1, -2, 2, 3]); return { ab: p * x + q, bc: ri(5, 11), ca: ri(5, 11), p: p, q: q }; },
    text: function (v) { return 'Triangles ABC and DEF are congruent in that order. AB=' + v.ab + ', BC=' + v.bc + ', CA=' + v.ca + ' cm. DE=' + v.p + 'x' + (v.q < 0 ? '−' : '+') + Math.abs(v.q) + '. Find x, then the perimeter of DEF. Enter the perimeter in cm.'; },
    ask: 'Find the perimeter of DEF (cm).', facts: '<b>Congruent in that order:</b> A→D, B→E, C→F, so AB = DE, BC = EF, CA = FD. Congruent triangles have equal perimeters.',
    solve: function (v) { var x = (v.ab - v.q) / v.p, P = v.ab + v.bc + v.ca; return {
      given: ['ABC and DEF are congruent in that order', 'AB = ' + v.ab + ', BC = ' + v.bc + ', CA = ' + v.ca + ' cm', 'DE = ' + v.p + 'x ' + (v.q < 0 ? '− ' : '+ ') + Math.abs(v.q), 'find x and the perimeter of DEF'],
      steps: [S('DE (matches AB)', 'A→D and B→E', v.ab, 'DE corresponds to AB, so DE = ' + nn(v.ab) + ' cm.'), S('The value of x', 'solve ' + v.p + 'x ' + (v.q < 0 ? '− ' : '+ ') + Math.abs(v.q) + ' = ' + v.ab, x, 'x = (' + nn(v.ab) + (v.q < 0 ? ' + ' : ' − ') + Math.abs(v.q) + ') ÷ ' + nn(v.p) + '.'), S('The perimeter of DEF (cm)', 'equal to the perimeter of ABC', P, nn(v.ab) + ' + ' + nn(v.bc) + ' + ' + nn(v.ca) + '.')],
      final: 'x = ' + nn(x) + ', perimeter = ' + nn(P) + ' cm.', work: W('DE = AB = ' + nn(v.ab) + ', so ' + v.p + 'x ' + (v.q < 0 ? '− ' : '+ ') + Math.abs(v.q) + ' = ' + nn(v.ab) + ' and x = ' + nn(x) + '.', 'Perimeter of DEF = ' + nn(v.ab) + ' + ' + nn(v.bc) + ' + ' + nn(v.ca) + ' = <b>' + nn(P) + ' cm</b>.'), ans: P, pr: 2 }; } });

  /* ================= Graphs of quadratic functions (s2-graphs-of-quadratic-functions) ================= */
  function qtxt(b, c) { return 'x²' + (b < 0 ? '−' : '+') + Math.abs(b) + 'x' + (c < 0 ? '−' : '+') + Math.abs(c); }
  reg({ id: 'qg-shift', tool: 'quad', name: 'Find y when x is a given amount more',
    re: /^For y\s*=\s*x²\s*([+-])\s*(\d+)x\s*([+-])\s*(\d+), find y when x is (\d+) greater than (\d+)/i,
    get: function (m) { return { b: SGN(m[1]) * N(m[2]), c: SGN(m[3]) * N(m[4]), d: N(m[5]), e: N(m[6]) }; },
    gen: function () { var b = -ri(2, 9), e = ri(2, 6); return { b: b, c: ri(3, 12), d: ri(2, 6), e: e }; },
    text: function (v) { return 'For y=' + qtxt(v.b, v.c) + ', find y when x is ' + v.d + ' greater than ' + v.e + '.'; },
    ask: 'Find y.', facts: '<b>Substitution:</b> work out the x-value first ("3 greater than 2" is 2 + 3), then put it into y = x² + bx + c, squaring before multiplying.',
    solve: function (v) { var x = v.e + v.d, y = x * x + v.b * x + v.c; return {
      given: ['y = ' + qtxt(v.b, v.c), 'x is ' + v.d + ' greater than ' + v.e, 'find y'],
      steps: [S('The value of x', v.e + ' + ' + v.d, x, nn(v.e) + ' + ' + nn(v.d) + '.'), S('x²', x + '²', x * x, nn(x) + ' × ' + nn(x) + '.'), S('bx', nn(v.b) + ' × ' + x, v.b * x, nn(v.b) + ' × ' + nn(x) + '.'), S('y = x² + bx + c', 'add the three parts', y, nn(x * x) + ' ' + (v.b * x < 0 ? '− ' : '+ ') + Math.abs(v.b * x) + ' ' + (v.c < 0 ? '− ' : '+ ') + Math.abs(v.c) + '.')],
      final: 'y = ' + nn(y) + '.', work: W('x = ' + nn(v.e) + ' + ' + nn(v.d) + ' = ' + nn(x) + '.', 'y = ' + nn(x * x) + ' ' + (v.b * x < 0 ? '− ' : '+ ') + Math.abs(v.b * x) + ' ' + (v.c < 0 ? '− ' : '+ ') + Math.abs(v.c) + ' = <b>' + nn(y) + '</b>.'), ans: y }; } });

  reg({ id: 'qg-through', tool: 'quad', name: 'Find b and c from two points',
    re: /^A parabola y\s*=\s*x²\s*\+\s*bx\s*\+\s*c passes through \(0,\s*(-?\d+)\) and \(1,\s*(-?\d+)\)\. Find its y-value at x\s*=\s*(-?\d+)/i,
    get: function (m) { return { p: N(m[1]), q: N(m[2]), r: N(m[3]) }; },
    gen: function () { var c = ri(2, 6), b = ri(1, 6); return { p: c, q: 1 + b + c, r: ri(2, 6) }; },
    text: function (v) { return 'A parabola y=x²+bx+c passes through (0,' + v.p + ') and (1,' + v.q + '). Find its y-value at x=' + v.r + '.'; },
    ask: 'Find y.', facts: '<b>Points on a graph:</b> putting x = 0 gives c; then putting x = 1 gives 1 + b + c, so b follows. Then substitute the new x.',
    solve: function (v) { var c = v.p, b = v.q - 1 - c, y = v.r * v.r + b * v.r + c; return {
      given: ['y = x² + bx + c', 'passes through (0, ' + v.p + ') and (1, ' + v.q + ')', 'find y when x = ' + v.r],
      steps: [S('c (the y-value when x = 0)', 'y = c at x = 0', c, 'Put x = 0: y = c, so c = ' + nn(v.p) + '.'), S('b', '1 + b + c = ' + v.q, b, 'At x = 1: 1 + b + ' + nn(c) + ' = ' + nn(v.q) + ', so b = ' + nn(v.q) + ' − 1 − ' + nn(c) + '.'), S('y when x = ' + v.r, v.r + '² + b×' + v.r + ' + c', y, nn(v.r * v.r) + ' + ' + nn(b * v.r) + ' + ' + nn(c) + '.')],
      final: 'y = ' + nn(y) + '.', work: W('c = ' + nn(c) + '. 1 + b + ' + nn(c) + ' = ' + nn(v.q) + ' gives b = ' + nn(b) + '.', 'y(' + nn(v.r) + ') = ' + nn(v.r * v.r) + ' + ' + nn(b * v.r) + ' + ' + nn(c) + ' = <b>' + nn(y) + '</b>.'), ans: y }; } });

  reg({ id: 'qg-samey', tool: 'quad', name: 'Same height: use the axis of symmetry',
    re: /^The graph y\s*=\s*x²\s*([+-])\s*(\d+)x\s*([+-])\s*(\d+) has the same height at x\s*=\s*(-?\d+) and x\s*=\s*q, where q\s*≠\s*(-?\d+)\. Find q/i,
    get: function (m) { return { b: SGN(m[1]) * N(m[2]), c: SGN(m[3]) * N(m[4]), a: N(m[5]) }; },
    gen: function () { return { b: -2 * ri(1, 5), c: ri(1, 9), a: -ri(2, 6) }; },
    text: function (v) { return 'The graph y=' + qtxt(v.b, v.c) + ' has the same height at x=' + (v.a < 0 ? '−' : '') + Math.abs(v.a) + ' and x=q, where q≠' + (v.a < 0 ? '−' : '') + Math.abs(v.a) + '. Find q.'; },
    ask: 'Find q.', facts: '<b>Symmetry:</b> a parabola is symmetrical about its turning point. For y = x² + bx + c the axis is x = −b ÷ 2, and two x-values at the same height are the same distance either side of it.',
    solve: function (v) { var ax = -v.b / 2, q = 2 * ax - v.a; return {
      given: ['y = ' + qtxt(v.b, v.c), 'same height at x = ' + v.a + ' and x = q', 'find q'],
      steps: [S('The axis of symmetry x =', '−b ÷ 2', ax, 'x = −(' + nn(v.b) + ') ÷ 2.'), S('Distance from x = ' + v.a + ' to the axis', 'axis − (' + nn(v.a) + ')', ax - v.a, nn(ax) + ' − (' + nn(v.a) + ').'), S('q', 'axis + that distance', q, nn(ax) + ' + ' + nn(ax - v.a) + '.')],
      final: 'q = ' + nn(q) + '.', work: W('Axis: x = −(' + nn(v.b) + ') ÷ 2 = ' + nn(ax) + '.', 'x = ' + nn(v.a) + ' is ' + nn(ax - v.a) + ' left of the axis, so q is ' + nn(ax - v.a) + ' to the right: q = ' + nn(ax) + ' + ' + nn(ax - v.a) + ' = <b>' + nn(q) + '</b>.'), ans: q }; },
    draw: function (svg, G, sa, v) { var ax = -v.b / 2, q = 2 * ax - v.a, f = function (x) { return x * x + v.b * x + v.c; };
      CH.plot(svg, f, Math.min(v.a, q) - 2, Math.max(v.a, q) + 2, { vx: [{ x: ax, t: 'axis x = ' + nn(ax), c: '#868e96' }], marks: [{ x: v.a, y: f(v.a), t: 'x = ' + nn(v.a), c: '#d6336c' }, { x: q, y: f(q), t: sa ? 'q = ' + nn(q) : 'q = ?', c: sa ? '#2f9e55' : '#d6336c' }], hy: [{ y: f(v.a), c: '#d6336c' }] }); } });

  reg({ id: 'qg-roots', tool: 'quad', name: 'Intercepts and the turning point',
    re: /^A quadratic graph has x-intercepts (-?\d+) and (-?\d+)\. Its turning point lies on x\s*=\s*h\. Find h, then find the distance from h to the smaller intercept/i,
    get: function (m) { return N(m[2]) > N(m[1]) ? { p: N(m[1]), q: N(m[2]) } : null; },
    gen: function () { var p = ri(-3, 5); return { p: p, q: p + 2 * ri(1, 5) }; },
    text: function (v) { return 'A quadratic graph has x-intercepts ' + v.p + ' and ' + v.q + '. Its turning point lies on x=h. Find h, then find the distance from h to the smaller intercept. Enter the distance.'; },
    ask: 'Find the distance.', facts: '<b>Turning point:</b> it lies exactly halfway between the two x-intercepts: h = (p + q) ÷ 2.',
    solve: function (v) { var h = (v.p + v.q) / 2, d = h - v.p; return {
      given: ['x-intercepts at ' + v.p + ' and ' + v.q, 'the turning point is on x = h', 'distance from h to the smaller intercept'],
      steps: [S('The sum of the intercepts', v.p + ' + ' + v.q, v.p + v.q, nn(v.p) + ' + ' + nn(v.q) + '.'), S('h, halfway between them', 'sum ÷ 2', h, nn(v.p + v.q) + ' ÷ 2.'), S('Distance from h to the smaller intercept', 'h − ' + v.p, d, nn(h) + ' − ' + nn(v.p) + '.')],
      final: 'h = ' + nn(h) + ' and the distance is ' + nn(d) + '.', work: W('h = (' + nn(v.p) + ' + ' + nn(v.q) + ') ÷ 2 = ' + nn(h) + '.', 'Distance = ' + nn(h) + ' − ' + nn(v.p) + ' = <b>' + nn(d) + '</b>.'), ans: d }; },
    draw: function (svg, G, sa, v) { var h = (v.p + v.q) / 2, f = function (x) { return (x - v.p) * (x - v.q); };
      CH.plot(svg, f, v.p - 2, v.q + 2, { vx: [{ x: h, t: sa ? 'h = ' + nn(h) : 'h = ?', c: sa ? '#2f9e55' : '#d6336c' }], marks: [{ x: v.p, y: 0, t: nn(v.p), c: '#d6336c' }, { x: v.q, y: 0, t: nn(v.q), c: '#d6336c' }] }); } });

  reg({ id: 'qg-shiftmin', tool: 'quad', name: 'Shift a graph: the new minimum',
    re: /^The graph y\s*=\s*(\d+)\(x\s*([+-])\s*(\d+)\)²\s*\+\s*(-?\d+) is shifted down by (\d+) units\. Find the new minimum y-value/i,
    get: function (m) { return { a: N(m[1]), h: -SGN(m[2]) * N(m[3]), k: N(m[4]), d: N(m[5]) }; },
    gen: function () { return { a: ri(2, 5), h: ri(1, 6), k: ri(1, 6), d: ri(4, 9) }; },
    text: function (v) { return 'The graph y=' + v.a + '(x' + (v.h > 0 ? '−' : '+') + Math.abs(v.h) + ')²+' + v.k + ' is shifted down by ' + v.d + ' units. Find the new minimum y-value.'; },
    ask: 'Find the new minimum.', facts: '<b>Vertex form:</b> y = a(x − h)² + k has its turning point at (h, k). The minimum value is k. Shifting down by d lowers k by d.',
    solve: function (v) { var m = v.k - v.d; return {
      given: ['y = ' + v.a + '(x ' + (v.h > 0 ? '− ' : '+ ') + Math.abs(v.h) + ')² + ' + v.k, 'shifted down by ' + v.d + ' units', 'the new minimum y-value'],
      steps: [S('The turning point is at x =', 'x − h = 0', v.h, 'The bracket is zero when x = ' + nn(v.h) + '.'), S('The original minimum y-value', 'the constant added: k', v.k, 'At the turning point the squared bracket is 0, so y = k = ' + nn(v.k) + '.'), S('The new minimum y-value', 'k − ' + v.d, m, nn(v.k) + ' − ' + nn(v.d) + '.')],
      final: 'The new minimum is ' + nn(m) + '.', work: W('Turning point (' + nn(v.h) + ', ' + nn(v.k) + '): minimum y = ' + nn(v.k) + '.', 'Down by ' + nn(v.d) + ': ' + nn(v.k) + ' − ' + nn(v.d) + ' = <b>' + nn(m) + '</b>.'), ans: m }; },
    draw: function (svg, G, sa, v) { var f = function (x) { return v.a * (x - v.h) * (x - v.h) + v.k; };
      CH.plot(svg, f, v.h - 3, v.h + 3, { fns: [{ f: function (x) { return f(x) - v.d; }, c: sa ? '#2f9e55' : '#ced4da' }], marks: [{ x: v.h, y: v.k, t: '(' + nn(v.h) + ', ' + nn(v.k) + ')', c: '#d6336c' }].concat(sa ? [{ x: v.h, y: v.k - v.d, t: 'min ' + nn(v.k - v.d), c: '#2f9e55' }] : []) }); } });

  reg({ id: 'qg-twox', tool: 'quad', name: 'Two x-values at the same y',
    re: /^For y\s*=\s*\(x\s*([+-])\s*(\d+)\)²\s*\+\s*(-?\d+), how far apart are the two x-values where y\s*=\s*(-?\d+)/i,
    get: function (m) { var s = N(m[4]) - N(m[3]), r = Math.sqrt(s); return s > 0 && Math.abs(r - Math.round(r)) < 1e-9 ? { h: -SGN(m[1]) * N(m[2]), k: N(m[3]), m: N(m[4]) } : null; },
    gen: function () { var r = ri(2, 7), k = ri(1, 6); return { h: ri(1, 6), k: k, m: k + r * r }; },
    text: function (v) { return 'For y=(x' + (v.h > 0 ? '−' : '+') + Math.abs(v.h) + ')²+' + v.k + ', how far apart are the two x-values where y=' + v.m + '?'; },
    ask: 'How far apart are they?', facts: '<b>Square root both sides:</b> (x − h)² = m − k gives x − h = ±√(m − k), two values the same distance either side of h.',
    solve: function (v) { var s = v.m - v.k, r = Math.sqrt(s); return {
      given: ['y = (x ' + (v.h > 0 ? '− ' : '+ ') + Math.abs(v.h) + ')² + ' + v.k, 'y = ' + v.m, 'the distance between the two x-values'],
      steps: [S('(x − h)² when y = ' + v.m, v.m + ' − ' + v.k, s, nn(v.m) + ' − ' + nn(v.k) + '.'), S('x − h = ± ...', 'the square root of ' + nn(s), r, 'The square root of ' + nn(s) + ' is ' + nn(r) + ', so x = h + ' + nn(r) + ' or h − ' + nn(r) + '.'), S('How far apart the two x-values are', '2 × the square root', 2 * r, '2 × ' + nn(r) + '.')],
      final: 'They are ' + nn(2 * r) + ' apart.', work: W('(x − ' + nn(v.h) + ')² = ' + nn(v.m) + ' − ' + nn(v.k) + ' = ' + nn(s) + ', so x − ' + nn(v.h) + ' = ±' + nn(r) + '.', 'The x-values are ' + nn(v.h - r) + ' and ' + nn(v.h + r) + ': <b>' + nn(2 * r) + ' apart</b>.'), ans: 2 * r }; },
    draw: function (svg, G, sa, v) { var f = function (x) { return (x - v.h) * (x - v.h) + v.k; }, r = Math.sqrt(v.m - v.k);
      CH.plot(svg, f, v.h - r - 1.5, v.h + r + 1.5, { hy: [{ y: v.m, t: 'y = ' + nn(v.m), c: '#d6336c' }], marks: [{ x: v.h - r, y: v.m, t: sa ? nn(v.h - r) : '?', c: '#d6336c' }, { x: v.h + r, y: v.m, t: sa ? nn(v.h + r) : '?', c: '#d6336c' }] }); } });

  reg({ id: 'qg-ball', tool: 'quad', name: 'A ball returns to the ground',
    re: /^A ball.s height is h\s*=\s*(\d+)\s*-\s*(\d+)\(u\s*-\s*(\d+)\)² metres, where u is time in seconds\. It starts at ground level at u\s*=\s*0\. At what later time does it return to ground level/i,
    get: function (m) { return Math.abs(N(m[1]) - N(m[2]) * N(m[3]) * N(m[3])) < 1e-9 ? { A: N(m[1]), a: N(m[2]), t: N(m[3]) } : null; },
    gen: function () { var a = ri(2, 5), t = ri(2, 6); return { A: a * t * t, a: a, t: t }; },
    text: function (v) { return 'A ball’s height is h=' + v.A + '−' + v.a + '(u−' + v.t + ')² metres, where u is time in seconds. It starts at ground level at u=0. At what later time does it return to ground level?'; },
    ask: 'Find the later time.', facts: '<b>Symmetry in time:</b> the ball is highest at u = t (the turning point). It leaves the ground at u = 0 and comes back the same time after the peak, at u = 2t.',
    solve: function (v) { var T = 2 * v.t; return {
      given: ['h = ' + v.A + ' − ' + v.a + '(u − ' + v.t + ')²', 'h = 0 at u = 0', 'the later time when h = 0'],
      steps: [S('The time of the highest point', 'where the bracket u − ' + v.t + ' is zero', v.t, 'h is largest when (u − ' + nn(v.t) + ')² = 0, so u = ' + nn(v.t) + '.'), S('Time from the start to the highest point', v.t + ' − 0', v.t, nn(v.t) + ' − 0.'), S('The later time it is on the ground again', 'the same time after the peak', T, nn(v.t) + ' + ' + nn(v.t) + '.')],
      final: 'It lands at u = ' + nn(T) + ' seconds.', work: W('The peak is at u = ' + nn(v.t) + ', which is ' + nn(v.t) + ' s after the start.', 'By symmetry it lands ' + nn(v.t) + ' s after the peak: u = <b>' + nn(T) + '</b>.'), ans: T }; },
    draw: function (svg, G, sa, v) { var f = function (u) { return v.A - v.a * (u - v.t) * (u - v.t); };
      CH.plot(svg, f, -0.5, 2 * v.t + 0.8, { vx: [{ x: v.t, t: 'peak u = ' + nn(v.t), c: '#868e96' }], marks: [{ x: 0, y: 0, t: 'start', c: '#d6336c' }, { x: 2 * v.t, y: 0, t: sa ? 'u = ' + nn(2 * v.t) : 'u = ?', c: sa ? '#2f9e55' : '#d6336c' }], ymin: -1 }); } });

  reg({ id: 'qg-fence', tool: 'quad', name: 'Fencing: the largest area',
    re: /^A rectangular enclosure uses (\d+) m of fencing for all four sides\. Its width is x m\. What is its maximum possible area in m²/i,
    get: function (m) { return N(m[1]) % 4 === 0 ? { P: N(m[1]) } : null; },
    gen: function () { return { P: 4 * ri(2, 14) }; },
    text: function (v) { return 'A rectangular enclosure uses ' + v.P + ' m of fencing for all four sides. Its width is x m. What is its maximum possible area in m²?'; },
    ask: 'Find the maximum area (m²).', facts: '<b>Maximum area:</b> with width x, the length is P ÷ 2 − x, so area = x(P ÷ 2 − x). This quadratic is largest halfway between its zeros x = 0 and x = P ÷ 2.',
    solve: function (v) { var half = v.P / 2, x = half / 2, A = x * (half - x); return {
      given: [v.P + ' m of fencing round four sides', 'width x m', 'the largest possible area'],
      steps: [S('Width + length (m)', 'half the fencing', half, nn(v.P) + ' ÷ 2.'), S('The width that makes the area greatest (m)', 'halfway between 0 and ' + nn(half), x, nn(half) + ' ÷ 2: area = x(' + nn(half) + ' − x) is largest midway between its zeros.'), S('The maximum area (m²)', 'x × (' + nn(half) + ' − x)', A, nn(x) + ' × ' + nn(half - x) + '.')],
      final: 'The maximum area is ' + nn(A) + ' m².', work: W('Width + length = ' + nn(half) + ' m, so area = x(' + nn(half) + ' − x).', 'Maximum at x = ' + nn(x) + ' (a square): area = ' + nn(x) + ' × ' + nn(half - x) + ' = <b>' + nn(A) + ' m²</b>.'), ans: A }; },
    draw: function (svg, G, sa, v) { var half = v.P / 2, f = function (x) { return x * (half - x); };
      CH.plot(svg, f, -1, half + 1, { vx: [{ x: half / 2, t: sa ? 'x = ' + nn(half / 2) : 'x = ?', c: sa ? '#2f9e55' : '#d6336c' }], marks: [{ x: half / 2, y: f(half / 2), t: sa ? 'max ' + nn(f(half / 2)) : 'max = ?', c: sa ? '#2f9e55' : '#d6336c' }], ymin: -1 }); } });

  /* ================= Applications of trigonometry (s2-applications-of-trigonometry) ================= */
  var DEG = Math.PI / 180, tn = function (a) { return Math.tan(a * DEG); }, sn = function (a) { return Math.sin(a * DEG); }, atn = function (x) { return Math.atan(x) / DEG; }, acs = function (x) { return Math.acos(x) / DEG; };
  var TAIL = '(?: Give your answer to (\\d) decimal places?\\.?)?', dpt = function (v) { return v.dp ? ' Give your answer to ' + v.dp + ' decimal places.' : ''; };
  function fin(x, dp) { return nn(dp ? Math.round(x * Math.pow(10, dp)) / Math.pow(10, dp) : Math.round(x * 1000) / 1000); }
  function trigRe(s) { return new RegExp('^' + s + TAIL + '$', 'i'); }
  var AN = '(\\d+(?:\\.\\d+)?)';

  reg({ id: 'ta-eye', tool: 'trig', name: 'Tower height from eye level',
    re: trigRe('An observer.s eye is ' + AN + ' m above level ground and ' + AN + ' m horizontally from a tower\\. The angle of elevation to the top is ' + AN + '°\\. Find the tower.s height in metres\\.'),
    get: function (m) { return { e: N(m[1]), d: N(m[2]), a: N(m[3]), dp: m[4] ? N(m[4]) : 0 }; },
    gen: function () { return { e: ri(1, 4), d: pick([6, 8, 10, 12, 15, 20]), a: ri(20, 60), dp: 3 }; },
    text: function (v) { return 'An observer’s eye is ' + v.e + ' m above level ground and ' + v.d + ' m horizontally from a tower. The angle of elevation to the top is ' + v.a + '°. Find the tower’s height in metres.' + dpt(v); },
    ask: 'Find the tower’s height (m).', facts: '<b>Angle of elevation:</b> measured up from the horizontal at the eye. tan θ = opposite ÷ adjacent, so the height above eye level = horizontal distance × tan θ. Then add the eye height.',
    solve: function (v) { var t = tn(v.a), up = v.d * t, h = v.e + up; return {
      given: ['eye ' + v.e + ' m above the ground, ' + v.d + ' m from the tower', 'angle of elevation to the top = ' + v.a + '°', 'find the height of the tower'],
      steps: [S('tan ' + v.a + '° (4 d.p.)', 'use your calculator in degrees', t, 'tan ' + nn(v.a) + '° = ' + nn(Math.round(t * 1e4) / 1e4) + '.', 4), S('Height of the top above eye level (m)', v.d + ' × tan ' + v.a + '°', up, 'opposite = adjacent × tan: ' + nn(v.d) + ' × ' + nn(Math.round(t * 1e4) / 1e4) + '.', 3), S('Height of the tower (m)', 'add the eye height ' + v.e + ' m', h, nn(Math.round(up * 1e3) / 1e3) + ' + ' + nn(v.e) + '.', 3)],
      final: 'The tower is ' + fin(h, v.dp) + ' m tall.', work: W('tan ' + nn(v.a) + '° = ' + nn(Math.round(t * 1e4) / 1e4) + '. Above eye level: ' + nn(v.d) + ' × tan ' + nn(v.a) + '° = ' + nn(Math.round(up * 1e3) / 1e3) + ' m.', 'Height = ' + nn(Math.round(up * 1e3) / 1e3) + ' + ' + nn(v.e) + ' = <b>' + fin(h, v.dp) + ' m</b>.'), ans: h }; } });

  reg({ id: 'ta-closer', tool: 'trig', name: 'A new angle after moving closer',
    re: trigRe('A tower is ' + AN + ' m tall\\. At ground point P its top has elevation angle ' + AN + '°\\. Point Q is ' + AN + ' m closer to the base along the same straight line\\. Find the elevation angle at Q, in degrees\\.'),
    get: function (m) { return { H: N(m[1]), a: N(m[2]), c: N(m[3]), dp: m[4] ? N(m[4]) : 0 }; },
    gen: function () { var H = ri(6, 20); return { H: H, a: ri(20, 45), c: ri(2, 4), dp: 3 }; },
    text: function (v) { return 'A tower is ' + v.H + ' m tall. At ground point P its top has elevation angle ' + v.a + '°. Point Q is ' + v.c + ' m closer to the base along the same straight line. Find the elevation angle at Q, in degrees.' + dpt(v); },
    ask: 'Find the angle at Q (°).', facts: '<b>Two viewpoints:</b> use the first angle to find how far P is from the base (adjacent = opposite ÷ tan), move closer, then use tan θ = opposite ÷ adjacent and the inverse tan for the new angle.',
    solve: function (v) { var dP = v.H / tn(v.a), dQ = dP - v.c, r = v.H / dQ, ang = atn(r); return {
      given: ['the tower is ' + v.H + ' m tall', 'from P the elevation is ' + v.a + '°', 'Q is ' + v.c + ' m closer to the base', 'the elevation angle at Q?'],
      steps: [S('Distance from P to the base (m)', v.H + ' ÷ tan ' + v.a + '°', dP, 'adjacent = opposite ÷ tan: ' + nn(v.H) + ' ÷ tan ' + nn(v.a) + '°.', 3), S('Distance from Q to the base (m)', 'P’s distance − ' + v.c, dQ, nn(Math.round(dP * 1e3) / 1e3) + ' − ' + nn(v.c) + '.', 3), S('tan of the angle at Q (4 d.p.)', v.H + ' ÷ distance from Q', r, 'tan = opposite ÷ adjacent = ' + nn(v.H) + ' ÷ ' + nn(Math.round(dQ * 1e3) / 1e3) + '.', 4), S('The angle at Q (°)', 'inverse tan', ang, 'angle = tan⁻¹(' + nn(Math.round(r * 1e4) / 1e4) + ').', 3)],
      final: 'The angle at Q is ' + fin(ang, v.dp) + '°.', work: W('PB = ' + nn(v.H) + ' ÷ tan ' + nn(v.a) + '° = ' + nn(Math.round(dP * 1e3) / 1e3) + ' m. QB = ' + nn(Math.round(dQ * 1e3) / 1e3) + ' m.', 'tan Q = ' + nn(v.H) + ' ÷ ' + nn(Math.round(dQ * 1e3) / 1e3) + ', so Q = <b>' + fin(ang, v.dp) + '°</b>.'), ans: ang }; } });

  reg({ id: 'ta-depr', tool: 'trig', name: 'A car moves away (depression)',
    re: trigRe('A balcony is ' + AN + ' m above level ground\\. A car is seen at angle of depression ' + AN + '°\\. It moves ' + AN + ' m farther away in the same straight direction\\. Find its new horizontal distance from the point directly below the balcony\\.'),
    get: function (m) { return { H: N(m[1]), a: N(m[2]), c: N(m[3]), dp: m[4] ? N(m[4]) : 0 }; },
    gen: function () { return { H: ri(6, 20), a: ri(20, 45), c: ri(2, 5), dp: 3 }; },
    text: function (v) { return 'A balcony is ' + v.H + ' m above level ground. A car is seen at angle of depression ' + v.a + '°. It moves ' + v.c + ' m farther away in the same straight direction. Find its new horizontal distance from the point directly below the balcony.' + dpt(v); },
    ask: 'Find the new distance (m).', facts: '<b>Angle of depression:</b> measured DOWN from the horizontal, so it equals the angle of elevation from the car up to the balcony (alternate angles). tan = height ÷ distance.',
    solve: function (v) { var d0 = v.H / tn(v.a), d1 = d0 + v.c; return {
      given: ['the balcony is ' + v.H + ' m above the ground', 'the angle of depression to the car is ' + v.a + '°', 'the car moves ' + v.c + ' m farther away', 'its new horizontal distance'],
      steps: [S('Angle of elevation from the car to the balcony (°)', 'alternate angles', v.a, 'The angle of depression equals the angle of elevation from the car: ' + nn(v.a) + '°.'), S('The first horizontal distance (m)', v.H + ' ÷ tan ' + v.a + '°', d0, 'adjacent = opposite ÷ tan: ' + nn(v.H) + ' ÷ tan ' + nn(v.a) + '°.', 3), S('The new horizontal distance (m)', 'add ' + v.c + ' m', d1, nn(Math.round(d0 * 1e3) / 1e3) + ' + ' + nn(v.c) + '.', 3)],
      final: 'The new distance is ' + fin(d1, v.dp) + ' m.', work: W('Elevation from the car = ' + nn(v.a) + '°. Distance = ' + nn(v.H) + ' ÷ tan ' + nn(v.a) + '° = ' + nn(Math.round(d0 * 1e3) / 1e3) + ' m.', 'New distance = ' + nn(Math.round(d0 * 1e3) / 1e3) + ' + ' + nn(v.c) + ' = <b>' + fin(d1, v.dp) + ' m</b>.'), ans: d1 }; } });

  reg({ id: 'ta-pole', tool: 'trig', name: 'Pole on a building: difference of angles',
    re: trigRe('A ' + AN + ' m pole stands on a ' + AN + ' m building\\. An observer on level ground is ' + AN + ' m from the building\\. Find the difference between the elevation angles to the pole.s top and bottom, in degrees\\.'),
    get: function (m) { return { p: N(m[1]), b: N(m[2]), d: N(m[3]), dp: m[4] ? N(m[4]) : 0 }; },
    gen: function () { return { p: ri(6, 20), b: ri(4, 14), d: ri(5, 20), dp: 3 }; },
    text: function (v) { return 'A ' + v.p + ' m pole stands on a ' + v.b + ' m building. An observer on level ground is ' + v.d + ' m from the building. Find the difference between the elevation angles to the pole’s top and bottom, in degrees.' + dpt(v); },
    ask: 'Find the difference (°).', facts: '<b>Two angles from one spot:</b> the bottom of the pole is at the roof height b, the top at b + p. Find each angle with tan⁻¹(height ÷ distance) and subtract.',
    solve: function (v) { var a1 = atn(v.b / v.d), a2 = atn((v.b + v.p) / v.d); return {
      given: ['the pole is ' + v.p + ' m, on a building ' + v.b + ' m high', 'the observer is ' + v.d + ' m from the building', 'the angle of elevation to the top minus the angle to the bottom'],
      steps: [S('Elevation angle to the bottom of the pole (°)', 'tan⁻¹(' + v.b + ' ÷ ' + v.d + ')', a1, 'tan = opposite ÷ adjacent = ' + nn(v.b) + ' ÷ ' + nn(v.d) + '.', 3), S('Height of the top above the ground (m)', v.b + ' + ' + v.p, v.b + v.p, 'The top is at ' + nn(v.b) + ' + ' + nn(v.p) + '.'), S('Elevation angle to the top of the pole (°)', 'tan⁻¹(' + (v.b + v.p) + ' ÷ ' + v.d + ')', a2, 'tan = ' + nn(v.b + v.p) + ' ÷ ' + nn(v.d) + '.', 3), S('The difference of the angles (°)', 'top angle − bottom angle', a2 - a1, nn(Math.round(a2 * 1e3) / 1e3) + ' − ' + nn(Math.round(a1 * 1e3) / 1e3) + '.', 3)],
      final: 'The difference is ' + fin(a2 - a1, v.dp) + '°.', work: W('Bottom: tan⁻¹(' + nn(v.b) + '/' + nn(v.d) + ') = ' + nn(Math.round(a1 * 1e3) / 1e3) + '°. Top: tan⁻¹(' + nn(v.b + v.p) + '/' + nn(v.d) + ') = ' + nn(Math.round(a2 * 1e3) / 1e3) + '°.', 'Difference = <b>' + fin(a2 - a1, v.dp) + '°</b>.'), ans: a2 - a1 }; } });

  reg({ id: 'ta-kite', tool: 'trig', name: 'Kite string: height above ground',
    re: trigRe('A kite.s taut string is ' + AN + ' m long and makes ' + AN + '° with horizontal ground\\. The string is held ' + AN + ' m above ground\\. Find the kite.s height above ground\\.'),
    get: function (m) { return { L: N(m[1]), a: N(m[2]), e: N(m[3]), dp: m[4] ? N(m[4]) : 0 }; },
    gen: function () { return { L: ri(6, 30), a: ri(20, 60), e: ri(1, 5), dp: 3 }; },
    text: function (v) { return 'A kite’s taut string is ' + v.L + ' m long and makes ' + v.a + '° with horizontal ground. The string is held ' + v.e + ' m above ground. Find the kite’s height above ground.' + dpt(v); },
    ask: 'Find the height (m).', facts: '<b>Height from a slanted string:</b> the string is the hypotenuse, so the rise = length × sin θ. The string starts at the hand, so add the hand height.',
    solve: function (v) { var s = sn(v.a), up = v.L * s, h = up + v.e; return {
      given: ['taut string ' + v.L + ' m long, ' + v.a + '° to the ground', 'held ' + v.e + ' m above the ground', 'the kite’s height above the ground'],
      steps: [S('sin ' + v.a + '° (4 d.p.)', 'use your calculator in degrees', s, 'sin ' + nn(v.a) + '° = ' + nn(Math.round(s * 1e4) / 1e4) + '.', 4), S('Rise of the string (m)', v.L + ' × sin ' + v.a + '°', up, 'opposite = hypotenuse × sin: ' + nn(v.L) + ' × ' + nn(Math.round(s * 1e4) / 1e4) + '.', 3), S('Height of the kite above the ground (m)', 'rise + ' + v.e + ' m', h, nn(Math.round(up * 1e3) / 1e3) + ' + ' + nn(v.e) + '.', 3)],
      final: 'The kite is ' + fin(h, v.dp) + ' m above the ground.', work: W('Rise = ' + nn(v.L) + ' × sin ' + nn(v.a) + '° = ' + nn(Math.round(up * 1e3) / 1e3) + ' m.', 'Height = ' + nn(Math.round(up * 1e3) / 1e3) + ' + ' + nn(v.e) + ' = <b>' + fin(h, v.dp) + ' m</b>.'), ans: h }; } });

  reg({ id: 'ta-ramp', tool: 'trig', name: 'Two ramps: increase in angle',
    re: trigRe('A ramp rises ' + AN + ' m over a horizontal distance ' + AN + ' m\\. A second ramp has twice the rise over the same horizontal distance\\. Find the increase in inclination angle, in degrees\\.'),
    get: function (m) { return { r: N(m[1]), d: N(m[2]), dp: m[3] ? N(m[3]) : 0 }; },
    gen: function () { return { r: ri(2, 6), d: ri(8, 20), dp: 3 }; },
    text: function (v) { return 'A ramp rises ' + v.r + ' m over a horizontal distance ' + v.d + ' m. A second ramp has twice the rise over the same horizontal distance. Find the increase in inclination angle, in degrees.' + dpt(v); },
    ask: 'Find the increase (°).', facts: '<b>Angle of a slope:</b> tan θ = rise ÷ run, so θ = tan⁻¹(rise ÷ run). Doubling the rise does NOT double the angle.',
    solve: function (v) { var a1 = atn(v.r / v.d), a2 = atn(2 * v.r / v.d); return {
      given: ['ramp 1: rises ' + v.r + ' m over ' + v.d + ' m', 'ramp 2: twice the rise (' + 2 * v.r + ' m) over the same ' + v.d + ' m', 'the increase in the inclination angle'],
      steps: [S('Inclination of the first ramp (°)', 'tan⁻¹(' + v.r + ' ÷ ' + v.d + ')', a1, 'tan = rise ÷ run = ' + nn(v.r) + ' ÷ ' + nn(v.d) + '.', 3), S('Inclination of the second ramp (°)', 'tan⁻¹(' + 2 * v.r + ' ÷ ' + v.d + ')', a2, 'tan = ' + nn(2 * v.r) + ' ÷ ' + nn(v.d) + '.', 3), S('The increase in the angle (°)', 'second − first', a2 - a1, nn(Math.round(a2 * 1e3) / 1e3) + ' − ' + nn(Math.round(a1 * 1e3) / 1e3) + '.', 3)],
      final: 'The angle increases by ' + fin(a2 - a1, v.dp) + '°.', work: W('First: tan⁻¹(' + nn(v.r) + '/' + nn(v.d) + ') = ' + nn(Math.round(a1 * 1e3) / 1e3) + '°. Second: tan⁻¹(' + nn(2 * v.r) + '/' + nn(v.d) + ') = ' + nn(Math.round(a2 * 1e3) / 1e3) + '°.', 'Increase = <b>' + fin(a2 - a1, v.dp) + '°</b>.'), ans: a2 - a1 }; } });

  reg({ id: 'ta-cliff', tool: 'trig', name: 'Two boats from a cliff',
    re: trigRe('From a cliff ' + AN + ' m high, the angles of depression to two boats in the same direction are ' + AN + '° and ' + AN + '°\\. Find the horizontal distance between the boats\\.'),
    get: function (m) { return N(m[2]) !== N(m[3]) ? { H: N(m[1]), a: Math.min(N(m[2]), N(m[3])), b: Math.max(N(m[2]), N(m[3])), dp: m[4] ? N(m[4]) : 0 } : null; },
    gen: function () { return { H: ri(6, 30), a: pick([20, 25, 30, 35]), b: pick([40, 45, 50, 55]), dp: 3 }; },
    text: function (v) { return 'From a cliff ' + v.H + ' m high, the angles of depression to two boats in the same direction are ' + v.a + '° and ' + v.b + '°. Find the horizontal distance between the boats.' + dpt(v); },
    ask: 'Find the distance between the boats (m).', facts: '<b>Two boats:</b> the smaller angle of depression is the boat that is FARTHER away. For each boat, distance = height ÷ tan(angle). Subtract the two distances.',
    solve: function (v) { var far = v.H / tn(v.a), near = v.H / tn(v.b); return {
      given: ['the cliff is ' + v.H + ' m high', 'angles of depression ' + v.a + '° and ' + v.b + '°, same direction', 'the horizontal distance between the boats'],
      steps: [S('Distance to the nearer boat (' + v.b + '°) (m)', v.H + ' ÷ tan ' + v.b + '°', near, 'adjacent = opposite ÷ tan: ' + nn(v.H) + ' ÷ tan ' + nn(v.b) + '°.', 3), S('Distance to the farther boat (' + v.a + '°) (m)', v.H + ' ÷ tan ' + v.a + '°', far, nn(v.H) + ' ÷ tan ' + nn(v.a) + '°.', 3), S('The distance between the boats (m)', 'farther − nearer', far - near, nn(Math.round(far * 1e3) / 1e3) + ' − ' + nn(Math.round(near * 1e3) / 1e3) + '.', 3)],
      final: 'The boats are ' + fin(far - near, v.dp) + ' m apart.', work: W('Near = ' + nn(v.H) + ' ÷ tan ' + nn(v.b) + '° = ' + nn(Math.round(near * 1e3) / 1e3) + ' m. Far = ' + nn(v.H) + ' ÷ tan ' + nn(v.a) + '° = ' + nn(Math.round(far * 1e3) / 1e3) + ' m.', 'Between them: <b>' + fin(far - near, v.dp) + ' m</b>.'), ans: far - near }; } });

  reg({ id: 'ta-ladder', tool: 'trig', name: 'A ladder: the angle with the wall',
    re: trigRe('A ' + AN + ' m ladder reaches ' + AN + ' m up a wall\\. Find the angle it makes with the wall, in degrees\\.'),
    get: function (m) { return N(m[2]) < N(m[1]) ? { L: N(m[1]), h: N(m[2]), dp: m[3] ? N(m[3]) : 0 } : null; },
    gen: function () { var L = pick([10, 13, 15, 17, 20, 25]); return { L: L, h: ri(Math.ceil(L * 0.5), L - 2), dp: 3 }; },
    text: function (v) { return 'A ' + v.L + ' m ladder reaches ' + v.h + ' m up a wall. Find the angle it makes with the wall, in degrees.' + dpt(v); },
    ask: 'Find the angle (°).', facts: '<b>Which ratio?</b> The angle is at the top, between the ladder (hypotenuse) and the wall. The wall height is ADJACENT to that angle, so use cos θ = adjacent ÷ hypotenuse.',
    solve: function (v) { var c = v.h / v.L, ang = acs(c); return {
      given: ['a ' + v.L + ' m ladder', 'it reaches ' + v.h + ' m up the wall', 'the angle between the ladder and the wall'],
      steps: [S('Which side is the wall height to the angle?', 'the angle is between the ladder and the wall', 1, 'The wall height touches the angle: it is the adjacent side. (Enter 1 for adjacent, 2 for opposite.)'), S('cos of the angle', 'adjacent ÷ hypotenuse = ' + v.h + ' ÷ ' + v.L, c, nn(v.h) + ' ÷ ' + nn(v.L) + '.', 4), S('The angle with the wall (°)', 'inverse cos', ang, 'angle = cos⁻¹(' + nn(Math.round(c * 1e4) / 1e4) + ').', 3)],
      final: 'The ladder makes ' + fin(ang, v.dp) + '° with the wall.', work: W('The wall height is adjacent to the angle: cos θ = ' + nn(v.h) + ' ÷ ' + nn(v.L) + ' = ' + nn(Math.round(c * 1e4) / 1e4) + '.', 'θ = cos⁻¹(' + nn(Math.round(c * 1e4) / 1e4) + ') = <b>' + fin(ang, v.dp) + '°</b>.'), ans: ang }; } });

  /* ================= Probability (s2-probability) ================= */
  function pf(x, dp) { return fin(x, dp); }
  reg({ id: 'pr-bagred', tool: 'ptree', name: 'Counters from a probability',
    re: /^A bag contains red and blue counters\. The probability of red is (\d+)\/(\d+), and there are (\d+) blue counters\. How many red counters are there\?$/i,
    get: function (m) { return N(m[1]) < N(m[2]) ? { a: N(m[1]), b: N(m[2]), n: N(m[3]) } : null; },
    gen: function () { var b = ri(4, 9), a = ri(1, b - 2), g = ri(2, 4); return { a: a, b: b, n: (b - a) * g }; },
    text: function (v) { return 'A bag contains red and blue counters. The probability of red is ' + v.a + '/' + v.b + ', and there are ' + v.n + ' blue counters. How many red counters are there?'; },
    ask: 'How many red counters?', facts: '<b>Probability = favourable ÷ total.</b> Red and blue are the only colours, so P(blue) = 1 − P(red). Then total = blues ÷ P(blue).',
    solve: function (v) { var pb = (v.b - v.a) / v.b, tot = v.n / pb, red = tot * v.a / v.b; return {
      given: ['P(red) = ' + v.a + '/' + v.b, v.n + ' blue counters', 'how many red counters?'],
      steps: [S('P(blue)', '1 − ' + v.a + '/' + v.b, pb, 'Only red and blue: P(blue) = ' + nn(v.b - v.a) + '/' + nn(v.b) + '.', 4), S('Total number of counters', v.n + ' ÷ P(blue)', tot, 'blue = total × P(blue), so total = ' + nn(v.n) + ' ÷ ' + nn(Math.round(pb * 1e4) / 1e4) + '.', 3), S('Number of red counters', 'total × ' + v.a + '/' + v.b, red, nn(Math.round(tot * 1e3) / 1e3) + ' × ' + nn(v.a) + '/' + nn(v.b) + '.', 3)],
      final: nn(red) + ' red counters.', work: W('P(blue) = ' + nn(v.b - v.a) + '/' + nn(v.b) + '. Total = ' + nn(v.n) + ' ÷ (' + nn(v.b - v.a) + '/' + nn(v.b) + ') = ' + nn(tot) + '.', 'Red = ' + nn(tot) + ' × ' + nn(v.a) + '/' + nn(v.b) + ' = <b>' + nn(red) + '</b>.'), ans: red }; } });

  reg({ id: 'pr-circle', tool: 'ptree', name: 'Dart on a target: outside the inner circle',
    re: new RegExp('^A point is chosen uniformly by area inside a circle of radius ' + AN + ' cm\\. A concentric inner circle has radius ' + AN + ' cm\\. Find the probability that the point lies outside the inner circle\\.' + TAIL + '$', 'i'),
    get: function (m) { return N(m[2]) < N(m[1]) ? { R: N(m[1]), r: N(m[2]), dp: m[3] ? N(m[3]) : 0 } : null; },
    gen: function () { var R = ri(5, 20); return { R: R, r: ri(2, R - 2), dp: 3 }; },
    text: function (v) { return 'A point is chosen uniformly by area inside a circle of radius ' + v.R + ' cm. A concentric inner circle has radius ' + v.r + ' cm. Find the probability that the point lies outside the inner circle.' + dpt(v); },
    ask: 'Find the probability.', facts: '<b>Uniform by area:</b> the probability is a ratio of areas. Area = πr², so π cancels and only the squares of the radii matter.',
    solve: function (v) { var R2 = v.R * v.R, r2 = v.r * v.r, pin = r2 / R2, pout = 1 - pin; return {
      given: ['a point is chosen uniformly in a circle of radius ' + v.R + ' cm', 'an inner circle of radius ' + v.r + ' cm', 'P(outside the inner circle)'],
      steps: [S('Area of the whole circle (in units of π)', v.R + '²', R2, 'A = π × ' + nn(v.R) + '²: the π part is ' + nn(R2) + '.'), S('Area of the inner circle (in units of π)', v.r + '²', r2, nn(v.r) + '² = ' + nn(r2) + '.'), S('P(inside the inner circle)', r2 + ' ÷ ' + R2, pin, nn(r2) + ' ÷ ' + nn(R2) + '.', 4), S('P(outside the inner circle)', '1 − P(inside)', pout, '1 − ' + nn(Math.round(pin * 1e4) / 1e4) + '.', 3)],
      final: 'P(outside) = ' + pf(pout, v.dp) + '.', work: W('Areas (×π): ' + nn(R2) + ' and ' + nn(r2) + '. P(inside) = ' + nn(r2) + '/' + nn(R2) + '.', 'P(outside) = 1 − ' + nn(r2) + '/' + nn(R2) + ' = <b>' + pf(pout, v.dp) + '</b>.'), ans: pout }; },
    draw: function (svg, G, sa, v) { MT.clear(svg); svg.setAttribute('viewBox', '0 0 900 300'); var cx = 300, cy = 150, R = 120, r = R * v.r / v.R;
      svg.appendChild(el('circle', { cx: cx, cy: cy, r: R, fill: sa ? '#cfe8ff' : '#f1f3f5', stroke: '#1c6fb8', 'stroke-width': 3 })); svg.appendChild(el('circle', { cx: cx, cy: cy, r: r, fill: '#fff', stroke: '#d6336c', 'stroke-width': 3 }));
      svg.appendChild(el('line', { x1: cx, y1: cy, x2: cx + R, y2: cy, stroke: '#1c6fb8', 'stroke-width': 2 })); svg.appendChild(el('line', { x1: cx, y1: cy, x2: cx + r * 0.7, y2: cy - r * 0.7, stroke: '#d6336c', 'stroke-width': 2 }));
      tx(svg, cx + R / 2, cy + 16, 'R = ' + v.R, { s: 14, f: '#1c6fb8' }); tx(svg, cx + r * 0.35 - 6, cy - r * 0.35 - 8, 'r = ' + v.r, { s: 13, f: '#d6336c', a: 'end' });
      tx(svg, 600, 110, 'P(outside)', { s: 18, a: 'start' }); tx(svg, 600, 150, sa ? '1 − ' + nn(v.r * v.r) + '/' + nn(v.R * v.R) + ' = ' + pf(G.ans, G.v.dp) : '?', { s: 22, f: sa ? '#2f9e55' : '#d6336c', w: 900, a: 'start' }); } });

  reg({ id: 'pr-mult', tool: 'ptree', name: 'Multiples of one number, not of another',
    re: /^An integer is chosen uniformly from 1 to (\d+)\. How many possible values are multiples of (\d+) but not multiples of (\d+)\?$/i,
    get: function (m) { return N(m[3]) % N(m[2]) === 0 && N(m[3]) > N(m[2]) ? { n: N(m[1]), a: N(m[2]), b: N(m[3]) } : null; },
    gen: function () { var a = ri(2, 5), k = ri(2, 3), b = a * k; return { n: b * ri(2, 4) - ri(0, 1), a: a, b: b }; },
    text: function (v) { return 'An integer is chosen uniformly from 1 to ' + v.n + '. How many possible values are multiples of ' + v.a + ' but not multiples of ' + v.b + '?'; },
    ask: 'How many values?', facts: '<b>Counting multiples:</b> there are ⌊N ÷ a⌋ multiples of a up to N. Every multiple of ' + 'b is also a multiple of a (when a divides b), so subtract those.',
    solve: function (v) { var A = Math.floor(v.n / v.a), B = Math.floor(v.n / v.b); return {
      given: ['an integer from 1 to ' + v.n, 'multiples of ' + v.a, 'but NOT multiples of ' + v.b],
      steps: [S('Multiples of ' + v.a + ' from 1 to ' + v.n, v.n + ' ÷ ' + v.a + ' (whole part)', A, nn(v.n) + ' ÷ ' + nn(v.a) + ' = ' + nn(v.n / v.a) + ', so ' + nn(A) + ' whole multiples.'), S('Multiples of ' + v.b + ' from 1 to ' + v.n + ' (also multiples of ' + v.a + ')', v.n + ' ÷ ' + v.b + ' (whole part)', B, nn(v.n) + ' ÷ ' + nn(v.b) + ' = ' + nn(v.n / v.b) + ', so ' + nn(B) + '.'), S('Multiples of ' + v.a + ' that are not multiples of ' + v.b, 'subtract', A - B, nn(A) + ' − ' + nn(B) + '.')],
      final: nn(A - B) + ' values.', work: W('Multiples of ' + nn(v.a) + ': ' + nn(A) + '. Multiples of ' + nn(v.b) + ': ' + nn(B) + '.', nn(A) + ' − ' + nn(B) + ' = <b>' + nn(A - B) + '</b>.'), ans: A - B }; } });

  reg({ id: 'pr-addred', tool: 'ptree', name: 'Add counters to make the chance 1/2',
    re: /^A bag contains (\d+) red and (\d+) blue counters\. How many red counters must be added so that the probability of red becomes 1\/2\? Assume only red counters may be added\.$/i,
    get: function (m) { return N(m[2]) > N(m[1]) ? { r: N(m[1]), b: N(m[2]) } : null; },
    gen: function () { var r = ri(2, 7); return { r: r, b: r + ri(2, 5) }; },
    text: function (v) { return 'A bag contains ' + v.r + ' red and ' + v.b + ' blue counters. How many red counters must be added so that the probability of red becomes 1/2? Assume only red counters may be added.'; },
    ask: 'How many red counters?', facts: '<b>Probability 1/2</b> means half the counters are red, so red = blue. Adding red counters does not change the number of blue ones.',
    solve: function (v) { var x = v.b - v.r; return {
      given: [v.r + ' red and ' + v.b + ' blue counters', 'add some red counters only', 'P(red) becomes 1/2'],
      steps: [S('Blue counters (they do not change)', 'only red counters are added', v.b, 'The ' + nn(v.b) + ' blue counters stay the same.'), S('Red counters needed for P(red) = 1/2', 'red must equal blue', v.b, 'P = 1/2 means red = blue = ' + nn(v.b) + '.'), S('Red counters to add', 'needed − already there', x, nn(v.b) + ' − ' + nn(v.r) + '.')],
      final: 'Add ' + nn(x) + ' red counters.', work: W('For P(red) = 1/2, red = blue = ' + nn(v.b) + '.', 'Add ' + nn(v.b) + ' − ' + nn(v.r) + ' = <b>' + nn(x) + '</b>.'), ans: x }; } });

  reg({ id: 'pr-neither', tool: 'ptree', name: 'Neither of two colours',
    re: new RegExp('^A bag has ' + AN + ' red, ' + AN + ' blue and ' + AN + ' green counters\\. A counter is chosen at random\\. Find the probability that its colour is neither red nor blue\\.' + TAIL + '$', 'i'),
    get: function (m) { return { r: N(m[1]), b: N(m[2]), g: N(m[3]), dp: m[4] ? N(m[4]) : 0 }; },
    gen: function () { return { r: ri(2, 8), b: ri(2, 5), g: ri(2, 9), dp: pick([0, 3]) }; },
    text: function (v) { return 'A bag has ' + v.r + ' red, ' + v.b + ' blue and ' + v.g + ' green counters. A counter is chosen at random. Find the probability that its colour is neither red nor blue.' + dpt(v); },
    ask: 'Find the probability.', facts: '<b>"Neither red nor blue"</b> means green. Probability = number of green counters ÷ total counters.',
    solve: function (v) { var T = v.r + v.b + v.g, p = v.g / T; return {
      given: [v.r + ' red, ' + v.b + ' blue, ' + v.g + ' green counters', 'one counter is chosen at random', 'P(neither red nor blue)'],
      steps: [S('Total number of counters', v.r + ' + ' + v.b + ' + ' + v.g, T, nn(v.r) + ' + ' + nn(v.b) + ' + ' + nn(v.g) + '.'), S('Counters that are neither red nor blue', 'the green ones', v.g, 'Only green is left once red and blue are taken away: ' + nn(v.g) + '.'), S('The probability', v.g + ' ÷ ' + T, p, nn(v.g) + '/' + nn(T) + '.', 3)],
      final: 'P = ' + pf(p, v.dp) + '.', work: W('Total = ' + nn(T) + '. Green = ' + nn(v.g) + '.', 'P = ' + nn(v.g) + '/' + nn(T) + ' = <b>' + pf(p, v.dp) + '</b>.'), ans: p }; } });

  reg({ id: 'pr-pie', tool: 'ptree', name: 'Pie chart ratio: A or C',
    re: new RegExp('^A pie chart has sectors for A, B and C in angle ratio (\\d+):(\\d+):(\\d+)\\. A person is selected uniformly from the population represented\\. Find the probability that their category is A or C\\.' + TAIL + '$', 'i'),
    get: function (m) { return { x: N(m[1]), y: N(m[2]), z: N(m[3]), dp: m[4] ? N(m[4]) : 0 }; },
    gen: function () { return { x: ri(2, 8), y: ri(2, 5), z: ri(2, 8), dp: pick([0, 3]) }; },
    text: function (v) { return 'A pie chart has sectors for A, B and C in angle ratio ' + v.x + ':' + v.y + ':' + v.z + '. A person is selected uniformly from the population represented. Find the probability that their category is A or C.' + dpt(v); },
    ask: 'Find the probability.', facts: '<b>Pie chart sectors:</b> each sector’s share of the population is its share of the 360°. With a ratio, probability = (parts wanted) ÷ (total parts).',
    solve: function (v) { var T = v.x + v.y + v.z, p = (v.x + v.z) / T; return {
      given: ['sector angles in the ratio ' + v.x + ':' + v.y + ':' + v.z, 'a person is chosen at random', 'P(category A or C)'],
      steps: [S('Total number of ratio parts', v.x + ' + ' + v.y + ' + ' + v.z, T, nn(v.x) + ' + ' + nn(v.y) + ' + ' + nn(v.z) + '.'), S('Parts for A or C', v.x + ' + ' + v.z, v.x + v.z, nn(v.x) + ' + ' + nn(v.z) + '.'), S('The probability', (v.x + v.z) + ' ÷ ' + T, p, nn(v.x + v.z) + '/' + nn(T) + '.', 3)],
      final: 'P = ' + pf(p, v.dp) + '.', work: W('Total parts = ' + nn(T) + '. A or C = ' + nn(v.x + v.z) + ' parts.', 'P = ' + nn(v.x + v.z) + '/' + nn(T) + ' = <b>' + pf(p, v.dp) + '</b>.'), ans: p }; },
    draw: function (svg, G, sa, v) { MT.clear(svg); svg.setAttribute('viewBox', '0 0 900 300'); var T = v.x + v.y + v.z, cx = 300, cy = 150, R = 115, a0 = -Math.PI / 2, nm = ['A', 'B', 'C'], vals = [v.x, v.y, v.z], cols = ['#4c9aff', '#ced4da', '#ff922b'];
      vals.forEach(function (x, i) { var a1 = a0 + x / T * 2 * Math.PI, hit = sa ? i !== 1 : true; svg.appendChild(el('path', { d: 'M' + cx + ' ' + cy + ' L' + (cx + R * Math.cos(a0)) + ' ' + (cy + R * Math.sin(a0)) + ' A' + R + ' ' + R + ' 0 ' + (x / T > 0.5 ? 1 : 0) + ' 1 ' + (cx + R * Math.cos(a1)) + ' ' + (cy + R * Math.sin(a1)) + ' Z', fill: sa ? cols[i] : ['#e7f0fb', '#f1f3f5', '#fff0e0'][i], stroke: '#fff', 'stroke-width': 3 })); var m = (a0 + a1) / 2; tx(svg, cx + R * 0.62 * Math.cos(m), cy + R * 0.62 * Math.sin(m) + 5, nm[i] + ' ' + x, { s: 16 }); a0 = a1; });
      tx(svg, 580, 120, 'P(A or C)', { s: 18, a: 'start' }); tx(svg, 580, 158, sa ? nn(v.x + v.z) + '/' + nn(T) + ' = ' + pf(G.ans, G.v.dp) : '?', { s: 22, f: sa ? '#2f9e55' : '#d6336c', w: 900, a: 'start' }); } });

  reg({ id: 'pr-div', tool: 'ptree', name: 'Divisible by neither 2 nor 3',
    re: new RegExp('^One integer is chosen uniformly from 1 to (\\d+)\\. Find the probability that it is divisible by neither 2 nor 3\\.' + TAIL + '$', 'i'),
    get: function (m) { return { n: N(m[1]), dp: m[2] ? N(m[2]) : 0 }; },
    gen: function () { return { n: ri(6, 40), dp: 3 }; },
    text: function (v) { return 'One integer is chosen uniformly from 1 to ' + v.n + '. Find the probability that it is divisible by neither 2 nor 3.' + dpt(v); },
    ask: 'Find the probability.', facts: '<b>Overlapping events:</b> numbers divisible by both 2 and 3 are divisible by 6, and they get counted twice when you add the multiples of 2 and of 3. Add them back once: n(2 or 3) = n(2) + n(3) − n(6).',
    solve: function (v) { var n2 = Math.floor(v.n / 2), n3 = Math.floor(v.n / 3), n6 = Math.floor(v.n / 6), u = n2 + n3 - n6, no = v.n - u, p = no / v.n; return {
      given: ['an integer from 1 to ' + v.n, 'divisible by neither 2 nor 3', 'P(neither)'],
      steps: [S('Multiples of 2', v.n + ' ÷ 2 (whole part)', n2, nn(v.n) + ' ÷ 2.'), S('Multiples of 3', v.n + ' ÷ 3 (whole part)', n3, nn(v.n) + ' ÷ 3.'), S('Multiples of 6 (counted twice)', v.n + ' ÷ 6 (whole part)', n6, nn(v.n) + ' ÷ 6.'), S('Divisible by 2 or 3', 'multiples of 2 + of 3 − of 6', u, nn(n2) + ' + ' + nn(n3) + ' − ' + nn(n6) + '.'), S('Divisible by neither', v.n + ' − (2 or 3)', no, nn(v.n) + ' − ' + nn(u) + '.'), S('The probability', 'neither ÷ ' + v.n, p, nn(no) + '/' + nn(v.n) + '.', 3)],
      final: 'P = ' + pf(p, v.dp) + '.', work: W('2: ' + nn(n2) + ', 3: ' + nn(n3) + ', 6: ' + nn(n6) + '. 2 or 3: ' + nn(n2) + ' + ' + nn(n3) + ' − ' + nn(n6) + ' = ' + nn(u) + '.', 'Neither = ' + nn(v.n) + ' − ' + nn(u) + ' = ' + nn(no) + '; P = ' + nn(no) + '/' + nn(v.n) + ' = <b>' + pf(p, v.dp) + '</b>.'), ans: p }; } });

  reg({ id: 'pr-spincoin', tool: 'ptree', name: 'Spinner and coin: counting outcomes',
    re: /^A fair spinner has equal sectors numbered 1 to (\d+)\. A fair coin is tossed once, independently of the spinner\. How many equally likely outcomes give either heads with an even number or tails with an odd number\?$/i,
    get: function (m) { return { n: N(m[1]) }; },
    gen: function () { return { n: ri(4, 12) }; },
    text: function (v) { return 'A fair spinner has equal sectors numbered 1 to ' + v.n + '. A fair coin is tossed once, independently of the spinner. How many equally likely outcomes give either heads with an even number or tails with an odd number?'; },
    ask: 'How many outcomes?', facts: '<b>Sample space:</b> every (coin, number) pair is equally likely. Count the pairs that fit each condition, then add (the two conditions cannot happen together).',
    solve: function (v) { var ev = Math.floor(v.n / 2), od = v.n - ev; return {
      given: ['spinner numbered 1 to ' + v.n, 'a fair coin', 'heads with an even number OR tails with an odd number'],
      steps: [S('Even numbers from 1 to ' + v.n, 'each gives one (heads, even) outcome', ev, 'Even numbers: 2, 4, ... up to ' + nn(v.n) + ': ' + nn(ev) + ' of them.'), S('Odd numbers from 1 to ' + v.n, 'each gives one (tails, odd) outcome', od, nn(v.n) + ' − ' + nn(ev) + '.'), S('Outcomes that fit either condition', 'add them', v.n, nn(ev) + ' + ' + nn(od) + '.')],
      final: nn(v.n) + ' outcomes.', work: W('Heads and even: ' + nn(ev) + '. Tails and odd: ' + nn(od) + '.', 'Total = ' + nn(ev) + ' + ' + nn(od) + ' = <b>' + nn(v.n) + '</b>.'), ans: v.n }; } });

  function spinGrid(svg, n, hit, cell, sa, note) {
    MT.clear(svg); svg.setAttribute('viewBox', '0 0 900 300');
    var cs = Math.min(36, 250 / (n + 1)), x0 = 70, y0 = 36, i, j;
    tx(svg, x0 + cs * (n + 1) / 2 + cs / 2, 18, 'second spinner', { s: 12, f: '#52563e' });
    for (j = 1; j <= n; j++) tx(svg, x0 + j * cs + cs / 2, y0 + cs / 2 + 4, j, { s: 12, f: '#52563e' });
    for (i = 1; i <= n; i++) { tx(svg, x0 + cs / 2, y0 + i * cs + cs / 2 + 4, i, { s: 12, f: '#52563e' });
      for (j = 1; j <= n; j++) { var h = hit(i, j); svg.appendChild(el('rect', { x: x0 + j * cs, y: y0 + i * cs, width: cs, height: cs, fill: sa && h ? '#c8f0d4' : '#fff', stroke: '#b9bba8', 'stroke-width': 1 })); tx(svg, x0 + j * cs + cs / 2, y0 + i * cs + cs / 2 + 4, cell(i, j), { s: Math.min(13, cs * 0.4), f: sa && h ? '#256536' : '#868e96', w: sa && h ? 900 : 700 }); } }
    tx(svg, 520, 110, note[0], { a: 'start', s: 16 }); tx(svg, 520, 140, sa ? note[1] : note[2], { a: 'start', s: 20, f: sa ? '#2f9e55' : '#d6336c', w: 900 });
  }
  reg({ id: 'pr-sumgt', tool: 'ptree', name: 'Two spinners: the sum is greater than s',
    re: new RegExp('^Two independent fair spinners each have equal sectors numbered 1 to (\\d+)\\. Find the probability that their sum is greater than (\\d+)\\.' + TAIL + '$', 'i'),
    get: function (m) { return { n: N(m[1]), s: N(m[2]), dp: m[3] ? N(m[3]) : 0 }; },
    gen: function () { var n = ri(4, 10); return { n: n, s: n + 1, dp: pick([0, 3]) }; },
    text: function (v) { return 'Two independent fair spinners each have equal sectors numbered 1 to ' + v.n + '. Find the probability that their sum is greater than ' + v.s + '.' + dpt(v); },
    ask: 'Find the probability.', facts: '<b>Two spinners:</b> there are n × n equally likely pairs. List (or count) the pairs that fit, then probability = fitting pairs ÷ total pairs.',
    solve: function (v) { var c = 0, i, j; for (i = 1; i <= v.n; i++) for (j = 1; j <= v.n; j++) if (i + j > v.s) c++; var T = v.n * v.n, p = c / T; return {
      given: ['two fair spinners numbered 1 to ' + v.n, 'the sum is greater than ' + v.s, 'P(sum > ' + v.s + ')'],
      steps: [S('Total number of equally likely outcomes', v.n + ' × ' + v.n, T, nn(v.n) + ' × ' + nn(v.n) + '.'), S('Outcomes with a sum greater than ' + v.s, 'count them in the table', c, 'Count the cells where first + second > ' + nn(v.s) + ' (the shaded cells).'), S('The probability', c + ' ÷ ' + T, p, nn(c) + '/' + nn(T) + '.', 3)],
      final: 'P = ' + pf(p, v.dp) + '.', work: W('Total = ' + nn(T) + '. Sums greater than ' + nn(v.s) + ': ' + nn(c) + ' outcomes.', 'P = ' + nn(c) + '/' + nn(T) + ' = <b>' + pf(p, v.dp) + '</b>.'), ans: p }; },
    draw: function (svg, G, sa, v) { spinGrid(svg, v.n, function (i, j) { return i + j > v.s; }, function (i, j) { return i + j; }, sa, ['sum greater than ' + v.s + ' (sums shown)', G.steps[1].ans + '/' + v.n * v.n + ' = ' + pf(G.ans, v.dp), 'P = ?']); } });

  reg({ id: 'pr-prodeven', tool: 'ptree', name: 'Two spinners: the product is even',
    re: new RegExp('^Two independent fair spinners each have equal sectors numbered 1 to (\\d+)\\. Find the probability that the product of their numbers is even\\.' + TAIL + '$', 'i'),
    get: function (m) { return { n: N(m[1]), dp: m[2] ? N(m[2]) : 0 }; },
    gen: function () { return { n: ri(3, 11), dp: pick([0, 3]) }; },
    text: function (v) { return 'Two independent fair spinners each have equal sectors numbered 1 to ' + v.n + '. Find the probability that the product of their numbers is even.' + dpt(v); },
    ask: 'Find the probability.', facts: '<b>Product of two numbers:</b> it is odd only when BOTH numbers are odd. So P(even) = 1 − P(both odd).',
    solve: function (v) { var od = Math.ceil(v.n / 2), T = v.n * v.n, bo = od * od, ev = T - bo, p = ev / T; return {
      given: ['two fair spinners numbered 1 to ' + v.n, 'the product of the two numbers is even', 'P(product even)'],
      steps: [S('Total number of equally likely outcomes', v.n + ' × ' + v.n, T, nn(v.n) + ' × ' + nn(v.n) + '.'), S('Odd numbers on one spinner', 'count 1, 3, 5, ...', od, 'The odd numbers from 1 to ' + nn(v.n) + ': ' + nn(od) + '.'), S('Outcomes with an odd product (both odd)', od + ' × ' + od, bo, nn(od) + ' × ' + nn(od) + '.'), S('Outcomes with an even product', 'total − odd products', ev, nn(T) + ' − ' + nn(bo) + '.'), S('The probability', ev + ' ÷ ' + T, p, nn(ev) + '/' + nn(T) + '.', 3)],
      final: 'P = ' + pf(p, v.dp) + '.', work: W('Odd numbers: ' + nn(od) + '. Both odd: ' + nn(od) + '² = ' + nn(bo) + ' of ' + nn(T) + '.', 'P(even) = ' + nn(ev) + '/' + nn(T) + ' = <b>' + pf(p, v.dp) + '</b>.'), ans: p }; },
    draw: function (svg, G, sa, v) { spinGrid(svg, v.n, function (i, j) { return (i * j) % 2 === 0; }, function (i, j) { return i * j; }, sa, ['product even (products shown)', G.steps[3].ans + '/' + v.n * v.n + ' = ' + pf(G.ans, v.dp), 'P = ?']); } });

  /* ================= Linear inequalities (s2-linear-inequalities) ================= */
  function nl(svg, a, b, inSet, sa, o) { if (CH.nline) CH.nline(svg, a, b, inSet, sa, o || {}); }
  var MINUS = '[-−]';
  reg({ id: 'ineq-accept', tool: 'tiles', name: 'Inequalities: a range, then a second rule',
    re: /^A machine accepts whole-number lengths x when (\d+)<x≤(\d+)\. A second rule rejects every even length\. How many lengths are accepted\?$/i,
    get: function (m) { return N(m[2]) > N(m[1]) ? { a: N(m[1]), b: N(m[2]) } : null; },
    gen: function () { var a = ri(1, 8); return { a: a, b: a + ri(3, 9) }; },
    text: function (v) { return 'A machine accepts whole-number lengths x when ' + v.a + '<x≤' + v.b + '. A second rule rejects every even length. How many lengths are accepted?'; },
    ask: 'How many lengths?', facts: '<b>Reading an inequality:</b> a < x means x is bigger than a (a itself is NOT included); x ≤ b means b IS included. List the whole numbers, then apply the second rule.',
    solve: function (v) { var all = [], odd = [], i; for (i = v.a + 1; i <= v.b; i++) { all.push(i); if (i % 2) odd.push(i); } return {
      given: [v.a + ' < x ≤ ' + v.b + ', x a whole number', 'even lengths are rejected', 'how many lengths are accepted?'],
      steps: [S('The smallest whole number that qualifies', 'x > ' + v.a, v.a + 1, 'x must be MORE than ' + nn(v.a) + ', so the first whole number is ' + nn(v.a + 1) + '.'), S('How many whole numbers satisfy ' + v.a + ' < x ≤ ' + v.b, 'count from ' + (v.a + 1) + ' to ' + v.b, all.length, 'The numbers are ' + all.join(', ') + '.'), S('How many of them are odd (not rejected)', 'remove the even ones', odd.length, 'Odd ones: ' + odd.join(', ') + '.')],
      final: odd.length + ' lengths.', work: W('Whole numbers: ' + all.join(', ') + ' (' + all.length + ').', 'Odd ones: ' + odd.join(', ') + ' = <b>' + odd.length + '</b>.'), ans: odd.length }; },
    draw: function (svg, G, sa, v) { nl(svg, v.a - 1, v.b + 1, function (i) { return i > v.a && i <= v.b && i % 2 === 1; }, sa, { always: true, lo: v.a, hi: v.b, loOpen: true, hiOpen: false, cross: function (i) { return i > v.a && i <= v.b && i % 2 === 0; } }); } });

  reg({ id: 'ineq-both1', tool: 'tiles', name: 'Inequalities: a fraction inequality and a bound',
    re: /^How many integers x satisfy both \((\d+)x\+(\d+)\)\/(\d+)<\((\d+)x-(\d+)\)\/(\d+) and x≤(\d+)\?$/i,
    get: function (m) { var c1 = N(m[3]), c2 = N(m[6]), k = c2 * N(m[1]) - c1 * N(m[4]); return k < 0 ? { a: N(m[1]), b: N(m[2]), c1: c1, d: N(m[4]), e: N(m[5]), c2: c2, u: N(m[7]) } : null; },
    gen: function () { var c = ri(2, 4); return { a: ri(1, 3), b: ri(1, 5), c1: c, d: ri(4, 7), e: ri(1, 5), c2: c, u: ri(5, 9) }; },
    text: function (v) { return 'How many integers x satisfy both (' + v.a + 'x+' + v.b + ')/' + v.c1 + '<(' + v.d + 'x−' + v.e + ')/' + v.c2 + ' and x≤' + v.u + '?'; },
    ask: 'How many integers?', facts: '<b>Solving first:</b> clear the fractions (multiply by the denominators), collect x terms on one side, divide (and flip the sign if you divide by a negative). Then count the whole numbers that also fit the second condition.',
    solve: function (v) { var k = v.c2 * v.a - v.c1 * v.d, rhs = -v.c1 * v.e - v.c2 * v.b, L = rhs / k, lo = Math.floor(L) + 1, cnt = Math.max(0, v.u - lo + 1);
      var ints = []; for (var i = lo; i <= v.u; i++) ints.push(i); return {
      given: ['(' + v.a + 'x + ' + v.b + ')/' + v.c1 + ' < (' + v.d + 'x − ' + v.e + ')/' + v.c2, 'and x ≤ ' + v.u, 'x is an integer: how many?'],
      steps: [S('Multiply both sides to clear the fractions: the x coefficient on the left minus the right', v.c2 + '×' + v.a + ' − ' + v.c1 + '×' + v.d, k, 'Multiply both sides by ' + nn(v.c1 * v.c2) + ': ' + nn(v.c2 * v.a) + 'x + ' + nn(v.c2 * v.b) + ' < ' + nn(v.c1 * v.d) + 'x − ' + nn(v.c1 * v.e) + '. Collect x: (' + nn(k) + ')x < ' + nn(rhs) + '.'), S('The right-hand number after collecting', 'the constants', rhs, nn(-v.c1 * v.e) + ' − ' + nn(v.c2 * v.b) + '.'), S('x is greater than', 'divide by ' + nn(k) + ' (the sign flips)', L, nn(rhs) + ' ÷ ' + nn(k) + ' = ' + nn(L) + '. Dividing by a negative flips < to >.', 3), S('How many integers satisfy ' + nn(L) + ' < x ≤ ' + v.u, 'count the whole numbers', cnt, 'The whole numbers are ' + ints.join(', ') + '.')],
      final: cnt + ' integers.', work: W('(' + nn(k) + ')x < ' + nn(rhs) + ' gives x > ' + nn(L) + '.', 'With x ≤ ' + nn(v.u) + ': ' + ints.join(', ') + ' = <b>' + cnt + '</b> integers.'), ans: cnt }; },
    draw: function (svg, G, sa, v) { var k = v.c2 * v.a - v.c1 * v.d, L = (-v.c1 * v.e - v.c2 * v.b) / k, lo = Math.floor(L) + 1; nl(svg, Math.floor(L) - 1, v.u + 2, function (i) { return i >= lo && i <= v.u; }, sa, { lo: L, hi: v.u, loOpen: true, hiOpen: false, loLabel: sa ? 'x > ' + nn(Math.round(L * 1000) / 1000) : 'x > ?' }); } });

  reg({ id: 'ineq-both2', tool: 'tiles', name: 'Inequalities: two inequalities together',
    re: /^How many integers satisfy both (\d+)x>(\d+) and (\d+)x≤(\d+)\?$/i,
    get: function (m) { return { p: N(m[1]), q: N(m[2]), r: N(m[3]), s: N(m[4]) }; },
    gen: function () { var p = ri(2, 4), r = ri(2, 4); return { p: p, q: p * ri(1, 4) + ri(1, p - 1), r: r, s: r * ri(5, 9) }; },
    text: function (v) { return 'How many integers satisfy both ' + v.p + 'x>' + v.q + ' and ' + v.r + 'x≤' + v.s + '?'; },
    ask: 'How many integers?', facts: '<b>Both conditions:</b> solve each inequality for x, then find the whole numbers that fit BOTH (the overlap).',
    solve: function (v) { var L = v.q / v.p, U = v.s / v.r, lo = Math.floor(L) + 1, hi = Math.floor(U), cnt = Math.max(0, hi - lo + 1), ints = []; for (var i = lo; i <= hi; i++) ints.push(i); return {
      given: [v.p + 'x > ' + v.q + ' and ' + v.r + 'x ≤ ' + v.s, 'x is an integer', 'how many integers satisfy both?'],
      steps: [S('x is greater than', v.q + ' ÷ ' + v.p, L, nn(v.q) + ' ÷ ' + nn(v.p) + '.', 3), S('x is at most', v.s + ' ÷ ' + v.r, U, nn(v.s) + ' ÷ ' + nn(v.r) + '.', 3), S('The smallest integer that fits x > ' + nn(Math.round(L * 1000) / 1000), 'the next whole number above', lo, 'x must be MORE than ' + nn(Math.round(L * 1000) / 1000) + ', so start at ' + nn(lo) + '.'), S('How many integers from ' + lo + ' to ' + hi, 'count them', cnt, 'The whole numbers are ' + ints.join(', ') + '.')],
      final: cnt + ' integers.', work: W('x > ' + nn(L) + ' and x ≤ ' + nn(U) + '.', 'Integers: ' + ints.join(', ') + ' = <b>' + cnt + '</b>.'), ans: cnt }; },
    draw: function (svg, G, sa, v) { var L = v.q / v.p, U = v.s / v.r, lo = Math.floor(L) + 1; nl(svg, Math.floor(L) - 1, Math.floor(U) + 1, function (i) { return i >= lo && i <= Math.floor(U); }, sa, { lo: L, hi: U, loOpen: true, hiOpen: false, loLabel: sa ? 'x > ' + nn(Math.round(L * 100) / 100) : 'x > ?', hiLabel: sa ? 'x ≤ ' + nn(Math.round(U * 100) / 100) : 'x ≤ ?' }); } });

  reg({ id: 'ineq-mult', tool: 'tiles', name: 'Inequalities: multiples in a range',
    re: /^How many multiples of (\d+) satisfy (\d+)<x≤(\d+)\?$/i,
    get: function (m) { return N(m[3]) > N(m[2]) ? { k: N(m[1]), a: N(m[2]), b: N(m[3]) } : null; },
    gen: function () { var a = ri(1, 9); return { k: ri(2, 5), a: a, b: a + ri(5, 14) }; },
    text: function (v) { return 'How many multiples of ' + v.k + ' satisfy ' + v.a + '<x≤' + v.b + '?'; },
    ask: 'How many multiples?', facts: '<b>Counting multiples in a range:</b> the number of multiples of k up to n is the whole part of n ÷ k. For a < x ≤ b take the count up to b and subtract the count up to a.',
    solve: function (v) { var B = Math.floor(v.b / v.k), A = Math.floor(v.a / v.k), ms = []; for (var i = A + 1; i <= B; i++) ms.push(i * v.k); return {
      given: ['multiples of ' + v.k, v.a + ' < x ≤ ' + v.b, 'how many?'],
      steps: [S('Multiples of ' + v.k + ' up to ' + v.b, v.b + ' ÷ ' + v.k + ' (whole part)', B, nn(v.b) + ' ÷ ' + nn(v.k) + ' = ' + nn(Math.round(v.b / v.k * 100) / 100) + ', so ' + nn(B) + ' whole multiples.'), S('Multiples of ' + v.k + ' up to ' + v.a + ' (these are NOT more than ' + v.a + ')', v.a + ' ÷ ' + v.k + ' (whole part)', A, nn(v.a) + ' ÷ ' + nn(v.k) + ' = ' + nn(Math.round(v.a / v.k * 100) / 100) + ', so ' + nn(A) + '.'), S('Multiples of ' + v.k + ' with ' + v.a + ' < x ≤ ' + v.b, 'subtract', B - A, nn(B) + ' − ' + nn(A) + '.')],
      final: (B - A) + ' multiples.', work: W('Up to ' + nn(v.b) + ': ' + nn(B) + '. Up to ' + nn(v.a) + ': ' + nn(A) + '.', 'They are ' + ms.join(', ') + ': <b>' + (B - A) + '</b>.'), ans: B - A }; },
    draw: function (svg, G, sa, v) { nl(svg, v.a, v.b + 1, function (i) { return i > v.a && i <= v.b && i % v.k === 0; }, sa, { always: true, lo: v.a, hi: v.b, loOpen: true, hiOpen: false }); } });

  reg({ id: 'ineq-trip', tool: 'tiles', name: 'Inequalities: a budget (most students)',
    re: /^A trip has a fixed hire cost of \$(\d+) plus \$(\d+) per student\. A budget of \$(\d+) must not be exceeded\. What is the maximum number of students\?$/i,
    get: function (m) { return N(m[3]) >= N(m[1]) ? { F: N(m[1]), c: N(m[2]), B: N(m[3]) } : null; },
    gen: function () { var F = ri(4, 30), c = ri(2, 9); return { F: F, c: c, B: F + c * ri(3, 12) + ri(0, c - 1) }; },
    text: function (v) { return 'A trip has a fixed hire cost of $' + v.F + ' plus $' + v.c + ' per student. A budget of $' + v.B + ' must not be exceeded. What is the maximum number of students?'; },
    ask: 'How many students at most?', facts: '<b>Budget inequality:</b> fixed cost + (cost per student × n) ≤ budget. Solve for n, then take the largest WHOLE number that still fits.',
    solve: function (v) { var left = v.B - v.F, q = left / v.c, n = Math.floor(q + 1e-9); return {
      given: ['fixed cost $' + v.F + ' plus $' + v.c + ' per student', 'the budget $' + v.B + ' must not be exceeded', 'the maximum number of students'],
      steps: [S('Money left after the fixed cost ($)', v.B + ' − ' + v.F, left, '$' + nn(v.B) + ' − $' + nn(v.F) + '.'), S('The number of students it would pay for', left + ' ÷ ' + v.c, q, nn(left) + ' ÷ ' + nn(v.c) + '.', 3), S('The maximum whole number of students', 'round DOWN', n, 'You cannot go over the budget, so round ' + nn(Math.round(q * 1000) / 1000) + ' down.')],
      final: n + ' students.', work: W('Inequality: ' + nn(v.F) + ' + ' + nn(v.c) + 'n ≤ ' + nn(v.B) + ', so n ≤ ' + nn(left) + ' ÷ ' + nn(v.c) + ' = ' + nn(Math.round(q * 1000) / 1000) + '.', 'Largest whole number: <b>' + n + '</b>.'), ans: n }; } });

  reg({ id: 'ineq-club', tool: 'tiles', name: 'Inequalities: tickets for a profit',
    re: /^A club sells tickets for \$(\d+) each\. Each ticket incurs \$(\d+) in costs, and the venue costs \$(\d+)\. What is the minimum number of tickets needed to make a profit strictly greater than \$(\d+)\?$/i,
    get: function (m) { return N(m[1]) > N(m[2]) ? { p: N(m[1]), c: N(m[2]), V: N(m[3]), P: N(m[4]) } : null; },
    gen: function () { var c = ri(1, 5); return { p: c + ri(1, 5), c: c, V: ri(4, 40), P: ri(2, 20) }; },
    text: function (v) { return 'A club sells tickets for $' + v.p + ' each. Each ticket incurs $' + v.c + ' in costs, and the venue costs $' + v.V + '. What is the minimum number of tickets needed to make a profit strictly greater than $' + v.P + '?'; },
    ask: 'How many tickets at least?', facts: '<b>Profit inequality:</b> profit = (price − cost per ticket) × n − venue cost. "Strictly greater than" means the profit must beat the target, not just equal it.',
    solve: function (v) { var each = v.p - v.c, need = v.P + v.V, q = need / each, n = Math.floor(q + 1e-9) + 1; return {
      given: ['tickets sell at $' + v.p + ', each costs $' + v.c + ' to provide', 'the venue costs $' + v.V, 'profit strictly greater than $' + v.P, 'the minimum number of tickets'],
      steps: [S('Profit per ticket ($)', v.p + ' − ' + v.c, each, '$' + nn(v.p) + ' − $' + nn(v.c) + '.'), S('Profit before the venue cost must exceed ($)', v.P + ' + ' + v.V, need, 'profit = ' + nn(each) + 'n − ' + nn(v.V) + ' > ' + nn(v.P) + ', so ' + nn(each) + 'n > ' + nn(need) + '.'), S('n must be greater than', need + ' ÷ ' + each, q, nn(need) + ' ÷ ' + nn(each) + '.', 3), S('The minimum whole number of tickets', 'the next whole number ABOVE', n, 'n must be strictly greater than ' + nn(Math.round(q * 1000) / 1000) + ', so the smallest whole number is ' + nn(n) + '.')],
      final: n + ' tickets.', work: W(nn(each) + 'n − ' + nn(v.V) + ' > ' + nn(v.P) + ' gives n > ' + nn(Math.round(q * 1000) / 1000) + '.', 'Smallest whole number: <b>' + n + '</b>.'), ans: n }; } });

  reg({ id: 'ineq-score', tool: 'tiles', name: 'Inequalities: more than … but no more than',
    re: /^An integer score x earns a prize if x is more than (\d+) but no more than (\d+)\. How many different integer scores qualify\?$/i,
    get: function (m) { return N(m[2]) > N(m[1]) ? { a: N(m[1]), b: N(m[2]) } : null; },
    gen: function () { var a = ri(2, 20); return { a: a, b: a + ri(2, 9) }; },
    text: function (v) { return 'An integer score x earns a prize if x is more than ' + v.a + ' but no more than ' + v.b + '. How many different integer scores qualify?'; },
    ask: 'How many scores?', facts: '<b>Words to symbols:</b> "more than a" is x > a (a not included); "no more than b" is x ≤ b (b included).',
    solve: function (v) { var n = v.b - v.a, ints = []; for (var i = v.a + 1; i <= v.b; i++) ints.push(i); return {
      given: ['x is more than ' + v.a, 'but no more than ' + v.b, 'how many integer scores?'],
      steps: [C('"more than ' + v.a + '" means', 'is ' + v.a + ' included?', ['x > ' + v.a, 'x ≥ ' + v.a], 'x > ' + v.a, '"More than" does not include ' + nn(v.a) + ' itself.'), C('"no more than ' + v.b + '" means', 'is ' + v.b + ' included?', ['x < ' + v.b, 'x ≤ ' + v.b], 'x ≤ ' + v.b, '"No more than" includes ' + nn(v.b) + '.'), S('How many integers satisfy ' + v.a + ' < x ≤ ' + v.b, v.b + ' − ' + v.a, n, 'The scores are ' + ints.join(', ') + ': ' + nn(v.b) + ' − ' + nn(v.a) + ' = ' + nn(n) + '.')],
      final: n + ' scores.', work: W(nn(v.a) + ' < x ≤ ' + nn(v.b) + ': ' + ints.join(', ') + '.', '<b>' + n + '</b> scores.'), ans: n }; },
    draw: function (svg, G, sa, v) { nl(svg, v.a - 1, v.b + 1, function (i) { return i > v.a && i <= v.b; }, sa, { always: true, lo: v.a, hi: v.b, loOpen: true, hiOpen: false }); } });

  reg({ id: 'ineq-smallest', tool: 'tiles', name: 'Inequalities: smallest integer solution',
    re: new RegExp('^Given ' + MINUS + '(\\d+)x([+-])(\\d+)<(-?\\d+), what is the smallest integer value of x\\?$', 'i'),
    get: function (m) { return { p: N(m[1]), q: (m[2] === '-' ? -1 : 1) * N(m[3]), r: N(m[4]) }; },
    gen: function () { var p = ri(2, 8); return { p: p, q: ri(10, 50), r: ri(-5, 8) }; },
    text: function (v) { return 'Given −' + v.p + 'x' + (v.q < 0 ? '−' : '+') + Math.abs(v.q) + '<' + v.r + ', what is the smallest integer value of x?'; },
    ask: 'Find the smallest integer x.', facts: '<b>Dividing by a negative number flips the inequality sign.</b> −5x < −30 becomes x > 6. A strict inequality means the boundary value itself is NOT allowed.',
    solve: function (v) { var rhs = v.r - v.q, b = -rhs / v.p /* x > (q - r)/p */, n = Math.floor(b + 1e-9) + 1; return {
      given: ['−' + v.p + 'x ' + (v.q < 0 ? '− ' : '+ ') + Math.abs(v.q) + ' < ' + v.r, 'the smallest integer x that works'],
      steps: [S('Move the number: the right-hand side after subtracting ' + v.q, v.r + ' − ' + (v.q < 0 ? '(' + v.q + ')' : v.q), rhs, nn(v.r) + ' − ' + (v.q < 0 ? '(' + nn(v.q) + ')' : nn(v.q)) + '. Now −' + nn(v.p) + 'x < ' + nn(rhs) + '.'), S('x is greater than', rhs + ' ÷ (−' + v.p + ') (the sign flips)', b, 'Divide by −' + nn(v.p) + ': ' + nn(rhs) + ' ÷ (−' + nn(v.p) + ') = ' + nn(Math.round(b * 1000) / 1000) + ', and < becomes >.', 3), S('The smallest integer that is greater than ' + nn(Math.round(b * 1000) / 1000), 'the next whole number above', n, 'x > ' + nn(Math.round(b * 1000) / 1000) + ', so the smallest integer is ' + nn(n) + '.')],
      final: 'x = ' + n + '.', work: W('−' + nn(v.p) + 'x < ' + nn(rhs) + ' gives x > ' + nn(Math.round(b * 1000) / 1000) + ' (flip the sign).', 'Smallest integer: <b>' + n + '</b>.'), ans: n }; },
    draw: function (svg, G, sa, v) { var rhs = v.r - v.q, b = -rhs / v.p, n = Math.floor(b + 1e-9) + 1; nl(svg, n - 4, n + 4, function (i) { return i >= n; }, sa, { lo: b, loOpen: true, loLabel: sa ? 'x > ' + nn(Math.round(b * 1000) / 1000) : 'x > ?' }); } });

  reg({ id: 'ineq-largest', tool: 'tiles', name: 'Inequalities: largest integer solution',
    re: new RegExp('^An inequality (\\d+)-(\\d+)\\(x-(\\d+)\\)≥-(\\d+) is satisfied by x\\. Find the largest possible integer x\\.$', 'i'),
    get: function (m) { return { a: N(m[1]), b: N(m[2]), c: N(m[3]), d: N(m[4]) }; },
    gen: function () { var b = ri(2, 8); return { a: ri(3, 12), b: b, c: ri(1, 6), d: ri(10, 40) }; },
    text: function (v) { return 'An inequality ' + v.a + '−' + v.b + '(x−' + v.c + ')≥−' + v.d + ' is satisfied by x. Find the largest possible integer x.'; },
    ask: 'Find the largest integer x.', facts: '<b>Moving a bracket:</b> a − b(x − c) ≥ −d. Take a to the other side, divide by −b (this FLIPS the sign), then add c. Largest integer: round down.',
    solve: function (v) { var s1 = -v.d - v.a, s2 = s1 / -v.b, xmax = v.c + s2, n = Math.floor(xmax + 1e-9); return {
      given: [v.a + ' − ' + v.b + '(x − ' + v.c + ') ≥ −' + v.d, 'the largest integer x that works'],
      steps: [S('Subtract ' + v.a + ' from both sides: −' + v.b + '(x − ' + v.c + ') ≥', '−' + v.d + ' − ' + v.a, s1, '−' + nn(v.d) + ' − ' + nn(v.a) + '.'), S('x − ' + v.c + ' ≤', s1 + ' ÷ (−' + v.b + ') (the sign flips)', s2, nn(s1) + ' ÷ (−' + nn(v.b) + ') = ' + nn(Math.round(s2 * 1000) / 1000) + ', and ≥ becomes ≤.', 3), S('x is at most', 'add ' + v.c, xmax, nn(Math.round(s2 * 1000) / 1000) + ' + ' + nn(v.c) + '.', 3), S('The largest integer x', 'round DOWN', n, nn(Math.round(xmax * 1000) / 1000) + ' rounded down.')],
      final: 'x = ' + n + '.', work: W('−' + nn(v.b) + '(x − ' + nn(v.c) + ') ≥ ' + nn(s1) + ' gives x − ' + nn(v.c) + ' ≤ ' + nn(Math.round(s2 * 1000) / 1000) + ', so x ≤ ' + nn(Math.round(xmax * 1000) / 1000) + '.', 'Largest integer: <b>' + n + '</b>.'), ans: n }; },
    draw: function (svg, G, sa, v) { var xmax = v.c + (-v.d - v.a) / -v.b, n = Math.floor(xmax + 1e-9); nl(svg, n - 4, n + 4, function (i) { return i <= n; }, sa, { hi: xmax, hiOpen: false, hiLabel: sa ? 'x ≤ ' + nn(Math.round(xmax * 1000) / 1000) : 'x ≤ ?' }); } });

  /* ================= Quadratic equations (s2-quadratic-equations) ================= */
  function qroots(a, b, c) { var d = b * b - 4 * a * c; if (d < -1e-9) return null; var s = Math.sqrt(Math.max(d, 0)); return [(-b - s) / (2 * a), (-b + s) / (2 * a)]; }
  function sgnTxt(n) { return (n < 0 ? '− ' : '+ ') + nn(Math.abs(n)); }
  reg({ id: 'qe-dist', tool: 'quad', name: 'Equations: distance between the roots',
    re: new RegExp('^The equation \\((\\d+)x([+-])(\\d+)\\)\\(x([+-])(\\d+)\\)=0 has two roots\\. Find the distance between these roots on a number line\\.$', 'i'),
    get: function (m) { return { p: N(m[1]), q: (m[2] === '-' ? -1 : 1) * N(m[3]), r: (m[4] === '-' ? -1 : 1) * N(m[5]) }; },
    gen: function () { return { p: ri(2, 4), q: pick([-1, 1]) * ri(2, 9), r: pick([-1, 1]) * ri(1, 8) }; },
    text: function (v) { return 'The equation (' + v.p + 'x' + (v.q < 0 ? '−' : '+') + Math.abs(v.q) + ')(x' + (v.r < 0 ? '−' : '+') + Math.abs(v.r) + ')=0 has two roots. Find the distance between these roots on a number line.'; },
    ask: 'Find the distance.', facts: '<b>Null factor law:</b> if a product is 0, one of the brackets is 0. Solve each bracket = 0 for x. The distance between two numbers on a number line is the larger minus the smaller.',
    solve: function (v) { var x1 = -v.q / v.p, x2 = -v.r, d = Math.abs(x1 - x2); return {
      given: ['(' + v.p + 'x ' + sgnTxt(v.q) + ')(x ' + sgnTxt(v.r) + ') = 0', 'the distance between the two roots'],
      steps: [S('The root from the first bracket', v.p + 'x ' + sgnTxt(v.q) + ' = 0', x1, nn(v.p) + 'x = ' + nn(-v.q) + ', so x = ' + nn(-v.q) + ' ÷ ' + nn(v.p) + '.', 3), S('The root from the second bracket', 'x ' + sgnTxt(v.r) + ' = 0', x2, 'x = ' + nn(-v.r) + '.'), S('The distance between the roots', 'larger − smaller', d, nn(Math.max(x1, x2)) + ' − (' + nn(Math.min(x1, x2)) + ').', 3)],
      final: 'The distance is ' + nn(d) + '.', work: W('Roots: x = ' + nn(x1) + ' and x = ' + nn(x2) + '.', 'Distance = <b>' + nn(d) + '</b>.'), ans: d }; } });

  reg({ id: 'qe-diam', tool: 'quad', name: 'Equations: roots as the ends of a diameter',
    re: new RegExp('^The roots of \\(x-(\\d+)\\)\\(x-(\\d+)\\)=0 are the ends of a diameter on the x-axis\\. Find the radius of the circle\\.$', 'i'),
    get: function (m) { return { a: N(m[1]), b: N(m[2]) }; },
    gen: function () { var a = ri(1, 6); return { a: a, b: a + ri(1, 8) }; },
    text: function (v) { return 'The roots of (x−' + v.a + ')(x−' + v.b + ')=0 are the ends of a diameter on the x-axis. Find the radius of the circle.'; },
    ask: 'Find the radius.', facts: '<b>Roots of (x − a)(x − b) = 0</b> are x = a and x = b. The diameter joins them, and the radius is half the diameter.',
    solve: function (v) { var d = Math.abs(v.b - v.a); return {
      given: ['(x − ' + v.a + ')(x − ' + v.b + ') = 0', 'the roots are the ends of a diameter', 'find the radius'],
      steps: [S('The two roots are x = ' + v.a + ' and x = ?', 'x − ' + v.b + ' = 0', v.b, 'Set each bracket to 0: x = ' + nn(v.a) + ' and x = ' + nn(v.b) + '.'), S('The diameter', 'larger root − smaller root', d, nn(Math.max(v.a, v.b)) + ' − ' + nn(Math.min(v.a, v.b)) + '.'), S('The radius', 'half the diameter', d / 2, nn(d) + ' ÷ 2.')],
      final: 'The radius is ' + nn(d / 2) + '.', work: W('Roots ' + nn(v.a) + ' and ' + nn(v.b) + ': diameter = ' + nn(d) + '.', 'Radius = ' + nn(d) + ' ÷ 2 = <b>' + nn(d / 2) + '</b>.'), ans: d / 2 }; },
    draw: function (svg, G, sa, v) { MT.clear(svg); svg.setAttribute('viewBox', '0 0 900 300'); var lo = Math.min(v.a, v.b), hi = Math.max(v.a, v.b), u = Math.min(700 / (hi - lo + 2), 110), x0 = 450 - (hi - lo) * u / 2, cy = 150, r = (hi - lo) / 2;
      svg.appendChild(el('line', { x1: x0 - u, y1: cy, x2: x0 + (hi - lo) * u + u, y2: cy, stroke: '#302e20', 'stroke-width': 2.5 }));
      svg.appendChild(el('circle', { cx: x0 + r * u, cy: cy, r: r * u, fill: sa ? '#cfe8ff' : 'none', 'fill-opacity': 0.5, stroke: '#1c6fb8', 'stroke-width': 3 }));
      [[lo, nn(lo)], [hi, nn(hi)]].forEach(function (p) { svg.appendChild(el('circle', { cx: x0 + (p[0] - lo) * u, cy: cy, r: 7, fill: '#d6336c', stroke: '#fff', 'stroke-width': 2 })); tx(svg, x0 + (p[0] - lo) * u, cy + 26, 'x = ' + p[1], { s: 15, f: '#d6336c' }); });
      svg.appendChild(el('circle', { cx: x0 + r * u, cy: cy, r: 5, fill: sa ? '#2f9e55' : '#adb5bd' })); tx(svg, x0 + r * u, cy - 14, sa ? 'radius ' + nn(r) : 'radius = ?', { s: 17, f: sa ? '#2f9e55' : '#d6336c', w: 900 }); } });

  reg({ id: 'qe-other', tool: 'quad', name: 'Equations: the other root',
    re: new RegExp('^The quadratic (\\d+)x²\\+mx\\+(\\d+)=0 has root (-?\\d+)\\. Find its other root \\(which may equal the given root\\)\\.$', 'i'),
    get: function (m) { return N(m[3]) !== 0 ? { p: N(m[1]), c: N(m[2]), r: N(m[3]) } : null; },
    gen: function () { var sg = pick([-1, 1]), r = sg * ri(1, 6), o = sg * ri(1, 6), p = ri(1, 3); return { p: p, c: p * r * o, r: r }; },
    text: function (v) { return 'The quadratic ' + v.p + 'x²+mx+' + v.c + '=0 has root ' + (v.r < 0 ? '−' : '') + Math.abs(v.r) + '. Find its other root (which may equal the given root).'; },
    ask: 'Find the other root.', facts: '<b>Product of the roots:</b> for ax² + bx + c = 0 the two roots multiply to c ÷ a. So the other root = (c ÷ a) ÷ the known root. (You do not even need m.)',
    solve: function (v) { var prod = v.c / v.p, o = prod / v.r; return {
      given: [v.p + 'x² + mx + ' + v.c + ' = 0', 'one root is ' + v.r, 'find the other root'],
      steps: [S('The product of the two roots', 'c ÷ a = ' + v.c + ' ÷ ' + v.p, prod, 'For ax² + bx + c = 0, root × root = c ÷ a = ' + nn(v.c) + ' ÷ ' + nn(v.p) + '.', 3), S('The other root', 'product ÷ the known root ' + v.r, o, nn(prod) + ' ÷ (' + nn(v.r) + ').', 3)],
      final: 'The other root is ' + nn(o) + '.', work: W('Product of roots = ' + nn(v.c) + ' ÷ ' + nn(v.p) + ' = ' + nn(prod) + '.', 'Other root = ' + nn(prod) + ' ÷ (' + nn(v.r) + ') = <b>' + nn(o) + '</b>.'), ans: o }; } });

  function posRoot(a, b, c) { var r = qroots(a, b, c); return r ? Math.max(r[0], r[1]) : null; }
  reg({ id: 'qe-expand', tool: 'quad', name: 'Equations: expand, rearrange and solve',
    re: new RegExp('^Solve x\\(x\\+(\\d+)\\)=(\\d+)x\\+(\\d+)\\. Give the positive root\\.$', 'i'),
    get: function (m) { var b = N(m[1]) - N(m[2]), c = -N(m[3]); return qroots(1, b, c) ? { p: N(m[1]), q: N(m[2]), r: N(m[3]) } : null; },
    gen: function () { var a = ri(1, 6), b = ri(1, 6); return { p: a + b + ri(0, 3), q: ri(1, 4), r: ri(2, 14) }; },
    text: function (v) { return 'Solve x(x+' + v.p + ')=' + v.q + 'x+' + v.r + '. Give the positive root.'; },
    ask: 'Find the positive root.', facts: '<b>Solving a quadratic:</b> expand the brackets, bring every term to one side so the equation equals 0, then factorise (or use the formula). Check which root is positive.',
    solve: function (v) { var b = v.p - v.q, c = -v.r, rs = qroots(1, b, c), pr = Math.max(rs[0], rs[1]); return {
      given: ['x(x + ' + v.p + ') = ' + v.q + 'x + ' + v.r, 'the positive root'],
      steps: [S('Expand the left side: the coefficient of x in x² + ?x', 'x(x + ' + v.p + ') = x² + ' + v.p + 'x', v.p, 'x(x + ' + nn(v.p) + ') = x² + ' + nn(v.p) + 'x.'), S('Bring everything to the left: the coefficient of x in x² + ?x − ' + v.r + ' = 0', v.p + ' − ' + v.q, b, nn(v.p) + 'x − ' + nn(v.q) + 'x = ' + nn(b) + 'x, and the constant is −' + nn(v.r) + '.'), S('The positive root', 'factorise x² ' + sgnTxt(b) + 'x − ' + v.r + ' = 0', pr, 'Find two numbers that multiply to −' + nn(v.r) + ' and add to ' + nn(b) + ': the roots are ' + nn(rs[0]) + ' and ' + nn(rs[1]) + '.', 3)],
      final: 'The positive root is ' + nn(pr) + '.', work: W('x² + ' + nn(v.p) + 'x = ' + nn(v.q) + 'x + ' + nn(v.r) + ' gives x² ' + sgnTxt(b) + 'x − ' + nn(v.r) + ' = 0.', 'Roots ' + nn(rs[0]) + ' and ' + nn(rs[1]) + '; the positive one is <b>' + nn(pr) + '</b>.'), ans: pr }; } });

  reg({ id: 'qe-square', tool: 'quad', name: 'Equations: a squared bracket',
    re: new RegExp('^Solve \\(x\\+(\\d+)\\)²=(\\d+)x\\+(\\d+)\\. Give the positive root\\.$', 'i'),
    get: function (m) { var b = 2 * N(m[1]) - N(m[2]), c = N(m[1]) * N(m[1]) - N(m[3]); return qroots(1, b, c) ? { p: N(m[1]), q: N(m[2]), r: N(m[3]) } : null; },
    gen: function () { var p = ri(1, 5), r1 = ri(2, 7), r2 = -ri(1, 4); /* x^2 + (2p - q)x + (p^2 - r) with roots r1, r2 */ var q = 2 * p - (-(r1 + r2)), r = p * p - r1 * r2; return { p: p, q: q, r: r }; },
    text: function (v) { return 'Solve (x+' + v.p + ')²=' + v.q + 'x+' + v.r + '. Give the positive root.'; },
    ask: 'Find the positive root.', facts: '<b>Expand (x + p)²</b> = x² + 2px + p² (not x² + p²). Then bring all terms to one side and factorise.',
    solve: function (v) { var b = 2 * v.p - v.q, c = v.p * v.p - v.r, rs = qroots(1, b, c), pr = Math.max(rs[0], rs[1]); return {
      given: ['(x + ' + v.p + ')² = ' + v.q + 'x + ' + v.r, 'the positive root'],
      steps: [S('Expand: the coefficient of x on the left', '2 × ' + v.p, 2 * v.p, '(x + ' + nn(v.p) + ')² = x² + ' + nn(2 * v.p) + 'x + ' + nn(v.p * v.p) + '.'), S('Collect: the coefficient of x in x² + ?x + ? = 0', 'x terms left minus right: ' + 2 * v.p + ' − ' + v.q, b, nn(2 * v.p) + 'x − ' + nn(v.q) + 'x = ' + nn(b) + 'x.'), S('Collect: the constant term', v.p + '² − ' + v.r, c, nn(v.p * v.p) + ' − ' + nn(v.r) + '.'), S('The positive root', 'factorise x² ' + sgnTxt(b) + 'x ' + sgnTxt(c) + ' = 0', pr, 'The roots are ' + nn(rs[0]) + ' and ' + nn(rs[1]) + '.', 3)],
      final: 'The positive root is ' + nn(pr) + '.', work: W('x² + ' + nn(2 * v.p) + 'x + ' + nn(v.p * v.p) + ' = ' + nn(v.q) + 'x + ' + nn(v.r) + ' gives x² ' + sgnTxt(b) + 'x ' + sgnTxt(c) + ' = 0.', 'Roots ' + nn(rs[0]) + ' and ' + nn(rs[1]) + ': positive root <b>' + nn(pr) + '</b>.'), ans: pr }; } });

  reg({ id: 'qe-findm', tool: 'quad', name: 'Equations: find m from a root',
    re: new RegExp('^One root of x²\\+mx([+-])(\\d+)=0 is (-?\\d+)\\. Find m\\.$', 'i'),
    get: function (m) { return N(m[3]) !== 0 ? { c: (m[1] === '-' ? -1 : 1) * N(m[2]), r: N(m[3]) } : null; },
    gen: function () { var r = pick([-1, 1]) * ri(1, 6); return { c: pick([-1, 1]) * ri(2, 12), r: r }; },
    text: function (v) { return 'One root of x²+mx' + (v.c < 0 ? '−' : '+') + Math.abs(v.c) + '=0 is ' + (v.r < 0 ? '−' : '') + Math.abs(v.r) + '. Find m.'; },
    ask: 'Find m.', facts: '<b>A root satisfies the equation:</b> substitute x = the root into the equation, then solve the new (linear) equation for m.',
    solve: function (v) { var sq = v.r * v.r, m = (-sq - v.c) / v.r; return {
      given: ['x² + mx ' + sgnTxt(v.c) + ' = 0', 'x = ' + v.r + ' is a root', 'find m'],
      steps: [S('x² when x = ' + v.r, v.r + '²', sq, '(' + nn(v.r) + ')² = ' + nn(sq) + '.'), S('The value of m × (' + v.r + ')', 'from ' + sq + ' + m(' + v.r + ') ' + sgnTxt(v.c) + ' = 0, move the numbers across', -sq - v.c, nn(v.r) + 'm = −' + nn(sq) + ' ' + (v.c < 0 ? '+ ' : '− ') + nn(Math.abs(v.c)) + '.'), S('m', 'divide by ' + v.r, m, nn(-sq - v.c) + ' ÷ (' + nn(v.r) + ').', 3)],
      final: 'm = ' + nn(m) + '.', work: W('Put x = ' + nn(v.r) + ': ' + nn(sq) + ' + ' + nn(v.r) + 'm ' + sgnTxt(v.c) + ' = 0.', nn(v.r) + 'm = ' + nn(-sq - v.c) + ', so m = <b>' + nn(m) + '</b>.'), ans: m }; } });

  reg({ id: 'qe-rect', tool: 'quad', name: 'Equations: a rectangle’s perimeter from its area',
    re: new RegExp('^A rectangle.s length is (\\d+) cm more than its width\\. Its area is (\\d+) cm²\\. Find its perimeter\\.$', 'i'),
    get: function (m) { var d = N(m[1]), A = N(m[2]), w = (-d + Math.sqrt(d * d + 4 * A)) / 2; return w > 0 ? { d: d, A: A } : null; },
    gen: function () { var w = ri(2, 12), d = ri(1, 9); return { d: d, A: w * (w + d) }; },
    text: function (v) { return 'A rectangle’s length is ' + v.d + ' cm more than its width. Its area is ' + v.A + ' cm². Find its perimeter.'; },
    ask: 'Find the perimeter (cm).', facts: '<b>Setting up:</b> let the width be w, so the length is w + d and the area is w(w + d). Solve the quadratic, keep the positive width, then the perimeter is 2 × (length + width).',
    solve: function (v) { var rs = qroots(1, v.d, -v.A), w = Math.max(rs[0], rs[1]), L = w + v.d, P = 2 * (w + L); return {
      given: ['length = width + ' + v.d + ' cm', 'area = ' + v.A + ' cm²', 'find the perimeter'],
      steps: [S('Rearranged: w² + ' + v.d + 'w − ? = 0. The missing number is', 'the area', v.A, 'w(w + ' + nn(v.d) + ') = ' + nn(v.A) + ' gives w² + ' + nn(v.d) + 'w − ' + nn(v.A) + ' = 0.'), S('The width (cm)', 'solve w² + ' + v.d + 'w − ' + v.A + ' = 0, positive root', w, 'The roots are ' + nn(rs[0]) + ' and ' + nn(rs[1]) + '; a width must be positive.', 3), S('The length (cm)', 'width + ' + v.d, L, nn(w) + ' + ' + nn(v.d) + '.', 3), S('The perimeter (cm)', '2 × (length + width)', P, '2 × (' + nn(L) + ' + ' + nn(w) + ').', 3)],
      final: 'The perimeter is ' + nn(P) + ' cm.', work: W('w² + ' + nn(v.d) + 'w − ' + nn(v.A) + ' = 0 gives w = ' + nn(w) + ' (positive).', 'L = ' + nn(L) + '; perimeter = 2 × (' + nn(L) + ' + ' + nn(w) + ') = <b>' + nn(P) + ' cm</b>.'), ans: P }; } });

  reg({ id: 'qe-recip', tool: 'quad', name: 'Equations: the sum of the reciprocals of the roots',
    re: new RegExp('^The roots of (\\d+)x²-(\\d+)x\\+(\\d+)=0 are positive\\. Find the sum of their reciprocals, counting a repeated root twice\\.' + TAIL + '$', 'i'),
    get: function (m) { var p = N(m[1]), q = N(m[2]), r = N(m[3]); return q * q - 4 * p * r >= -1e-9 ? { p: p, q: q, r: r, dp: m[4] ? N(m[4]) : 0 } : null; },
    gen: function () { var p = ri(1, 4), a = ri(1, 5), b = ri(1, 5); return { p: p, q: p * (a + b), r: p * a * b, dp: pick([0, 3]) }; },
    text: function (v) { return 'The roots of ' + v.p + 'x²−' + v.q + 'x+' + v.r + '=0 are positive. Find the sum of their reciprocals, counting a repeated root twice.' + dpt(v); },
    ask: 'Find the sum of the reciprocals.', facts: '<b>Sum and product of roots:</b> for ax² + bx + c = 0, sum = −b ÷ a and product = c ÷ a. And 1/α + 1/β = (α + β) ÷ (αβ).',
    solve: function (v) { var sum = v.q / v.p, prod = v.r / v.p, rec = sum / prod; return {
      given: [v.p + 'x² − ' + v.q + 'x + ' + v.r + ' = 0', 'positive roots', 'the sum of the reciprocals of the roots'],
      steps: [S('The sum of the roots', '−b ÷ a = ' + v.q + ' ÷ ' + v.p, sum, nn(v.q) + ' ÷ ' + nn(v.p) + '.', 4), S('The product of the roots', 'c ÷ a = ' + v.r + ' ÷ ' + v.p, prod, nn(v.r) + ' ÷ ' + nn(v.p) + '.', 4), S('1/α + 1/β', 'sum ÷ product', rec, nn(Math.round(sum * 1e4) / 1e4) + ' ÷ ' + nn(Math.round(prod * 1e4) / 1e4) + ' (= ' + nn(v.q) + ' ÷ ' + nn(v.r) + ').', 3)],
      final: 'The sum of the reciprocals is ' + fin(rec, v.dp) + '.', work: W('Sum = ' + nn(v.q) + '/' + nn(v.p) + ', product = ' + nn(v.r) + '/' + nn(v.p) + '.', '1/α + 1/β = sum ÷ product = ' + nn(v.q) + '/' + nn(v.r) + ' = <b>' + fin(rec, v.dp) + '</b>.'), ans: rec }; } });

  reg({ id: 'qe-sqroot', tool: 'quad', name: 'Equations: the square of the positive root',
    re: new RegExp('^Solve x²([+-])(\\d+)x([+-])(\\d+)=0\\. Find the square of its positive root\\.$', 'i'),
    get: function (m) { var b = (m[1] === '-' ? -1 : 1) * N(m[2]), c = (m[3] === '-' ? -1 : 1) * N(m[4]); var r = qroots(1, b, c); return r && Math.max(r[0], r[1]) > 0 ? { b: b, c: c } : null; },
    gen: function () { var r1 = ri(2, 9), r2 = -ri(1, 8); return { b: -(r1 + r2), c: r1 * r2 }; },
    text: function (v) { return 'Solve x²' + (v.b < 0 ? '−' : '+') + Math.abs(v.b) + 'x' + (v.c < 0 ? '−' : '+') + Math.abs(v.c) + '=0. Find the square of its positive root.'; },
    ask: 'Find the square of the positive root.', facts: '<b>Factorising x² + bx + c:</b> find two numbers that multiply to c and add to b. Each number gives a root with the OPPOSITE sign. Square the positive root at the end.',
    solve: function (v) { var rs = qroots(1, v.b, v.c), r = Math.max(rs[0], rs[1]); return {
      given: ['x² ' + sgnTxt(v.b) + 'x ' + sgnTxt(v.c) + ' = 0', 'the square of the positive root'],
      steps: [S('The negative root', 'two numbers multiply to ' + v.c + ' and add to ' + v.b + '; try factor pairs of ' + Math.abs(v.c), Math.min(rs[0], rs[1]), 'The factors are (x ' + sgnTxt(-rs[0]) + ')(x ' + sgnTxt(-rs[1]) + '), so the roots are ' + nn(rs[0]) + ' and ' + nn(rs[1]) + '.'), S('The positive root', 'the root of (x ' + sgnTxt(-r) + ') = 0', r, 'x ' + sgnTxt(-r) + ' = 0 gives x = ' + nn(r) + '.'), S('The square of the positive root', r + '²', r * r, nn(r) + ' × ' + nn(r) + '.')],
      final: 'The answer is ' + nn(r * r) + '.', work: W('(x ' + sgnTxt(-rs[0]) + ')(x ' + sgnTxt(-rs[1]) + ') = 0: roots ' + nn(rs[0]) + ' and ' + nn(rs[1]) + '.', 'Positive root ' + nn(r) + ', squared = <b>' + nn(r * r) + '</b>.'), ans: r * r }; } });

  reg({ id: 'qe-consec', tool: 'quad', name: 'Equations: consecutive even integers',
    re: /^Two consecutive positive even integers have product (\d+)\. Find their sum\.$/i,
    get: function (m) { var P = N(m[1]), n = -1 + Math.sqrt(1 + P); return Math.abs(n - Math.round(n)) < 1e-9 && n > 0 && Math.round(n) % 2 === 0 ? { P: P } : null; },
    gen: function () { var n = 2 * ri(1, 12); return { P: n * (n + 2) }; },
    text: function (v) { return 'Two consecutive positive even integers have product ' + v.P + '. Find their sum.'; },
    ask: 'Find their sum.', facts: '<b>Consecutive even integers:</b> if the smaller is n, the next is n + 2. Their product n(n + 2) = P gives n² + 2n − P = 0.',
    solve: function (v) { var n = -1 + Math.sqrt(1 + v.P), S2 = 2 * n + 2; return {
      given: ['two consecutive positive even integers: n and n + 2', 'their product is ' + v.P, 'find their sum'],
      steps: [S('The equation n(n + 2) = ' + v.P + ' becomes n² + 2n − ? = 0. The missing number is', 'the product', v.P, 'n² + 2n = ' + nn(v.P) + ', so n² + 2n − ' + nn(v.P) + ' = 0.'), S('The smaller integer n', 'solve n² + 2n − ' + v.P + ' = 0 (positive)', n, 'Try pairs of even numbers that multiply to ' + nn(v.P) + ' and differ by 2.'), S('The larger integer', 'n + 2', n + 2, nn(n) + ' + 2.'), S('Their sum', 'n + (n + 2)', S2, nn(n) + ' + ' + nn(n + 2) + '.')],
      final: 'The sum is ' + nn(S2) + '.', work: W('n(n + 2) = ' + nn(v.P) + ' gives n = ' + nn(n) + ' and n + 2 = ' + nn(n + 2) + '.', 'Sum = ' + nn(n) + ' + ' + nn(n + 2) + ' = <b>' + nn(S2) + '</b>.'), ans: S2 }; } });

  /* ================= Linear equations in two variables (s2-linear-equations-in-two-variables) ================= */
  function solve2(a1, b1, c1, a2, b2, c2) { var d = a1 * b2 - a2 * b1; return d ? { x: (c1 * b2 - c2 * b1) / d, y: (a1 * c2 - a2 * c1) / d, d: d } : null; }
  reg({ id: 'le-intercept', tool: 'tiles', name: 'Two variables: a line from its x-intercept',
    re: /^A line (\d+)x\+(\d+)y=c has x-intercept (\d+)\. Find its y-coordinate when x=(\d+)\.$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), p: N(m[3]), q: N(m[4]) }; },
    gen: function () { var a = ri(2, 5), b = ri(2, 5), p = ri(3, 9); return { a: a, b: b, p: p, q: ri(1, p - 1) }; },
    text: function (v) { return 'A line ' + v.a + 'x+' + v.b + 'y=c has x-intercept ' + v.p + '. Find its y-coordinate when x=' + v.q + '.'; },
    ask: 'Find y.', facts: '<b>Intercept:</b> the x-intercept is where y = 0. Substitute that point to find c, then substitute the new x to find y.',
    solve: function (v) { var c = v.a * v.p, y = (c - v.a * v.q) / v.b; return {
      given: [v.a + 'x + ' + v.b + 'y = c', 'the x-intercept is ' + v.p + ' (the point (' + v.p + ', 0))', 'find y when x = ' + v.q],
      steps: [S('c', 'put x = ' + v.p + ', y = 0 in ' + v.a + 'x + ' + v.b + 'y = c', c, nn(v.a) + ' × ' + nn(v.p) + ' + ' + nn(v.b) + ' × 0.'), S(v.b + 'y when x = ' + v.q, 'c − ' + v.a + ' × ' + v.q, c - v.a * v.q, nn(c) + ' − ' + nn(v.a * v.q) + '.'), S('y', v.b + 'y ÷ ' + v.b, y, nn(c - v.a * v.q) + ' ÷ ' + nn(v.b) + '.', 3)],
      final: 'y = ' + nn(y) + '.', work: W('c = ' + nn(v.a) + ' × ' + nn(v.p) + ' = ' + nn(c) + '. Then ' + nn(v.a * v.q) + ' + ' + nn(v.b) + 'y = ' + nn(c) + '.', 'y = ' + nn(c - v.a * v.q) + ' ÷ ' + nn(v.b) + ' = <b>' + nn(y) + '</b>.'), ans: y }; } });

  reg({ id: 'le-intersect', tool: 'tiles', name: 'Two variables: where two lines meet',
    re: new RegExp('^The lines y=(\\d+)x\\+(\\d+) and y=' + MINUS + '(\\d+)x\\+(\\d+) intersect\\. Find the sum of the coordinates of their intersection\\.$', 'i'),
    get: function (m) { return { a: N(m[1]), b: N(m[2]), c: N(m[3]), d: N(m[4]) }; },
    gen: function () { var a = ri(1, 4), c = ri(1, 4), x = ri(1, 7), b = ri(1, 6); return { a: a, b: b, c: c, d: b + (a + c) * x }; },
    text: function (v) { return 'The lines y=' + v.a + 'x+' + v.b + ' and y=−' + v.c + 'x+' + v.d + ' intersect. Find the sum of the coordinates of their intersection.'; },
    ask: 'Find x + y.', facts: '<b>Intersection:</b> at the meeting point both lines give the same y, so set the two right-hand sides equal and solve for x; then find y from either line.',
    solve: function (v) { var x = (v.d - v.b) / (v.a + v.c), y = v.a * x + v.b; return {
      given: ['y = ' + v.a + 'x + ' + v.b, 'y = −' + v.c + 'x + ' + v.d, 'x + y at the point where they meet'],
      steps: [S('x: from ' + v.a + 'x + ' + v.b + ' = −' + v.c + 'x + ' + v.d + ', the number of x’s on the left', v.a + ' + ' + v.c, v.a + v.c, 'Collect x terms: ' + nn(v.a) + 'x + ' + nn(v.c) + 'x = ' + nn(v.a + v.c) + 'x.'), S('The numbers on the right: ' + v.d + ' − ' + v.b, 'collect the constants', v.d - v.b, nn(v.d) + ' − ' + nn(v.b) + '.'), S('x', (v.d - v.b) + ' ÷ ' + (v.a + v.c), x, nn(v.d - v.b) + ' ÷ ' + nn(v.a + v.c) + '.', 3), S('y', v.a + 'x + ' + v.b, y, nn(v.a) + ' × ' + nn(x) + ' + ' + nn(v.b) + '.', 3), S('x + y', 'add the coordinates', x + y, nn(x) + ' + ' + nn(y) + '.', 3)],
      final: 'x + y = ' + nn(x + y) + '.', work: W(nn(v.a + v.c) + 'x = ' + nn(v.d - v.b) + ' gives x = ' + nn(x) + '; y = ' + nn(v.a) + ' × ' + nn(x) + ' + ' + nn(v.b) + ' = ' + nn(y) + '.', 'Sum = <b>' + nn(x + y) + '</b>.'), ans: x + y }; },
    draw: function (svg, G, sa, v) { var x = (v.d - v.b) / (v.a + v.c), y = v.a * x + v.b, f1 = function (t) { return v.a * t + v.b; }, f2 = function (t) { return -v.c * t + v.d; };
      CH.plot(svg, f1, 0, Math.max(2 * x, x + 3), { fns: [{ f: f2, c: '#ff922b', w: 3.5 }], marks: sa ? [{ x: x, y: y, t: '(' + nn(x) + ', ' + nn(y) + ')', c: '#2f9e55' }] : [] }); } });

  reg({ id: 'le-subst', tool: 'tiles', name: 'Two variables: substitution',
    re: new RegExp('^Numbers x and y satisfy x=(\\d+)y\\+(\\d+) and (\\d+)x-y=(\\d+)\\. Find x-y\\.$', 'i'),
    get: function (m) { var p = N(m[1]), q = N(m[2]), r = N(m[3]), s = N(m[4]); return r * p - 1 !== 0 ? { p: p, q: q, r: r, s: s } : null; },
    gen: function () { var p = ri(1, 3), q = ri(1, 4), r = ri(2, 4), y = ri(1, 6); return { p: p, q: q, r: r, s: r * (p * y + q) - y }; },
    text: function (v) { return 'Numbers x and y satisfy x=' + v.p + 'y+' + v.q + ' and ' + v.r + 'x−y=' + v.s + '. Find x−y.'; },
    ask: 'Find x − y.', facts: '<b>Substitution:</b> when one equation says x = (something in y), replace x in the other equation by that expression, solve for y, then find x.',
    solve: function (v) { var k = v.r * v.p - 1, rhs = v.s - v.r * v.q, y = rhs / k, x = v.p * y + v.q; return {
      given: ['x = ' + v.p + 'y + ' + v.q, v.r + 'x − y = ' + v.s, 'find x − y'],
      steps: [S('The number of y’s after substituting x', v.r + '(' + v.p + 'y + ' + v.q + ') − y', k, nn(v.r) + '(' + nn(v.p) + 'y + ' + nn(v.q) + ') − y = ' + nn(v.r * v.p) + 'y + ' + nn(v.r * v.q) + ' − y = ' + nn(k) + 'y + ' + nn(v.r * v.q) + '.'), S('The right-hand number: ' + v.s + ' − ' + v.r * v.q, 'move the constant across', rhs, nn(v.s) + ' − ' + nn(v.r * v.q) + '.'), S('y', rhs + ' ÷ ' + k, y, nn(rhs) + ' ÷ ' + nn(k) + '.', 3), S('x', v.p + 'y + ' + v.q, x, nn(v.p) + ' × ' + nn(y) + ' + ' + nn(v.q) + '.', 3), S('x − y', 'subtract', x - y, nn(x) + ' − ' + nn(y) + '.', 3)],
      final: 'x − y = ' + nn(x - y) + '.', work: W(nn(k) + 'y + ' + nn(v.r * v.q) + ' = ' + nn(v.s) + ', so y = ' + nn(y) + ' and x = ' + nn(x) + '.', 'x − y = <b>' + nn(x - y) + '</b>.'), ans: x - y }; } });

  reg({ id: 'le-rect', tool: 'tiles', name: 'Two variables: a rectangle’s area',
    re: /^A rectangle has length L=(\d+)W\+(\d+) and perimeter (\d+) cm\. Find its area in cm²\.$/i,
    get: function (m) { var a = N(m[1]), b = N(m[2]), P = N(m[3]), W2 = (P / 2 - b) / (a + 1); return W2 > 0 ? { a: a, b: b, P: P } : null; },
    gen: function () { var a = ri(1, 3), b = ri(1, 4), w = ri(2, 8); return { a: a, b: b, P: 2 * (w + a * w + b) }; },
    text: function (v) { return 'A rectangle has length L=' + v.a + 'W+' + v.b + ' and perimeter ' + v.P + ' cm. Find its area in cm².'; },
    ask: 'Find the area (cm²).', facts: '<b>Perimeter</b> = 2 × (length + width), so length + width = half the perimeter. Substitute L = aW + b, solve for W, then find L and the area.',
    solve: function (v) { var half = v.P / 2, k = v.a + 1, rhs = half - v.b, W2 = rhs / k, L = v.a * W2 + v.b, A = L * W2; return {
      given: ['length L = ' + v.a + 'W + ' + v.b, 'perimeter ' + v.P + ' cm', 'find the area'],
      steps: [S('L + W (half the perimeter)', v.P + ' ÷ 2', half, nn(v.P) + ' ÷ 2.'), S('The number of W’s in L + W', '(' + v.a + 'W + ' + v.b + ') + W', k, 'L + W = ' + nn(k) + 'W + ' + nn(v.b) + '.'), S('W', '(' + half + ' − ' + v.b + ') ÷ ' + k, W2, nn(rhs) + ' ÷ ' + nn(k) + '.', 3), S('L', v.a + 'W + ' + v.b, L, nn(v.a) + ' × ' + nn(W2) + ' + ' + nn(v.b) + '.', 3), S('The area (cm²)', 'L × W', A, nn(L) + ' × ' + nn(W2) + '.', 3)],
      final: 'The area is ' + nn(A) + ' cm².', work: W('L + W = ' + nn(half) + ', so ' + nn(k) + 'W + ' + nn(v.b) + ' = ' + nn(half) + ' and W = ' + nn(W2) + ', L = ' + nn(L) + '.', 'Area = ' + nn(L) + ' × ' + nn(W2) + ' = <b>' + nn(A) + ' cm²</b>.'), ans: A }; } });

  reg({ id: 'le-masses', tool: 'tiles', name: 'Two variables: simultaneous equations, a combination',
    re: /^Two unknown masses x and y satisfy (\d+)x\+(\d+)y=(\d+) and (\d+)x\+(\d+)y=(\d+)\. Find the value of (\d+)x-y\.$/i,
    get: function (m) { var s = solve2(N(m[1]), N(m[2]), N(m[3]), N(m[4]), N(m[5]), N(m[6])); return s ? { a1: N(m[1]), b1: N(m[2]), c1: N(m[3]), a2: N(m[4]), b2: N(m[5]), c2: N(m[6]), k: N(m[7]) } : null; },
    gen: function () { var x = ri(1, 6), y = ri(1, 6), a1 = ri(1, 4), b1 = ri(1, 4), a2 = ri(2, 5), b2 = ri(1, 5); if (a1 * b2 === a2 * b1) b2++; return { a1: a1, b1: b1, c1: a1 * x + b1 * y, a2: a2, b2: b2, c2: a2 * x + b2 * y, k: ri(1, 3) }; },
    text: function (v) { return 'Two unknown masses x and y satisfy ' + v.a1 + 'x+' + v.b1 + 'y=' + v.c1 + ' and ' + v.a2 + 'x+' + v.b2 + 'y=' + v.c2 + '. Find the value of ' + v.k + 'x−y.'; },
    ask: 'Find the value.', facts: '<b>Elimination:</b> multiply the equations so one letter has the same number of copies in both, then add or subtract to remove it. Solve for the other, substitute back, and only then evaluate the combination asked for.',
    solve: function (v) { var s = solve2(v.a1, v.b1, v.c1, v.a2, v.b2, v.c2), ans = v.k * s.x - s.y, m1 = v.a2, m2 = v.a1; return {
      given: [v.a1 + 'x + ' + v.b1 + 'y = ' + v.c1, v.a2 + 'x + ' + v.b2 + 'y = ' + v.c2, 'find ' + v.k + 'x − y'],
      steps: [S('The y coefficient after eliminating x: ' + v.a1 + '×(eq 2) − ' + v.a2 + '×(eq 1)', v.a1 + '×' + v.b2 + ' − ' + v.a2 + '×' + v.b1, v.a1 * v.b2 - v.a2 * v.b1, 'Multiply eq 1 by ' + nn(m1) + ' and eq 2 by ' + nn(m2) + ' so the x terms match, then subtract: the y coefficient is ' + nn(v.a1) + '×' + nn(v.b2) + ' − ' + nn(v.a2) + '×' + nn(v.b1) + '.'), S('The right-hand number: ' + v.a1 + '×' + v.c2 + ' − ' + v.a2 + '×' + v.c1, 'same combination of the constants', v.a1 * v.c2 - v.a2 * v.c1, nn(v.a1) + '×' + nn(v.c2) + ' − ' + nn(v.a2) + '×' + nn(v.c1) + '.'), S('y', 'divide', s.y, nn(v.a1 * v.c2 - v.a2 * v.c1) + ' ÷ ' + nn(v.a1 * v.b2 - v.a2 * v.b1) + '.', 3), S('x', 'from eq 1: (' + v.c1 + ' − ' + v.b1 + 'y) ÷ ' + v.a1, s.x, '(' + nn(v.c1) + ' − ' + nn(v.b1) + ' × ' + nn(s.y) + ') ÷ ' + nn(v.a1) + '.', 3), S(v.k + 'x − y', 'substitute', ans, nn(v.k) + ' × ' + nn(s.x) + ' − ' + nn(s.y) + '.', 3)],
      final: nn(v.k) + 'x − y = ' + nn(ans) + '.', work: W('Eliminating x gives y = ' + nn(s.y) + ', then x = ' + nn(s.x) + '.', nn(v.k) + 'x − y = ' + nn(v.k) + ' × ' + nn(s.x) + ' − ' + nn(s.y) + ' = <b>' + nn(ans) + '</b>.'), ans: ans }; } });

  reg({ id: 'le-tickets', tool: 'tiles', name: 'Two variables: adult and child tickets',
    re: /^Adult tickets cost \$(\d+) and child tickets cost \$(\d+)\. A group buys (\d+) tickets for \$(\d+)\. How many adult tickets were bought\?$/i,
    get: function (m) { var a = N(m[1]), c = N(m[2]), n = N(m[3]), T = N(m[4]), A = (T - c * n) / (a - c); return a !== c && A >= 0 && A <= n && Math.abs(A - Math.round(A)) < 1e-9 ? { a: a, c: c, n: n, T: T } : null; },
    gen: function () { var c = ri(1, 4), a = c + ri(1, 4), n = ri(4, 12), A = ri(1, n - 1); return { a: a, c: c, n: n, T: a * A + c * (n - A) }; },
    text: function (v) { return 'Adult tickets cost $' + v.a + ' and child tickets cost $' + v.c + '. A group buys ' + v.n + ' tickets for $' + v.T + '. How many adult tickets were bought?'; },
    ask: 'How many adult tickets?', facts: '<b>All-the-same assumption:</b> pretend every ticket is the cheaper (child) ticket and see how much money is missing. Each adult ticket adds the price difference.',
    solve: function (v) { var all = v.c * v.n, miss = v.T - all, d = v.a - v.c, A = miss / d; return {
      given: ['adult $' + v.a + ', child $' + v.c, v.n + ' tickets cost $' + v.T, 'how many adult tickets?'],
      steps: [S('Cost if all ' + v.n + ' tickets were child tickets ($)', v.n + ' × ' + v.c, all, nn(v.n) + ' × ' + nn(v.c) + '.'), S('The money still to explain ($)', v.T + ' − ' + all, miss, nn(v.T) + ' − ' + nn(all) + '.'), S('Extra cost of one adult ticket ($)', v.a + ' − ' + v.c, d, '$' + nn(v.a) + ' − $' + nn(v.c) + '.'), S('The number of adult tickets', miss + ' ÷ ' + d, A, nn(miss) + ' ÷ ' + nn(d) + '.')],
      final: nn(A) + ' adult tickets.', work: W('All child: $' + nn(all) + '. Missing: $' + nn(miss) + '. Each adult adds $' + nn(d) + '.', 'Adults = ' + nn(miss) + ' ÷ ' + nn(d) + ' = <b>' + nn(A) + '</b>.'), ans: A }; } });

  reg({ id: 'le-coins', tool: 'tiles', name: 'Two variables: coins of two values',
    re: /^A jar contains (\d+) coins, each worth either (\d+) cents or (\d+) cents\. Their total value is (\d+) cents\. Find the number of higher-value coins\.$/i,
    get: function (m) { var n = N(m[1]), p = N(m[2]), q = N(m[3]), T = N(m[4]), k = (T - p * n) / (q - p); return q > p && k >= 0 && k <= n && Math.abs(k - Math.round(k)) < 1e-9 ? { n: n, p: p, q: q, T: T } : null; },
    gen: function () { var p = ri(1, 5), q = p + ri(2, 6), n = ri(4, 12), k = ri(1, n - 1); return { n: n, p: p, q: q, T: p * (n - k) + q * k }; },
    text: function (v) { return 'A jar contains ' + v.n + ' coins, each worth either ' + v.p + ' cents or ' + v.q + ' cents. Their total value is ' + v.T + ' cents. Find the number of higher-value coins.'; },
    ask: 'How many higher-value coins?', facts: '<b>Assume all the same:</b> if every coin were the lower value, the total would be n × p. Each higher-value coin adds (q − p) to that.',
    solve: function (v) { var base = v.n * v.p, extra = v.T - base, d = v.q - v.p, k = extra / d; return {
      given: [v.n + ' coins, each ' + v.p + 'c or ' + v.q + 'c', 'total value ' + v.T + ' cents', 'how many ' + v.q + 'c coins?'],
      steps: [S('Value if every coin were ' + v.p + 'c (cents)', v.n + ' × ' + v.p, base, nn(v.n) + ' × ' + nn(v.p) + '.'), S('The extra value to explain (cents)', v.T + ' − ' + base, extra, nn(v.T) + ' − ' + nn(base) + '.'), S('Extra value of one higher coin (cents)', v.q + ' − ' + v.p, d, nn(v.q) + ' − ' + nn(v.p) + '.'), S('The number of higher-value coins', extra + ' ÷ ' + d, k, nn(extra) + ' ÷ ' + nn(d) + '.')],
      final: nn(k) + ' higher-value coins.', work: W('All low: ' + nn(base) + 'c. Extra: ' + nn(extra) + 'c. Each ' + nn(v.q) + 'c coin adds ' + nn(d) + 'c.', 'Higher coins = ' + nn(extra) + ' ÷ ' + nn(d) + ' = <b>' + nn(k) + '</b>.'), ans: k }; } });

  reg({ id: 'le-xy', tool: 'tiles', name: 'Two variables: find xy',
    re: /^Solve (\d+)x\+(\d+)y=(-?\d+) and (\d+)x-(\d+)y=(-?\d+)\. Find xy\.$/i,
    get: function (m) { var s = solve2(N(m[1]), N(m[2]), N(m[3]), N(m[4]), -N(m[5]), N(m[6])); return s ? { a1: N(m[1]), b1: N(m[2]), c1: N(m[3]), a2: N(m[4]), b2: N(m[5]), c2: N(m[6]) } : null; },
    gen: function () { var x = ri(1, 7), y = ri(1, 6), a = ri(1, 4), b = ri(1, 4), d = ri(1, 4), e = ri(1, 4); if (a * e + d * b === 0) e++; return { a1: a, b1: b, c1: a * x + b * y, a2: d, b2: e, c2: d * x - e * y }; },
    text: function (v) { return 'Solve ' + v.a1 + 'x+' + v.b1 + 'y=' + v.c1 + ' and ' + v.a2 + 'x−' + v.b2 + 'y=' + v.c2 + '. Find xy.'; },
    ask: 'Find xy.', facts: '<b>Elimination:</b> when the y terms are +by and −ey, adding the equations (after matching the numbers) removes y. Find x, then y, and only then multiply them.',
    solve: function (v) { var s = solve2(v.a1, v.b1, v.c1, v.a2, -v.b2, v.c2); return {
      given: [v.a1 + 'x + ' + v.b1 + 'y = ' + v.c1, v.a2 + 'x − ' + v.b2 + 'y = ' + v.c2, 'find xy'],
      steps: [S('Multiply eq 1 by ' + v.b2 + ' and eq 2 by ' + v.b1 + ' then add: the x coefficient', v.a1 + '×' + v.b2 + ' + ' + v.a2 + '×' + v.b1, v.a1 * v.b2 + v.a2 * v.b1, 'The y terms become ' + nn(v.b1 * v.b2) + 'y and −' + nn(v.b1 * v.b2) + 'y, so they cancel.'), S('The right-hand number', v.c1 + '×' + v.b2 + ' + ' + v.c2 + '×' + v.b1, v.c1 * v.b2 + v.c2 * v.b1, nn(v.c1) + '×' + nn(v.b2) + ' + ' + nn(v.c2) + '×' + nn(v.b1) + '.'), S('x', 'divide', s.x, nn(v.c1 * v.b2 + v.c2 * v.b1) + ' ÷ ' + nn(v.a1 * v.b2 + v.a2 * v.b1) + '.', 3), S('y', 'from eq 1', s.y, '(' + nn(v.c1) + ' − ' + nn(v.a1) + ' × ' + nn(s.x) + ') ÷ ' + nn(v.b1) + '.', 3), S('xy', 'multiply', s.x * s.y, nn(s.x) + ' × ' + nn(s.y) + '.', 3)],
      final: 'xy = ' + nn(s.x * s.y) + '.', work: W('x = ' + nn(s.x) + ', y = ' + nn(s.y) + '.', 'xy = <b>' + nn(s.x * s.y) + '</b>.'), ans: s.x * s.y }; } });

  /* ================= Expansion and factorisation (s2-expansion-factorisation) ================= */
  reg({ id: 'ef-sub', tool: 'tiles', name: 'Expand: subtract a bracket, then evaluate',
    re: /^The expression (\d+)x²\+(\d+)x-\((\d+)x²-(\d+)x\) equals x²\+mx for every x\. Find its value at x=m\.$/i,
    get: function (m) { return N(m[1]) - N(m[3]) === 1 ? { a: N(m[1]), b: N(m[2]), c: N(m[3]), d: N(m[4]) } : null; },
    gen: function () { var c = ri(1, 4); return { a: c + 1, b: ri(1, 6), c: c, d: ri(1, 6) }; },
    text: function (v) { return 'The expression ' + v.a + 'x²+' + v.b + 'x−(' + v.c + 'x²−' + v.d + 'x) equals x²+mx for every x. Find its value at x=m.'; },
    ask: 'Find the value at x = m.', facts: '<b>Subtracting a bracket</b> changes the sign of EVERY term inside it: −(cx² − dx) = −cx² + dx. Then collect like terms and compare with x² + mx.',
    solve: function (v) { var m = v.b + v.d, val = m * m + m * m; return {
      given: [v.a + 'x² + ' + v.b + 'x − (' + v.c + 'x² − ' + v.d + 'x) = x² + mx', 'find the value of the expression at x = m'],
      steps: [S('The x² terms: ' + v.a + ' − ' + v.c, 'check it is 1', v.a - v.c, nn(v.a) + 'x² − ' + nn(v.c) + 'x² = ' + nn(v.a - v.c) + 'x².'), S('The x terms: ' + v.b + ' + ' + v.d + ' (the minus outside flips −' + v.d + 'x)', 'this is m', m, nn(v.b) + 'x − (−' + nn(v.d) + 'x) = ' + nn(v.b) + 'x + ' + nn(v.d) + 'x = ' + nn(m) + 'x.'), S('m²', m + '²', m * m, 'Put x = m = ' + nn(m) + ': x² = ' + nn(m * m) + '.'), S('x² + mx at x = m', 'm² + m²', val, nn(m * m) + ' + ' + nn(m) + ' × ' + nn(m) + '.')],
      final: 'The value is ' + nn(val) + '.', work: W('Expression = x² + ' + nn(m) + 'x, so m = ' + nn(m) + '.', 'At x = ' + nn(m) + ': ' + nn(m * m) + ' + ' + nn(m * m) + ' = <b>' + nn(val) + '</b>.'), ans: val }; } });

  reg({ id: 'ef-coef', tool: 'tiles', name: 'Expand: find m from a coefficient',
    re: /^The coefficient of x in (\d+)\(x²\+mx\)-(\d+)\(x²-(\d+)x\) is (-?\d+)\. Find m\.$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), c: N(m[3]), k: N(m[4]) }; },
    gen: function () { var a = ri(1, 4), b = ri(1, 4), c = ri(1, 5), mm = ri(1, 8); return { a: a, b: b, c: c, k: a * mm + b * c }; },
    text: function (v) { return 'The coefficient of x in ' + v.a + '(x²+mx)−' + v.b + '(x²−' + v.c + 'x) is ' + v.k + '. Find m.'; },
    ask: 'Find m.', facts: '<b>Expand each bracket</b> (multiply every term inside), watching the minus sign in front of the second bracket, then read off the x terms.',
    solve: function (v) { var fromFirst = v.a, fromSecond = v.b * v.c, rest = v.k - fromSecond, m = rest / v.a; return {
      given: [v.a + '(x² + mx) − ' + v.b + '(x² − ' + v.c + 'x)', 'the coefficient of x is ' + v.k, 'find m'],
      steps: [S('The x term from the second bracket: −' + v.b + ' × (−' + v.c + 'x)', 'minus times minus is plus', fromSecond, '−' + nn(v.b) + ' × (−' + nn(v.c) + 'x) = +' + nn(fromSecond) + 'x.'), S('So the first bracket must give', v.k + ' − ' + fromSecond, rest, nn(v.k) + ' − ' + nn(fromSecond) + '.'), S('The x term from the first bracket is ' + v.a + 'mx, so m =', rest + ' ÷ ' + v.a, m, nn(rest) + ' ÷ ' + nn(v.a) + '.', 3)],
      final: 'm = ' + nn(m) + '.', work: W('x terms: ' + nn(v.a) + 'm + ' + nn(fromSecond) + ' = ' + nn(v.k) + '.', nn(v.a) + 'm = ' + nn(rest) + ', so m = <b>' + nn(m) + '</b>.'), ans: m }; } });

  reg({ id: 'ef-diffsq', tool: 'tiles', name: 'Factorise: a difference of two squares',
    re: /^Without expanding both squares fully, evaluate \((\d+)\+(\d+)\)²-\((\d+)-(\d+)\)²\.$/i,
    get: function (m) { return N(m[1]) === N(m[3]) && N(m[2]) === N(m[4]) ? { a: N(m[1]), b: N(m[2]) } : null; },
    gen: function () { return { a: ri(2, 12), b: ri(1, 9) }; },
    text: function (v) { return 'Without expanding both squares fully, evaluate (' + v.a + '+' + v.b + ')²−(' + v.a + '−' + v.b + ')².'; },
    ask: 'Evaluate.', facts: '<b>Difference of two squares:</b> P² − Q² = (P + Q)(P − Q). Here P = a + b and Q = a − b, so P + Q = 2a and P − Q = 2b, giving 4ab.',
    solve: function (v) { var P = v.a + v.b, Q = v.a - v.b, s = P + Q, d = P - Q, r = s * d; return {
      given: ['(' + v.a + ' + ' + v.b + ')² − (' + v.a + ' − ' + v.b + ')²', 'use P² − Q² = (P + Q)(P − Q)'],
      steps: [S('P = ' + v.a + ' + ' + v.b, 'the first bracket', P, nn(v.a) + ' + ' + nn(v.b) + '.'), S('Q = ' + v.a + ' − ' + v.b, 'the second bracket', Q, nn(v.a) + ' − ' + nn(v.b) + '.'), S('P + Q', 'add', s, nn(P) + ' + ' + nn(Q) + '.'), S('P − Q', 'subtract', d, nn(P) + ' − ' + nn(Q) + '.'), S('(P + Q)(P − Q)', 'multiply', r, nn(s) + ' × ' + nn(d) + '.')],
      final: nn(r) + '.', work: W('P = ' + nn(P) + ', Q = ' + nn(Q) + ': P² − Q² = (P + Q)(P − Q) = ' + nn(s) + ' × ' + nn(d) + '.', '= <b>' + nn(r) + '</b> (which is 4ab = 4 × ' + nn(v.a) + ' × ' + nn(v.b) + ').'), ans: r }; } });

  reg({ id: 'ef-factor', tool: 'tiles', name: 'Factorise: find p + q',
    re: /^The quadratic (\d+)x²\+(\d+)x\+(\d+) factors as \((\d+)x\+p\)\(x\+q\), with p=(\d+)\. Find p\+q\.$/i,
    get: function (m) { var a = N(m[1]), b = N(m[2]), c = N(m[3]), p = N(m[5]), q = (b - p) / a; return N(m[4]) === a && Math.abs(p * q - c) < 1e-9 ? { a: a, b: b, c: c, p: p } : null; },
    gen: function () { var a = ri(1, 4), p = ri(1, 6), q = ri(1, 6); return { a: a, b: a * q + p, c: p * q, p: p }; },
    text: function (v) { return 'The quadratic ' + v.a + 'x²+' + v.b + 'x+' + v.c + ' factors as (' + v.a + 'x+p)(x+q), with p=' + v.p + '. Find p+q.'; },
    ask: 'Find p + q.', facts: '<b>Expanding (ax + p)(x + q)</b> = ax² + (aq + p)x + pq. Match the x coefficient (and check the constant pq).',
    solve: function (v) { var q = (v.b - v.p) / v.a; return {
      given: [v.a + 'x² + ' + v.b + 'x + ' + v.c + ' = (' + v.a + 'x + p)(x + q)', 'p = ' + v.p, 'find p + q'],
      steps: [S('Expand (' + v.a + 'x + p)(x + q): the x coefficient is ' + v.a + 'q + p. So ' + v.a + 'q =', v.b + ' − ' + v.p, v.b - v.p, nn(v.b) + ' − ' + nn(v.p) + '.'), S('q', (v.b - v.p) + ' ÷ ' + v.a, q, nn(v.b - v.p) + ' ÷ ' + nn(v.a) + '.', 3), S('Check: p × q should equal the constant ' + v.c, v.p + ' × ' + nn(q), v.p * q, nn(v.p) + ' × ' + nn(q) + '.'), S('p + q', 'add', v.p + q, nn(v.p) + ' + ' + nn(q) + '.', 3)],
      final: 'p + q = ' + nn(v.p + q) + '.', work: W('(' + nn(v.a) + 'x + ' + nn(v.p) + ')(x + q): ' + nn(v.a) + 'q + ' + nn(v.p) + ' = ' + nn(v.b) + ' gives q = ' + nn(q) + '.', 'p + q = ' + nn(v.p) + ' + ' + nn(q) + ' = <b>' + nn(v.p + q) + '</b>.'), ans: v.p + q }; } });

  reg({ id: 'ef-rect', tool: 'tiles', name: 'Factorise: the other side of a rectangle',
    re: /^A rectangle has area (\d+)x²\+(\d+)x\+(\d+)\. One side is \((\d+)x\+(\d+)\)\. Find the other side.s length when x=(\d+)\.$/i,
    get: function (m) { var a = N(m[1]), b = N(m[2]), c = N(m[3]), a2 = N(m[4]), p = N(m[5]), q = c / p; return a2 === a && Math.abs(a * q + p - b) < 1e-9 ? { a: a, b: b, c: c, p: p, X: N(m[6]) } : null; },
    gen: function () { var a = ri(1, 4), p = ri(1, 5), q = ri(1, 6); return { a: a, b: a * q + p, c: p * q, p: p, X: ri(1, 6) }; },
    text: function (v) { return 'A rectangle has area ' + v.a + 'x²+' + v.b + 'x+' + v.c + '. One side is (' + v.a + 'x+' + v.p + '). Find the other side’s length when x=' + v.X + '.'; },
    ask: 'Find the other side (length).', facts: '<b>Area = length × width.</b> Factorise the area expression: one factor is the given side, so the other factor is the other side. Then substitute x.',
    solve: function (v) { var q = v.c / v.p, val = v.X + q; return {
      given: ['area = ' + v.a + 'x² + ' + v.b + 'x + ' + v.c, 'one side = (' + v.a + 'x + ' + v.p + ')', 'the other side when x = ' + v.X],
      steps: [S('The other side is (x + q). The constant q', 'the constant ' + v.c + ' ÷ ' + v.p, q, 'The constants multiply: ' + nn(v.p) + ' × q = ' + nn(v.c) + ', so q = ' + nn(v.c) + ' ÷ ' + nn(v.p) + '.', 3), S('Check the x term: ' + v.a + 'q + ' + v.p, 'should be ' + v.b, v.a * q + v.p, nn(v.a) + ' × ' + nn(q) + ' + ' + nn(v.p) + '.'), S('The other side when x = ' + v.X, 'x + q', val, nn(v.X) + ' + ' + nn(q) + '.', 3)],
      final: 'The other side is ' + nn(val) + '.', work: W('(' + nn(v.a) + 'x + ' + nn(v.p) + ')(x + ' + nn(q) + ') = ' + nn(v.a) + 'x² + ' + nn(v.b) + 'x + ' + nn(v.c) + '.', 'Other side = x + ' + nn(q) + ' = ' + nn(v.X) + ' + ' + nn(q) + ' = <b>' + nn(val) + '</b>.'), ans: val }; } });

  reg({ id: 'ef-simp', tool: 'tiles', name: 'Expand: simplify, then evaluate',
    re: /^Simplify (\d+)x\(x\+(\d+)\)-(\d+)x²([+-])(\d+)x\. What is its value when x=(-?\d+)\?$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), c: N(m[3]), d: (m[4] === '-' ? -1 : 1) * N(m[5]), X: N(m[6]) }; },
    gen: function () { return { a: ri(1, 4), b: ri(1, 8), c: ri(1, 3), d: pick([-1, 1]) * ri(1, 8), X: pick([-1, 1]) * ri(1, 15) }; },
    text: function (v) { return 'Simplify ' + v.a + 'x(x+' + v.b + ')−' + v.c + 'x²' + (v.d < 0 ? '−' : '+') + Math.abs(v.d) + 'x. What is its value when x=' + (v.X < 0 ? '−' : '') + Math.abs(v.X) + '?'; },
    ask: 'Find the value.', facts: '<b>Expand, then collect like terms</b> (x² terms together, x terms together) before substituting. Substituting a negative number: put it in brackets.',
    solve: function (v) { var q2 = v.a - v.c, q1 = v.a * v.b + v.d, val = q2 * v.X * v.X + q1 * v.X; return {
      given: [v.a + 'x(x + ' + v.b + ') − ' + v.c + 'x² ' + sgnTxt(v.d) + 'x', 'simplify, then put x = ' + v.X],
      steps: [S('The coefficient of x²: ' + v.a + ' − ' + v.c, v.a + 'x² from the bracket, −' + v.c + 'x²', q2, nn(v.a) + 'x(x + ' + nn(v.b) + ') = ' + nn(v.a) + 'x² + ' + nn(v.a * v.b) + 'x, so x²: ' + nn(v.a) + ' − ' + nn(v.c) + '.'), S('The coefficient of x: ' + v.a * v.b + ' ' + sgnTxt(v.d), 'from the bracket and the last term', q1, nn(v.a * v.b) + ' ' + sgnTxt(v.d) + '.'), S('x² when x = ' + v.X, '(' + v.X + ')²', v.X * v.X, '(' + nn(v.X) + ')² = ' + nn(v.X * v.X) + '.'), S('The value of ' + nn(q2) + 'x² + ' + nn(q1) + 'x at x = ' + v.X, 'substitute', val, nn(q2) + ' × ' + nn(v.X * v.X) + ' + (' + nn(q1) + ') × (' + nn(v.X) + ').')],
      final: 'The value is ' + nn(val) + '.', work: W('Simplified: ' + nn(q2) + 'x² + ' + nn(q1) + 'x.', 'At x = ' + nn(v.X) + ': ' + nn(q2 * v.X * v.X) + ' + ' + nn(q1 * v.X) + ' = <b>' + nn(val) + '</b>.'), ans: val }; } });

  reg({ id: 'ef-rectmn', tool: 'tiles', name: 'Expand: a rectangle’s area, m + n',
    re: /^A rectangle has sides \(x\+(\d+)\) and \(x\+(\d+)\) cm\. Its area is x²\+mx\+n cm²\. Find m\+n\.$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]) }; },
    gen: function () { return { a: ri(1, 9), b: ri(1, 9) }; },
    text: function (v) { return 'A rectangle has sides (x+' + v.a + ') and (x+' + v.b + ') cm. Its area is x²+mx+n cm². Find m+n.'; },
    ask: 'Find m + n.', facts: '<b>Expanding (x + a)(x + b)</b> = x² + (a + b)x + ab: m = a + b (the sum) and n = ab (the product).',
    solve: function (v) { var m = v.a + v.b, n = v.a * v.b; return {
      given: ['sides (x + ' + v.a + ') and (x + ' + v.b + ')', 'area = x² + mx + n', 'find m + n'],
      steps: [S('m, the coefficient of x', v.a + ' + ' + v.b, m, '(x + ' + nn(v.a) + ')(x + ' + nn(v.b) + ') = x² + ' + nn(v.a) + 'x + ' + nn(v.b) + 'x + ' + nn(n) + ': the x terms add.'), S('n, the constant', v.a + ' × ' + v.b, n, nn(v.a) + ' × ' + nn(v.b) + '.'), S('m + n', 'add', m + n, nn(m) + ' + ' + nn(n) + '.')],
      final: 'm + n = ' + nn(m + n) + '.', work: W('x² + ' + nn(m) + 'x + ' + nn(n) + ', so m = ' + nn(m) + ', n = ' + nn(n) + '.', 'm + n = <b>' + nn(m + n) + '</b>.'), ans: m + n }; } });

  reg({ id: 'ef-zero', tool: 'tiles', name: 'Expand: when does the difference equal zero',
    re: /^For all x, \(x\+(\d+)\)²-\(x-(\d+)\)²=mx\+n\. Find the value of x that makes this expression zero\.$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]) }; },
    gen: function () { return { a: ri(1, 6), b: ri(1, 6) }; },
    text: function (v) { return 'For all x, (x+' + v.a + ')²−(x−' + v.b + ')²=mx+n. Find the value of x that makes this expression zero.'; },
    ask: 'Find x.', facts: '<b>Expand both squares</b> carefully: (x + a)² = x² + 2ax + a² and (x − b)² = x² − 2bx + b². The x² terms cancel, leaving a linear expression mx + n.',
    solve: function (v) { var m = 2 * v.a + 2 * v.b, n = v.a * v.a - v.b * v.b, x = -n / m; return {
      given: ['(x + ' + v.a + ')² − (x − ' + v.b + ')² = mx + n', 'find the x that makes it zero'],
      steps: [S('m: the x terms 2×' + v.a + ' and −(−2×' + v.b + ')', '2a + 2b', m, '(x + ' + nn(v.a) + ')² gives +' + nn(2 * v.a) + 'x; −(x − ' + nn(v.b) + ')² gives −(−' + nn(2 * v.b) + 'x) = +' + nn(2 * v.b) + 'x.'), S('n: the numbers ' + v.a + '² and −' + v.b + '²', 'a² − b²', n, nn(v.a * v.a) + ' − ' + nn(v.b * v.b) + '.'), S('x when mx + n = 0', '−n ÷ m', x, '−(' + nn(n) + ') ÷ ' + nn(m) + '.', 3)],
      final: 'x = ' + nn(x) + '.', work: W('Expression = ' + nn(m) + 'x + ' + nn(n) + '.', nn(m) + 'x = ' + nn(-n) + ', so x = <b>' + nn(x) + '</b>.'), ans: x }; } });

  /* ================= Measures of central tendency (s2-measures-of-central-tendency) ================= */
  reg({ id: 'ct-addnum', tool: 'stat', name: 'Mean: the number that changes the mean',
    re: /^The mean of (\d+) numbers is (\d+(?:\.\d+)?)\. One additional number is included, making the mean (\d+(?:\.\d+)?)\. Find the added number\.$/i,
    get: function (m) { return { n: N(m[1]), m: N(m[2]), M: N(m[3]) }; },
    gen: function () { var n = ri(2, 8), m = ri(2, 12); return { n: n, m: m, M: m + ri(1, 5) }; },
    text: function (v) { return 'The mean of ' + v.n + ' numbers is ' + v.m + '. One additional number is included, making the mean ' + v.M + '. Find the added number.'; },
    ask: 'Find the added number.', facts: '<b>Totals, not means:</b> total = mean × number of values. The added number is the new total minus the old total.',
    solve: function (v) { var t1 = v.n * v.m, t2 = (v.n + 1) * v.M, a = t2 - t1; return {
      given: [v.n + ' numbers with mean ' + v.m, 'one more number makes the mean ' + v.M, 'find the added number'],
      steps: [S('Total of the first ' + v.n + ' numbers', v.n + ' × ' + v.m, t1, 'total = mean × count = ' + nn(v.n) + ' × ' + nn(v.m) + '.'), S('Total of all ' + (v.n + 1) + ' numbers', (v.n + 1) + ' × ' + v.M, t2, nn(v.n + 1) + ' × ' + nn(v.M) + '.'), S('The added number', 'new total − old total', a, nn(t2) + ' − ' + nn(t1) + '.')],
      final: 'The added number is ' + nn(a) + '.', work: W('Old total = ' + nn(v.n) + ' × ' + nn(v.m) + ' = ' + nn(t1) + '. New total = ' + nn(v.n + 1) + ' × ' + nn(v.M) + ' = ' + nn(t2) + '.', 'Added number = ' + nn(t2) + ' − ' + nn(t1) + ' = <b>' + nn(a) + '</b>.'), ans: a }; } });

  reg({ id: 'ct-median', tool: 'stat', name: 'Median: one value added each end',
    re: /^A sorted list contains (\d+) values\. Its median is (\d+(?:\.\d+)?)\. One new value smaller than every original value and one greater than every original value are added\. Find the new median\.$/i,
    get: function (m) { return { n: N(m[1]), m: N(m[2]) }; },
    gen: function () { return { n: ri(3, 11), m: ri(2, 12) }; },
    text: function (v) { return 'A sorted list contains ' + v.n + ' values. Its median is ' + v.m + '. One new value smaller than every original value and one greater than every original value are added. Find the new median.'; },
    ask: 'Find the new median.', facts: '<b>The median is the middle position.</b> Adding one value below everything and one above everything pushes the middle value up by one place on the left and one on the right, so the same value is still in the middle.',
    solve: function (v) { var n2 = v.n + 2, pos = (v.n + 1) / 2, pos2 = (n2 + 1) / 2; return {
      given: ['a sorted list of ' + v.n + ' values, median ' + v.m, 'add one value below all of them and one above all of them', 'the new median'],
      steps: [S('Position of the original median', '(' + v.n + ' + 1) ÷ 2', pos, '(n + 1) ÷ 2 = (' + nn(v.n) + ' + 1) ÷ 2.', 1), S('The new number of values', v.n + ' + 2', n2, nn(v.n) + ' + 2.'), S('Position of the new median', '(' + n2 + ' + 1) ÷ 2', pos2, '(' + nn(n2) + ' + 1) ÷ 2.', 1), S('The new median', 'the original median has moved up one place, to the new middle', v.m, 'The new value below shifts every original value one place up, so the original median ' + nn(v.m) + ' is now at position ' + nn(pos2) + '.')],
      final: 'The new median is ' + nn(v.m) + '.', work: W('Original median at position ' + nn(pos) + '; new list has ' + nn(n2) + ' values, middle position ' + nn(pos2) + '.', 'One new value on each side moves the original median to the new middle: <b>' + nn(v.m) + '</b>.'), ans: v.m }; } });

  reg({ id: 'ct-modeadd', tool: 'stat', name: 'Mode: how many to add',
    re: /^A frequency table gives values 1,2,3 with frequencies (\d+), (\d+), (\d+)\. What is the smallest number of observations of value 3 that must be added so that 3 becomes the unique mode\?$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), c: N(m[3]) }; },
    gen: function () { return { a: ri(1, 6), b: ri(1, 8), c: ri(1, 6) }; },
    text: function (v) { return 'A frequency table gives values 1,2,3 with frequencies ' + v.a + ', ' + v.b + ', ' + v.c + '. What is the smallest number of observations of value 3 that must be added so that 3 becomes the unique mode?'; },
    ask: 'How many 3s must be added?', facts: '<b>Unique mode</b> means the highest frequency belongs to ONE value only, so the frequency of 3 must be strictly bigger than every other frequency.',
    solve: function (v) { var mx = Math.max(v.a, v.b), need = mx + 1, k = Math.max(0, need - v.c); return {
      given: ['values 1, 2, 3 with frequencies ' + v.a + ', ' + v.b + ', ' + v.c, 'add observations of 3', 'so that 3 is the unique mode'],
      steps: [S('The largest frequency of the other values', 'bigger of ' + v.a + ' and ' + v.b, mx, 'Compare the frequencies of 1 and 2: ' + nn(v.a) + ' and ' + nn(v.b) + '.'), S('The frequency of 3 must be at least', 'one MORE than that (unique mode)', need, nn(mx) + ' + 1 = ' + nn(need) + '.'), S('How many 3s to add', need + ' − ' + v.c + ' (0 if already enough)', k, nn(need) + ' − ' + nn(v.c) + (need - v.c < 0 ? ' is negative, so none are needed.' : '.'))],
      final: nn(k) + ' observations.', work: W('Others: ' + nn(v.a) + ' and ' + nn(v.b) + '. 3 must have more than ' + nn(mx) + ', i.e. at least ' + nn(need) + '.', 'Add ' + nn(need) + ' − ' + nn(v.c) + ' = <b>' + nn(k) + '</b>' + (need - v.c < 0 ? ' (none needed)' : '') + '.'), ans: k }; } });

  reg({ id: 'ct-moderem', tool: 'stat', name: 'Mode: how many to remove',
    re: /^A list has (\d+) copies of 2 and (\d+) copies of 5\. What is the smallest number of 5s that must be removed so that 2 is the unique mode\?$/i,
    get: function (m) { return N(m[2]) >= N(m[1]) ? { a: N(m[1]), b: N(m[2]) } : null; },
    gen: function () { var a = ri(1, 6); return { a: a, b: a + ri(0, 6) }; },
    text: function (v) { return 'A list has ' + v.a + ' copies of 2 and ' + v.b + ' copies of 5. What is the smallest number of 5s that must be removed so that 2 is the unique mode?'; },
    ask: 'How many 5s must be removed?', facts: '<b>Unique mode:</b> after removing k fives, the number of 5s (b − k) must be strictly LESS than the number of 2s.',
    solve: function (v) { var most = v.a - 1, k = v.b - most; return {
      given: [v.a + ' copies of 2, ' + v.b + ' copies of 5', 'remove some 5s', 'so that 2 is the unique mode'],
      steps: [S('The most 5s that may remain', v.a + ' − 1 (fewer than the 2s)', most, 'The 5s must be strictly fewer than ' + nn(v.a) + ', so at most ' + nn(most) + '.'), S('How many 5s to remove', v.b + ' − ' + most, k, nn(v.b) + ' − ' + nn(most) + '.')],
      final: nn(k) + ' fives.', work: W('5s must be fewer than ' + nn(v.a) + ': at most ' + nn(most) + ' left.', 'Remove ' + nn(v.b) + ' − ' + nn(most) + ' = <b>' + nn(k) + '</b>.'), ans: k }; } });

  reg({ id: 'ct-grpx', tool: 'stat', name: 'Grouped data: x, then the estimated total',
    re: /^A grouped table has classes 0≤x<10, 10≤x<20 and 20≤x<30 with frequencies (\d+), x, (\d+)\. Its total frequency is (\d+)\. Find x, then the estimated total of all observations\. Enter the estimated total\.$/i,
    get: function (m) { return N(m[3]) - N(m[1]) - N(m[2]) >= 0 ? { a: N(m[1]), c: N(m[2]), T: N(m[3]) } : null; },
    gen: function () { var a = ri(1, 6), c = ri(1, 6); return { a: a, c: c, T: a + c + ri(1, 6) }; },
    text: function (v) { return 'A grouped table has classes 0≤x<10, 10≤x<20 and 20≤x<30 with frequencies ' + v.a + ', x, ' + v.c + '. Its total frequency is ' + v.T + '. Find x, then the estimated total of all observations. Enter the estimated total.'; },
    ask: 'Find the estimated total.', facts: '<b>Estimating from groups:</b> use each class’s midpoint (5, 15, 25). Estimated total = Σ(midpoint × frequency).',
    solve: function (v) { var x = v.T - v.a - v.c, tot = 5 * v.a + 15 * x + 25 * v.c; return {
      given: ['classes 0–<10, 10–<20, 20–<30', 'frequencies ' + v.a + ', x, ' + v.c, 'total frequency ' + v.T, 'the estimated total of all observations'],
      steps: [S('x, the middle frequency', v.T + ' − ' + v.a + ' − ' + v.c, x, 'The frequencies add up to ' + nn(v.T) + ': ' + nn(v.T) + ' − ' + nn(v.a) + ' − ' + nn(v.c) + '.'), S('The midpoints of the three classes added: the first class total', '5 × ' + v.a, 5 * v.a, 'midpoint × frequency = 5 × ' + nn(v.a) + '.'), S('The middle class total', '15 × ' + x, 15 * x, '15 × ' + nn(x) + '.'), S('The last class total', '25 × ' + v.c, 25 * v.c, '25 × ' + nn(v.c) + '.'), S('The estimated total', 'add the three', tot, nn(5 * v.a) + ' + ' + nn(15 * x) + ' + ' + nn(25 * v.c) + '.')],
      final: 'The estimated total is ' + nn(tot) + '.', work: W('x = ' + nn(v.T) + ' − ' + nn(v.a) + ' − ' + nn(v.c) + ' = ' + nn(x) + '.', 'Total ≈ 5×' + nn(v.a) + ' + 15×' + nn(x) + ' + 25×' + nn(v.c) + ' = <b>' + nn(tot) + '</b>.'), ans: tot }; } });

  reg({ id: 'ct-grpadd', tool: 'stat', name: 'Grouped data: the mean after adding to the top class',
    re: new RegExp('^Grouped data have intervals 0≤x<10, 10≤x<20 and 20≤x<30, with frequencies (\\d+), (\\d+), (\\d+)\\. Find the estimated mean after (\\d+) observations are added to the highest interval\\.' + TAIL + '$', 'i'),
    get: function (m) { return { a: N(m[1]), b: N(m[2]), c: N(m[3]), k: N(m[4]), dp: m[5] ? N(m[5]) : 0 }; },
    gen: function () { return { a: ri(1, 6), b: ri(1, 6), c: ri(1, 6), k: ri(2, 8), dp: pick([0, 3]) }; },
    text: function (v) { return 'Grouped data have intervals 0≤x<10, 10≤x<20 and 20≤x<30, with frequencies ' + v.a + ', ' + v.b + ', ' + v.c + '. Find the estimated mean after ' + v.k + ' observations are added to the highest interval.' + dpt(v); },
    ask: 'Find the estimated mean.', facts: '<b>Estimated mean from groups</b> = Σ(midpoint × frequency) ÷ Σ(frequency), using the class midpoints 5, 15 and 25.',
    solve: function (v) { var c2 = v.c + v.k, tot = 5 * v.a + 15 * v.b + 25 * c2, n = v.a + v.b + c2, mean = tot / n; return {
      given: ['classes 0–<10, 10–<20, 20–<30 with frequencies ' + v.a + ', ' + v.b + ', ' + v.c, v.k + ' more observations in the highest class', 'the estimated mean'],
      steps: [S('The new frequency of the highest class', v.c + ' + ' + v.k, c2, nn(v.c) + ' + ' + nn(v.k) + '.'), S('The total frequency', v.a + ' + ' + v.b + ' + ' + c2, n, nn(v.a) + ' + ' + nn(v.b) + ' + ' + nn(c2) + '.'), S('The estimated total Σ(midpoint × frequency)', '5×' + v.a + ' + 15×' + v.b + ' + 25×' + c2, tot, nn(5 * v.a) + ' + ' + nn(15 * v.b) + ' + ' + nn(25 * c2) + '.'), S('The estimated mean', tot + ' ÷ ' + n, mean, nn(tot) + ' ÷ ' + nn(n) + '.', 3)],
      final: 'The estimated mean is ' + fin(mean, v.dp) + '.', work: W('Frequencies ' + nn(v.a) + ', ' + nn(v.b) + ', ' + nn(c2) + ' (total ' + nn(n) + ').', 'Mean ≈ ' + nn(tot) + ' ÷ ' + nn(n) + ' = <b>' + fin(mean, v.dp) + '</b>.'), ans: mean }; } });

  reg({ id: 'ct-girls', tool: 'stat', name: 'Mean: the girls’ mean',
    re: new RegExp('^A class of (\\d+) students has mean score (\\d+(?:\\.\\d+)?)\\. The (\\d+) boys have mean (\\d+(?:\\.\\d+)?)\\. Find the girls. mean\\.' + TAIL + '$', 'i'),
    get: function (m) { return N(m[3]) < N(m[1]) ? { n: N(m[1]), m: N(m[2]), k: N(m[3]), b: N(m[4]), dp: m[5] ? N(m[5]) : 0 } : null; },
    gen: function () { var n = ri(5, 12); return { n: n, m: ri(5, 14), k: ri(2, n - 2), b: ri(2, 9), dp: pick([0, 3]) }; },
    text: function (v) { return 'A class of ' + v.n + ' students has mean score ' + v.m + '. The ' + v.k + ' boys have mean ' + v.b + '. Find the girls’ mean.' + dpt(v); },
    ask: 'Find the girls’ mean.', facts: '<b>Combining groups:</b> total score = mean × number of students for the whole class and for the boys. The girls’ total is the difference.',
    solve: function (v) { var T = v.n * v.m, B = v.k * v.b, G = T - B, g = v.n - v.k, mean = G / g; return {
      given: ['a class of ' + v.n + ' students, mean ' + v.m, v.k + ' boys, mean ' + v.b, 'the girls’ mean'],
      steps: [S('Total score of the whole class', v.n + ' × ' + v.m, T, nn(v.n) + ' × ' + nn(v.m) + '.'), S('Total score of the boys', v.k + ' × ' + v.b, B, nn(v.k) + ' × ' + nn(v.b) + '.'), S('Total score of the girls', T + ' − ' + B, G, nn(T) + ' − ' + nn(B) + '.'), S('The number of girls', v.n + ' − ' + v.k, g, nn(v.n) + ' − ' + nn(v.k) + '.'), S('The girls’ mean', G + ' ÷ ' + g, mean, nn(G) + ' ÷ ' + nn(g) + '.', 3)],
      final: 'The girls’ mean is ' + fin(mean, v.dp) + '.', work: W('Class total ' + nn(T) + ', boys’ total ' + nn(B) + ', girls’ total ' + nn(G) + ' (' + nn(g) + ' girls).', 'Girls’ mean = ' + nn(G) + ' ÷ ' + nn(g) + ' = <b>' + fin(mean, v.dp) + '</b>.'), ans: mean }; } });

  reg({ id: 'ct-medx', tool: 'stat', name: 'Median: find the missing value',
    re: /^The ordered data are (\d+), (\d+), x, (\d+), (\d+), (\d+)\. Their median is (\d+(?:\.\d+)?)\. Find x\.$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), c: N(m[3]), d: N(m[4]), e: N(m[5]), M: N(m[6]) }; },
    gen: function () { var a = ri(1, 5), b = a + ri(1, 3), x = b + ri(1, 4), c = x + ri(1, 4); return { a: a, b: b, c: c, d: c + ri(1, 3), e: c + ri(4, 6), M: (x + c) / 2 }; },
    text: function (v) { return 'The ordered data are ' + v.a + ', ' + v.b + ', x, ' + v.c + ', ' + v.d + ', ' + v.e + '. Their median is ' + v.M + '. Find x.'; },
    ask: 'Find x.', facts: '<b>Even number of values:</b> the median is halfway between the two middle values (the 3rd and 4th of six).',
    solve: function (v) { var s = 2 * v.M, x = s - v.c; return {
      given: ['ordered data: ' + v.a + ', ' + v.b + ', x, ' + v.c + ', ' + v.d + ', ' + v.e, 'the median is ' + v.M, 'find x'],
      steps: [S('Which two values are in the middle? The number of values', 'count them', 6, 'There are six values.'), S('The sum of the two middle values (x and ' + v.c + ')', '2 × the median', s, 'median = (x + ' + nn(v.c) + ') ÷ 2, so x + ' + nn(v.c) + ' = 2 × ' + nn(v.M) + '.'), S('x', s + ' − ' + v.c, x, nn(s) + ' − ' + nn(v.c) + '.')],
      final: 'x = ' + nn(x) + '.', work: W('Six values: the middle two are x and ' + nn(v.c) + '. (x + ' + nn(v.c) + ') ÷ 2 = ' + nn(v.M) + '.', 'x = ' + nn(s) + ' − ' + nn(v.c) + ' = <b>' + nn(x) + '</b>.'), ans: x }; } });

  /* ================= Statistical diagrams (s2-statistical-diagrams) ================= */
  reg({ id: 'sd-histtot', tool: 'stat', name: 'Histogram: total frequency from the densities',
    re: /^A histogram has classes (\d+)≤x<(\d+), (\d+)≤x<(\d+), and (\d+)≤x<(\d+)\. Their frequency densities are (\d+), (\d+), and (\d+)\. Find the total frequency\.$/i,
    get: function (m) { return { b: [N(m[1]), N(m[2]), N(m[4]), N(m[6])], d: [N(m[7]), N(m[8]), N(m[9])] }; },
    gen: function () { var b0 = 0, b1 = ri(2, 4), b2 = b1 + ri(2, 4), b3 = b2 + ri(2, 5); return { b: [b0, b1, b2, b3], d: [ri(2, 5), ri(2, 6), ri(3, 7)] }; },
    text: function (v) { return 'A histogram has classes ' + v.b[0] + '≤x<' + v.b[1] + ', ' + v.b[1] + '≤x<' + v.b[2] + ', and ' + v.b[2] + '≤x<' + v.b[3] + '. Their frequency densities are ' + v.d[0] + ', ' + v.d[1] + ', and ' + v.d[2] + '. Find the total frequency.'; },
    ask: 'Find the total frequency.', facts: '<b>Histograms:</b> the AREA of a bar is the frequency, so frequency = frequency density × class width. Add the three frequencies for the total.',
    solve: function (v) { var w = [v.b[1] - v.b[0], v.b[2] - v.b[1], v.b[3] - v.b[2]], f = w.map(function (x, i) { return x * v.d[i]; }), T = f[0] + f[1] + f[2]; return {
      given: ['classes ' + v.b[0] + '–' + v.b[1] + ', ' + v.b[1] + '–' + v.b[2] + ', ' + v.b[2] + '–' + v.b[3], 'frequency densities ' + v.d.join(', '), 'the total frequency'],
      steps: [S('Frequency of the first class', v.d[0] + ' × width ' + w[0], f[0], 'frequency = density × width = ' + nn(v.d[0]) + ' × ' + nn(w[0]) + '.'), S('Frequency of the second class', v.d[1] + ' × width ' + w[1], f[1], nn(v.d[1]) + ' × ' + nn(w[1]) + '.'), S('Frequency of the third class', v.d[2] + ' × width ' + w[2], f[2], nn(v.d[2]) + ' × ' + nn(w[2]) + '.'), S('The total frequency', 'add them', T, nn(f[0]) + ' + ' + nn(f[1]) + ' + ' + nn(f[2]) + '.')],
      final: 'The total frequency is ' + nn(T) + '.', work: W('Widths ' + w.join(', ') + '; frequencies ' + f.join(', ') + '.', 'Total = ' + f.join(' + ') + ' = <b>' + nn(T) + '</b>.'), ans: T }; } });

  reg({ id: 'sd-histratio', tool: 'stat', name: 'Histogram: ratio of bar heights',
    re: /^A histogram class (\d+)≤x<(\d+) has frequency (\d+)\. The next class (\d+)≤x<(\d+) has the same frequency\. Find the ratio of the first bar.s height to the second bar.s height, as a number\.$/i,
    get: function (m) { return N(m[2]) === N(m[4]) ? { a: N(m[1]), b: N(m[2]), c: N(m[5]), f: N(m[3]) } : null; },
    gen: function () { var a = ri(1, 4), w1 = ri(2, 4), w2 = w1 * ri(2, 3); return { a: a, b: a + w1, c: a + w1 + w2, f: w1 * w2 * ri(1, 3) }; },
    text: function (v) { return 'A histogram class ' + v.a + '≤x<' + v.b + ' has frequency ' + v.f + '. The next class ' + v.b + '≤x<' + v.c + ' has the same frequency. Find the ratio of the first bar’s height to the second bar’s height, as a number.'; },
    ask: 'Find the ratio.', facts: '<b>Bar height = frequency density = frequency ÷ class width.</b> With equal frequencies, the narrower class has the taller bar.',
    solve: function (v) { var w1 = v.b - v.a, w2 = v.c - v.b, h1 = v.f / w1, h2 = v.f / w2, r = h1 / h2; return {
      given: ['class ' + v.a + '–' + v.b + ' and the next class ' + v.b + '–' + v.c, 'both have frequency ' + v.f, 'height of the first bar ÷ height of the second'],
      steps: [S('Width of the first class', v.b + ' − ' + v.a, w1, nn(v.b) + ' − ' + nn(v.a) + '.'), S('Width of the second class', v.c + ' − ' + v.b, w2, nn(v.c) + ' − ' + nn(v.b) + '.'), S('Height (frequency density) of the first bar', v.f + ' ÷ ' + w1, h1, nn(v.f) + ' ÷ ' + nn(w1) + '.', 3), S('Height of the second bar', v.f + ' ÷ ' + w2, h2, nn(v.f) + ' ÷ ' + nn(w2) + '.', 3), S('The ratio of the heights', 'first ÷ second', r, nn(Math.round(h1 * 1000) / 1000) + ' ÷ ' + nn(Math.round(h2 * 1000) / 1000) + '.', 3)],
      final: 'The ratio is ' + nn(r) + '.', work: W('Heights: ' + nn(v.f) + '/' + nn(w1) + ' = ' + nn(h1) + ' and ' + nn(v.f) + '/' + nn(w2) + ' = ' + nn(h2) + '.', 'Ratio = <b>' + nn(r) + '</b> (the widths in reverse: ' + nn(w2) + ' ÷ ' + nn(w1) + ').'), ans: r }; } });

  reg({ id: 'sd-stemrange', tool: 'stat', name: 'Stem-and-leaf: the new range',
    re: /^Using key (\d+)\|(\d+)=(\d+), a stem-and-leaf diagram has stem (\d+): leaves (\d+), (\d+); stem (\d+): leaves (\d+), (\d+); stem (\d+): leaf (\d+)\. One additional value (\d+) is entered\. Find the new range\.$/i,
    get: function (m) { return { s: [N(m[4]), N(m[7]), N(m[10])], l: [[N(m[5]), N(m[6])], [N(m[8]), N(m[9])], [N(m[11])]], x: N(m[12]) }; },
    gen: function () { var s = ri(2, 6); return { s: [s, s + 1, s + 2], l: [[ri(0, 4), ri(5, 9)], [ri(0, 4), ri(5, 9)], [ri(0, 9)]], x: (s + 2) * 10 + ri(1, 9) }; },
    text: function (v) { return 'Using key ' + v.s[0] + '|' + (v.s[1] % 10) + '=' + (v.s[0] * 10 + v.s[1] % 10) + ', a stem-and-leaf diagram has stem ' + v.s[0] + ': leaves ' + v.l[0].join(', ') + '; stem ' + v.s[1] + ': leaves ' + v.l[1].join(', ') + '; stem ' + v.s[2] + ': leaf ' + v.l[2][0] + '. One additional value ' + v.x + ' is entered. Find the new range.'; },
    ask: 'Find the new range.', facts: '<b>Reading a stem-and-leaf diagram:</b> stem 2, leaf 5 means 25. The range is the largest value minus the smallest value.',
    solve: function (v) { var vals = []; v.s.forEach(function (st, i) { v.l[i].forEach(function (lf) { vals.push(st * 10 + lf); }); }); var all = vals.concat([v.x]), mn = Math.min.apply(null, all), mx = Math.max.apply(null, all); return {
      given: ['stem-and-leaf: ' + v.s.map(function (st, i) { return st + '|' + v.l[i].join(' '); }).join('   '), 'one more value ' + v.x + ' is added', 'the new range'],
      steps: [S('The smallest value', 'stem and leaf together', mn, 'The values are ' + vals.join(', ') + ' and the new ' + nn(v.x) + '. The smallest is ' + nn(mn) + '.'), S('The largest value (including ' + v.x + ')', 'compare with the new value', mx, 'The largest is ' + nn(mx) + '.'), S('The new range', 'largest − smallest', mx - mn, nn(mx) + ' − ' + nn(mn) + '.')],
      final: 'The new range is ' + nn(mx - mn) + '.', work: W('Values: ' + all.sort(function (a, b) { return a - b; }).join(', ') + '.', 'Range = ' + nn(mx) + ' − ' + nn(mn) + ' = <b>' + nn(mx - mn) + '</b>.'), ans: mx - mn }; } });

  reg({ id: 'sd-widths', tool: 'stat', name: 'Histograms: the effect of class width on height',
    re: /^Two histograms represent the same observations using class widths (\d+) and (\d+)\. A class in each has the same frequency (\d+)\. By what factor is the narrower class.s bar height larger\?$/i,
    get: function (m) { return N(m[2]) > N(m[1]) ? { w1: N(m[1]), w2: N(m[2]), f: N(m[3]) } : null; },
    gen: function () { var w1 = ri(2, 5); return { w1: w1, w2: w1 * ri(2, 3), f: ri(2, 9) * 2 }; },
    text: function (v) { return 'Two histograms represent the same observations using class widths ' + v.w1 + ' and ' + v.w2 + '. A class in each has the same frequency ' + v.f + '. By what factor is the narrower class’s bar height larger?'; },
    ask: 'By what factor?', facts: '<b>Same frequency, different widths:</b> height = frequency ÷ width, so the narrower class has the bigger height. The factor is the ratio of the widths.',
    solve: function (v) { var h1 = v.f / v.w1, h2 = v.f / v.w2, k = h1 / h2; return {
      given: ['class widths ' + v.w1 + ' and ' + v.w2, 'the same frequency ' + v.f + ' in each', 'height of the narrower bar ÷ height of the wider'],
      steps: [S('Height of the narrower bar (width ' + v.w1 + ')', v.f + ' ÷ ' + v.w1, h1, nn(v.f) + ' ÷ ' + nn(v.w1) + '.', 3), S('Height of the wider bar (width ' + v.w2 + ')', v.f + ' ÷ ' + v.w2, h2, nn(v.f) + ' ÷ ' + nn(v.w2) + '.', 3), S('The factor', 'narrower ÷ wider', k, nn(Math.round(h1 * 1000) / 1000) + ' ÷ ' + nn(Math.round(h2 * 1000) / 1000) + '.', 3)],
      final: 'The factor is ' + nn(k) + '.', work: W('Heights ' + nn(h1) + ' and ' + nn(h2) + '.', 'Factor = ' + nn(h1) + ' ÷ ' + nn(h2) + ' = <b>' + nn(k) + '</b> (= ' + nn(v.w2) + ' ÷ ' + nn(v.w1) + ').'), ans: k }; } });

  reg({ id: 'sd-dotmean', tool: 'stat', name: 'Dot plot: the mean after removing a value',
    re: new RegExp('^A dot plot has (\\d+) dots at 0, (\\d+) dots at 1 and (\\d+) dots at 2\\. All dots at 0 are removed\\. Find the increase in the mean\\.' + TAIL + '$', 'i'),
    get: function (m) { return { a: N(m[1]), b: N(m[2]), c: N(m[3]), dp: m[4] ? N(m[4]) : 0 }; },
    gen: function () { return { a: ri(2, 8), b: ri(2, 5), c: ri(2, 9), dp: pick([0, 3]) }; },
    text: function (v) { return 'A dot plot has ' + v.a + ' dots at 0, ' + v.b + ' dots at 1 and ' + v.c + ' dots at 2. All dots at 0 are removed. Find the increase in the mean.' + dpt(v); },
    ask: 'Find the increase in the mean.', facts: '<b>Mean = total ÷ number of dots.</b> Dots at 0 add nothing to the total, but they do count in the number of dots.',
    solve: function (v) { var T = v.b + 2 * v.c, n1 = v.a + v.b + v.c, n2 = v.b + v.c, m1 = T / n1, m2 = T / n2; return {
      given: [v.a + ' dots at 0, ' + v.b + ' dots at 1, ' + v.c + ' dots at 2', 'remove all the dots at 0', 'the increase in the mean'],
      steps: [S('The total of all the values', '0×' + v.a + ' + 1×' + v.b + ' + 2×' + v.c, T, '0 + ' + nn(v.b) + ' + ' + nn(2 * v.c) + '. (Removing the 0s does not change this.)'), S('The mean before', T + ' ÷ ' + n1, m1, nn(T) + ' ÷ ' + nn(n1) + '.', 4), S('The mean after removing the 0s', T + ' ÷ ' + n2, m2, nn(T) + ' ÷ ' + nn(n2) + '.', 4), S('The increase in the mean', 'after − before', m2 - m1, nn(Math.round(m2 * 1e4) / 1e4) + ' − ' + nn(Math.round(m1 * 1e4) / 1e4) + '.', 3)],
      final: 'The mean increases by ' + fin(m2 - m1, v.dp) + '.', work: W('Total = ' + nn(T) + '. Before: ' + nn(T) + '/' + nn(n1) + ' = ' + nn(m1) + '. After: ' + nn(T) + '/' + nn(n2) + ' = ' + nn(m2) + '.', 'Increase = <b>' + fin(m2 - m1, v.dp) + '</b>.'), ans: m2 - m1 }; } });

  reg({ id: 'sd-dottotal', tool: 'stat', name: 'Dot plot: total dots from the mean',
    re: /^A dot plot has (\d+) dots at value 1, (\d+) dots at value 2, and x dots at value 3\. Its mean is 2\. Find the total number of dots\.$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]) }; },
    gen: function () { return { a: ri(2, 9), b: ri(2, 9) }; },
    text: function (v) { return 'A dot plot has ' + v.a + ' dots at value 1, ' + v.b + ' dots at value 2, and x dots at value 3. Its mean is 2. Find the total number of dots.'; },
    ask: 'Find the total number of dots.', facts: '<b>Mean = total ÷ count.</b> A mean of 2 means the total of the values is 2 × the number of dots; every dot at 2 sits exactly on the mean, so the dots at 1 and at 3 must balance each other.',
    solve: function (v) { var x = v.a, n = v.a + v.b + x; return {
      given: [v.a + ' dots at 1, ' + v.b + ' dots at 2, x dots at 3', 'the mean is 2', 'the total number of dots'],
      steps: [S('How far below the mean are the dots at 1 (each 1 below): the total shortfall', v.a + ' × (2 − 1)', v.a, 'Each dot at 1 is 1 below the mean 2, so the shortfall is ' + nn(v.a) + ' × 1.'), S('Each dot at 3 is 1 above the mean. For the mean to be exactly 2, the dots above must balance the dots below: x', 'x × 1 = ' + v.a, x, 'The dots at 2 are on the mean and do not matter, so x = ' + nn(v.a) + '.'), S('The total number of dots', v.a + ' + ' + v.b + ' + x', n, nn(v.a) + ' + ' + nn(v.b) + ' + ' + nn(x) + '.')],
      final: 'There are ' + nn(n) + ' dots.', work: W('Balance about the mean 2: ' + nn(v.a) + ' dots one below must be matched by x dots one above, so x = ' + nn(x) + '.', 'Total = ' + nn(v.a) + ' + ' + nn(v.b) + ' + ' + nn(x) + ' = <b>' + nn(n) + '</b>.'), ans: n }; } });

  reg({ id: 'sd-stemmed', tool: 'stat', name: 'Stem-and-leaf: the median',
    re: /^A stem-and-leaf diagram has key (\d+)\|(\d+)=(\d+)\. Stem (\d+) has leaves (\d+), (\d+), (\d+); stem (\d+) has leaves (\d+), (\d+), (\d+)\. Find the median of all six values\.$/i,
    get: function (m) { return { s: [N(m[4]), N(m[8])], l: [[N(m[5]), N(m[6]), N(m[7])], [N(m[9]), N(m[10]), N(m[11])]] }; },
    gen: function () { var s = ri(2, 6), a = [ri(0, 3), ri(3, 6), ri(6, 9)], b = [ri(0, 3), ri(3, 6), ri(6, 9)]; return { s: [s, s + 1], l: [a, b] }; },
    text: function (v) { return 'A stem-and-leaf diagram has key ' + v.s[0] + '|' + (v.s[1] % 10) + '=' + (v.s[0] * 10 + v.s[1] % 10) + '. Stem ' + v.s[0] + ' has leaves ' + v.l[0].join(', ') + '; stem ' + v.s[1] + ' has leaves ' + v.l[1].join(', ') + '. Find the median of all six values.'; },
    ask: 'Find the median.', facts: '<b>Median of six values:</b> halfway between the 3rd and 4th values when they are in order. A stem-and-leaf diagram is already in order.',
    solve: function (v) { var vals = []; v.s.forEach(function (st, i) { v.l[i].forEach(function (lf) { vals.push(st * 10 + lf); }); }); var a = vals[2], b = vals[3], med = (a + b) / 2; return {
      given: ['stem ' + v.s[0] + ': ' + v.l[0].join(', '), 'stem ' + v.s[1] + ': ' + v.l[1].join(', '), 'the median of the six values'],
      steps: [S('The 3rd value', 'stem ' + v.s[0] + ', leaf ' + v.l[0][2], a, 'The six values in order: ' + vals.join(', ') + '.'), S('The 4th value', 'stem ' + v.s[1] + ', leaf ' + v.l[1][0], b, 'The 4th value is ' + nn(b) + '.'), S('The median', 'halfway between the 3rd and 4th', med, '(' + nn(a) + ' + ' + nn(b) + ') ÷ 2.')],
      final: 'The median is ' + nn(med) + '.', work: W('Values: ' + vals.join(', ') + '.', 'Median = (' + nn(a) + ' + ' + nn(b) + ') ÷ 2 = <b>' + nn(med) + '</b>.'), ans: med }; } });

  /* ================= Pythagoras' theorem (s2-pythagoras-theorem) ================= */
  function rt(x) { return Math.sqrt(x); }
  reg({ id: 'py-scaled', tool: 'pyth', name: 'Pythagoras: a triangle with sides increased',
    re: /^A triangle has sides (\d+), (\d+), (\d+) cm\. A second triangle has each side increased by (\d+) cm\. Find \(longest side\)² minus the sum of the squares of the other two sides for the second triangle\.$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), c: N(m[3]), d: N(m[4]) }; },
    gen: function () { var k = ri(1, 4); return { a: 3 * k, b: 4 * k, c: 5 * k, d: ri(1, 5) }; },
    text: function (v) { return 'A triangle has sides ' + v.a + ', ' + v.b + ', ' + v.c + ' cm. A second triangle has each side increased by ' + v.d + ' cm. Find (longest side)² minus the sum of the squares of the other two sides for the second triangle.'; },
    ask: 'Find the value.', facts: '<b>The test for a right angle:</b> c² = a² + b². The value c² − (a² + b²) is 0 for a right-angled triangle, negative for an acute one and positive for an obtuse one.',
    solve: function (v) { var a = v.a + v.d, b = v.b + v.d, c = v.c + v.d, val = c * c - a * a - b * b; return {
      given: ['sides ' + v.a + ', ' + v.b + ', ' + v.c + ' cm', 'each side increased by ' + v.d + ' cm', '(longest)² − (the other two squared)'],
      steps: [S('The new sides: the longest', v.c + ' + ' + v.d, c, nn(v.c) + ' + ' + nn(v.d) + '.'), S('The other two new sides added together', (v.a + v.d) + ' and ' + (v.b + v.d), a + b, nn(a) + ' and ' + nn(b) + ' (their squares are ' + nn(a * a) + ' and ' + nn(b * b) + ').'), S('(longest side)²', c + '²', c * c, nn(c) + '².'), S('The sum of the squares of the other two', a + '² + ' + b + '²', a * a + b * b, nn(a * a) + ' + ' + nn(b * b) + '.'), S('The difference', 'first − second', val, nn(c * c) + ' − ' + nn(a * a + b * b) + '.')],
      final: 'The value is ' + nn(val) + ' (' + (val < 0 ? 'negative: the new triangle is acute' : val === 0 ? 'zero: right-angled' : 'positive: obtuse') + ').', work: W('New sides ' + nn(a) + ', ' + nn(b) + ', ' + nn(c) + '.', nn(c * c) + ' − (' + nn(a * a) + ' + ' + nn(b * b) + ') = <b>' + nn(val) + '</b>.'), ans: val }; } });

  reg({ id: 'py-cables', tool: 'pyth', name: 'Pythagoras: two cables from a pole',
    re: new RegExp('^A (\\d+) m cable runs from the top of a vertical pole to a ground point (\\d+) m from its base\\. A second cable runs from the same top to a point (\\d+) m from the base\\. Find the second cable.s length\\.' + TAIL + '$', 'i'),
    get: function (m) { return N(m[1]) > N(m[2]) ? { L: N(m[1]), p: N(m[2]), q: N(m[3]), dp: m[4] ? N(m[4]) : 0 } : null; },
    gen: function () { var p = ri(3, 12), h = ri(4, 16); return { L: Math.round(Math.sqrt(p * p + h * h) * 1) , p: p, q: ri(2, 14), dp: 3 }; },
    text: function (v) { return 'A ' + v.L + ' m cable runs from the top of a vertical pole to a ground point ' + v.p + ' m from its base. A second cable runs from the same top to a point ' + v.q + ' m from the base. Find the second cable’s length.' + dpt(v); },
    ask: 'Find the second cable (m).', facts: '<b>Two right-angled triangles share the pole:</b> use the first cable to find the pole’s height h (h² = L² − p²), then the second cable is the hypotenuse of h and q.',
    solve: function (v) { var h2 = v.L * v.L - v.p * v.p, h = rt(h2), c2 = h2 + v.q * v.q, c = rt(c2); return {
      given: ['cable ' + v.L + ' m to a point ' + v.p + ' m from the base', 'a second cable to a point ' + v.q + ' m from the base', 'the second cable’s length'],
      steps: [S('The pole’s height squared', v.L + '² − ' + v.p + '²', h2, 'h² = ' + nn(v.L * v.L) + ' − ' + nn(v.p * v.p) + '.'), S('The second cable squared', 'h² + ' + v.q + '²', c2, nn(h2) + ' + ' + nn(v.q * v.q) + '.'), S('The second cable (m)', 'the square root', c, '√' + nn(c2) + '.', 3)],
      final: 'The second cable is ' + fin(c, v.dp) + ' m.', work: W('Pole² = ' + nn(v.L * v.L) + ' − ' + nn(v.p * v.p) + ' = ' + nn(h2) + '.', 'Second cable = √(' + nn(h2) + ' + ' + nn(v.q * v.q) + ') = √' + nn(c2) + ' = <b>' + fin(c, v.dp) + ' m</b>.'), ans: c }; },
    draw: function (svg, G, sa, v) { MT.clear(svg); svg.setAttribute('viewBox', '0 0 900 300'); var h = rt(v.L * v.L - v.p * v.p), u = Math.min(190 / h, 640 / (v.p + v.q + 1)), x0 = 140, y0 = 262, P = [x0, y0 - h * u], A = [x0, y0], B = [x0 + v.p * u, y0], C = [x0 + v.q * u, y0], far = v.q > v.p;
      svg.appendChild(el('line', { x1: x0, y1: y0, x2: x0 + (Math.max(v.p, v.q) + 1) * u, y2: y0, stroke: '#302e20', 'stroke-width': 2.5 })); svg.appendChild(el('line', { x1: A[0], y1: A[1], x2: P[0], y2: P[1], stroke: '#302e20', 'stroke-width': 5 }));
      svg.appendChild(el('line', { x1: P[0], y1: P[1], x2: B[0], y2: B[1], stroke: '#1c6fb8', 'stroke-width': 3.5 })); svg.appendChild(el('line', { x1: P[0], y1: P[1], x2: C[0], y2: C[1], stroke: sa ? '#2f9e55' : '#d6336c', 'stroke-width': 3.5, 'stroke-dasharray': sa ? '' : '7 5' }));
      tx(svg, x0 - 12, y0 - h * u / 2, sa ? 'h = ' + nn(Math.round(h * 100) / 100) : 'pole h = ?', { a: 'end', s: 14 }); tx(svg, (P[0] + B[0]) / 2 + 16, (P[1] + B[1]) / 2, v.L + ' m', { a: 'start', s: 14, f: '#1c6fb8' }); tx(svg, B[0], y0 + 20, v.p + ' m', { s: 13 }); tx(svg, C[0], y0 + (Math.abs(v.q - v.p) * u < 44 ? 38 : 20), v.q + ' m', { s: 13 });
      tx(svg, 640, 90, sa ? 'second cable = ' + fin(G.ans, v.dp) + ' m' : 'second cable = ?', { a: 'start', s: 18, f: sa ? '#2f9e55' : '#d6336c', w: 900 }); } });

  reg({ id: 'py-isos', tool: 'pyth', name: 'Pythagoras: area of an isosceles triangle',
    re: /^An isosceles triangle has equal sides (\d+) cm and base (\d+) cm\. Find its area\.$/i,
    get: function (m) { return 2 * N(m[1]) > N(m[2]) ? { s: N(m[1]), b: N(m[2]) } : null; },
    gen: function () { var k = ri(1, 5); return { s: 5 * k, b: 6 * k }; },
    text: function (v) { return 'An isosceles triangle has equal sides ' + v.s + ' cm and base ' + v.b + ' cm. Find its area.'; },
    ask: 'Find the area (cm²).', facts: '<b>Isosceles triangle:</b> the height from the apex splits the base in half, making two right-angled triangles with hypotenuse = the equal side.',
    solve: function (v) { var half = v.b / 2, h2 = v.s * v.s - half * half, h = rt(h2), A = v.b * h / 2; return {
      given: ['equal sides ' + v.s + ' cm, base ' + v.b + ' cm', 'the area'],
      steps: [S('Half the base', v.b + ' ÷ 2', half, 'The height meets the base at its midpoint: ' + nn(v.b) + ' ÷ 2.'), S('The height squared', v.s + '² − ' + half + '²', h2, nn(v.s * v.s) + ' − ' + nn(half * half) + '.'), S('The height (cm)', 'the square root', h, '√' + nn(h2) + '.', 3), S('The area (cm²)', '½ × base × height', A, '½ × ' + nn(v.b) + ' × ' + nn(Math.round(h * 1000) / 1000) + '.', 3)],
      final: 'The area is ' + nn(A) + ' cm².', work: W('Half base = ' + nn(half) + '; height = √(' + nn(v.s * v.s) + ' − ' + nn(half * half) + ') = ' + nn(h) + '.', 'Area = ½ × ' + nn(v.b) + ' × ' + nn(h) + ' = <b>' + nn(A) + '</b>.'), ans: A }; } });

  reg({ id: 'py-chord', tool: 'pyth', name: 'Pythagoras: distance from the centre to a chord',
    re: /^A chord of a circle is (\d+) cm long\. The radius is (\d+) cm\. Find the shortest distance from the centre to the chord\.$/i,
    get: function (m) { return 2 * N(m[2]) > N(m[1]) ? { c: N(m[1]), r: N(m[2]) } : null; },
    gen: function () { var d = ri(3, 12), h = ri(4, 12); return { c: 2 * h, r: Math.max(h + 1, Math.round(Math.sqrt(d * d + h * h))) }; },
    text: function (v) { return 'A chord of a circle is ' + v.c + ' cm long. The radius is ' + v.r + ' cm. Find the shortest distance from the centre to the chord.'; },
    ask: 'Find the distance (cm).', facts: '<b>Chord and centre:</b> the shortest distance from the centre to a chord is the perpendicular, and it meets the chord at its midpoint. That makes a right-angled triangle with the radius as hypotenuse.',
    solve: function (v) { var half = v.c / 2, d2 = v.r * v.r - half * half, d = rt(d2); return {
      given: ['a chord ' + v.c + ' cm long', 'radius ' + v.r + ' cm', 'the shortest distance from the centre to the chord'],
      steps: [S('Half the chord', v.c + ' ÷ 2', half, 'The perpendicular from the centre bisects the chord: ' + nn(v.c) + ' ÷ 2.'), S('The distance squared', v.r + '² − ' + half + '²', d2, 'radius² = half-chord² + distance²: ' + nn(v.r * v.r) + ' − ' + nn(half * half) + '.'), S('The distance (cm)', 'the square root', d, '√' + nn(d2) + '.', 3)],
      final: 'The distance is ' + nn(d) + ' cm.', work: W('Half chord = ' + nn(half) + '. Distance² = ' + nn(v.r * v.r) + ' − ' + nn(half * half) + ' = ' + nn(d2) + '.', 'Distance = √' + nn(d2) + ' = <b>' + nn(d) + ' cm</b>.'), ans: d }; },
    draw: function (svg, G, sa, v) { MT.clear(svg); svg.setAttribute('viewBox', '0 0 900 300'); var half = v.c / 2, d = rt(v.r * v.r - half * half), u = 120 / v.r, cx = 300, cy = 150, R = v.r * u;
      svg.appendChild(el('circle', { cx: cx, cy: cy, r: R, fill: 'none', stroke: '#1c6fb8', 'stroke-width': 3 })); svg.appendChild(el('line', { x1: cx - half * u, y1: cy + d * u, x2: cx + half * u, y2: cy + d * u, stroke: '#302e20', 'stroke-width': 4 }));
      svg.appendChild(el('line', { x1: cx, y1: cy, x2: cx, y2: cy + d * u, stroke: sa ? '#2f9e55' : '#d6336c', 'stroke-width': 3, 'stroke-dasharray': sa ? '' : '7 5' })); svg.appendChild(el('line', { x1: cx, y1: cy, x2: cx + half * u, y2: cy + d * u, stroke: '#1c6fb8', 'stroke-width': 2.5 }));
      svg.appendChild(el('circle', { cx: cx, cy: cy, r: 5, fill: '#302e20' })); tx(svg, cx, cy + d * u + 22, v.c + ' cm', { s: 14 }); tx(svg, cx + half * u / 2 + 14, cy + d * u / 2 - 4, 'r = ' + v.r, { a: 'start', s: 14, f: '#1c6fb8' }); tx(svg, cx - 8, cy + d * u / 2, sa ? nn(Math.round(d * 100) / 100) : '?', { a: 'end', s: 16, f: sa ? '#2f9e55' : '#d6336c', w: 900 }); } });

  reg({ id: 'py-road', tool: 'pyth', name: 'Pythagoras: a point and a straight road',
    re: new RegExp('^From point P, a perpendicular to a straight road meets it at H\\. Two points A and B on the same side of H satisfy HA=(\\d+) m and HB=(\\d+) m\\. PA=(\\d+) m\\. Find PB\\.' + TAIL + '$', 'i'),
    get: function (m) { return N(m[3]) > N(m[1]) ? { a: N(m[1]), b: N(m[2]), c: N(m[3]), dp: m[4] ? N(m[4]) : 0 } : null; },
    gen: function () { var a = ri(3, 12), h = ri(4, 12); return { a: a, b: ri(a + 1, 20), c: Math.max(a + 1, Math.round(Math.sqrt(a * a + h * h))), dp: 3 }; },
    text: function (v) { return 'From point P, a perpendicular to a straight road meets it at H. Two points A and B on the same side of H satisfy HA=' + v.a + ' m and HB=' + v.b + ' m. PA=' + v.c + ' m. Find PB.' + dpt(v); },
    ask: 'Find PB (m).', facts: '<b>Shared perpendicular:</b> PH is a side of BOTH right-angled triangles PHA and PHB. Find PH from the first, then use it in the second.',
    solve: function (v) { var ph2 = v.c * v.c - v.a * v.a, pb2 = ph2 + v.b * v.b, pb = rt(pb2); return {
      given: ['PH is perpendicular to the road', 'HA = ' + v.a + ' m, HB = ' + v.b + ' m, PA = ' + v.c + ' m', 'find PB'],
      steps: [S('PH² from triangle PHA', v.c + '² − ' + v.a + '²', ph2, 'PA² = PH² + HA², so PH² = ' + nn(v.c * v.c) + ' − ' + nn(v.a * v.a) + '.'), S('PB² from triangle PHB', 'PH² + ' + v.b + '²', pb2, nn(ph2) + ' + ' + nn(v.b * v.b) + '.'), S('PB (m)', 'the square root', pb, '√' + nn(pb2) + '.', 3)],
      final: 'PB = ' + fin(pb, v.dp) + ' m.', work: W('PH² = ' + nn(v.c * v.c) + ' − ' + nn(v.a * v.a) + ' = ' + nn(ph2) + '.', 'PB = √(' + nn(ph2) + ' + ' + nn(v.b * v.b) + ') = √' + nn(pb2) + ' = <b>' + fin(pb, v.dp) + ' m</b>.'), ans: pb }; } });

  reg({ id: 'py-cuboid', tool: 'pyth', name: 'Pythagoras: the diagonal of a cuboid',
    re: new RegExp('^A cuboid measures (\\d+) cm by (\\d+) cm by (\\d+) cm\\. Find the distance between opposite vertices\\.' + TAIL + '$', 'i'),
    get: function (m) { return { a: N(m[1]), b: N(m[2]), c: N(m[3]), dp: m[4] ? N(m[4]) : 0 }; },
    gen: function () { return { a: ri(2, 12), b: ri(2, 12), c: ri(2, 20), dp: 3 }; },
    text: function (v) { return 'A cuboid measures ' + v.a + ' cm by ' + v.b + ' cm by ' + v.c + ' cm. Find the distance between opposite vertices.' + dpt(v); },
    ask: 'Find the diagonal (cm).', facts: '<b>Space diagonal:</b> first the diagonal of the base (a right-angled triangle), then that diagonal and the height make another right-angled triangle. Overall d² = a² + b² + c².',
    solve: function (v) { var base2 = v.a * v.a + v.b * v.b, d2 = base2 + v.c * v.c, d = rt(d2); return {
      given: ['a cuboid ' + v.a + ' by ' + v.b + ' by ' + v.c + ' cm', 'the distance between opposite vertices'],
      steps: [S('The base diagonal squared', v.a + '² + ' + v.b + '²', base2, nn(v.a * v.a) + ' + ' + nn(v.b * v.b) + '.'), S('The space diagonal squared', 'base diagonal² + ' + v.c + '²', d2, nn(base2) + ' + ' + nn(v.c * v.c) + '.'), S('The space diagonal (cm)', 'the square root', d, '√' + nn(d2) + '.', 3)],
      final: 'The distance is ' + fin(d, v.dp) + ' cm.', work: W('Base diagonal² = ' + nn(base2) + '.', 'd = √(' + nn(base2) + ' + ' + nn(v.c * v.c) + ') = √' + nn(d2) + ' = <b>' + fin(d, v.dp) + ' cm</b>.'), ans: d }; } });

  reg({ id: 'py-walk', tool: 'pyth', name: 'Pythagoras: a walk east, north and west',
    re: new RegExp('^A person walks (\\d+) m east, then (\\d+) m north, then (\\d+) m west\\. Find their straight-line distance from the starting point\\.' + TAIL + '$', 'i'),
    get: function (m) { return N(m[1]) !== N(m[3]) ? { a: N(m[1]), b: N(m[2]), c: N(m[3]), dp: m[4] ? N(m[4]) : 0 } : null; },
    gen: function () { var a = ri(5, 16); return { a: a, b: ri(4, 20), c: ri(1, a - 1), dp: 3 }; },
    text: function (v) { return 'A person walks ' + v.a + ' m east, then ' + v.b + ' m north, then ' + v.c + ' m west. Find their straight-line distance from the starting point.' + dpt(v); },
    ask: 'Find the distance (m).', facts: '<b>Net displacement:</b> east and west cancel along the same line, so the person ends (east − west) metres east and (north) metres north of the start. Then use Pythagoras.',
    solve: function (v) { var e = v.a - v.c, d2 = e * e + v.b * v.b, d = rt(d2); return {
      given: ['east ' + v.a + ' m, north ' + v.b + ' m, west ' + v.c + ' m', 'the straight-line distance from the start'],
      steps: [S('Net distance east', v.a + ' − ' + v.c, e, 'West cancels some of the east: ' + nn(v.a) + ' − ' + nn(v.c) + '.'), S('The distance squared', e + '² + ' + v.b + '²', d2, nn(e * e) + ' + ' + nn(v.b * v.b) + '.'), S('The distance (m)', 'the square root', d, '√' + nn(d2) + '.', 3)],
      final: 'The distance is ' + fin(d, v.dp) + ' m.', work: W('Net east = ' + nn(e) + ', north = ' + nn(v.b) + '.', 'd = √(' + nn(e * e) + ' + ' + nn(v.b * v.b) + ') = <b>' + fin(d, v.dp) + ' m</b>.'), ans: d }; },
    draw: function (svg, G, sa, v) { MT.clear(svg); svg.setAttribute('viewBox', '0 0 900 300'); var u = Math.min(560 / Math.max(v.a, 1), 190 / Math.max(v.b, 1)), x0 = 120, y0 = 250, S0 = [x0, y0], P1 = [x0 + v.a * u, y0], P2 = [x0 + v.a * u, y0 - v.b * u], P3 = [x0 + (v.a - v.c) * u, y0 - v.b * u];
      [[S0, P1], [P1, P2], [P2, P3]].forEach(function (s) { svg.appendChild(el('line', { x1: s[0][0], y1: s[0][1], x2: s[1][0], y2: s[1][1], stroke: '#1c6fb8', 'stroke-width': 3.5 })); });
      svg.appendChild(el('line', { x1: S0[0], y1: S0[1], x2: P3[0], y2: P3[1], stroke: sa ? '#2f9e55' : '#d6336c', 'stroke-width': 3, 'stroke-dasharray': sa ? '' : '7 5' }));
      tx(svg, (S0[0] + P1[0]) / 2, y0 + 22, v.a + ' m east', { s: 14 }); tx(svg, P1[0] + 10, (P1[1] + P2[1]) / 2, v.b + ' m north', { a: 'start', s: 14 }); tx(svg, (P2[0] + P3[0]) / 2, P2[1] - 10, v.c + ' m west', { s: 14 }); tx(svg, S0[0] - 8, S0[1] + 5, 'start', { a: 'end', s: 13 });
      tx(svg, 640, 80, sa ? 'distance = ' + fin(G.ans, v.dp) + ' m' : 'distance = ?', { a: 'start', s: 18, f: sa ? '#2f9e55' : '#d6336c', w: 900 }); } });

  reg({ id: 'py-rect', tool: 'pyth', name: 'Pythagoras: a rectangle’s diagonal from its perimeter',
    re: new RegExp('^A rectangle has perimeter (\\d+) cm and width (\\d+) cm\\. Find its diagonal\\.' + TAIL + '$', 'i'),
    get: function (m) { return N(m[1]) / 2 > N(m[2]) ? { P: N(m[1]), w: N(m[2]), dp: m[3] ? N(m[3]) : 0 } : null; },
    gen: function () { var w = ri(4, 20); return { P: 2 * (w + ri(2, 20)), w: w, dp: 3 }; },
    text: function (v) { return 'A rectangle has perimeter ' + v.P + ' cm and width ' + v.w + ' cm. Find its diagonal.' + dpt(v); },
    ask: 'Find the diagonal (cm).', facts: '<b>Perimeter</b> = 2 × (length + width), so length = half the perimeter − width. The diagonal is the hypotenuse of the length and width.',
    solve: function (v) { var L = v.P / 2 - v.w, d2 = L * L + v.w * v.w, d = rt(d2); return {
      given: ['perimeter ' + v.P + ' cm, width ' + v.w + ' cm', 'the diagonal'],
      steps: [S('Length + width', v.P + ' ÷ 2', v.P / 2, nn(v.P) + ' ÷ 2.'), S('The length (cm)', v.P / 2 + ' − ' + v.w, L, nn(v.P / 2) + ' − ' + nn(v.w) + '.'), S('The diagonal squared', L + '² + ' + v.w + '²', d2, nn(L * L) + ' + ' + nn(v.w * v.w) + '.'), S('The diagonal (cm)', 'the square root', d, '√' + nn(d2) + '.', 3)],
      final: 'The diagonal is ' + fin(d, v.dp) + ' cm.', work: W('Length = ' + nn(v.P / 2) + ' − ' + nn(v.w) + ' = ' + nn(L) + '.', 'd = √(' + nn(L * L) + ' + ' + nn(v.w * v.w) + ') = √' + nn(d2) + ' = <b>' + fin(d, v.dp) + ' cm</b>.'), ans: d }; } });

  reg({ id: 'py-findx', tool: 'pyth', name: 'Pythagoras: the longest side of a right-angled triangle',
    re: new RegExp('^A triangle has sides (\\d+), (\\d+) and x cm, where x is the longest side\\. What value of x makes the triangle right-angled\\?' + TAIL + '$', 'i'),
    get: function (m) { return { a: N(m[1]), b: N(m[2]), dp: m[3] ? N(m[3]) : 0 }; },
    gen: function () { return { a: ri(3, 16), b: ri(3, 16), dp: 3 }; },
    text: function (v) { return 'A triangle has sides ' + v.a + ', ' + v.b + ' and x cm, where x is the longest side. What value of x makes the triangle right-angled?' + dpt(v); },
    ask: 'Find x.', facts: '<b>Right-angled:</b> the longest side is the hypotenuse, so x² = a² + b².',
    solve: function (v) { var x2 = v.a * v.a + v.b * v.b, x = rt(x2); return {
      given: ['sides ' + v.a + ', ' + v.b + ' and x', 'x is the longest', 'x for a right angle'],
      steps: [S('x²', v.a + '² + ' + v.b + '²', x2, nn(v.a * v.a) + ' + ' + nn(v.b * v.b) + '.'), S('x', 'the square root', x, '√' + nn(x2) + '.', 3)],
      final: 'x = ' + fin(x, v.dp) + '.', work: W('x² = ' + nn(v.a * v.a) + ' + ' + nn(v.b * v.b) + ' = ' + nn(x2) + '.', 'x = √' + nn(x2) + ' = <b>' + fin(x, v.dp) + '</b>.'), ans: x }; } });

  /* ================= Percentages (s1-percentage) ================= */
  var SF = '(?: Give (?:your answer to )?3 significant figures\\.)?';
  reg({ id: 'pc-present', tool: 'pct', name: 'Percentage: present in a class',
    re: new RegExp('^A class has (\\d+) students\\. (\\d+) are absent\\. What percentage are present\\?' + SF + '$', 'i'),
    get: function (m) { return N(m[2]) < N(m[1]) ? { n: N(m[1]), k: N(m[2]) } : null; },
    gen: function () { var n = ri(8, 40); return { n: n, k: ri(1, n - 2) }; },
    text: function (v) { return 'A class has ' + v.n + ' students. ' + v.k + ' are absent. What percentage are present? Give your answer to 3 significant figures.'; },
    ask: 'Find the percentage present.', facts: '<b>Percentage</b> = part ÷ whole × 100. The part is those PRESENT, not the absent ones.',
    solve: function (v) { var p = v.n - v.k, pc = p / v.n * 100; return {
      given: [v.n + ' students, ' + v.k + ' absent', 'what percentage are present?'],
      steps: [S('The number present', v.n + ' − ' + v.k, p, nn(v.n) + ' − ' + nn(v.k) + '.'), S('The fraction present', p + ' ÷ ' + v.n, p / v.n, nn(p) + ' ÷ ' + nn(v.n) + '.', 4), S('The percentage present (3 s.f.)', 'fraction × 100', pc, nn(Math.round(p / v.n * 1e4) / 1e4) + ' × 100.', pc >= 100 ? 1 : pc >= 10 ? 1 : 2)],
      final: nn(Math.round(pc * 10) / 10) + '%.', work: W('Present = ' + nn(p) + '. Fraction = ' + nn(p) + '/' + nn(v.n) + '.', 'Percentage = ' + nn(p) + '/' + nn(v.n) + ' × 100 = <b>' + nn(Math.round(pc * 10) / 10) + '%</b>.'), ans: pc }; } });

  reg({ id: 'pc-more', tool: 'pct', name: 'Percentage: how much more expensive',
    re: new RegExp('^A costs \\$(\\d+) and B costs \\$(\\d+)\\. By what percentage is B more expensive than A\\?' + SF + '$', 'i'),
    get: function (m) { return N(m[2]) > N(m[1]) ? { a: N(m[1]), b: N(m[2]) } : null; },
    gen: function () { var a = ri(10, 60); return { a: a, b: a + ri(5, 30) }; },
    text: function (v) { return 'A costs $' + v.a + ' and B costs $' + v.b + '. By what percentage is B more expensive than A? Give your answer to 3 significant figures.'; },
    ask: 'Find the percentage.', facts: '<b>Percentage change</b> = change ÷ ORIGINAL × 100. "More expensive than A" means A is the base (the original).',
    solve: function (v) { var d = v.b - v.a, pc = d / v.a * 100; return {
      given: ['A costs $' + v.a + ', B costs $' + v.b, 'B is what percentage more than A?'],
      steps: [S('How much more B costs ($)', v.b + ' − ' + v.a, d, '$' + nn(v.b) + ' − $' + nn(v.a) + '.'), S('That as a fraction of A’s price', d + ' ÷ ' + v.a + ' (A is the base)', d / v.a, nn(d) + ' ÷ ' + nn(v.a) + '.', 4), S('The percentage (3 s.f.)', 'fraction × 100', pc, nn(Math.round(d / v.a * 1e4) / 1e4) + ' × 100.', 1)],
      final: nn(Math.round(pc * 10) / 10) + '%.', work: W('Difference = $' + nn(d) + '. Base = A = $' + nn(v.a) + '.', 'Percentage = ' + nn(d) + '/' + nn(v.a) + ' × 100 = <b>' + nn(Math.round(pc * 10) / 10) + '%</b>.'), ans: pc }; } });

  reg({ id: 'pc-club', tool: 'pct', name: 'Percentage: boys in a club after more join',
    re: new RegExp('^A club has (\\d+) boys and (\\d+) girls\\. (\\d+) more boys join and nobody leaves\\. What percentage of the new membership are boys\\?' + SF + '$', 'i'),
    get: function (m) { return { b: N(m[1]), g: N(m[2]), k: N(m[3]) }; },
    gen: function () { return { b: ri(4, 16), g: ri(4, 16), k: ri(1, 8) }; },
    text: function (v) { return 'A club has ' + v.b + ' boys and ' + v.g + ' girls. ' + v.k + ' more boys join and nobody leaves. What percentage of the new membership are boys? Give 3 significant figures.'; },
    ask: 'Find the percentage of boys.', facts: '<b>Update BOTH numbers:</b> when boys join, the number of boys AND the total membership both go up.',
    solve: function (v) { var nb = v.b + v.k, tot = nb + v.g, pc = nb / tot * 100; return {
      given: [v.b + ' boys and ' + v.g + ' girls', v.k + ' more boys join', 'the percentage of boys now'],
      steps: [S('The new number of boys', v.b + ' + ' + v.k, nb, nn(v.b) + ' + ' + nn(v.k) + '.'), S('The new membership', nb + ' + ' + v.g, tot, nn(nb) + ' boys + ' + nn(v.g) + ' girls.'), S('The percentage that are boys (3 s.f.)', nb + ' ÷ ' + tot + ' × 100', pc, nn(nb) + ' ÷ ' + nn(tot) + ' × 100.', 1)],
      final: nn(Math.round(pc * 10) / 10) + '%.', work: W('Boys = ' + nn(nb) + '; membership = ' + nn(tot) + '.', 'Percentage = ' + nn(nb) + '/' + nn(tot) + ' × 100 = <b>' + nn(Math.round(pc * 10) / 10) + '%</b>.'), ans: pc }; } });

  reg({ id: 'pc-base', tool: 'pct', name: 'Percentage: the correct base',
    re: new RegExp('^A monthly bill increases from \\$(\\d+) to \\$(\\d+)\\. A student divides the increase by (\\d+) when calculating percentage increase\\. Use the correct base to find the percentage increase, to 3 significant figures\\.$', 'i'),
    get: function (m) { return N(m[2]) > N(m[1]) && N(m[3]) === N(m[2]) ? { a: N(m[1]), b: N(m[2]) } : null; },
    gen: function () { var a = ri(60, 180); return { a: a, b: a + ri(10, 50) }; },
    text: function (v) { return 'A monthly bill increases from $' + v.a + ' to $' + v.b + '. A student divides the increase by ' + v.b + ' when calculating percentage increase. Use the correct base to find the percentage increase, to 3 significant figures.'; },
    ask: 'Find the percentage increase.', facts: '<b>The base is always the ORIGINAL value.</b> Dividing by the new value is the common mistake.',
    solve: function (v) { var d = v.b - v.a, wrong = d / v.b * 100, pc = d / v.a * 100; return {
      given: ['the bill goes from $' + v.a + ' to $' + v.b, 'the student divided by ' + v.b + ' (the NEW value: wrong)', 'the correct percentage increase'],
      steps: [S('The increase ($)', v.b + ' − ' + v.a, d, '$' + nn(v.b) + ' − $' + nn(v.a) + '.'), C('Which value is the correct base?', 'the original or the new bill', ['the original: $' + v.a, 'the new: $' + v.b], 'the original: $' + v.a, 'Percentage increase is measured against where you STARTED: $' + nn(v.a) + '.'), S('The correct percentage increase (3 s.f.)', d + ' ÷ ' + v.a + ' × 100', pc, nn(d) + ' ÷ ' + nn(v.a) + ' × 100.', 1)],
      final: nn(Math.round(pc * 10) / 10) + '% (not ' + nn(Math.round(wrong * 10) / 10) + '%).', work: W('Increase = $' + nn(d) + '. The student’s ' + nn(d) + '/' + nn(v.b) + ' gives ' + nn(Math.round(wrong * 10) / 10) + '% (wrong).', 'Correct: ' + nn(d) + '/' + nn(v.a) + ' × 100 = <b>' + nn(Math.round(pc * 10) / 10) + '%</b>.'), ans: pc }; } });

  reg({ id: 'pc-discount', tool: 'pct', name: 'Percentage: the price before a discount',
    re: /^After a (\d+)% discount, a bag costs \$(\d+(?:\.\d+)?)\. A coupon then takes off another \$(\d+)\. Find the price before either reduction, in dollars\.$/i,
    get: function (m) { return N(m[1]) < 100 ? { r: N(m[1]), P: N(m[2]), c: N(m[3]) } : null; },
    gen: function () { var r = pick([10, 15, 20, 25]), o = ri(8, 40) * 20; return { r: r, P: o * (100 - r) / 100, c: ri(2, 9) }; },
    text: function (v) { return 'After a ' + v.r + '% discount, a bag costs $' + v.P + '. A coupon then takes off another $' + v.c + '. Find the price before either reduction, in dollars.'; },
    ask: 'Find the original price ($).', facts: '<b>Reverse percentage:</b> after a r% discount you pay (100 − r)% of the original, so original = price paid ÷ (100 − r)% — and the coupon comes AFTER the discount, so it does not change this.',
    solve: function (v) { var pct = 100 - v.r, o = v.P / (pct / 100); return {
      given: ['a ' + v.r + '% discount leaves $' + v.P, 'then a coupon takes off $' + v.c, 'the price before either reduction'],
      steps: [C('Is the coupon part of the price after the discount?', 'read the order', ['yes, $' + v.P + ' already includes it', 'no, it comes after the $' + v.P], 'no, it comes after the $' + v.P, 'The sentence says "after a discount, a bag costs $' + nn(v.P) + '". The coupon then takes more off, but it does not change the $' + nn(v.P) + '.'), S('The percentage of the original that is paid', '100 − ' + v.r, pct, nn(100) + '% − ' + nn(v.r) + '%.'), S('The original price ($)', v.P + ' ÷ ' + pct + '%', o, nn(v.P) + ' ÷ ' + nn(pct / 100) + '.', 2)],
      final: 'The original price was $' + nn(o) + '.', work: W('$' + nn(v.P) + ' is ' + nn(pct) + '% of the original.', 'Original = ' + nn(v.P) + ' ÷ ' + nn(pct / 100) + ' = <b>$' + nn(o) + '</b>.'), ans: o }; } });

  reg({ id: 'pc-withdraw', tool: 'pct', name: 'Percentage: a balance before an increase',
    re: /^An account balance increases by (\d+)% and then \$(\d+) is withdrawn\. The final balance is \$(\d+)\. Find the balance before the increase\.$/i,
    get: function (m) { return { r: N(m[1]), w: N(m[2]), F: N(m[3]) }; },
    gen: function () { var r = pick([5, 10, 15, 20, 25]), b = ri(4, 30) * 20, w = ri(2, 9) * 5; return { r: r, w: w, F: b * (100 + r) / 100 - w }; },
    text: function (v) { return 'An account balance increases by ' + v.r + '% and then $' + v.w + ' is withdrawn. The final balance is $' + v.F + '. Find the balance before the increase.'; },
    ask: 'Find the original balance ($).', facts: '<b>Work backwards:</b> undo the LAST step first (add the withdrawal back), then undo the percentage increase by dividing by (100 + r)%.',
    solve: function (v) { var before = v.F + v.w, mult = 1 + v.r / 100, o = before / mult; return {
      given: ['the balance increases by ' + v.r + '%', 'then $' + v.w + ' is withdrawn', 'the final balance is $' + v.F],
      steps: [S('The balance just before the withdrawal ($)', v.F + ' + ' + v.w, before, 'Undo the withdrawal: $' + nn(v.F) + ' + $' + nn(v.w) + '.'), S('The multiplier for a ' + v.r + '% increase', '1 + ' + v.r + '/100', mult, '100% + ' + nn(v.r) + '% = ' + nn(100 + v.r) + '% = ' + nn(mult) + '.', 3), S('The balance before the increase ($)', before + ' ÷ ' + mult, o, nn(before) + ' ÷ ' + nn(mult) + '.', 2)],
      final: 'The balance before the increase was $' + nn(o) + '.', work: W('Before withdrawal: ' + nn(v.F) + ' + ' + nn(v.w) + ' = ' + nn(before) + '.', 'Original = ' + nn(before) + ' ÷ ' + nn(mult) + ' = <b>$' + nn(o) + '</b>.'), ans: o }; } });

  reg({ id: 'pc-gst', tool: 'pct', name: 'Percentage: discount then GST',
    re: /^An item is marked \$(\d+(?:\.\d+)?)\. A (\d+)% discount is applied first, then (\d+)% GST is charged on the discounted price\. Find the final bill in dollars, rounded to the nearest cent\.$/i,
    get: function (m) { return { M: N(m[1]), d: N(m[2]), g: N(m[3]) }; },
    gen: function () { return { M: ri(8, 100) * 5, d: pick([10, 15, 20, 25]), g: pick([8, 9]) }; },
    text: function (v) { return 'An item is marked $' + v.M + '. A ' + v.d + '% discount is applied first, then ' + v.g + '% GST is charged on the discounted price. Find the final bill in dollars, rounded to the nearest cent.'; },
    ask: 'Find the final bill ($).', facts: '<b>Successive percentage changes multiply.</b> A d% discount multiplies by (100 − d)%; adding g% GST multiplies by (100 + g)%. The GST is charged on the DISCOUNTED price.',
    solve: function (v) { var disc = v.M * (100 - v.d) / 100, fin2 = disc * (100 + v.g) / 100; return {
      given: ['marked price $' + v.M, v.d + '% discount first', v.g + '% GST on the discounted price', 'the final bill to the nearest cent'],
      steps: [S('The discounted price ($)', v.M + ' × ' + (100 - v.d) + '%', disc, nn(v.M) + ' × ' + nn((100 - v.d) / 100) + '.', 2), S('The multiplier for adding ' + v.g + '% GST', '1 + ' + v.g + '/100', 1 + v.g / 100, '100% + ' + nn(v.g) + '% = ' + nn(100 + v.g) + '%.', 2), S('The final bill ($, nearest cent)', 'discounted price × multiplier', fin2, nn(Math.round(disc * 100) / 100) + ' × ' + nn(1 + v.g / 100) + '.', 2)],
      final: 'The final bill is $' + (Math.round(fin2 * 100) / 100).toFixed(2) + '.', work: W('After the discount: $' + nn(Math.round(disc * 100) / 100) + '.', 'With GST: ' + nn(Math.round(disc * 100) / 100) + ' × ' + nn(1 + v.g / 100) + ' = <b>$' + (Math.round(fin2 * 100) / 100).toFixed(2) + '</b>.'), ans: fin2 }; } });

  reg({ id: 'pc-simple', tool: 'pct', name: 'Percentage: simple interest, find the deposit',
    re: /^A deposit earns \$(\d+(?:\.\d+)?) simple interest in (\d+) years at (\d+)% per year\. Find the original deposit, in dollars\.$/i,
    get: function (m) { return { I: N(m[1]), t: N(m[2]), r: N(m[3]) }; },
    gen: function () { var r = ri(2, 6), t = ri(2, 6), P = ri(5, 40) * 20; return { I: P * r * t / 100, t: t, r: r }; },
    text: function (v) { return 'A deposit earns $' + v.I + ' simple interest in ' + v.t + ' years at ' + v.r + '% per year. Find the original deposit, in dollars.'; },
    ask: 'Find the deposit ($).', facts: '<b>Simple interest:</b> I = P × r% × t. Rearrange for P: P = I ÷ (r% × t).',
    solve: function (v) { var rate = v.r / 100, ty = rate * v.t, P = v.I / ty; return {
      given: ['simple interest $' + v.I, v.t + ' years at ' + v.r + '% per year', 'the original deposit'],
      steps: [S('The interest rate as a decimal', v.r + '%', rate, nn(v.r) + ' ÷ 100.', 3), S('The total interest rate over ' + v.t + ' years', rate + ' × ' + v.t, ty, nn(rate) + ' × ' + nn(v.t) + '.', 3), S('The original deposit ($)', 'interest ÷ total rate', P, nn(v.I) + ' ÷ ' + nn(Math.round(ty * 1000) / 1000) + '.', 2)],
      final: 'The deposit was $' + nn(P) + '.', work: W('Interest = P × ' + nn(rate) + ' × ' + nn(v.t) + ' = P × ' + nn(ty) + '.', 'P = ' + nn(v.I) + ' ÷ ' + nn(ty) + ' = <b>$' + nn(P) + '</b>.'), ans: P }; } });

  reg({ id: 'pc-task', tool: 'pct', name: 'Percentage: a quarter of what remains',
    re: /^A learner completes (\d+)% of a task on Monday\. On Tuesday she completes 1\/4 of the remaining task\. What percentage of the original task is completed on Tuesday\?$/i,
    get: function (m) { return { p: N(m[1]) }; },
    gen: function () { return { p: ri(5, 40) }; },
    text: function (v) { return 'A learner completes ' + v.p + '% of a task on Monday. On Tuesday she completes 1/4 of the remaining task. What percentage of the original task is completed on Tuesday?'; },
    ask: 'Find the percentage.', facts: '<b>Of the remainder, not of the whole:</b> first find what is LEFT after Monday, then take a quarter of that (a quarter of the remaining, measured as a percentage of the ORIGINAL task).',
    solve: function (v) { var left = 100 - v.p, t = left / 4; return {
      given: [v.p + '% done on Monday', 'on Tuesday: 1/4 of the remaining task', 'the percentage of the ORIGINAL task done on Tuesday'],
      steps: [S('The percentage remaining after Monday', '100% − ' + v.p + '%', left, nn(100) + ' − ' + nn(v.p) + '.'), S('A quarter of the remaining', left + ' ÷ 4', t, nn(left) + ' ÷ 4.', 3)],
      final: nn(t) + '% of the original task.', work: W('Remaining = ' + nn(left) + '% of the original.', 'Tuesday = ' + nn(left) + ' ÷ 4 = <b>' + nn(t) + '%</b>.'), ans: t }; } });

  reg({ id: 'pc-updown', tool: 'pct', name: 'Percentage: up then down by the same percentage',
    re: /^A price rises by (\d+)% and then falls by (\d+)%\. Find the overall percentage decrease from the original price\.$/i,
    get: function (m) { return N(m[1]) === N(m[2]) ? { r: N(m[1]) } : null; },
    gen: function () { return { r: ri(5, 30) }; },
    text: function (v) { return 'A price rises by ' + v.r + '% and then falls by ' + v.r + '%. Find the overall percentage decrease from the original price.'; },
    ask: 'Find the overall decrease (%).', facts: '<b>Percentage changes multiply, they do not cancel.</b> The fall is a percentage of the NEW (higher) price, so it takes off more than the rise added.',
    solve: function (v) { var up = 1 + v.r / 100, dn = 1 - v.r / 100, tot = up * dn, dec = (1 - tot) * 100; return {
      given: ['the price rises by ' + v.r + '%', 'then falls by ' + v.r + '%', 'the overall percentage decrease'],
      steps: [S('The multiplier for a ' + v.r + '% rise', '1 + ' + v.r + '/100', up, nn(100 + v.r) + '% = ' + nn(up) + '.', 3), S('The multiplier for a ' + v.r + '% fall', '1 − ' + v.r + '/100', dn, nn(100 - v.r) + '% = ' + nn(dn) + '.', 3), S('The overall multiplier', up + ' × ' + dn, tot, nn(up) + ' × ' + nn(dn) + '.', 4), S('The overall percentage decrease', '(1 − multiplier) × 100', dec, '(1 − ' + nn(Math.round(tot * 1e4) / 1e4) + ') × 100.', 2)],
      final: 'The price falls by ' + nn(Math.round(dec * 100) / 100) + '% overall.', work: W('Multipliers ' + nn(up) + ' and ' + nn(dn) + ': overall ' + nn(up) + ' × ' + nn(dn) + ' = ' + nn(Math.round(tot * 1e4) / 1e4) + '.', 'Decrease = (1 − ' + nn(Math.round(tot * 1e4) / 1e4) + ') × 100 = <b>' + nn(Math.round(dec * 100) / 100) + '%</b>.'), ans: dec }; } });

  /* ================= Algebraic fractions and formulae (s2-algebraic-fractions-formulae) ================= */
  function R3(x, dp) { var p = Math.pow(10, dp || 3); return nn(Math.round(x * p) / p); }
  reg({ id: 'af-diffsq', tool: 'discs', name: 'Fractions: simplify a difference of squares, then solve',
    re: /^For x≠(\d+), simplify \(x²-(\d+)\)\/\(x-(\d+)\)\. Then find x if the simplified expression equals (\d+)\.$/i,
    get: function (m) { return N(m[1]) === N(m[3]) && N(m[2]) === N(m[3]) * N(m[3]) ? { a: N(m[3]), k: N(m[4]) } : null; },
    gen: function () { var a = ri(2, 9); return { a: a, k: a + ri(1, 9) }; },
    text: function (v) { return 'For x≠' + v.a + ', simplify (x²−' + v.a * v.a + ')/(x−' + v.a + '). Then find x if the simplified expression equals ' + v.k + '.'; },
    ask: 'Find x.', facts: '<b>Factorise, then cancel:</b> x² − a² = (x − a)(x + a), so the fraction simplifies to x + a (for x ≠ a).',
    solve: function (v) { var x = v.k - v.a; return { given: ['(x² − ' + v.a * v.a + ')/(x − ' + v.a + ') = ' + v.k, 'x ≠ ' + v.a],
      steps: [S('The number a in x² − a² = ' + v.a * v.a, 'the square root of ' + v.a * v.a, v.a, nn(v.a * v.a) + ' = ' + nn(v.a) + '², so x² − ' + nn(v.a * v.a) + ' = (x − ' + nn(v.a) + ')(x + ' + nn(v.a) + ').'), S('The simplified expression is x + ?', 'cancel (x − ' + v.a + ')', v.a, 'The fraction becomes x + ' + nn(v.a) + '.'), S('x', v.k + ' − ' + v.a, x, 'x + ' + nn(v.a) + ' = ' + nn(v.k) + '.')],
      final: 'x = ' + nn(x) + '.', work: W('(x − ' + nn(v.a) + ')(x + ' + nn(v.a) + ')/(x − ' + nn(v.a) + ') = x + ' + nn(v.a) + '.', 'x + ' + nn(v.a) + ' = ' + nn(v.k) + ', so x = <b>' + nn(x) + '</b>.'), ans: x }; } });
  reg({ id: 'af-same', tool: 'discs', name: 'Fractions: divide a fraction by itself',
    re: /^For x>0, simplify \[(\d+)x\/\(x\+(\d+)\)\] ÷ \[(\d+)x\/\(x\+(\d+)\)\]\. Then multiply your result by (\d+)\.$/i,
    get: function (m) { return m[1] === m[3] && m[2] === m[4] ? { p: N(m[1]), q: N(m[2]), k: N(m[5]) } : null; },
    gen: function () { return { p: ri(2, 5), q: ri(2, 6), k: ri(2, 9) }; },
    text: function (v) { return 'For x>0, simplify [' + v.p + 'x/(x+' + v.q + ')] ÷ [' + v.p + 'x/(x+' + v.q + ')]. Then multiply your result by ' + v.k + '.'; },
    ask: 'Find the final value.', facts: '<b>Anything (not zero) divided by itself is 1.</b> Dividing by a fraction means multiplying by its reciprocal, and the two fractions cancel completely.',
    solve: function (v) { return { given: ['[' + v.p + 'x/(x + ' + v.q + ')] ÷ [' + v.p + 'x/(x + ' + v.q + ')]', 'then multiply by ' + v.k],
      steps: [S('The two fractions are identical, so the division gives', 'a thing ÷ itself', 1, 'Multiply by the reciprocal: [' + nn(v.p) + 'x/(x+' + nn(v.q) + ')] × [(x+' + nn(v.q) + ')/' + nn(v.p) + 'x] = 1 (x > 0 so nothing is zero).'), S('Multiply the result by ' + v.k, '1 × ' + v.k, v.k, '1 × ' + nn(v.k) + '.')],
      final: nn(v.k) + '.', work: W('The fractions cancel: the quotient is 1.', '1 × ' + nn(v.k) + ' = <b>' + nn(v.k) + '</b>.'), ans: v.k }; } });
  reg({ id: 'af-product', tool: 'discs', name: 'Fractions: multiply, simplify and solve',
    re: /^For x>0, \[x\/\(x\+(\d+)\)\] × \[\(x²-(\d+)\)\/x\] equals (\d+)\. Find x\.$/i,
    get: function (m) { return N(m[2]) === N(m[1]) * N(m[1]) ? { a: N(m[1]), k: N(m[3]) } : null; },
    gen: function () { var a = ri(2, 8); return { a: a, k: ri(1, 9) }; },
    text: function (v) { return 'For x>0, [x/(x+' + v.a + ')] × [(x²−' + v.a * v.a + ')/x] equals ' + v.k + '. Find x.'; },
    ask: 'Find x.', facts: '<b>Multiply fractions, factorise, cancel:</b> numerators multiply, denominators multiply; then cancel common factors (x, and x + a).',
    solve: function (v) { var x = v.k + v.a; return { given: ['[x/(x + ' + v.a + ')] × [(x² − ' + v.a * v.a + ')/x] = ' + v.k, 'x > 0'],
      steps: [S('Factorise x² − ' + v.a * v.a + ' = (x − a)(x + a): a =', 'the square root', v.a, nn(v.a * v.a) + ' = ' + nn(v.a) + '².'), S('After cancelling x and (x + ' + v.a + ') the product is x − ?', 'the number a', v.a, 'x/(x+a) × (x−a)(x+a)/x = x − a.'), S('x', v.k + ' + ' + v.a, x, 'x − ' + nn(v.a) + ' = ' + nn(v.k) + '.')],
      final: 'x = ' + nn(x) + '.', work: W('The product simplifies to x − ' + nn(v.a) + '.', 'x − ' + nn(v.a) + ' = ' + nn(v.k) + ' gives x = <b>' + nn(x) + '</b>.'), ans: x }; } });
  reg({ id: 'af-sameden', tool: 'discs', name: 'Fractions: add over x, then evaluate',
    re: /^Solve (\d+)\/x\+(\d+)\/x=(\d+), with x≠0\. Then find \((\d+)x\+(\d+)\)\/x\.$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), c: N(m[3]), p: N(m[4]), q: N(m[5]) }; },
    gen: function () { var a = ri(1, 5), b = ri(1, 5), s = a + b, ds = [], i; for (i = 1; i <= s; i++) if (s % i === 0) ds.push(i); return { a: a, b: b, c: pick(ds), p: ri(1, 5), q: ri(1, 6) }; },
    text: function (v) { return 'Solve ' + v.a + '/x+' + v.b + '/x=' + nn(v.c) + ', with x≠0. Then find (' + v.p + 'x+' + v.q + ')/x.'; },
    ask: 'Find the value.', facts: '<b>Same denominator:</b> a/x + b/x = (a + b)/x. Solve for x, then substitute. (px + q)/x = p + q/x.',
    solve: function (v) { var s = v.a + v.b, x = s / v.c, val = v.p + v.q / x; return { given: [v.a + '/x + ' + v.b + '/x = ' + nn(v.c), 'then (' + v.p + 'x + ' + v.q + ')/x'],
      steps: [S('The numerator when added over x', v.a + ' + ' + v.b, s, nn(v.a) + '/x + ' + nn(v.b) + '/x = ' + nn(s) + '/x.'), S('x', s + ' ÷ ' + nn(v.c), x, nn(s) + '/x = ' + nn(v.c) + ' gives x = ' + nn(s) + ' ÷ ' + nn(v.c) + '.', 3), S('(' + v.p + 'x + ' + v.q + ')/x', 'substitute x', val, '(' + nn(v.p) + ' × ' + R3(x) + ' + ' + nn(v.q) + ') ÷ ' + R3(x) + '.', 3)],
      final: nn(val) + '.', work: W('x = ' + nn(s) + ' ÷ ' + nn(v.c) + ' = ' + nn(x) + '.', '(' + nn(v.p) + '×' + nn(x) + ' + ' + nn(v.q) + ') ÷ ' + nn(x) + ' = <b>' + nn(val) + '</b>.'), ans: val }; } });
  reg({ id: 'af-formula', tool: 'discs', name: 'Fractions: rearrange y = (ax + b)/(cx + d)',
    re: /^A formula is y=\((\d+)x\+(\d+)\)\/\((\d+)x\+(\d+)\)\. Find x when y=(\d+)\/(\d+)\. Give x as an integer\.$/i,
    get: function (m) { var a = N(m[1]), b = N(m[2]), c = N(m[3]), d = N(m[4]), n = N(m[5]), q = N(m[6]); return q * a - n * c !== 0 ? { a: a, b: b, c: c, d: d, n: n, q: q } : null; },
    gen: function () { var a, c, d, b, x, n, q; do { a = ri(2, 8); c = ri(1, 4); d = ri(1, 4); b = ri(1, 6); x = ri(1, 6); n = a * x + b; q = c * x + d; } while (q * a - n * c === 0); return { a: a, b: b, c: c, d: d, n: n, q: q }; },
    text: function (v) { return 'A formula is y=(' + v.a + 'x+' + v.b + ')/(' + v.c + 'x+' + v.d + '). Find x when y=' + v.n + '/' + v.q + '. Give x as an integer.'; },
    ask: 'Find x.', facts: '<b>Cross-multiply</b> to remove the fractions: (ax + b) × q = n × (cx + d). Then collect the x terms on one side.',
    solve: function (v) { var A = v.q * v.a, B = v.q * v.b, C = v.n * v.c, D = v.n * v.d, x = (D - B) / (A - C); return { given: ['y = (' + v.a + 'x + ' + v.b + ')/(' + v.c + 'x + ' + v.d + ')', 'y = ' + v.n + '/' + v.q],
      steps: [S('The x coefficient on the left after cross-multiplying', v.q + ' × ' + v.a, A, nn(v.q) + '(' + nn(v.a) + 'x + ' + nn(v.b) + ') = ' + nn(A) + 'x + ' + nn(B) + '.'), S('The x coefficient on the right', v.n + ' × ' + v.c, C, nn(v.n) + '(' + nn(v.c) + 'x + ' + nn(v.d) + ') = ' + nn(C) + 'x + ' + nn(D) + '.'), S('x (collect: (' + A + ' − ' + C + ')x = ' + D + ' − ' + B + ')', 'divide', x, nn(D - B) + ' ÷ ' + nn(A - C) + '.', 3)],
      final: 'x = ' + nn(x) + '.', work: W(nn(A) + 'x + ' + nn(B) + ' = ' + nn(C) + 'x + ' + nn(D) + '.', nn(A - C) + 'x = ' + nn(D - B) + ', so x = <b>' + nn(x) + '</b>.'), ans: x }; } });
  reg({ id: 'af-const', tool: 'discs', name: 'Fractions: a constant after simplifying',
    re: /^For x≠0 and x≠-(\d+), simplify \((\d+)x²\+(\d+)x\)\/\(x²\+(\d+)x\)\. What constant value does it have\?$/i,
    get: function (m) { var q = N(m[1]), a = N(m[2]); return N(m[4]) === q && N(m[3]) === a * q ? { q: q, a: a } : null; },
    gen: function () { return { q: ri(2, 9), a: ri(2, 9) }; },
    text: function (v) { return 'For x≠0 and x≠−' + v.q + ', simplify (' + v.a + 'x²+' + v.a * v.q + 'x)/(x²+' + v.q + 'x). What constant value does it have?'; },
    ask: 'Find the constant.', facts: '<b>Factorise top and bottom</b> (take out x, then the common bracket) and cancel: the same bracket appears above and below.',
    solve: function (v) { return { given: ['(' + v.a + 'x² + ' + v.a * v.q + 'x)/(x² + ' + v.q + 'x)', 'x ≠ 0 and x ≠ −' + v.q],
      steps: [S('The numerator factorised: ' + v.a + 'x(x + ?). The number in the bracket', v.a * v.q + ' ÷ ' + v.a, v.q, nn(v.a) + 'x² + ' + nn(v.a * v.q) + 'x = ' + nn(v.a) + 'x(x + ' + nn(v.q) + ').'), S('The denominator factorised: x(x + ?). The number in the bracket', 'take out x', v.q, 'x² + ' + nn(v.q) + 'x = x(x + ' + nn(v.q) + ').'), S('The constant value after cancelling x(x + ' + v.q + ')', 'what is left on top', v.a, nn(v.a) + 'x(x+' + nn(v.q) + ') ÷ x(x+' + nn(v.q) + ') = ' + nn(v.a) + '.')],
      final: 'The constant is ' + nn(v.a) + '.', work: W('Top = ' + nn(v.a) + 'x(x + ' + nn(v.q) + '), bottom = x(x + ' + nn(v.q) + ').', 'The fraction = <b>' + nn(v.a) + '</b>.'), ans: v.a }; } });
  reg({ id: 'af-rab', tool: 'discs', name: 'Formula: R = ab/(a + b), find b',
    re: /^The formula R=ab\/\(a\+b\) models two positive quantities\. Given R=(\d+)\/(\d+) and a=(\d+), find b\.$/i,
    get: function (m) { var p = N(m[1]), q = N(m[2]), a = N(m[3]); return q * a - p > 0 ? { p: p, q: q, a: a } : null; },
    gen: function () { var a = ri(2, 6), b = ri(2, 9); return { p: a * b, q: a + b, a: a }; },
    text: function (v) { return 'The formula R=ab/(a+b) models two positive quantities. Given R=' + v.p + '/' + v.q + ' and a=' + v.a + ', find b.'; },
    ask: 'Find b.', facts: '<b>Make b the subject:</b> multiply by (a + b), then collect the b terms: R(a + b) = ab → Ra = b(a − R).',
    solve: function (v) { var lhs = v.p * v.a, den = v.q * v.a - v.p, b = lhs / den; return { given: ['R = ab/(a + b), R = ' + v.p + '/' + v.q + ', a = ' + v.a, 'find b'],
      steps: [S('Cross-multiply: the left side ' + v.p + '(' + v.a + ' + b) = ' + v.q + '×' + v.a + 'b. The number of b’s on the right minus on the left: ' + v.q * v.a + ' − ' + v.p, 'collect b terms', den, nn(v.p) + '(' + nn(v.a) + ' + b) = ' + nn(v.q * v.a) + 'b gives ' + nn(v.p * v.a) + ' + ' + nn(v.p) + 'b = ' + nn(v.q * v.a) + 'b.'), S('The number on the left: ' + v.p + ' × ' + v.a, 'the constant term', lhs, nn(v.p) + ' × ' + nn(v.a) + '.'), S('b', lhs + ' ÷ ' + den, b, nn(lhs) + ' ÷ ' + nn(den) + '.', 3)],
      final: 'b = ' + nn(b) + '.', work: W(nn(v.p) + '(' + nn(v.a) + ' + b) = ' + nn(v.q * v.a) + 'b gives ' + nn(den) + 'b = ' + nn(lhs) + '.', 'b = ' + nn(lhs) + ' ÷ ' + nn(den) + ' = <b>' + nn(b) + '</b>.'), ans: b }; } });

  /* ================= Sec 1 algebra and linear equations (s1-algebra, s1-linear-equations) ================= */
  reg({ id: 'sa-voucher', tool: 'tiles', name: 'Algebra: a voucher removes the fixed fee',
    re: /^A hire company charges a fixed fee of \$(\d+) plus \$(\d+) per hour\. A voucher removes the fixed fee from a hire of x hours\. The original bill was \$(\d+)\. How much, in dollars, is paid after using the voucher\?$/i,
    get: function (m) { return { F: N(m[1]), c: N(m[2]), B: N(m[3]) }; },
    gen: function () { var F = ri(2, 9), c = ri(2, 6); return { F: F, c: c, B: F + c * ri(2, 9) }; },
    text: function (v) { return 'A hire company charges a fixed fee of $' + v.F + ' plus $' + v.c + ' per hour. A voucher removes the fixed fee from a hire of x hours. The original bill was $' + v.B + '. How much, in dollars, is paid after using the voucher?'; },
    ask: 'How much is paid ($)?', facts: '<b>Bill = fixed fee + rate × hours.</b> The voucher removes only the fixed fee; the hourly part is still paid.',
    solve: function (v) { var pay = v.B - v.F, hrs = pay / v.c; return { given: ['bill = $' + v.F + ' + $' + v.c + ' × x', 'the original bill was $' + v.B, 'the voucher removes the fixed fee $' + v.F],
      steps: [S('The part of the bill that depends on the hours ($)', v.B + ' − ' + v.F, pay, '$' + nn(v.B) + ' − $' + nn(v.F) + '.'), S('The number of hours x', pay + ' ÷ ' + v.c, hrs, nn(pay) + ' ÷ ' + nn(v.c) + '.', 3), S('The amount paid with the voucher ($)', 'rate × hours', pay, nn(v.c) + ' × ' + nn(hrs) + ' = ' + nn(pay) + '.')],
      final: '$' + nn(pay) + '.', work: W('Hourly part = ' + nn(v.B) + ' − ' + nn(v.F) + ' = ' + nn(pay) + ' (x = ' + nn(hrs) + ' hours).', 'With the voucher: <b>$' + nn(pay) + '</b>.'), ans: pay }; } });
  reg({ id: 'sa-perim', tool: 'tiles', name: 'Algebra: perimeter as Ax + B',
    re: /^A rectangle has length \((\d*)x \+ (\d+)\) cm and width \((\d*)x \+ (\d+)\) cm\. Its perimeter is written as Ax \+ B\. Find A \+ B\.$/i,
    get: function (m) { return { p: m[1] === '' ? 1 : N(m[1]), q: N(m[2]), r: m[3] === '' ? 1 : N(m[3]), s: N(m[4]) }; },
    gen: function () { return { p: ri(1, 5), q: ri(1, 8), r: ri(1, 4), s: ri(1, 7) }; },
    text: function (v) { return 'A rectangle has length (' + (v.p === 1 ? '' : v.p) + 'x + ' + v.q + ') cm and width (' + (v.r === 1 ? '' : v.r) + 'x + ' + v.s + ') cm. Its perimeter is written as Ax + B. Find A + B.'; },
    ask: 'Find A + B.', facts: '<b>Perimeter</b> = 2 × (length + width). Add the x terms together and the numbers together.',
    solve: function (v) { var sx = v.p + v.r, sn = v.q + v.s, A = 2 * sx, B = 2 * sn; return { given: ['length (' + v.p + 'x + ' + v.q + '), width (' + v.r + 'x + ' + v.s + ')', 'perimeter = Ax + B'],
      steps: [S('Length + width: the x coefficient', v.p + ' + ' + v.r, sx, nn(v.p) + 'x + ' + nn(v.r) + 'x.'), S('Length + width: the number', v.q + ' + ' + v.s, sn, nn(v.q) + ' + ' + nn(v.s) + '.'), S('A', '2 × ' + sx, A, 'Double the sum: A = 2 × ' + nn(sx) + '.'), S('B', '2 × ' + sn, B, 'B = 2 × ' + nn(sn) + '.'), S('A + B', 'add', A + B, nn(A) + ' + ' + nn(B) + '.')],
      final: 'A + B = ' + nn(A + B) + '.', work: W('Perimeter = 2(' + nn(sx) + 'x + ' + nn(sn) + ') = ' + nn(A) + 'x + ' + nn(B) + '.', 'A + B = <b>' + nn(A + B) + '</b>.'), ans: A + B }; } });
  reg({ id: 'sa-van', tool: 'tiles', name: 'Algebra: journey time with a stop',
    re: /^A delivery van covers (\d+) km at a constant (\d+) km\/h while moving\. It also stops for (\d+) minutes\. Find its total journey time in hours\.$/i,
    get: function (m) { return { d: N(m[1]), v: N(m[2]), s: N(m[3]) }; },
    gen: function () { return { d: ri(2, 9) * 5, v: pick([5, 10, 15]), s: ri(1, 8) * 6 }; },
    text: function (v) { return 'A delivery van covers ' + v.d + ' km at a constant ' + v.v + ' km/h while moving. It also stops for ' + v.s + ' minutes. Find its total journey time in hours.'; },
    ask: 'Find the total time (hours).', facts: '<b>Time = distance ÷ speed</b>. Convert the stop from minutes to hours (÷ 60) before adding.',
    solve: function (v) { var mv = v.d / v.v, st = v.s / 60; return { given: [v.d + ' km at ' + v.v + ' km/h', 'a stop of ' + v.s + ' minutes', 'total time in hours'],
      steps: [S('Moving time (hours)', v.d + ' ÷ ' + v.v, mv, nn(v.d) + ' ÷ ' + nn(v.v) + '.', 3), S('The stop in hours', v.s + ' ÷ 60', st, nn(v.s) + ' minutes ÷ 60.', 3), S('Total time (hours)', 'moving + stopped', mv + st, nn(mv) + ' + ' + nn(st) + '.', 3)],
      final: nn(mv + st) + ' hours.', work: W('Moving ' + nn(mv) + ' h, stopped ' + nn(st) + ' h.', 'Total = <b>' + nn(mv + st) + ' hours</b>.'), ans: mv + st }; } });
  reg({ id: 'sa-rule', tool: 'tiles', name: 'Algebra: substitute negative numbers',
    re: /^The rule is F = (\d+)x ([+-]) (\d+)y\. Find F when x = (-?\d+) and y = (-?\d+)\.$/i,
    get: function (m) { return { a: N(m[1]), b: (m[2] === '-' ? -1 : 1) * N(m[3]), x: N(m[4]), y: N(m[5]) }; },
    gen: function () { return { a: ri(1, 5), b: pick([-1, 1]) * ri(1, 5), x: ri(-6, 6), y: ri(-6, 6) }; },
    text: function (v) { return 'The rule is F = ' + v.a + 'x ' + (v.b < 0 ? '−' : '+') + ' ' + Math.abs(v.b) + 'y. Find F when x = ' + (v.x < 0 ? '−' : '') + Math.abs(v.x) + ' and y = ' + (v.y < 0 ? '−' : '') + Math.abs(v.y) + '.'; },
    ask: 'Find F.', facts: '<b>Substituting negatives:</b> put each value in brackets. A negative times a negative is positive.',
    solve: function (v) { var t1 = v.a * v.x, t2 = v.b * v.y, F = t1 + t2; return { given: ['F = ' + v.a + 'x ' + (v.b < 0 ? '− ' : '+ ') + Math.abs(v.b) + 'y', 'x = ' + v.x + ', y = ' + v.y],
      steps: [S(v.a + 'x', v.a + ' × (' + v.x + ')', t1, nn(v.a) + ' × (' + nn(v.x) + ').'), S((v.b < 0 ? '−' : '') + Math.abs(v.b) + 'y (with its sign)', '(' + v.b + ') × (' + v.y + ')', t2, '(' + nn(v.b) + ') × (' + nn(v.y) + ').'), S('F', 'add', F, nn(t1) + ' + (' + nn(t2) + ').')],
      final: 'F = ' + nn(F) + '.', work: W(nn(v.a) + '(' + nn(v.x) + ') = ' + nn(t1) + '; (' + nn(v.b) + ')(' + nn(v.y) + ') = ' + nn(t2) + '.', 'F = <b>' + nn(F) + '</b>.'), ans: F }; } });
  reg({ id: 'sa-findk', tool: 'tiles', name: 'Algebra: find k after expanding',
    re: /^The expression (\d+)x \+ (\d+)y - \(kx - (\d+)y\) simplifies to (-?\d+)x \+ (\d+)y\. Find k\.$/i,
    get: function (m) { return N(m[2]) + N(m[3]) === N(m[5]) ? { a: N(m[1]), b: N(m[2]), c: N(m[3]), p: N(m[4]) } : null; },
    gen: function () { var a = ri(1, 6); return { a: a, b: ri(1, 5), c: ri(1, 5), p: ri(-3, 3) }; },
    text: function (v) { return 'The expression ' + v.a + 'x + ' + v.b + 'y − (kx − ' + v.c + 'y) simplifies to ' + (v.p < 0 ? '−' : '') + Math.abs(v.p) + 'x + ' + (v.b + v.c) + 'y. Find k.'; },
    ask: 'Find k.', facts: '<b>Subtracting a bracket</b> changes the sign of every term in it. Then compare the x terms on both sides.',
    solve: function (v) { var k = v.a - v.p; return { given: [v.a + 'x + ' + v.b + 'y − (kx − ' + v.c + 'y) = ' + v.p + 'x + ' + (v.b + v.c) + 'y', 'find k'],
      steps: [S('The y terms: ' + v.b + ' + ' + v.c + ' (the minus flips −' + v.c + 'y)', 'check against the answer', v.b + v.c, nn(v.b) + 'y − (−' + nn(v.c) + 'y) = ' + nn(v.b + v.c) + 'y.'), S('The x terms: ' + v.a + ' − k', 'must equal ' + v.p, v.a - k, nn(v.a) + 'x − kx = (' + nn(v.a) + ' − k)x = ' + nn(v.p) + 'x.'), S('k', v.a + ' − (' + v.p + ')', k, nn(v.a) + ' − (' + nn(v.p) + ').')],
      final: 'k = ' + nn(k) + '.', work: W('(' + nn(v.a) + ' − k) = ' + nn(v.p) + '.', 'k = ' + nn(v.a) + ' − (' + nn(v.p) + ') = <b>' + nn(k) + '</b>.'), ans: k }; } });
  reg({ id: 'sa-p', tool: 'tiles', name: 'Algebra: collect like terms, then solve for x',
    re: /^P = (\d+)x \+ (\d+)y - (\d+)x - (\d+)y\. If y = (\d+) and P = (-?\d+), find x\.$/i,
    get: function (m) { return N(m[1]) !== N(m[3]) ? { a: N(m[1]), b: N(m[2]), c: N(m[3]), d: N(m[4]), y: N(m[5]), P: N(m[6]) } : null; },
    gen: function () { var a = ri(2, 6), c = ri(1, a - 1), b = ri(1, 6), d = ri(1, 5), x = ri(1, 8), y = ri(1, 6); return { a: a, b: b, c: c, d: d, y: y, P: (a - c) * x + (b - d) * y }; },
    text: function (v) { return 'P = ' + v.a + 'x + ' + v.b + 'y − ' + v.c + 'x − ' + v.d + 'y. If y = ' + v.y + ' and P = ' + v.P + ', find x.'; },
    ask: 'Find x.', facts: '<b>Collect like terms first</b>, then substitute and solve the little equation.',
    solve: function (v) { var ax = v.a - v.c, ay = v.b - v.d, x = (v.P - ay * v.y) / ax; return { given: ['P = ' + v.a + 'x + ' + v.b + 'y − ' + v.c + 'x − ' + v.d + 'y', 'y = ' + v.y + ', P = ' + v.P],
      steps: [S('The x terms together: ' + v.a + ' − ' + v.c, 'coefficient of x', ax, nn(v.a) + 'x − ' + nn(v.c) + 'x.'), S('The y terms together: ' + v.b + ' − ' + v.d, 'coefficient of y', ay, nn(v.b) + 'y − ' + nn(v.d) + 'y.'), S('The y part when y = ' + v.y, ay + ' × ' + v.y, ay * v.y, nn(ay) + ' × ' + nn(v.y) + '.'), S('x', '(' + v.P + ' − ' + ay * v.y + ') ÷ ' + ax, x, '(' + nn(v.P) + ' − ' + nn(ay * v.y) + ') ÷ ' + nn(ax) + '.', 3)],
      final: 'x = ' + nn(x) + '.', work: W('P = ' + nn(ax) + 'x + ' + nn(ay) + 'y.', nn(ax) + 'x + ' + nn(ay * v.y) + ' = ' + nn(v.P) + ', so x = <b>' + nn(x) + '</b>.'), ans: x }; } });
  reg({ id: 'sa-equal', tool: 'tiles', name: 'Algebra: equal for every x, find k',
    re: /^The expressions (\d+)\(x \+ k\) - (\d+) and (\d+)x \+ (\d+) are equal for every x\. Find k\.$/i,
    get: function (m) { return N(m[1]) === N(m[3]) ? { a: N(m[1]), b: N(m[2]), c: N(m[4]) } : null; },
    gen: function () { var a = ri(2, 6), k = ri(2, 8), b = ri(1, a * k - 1); return { a: a, b: b, c: a * k - b }; },
    text: function (v) { return 'The expressions ' + v.a + '(x + k) − ' + v.b + ' and ' + v.a + 'x + ' + v.c + ' are equal for every x. Find k.'; },
    ask: 'Find k.', facts: '<b>Equal for every x</b> means the x terms match AND the number terms match. Expand the bracket and compare the numbers.',
    solve: function (v) { var ak = v.c + v.b, k = ak / v.a; return { given: [v.a + '(x + k) − ' + v.b + ' = ' + v.a + 'x + ' + v.c, 'for every x'],
      steps: [S('Expand: the number term is ' + v.a + 'k − ' + v.b + '. It equals ' + v.c + ', so ' + v.a + 'k =', v.c + ' + ' + v.b, ak, nn(v.a) + 'x + ' + nn(v.a) + 'k − ' + nn(v.b) + ': ' + nn(v.a) + 'k − ' + nn(v.b) + ' = ' + nn(v.c) + '.'), S('k', ak + ' ÷ ' + v.a, k, nn(ak) + ' ÷ ' + nn(v.a) + '.', 3)],
      final: 'k = ' + nn(k) + '.', work: W(nn(v.a) + 'k − ' + nn(v.b) + ' = ' + nn(v.c) + '.', 'k = ' + nn(ak) + ' ÷ ' + nn(v.a) + ' = <b>' + nn(k) + '</b>.'), ans: k }; } });
  function fracEq(a, p, b, q, rhs) { /* x/p-type: (x+a)/p - (x-b)/q = rhs, returns x */ return (rhs - a / p - b / q) / (1 / p - 1 / q); }
  reg({ id: 'sa-fraceq', tool: 'tiles', name: 'Algebra: an equation with two fractions',
    re: /^Find x if \(x \+ (\d+)\)\/(\d+) - \(x - (\d+)\)\/(\d+) = (\d+)\/(\d+)\.$/i,
    get: function (m) { return N(m[2]) !== N(m[4]) ? { a: N(m[1]), p: N(m[2]), b: N(m[3]), q: N(m[4]), r: N(m[5]), s: N(m[6]) } : null; },
    gen: function () { var p = pick([2, 3, 4]), q = p * ri(2, 3), a = ri(1, 5), b = ri(1, 5), x = ri(1, 9); return { a: a, p: p, b: b, q: q, r: Math.round(((x + a) / p - (x - b) / q) * q), s: q }; },
    text: function (v) { return 'Find x if (x + ' + v.a + ')/' + v.p + ' − (x − ' + v.b + ')/' + v.q + ' = ' + v.r + '/' + v.s + '.'; },
    ask: 'Find x.', facts: '<b>Clear the fractions:</b> multiply every term by a common multiple of the denominators, expand (watch the minus before the second bracket), then solve.',
    solve: function (v) { var L = v.p * v.q / gcd(v.p, v.q), x = fracEq(v.a, v.p, v.b, v.q, v.r / v.s), t1 = L / v.p, t2 = L / v.q, rhs = v.r / v.s * L, cx = t1 - t2, cn = t1 * v.a + t2 * v.b; return { given: ['(x + ' + v.a + ')/' + v.p + ' − (x − ' + v.b + ')/' + v.q + ' = ' + v.r + '/' + v.s],
      steps: [S('A common multiple of ' + v.p + ' and ' + v.q + ' (the smallest)', 'lowest common multiple', L, 'LCM(' + nn(v.p) + ', ' + nn(v.q) + ') = ' + nn(L) + '.'), S('The number of x’s after multiplying through by ' + L, t1 + ' − ' + t2, cx, nn(t1) + '(x + ' + nn(v.a) + ') − ' + nn(t2) + '(x − ' + nn(v.b) + ') gives (' + nn(t1) + ' − ' + nn(t2) + ')x.'), S('The numbers on the left: ' + t1 + '×' + v.a + ' + ' + t2 + '×' + v.b, 'the minus flips −(−' + v.b + ')', cn, nn(t1 * v.a) + ' + ' + nn(t2 * v.b) + '.'), S('x', '(' + R3(rhs) + ' − ' + cn + ') ÷ ' + cx, x, '(' + nn(rhs) + ' − ' + nn(cn) + ') ÷ ' + nn(cx) + '.', 3)],
      final: 'x = ' + nn(x) + '.', work: W('Multiply by ' + nn(L) + ': ' + nn(cx) + 'x + ' + nn(cn) + ' = ' + nn(rhs) + '.', 'x = (' + nn(rhs) + ' − ' + nn(cn) + ') ÷ ' + nn(cx) + ' = <b>' + nn(x) + '</b>.'), ans: x }; } });
  reg({ id: 'sa-cancel', tool: 'tiles', name: 'Algebra: cancel, then evaluate',
    re: /^For x ≠ 0, the expression \((\d+)x² \+ (\d+)x\)\/\((\d+)x\) simplifies to x \+ k\. Find the value of the original expression when x = (-?\d+)\.$/i,
    get: function (m) { return { p: N(m[1]), q: N(m[2]), r: N(m[3]), X: N(m[4]) }; },
    gen: function () { var r = ri(1, 4), p = r * ri(1, 3), q = r * ri(1, 6); return { p: p, q: q, r: r, X: pick([-1, 1]) * ri(1, 9) }; },
    text: function (v) { return 'For x ≠ 0, the expression (' + v.p + 'x² + ' + v.q + 'x)/(' + v.r + 'x) simplifies to x + k. Find the value of the original expression when x = ' + (v.X < 0 ? '−' : '') + Math.abs(v.X) + '.'; },
    ask: 'Find the value.', facts: '<b>Take out the common factor</b> from the top, cancel with the bottom, then substitute (a negative x goes in brackets).',
    solve: function (v) { var a = v.p / v.r, k = v.q / v.r, val = a * v.X + k; return { given: ['(' + v.p + 'x² + ' + v.q + 'x)/(' + v.r + 'x)', 'x ≠ 0', 'evaluate at x = ' + v.X],
      steps: [S('Top = x(' + v.p + 'x + ' + v.q + '). Cancel x: the expression is (' + v.p + 'x + ' + v.q + ')/' + v.r + '. The coefficient of x', v.p + ' ÷ ' + v.r, a, nn(v.p) + ' ÷ ' + nn(v.r) + '.', 3), S('The constant k', v.q + ' ÷ ' + v.r, k, nn(v.q) + ' ÷ ' + nn(v.r) + '.', 3), S('The value when x = ' + v.X, a + '(' + v.X + ') + ' + k, val, nn(a) + ' × (' + nn(v.X) + ') + ' + nn(k) + '.', 3)],
      final: nn(val) + '.', work: W('Simplified: ' + nn(a) + 'x + ' + nn(k) + '.', 'At x = ' + nn(v.X) + ': ' + nn(a * v.X) + ' + ' + nn(k) + ' = <b>' + nn(val) + '</b>.'), ans: val }; } });
  reg({ id: 'sa-hcf', tool: 'tiles', name: 'Algebra: factorise out the highest common factor',
    re: /^Factorising (\d+)x \+ (\d+) as A\(Bx \+ C\), with A the greatest positive integer common factor, gives integers A, B and C\. Find B \+ C\.$/i,
    get: function (m) { return { p: N(m[1]), q: N(m[2]) }; },
    gen: function () { var g = ri(2, 6); return { p: g * ri(1, 6), q: g * ri(1, 9) }; },
    text: function (v) { return 'Factorising ' + v.p + 'x + ' + v.q + ' as A(Bx + C), with A the greatest positive integer common factor, gives integers A, B and C. Find B + C.'; },
    ask: 'Find B + C.', facts: '<b>Highest common factor:</b> the biggest number that divides both terms. Divide each term by it to get what is left in the bracket.',
    solve: function (v) { var A = gcd(v.p, v.q), B = v.p / A, C = v.q / A; return { given: [v.p + 'x + ' + v.q + ' = A(Bx + C)', 'A is the greatest common factor'],
      steps: [S('A, the highest common factor of ' + v.p + ' and ' + v.q, 'the biggest number dividing both', A, 'List the factors of ' + nn(v.p) + ' and ' + nn(v.q) + '.'), S('B', v.p + ' ÷ ' + A, B, nn(v.p) + ' ÷ ' + nn(A) + '.'), S('C', v.q + ' ÷ ' + A, C, nn(v.q) + ' ÷ ' + nn(A) + '.'), S('B + C', 'add', B + C, nn(B) + ' + ' + nn(C) + '.')],
      final: 'B + C = ' + nn(B + C) + '.', work: W(nn(v.p) + 'x + ' + nn(v.q) + ' = ' + nn(A) + '(' + nn(B) + 'x + ' + nn(C) + ').', 'B + C = <b>' + nn(B + C) + '</b>.'), ans: B + C }; } });
  reg({ id: 'sa-length', tool: 'tiles', name: 'Algebra: the length from an area and width',
    re: /^A rectangle.s area is \((\d+)x² \+ (\d+)x\) cm² and its width is (\d+)x cm, where x > 0\. Find its length when x = (\d+)\.$/i,
    get: function (m) { return { p: N(m[1]), q: N(m[2]), r: N(m[3]), X: N(m[4]) }; },
    gen: function () { var r = ri(1, 4); return { p: r * ri(1, 3), q: r * ri(1, 6), r: r, X: ri(1, 9) }; },
    text: function (v) { return 'A rectangle’s area is (' + v.p + 'x² + ' + v.q + 'x) cm² and its width is ' + v.r + 'x cm, where x > 0. Find its length when x = ' + v.X + '.'; },
    ask: 'Find the length (cm).', facts: '<b>Length = area ÷ width.</b> Factorise the area (take out x), cancel with the width, then substitute.',
    solve: function (v) { var a = v.p / v.r, k = v.q / v.r, L = a * v.X + k; return { given: ['area = ' + v.p + 'x² + ' + v.q + 'x', 'width = ' + v.r + 'x', 'length when x = ' + v.X],
      steps: [S('Length = (' + v.p + 'x² + ' + v.q + 'x) ÷ ' + v.r + 'x. The coefficient of x in the length', v.p + ' ÷ ' + v.r, a, nn(v.p) + 'x² ÷ ' + nn(v.r) + 'x = ' + nn(a) + 'x.', 3), S('The number in the length', v.q + ' ÷ ' + v.r, k, nn(v.q) + 'x ÷ ' + nn(v.r) + 'x.', 3), S('The length when x = ' + v.X, a + ' × ' + v.X + ' + ' + k, L, nn(a) + ' × ' + nn(v.X) + ' + ' + nn(k) + '.', 3)],
      final: 'The length is ' + nn(L) + ' cm.', work: W('Length = ' + nn(a) + 'x + ' + nn(k) + '.', 'At x = ' + nn(v.X) + ': <b>' + nn(L) + ' cm</b>.'), ans: L }; } });

  reg({ id: 'sq-balance', tool: 'tiles', name: 'Equations: a balance with boxes',
    re: /^A balance holds (\d+) identical boxes and a (\d+) kg mass on one side, and (\d+) identical boxes and a (\d+) kg mass on the other\. Each box has the same mass\. Find one box.s mass in kg\.$/i,
    get: function (m) { return N(m[1]) !== N(m[3]) && (N(m[4]) - N(m[2])) / (N(m[1]) - N(m[3])) > 0 ? { a: N(m[1]), b: N(m[2]), c: N(m[3]), d: N(m[4]) } : null; },
    gen: function () { var c = ri(1, 3), a = c + ri(1, 3), x = ri(2, 9), b = ri(1, 9); return { a: a, b: b, c: c, d: b + (a - c) * x }; },
    text: function (v) { return 'A balance holds ' + v.a + ' identical boxes and a ' + v.b + ' kg mass on one side, and ' + v.c + ' identical boxes and a ' + v.d + ' kg mass on the other. Each box has the same mass. Find one box’s mass in kg.'; },
    ask: 'Find one box’s mass (kg).', facts: '<b>A balance is an equation:</b> take the same from both sides. Remove the smaller number of boxes and the smaller mass from both sides.',
    solve: function (v) { var db = v.a - v.c, dm = v.d - v.b, x = dm / db; return { given: [v.a + ' boxes + ' + v.b + ' kg = ' + v.c + ' boxes + ' + v.d + ' kg', 'each box has the same mass'],
      steps: [S('Boxes left after taking ' + v.c + ' boxes from both sides', v.a + ' − ' + v.c, db, nn(v.a) + ' − ' + nn(v.c) + '.'), S('Mass left on the other side after taking ' + v.b + ' kg from both sides', v.d + ' − ' + v.b, dm, nn(v.d) + ' − ' + nn(v.b) + '.'), S('The mass of one box (kg)', dm + ' ÷ ' + db, x, nn(dm) + ' ÷ ' + nn(db) + '.', 3)],
      final: 'One box has mass ' + nn(x) + ' kg.', work: W(nn(db) + ' boxes = ' + nn(dm) + ' kg.', 'One box = ' + nn(dm) + ' ÷ ' + nn(db) + ' = <b>' + nn(x) + ' kg</b>.'), ans: x }; } });
  reg({ id: 'sq-frac1', tool: 'tiles', name: 'Equations: two fractions with brackets',
    re: /^Solve \(x \+ (\d+)\)\/(\d+) \+ \(x - (\d+)\)\/(\d+) = (-?\d+(?:\.\d+)?)\.$/i,
    get: function (m) { return { a: N(m[1]), p: N(m[2]), b: N(m[3]), q: N(m[4]), r: N(m[5]) }; },
    gen: function () { var p = pick([2, 3, 4]), q = pick([2, 3, 6]), a = ri(1, 5), b = ri(1, 5), x = ri(2, 9); return { a: a, p: p, b: b, q: q, r: Math.round(((x + a) / p + (x - b) / q) * 100) / 100 }; },
    text: function (v) { return 'Solve (x + ' + v.a + ')/' + v.p + ' + (x − ' + v.b + ')/' + v.q + ' = ' + v.r + '.'; },
    ask: 'Find x.', facts: '<b>Clear the fractions</b> with a common multiple of the denominators, expand each bracket, collect x terms, solve.',
    solve: function (v) { var L = v.p * v.q / gcd(v.p, v.q), t1 = L / v.p, t2 = L / v.q, cx = t1 + t2, cn = t1 * v.a - t2 * v.b, rhs = v.r * L, x = (rhs - cn) / cx; return { given: ['(x + ' + v.a + ')/' + v.p + ' + (x − ' + v.b + ')/' + v.q + ' = ' + v.r],
      steps: [S('A common multiple of ' + v.p + ' and ' + v.q, 'lowest common multiple', L, 'LCM(' + nn(v.p) + ', ' + nn(v.q) + ').'), S('The number of x’s after multiplying by ' + L, t1 + ' + ' + t2, cx, nn(t1) + '(x + ' + nn(v.a) + ') + ' + nn(t2) + '(x − ' + nn(v.b) + ').'), S('The numbers on the left', t1 + '×' + v.a + ' − ' + t2 + '×' + v.b, cn, nn(t1 * v.a) + ' − ' + nn(t2 * v.b) + '.'), S('The right side after multiplying', v.r + ' × ' + L, rhs, nn(v.r) + ' × ' + nn(L) + '.'), S('x', '(' + R3(rhs) + ' − ' + cn + ') ÷ ' + cx, x, '(' + nn(rhs) + ' − ' + nn(cn) + ') ÷ ' + nn(cx) + '.', 3)],
      final: 'x = ' + nn(x) + '.', work: W(nn(cx) + 'x + ' + nn(cn) + ' = ' + nn(rhs) + '.', 'x = <b>' + nn(x) + '</b>.'), ans: x }; } });
  reg({ id: 'sq-frac2', tool: 'tiles', name: 'Equations: x over a number minus a fraction',
    re: /^Solve x\/(\d+) - \(x - (\d+)\)\/(\d+) = (\d+(?:\.\d+)?)\.$/i,
    get: function (m) { return N(m[1]) !== N(m[3]) ? { p: N(m[1]), b: N(m[2]), q: N(m[3]), r: N(m[4]) } : null; },
    gen: function () { var p = pick([2, 3, 4]), q = p * ri(2, 3), b = ri(1, 9), x = ri(2, 12); return { p: p, b: b, q: q, r: Math.round((x / p - (x - b) / q) * 100) / 100 }; },
    text: function (v) { return 'Solve x/' + v.p + ' − (x − ' + v.b + ')/' + v.q + ' = ' + v.r + '.'; },
    ask: 'Find x.', facts: '<b>Clear the fractions</b> by multiplying every term by a common multiple; the minus before the bracket changes both signs inside.',
    solve: function (v) { var L = v.p * v.q / gcd(v.p, v.q), t1 = L / v.p, t2 = L / v.q, cx = t1 - t2, rhs = v.r * L, x = (rhs - t2 * v.b) / cx; return { given: ['x/' + v.p + ' − (x − ' + v.b + ')/' + v.q + ' = ' + v.r],
      steps: [S('A common multiple of ' + v.p + ' and ' + v.q, 'lowest common multiple', L, 'LCM.'), S('The number of x’s after multiplying by ' + L, t1 + ' − ' + t2, cx, nn(t1) + 'x − ' + nn(t2) + '(x − ' + nn(v.b) + ').'), S('The number term on the left: +' + t2 + ' × ' + v.b, 'the minus flips the sign', t2 * v.b, '−' + nn(t2) + ' × (−' + nn(v.b) + ') = +' + nn(t2 * v.b) + '.'), S('The right side after multiplying', v.r + ' × ' + L, rhs, nn(v.r) + ' × ' + nn(L) + '.'), S('x', '(' + R3(rhs) + ' − ' + t2 * v.b + ') ÷ ' + cx, x, '(' + nn(rhs) + ' − ' + nn(t2 * v.b) + ') ÷ ' + nn(cx) + '.', 3)],
      final: 'x = ' + nn(x) + '.', work: W(nn(cx) + 'x + ' + nn(t2 * v.b) + ' = ' + nn(rhs) + '.', 'x = <b>' + nn(x) + '</b>.'), ans: x }; } });
  reg({ id: 'sq-removed', tool: 'tiles', name: 'Equations: a fraction of a quantity removed',
    re: /^After (\d+)\/(\d+) of a quantity is removed, (\d+) remains\. Find the original quantity\.$/i,
    get: function (m) { return N(m[1]) < N(m[2]) ? { a: N(m[1]), b: N(m[2]), r: N(m[3]) } : null; },
    gen: function () { var b = ri(2, 6), a = ri(1, b - 1); return { a: a, b: b, r: (b - a) * ri(1, 6) }; },
    text: function (v) { return 'After ' + v.a + '/' + v.b + ' of a quantity is removed, ' + v.r + ' remains. Find the original quantity.'; },
    ask: 'Find the original quantity.', facts: '<b>Fraction left</b> = 1 − fraction removed. The remainder is that fraction of the original, so original = remainder ÷ fraction left.',
    solve: function (v) { var left = (v.b - v.a) / v.b, o = v.r / left; return { given: [v.a + '/' + v.b + ' is removed', v.r + ' remains'],
      steps: [S('The fraction that remains', '1 − ' + v.a + '/' + v.b, left, nn(v.b - v.a) + '/' + nn(v.b) + '.', 4), S('The original quantity', v.r + ' ÷ ' + nn(v.b - v.a) + '/' + nn(v.b), o, nn(v.r) + ' ÷ ' + nn(v.b - v.a) + ' × ' + nn(v.b) + '.', 3)],
      final: nn(o) + '.', work: W(nn(v.b - v.a) + '/' + nn(v.b) + ' of the original = ' + nn(v.r) + '.', 'Original = ' + nn(v.r) + ' × ' + nn(v.b) + '/' + nn(v.b - v.a) + ' = <b>' + nn(o) + '</b>.'), ans: o }; } });
  reg({ id: 'sq-tickets', tool: 'tiles', name: 'Equations: adult and child tickets (given total)',
    re: /^A group buys (\d+) tickets\. Adult tickets cost \$(\d+) and child tickets cost \$(\d+)\. The total is \$(\d+)\. How many adult tickets were bought\?$/i,
    get: function (m) { var n = N(m[1]), a = N(m[2]), c = N(m[3]), T = N(m[4]), A = (T - c * n) / (a - c); return a !== c && A >= 0 && A <= n && Math.abs(A - Math.round(A)) < 1e-9 ? { n: n, a: a, c: c, T: T } : null; },
    gen: function () { var c = ri(1, 5), a = c + ri(1, 5), n = ri(3, 10), A = ri(1, n - 1); return { n: n, a: a, c: c, T: a * A + c * (n - A) }; },
    text: function (v) { return 'A group buys ' + v.n + ' tickets. Adult tickets cost $' + v.a + ' and child tickets cost $' + v.c + '. The total is $' + v.T + '. How many adult tickets were bought?'; },
    ask: 'How many adult tickets?', facts: '<b>Let adults = x</b>, so children = n − x. The cost equation is a·x + c(n − x) = total.',
    solve: function (v) { var all = v.c * v.n, miss = v.T - all, d = v.a - v.c, A = miss / d; return { given: [v.n + ' tickets cost $' + v.T, 'adult $' + v.a + ', child $' + v.c],
      steps: [S('Cost if every ticket were a child ticket ($)', v.n + ' × ' + v.c, all, nn(v.n) + ' × ' + nn(v.c) + '.'), S('The extra money to explain ($)', v.T + ' − ' + all, miss, nn(v.T) + ' − ' + nn(all) + '.'), S('Each adult ticket costs this much more ($)', v.a + ' − ' + v.c, d, nn(v.a) + ' − ' + nn(v.c) + '.'), S('The number of adult tickets', miss + ' ÷ ' + d, A, nn(miss) + ' ÷ ' + nn(d) + '.')],
      final: nn(A) + ' adult tickets.', work: W('x adults: ' + nn(v.a) + 'x + ' + nn(v.c) + '(' + nn(v.n) + ' − x) = ' + nn(v.T) + '.', 'x = <b>' + nn(A) + '</b>.'), ans: A }; } });
  reg({ id: 'sq-ages', tool: 'tiles', name: 'Equations: ages in a few years',
    re: /^(\w+) is (\d+) years old and her brother is younger\. In (\d+) years, \1 will be twice her brother.s age\. How old is her brother now\?$/i,
    get: function (m) { var b = (N(m[2]) + N(m[3])) / 2 - N(m[3]); return b > 0 && b < N(m[2]) ? { n: m[1], a: N(m[2]), t: N(m[3]) } : null; },
    gen: function () { var t = ri(2, 6), b = ri(3, 15); return { n: pick(['Mina', 'Dina', 'Lena']), a: 2 * (b + t) - t, t: t }; },
    text: function (v) { return v.n + ' is ' + v.a + ' years old and her brother is younger. In ' + v.t + ' years, ' + v.n + ' will be twice her brother’s age. How old is her brother now?'; },
    ask: 'How old is her brother now?', facts: '<b>Same number of years pass for both.</b> Work out their ages then, use "twice", and subtract the years to go back to now.',
    solve: function (v) { var then = v.a + v.t, bt = then / 2, b = bt - v.t; return { given: [v.n + ' is ' + v.a, 'in ' + v.t + ' years she is twice her brother’s age', 'the brother’s age now'],
      steps: [S(v.n + '’s age in ' + v.t + ' years', v.a + ' + ' + v.t, then, nn(v.a) + ' + ' + nn(v.t) + '.'), S('Her brother’s age then', then + ' ÷ 2', bt, 'She is twice his age: ' + nn(then) + ' ÷ 2.'), S('Her brother’s age now', bt + ' − ' + v.t, b, nn(bt) + ' − ' + nn(v.t) + '.')],
      final: nn(b) + ' years old.', work: W('Then: ' + nn(then) + ' and ' + nn(bt) + '.', 'Now: ' + nn(bt) + ' − ' + nn(v.t) + ' = <b>' + nn(b) + '</b>.'), ans: b }; } });
  reg({ id: 'sq-brackets', tool: 'tiles', name: 'Equations: two brackets',
    re: /^Solve (\d+)\(x \+ (\d+)\) - (\d+)\(x - (\d+)\) = (\d+)\.$/i,
    get: function (m) { return N(m[1]) !== N(m[3]) ? { p: N(m[1]), a: N(m[2]), q: N(m[3]), b: N(m[4]), r: N(m[5]) } : null; },
    gen: function () { var p = ri(2, 5), q = ri(1, p - 1), a = ri(1, 7), b = ri(1, 5), x = ri(1, 12); return { p: p, a: a, q: q, b: b, r: (p - q) * x + p * a + q * b }; },
    text: function (v) { return 'Solve ' + v.p + '(x + ' + v.a + ') − ' + v.q + '(x − ' + v.b + ') = ' + v.r + '.'; },
    ask: 'Find x.', facts: '<b>Expand each bracket</b> (the minus in front of the second flips BOTH signs inside), collect like terms, then solve.',
    solve: function (v) { var cx = v.p - v.q, cn = v.p * v.a + v.q * v.b, x = (v.r - cn) / cx; return { given: [v.p + '(x + ' + v.a + ') − ' + v.q + '(x − ' + v.b + ') = ' + v.r],
      steps: [S('The number of x’s', v.p + ' − ' + v.q, cx, nn(v.p) + 'x − ' + nn(v.q) + 'x.'), S('The numbers: ' + v.p + '×' + v.a + ' + ' + v.q + '×' + v.b, 'the minus flips −(−' + v.b + ')', cn, nn(v.p * v.a) + ' + ' + nn(v.q * v.b) + '.'), S('x', '(' + v.r + ' − ' + cn + ') ÷ ' + cx, x, nn(v.r - cn) + ' ÷ ' + nn(cx) + '.', 3)],
      final: 'x = ' + nn(x) + '.', work: W(nn(cx) + 'x + ' + nn(cn) + ' = ' + nn(v.r) + '.', 'x = <b>' + nn(x) + '</b>.'), ans: x }; } });
  reg({ id: 'sq-both', tool: 'tiles', name: 'Equations: x on both sides',
    re: /^Solve (\d+)x - (\d+) = (\d+)?x \+ (\d+)\.$/i,
    get: function (m) { var c = m[3] ? N(m[3]) : 1; return N(m[1]) !== c ? { a: N(m[1]), b: N(m[2]), c: c, d: N(m[4]) } : null; },
    gen: function () { var c = ri(1, 4), a = c + ri(1, 8); return { a: a, b: ri(1, 30), c: c, d: ri(1, 30) }; },
    text: function (v) { return 'Solve ' + v.a + 'x − ' + v.b + ' = ' + (v.c === 1 ? '' : v.c) + 'x + ' + v.d + '.'; },
    ask: 'Find x.', facts: '<b>Collect the x terms on one side and the numbers on the other</b> (do the same to both sides).',
    solve: function (v) { var cx = v.a - v.c, cn = v.d + v.b, x = cn / cx; return { given: [v.a + 'x − ' + v.b + ' = ' + v.c + 'x + ' + v.d],
      steps: [S('The number of x’s left after taking ' + v.c + 'x from both sides', v.a + ' − ' + v.c, cx, nn(v.a) + 'x − ' + nn(v.c) + 'x.'), S('The number on the right after adding ' + v.b + ' to both sides', v.d + ' + ' + v.b, cn, nn(v.d) + ' + ' + nn(v.b) + '.'), S('x', cn + ' ÷ ' + cx, x, nn(cn) + ' ÷ ' + nn(cx) + '.', 3)],
      final: 'x = ' + nn(x) + '.', work: W(nn(cx) + 'x = ' + nn(cn) + '.', 'x = <b>' + nn(x) + '</b>.'), ans: x }; } });

  /* ================= Linear functions and graphs (s1-linear-functions-graphs) ================= */
  var NUM = '(-?\\d+)';
  function sg(n) { return (n < 0 ? '−' : '') + Math.abs(n); }
  reg({ id: 'lf-move', tool: 'graph', name: 'Graphs: move a point then reflect it',
    re: new RegExp('^Point P is \\(' + NUM + ', ' + NUM + '\\)\\. Move it (\\d+) units right and (\\d+) units down, then reflect the result in the y-axis\\. Find the final x-coordinate\\.$', 'i'),
    get: function (m) { return { x: N(m[1]), y: N(m[2]), r: N(m[3]), d: N(m[4]) }; },
    gen: function () { return { x: ri(-6, 6), y: ri(-6, 6), r: ri(1, 7), d: ri(1, 7) }; },
    text: function (v) { return 'Point P is (' + sg(v.x) + ', ' + sg(v.y) + '). Move it ' + v.r + ' units right and ' + v.d + ' units down, then reflect the result in the y-axis. Find the final x-coordinate.'; },
    ask: 'Find the final x-coordinate.', facts: '<b>Order matters.</b> Moving right adds to x; moving down changes y only. Reflecting in the y-axis changes the sign of x and leaves y alone.',
    solve: function (v) { var x1 = v.x + v.r, y1 = v.y - v.d, x2 = -x1; return { given: ['P = (' + v.x + ', ' + v.y + ')', 'move ' + v.r + ' right and ' + v.d + ' down', 'then reflect in the y-axis'],
      steps: [S('x after moving right', v.x + ' + ' + v.r, x1, nn(v.x) + ' + ' + nn(v.r) + '.'), S('y after moving down', v.y + ' − ' + v.d, y1, nn(v.y) + ' − ' + nn(v.d) + '. (The y-value does not affect the answer.)'), S('x after reflecting in the y-axis', 'change the sign', x2, 'The y-axis is the mirror: x becomes −(' + nn(x1) + ').')],
      final: 'The final x-coordinate is ' + nn(x2) + '.', work: W('After the move: (' + nn(x1) + ', ' + nn(y1) + ').', 'Reflected: (' + nn(x2) + ', ' + nn(y1) + '), so x = <b>' + nn(x2) + '</b>.'), ans: x2 }; },
    draw: function (svg, G, sa, v) { var x1 = v.x + v.r, y1 = v.y - v.d, f = function () { return 0; }; CH.plot(svg, function (t) { return NaN; }, Math.min(v.x, -x1, x1) - 2, Math.max(v.x, -x1, x1) + 2, { ymin: Math.min(v.y, y1) - 1, marks: [{ x: v.x, y: v.y, t: 'P', c: '#d6336c' }, { x: x1, y: y1, t: 'moved', c: '#1c6fb8' }].concat(sa ? [{ x: -x1, y: y1, t: 'reflected', c: '#2f9e55' }] : []), hy: [{ y: Math.max(v.y, y1) + 1, c: 'transparent' }] }); } });
  reg({ id: 'lf-rect', tool: 'graph', name: 'Graphs: area of an axis-parallel rectangle',
    re: new RegExp('^An axis-parallel rectangle has consecutive vertices A\\(' + NUM + ', ' + NUM + '\\), B\\(' + NUM + ', ' + NUM + '\\), C\\(' + NUM + ', ' + NUM + '\\)\\. Find its area in square units\\.$', 'i'),
    get: function (m) { return N(m[2]) === N(m[4]) && N(m[3]) === N(m[5]) ? { ax: N(m[1]), ay: N(m[2]), bx: N(m[3]), cy: N(m[6]) } : null; },
    gen: function () { var ax = ri(-6, 0), bx = ax + ri(2, 9), ay = ri(1, 6); return { ax: ax, ay: ay, bx: bx, cy: ay - ri(2, 8) }; },
    text: function (v) { return 'An axis-parallel rectangle has consecutive vertices A(' + sg(v.ax) + ', ' + v.ay + '), B(' + sg(v.bx) + ', ' + v.ay + '), C(' + sg(v.bx) + ', ' + sg(v.cy) + '). Find its area in square units.'; },
    ask: 'Find the area.', facts: '<b>Axis-parallel</b> means the sides are horizontal and vertical. AB shares a y-value, so its length is the difference of the x-values; BC shares an x-value, so its length is the difference of the y-values.',
    solve: function (v) { var w = Math.abs(v.bx - v.ax), h = Math.abs(v.ay - v.cy); return { given: ['A(' + v.ax + ', ' + v.ay + '), B(' + v.bx + ', ' + v.ay + '), C(' + v.bx + ', ' + v.cy + ')', 'the area'],
      steps: [S('The length AB', '|' + v.bx + ' − (' + v.ax + ')|', w, 'Same y, so subtract the x-values: ' + nn(v.bx) + ' − (' + nn(v.ax) + ').'), S('The length BC', '|' + v.ay + ' − (' + v.cy + ')|', h, 'Same x, so subtract the y-values: ' + nn(v.ay) + ' − (' + nn(v.cy) + ').'), S('The area', 'AB × BC', w * h, nn(w) + ' × ' + nn(h) + '.')],
      final: 'The area is ' + nn(w * h) + ' square units.', work: W('AB = ' + nn(w) + ', BC = ' + nn(h) + '.', 'Area = <b>' + nn(w * h) + '</b>.'), ans: w * h }; },
    draw: function (svg, G, sa, v) { var P = [[v.ax, v.ay], [v.bx, v.ay], [v.bx, v.cy], [v.ax, v.cy]]; CH.plot(svg, function () { return NaN; }, Math.min(v.ax, 0) - 1, Math.max(v.bx, 0) + 1, { ymin: Math.min(v.cy, 0) - 1, marks: P.slice(0, 3).map(function (p, i) { return { x: p[0], y: p[1], t: 'ABC'[i] + '(' + p[0] + ', ' + p[1] + ')', c: '#d6336c' }; }).concat(sa ? [{ x: v.ax, y: v.cy, t: 'D', c: '#2f9e55' }] : []), hy: [{ y: Math.max(v.ay, 0) + 1, c: 'transparent' }] }); } });
  reg({ id: 'lf-twomach', tool: 'graph', name: 'Functions: two machines in a row',
    re: /^A machine multiplies its input by (\d+), then adds (\d+)\. A second identical machine takes that output as its input\. The final output is (\d+)\. Find the original input\.$/i,
    get: function (m) { return { m: N(m[1]), a: N(m[2]), F: N(m[3]) }; },
    gen: function () { var m = ri(2, 5), a = ri(1, 6), x = ri(1, 8); return { m: m, a: a, F: m * (m * x + a) + a }; },
    text: function (v) { return 'A machine multiplies its input by ' + v.m + ', then adds ' + v.a + '. A second identical machine takes that output as its input. The final output is ' + v.F + '. Find the original input.'; },
    ask: 'Find the original input.', facts: '<b>Work backwards through a function machine:</b> undo the last operation first (subtract, then divide), and repeat for the first machine.',
    solve: function (v) { var s1 = v.F - v.a, mid = s1 / v.m, s2 = mid - v.a, x = s2 / v.m; return { given: ['×' + v.m + ' then +' + v.a + ', twice', 'the final output is ' + v.F],
      steps: [S('Undo "+' + v.a + '" in the second machine', v.F + ' − ' + v.a, s1, nn(v.F) + ' − ' + nn(v.a) + '.'), S('Undo "×' + v.m + '": the output of machine 1', s1 + ' ÷ ' + v.m, mid, nn(s1) + ' ÷ ' + nn(v.m) + '.', 3), S('Undo "+' + v.a + '" in the first machine', mid + ' − ' + v.a, s2, nn(mid) + ' − ' + nn(v.a) + '.', 3), S('Undo "×' + v.m + '": the original input', s2 + ' ÷ ' + v.m, x, nn(s2) + ' ÷ ' + nn(v.m) + '.', 3)],
      final: 'The input was ' + nn(x) + '.', work: W(nn(v.F) + ' → ' + nn(s1) + ' → ' + nn(mid) + ' → ' + nn(s2) + ' → ' + nn(x) + '.', 'Original input = <b>' + nn(x) + '</b>.'), ans: x }; } });
  reg({ id: 'lf-fdiff', tool: 'graph', name: 'Functions: a difference of outputs',
    re: /^f\(x\) = (\d+)x ([+-]) (\d+)\. If f\(u\) - f\(v\) = (-?\d+), find u - v\.$/i,
    get: function (m) { return { m: N(m[1]), d: N(m[4]) }; },
    gen: function () { var m = ri(2, 5); return { m: m, d: m * ri(1, 9) }; },
    text: function (v) { return 'f(x) = ' + v.m + 'x − 3. If f(u) − f(v) = ' + v.d + ', find u − v.'; },
    ask: 'Find u − v.', facts: '<b>The constant cancels:</b> f(u) − f(v) = m·u + c − (m·v + c) = m(u − v).',
    solve: function (v) { var r = v.d / v.m; return { given: ['f(x) = ' + v.m + 'x + a number', 'f(u) − f(v) = ' + v.d, 'find u − v'],
      steps: [S('f(u) − f(v) in terms of u − v: the multiplier', 'the numbers cancel, leaving m(u − v)', v.m, nn(v.m) + 'u + c − (' + nn(v.m) + 'v + c) = ' + nn(v.m) + '(u − v).'), S('u − v', v.d + ' ÷ ' + v.m, r, nn(v.d) + ' ÷ ' + nn(v.m) + '.', 3)],
      final: 'u − v = ' + nn(r) + '.', work: W(nn(v.m) + '(u − v) = ' + nn(v.d) + '.', 'u − v = <b>' + nn(r) + '</b>.'), ans: r }; } });
  reg({ id: 'lf-c', tool: 'graph', name: 'Lines: find c, then y at a new x',
    re: new RegExp('^The line y = (\\d+)x \\+ c passes through \\(' + NUM + ', ' + NUM + '\\)\\. Find its y-value when x = ' + NUM + '\\.$', 'i'),
    get: function (m) { return { m: N(m[1]), px: N(m[2]), py: N(m[3]), x: N(m[4]) }; },
    gen: function () { return { m: ri(2, 5), px: ri(1, 8), py: ri(-3, 15), x: ri(-6, 6) }; },
    text: function (v) { return 'The line y = ' + v.m + 'x + c passes through (' + sg(v.px) + ', ' + sg(v.py) + '). Find its y-value when x = ' + sg(v.x) + '.'; },
    ask: 'Find y.', facts: '<b>A point on the line fits its equation:</b> substitute it to find c, then substitute the new x.',
    solve: function (v) { var c = v.py - v.m * v.px, y = v.m * v.x + c; return { given: ['y = ' + v.m + 'x + c', 'passes through (' + v.px + ', ' + v.py + ')', 'y when x = ' + v.x],
      steps: [S('m × x at the given point', v.m + ' × ' + v.px, v.m * v.px, nn(v.m) + ' × ' + nn(v.px) + '.'), S('c', v.py + ' − ' + v.m * v.px, c, nn(v.py) + ' = ' + nn(v.m * v.px) + ' + c.'), S('y when x = ' + v.x, v.m + '(' + v.x + ') + c', y, nn(v.m) + ' × (' + nn(v.x) + ') + (' + nn(c) + ').')],
      final: 'y = ' + nn(y) + '.', work: W('c = ' + nn(v.py) + ' − ' + nn(v.m * v.px) + ' = ' + nn(c) + '.', 'y = ' + nn(v.m) + '(' + nn(v.x) + ') + ' + nn(c) + ' = <b>' + nn(y) + '</b>.'), ans: y }; },
    draw: function (svg, G, sa, v) { var c = v.py - v.m * v.px, f = function (t) { return v.m * t + c; }; CH.plot(svg, f, Math.min(v.px, v.x, 0) - 1, Math.max(v.px, v.x, 0) + 1, { marks: [{ x: v.px, y: v.py, t: '(' + v.px + ', ' + v.py + ')', c: '#d6336c' }].concat(sa ? [{ x: v.x, y: f(v.x), t: 'y = ' + nn(f(v.x)), c: '#2f9e55' }] : []) }); } });
  reg({ id: 'lf-meet', tool: 'graph', name: 'Lines: where a line meets y = k',
    re: /^Find the x-coordinate where y = (\d+)x ([+-]) (\d+) meets the horizontal line y = (-?\d+)\.$/i,
    get: function (m) { return { m: N(m[1]), c: (m[2] === '-' ? -1 : 1) * N(m[3]), k: N(m[4]) }; },
    gen: function () { var m = ri(2, 5); return { m: m, c: pick([-1, 1]) * ri(1, 8), k: ri(-5, 20) }; },
    text: function (v) { return 'Find the x-coordinate where y = ' + v.m + 'x ' + (v.c < 0 ? '−' : '+') + ' ' + Math.abs(v.c) + ' meets the horizontal line y = ' + sg(v.k) + '.'; },
    ask: 'Find x.', facts: '<b>Where two graphs meet</b> they share the same y. Put y = k into the line’s equation and solve for x.',
    solve: function (v) { var d = v.k - v.c, x = d / v.m; return { given: ['y = ' + v.m + 'x ' + (v.c < 0 ? '− ' : '+ ') + Math.abs(v.c), 'meets y = ' + v.k],
      steps: [S('The equation ' + v.m + 'x ' + (v.c < 0 ? '− ' : '+ ') + Math.abs(v.c) + ' = ' + v.k + ': ' + v.m + 'x =', v.k + ' − (' + v.c + ')', d, nn(v.k) + ' − (' + nn(v.c) + ').'), S('x', d + ' ÷ ' + v.m, x, nn(d) + ' ÷ ' + nn(v.m) + '.', 3)],
      final: 'x = ' + nn(x) + '.', work: W(nn(v.m) + 'x = ' + nn(d) + '.', 'x = <b>' + nn(x) + '</b>.'), ans: x }; },
    draw: function (svg, G, sa, v) { var f = function (t) { return v.m * t + v.c; }, x = (v.k - v.c) / v.m; CH.plot(svg, f, Math.min(x, 0) - 2, Math.max(x, 0) + 2, { hy: [{ y: v.k, t: 'y = ' + v.k, c: '#d6336c' }], marks: [{ x: x, y: v.k, t: sa ? 'x = ' + nn(x) : 'x = ?', c: sa ? '#2f9e55' : '#d6336c' }] }); } });
  reg({ id: 'lf-grad', tool: 'graph', name: 'Lines: a missing y from the gradient',
    re: new RegExp('^The gradient between points \\(' + NUM + ', ' + NUM + '\\) and \\(' + NUM + ', k\\) is ' + NUM + '\\. Find k\\.$', 'i'),
    get: function (m) { return N(m[3]) !== N(m[1]) ? { x1: N(m[1]), y1: N(m[2]), x2: N(m[3]), g: N(m[4]) } : null; },
    gen: function () { var x1 = ri(1, 6); return { x1: x1, y1: ri(-3, 8), x2: x1 + ri(1, 5), g: ri(-4, 7) }; },
    text: function (v) { return 'The gradient between points (' + v.x1 + ', ' + sg(v.y1) + ') and (' + v.x2 + ', k) is ' + sg(v.g) + '. Find k.'; },
    ask: 'Find k.', facts: '<b>Gradient</b> = rise ÷ run = (y₂ − y₁) ÷ (x₂ − x₁). Rearrange: y₂ = y₁ + gradient × run.',
    solve: function (v) { var run = v.x2 - v.x1, rise = v.g * run, k = v.y1 + rise; return { given: ['points (' + v.x1 + ', ' + v.y1 + ') and (' + v.x2 + ', k)', 'gradient ' + v.g],
      steps: [S('The run (change in x)', v.x2 + ' − ' + v.x1, run, nn(v.x2) + ' − ' + nn(v.x1) + '.'), S('The rise (change in y)', v.g + ' × ' + run, rise, 'rise = gradient × run = ' + nn(v.g) + ' × ' + nn(run) + '.'), S('k', v.y1 + ' + ' + rise, k, nn(v.y1) + ' + (' + nn(rise) + ').')],
      final: 'k = ' + nn(k) + '.', work: W('Run = ' + nn(run) + ', rise = ' + nn(rise) + '.', 'k = ' + nn(v.y1) + ' + ' + nn(rise) + ' = <b>' + nn(k) + '</b>.'), ans: k }; } });
  reg({ id: 'lf-int', tool: 'graph', name: 'Lines: the y-intercept from a point and gradient',
    re: new RegExp('^A line has gradient ' + NUM + ' and passes through \\(' + NUM + ', ' + NUM + '\\)\\. In y = mx \\+ c, find its y-intercept c\\.$', 'i'),
    get: function (m) { return { m: N(m[1]), x: N(m[2]), y: N(m[3]) }; },
    gen: function () { return { m: ri(-4, 6) || 2, x: ri(-6, 6), y: ri(-6, 6) }; },
    text: function (v) { return 'A line has gradient ' + sg(v.m) + ' and passes through (' + sg(v.x) + ', ' + sg(v.y) + '). In y = mx + c, find its y-intercept c.'; },
    ask: 'Find c.', facts: '<b>Substitute the point</b> and the gradient into y = mx + c and solve for c.',
    solve: function (v) { var mx = v.m * v.x, c = v.y - mx; return { given: ['gradient ' + v.m, 'through (' + v.x + ', ' + v.y + ')', 'y = mx + c: find c'],
      steps: [S('m × x at the point', '(' + v.m + ') × (' + v.x + ')', mx, '(' + nn(v.m) + ') × (' + nn(v.x) + ').'), S('c', v.y + ' − (' + mx + ')', c, nn(v.y) + ' = ' + nn(mx) + ' + c.')],
      final: 'c = ' + nn(c) + '.', work: W(nn(v.y) + ' = (' + nn(v.m) + ')(' + nn(v.x) + ') + c = ' + nn(mx) + ' + c.', 'c = <b>' + nn(c) + '</b>.'), ans: c }; },
    draw: function (svg, G, sa, v) { var c = v.y - v.m * v.x, f = function (t) { return v.m * t + c; }; CH.plot(svg, f, Math.min(v.x, 0) - 2, Math.max(v.x, 0) + 2, { marks: [{ x: v.x, y: v.y, t: '(' + v.x + ', ' + v.y + ')', c: '#d6336c' }, { x: 0, y: c, t: sa ? 'c = ' + nn(c) : 'c = ?', c: sa ? '#2f9e55' : '#d6336c' }] }); } });
  reg({ id: 'lf-par', tool: 'graph', name: 'Lines: a parallel line’s y-intercept',
    re: new RegExp('^A line parallel to y = (\\d+)x ([+-]) (\\d+) passes through \\(' + NUM + ', ' + NUM + '\\)\\. Find its y-intercept\\.$', 'i'),
    get: function (m) { return { m: N(m[1]), x: N(m[4]), y: N(m[5]), c0: (m[2] === '-' ? -1 : 1) * N(m[3]) }; },
    gen: function () { return { m: ri(2, 5), x: ri(1, 8), y: ri(-3, 20), c0: pick([-1, 1]) * ri(1, 8) }; },
    text: function (v) { return 'A line parallel to y = ' + v.m + 'x ' + (v.c0 < 0 ? '−' : '+') + ' ' + Math.abs(v.c0) + ' passes through (' + v.x + ', ' + sg(v.y) + '). Find its y-intercept.'; },
    ask: 'Find the y-intercept.', facts: '<b>Parallel lines have the same gradient.</b> Keep m, then use the new point to find the new c.',
    solve: function (v) { var mx = v.m * v.x, c = v.y - mx; return { given: ['parallel to y = ' + v.m + 'x ' + (v.c0 < 0 ? '− ' : '+ ') + Math.abs(v.c0), 'through (' + v.x + ', ' + v.y + ')'],
      steps: [S('The gradient of the new line', 'parallel means the same gradient', v.m, 'It is the coefficient of x: ' + nn(v.m) + '.'), S('m × x at the point', v.m + ' × ' + v.x, mx, nn(v.m) + ' × ' + nn(v.x) + '.'), S('The y-intercept c', v.y + ' − ' + mx, c, nn(v.y) + ' − ' + nn(mx) + '.')],
      final: 'The y-intercept is ' + nn(c) + '.', work: W('Same gradient ' + nn(v.m) + ': ' + nn(v.y) + ' = ' + nn(mx) + ' + c.', 'c = <b>' + nn(c) + '</b>.'), ans: c }; } });

  /* ================= Solids: pyramids, spheres, prisms, cylinders ================= */
  var PI = Math.PI;
  reg({ id: 'so-pyrh', tool: 'solid', name: 'Pyramid: the height from the volume',
    re: new RegExp('^A pyramid has rectangular base ' + AN + ' cm by ' + AN + ' cm and volume ' + AN + ' cm³\\. Find its vertical height\\.' + TAIL + '$', 'i'),
    get: function (m) { return { a: N(m[1]), b: N(m[2]), V: N(m[3]), dp: m[4] ? N(m[4]) : 0 }; },
    gen: function () { var a = ri(2, 6), b = ri(2, 6), h = ri(2, 12); return { a: a, b: b, V: a * b * h / 3, dp: 3 }; },
    text: function (v) { return 'A pyramid has rectangular base ' + v.a + ' cm by ' + v.b + ' cm and volume ' + nn(v.V) + ' cm³. Find its vertical height.' + dpt(v); },
    ask: 'Find the height (cm).', facts: '<b>Pyramid volume</b> = ⅓ × base area × height, so height = 3 × volume ÷ base area.',
    solve: function (v) { var B = v.a * v.b, h = 3 * v.V / B; return { given: ['rectangular base ' + v.a + ' by ' + v.b + ' cm', 'volume ' + v.V + ' cm³', 'the vertical height'],
      steps: [S('The base area (cm²)', v.a + ' × ' + v.b, B, nn(v.a) + ' × ' + nn(v.b) + '.'), S('3 × volume (cm³)', '3 × ' + nn(v.V), 3 * v.V, 'V = ⅓ × base × h, so base × h = 3V.'), S('The height (cm)', '3V ÷ base area', h, nn(3 * v.V) + ' ÷ ' + nn(B) + '.', 3)],
      final: 'The height is ' + fin(h, v.dp) + ' cm.', work: W('Base = ' + nn(B) + '. 3V = ' + nn(3 * v.V) + '.', 'h = ' + nn(3 * v.V) + ' ÷ ' + nn(B) + ' = <b>' + fin(h, v.dp) + ' cm</b>.'), ans: h }; } });
  reg({ id: 'so-roof', tool: 'solid', name: 'Pyramid: a cuboid with a pyramid roof',
    re: new RegExp('^A solid has a cuboid base ' + AN + ' cm by ' + AN + ' cm by ' + AN + ' cm and a pyramid roof with the same rectangular base and height ' + AN + ' cm\\. Find its total volume\\.' + TAIL + '$', 'i'),
    get: function (m) { return { a: N(m[1]), b: N(m[2]), c: N(m[3]), h: N(m[4]), dp: m[5] ? N(m[5]) : 0 }; },
    gen: function () { return { a: ri(2, 6), b: ri(2, 6), c: ri(2, 8), h: ri(2, 12), dp: 3 }; },
    text: function (v) { return 'A solid has a cuboid base ' + v.a + ' cm by ' + v.b + ' cm by ' + v.c + ' cm and a pyramid roof with the same rectangular base and height ' + v.h + ' cm. Find its total volume.' + dpt(v); },
    ask: 'Find the total volume (cm³).', facts: '<b>Add the two parts:</b> cuboid = length × width × height; pyramid = ⅓ × base area × height.',
    solve: function (v) { var B = v.a * v.b, cub = B * v.c, pyr = B * v.h / 3; return { given: ['cuboid ' + v.a + ' × ' + v.b + ' × ' + v.c + ' cm', 'pyramid roof on the same base, height ' + v.h + ' cm', 'total volume'],
      steps: [S('The base area (cm²)', v.a + ' × ' + v.b, B, nn(v.a) + ' × ' + nn(v.b) + '.'), S('The cuboid’s volume', B + ' × ' + v.c, cub, nn(B) + ' × ' + nn(v.c) + '.'), S('The pyramid’s volume', '⅓ × ' + B + ' × ' + v.h, pyr, nn(B) + ' × ' + nn(v.h) + ' ÷ 3.', 3), S('The total volume', 'add', cub + pyr, nn(cub) + ' + ' + nn(Math.round(pyr * 1000) / 1000) + '.', 3)],
      final: 'The volume is ' + fin(cub + pyr, v.dp) + ' cm³.', work: W('Cuboid ' + nn(cub) + ', pyramid ' + nn(pyr) + '.', 'Total = <b>' + fin(cub + pyr, v.dp) + ' cm³</b>.'), ans: cub + pyr }; } });
  reg({ id: 'so-cutpyr', tool: 'solid', name: 'Pyramid: a pyramid cut out of a cuboid',
    re: new RegExp('^A right square pyramid of height ' + AN + ' cm is cut out of a cuboid ' + AN + ' cm by ' + AN + ' cm by ' + AN + ' cm\\. The pyramid uses one square face of the cuboid as its base\\. Find the remaining volume\\.' + TAIL + '$', 'i'),
    get: function (m) { return N(m[2]) === N(m[3]) ? { h: N(m[1]), a: N(m[2]), L: N(m[4]), dp: m[5] ? N(m[5]) : 0 } : null; },
    gen: function () { var a = ri(2, 8); return { h: ri(2, 9), a: a, L: ri(5, 24), dp: 3 }; },
    text: function (v) { return 'A right square pyramid of height ' + v.h + ' cm is cut out of a cuboid ' + v.a + ' cm by ' + v.a + ' cm by ' + v.L + ' cm. The pyramid uses one square face of the cuboid as its base. Find the remaining volume.' + dpt(v); },
    ask: 'Find the remaining volume (cm³).', facts: '<b>Remaining = cuboid − pyramid.</b> The pyramid’s base is the square face, so base area = a².',
    solve: function (v) { var B = v.a * v.a, cub = B * v.L, pyr = B * v.h / 3; return { given: ['cuboid ' + v.a + ' × ' + v.a + ' × ' + v.L + ' cm', 'a pyramid of height ' + v.h + ' cm on a square face', 'the remaining volume'],
      steps: [S('The cuboid’s volume', v.a + ' × ' + v.a + ' × ' + v.L, cub, nn(B) + ' × ' + nn(v.L) + '.'), S('The pyramid’s volume', '⅓ × ' + B + ' × ' + v.h, pyr, nn(B) + ' × ' + nn(v.h) + ' ÷ 3.', 3), S('The remaining volume', 'cuboid − pyramid', cub - pyr, nn(cub) + ' − ' + nn(Math.round(pyr * 1000) / 1000) + '.', 3)],
      final: 'The remaining volume is ' + fin(cub - pyr, v.dp) + ' cm³.', work: W('Cuboid ' + nn(cub) + ', pyramid ' + nn(pyr) + '.', 'Remaining = <b>' + fin(cub - pyr, v.dp) + ' cm³</b>.'), ans: cub - pyr }; } });
  reg({ id: 'so-bipv', tool: 'solid', name: 'Bipyramid: vertices of one pyramid',
    re: /^A bipyramid is made by joining the bases of two identical pyramids and has (\d+) triangular faces\. One pyramid is removed, exposing the other.s polygonal base\. How many vertices does the remaining pyramid have\?$/i,
    get: function (m) { return N(m[1]) % 2 === 0 ? { f: N(m[1]) } : null; },
    gen: function () { return { f: 2 * ri(3, 9) }; },
    text: function (v) { return 'A bipyramid is made by joining the bases of two identical pyramids and has ' + v.f + ' triangular faces. One pyramid is removed, exposing the other’s polygonal base. How many vertices does the remaining pyramid have?'; },
    ask: 'How many vertices?', facts: '<b>A pyramid on an n-sided base</b> has n triangular faces, n + 1 vertices (n on the base, 1 apex).',
    solve: function (v) { var n = v.f / 2; return { given: ['a bipyramid with ' + v.f + ' triangular faces', 'one pyramid is removed', 'vertices of the remaining pyramid'],
      steps: [S('Triangular faces in one pyramid', v.f + ' ÷ 2', n, 'The two pyramids share the base and each has the same number of triangular faces.'), S('The number of sides of the base', 'equal to the triangular faces', n, 'One triangle on each side of the base.'), S('The vertices of the pyramid', 'base corners + the apex', n + 1, nn(n) + ' + 1.')],
      final: nn(n + 1) + ' vertices.', work: W('Each pyramid has ' + nn(n) + ' triangular faces, so the base has ' + nn(n) + ' sides.', 'Vertices = ' + nn(n) + ' + 1 = <b>' + nn(n + 1) + '</b>.'), ans: n + 1 }; } });
  reg({ id: 'so-bipe', tool: 'solid', name: 'Bipyramid: edges of the joined solid',
    re: /^Each of two identical pyramids has (\d+) faces, including its polygonal base\. Their bases are joined exactly, with the apices on opposite sides, to form a bipyramid\. Assume no adjacent triangular faces are coplanar\. How many edges does the joined solid have\?$/i,
    get: function (m) { return { f: N(m[1]) }; },
    gen: function () { return { f: ri(4, 10) }; },
    text: function (v) { return 'Each of two identical pyramids has ' + v.f + ' faces, including its polygonal base. Their bases are joined exactly, with the apices on opposite sides, to form a bipyramid. Assume no adjacent triangular faces are coplanar. How many edges does the joined solid have?'; },
    ask: 'How many edges?', facts: '<b>Bipyramid on an n-gon:</b> 2n triangular faces. Edges: n around the shared base polygon plus n from each apex, so 3n in all.',
    solve: function (v) { var n = v.f - 1; return { given: ['each pyramid has ' + v.f + ' faces including its base', 'two pyramids joined base to base'],
      steps: [S('The number of sides of the base', v.f + ' − 1 (take away the base face)', n, 'The other faces are triangles, one for each base side.'), S('Edges from the two apexes', '2 × ' + n, 2 * n, 'Each apex has an edge to every base corner.'), S('Edges around the shared polygon', 'n', n, 'The base polygon becomes a ring of edges (the base face itself disappears).'), S('The total number of edges', 'add', 3 * n, nn(2 * n) + ' + ' + nn(n) + '.')],
      final: nn(3 * n) + ' edges.', work: W('Base has ' + nn(n) + ' sides: ' + nn(2 * n) + ' apex edges + ' + nn(n) + ' base edges.', 'Edges = <b>' + nn(3 * n) + '</b>.'), ans: 3 * n }; } });
  reg({ id: 'so-sphinc', tool: 'solid', name: 'Sphere: increase in surface area',
    re: new RegExp('^A sphere.s radius increases from ' + AN + ' cm to ' + AN + ' cm\\. Find the increase in surface area, in cm²\\.' + TAIL + '$', 'i'),
    get: function (m) { return N(m[2]) > N(m[1]) ? { r: N(m[1]), R: N(m[2]), dp: m[3] ? N(m[3]) : 0 } : null; },
    gen: function () { var r = ri(1, 6); return { r: r, R: r + ri(1, 6), dp: 3 }; },
    text: function (v) { return 'A sphere’s radius increases from ' + v.r + ' cm to ' + v.R + ' cm. Find the increase in surface area, in cm².' + dpt(v); },
    ask: 'Find the increase (cm²).', facts: '<b>Sphere surface area</b> = 4πr². Work out the two areas and subtract (or 4π(R² − r²)).',
    solve: function (v) { var a1 = 4 * PI * v.r * v.r, a2 = 4 * PI * v.R * v.R; return { given: ['radius ' + v.r + ' → ' + v.R + ' cm', 'increase in 4πr²'],
      steps: [S('The first surface area (cm²)', '4π × ' + v.r + '²', a1, '4 × π × ' + nn(v.r * v.r) + '.', 3), S('The second surface area (cm²)', '4π × ' + v.R + '²', a2, '4 × π × ' + nn(v.R * v.R) + '.', 3), S('The increase (cm²)', 'second − first', a2 - a1, nn(Math.round(a2 * 1e3) / 1e3) + ' − ' + nn(Math.round(a1 * 1e3) / 1e3) + '. (Or 4π × ' + nn(v.R * v.R - v.r * v.r) + '.)', 3)],
      final: 'The area increases by ' + fin(a2 - a1, v.dp) + ' cm².', work: W('4π(' + nn(v.R * v.R) + ' − ' + nn(v.r * v.r) + ') = 4π × ' + nn(v.R * v.R - v.r * v.r) + '.', 'Increase = <b>' + fin(a2 - a1, v.dp) + ' cm²</b>.'), ans: a2 - a1 }; } });
  reg({ id: 'so-cones', tool: 'solid', name: 'Two cones joined: external surface area',
    re: new RegExp('^Two identical right cones, each radius ' + AN + ' cm and height ' + AN + ' cm, are joined base to base\\. Find their total external surface area, in cm²\\.' + TAIL + '$', 'i'),
    get: function (m) { return { r: N(m[1]), h: N(m[2]), dp: m[3] ? N(m[3]) : 0 }; },
    gen: function () { var k = ri(1, 4); return { r: 3 * k, h: 4 * k, dp: 3 }; },
    text: function (v) { return 'Two identical right cones, each radius ' + v.r + ' cm and height ' + v.h + ' cm, are joined base to base. Find their total external surface area, in cm².' + dpt(v); },
    ask: 'Find the area (cm²).', facts: '<b>Joined base to base:</b> the circular bases are hidden. Only the two curved surfaces show: each is πrl where l = √(r² + h²) is the slant height.',
    solve: function (v) { var l = Math.sqrt(v.r * v.r + v.h * v.h), cs = PI * v.r * l, T = 2 * cs; return { given: ['two cones, radius ' + v.r + ' cm, height ' + v.h + ' cm', 'joined base to base', 'total external surface area'],
      steps: [S('The slant height l (cm)', '√(' + v.r + '² + ' + v.h + '²)', l, 'l² = ' + nn(v.r * v.r) + ' + ' + nn(v.h * v.h) + ' = ' + nn(l * l) + '.', 3), S('The curved area of one cone (cm²)', 'π × ' + v.r + ' × l', cs, 'π × ' + nn(v.r) + ' × ' + nn(l) + '.', 3), S('The total external area (cm²)', '2 × the curved area (no bases)', T, '2 × ' + nn(Math.round(cs * 1e3) / 1e3) + '.', 3)],
      final: 'The area is ' + fin(T, v.dp) + ' cm².', work: W('l = ' + nn(l) + '; one curved surface = π × ' + nn(v.r) + ' × ' + nn(l) + ' = ' + nn(cs) + '.', 'Total = <b>' + fin(T, v.dp) + ' cm²</b>.'), ans: T }; } });
  reg({ id: 'so-spvol', tool: 'solid', name: 'Sphere: surface area from the volume',
    re: new RegExp('^A sphere has volume ' + AN + 'π\\/3 cm³\\. Find its surface area, in cm²\\.' + TAIL + '$', 'i'),
    get: function (m) { return { k: N(m[1]), dp: m[2] ? N(m[2]) : 0 }; },
    gen: function () { var r = ri(1, 6); return { k: 4 * r * r * r, dp: 3 }; },
    text: function (v) { return 'A sphere has volume ' + v.k + 'π/3 cm³. Find its surface area, in cm².' + dpt(v); },
    ask: 'Find the surface area (cm²).', facts: '<b>Sphere:</b> V = ⁴⁄₃πr³ and surface area = 4πr². Find r from the volume first.',
    solve: function (v) { var r3 = v.k / 4, r = Math.cbrt(r3), A = 4 * PI * r * r; return { given: ['V = ' + v.k + 'π/3', 'the surface area'],
      steps: [S('r³ (from ⁴⁄₃πr³ = ' + v.k + 'π/3)', v.k + ' ÷ 4', r3, 'Divide both sides by π/3: 4r³ = ' + nn(v.k) + '.', 3), S('r (cm)', 'the cube root', r, 'Find r with r × r × r = ' + nn(r3) + '.', 3), S('The surface area (cm²)', '4πr²', A, '4 × π × ' + nn(Math.round(r * r * 1e4) / 1e4) + '.', 3)],
      final: 'The surface area is ' + fin(A, v.dp) + ' cm².', work: W('4r³ = ' + nn(v.k) + ' gives r³ = ' + nn(r3) + ', r = ' + nn(r) + '.', 'Area = 4π × ' + nn(r * r) + ' = <b>' + fin(A, v.dp) + ' cm²</b>.'), ans: A }; } });
  reg({ id: 'so-hemi', tool: 'solid', name: 'Hemisphere: total surface area from the volume',
    re: new RegExp('^A solid hemisphere has volume ' + AN + 'π\\/3 cm³\\. Find its total surface area, including its flat circular face, in cm²\\.' + TAIL + '$', 'i'),
    get: function (m) { return { k: N(m[1]), dp: m[2] ? N(m[2]) : 0 }; },
    gen: function () { var r = ri(1, 6); return { k: 2 * r * r * r, dp: 3 }; },
    text: function (v) { return 'A solid hemisphere has volume ' + v.k + 'π/3 cm³. Find its total surface area, including its flat circular face, in cm².' + dpt(v); },
    ask: 'Find the total surface area (cm²).', facts: '<b>Hemisphere:</b> V = ²⁄₃πr³; curved surface 2πr² plus the flat face πr² gives 3πr².',
    solve: function (v) { var r3 = v.k / 2, r = Math.cbrt(r3), A = 3 * PI * r * r; return { given: ['V = ' + v.k + 'π/3 (a hemisphere)', 'the total surface area'],
      steps: [S('r³ (from ²⁄₃πr³ = ' + v.k + 'π/3)', v.k + ' ÷ 2', r3, '2r³ = ' + nn(v.k) + '.', 3), S('r (cm)', 'the cube root', r, 'r × r × r = ' + nn(r3) + '.', 3), S('The total surface area (cm²)', '3πr²', A, '3 × π × ' + nn(Math.round(r * r * 1e4) / 1e4) + '.', 3)],
      final: 'The total surface area is ' + fin(A, v.dp) + ' cm².', work: W('2r³ = ' + nn(v.k) + ' gives r = ' + nn(r) + '.', 'Area = 3π × ' + nn(r * r) + ' = <b>' + fin(A, v.dp) + ' cm²</b>.'), ans: A }; } });

  reg({ id: 'pm-cubes', tool: 'solid', name: 'Cubes: the least number from the front view',
    re: /^Unit cubes occupy every position of a 2-column by 2-row footprint\. Looking from the front, the maximum stack heights in the two columns are (\d+) and (\d+)\. Every stack contains at least one cube\. What is the least possible total number of cubes\?$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]) }; },
    gen: function () { return { a: ri(1, 7), b: ri(1, 7) }; },
    text: function (v) { return 'Unit cubes occupy every position of a 2-column by 2-row footprint. Looking from the front, the maximum stack heights in the two columns are ' + v.a + ' and ' + v.b + '. Every stack contains at least one cube. What is the least possible total number of cubes?'; },
    ask: 'Find the least total.', facts: '<b>Front view shows only the tallest stack in each column.</b> The other stack in that column can be as short as 1 (every stack has at least one cube).',
    solve: function (v) { var T = v.a + v.b + 2; return { given: ['2 columns × 2 rows', 'tallest stack in each column: ' + v.a + ' and ' + v.b, 'every stack has at least 1 cube'],
      steps: [S('Cubes in column 1 at the least (one stack ' + v.a + ' high, the other 1)', v.a + ' + 1', v.a + 1, 'One stack must reach ' + nn(v.a) + '; the stack behind it can have just 1.'), S('Cubes in column 2 at the least', v.b + ' + 1', v.b + 1, nn(v.b) + ' + 1.'), S('The least total', 'add the columns', T, nn(v.a + 1) + ' + ' + nn(v.b + 1) + '.')],
      final: nn(T) + ' cubes.', work: W('Column 1: ' + nn(v.a) + ' + 1; column 2: ' + nn(v.b) + ' + 1.', 'Total = <b>' + nn(T) + '</b>.'), ans: T }; } });
  reg({ id: 'pm-remove', tool: 'solid', name: 'Cubes: remove to leave stacks of 1',
    re: /^Four vertical stacks of unit cubes form a 2 by 2 footprint\. From front left to back right their heights are (\d+), (\d+), (\d+), (\d+)\. How many cubes must be removed to leave every stack exactly 1 cube high\?$/i,
    get: function (m) { return { h: [N(m[1]), N(m[2]), N(m[3]), N(m[4])] }; },
    gen: function () { return { h: [ri(1, 8), ri(1, 8), ri(1, 8), ri(1, 8)] }; },
    text: function (v) { return 'Four vertical stacks of unit cubes form a 2 by 2 footprint. From front left to back right their heights are ' + v.h.join(', ') + '. How many cubes must be removed to leave every stack exactly 1 cube high?'; },
    ask: 'How many cubes?', facts: '<b>Each stack keeps 1 cube</b>, so from each stack you remove (height − 1). Add those up.',
    solve: function (v) { var rm = v.h.map(function (x) { return x - 1; }), T = rm[0] + rm[1] + rm[2] + rm[3]; return { given: ['four stacks of heights ' + v.h.join(', '), 'leave each stack 1 high'],
      steps: [S('Removed from the first stack', v.h[0] + ' − 1', rm[0], nn(v.h[0]) + ' − 1.'), S('Removed from the second stack', v.h[1] + ' − 1', rm[1], nn(v.h[1]) + ' − 1.'), S('Removed from the third stack', v.h[2] + ' − 1', rm[2], nn(v.h[2]) + ' − 1.'), S('Removed from the fourth stack', v.h[3] + ' − 1', rm[3], nn(v.h[3]) + ' − 1.'), S('The total removed', 'add', T, rm.join(' + ') + '.')],
      final: nn(T) + ' cubes.', work: W('Removed: ' + rm.join(' + ') + '.', 'Total = <b>' + nn(T) + '</b>.'), ans: T }; } });
  reg({ id: 'pm-faces', tool: 'solid', name: 'Cuboid: the volume from three face areas',
    re: new RegExp('^Three mutually adjacent faces of a cuboid have areas ' + AN + ' cm², ' + AN + ' cm² and ' + AN + ' cm²\\. Find the cuboid.s volume in cm³\\.$', 'i'),
    get: function (m) { var p = N(m[1]) * N(m[2]) * N(m[3]), r = Math.sqrt(p); return Math.abs(r - Math.round(r)) < 1e-9 ? { a: N(m[1]), b: N(m[2]), c: N(m[3]) } : null; },
    gen: function () { var x = ri(1, 6), y = ri(1, 6), z = ri(1, 6); return { a: x * y, b: y * z, c: x * z }; },
    text: function (v) { return 'Three mutually adjacent faces of a cuboid have areas ' + v.a + ' cm², ' + v.b + ' cm² and ' + v.c + ' cm². Find the cuboid’s volume in cm³.'; },
    ask: 'Find the volume (cm³).', facts: '<b>Face areas are xy, yz, xz.</b> Multiply them: (xyz)². So the volume xyz is the square root of the product of the three areas.',
    solve: function (v) { var p = v.a * v.b * v.c, V = Math.sqrt(p); return { given: ['face areas ' + v.a + ', ' + v.b + ', ' + v.c + ' cm²', 'the volume'],
      steps: [S('The product of the three areas', v.a + ' × ' + v.b + ' × ' + v.c, p, 'xy × yz × xz = (xyz)² = ' + nn(p) + '.'), S('The volume xyz (cm³)', 'the square root', V, '√' + nn(p) + '.', 3)],
      final: 'The volume is ' + nn(V) + ' cm³.', work: W('(xyz)² = ' + nn(v.a) + ' × ' + nn(v.b) + ' × ' + nn(v.c) + ' = ' + nn(p) + '.', 'Volume = √' + nn(p) + ' = <b>' + nn(V) + ' cm³</b>.'), ans: V }; } });
  reg({ id: 'pm-tri', tool: 'solid', name: 'Prism: the length from the volume',
    re: new RegExp('^A prism has a right-triangular cross-section with perpendicular sides ' + AN + ' cm and ' + AN + ' cm\\. Its volume is ' + AN + ' cm³\\. Find the prism.s length\\.$', 'i'),
    get: function (m) { return { a: N(m[1]), b: N(m[2]), V: N(m[3]) }; },
    gen: function () { var a = ri(2, 9), b = ri(2, 9); return { a: a, b: b, V: a * b / 2 * ri(2, 9) }; },
    text: function (v) { return 'A prism has a right-triangular cross-section with perpendicular sides ' + v.a + ' cm and ' + v.b + ' cm. Its volume is ' + nn(v.V) + ' cm³. Find the prism’s length.'; },
    ask: 'Find the length (cm).', facts: '<b>Prism volume</b> = cross-section area × length, so length = volume ÷ cross-section area.',
    solve: function (v) { var A = v.a * v.b / 2, L = v.V / A; return { given: ['right-triangle cross-section with legs ' + v.a + ' and ' + v.b + ' cm', 'volume ' + v.V + ' cm³', 'the length'],
      steps: [S('The cross-section area (cm²)', '½ × ' + v.a + ' × ' + v.b, A, '½ × ' + nn(v.a) + ' × ' + nn(v.b) + '.'), S('The length (cm)', v.V + ' ÷ ' + A, L, nn(v.V) + ' ÷ ' + nn(A) + '.', 3)],
      final: 'The length is ' + nn(L) + ' cm.', work: W('Area = ' + nn(A) + ' cm².', 'Length = ' + nn(v.V) + ' ÷ ' + nn(A) + ' = <b>' + nn(L) + ' cm</b>.'), ans: L }; } });
  reg({ id: 'pm-hole', tool: 'solid', name: 'Prism: material round a hole',
    re: new RegExp('^A prism has length ' + AN + ' cm\\. Its constant cross-section is a ' + AN + ' cm by ' + AN + ' cm rectangle with an ' + AN + ' cm by ' + AN + ' cm rectangular hole fully inside\\. Find the volume of material\\.$', 'i'),
    get: function (m) { return { L: N(m[1]), a: N(m[2]), b: N(m[3]), c: N(m[4]), d: N(m[5]) }; },
    gen: function () { return { L: ri(3, 9), a: ri(5, 9), b: ri(5, 9), c: ri(1, 4), d: ri(1, 4) }; },
    text: function (v) { return 'A prism has length ' + v.L + ' cm. Its constant cross-section is a ' + v.a + ' cm by ' + v.b + ' cm rectangle with an ' + v.c + ' cm by ' + v.d + ' cm rectangular hole fully inside. Find the volume of material.'; },
    ask: 'Find the volume (cm³).', facts: '<b>Volume = cross-section area × length.</b> The cross-section is the big rectangle MINUS the hole.',
    solve: function (v) { var big = v.a * v.b, hole = v.c * v.d, A = big - hole; return { given: ['length ' + v.L + ' cm', 'cross-section ' + v.a + ' × ' + v.b + ' with a ' + v.c + ' × ' + v.d + ' hole'],
      steps: [S('The big rectangle (cm²)', v.a + ' × ' + v.b, big, nn(v.a) + ' × ' + nn(v.b) + '.'), S('The hole (cm²)', v.c + ' × ' + v.d, hole, nn(v.c) + ' × ' + nn(v.d) + '.'), S('The cross-section of material (cm²)', 'big − hole', A, nn(big) + ' − ' + nn(hole) + '.'), S('The volume of material (cm³)', A + ' × ' + v.L, A * v.L, nn(A) + ' × ' + nn(v.L) + '.')],
      final: nn(A * v.L) + ' cm³.', work: W('Area = ' + nn(big) + ' − ' + nn(hole) + ' = ' + nn(A) + '.', 'Volume = ' + nn(A) + ' × ' + nn(v.L) + ' = <b>' + nn(A * v.L) + '</b>.'), ans: A * v.L }; } });
  reg({ id: 'pm-surf', tool: 'solid', name: 'Prism: total surface area of a triangular prism',
    re: new RegExp('^A closed triangular prism has a right-triangular end with sides ' + AN + ', ' + AN + ' and ' + AN + ' cm, and prism length ' + AN + ' cm\\. Find its total surface area\\.$', 'i'),
    get: function (m) { return Math.abs(N(m[1]) * N(m[1]) + N(m[2]) * N(m[2]) - N(m[3]) * N(m[3])) < 1e-9 ? { a: N(m[1]), b: N(m[2]), c: N(m[3]), L: N(m[4]) } : null; },
    gen: function () { var k = ri(1, 4), t = pick([[3, 4, 5], [5, 12, 13], [6, 8, 10]]); return { a: t[0] * k, b: t[1] * k, c: t[2] * k, L: ri(2, 9) }; },
    text: function (v) { return 'A closed triangular prism has a right-triangular end with sides ' + v.a + ', ' + v.b + ' and ' + v.c + ' cm, and prism length ' + v.L + ' cm. Find its total surface area.'; },
    ask: 'Find the total surface area (cm²).', facts: '<b>Net of a prism:</b> two identical triangular ends plus three rectangles whose widths are the triangle’s sides and whose length is the prism length. The rectangles together form (perimeter × length).',
    solve: function (v) { var tri = v.a * v.b / 2, ends = 2 * tri, per = v.a + v.b + v.c, side = per * v.L; return { given: ['triangle sides ' + v.a + ', ' + v.b + ', ' + v.c + ' (right-angled)', 'prism length ' + v.L + ' cm', 'total surface area'],
      steps: [S('The area of one triangular end (cm²)', '½ × ' + v.a + ' × ' + v.b, tri, '½ × the two perpendicular sides: ' + nn(v.a) + ' and ' + nn(v.b) + '.'), S('The two ends together (cm²)', '2 × ' + tri, ends, '2 × ' + nn(tri) + '.'), S('The perimeter of the end (cm)', v.a + ' + ' + v.b + ' + ' + v.c, per, nn(v.a) + ' + ' + nn(v.b) + ' + ' + nn(v.c) + '.'), S('The three rectangles together (cm²)', per + ' × ' + v.L, side, nn(per) + ' × ' + nn(v.L) + '.'), S('The total surface area (cm²)', 'ends + rectangles', ends + side, nn(ends) + ' + ' + nn(side) + '.')],
      final: nn(ends + side) + ' cm².', work: W('Ends: ' + nn(ends) + '. Rectangles: ' + nn(per) + ' × ' + nn(v.L) + ' = ' + nn(side) + '.', 'Total = <b>' + nn(ends + side) + ' cm²</b>.'), ans: ends + side }; } });
  reg({ id: 'pm-tank', tool: 'solid', name: 'Prism: an open tank',
    re: new RegExp('^A rectangular tank has base ' + AN + ' cm by ' + AN + ' cm and volume ' + AN + ' cm³\\. It has no top\\. Find the surface area of its base and four sides\\.$', 'i'),
    get: function (m) { return { a: N(m[1]), b: N(m[2]), V: N(m[3]) }; },
    gen: function () { var a = ri(2, 9), b = ri(2, 9); return { a: a, b: b, V: a * b * ri(2, 9) }; },
    text: function (v) { return 'A rectangular tank has base ' + v.a + ' cm by ' + v.b + ' cm and volume ' + v.V + ' cm³. It has no top. Find the surface area of its base and four sides.'; },
    ask: 'Find the surface area (cm²).', facts: '<b>Find the height first</b> (volume ÷ base area). Then: base + two sides of a×h + two sides of b×h (no top).',
    solve: function (v) { var B = v.a * v.b, h = v.V / B, S1 = B + 2 * (v.a + v.b) * h; return { given: ['base ' + v.a + ' × ' + v.b + ' cm, volume ' + v.V + ' cm³', 'no top'],
      steps: [S('The base area (cm²)', v.a + ' × ' + v.b, B, nn(v.a) + ' × ' + nn(v.b) + '.'), S('The height (cm)', v.V + ' ÷ ' + B, h, nn(v.V) + ' ÷ ' + nn(B) + '.', 3), S('The four sides together (cm²)', '2(' + v.a + ' + ' + v.b + ') × h', 2 * (v.a + v.b) * h, '2 × ' + nn(v.a + v.b) + ' × ' + nn(h) + '.', 3), S('The surface area (cm²)', 'base + four sides', S1, nn(B) + ' + ' + nn(2 * (v.a + v.b) * h) + '.', 3)],
      final: nn(S1) + ' cm².', work: W('h = ' + nn(h) + '. Sides = 2(' + nn(v.a) + ' + ' + nn(v.b) + ') × ' + nn(h) + ' = ' + nn(2 * (v.a + v.b) * h) + '.', 'Surface = ' + nn(B) + ' + ' + nn(2 * (v.a + v.b) * h) + ' = <b>' + nn(S1) + '</b>.'), ans: S1 }; } });
  reg({ id: 'pm-edges', tool: 'solid', name: 'Prism: edges from the polygon ends',
    re: /^A prism has two identical (\d+)-sided polygon ends\. Its net has one rectangle for each polygon side\. How many edges does the solid prism have\?$/i,
    get: function (m) { return { n: N(m[1]) }; },
    gen: function () { return { n: ri(3, 12) }; },
    text: function (v) { return 'A prism has two identical ' + v.n + '-sided polygon ends. Its net has one rectangle for each polygon side. How many edges does the solid prism have?'; },
    ask: 'How many edges?', facts: '<b>Edges of a prism on an n-gon:</b> n round the top, n round the bottom, n joining top to bottom = 3n.',
    solve: function (v) { return { given: ['two ' + v.n + '-sided ends', 'one rectangle for each side', 'edges'],
      steps: [S('Edges round one end', 'the number of sides', v.n, 'An n-sided polygon has n edges.'), S('Edges round both ends', '2 × ' + v.n, 2 * v.n, '2 × ' + nn(v.n) + '.'), S('The edges joining the two ends', 'one per corner', v.n, 'One vertical edge at each of the ' + nn(v.n) + ' corners.'), S('The total edges', 'add', 3 * v.n, nn(2 * v.n) + ' + ' + nn(v.n) + '.')],
      final: nn(3 * v.n) + ' edges.', work: W(nn(v.n) + ' + ' + nn(v.n) + ' + ' + nn(v.n) + '.', 'Edges = <b>' + nn(3 * v.n) + '</b>.'), ans: 3 * v.n }; } });
  reg({ id: 'pm-painted', tool: 'solid', name: 'Cubes: two painted faces',
    re: /^A cube is painted on all six outer faces, then cut into (\d+) × (\d+) × (\d+) equal small cubes\. How many small cubes have exactly two painted faces\?$/i,
    get: function (m) { return m[1] === m[2] && m[2] === m[3] ? { n: N(m[1]) } : null; },
    gen: function () { return { n: ri(3, 10) }; },
    text: function (v) { return 'A cube is painted on all six outer faces, then cut into ' + v.n + ' × ' + v.n + ' × ' + v.n + ' equal small cubes. How many small cubes have exactly two painted faces?'; },
    ask: 'How many small cubes?', facts: '<b>Exactly two painted faces</b> means an edge cube that is not a corner. A cube has 12 edges, and each edge has (n − 2) such cubes (the two ends are corners).',
    solve: function (v) { var per = v.n - 2; return { given: ['a cube cut into ' + v.n + '³ small cubes', 'painted outside', 'cubes with exactly two painted faces'],
      steps: [S('The number of edges of a cube', 'a cube has 12 edges', 12, 'Two painted faces = on an edge, but not at a corner.'), S('Small cubes on one edge that are NOT corners', v.n + ' − 2', per, 'Each edge has ' + nn(v.n) + ' cubes; the 2 at the ends are corners.'), S('The total with exactly two painted faces', '12 × ' + per, 12 * per, '12 × ' + nn(per) + '.')],
      final: nn(12 * per) + ' cubes.', work: W('12 edges, ' + nn(per) + ' non-corner cubes on each.', '12 × ' + nn(per) + ' = <b>' + nn(12 * per) + '</b>.'), ans: 12 * per }; } });

  reg({ id: 'cy-pipe', tool: 'solid', name: 'Cylinder: a pipe’s material',
    re: new RegExp('^A pipe has outer radius ' + AN + ' cm, inner radius ' + AN + ' cm and length ' + AN + ' cm\\. Find the volume of pipe material, using π = 22\\/7\\.$', 'i'),
    get: function (m) { return N(m[1]) > N(m[2]) ? { R: N(m[1]), r: N(m[2]), L: N(m[3]) } : null; },
    gen: function () { var r = 7 * ri(1, 4); return { R: r + 7 * ri(1, 3), r: r, L: ri(2, 9) }; },
    text: function (v) { return 'A pipe has outer radius ' + v.R + ' cm, inner radius ' + v.r + ' cm and length ' + v.L + ' cm. Find the volume of pipe material, using π = 22/7.'; },
    ask: 'Find the volume (cm³).', facts: '<b>Material = outer cylinder − inner cylinder</b> = π(R² − r²) × length.',
    solve: function (v) { var out = 22 / 7 * v.R * v.R * v.L, inn = 22 / 7 * v.r * v.r * v.L; return { given: ['outer radius ' + v.R + ', inner radius ' + v.r + ', length ' + v.L + ' cm', 'π = 22/7'],
      steps: [S('The outer cylinder’s volume (cm³)', '22/7 × ' + v.R + '² × ' + v.L, out, '22/7 × ' + nn(v.R * v.R) + ' × ' + nn(v.L) + '.', 3), S('The inner cylinder’s volume (cm³)', '22/7 × ' + v.r + '² × ' + v.L, inn, '22/7 × ' + nn(v.r * v.r) + ' × ' + nn(v.L) + '.', 3), S('The volume of material (cm³)', 'outer − inner', out - inn, nn(out) + ' − ' + nn(inn) + '.', 3)],
      final: nn(out - inn) + ' cm³.', work: W('Outer ' + nn(out) + ', inner ' + nn(inn) + '.', 'Material = <b>' + nn(out - inn) + ' cm³</b>.'), ans: out - inn }; } });
  reg({ id: 'cy-fill', tool: 'solid', name: 'Capacity: litres filled by a tap',
    re: /^A container needs (\d+) litres of water\. A tap delivers (\d+) cm³ each minute\. Starting empty, how many minutes does filling take\?$/i,
    get: function (m) { return { L: N(m[1]), r: N(m[2]) }; },
    gen: function () { return { L: ri(2, 12), r: pick([250, 500, 750, 1000]) }; },
    text: function (v) { return 'A container needs ' + v.L + ' litres of water. A tap delivers ' + v.r + ' cm³ each minute. Starting empty, how many minutes does filling take?'; },
    ask: 'How many minutes?', facts: '<b>1 litre = 1000 cm³.</b> Convert to the same unit, then divide the volume by the rate.',
    solve: function (v) { var cm3 = v.L * 1000, t = cm3 / v.r; return { given: [v.L + ' litres needed', v.r + ' cm³ per minute'],
      steps: [S('The volume in cm³', v.L + ' × 1000', cm3, '1 litre = 1000 cm³.'), S('The time (minutes)', cm3 + ' ÷ ' + v.r, t, nn(cm3) + ' ÷ ' + nn(v.r) + '.', 3)],
      final: nn(t) + ' minutes.', work: W(nn(v.L) + ' litres = ' + nn(cm3) + ' cm³.', 'Time = ' + nn(cm3) + ' ÷ ' + nn(v.r) + ' = <b>' + nn(t) + ' minutes</b>.'), ans: t }; } });
  reg({ id: 'cy-bottles', tool: 'solid', name: 'Capacity: what is left after filling bottles',
    re: /^A tank contains (\d+(?:\.\d+)?) m³ of liquid\. It fills bottles of (\d+) mL completely\. What volume, in mL, is left after filling as many complete bottles as possible\?$/i,
    get: function (m) { return { V: N(m[1]), b: N(m[2]) }; },
    gen: function () { return { V: ri(1, 9) / 1000, b: pick([200, 250, 300, 350, 400]) }; },
    text: function (v) { return 'A tank contains ' + v.V + ' m³ of liquid. It fills bottles of ' + v.b + ' mL completely. What volume, in mL, is left after filling as many complete bottles as possible?'; },
    ask: 'Find the volume left (mL).', facts: '<b>1 m³ = 1 000 000 mL.</b> Convert first. The volume left is the remainder after dividing by the bottle size.',
    solve: function (v) { var ml = Math.round(v.V * 1e6), nb = Math.floor(ml / v.b), left = ml - nb * v.b; return { given: [v.V + ' m³ of liquid', 'bottles of ' + v.b + ' mL'],
      steps: [S('The liquid in mL', v.V + ' × 1 000 000', ml, '1 m³ = 1 000 000 mL.'), S('The number of complete bottles', ml + ' ÷ ' + v.b + ' (whole part)', nb, nn(ml) + ' ÷ ' + nn(v.b) + ' = ' + nn(Math.round(ml / v.b * 100) / 100) + '.'), S('The liquid left over (mL)', ml + ' − ' + nb + ' × ' + v.b, left, nn(ml) + ' − ' + nn(nb * v.b) + '.')],
      final: nn(left) + ' mL.', work: W(nn(ml) + ' mL fills ' + nn(nb) + ' bottles (' + nn(nb * v.b) + ' mL).', 'Left = <b>' + nn(left) + ' mL</b>.'), ans: left }; } });

  /* ================= Trigonometric ratios (s2-trigonometric-ratios) ================= */
  reg({ id: 'tr-smaller', tool: 'trig', name: 'Trig: the smaller acute angle from two legs',
    re: new RegExp('^A right triangle has legs ' + AN + ' cm and ' + AN + ' cm\\. Find the smaller acute angle, in degrees\\.' + TAIL + '$', 'i'),
    get: function (m) { return { a: N(m[1]), b: N(m[2]), dp: m[3] ? N(m[3]) : 0 }; },
    gen: function () { return { a: ri(2, 9), b: ri(2, 12), dp: 3 }; },
    text: function (v) { return 'A right triangle has legs ' + v.a + ' cm and ' + v.b + ' cm. Find the smaller acute angle, in degrees.' + dpt(v); },
    ask: 'Find the angle (°).', facts: '<b>The smaller angle is opposite the shorter leg.</b> tan θ = opposite ÷ adjacent, so θ = tan⁻¹(shorter ÷ longer).',
    solve: function (v) { var s = Math.min(v.a, v.b), l = Math.max(v.a, v.b), r = s / l, ang = atn(r); return { given: ['legs ' + v.a + ' cm and ' + v.b + ' cm', 'the smaller acute angle'],
      steps: [S('The shorter leg (opposite the smaller angle)', 'compare ' + v.a + ' and ' + v.b, s, 'The smaller angle faces the shorter side.'), S('tan θ = shorter ÷ longer', s + ' ÷ ' + l, r, nn(s) + ' ÷ ' + nn(l) + '.', 4), S('The angle (°)', 'inverse tan', ang, 'θ = tan⁻¹(' + nn(Math.round(r * 1e4) / 1e4) + ').', 3)],
      final: 'The angle is ' + fin(ang, v.dp) + '°.', work: W('tan θ = ' + nn(s) + '/' + nn(l) + ' = ' + nn(Math.round(r * 1e4) / 1e4) + '.', 'θ = <b>' + fin(ang, v.dp) + '°</b>.'), ans: ang }; } });
  reg({ id: 'tr-eval', tool: 'trig', name: 'Trig: evaluate a sum of sin and cos',
    re: new RegExp('^Evaluate (\\d+)sin\\(' + AN + '°\\)\\+(\\d+)cos\\(' + AN + '°\\)\\. Use degree mode\\.' + TAIL + '$', 'i'),
    get: function (m) { return { p: N(m[1]), x: N(m[2]), q: N(m[3]), y: N(m[4]), dp: m[5] ? N(m[5]) : 0 }; },
    gen: function () { var x = ri(10, 80); return { p: ri(1, 6), x: x, q: ri(1, 6), y: 90 - x, dp: 3 }; },
    text: function (v) { return 'Evaluate ' + v.p + 'sin(' + v.x + '°)+' + v.q + 'cos(' + v.y + '°). Use degree mode.' + dpt(v); },
    ask: 'Find the value.', facts: '<b>Calculator in DEGREE mode.</b> Evaluate each trig value first, multiply by its number, then add. (Note cos(90° − x) = sin x.)',
    solve: function (v) { var s = sn(v.x), c = Math.cos(v.y * DEG), t1 = v.p * s, t2 = v.q * c, T = t1 + t2; return { given: [v.p + ' sin ' + v.x + '° + ' + v.q + ' cos ' + v.y + '°', 'degree mode'],
      steps: [S('sin ' + v.x + '° (4 d.p.)', 'calculator, degrees', s, 'sin ' + nn(v.x) + '°.', 4), S('cos ' + v.y + '° (4 d.p.)', 'calculator, degrees', c, 'cos ' + nn(v.y) + '°.', 4), S(v.p + ' sin ' + v.x + '°', v.p + ' × sin', t1, nn(v.p) + ' × ' + nn(Math.round(s * 1e4) / 1e4) + '.', 3), S(v.q + ' cos ' + v.y + '°', v.q + ' × cos', t2, nn(v.q) + ' × ' + nn(Math.round(c * 1e4) / 1e4) + '.', 3), S('The sum', 'add', T, nn(Math.round(t1 * 1e3) / 1e3) + ' + ' + nn(Math.round(t2 * 1e3) / 1e3) + '.', 3)],
      final: 'The value is ' + fin(T, v.dp) + '.', work: W(nn(v.p) + ' × ' + nn(s) + ' + ' + nn(v.q) + ' × ' + nn(c) + '.', 'Value = <b>' + fin(T, v.dp) + '</b>.'), ans: T }; } });
  reg({ id: 'tr-adj', tool: 'trig', name: 'Trig: a side from sin A as a fraction',
    re: new RegExp('^In right triangle ABC, angle C=90° and sin A=(\\d+)\\/(\\d+)\\. The hypotenuse is ' + AN + ' cm\\. Find the side adjacent to A\\.' + TAIL + '$', 'i'),
    get: function (m) { return N(m[1]) < N(m[2]) ? { p: N(m[1]), q: N(m[2]), h: N(m[3]), dp: m[4] ? N(m[4]) : 0 } : null; },
    gen: function () { var t = pick([[3, 5], [5, 13], [8, 17], [4, 5]]); return { p: t[0], q: t[1], h: t[1] * ri(1, 4), dp: 0 }; },
    text: function (v) { return 'In right triangle ABC, angle C=90° and sin A=' + v.p + '/' + v.q + '. The hypotenuse is ' + v.h + ' cm. Find the side adjacent to A.' + dpt(v); },
    ask: 'Find the adjacent side (cm).', facts: '<b>sin A = opposite ÷ hypotenuse.</b> Find the opposite side, then use Pythagoras (or scale a right-angled triangle) to get the adjacent side.',
    solve: function (v) { var opp = v.h * v.p / v.q, adj = Math.sqrt(v.h * v.h - opp * opp); return { given: ['sin A = ' + v.p + '/' + v.q, 'hypotenuse ' + v.h + ' cm', 'the side adjacent to A'],
      steps: [S('The opposite side (cm)', v.h + ' × ' + v.p + '/' + v.q, opp, 'opposite = hypotenuse × sin A = ' + nn(v.h) + ' × ' + nn(v.p) + '/' + nn(v.q) + '.', 3), S('The adjacent side squared', v.h + '² − opposite²', adj * adj, nn(v.h * v.h) + ' − ' + nn(Math.round(opp * opp * 1e3) / 1e3) + '.', 3), S('The adjacent side (cm)', 'the square root', adj, '√' + nn(Math.round(adj * adj * 1e3) / 1e3) + '.', 3)],
      final: 'The adjacent side is ' + fin(adj, v.dp) + ' cm.', work: W('Opposite = ' + nn(opp) + '. Adjacent = √(' + nn(v.h * v.h) + ' − ' + nn(opp * opp) + ').', 'Adjacent = <b>' + fin(adj, v.dp) + ' cm</b>.'), ans: adj }; } });
  reg({ id: 'tr-between', tool: 'trig', name: 'Trig: the angle between the hypotenuse and a leg',
    re: new RegExp('^A right triangle has hypotenuse ' + AN + ' cm and one leg ' + AN + ' cm\\. Find the angle between the hypotenuse and the other leg, in degrees\\.' + TAIL + '$', 'i'),
    get: function (m) { return N(m[2]) < N(m[1]) ? { h: N(m[1]), l: N(m[2]), dp: m[3] ? N(m[3]) : 0 } : null; },
    gen: function () { var h = ri(8, 20); return { h: h, l: ri(3, h - 2), dp: 3 }; },
    text: function (v) { return 'A right triangle has hypotenuse ' + v.h + ' cm and one leg ' + v.l + ' cm. Find the angle between the hypotenuse and the other leg, in degrees.' + dpt(v); },
    ask: 'Find the angle (°).', facts: '<b>The angle between the hypotenuse and the OTHER leg</b> is opposite the known leg. So sin θ = known leg ÷ hypotenuse.',
    solve: function (v) { var r = v.l / v.h, ang = Math.asin(r) / DEG; return { given: ['hypotenuse ' + v.h + ', one leg ' + v.l + ' cm', 'the angle between the hypotenuse and the other leg'],
      steps: [S('Which side is opposite the angle?', 'the angle touches the hypotenuse and the OTHER leg, so the known leg is opposite', v.l, 'The known leg ' + nn(v.l) + ' cm is across from the angle.'), S('sin θ = opposite ÷ hypotenuse', v.l + ' ÷ ' + v.h, r, nn(v.l) + ' ÷ ' + nn(v.h) + '.', 4), S('The angle (°)', 'inverse sin', ang, 'θ = sin⁻¹(' + nn(Math.round(r * 1e4) / 1e4) + ').', 3)],
      final: 'The angle is ' + fin(ang, v.dp) + '°.', work: W('sin θ = ' + nn(v.l) + '/' + nn(v.h) + ' = ' + nn(Math.round(r * 1e4) / 1e4) + '.', 'θ = <b>' + fin(ang, v.dp) + '°</b>.'), ans: ang }; } });
  reg({ id: 'tr-hyp', tool: 'trig', name: 'Trig: a hypotenuse from tan A',
    re: new RegExp('^In a right triangle, tan A=(\\d+)\\/(\\d+)\\. The side opposite A is ' + AN + ' cm\\. Find the hypotenuse\\.' + TAIL + '$', 'i'),
    get: function (m) { return { p: N(m[1]), q: N(m[2]), o: N(m[3]), dp: m[4] ? N(m[4]) : 0 }; },
    gen: function () { var p = ri(1, 5), q = ri(2, 7); return { p: p, q: q, o: p * ri(2, 6), dp: 3 }; },
    text: function (v) { return 'In a right triangle, tan A=' + v.p + '/' + v.q + '. The side opposite A is ' + v.o + ' cm. Find the hypotenuse.' + dpt(v); },
    ask: 'Find the hypotenuse (cm).', facts: '<b>tan A = opposite ÷ adjacent.</b> Use it to find the adjacent side, then Pythagoras for the hypotenuse.',
    solve: function (v) { var adj = v.o * v.q / v.p, h = Math.sqrt(v.o * v.o + adj * adj); return { given: ['tan A = ' + v.p + '/' + v.q, 'opposite A = ' + v.o + ' cm', 'the hypotenuse'],
      steps: [S('The adjacent side (cm)', v.o + ' × ' + v.q + '/' + v.p, adj, 'adjacent = opposite ÷ tan A = ' + nn(v.o) + ' × ' + nn(v.q) + '/' + nn(v.p) + '.', 3), S('The hypotenuse squared', v.o + '² + adjacent²', h * h, nn(v.o * v.o) + ' + ' + nn(Math.round(adj * adj * 1e3) / 1e3) + '.', 3), S('The hypotenuse (cm)', 'the square root', h, '√' + nn(Math.round(h * h * 1e3) / 1e3) + '.', 3)],
      final: 'The hypotenuse is ' + fin(h, v.dp) + ' cm.', work: W('Adjacent = ' + nn(adj) + '.', 'Hypotenuse = √(' + nn(v.o * v.o) + ' + ' + nn(adj * adj) + ') = <b>' + fin(h, v.dp) + ' cm</b>.'), ans: h }; } });
  reg({ id: 'tr-tancos', tool: 'trig', name: 'Trig: tan A + cos A without rounding',
    re: new RegExp('^In a right triangle, sin A=(\\d+)\\/(\\d+)( and the hypotenuse is ' + AN + ' cm)?\\. Find tan A \\+ cos A without rounding A first\\.' + TAIL + '$', 'i'),
    get: function (m) { return N(m[1]) < N(m[2]) ? { p: N(m[1]), q: N(m[2]), h: m[4] ? N(m[4]) : 0, dp: m[5] ? N(m[5]) : 0 } : null; },
    gen: function () { var t = pick([[3, 5], [5, 13], [8, 17], [4, 5]]); return { p: t[0], q: t[1], h: t[1] * ri(2, 6), dp: 3 }; },
    text: function (v) { return 'In a right triangle, sin A=' + v.p + '/' + v.q + ' and the hypotenuse is ' + v.h + ' cm. Find tan A + cos A without rounding A first.' + dpt(v); },
    ask: 'Find tan A + cos A.', facts: '<b>The ratios do not depend on the size of the triangle:</b> use a triangle with opposite p and hypotenuse q, find the adjacent side with Pythagoras, then tan = opp/adj and cos = adj/hyp.',
    solve: function (v) { var adj = Math.sqrt(v.q * v.q - v.p * v.p), tn2 = v.p / adj, cs = adj / v.q, T = tn2 + cs; return { given: ['sin A = ' + v.p + '/' + v.q, 'tan A + cos A, no rounding of A'],
      steps: [S('The adjacent side in the ' + v.p + '-' + v.q + ' triangle', '√(' + v.q + '² − ' + v.p + '²)', adj, '√(' + nn(v.q * v.q) + ' − ' + nn(v.p * v.p) + ').', 4), S('tan A', v.p + ' ÷ adjacent', tn2, nn(v.p) + ' ÷ ' + nn(Math.round(adj * 1e4) / 1e4) + '.', 4), S('cos A', 'adjacent ÷ ' + v.q, cs, nn(Math.round(adj * 1e4) / 1e4) + ' ÷ ' + nn(v.q) + '.', 4), S('tan A + cos A', 'add', T, nn(Math.round(tn2 * 1e4) / 1e4) + ' + ' + nn(Math.round(cs * 1e4) / 1e4) + '.', 3)],
      final: 'tan A + cos A = ' + fin(T, v.dp) + '.', work: W('Adjacent = ' + nn(adj) + ' (scale: the hypotenuse ' + nn(v.h) + ' cm does not change the ratios).', 'tan A + cos A = ' + nn(tn2) + ' + ' + nn(cs) + ' = <b>' + fin(T, v.dp) + '</b>.'), ans: T }; } });

  /* ================= Sec 1 ratio, polygons, statistics, sequences, area, construction (G3 pools) ================= */
  var SFX = '(?: Give your answer to 3 significant figures\\.| to 3 significant figures\\.)?';
  function tpl(o) { reg(o); }
  tpl({ id: 'rt-lengths', tool: 'ratio', name: 'Ratio: two lengths in different units',
    re: /^Two lengths are (\d+) m and (\d+) cm\. Their ratio in simplest whole numbers is p:q\. Find p \+ q\.$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]) }; },
    gen: function () { return { a: ri(2, 12), b: ri(2, 20) * 50 }; },
    text: function (v) { return 'Two lengths are ' + v.a + ' m and ' + v.b + ' cm. Their ratio in simplest whole numbers is p:q. Find p + q.'; },
    ask: 'Find p + q.', facts: '<b>Same units first:</b> convert to centimetres (1 m = 100 cm), then divide both parts by their highest common factor.',
    solve: function (v) { var a = v.a * 100, g = gcd(a, v.b), p = a / g, q = v.b / g; return { given: [v.a + ' m and ' + v.b + ' cm', 'ratio in simplest whole numbers p:q'],
      steps: [S('The first length in cm', v.a + ' × 100', a, nn(v.a) + ' m = ' + nn(a) + ' cm.'), S('The highest common factor of ' + a + ' and ' + v.b, 'the biggest number dividing both', g, 'List the factors.'), S('p', a + ' ÷ ' + g, p, nn(a) + ' ÷ ' + nn(g) + '.'), S('q', v.b + ' ÷ ' + g, q, nn(v.b) + ' ÷ ' + nn(g) + '.'), S('p + q', 'add', p + q, nn(p) + ' + ' + nn(q) + '.')],
      final: 'p + q = ' + nn(p + q) + '.', work: W(nn(a) + ' : ' + nn(v.b) + ' = ' + nn(p) + ' : ' + nn(q) + '.', 'p + q = <b>' + nn(p + q) + '</b>.'), ans: p + q }; } });
  tpl({ id: 'rt-counters', tool: 'ratio', name: 'Ratio: counters added to one colour',
    re: /^Red and blue counters are initially in the ratio (\d+):(\d+)\. There are (\d+) red counters\. After (\d+) blue counters are added, what is the ratio.s new blue term when the red term is written as (\d+)\?$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), r: N(m[3]), k: N(m[4]), w: N(m[5]) }; },
    gen: function () { var a = ri(2, 5), b = ri(2, 6), u = ri(1, 4); return { a: a, b: b, r: a * u, k: ri(1, 6), w: ri(1, 5) }; },
    text: function (v) { return 'Red and blue counters are initially in the ratio ' + v.a + ':' + v.b + '. There are ' + v.r + ' red counters. After ' + v.k + ' blue counters are added, what is the ratio’s new blue term when the red term is written as ' + v.w + '?'; },
    ask: 'Find the new blue term.', facts: '<b>Ratio to numbers:</b> find the value of one part, work out the actual counters, change them, then scale the ratio so the red term is the number asked for.',
    solve: function (v) { var u = v.r / v.a, blue = v.b * u, nb = blue + v.k, f = v.w / v.r, t = nb * f; return { given: ['red : blue = ' + v.a + ' : ' + v.b, v.r + ' red counters', v.k + ' blue counters added', 'write the new ratio with red = ' + v.w],
      steps: [S('The value of one part', v.r + ' ÷ ' + v.a, u, nn(v.r) + ' red counters are ' + nn(v.a) + ' parts.', 3), S('The blue counters at the start', v.b + ' × ' + nn(u), blue, nn(v.b) + ' parts × ' + nn(u) + '.', 3), S('The blue counters after adding ' + v.k, blue + ' + ' + v.k, nb, nn(blue) + ' + ' + nn(v.k) + '.', 3), S('The new blue term when red is ' + v.w, nb + ' × ' + v.w + ' ÷ ' + v.r, t, 'Red ' + nn(v.r) + ' becomes ' + nn(v.w) + ' (÷ ' + nn(v.r / v.w) + '), so blue ' + nn(nb) + ' does too.', 3)],
      final: 'The new blue term is ' + nn(t) + '.', work: W('Part = ' + nn(u) + '; blue now ' + nn(nb) + '.', 'Ratio ' + nn(v.r) + ' : ' + nn(nb) + ' with red = ' + nn(v.w) + ' gives blue <b>' + nn(t) + '</b>.'), ans: t }; } });
  tpl({ id: 'rt-abc', tool: 'ratio', name: 'Ratio: combine A:B and B:C',
    re: /^A:B = (\d+):(\d+) and B:C = (\d+):(\d+)\. If A \+ B \+ C = (\d+), find C\.$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), c: N(m[3]), d: N(m[4]), T: N(m[5]) }; },
    gen: function () { var a = ri(1, 5), b = ri(2, 6), c = ri(2, 6), d = ri(1, 6), u = ri(1, 4); return { a: a, b: b, c: c, d: d, T: u * (a * c + b * c + b * d) }; },
    text: function (v) { return 'A:B = ' + v.a + ':' + v.b + ' and B:C = ' + v.c + ':' + v.d + '. If A + B + C = ' + v.T + ', find C.'; },
    ask: 'Find C.', facts: '<b>Make B the same in both ratios:</b> multiply A:B by B’s partner number from the second ratio and B:C by B’s number from the first. Then A:B:C is a single ratio.',
    solve: function (v) { var A = v.a * v.c, B = v.b * v.c, C = v.b * v.d, tot = A + B + C, u = v.T / tot; return { given: ['A:B = ' + v.a + ':' + v.b, 'B:C = ' + v.c + ':' + v.d, 'A + B + C = ' + v.T, 'find C'],
      steps: [S('A:B with B matched (A part)', v.a + ' × ' + v.c, A, 'Multiply A:B by ' + nn(v.c) + ': ' + nn(A) + ' : ' + nn(B) + '.'), S('B part after matching', v.b + ' × ' + v.c, B, nn(v.b) + ' × ' + nn(v.c) + '.'), S('C part (multiply B:C by ' + v.b + ')', v.d + ' × ' + v.b, C, nn(v.d) + ' × ' + nn(v.b) + '.'), S('The total number of parts', A + ' + ' + B + ' + ' + C, tot, nn(A) + ' + ' + nn(B) + ' + ' + nn(C) + '.'), S('C', v.T + ' ÷ ' + tot + ' × ' + C, C * u, nn(v.T) + ' ÷ ' + nn(tot) + ' = ' + nn(u) + ' per part, times ' + nn(C) + '.', 3)],
      final: 'C = ' + nn(C * u) + '.', work: W('A:B:C = ' + nn(A) + ':' + nn(B) + ':' + nn(C) + ' (' + nn(tot) + ' parts).', 'C = ' + nn(C) + ' × ' + nn(u) + ' = <b>' + nn(C * u) + '</b>.'), ans: C * u }; } });
  tpl({ id: 'rt-savings', tool: 'ratio', name: 'Ratio: three shares, the largest exceeds the smallest',
    re: /^Three savings amounts are in the ratio (\d+):(\d+):(\d+)\. The largest exceeds the smallest by \$(\d+)\. Find the total savings, in dollars\.$/i,
    get: function (m) { return N(m[3]) > N(m[1]) ? { a: N(m[1]), b: N(m[2]), c: N(m[3]), d: N(m[4]) } : null; },
    gen: function () { var a = ri(2, 4), c = a + ri(1, 3); return { a: a, b: a + 1, c: c, d: (c - a) * ri(2, 6) }; },
    text: function (v) { return 'Three savings amounts are in the ratio ' + v.a + ':' + v.b + ':' + v.c + '. The largest exceeds the smallest by $' + v.d + '. Find the total savings, in dollars.'; },
    ask: 'Find the total ($).', facts: '<b>The difference of two shares is the difference of their parts</b> times one part. Find the value of one part, then multiply by the total number of parts.',
    solve: function (v) { var dp = v.c - v.a, u = v.d / dp, tot = v.a + v.b + v.c, T = tot * u; return { given: ['ratio ' + v.a + ':' + v.b + ':' + v.c, 'largest − smallest = $' + v.d, 'the total'],
      steps: [S('The difference in parts', v.c + ' − ' + v.a, dp, nn(v.c) + ' − ' + nn(v.a) + '.'), S('The value of one part ($)', v.d + ' ÷ ' + dp, u, nn(v.d) + ' ÷ ' + nn(dp) + '.', 3), S('The total number of parts', v.a + ' + ' + v.b + ' + ' + v.c, tot, nn(v.a) + ' + ' + nn(v.b) + ' + ' + nn(v.c) + '.'), S('The total savings ($)', tot + ' × ' + nn(u), T, nn(tot) + ' × ' + nn(u) + '.', 3)],
      final: '$' + nn(T) + '.', work: W(nn(dp) + ' parts = $' + nn(v.d) + ', so 1 part = $' + nn(u) + '.', 'Total = ' + nn(tot) + ' × ' + nn(u) + ' = <b>$' + nn(T) + '</b>.'), ans: T }; } });
  tpl({ id: 'rt-share', tool: 'ratio', name: 'Ratio: the middle share is known',
    re: /^A sum is shared among three people in the ratio (\d+):(\d+):(\d+)\. The middle share is \$(\d+)\. Find the difference between the largest share and the smallest share\.$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), c: N(m[3]), M: N(m[4]) }; },
    gen: function () { var a = ri(2, 4), b = a + 1, c = a + 2; return { a: a, b: b, c: c, M: b * ri(2, 6) }; },
    text: function (v) { return 'A sum is shared among three people in the ratio ' + v.a + ':' + v.b + ':' + v.c + '. The middle share is $' + v.M + '. Find the difference between the largest share and the smallest share.'; },
    ask: 'Find the difference ($).', facts: '<b>One part</b> = a known share ÷ its number of parts. The difference between shares is their difference in parts × one part.',
    solve: function (v) { var u = v.M / v.b, dp = v.c - v.a, d = dp * u; return { given: ['ratio ' + v.a + ':' + v.b + ':' + v.c, 'the middle share is $' + v.M, 'largest − smallest'],
      steps: [S('The value of one part ($)', v.M + ' ÷ ' + v.b, u, nn(v.M) + ' ÷ ' + nn(v.b) + '.', 3), S('The difference in parts', v.c + ' − ' + v.a, dp, nn(v.c) + ' − ' + nn(v.a) + '.'), S('The difference in dollars', dp + ' × ' + nn(u), d, nn(dp) + ' × ' + nn(u) + '.', 3)],
      final: '$' + nn(d) + '.', work: W('One part = $' + nn(u) + '.', 'Difference = ' + nn(dp) + ' × ' + nn(u) + ' = <b>$' + nn(d) + '</b>.'), ans: d }; } });
  tpl({ id: 'rt-tap', tool: 'ratio', name: 'Rate: a tap filling and an outlet draining',
    re: /^A tap fills a tank at (\d+) litres per minute while an outlet drains it at (\d+) litres per minute\. Both run continuously\. How many minutes are needed to increase the water volume by (\d+) litres\?$/i,
    get: function (m) { return N(m[1]) > N(m[2]) ? { p: N(m[1]), q: N(m[2]), V: N(m[3]) } : null; },
    gen: function () { var q = ri(1, 5), p = q + ri(1, 5); return { p: p, q: q, V: (p - q) * ri(5, 30) }; },
    text: function (v) { return 'A tap fills a tank at ' + v.p + ' litres per minute while an outlet drains it at ' + v.q + ' litres per minute. Both run continuously. How many minutes are needed to increase the water volume by ' + v.V + ' litres?'; },
    ask: 'How many minutes?', facts: '<b>Net rate</b> = rate in − rate out. Time = volume ÷ net rate.',
    solve: function (v) { var net = v.p - v.q, t = v.V / net; return { given: ['in ' + v.p + ' L/min, out ' + v.q + ' L/min', 'the volume must rise by ' + v.V + ' L'],
      steps: [S('The net rate (litres per minute)', v.p + ' − ' + v.q, net, nn(v.p) + ' − ' + nn(v.q) + '.'), S('The time (minutes)', v.V + ' ÷ ' + net, t, nn(v.V) + ' ÷ ' + nn(net) + '.', 3)],
      final: nn(t) + ' minutes.', work: W('Net = ' + nn(net) + ' L/min.', 'Time = ' + nn(v.V) + ' ÷ ' + nn(net) + ' = <b>' + nn(t) + ' minutes</b>.'), ans: t }; } });
  tpl({ id: 'rt-shops', tool: 'ratio', name: 'Rate: two shops cost the same',
    re: /^Shop A charges \$(\d+) per item plus a \$(\d+) delivery fee\. Shop B charges \$(\d+) per item with free delivery\. How many items make the two total costs equal\?$/i,
    get: function (m) { return N(m[3]) > N(m[1]) ? { a: N(m[1]), d: N(m[2]), b: N(m[3]) } : null; },
    gen: function () { var a = ri(1, 6); return { a: a, d: ri(2, 20), b: a + ri(1, 4) }; },
    text: function (v) { return 'Shop A charges $' + v.a + ' per item plus a $' + v.d + ' delivery fee. Shop B charges $' + v.b + ' per item with free delivery. How many items make the two total costs equal?'; },
    ask: 'How many items?', facts: '<b>Equal costs:</b> A’s cost = a·n + delivery and B’s cost = b·n. Set them equal; the extra B charges per item pays off A’s delivery fee.',
    solve: function (v) { var diff = v.b - v.a, n = v.d / diff; return { given: ['A: $' + v.a + ' per item + $' + v.d, 'B: $' + v.b + ' per item', 'when are the costs equal?'],
      steps: [S('How much more B charges per item ($)', v.b + ' − ' + v.a, diff, '$' + nn(v.b) + ' − $' + nn(v.a) + '.'), S('The number of items', v.d + ' ÷ ' + diff, n, 'Each item saves B’s extra $' + nn(diff) + ' against the $' + nn(v.d) + ' delivery: ' + nn(v.d) + ' ÷ ' + nn(diff) + '.', 3)],
      final: nn(n) + ' items.', work: W(nn(v.a) + 'n + ' + nn(v.d) + ' = ' + nn(v.b) + 'n.', 'n = ' + nn(v.d) + ' ÷ ' + nn(diff) + ' = <b>' + nn(n) + '</b>.'), ans: n }; } });
  tpl({ id: 'rt-avgspeed', tool: 'ratio', name: 'Speed: the average speed with a stop',
    re: new RegExp('^A journey covers (\\d+) km\\. Moving time is (\\d+) minutes and an additional stop lasts (\\d+) minutes\\. Find the average speed for the entire journey, in km\\/h, to 3 significant figures\\.$', 'i'),
    get: function (m) { return { d: N(m[1]), m: N(m[2]), s: N(m[3]) }; },
    gen: function () { return { d: ri(2, 12) * 6, m: ri(3, 6) * 6, s: ri(1, 4) * 6 }; },
    text: function (v) { return 'A journey covers ' + v.d + ' km. Moving time is ' + v.m + ' minutes and an additional stop lasts ' + v.s + ' minutes. Find the average speed for the entire journey, in km/h, to 3 significant figures.'; },
    ask: 'Find the average speed (km/h).', facts: '<b>Average speed</b> = total distance ÷ total time, and the stop counts as time. Convert minutes to hours.',
    solve: function (v) { var tm = v.m + v.s, h = tm / 60, sp = v.d / h; return { given: [v.d + ' km', 'moving ' + v.m + ' min plus a stop of ' + v.s + ' min', 'average speed in km/h'],
      steps: [S('The total time in minutes', v.m + ' + ' + v.s, tm, nn(v.m) + ' + ' + nn(v.s) + '.'), S('The total time in hours', tm + ' ÷ 60', h, nn(tm) + ' ÷ 60.', 4), S('The average speed (km/h)', v.d + ' ÷ ' + nn(h), sp, nn(v.d) + ' ÷ ' + nn(Math.round(h * 1e4) / 1e4) + '.', 1)],
      final: nn(Math.round(sp * 10) / 10) + ' km/h.', work: W('Total time = ' + nn(tm) + ' min = ' + nn(h) + ' h.', 'Speed = ' + nn(v.d) + ' ÷ ' + nn(h) + ' = <b>' + nn(Math.round(sp * 10) / 10) + ' km/h</b>.'), ans: sp }; } });
  tpl({ id: 'rt-return', tool: 'ratio', name: 'Speed: out and back at two speeds',
    re: new RegExp('^A cyclist travels (\\d+) metres at (\\d+) m\\/s and returns the same distance at (\\d+) m\\/s\\. Find the average speed for the whole trip in m\\/s\\. Give your answer to 3 significant figures\\.$', 'i'),
    get: function (m) { return { d: N(m[1]), u: N(m[2]), w: N(m[3]) }; },
    gen: function () { return { d: ri(2, 20) * 60, u: ri(10, 30), w: ri(10, 40) }; },
    text: function (v) { return 'A cyclist travels ' + v.d + ' metres at ' + v.u + ' m/s and returns the same distance at ' + v.w + ' m/s. Find the average speed for the whole trip in m/s. Give your answer to 3 significant figures.'; },
    ask: 'Find the average speed (m/s).', facts: '<b>The average of two speeds is NOT the mean of the speeds.</b> Average speed = total distance ÷ total time, and the slower leg takes longer.',
    solve: function (v) { var t1 = v.d / v.u, t2 = v.d / v.w, sp = 2 * v.d / (t1 + t2); return { given: [v.d + ' m at ' + v.u + ' m/s there', 'the same ' + v.d + ' m at ' + v.w + ' m/s back', 'average speed'],
      steps: [S('Time out (s)', v.d + ' ÷ ' + v.u, t1, nn(v.d) + ' ÷ ' + nn(v.u) + '.', 3), S('Time back (s)', v.d + ' ÷ ' + v.w, t2, nn(v.d) + ' ÷ ' + nn(v.w) + '.', 3), S('Total distance (m)', '2 × ' + v.d, 2 * v.d, '2 × ' + nn(v.d) + '.'), S('The average speed (m/s)', 'total distance ÷ total time', sp, nn(2 * v.d) + ' ÷ (' + nn(Math.round(t1 * 1e3) / 1e3) + ' + ' + nn(Math.round(t2 * 1e3) / 1e3) + ').', 1)],
      final: nn(Math.round(sp * 10) / 10) + ' m/s.', work: W('Times: ' + nn(t1) + ' s and ' + nn(t2) + ' s.', 'Speed = ' + nn(2 * v.d) + ' ÷ ' + nn(t1 + t2) + ' = <b>' + nn(Math.round(sp * 10) / 10) + ' m/s</b>.'), ans: sp }; } });

  tpl({ id: 'pg-larger', tool: 'poly', name: 'Angles: B is larger than A',
    re: /^In a triangle, angle B is (\d+)° larger than angle A, and angle C is (\d+)°\. Find angle B\.$/i,
    get: function (m) { return { d: N(m[1]), C: N(m[2]) }; },
    gen: function () { return { d: ri(2, 14), C: ri(90, 140) }; },
    text: function (v) { return 'In a triangle, angle B is ' + v.d + '° larger than angle A, and angle C is ' + v.C + '°. Find angle B.'; },
    ask: 'Find angle B (°).', facts: '<b>Angles of a triangle add to 180°.</b> A + B = 180° − C, and B = A + d.',
    solve: function (v) { var s = 180 - v.C, A = (s - v.d) / 2, B = A + v.d; return { given: ['B = A + ' + v.d + '°', 'C = ' + v.C + '°', 'find B'],
      steps: [S('A + B (°)', '180 − ' + v.C, s, '180° − ' + nn(v.C) + '°.'), S('A (°)', '(' + s + ' − ' + v.d + ') ÷ 2', A, 'A + (A + ' + nn(v.d) + ') = ' + nn(s) + ' so 2A = ' + nn(s - v.d) + '.', 3), S('B (°)', 'A + ' + v.d, B, nn(A) + ' + ' + nn(v.d) + '.', 3)],
      final: 'Angle B = ' + nn(B) + '°.', work: W('A + B = ' + nn(s) + '; 2A + ' + nn(v.d) + ' = ' + nn(s) + '.', 'A = ' + nn(A) + ', B = <b>' + nn(B) + '°</b>.'), ans: B }; } });
  tpl({ id: 'pg-ext', tool: 'poly', name: 'Angles: an exterior angle of a triangle',
    re: /^One exterior angle of a triangle is (\d+)°\. One of its two opposite interior angles is (\d+)°\. Find the other opposite interior angle\.$/i,
    get: function (m) { return N(m[1]) > N(m[2]) ? { e: N(m[1]), a: N(m[2]) } : null; },
    gen: function () { var a = ri(15, 40); return { e: a + ri(15, 60), a: a }; },
    text: function (v) { return 'One exterior angle of a triangle is ' + v.e + '°. One of its two opposite interior angles is ' + v.a + '°. Find the other opposite interior angle.'; },
    ask: 'Find the angle (°).', facts: '<b>Exterior angle theorem:</b> an exterior angle equals the sum of the two opposite interior angles.',
    solve: function (v) { var o = v.e - v.a; return { given: ['exterior angle ' + v.e + '°', 'one opposite interior angle ' + v.a + '°'],
      steps: [C('The exterior angle equals', 'the exterior angle theorem', ['the sum of the two opposite interior angles', 'the third interior angle'], 'the sum of the two opposite interior angles', 'Exterior = the two interior angles NOT next to it, added.'), S('The other opposite angle (°)', v.e + ' − ' + v.a, o, nn(v.e) + ' − ' + nn(v.a) + '.')],
      final: nn(o) + '°.', work: W(nn(v.e) + ' = ' + nn(v.a) + ' + other.', 'Other = <b>' + nn(o) + '°</b>.'), ans: o }; } });
  tpl({ id: 'pg-quad', tool: 'poly', name: 'Angles: a quadrilateral with x, 2x and x + k',
    re: /^A quadrilateral has angles x°, 2x°, \(x \+ (\d+)\)°, and \((\d+)\)°\. Find x\.$/i,
    get: function (m) { return { k: N(m[1]), c: N(m[2]) }; },
    gen: function () { return { k: ri(1, 9), c: ri(90, 160) }; },
    text: function (v) { return 'A quadrilateral has angles x°, 2x°, (x + ' + v.k + ')°, and (' + v.c + ')°. Find x.'; },
    ask: 'Find x.', facts: '<b>Angles of a quadrilateral add to 360°.</b> Collect the x terms, then solve.',
    solve: function (v) { var rhs = 360 - v.k - v.c, x = rhs / 4; return { given: ['x, 2x, x + ' + v.k + ', ' + v.c, 'they add to 360°'],
      steps: [S('The number of x’s', 'x + 2x + x', 4, 'x + 2x + x = 4x.'), S('The numbers added: ' + v.k + ' + ' + v.c, 'the constants', v.k + v.c, nn(v.k) + ' + ' + nn(v.c) + '.'), S('4x =', '360 − ' + (v.k + v.c), rhs, '360 − ' + nn(v.k + v.c) + '.'), S('x', rhs + ' ÷ 4', x, nn(rhs) + ' ÷ 4.', 3)],
      final: 'x = ' + nn(x) + '.', work: W('4x + ' + nn(v.k + v.c) + ' = 360.', 'x = <b>' + nn(x) + '</b>.'), ans: x }; } });
  tpl({ id: 'pg-sum', tool: 'poly', name: 'Polygons: three more sides',
    re: /^A polygon has interior-angle sum (\d+)°\. Another polygon has (\d+) more sides\. Find the second polygon.s interior-angle sum, in degrees\.$/i,
    get: function (m) { return N(m[1]) % 180 === 0 ? { S: N(m[1]), k: N(m[2]) } : null; },
    gen: function () { return { S: 180 * ri(2, 12), k: ri(1, 6) }; },
    text: function (v) { return 'A polygon has interior-angle sum ' + v.S + '°. Another polygon has ' + v.k + ' more sides. Find the second polygon’s interior-angle sum, in degrees.'; },
    ask: 'Find the sum (°).', facts: '<b>Interior-angle sum</b> = (n − 2) × 180°. Each extra side adds 180°.',
    solve: function (v) { var t = v.S / 180, n = t + 2, S2 = (n + v.k - 2) * 180; return { given: ['sum ' + v.S + '°', 'another polygon with ' + v.k + ' more sides'],
      steps: [S('n − 2 for the first polygon', v.S + ' ÷ 180', t, nn(v.S) + ' ÷ 180.'), S('The first polygon’s sides n', t + ' + 2', n, nn(t) + ' + 2.'), S('The second polygon’s sides', n + ' + ' + v.k, n + v.k, nn(n) + ' + ' + nn(v.k) + '.'), S('The second polygon’s angle sum (°)', '(sides − 2) × 180', S2, nn(n + v.k - 2) + ' × 180.')],
      final: nn(S2) + '°.', work: W('n = ' + nn(n) + ', second has ' + nn(n + v.k) + ' sides.', 'Sum = ' + nn(n + v.k - 2) + ' × 180 = <b>' + nn(S2) + '°</b>.'), ans: S2 }; } });
  tpl({ id: 'pg-bis', tool: 'poly', name: 'Angles: an isosceles triangle and a bisector',
    re: /^In triangle ABC, AB = AC\. The angle bisector from A divides angle A into two angles of (\d+)° each\. Find angle B\.$/i,
    get: function (m) { return { h: N(m[1]) }; },
    gen: function () { return { h: ri(10, 40) }; },
    text: function (v) { return 'In triangle ABC, AB = AC. The angle bisector from A divides angle A into two angles of ' + v.h + '° each. Find angle B.'; },
    ask: 'Find angle B (°).', facts: '<b>Isosceles triangle:</b> equal sides AB = AC mean equal base angles B = C. A bisector splits angle A into two equal halves.',
    solve: function (v) { var A = 2 * v.h, B = (180 - A) / 2; return { given: ['AB = AC', 'the bisector gives two angles of ' + v.h + '°', 'find B'],
      steps: [S('Angle A (°)', '2 × ' + v.h, A, 'Two halves of ' + nn(v.h) + '°.'), S('B + C (°)', '180 − ' + A, 180 - A, nn(180) + ' − ' + nn(A) + '.'), S('B (°)', 'B = C, so halve it', B, nn(180 - A) + ' ÷ 2.')],
      final: 'Angle B = ' + nn(B) + '°.', work: W('A = ' + nn(A) + '; B = C = (180 − ' + nn(A) + ') ÷ 2.', 'B = <b>' + nn(B) + '°</b>.'), ans: B }; } });
  tpl({ id: 'pg-vext', tool: 'poly', name: 'Angles: the exterior angle at the vertex',
    re: /^An isosceles triangle has equal base angles\. The exterior angle at the vertex between the equal sides is (\d+)°\. Find either base angle\.$/i,
    get: function (m) { return { e: N(m[1]) }; },
    gen: function () { return { e: 2 * ri(20, 60) }; },
    text: function (v) { return 'An isosceles triangle has equal base angles. The exterior angle at the vertex between the equal sides is ' + v.e + '°. Find either base angle.'; },
    ask: 'Find a base angle (°).', facts: '<b>The exterior angle equals the two opposite interior angles</b> (the two base angles), and they are equal.',
    solve: function (v) { var b = v.e / 2; return { given: ['exterior angle at the apex ' + v.e + '°', 'equal base angles'],
      steps: [S('The two base angles together (°)', 'equal to the exterior angle', v.e, 'Exterior angle theorem: ' + nn(v.e) + '°.'), S('One base angle (°)', v.e + ' ÷ 2', b, nn(v.e) + ' ÷ 2.', 3)],
      final: nn(b) + '°.', work: W('Base + base = ' + nn(v.e) + '°.', 'Each = <b>' + nn(b) + '°</b>.'), ans: b }; } });
  tpl({ id: 'pg-extdiff', tool: 'poly', name: 'Angles: exterior minus interior at a base vertex',
    re: /^An isosceles triangle has vertex angle (\d+)°\. Find how much larger an exterior angle at a base vertex is than either interior base angle\.$/i,
    get: function (m) { return { v: N(m[1]) }; },
    gen: function () { return { v: ri(20, 80) }; },
    text: function (v) { return 'An isosceles triangle has vertex angle ' + v.v + '°. Find how much larger an exterior angle at a base vertex is than either interior base angle.'; },
    ask: 'Find the difference (°).', facts: '<b>Exterior = 180° − interior.</b> Then exterior − interior = 180° − 2 × interior, and 2 × base = 180° − vertex.',
    solve: function (v) { var b = (180 - v.v) / 2, e = 180 - b; return { given: ['vertex angle ' + v.v + '°', 'exterior angle at a base vertex minus the base angle'],
      steps: [S('The base angle (°)', '(180 − ' + v.v + ') ÷ 2', b, nn(180 - v.v) + ' ÷ 2.', 3), S('The exterior angle at a base vertex (°)', '180 − ' + nn(b), e, 'Straight line: 180° − base angle.', 3), S('How much larger (°)', 'exterior − base', e - b, nn(e) + ' − ' + nn(b) + '.', 3)],
      final: nn(e - b) + '°.', work: W('Base = ' + nn(b) + ', exterior = ' + nn(e) + '.', 'Difference = <b>' + nn(e - b) + '°</b> (the vertex angle).'), ans: e - b }; } });
  tpl({ id: 'pg-extb', tool: 'poly', name: 'Angles: the exterior angle at B',
    re: /^AB = AC in triangle ABC\. The exterior angle at B is (\d+)°\. Find the interior angle at A\.$/i,
    get: function (m) { return { e: N(m[1]) }; },
    gen: function () { return { e: ri(100, 170) }; },
    text: function (v) { return 'AB = AC in triangle ABC. The exterior angle at B is ' + v.e + '°. Find the interior angle at A.'; },
    ask: 'Find angle A (°).', facts: '<b>Exterior at B</b> + interior B = 180°. AB = AC makes B = C. Then A = 180° − 2B.',
    solve: function (v) { var B = 180 - v.e, A = 180 - 2 * B; return { given: ['AB = AC', 'exterior angle at B = ' + v.e + '°', 'angle A'],
      steps: [S('Interior angle B (°)', '180 − ' + v.e, B, 'A straight line: 180° − ' + nn(v.e) + '°.'), S('Angle C (°)', 'AB = AC so B = C', B, 'Equal sides, equal base angles.'), S('Angle A (°)', '180 − ' + B + ' − ' + B, A, nn(180) + ' − ' + nn(2 * B) + '.')],
      final: 'Angle A = ' + nn(A) + '°.', work: W('B = C = ' + nn(B) + '°.', 'A = 180 − ' + nn(2 * B) + ' = <b>' + nn(A) + '°</b>.'), ans: A }; } });
  tpl({ id: 'pg-walk', tool: 'poly', name: 'Polygons: the total turn at some vertices',
    re: new RegExp('^A walker follows the boundary of a regular (\\d+)-sided polygon\\. At each vertex the walker turns through the exterior angle\\. What total turn, in degrees, is made at (\\d+) consecutive vertices\\?$', 'i'),
    get: function (m) { return { n: N(m[1]), k: N(m[2]) }; },
    gen: function () { return { n: ri(5, 15), k: ri(2, 4) }; },
    text: function (v) { return 'A walker follows the boundary of a regular ' + v.n + '-sided polygon. At each vertex the walker turns through the exterior angle. What total turn, in degrees, is made at ' + v.k + ' consecutive vertices?'; },
    ask: 'Find the total turn (°).', facts: '<b>Exterior angles add to 360°</b>, so each of the n equal exterior angles is 360° ÷ n.',
    solve: function (v) { var e = 360 / v.n, T = e * v.k; return { given: ['a regular ' + v.n + '-gon', 'the turn at each vertex is the exterior angle', 'the total turn at ' + v.k + ' vertices'],
      steps: [S('One exterior angle (°)', '360 ÷ ' + v.n, e, '360° ÷ ' + nn(v.n) + '.', 4), S('The turn at ' + v.k + ' vertices (°)', v.k + ' × ' + nn(Math.round(e * 1e4) / 1e4), T, nn(v.k) + ' × ' + nn(Math.round(e * 1e4) / 1e4) + '.', 3)],
      final: nn(Math.round(T * 1e4) / 1e4) + '°.', work: W('Exterior angle = 360 ÷ ' + nn(v.n) + ' = ' + nn(e) + '°.', 'Total = ' + nn(v.k) + ' × ' + nn(e) + ' = <b>' + nn(Math.round(T * 1e4) / 1e4) + '°</b>.'), ans: T }; } });
  tpl({ id: 'pg-diag', tool: 'poly', name: 'Polygons: diagonals from one vertex',
    re: /^Drawing diagonals from one vertex splits a convex polygon into (\d+) triangles\. How many diagonals were drawn from that vertex\?$/i,
    get: function (m) { return { t: N(m[1]) }; },
    gen: function () { return { t: ri(2, 12) }; },
    text: function (v) { return 'Drawing diagonals from one vertex splits a convex polygon into ' + v.t + ' triangles. How many diagonals were drawn from that vertex?'; },
    ask: 'How many diagonals?', facts: '<b>An n-sided polygon</b> splits into n − 2 triangles using n − 3 diagonals from one vertex.',
    solve: function (v) { var n = v.t + 2; return { given: [v.t + ' triangles', 'diagonals from one vertex'],
      steps: [S('The number of sides n', v.t + ' + 2', n, 'triangles = n − 2.'), S('The diagonals from one vertex', n + ' − 3', n - 3, 'A vertex cannot join itself or its two neighbours: n − 3.')],
      final: nn(n - 3) + ' diagonals.', work: W('n = ' + nn(n) + '.', 'Diagonals = ' + nn(n) + ' − 3 = <b>' + nn(n - 3) + '</b>.'), ans: n - 3 }; } });
  tpl({ id: 'pg-opp', tool: 'poly', name: 'Angles: opposite angles x and 3x',
    re: /^In a quadrilateral, two opposite angles are x° and 3x°\. The other two angles total (\d+)°\. Find the larger of the first pair\.$/i,
    get: function (m) { return { t: N(m[1]) }; },
    gen: function () { return { t: ri(200, 300) }; },
    text: function (v) { return 'In a quadrilateral, two opposite angles are x° and 3x°. The other two angles total ' + v.t + '°. Find the larger of the first pair.'; },
    ask: 'Find the larger angle (°).', facts: '<b>Four angles add to 360°.</b> The first pair add to 360° minus the other two.',
    solve: function (v) { var s = 360 - v.t, x = s / 4; return { given: ['x and 3x are opposite angles', 'the other two total ' + v.t + '°', 'the larger of x and 3x'],
      steps: [S('x + 3x (°)', '360 − ' + v.t, s, '360° − ' + nn(v.t) + '°.'), S('x (°)', s + ' ÷ 4', x, '4x = ' + nn(s) + '.', 3), S('The larger angle 3x (°)', '3 × ' + nn(x), 3 * x, '3 × ' + nn(x) + '.', 3)],
      final: nn(3 * x) + '°.', work: W('4x = ' + nn(s) + ', x = ' + nn(x) + '.', '3x = <b>' + nn(3 * x) + '°</b>.'), ans: 3 * x }; } });
  tpl({ id: 'pg-omit', tool: 'poly', name: 'Polygons: angles left after two are omitted',
    re: /^A regular polygon has (\d+) sides\. Two of its interior angles are omitted from a list\. Find the sum, in degrees, of all the remaining interior angles\.$/i,
    get: function (m) { return { n: N(m[1]) }; },
    gen: function () { return { n: ri(5, 12) }; },
    text: function (v) { return 'A regular polygon has ' + v.n + ' sides. Two of its interior angles are omitted from a list. Find the sum, in degrees, of all the remaining interior angles.'; },
    ask: 'Find the sum (°).', facts: '<b>Angle sum</b> = (n − 2) × 180°. In a regular polygon each interior angle = angle sum ÷ n. Take two of them away.',
    solve: function (v) { var S1 = (v.n - 2) * 180, one = S1 / v.n, R = S1 - 2 * one; return { given: ['a regular ' + v.n + '-gon', 'two interior angles omitted', 'the sum of the rest'],
      steps: [S('The sum of all interior angles (°)', '(' + v.n + ' − 2) × 180', S1, nn(v.n - 2) + ' × 180.'), S('One interior angle (°)', S1 + ' ÷ ' + v.n, one, nn(S1) + ' ÷ ' + nn(v.n) + '.', 3), S('The sum of the remaining angles (°)', S1 + ' − 2 × ' + nn(one), R, nn(S1) + ' − ' + nn(2 * one) + '.', 3)],
      final: nn(R) + '°.', work: W('Sum = ' + nn(S1) + '; each = ' + nn(one) + '.', 'Remaining = ' + nn(S1) + ' − ' + nn(2 * one) + ' = <b>' + nn(R) + '°</b>.'), ans: R }; } });

  tpl({ id: 'st-xmean', tool: 'stat', name: 'Mean: the unknown frequency from the exact mean',
    re: /^A frequency table has score (\d+) with frequency (\d+), and score (\d+) with unknown frequency x\. The exact mean is (\d+)\/(\d+)\. Find x\.$/i,
    get: function (m) { var s1 = N(m[1]), f1 = N(m[2]), s2 = N(m[3]), p = N(m[4]), q = N(m[5]), den = q * s2 - p; return den !== 0 && (p * f1 - q * s1 * f1) / den > 0 ? { s1: s1, f1: f1, s2: s2, p: p, q: q } : null; },
    gen: function () { var s1 = ri(1, 4), s2 = s1 + ri(1, 4), f1 = ri(1, 5), x = ri(1, 6), T = f1 + x, tot = s1 * f1 + s2 * x; return { s1: s1, f1: f1, s2: s2, p: tot, q: T }; },
    text: function (v) { return 'A frequency table has score ' + v.s1 + ' with frequency ' + v.f1 + ', and score ' + v.s2 + ' with unknown frequency x. The exact mean is ' + v.p + '/' + v.q + '. Find x.'; },
    ask: 'Find x.', facts: '<b>Mean = total ÷ frequency.</b> Total of the scores = Σ(score × frequency). Set up (s₁f₁ + s₂x) ÷ (f₁ + x) = mean and solve.',
    solve: function (v) { var x = (v.p * v.f1 - v.q * v.s1 * v.f1) / (v.q * v.s2 - v.p), mean = v.p / v.q; return { given: ['score ' + v.s1 + ' × ' + v.f1, 'score ' + v.s2 + ' × x', 'the mean is ' + v.p + '/' + v.q],
      steps: [S('The mean as a number', v.p + ' ÷ ' + v.q, mean, nn(v.p) + '/' + nn(v.q) + '.', 4), S('The coefficient of x in (' + v.s1 * v.f1 + ' + ' + v.s2 + 'x) − mean × (' + v.f1 + ' + x) = 0', v.s2 + ' − ' + nn(Math.round(mean * 1e4) / 1e4), v.s2 - mean, 'Multiply out: ' + nn(v.s1 * v.f1) + ' + ' + nn(v.s2) + 'x = mean × ' + nn(v.f1) + ' + mean × x.', 4), S('The number term: ' + v.f1 + ' × mean − ' + v.s1 * v.f1, 'move across', v.f1 * mean - v.s1 * v.f1, nn(v.f1) + ' × ' + nn(Math.round(mean * 1e4) / 1e4) + ' − ' + nn(v.s1 * v.f1) + '.', 4), S('x', 'divide', x, 'x = ' + nn(Math.round((v.f1 * mean - v.s1 * v.f1) * 1e4) / 1e4) + ' ÷ ' + nn(Math.round((v.s2 - mean) * 1e4) / 1e4) + '.', 3)],
      final: 'x = ' + nn(x) + '.', work: W('(' + nn(v.s1 * v.f1) + ' + ' + nn(v.s2) + 'x) ÷ (' + nn(v.f1) + ' + x) = ' + nn(v.p) + '/' + nn(v.q) + '.', 'x = <b>' + nn(x) + '</b>.'), ans: x }; } });
  tpl({ id: 'st-fix', tool: 'stat', name: 'Mean: correct a recorded score',
    re: /^A score table records (\d+) students scoring (\d+) and (\d+) students scoring (\d+)\. One score recorded as (\d+) should have been (\d+)\. Find the corrected total of all the scores\.$/i,
    get: function (m) { return { f1: N(m[1]), s1: N(m[2]), f2: N(m[3]), s2: N(m[4]), a: N(m[5]), b: N(m[6]) }; },
    gen: function () { var s1 = ri(1, 4), s2 = s1 + ri(1, 5); return { f1: ri(2, 6), s1: s1, f2: ri(2, 6), s2: s2, a: s1, b: s2 }; },
    text: function (v) { return 'A score table records ' + v.f1 + ' students scoring ' + v.s1 + ' and ' + v.f2 + ' students scoring ' + v.s2 + '. One score recorded as ' + v.a + ' should have been ' + v.b + '. Find the corrected total of all the scores.'; },
    ask: 'Find the corrected total.', facts: '<b>Total = Σ(score × frequency).</b> Correcting one score changes the total by (correct − recorded).',
    solve: function (v) { var t1 = v.f1 * v.s1, t2 = v.f2 * v.s2, T = t1 + t2, adj = v.b - v.a; return { given: [v.f1 + ' students scored ' + v.s1 + ', ' + v.f2 + ' scored ' + v.s2, 'one ' + v.a + ' should be ' + v.b],
      steps: [S('Total from the first group', v.f1 + ' × ' + v.s1, t1, nn(v.f1) + ' × ' + nn(v.s1) + '.'), S('Total from the second group', v.f2 + ' × ' + v.s2, t2, nn(v.f2) + ' × ' + nn(v.s2) + '.'), S('The change from the correction', v.b + ' − ' + v.a, adj, nn(v.b) + ' − ' + nn(v.a) + '.'), S('The corrected total', t1 + ' + ' + t2 + ' + ' + adj, T + adj, nn(T) + ' + ' + nn(adj) + '.')],
      final: nn(T + adj) + '.', work: W('Recorded total = ' + nn(T) + '.', 'Corrected = ' + nn(T) + ' + ' + nn(adj) + ' = <b>' + nn(T + adj) + '</b>.'), ans: T + adj }; } });
  tpl({ id: 'st-mid', tool: 'stat', name: 'Grouped data: estimate the mean',
    re: /^Grouped data have intervals (\d+) ≤ x < (\d+), (\d+) ≤ x < (\d+), and (\d+) ≤ x < (\d+), with frequencies (\d+), (\d+), (\d+)\. Estimate the mean using class midpoints\.$/i,
    get: function (m) { return { b: [N(m[1]), N(m[2]), N(m[4]), N(m[6])], f: [N(m[7]), N(m[8]), N(m[9])] }; },
    gen: function () { var w = ri(2, 8); return { b: [0, w, 2 * w, 3 * w], f: [ri(1, 6), ri(1, 6), ri(1, 6)] }; },
    text: function (v) { return 'Grouped data have intervals ' + v.b[0] + ' ≤ x < ' + v.b[1] + ', ' + v.b[1] + ' ≤ x < ' + v.b[2] + ', and ' + v.b[2] + ' ≤ x < ' + v.b[3] + ', with frequencies ' + v.f.join(', ') + '. Estimate the mean using class midpoints.'; },
    ask: 'Estimate the mean.', facts: '<b>Estimated mean</b> = Σ(midpoint × frequency) ÷ Σ(frequency). A midpoint is halfway between the class boundaries.',
    solve: function (v) { var mid = [0, 1, 2].map(function (i) { return (v.b[i] + v.b[i + 1]) / 2; }), pr = mid.map(function (m, i) { return m * v.f[i]; }), T = pr[0] + pr[1] + pr[2], n = v.f[0] + v.f[1] + v.f[2]; return { given: ['classes ' + v.b[0] + '–' + v.b[1] + ', ' + v.b[1] + '–' + v.b[2] + ', ' + v.b[2] + '–' + v.b[3], 'frequencies ' + v.f.join(', ')],
      steps: [S('The three midpoints added', mid.join(' + '), mid[0] + mid[1] + mid[2], 'Midpoints: ' + mid.join(', ') + '.'), S('Σ(midpoint × frequency)', pr.join(' + '), T, nn(mid[0]) + '×' + nn(v.f[0]) + ' + ' + nn(mid[1]) + '×' + nn(v.f[1]) + ' + ' + nn(mid[2]) + '×' + nn(v.f[2]) + '.'), S('The total frequency', v.f.join(' + '), n, 'Add the frequencies.'), S('The estimated mean', T + ' ÷ ' + n, T / n, nn(T) + ' ÷ ' + nn(n) + '.', 3)],
      final: 'The estimated mean is ' + nn(T / n) + '.', work: W('Midpoints ' + mid.join(', ') + '; total ' + nn(T) + ', n = ' + nn(n) + '.', 'Mean ≈ <b>' + nn(T / n) + '</b>.'), ans: T / n }; } });
  tpl({ id: 'st-pct', tool: 'stat', name: 'Grouped data: the percentage in the upper classes',
    re: new RegExp('^A grouped table has (\\d+) ≤ x < (\\d+): (\\d+) values; (\\d+) ≤ x < (\\d+): (\\d+) values; (\\d+) ≤ x < (\\d+): (\\d+) values\\. What percentage have x ≥ (\\d+)\\? Give your answer to 3 significant figures\\.$', 'i'),
    get: function (m) { return N(m[10]) === N(m[4]) ? { f: [N(m[3]), N(m[6]), N(m[9])], b: [N(m[1]), N(m[4]), N(m[7]), N(m[8])] } : null; },
    gen: function () { return { f: [ri(1, 8), ri(1, 8), ri(1, 8)], b: [0, 10, 20, 30] }; },
    text: function (v) { return 'A grouped table has ' + v.b[0] + ' ≤ x < ' + v.b[1] + ': ' + v.f[0] + ' values; ' + v.b[1] + ' ≤ x < ' + v.b[2] + ': ' + v.f[1] + ' values; ' + v.b[2] + ' ≤ x < ' + v.b[3] + ': ' + v.f[2] + ' values. What percentage have x ≥ ' + v.b[1] + '? Give your answer to 3 significant figures.'; },
    ask: 'Find the percentage.', facts: '<b>Percentage</b> = number in the classes ÷ total × 100. x ≥ 10 means every class from 10 upwards.',
    solve: function (v) { var n = v.f[0] + v.f[1] + v.f[2], up = v.f[1] + v.f[2], p = up / n * 100; return { given: ['frequencies ' + v.f.join(', '), 'x ≥ ' + v.b[1]],
      steps: [S('The total number of values', v.f.join(' + '), n, 'Add all three.'), S('How many have x ≥ ' + v.b[1], v.f[1] + ' + ' + v.f[2], up, 'The 2nd and 3rd classes.'), S('The percentage (3 s.f.)', up + ' ÷ ' + n + ' × 100', p, nn(up) + ' ÷ ' + nn(n) + ' × 100.', 1)],
      final: nn(Math.round(p * 10) / 10) + '%.', work: W('Total ' + nn(n) + '; at least ' + nn(v.b[1]) + ': ' + nn(up) + '.', 'Percentage = ' + nn(up) + '/' + nn(n) + ' × 100 = <b>' + nn(Math.round(p * 10) / 10) + '%</b>.'), ans: p }; } });
  tpl({ id: 'st-pie', tool: 'stat', name: 'Pie chart: a quarter of all pupils',
    re: /^In a pie chart, a sector of (\d+)° represents (\d+) pupils\. Another category is exactly one-quarter of all pupils\. How many pupils are in that other category\?$/i,
    get: function (m) { return { a: N(m[1]), n: N(m[2]) }; },
    gen: function () { var a = pick([30, 45, 60, 36, 40]); return { a: a, n: ri(2, 12) }; },
    text: function (v) { return 'In a pie chart, a sector of ' + v.a + '° represents ' + v.n + ' pupils. Another category is exactly one-quarter of all pupils. How many pupils are in that other category?'; },
    ask: 'How many pupils?', facts: '<b>The whole circle is 360°</b> and stands for all the pupils. Find how many pupils per degree (or how many sectors of this size fit in the circle).',
    solve: function (v) { var k = 360 / v.a, T = k * v.n, q = T / 4; return { given: [v.a + '° stands for ' + v.n + ' pupils', 'another category is one quarter of all pupils'],
      steps: [S('How many sectors of ' + v.a + '° make 360°', '360 ÷ ' + v.a, k, '360 ÷ ' + nn(v.a) + '.', 3), S('All the pupils', k + ' × ' + v.n, T, nn(k) + ' × ' + nn(v.n) + '.', 3), S('A quarter of all the pupils', T + ' ÷ 4', q, nn(T) + ' ÷ 4.', 3)],
      final: nn(q) + ' pupils.', work: W('Total = ' + nn(k) + ' × ' + nn(v.n) + ' = ' + nn(T) + '.', 'Quarter = <b>' + nn(q) + '</b>.'), ans: q }; } });
  tpl({ id: 'st-pict', tool: 'stat', name: 'Pictogram: full and half symbols',
    re: /^In a pictogram, each full symbol represents (\d+) books and a half-symbol represents half as many\. Class A has (\d+) full symbols and a half-symbol; class B has (\d+) full symbols\. How many more books does A have\?$/i,
    get: function (m) { return { k: N(m[1]), a: N(m[2]), b: N(m[3]) }; },
    gen: function () { return { k: 2 * ri(1, 5), a: ri(2, 6), b: ri(1, 5) }; },
    text: function (v) { return 'In a pictogram, each full symbol represents ' + v.k + ' books and a half-symbol represents half as many. Class A has ' + v.a + ' full symbols and a half-symbol; class B has ' + v.b + ' full symbols. How many more books does A have?'; },
    ask: 'How many more books?', facts: '<b>Books = symbols × key.</b> A half-symbol is worth half the key.',
    solve: function (v) { var A = v.a * v.k + v.k / 2, B = v.b * v.k; return { given: ['full symbol = ' + v.k + ' books, half = ' + v.k / 2, 'A: ' + v.a + ' full + 1 half', 'B: ' + v.b + ' full'],
      steps: [S('Class A’s books', v.a + ' × ' + v.k + ' + ' + v.k / 2, A, nn(v.a * v.k) + ' + ' + nn(v.k / 2) + '.'), S('Class B’s books', v.b + ' × ' + v.k, B, nn(v.b) + ' × ' + nn(v.k) + '.'), S('How many more A has', A + ' − ' + B, A - B, nn(A) + ' − ' + nn(B) + '.')],
      final: nn(A - B) + ' more books.', work: W('A = ' + nn(A) + ', B = ' + nn(B) + '.', 'Difference = <b>' + nn(A - B) + '</b>.'), ans: A - B }; } });
  tpl({ id: 'st-pict2', tool: 'stat', name: 'Pictograms with different keys',
    re: /^Two pictograms use different keys\. Chart A shows (\d+) symbols, each worth (\d+) items\. Chart B shows (\d+) symbols, each worth (\d+) items\. Find the actual total in A minus the actual total in B\.$/i,
    get: function (m) { return { a: N(m[1]), ka: N(m[2]), b: N(m[3]), kb: N(m[4]) }; },
    gen: function () { return { a: ri(1, 6), ka: ri(2, 6), b: ri(1, 6), kb: ri(2, 6) }; },
    text: function (v) { return 'Two pictograms use different keys. Chart A shows ' + v.a + ' symbols, each worth ' + v.ka + ' items. Chart B shows ' + v.b + ' symbols, each worth ' + v.kb + ' items. Find the actual total in A minus the actual total in B.'; },
    ask: 'Find A − B.', facts: '<b>Always use each chart’s own key:</b> total = number of symbols × value of one symbol.',
    solve: function (v) { var A = v.a * v.ka, B = v.b * v.kb; return { given: ['A: ' + v.a + ' × ' + v.ka, 'B: ' + v.b + ' × ' + v.kb],
      steps: [S('The total in chart A', v.a + ' × ' + v.ka, A, nn(v.a) + ' × ' + nn(v.ka) + '.'), S('The total in chart B', v.b + ' × ' + v.kb, B, nn(v.b) + ' × ' + nn(v.kb) + '.'), S('A minus B', A + ' − ' + B, A - B, nn(A) + ' − ' + nn(B) + '.')],
      final: nn(A - B) + '.', work: W('A = ' + nn(A) + ', B = ' + nn(B) + '.', 'A − B = <b>' + nn(A - B) + '</b>.'), ans: A - B }; } });

  var SUBS = { '₀': 0, '₁': 1, '₂': 2, '₃': 3, '₄': 4, '₅': 5, '₆': 6, '₇': 7, '₈': 8, '₉': 9 };
  function subNum(s) { var n = 0; for (var i = 0; i < s.length; i++) n = n * 10 + (SUBS[s[i]] != null ? SUBS[s[i]] : +s[i]); return n; }
  function subTxt(n) { var m = '₀₁₂₃₄₅₆₇₈₉', s = '', d = String(n); for (var i = 0; i < d.length; i++) s += m[+d[i]]; return s; }
  var ORD = { 3: 'third', 6: 'sixth', 8: 'eighth', 12: 'twelfth' };
  tpl({ id: 'sq-start', tool: 'seq', name: 'Sequences: start and eighth term, find the twelfth',
    re: /^An arithmetic sequence starts at (\d+)\. Its eighth term is (\d+)\. Find its twelfth term\.$/i,
    get: function (m) { return { a: N(m[1]), t8: N(m[2]) }; },
    gen: function () { var a = ri(1, 9), d = ri(1, 6); return { a: a, t8: a + 7 * d }; },
    text: function (v) { return 'An arithmetic sequence starts at ' + v.a + '. Its eighth term is ' + v.t8 + '. Find its twelfth term.'; },
    ask: 'Find the twelfth term.', facts: '<b>Arithmetic sequence:</b> Tₙ = a + (n − 1)d. From the first to the eighth term there are 7 steps of d.',
    solve: function (v) { var d = (v.t8 - v.a) / 7, t12 = v.a + 11 * d; return { given: ['first term ' + v.a, 'eighth term ' + v.t8, 'the twelfth term'],
      steps: [S('The total increase from term 1 to term 8', v.t8 + ' − ' + v.a, v.t8 - v.a, nn(v.t8) + ' − ' + nn(v.a) + '.'), S('The common difference d', (v.t8 - v.a) + ' ÷ 7', d, 'There are 7 steps from term 1 to term 8.', 3), S('The twelfth term', v.a + ' + 11 × ' + nn(d), t12, 'From term 1 to term 12 there are 11 steps: ' + nn(v.a) + ' + 11 × ' + nn(d) + '.', 3)],
      final: 'T12 = ' + nn(t12) + '.', work: W('d = ' + nn(v.t8 - v.a) + ' ÷ 7 = ' + nn(d) + '.', 'T12 = ' + nn(v.a) + ' + 11 × ' + nn(d) + ' = <b>' + nn(t12) + '</b>.'), ans: t12 }; } });
  tpl({ id: 'sq-dec', tool: 'seq', name: 'Sequences: a decreasing sequence, an earlier term',
    re: /^The terms of an arithmetic sequence decrease by (\d+) each time\. Its sixth term is (\d+)\. Find its second term\.$/i,
    get: function (m) { return { d: N(m[1]), t6: N(m[2]) }; },
    gen: function () { return { d: ri(1, 9), t6: ri(10, 40) }; },
    text: function (v) { return 'The terms of an arithmetic sequence decrease by ' + v.d + ' each time. Its sixth term is ' + v.t6 + '. Find its second term.'; },
    ask: 'Find the second term.', facts: '<b>Going back</b> in a decreasing sequence means adding d. From term 2 to term 6 is 4 steps.',
    solve: function (v) { var t2 = v.t6 + 4 * v.d; return { given: ['decreases by ' + v.d + ' each time', 'sixth term ' + v.t6, 'the second term'],
      steps: [S('The number of steps from term 2 to term 6', '6 − 2', 4, 'Four steps.'), S('The total decrease over those steps', '4 × ' + v.d, 4 * v.d, '4 × ' + nn(v.d) + '.'), S('The second term', v.t6 + ' + ' + 4 * v.d, t2, 'Going back adds the decrease: ' + nn(v.t6) + ' + ' + nn(4 * v.d) + '.')],
      final: 'T2 = ' + nn(t2) + '.', work: W('T2 − 4d = T6, so T2 = ' + nn(v.t6) + ' + 4 × ' + nn(v.d) + '.', 'T2 = <b>' + nn(t2) + '</b>.'), ans: t2 }; } });
  tpl({ id: 'sq-nth', tool: 'seq', name: 'Sequences: Tn = an + b from two terms',
    re: /^An arithmetic sequence has T([₀-₉]+) = (\d+) and T([₀-₉]+) = (\d+)\. Write Tn = an \+ b, then enter the value of b\.$/i,
    get: function (m) { var i = subNum(m[1]), j = subNum(m[3]); return j !== i ? { i: i, ti: N(m[2]), j: j, tj: N(m[4]) } : null; },
    gen: function () { var i = ri(2, 5), j = i + ri(2, 6), a = ri(2, 6), b = ri(0, 8); return { i: i, ti: a * i + b, j: j, tj: a * j + b }; },
    text: function (v) { return 'An arithmetic sequence has T' + subTxt(v.i) + ' = ' + v.ti + ' and T' + subTxt(v.j) + ' = ' + v.tj + '. Write Tn = an + b, then enter the value of b.'; },
    ask: 'Find b.', facts: '<b>The coefficient a is the common difference.</b> Find it from the two terms, then use one term to find b.',
    solve: function (v) { var a = (v.tj - v.ti) / (v.j - v.i), b = v.ti - a * v.i; return { given: ['T' + v.i + ' = ' + v.ti, 'T' + v.j + ' = ' + v.tj, 'Tn = an + b'],
      steps: [S('The number of steps between them', v.j + ' − ' + v.i, v.j - v.i, nn(v.j) + ' − ' + nn(v.i) + '.'), S('a, the common difference', (v.tj - v.ti) + ' ÷ ' + (v.j - v.i), a, nn(v.tj - v.ti) + ' ÷ ' + nn(v.j - v.i) + '.', 3), S('b', v.ti + ' − ' + nn(a) + ' × ' + v.i, b, 'T' + nn(v.i) + ' = ' + nn(a) + ' × ' + nn(v.i) + ' + b = ' + nn(v.ti) + '.', 3)],
      final: 'Tn = ' + nn(a) + 'n + ' + nn(b) + ', so b = ' + nn(b) + '.', work: W('a = ' + nn(a) + '.', 'b = ' + nn(v.ti) + ' − ' + nn(a * v.i) + ' = <b>' + nn(b) + '</b>.'), ans: b }; } });
  tpl({ id: 'sq-strip', tool: 'seq', name: 'Sequences: the greatest stage a box allows',
    re: /^A growing tile strip uses (\d+) new tiles for each added stage\. There are (\d+) fixed end tiles, so stage n uses (\d+)n \+ (\d+) tiles\. A box contains (\d+) tiles\. What is the greatest complete stage that can be built using this box\?$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), T: N(m[5]) }; },
    gen: function () { var a = ri(2, 7), b = ri(1, 5); return { a: a, b: b, T: a * ri(3, 14) + b + ri(0, a - 1) }; },
    text: function (v) { return 'A growing tile strip uses ' + v.a + ' new tiles for each added stage. There are ' + v.b + ' fixed end tiles, so stage n uses ' + v.a + 'n + ' + v.b + ' tiles. A box contains ' + v.T + ' tiles. What is the greatest complete stage that can be built using this box?'; },
    ask: 'Find the greatest stage.', facts: '<b>Inequality:</b> the tiles needed an + b must not be more than the tiles in the box. Solve for n, then round DOWN to a whole stage.',
    solve: function (v) { var left = v.T - v.b, q = left / v.a, n = Math.floor(q + 1e-9); return { given: ['stage n uses ' + v.a + 'n + ' + v.b + ' tiles', 'a box of ' + v.T + ' tiles'],
      steps: [S('Tiles left after the fixed ones', v.T + ' − ' + v.b, left, nn(v.T) + ' − ' + nn(v.b) + '.'), S('n ≤', left + ' ÷ ' + v.a, q, nn(left) + ' ÷ ' + nn(v.a) + '.', 3), S('The greatest whole stage', 'round DOWN', n, 'You cannot build part of a stage.')],
      final: 'Stage ' + nn(n) + '.', work: W(nn(v.a) + 'n + ' + nn(v.b) + ' ≤ ' + nn(v.T) + ' gives n ≤ ' + nn(Math.round(q * 1000) / 1000) + '.', 'Greatest stage = <b>' + nn(n) + '</b>.'), ans: n }; } });
  tpl({ id: 'sq-chain', tool: 'seq', name: 'Sequences: sticks in a chain of polygons',
    re: /^A straight chain contains (\d+) identical (\d+)-sided polygons\. Each new polygon shares exactly one entire side with the previous polygon and has no other shared sides\. One stick forms each side\. How many sticks are needed\?$/i,
    get: function (m) { return { n: N(m[1]), s: N(m[2]) }; },
    gen: function () { return { n: ri(2, 9), s: ri(3, 8) }; },
    text: function (v) { return 'A straight chain contains ' + v.n + ' identical ' + v.s + '-sided polygons. Each new polygon shares exactly one entire side with the previous polygon and has no other shared sides. One stick forms each side. How many sticks are needed?'; },
    ask: 'How many sticks?', facts: '<b>The first polygon needs s sticks;</b> each new polygon shares one side, so it needs only s − 1 new sticks.',
    solve: function (v) { var add = v.s - 1, T = v.s + (v.n - 1) * add; return { given: [v.n + ' polygons with ' + v.s + ' sides', 'neighbours share one side'],
      steps: [S('Sticks for the first polygon', 'all its sides', v.s, nn(v.s) + '.'), S('New sticks for each extra polygon', v.s + ' − 1 (one side is shared)', add, nn(v.s) + ' − 1.'), S('The number of extra polygons', v.n + ' − 1', v.n - 1, nn(v.n) + ' − 1.'), S('The total sticks', v.s + ' + ' + (v.n - 1) + ' × ' + add, T, nn(v.s) + ' + ' + nn((v.n - 1) * add) + '.')],
      final: nn(T) + ' sticks.', work: W(nn(v.s) + ' + ' + nn(v.n - 1) + ' × ' + nn(add) + '.', 'Total = <b>' + nn(T) + '</b>.'), ans: T }; } });
  tpl({ id: 'sq-between', tool: 'seq', name: 'Sequences: how many terms lie between two numbers',
    re: /^For Tn = (\d+)n \+ (\d+), where n = 1,2,3,…, how many terms are strictly between (\d+) and (\d+)\?$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), lo: N(m[3]), hi: N(m[4]) }; },
    gen: function () { var a = ri(2, 9), b = ri(1, 9); return { a: a, b: b, lo: a * ri(3, 8) + b + ri(0, a - 1), hi: a * ri(12, 25) + b + ri(0, a - 1) }; },
    text: function (v) { return 'For Tn = ' + v.a + 'n + ' + v.b + ', where n = 1,2,3,…, how many terms are strictly between ' + v.lo + ' and ' + v.hi + '?'; },
    ask: 'How many terms?', facts: '<b>Solve for n:</b> lo < an + b < hi gives (lo − b) ÷ a < n < (hi − b) ÷ a. Count the whole numbers n in that range.',
    solve: function (v) { var l = (v.lo - v.b) / v.a, h = (v.hi - v.b) / v.a, first = Math.floor(l + 1e-9) + 1, last = Math.ceil(h - 1e-9) - 1, c = Math.max(0, last - first + 1); return { given: ['Tn = ' + v.a + 'n + ' + v.b, 'terms strictly between ' + v.lo + ' and ' + v.hi],
      steps: [S('n must be greater than', '(' + v.lo + ' − ' + v.b + ') ÷ ' + v.a, l, nn(v.lo - v.b) + ' ÷ ' + nn(v.a) + '.', 3), S('n must be less than', '(' + v.hi + ' − ' + v.b + ') ÷ ' + v.a, h, nn(v.hi - v.b) + ' ÷ ' + nn(v.a) + '.', 3), S('The smallest whole n', 'the next whole number above ' + nn(Math.round(l * 1000) / 1000), first, 'Strictly greater, so a whole number equal to it does not count.'), S('The largest whole n', 'the next whole number below ' + nn(Math.round(h * 1000) / 1000), last, 'Strictly less than.'), S('How many terms', last + ' − ' + first + ' + 1', c, nn(last) + ' − ' + nn(first) + ' + 1.')],
      final: nn(c) + ' terms.', work: W(nn(l) + ' < n < ' + nn(h) + ': n = ' + nn(first) + ' to ' + nn(last) + '.', '<b>' + nn(c) + '</b> terms.'), ans: c }; } });
  tpl({ id: 'sq-smallest', tool: 'seq', name: 'Sequences: the smallest term above a number',
    re: /^For Tn = (\d+)n \+ (\d+), find the smallest term that is greater than (\d+)\.$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), k: N(m[3]) }; },
    gen: function () { var a = ri(2, 9); return { a: a, b: ri(1, 9), k: ri(20, 90) }; },
    text: function (v) { return 'For Tn = ' + v.a + 'n + ' + v.b + ', find the smallest term that is greater than ' + v.k + '.'; },
    ask: 'Find the smallest term.', facts: '<b>Find n first:</b> an + b > k means n > (k − b) ÷ a. Take the next whole number, then work out that term.',
    solve: function (v) { var q = (v.k - v.b) / v.a, n = Math.floor(q + 1e-9) + 1, t = v.a * n + v.b; return { given: ['Tn = ' + v.a + 'n + ' + v.b, 'the smallest term greater than ' + v.k],
      steps: [S('n must be greater than', '(' + v.k + ' − ' + v.b + ') ÷ ' + v.a, q, nn(v.k - v.b) + ' ÷ ' + nn(v.a) + '.', 3), S('The smallest whole n', 'the next whole number above', n, 'Strictly greater than ' + nn(Math.round(q * 1000) / 1000) + '.'), S('That term', v.a + ' × ' + n + ' + ' + v.b, t, nn(v.a) + ' × ' + nn(n) + ' + ' + nn(v.b) + '.')],
      final: nn(t) + '.', work: W('n > ' + nn(Math.round(q * 1000) / 1000) + ' so n = ' + nn(n) + '.', 'T' + nn(n) + ' = <b>' + nn(t) + '</b>.'), ans: t }; } });

  tpl({ id: 'ar-para', tool: 'area', name: 'Area: a parallelogram’s height',
    re: /^A parallelogram has perimeter (\d+) cm\. One sloping side is (\d+) cm and the base is the other side\. Its area is (\d+) cm²\. Find the perpendicular height to the base\.$/i,
    get: function (m) { return N(m[1]) / 2 > N(m[2]) ? { P: N(m[1]), s: N(m[2]), A: N(m[3]) } : null; },
    gen: function () { var b = ri(4, 12), s = ri(3, 9); return { P: 2 * (b + s), s: s, A: b * ri(2, 8) }; },
    text: function (v) { return 'A parallelogram has perimeter ' + v.P + ' cm. One sloping side is ' + v.s + ' cm and the base is the other side. Its area is ' + v.A + ' cm². Find the perpendicular height to the base.'; },
    ask: 'Find the height (cm).', facts: '<b>A parallelogram’s perimeter</b> is 2 × (base + sloping side). Area = base × perpendicular height.',
    solve: function (v) { var b = v.P / 2 - v.s, h = v.A / b; return { given: ['perimeter ' + v.P + ' cm', 'sloping side ' + v.s + ' cm', 'area ' + v.A + ' cm²'],
      steps: [S('Base + sloping side (cm)', v.P + ' ÷ 2', v.P / 2, nn(v.P) + ' ÷ 2.'), S('The base (cm)', v.P / 2 + ' − ' + v.s, b, nn(v.P / 2) + ' − ' + nn(v.s) + '.'), S('The perpendicular height (cm)', v.A + ' ÷ ' + b, h, 'area = base × height: ' + nn(v.A) + ' ÷ ' + nn(b) + '.', 3)],
      final: nn(h) + ' cm.', work: W('Base = ' + nn(b) + '.', 'Height = ' + nn(v.A) + ' ÷ ' + nn(b) + ' = <b>' + nn(h) + ' cm</b>.'), ans: h }; } });
  tpl({ id: 'ar-trap', tool: 'area', name: 'Area: the other parallel side of a trapezium',
    re: /^A trapezium has area (\d+(?:\.\d+)?) cm², perpendicular height (\d+) cm and one parallel side (\d+) cm long\. Find the other parallel side\.$/i,
    get: function (m) { return 2 * N(m[1]) / N(m[2]) > N(m[3]) ? { A: N(m[1]), h: N(m[2]), a: N(m[3]) } : null; },
    gen: function () { var h = ri(2, 9), a = ri(3, 12), b = ri(3, 14); return { A: (a + b) * h / 2, h: h, a: a }; },
    text: function (v) { return 'A trapezium has area ' + nn(v.A) + ' cm², perpendicular height ' + v.h + ' cm and one parallel side ' + v.a + ' cm long. Find the other parallel side.'; },
    ask: 'Find the other side (cm).', facts: '<b>Trapezium area</b> = ½ (a + b) h, so a + b = 2 × area ÷ h.',
    solve: function (v) { var s = 2 * v.A / v.h, b = s - v.a; return { given: ['area ' + v.A + ', height ' + v.h, 'one parallel side ' + v.a],
      steps: [S('a + b (cm)', '2 × ' + v.A + ' ÷ ' + v.h, s, 'A = ½(a + b)h gives a + b = 2A ÷ h = ' + nn(2 * v.A) + ' ÷ ' + nn(v.h) + '.', 3), S('The other parallel side (cm)', s + ' − ' + v.a, b, nn(s) + ' − ' + nn(v.a) + '.', 3)],
      final: nn(b) + ' cm.', work: W('a + b = ' + nn(s) + '.', 'b = ' + nn(s) + ' − ' + nn(v.a) + ' = <b>' + nn(b) + ' cm</b>.'), ans: b }; } });
  tpl({ id: 'ar-tiles', tool: 'area', name: 'Area: how many tiles cover a floor',
    re: /^A rectangular floor is (\d+) m by (\d+) m\. Each tile is (\d+) cm by (\d+) cm\. Ignoring cutting and waste, how many tiles cover the floor\?$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), c: N(m[3]), d: N(m[4]) }; },
    gen: function () { return { a: ri(2, 8), b: ri(2, 8), c: pick([20, 25, 40, 50]), d: pick([20, 25, 40, 50]) }; },
    text: function (v) { return 'A rectangular floor is ' + v.a + ' m by ' + v.b + ' m. Each tile is ' + v.c + ' cm by ' + v.d + ' cm. Ignoring cutting and waste, how many tiles cover the floor?'; },
    ask: 'How many tiles?', facts: '<b>Use one unit:</b> convert metres to centimetres, then divide the floor area by the area of one tile.',
    solve: function (v) { var F = v.a * 100 * v.b * 100, t = v.c * v.d, n = F / t; return { given: ['floor ' + v.a + ' m × ' + v.b + ' m', 'tile ' + v.c + ' cm × ' + v.d + ' cm'],
      steps: [S('The floor area in cm²', '(' + v.a + ' × 100) × (' + v.b + ' × 100)', F, nn(v.a * 100) + ' × ' + nn(v.b * 100) + '.'), S('One tile’s area (cm²)', v.c + ' × ' + v.d, t, nn(v.c) + ' × ' + nn(v.d) + '.'), S('The number of tiles', F + ' ÷ ' + t, n, nn(F) + ' ÷ ' + nn(t) + '.', 3)],
      final: nn(n) + ' tiles.', work: W('Floor = ' + nn(F) + ' cm²; tile = ' + nn(t) + ' cm².', 'Tiles = <b>' + nn(n) + '</b>.'), ans: n }; } });
  tpl({ id: 'ar-hole', tool: 'area', name: 'Area: a board with a hole, in m²',
    re: /^A board has area (\d+) m²\. A hole of area (\d+) cm² is removed\. Find the remaining area in m²\. Give the exact decimal\.$/i,
    get: function (m) { return { A: N(m[1]), h: N(m[2]) }; },
    gen: function () { return { A: ri(1, 6), h: ri(1, 9) * 100 }; },
    text: function (v) { return 'A board has area ' + v.A + ' m². A hole of area ' + v.h + ' cm² is removed. Find the remaining area in m². Give the exact decimal.'; },
    ask: 'Find the remaining area (m²).', facts: '<b>1 m² = 10 000 cm².</b> Convert the hole to m² before subtracting.',
    solve: function (v) { var hm = v.h / 10000, R = v.A - hm; return { given: [v.A + ' m² board', 'a hole of ' + v.h + ' cm²'],
      steps: [S('The hole in m²', v.h + ' ÷ 10 000', hm, '1 m² = 10 000 cm².', 4), S('The remaining area (m²)', v.A + ' − ' + nn(hm), R, nn(v.A) + ' − ' + nn(hm) + '.', 4)],
      final: nn(R) + ' m².', work: W('Hole = ' + nn(hm) + ' m².', 'Remaining = <b>' + nn(R) + ' m²</b>.'), ans: R }; } });
  tpl({ id: 'ar-path', tool: 'area', name: 'Area: a path inside a garden',
    re: /^A rectangular garden is (\d+) m by (\d+) m\. A path (\d+) m wide runs all the way around the inside edge\. Find the area of the path\.$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), w: N(m[3]) }; },
    gen: function () { return { a: ri(8, 20), b: ri(6, 16), w: ri(1, 3) }; },
    text: function (v) { return 'A rectangular garden is ' + v.a + ' m by ' + v.b + ' m. A path ' + v.w + ' m wide runs all the way around the inside edge. Find the area of the path.'; },
    ask: 'Find the area of the path (m²).', facts: '<b>Path = whole garden − the inner rectangle.</b> The path takes a width w from BOTH ends of each side, so the inner rectangle is (a − 2w) by (b − 2w).',
    solve: function (v) { var all = v.a * v.b, ia = v.a - 2 * v.w, ib = v.b - 2 * v.w, inn = ia * ib; return { given: ['garden ' + v.a + ' × ' + v.b + ' m', 'path ' + v.w + ' m wide inside the edge'],
      steps: [S('The whole garden (m²)', v.a + ' × ' + v.b, all, nn(v.a) + ' × ' + nn(v.b) + '.'), S('The inner length (m)', v.a + ' − 2 × ' + v.w, ia, nn(v.a) + ' − ' + nn(2 * v.w) + '.'), S('The inner width (m)', v.b + ' − 2 × ' + v.w, ib, nn(v.b) + ' − ' + nn(2 * v.w) + '.'), S('The area of the path (m²)', all + ' − ' + ia + ' × ' + ib, all - inn, nn(all) + ' − ' + nn(inn) + '.')],
      final: nn(all - inn) + ' m².', work: W('Inner = ' + nn(ia) + ' × ' + nn(ib) + ' = ' + nn(inn) + '.', 'Path = ' + nn(all) + ' − ' + nn(inn) + ' = <b>' + nn(all - inn) + ' m²</b>.'), ans: all - inn }; } });

  tpl({ id: 'cn-third', tool: 'cons', name: 'Triangles: whole-number third sides',
    re: /^Two sides of a triangle measure (\d+) cm and (\d+) cm\. The third side is a whole number of centimetres\. How many possible lengths can it have\?$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]) }; },
    gen: function () { return { a: ri(2, 12), b: ri(2, 12) }; },
    text: function (v) { return 'Two sides of a triangle measure ' + v.a + ' cm and ' + v.b + ' cm. The third side is a whole number of centimetres. How many possible lengths can it have?'; },
    ask: 'How many lengths?', facts: '<b>Triangle inequality:</b> the third side must be longer than the difference and shorter than the sum of the other two.',
    solve: function (v) { var lo = Math.abs(v.a - v.b), hi = v.a + v.b, c = hi - lo - 1, xs = []; for (var i = lo + 1; i < hi; i++) xs.push(i); return { given: ['sides ' + v.a + ' and ' + v.b, 'the third side is a whole number'],
      steps: [S('The third side must be MORE than', '|' + v.a + ' − ' + v.b + '|', lo, 'The difference of the two given sides.'), S('The third side must be LESS than', v.a + ' + ' + v.b, hi, 'The sum of the two given sides.'), S('How many whole numbers lie strictly between ' + lo + ' and ' + hi, hi + ' − ' + lo + ' − 1', c, 'They are ' + xs.join(', ') + '.')],
      final: nn(c) + ' lengths.', work: W(nn(lo) + ' < x < ' + nn(hi) + ': ' + xs.join(', ') + '.', '<b>' + nn(c) + '</b> lengths.'), ans: c }; } });
  tpl({ id: 'cn-even', tool: 'cons', name: 'Triangles: even whole-number third sides',
    re: /^Two sides of a triangle are (\d+) cm and (\d+) cm\. Its third side must be a positive even whole number of centimetres\. How many choices satisfy the triangle inequality\?$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]) }; },
    gen: function () { return { a: ri(2, 12), b: ri(2, 12) }; },
    text: function (v) { return 'Two sides of a triangle are ' + v.a + ' cm and ' + v.b + ' cm. Its third side must be a positive even whole number of centimetres. How many choices satisfy the triangle inequality?'; },
    ask: 'How many choices?', facts: '<b>List the whole numbers between the difference and the sum, then keep only the even ones.</b>',
    solve: function (v) { var lo = Math.abs(v.a - v.b), hi = v.a + v.b, xs = [], ev = []; for (var i = lo + 1; i < hi; i++) { xs.push(i); if (i % 2 === 0 && i > 0) ev.push(i); } return { given: ['sides ' + v.a + ' and ' + v.b, 'the third side is even'],
      steps: [S('The third side must be MORE than', '|' + v.a + ' − ' + v.b + '|', lo, 'The difference.'), S('The third side must be LESS than', v.a + ' + ' + v.b, hi, 'The sum.'), S('How many whole numbers in between', hi + ' − ' + lo + ' − 1', xs.length, 'They are ' + xs.join(', ') + '.'), S('How many of those are even', 'count the even ones', ev.length, 'Even: ' + ev.join(', ') + '.')],
      final: nn(ev.length) + ' choices.', work: W('Possible: ' + xs.join(', ') + '.', 'Even: ' + ev.join(', ') + ' = <b>' + nn(ev.length) + '</b>.'), ans: ev.length }; } });
  tpl({ id: 'cn-ext', tool: 'cons', name: 'Angles: exterior minus interior at C',
    re: /^The interior angles A and B of a triangle are (\d+)° and (\d+)°\. Find the difference between the exterior angle adjacent to C and the interior angle C\. Give exterior minus interior, in degrees\.$/i,
    get: function (m) { return N(m[1]) + N(m[2]) < 180 ? { a: N(m[1]), b: N(m[2]) } : null; },
    gen: function () { return { a: ri(20, 70), b: ri(20, 70) }; },
    text: function (v) { return 'The interior angles A and B of a triangle are ' + v.a + '° and ' + v.b + '°. Find the difference between the exterior angle adjacent to C and the interior angle C. Give exterior minus interior, in degrees.'; },
    ask: 'Find exterior − interior (°).', facts: '<b>Exterior angle at C</b> = A + B (the two opposite interior angles), and the interior C = 180° − A − B.',
    solve: function (v) { var C = 180 - v.a - v.b, E = v.a + v.b; return { given: ['A = ' + v.a + '°, B = ' + v.b + '°', 'exterior at C minus interior C'],
      steps: [S('The interior angle C (°)', '180 − ' + v.a + ' − ' + v.b, C, nn(180) + ' − ' + nn(v.a + v.b) + '.'), S('The exterior angle at C (°)', '180 − C, or A + B', E, nn(v.a) + ' + ' + nn(v.b) + '.'), S('Exterior minus interior (°)', E + ' − ' + C, E - C, nn(E) + ' − ' + nn(C) + '.')],
      final: nn(E - C) + '°.', work: W('C = ' + nn(C) + '°, exterior = ' + nn(E) + '°.', 'Difference = <b>' + nn(E - C) + '°</b>.'), ans: E - C }; } });
  tpl({ id: 'cn-twice', tool: 'cons', name: 'Angles: B is twice A',
    re: /^In a triangle, angle B is twice angle A\. Angle C is (\d+)°\. Find angle B\.$/i,
    get: function (m) { return { C: N(m[1]) }; },
    gen: function () { return { C: ri(60, 150) }; },
    text: function (v) { return 'In a triangle, angle B is twice angle A. Angle C is ' + v.C + '°. Find angle B.'; },
    ask: 'Find angle B (°).', facts: '<b>Angles add to 180°:</b> A + 2A = 3A = 180° − C.',
    solve: function (v) { var s = 180 - v.C, A = s / 3, B = 2 * A; return { given: ['B = 2A', 'C = ' + v.C + '°', 'angle B'],
      steps: [S('A + B (°)', '180 − ' + v.C, s, nn(180) + ' − ' + nn(v.C) + '.'), S('A (°)', s + ' ÷ 3', A, 'A + 2A = 3A = ' + nn(s) + '.', 3), S('B (°)', '2 × ' + nn(A), B, '2 × ' + nn(A) + '.', 3)],
      final: 'Angle B = ' + nn(B) + '°.', work: W('3A = ' + nn(s) + ', A = ' + nn(A) + '.', 'B = <b>' + nn(B) + '°</b>.'), ans: B }; } });

  /* ================= Sec 1 number: primes, HCF, LCM, roots, negatives, rounding; parallel lines ================= */
  function pfac(n) { var f = {}, p = 2; while (n > 1 && p * p <= n) { while (n % p === 0) { f[p] = (f[p] || 0) + 1; n /= p; } p++; } if (n > 1) f[n] = (f[n] || 0) + 1; return f; }
  function lcm2(a, b) { return a / gcd(a, b) * b; }
  tpl({ id: 'pf-index', tool: 'hcf', name: 'Prime factors: the index of 3 after dividing and multiplying',
    re: /^Let N = 2\^(\d+) × 3\^(\d+)\. Divide N by 2\^(\d+) × 3\^(\d+), then multiply the result by 3\^(\d+)\. What is the index of 3 in the final prime factorisation\?$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), c: N(m[3]), d: N(m[4]), e: N(m[5]) }; },
    gen: function () { var a = ri(2, 6), b = ri(2, 6); return { a: a, b: b, c: ri(1, a), d: ri(1, b), e: ri(1, 5) }; },
    text: function (v) { return 'Let N = 2^' + v.a + ' × 3^' + v.b + '. Divide N by 2^' + v.c + ' × 3^' + v.d + ', then multiply the result by 3^' + v.e + '. What is the index of 3 in the final prime factorisation?'; },
    ask: 'Find the index of 3.', facts: '<b>Index laws:</b> dividing powers of the same base subtracts the indices; multiplying adds them. Only the powers of 3 matter here.',
    solve: function (v) { var r = v.b - v.d, f = r + v.e; return { given: ['N = 2^' + v.a + ' × 3^' + v.b, '÷ (2^' + v.c + ' × 3^' + v.d + ')', '× 3^' + v.e],
      steps: [S('The index of 3 after dividing', v.b + ' − ' + v.d, r, '3^' + nn(v.b) + ' ÷ 3^' + nn(v.d) + ' = 3^' + nn(r) + ' (subtract the indices).'), S('The index of 3 after multiplying by 3^' + v.e, r + ' + ' + v.e, f, '3^' + nn(r) + ' × 3^' + nn(v.e) + ' = 3^' + nn(f) + ' (add the indices).')],
      final: 'The index of 3 is ' + nn(f) + '.', work: W(nn(v.b) + ' − ' + nn(v.d) + ' = ' + nn(r) + '.', nn(r) + ' + ' + nn(v.e) + ' = <b>' + nn(f) + '</b>.'), ans: f }; } });
  tpl({ id: 'pf-div12', tool: 'hcf', name: 'Prime factors: divisors that are multiples of 12',
    re: /^N = 2\^(\d+) × 3\^(\d+)\. A positive divisor of N must itself be a multiple of 12\. How many such divisors are there\?$/i,
    get: function (m) { return N(m[1]) >= 2 && N(m[2]) >= 1 ? { a: N(m[1]), b: N(m[2]) } : null; },
    gen: function () { return { a: ri(2, 7), b: ri(1, 6) }; },
    text: function (v) { return 'N = 2^' + v.a + ' × 3^' + v.b + '. A positive divisor of N must itself be a multiple of 12. How many such divisors are there?'; },
    ask: 'How many divisors?', facts: '<b>Divisors of 2^a × 3^b</b> have the form 2^i × 3^j. A multiple of 12 = 2² × 3 needs i ≥ 2 and j ≥ 1.',
    solve: function (v) { var ci = v.a - 1, cj = v.b; return { given: ['N = 2^' + v.a + ' × 3^' + v.b, 'divisors of N that are multiples of 12 = 2² × 3'],
      steps: [S('The choices for the power of 2 (from 2 to ' + v.a + ')', v.a + ' − 2 + 1', ci, 'i can be 2, 3, ..., ' + nn(v.a) + ': ' + nn(ci) + ' choices.'), S('The choices for the power of 3 (from 1 to ' + v.b + ')', v.b + ' − 1 + 1', cj, 'j can be 1, 2, ..., ' + nn(v.b) + ': ' + nn(cj) + ' choices.'), S('The number of divisors', 'multiply the choices', ci * cj, nn(ci) + ' × ' + nn(cj) + '.')],
      final: nn(ci * cj) + ' divisors.', work: W(nn(ci) + ' choices for 2, ' + nn(cj) + ' for 3.', 'Total = <b>' + nn(ci * cj) + '</b>.'), ans: ci * cj }; } });
  tpl({ id: 'pf-square', tool: 'hcf', name: 'Prime factors: the multiplier for a perfect square',
    re: /^N = (\d+) × (\d+) × (\d+)\. Find the smallest positive integer m such that N × m is a perfect square\.$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), c: N(m[3]) }; },
    gen: function () { return { a: pick([2, 3, 5, 6]), b: pick([4, 8, 9, 3, 2]), c: pick([9, 4, 5, 3, 12]) }; },
    text: function (v) { return 'N = ' + v.a + ' × ' + v.b + ' × ' + v.c + '. Find the smallest positive integer m such that N × m is a perfect square.'; },
    ask: 'Find m.', facts: '<b>A perfect square has an EVEN power of every prime.</b> Write N as primes, then multiply by each prime that has an odd power.',
    solve: function (v) { var n = v.a * v.b * v.c, f = pfac(n), odd = [], m = 1, ps = Object.keys(f); ps.forEach(function (p) { if (f[p] % 2) { odd.push(p); m *= +p; } }); return { given: ['N = ' + v.a + ' × ' + v.b + ' × ' + v.c, 'N × m is a perfect square'],
      steps: [S('N', v.a + ' × ' + v.b + ' × ' + v.c, n, nn(v.a) + ' × ' + nn(v.b) + ' × ' + nn(v.c) + '.'), S('The number of primes with an ODD power in N', 'write N as primes: ' + ps.map(function (p) { return p + '^' + f[p]; }).join(' × '), odd.length, 'N = ' + ps.map(function (p) { return p + '^' + f[p]; }).join(' × ') + '.'), S('The smallest multiplier m', 'the product of those primes', m, odd.length ? 'Multiply by ' + odd.join(' × ') + ' to make every power even.' : 'N is already a perfect square, so m = 1.')],
      final: 'm = ' + nn(m) + '.', work: W('N = ' + ps.map(function (p) { return p + '^' + f[p]; }).join(' × ') + '.', 'm = <b>' + nn(m) + '</b>.'), ans: m }; } });
  tpl({ id: 'pf-cube', tool: 'hcf', name: 'Prime factors: the multiplier for a perfect cube',
    re: /^N = 2\^(\d+) × 3\^(\d+)\. The smallest positive integer multiplier making N a perfect cube is 2\^u × 3\^v\. Here u and v are nonnegative integers\. Find u \+ v\.$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]) }; },
    gen: function () { return { a: ri(1, 12), b: ri(1, 12) }; },
    text: function (v) { return 'N = 2^' + v.a + ' × 3^' + v.b + '. The smallest positive integer multiplier making N a perfect cube is 2^u × 3^v. Here u and v are nonnegative integers. Find u + v.'; },
    ask: 'Find u + v.', facts: '<b>A perfect cube has every power a multiple of 3.</b> Add the smallest amount that makes each index a multiple of 3.',
    solve: function (v) { var u = (3 - v.a % 3) % 3, w = (3 - v.b % 3) % 3; return { given: ['N = 2^' + v.a + ' × 3^' + v.b, 'N × 2^u × 3^v is a perfect cube'],
      steps: [S('u: the smallest number to add to ' + v.a + ' to reach a multiple of 3', v.a + ' mod 3', u, 'The next multiple of 3 at or above ' + nn(v.a) + ' is ' + nn(v.a + u) + '.'), S('v: the smallest number to add to ' + v.b + ' to reach a multiple of 3', v.b + ' mod 3', w, 'The next multiple of 3 at or above ' + nn(v.b) + ' is ' + nn(v.b + w) + '.'), S('u + v', 'add', u + w, nn(u) + ' + ' + nn(w) + '.')],
      final: 'u + v = ' + nn(u + w) + '.', work: W('u = ' + nn(u) + ', v = ' + nn(w) + '.', '<b>' + nn(u + w) + '</b>.'), ans: u + w }; } });
  tpl({ id: 'pf-ladder', tool: 'hcf', name: 'Prime division ladder: the number after two divisions',
    re: /^A prime-division ladder ends at 1\. Reading its left column from top to bottom gives (\d+) copies of 2 and (\d+) copies of 3\. The first two divisions are by 2\. What number appears after those first two divisions\?$/i,
    get: function (m) { return N(m[1]) >= 2 ? { a: N(m[1]), b: N(m[2]) } : null; },
    gen: function () { return { a: ri(2, 5), b: ri(1, 5) }; },
    text: function (v) { return 'A prime-division ladder ends at 1. Reading its left column from top to bottom gives ' + v.a + ' copies of 2 and ' + v.b + ' copies of 3. The first two divisions are by 2. What number appears after those first two divisions?'; },
    ask: 'Find the number.', facts: '<b>A prime division ladder</b> divides by primes until reaching 1, so the starting number is the product of all the primes in the left column. Each division removes one prime.',
    solve: function (v) { var n = Math.pow(2, v.a) * Math.pow(3, v.b), r = n / 4; return { given: [v.a + ' twos and ' + v.b + ' threes in the left column', 'the first two divisions are by 2'],
      steps: [S('The number at the top of the ladder', '2^' + v.a + ' × 3^' + v.b, n, 'Multiply all the primes in the left column.'), S('The number after dividing by 2 twice', n + ' ÷ 4', r, nn(n) + ' ÷ 2 ÷ 2.')],
      final: nn(r) + '.', work: W('Start = ' + nn(n) + '.', 'After two divisions by 2: <b>' + nn(r) + '</b>.'), ans: r }; } });
  tpl({ id: 'pf-four', tool: 'hcf', name: 'Prime division: replacing divisions by 4',
    re: /^A learner factorises (\d+) by dividing by 4 a total of (\d+) times?, by 2 another (\d+) times?, and by 3 a total of (\d+) times?\. Replace every division by 4 with divisions by primes\. How many prime-division steps are needed altogether\?$/i,
    get: function (m) { return { n: N(m[1]), a: N(m[2]), b: N(m[3]), c: N(m[4]) }; },
    gen: function () { var a = ri(0, 3), b = ri(0, 3), c = ri(0, 4); return { n: Math.pow(4, a) * Math.pow(2, b) * Math.pow(3, c), a: a, b: b, c: c }; },
    text: function (v) { return 'A learner factorises ' + v.n + ' by dividing by 4 a total of ' + v.a + ' time' + (v.a === 1 ? '' : 's') + ', by 2 another ' + v.b + ' time' + (v.b === 1 ? '' : 's') + ', and by 3 a total of ' + v.c + ' time' + (v.c === 1 ? '' : 's') + '. Replace every division by 4 with divisions by primes. How many prime-division steps are needed altogether?'; },
    ask: 'How many steps?', facts: '<b>4 is not prime:</b> one division by 4 is two divisions by 2.',
    solve: function (v) { var tw = 2 * v.a + v.b, T = tw + v.c; return { given: ['divided by 4 ' + v.a + ' times, by 2 ' + v.b + ' times, by 3 ' + v.c + ' times'],
      steps: [S('Divisions by 2 that replace the divisions by 4', '2 × ' + v.a, 2 * v.a, 'Each ÷4 = ÷2 ÷2.'), S('All the divisions by 2', 2 * v.a + ' + ' + v.b, tw, nn(2 * v.a) + ' + ' + nn(v.b) + '.'), S('The total number of prime-division steps', tw + ' + ' + v.c, T, nn(tw) + ' (by 2) + ' + nn(v.c) + ' (by 3).')],
      final: nn(T) + ' steps.', work: W(nn(tw) + ' twos and ' + nn(v.c) + ' threes.', 'Total = <b>' + nn(T) + '</b>.'), ans: T }; } });
  tpl({ id: 'hf-ribbon', tool: 'hcf', name: 'HCF: ribbons trimmed then cut',
    re: /^Two ribbons are (\d+) cm and (\d+) cm long\. Exactly (\d+) cm is trimmed from each\. The rest is cut into equal whole-centimetre pieces with no waste\. What is the greatest possible length of one piece\?$/i,
    get: function (m) { return N(m[1]) > N(m[3]) && N(m[2]) > N(m[3]) ? { a: N(m[1]), b: N(m[2]), t: N(m[3]) } : null; },
    gen: function () { var t = ri(1, 5), g = ri(2, 9); return { a: t + g * ri(2, 6), b: t + g * ri(2, 8), t: t }; },
    text: function (v) { return 'Two ribbons are ' + v.a + ' cm and ' + v.b + ' cm long. Exactly ' + v.t + ' cm is trimmed from each. The rest is cut into equal whole-centimetre pieces with no waste. What is the greatest possible length of one piece?'; },
    ask: 'Find the greatest length (cm).', facts: '<b>HCF:</b> the greatest length that divides both remaining lengths exactly. Trim first, then find the highest common factor.',
    solve: function (v) { var a = v.a - v.t, b = v.b - v.t, g = gcd(a, b); return { given: ['ribbons ' + v.a + ' and ' + v.b + ' cm', v.t + ' cm trimmed from each'],
      steps: [S('The first ribbon after trimming (cm)', v.a + ' − ' + v.t, a, nn(v.a) + ' − ' + nn(v.t) + '.'), S('The second ribbon after trimming (cm)', v.b + ' − ' + v.t, b, nn(v.b) + ' − ' + nn(v.t) + '.'), S('The highest common factor of ' + a + ' and ' + b + ' (cm)', 'the greatest length that divides both', g, 'List the factors of ' + nn(a) + ' and ' + nn(b) + ' and take the biggest they share.')],
      final: nn(g) + ' cm.', work: W(nn(a) + ' and ' + nn(b) + '.', 'HCF = <b>' + nn(g) + ' cm</b>.'), ans: g }; } });
  tpl({ id: 'hf-other', tool: 'hcf', name: 'HCF and LCM: the other integer',
    re: /^Two positive integers have HCF (\d+) and LCM (\d+)\. One integer is (\d+)\. Find the other integer\.$/i,
    get: function (m) { return (N(m[1]) * N(m[2])) % N(m[3]) === 0 ? { h: N(m[1]), l: N(m[2]), a: N(m[3]) } : null; },
    gen: function () { var h = ri(1, 5), x = ri(1, 4), y = ri(1, 4); while (gcd(x, y) !== 1) y++; return { h: h, l: h * x * y, a: h * x }; },
    text: function (v) { return 'Two positive integers have HCF ' + v.h + ' and LCM ' + v.l + '. One integer is ' + v.a + '. Find the other integer.'; },
    ask: 'Find the other integer.', facts: '<b>For two numbers, HCF × LCM = the product of the numbers.</b> So the other number = HCF × LCM ÷ the known number.',
    solve: function (v) { var p = v.h * v.l, o = p / v.a; return { given: ['HCF ' + v.h + ', LCM ' + v.l, 'one number is ' + v.a],
      steps: [S('HCF × LCM', v.h + ' × ' + v.l, p, 'This equals the product of the two numbers.'), S('The other integer', p + ' ÷ ' + v.a, o, nn(p) + ' ÷ ' + nn(v.a) + '.')],
      final: nn(o) + '.', work: W(nn(v.h) + ' × ' + nn(v.l) + ' = ' + nn(p) + ' = ' + nn(v.a) + ' × other.', 'Other = <b>' + nn(o) + '</b>.'), ans: o }; } });
  tpl({ id: 'lm-lights', tool: 'hcf', name: 'LCM: when both lights flash together',
    re: /^Two warning lights flash every (\d+) seconds and (\d+) seconds\. They flash together at time 0\. A camera starts recording just after (\d+) seconds\. At what time, in seconds after time 0, will it first record both lights flashing together\?$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), s: N(m[3]) }; },
    gen: function () { return { a: ri(3, 12), b: ri(3, 18), s: ri(15, 60) }; },
    text: function (v) { return 'Two warning lights flash every ' + v.a + ' seconds and ' + v.b + ' seconds. They flash together at time 0. A camera starts recording just after ' + v.s + ' seconds. At what time, in seconds after time 0, will it first record both lights flashing together?'; },
    ask: 'Find the time (s).', facts: '<b>They flash together at the multiples of the LCM.</b> The camera starts just after the start time, so take the first multiple that is bigger than that.',
    solve: function (v) { var L = lcm2(v.a, v.b), k = Math.floor(v.s / L) + 1, t = k * L; return { given: ['flashes every ' + v.a + ' s and ' + v.b + ' s', 'recording starts just after ' + v.s + ' s'],
      steps: [S('The lowest common multiple of ' + v.a + ' and ' + v.b, 'when both flash together', L, 'List the multiples of each until they match.'), S('The first multiple of the LCM after ' + v.s, 'multiples: ' + L + ', ' + 2 * L + ', ' + 3 * L + ', ...', t, 'Recording starts just after ' + nn(v.s) + ', so the multiple must be more than ' + nn(v.s) + '.')],
      final: nn(t) + ' seconds.', work: W('LCM = ' + nn(L) + '.', 'First after ' + nn(v.s) + ': <b>' + nn(t) + ' s</b>.'), ans: t }; } });
  tpl({ id: 'lm-batch', tool: 'hcf', name: 'LCM: how many common multiples up to a limit',
    re: /^A batch size must be divisible by both (\d+) and (\d+)\. Count the positive integer batch sizes that do not exceed (\d+)\.$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), k: N(m[3]) }; },
    gen: function () { return { a: ri(3, 12), b: ri(3, 18), k: ri(40, 130) }; },
    text: function (v) { return 'A batch size must be divisible by both ' + v.a + ' and ' + v.b + '. Count the positive integer batch sizes that do not exceed ' + v.k + '.'; },
    ask: 'How many batch sizes?', facts: '<b>Divisible by both</b> means a multiple of the LCM. The number of multiples of L up to k is the whole part of k ÷ L.',
    solve: function (v) { var L = lcm2(v.a, v.b), c = Math.floor(v.k / L); return { given: ['divisible by ' + v.a + ' and ' + v.b, 'not more than ' + v.k],
      steps: [S('The LCM of ' + v.a + ' and ' + v.b, 'smallest number divisible by both', L, 'List multiples.'), S('How many multiples of ' + L + ' up to ' + v.k, v.k + ' ÷ ' + L + ' (whole part)', c, nn(v.k) + ' ÷ ' + nn(L) + ' = ' + nn(Math.round(v.k / L * 100) / 100) + '.')],
      final: nn(c) + ' sizes.', work: W('LCM = ' + nn(L) + '.', 'Count = <b>' + nn(c) + '</b>.'), ans: c }; } });
  tpl({ id: 'rs-square', tool: 'roots', name: 'Roots: a square’s side increases',
    re: /^A square has side length √N cm\. Increasing the side by (\d+) cm increases its area by (\d+) cm²\. Find N\.$/i,
    get: function (m) { var d = N(m[1]), A = N(m[2]); return (A - d * d) > 0 ? { d: d, A: A } : null; },
    gen: function () { var s = ri(2, 12), d = ri(1, 5); return { d: d, A: 2 * s * d + d * d }; },
    text: function (v) { return 'A square has side length √N cm. Increasing the side by ' + v.d + ' cm increases its area by ' + v.A + ' cm². Find N.'; },
    ask: 'Find N.', facts: '<b>New area − old area:</b> (s + d)² − s² = 2sd + d². Solve for the side s; then N = s² because the side is √N.',
    solve: function (v) { var rem = v.A - v.d * v.d, s = rem / (2 * v.d); return { given: ['side s = √N', 'side + ' + v.d + ' adds ' + v.A + ' cm²'],
      steps: [S('d² (the small square at the corner)', v.d + '²', v.d * v.d, '(s + ' + nn(v.d) + ')² = s² + ' + nn(2 * v.d) + 's + ' + nn(v.d * v.d) + '.'), S('2sd = the rest of the increase', v.A + ' − ' + v.d * v.d, rem, nn(v.A) + ' − ' + nn(v.d * v.d) + '.'), S('The side s (cm)', rem + ' ÷ ' + 2 * v.d, s, nn(rem) + ' ÷ ' + nn(2 * v.d) + '.', 3), S('N = s²', s + '²', s * s, nn(s) + ' × ' + nn(s) + '.', 3)],
      final: 'N = ' + nn(s * s) + '.', work: W('2sd = ' + nn(rem) + ' gives s = ' + nn(s) + '.', 'N = s² = <b>' + nn(s * s) + '</b>.'), ans: s * s }; } });
  tpl({ id: 'rs-cubes', tool: 'roots', name: 'Roots: melting a cube into small cubes',
    re: /^A solid cube of side (\d+) cm is melted and recast without loss into cubes of side (\d+) cm\. The number of small cubes is K\. Find ∛K\.$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]) }; },
    gen: function () { var b = ri(1, 6); return { a: b * ri(2, 6), b: b }; },
    text: function (v) { return 'A solid cube of side ' + v.a + ' cm is melted and recast without loss into cubes of side ' + v.b + ' cm. The number of small cubes is K. Find ∛K.'; },
    ask: 'Find the cube root of K.', facts: '<b>Volume is kept:</b> K × (small volume) = big volume, so K = (a÷b)³ and ∛K = a ÷ b.',
    solve: function (v) { var V = v.a * v.a * v.a, s = v.b * v.b * v.b, K = V / s, r = v.a / v.b; return { given: ['a cube of side ' + v.a + ' recast into cubes of side ' + v.b, 'K small cubes'],
      steps: [S('The big cube’s volume', v.a + '³', V, nn(v.a) + ' × ' + nn(v.a) + ' × ' + nn(v.a) + '.'), S('One small cube’s volume', v.b + '³', s, nn(v.b) + '³.'), S('K, the number of small cubes', V + ' ÷ ' + s, K, nn(V) + ' ÷ ' + nn(s) + '.', 3), S('The cube root of K', 'a ÷ b', r, nn(v.a) + ' ÷ ' + nn(v.b) + '.', 3)],
      final: nn(r) + '.', work: W('K = ' + nn(V) + '/' + nn(s) + ' = ' + nn(K) + '.', '∛K = <b>' + nn(r) + '</b>.'), ans: r }; } });
  tpl({ id: 'ng-freezer', tool: 'neg', name: 'Negatives: a temperature rise then fall',
    re: /^A freezer starts at (-?\d+)°C\. Its temperature rises by an equal amount each hour for (\d+) hours, then falls by (\d+)°C to finish at (-?\d+)°C\. Find the hourly rise in °C\.$/i,
    get: function (m) { return { s: N(m[1]), n: N(m[2]), f: N(m[3]), F: N(m[4]) }; },
    gen: function () { var n = ri(2, 5), r = ri(1, 9), s = ri(-12, -2), f = ri(1, 6); return { s: s, n: n, f: f, F: s + n * r - f }; },
    text: function (v) { return 'A freezer starts at ' + (v.s < 0 ? '-' : '') + Math.abs(v.s) + '°C. Its temperature rises by an equal amount each hour for ' + v.n + ' hours, then falls by ' + v.f + '°C to finish at ' + (v.F < 0 ? '-' : '') + Math.abs(v.F) + '°C. Find the hourly rise in °C.'; },
    ask: 'Find the hourly rise (°C).', facts: '<b>Work backwards from the end:</b> undo the fall first, then the total rise is the difference from the start. Divide by the number of hours.',
    solve: function (v) { var before = v.F + v.f, tot = before - v.s, r = tot / v.n; return { given: ['start ' + v.s + '°C', 'rises equally for ' + v.n + ' hours', 'then falls ' + v.f + '°C to ' + v.F + '°C'],
      steps: [S('The temperature just before the fall (°C)', v.F + ' + ' + v.f, before, 'Undo the fall: ' + nn(v.F) + ' + ' + nn(v.f) + '.'), S('The total rise (°C)', before + ' − (' + v.s + ')', tot, nn(before) + ' − (' + nn(v.s) + ').'), S('The hourly rise (°C)', tot + ' ÷ ' + v.n, r, nn(tot) + ' ÷ ' + nn(v.n) + '.', 3)],
      final: nn(r) + '°C per hour.', work: W('Before the fall: ' + nn(before) + '. Total rise: ' + nn(tot) + '.', 'Per hour = <b>' + nn(r) + '</b>.'), ans: r }; } });
  tpl({ id: 'ng-quiz', tool: 'neg', name: 'Negatives: a quiz with marks lost',
    re: /^A quiz has (\d+) questions, all attempted\. Each correct answer earns (\d+) points; each wrong answer loses (\d+) points\. A learner scores (-?\d+) points\. How many answers were correct\?$/i,
    get: function (m) { var c = (N(m[4]) + N(m[3]) * N(m[1])) / (N(m[2]) + N(m[3])); return c >= 0 && c <= N(m[1]) && Math.abs(c - Math.round(c)) < 1e-9 ? { n: N(m[1]), p: N(m[2]), q: N(m[3]), S: N(m[4]) } : null; },
    gen: function () { var n = ri(4, 10), p = ri(2, 6), q = ri(1, 4), c = ri(0, n); return { n: n, p: p, q: q, S: p * c - q * (n - c) }; },
    text: function (v) { return 'A quiz has ' + v.n + ' questions, all attempted. Each correct answer earns ' + v.p + ' points; each wrong answer loses ' + v.q + ' points. A learner scores ' + v.S + ' points. How many answers were correct?'; },
    ask: 'How many were correct?', facts: '<b>Suppose every answer were correct:</b> the score would be n × p. Each wrong answer lowers the score by (p + q).',
    solve: function (v) { var all = v.n * v.p, loss = all - v.S, each = v.p + v.q, w = loss / each, c = v.n - w; return { given: [v.n + ' questions', 'correct +' + v.p + ', wrong −' + v.q, 'score ' + v.S],
      steps: [S('The score if all were correct', v.n + ' × ' + v.p, all, nn(v.n) + ' × ' + nn(v.p) + '.'), S('How far below that the learner scored', all + ' − (' + v.S + ')', loss, nn(all) + ' − (' + nn(v.S) + ').'), S('Points lost by each wrong answer (instead of a correct one)', v.p + ' + ' + v.q, each, 'A wrong answer loses ' + nn(v.q) + ' and also misses the ' + nn(v.p) + '.'), S('The number of wrong answers', loss + ' ÷ ' + each, w, nn(loss) + ' ÷ ' + nn(each) + '.'), S('The number of correct answers', v.n + ' − ' + nn(w), c, nn(v.n) + ' − ' + nn(w) + '.')],
      final: nn(c) + ' correct.', work: W('All correct = ' + nn(all) + '; shortfall ' + nn(loss) + '; each wrong costs ' + nn(each) + '.', 'Wrong = ' + nn(w) + ', correct = <b>' + nn(c) + '</b>.'), ans: c }; } });
  tpl({ id: 'sf-area', tool: 'sf', name: 'Bounds: the upper bound of an area',
    re: /^A rectangle.s length is reported as (\d+) cm and width as (\d+) cm, each rounded to the nearest centimetre\. Find the upper bound for its area in cm²\. Give the exact decimal\.$/i,
    get: function (m) { return { L: N(m[1]), W: N(m[2]) }; },
    gen: function () { return { L: ri(5, 40), W: ri(2, 20) }; },
    text: function (v) { return 'A rectangle’s length is reported as ' + v.L + ' cm and width as ' + v.W + ' cm, each rounded to the nearest centimetre. Find the upper bound for its area in cm². Give the exact decimal.'; },
    ask: 'Find the upper bound (cm²).', facts: '<b>Rounded to the nearest 1:</b> the true value is within 0.5 of the reported one. For the largest area use the UPPER bound of both sides.',
    solve: function (v) { var l = v.L + 0.5, w = v.W + 0.5; return { given: ['length ' + v.L + ' cm, width ' + v.W + ' cm', 'each to the nearest cm'],
      steps: [S('The upper bound of the length (cm)', v.L + ' + 0.5', l, 'Half of the rounding unit (1 cm) is 0.5.', 2), S('The upper bound of the width (cm)', v.W + ' + 0.5', w, nn(v.W) + ' + 0.5.', 2), S('The upper bound of the area (cm²)', l + ' × ' + w, l * w, nn(l) + ' × ' + nn(w) + '.', 3)],
      final: nn(l * w) + ' cm².', work: W('Upper bounds ' + nn(l) + ' and ' + nn(w) + '.', 'Area = <b>' + nn(l * w) + ' cm²</b>.'), ans: l * w }; } });
  tpl({ id: 'sf-rods', tool: 'sf', name: 'Bounds: the least total length of rods',
    re: /^Each of (\d+) rods has length (\d+) cm when rounded to the nearest centimetre\. Using the usual rule that a half rounds up, what is the least possible total length of the rods in cm\?$/i,
    get: function (m) { return { n: N(m[1]), L: N(m[2]) }; },
    gen: function () { return { n: ri(2, 8), L: ri(5, 50) }; },
    text: function (v) { return 'Each of ' + v.n + ' rods has length ' + v.L + ' cm when rounded to the nearest centimetre. Using the usual rule that a half rounds up, what is the least possible total length of the rods in cm?'; },
    ask: 'Find the least total (cm).', facts: '<b>Lower bound:</b> a length that rounds to L could be as little as L − 0.5 (a half rounds UP, so L − 0.5 itself is allowed). Multiply by the number of rods.',
    solve: function (v) { var lo = v.L - 0.5, T = v.n * lo; return { given: [v.n + ' rods, each ' + v.L + ' cm to the nearest cm', 'the least total'],
      steps: [S('The least length of one rod (cm)', v.L + ' − 0.5', lo, nn(v.L) + ' − 0.5. A half rounds up, so ' + nn(lo) + ' rounds to ' + nn(v.L) + '.', 2), S('The least total (cm)', v.n + ' × ' + nn(lo), T, nn(v.n) + ' × ' + nn(lo) + '.', 2)],
      final: nn(T) + ' cm.', work: W('One rod ≥ ' + nn(lo) + '.', 'Total ≥ ' + nn(v.n) + ' × ' + nn(lo) + ' = <b>' + nn(T) + ' cm</b>.'), ans: T }; } });
  tpl({ id: 'sf-mass', tool: 'sf', name: 'Bounds: the upper bound for 2 significant figures',
    re: /^A mass is given as (\d+) g correct to 2 significant figures\. Find the upper bound of the true mass, in grams\.$/i,
    get: function (m) { return { x: N(m[1]) }; },
    gen: function () { return { x: ri(10, 99) * pick([10, 100]) }; },
    text: function (v) { return 'A mass is given as ' + v.x + ' g correct to 2 significant figures. Find the upper bound of the true mass, in grams.'; },
    ask: 'Find the upper bound (g).', facts: '<b>Correct to 2 s.f.</b> means rounded to the second significant digit. The rounding unit is that digit’s place value; the bounds are half a unit either side.',
    solve: function (v) { var u = Math.pow(10, Math.floor(Math.log10(v.x)) - 1), ub = v.x + u / 2; return { given: [v.x + ' g to 2 significant figures', 'the upper bound'],
      steps: [S('The place value of the 2nd significant figure (the rounding unit)', 'for ' + v.x, u, 'In ' + nn(v.x) + ' the second significant digit is in the ' + nn(u) + 's place.'), S('Half of the unit', u + ' ÷ 2', u / 2, nn(u) + ' ÷ 2.', 2), S('The upper bound (g)', v.x + ' + ' + u / 2, ub, nn(v.x) + ' + ' + nn(u / 2) + '.', 2)],
      final: nn(ub) + ' g.', work: W('Unit = ' + nn(u) + ', half = ' + nn(u / 2) + '.', 'Upper bound = <b>' + nn(ub) + ' g</b>.'), ans: ub }; } });
  tpl({ id: 'sf-eval', tool: 'sf', name: 'Significant figures: round only at the end',
    re: /^Evaluate \((\d+\.\d+) \+ (\d+\.\d+)\) ÷ (\d+\.\d+)\. Give your answer to 3 significant figures, rounding only at the end\.$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), c: N(m[3]) }; },
    gen: function () { return { a: ri(100, 400) / 100, b: ri(2000, 4000) / 1000, c: ri(2000, 4000) / 1000 }; },
    text: function (v) { return 'Evaluate (' + v.a.toFixed(2) + ' + ' + v.b.toFixed(3) + ') ÷ ' + v.c.toFixed(3) + '. Give your answer to 3 significant figures, rounding only at the end.'; },
    ask: 'Find the value (3 s.f.).', facts: '<b>Keep every digit on the calculator</b> until the final answer, then round to 3 significant figures once.',
    solve: function (v) { var s = v.a + v.b, q = s / v.c; return { given: ['(' + v.a + ' + ' + v.b + ') ÷ ' + v.c, 'round to 3 s.f. only at the end'],
      steps: [S('The sum in the bracket', v.a + ' + ' + v.b, s, nn(v.a) + ' + ' + nn(v.b) + '.', 4), S('The quotient (3 s.f.)', s + ' ÷ ' + v.c, q, nn(Math.round(s * 1e4) / 1e4) + ' ÷ ' + nn(v.c) + '.', 2)],
      final: nn(Math.round(q * 100) / 100) + '.', work: W('Sum = ' + nn(s) + '.', 'Quotient = <b>' + nn(Math.round(q * 100) / 100) + '</b>.'), ans: q }; } });
  tpl({ id: 'rn-spent', tool: 'neg', name: 'Fractions: money spent in two steps',
    re: /^A student spends (\d+)\/(\d+) of some money\. From the remainder, (\d+) dollars is spent and (\d+) dollars is still left\. How many dollars were there initially\?$/i,
    get: function (m) { return N(m[1]) < N(m[2]) ? { a: N(m[1]), b: N(m[2]), c: N(m[3]), d: N(m[4]) } : null; },
    gen: function () { var b = ri(3, 8), a = ri(1, b - 1); return { a: a, b: b, c: ri(2, 12), d: ri(2, 12) }; },
    text: function (v) { return 'A student spends ' + v.a + '/' + v.b + ' of some money. From the remainder, ' + v.c + ' dollars is spent and ' + v.d + ' dollars is still left. How many dollars were there initially?'; },
    ask: 'How many dollars at first?', facts: '<b>Work backwards:</b> the remainder is (b − a)/b of the original. Add back what was spent from it, then divide by that fraction.',
    solve: function (v) { var rem = v.c + v.d, fr = (v.b - v.a) / v.b, T = rem / fr; return { given: [v.a + '/' + v.b + ' spent', 'then $' + v.c + ' spent', '$' + v.d + ' left'],
      steps: [S('The remainder after spending ' + v.a + '/' + v.b + ' ($)', v.c + ' + ' + v.d, rem, 'Spent ' + nn(v.c) + ' and ' + nn(v.d) + ' left: that was the remainder.'), S('The fraction that remained', '1 − ' + v.a + '/' + v.b, fr, nn(v.b - v.a) + '/' + nn(v.b) + '.', 4), S('The original amount ($)', rem + ' ÷ ' + nn(v.b - v.a) + '/' + nn(v.b), T, nn(rem) + ' × ' + nn(v.b) + ' ÷ ' + nn(v.b - v.a) + '.', 3)],
      final: '$' + nn(T) + '.', work: W('Remainder = ' + nn(rem) + ' = ' + nn(v.b - v.a) + '/' + nn(v.b) + ' of the original.', 'Original = <b>$' + nn(T) + '</b>.'), ans: T }; } });
  tpl({ id: 'rn-irr', tool: 'neg', name: 'Surds: the product of a root and itself',
    re: /^A student claims that the product of two irrational numbers is always irrational\. Consider √(\d+) × √(\d+)\. What integer does this product equal\?$/i,
    get: function (m) { return m[1] === m[2] ? { n: N(m[1]) } : null; },
    gen: function () { return { n: pick([2, 3, 5, 6, 7, 10, 11, 13, 26, 37]) }; },
    text: function (v) { return 'A student claims that the product of two irrational numbers is always irrational. Consider √' + v.n + ' × √' + v.n + '. What integer does this product equal?'; },
    ask: 'Find the integer.', facts: '<b>√a × √a = a:</b> squaring undoes the square root. So the claim is false.',
    solve: function (v) { return { given: ['√' + v.n + ' is irrational', '√' + v.n + ' × √' + v.n],
      steps: [S('The product √' + v.n + ' × √' + v.n, 'the square of √' + v.n, v.n, '(√' + nn(v.n) + ')² = ' + nn(v.n) + ' because squaring undoes the root.')],
      final: nn(v.n) + ' (an integer, so the claim is false).', work: W('(√' + nn(v.n) + ')² = <b>' + nn(v.n) + '</b>.'), ans: v.n }; } });
  tpl({ id: 'pl-split', tool: 'para', name: 'Parallel lines: a supplementary angle split',
    re: /^Two parallel lines are cut by a transversal\. One acute angle is (\d+)°\. The adjacent supplementary obtuse angle is split into angles of b° and (\d+)°\. Find b\.$/i,
    get: function (m) { return { a: N(m[1]), k: N(m[2]) }; },
    gen: function () { return { a: ri(15, 75), k: ri(2, 12) }; },
    text: function (v) { return 'Two parallel lines are cut by a transversal. One acute angle is ' + v.a + '°. The adjacent supplementary obtuse angle is split into angles of b° and ' + v.k + '°. Find b.'; },
    ask: 'Find b.', facts: '<b>Angles on a straight line add to 180°.</b> The adjacent obtuse angle is 180° minus the acute angle; then it is split into b and the given part.',
    solve: function (v) { var ob = 180 - v.a, b = ob - v.k; return { given: ['an acute angle of ' + v.a + '°', 'the adjacent obtuse angle = b + ' + v.k],
      steps: [S('The obtuse angle (°)', '180 − ' + v.a, ob, 'Angles on a straight line (supplementary): 180 − ' + nn(v.a) + '.'), S('b (°)', ob + ' − ' + v.k, b, nn(ob) + ' − ' + nn(v.k) + '.')],
      final: 'b = ' + nn(b) + '.', work: W('Obtuse = ' + nn(ob) + '°.', 'b = ' + nn(ob) + ' − ' + nn(v.k) + ' = <b>' + nn(b) + '</b>.'), ans: b }; } });
  tpl({ id: 'pl-cointerior', tool: 'para', name: 'Parallel lines: co-interior angles',
    re: /^Two co-interior angles between parallel lines have measures \((\d+)x \+ (\d+)\)° and \((\d+)x \+ (\d+)\)°\. Find x\.$/i,
    get: function (m) { return N(m[1]) === N(m[3]) ? { p: N(m[1]), a: N(m[2]), b: N(m[4]) } : null; },
    gen: function () { var p = ri(1, 5), x = ri(2, 12), a = ri(1, 20); return { p: p, a: a, b: 180 - 2 * p * x - a }; },
    text: function (v) { return 'Two co-interior angles between parallel lines have measures (' + v.p + 'x + ' + v.a + ')° and (' + v.p + 'x + ' + v.b + ')°. Find x.'; },
    ask: 'Find x.', facts: '<b>Co-interior angles add to 180°</b> (between parallel lines). Add the two expressions, set equal to 180, and solve.',
    solve: function (v) { var cx = 2 * v.p, cn = v.a + v.b, x = (180 - cn) / cx; return { given: ['(' + v.p + 'x + ' + v.a + ')° and (' + v.p + 'x + ' + v.b + ')° are co-interior', 'they add to 180°'],
      steps: [S('The number of x’s in the sum', v.p + ' + ' + v.p, cx, nn(v.p) + 'x + ' + nn(v.p) + 'x.'), S('The numbers in the sum', v.a + ' + ' + v.b, cn, nn(v.a) + ' + ' + nn(v.b) + '.'), S('x', '(180 − ' + cn + ') ÷ ' + cx, x, nn(cx) + 'x + ' + nn(cn) + ' = 180.', 3)],
      final: 'x = ' + nn(x) + '.', work: W(nn(cx) + 'x + ' + nn(cn) + ' = 180.', 'x = <b>' + nn(x) + '</b>.'), ans: x }; } });

  /* ================= Upper Sec: probability of combined events, matrices ================= */
  var WORDN = { two: 2, three: 3, four: 4, five: 5, six: 6 };
  function comb(n, k) { if (k < 0 || k > n) return 0; var r = 1; for (var i = 1; i <= k; i++) r = r * (n - k + i) / i; return Math.round(r); }
  tpl({ id: 'uc-given', tool: 'ptree', name: 'Dice: a conditional probability',
    re: /^Two independent fair dice each have faces 1 through (\d+)\. Given that their sum is at least (\d+), find the probability that they show the same number\. Enter an exact fraction or decimal\.$/i,
    get: function (m) { return { n: N(m[1]), k: N(m[2]) }; },
    gen: function () { var n = ri(4, 8); return { n: n, k: ri(3, n + 1) }; },
    text: function (v) { return 'Two independent fair dice each have faces 1 through ' + v.n + '. Given that their sum is at least ' + v.k + ', find the probability that they show the same number. Enter an exact fraction or decimal.'; },
    ask: 'Find the probability.', facts: '<b>Conditional probability:</b> P(same | sum ≥ k) = (outcomes that are doubles AND have sum ≥ k) ÷ (outcomes with sum ≥ k). The condition shrinks the sample space.',
    solve: function (v) { var tot = 0, dbl = 0, i, j; for (i = 1; i <= v.n; i++) for (j = 1; j <= v.n; j++) if (i + j >= v.k) { tot++; if (i === j) dbl++; } var p = dbl / tot; return { given: ['two dice, faces 1 to ' + v.n, 'sum at least ' + v.k, 'P(same number)'],
      steps: [S('The outcomes with a sum of at least ' + v.k, 'count them in the n × n table', tot, 'Of the ' + nn(v.n * v.n) + ' pairs, count those with sum ≥ ' + nn(v.k) + '.'), S('Of those, the doubles (both dice the same)', 'doubles (i, i) with 2i ≥ ' + v.k, dbl, 'Count the pairs (1,1), (2,2), ... whose sum is at least ' + nn(v.k) + '.'), S('The probability', dbl + ' ÷ ' + tot, p, nn(dbl) + '/' + nn(tot) + '.', 4)],
      final: 'P = ' + nn(dbl) + '/' + nn(tot) + ' = ' + R3(p, 4) + '.', work: W('Sum ≥ ' + nn(v.k) + ': ' + nn(tot) + ' outcomes; doubles among them: ' + nn(dbl) + '.', 'P = <b>' + nn(dbl) + '/' + nn(tot) + '</b>.'), ans: p }; },
    draw: function (svg, G, sa, v) { spinGrid(svg, v.n, function (i, j) { return i + j >= v.k && i === j; }, function (i, j) { return i + j; }, sa, ['sums shown (doubles shaded)', G.steps[1].ans + '/' + G.steps[0].ans, 'P = ?']); } });
  tpl({ id: 'uc-evenodd', tool: 'ptree', name: 'Dice: product even but sum odd',
    re: /^Two independent fair dice each have faces 1 through (\d+)\. Find the probability that their product is even but their sum is odd\.$/i,
    get: function (m) { return { n: N(m[1]) }; },
    gen: function () { return { n: ri(3, 12) }; },
    text: function (v) { return 'Two independent fair dice each have faces 1 through ' + v.n + '. Find the probability that their product is even but their sum is odd.'; },
    ask: 'Find the probability.', facts: '<b>Sum odd</b> means one die is odd and the other even. In that case the product is automatically even. So count (odd, even) and (even, odd).',
    solve: function (v) { var ev = Math.floor(v.n / 2), od = v.n - ev, c = 2 * ev * od, T = v.n * v.n, p = c / T; return { given: ['two dice, faces 1 to ' + v.n, 'product even AND sum odd'],
      steps: [S('Even numbers on one die', 'count 2, 4, ...', ev, nn(ev) + ' of the ' + nn(v.n) + ' faces.'), S('Odd numbers on one die', v.n + ' − ' + ev, od, nn(v.n) + ' − ' + nn(ev) + '.'), S('Outcomes with one even and one odd', '2 × ' + ev + ' × ' + od, c, '(even, odd) and (odd, even): 2 × ' + nn(ev) + ' × ' + nn(od) + '. These have an odd sum and an even product.'), S('The probability', c + ' ÷ ' + T, p, nn(c) + '/' + nn(T) + '.', 4)],
      final: 'P = ' + R3(p, 4) + '.', work: W('Sum odd ⇒ one odd, one even ⇒ product even.', 'P = ' + nn(c) + '/' + nn(T) + ' = <b>' + R3(p, 4) + '</b>.'), ans: p }; } });
  tpl({ id: 'uc-bagchoice', tool: 'ptree', name: 'Two bags: the total probability of blue',
    re: /^A bag is chosen: bag A with probability (\d+(?:\.\d+)?), otherwise bag B\. A has (\d+) red and (\d+) blue counters; B has (\d+) red and (\d+) blue\. One counter is drawn uniformly at random\. Find the probability it is blue\.$/i,
    get: function (m) { return { pa: N(m[1]), ar: N(m[2]), ab: N(m[3]), br: N(m[4]), bb: N(m[5]) }; },
    gen: function () { return { pa: pick([0.3, 0.4, 0.6, 0.7]), ar: ri(1, 5), ab: ri(3, 9), br: ri(1, 5), bb: ri(3, 9) }; },
    text: function (v) { return 'A bag is chosen: bag A with probability ' + v.pa + ', otherwise bag B. A has ' + v.ar + ' red and ' + v.ab + ' blue counters; B has ' + v.br + ' red and ' + v.bb + ' blue. One counter is drawn uniformly at random. Find the probability it is blue.'; },
    ask: 'Find P(blue).', facts: '<b>Tree diagram:</b> multiply along each branch (choose the bag, then the colour), then ADD the branches that end in blue.',
    solve: function (v) { var pb = 1 - v.pa, ba = v.ab / (v.ar + v.ab), bb = v.bb / (v.br + v.bb), t1 = v.pa * ba, t2 = pb * bb, T = t1 + t2; return { given: ['P(A) = ' + v.pa + ', P(B) = ' + nn(pb), 'A: ' + v.ar + ' red, ' + v.ab + ' blue; B: ' + v.br + ' red, ' + v.bb + ' blue', 'P(blue)'],
      steps: [S('P(bag B)', '1 − ' + v.pa, pb, nn(pb) + '.', 3), S('P(blue | A)', v.ab + '/' + (v.ar + v.ab), ba, nn(v.ab) + ' ÷ ' + nn(v.ar + v.ab) + '.', 4), S('P(blue | B)', v.bb + '/' + (v.br + v.bb), bb, nn(v.bb) + ' ÷ ' + nn(v.br + v.bb) + '.', 4), S('The branch A then blue', v.pa + ' × ' + R3(ba, 4), t1, nn(v.pa) + ' × ' + R3(ba, 4) + '.', 4), S('The branch B then blue', nn(pb) + ' × ' + R3(bb, 4), t2, nn(pb) + ' × ' + R3(bb, 4) + '.', 4), S('P(blue)', 'add the two branches', T, R3(t1, 4) + ' + ' + R3(t2, 4) + '.', 4)],
      final: 'P(blue) = ' + R3(T, 4) + '.', work: W('A→blue: ' + R3(t1, 4) + '. B→blue: ' + R3(t2, 4) + '.', 'P(blue) = <b>' + R3(T, 4) + '</b>.'), ans: T }; } });
  tpl({ id: 'uc-bayes', tool: 'ptree', name: 'Two bags: which bag was it (Bayes)',
    re: /^A fair coin chooses bag A or B\. A contains (\d+) red and (\d+) blue counters; B contains (\d+) red and (\d+) blue(?: counters)?\. One counter is drawn uniformly at random and is red\. Find the probability that A was chosen\.$/i,
    get: function (m) { return { ar: N(m[1]), ab: N(m[2]), br: N(m[3]), bb: N(m[4]) }; },
    gen: function () { return { ar: ri(1, 6), ab: ri(3, 9), br: ri(1, 6), bb: ri(3, 9) }; },
    text: function (v) { return 'A fair coin chooses bag A or B. A contains ' + v.ar + ' red and ' + v.ab + ' blue counters; B contains ' + v.br + ' red and ' + v.bb + ' blue counters. One counter is drawn uniformly at random and is red. Find the probability that A was chosen.'; },
    ask: 'Find P(A | red).', facts: '<b>Reverse a tree (Bayes):</b> P(A | red) = P(A and red) ÷ P(red). P(red) adds the red branches through A and through B.',
    solve: function (v) { var ra = v.ar / (v.ar + v.ab), rb = v.br / (v.br + v.bb), a = 0.5 * ra, b = 0.5 * rb, p = a / (a + b); return { given: ['fair coin: P(A) = P(B) = 0.5', 'A: ' + v.ar + ' red, ' + v.ab + ' blue; B: ' + v.br + ' red, ' + v.bb + ' blue', 'the counter is red: P(A)?'],
      steps: [S('P(A and red)', '0.5 × ' + v.ar + '/' + (v.ar + v.ab), a, '0.5 × ' + R3(ra, 4) + '.', 4), S('P(B and red)', '0.5 × ' + v.br + '/' + (v.br + v.bb), b, '0.5 × ' + R3(rb, 4) + '.', 4), S('P(red)', 'add the two', a + b, R3(a, 4) + ' + ' + R3(b, 4) + '.', 4), S('P(A | red)', 'P(A and red) ÷ P(red)', p, R3(a, 4) + ' ÷ ' + R3(a + b, 4) + '.', 4)],
      final: 'P = ' + R3(p, 4) + '.', work: W('P(A and red) = ' + R3(a, 4) + ', P(red) = ' + R3(a + b, 4) + '.', 'P(A | red) = <b>' + R3(p, 4) + '</b>.'), ans: p }; } });
  tpl({ id: 'uc-exactly1', tool: 'ptree', name: 'Events: exactly one of A and B',
    re: /^Events A and B have probabilities (\d+)\/(\d+) and (\d+)\/(\d+)\. The probability of neither is (\d+)\/(\d+)\. Find the probability of exactly one of A and B\.$/i,
    get: function (m) { return m[2] === m[4] && m[4] === m[6] ? { a: N(m[1]), b: N(m[3]), n: N(m[5]), d: N(m[2]) } : null; },
    gen: function () { var d = pick([40, 60, 80]), a = ri(5, 15), b = ri(5, 15), both = ri(1, 4); return { a: a, b: b, n: d - (a + b - both), d: d }; },
    text: function (v) { return 'Events A and B have probabilities ' + v.a + '/' + v.d + ' and ' + v.b + '/' + v.d + '. The probability of neither is ' + v.n + '/' + v.d + '. Find the probability of exactly one of A and B.'; },
    ask: 'Find P(exactly one).', facts: '<b>Venn diagram in fractions of the whole:</b> P(A or B) = 1 − P(neither). P(both) = P(A) + P(B) − P(A or B). Exactly one = P(A or B) − P(both).',
    solve: function (v) { var u = v.d - v.n, both = v.a + v.b - u, one = u - both; return { given: ['P(A) = ' + v.a + '/' + v.d + ', P(B) = ' + v.b + '/' + v.d, 'P(neither) = ' + v.n + '/' + v.d],
      steps: [S('P(A or B) in ' + v.d + 'ths', v.d + ' − ' + v.n, u, 'Everything except "neither": ' + nn(v.d) + ' − ' + nn(v.n) + '.'), S('P(both) in ' + v.d + 'ths', v.a + ' + ' + v.b + ' − ' + u, both, 'Add P(A) and P(B), take away the union: ' + nn(v.a) + ' + ' + nn(v.b) + ' − ' + nn(u) + '.'), S('P(exactly one) in ' + v.d + 'ths', u + ' − ' + both, one, nn(u) + ' − ' + nn(both) + '.'), S('P(exactly one) as a decimal', one + ' ÷ ' + v.d, one / v.d, nn(one) + '/' + nn(v.d) + '.', 4)],
      final: 'P = ' + nn(one) + '/' + nn(v.d) + ' = ' + R3(one / v.d, 4) + '.', work: W('A or B: ' + nn(u) + '/' + nn(v.d) + '; both: ' + nn(both) + '/' + nn(v.d) + '.', 'Exactly one = ' + nn(u) + ' − ' + nn(both) + ' = ' + nn(one) + ' out of ' + nn(v.d) + ' = <b>' + R3(one / v.d, 4) + '</b>.'), ans: one / v.d }; } });
  tpl({ id: 'uc-mutex', tool: 'ptree', name: 'Mutually exclusive events: find P(B)',
    re: /^A and B are mutually exclusive, P\(A\)=(\d+)\/(\d+), and P\(neither\)=(\d+)\/(\d+)\. Find P\(B\)\.$/i,
    get: function (m) { return m[2] === m[4] && N(m[1]) + N(m[3]) < N(m[2]) ? { a: N(m[1]), n: N(m[3]), d: N(m[2]) } : null; },
    gen: function () { var d = pick([20, 40, 50, 60]), a = ri(1, 6), b = ri(1, 8); return { a: a, n: d - a - b, d: d }; },
    text: function (v) { return 'A and B are mutually exclusive, P(A)=' + v.a + '/' + v.d + ', and P(neither)=' + v.n + '/' + v.d + '. Find P(B).'; },
    ask: 'Find P(B).', facts: '<b>Mutually exclusive</b> means they cannot both happen, so P(A) + P(B) + P(neither) = 1.',
    solve: function (v) { var b = v.d - v.a - v.n; return { given: ['P(A) = ' + v.a + '/' + v.d, 'P(neither) = ' + v.n + '/' + v.d, 'A and B mutually exclusive'],
      steps: [S('P(A) + P(neither) in ' + v.d + 'ths', v.a + ' + ' + v.n, v.a + v.n, nn(v.a) + ' + ' + nn(v.n) + '.'), S('P(B) in ' + v.d + 'ths', v.d + ' − ' + (v.a + v.n), b, 'The three cases add to ' + nn(v.d) + '/' + nn(v.d) + '.'), S('P(B) as a decimal', b + ' ÷ ' + v.d, b / v.d, nn(b) + '/' + nn(v.d) + '.', 4)],
      final: 'P(B) = ' + nn(b) + '/' + nn(v.d) + ' = ' + R3(b / v.d, 4) + '.', work: W('A, B and neither make up the whole: ' + nn(v.d) + '/' + nn(v.d) + '.', 'P(B) = ' + nn(b) + '/' + nn(v.d) + ' = <b>' + R3(b / v.d, 4) + '</b>.'), ans: b / v.d }; } });
  tpl({ id: 'uc-indep', tool: 'ptree', name: 'Independent events: exactly one occurs',
    re: /^Independent events A and B satisfy P\(A\)=(\d+)\/(\d+)\. The probability that exactly one occurs is (\d+(?:\.\d+)?)\. Find P\(B\)\.$/i,
    get: function (m) { var a = N(m[1]) / N(m[2]); return a !== 0.5 ? { p: N(m[1]), q: N(m[2]), t: N(m[3]) } : null; },
    gen: function () { var q = pick([4, 5, 10]), p = ri(1, q - 1); while (2 * p === q) p = ri(1, q - 1); var b = pick([0.1, 0.15, 0.2, 0.3, 0.4]), a = p / q; return { p: p, q: q, t: Math.round((a + b - 2 * a * b) * 1000) / 1000 }; },
    text: function (v) { return 'Independent events A and B satisfy P(A)=' + v.p + '/' + v.q + '. The probability that exactly one occurs is ' + v.t + '. Find P(B).'; },
    ask: 'Find P(B).', facts: '<b>Independent:</b> P(exactly one) = P(A)(1 − P(B)) + P(B)(1 − P(A)) = P(A) + P(B) − 2P(A)P(B). Collect the P(B) terms.',
    solve: function (v) { var a = v.p / v.q, k = 1 - 2 * a, rhs = v.t - a, b = rhs / k; return { given: ['P(A) = ' + v.p + '/' + v.q, 'P(exactly one) = ' + v.t, 'P(B)'],
      steps: [S('P(A) as a decimal', v.p + '/' + v.q, a, nn(v.p) + ' ÷ ' + nn(v.q) + '.', 4), S('The coefficient of P(B): 1 − 2P(A)', '1 − 2 × ' + R3(a, 4), k, 'a + b − 2ab = ' + nn(v.t) + ' gives b(1 − 2a) = ' + nn(v.t) + ' − a.', 4), S('The right-hand side: ' + v.t + ' − P(A)', v.t + ' − ' + R3(a, 4), rhs, nn(v.t) + ' − ' + R3(a, 4) + '.', 4), S('P(B)', rhs + ' ÷ ' + R3(k, 4), b, R3(rhs, 4) + ' ÷ ' + R3(k, 4) + '.', 4)],
      final: 'P(B) = ' + R3(b, 4) + '.', work: W('a + b − 2ab = ' + nn(v.t) + '.', 'b = ' + R3(rhs, 4) + ' ÷ ' + R3(k, 4) + ' = <b>' + R3(b, 4) + '</b>.'), ans: b }; } });
  tpl({ id: 'uc-faulty', tool: 'ptree', name: 'Independent trials: at least one faulty',
    re: /^A machine independently produces a faulty part with probability (\d+)\/(\d+) each time\. Find the probability that at least one of (\w+) parts is faulty\.$/i,
    get: function (m) { return WORDN[m[3].toLowerCase()] ? { p: N(m[1]), q: N(m[2]), n: WORDN[m[3].toLowerCase()] } : null; },
    gen: function () { return { p: ri(1, 6), q: pick([20, 25, 30]), n: ri(2, 5) }; },
    text: function (v) { var w = ['', '', 'two', 'three', 'four', 'five', 'six'][v.n]; return 'A machine independently produces a faulty part with probability ' + v.p + '/' + v.q + ' each time. Find the probability that at least one of ' + w + ' parts is faulty.'; },
    ask: 'Find P(at least one faulty).', facts: '<b>"At least one" = 1 − "none".</b> The parts are independent, so multiply the probability of a good part, once for each part.',
    solve: function (v) { var g = 1 - v.p / v.q, none = Math.pow(g, v.n), P = 1 - none; return { given: ['P(faulty) = ' + v.p + '/' + v.q, v.n + ' parts, independent', 'P(at least one faulty)'],
      steps: [S('P(a part is good)', '1 − ' + v.p + '/' + v.q, g, nn(v.q - v.p) + '/' + nn(v.q) + '.', 4), S('P(all ' + v.n + ' are good)', 'P(good)^' + v.n, none, R3(g, 4) + ' to the power ' + nn(v.n) + ' (multiply it by itself).', 4), S('P(at least one faulty)', '1 − P(all good)', P, '1 − ' + R3(none, 4) + '.', 4)],
      final: 'P = ' + R3(P, 4) + '.', work: W('P(good) = ' + nn(g) + '; P(none faulty) = ' + nn(none) + '.', 'P = 1 − ' + nn(none) + ' = <b>' + R3(P, 4) + '</b>.'), ans: P }; } });
  tpl({ id: 'uc-hyper', tool: 'ptree', name: 'Without replacement: exactly two red of three',
    re: /^A bag holds (\d+) red and (\d+) blue counters\. Three are drawn uniformly at random without replacement\. Find the probability of exactly two red counters\.$/i,
    get: function (m) { return N(m[1]) >= 2 && N(m[1]) + N(m[2]) >= 3 ? { r: N(m[1]), b: N(m[2]) } : null; },
    gen: function () { return { r: ri(2, 7), b: ri(2, 9) }; },
    text: function (v) { return 'A bag holds ' + v.r + ' red and ' + v.b + ' blue counters. Three are drawn uniformly at random without replacement. Find the probability of exactly two red counters.'; },
    ask: 'Find the probability.', facts: '<b>Count selections:</b> P = (ways to choose 2 red) × (ways to choose 1 blue) ÷ (ways to choose any 3 of all the counters).',
    solve: function (v) { var n = v.r + v.b, w2 = comb(v.r, 2), w1 = v.b, ways = w2 * w1, all = comb(n, 3), p = ways / all; return { given: [v.r + ' red, ' + v.b + ' blue', '3 drawn without replacement', 'exactly 2 red'],
      steps: [S('Ways to choose 2 red from ' + v.r, v.r + ' × ' + (v.r - 1) + ' ÷ 2', w2, nn(v.r) + ' × ' + nn(v.r - 1) + ' ÷ 2.'), S('Ways to choose 1 blue from ' + v.b, 'the number of blue counters', w1, nn(v.b) + '.'), S('Ways to get exactly two red and one blue', w2 + ' × ' + w1, ways, nn(w2) + ' × ' + nn(w1) + '.'), S('Ways to choose any 3 from ' + n, n + ' × ' + (n - 1) + ' × ' + (n - 2) + ' ÷ 6', all, nn(n) + ' × ' + nn(n - 1) + ' × ' + nn(n - 2) + ' ÷ 6.'), S('The probability', ways + ' ÷ ' + all, p, nn(ways) + '/' + nn(all) + '.', 4)],
      final: 'P = ' + nn(ways) + '/' + nn(all) + ' = ' + R3(p, 4) + '.', work: W('Favourable ' + nn(ways) + ', total ' + nn(all) + '.', 'P = <b>' + R3(p, 4) + '</b>.'), ans: p }; } });
  tpl({ id: 'uc-replace', tool: 'ptree', name: 'With and without replacement: the difference',
    re: /^A bag has (\d+) red and (\d+) blue counters\. Two counters are selected uniformly at random in each experiment\. Find P\(two red with replacement\) minus P\(two red without replacement\), as an exact fraction or decimal\.$/i,
    get: function (m) { return N(m[1]) >= 2 ? { r: N(m[1]), b: N(m[2]) } : null; },
    gen: function () { return { r: ri(2, 7), b: ri(2, 9) }; },
    text: function (v) { return 'A bag has ' + v.r + ' red and ' + v.b + ' blue counters. Two counters are selected uniformly at random in each experiment. Find P(two red with replacement) minus P(two red without replacement), as an exact fraction or decimal.'; },
    ask: 'Find the difference.', facts: '<b>With replacement</b> the bag is the same each time: (r/n)². <b>Without</b> the second draw has one fewer red and one fewer counter: (r/n)((r−1)/(n−1)).',
    solve: function (v) { var n = v.r + v.b, w = Math.pow(v.r / n, 2), wo = v.r / n * (v.r - 1) / (n - 1); return { given: [v.r + ' red, ' + v.b + ' blue', 'two draws'],
      steps: [S('P(two red) with replacement', '(' + v.r + '/' + n + ')²', w, '(' + nn(v.r) + '/' + nn(n) + ') × (' + nn(v.r) + '/' + nn(n) + ').', 4), S('P(two red) without replacement', v.r + '/' + n + ' × ' + (v.r - 1) + '/' + (n - 1), wo, '(' + nn(v.r) + '/' + nn(n) + ') × (' + nn(v.r - 1) + '/' + nn(n - 1) + ').', 4), S('The difference', 'with − without', w - wo, R3(w, 4) + ' − ' + R3(wo, 4) + '.', 4)],
      final: R3(w - wo, 4) + '.', work: W('With: ' + R3(w, 4) + '; without: ' + R3(wo, 4) + '.', 'Difference = <b>' + R3(w - wo, 4) + '</b>.'), ans: w - wo }; } });

  var PM = '\\W*begin\\w*?pmatrix\\W*(\\d+)&(\\w+)\\W+(\\d+)&(\\d+)\\W*end\\w*';
  tpl({ id: 'mx-equal', tool: 'mat', name: 'Matrices: equal matrices give equations',
    re: /^Equal 2×2 matrices have corresponding top-left entries 2x\+y and (-?\d+), and corresponding bottom-right entries x-y and (-?\d+)\. Find x\+y\.$/i,
    get: function (m) { return (N(m[1]) + N(m[2])) % 3 === 0 ? { P: N(m[1]), Q: N(m[2]) } : null; },
    gen: function () { var x = ri(-3, 8), y = ri(-3, 8); return { P: 2 * x + y, Q: x - y }; },
    text: function (v) { return 'Equal 2×2 matrices have corresponding top-left entries 2x+y and ' + v.P + ', and corresponding bottom-right entries x-y and ' + v.Q + '. Find x+y.'; },
    ask: 'Find x + y.', facts: '<b>Equal matrices have equal corresponding entries.</b> That gives two equations in x and y: add them to eliminate y.',
    solve: function (v) { var s = v.P + v.Q, x = s / 3, y = v.P - 2 * x; return { given: ['2x + y = ' + v.P + ' (top-left)', 'x − y = ' + v.Q + ' (bottom-right)', 'find x + y'],
      steps: [S('Add the two equations: 3x =', v.P + ' + (' + v.Q + ')', s, '(2x + y) + (x − y) = ' + nn(v.P) + ' + (' + nn(v.Q) + ').'), S('x', s + ' ÷ 3', x, nn(s) + ' ÷ 3.', 3), S('y', v.P + ' − 2 × ' + nn(x), y, 'From 2x + y = ' + nn(v.P) + '.', 3), S('x + y', 'add', x + y, nn(x) + ' + ' + nn(y) + '.', 3)],
      final: 'x + y = ' + nn(x + y) + '.', work: W('3x = ' + nn(s) + ', x = ' + nn(x) + ', y = ' + nn(y) + '.', 'x + y = <b>' + nn(x + y) + '</b>.'), ans: x + y }; } });
  tpl({ id: 'mx-size', tool: 'mat', name: 'Matrices: the size of a product',
    re: /^A is an? (\d+)×(\d+) matrix and AB is an? (\d+)×(\d+) matrix\. How many entries does B contain\?$/i,
    get: function (m) { return N(m[1]) === N(m[3]) ? { m: N(m[1]), n: N(m[2]), p: N(m[4]) } : null; },
    gen: function () { return { m: ri(2, 5), n: ri(2, 5), p: ri(2, 6) }; },
    text: function (v) { return 'A is a ' + v.m + '×' + v.n + ' matrix and AB is a ' + v.m + '×' + v.p + ' matrix. How many entries does B contain?'; },
    ask: 'How many entries?', facts: '<b>Matrix product sizes:</b> (m×n)(n×p) = m×p. B must have as many rows as A has columns, and as many columns as AB has.',
    solve: function (v) { return { given: ['A is ' + v.m + '×' + v.n, 'AB is ' + v.m + '×' + v.p, 'entries in B'],
      steps: [S('The number of rows of B', 'equal to the columns of A', v.n, 'A has ' + nn(v.n) + ' columns, so B has ' + nn(v.n) + ' rows.'), S('The number of columns of B', 'equal to the columns of AB', v.p, 'AB has ' + nn(v.p) + ' columns, and they come from B.'), S('The number of entries in B', 'rows × columns', v.n * v.p, nn(v.n) + ' × ' + nn(v.p) + '.')],
      final: nn(v.n * v.p) + ' entries.', work: W('B is ' + nn(v.n) + '×' + nn(v.p) + '.', 'Entries = <b>' + nn(v.n * v.p) + '</b>.'), ans: v.n * v.p }; } });
  tpl({ id: 'mx-2x', tool: 'mat', name: 'Matrices: solve 2X + A = B',
    re: /^Matrices satisfy 2X\+A=B\. The first row of A is \((\d+), (\d+)\); the first row of B is \((\d+), (\d+)\)\. Find the sum of the entries in the first row of X\.$/i,
    get: function (m) { return { a1: N(m[1]), a2: N(m[2]), b1: N(m[3]), b2: N(m[4]) }; },
    gen: function () { var a1 = ri(1, 8), a2 = ri(1, 8); return { a1: a1, a2: a2, b1: a1 + 2 * ri(1, 6), b2: a2 + 2 * ri(1, 6) }; },
    text: function (v) { return 'Matrices satisfy 2X+A=B. The first row of A is (' + v.a1 + ', ' + v.a2 + '); the first row of B is (' + v.b1 + ', ' + v.b2 + '). Find the sum of the entries in the first row of X.'; },
    ask: 'Find the sum.', facts: '<b>Rearrange:</b> 2X = B − A, so X = (B − A) ÷ 2, entry by entry.',
    solve: function (v) { var x1 = (v.b1 - v.a1) / 2, x2 = (v.b2 - v.a2) / 2; return { given: ['2X + A = B', 'A: (' + v.a1 + ', ' + v.a2 + '), B: (' + v.b1 + ', ' + v.b2 + ')'],
      steps: [S('The first entry of X', '(' + v.b1 + ' − ' + v.a1 + ') ÷ 2', x1, nn(v.b1 - v.a1) + ' ÷ 2.', 3), S('The second entry of X', '(' + v.b2 + ' − ' + v.a2 + ') ÷ 2', x2, nn(v.b2 - v.a2) + ' ÷ 2.', 3), S('The sum of the entries', 'add', x1 + x2, nn(x1) + ' + ' + nn(x2) + '.', 3)],
      final: nn(x1 + x2) + '.', work: W('X row = (' + nn(x1) + ', ' + nn(x2) + ').', 'Sum = <b>' + nn(x1 + x2) + '</b>.'), ans: x1 + x2 }; } });
  tpl({ id: 'mx-ab', tool: 'mat', name: 'Matrices: A + B and A − B give the entries',
    re: /^For corresponding entries a and b of two matrices, the same entry in A\+B is (-?\d+) and in A-B is (-?\d+)\. Find the entry in 3A\+B\.$/i,
    get: function (m) { return (N(m[1]) + N(m[2])) % 2 === 0 ? { S: N(m[1]), D: N(m[2]) } : null; },
    gen: function () { var a = ri(-3, 9), b = ri(-3, 9); return { S: a + b, D: a - b }; },
    text: function (v) { return 'For corresponding entries a and b of two matrices, the same entry in A+B is ' + v.S + ' and in A−B is ' + v.D + '. Find the entry in 3A+B.'; },
    ask: 'Find the entry in 3A + B.', facts: '<b>Entry by entry:</b> a + b and a − b are known. Add them to get 2a; subtract to get 2b.',
    solve: function (v) { var a = (v.S + v.D) / 2, b = (v.S - v.D) / 2, r = 3 * a + b; return { given: ['a + b = ' + v.S, 'a − b = ' + v.D, '3a + b'],
      steps: [S('a', '(' + v.S + ' + (' + v.D + ')) ÷ 2', a, 'Adding the equations gives 2a = ' + nn(v.S + v.D) + '.', 3), S('b', '(' + v.S + ' − (' + v.D + ')) ÷ 2', b, 'Subtracting gives 2b = ' + nn(v.S - v.D) + '.', 3), S('3a + b', '3 × ' + nn(a) + ' + ' + nn(b), r, '3(' + nn(a) + ') + (' + nn(b) + ').', 3)],
      final: nn(r) + '.', work: W('a = ' + nn(a) + ', b = ' + nn(b) + '.', '3a + b = <b>' + nn(r) + '</b>.'), ans: r }; } });
  tpl({ id: 'mx-col', tool: 'mat', name: 'Matrices: a column of 3A − 2B',
    re: /^The first column of A is \((-?\d+), (-?\d+)\) and of B is \((-?\d+), (-?\d+)\)\. Let C=3A-2B\. Find the difference between the top and bottom entries of the first column of C \(top minus bottom\)\.$/i,
    get: function (m) { return { a1: N(m[1]), a2: N(m[2]), b1: N(m[3]), b2: N(m[4]) }; },
    gen: function () { return { a1: ri(1, 8), a2: ri(1, 8), b1: ri(1, 8), b2: ri(1, 8) }; },
    text: function (v) { return 'The first column of A is (' + v.a1 + ', ' + v.a2 + ') and of B is (' + v.b1 + ', ' + v.b2 + '). Let C=3A−2B. Find the difference between the top and bottom entries of the first column of C (top minus bottom).'; },
    ask: 'Find top − bottom.', facts: '<b>Scalar multiples entry by entry:</b> multiply each entry of A by 3 and each of B by 2, then subtract the matching entries.',
    solve: function (v) { var t = 3 * v.a1 - 2 * v.b1, b = 3 * v.a2 - 2 * v.b2; return { given: ['A column (' + v.a1 + ', ' + v.a2 + '), B column (' + v.b1 + ', ' + v.b2 + ')', 'C = 3A − 2B'],
      steps: [S('The top entry of C', '3 × ' + v.a1 + ' − 2 × ' + v.b1, t, nn(3 * v.a1) + ' − ' + nn(2 * v.b1) + '.'), S('The bottom entry of C', '3 × ' + v.a2 + ' − 2 × ' + v.b2, b, nn(3 * v.a2) + ' − ' + nn(2 * v.b2) + '.'), S('Top minus bottom', t + ' − (' + b + ')', t - b, nn(t) + ' − (' + nn(b) + ').')],
      final: nn(t - b) + '.', work: W('C column = (' + nn(t) + ', ' + nn(b) + ').', 'Top − bottom = <b>' + nn(t - b) + '</b>.'), ans: t - b }; } });
  tpl({ id: 'mx-k', tool: 'mat', name: 'Matrices: find k in 3(kA) − 2A',
    re: /^A matrix A has a nonzero entry (\d+)\. In 3\(kA\)-2A, the corresponding entry is (\d+)\. Find k\.$/i,
    get: function (m) { return { a: N(m[1]), e: N(m[2]) }; },
    gen: function () { var a = ri(2, 6), k = ri(2, 8); return { a: a, e: (3 * k - 2) * a }; },
    text: function (v) { return 'A matrix A has a nonzero entry ' + v.a + '. In 3(kA)−2A, the corresponding entry is ' + v.e + '. Find k.'; },
    ask: 'Find k.', facts: '<b>3(kA) − 2A = (3k − 2)A</b>, so each entry is (3k − 2) times the entry of A.',
    solve: function (v) { var f = v.e / v.a, k = (f + 2) / 3; return { given: ['entry of A: ' + v.a, 'entry of 3(kA) − 2A: ' + v.e],
      steps: [S('The multiplier 3k − 2', v.e + ' ÷ ' + v.a, f, 'The entry of (3k − 2)A is (3k − 2) × ' + nn(v.a) + ' = ' + nn(v.e) + '.', 3), S('3k', f + ' + 2', f + 2, nn(f) + ' + 2.', 3), S('k', (f + 2) + ' ÷ 3', k, nn(f + 2) + ' ÷ 3.', 3)],
      final: 'k = ' + nn(k) + '.', work: W('(3k − 2) × ' + nn(v.a) + ' = ' + nn(v.e) + '.', 'k = <b>' + nn(k) + '</b>.'), ans: k }; } });
  tpl({ id: 'mx-prod', tool: 'mat', name: 'Matrices: products AB and BA',
    re: new RegExp('^Let A=' + PM + ' and B=' + PM + '\\. The top-left entry of AB is (-?\\d+)\\. Find the bottom-right entry of BA\\.$', 'i'),
    get: function (m) { return { a: N(m[1]), c: N(m[3]), d: N(m[4]), p: N(m[5]), q: N(m[6]), r: N(m[7]), s: N(m[8]), T: N(m[9]) }; },
    gen: function () { var a = ri(1, 4), c = ri(1, 4), d = ri(1, 5), p = ri(1, 5), q = ri(1, 4), r = ri(1, 4), s = ri(1, 5), x = ri(1, 6); return { a: a, c: c, d: d, p: p, q: q, r: r, s: s, T: a * p + x * r }; },
    text: function (v) { return 'Let A=\\begin{pmatrix}' + v.a + '&x\\\\' + v.c + '&' + v.d + '\\end{pmatrix} and B=\\begin{pmatrix}' + v.p + '&' + v.q + '\\\\' + v.r + '&' + v.s + '\\end{pmatrix}. The top-left entry of AB is ' + v.T + '. Find the bottom-right entry of BA.'; },
    ask: 'Find the bottom-right entry of BA.', facts: '<b>Entry (row i, column j) of a product</b> = row i of the first matrix × column j of the second. The top-left of AB uses row 1 of A and column 1 of B.',
    solve: function (v) { var x = (v.T - v.a * v.p) / v.r, ba = v.r * x + v.s * v.d; return { given: ['A = [[' + v.a + ', x], [' + v.c + ', ' + v.d + ']]', 'B = [[' + v.p + ', ' + v.q + '], [' + v.r + ', ' + v.s + ']]', '(AB) top-left = ' + v.T],
      steps: [S('The top-left of AB: ' + v.a + '×' + v.p + ' + x×' + v.r + '. The known part ' + v.a + '×' + v.p, 'row 1 of A, column 1 of B', v.a * v.p, nn(v.a) + ' × ' + nn(v.p) + '.'), S('x', '(' + v.T + ' − ' + v.a * v.p + ') ÷ ' + v.r, x, nn(v.T) + ' = ' + nn(v.a * v.p) + ' + ' + nn(v.r) + 'x.', 3), S('The bottom-right of BA: row 2 of B × column 2 of A = ' + v.r + 'x + ' + v.s + '×' + v.d + '. The first part', v.r + ' × ' + nn(x), v.r * x, nn(v.r) + ' × ' + nn(x) + '.', 3), S('The bottom-right entry of BA', v.r * x + ' + ' + v.s * v.d, ba, nn(v.r * x) + ' + ' + nn(v.s * v.d) + '.', 3)],
      final: nn(ba) + '.', work: W('x = ' + nn(x) + '.', 'BA bottom-right = ' + nn(v.r) + '×' + nn(x) + ' + ' + nn(v.s) + '×' + nn(v.d) + ' = <b>' + nn(ba) + '</b>.'), ans: ba }; } });
  tpl({ id: 'mx-map', tool: 'mat', name: 'Matrices: apply a transformation twice',
    re: /^A transformation maps \(x,y\) to \(x\+y,2x\)\. Starting from \((-?\d+),(-?\d+)\), apply it twice\. Find the final first coordinate\.$/i,
    get: function (m) { return { x: N(m[1]), y: N(m[2]) }; },
    gen: function () { return { x: ri(-4, 8), y: ri(-4, 8) }; },
    text: function (v) { return 'A transformation maps (x,y) to (x+y,2x). Starting from (' + v.x + ',' + v.y + '), apply it twice. Find the final first coordinate.'; },
    ask: 'Find the final first coordinate.', facts: '<b>Apply the rule one step at a time:</b> the new x is the old x + y; the new y is 2 × the old x. Use the NEW pair for the second step.',
    solve: function (v) { var x1 = v.x + v.y, y1 = 2 * v.x, x2 = x1 + y1; return { given: ['(x, y) → (x + y, 2x)', 'start (' + v.x + ', ' + v.y + ')', 'apply twice'],
      steps: [S('The first coordinate after one step', v.x + ' + ' + v.y, x1, nn(v.x) + ' + ' + nn(v.y) + '.'), S('The second coordinate after one step', '2 × ' + v.x, y1, '2 × ' + nn(v.x) + '.'), S('The first coordinate after the second step', x1 + ' + ' + y1, x2, nn(x1) + ' + ' + nn(y1) + '.')],
      final: nn(x2) + '.', work: W('(' + nn(v.x) + ', ' + nn(v.y) + ') → (' + nn(x1) + ', ' + nn(y1) + ') → (' + nn(x2) + ', ' + nn(2 * x1) + ').', 'First coordinate = <b>' + nn(x2) + '</b>.'), ans: x2 }; } });
  tpl({ id: 'mx-shop', tool: 'mat', name: 'Matrices: unit prices from two purchases',
    re: /^A shop.s matrix model uses unit prices p and b\. Two pens and three books cost \$(\d+); three pens and two books cost \$(\d+)\. Find the cost of five pens and one book, in dollars\.$/i,
    get: function (m) { return { A: N(m[1]), B: N(m[2]) }; },
    gen: function () { var p = ri(1, 6), b = ri(1, 7); return { A: 2 * p + 3 * b, B: 3 * p + 2 * b }; },
    text: function (v) { return 'A shop’s matrix model uses unit prices p and b. Two pens and three books cost $' + v.A + '; three pens and two books cost $' + v.B + '. Find the cost of five pens and one book, in dollars.'; },
    ask: 'Find the cost ($).', facts: '<b>Look for a shortcut:</b> adding the two purchases gives 5 pens and 5 books; subtracting gives 1 pen − 1 book. But solving the pair for p and b is always safe.',
    solve: function (v) { var s = (v.A + v.B) / 5, d = v.B - v.A, p = (s + d) / 2, b = (s - d) / 2, c = 5 * p + b; return { given: ['2p + 3b = ' + v.A, '3p + 2b = ' + v.B, '5p + b'],
      steps: [S('Add the equations: p + b =', '(' + v.A + ' + ' + v.B + ') ÷ 5', s, '5p + 5b = ' + nn(v.A + v.B) + '.', 3), S('Subtract (second − first): p − b =', v.B + ' − ' + v.A, d, 'p − b = ' + nn(d) + '.'), S('p, the price of a pen ($)', '(' + nn(s) + ' + ' + nn(d) + ') ÷ 2', p, 'Add p + b and p − b: 2p.', 3), S('b, the price of a book ($)', nn(s) + ' − ' + nn(p), b, 'From p + b.', 3), S('5p + b ($)', '5 × ' + nn(p) + ' + ' + nn(b), c, nn(5 * p) + ' + ' + nn(b) + '.', 3)],
      final: '$' + nn(c) + '.', work: W('p = ' + nn(p) + ', b = ' + nn(b) + '.', '5p + b = <b>$' + nn(c) + '</b>.'), ans: c }; } });
  tpl({ id: 'mx-profit', tool: 'mat', name: 'Matrices: profit from a quantity-by-margin product',
    re: /^A shop sells (\d+) item A and (\d+) item B\. Their selling prices are \$(\d+) and \$(\d+); unit costs are \$(\d+) and \$(\d+)\. A fixed delivery cost is \$(\d+)\. Use a quantity-by-margin matrix product to find profit in dollars\.$/i,
    get: function (m) { return { qa: N(m[1]), qb: N(m[2]), pa: N(m[3]), pb: N(m[4]), ca: N(m[5]), cb: N(m[6]), f: N(m[7]) }; },
    gen: function () { return { qa: ri(2, 8), qb: ri(2, 9), pa: ri(6, 12), pb: ri(8, 16), ca: ri(2, 5), cb: ri(3, 7), f: ri(2, 9) }; },
    text: function (v) { return 'A shop sells ' + v.qa + ' item A and ' + v.qb + ' item B. Their selling prices are $' + v.pa + ' and $' + v.pb + '; unit costs are $' + v.ca + ' and $' + v.cb + '. A fixed delivery cost is $' + v.f + '. Use a quantity-by-margin matrix product to find profit in dollars.'; },
    ask: 'Find the profit ($).', facts: '<b>Margin</b> = selling price − unit cost. Profit = (quantities) × (margins) − fixed cost. The product of the 1×2 quantity row and the 2×1 margin column is one number.',
    solve: function (v) { var ma = v.pa - v.ca, mb = v.pb - v.cb, gross = v.qa * ma + v.qb * mb, pr = gross - v.f; return { given: ['quantities (' + v.qa + ', ' + v.qb + ')', 'prices ' + v.pa + ', ' + v.pb + '; costs ' + v.ca + ', ' + v.cb, 'fixed cost $' + v.f],
      steps: [S('The margin on item A ($)', v.pa + ' − ' + v.ca, ma, nn(v.pa) + ' − ' + nn(v.ca) + '.'), S('The margin on item B ($)', v.pb + ' − ' + v.cb, mb, nn(v.pb) + ' − ' + nn(v.cb) + '.'), S('The matrix product (' + v.qa + ' ' + v.qb + ')(margins) ($)', v.qa + ' × ' + ma + ' + ' + v.qb + ' × ' + mb, gross, nn(v.qa * ma) + ' + ' + nn(v.qb * mb) + '.'), S('The profit after the delivery cost ($)', gross + ' − ' + v.f, pr, nn(gross) + ' − ' + nn(v.f) + '.')],
      final: '$' + nn(pr) + '.', work: W('Margins ' + nn(ma) + ' and ' + nn(mb) + '; margin total ' + nn(gross) + '.', 'Profit = ' + nn(gross) + ' − ' + nn(v.f) + ' = <b>$' + nn(pr) + '</b>.'), ans: pr }; } });

  /* ================= Upper Sec: cumulative frequency, sets, vectors, circles, congruence ================= */
  tpl({ id: 'cf-xclass', tool: 'stat2', name: 'Cumulative frequency: a missing class, then a percentage',
    re: new RegExp('^Four successive class frequencies are (\\d+), x, (\\d+), (\\d+)\\. The cumulative frequency after class 3 is (\\d+)\\. Find the percentage of all observations in class 2, to 3 decimal places\\.$', 'i'),
    get: function (m) { return N(m[4]) - N(m[1]) - N(m[2]) > 0 ? { a: N(m[1]), c: N(m[2]), d: N(m[3]), cf: N(m[4]) } : null; },
    gen: function () { var a = ri(3, 9), c = ri(3, 12); return { a: a, c: c, d: ri(3, 12), cf: a + c + ri(3, 12) }; },
    text: function (v) { return 'Four successive class frequencies are ' + v.a + ', x, ' + v.c + ', ' + v.d + '. The cumulative frequency after class 3 is ' + v.cf + '. Find the percentage of all observations in class 2, to 3 decimal places.'; },
    ask: 'Find the percentage.', facts: '<b>Cumulative frequency</b> after class 3 is the running total of classes 1 to 3. Use it to find x, then the total of all four classes.',
    solve: function (v) { var x = v.cf - v.a - v.c, tot = v.cf + v.d, p = x / tot * 100; return { given: ['frequencies ' + v.a + ', x, ' + v.c + ', ' + v.d, 'cumulative frequency after class 3 = ' + v.cf],
      steps: [S('x, the frequency of class 2', v.cf + ' − ' + v.a + ' − ' + v.c, x, 'The first three classes add to ' + nn(v.cf) + '.'), S('The total of all observations', v.cf + ' + ' + v.d, tot, 'Add class 4.'), S('The percentage in class 2 (3 d.p.)', x + ' ÷ ' + tot + ' × 100', p, nn(x) + ' ÷ ' + nn(tot) + ' × 100.', 3)],
      final: R3(p) + '%.', work: W('x = ' + nn(x) + '; total = ' + nn(tot) + '.', 'Percentage = ' + nn(x) + '/' + nn(tot) + ' × 100 = <b>' + R3(p) + '%</b>.'), ans: p }; } });
  tpl({ id: 'cf-pct', tool: 'stat2', name: 'Cumulative frequency: through the first two classes',
    re: /^A frequency table has three classes\. The total is (\d+); class 1 contains (\d+)% and class 2 contains (\d+)% of the observations\. Find the cumulative frequency through class 2\.$/i,
    get: function (m) { return { T: N(m[1]), a: N(m[2]), b: N(m[3]) }; },
    gen: function () { return { T: ri(4, 30) * 10, a: pick([10, 15, 20, 25, 30]), b: pick([10, 15, 20, 25]) }; },
    text: function (v) { return 'A frequency table has three classes. The total is ' + v.T + '; class 1 contains ' + v.a + '% and class 2 contains ' + v.b + '% of the observations. Find the cumulative frequency through class 2.'; },
    ask: 'Find the cumulative frequency.', facts: '<b>Cumulative frequency</b> through class 2 = class 1 + class 2. Add the percentages first, then take that percentage of the total.',
    solve: function (v) { var p = v.a + v.b, cf = v.T * p / 100; return { given: ['total ' + v.T, 'class 1 ' + v.a + '%, class 2 ' + v.b + '%'],
      steps: [S('The percentage in classes 1 and 2', v.a + ' + ' + v.b, p, nn(v.a) + '% + ' + nn(v.b) + '%.'), S('The cumulative frequency through class 2', p + '% of ' + v.T, cf, nn(p / 100) + ' × ' + nn(v.T) + '.', 3)],
      final: nn(cf) + '.', work: W(nn(p) + '% of ' + nn(v.T) + '.', '<b>' + nn(cf) + '</b>.'), ans: cf }; } });
  tpl({ id: 'cf-median', tool: 'stat2', name: 'Cumulative frequency: the median from a straight segment',
    re: /^A cumulative-frequency curve for (\d+) observations is a straight segment from \((\d+), (\d+)\) to \((\d+), (\d+)\), with coordinates \(value, cumulative frequency\)\. Estimate the median value\.$/i,
    get: function (m) { var n = N(m[1]); return N(m[3]) < n / 2 && N(m[5]) > n / 2 ? { n: n, x1: N(m[2]), y1: N(m[3]), x2: N(m[4]), y2: N(m[5]) } : null; },
    gen: function () { var n = 2 * ri(20, 60), y1 = ri(5, n / 2 - 5), y2 = ri(n / 2 + 5, n); return { n: n, x1: ri(5, 20), y1: y1, x2: ri(30, 60), y2: y2 }; },
    text: function (v) { return 'A cumulative-frequency curve for ' + v.n + ' observations is a straight segment from (' + v.x1 + ', ' + v.y1 + ') to (' + v.x2 + ', ' + v.y2 + '), with coordinates (value, cumulative frequency). Estimate the median value.'; },
    ask: 'Estimate the median.', facts: '<b>The median</b> is read at cumulative frequency n ÷ 2. On a straight segment use proportion: how far along the segment is n ÷ 2?',
    solve: function (v) { var h = v.n / 2, f = (h - v.y1) / (v.y2 - v.y1), m = v.x1 + f * (v.x2 - v.x1); return { given: ['n = ' + v.n, 'segment (' + v.x1 + ', ' + v.y1 + ') to (' + v.x2 + ', ' + v.y2 + ')', 'the median'],
      steps: [S('The median is at cumulative frequency', v.n + ' ÷ 2', h, 'Half of the observations.'), S('The fraction of the way up the segment', '(' + h + ' − ' + v.y1 + ') ÷ (' + v.y2 + ' − ' + v.y1 + ')', f, nn(h - v.y1) + ' ÷ ' + nn(v.y2 - v.y1) + '.', 4), S('The median value', v.x1 + ' + fraction × (' + v.x2 + ' − ' + v.x1 + ')', m, nn(v.x1) + ' + ' + R3(f, 4) + ' × ' + nn(v.x2 - v.x1) + '.', 3)],
      final: 'The median is about ' + nn(m) + '.', work: W('Read at CF = ' + nn(h) + '.', 'Median = ' + nn(v.x1) + ' + ' + R3(f, 4) + ' × ' + nn(v.x2 - v.x1) + ' = <b>' + nn(m) + '</b>.'), ans: m }; },
    draw: function (svg, G, sa, v) { var h = v.n / 2, f = function (x) { return v.y1 + (x - v.x1) * (v.y2 - v.y1) / (v.x2 - v.x1); }, m = v.x1 + (h - v.y1) / (v.y2 - v.y1) * (v.x2 - v.x1);
      CH.plot(svg, function (x) { return x >= v.x1 && x <= v.x2 ? f(x) : NaN; }, v.x1 - 4, v.x2 + 4, { hy: [{ y: h, t: 'CF = ' + nn(h), c: '#d6336c' }], marks: [{ x: v.x1, y: v.y1, t: '(' + v.x1 + ', ' + v.y1 + ')', c: '#1c6fb8' }, { x: v.x2, y: v.y2, t: '(' + v.x2 + ', ' + v.y2 + ')', c: '#1c6fb8' }, { x: m, y: h, t: sa ? 'median ' + nn(Math.round(m * 100) / 100) : 'median = ?', c: sa ? '#2f9e55' : '#d6336c' }] }); } });
  tpl({ id: 'cf-top20', tool: 'stat2', name: 'Cumulative frequency: where to read the top 20%',
    re: /^A CF curve represents (\d+) people\. To identify the highest-scoring (\d+)%, at which cumulative frequency should the cutoff be read\?$/i,
    get: function (m) { return { n: N(m[1]), p: N(m[2]) }; },
    gen: function () { return { n: ri(40, 200), p: pick([10, 20, 25, 30]) }; },
    text: function (v) { return 'A CF curve represents ' + v.n + ' people. To identify the highest-scoring ' + v.p + '%, at which cumulative frequency should the cutoff be read?'; },
    ask: 'Find the cumulative frequency.', facts: '<b>The top p%</b> is what is LEFT above the cutoff, so the cutoff is at (100 − p)% of the total.',
    solve: function (v) { var below = 100 - v.p, cf = v.n * below / 100; return { given: [v.n + ' people', 'the highest-scoring ' + v.p + '%'],
      steps: [S('The percentage BELOW the cutoff', '100 − ' + v.p, below, 'The top ' + nn(v.p) + '% lies above the cutoff.'), S('The cumulative frequency at the cutoff', below + '% of ' + v.n, cf, nn(below / 100) + ' × ' + nn(v.n) + '.', 3)],
      final: nn(cf) + '.', work: W(nn(below) + '% of ' + nn(v.n) + '.', '<b>' + nn(cf) + '</b>.'), ans: cf }; } });
  tpl({ id: 'cf-between', tool: 'stat2', name: 'Cumulative frequency: the percentage between two marks',
    re: new RegExp('^For (\\d+) students, the cumulative counts at marks (\\d+) and (\\d+) are (\\d+) and (\\d+)\\. What percentage scored more than (\\d+) but at most (\\d+)\\? Give your answer to 3 decimal places\\.$', 'i'),
    get: function (m) { return { n: N(m[1]), lo: N(m[2]), hi: N(m[3]), c1: N(m[4]), c2: N(m[5]) }; },
    gen: function () { var n = ri(60, 200), c1 = ri(10, Math.floor(n / 3)), c2 = ri(Math.ceil(n / 2), n - 5); return { n: n, lo: 40, hi: 70, c1: c1, c2: c2 }; },
    text: function (v) { return 'For ' + v.n + ' students, the cumulative counts at marks ' + v.lo + ' and ' + v.hi + ' are ' + v.c1 + ' and ' + v.c2 + '. What percentage scored more than ' + v.lo + ' but at most ' + v.hi + '? Give your answer to 3 decimal places.'; },
    ask: 'Find the percentage.', facts: '<b>Between two marks</b> = cumulative count at the higher mark − cumulative count at the lower mark.',
    solve: function (v) { var k = v.c2 - v.c1, p = k / v.n * 100; return { given: ['n = ' + v.n, 'CF at ' + v.lo + ' = ' + v.c1 + ', at ' + v.hi + ' = ' + v.c2],
      steps: [S('The students scoring more than ' + v.lo + ' but at most ' + v.hi, v.c2 + ' − ' + v.c1, k, nn(v.c2) + ' − ' + nn(v.c1) + '.'), S('As a percentage (3 d.p.)', k + ' ÷ ' + v.n + ' × 100', p, nn(k) + ' ÷ ' + nn(v.n) + ' × 100.', 3)],
      final: R3(p) + '%.', work: W(nn(v.c2) + ' − ' + nn(v.c1) + ' = ' + nn(k) + '.', 'Percentage = <b>' + R3(p) + '%</b>.'), ans: p }; } });
  tpl({ id: 'cf-ratio', tool: 'stat2', name: 'Cumulative frequency: a ratio of numbers above two marks',
    re: /^For (\d+) scores, the cumulative frequency at (\d+) is (\d+), and at (\d+) it is (\d+)\. Find the ratio \(number above (\d+)\)\/\(number above (\d+)\), as a fraction or decimal\.$/i,
    get: function (m) { return { n: N(m[1]), c1: N(m[3]), c2: N(m[5]) }; },
    gen: function () { var n = ri(60, 160), c1 = ri(10, Math.floor(n / 3)), c2 = ri(Math.ceil(n / 2), n - 5); return { n: n, lo: 40, hi: 70, c1: c1, c2: c2 }; },
    text: function (v) { return 'For ' + v.n + ' scores, the cumulative frequency at ' + (v.lo || 40) + ' is ' + v.c1 + ', and at ' + (v.hi || 70) + ' it is ' + v.c2 + '. Find the ratio (number above ' + (v.hi || 70) + ')/(number above ' + (v.lo || 40) + '), as a fraction or decimal.'; },
    ask: 'Find the ratio.', facts: '<b>Number above a mark</b> = total − cumulative frequency at that mark.',
    solve: function (v) { var a1 = v.n - v.c1, a2 = v.n - v.c2, r = a2 / a1; return { given: ['n = ' + v.n, 'CF at the lower mark ' + v.c1 + ', at the higher ' + v.c2],
      steps: [S('The number above the lower mark', v.n + ' − ' + v.c1, a1, nn(v.n) + ' − ' + nn(v.c1) + '.'), S('The number above the higher mark', v.n + ' − ' + v.c2, a2, nn(v.n) + ' − ' + nn(v.c2) + '.'), S('The ratio (above higher) ÷ (above lower)', a2 + ' ÷ ' + a1, r, nn(a2) + '/' + nn(a1) + '.', 4)],
      final: nn(a2) + '/' + nn(a1) + ' = ' + R3(r, 4) + '.', work: W('Above lower: ' + nn(a1) + '; above higher: ' + nn(a2) + '.', 'Ratio = <b>' + R3(r, 4) + '</b>.'), ans: r }; } });
  tpl({ id: 'cf-pct75', tool: 'stat2', name: 'Cumulative frequency: a straight segment through the 75th percentile',
    re: /^For (\d+) observations, the 75th percentile is estimated as (\d+)\. Between values (\d+) and (\d+), the cumulative-frequency curve is straight and starts at cumulative frequency (\d+)\. Find its cumulative count at (\d+)\.$/i,
    get: function (m) { return N(m[4]) === N(m[6]) && N(m[2]) > N(m[3]) && N(m[2]) < N(m[4]) ? { n: N(m[1]), q: N(m[2]), x1: N(m[3]), x2: N(m[4]), y1: N(m[5]) } : null; },
    gen: function () { var n = 4 * ri(15, 40), x1 = ri(5, 15), x2 = x1 + 20; return { n: n, q: x1 + 15, x1: x1, x2: x2, y1: n / 2 }; },
    text: function (v) { return 'For ' + v.n + ' observations, the 75th percentile is estimated as ' + v.q + '. Between values ' + v.x1 + ' and ' + v.x2 + ', the cumulative-frequency curve is straight and starts at cumulative frequency ' + v.y1 + '. Find its cumulative count at ' + v.x2 + '.'; },
    ask: 'Find the cumulative count.', facts: '<b>The 75th percentile</b> is at cumulative frequency 0.75n. On a straight segment the count rises by the same amount for every unit of value.',
    solve: function (v) { var yq = 0.75 * v.n, slope = (yq - v.y1) / (v.q - v.x1), y2 = v.y1 + slope * (v.x2 - v.x1); return { given: ['n = ' + v.n, '75th percentile at value ' + v.q, 'straight from (' + v.x1 + ', ' + v.y1 + ')'],
      steps: [S('The cumulative frequency at the 75th percentile', '0.75 × ' + v.n, yq, '75% of ' + nn(v.n) + '.'), S('The rise per unit of value', '(' + yq + ' − ' + v.y1 + ') ÷ (' + v.q + ' − ' + v.x1 + ')', slope, nn(yq - v.y1) + ' ÷ ' + nn(v.q - v.x1) + '.', 4), S('The cumulative count at ' + v.x2, v.y1 + ' + slope × ' + (v.x2 - v.x1), y2, nn(v.y1) + ' + ' + R3(slope, 4) + ' × ' + nn(v.x2 - v.x1) + '.', 3)],
      final: nn(y2) + '.', work: W('CF at ' + nn(v.q) + ' = ' + nn(yq) + '; slope ' + nn(slope) + ' per unit.', 'At ' + nn(v.x2) + ': <b>' + nn(y2) + '</b>.'), ans: y2 }; } });
  tpl({ id: 'cf-q3', tool: 'stat2', name: 'Cumulative frequency: how far from the correct Q3 reading',
    re: /^For (\d+) observations, a student reads Q3 at cumulative frequency (\d+)\. How far below the correct cumulative-frequency position is this reading\?$/i,
    get: function (m) { return { n: N(m[1]), r: N(m[2]) }; },
    gen: function () { var n = 4 * ri(10, 50); return { n: n, r: n / 4 }; },
    text: function (v) { return 'For ' + v.n + ' observations, a student reads Q3 at cumulative frequency ' + v.r + '. How far below the correct cumulative-frequency position is this reading?'; },
    ask: 'How far below?', facts: '<b>Q3 is the upper quartile:</b> it is read at cumulative frequency 3n ÷ 4. (¼n is Q1, which is where this student read.)',
    solve: function (v) { var c = 0.75 * v.n; return { given: [v.n + ' observations', 'a student read Q3 at ' + v.r],
      steps: [S('The correct cumulative frequency for Q3', '¾ × ' + v.n, c, '3n ÷ 4 = ' + nn(v.n * 3) + ' ÷ 4.', 3), S('How far below the correct position', c + ' − ' + v.r, c - v.r, nn(c) + ' − ' + nn(v.r) + '.', 3)],
      final: nn(c - v.r) + '.', work: W('Q3 is at ' + nn(c) + '.', 'Difference = <b>' + nn(c - v.r) + '</b>.'), ans: c - v.r }; } });

  tpl({ id: 'se-subsets', tool: 'sets', name: 'Sets: subsets containing an element of B',
    re: /^A finite set A has (\d+) subsets\. B contains (\d+) elements, all outside A\. How many subsets of A\\?cup ?B contain at least one element of B\?$/i,
    get: function (m) { return { s: N(m[1]), b: N(m[2]) }; },
    gen: function () { return { s: Math.pow(2, ri(1, 6)), b: ri(1, 4) }; },
    text: function (v) { return 'A finite set A has ' + v.s + ' subsets. B contains ' + v.b + ' elements, all outside A. How many subsets of $A\\cup B$ contain at least one element of B?'; },
    ask: 'How many subsets?', facts: '<b>A set with n elements has 2ⁿ subsets.</b> "At least one element of B" = all subsets minus those with NO element of B.',
    solve: function (v) { var a = Math.round(Math.log2(v.s)), tot = Math.pow(2, a + v.b), none = v.s; return { given: ['A has ' + v.s + ' subsets', 'B has ' + v.b + ' elements, outside A'],
      steps: [S('The number of elements in A', 'the power of 2 that gives ' + v.s, a, '2^' + nn(a) + ' = ' + nn(v.s) + '.'), S('The number of subsets of A ∪ B', '2^(' + a + ' + ' + v.b + ')', tot, 'A ∪ B has ' + nn(a + v.b) + ' elements.'), S('Subsets with NO element of B', 'the subsets of A alone', none, 'They are exactly the ' + nn(v.s) + ' subsets of A.'), S('Subsets with at least one element of B', tot + ' − ' + none, tot - none, nn(tot) + ' − ' + nn(none) + '.')],
      final: nn(tot - none) + ' subsets.', work: W('A has ' + nn(a) + ' elements; A ∪ B has ' + nn(a + v.b) + ', so ' + nn(tot) + ' subsets.', nn(tot) + ' − ' + nn(none) + ' = <b>' + nn(tot - none) + '</b>.'), ans: tot - none }; } });
  tpl({ id: 'se-sub', tool: 'sets', name: 'Sets: inside A but outside B',
    re: /^B is a subset of A\. The universal set has (\d+) elements, A has (\d+), and B has (\d+)\. Find the number of elements outside B but inside A\.$/i,
    get: function (m) { return { u: N(m[1]), a: N(m[2]), b: N(m[3]) }; },
    gen: function () { var b = ri(2, 8), a = b + ri(2, 9); return { u: a + ri(5, 20), a: a, b: b }; },
    text: function (v) { return 'B is a subset of A. The universal set has ' + v.u + ' elements, A has ' + v.a + ', and B has ' + v.b + '. Find the number of elements outside B but inside A.'; },
    ask: 'Find the number.', facts: '<b>B inside A:</b> everything in B is already in A, so "in A but not in B" = n(A) − n(B). The universal set size does not matter.',
    solve: function (v) { return { given: ['n(ξ) = ' + v.u + ', n(A) = ' + v.a + ', n(B) = ' + v.b, 'B ⊂ A'],
      steps: [S('Elements in A but not in B', v.a + ' − ' + v.b, v.a - v.b, 'B is wholly inside A, so take B away from A: ' + nn(v.a) + ' − ' + nn(v.b) + '.')],
      final: nn(v.a - v.b) + '.', work: W('A − B = ' + nn(v.a) + ' − ' + nn(v.b) + ' = <b>' + nn(v.a - v.b) + '</b>.'), ans: v.a - v.b }; } });
  tpl({ id: 'se-survey', tool: 'sets', name: 'Sets: in A but not B from a survey',
    re: /^A survey of (\d+) people finds (\d+) in A, (\d+) in B, and (\d+) in neither\. How many are in A but not B\?$/i,
    get: function (m) { return { n: N(m[1]), a: N(m[2]), b: N(m[3]), z: N(m[4]) }; },
    gen: function () { var a = ri(8, 25), b = ri(6, 20), both = ri(2, 6), z = ri(2, 10); return { n: a + b - both + z, a: a, b: b, z: z }; },
    text: function (v) { return 'A survey of ' + v.n + ' people finds ' + v.a + ' in A, ' + v.b + ' in B, and ' + v.z + ' in neither. How many are in A but not B?'; },
    ask: 'How many in A but not B?', facts: '<b>Two-set Venn:</b> n(A ∪ B) = total − neither. n(A ∩ B) = n(A) + n(B) − n(A ∪ B). Then A only = n(A) − n(A ∩ B).',
    solve: function (v) { var u = v.n - v.z, both = v.a + v.b - u, ao = v.a - both; return { given: [v.n + ' people', v.a + ' in A, ' + v.b + ' in B, ' + v.z + ' in neither'],
      steps: [S('The number in A or B (or both)', v.n + ' − ' + v.z, u, 'Everyone except "neither".'), S('The number in BOTH A and B', v.a + ' + ' + v.b + ' − ' + u, both, 'The two circles overlap: add the circles and take away the union.'), S('The number in A but not B', v.a + ' − ' + both, ao, nn(v.a) + ' − ' + nn(both) + '.')],
      final: nn(ao) + '.', work: W('Union ' + nn(u) + ', both ' + nn(both) + '.', 'A only = <b>' + nn(ao) + '</b>.'), ans: ao }; },
    draw: function (svg, G, sa, v) { var u = v.n - v.z, both = v.a + v.b - u; MT.clear(svg); svg.setAttribute('viewBox', '0 0 900 300');
      svg.appendChild(el('rect', { x: 120, y: 20, width: 560, height: 260, rx: 10, fill: 'none', stroke: '#868e96', 'stroke-width': 2 })); svg.appendChild(el('circle', { cx: 320, cy: 150, r: 95, fill: '#cfe8ff', 'fill-opacity': 0.55, stroke: '#1c6fb8', 'stroke-width': 3 })); svg.appendChild(el('circle', { cx: 460, cy: 150, r: 95, fill: '#ffe3c2', 'fill-opacity': 0.55, stroke: '#c2570a', 'stroke-width': 3 }));
      tx(svg, 270, 150, sa ? nn(v.a - both) : '?', { s: 22 }); tx(svg, 390, 150, sa ? nn(both) : '?', { s: 22 }); tx(svg, 510, 150, sa ? nn(v.b - both) : '?', { s: 22 }); tx(svg, 150, 50, 'neither ' + v.z, { a: 'start', s: 16 }); tx(svg, 290, 45, 'A (' + v.a + ')', { s: 16, f: '#1c6fb8' }); tx(svg, 490, 45, 'B (' + v.b + ')', { s: 16, f: '#c2570a' }); tx(svg, 700, 150, v.n + ' people', { a: 'start', s: 16, f: '#52563e' }); } });
  tpl({ id: 'se-neither', tool: 'sets', name: 'Sets: neither set, from the Venn diagram',
    re: /^In a two-set Venn diagram, (\d+) elements belong to exactly one set, (\d+) to both, and (\d+) elements are in the universal set\. How many belong to neither set\?$/i,
    get: function (m) { return N(m[3]) - N(m[1]) - N(m[2]) >= 0 ? { one: N(m[1]), both: N(m[2]), u: N(m[3]) } : null; },
    gen: function () { var one = ri(8, 30), both = ri(2, 8); return { one: one, both: both, u: one + both + ri(1, 10) }; },
    text: function (v) { return 'In a two-set Venn diagram, ' + v.one + ' elements belong to exactly one set, ' + v.both + ' to both, and ' + v.u + ' elements are in the universal set. How many belong to neither set?'; },
    ask: 'How many in neither?', facts: '<b>Everything is in exactly one region:</b> only one set, both sets, or neither. Add the known regions and subtract from the universal set.',
    solve: function (v) { var k = v.one + v.both, z = v.u - k; return { given: [v.one + ' in exactly one set', v.both + ' in both', 'universal set ' + v.u],
      steps: [S('The elements in at least one set', v.one + ' + ' + v.both, k, nn(v.one) + ' + ' + nn(v.both) + '.'), S('The elements in neither set', v.u + ' − ' + k, z, nn(v.u) + ' − ' + nn(k) + '.')],
      final: nn(z) + '.', work: W(nn(v.one) + ' + ' + nn(v.both) + ' = ' + nn(k) + '.', 'Neither = ' + nn(v.u) + ' − ' + nn(k) + ' = <b>' + nn(z) + '</b>.'), ans: z }; } });
  tpl({ id: 'se-exactly2', tool: 'sets', name: 'Sets: elements in exactly two of three sets',
    re: /^For three sets, n\(A\\?cap ?B\)=(\d+), n\(A\\?cap ?C\)=(\d+) and n\(B\\?cap ?C\)=(\d+)\. These counts include the (\d+) elements in all three sets\. How many elements lie in exactly two sets\?$/i,
    get: function (m) { return { ab: N(m[1]), ac: N(m[2]), bc: N(m[3]), t: N(m[4]) }; },
    gen: function () { var t = ri(1, 5); return { ab: t + ri(2, 8), ac: t + ri(2, 8), bc: t + ri(2, 8), t: t }; },
    text: function (v) { return 'For three sets, $n(A\\cap B)=' + v.ab + '$, $n(A\\cap C)=' + v.ac + '$ and $n(B\\cap C)=' + v.bc + '$. These counts include the ' + v.t + ' elements in all three sets. How many elements lie in exactly two sets?'; },
    ask: 'How many in exactly two sets?', facts: '<b>Each pairwise overlap includes the elements in all three sets.</b> Remove those from each overlap to get the "exactly two" regions, then add.',
    solve: function (v) { var a = v.ab - v.t, b = v.ac - v.t, c = v.bc - v.t, T = a + b + c; return { given: ['n(A∩B) = ' + v.ab + ', n(A∩C) = ' + v.ac + ', n(B∩C) = ' + v.bc, v.t + ' elements in all three'],
      steps: [S('In A and B only', v.ab + ' − ' + v.t, a, nn(v.ab) + ' − ' + nn(v.t) + '.'), S('In A and C only', v.ac + ' − ' + v.t, b, nn(v.ac) + ' − ' + nn(v.t) + '.'), S('In B and C only', v.bc + ' − ' + v.t, c, nn(v.bc) + ' − ' + nn(v.t) + '.'), S('In exactly two sets', 'add the three', T, nn(a) + ' + ' + nn(b) + ' + ' + nn(c) + '.')],
      final: nn(T) + '.', work: W(nn(a) + ', ' + nn(b) + ', ' + nn(c) + '.', 'Total = <b>' + nn(T) + '</b>.'), ans: T }; } });
  tpl({ id: 'se-union3', tool: 'sets', name: 'Sets: the union of three sets',
    re: /^Three sets have sizes (\d+), (\d+), (\d+)\. Their pairwise intersections have sizes (\d+), (\d+), (\d+), each including the (\d+) elements in all three\. Find the union size\.$/i,
    get: function (m) { return { s: [N(m[1]), N(m[2]), N(m[3])], p: [N(m[4]), N(m[5]), N(m[6])], t: N(m[7]) }; },
    gen: function () { var t = ri(1, 4); return { s: [ri(20, 35), ri(20, 35), ri(20, 35)], p: [t + ri(1, 6), t + ri(1, 6), t + ri(1, 6)], t: t }; },
    text: function (v) { return 'Three sets have sizes ' + v.s.join(', ') + '. Their pairwise intersections have sizes ' + v.p.join(', ') + ', each including the ' + v.t + ' elements in all three. Find the union size.'; },
    ask: 'Find the union size.', facts: '<b>Inclusion–exclusion:</b> n(A∪B∪C) = sum of the sets − sum of the pairwise overlaps + n(A∩B∩C).',
    solve: function (v) { var sS = v.s[0] + v.s[1] + v.s[2], pS = v.p[0] + v.p[1] + v.p[2], U = sS - pS + v.t; return { given: ['sizes ' + v.s.join(', '), 'overlaps ' + v.p.join(', '), v.t + ' in all three'],
      steps: [S('The sum of the three sets', v.s.join(' + '), sS, 'Add the sizes (overlaps counted twice or three times).'), S('The sum of the pairwise overlaps', v.p.join(' + '), pS, 'Add them.'), S('The union size', sS + ' − ' + pS + ' + ' + v.t, U, nn(sS) + ' − ' + nn(pS) + ' + ' + nn(v.t) + '.')],
      final: nn(U) + '.', work: W(nn(sS) + ' − ' + nn(pS) + ' + ' + nn(v.t) + '.', 'Union = <b>' + nn(U) + '</b>.'), ans: U }; } });

  tpl({ id: 'vc-mag', tool: 'vec', name: 'Vectors: a magnitude from (3k, 4k)',
    re: /^Vector v has components \((\d+)k,(\d+)k\) and magnitude (\d+), where k>0\. Find the magnitude of 2v-\(0,(\d+)\)\.$/i,
    get: function (m) { var p = N(m[1]), q = N(m[2]), r = Math.sqrt(p * p + q * q); return Math.abs(N(m[3]) / r - Math.round(N(m[3]) / r * 1000) / 1000) < 1e-9 ? { p: p, q: q, M: N(m[3]), c: N(m[4]) } : null; },
    gen: function () { var k = ri(1, 6), p = 3, q = 4; return { p: p, q: q, M: 5 * k, c: 4 * k * ri(1, 4) * 2 }; },
    text: function (v) { return 'Vector v has components (' + v.p + 'k,' + v.q + 'k) and magnitude ' + v.M + ', where k>0. Find the magnitude of 2v−(0,' + v.c + ').'; },
    ask: 'Find the magnitude.', facts: '<b>Magnitude</b> = √(x² + y²). Find k from |v|, then the components of 2v, subtract, and take the magnitude.',
    solve: function (v) { var r = Math.sqrt(v.p * v.p + v.q * v.q), k = v.M / r, x = 2 * v.p * k, y = 2 * v.q * k - v.c, mag = Math.sqrt(x * x + y * y); return { given: ['v = (' + v.p + 'k, ' + v.q + 'k), |v| = ' + v.M, '2v − (0, ' + v.c + ')'],
      steps: [S('The magnitude of (' + v.p + ', ' + v.q + ')', '√(' + v.p + '² + ' + v.q + '²)', r, 'The vector (' + nn(v.p) + 'k, ' + nn(v.q) + 'k) has magnitude ' + nn(r) + 'k.', 3), S('k', v.M + ' ÷ ' + nn(r), k, nn(v.M) + ' = ' + nn(r) + 'k.', 3), S('The x-component of 2v − (0, ' + v.c + ')', '2 × ' + v.p + ' × ' + nn(k), x, '2 × ' + nn(v.p) + 'k.', 3), S('The y-component of 2v − (0, ' + v.c + ')', '2 × ' + v.q + ' × ' + nn(k) + ' − ' + v.c, y, '2 × ' + nn(v.q * k) + ' − ' + nn(v.c) + '.', 3), S('The magnitude', '√(x² + y²)', mag, '√(' + nn(x * x) + ' + ' + nn(y * y) + ').', 3)],
      final: nn(mag) + '.', work: W('k = ' + nn(k) + '; 2v − (0, ' + nn(v.c) + ') = (' + nn(x) + ', ' + nn(y) + ').', 'Magnitude = <b>' + nn(mag) + '</b>.'), ans: mag }; } });
  tpl({ id: 'vc-umv', tool: 'vec', name: 'Vectors: the magnitude of u − v',
    re: /^Vectors u=\((\d+),(\d+)\) and v=\((\d+),(\d+)\)\. Find the magnitude of u-v\.$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), c: N(m[3]), d: N(m[4]) }; },
    gen: function () { var k = ri(1, 4), t = pick([[3, 4], [5, 12], [6, 8]]); return { a: ri(5, 15) + t[0] * k, b: ri(5, 15) + t[1] * k, c: 0, d: 0 } && (function () { var cx = ri(2, 6), cy = ri(2, 6); return { a: cx + t[0] * k, b: cy + t[1] * k, c: cx, d: cy }; })(); },
    text: function (v) { return 'Vectors u=(' + v.a + ',' + v.b + ') and v=(' + v.c + ',' + v.d + '). Find the magnitude of u−v.'; },
    ask: 'Find the magnitude.', facts: '<b>Subtract component by component</b>, then take the magnitude √(x² + y²).',
    solve: function (v) { var x = v.a - v.c, y = v.b - v.d, mag = Math.sqrt(x * x + y * y); return { given: ['u = (' + v.a + ', ' + v.b + ')', 'v = (' + v.c + ', ' + v.d + ')'],
      steps: [S('The x-component of u − v', v.a + ' − ' + v.c, x, nn(v.a) + ' − ' + nn(v.c) + '.'), S('The y-component of u − v', v.b + ' − ' + v.d, y, nn(v.b) + ' − ' + nn(v.d) + '.'), S('The magnitude', '√(' + x + '² + ' + y + '²)', mag, '√(' + nn(x * x) + ' + ' + nn(y * y) + ').', 3)],
      final: nn(mag) + '.', work: W('u − v = (' + nn(x) + ', ' + nn(y) + ').', '|u − v| = <b>' + nn(mag) + '</b>.'), ans: mag }; } });
  tpl({ id: 'vc-twice', tool: 'vec', name: 'Vectors: translated by u then by 2u',
    re: /^Point A\((\d+), (\d+)\) is translated by vector u, then by 2u, to B\((\d+), (\d+)\)\. Find the sum of the components of u\.$/i,
    get: function (m) { return { ax: N(m[1]), ay: N(m[2]), bx: N(m[3]), by: N(m[4]) }; },
    gen: function () { var ux = ri(1, 6), uy = ri(1, 6), ax = ri(0, 5), ay = ri(0, 5); return { ax: ax, ay: ay, bx: ax + 3 * ux, by: ay + 3 * uy }; },
    text: function (v) { return 'Point A(' + v.ax + ', ' + v.ay + ') is translated by vector u, then by 2u, to B(' + v.bx + ', ' + v.by + '). Find the sum of the components of u.'; },
    ask: 'Find the sum of the components of u.', facts: '<b>Two translations add:</b> u then 2u is a total of 3u. And 3u = B − A.',
    solve: function (v) { var dx = v.bx - v.ax, dy = v.by - v.ay, ux = dx / 3, uy = dy / 3; return { given: ['A(' + v.ax + ', ' + v.ay + ') → B(' + v.bx + ', ' + v.by + ')', 'translated by u then 2u'],
      steps: [S('The x-change AB', v.bx + ' − ' + v.ax, dx, 'The total translation is u + 2u = 3u.'), S('The y-change AB', v.by + ' − ' + v.ay, dy, nn(v.by) + ' − ' + nn(v.ay) + '.'), S('uₓ', dx + ' ÷ 3', ux, '3u = (' + nn(dx) + ', ' + nn(dy) + ').', 3), S('uᵧ', dy + ' ÷ 3', uy, nn(dy) + ' ÷ 3.', 3), S('The sum of the components', 'add', ux + uy, nn(ux) + ' + ' + nn(uy) + '.', 3)],
      final: nn(ux + uy) + '.', work: W('3u = (' + nn(dx) + ', ' + nn(dy) + '), u = (' + nn(ux) + ', ' + nn(uy) + ').', 'Sum = <b>' + nn(ux + uy) + '</b>.'), ans: ux + uy }; } });
  tpl({ id: 'vc-mid', tool: 'vec', name: 'Vectors: the midpoint after a translation',
    re: /^A translation maps A to B\((\d+),(\d+)\) using vector \((-?\d+),(-?\d+)\)\. Find the sum of the coordinates of the midpoint of AB\.$/i,
    get: function (m) { return { bx: N(m[1]), by: N(m[2]), tx: N(m[3]), ty: N(m[4]) }; },
    gen: function () { return { bx: ri(2, 14), by: ri(0, 10), tx: ri(-3, 8), ty: ri(-6, 6) }; },
    text: function (v) { return 'A translation maps A to B(' + v.bx + ',' + v.by + ') using vector (' + v.tx + ',' + v.ty + '). Find the sum of the coordinates of the midpoint of AB.'; },
    ask: 'Find the sum of the midpoint’s coordinates.', facts: '<b>B = A + vector</b>, so A = B − vector. The midpoint is the mean of the coordinates.',
    solve: function (v) { var ax = v.bx - v.tx, ay = v.by - v.ty, mx = (ax + v.bx) / 2, my = (ay + v.by) / 2; return { given: ['B(' + v.bx + ', ' + v.by + ')', 'vector (' + v.tx + ', ' + v.ty + ')', 'midpoint of AB'],
      steps: [S('Aₓ (the x-coordinate of A)', v.bx + ' − (' + v.tx + ')', ax, nn(v.bx) + ' − (' + nn(v.tx) + ').'), S('Aᵧ (the y-coordinate of A)', v.by + ' − (' + v.ty + ')', ay, nn(v.by) + ' − (' + nn(v.ty) + ').'), S('The midpoint’s x', '(' + ax + ' + ' + v.bx + ') ÷ 2', mx, 'Average of ' + nn(ax) + ' and ' + nn(v.bx) + '.', 3), S('The midpoint’s y', '(' + ay + ' + ' + v.by + ') ÷ 2', my, 'Average of ' + nn(ay) + ' and ' + nn(v.by) + '.', 3), S('The sum of the midpoint’s coordinates', 'add', mx + my, nn(mx) + ' + ' + nn(my) + '.', 3)],
      final: nn(mx + my) + '.', work: W('A = (' + nn(ax) + ', ' + nn(ay) + '); M = (' + nn(mx) + ', ' + nn(my) + ').', 'Sum = <b>' + nn(mx + my) + '</b>.'), ans: mx + my }; } });
  tpl({ id: 'vc-ca', tool: 'vec', name: 'Vectors: closing a triangle route',
    re: /^A closed triangular route has AB=\((-?\d+),(-?\d+)\) and BC=\((-?\d+),(-?\d+)\)\. Find the sum of the components of CA\.$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), c: N(m[3]), d: N(m[4]) }; },
    gen: function () { return { a: ri(-3, 8), b: ri(-3, 8), c: ri(-3, 8), d: ri(-3, 8) }; },
    text: function (v) { return 'A closed triangular route has AB=(' + v.a + ',' + v.b + ') and BC=(' + v.c + ',' + v.d + '). Find the sum of the components of CA.'; },
    ask: 'Find the sum of the components of CA.', facts: '<b>A closed route returns to the start:</b> AB + BC + CA = 0, so CA = −(AB + BC).',
    solve: function (v) { var x = -(v.a + v.c), y = -(v.b + v.d); return { given: ['AB = (' + v.a + ', ' + v.b + ')', 'BC = (' + v.c + ', ' + v.d + ')', 'AB + BC + CA = 0'],
      steps: [S('AC = AB + BC: the x-component', v.a + ' + ' + v.c, v.a + v.c, 'Go A → B → C.'), S('AC: the y-component', v.b + ' + ' + v.d, v.b + v.d, nn(v.b) + ' + ' + nn(v.d) + '.'), S('CA: the x-component', '−(' + (v.a + v.c) + ')', x, 'CA is the reverse of AC.'), S('CA: the y-component', '−(' + (v.b + v.d) + ')', y, 'Reverse the sign.'), S('The sum of the components of CA', x + ' + ' + y, x + y, nn(x) + ' + ' + nn(y) + '.')],
      final: nn(x + y) + '.', work: W('CA = (' + nn(x) + ', ' + nn(y) + ').', 'Sum = <b>' + nn(x + y) + '</b>.'), ans: x + y }; } });
  tpl({ id: 'vc-ku', tool: 'vec', name: 'Vectors: ku + 3v = 0',
    re: /^Nonzero vector u is given, and v=(\d+)u\. If ku\+(\d+)v=0, find k\.$/i,
    get: function (m) { return { c: N(m[1]), d: N(m[2]) }; },
    gen: function () { return { c: ri(2, 5), d: ri(2, 6) }; },
    text: function (v) { return 'Nonzero vector u is given, and v=' + v.c + 'u. If ku+' + v.d + 'v=0, find k.'; },
    ask: 'Find k.', facts: '<b>Replace v by its multiple of u,</b> collect the multiples of u, and set the total multiple to zero (u is not zero).',
    solve: function (v) { var m = v.c * v.d, k = -m; return { given: ['v = ' + v.c + 'u', 'ku + ' + v.d + 'v = 0'],
      steps: [S('The multiple of u that ' + v.d + 'v equals', v.d + ' × ' + v.c, m, nn(v.d) + 'v = ' + nn(v.d) + ' × ' + nn(v.c) + 'u.'), S('k', '−' + m, k, 'ku + ' + nn(m) + 'u = 0 gives k + ' + nn(m) + ' = 0 (u ≠ 0).')],
      final: 'k = ' + nn(k) + '.', work: W('(k + ' + nn(m) + ')u = 0.', 'k = <b>' + nn(k) + '</b>.'), ans: k }; } });
  tpl({ id: 'vc-w', tool: 'vec', name: 'Vectors: w = 2(u − v) + 3v',
    re: /^Vectors u=\((\d+),(\d+)\) and v=\((\d+),(\d+)\) satisfy w=2\(u-v\)\+3v\. Find the sum of the components of w\.$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), c: N(m[3]), d: N(m[4]) }; },
    gen: function () { return { a: ri(2, 12), b: ri(2, 12), c: ri(1, 10), d: ri(1, 12) }; },
    text: function (v) { return 'Vectors u=(' + v.a + ',' + v.b + ') and v=(' + v.c + ',' + v.d + ') satisfy w=2(u−v)+3v. Find the sum of the components of w.'; },
    ask: 'Find the sum of the components of w.', facts: '<b>Simplify first:</b> 2(u − v) + 3v = 2u − 2v + 3v = 2u + v.',
    solve: function (v) { var x = 2 * v.a + v.c, y = 2 * v.b + v.d; return { given: ['u = (' + v.a + ', ' + v.b + '), v = (' + v.c + ', ' + v.d + ')', 'w = 2(u − v) + 3v'],
      steps: [S('w = 2u + ?v. The multiple of v after simplifying', '−2 + 3', 1, '2(u − v) + 3v = 2u − 2v + 3v = 2u + v.'), S('The x-component of w', '2 × ' + v.a + ' + ' + v.c, x, nn(2 * v.a) + ' + ' + nn(v.c) + '.'), S('The y-component of w', '2 × ' + v.b + ' + ' + v.d, y, nn(2 * v.b) + ' + ' + nn(v.d) + '.'), S('The sum of the components', x + ' + ' + y, x + y, nn(x) + ' + ' + nn(y) + '.')],
      final: nn(x + y) + '.', work: W('w = 2u + v = (' + nn(x) + ', ' + nn(y) + ').', 'Sum = <b>' + nn(x + y) + '</b>.'), ans: x + y }; } });
  tpl({ id: 'vc-ratio', tool: 'vec', name: 'Vectors: a point dividing AB in a ratio',
    re: /^A has position vector \((\d+),(\d+)\), B has position vector \((\d+),(\d+)\)\. P divides AB internally in the ratio AP:PB=(\d+):(\d+)\. Find the sum of the components of P\.$/i,
    get: function (m) { return { ax: N(m[1]), ay: N(m[2]), bx: N(m[3]), by: N(m[4]), p: N(m[5]), q: N(m[6]) }; },
    gen: function () { return { ax: ri(0, 6), ay: ri(0, 6), bx: ri(8, 20), by: ri(8, 20), p: ri(1, 3), q: ri(1, 4) }; },
    text: function (v) { return 'A has position vector (' + v.ax + ',' + v.ay + '), B has position vector (' + v.bx + ',' + v.by + '). P divides AB internally in the ratio AP:PB=' + v.p + ':' + v.q + '. Find the sum of the components of P.'; },
    ask: 'Find the sum of the components of P.', facts: '<b>Internal division:</b> P = A + (p ÷ (p + q)) × (B − A). AP is p out of the p + q equal parts of AB.',
    solve: function (v) { var f = v.p / (v.p + v.q), dx = v.bx - v.ax, dy = v.by - v.ay, px = v.ax + f * dx, py = v.ay + f * dy; return { given: ['A = (' + v.ax + ', ' + v.ay + '), B = (' + v.bx + ', ' + v.by + ')', 'AP:PB = ' + v.p + ':' + v.q],
      steps: [S('The fraction of the way from A to B', v.p + ' ÷ (' + v.p + ' + ' + v.q + ')', f, nn(v.p) + '/' + nn(v.p + v.q) + '.', 4), S('AB = B − A: the x-component', v.bx + ' − ' + v.ax, dx, 'Then the y-component is ' + nn(dy) + '.'), S('Pₓ', v.ax + ' + ' + R3(f, 4) + ' × ' + dx, px, nn(v.ax) + ' + ' + R3(f, 4) + ' × ' + nn(dx) + '.', 3), S('Pᵧ', v.ay + ' + ' + R3(f, 4) + ' × ' + dy, py, nn(v.ay) + ' + ' + R3(f, 4) + ' × ' + nn(dy) + '.', 3), S('The sum of the components of P', 'add', px + py, nn(px) + ' + ' + nn(py) + '.', 3)],
      final: nn(px + py) + '.', work: W('P = (' + nn(px) + ', ' + nn(py) + ').', 'Sum = <b>' + nn(px + py) + '</b>.'), ans: px + py }; } });
  tpl({ id: 'vc-beyond', tool: 'vec', name: 'Vectors: a point beyond B with AP = 3AB',
    re: /^A=\((\d+),(\d+)\) and B=\((\d+),(\d+)\)\. P lies beyond B on ray AB, with AP=(\d+)AB\. Find the sum of the coordinates of P\.$/i,
    get: function (m) { return N(m[5]) > 1 ? { ax: N(m[1]), ay: N(m[2]), bx: N(m[3]), by: N(m[4]), k: N(m[5]) } : null; },
    gen: function () { return { ax: ri(0, 6), ay: ri(0, 6), bx: ri(4, 12), by: ri(4, 12), k: ri(2, 5) }; },
    text: function (v) { return 'A=(' + v.ax + ',' + v.ay + ') and B=(' + v.bx + ',' + v.by + '). P lies beyond B on ray AB, with AP=' + v.k + 'AB. Find the sum of the coordinates of P.'; },
    ask: 'Find the sum of the coordinates of P.', facts: '<b>AP = k × AB</b> as vectors (same direction), so P = A + k(B − A).',
    solve: function (v) { var dx = v.bx - v.ax, dy = v.by - v.ay, px = v.ax + v.k * dx, py = v.ay + v.k * dy; return { given: ['A = (' + v.ax + ', ' + v.ay + '), B = (' + v.bx + ', ' + v.by + ')', 'AP = ' + v.k + 'AB'],
      steps: [S('AB: the x-component', v.bx + ' − ' + v.ax, dx, 'The y-component is ' + nn(dy) + '.'), S('Pₓ', v.ax + ' + ' + v.k + ' × ' + dx, px, nn(v.ax) + ' + ' + nn(v.k * dx) + '.'), S('Pᵧ', v.ay + ' + ' + v.k + ' × ' + dy, py, nn(v.ay) + ' + ' + nn(v.k * dy) + '.'), S('The sum of the coordinates of P', 'add', px + py, nn(px) + ' + ' + nn(py) + '.')],
      final: nn(px + py) + '.', work: W('P = (' + nn(px) + ', ' + nn(py) + ').', 'Sum = <b>' + nn(px + py) + '</b>.'), ans: px + py }; } });
  tpl({ id: 'vc-collinear', tool: 'vec', name: 'Vectors: collinear points and a ratio',
    re: /^A\((\d+),(\d+)\), B\((\d+),(\d+)\) and C\((\d+),y\) are collinear\. Find y and then the ratio AC\/AB\. Enter the product of y and AC\/AB\.$/i,
    get: function (m) { return N(m[3]) !== N(m[1]) ? { ax: N(m[1]), ay: N(m[2]), bx: N(m[3]), by: N(m[4]), cx: N(m[5]) } : null; },
    gen: function () { var ax = ri(1, 5), dx = ri(2, 5); return { ax: ax, ay: ri(0, 5), bx: ax + dx, by: ri(5, 12), cx: ax + dx * ri(2, 4) }; },
    text: function (v) { return 'A(' + v.ax + ',' + v.ay + '), B(' + v.bx + ',' + v.by + ') and C(' + v.cx + ',y) are collinear. Find y and then the ratio AC/AB. Enter the product of y and AC/AB.'; },
    ask: 'Find y × AC/AB.', facts: '<b>Collinear points</b> lie on one line: AC is a multiple of AB. The ratio AC/AB is the ratio of the x-changes, and y follows from the gradient.',
    solve: function (v) { var dx = v.bx - v.ax, dy = v.by - v.ay, k = (v.cx - v.ax) / dx, y = v.ay + k * dy; return { given: ['A(' + v.ax + ', ' + v.ay + '), B(' + v.bx + ', ' + v.by + '), C(' + v.cx + ', y)', 'collinear'],
      steps: [S('AB: x-change and y-change, the x-change', v.bx + ' − ' + v.ax, dx, 'The y-change is ' + nn(dy) + '.'), S('The ratio AC/AB', '(' + v.cx + ' − ' + v.ax + ') ÷ ' + dx, k, 'Collinear: AC = k × AB, so the x-changes are in the ratio k.', 4), S('y', v.ay + ' + ' + R3(k, 4) + ' × ' + dy, y, nn(v.ay) + ' + ' + R3(k, 4) + ' × ' + nn(dy) + '.', 3), S('y × AC/AB', 'multiply', y * k, nn(y) + ' × ' + nn(k) + '.', 3)],
      final: nn(y * k) + '.', work: W('k = ' + nn(k) + ', y = ' + nn(y) + '.', 'Product = <b>' + nn(y * k) + '</b>.'), ans: y * k }; } });
  tpl({ id: 'vc-mid2', tool: 'vec', name: 'Vectors: B from the midpoint M and A',
    re: /^The midpoint of AB is M\((\d+),(\d+)\)\. A=\((-?\d+),(\d+)\)\. Find the sum of the coordinates of B\.$/i,
    get: function (m) { return { mx: N(m[1]), my: N(m[2]), ax: N(m[3]), ay: N(m[4]) }; },
    gen: function () { return { mx: ri(1, 8), my: ri(1, 8), ax: ri(-4, 6), ay: ri(0, 8) }; },
    text: function (v) { return 'The midpoint of AB is M(' + v.mx + ',' + v.my + '). A=(' + v.ax + ',' + v.ay + '). Find the sum of the coordinates of B.'; },
    ask: 'Find the sum of the coordinates of B.', facts: '<b>M is halfway:</b> M = (A + B) ÷ 2, so B = 2M − A.',
    solve: function (v) { var bx = 2 * v.mx - v.ax, by = 2 * v.my - v.ay; return { given: ['M(' + v.mx + ', ' + v.my + '), A(' + v.ax + ', ' + v.ay + ')', 'find B'],
      steps: [S('Bₓ', '2 × ' + v.mx + ' − (' + v.ax + ')', bx, nn(2 * v.mx) + ' − (' + nn(v.ax) + ').'), S('Bᵧ', '2 × ' + v.my + ' − ' + v.ay, by, nn(2 * v.my) + ' − ' + nn(v.ay) + '.'), S('The sum of the coordinates of B', 'add', bx + by, nn(bx) + ' + ' + nn(by) + '.')],
      final: nn(bx + by) + '.', work: W('B = (' + nn(bx) + ', ' + nn(by) + ').', 'Sum = <b>' + nn(bx + by) + '</b>.'), ans: bx + by }; } });
  tpl({ id: 'vc-para', tool: 'vec', name: 'Vectors: a parallelogram and a midpoint',
    re: /^ABCD is a parallelogram with A=\((\d+),(\d+)\), B=\((\d+),(\d+)\) and D=\((\d+),(\d+)\)\. M is the midpoint of BC\. Find the sum of the components of vector DM\.$/i,
    get: function (m) { return N(m[1]) === 0 && N(m[2]) === 0 ? { bx: N(m[3]), by: N(m[4]), dx: N(m[5]), dy: N(m[6]) } : null; },
    gen: function () { return { bx: ri(1, 6), by: ri(1, 6), dx: ri(1, 6), dy: ri(2, 8) }; },
    text: function (v) { return 'ABCD is a parallelogram with A=(0,0), B=(' + v.bx + ',' + v.by + ') and D=(' + v.dx + ',' + v.dy + '). M is the midpoint of BC. Find the sum of the components of vector DM.'; },
    ask: 'Find the sum of the components of DM.', facts: '<b>Parallelogram:</b> C = B + D − A (opposite sides are equal vectors). The midpoint of BC is the mean of B and C. DM = M − D.',
    solve: function (v) { var cx = v.bx + v.dx, cy = v.by + v.dy, mx = (v.bx + cx) / 2, my = (v.by + cy) / 2, x = mx - v.dx, y = my - v.dy; return { given: ['A(0,0), B(' + v.bx + ', ' + v.by + '), D(' + v.dx + ', ' + v.dy + ')', 'M is the midpoint of BC', 'DM'],
      steps: [S('Cₓ', v.bx + ' + ' + v.dx, cx, 'AB = DC, so C = D + AB = B + D (since A is the origin).'), S('Cᵧ', v.by + ' + ' + v.dy, cy, nn(v.by) + ' + ' + nn(v.dy) + '.'), S('Mₓ', '(' + v.bx + ' + ' + cx + ') ÷ 2', mx, 'Average of B and C.', 3), S('Mᵧ', '(' + v.by + ' + ' + cy + ') ÷ 2', my, 'Average of B and C.', 3), S('The x-component of DM', mx + ' − ' + v.dx, x, nn(mx) + ' − ' + nn(v.dx) + '.', 3), S('The y-component of DM', my + ' − ' + v.dy, y, nn(my) + ' − ' + nn(v.dy) + '.', 3), S('The sum of the components', 'add', x + y, nn(x) + ' + ' + nn(y) + '.', 3)],
      final: nn(x + y) + '.', work: W('C = (' + nn(cx) + ', ' + nn(cy) + '), M = (' + nn(mx) + ', ' + nn(my) + ').', 'DM = (' + nn(x) + ', ' + nn(y) + '), sum = <b>' + nn(x + y) + '</b>.'), ans: x + y }; } });
  tpl({ id: 'vc-centroid', tool: 'vec', name: 'Vectors: the centroid of a triangle',
    re: /^A triangle has vertices A\(0,0\), B\((\d+),0\), C\(0,(\d+)\)\. Its centroid G divides each median in the ratio 2:1 from the vertex\. Find the sum of G.s coordinates\.$/i,
    get: function (m) { return { b: N(m[1]), c: N(m[2]) }; },
    gen: function () { return { b: 3 * ri(1, 6), c: 3 * ri(1, 8) }; },
    text: function (v) { return 'A triangle has vertices A(0,0), B(' + v.b + ',0), C(0,' + v.c + '). Its centroid G divides each median in the ratio 2:1 from the vertex. Find the sum of G’s coordinates.'; },
    ask: 'Find the sum of G’s coordinates.', facts: '<b>Centroid</b> = the mean of the three vertices: G = ((x₁ + x₂ + x₃) ÷ 3, (y₁ + y₂ + y₃) ÷ 3).',
    solve: function (v) { var gx = v.b / 3, gy = v.c / 3; return { given: ['A(0, 0), B(' + v.b + ', 0), C(0, ' + v.c + ')', 'G = the centroid'],
      steps: [S('Gₓ', '(0 + ' + v.b + ' + 0) ÷ 3', gx, nn(v.b) + ' ÷ 3.', 3), S('Gᵧ', '(0 + 0 + ' + v.c + ') ÷ 3', gy, nn(v.c) + ' ÷ 3.', 3), S('The sum of the coordinates', 'add', gx + gy, nn(gx) + ' + ' + nn(gy) + '.', 3)],
      final: nn(gx + gy) + '.', work: W('G = (' + nn(gx) + ', ' + nn(gy) + ').', 'Sum = <b>' + nn(gx + gy) + '</b>.'), ans: gx + gy }; } });

  tpl({ id: 'ci-centre', tool: 'circ', name: 'Circles: angle at the centre and circumference',
    re: /^A, B and C lie on a circle with centre O\. Angle ACB subtends the minor arc AB and equals \((\d+)x\+(\d+)\)°\. The reflex angle AOB equals \((\d+)-(\d+)x\)°\. Find x\.$/i,
    get: function (m) { var p = N(m[1]), a = N(m[2]), c = N(m[3]), q = N(m[4]), den = q - 2 * p; return den !== 0 && (c - 360 + 2 * a) / den > 0 ? { p: p, a: a, c: c, q: q } : null; },
    gen: function () { var p = ri(2, 6), a = ri(1, 12), q = 2 * p + ri(1, 5), x = ri(2, 12); return { p: p, a: a, q: q, c: 360 - 2 * (p * x + a) + q * x }; },
    text: function (v) { return 'A, B and C lie on a circle with centre O. Angle ACB subtends the minor arc AB and equals $(' + v.p + 'x+' + v.a + ')$°. The reflex angle AOB equals $(' + v.c + '-' + v.q + 'x)$°. Find x.'; },
    ask: 'Find x.', facts: '<b>The angle at the centre is twice the angle at the circumference</b> (same arc). The reflex angle at O and the minor angle at O add to 360°.',
    solve: function (v) { var cx = v.q - 2 * v.p, rhs = v.c - 360 + 2 * v.a, x = rhs / cx; return { given: ['ACB = (' + v.p + 'x + ' + v.a + ')°', 'reflex AOB = (' + v.c + ' − ' + v.q + 'x)°'],
      steps: [S('The minor angle AOB, the x coefficient (2 × ' + v.p + ')', 'twice the angle at C', 2 * v.p, 'AOB = 2 × ACB = ' + nn(2 * v.p) + 'x + ' + nn(2 * v.a) + '.'), S('Minor AOB + reflex AOB = 360: the equation ' + (2 * v.p) + 'x + ' + (2 * v.a) + ' + ' + v.c + ' − ' + v.q + 'x = 360. The coefficient of x on the left', 2 * v.p + ' − ' + v.q, -cx, nn(2 * v.p) + 'x − ' + nn(v.q) + 'x.'), S('The numbers added on the left', 2 * v.a + ' + ' + v.c, 2 * v.a + v.c, nn(2 * v.a) + ' + ' + nn(v.c) + '.'), S('x', '(360 − ' + (2 * v.a + v.c) + ') ÷ (' + (-cx) + ')', x, '(' + nn(360 - 2 * v.a - v.c) + ') ÷ (' + nn(-cx) + ').', 3)],
      final: 'x = ' + nn(x) + '.', work: W('(' + nn(2 * v.p) + 'x + ' + nn(2 * v.a) + ') + (' + nn(v.c) + ' − ' + nn(v.q) + 'x) = 360.', 'x = <b>' + nn(x) + '</b>.'), ans: x }; } });
  tpl({ id: 'ci-diam', tool: 'circ', name: 'Circles: a diameter and a cyclic quadrilateral',
    re: /^AB is a diameter of a circle, and C lies on the circle\. Angle CAB is (\d+)°\. D lies on the opposite arc AC from B\. Find angle ADC in degrees\.$/i,
    get: function (m) { return { a: N(m[1]) }; },
    gen: function () { return { a: ri(10, 75) }; },
    text: function (v) { return 'AB is a diameter of a circle, and C lies on the circle. Angle CAB is ' + v.a + '°. D lies on the opposite arc AC from B. Find angle ADC in degrees.'; },
    ask: 'Find angle ADC (°).', facts: '<b>Angle in a semicircle</b> is 90°. <b>Opposite angles of a cyclic quadrilateral</b> add to 180° (here ABCD with D opposite B).',
    solve: function (v) { var acb = 90, abc = 180 - 90 - v.a, adc = 180 - abc; return { given: ['AB is a diameter', 'angle CAB = ' + v.a + '°', 'D on the arc AC away from B'],
      steps: [S('Angle ACB (the angle in a semicircle)', '90°', acb, 'The angle subtended by a diameter on the circle is a right angle.'), S('Angle ABC', '180 − 90 − ' + v.a, abc, 'Angles of triangle ABC.'), S('Angle ADC', '180 − ' + abc, adc, 'ABCD is cyclic and ADC is opposite ABC: they add to 180°.')],
      final: 'Angle ADC = ' + nn(adc) + '°.', work: W('ACB = 90°, ABC = ' + nn(abc) + '°.', 'ADC = 180 − ' + nn(abc) + ' = <b>' + nn(adc) + '°</b>.'), ans: adc }; } });
  tpl({ id: 'ci-tangchord', tool: 'circ', name: 'Circles: cyclic quadrilateral and the tangent–chord angle',
    re: /^ABCD is cyclic\. Opposite angles ABC and ADC are (\d+)x° and \(x\+(\d+)\)°\. A tangent at A forms an acute angle with chord AC equal to angle ABC\. Find that tangent-chord angle in degrees\.$/i,
    get: function (m) { var p = N(m[1]), k = N(m[2]), x = (180 - k) / (p + 1); return x > 0 && p * x < 90 ? { p: p, k: k } : null; },
    gen: function () { var p = ri(2, 4), x = ri(10, 80 / p); return { p: p, k: 180 - (p + 1) * x }; },
    text: function (v) { return 'ABCD is cyclic. Opposite angles ABC and ADC are $' + v.p + 'x$° and $(x+' + v.k + ')$°. A tangent at A forms an acute angle with chord AC equal to angle ABC. Find that tangent-chord angle in degrees.'; },
    ask: 'Find the angle (°).', facts: '<b>Cyclic quadrilateral:</b> opposite angles add to 180°. The angle between a tangent and a chord equals the angle in the alternate segment, which here is ABC.',
    solve: function (v) { var cx = v.p + 1, rhs = 180 - v.k, x = rhs / cx, abc = v.p * x; return { given: ['ABC = ' + v.p + 'x, ADC = x + ' + v.k, 'opposite angles of a cyclic quadrilateral'],
      steps: [S('The number of x’s in ABC + ADC', v.p + ' + 1', cx, nn(v.p) + 'x + x.'), S('(' + cx + ')x =', '180 − ' + v.k, rhs, nn(v.p) + 'x + x + ' + nn(v.k) + ' = 180.'), S('x', rhs + ' ÷ ' + cx, x, nn(rhs) + ' ÷ ' + nn(cx) + '.', 3), S('The tangent–chord angle = ABC', v.p + ' × ' + nn(x), abc, 'ABC = ' + nn(v.p) + 'x.', 3)],
      final: nn(abc) + '°.', work: W(nn(cx) + 'x = ' + nn(rhs) + ', x = ' + nn(x) + '.', 'ABC = <b>' + nn(abc) + '°</b>.'), ans: abc }; } });
  tpl({ id: 'ci-tangents', tool: 'circ', name: 'Circles: two tangents from a point',
    re: /^PA and PB are tangents to a circle with centre O, and angle APB=(\d+(?:\.\d+)?)°\. Find the acute angle OAB in degrees\.$/i,
    get: function (m) { return { p: N(m[1]) }; },
    gen: function () { return { p: ri(20, 100) }; },
    text: function (v) { return 'PA and PB are tangents to a circle with centre O, and angle APB=' + v.p + '°. Find the acute angle OAB in degrees.'; },
    ask: 'Find angle OAB (°).', facts: '<b>Tangents from one point are equal</b> (PA = PB), and a tangent is perpendicular to the radius (OA ⊥ PA). Triangle PAB is isosceles.',
    solve: function (v) { var pab = (180 - v.p) / 2, oab = 90 - pab; return { given: ['PA, PB tangents, angle APB = ' + v.p + '°', 'angle OAB'],
      steps: [S('Angle PAB (PAB is isosceles, PA = PB)', '(180 − ' + v.p + ') ÷ 2', pab, 'The two base angles are equal.', 3), S('Angle OAP (the tangent meets the radius at 90°)', '90°', 90, 'OA is a radius, PA a tangent.'), S('Angle OAB', '90 − ' + nn(pab), oab, 'OAB = OAP − PAB = 90° − ' + nn(pab) + '°.', 3)],
      final: 'Angle OAB = ' + nn(oab) + '°.', work: W('PAB = ' + nn(pab) + '°.', 'OAB = 90 − ' + nn(pab) + ' = <b>' + nn(oab) + '°</b> (= half of APB).'), ans: oab }; } });

  tpl({ id: 'cg-xperim', tool: 'cong', name: 'Congruent triangles: find x, then the perimeter',
    re: /^Triangles ABC and PQR are congruent in that order\. AB=(\d+)x\+(\d+), PQ=x\+(\d+), BC=(\d+)x\+(\d+) and AC=x\+(\d+), all in cm\. Find the perimeter of PQR\.$/i,
    get: function (m) { var p = N(m[1]), a = N(m[2]), q = N(m[3]), den = p - 1; return den !== 0 && (q - a) / den > 0 ? { p: p, a: a, q: q, r: N(m[4]), s: N(m[5]), t: N(m[6]) } : null; },
    gen: function () { var p = ri(2, 4), x = ri(1, 6), a = ri(1, 6); return { p: p, a: a, q: (p - 1) * x + a, r: ri(1, 4), s: ri(1, 8), t: ri(1, 9) }; },
    text: function (v) { return 'Triangles ABC and PQR are congruent in that order. $AB=' + v.p + 'x+' + v.a + '$, $PQ=x+' + v.q + '$, $BC=' + v.r + 'x+' + v.s + '$ and $AC=x+' + v.t + '$, all in cm. Find the perimeter of PQR.'; },
    ask: 'Find the perimeter of PQR (cm).', facts: '<b>Congruent in that order:</b> A→P, B→Q, so AB = PQ. Use this to find x, then the sides, and the perimeter of PQR equals the perimeter of ABC.',
    solve: function (v) { var x = (v.q - v.a) / (v.p - 1), ab = v.p * x + v.a, bc = v.r * x + v.s, ac = x + v.t, P = ab + bc + ac; return { given: ['AB = ' + v.p + 'x + ' + v.a + ', PQ = x + ' + v.q, 'BC = ' + v.r + 'x + ' + v.s + ', AC = x + ' + v.t, 'the perimeter of PQR'],
      steps: [S('x, from AB = PQ', '(' + v.q + ' − ' + v.a + ') ÷ (' + v.p + ' − 1)', x, nn(v.p) + 'x + ' + nn(v.a) + ' = x + ' + nn(v.q) + ' gives ' + nn(v.p - 1) + 'x = ' + nn(v.q - v.a) + '.', 3), S('AB (cm)', v.p + 'x + ' + v.a, ab, nn(v.p) + ' × ' + nn(x) + ' + ' + nn(v.a) + '.', 3), S('BC (cm)', v.r + 'x + ' + v.s, bc, nn(v.r) + ' × ' + nn(x) + ' + ' + nn(v.s) + '.', 3), S('AC (cm)', 'x + ' + v.t, ac, nn(x) + ' + ' + nn(v.t) + '.', 3), S('The perimeter of PQR (cm)', 'equal to the perimeter of ABC', P, nn(ab) + ' + ' + nn(bc) + ' + ' + nn(ac) + '.', 3)],
      final: nn(P) + ' cm.', work: W('x = ' + nn(x) + '; sides ' + nn(ab) + ', ' + nn(bc) + ', ' + nn(ac) + '.', 'Perimeter = <b>' + nn(P) + ' cm</b>.'), ans: P }; } });
  tpl({ id: 'cg-rqp', tool: 'cong', name: 'Congruent triangles: matching in a different order',
    re: /^Triangles ABC and RQP are congruent in that order\. Angle A is (\d+)° and angle Q is (\d+)°\. Find angle P\.$/i,
    get: function (m) { return N(m[1]) + N(m[2]) < 180 ? { a: N(m[1]), q: N(m[2]) } : null; },
    gen: function () { return { a: ri(15, 80), q: ri(20, 80) }; },
    text: function (v) { return 'Triangles ABC and RQP are congruent in that order. Angle A is ' + v.a + '° and angle Q is ' + v.q + '°. Find angle P.'; },
    ask: 'Find angle P (°).', facts: '<b>Congruent in that order:</b> A→R, B→Q, C→P. So P matches C, and Q matches B.',
    solve: function (v) { var c = 180 - v.a - v.q; return { given: ['ABC ≡ RQP in that order', 'A = ' + v.a + '°, Q = ' + v.q + '°'],
      steps: [S('Angle B (matches Q)', 'B → Q', v.q, 'A→R, B→Q, C→P.'), S('Angle C (°)', '180 − ' + v.a + ' − ' + v.q, c, nn(180) + ' − ' + nn(v.a + v.q) + '.'), S('Angle P (matches C)', 'P → C', c, 'Matching angles are equal.')],
      final: 'Angle P = ' + nn(c) + '°.', work: W('B = Q = ' + nn(v.q) + '°; C = ' + nn(c) + '°.', 'P = C = <b>' + nn(c) + '°</b>.'), ans: c }; } });
  tpl({ id: 'cg-paint', tool: 'cong', name: 'Similar shapes: the paint cost of a larger sign',
    re: /^Two similar signs have corresponding lengths (\d+) cm and (\d+) cm\. The smaller sign has area (\d+) cm²\. Paint costs \$(\d+(?:\.\d+)?) per cm²\. Find the cost of painting the larger sign, in dollars\.$/i,
    get: function (m) { return N(m[2]) > N(m[1]) ? { a: N(m[1]), b: N(m[2]), A: N(m[3]), c: N(m[4]) } : null; },
    gen: function () { var a = ri(2, 6); return { a: a, b: a + ri(1, 5), A: ri(4, 40), c: pick([0.1, 0.2, 0.25, 0.5]) }; },
    text: function (v) { return 'Two similar signs have corresponding lengths ' + v.a + ' cm and ' + v.b + ' cm. The smaller sign has area ' + v.A + ' cm². Paint costs $' + v.c + ' per cm². Find the cost of painting the larger sign, in dollars.'; },
    ask: 'Find the cost ($).', facts: '<b>Area scale factor = (length scale factor)².</b> Find the larger sign’s area, then multiply by the cost per cm².',
    solve: function (v) { var k = v.b / v.a, k2 = k * k, A2 = v.A * k2, cost = A2 * v.c; return { given: ['lengths ' + v.a + ' and ' + v.b + ' cm', 'smaller area ' + v.A + ' cm²', '$' + v.c + ' per cm²'],
      steps: [S('The length scale factor', v.b + ' ÷ ' + v.a, k, nn(v.b) + ' ÷ ' + nn(v.a) + '.', 4), S('The area scale factor', 'the square of ' + nn(Math.round(k * 1e4) / 1e4), k2, 'Area factor = (length factor)².', 4), S('The larger sign’s area (cm²)', v.A + ' × ' + nn(Math.round(k2 * 1e4) / 1e4), A2, nn(v.A) + ' × ' + nn(Math.round(k2 * 1e4) / 1e4) + '.', 3), S('The cost ($)', A2 + ' × ' + v.c, cost, nn(Math.round(A2 * 1e3) / 1e3) + ' × ' + nn(v.c) + '.', 2)],
      final: '$' + nn(Math.round(cost * 100) / 100) + '.', work: W('Area factor = ' + nn(k2) + '; area = ' + nn(A2) + ' cm².', 'Cost = <b>$' + nn(Math.round(cost * 100) / 100) + '</b>.'), ans: cost }; } });
  tpl({ id: 'cg-solids', tool: 'cong', name: 'Similar solids: surface area from volumes',
    re: /^Two similar solid models have volumes (\d+) cm³ and (\d+) cm³\. The smaller has surface area (\d+) cm²\. Find the larger model.s surface area\.$/i,
    get: function (m) { var k = Math.cbrt(N(m[2]) / N(m[1])); return Math.abs(k - Math.round(k * 1000) / 1000) < 1e-9 ? { v1: N(m[1]), v2: N(m[2]), s: N(m[3]) } : null; },
    gen: function () { var a = ri(1, 4), k = ri(2, 4); return { v1: a * a * a, v2: Math.pow(a * k, 3), s: ri(5, 60) }; },
    text: function (v) { return 'Two similar solid models have volumes ' + v.v1 + ' cm³ and ' + v.v2 + ' cm³. The smaller has surface area ' + v.s + ' cm². Find the larger model’s surface area.'; },
    ask: 'Find the surface area (cm²).', facts: '<b>Volume factor = k³, area factor = k².</b> Take the cube root of the volume ratio to get k, then square it for areas.',
    solve: function (v) { var vr = v.v2 / v.v1, k = Math.cbrt(vr), ak = k * k, S2 = v.s * ak; return { given: ['volumes ' + v.v1 + ' and ' + v.v2 + ' cm³', 'smaller surface area ' + v.s + ' cm²'],
      steps: [S('The volume scale factor', v.v2 + ' ÷ ' + v.v1, vr, nn(v.v2) + ' ÷ ' + nn(v.v1) + '.', 3), S('The length scale factor k', 'the cube root of ' + nn(vr), k, 'k³ = ' + nn(vr) + '.', 3), S('The area scale factor', 'k²', ak, nn(k) + ' × ' + nn(k) + '.', 3), S('The larger surface area (cm²)', v.s + ' × ' + nn(ak), S2, nn(v.s) + ' × ' + nn(ak) + '.', 3)],
      final: nn(S2) + ' cm².', work: W('k = ' + nn(k) + ', area factor = ' + nn(ak) + '.', 'Area = ' + nn(v.s) + ' × ' + nn(ak) + ' = <b>' + nn(S2) + ' cm²</b>.'), ans: S2 }; } });

  /* ================= Upper Sec 3: inequalities, quadratic equations and functions ================= */
  var LEQ = '(?:<|\u2264)';
  function cnt(lo, hi, f) { var c = 0, xs = []; for (var x = lo; x <= hi; x++) if (f(x)) { c++; xs.push(x); } return { c: c, xs: xs }; }
  function lst(xs) { return xs.length > 8 ? xs.slice(0, 3).join(', ') + ', ..., ' + xs[xs.length - 1] : xs.join(', '); }
  function ivTxt(a, o1, o2, b) { return a + o1 + 'x' + o2 + b; }
  tpl({ id: 'ui-dfrac', tool: 'tiles', name: 'Inequalities: two fractions, the smallest integer',
    re: /^Find the smallest integer x satisfying \((x-(\d+))\)\/(\d+)-\((x\+(\d+))\)\/(\d+)>(\d+)\.$/i,
    rawre: /^Find the smallest integer x satisfying \$\\dfrac\{x-(\d+)\}(\d)-\\dfrac\{x\+(\d+)\}(\d)>(\d+)\$\.$/i,
    get: function (m) { if (m.length > 7) return null; return N(m[2]) !== N(m[4]) && 1 / N(m[2]) - 1 / N(m[4]) > 0 ? { a: N(m[1]), p: N(m[2]), b: N(m[3]), q: N(m[4]), r: N(m[5]) } : null; },
    gen: function () { var q = ri(4, 7), p = ri(2, q - 1); return { a: ri(1, 5), p: p, b: ri(1, 5), q: q, r: ri(1, 6) }; },
    text: function (v) { return 'Find the smallest integer x satisfying $\\dfrac{x-' + v.a + '}' + v.p + '-\\dfrac{x+' + v.b + '}' + v.q + '>' + v.r + '$.'; },
    ask: 'Find the smallest integer.', facts: '<b>Clear the fractions</b> with the lowest common multiple of the denominators, expand, solve, then take the first whole number ABOVE the boundary (strict inequality).',
    solve: function (v) { var L = lcm2(v.p, v.q), t1 = L / v.p, t2 = L / v.q, cx = t1 - t2, rhs = v.r * L + t1 * v.a + t2 * v.b, bd = rhs / cx, n = Math.floor(bd + 1e-9) + 1; return { given: ['(x \u2212 ' + v.a + ')/' + v.p + ' \u2212 (x + ' + v.b + ')/' + v.q + ' > ' + v.r],
      steps: [S('The lowest common multiple of ' + v.p + ' and ' + v.q, 'multiply every term by it', L, 'LCM(' + nn(v.p) + ', ' + nn(v.q) + ').'), S('The number of x\u2019s: ' + t1 + ' \u2212 ' + t2, 'after multiplying by ' + L, cx, nn(t1) + '(x \u2212 ' + nn(v.a) + ') \u2212 ' + nn(t2) + '(x + ' + nn(v.b) + ').'), S('The numbers moved to the right', v.r + '\u00D7' + L + ' + ' + t1 + '\u00D7' + v.a + ' + ' + t2 + '\u00D7' + v.b, rhs, nn(v.r * L) + ' + ' + nn(t1 * v.a) + ' + ' + nn(t2 * v.b) + '.'), S('x is greater than', rhs + ' \u00F7 ' + cx, bd, nn(rhs) + ' \u00F7 ' + nn(cx) + '.', 3), S('The smallest integer', 'the next whole number above', n, 'Strictly greater than ' + nn(Math.round(bd * 1000) / 1000) + '.')],
      final: 'x = ' + nn(n) + '.', work: W(nn(cx) + 'x > ' + nn(rhs) + ', x > ' + nn(Math.round(bd * 1000) / 1000) + '.', 'Smallest integer: <b>' + nn(n) + '</b>.'), ans: n }; } });
  tpl({ id: 'ui-range', tool: 'tiles', name: 'Inequalities: a double inequality, then evaluate',
    re: /^An integer n satisfies (\d+)<(\d+)n\+(\d+)\u2264\s*(\d+)\. Find the greatest possible value of n\^2-2n\.$/i,
    get: function (m) { return { lo: N(m[1]), p: N(m[2]), q: N(m[3]), hi: N(m[4]) }; },
    gen: function () { var p = ri(2, 5); return { lo: ri(3, 12), p: p, q: ri(1, 4), hi: ri(18, 40) }; },
    text: function (v) { return 'An integer n satisfies ' + v.lo + '<' + v.p + 'n+' + v.q + '\u2264 ' + v.hi + '. Find the greatest possible value of n^2-2n.'; },
    ask: 'Find the greatest value.', facts: '<b>Solve the double inequality</b> for n (subtract, then divide), list the integers, then evaluate n\u00B2 \u2212 2n for the extreme values.',
    solve: function (v) { var a = (v.lo - v.q) / v.p, b = (v.hi - v.q) / v.p, r = cnt(Math.floor(a) - 1, Math.ceil(b) + 1, function (n) { return v.lo < v.p * n + v.q && v.p * n + v.q <= v.hi; }), lo = r.xs[0], hi = r.xs[r.xs.length - 1], f = function (n) { return n * n - 2 * n; }, mx = Math.max(f(lo), f(hi)); return { given: [v.lo + ' < ' + v.p + 'n + ' + v.q + ' \u2264 ' + v.hi, 'greatest value of n\u00B2 \u2212 2n'],
      steps: [S('n is greater than', '(' + v.lo + ' \u2212 ' + v.q + ') \u00F7 ' + v.p, a, nn(v.lo - v.q) + ' \u00F7 ' + nn(v.p) + '.', 3), S('n is at most', '(' + v.hi + ' \u2212 ' + v.q + ') \u00F7 ' + v.p, b, nn(v.hi - v.q) + ' \u00F7 ' + nn(v.p) + '.', 3), S('The smallest integer n', 'above ' + nn(Math.round(a * 1000) / 1000), lo, 'Strictly greater.'), S('The largest integer n', 'at most ' + nn(Math.round(b * 1000) / 1000), hi, 'Round down.'), S('The greatest value of n\u00B2 \u2212 2n', 'try both ends: n\u00B2 \u2212 2n grows for n \u2265 1', mx, nn(hi) + '\u00B2 \u2212 2\u00D7' + nn(hi) + ' = ' + nn(f(hi)) + '; at n = ' + nn(lo) + ' it is ' + nn(f(lo)) + '.')],
      final: nn(mx) + '.', work: W('n = ' + lst(r.xs) + '.', 'Greatest n\u00B2 \u2212 2n = <b>' + nn(mx) + '</b>.'), ans: mx }; } });
  tpl({ id: 'ui-sqdiff', tool: 'tiles', name: 'Inequalities: the range of x\u00B2 on negative integers',
    re: /^An integer x satisfies (-\d+)\u2264\s*x\u2264\s*(-\d+)\. Find the difference between the greatest and smallest values of x\^2\.$/i,
    get: function (m) { return N(m[1]) < N(m[2]) ? { a: N(m[1]), b: N(m[2]) } : null; },
    gen: function () { var b = -ri(1, 5); return { a: b - ri(2, 8), b: b }; },
    text: function (v) { return 'An integer x satisfies ' + v.a + '\u2264 x\u2264 ' + v.b + '. Find the difference between the greatest and smallest values of x^2.'; },
    ask: 'Find the difference.', facts: '<b>For negative x, the more negative x is, the larger x\u00B2 is.</b> So the greatest square is at the left end, the smallest at the right end.',
    solve: function (v) { var mx = v.a * v.a, mn = v.b * v.b; return { given: [v.a + ' \u2264 x \u2264 ' + v.b + ' (integers)'],
      steps: [S('The greatest x\u00B2 (the most negative x)', '(' + v.a + ')\u00B2', mx, nn(v.a) + ' \u00D7 ' + nn(v.a) + '.'), S('The smallest x\u00B2 (x closest to zero)', '(' + v.b + ')\u00B2', mn, nn(v.b) + ' \u00D7 ' + nn(v.b) + '.'), S('The difference', mx + ' \u2212 ' + mn, mx - mn, nn(mx) + ' \u2212 ' + nn(mn) + '.')],
      final: nn(mx - mn) + '.', work: W('Greatest ' + nn(mx) + ', smallest ' + nn(mn) + '.', 'Difference = <b>' + nn(mx - mn) + '</b>.'), ans: mx - mn }; } });
  tpl({ id: 'ui-union', tool: 'tiles', name: 'Inequalities: integers in a union of intervals',
    re: new RegExp('^How many integers lie in the union of the intervals (\\d+)(<|\u2264)\\s*x(<|\u2264)\\s*(\\d+) and (\\d+)(<|\u2264)\\s*x(<|\u2264)\\s*(\\d+)\\?$', 'i'),
    get: function (m) { return { a: N(m[1]), o1: m[2], o2: m[3], b: N(m[4]), c: N(m[5]), o3: m[6], o4: m[7], d: N(m[8]) }; },
    gen: function () { var a = ri(1, 6), b = a + ri(5, 9), c = ri(a + 2, b), d = b + ri(2, 6); return { a: a, o1: pick(['<', '\u2264']), o2: pick(['<', '\u2264']), b: b, c: c, o3: pick(['<', '\u2264']), o4: pick(['<', '\u2264']), d: d }; },
    text: function (v) { return 'How many integers lie in the union of the intervals ' + v.a + v.o1 + ' x' + v.o2 + v.b + ' and ' + v.c + v.o3 + ' x' + v.o4 + v.d + '?'; },
    ask: 'How many integers?', facts: '<b>Union:</b> an integer counts if it is in EITHER interval, and it is counted once even if it is in both. "<" excludes the end value, "\u2264" includes it.',
    solve: function (v) { var f1 = function (x) { return (v.o1 === '<' ? v.a < x : v.a <= x) && (v.o2 === '<' ? x < v.b : x <= v.b); }, f2 = function (x) { return (v.o3 === '<' ? v.c < x : v.c <= x) && (v.o4 === '<' ? x < v.d : x <= v.d); }, r1 = cnt(v.a - 1, v.d + 1, f1), r2 = cnt(v.a - 1, v.d + 1, f2), u = cnt(v.a - 1, v.d + 1, function (x) { return f1(x) || f2(x); }); return { given: ['intervals ' + v.a + v.o1 + 'x' + v.o2 + v.b + ' and ' + v.c + v.o3 + 'x' + v.o4 + v.d],
      steps: [S('Integers in the first interval', 'list them: ' + lst(r1.xs), r1.c, 'Mind which ends are included.'), S('Integers in the second interval', 'list them: ' + lst(r2.xs), r2.c, 'Mind which ends are included.'), S('Integers in BOTH (counted twice above)', r1.c + ' + ' + r2.c + ' \u2212 union', r1.c + r2.c - u.c, 'The overlap is the integers that appear in both lists.'), S('Integers in the union', r1.c + ' + ' + r2.c + ' \u2212 overlap', u.c, nn(r1.c) + ' + ' + nn(r2.c) + ' \u2212 ' + nn(r1.c + r2.c - u.c) + '.')],
      final: nn(u.c) + ' integers.', work: W('Union: ' + lst(u.xs) + '.', '<b>' + nn(u.c) + '</b> integers.'), ans: u.c }; },
    draw: function (svg, G, sa, v) { var f1 = function (x) { return (v.o1 === '<' ? v.a < x : v.a <= x) && (v.o2 === '<' ? x < v.b : x <= v.b); }, f2 = function (x) { return (v.o3 === '<' ? v.c < x : v.c <= x) && (v.o4 === '<' ? x < v.d : x <= v.d); }; nl(svg, v.a - 1, v.d + 1, function (i) { return f1(i) || f2(i); }, sa, { always: false }); } });
  tpl({ id: 'ui-not', tool: 'tiles', name: 'Inequalities: in one interval but not the other',
    re: new RegExp('^How many integers satisfy (\\d+)(<|\u2264)\\s*x(<|\u2264)\\s*(\\d+) but do not satisfy (\\d+)(<|\u2264)\\s*x(<|\u2264)\\s*(\\d+)\\?$', 'i'),
    get: function (m) { return { a: N(m[1]), o1: m[2], o2: m[3], b: N(m[4]), c: N(m[5]), o3: m[6], o4: m[7], d: N(m[8]) }; },
    gen: function () { var a = ri(1, 6), b = a + ri(8, 14), c = ri(a + 1, a + 4), d = ri(b - 4, b - 1); return { a: a, o1: '\u2264', o2: '<', b: b, c: c, o3: '<', o4: '\u2264', d: d }; },
    text: function (v) { return 'How many integers satisfy ' + v.a + v.o1 + ' x' + v.o2 + v.b + ' but do not satisfy ' + v.c + v.o3 + 'x' + v.o4 + ' ' + v.d + '?'; },
    ask: 'How many integers?', facts: '<b>In the first interval but NOT in the second:</b> list the first interval\u2019s integers and cross out those that also lie in the second.',
    solve: function (v) { var f1 = function (x) { return (v.o1 === '<' ? v.a < x : v.a <= x) && (v.o2 === '<' ? x < v.b : x <= v.b); }, f2 = function (x) { return (v.o3 === '<' ? v.c < x : v.c <= x) && (v.o4 === '<' ? x < v.d : x <= v.d); }, r1 = cnt(v.a - 1, v.b + 1, f1), both = cnt(v.a - 1, v.b + 1, function (x) { return f1(x) && f2(x); }), r = cnt(v.a - 1, v.b + 1, function (x) { return f1(x) && !f2(x); }); return { given: [v.a + v.o1 + 'x' + v.o2 + v.b, 'but NOT ' + v.c + v.o3 + 'x' + v.o4 + v.d],
      steps: [S('Integers in the first interval', 'list them: ' + lst(r1.xs), r1.c, 'Mind which ends are included.'), S('Of those, the integers also in the second interval', 'cross these out', both.c, lst(both.xs) + '.'), S('Integers in the first but not the second', r1.c + ' \u2212 ' + both.c, r.c, nn(r1.c) + ' \u2212 ' + nn(both.c) + '.')],
      final: nn(r.c) + ' integers.', work: W('Left over: ' + lst(r.xs) + '.', '<b>' + nn(r.c) + '</b>.'), ans: r.c }; } });
  tpl({ id: 'ui-both', tool: 'tiles', name: 'Inequalities: two inequalities together',
    re: /^How many integers satisfy both \(x-(\d+)\)\/\((\d+)\)>(\d+) and (\d+)\(x-(\d+)\)\u2264\s*(\d+)\?$/i,
    get: function (m) { return { a: N(m[1]), p: N(m[2]), q: N(m[3]), m: N(m[4]), b: N(m[5]), r: N(m[6]) }; },
    gen: function () { return { a: ri(1, 4), p: ri(2, 4), q: ri(1, 3), m: ri(2, 4), b: ri(1, 3), r: ri(3, 7) * ri(2, 4) }; },
    text: function (v) { return 'How many integers satisfy both $\\dfrac{x-' + v.a + '}{' + v.p + '}>' + v.q + '$ and $' + v.m + '(x-' + v.b + ')\\le ' + v.r + '$?'; },
    rawre: /^How many integers satisfy both \$\\dfrac\{x-(\d+)\}\{(\d+)\}>(\d+)\$ and \$(\d+)\(x-(\d+)\)\\le (\d+)\$\?$/i,
    ask: 'How many integers?', facts: '<b>Solve each inequality</b> (multiply or divide, then add), then count the integers satisfying both.',
    solve: function (v) { var lo = v.p * v.q + v.a, hi = v.r / v.m + v.b, a = Math.floor(lo + 1e-9) + 1, b = Math.floor(hi + 1e-9), c = Math.max(0, b - a + 1), xs = []; for (var i = a; i <= b; i++) xs.push(i); return { given: ['(x \u2212 ' + v.a + ')/' + v.p + ' > ' + v.q, v.m + '(x \u2212 ' + v.b + ') \u2264 ' + v.r],
      steps: [S('x is greater than', v.p + ' \u00D7 ' + v.q + ' + ' + v.a, lo, 'Multiply by ' + nn(v.p) + ', then add ' + nn(v.a) + '.'), S('x is at most', v.r + ' \u00F7 ' + v.m + ' + ' + v.b, hi, 'Divide by ' + nn(v.m) + ', then add ' + nn(v.b) + '.', 3), S('How many integers lie in that range', 'count from the next integer above ' + nn(lo) + ' to ' + nn(Math.floor(hi + 1e-9)), c, 'They are ' + lst(xs) + '.')],
      final: nn(c) + ' integers.', work: W(nn(lo) + ' < x \u2264 ' + nn(hi) + '.', '<b>' + nn(c) + '</b> integers.'), ans: c }; } });
  tpl({ id: 'ui-kits', tool: 'tiles', name: 'Inequalities: kits from bolts and washers',
    re: /^A worker makes an integer number n of kits\. Each uses (\d+) bolts and (\d+) washers\. There are (\d+) bolts and (\d+) washers; at least (\d+) bolts must remain\. Find the greatest n\.$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), B: N(m[3]), W: N(m[4]), k: N(m[5]) }; },
    gen: function () { return { a: ri(2, 5), b: ri(2, 6), B: ri(14, 40), W: ri(14, 40), k: ri(1, 4) }; },
    text: function (v) { return 'A worker makes an integer number n of kits. Each uses ' + v.a + ' bolts and ' + v.b + ' washers. There are ' + v.B + ' bolts and ' + v.W + ' washers; at least ' + v.k + ' bolts must remain. Find the greatest n.'; },
    ask: 'Find the greatest n.', facts: '<b>Two limits:</b> the bolts allow some n, the washers allow some n. The worker can make only as many as BOTH allow, so take the smaller. Round each DOWN.',
    solve: function (v) { var bu = v.B - v.k, n1 = Math.floor(bu / v.a + 1e-9), n2 = Math.floor(v.W / v.b + 1e-9), n = Math.min(n1, n2); return { given: [v.a + ' bolts and ' + v.b + ' washers per kit', v.B + ' bolts, ' + v.W + ' washers', 'at least ' + v.k + ' bolts must remain'],
      steps: [S('Bolts available to use', v.B + ' \u2212 ' + v.k, bu, nn(v.B) + ' \u2212 ' + nn(v.k) + '.'), S('Kits the bolts allow', bu + ' \u00F7 ' + v.a + ', rounded down', n1, nn(bu) + ' \u00F7 ' + nn(v.a) + ' = ' + nn(Math.round(bu / v.a * 100) / 100) + '.'), S('Kits the washers allow', v.W + ' \u00F7 ' + v.b + ', rounded down', n2, nn(v.W) + ' \u00F7 ' + nn(v.b) + ' = ' + nn(Math.round(v.W / v.b * 100) / 100) + '.'), S('The greatest n', 'the smaller of the two', n, 'Both limits must hold.')],
      final: 'n = ' + nn(n) + '.', work: W('Bolts allow ' + nn(n1) + '; washers allow ' + nn(n2) + '.', 'n = <b>' + nn(n) + '</b>.'), ans: n }; } });
  tpl({ id: 'ui-club', tool: 'tiles', name: 'Inequalities: tickets with a discount',
    re: /^A club pays a fixed booking fee of \$(\d+)\. Each ticket costs \$(\d+), and every group receives a \$(\d+) discount on the ticket total if it buys at least (\d+) tickets\. With \$(\d+), what is the greatest number of tickets it can buy\?$/i,
    get: function (m) { return { F: N(m[1]), c: N(m[2]), d: N(m[3]), k: N(m[4]), B: N(m[5]) }; },
    gen: function () { var c = ri(3, 8); return { F: ri(5, 20), c: c, d: ri(5, 15), k: ri(3, 6), B: ri(40, 90) }; },
    text: function (v) { return 'A club pays a fixed booking fee of $' + v.F + '. Each ticket costs $' + v.c + ', and every group receives a $' + v.d + ' discount on the ticket total if it buys at least ' + v.k + ' tickets. With $' + v.B + ', what is the greatest number of tickets it can buy?'; },
    ask: 'How many tickets at most?', facts: '<b>The discount only applies from k tickets.</b> Work out the number you could afford WITH the discount, then check it really is at least k.',
    solve: function (v) { var left = v.B - v.F + v.d, n = Math.floor(left / v.c + 1e-9), cost = function (x) { return v.F + v.c * x - (x >= v.k ? v.d : 0); }, best = 0; for (var i = 0; i < 300; i++) if (cost(i) <= v.B) best = i; return { given: ['fee $' + v.F + ', $' + v.c + ' per ticket', '$' + v.d + ' off for at least ' + v.k + ' tickets', 'budget $' + v.B],
      steps: [S('Money for the tickets if the discount applies', v.B + ' \u2212 ' + v.F + ' + ' + v.d, left, 'Fee out, discount in: ' + nn(v.B) + ' \u2212 ' + nn(v.F) + ' + ' + nn(v.d) + '.'), S('Tickets that money buys', left + ' \u00F7 ' + v.c + ', rounded down', n, nn(left) + ' \u00F7 ' + nn(v.c) + '.'), S('The greatest number of tickets', n >= v.k ? 'it is at least ' + v.k + ', so the discount really applies' : 'fewer than ' + v.k + ': no discount, recompute', best, 'Check: ' + nn(best) + ' tickets cost $' + nn(cost(best)) + ' \u2264 $' + nn(v.B) + '.')],
      final: nn(best) + ' tickets.', work: W('With the discount: ' + nn(n) + ' tickets.', 'Greatest = <b>' + nn(best) + '</b>.'), ans: best }; } });
  tpl({ id: 'ui-plans', tool: 'tiles', name: 'Inequalities: when is plan B cheaper',
    re: /^Plan A costs \$(\d+) per visit\. Plan B costs a \$(\d+) membership fee plus \$(\d+) per visit\. What is the smallest integer number of visits for which B is strictly cheaper\?$/i,
    get: function (m) { return N(m[1]) > N(m[3]) ? { a: N(m[1]), F: N(m[2]), b: N(m[3]) } : null; },
    gen: function () { var b = ri(2, 6); return { a: b + ri(1, 4), F: ri(8, 30), b: b }; },
    text: function (v) { return 'Plan A costs $' + v.a + ' per visit. Plan B costs a $' + v.F + ' membership fee plus $' + v.b + ' per visit. What is the smallest integer number of visits for which B is strictly cheaper?'; },
    ask: 'How many visits?', facts: '<b>B is cheaper when</b> F + b\u00B7n < a\u00B7n. Collect the n terms: F < (a \u2212 b)n. "Strictly" means n must beat the break-even value, not equal it.',
    solve: function (v) { var d = v.a - v.b, q = v.F / d, n = Math.floor(q + 1e-9) + 1; return { given: ['A: $' + v.a + ' per visit', 'B: $' + v.F + ' + $' + v.b + ' per visit'],
      steps: [S('How much more A charges per visit ($)', v.a + ' \u2212 ' + v.b, d, nn(v.a) + ' \u2212 ' + nn(v.b) + '.'), S('n must be greater than', v.F + ' \u00F7 ' + d, q, nn(v.F) + ' < ' + nn(d) + 'n, so n > ' + nn(v.F) + ' \u00F7 ' + nn(d) + '.', 3), S('The smallest integer n', 'the next whole number above', n, 'Strictly cheaper: if n = ' + nn(q) + ' exactly they tie.')],
      final: nn(n) + ' visits.', work: W(nn(v.F) + ' + ' + nn(v.b) + 'n < ' + nn(v.a) + 'n gives n > ' + nn(Math.round(q * 1000) / 1000) + '.', 'Smallest n = <b>' + nn(n) + '</b>.'), ans: n }; } });
  tpl({ id: 'ui-greatest', tool: 'tiles', name: 'Inequalities: the greatest integer solution',
    re: /^Find the greatest integer x satisfying (\d+)\((\d+)-x\)\+(\d+)x>(-?\d+)\.$/i,
    get: function (m) { return N(m[3]) < N(m[1]) ? { a: N(m[1]), b: N(m[2]), c: N(m[3]), d: N(m[4]) } : null; },
    gen: function () { var c = ri(1, 4), a = c + ri(2, 8); return { a: a, b: ri(1, 5), c: c, d: -ri(10, 60) }; },
    text: function (v) { return 'Find the greatest integer x satisfying ' + v.a + '(' + v.b + '-x)+' + v.c + 'x>' + v.d + '.'; },
    ask: 'Find the greatest integer.', facts: '<b>Expand, collect, and watch the sign:</b> the x coefficient is negative, so dividing flips the inequality. Strictly less than the boundary means the greatest integer BELOW it.',
    solve: function (v) { var k = v.a - v.c, rhs = v.a * v.b - v.d, bd = rhs / k, n = Math.ceil(bd - 1e-9) - 1; return { given: [v.a + '(' + v.b + ' \u2212 x) + ' + v.c + 'x > ' + v.d],
      steps: [S('The number term after expanding: ' + v.a + ' \u00D7 ' + v.b, 'the left side is ' + v.a * v.b + ' \u2212 ' + k + 'x', v.a * v.b, nn(v.a) + '(' + nn(v.b) + ' \u2212 x) = ' + nn(v.a * v.b) + ' \u2212 ' + nn(v.a) + 'x.'), S('The coefficient of x: ' + v.c + ' \u2212 ' + v.a, 'collect', -k, nn(v.c) + 'x \u2212 ' + nn(v.a) + 'x = ' + nn(-k) + 'x.'), S('k, where ' + k + 'x < ' + v.a * v.b + ' \u2212 (' + v.d + ')', 'move the number across', rhs, nn(v.a * v.b) + ' \u2212 (' + nn(v.d) + ').'), S('x is less than', rhs + ' \u00F7 ' + k, bd, 'Dividing by the negative ' + nn(-k) + ' flips > to <: x < ' + nn(rhs) + ' \u00F7 ' + nn(k) + '.', 3), S('The greatest integer', 'the next whole number below', n, 'Strictly less than ' + nn(Math.round(bd * 1000) / 1000) + '.')],
      final: 'x = ' + nn(n) + '.', work: W(nn(v.a * v.b) + ' \u2212 ' + nn(k) + 'x > ' + nn(v.d) + ', so ' + nn(k) + 'x < ' + nn(rhs) + '.', 'x < ' + nn(Math.round(bd * 1000) / 1000) + ': greatest integer <b>' + nn(n) + '</b>.'), ans: n }; } });

  tpl({ id: 'uq-atleast', tool: 'quad', name: 'Quadratics: the smallest c so the expression is at least m',
    re: /^For all real x, (\d+)x\^2-(\d+)x\+c is at least (-?\d+)\. Find the smallest possible c\.$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), m: N(m[3]) }; },
    gen: function () { var a = ri(1, 4); return { a: a, b: 2 * a * ri(1, 6), m: ri(-5, 8) }; },
    text: function (v) { return 'For all real x, ' + v.a + 'x^2-' + v.b + 'x+c is at least ' + v.m + '. Find the smallest possible c.'; },
    ask: 'Find the smallest c.', facts: '<b>The expression is smallest at its turning point</b> x = \u2212b \u00F7 2a. Make that smallest value equal to m: c \u2212 b\u00B2 \u00F7 4a = m.',
    solve: function (v) { var xv = v.b / (2 * v.a), q = v.a * xv * xv - v.b * xv, c = v.m - q; return { given: [v.a + 'x\u00B2 \u2212 ' + v.b + 'x + c \u2265 ' + v.m + ' for all x'],
      steps: [S('The x-value of the minimum', v.b + ' \u00F7 (2 \u00D7 ' + v.a + ')', xv, 'x = \u2212b \u00F7 2a = ' + nn(v.b) + ' \u00F7 ' + nn(2 * v.a) + '.', 3), S('The minimum value without c: ' + v.a + 'x\u00B2 \u2212 ' + v.b + 'x', 'put x = ' + nn(xv) + ' in', q, nn(v.a) + ' \u00D7 ' + nn(xv * xv) + ' \u2212 ' + nn(v.b) + ' \u00D7 ' + nn(xv) + '.', 3), S('c', v.m + ' \u2212 (' + nn(q) + ')', c, 'The minimum value is q + c, and it must be at least ' + nn(v.m) + '.', 3)],
      final: 'c = ' + nn(c) + '.', work: W('Minimum at x = ' + nn(xv) + ': ' + nn(q) + ' + c.', 'c = ' + nn(v.m) + ' \u2212 (' + nn(q) + ') = <b>' + nn(c) + '</b>.'), ans: c }; } });
  tpl({ id: 'uq-xge', tool: 'quad', name: 'Quadratics: the minimum when x is restricted',
    re: /^For x\u2265\s*(\d+), find the minimum of (\d+)x\^2-(\d+)x\+(\d+)\.$/i,
    get: function (m) { return { lo: N(m[1]), a: N(m[2]), b: N(m[3]), c: N(m[4]) }; },
    gen: function () { var a = ri(1, 4); return { lo: ri(1, 8), a: a, b: 2 * a * ri(1, 5), c: ri(1, 30) }; },
    text: function (v) { return 'For x\u2265 ' + v.lo + ', find the minimum of ' + v.a + 'x^2-' + v.b + 'x+' + v.c + '.'; },
    ask: 'Find the minimum.', facts: '<b>A restricted domain:</b> the turning point only counts if it lies inside the allowed x-values. If it is to the left of the start, the quadratic is rising throughout, so the minimum is at the start.',
    solve: function (v) { var xv = v.b / (2 * v.a), at = xv >= v.lo ? xv : v.lo, y = v.a * at * at - v.b * at + v.c; return { given: [v.a + 'x\u00B2 \u2212 ' + v.b + 'x + ' + v.c, 'x \u2265 ' + v.lo],
      steps: [S('The x-value of the turning point', v.b + ' \u00F7 (2 \u00D7 ' + v.a + ')', xv, 'x = \u2212b \u00F7 2a.', 3), C('Is the turning point inside x \u2265 ' + v.lo + '?', 'compare ' + nn(xv) + ' with ' + nn(v.lo), ['yes', 'no'], xv >= v.lo ? 'yes' : 'no', xv >= v.lo ? 'It is at or beyond the start, so it is the minimum.' : 'It is to the left of the start: for x \u2265 ' + nn(v.lo) + ' the graph only rises.'), S('The x where the minimum occurs', xv >= v.lo ? 'the turning point' : 'the left end', at, nn(at) + '.', 3), S('The minimum value', 'substitute', y, nn(v.a) + ' \u00D7 ' + nn(at * at) + ' \u2212 ' + nn(v.b) + ' \u00D7 ' + nn(at) + ' + ' + nn(v.c) + '.', 3)],
      final: nn(y) + '.', work: W('Turning point x = ' + nn(xv) + (xv >= v.lo ? ' (allowed)' : ' (not allowed)') + '.', 'Minimum = <b>' + nn(y) + '</b> at x = ' + nn(at) + '.'), ans: y }; } });
  tpl({ id: 'uq-diff', tool: 'quad', name: 'Quadratics: (v \u2212 u)\u00B2 without finding the roots',
    re: /^The two roots of (\d+)x\^2([+-]\d+)x([+-]\d+)=0 are u<v\. Find \(v-u\)\^2 exactly, without rounding the roots\.$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), c: N(m[3]) }; },
    gen: function () { return { a: ri(1, 3), b: ri(-5, 5), c: -ri(1, 6) }; },
    text: function (v) { return 'The two roots of ' + v.a + 'x^2' + (v.b < 0 ? '' : '+') + v.b + 'x' + (v.c < 0 ? '' : '+') + v.c + '=0 are u<v. Find (v-u)^2 exactly, without rounding the roots.'; },
    ask: 'Find (v \u2212 u)\u00B2.', facts: '<b>Sum and product of roots:</b> u + v = \u2212b \u00F7 a, uv = c \u00F7 a. Then (v \u2212 u)\u00B2 = (u + v)\u00B2 \u2212 4uv = (b\u00B2 \u2212 4ac) \u00F7 a\u00B2.',
    solve: function (v) { var s = -v.b / v.a, p = v.c / v.a, r = s * s - 4 * p; return { given: [v.a + 'x\u00B2 + (' + v.b + ')x + (' + v.c + ') = 0'],
      steps: [S('u + v', '\u2212b \u00F7 a = \u2212(' + v.b + ') \u00F7 ' + v.a, s, nn(-v.b) + ' \u00F7 ' + nn(v.a) + '.', 4), S('uv', 'c \u00F7 a = ' + v.c + ' \u00F7 ' + v.a, p, nn(v.c) + ' \u00F7 ' + nn(v.a) + '.', 4), S('(v \u2212 u)\u00B2', '(u + v)\u00B2 \u2212 4uv', r, '(' + R3(s, 4) + ')\u00B2 \u2212 4(' + R3(p, 4) + ').', 4)],
      final: nn(r) + '.', work: W('Sum ' + nn(s) + ', product ' + nn(p) + '.', '(v \u2212 u)\u00B2 = ' + nn(s * s) + ' \u2212 ' + nn(4 * p) + ' = <b>' + nn(r) + '</b>.'), ans: r }; } });
  tpl({ id: 'uq-onereal', tool: 'quad', name: 'Quadratics: exactly one real root',
    re: /^The equation (\d+)x\^2-(\d+)x\+k=0 has exactly one real root\. Find k\.$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]) }; },
    gen: function () { var a = ri(1, 5); return { a: a, b: 2 * a * ri(1, 7) }; },
    text: function (v) { return 'The equation ' + v.a + 'x^2-' + v.b + 'x+k=0 has exactly one real root. Find k.'; },
    ask: 'Find k.', facts: '<b>Exactly one real root</b> means the discriminant b\u00B2 \u2212 4ac is zero.',
    solve: function (v) { var k = v.b * v.b / (4 * v.a); return { given: [v.a + 'x\u00B2 \u2212 ' + v.b + 'x + k = 0', 'discriminant = 0'],
      steps: [S('b\u00B2', v.b + '\u00B2', v.b * v.b, nn(v.b) + ' \u00D7 ' + nn(v.b) + '.'), S('4a', '4 \u00D7 ' + v.a, 4 * v.a, '4 \u00D7 ' + nn(v.a) + '.'), S('k, from b\u00B2 \u2212 4ak = 0', v.b * v.b + ' \u00F7 ' + 4 * v.a, k, nn(v.b * v.b) + ' \u00F7 ' + nn(4 * v.a) + '.', 3)],
      final: 'k = ' + nn(k) + '.', work: W(nn(v.b * v.b) + ' \u2212 ' + nn(4 * v.a) + 'k = 0.', 'k = <b>' + nn(k) + '</b>.'), ans: k }; } });
  tpl({ id: 'uq-frac', tool: 'quad', name: 'Quadratics: an equation with a fraction',
    re: /^Solve \((\d+)\)\/\(x-(\d+)\)=x for x>(\d+)\. Enter the solution to 3 decimal places\.$/i,
    get: function (m) { return { c: N(m[1]), a: N(m[2]) }; },
    gen: function () { return { c: ri(2, 20), a: ri(1, 6) }; },
    text: function (v) { return 'Solve $\\dfrac{' + v.c + '}{x-' + v.a + '}=x$ for $x>' + v.a + '$. Enter the solution to 3 decimal places.'; },
    ask: 'Find x (3 d.p.).', facts: '<b>Clear the fraction:</b> multiply both sides by (x \u2212 a), giving a quadratic. Use the quadratic formula and keep the root that fits the condition x > a.',
    solve: function (v) { var d = v.a * v.a + 4 * v.c, x = (v.a + Math.sqrt(d)) / 2; return { given: [v.c + '/(x \u2212 ' + v.a + ') = x', 'x > ' + v.a],
      steps: [S('The equation x(x \u2212 ' + v.a + ') = ' + v.c + ' rearranged to x\u00B2 \u2212 ' + v.a + 'x \u2212 ' + v.c + ' = 0. The discriminant b\u00B2 \u2212 4ac', v.a + '\u00B2 + 4 \u00D7 ' + v.c, d, nn(v.a * v.a) + ' + ' + nn(4 * v.c) + '.'), S('The positive root x = (a + \u221Ad) \u00F7 2 (3 d.p.)', '(' + v.a + ' + \u221A' + d + ') \u00F7 2', x, '(' + nn(v.a) + ' + ' + R3(Math.sqrt(d)) + ') \u00F7 2.', 3)],
      final: 'x = ' + R3(x) + '.', work: W('x\u00B2 \u2212 ' + nn(v.a) + 'x \u2212 ' + nn(v.c) + ' = 0.', 'x = (' + nn(v.a) + ' + \u221A' + nn(d) + ') \u00F7 2 = <b>' + R3(x) + '</b> (the other root is below ' + nn(v.a) + ').'), ans: x }; } });
  tpl({ id: 'uq-recip', tool: 'quad', name: 'Quadratics: 1/x + 1/(x + 1) = p/q',
    re: /^For x>0, \\dfrac1x\+\\dfrac1x\+1=\((\d+)\)\/\((\d+)\)\. Find x\.$/i,
    rawre: /^For \$x>0\$, \$\\dfrac1x\+\\dfrac1\{x\+1\}=\\dfrac\{(\d+)\}\{(\d+)\}\$\. Find x\.$/i,
    get: function (m) { return { p: N(m[1]), q: N(m[2]) }; },
    gen: function () { var x = ri(1, 6), p = 2 * x + 1, q = x * (x + 1); return { p: p, q: q }; },
    text: function (v) { return 'For $x>0$, $\\dfrac1x+\\dfrac1{x+1}=\\dfrac{' + v.p + '}{' + v.q + '}$. Find x.'; },
    ask: 'Find x.', facts: '<b>Combine the fractions:</b> 1/x + 1/(x+1) = (2x + 1) \u00F7 x(x + 1). Cross-multiply to get a quadratic and keep the positive root.',
    solve: function (v) { var A = v.p, B = v.p - 2 * v.q, C = -v.q, d = B * B - 4 * A * C, x = (-B + Math.sqrt(d)) / (2 * A); return { given: ['1/x + 1/(x + 1) = ' + v.p + '/' + v.q, 'x > 0'],
      steps: [S('Combined over x(x + 1): the numerator is 2x + 1. Cross-multiplying gives ' + v.q + '(2x + 1) = ' + v.p + 'x(x + 1). The coefficient of x\u00B2 on the right', 'the number ' + v.p, A, nn(v.q) + '(2x + 1) = ' + nn(2 * v.q) + 'x + ' + nn(v.q) + ' and ' + nn(v.p) + 'x(x + 1) = ' + nn(v.p) + 'x\u00B2 + ' + nn(v.p) + 'x.'), S('The quadratic ' + A + 'x\u00B2 + ?x \u2212 ' + v.q + ' = 0: the coefficient of x', v.p + ' \u2212 2 \u00D7 ' + v.q, B, nn(v.p) + 'x \u2212 ' + nn(2 * v.q) + 'x.'), S('The discriminant b\u00B2 \u2212 4ac', B + '\u00B2 + 4 \u00D7 ' + A + ' \u00D7 ' + v.q, d, nn(B * B) + ' + ' + nn(4 * A * v.q) + '.'), S('The positive root x', '(\u2212b + \u221Ad) \u00F7 2a', x, '(' + nn(-B) + ' + \u221A' + nn(d) + ') \u00F7 ' + nn(2 * A) + '.', 3)],
      final: 'x = ' + nn(x) + '.', work: W(nn(A) + 'x\u00B2 + (' + nn(B) + ')x \u2212 ' + nn(v.q) + ' = 0.', 'x = <b>' + nn(x) + '</b>.'), ans: x }; } });
  tpl({ id: 'uq-path', tool: 'quad', name: 'Quadratics: the width of a path round a garden',
    re: /^A (\d+) m by (\d+) m rectangular garden has a uniform path outside it\. The path alone has area (\d+) m\u00B2\. Find the path width in metres\.$/i,
    get: function (m) { return { a: N(m[1]), b: N(m[2]), A: N(m[3]) }; },
    gen: function () { var a = ri(5, 12), b = a + ri(1, 6), w = ri(1, 4); return { a: a, b: b, A: (a + 2 * w) * (b + 2 * w) - a * b }; },
    text: function (v) { return 'A ' + v.a + ' m by ' + v.b + ' m rectangular garden has a uniform path outside it. The path alone has area ' + v.A + ' m\u00B2. Find the path width in metres.'; },
    ask: 'Find the width (m).', facts: '<b>Path = outer rectangle \u2212 garden:</b> (a + 2w)(b + 2w) \u2212 ab = A. Expand to get a quadratic in w and keep the positive root.',
    solve: function (v) { var B = 2 * (v.a + v.b), d = B * B + 16 * v.A, w = (-B + Math.sqrt(d)) / 8; return { given: ['garden ' + v.a + ' \u00D7 ' + v.b + ' m', 'path of width w all round, area ' + v.A + ' m\u00B2'],
      steps: [S('The expansion: (a + 2w)(b + 2w) \u2212 ab = 4w\u00B2 + ?w. The coefficient of w', '2(' + v.a + ' + ' + v.b + ')', B, 'The cross terms 2w\u00D7b and 2w\u00D7a give ' + nn(B) + 'w.'), S('The quadratic 4w\u00B2 + ' + B + 'w \u2212 ' + v.A + ' = 0: its discriminant', B + '\u00B2 + 16 \u00D7 ' + v.A, d, nn(B * B) + ' + ' + nn(16 * v.A) + '.'), S('The positive root w', '(\u2212' + B + ' + \u221A' + d + ') \u00F7 8', w, '(' + nn(-B) + ' + ' + nn(Math.sqrt(d)) + ') \u00F7 8.', 3)],
      final: 'The path is ' + nn(w) + ' m wide.', work: W('4w\u00B2 + ' + nn(B) + 'w = ' + nn(v.A) + '.', 'w = <b>' + nn(w) + ' m</b>.'), ans: w }; } });
  tpl({ id: 'uq-fence', tool: 'quad', name: 'Quadratics: the greatest model value for a fenced area',
    re: /^A rectangular enclosure uses (\d+) m of fencing\. A model values its area at \$(\d+) per m\u00B2 and subtracts a fixed fee of \$(\d+)\. Find the greatest model value, in dollars\.$/i,
    get: function (m) { return { P: N(m[1]), r: N(m[2]), f: N(m[3]) }; },
    gen: function () { return { P: 4 * ri(5, 16), r: ri(2, 6), f: ri(5, 20) }; },
    text: function (v) { return 'A rectangular enclosure uses ' + v.P + ' m of fencing. A model values its area at $' + v.r + ' per m\u00B2 and subtracts a fixed fee of $' + v.f + '. Find the greatest model value, in dollars.'; },
    ask: 'Find the greatest value ($).', facts: '<b>For a fixed perimeter the area is greatest for a square.</b> Side = perimeter \u00F7 4. Then value = rate \u00D7 area \u2212 fee.',
    solve: function (v) { var s = v.P / 4, A = s * s, val = v.r * A - v.f; return { given: [v.P + ' m of fencing', '$' + v.r + ' per m\u00B2 minus $' + v.f],
      steps: [S('The side of the best rectangle (a square) (m)', v.P + ' \u00F7 4', s, 'The maximum area of a rectangle with perimeter P is when it is a square.', 3), S('The greatest area (m\u00B2)', s + '\u00B2', A, nn(s) + ' \u00D7 ' + nn(s) + '.', 3), S('The model value ($)', v.r + ' \u00D7 ' + nn(A) + ' \u2212 ' + v.f, val, nn(v.r) + ' \u00D7 ' + nn(A) + ' \u2212 ' + nn(v.f) + '.', 3)],
      final: '$' + nn(val) + '.', work: W('Square of side ' + nn(s) + ': area ' + nn(A) + '.', 'Value = ' + nn(v.r * A) + ' \u2212 ' + nn(v.f) + ' = <b>$' + nn(val) + '</b>.'), ans: val }; } });
  tpl({ id: 'uq-roots13', tool: 'quad', name: 'Quadratics: the minimum from the x-intercepts and y-intercept',
    re: /^A quadratic graph crosses the x-axis at x=(\d+) and x=(\d+) and has y-intercept (-?\d+)\. Find its minimum y-value\.$/i,
    get: function (m) { return N(m[2]) > N(m[1]) && N(m[3]) > 0 ? { p: N(m[1]), q: N(m[2]), c: N(m[3]) } : null; },
    gen: function () { var p = ri(1, 4), q = p + ri(2, 5); return { p: p, q: q, c: p * q * ri(1, 4) }; },
    text: function (v) { return 'A quadratic graph crosses the x-axis at x=' + v.p + ' and x=' + v.q + ' and has y-intercept ' + v.c + '. Find its minimum y-value.'; },
    ask: 'Find the minimum y-value.', facts: '<b>Factor form:</b> y = a(x \u2212 p)(x \u2212 q). The y-intercept (x = 0) gives a. The minimum is halfway between the roots.',
    solve: function (v) { var a = v.c / (v.p * v.q), mid = (v.p + v.q) / 2, y = a * (mid - v.p) * (mid - v.q); return { given: ['crosses the x-axis at ' + v.p + ' and ' + v.q, 'y-intercept ' + v.c],
      steps: [S('At x = 0: a \u00D7 (' + v.p + ')(' + v.q + ') = ' + v.c + '. So a', v.c + ' \u00F7 ' + v.p * v.q, a, 'y = a(0 \u2212 ' + nn(v.p) + ')(0 \u2212 ' + nn(v.q) + ') = ' + nn(v.p * v.q) + 'a.', 3), S('The x-value of the minimum', '(' + v.p + ' + ' + v.q + ') \u00F7 2', mid, 'Halfway between the roots.', 3), S('The minimum y-value', 'a(x \u2212 ' + v.p + ')(x \u2212 ' + v.q + ') at x = ' + nn(mid), y, nn(a) + ' \u00D7 ' + nn(mid - v.p) + ' \u00D7 ' + nn(mid - v.q) + '.', 3)],
      final: nn(y) + '.', work: W('a = ' + nn(a) + ', minimum at x = ' + nn(mid) + '.', 'y = <b>' + nn(y) + '</b>.'), ans: y }; },
    draw: function (svg, G, sa, v) { var a = v.c / (v.p * v.q), mid = (v.p + v.q) / 2, f = function (x) { return a * (x - v.p) * (x - v.q); }; CH.plot(svg, f, v.p - 2, v.q + 2, { vx: [{ x: mid, t: sa ? 'x = ' + nn(mid) : 'x = ?', c: sa ? '#2f9e55' : '#d6336c' }], marks: [{ x: v.p, y: 0, t: nn(v.p), c: '#d6336c' }, { x: v.q, y: 0, t: nn(v.q), c: '#d6336c' }, { x: 0, y: v.c, t: 'y-int ' + v.c, c: '#1c6fb8' }].concat(sa ? [{ x: mid, y: f(mid), t: 'min ' + nn(f(mid)), c: '#2f9e55' }] : []) }); } });
  tpl({ id: 'uq-vertex', tool: 'quad', name: 'Quadratics: the y-intercept from the vertex and a point',
    re: /^A parabola has vertex \((\d+),(\d+)\) and passes through \((\d+),(\d+)\)\. Find its y-intercept\.$/i,
    get: function (m) { return N(m[3]) !== N(m[1]) ? { h: N(m[1]), k: N(m[2]), x: N(m[3]), y: N(m[4]) } : null; },
    gen: function () { var h = ri(1, 5), a = ri(1, 4), k = ri(1, 6), d = ri(1, 4); return { h: h, k: k, x: h + d, y: a * d * d + k }; },
    text: function (v) { return 'A parabola has vertex (' + v.h + ',' + v.k + ') and passes through (' + v.x + ',' + v.y + '). Find its y-intercept.'; },
    ask: 'Find the y-intercept.', facts: '<b>Vertex form:</b> y = a(x \u2212 h)\u00B2 + k. Use the other point to find a, then put x = 0.',
    solve: function (v) { var a = (v.y - v.k) / ((v.x - v.h) * (v.x - v.h)), y0 = a * v.h * v.h + v.k; return { given: ['vertex (' + v.h + ', ' + v.k + ')', 'passes through (' + v.x + ', ' + v.y + ')'],
      steps: [S('(x \u2212 h)\u00B2 at the given point', '(' + v.x + ' \u2212 ' + v.h + ')\u00B2', (v.x - v.h) * (v.x - v.h), nn(v.x - v.h) + '\u00B2.'), S('a', '(' + v.y + ' \u2212 ' + v.k + ') \u00F7 ' + nn((v.x - v.h) * (v.x - v.h)), a, nn(v.y - v.k) + ' \u00F7 ' + nn((v.x - v.h) * (v.x - v.h)) + '.', 3), S('The y-intercept (x = 0)', nn(a) + ' \u00D7 (0 \u2212 ' + v.h + ')\u00B2 + ' + v.k, y0, nn(a) + ' \u00D7 ' + nn(v.h * v.h) + ' + ' + nn(v.k) + '.', 3)],
      final: nn(y0) + '.', work: W('a = ' + nn(a) + '.', 'y(0) = <b>' + nn(y0) + '</b>.'), ans: y0 }; } });

  /* ===== templates: add new ones above this line ===== */
  if (NODE) { module.exports = CH; return; }
  root.CH = CH;

  /* ================= browser only: the plan board and the shared tab ================= */
  var el = function (n, a, t) { return MT.el(n, a, t); };
  function wrap(s, max) { var w = String(s).split(' '), out = [], cur = ''; w.forEach(function (x) { if ((cur + ' ' + x).trim().length > max && cur) { out.push(cur); cur = x; } else cur = (cur + ' ' + x).trim(); }); if (cur) out.push(cur); return out; }
  function tx(svg, x, y, s, o) { o = o || {}; svg.appendChild(el('text', { x: x, y: y, 'text-anchor': o.a || 'middle', 'font-size': o.s || 15, 'font-weight': o.w || 800, fill: o.f || '#302e20' }, s)); }
  CH.tx = tx; CH.wrap = wrap;
  /* the default figure: what is given (left) and the plan, one box per step (right); the values show once the working is shown */
  CH.board = function (svg, G, sa) {
    MT.clear(svg); svg.setAttribute('viewBox', '0 0 900 300');
    var gv = G.given || [], gl = []; gv.forEach(function (g) { wrap(g, 34).forEach(function (l, i) { gl.push((i ? '   ' : '• ') + l); }); });
    var gh = Math.min(260, 44 + gl.length * 22);
    svg.appendChild(el('rect', { x: 20, y: 20, width: 340, height: gh, rx: 14, fill: '#fffdf7', stroke: '#b9bba8', 'stroke-width': 1.5 }));
    tx(svg, 36, 44, 'Given', { a: 'start', s: 14, f: '#52563e' });
    gl.forEach(function (l, i) { tx(svg, 36, 70 + i * 22, l, { a: 'start', s: 14.5, f: '#1c6fb8' }); });
    var st = G.steps, n = st.length, gap = 12, bh = Math.min(54, Math.floor((262 - gap * (n - 1)) / n)), x0 = 400, w = 480;
    st.forEach(function (s, i) {
      var y = 20 + i * (bh + gap), val = s.choice ? s.ans : nn(Math.round(s.ans * Math.pow(10, s.dp || 2)) / Math.pow(10, s.dp || 2)), last = i === n - 1;
      svg.appendChild(el('rect', { x: x0, y: y, width: w, height: bh, rx: 12, fill: last ? '#e6f6e1' : '#eef5ff', stroke: last ? '#2f9e55' : '#9db8d9', 'stroke-width': last ? 2.5 : 1.5 }));
      tx(svg, x0 + 14, y + bh / 2 + 5, (i + 1) + '. ' + String(s.label).replace(/\s*\(.*$/, '').slice(0, 44), { a: 'start', s: 14.5 });
      tx(svg, x0 + w - 14, y + bh / 2 + 6, sa ? val : '?', { a: 'end', s: 17, f: sa ? '#2f9e55' : '#d6336c', w: 900 });
      if (i < n - 1) svg.appendChild(el('path', { d: 'M' + (x0 + w / 2 - 7) + ' ' + (y + bh + 1) + ' l7 ' + (gap - 2) + ' l7 ' + (2 - gap) + ' z', fill: '#9db8d9' }));
    });
  };

  /* a graph of y = f(x) from xa to xb. o: fns [{f,c}] extra curves, marks [{x,y,t,c}] points with labels, vx [{x,t,c}] dashed vertical lines, hy [{y,t,c}] dashed horizontal lines, ymin */
  CH.plot = function (svg, f, xa, xb, o) {
    o = o || {}; MT.clear(svg); svg.setAttribute('viewBox', '0 0 900 300');
    var fns = [{ f: f, c: '#1c6fb8', w: 3.5 }].concat(o.fns || []), n = 140, i, ymin = 0, ymax = 1;
    var samples = fns.map(function (g) { var a = []; for (i = 0; i <= n; i++) { var x = xa + (xb - xa) * i / n; a.push([x, g.f(x)]); } return a; });
    samples.forEach(function (a) { a.forEach(function (p) { ymin = Math.min(ymin, p[1]); ymax = Math.max(ymax, p[1]); }); });
    (o.marks || []).forEach(function (p) { ymin = Math.min(ymin, p.y); ymax = Math.max(ymax, p.y); });
    (o.hy || []).forEach(function (p) { ymin = Math.min(ymin, p.y); ymax = Math.max(ymax, p.y); });
    if (o.ymin != null) ymin = Math.min(ymin, o.ymin);
    var pad = (ymax - ymin) * 0.08; ymax += pad; if (ymin < 0) ymin -= pad;
    var X0 = 80, X1 = 860, Y0 = 262, Y1 = 28;
    function X(x) { return X0 + (x - xa) / (xb - xa) * (X1 - X0); } function Y(y) { return Y0 - (y - ymin) / (ymax - ymin) * (Y0 - Y1); }
    var ay = Math.min(Math.max(Y(0), Y1), Y0), ax = Math.min(Math.max(X(0), X0), X1);
    function stepFor(r) { var s = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000], k = 0; while (k < s.length - 1 && r / s[k] > 8) k++; return s[k]; }
    var sx = stepFor(xb - xa), sy = stepFor(ymax - ymin), t;
    for (t = Math.ceil(ymin / sy) * sy; t <= ymax; t += sy) { svg.appendChild(el('line', { x1: X0, y1: Y(t), x2: X1, y2: Y(t), stroke: '#eef0e4', 'stroke-width': 1 })); tx(svg, ax - 7, Y(t) + 5, nn(t), { a: 'end', s: 12, f: '#52563e' }); }
    for (t = Math.ceil(xa / sx) * sx; t <= xb; t += sx) { svg.appendChild(el('line', { x1: X(t), y1: Y1, x2: X(t), y2: Y0, stroke: '#eef0e4', 'stroke-width': 1 })); tx(svg, X(t), ay + 17, nn(t), { s: 12, f: '#52563e' }); }
    svg.appendChild(el('line', { x1: X0, y1: ay, x2: X1, y2: ay, stroke: '#302e20', 'stroke-width': 2 })); svg.appendChild(el('line', { x1: ax, y1: Y1, x2: ax, y2: Y0, stroke: '#302e20', 'stroke-width': 2 }));
    (o.vx || []).forEach(function (p) { svg.appendChild(el('line', { x1: X(p.x), y1: Y1, x2: X(p.x), y2: Y0, stroke: p.c || '#868e96', 'stroke-width': 2, 'stroke-dasharray': '7 5' })); tx(svg, X(p.x) + 6, Y1 + 12, p.t || '', { a: 'start', s: 13, f: p.c || '#868e96' }); });
    (o.hy || []).forEach(function (p) { svg.appendChild(el('line', { x1: X0, y1: Y(p.y), x2: X1, y2: Y(p.y), stroke: p.c || '#868e96', 'stroke-width': 2, 'stroke-dasharray': '7 5' })); if (p.t) tx(svg, X1, Y(p.y) - 6, p.t, { a: 'end', s: 13, f: p.c || '#868e96' }); });
    fns.forEach(function (g, k) { svg.appendChild(el('path', { d: samples[k].map(function (p, j) { return (j ? 'L' : 'M') + X(p[0]) + ' ' + Y(p[1]); }).join(' '), fill: 'none', stroke: g.c, 'stroke-width': g.w || 3, 'stroke-linejoin': 'round' })); });
    (o.marks || []).forEach(function (p) { svg.appendChild(el('circle', { cx: X(p.x), cy: Y(p.y), r: 6, fill: p.c || '#d6336c', stroke: '#fff', 'stroke-width': 2 })); tx(svg, X(p.x), Y(p.y) - 12 - (p.y < 0 ? -26 : 0), p.t || '', { s: 14, f: p.c || '#d6336c', w: 900 }); });
  };

  /* integers a..b on a number line. inSet(i): the integers that qualify (shown once the working is shown). o: lo, hi (the range, loOpen / hiOpen = the end is excluded), loLabel, hiLabel,
     always (show the range from the start), cross(i): integers shown crossed out (rejected by a second rule) */
  CH.nline = function (svg, a, b, inSet, sa, o) {
    o = o || {}; MT.clear(svg); svg.setAttribute('viewBox', '0 0 900 300');
    var n = b - a, x0 = 60, x1 = 840, cy = 160, show = sa || o.always;
    function X(i) { return x0 + (i - a) / n * (x1 - x0); }
    svg.appendChild(el('line', { x1: x0 - 24, y1: cy, x2: x1 + 24, y2: cy, stroke: '#302e20', 'stroke-width': 2.5 }));
    if (show && (o.lo != null || o.hi != null)) {
      var xa = o.lo != null ? X(o.lo) : x0 - 24, xb = o.hi != null ? X(o.hi) : x1 + 24;
      svg.appendChild(el('rect', { x: xa, y: cy - 22, width: Math.max(2, xb - xa), height: 22, fill: '#c8f0d4', 'fill-opacity': 0.8 }));
      if (o.lo != null) { svg.appendChild(el('circle', { cx: xa, cy: cy - 11, r: 7, fill: o.loOpen ? '#fff' : '#2f9e55', stroke: '#2f9e55', 'stroke-width': 3 })); tx(svg, xa, cy - 34, o.loLabel || (o.loOpen ? '> ' : '≥ ') + nn(Math.round(o.lo * 100) / 100), { s: 15, f: '#2f9e55' }); }
      if (o.hi != null) { svg.appendChild(el('circle', { cx: xb, cy: cy - 11, r: 7, fill: o.hiOpen ? '#fff' : '#2f9e55', stroke: '#2f9e55', 'stroke-width': 3 })); tx(svg, xb, cy - 34, o.hiLabel || (o.hiOpen ? '< ' : '≤ ') + nn(Math.round(o.hi * 100) / 100), { s: 15, f: '#2f9e55' }); }
    } else if (!show) { if (o.loLabel) tx(svg, x0, 60, o.loLabel, { a: 'start', s: 16, f: '#d6336c' }); if (o.hiLabel) tx(svg, x1, 60, o.hiLabel, { a: 'end', s: 16, f: '#d6336c' }); }
    for (var i = a; i <= b; i++) {
      var inn = sa && inSet(i), cr = sa && o.cross && o.cross(i);
      svg.appendChild(el('line', { x1: X(i), y1: cy, x2: X(i), y2: cy + 8, stroke: '#302e20', 'stroke-width': 2 }));
      svg.appendChild(el('circle', { cx: X(i), cy: cy + 36, r: 12, fill: inn ? '#2f9e55' : '#fff', stroke: inn ? '#2f9e55' : '#adb5bd', 'stroke-width': 2 }));
      tx(svg, X(i), cy + 41, nn(i), { s: 13, f: inn ? '#fff' : cr ? '#c92a2a' : '#52563e' });
      if (cr) svg.appendChild(el('path', { d: 'M' + (X(i) - 9) + ' ' + (cy + 27) + ' L' + (X(i) + 9) + ' ' + (cy + 45) + ' M' + (X(i) + 9) + ' ' + (cy + 27) + ' L' + (X(i) - 9) + ' ' + (cy + 45), stroke: '#c92a2a', 'stroke-width': 3 }));
    }
    tx(svg, 450, 270, sa ? 'the shaded numbers qualify' : 'which whole numbers qualify?', { s: 14, f: sa ? '#2f9e55' : '#868e96' });
  };

  /* builds the tab inside <section data-panel="ch"> and returns {open(q), onQ}; pre is the id prefix (default "ch") */
  CH.mount = function (sec, tool, pre) {
    pre = pre || 'ch';
    var list = CH.list(tool), $ = MT.$, cur = null, svgId = pre + 'Svg';
    sec.innerHTML = '<div class="card"><div class="row"><span class="lbl">Problem</span><select id="' + pre + 'T" aria-label="Challenge problem"><option value="mix">Mixed</option>' +
      list.map(function (t) { return '<option value="' + t.id + '">' + t.name + '</option>'; }).join('') + '</select><button class="btn pri" id="' + pre + 'New">New problem</button></div>' +
      '<div class="mt-qtext mt-hide" id="' + pre + 'Q"></div><svg class="fig" id="' + svgId + '" viewBox="0 0 900 300" role="img" aria-label="The given facts and the plan"></svg>' +
      '<div class="msg hint mt-facts" id="' + pre + 'Msg"></div></div>' +
      '<div class="card mt-hide"><div class="sech"><b>Your working</b></div><div class="msg hint mt-coach" id="' + pre + 'Coach"></div><div class="mt-steps" id="' + pre + 'Steps"></div>' +
      '<div class="row" style="margin-top:10px"><button class="btn pri" id="' + pre + 'Chk">Check</button><button class="btn" id="' + pre + 'Hint">Hint</button><button class="btn" id="' + pre + 'Show">Show the working</button></div>' +
      '<p class="msg" id="' + pre + 'Res"></p><div class="mt-wk" id="' + pre + 'Work" hidden></div></div>';
    function build() { CH._svg = $(svgId); var G = CH.make(cur.id, cur.v); $(pre + 'Q').textContent = G.text; return G; }
    var ST = MT.Stepper(pre, build);
    function fresh() { var sel = $(pre + 'T').value, id = sel === 'mix' ? pick(list).id : sel; cur = CH.gen(id); ST.go(false); }
    $(pre + 'New').onclick = fresh; $(pre + 'T').onchange = fresh;
    cur = CH.gen(list[0].id); ST.go(false);
    return {
      stepper: ST,
      open: function (q) { var r0 = $(pre + 'T').closest('.row'); if (r0) r0.style.display = 'none'; cur = q; ST.go(false); },
      fresh: fresh
    };
  };
  /* chain the tool's MT.onQ so ?qp={tab:"ch",q:{id,v}} opens the question */
  CH.hook = function (m) { var old = MT.onQ; MT.onQ = function (q) { if (q && q.tab === 'ch') { m.open(q.q); return; } if (old) old(q); }; };
})(typeof window !== 'undefined' ? window : this);
