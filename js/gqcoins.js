/* Coins earned in Gym Quest. The rules live in coin-core.js (identical to the main app's copy).
   Each gym quiz is one "part": all 10 right the first time pays 10 coins once, a perfect replay pays 2 (once a day),
   a better score than your best pays 4. The running total of coins earned here is what the student carries to the main
   Math Reinforcement app, where the coins are spent on chickens: GQCoins.code() makes a short code (and a link) for it.
   Saved on this device in localStorage 'gq.coins.v1' (+ 'gq.coinid.v1', a random id for this profile). */
(function () {
  'use strict';
  var C = window.MRCoinCore, KEY = 'gq.coins.v1', IDKEY = 'gq.coinid.v1';
  if (!C) return;
  var led = load();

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
    /* the code the student pastes into the main app (and the link that does it for them) */
    code: function (name) { led = load(); return C.makeCode({id: pid(), c: led.earned, n: name}); },
    link: function (name) { var u = (window.GQ_CONFIG || {}).MAIN_APP_URL; return u ? u + (u.indexOf('?') < 0 ? '?' : '&') + 'gqcoins=' + encodeURIComponent(window.GQCoins.code(name)) + (window.ProfilePhoto ? window.ProfilePhoto.hashFor() : '') : ''; },
    recent: function () { led = load(); return led.log.slice(-6).reverse(); }
  };
})();
