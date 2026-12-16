/* Gym Quest 3D: the question panel, used for gym challenges and for duels between players.
   Question format is the same as js/banks.js: {t:'mcq'|'blank', q, opts?, a, w?, word?, id}. Maths is "$...$" (KaTeX). */

export function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function kx(l) { l = l.replace(/[   ]/g, '\\,'); try { return window.katex ? katex.renderToString(l, {throwOnError: false}) : '<code>' + esc(l) + '</code>'; } catch (e) { return '<code>' + esc(l) + '</code>'; } }
export function rich(raw) {   // "$...$" is maths, "\$" is a literal dollar sign
  raw = String(raw); let out = '', buf = '', math = false;
  const flush = () => { if (buf) { out += math ? kx(buf) : esc(buf); buf = ''; } };
  for (let i = 0; i < raw.length; i++) {
    const ch = raw.charAt(i);
    if (ch === '\\' && raw.charAt(i + 1) === '$') { buf += math ? '\\$' : '$'; i++; continue; }
    if (ch === '$') { flush(); math = !math; continue; }
    buf += ch;
  }
  flush(); return out;
}
export function isRight(q, v) {
  if (q.t === 'mcq') return v === q.a;
  const n = window.MRAnswerNumber ? window.MRAnswerNumber(v) : Number(v);
  return isFinite(n) && Math.abs(n - q.a) <= 1e-6 * Math.max(1, Math.abs(q.a));
}
export function fmtAns(q) { return q.t === 'mcq' ? rich(q.opts[q.a]) : rich('$' + String(+q.a) + '$'); }
export function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* opts: {root, title, coach:{name, line(kind)}, items, duel:{opp}, onAnswer(i, ok, shown), onDone(results, ms), onQuit} */
export function runQuiz(opts) {
  const {root, items} = opts, t0 = performance.now();
  const S = {i: 0, results: [], checked: false, sel: null, entry: '', opp: [], oppDone: false};
  root.hidden = false; root.className = 'panel quiz' + (opts.duel ? ' duel' : '');
  function oppBar() {
    if (!opts.duel) return '';
    const n = items.length, me = S.results.filter(Boolean), op = S.opp;
    const row = (name, arr, cls) => '<div class="race ' + cls + '"><b>' + esc(name) + '</b><span>' + items.map((_, i) => '<i class="' + (arr[i] ? (arr[i].ok ? 'ok' : 'no') : '') + '"></i>').join('') + '</span><em>' + arr.filter(r => r && r.ok).length + '/' + n + '</em></div>';
    return '<div class="races">' + row('You', S.results, 'me') + row(opts.duel.opp, op, 'them') + '</div>';
  }
  function draw() {
    const q = items[S.i], n = items.length, ck = S.checked, last = S.results[S.i];
    let body = '';
    if (q.t === 'mcq') {
      body = '<div class="choices">' + q.opts.map((o, i) => {
        const cls = ck ? (i === q.a ? ' right' : (i === last.given ? ' wrong' : '')) : (S.sel === i ? ' sel' : '');
        return '<button class="choice' + cls + '" data-i="' + i + '"' + (ck ? ' disabled' : '') + '><span class="ltr">' + 'ABCD'[i] + '</span><span>' + rich(o) + '</span></button>';
      }).join('') + '</div>';
    } else if (!ck) {
      body = '<div class="entry' + (S.entry ? '' : ' empty') + '" id="qEntry">' + (S.entry ? esc(S.entry) : 'Type your answer…') + '</div><div class="pad">' +
        ['7', '8', '9', '⌫', '4', '5', '6', '−', '1', '2', '3', '/', '0', '.', 'C'].map(k => '<button data-k="' + k + '"' + (k === '0' ? ' class="z"' : '') + '>' + k + '</button>').join('') + '</div>';
    } else body = '<div class="entry ' + (last.ok ? 'good' : 'bad') + '">' + esc(last.shown) + '</div>';
    let fb;
    if (ck) {
      fb = '<div class="fb ' + (last.ok ? 'good' : 'bad') + '"><b>' + (last.ok ? '✅ Correct!' : '❌ Not quite') + '</b>' + (last.ok ? '' : '<div>Correct answer: ' + fmtAns(q) + '</div>') +
        (q.w && (!opts.duel || !last.ok) ? '<div class="work">' + rich(q.w) + '</div>' : '') + '</div><button class="btn primary wide" id="qNext">' + (S.i + 1 < n ? 'Next question ▸' : 'Finish') + '</button>';
    } else fb = '<button class="btn primary wide" id="qCheck"' + (q.t === 'mcq' && S.sel === null ? ' disabled' : '') + '>Check answer</button>';
    const kind = ck ? (last.ok ? 'right' : 'wrong') : (S.i === 0 ? 'start' : 'think');
    const coach = opts.coach ? '<div class="coach"><div class="cav">' + (opts.coach.svg || '') + '</div><div class="say"><small>' + esc(opts.coach.name) + '</small>' + esc(opts.coach.line(kind, S.i)) + '</div></div>' : '';
    root.innerHTML = '<div class="phead"><h2>' + esc(opts.title) + '</h2><button class="x" id="qQuit" aria-label="Leave">✕</button></div>' + oppBar() + coach +
      '<div class="qmeta"><span>Question ' + (S.i + 1) + ' of ' + n + '</span><span class="tag' + (q.word ? ' word' : '') + '">' + (q.word ? 'Word problem' : q.t === 'mcq' ? 'Multiple choice' : 'Answer blank') + '</span></div>' +
      '<div class="qtext">' + rich(q.q) + '</div>' + body + fb;
    root.querySelectorAll('.choice').forEach(b => b.onclick = () => { if (!S.checked) { S.sel = +b.dataset.i; draw(); } });
    root.querySelectorAll('.pad button').forEach(b => b.onclick = () => type(b.dataset.k));
    root.querySelector('#qCheck')?.addEventListener('click', check);
    root.querySelector('#qNext')?.addEventListener('click', next);
    root.querySelector('#qQuit').onclick = () => { if (confirm(opts.duel ? 'Leave the duel? It counts as a loss.' : 'Leave the challenge? You will lose this attempt.')) { close(); opts.onQuit && opts.onQuit(); } };
  }
  function type(k) {
    if (S.checked) return;
    if (k === '⌫') S.entry = S.entry.slice(0, -1); else if (k === 'C') S.entry = ''; else if (S.entry.length < 14) S.entry += k;
    const el = root.querySelector('#qEntry'); if (!el) return;
    el.className = 'entry' + (S.entry ? '' : ' empty'); el.textContent = S.entry || 'Type your answer…';
  }
  function check() {
    const q = items[S.i]; if (S.checked) return;
    let given, shown;
    if (q.t === 'mcq') { if (S.sel === null) return; given = S.sel; shown = q.opts[given]; }
    else { if (!S.entry) { const el = root.querySelector('#qEntry'); el?.classList.add('shake'); setTimeout(() => el?.classList.remove('shake'), 400); return; } given = S.entry; shown = S.entry; }
    const ok = isRight(q, given);
    S.results[S.i] = {id: q.id, ok, given, shown}; S.checked = true;
    opts.onAnswer && opts.onAnswer(S.i, ok, shown);
    draw();
  }
  function next() {
    if (S.i + 1 < items.length) { S.i++; S.checked = false; S.sel = null; S.entry = ''; draw(); }
    else { const ms = performance.now() - t0; close(); opts.onDone(S.results, ms); }
  }
  function key(e) {
    const q = items[S.i], k = e.key;
    if (e.target && /input|textarea/i.test(e.target.tagName)) return;
    if (S.checked) { if (k === 'Enter') { e.preventDefault(); next(); } return; }
    if (q.t === 'mcq') {
      let ix = '1234'.indexOf(k); if (ix < 0 && k.length === 1) ix = 'abcd'.indexOf(k.toLowerCase());
      if (ix >= 0 && ix < q.opts.length && k.length === 1) { S.sel = ix; draw(); } else if (k === 'Enter') { e.preventDefault(); check(); }
      return;
    }
    if (/^[0-9.]$/.test(k)) type(k); else if (k === '-') type('−'); else if (k === '/') type('/'); else if (k === 'Backspace') type('⌫'); else if (k === 'Enter') check(); else return;
    e.preventDefault();
  }
  let open = true;
  function close() { if (!open) return; open = false; document.removeEventListener('keydown', key, true); root.hidden = true; root.innerHTML = ''; }
  document.addEventListener('keydown', key, true);
  draw();
  return {
    setOpp(arr) { S.opp = arr; if (open) { const r = root.querySelector('.races'); if (r) r.outerHTML = oppBar(); } },
    close, get open() { return open; }
  };
}
