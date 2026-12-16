/* Coin rules, shared by the Math Reinforcement app and Gym Quest.
   A pure module: no DOM, no storage. The two apps keep a byte-identical copy of this file
   (root coin-core.js and gym-quest/js/coin-core.js); tools/check-coins.cjs fails if they differ.

   WHAT EARNS COINS
   A "part" is one thing a student can do perfectly: all the You-do questions of one lesson app, the Mixed practice
   of one lesson app, or one Gym Quest gym quiz. Each finished attempt at a part has a score out of a maximum.

   * First perfect completion of a part          -> FIRST coins (10), once per part, ever.
   * A later perfect completion (a redo)         -> REDO coins (2), at most once per part per calendar day.
   * A better score than the stored best         -> IMPROVE coins (4), at most IMPROVE_MAX times per part.
   * Anything else                               -> 0.
   A chicken costs COST coins (30). Ten each from three parts is therefore exactly one chicken.

   LEDGER (what the apps save)
   { v:1, start, parts:{key:{b,m,p,i,d,n,c,t}}, earned, spent, owned:[chicken index], legacy:[chicken index],
     gq:{profileId: coins earned in Gym Quest (running total)}, runs:{key:{cells:{id:0|1}}}, log:[...], migrated }
   parts[key].b = best score as a fraction 0..1, m = max last seen, p = 1 once the first-perfect coins were paid,
   i = improvement payouts made, d = day of the last redo payout, n = attempts, c = coins earned from this part.
   balance = earned + sum(gq) - spent. Coins are only added through award(), so a part cannot pay twice. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MRCoinCore = factory();
})(typeof window === 'object' ? window : globalThis, function () {
  'use strict';

  var RULES = {cost: 30, first: 10, redo: 2, improve: 4, improveMax: 3, redoPerDay: 1};
  var LOG_MAX = 40, EPS = 1e-9;

  function num(v, d) { v = Number(v); return isFinite(v) ? v : (d || 0); }
  function day(t) { var d = new Date(t), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }

  function blank(now) { return {v: 1, start: now || Date.now(), parts: {}, earned: 0, spent: 0, owned: [], legacy: [], gq: {}, runs: {}, log: [], migrated: 0}; }

  /* accept whatever was saved (or nothing / junk) and return a well-formed ledger */
  function clean(raw, now) {
    var l = blank(now);
    if (!raw || typeof raw !== 'object') return l;
    l.start = num(raw.start, l.start); l.migrated = raw.migrated ? 1 : 0;
    l.earned = Math.max(0, Math.round(num(raw.earned))); l.spent = Math.max(0, Math.round(num(raw.spent)));
    ['owned', 'legacy'].forEach(function (k) {
      var seen = {}; (Array.isArray(raw[k]) ? raw[k] : []).forEach(function (x) { x = Math.round(num(x, -1)); if (x >= 0 && x < 500 && !seen[x]) { seen[x] = 1; l[k].push(x); } });
    });
    if (raw.gq && typeof raw.gq === 'object') Object.keys(raw.gq).slice(0, 20).forEach(function (id) { var c = Math.round(num(raw.gq[id])); if (c > 0) l.gq[String(id).slice(0, 24)] = c; });
    if (raw.parts && typeof raw.parts === 'object') Object.keys(raw.parts).forEach(function (k) {
      var p = raw.parts[k]; if (!p || typeof p !== 'object') return;
      l.parts[k] = {b: Math.max(-1, Math.min(1, num(p.b, -1))), m: Math.max(1, Math.round(num(p.m, 1))), p: p.p ? 1 : 0, i: Math.max(0, Math.round(num(p.i))), d: String(p.d || '').slice(0, 10), n: Math.max(0, Math.round(num(p.n))), c: Math.max(0, Math.round(num(p.c))), t: num(p.t)};
    });
    if (raw.runs && typeof raw.runs === 'object') Object.keys(raw.runs).forEach(function (k) {
      var r = raw.runs[k]; if (!r || typeof r.cells !== 'object' || !r.cells) return;
      var cells = {}; Object.keys(r.cells).slice(0, 400).forEach(function (id) { cells[id] = r.cells[id] ? 1 : 0; });
      l.runs[k] = {cells: cells, t: num(r.t)};
    });
    if (Array.isArray(raw.log)) l.log = raw.log.slice(-LOG_MAX).filter(function (e) { return e && typeof e === 'object'; });
    return l;
  }

  function gqTotal(l) { return Object.keys(l.gq).reduce(function (n, k) { return n + l.gq[k]; }, 0); }
  function balance(l) { return Math.max(0, l.earned + gqTotal(l) - l.spent); }
  function ownedSet(l) { var s = {}; l.legacy.concat(l.owned).forEach(function (i) { s[i] = 1; }); return s; }
  function isOwned(l, i) { return !!ownedSet(l)[i]; }
  function ownedCount(l) { return Object.keys(ownedSet(l)).length; }

  function pushLog(l, e) { l.log.push(e); if (l.log.length > LOG_MAX) l.log = l.log.slice(-LOG_MAX); }

  /* One finished attempt at a part. Mutates the ledger and says what was paid.
     key: part id, score/max: whole numbers (max >= 1). Returns {coins, kind, score, max, perfect, best, part}
     kind: 'first' | 'improve' | 'redo' | 'limit' (would have paid, but the daily/improvement limit was used) | 'none' */
  function award(l, key, score, max, now, rules) {
    var R = rules || RULES; now = now || Date.now();
    max = Math.max(1, Math.round(num(max, 1))); score = Math.max(0, Math.min(max, Math.round(num(score))));
    var p = l.parts[key] || (l.parts[key] = {b: -1, m: max, p: 0, i: 0, d: '', n: 0, c: 0, t: 0});
    var f = score / max, perfect = score >= max, today = day(now), had = p.n > 0, before = p.b, coins = 0, kind = 'none';
    if (perfect && !p.p) { coins = R.first; kind = 'first'; p.p = 1; }
    else if (had && f > p.b + EPS) {
      if (p.i < R.improveMax) { coins = R.improve; kind = 'improve'; p.i++; } else kind = 'limit';
    } else if (perfect && p.p) {
      if (p.d !== today) { coins = R.redo; kind = 'redo'; p.d = today; } else kind = 'limit';
    }
    p.b = Math.max(p.b, f); p.m = max; p.n++; p.c += coins; p.t = now;
    if (coins) { l.earned += coins; pushLog(l, {t: now, k: kind, p: key, c: coins}); }
    return {coins: coins, kind: kind, score: score, max: max, perfect: perfect, best: before, part: key};
  }

  /* One answered question of a part that is made of several (every You-do question of a lesson, every Mixed practice
     question). The attempt finishes when every required question has an answer in the current run; then it is scored
     (number of green questions out of the required ones) and the run starts again from nothing. */
  function cell(l, key, id, green, required, now, rules) {
    var run = l.runs[key] || (l.runs[key] = {cells: {}, t: now || Date.now()});
    run.cells[id] = green ? 1 : 0;
    if (!required.length) return null;
    for (var i = 0; i < required.length; i++) if (run.cells[required[i]] === undefined) return null;
    var s = 0; required.forEach(function (r) { if (run.cells[r] === 1) s++; });
    delete l.runs[key];
    return award(l, key, s, required.length, now, rules);
  }
  /* how far the run in progress has got: {done, green, total} */
  function progress(l, key, required) {
    var run = l.runs[key], done = 0, green = 0;
    if (run) required.forEach(function (r) { if (run.cells[r] !== undefined) { done++; if (run.cells[r] === 1) green++; } });
    return {done: done, green: green, total: required.length};
  }

  /* Spend coins on chicken number `index` (0-based, out of `total`). */
  function buy(l, index, total, now, rules) {
    var R = rules || RULES; index = Math.round(num(index, -1));
    if (index < 0 || index >= total) return {ok: false, reason: 'bad'};
    if (isOwned(l, index)) return {ok: false, reason: 'owned'};
    if (balance(l) < R.cost) return {ok: false, reason: 'short', need: R.cost - balance(l)};
    l.spent += R.cost; l.owned.push(index); pushLog(l, {t: now || Date.now(), k: 'buy', p: 'chick' + index, c: -R.cost});
    return {ok: true, balance: balance(l)};
  }

  /* chickens unlocked under the old rule (finish a topic's lesson) stay unlocked: `indexes` = the ones that were */
  function migrate(l, indexes) {
    if (l.migrated) return false;
    var seen = ownedSet(l); (indexes || []).forEach(function (i) { i = Math.round(num(i, -1)); if (i >= 0 && !seen[i]) { seen[i] = 1; l.legacy.push(i); } });
    l.migrated = 1; return true;
  }

  /* ----- a short code that carries a running total from Gym Quest to the main app ----- */
  function hash(s) { var h = 2166136261; s = 'mr-coin-v1|' + s; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ('00000000' + (h >>> 0).toString(16)).slice(-8); }
  function b64e(s) { var b = typeof Buffer !== 'undefined' ? Buffer.from(s, 'utf8').toString('base64') : btoa(unescape(encodeURIComponent(s))); return b.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function b64d(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return typeof Buffer !== 'undefined' ? Buffer.from(s, 'base64').toString('utf8') : decodeURIComponent(escape(atob(s))); }
  /* info = {id: profile id, c: coins earned so far, n: student name} */
  function makeCode(info) {
    var body = b64e(JSON.stringify({i: String(info.id).slice(0, 24), c: Math.max(0, Math.round(num(info.c))), n: String(info.n || '').slice(0, 40), t: Date.now()}));
    return 'GQC1.' + body + '.' + hash(body);
  }
  function readCode(code) {
    var m = /^GQC1\.([A-Za-z0-9_-]+)\.([0-9a-f]{8})$/.exec(String(code || '').replace(/\s+/g, ''));
    if (!m || hash(m[1]) !== m[2]) return null;
    try { var o = JSON.parse(b64d(m[1])); if (!o || !o.i || !(num(o.c) >= 0)) return null; return {id: String(o.i).slice(0, 24), c: Math.round(num(o.c)), n: String(o.n || ''), t: num(o.t)}; } catch (e) { return null; }
  }
  /* the total only ever goes up, so the same code (or an older one) can never add coins twice */
  function importCode(l, code, now) {
    var info = readCode(code); if (!info) return {ok: false, reason: 'bad'};
    var old = l.gq[info.id] || 0;
    if (!l.gq[info.id] && Object.keys(l.gq).length >= 20) return {ok: false, reason: 'bad'};
    if (info.c <= old) return {ok: true, added: 0, name: info.n};
    l.gq[info.id] = info.c; pushLog(l, {t: now || Date.now(), k: 'import', p: 'gym-quest', c: info.c - old});
    return {ok: true, added: info.c - old, name: info.n};
  }

  return {RULES: RULES, blank: blank, clean: clean, balance: balance, gqTotal: gqTotal, isOwned: isOwned, ownedCount: ownedCount, ownedSet: ownedSet, award: award, cell: cell, progress: progress, buy: buy, migrate: migrate, makeCode: makeCode, readCode: readCode, importCode: importCode, day: day};
});
