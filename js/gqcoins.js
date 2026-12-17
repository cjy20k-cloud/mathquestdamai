/* Coins earned in Gym Quest. The rules live in coin-core.js (identical to the main app's copy).
   Each gym quiz is one "part": all 10 right the first time pays 10 coins once, a perfect replay pays 2 (once a day),
   a better score than your best pays 4. The running total of coins earned here is what the student carries to the main
   Math Reinforcement app, where the coins are spent on chickens: GQCoins.code() makes a short code (and a link) for it.
   Saved on this device in localStorage 'gq.coins.v1' (+ 'gq.coinid.v1', a random id for this profile).
   Wallet ('gq.wallet.v1' = {spent, sent}): coins can be spent on the home island in the 3D World (spent) or sent to the
   main app (sent). A coin code sends everything not yet spent, so the same coin is never used twice:
   to spend = earned - spent - sent. The code carries the total sent so far, which only goes up. */
(function () {
  'use strict';
  var C = window.MRCoinCore, KEY = 'gq.coins.v1', IDKEY = 'gq.coinid.v1';
  if (!C) return;
  var led = load(), WKEY = 'gq.wallet.v1';
  function wallet() { var w = null; try { w = JSON.parse(localStorage.getItem(WKEY)); } catch (e) {} w = w && typeof w === 'object' ? w : {}; return {spent: Math.max(0, Math.round(+w.spent) || 0), sent: Math.max(0, Math.round(+w.sent) || 0)}; }
  function saveWallet(w) { try { localStorage.setItem(WKEY, JSON.stringify(w)); } catch (e) {} try { window.dispatchEvent(new Event('gq-coins-changed')); } catch (e) {} }

  function load() { var raw = null; try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} return C.clean(raw); }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(led)); } catch (e) {} }
  function pid() {
    var id = null; try { id = localStorage.getItem(IDKEY); } catch (e) {}
    if (!id) { id = Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4); try { localStorage.setItem(IDKEY, id); } catch (e) {} }
    return id;
  }
  function change(fn) { led = load(); var out = fn(led); store(); try { window.dispatchEvent(new Event('gq-coins-changed')); } catch (e) {} return out; }

  window.GQCoins = {
    rules: C.RULES,
    /* coins earned in Gym Quest so far (a running total: it never goes down) */
    earned: function () { led = load(); return led.earned; },
    /* a finished gym quiz: score out of n. Returns {coins, kind, score, max, perfect, best} (see coin-core.js) */
    quiz: function (gymId, score, n) { return change(function (l) { return C.award(l, 'Q:' + gymId, score, n, Date.now()); }); },
    /* a finished duel against another player. A win pays DUEL.win coins and a draw DUEL.draw, but only when you got at
       least half the questions right, and only for the first DUEL.perDay paid duels each day (so duels can't be farmed).
       Kept in the ledger as part 'D:<day>' (n = paid duels that day, c = coins). Returns {coins, left} (left = paid duels left today). */
    duel: function (result, score, n, oppName) {
      var D = window.GQCoins.DUEL, now = Date.now(), key = 'D:' + C.day(now);
      return change(function (l) {
        var p = l.parts[key] || {b: -1, m: 1, p: 0, i: 0, d: C.day(now), n: 0, c: 0, t: now};
        var pay = result === 'win' ? D.win : result === 'draw' ? D.draw : 0;
        if (!pay || score * 2 < n || p.n >= D.perDay) return {coins: 0, left: Math.max(0, D.perDay - p.n), why: !pay ? '' : score * 2 < n ? 'half' : 'limit'};
        p.n++; p.c += pay; p.t = now; l.parts[key] = p; l.earned += pay;
        l.log.push({t: now, k: 'duel', p: (result === 'win' ? 'Duel won' : 'Duel drawn') + (oppName ? ' vs ' + String(oppName).slice(0, 20) : ''), c: pay});
        return {coins: pay, left: D.perDay - p.n};
      });
    },
    DUEL: {win: 5, draw: 2, perDay: 5},
    /* has this gym already paid its first-perfect coins? */
    paid: function (gymId) { led = load(); var p = led.parts['Q:' + gymId]; return !!(p && p.p); },
    /* Badges and scores from before coins existed: a badge is a perfect quiz, so each held badge pays its first-perfect 10 coins
       once; partly done gyms keep their best score as the stored best. Runs once per device. */
    migrate: function (prog) {
      led = load(); if (led.migrated) return 0;
      var added = 0;
      change(function (l) {
        var ids = {}; Object.keys(prog.badges || {}).forEach(function (id) { ids[id] = 1; }); Object.keys(prog.best || {}).forEach(function (id) { ids[id] = 1; });
        Object.keys(ids).forEach(function (id) {
          var badge = !!(prog.badges && prog.badges[id]), best = Math.max(prog.best && prog.best[id] || 0, badge ? 10 : 0), tries = Math.max(1, (prog.attempts && prog.attempts[id]) || 0);
          if (!best && !badge) return;
          l.parts['Q:' + id] = {b: Math.min(1, best / 10), m: 10, p: badge ? 1 : 0, i: 0, d: '', n: tries, c: badge ? C.RULES.first : 0, t: Date.now()};
          if (badge) { l.earned += C.RULES.first; added += C.RULES.first; }
        });
        if (added) l.log.push({t: Date.now(), k: 'first', p: 'earlier badges', c: added});
        l.migrated = 1;
      });
      return added;
    },
    /* coins left to spend (on the island, or to send to the main app) */
    balance: function () { led = load(); var w = wallet(); return Math.max(0, led.earned - w.spent - w.sent); },
    /* spend on the home island: true if there were enough coins */
    spend: function (n) { n = Math.max(0, Math.round(n)); if (window.GQCoins.balance() < n) return false; var w = wallet(); w.spent += n; saveWallet(w); return true; },
    /* give back coins for something taken off the island */
    refund: function (n) { var w = wallet(); w.spent = Math.max(0, w.spent - Math.max(0, Math.round(n))); saveWallet(w); },
    sent: function () { return wallet().sent; },
    /* the code the student pastes into the main app (and the link that does it for them). Making it sends every coin
       not yet spent: the code holds the running total sent, so an old code never adds coins twice. */
    code: function (name) { led = load(); var w = wallet(); w.sent = Math.max(w.sent, led.earned - w.spent); saveWallet(w); return C.makeCode({id: pid(), c: w.sent, n: name}); },
    link: function (name) { var u = (window.GQ_CONFIG || {}).MAIN_APP_URL; return u ? u + (u.indexOf('?') < 0 ? '?' : '&') + 'gqcoins=' + encodeURIComponent(window.GQCoins.code(name)) + (window.ProfilePhoto ? window.ProfilePhoto.hashFor() : '') : ''; },
    recent: function () { led = load(); return led.log.slice(-6).reverse(); }
  };
})();
