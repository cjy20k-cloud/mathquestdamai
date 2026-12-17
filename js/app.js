/* Gym Quest - profile, character, continent map, gyms, quiz, leaderboard. */
(function(){
'use strict';
var WORLD = window.GQ_WORLD, BANKS = window.GQ_BANKS || {}, AV = window.GQAvatar, BE = window.GQBackend;

/* ---------- helpers ---------- */
function $(s, el){ return (el || document).querySelector(s); }
function $$(s, el){ return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
function esc(s){ return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function hashStr(s){ var h = 2166136261; for (var i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function load(k, d){ try{ var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; }catch(e){ return d; } }
function save(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
var toastT; function toast(msg){ var t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function(){ t.classList.remove('on'); }, 2600); }

/* ---------- constants ---------- */
var K = {profile: 'gq.profile.v1', prog: 'gq.progress.v1'};
var LV = ['', 'Sec 1', 'Sec 2', 'Sec 3', 'Sec 4'];
var STREAM_DESC = {G1: 'Foundation pace', G2: 'Standard pace', G3: 'Advanced pace'};

/* ---------- world index ---------- */
var gyms = {}, towns = {};
WORLD.continents.forEach(function(c){ var ord = 0; c.towns.forEach(function(t){ t.stream = c.stream; towns[t.id] = t; t.gyms.forEach(function(g){ g.town = t; g.ord = ++ord; gyms[g.id] = g; }); }); });

/* ---------- state ---------- */
var profile = load(K.profile, null);
var prog = load(K.prog, {badges: {}, attempts: {}});
if (!prog.best) prog.best = {};   // best score per gym, so the class dashboards can show quizzes that did not earn a badge
var view = {name: 'home'}, backFn = null, keyFn = null;
function badgeCount(){ return Object.keys(prog.badges).length; }

/* ---------- class link (teacher dashboard + My Progress page) ---------- */
/* gyms this student can enter (their stream, towns up to their level): the denominator of their completion rate */
function openGyms(){ return Object.keys(gyms).filter(function(id){ var t = gyms[id].town; return t.stream === profile.stream && t.level <= profile.level; }).length; }
function classBase(){ return {classCode: profile.classCode, name: profile.name, stream: profile.stream, level: profile.level, gymsTotal: openGyms()}; }
/* everything the student has already done, so a class code added later still shows the whole history */
function sendHistory(){
  if (!window.GQClass || !profile.classCode) return Promise.resolve('no class');
  var seen = {}, rows = [];
  Object.keys(prog.attempts).concat(Object.keys(prog.badges)).forEach(function(id){ var g = gyms[id]; if (!g || seen[id]) return; seen[id] = 1;
    var b = prog.badges[id]; rows.push({gym: id, gymName: g.name, town: g.town.name, lv: g.town.level, ord: g.ord, best: Math.max(prog.best[id] || 0, b ? b.score : 0), attempts: prog.attempts[id] || (b ? 1 : 0), passed: !!b, at: b ? b.at : 0}); });
  return GQClass.sync(Object.assign(classBase(), {rows: rows}));
}
function classNote(st){
  return st === 'ok' ? '✅ Linked. Your teacher can see your badges and scores.' : st === 'unknown class' ? '⚠️ That class code was not recognised. Check it with your teacher.' : st === 'offline' ? '📡 Could not reach the class server. Your results are saved on this device and will be sent later.' : st === 'no class' ? 'Add your class code so your teacher can see your badges and scores.' : '';
}
/* what a gym can earn, in words (rules: js/coin-core.js) */

/* ---------- chrome ---------- */
function chrome(title, back){
  $('#ttl').textContent = title; backFn = back || null; $('#back').hidden = !back;
  $('#lbBtn').hidden = !profile || !profile.char; $('#w3dBtn').hidden = !profile || !profile.char; $('#meBtn').hidden = !profile || !profile.char;
  var cb = $('#coinBtn'); cb.hidden = !profile || !profile.char || !window.GQCoins;
  if (!cb.hidden){ cb.innerHTML = '&#129689; ' + GQCoins.balance(); cb.title = 'Coins to spend: on your home island in the 3D World, or on chickens in Math Reinforcement.'; cb.setAttribute('aria-label', 'My coins: ' + GQCoins.balance() + ' to spend'); }
  if (profile && profile.char) $('#meBtn').innerHTML = meFace();
}
function screen(html){
  var s = $('#screen'); $('#app').classList.remove('wide'); s.classList.remove('full'); s.innerHTML = html; window.scrollTo(0, 0); keyFn = null; return s;
}
function to3D(){ location.href = 'world3d.html'; }
function go(name, arg){ view = {name: name, arg: arg}; ({home: vHome, profile: vProfile, character: vCharacter, map: to3D, board: vBoard, me: vMe})[name](arg); }
function boot(){
  $('#back').addEventListener('click', function(){ if (backFn) backFn(); });
  $('#lbBtn').addEventListener('click', function(){ go('board'); });
  $('#w3dBtn').addEventListener('click', function(){ location.href = 'world3d.html'; });
  $('#meBtn').addEventListener('click', function(){ go('me'); });
  $('#coinBtn').addEventListener('click', function(){ go('me'); });
  document.addEventListener('keydown', function(e){ if (keyFn && !e.ctrlKey && !e.metaKey && !e.altKey) keyFn(e); });
  var h = location.hash.replace('#', '');   // world3d.html links here with #me, #board or #character
  if (!profile) go('home'); else if (!profile.char) go('character', {first: true});
  else if (h === 'me' || h === 'board') go(h); else if (h === 'character') go('character', {first: false});
  else { location.replace('world3d.html'); return; }   // the 3D World is the default world
  /* badges won before coins existed each pay their first-perfect coins once */
  var retro = profile && window.GQCoins ? GQCoins.migrate(prog) : 0;
  if (retro){ chrome($('#ttl').textContent, backFn); toast('🪙 ' + retro + ' coins for the badges you already had. Take your coins to Math Reinforcement to unlock chickens (My profile).'); }
}

/* ================= welcome ================= */
function vHome(){
  chrome('Gym Quest', null);
  var nGyms = Object.keys(gyms).length, nQs = Object.keys(BANKS).reduce(function(n, id){ return n + BANKS[id].length; }, 0);
  var s = screen('<section class="hero2"><video autoplay muted loop playsinline preload="metadata" poster="assets/key-art.jpg" aria-hidden="true"><source src="assets/trailer.mp4" type="video/mp4"></video><div class="hc hct">' +
    '<div class="kicker">The maths adventure</div><h1 class="logo">GYM<span>QUEST</span></h1></div><div class="hc hcb">' +
    '<p>Create your profile and a character, then explore the 3D World of floating islands and challenge a student expert in every gym. Answer all 10 questions right to win the badge.</p>' +
    '<button class="btn primary big" id="go">Create my profile &#9654;</button>' +
    '<div class="stats"><b><em>' + nGyms + '</em> gyms</b><b><em>' + WORLD.continents.length + '</em> continents</b><b><em>' + nQs.toLocaleString('en') + '</em> questions</b></div></div></section>' +
    '<div class="castcard"><img src="assets/cast.jpg" width="1280" height="716" alt="Eight student experts in navy and gold school uniforms, each with a different maths gadget" loading="lazy"><div class="cap"><h2>Meet the student experts</h2><p>One waits at the door of every gym. Answer all 10 questions to beat them.</p></div></div>' +
    '<div class="card"><h2>How it works</h2><div class="steps">' +
    '<div class="step"><i>1</i>Make a profile: your name, stream and level. <b>It can\'t be changed once confirmed.</b></div>' +
    '<div class="step"><i>2</i>Design your character: a head, a hairstyle and an accessory.</div>' +
    '<div class="step"><i>3</i>Explore the 3D World. Every topic is an island town and every sub topic is a gym.</div>' +
    '<div class="step"><i>4</i>Beat the student expert: 10 questions, all must be right.</div></div></div>');
  $('#go', s).addEventListener('click', function(){ go('profile'); });
  var vid = $('video', s); if (vid){ vid.muted = true; var pl = vid.play && vid.play(); if (pl && pl.catch) pl.catch(function(){}); }
}

/* ================= profile ================= */
function vProfile(){
  chrome('Create your profile', function(){ go('home'); });
  var d = {name: '', stream: '', level: 0, ok: false};
  var s = screen('<div class="card"><h2>Your profile</h2><p class="lead">Only your name, stream and level. You get <b>one profile</b> and it can\'t be edited later.</p>' +
    '<label class="lbl" for="nm">Name</label><input class="inp" id="nm" maxlength="30" autocomplete="off" placeholder="e.g. Tan Wei Ming 2A">' +
    '<label class="lbl">Stream</label><div class="seg c3" id="stream">' + ['G1', 'G2', 'G3'].map(function(x){ return '<button class="opt" data-v="' + x + '" aria-pressed="false">' + x + '<small>' + STREAM_DESC[x] + '</small></button>'; }).join('') + '</div>' +
    '<label class="lbl">Level</label><div class="seg c4" id="level">' + [1, 2, 3, 4].map(function(x){ return '<button class="opt" data-v="' + x + '" aria-pressed="false">Sec ' + x + '</button>'; }).join('') + '</div>' +
    '<label class="lbl" for="cc">Class code <small>(optional, from your teacher)</small></label><input class="inp" id="cc" maxlength="40" autocomplete="off" autocapitalize="characters" placeholder="e.g. 2A-MATH">' +
    '<div class="note">Your stream decides which topics you see. Every level island is open, so you can try any gym from Sec 1 to Sec 4. With a class code, your teacher can see your badges and quiz scores. You can add or change it later; use the same name as in your Math Reinforcement app.</div>' +
    '<label class="check"><input type="checkbox" id="ok"><span>I understand that my name, stream and level <b>cannot be changed</b> after I confirm.</span></label>' +
    '<div class="err" id="err" role="alert"></div><button class="btn primary wide" id="confirm" style="margin-top:14px" disabled>Confirm profile</button></div>');
  function refresh(){ $('#confirm', s).disabled = !(d.name.trim().length >= 2 && d.stream && d.level && d.ok); }
  $('#nm', s).addEventListener('input', function(e){ d.name = e.target.value; refresh(); });
  $$('#stream .opt', s).forEach(function(b){ b.addEventListener('click', function(){ d.stream = b.dataset.v; $$('#stream .opt', s).forEach(function(x){ x.setAttribute('aria-pressed', x === b); }); refresh(); }); });
  $$('#level .opt', s).forEach(function(b){ b.addEventListener('click', function(){ d.level = +b.dataset.v; $$('#level .opt', s).forEach(function(x){ x.setAttribute('aria-pressed', x === b); }); refresh(); }); });
  $('#ok', s).addEventListener('change', function(e){ d.ok = e.target.checked; refresh(); });
  $('#confirm', s).addEventListener('click', function(){
    var btn = $('#confirm', s), name = d.name.replace(/\s+/g, ' ').trim(), code = window.GQClass ? GQClass.cleanCode($('#cc', s).value) : '';
    if (code && !GQClass.validCode(code)){ $('#err', s).textContent = 'Check your class code, or leave it empty for now.'; return; }
    btn.disabled = true; btn.innerHTML = '<span class="spin"></span>Registering…'; $('#err', s).textContent = '';
    BE.register({name: name, stream: d.stream, level: d.level}).then(function(r){
      if (r && r.ok === false && r.error === 'exists'){ $('#err', s).textContent = 'That name already has a profile. Add your class to your name, or ask your teacher.'; btn.textContent = 'Confirm profile'; refresh(); return; }
      if (r && r.ok === false){ $('#err', s).textContent = 'Could not register. Please check your details and try again.'; btn.textContent = 'Confirm profile'; refresh(); return; }
      profile = {name: name, stream: d.stream, level: d.level, created: Date.now(), locked: true, char: null, classCode: code}; save(K.profile, profile);
      go('character', {first: true});
    });
  });
}

/* ================= character builder ================= */
function vCharacter(arg){
  var first = arg && arg.first, ch = Object.assign({sex: 'M', outfit: 0, hair: 0, acc: -1, skin: 1, hairc: 0}, profile.char || {});
  chrome(first ? 'Create your character' : 'Edit your character', first ? null : function(){ go('me'); });
  function draw(){
    var sx = ch.sex;
    var s = screen('<div class="builder"><div class="preview">' + AV.svg(ch, {label: 'Your character'}) + '</div><div>' +
      '<label class="lbl" style="margin-top:0">Character</label><div class="seg c2" id="sex"><button class="opt" data-v="M" aria-pressed="' + (sx === 'M') + '">Boy</button><button class="opt" data-v="F" aria-pressed="' + (sx === 'F') + '">Girl</button></div>' +
      '<label class="lbl">Outfit</label><div class="outfits" id="outfit">' + [0, 1, 2].map(function(i){ return '<button class="opt" data-v="' + i + '" aria-pressed="' + (ch.outfit === i) + '">' + AV.svg(Object.assign({}, ch, {outfit: i}), {}) + '<small>' + AV.OUTFITS[i] + '</small></button>'; }).join('') + '</div>' +
      '<label class="lbl">Hairstyle</label><div class="grid-opts" id="hair">' + AV.HAIR_NAMES[sx].map(function(n, i){ return '<button class="mini" title="' + n + '" aria-label="' + n + '" data-v="' + i + '" aria-pressed="' + (ch.hair === i) + '">' + AV.svg(Object.assign({}, ch, {hair: i, acc: -1}), {bust: true}) + '</button>'; }).join('') + '</div>' +
      '<label class="lbl">Accessory</label><div class="grid-opts" id="acc"><button class="mini none" data-v="-1" aria-label="No accessory" aria-pressed="' + (ch.acc === -1) + '">None</button>' + AV.ACC_NAMES[sx].map(function(n, i){ return '<button class="mini" title="' + n + '" aria-label="' + n + '" data-v="' + i + '" aria-pressed="' + (ch.acc === i) + '">' + AV.svg(Object.assign({}, ch, {acc: i}), {bust: true}) + '</button>'; }).join('') + '</div>' +
      '<label class="lbl">Skin tone</label><div class="swatches" id="skin">' + AV.SKIN.map(function(c, i){ return '<button class="sw" style="background:' + c + '" aria-label="Skin tone ' + (i + 1) + '" data-v="' + i + '" aria-pressed="' + (ch.skin === i) + '"></button>'; }).join('') + '</div>' +
      '<label class="lbl">Hair colour</label><div class="swatches" id="hairc">' + AV.HAIRC.map(function(c, i){ return '<button class="sw" style="background:' + c + '" aria-label="Hair colour ' + (i + 1) + '" data-v="' + i + '" aria-pressed="' + (ch.hairc === i) + '"></button>'; }).join('') + '</div>' +
      '<button class="btn primary wide" id="save" style="margin-top:18px">' + (first ? 'Save character and start' : 'Save character') + '</button></div></div>');
    [['sex', 'sex', function(v){ return v; }], ['outfit', 'outfit', Number], ['hair', 'hair', Number], ['acc', 'acc', Number], ['skin', 'skin', Number], ['hairc', 'hairc', Number]].forEach(function(m){
      $$('#' + m[0] + ' button', s).forEach(function(b){ b.addEventListener('click', function(){ var y = window.scrollY; ch[m[1]] = m[2](b.dataset.v); if (m[1] === 'sex'){ ch.hair = 0; ch.acc = -1; } draw(); window.scrollTo(0, y); }); });
    });
    $('#save', s).addEventListener('click', function(){ profile.char = ch; save(K.profile, profile); toast('Character saved'); go(first ? 'map' : 'me'); });
  }
  draw();
}

/* The 2D map, towns, gym screens and quiz were removed: the 3D World (world3d.html) is the game now.
   This page is only sign-up, the character builder, My profile (badges, coins, class code) and the leaderboard. */
function badgeSVG(g){
  var hs = hashStr(g.id), h = hs % 360, e = (hs >>> 9) % 8, shield = ((hs >>> 5) & 1) === 1, u = 'b' + (hs % 1000003), K = '#241d3b', G = '#ffd54a';
  function line(d, w){ return '<path d="' + d + '" fill="none" stroke="' + K + '" stroke-width="' + (w + 2.6) + '" stroke-linecap="round" stroke-linejoin="round"/><path d="' + d + '" fill="none" stroke="' + G + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
  function fill(d, extra){ return '<path d="' + d + '" fill="' + G + '" stroke="' + K + '" stroke-width="1.6" stroke-linejoin="round"' + (extra || '') + '/>'; }
  var emblem = [
    fill('M30 16.5l4.2 8.8 9.6 1.3-7 6.7 1.8 9.5L30 38.2l-8.6 4.6 1.8-9.5-7-6.7 9.6-1.3z'),
    line('M19 22.5H41', 3.4) + line('M25 22.5C25 31 24 36.5 21 40.5', 3.4) + line('M35 22.5V36C35 39 36.5 40.5 40 40', 3.4),
    fill('M30 17L43.5 41H16.5Z') + '<path d="M30 17L43.5 41H30Z" fill="#d98e08" opacity=".5"/>',
    '<circle cx="30" cy="30" r="11" fill="none" stroke="' + K + '" stroke-width="5.6"/><circle cx="30" cy="30" r="11" fill="none" stroke="' + G + '" stroke-width="3"/>' + line('M30 30L38.5 21.5', 3) + '<circle cx="30" cy="30" r="2.6" fill="' + G + '" stroke="' + K + '" stroke-width="1.3"/>',
    line('M20 17V41H43', 3) + line('M23 36C29 36 32 22 42 21', 3),
    '<rect x="18" y="18" width="24" height="24" rx="6" fill="' + G + '" stroke="' + K + '" stroke-width="1.6"/>' + [[24, 24], [36, 36], [30, 30], [24, 36], [36, 24]].map(function(p){ return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.3" fill="' + K + '"/>'; }).join(''),
    fill('M30 16.5L42.5 23.5V37L30 44L17.5 37V23.5Z') + '<path d="M30 30L42.5 23.5V37L30 44Z" fill="#d98e08" opacity=".5"/><path d="M30 30L42.5 23.5M30 30L17.5 23.5M30 30V44" fill="none" stroke="' + K + '" stroke-width="1.4" stroke-linejoin="round"/>',
    '<g transform="rotate(-40 30 30)"><rect x="13" y="23.5" width="34" height="13" rx="2.6" fill="' + G + '" stroke="' + K + '" stroke-width="1.6"/>' + [19, 24, 29, 34, 39].map(function(x, i){ return '<path d="M' + x + ' 23.8V' + (i % 2 ? 29 : 31.5) + '" stroke="' + K + '" stroke-width="1.3"/>'; }).join('') + '</g>'
  ][e];
  var base = shield
    ? '<path d="M30 2.5L54 10V31C54 45.5 43 54 30 58.5C17 54 6 45.5 6 31V10Z" fill="url(#' + u + 'r)" stroke="' + K + '" stroke-width="2.4" stroke-linejoin="round"/><path d="M30 8L48.5 13.6V31C48.5 41.6 40.6 48.4 30 52.4C19.4 48.4 11.5 41.6 11.5 31V13.6Z" fill="url(#' + u + 'g)" stroke="#a8730b" stroke-width="1.2"/><path d="M15 15.5L30 10.5V30Z" fill="#fff" opacity=".2"/>'
    : '<circle cx="30" cy="30" r="27.5" fill="url(#' + u + 'r)" stroke="' + K + '" stroke-width="2.4"/><circle cx="30" cy="30" r="21.5" fill="url(#' + u + 'g)" stroke="#a8730b" stroke-width="1.2"/><path d="M12.5 25A18.5 18.5 0 0 1 30 11.5 18.5 18.5 0 0 1 44 17 22 22 0 0 0 12.5 25Z" fill="#fff" opacity=".28"/>';
  return '<svg viewBox="0 0 60 60" role="img" aria-label="Badge"><defs><linearGradient id="' + u + 'r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0a6"/><stop offset=".5" stop-color="#ffc233"/><stop offset="1" stop-color="#c47a0a"/></linearGradient>' +
    '<radialGradient id="' + u + 'g" cx=".35" cy=".28" r=".85"><stop offset="0" stop-color="hsl(' + h + ',92%,74%)"/><stop offset=".55" stop-color="hsl(' + h + ',82%,48%)"/><stop offset="1" stop-color="hsl(' + h + ',78%,28%)"/></radialGradient></defs>' +
    base + emblem + '<path d="M47.5 10l1.5 3.5 3.5 1.5-3.5 1.5-1.5 3.5-1.5-3.5-3.5-1.5 3.5-1.5z" fill="#fff"/></svg>';
}
/* ================= leaderboard + profile ================= */
function vBoard(){
  chrome('Leaderboard', to3D);
  var s = screen('<div class="card"><h2>🏆 Leaderboard</h2><p class="lead" id="lbinfo"><span class="spin"></span>Loading…</p><div class="row" id="lbf" style="margin-bottom:10px"><button class="btn ghost" data-f="all" aria-pressed="true">Everyone</button><button class="btn ghost" data-f="mine">My stream (' + profile.stream + ')</button></div><div class="lb" id="lb"></div></div>');
  var mine = {name: profile.name, stream: profile.stream, level: profile.level, badges: badgeCount(), avatar: profile.char, me: true}, rows = [], filter = 'all';
  function paint(){
    var list = rows.filter(function(r){ return filter === 'all' || r.stream === profile.stream; });
    $('#lb', s).innerHTML = list.length ? list.map(function(r, i){ return '<div class="lbrow' + (r.me ? ' me' : '') + '"><div class="rk">' + (i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1) + '</div><div class="av">' + AV.svg(r.avatar || {}, {bust: true}) + '</div><div class="nm"><b>' + esc(r.name) + (r.me ? ' (you)' : '') + '</b><small>' + esc(r.stream) + ' · ' + LV[r.level] + '</small></div><div class="bd">🏅 ' + r.badges + '</div></div>'; }).join('') : '<p class="lead">No one here yet.</p>';
    $$('#lbf button', s).forEach(function(b){ b.setAttribute('aria-pressed', b.dataset.f === filter); });
  }
  $$('#lbf button', s).forEach(function(b){ b.addEventListener('click', function(){ filter = b.dataset.f; paint(); }); });
  BE.leaderboard().then(function(r){
    if (r && r.ok && !r.offline){ rows = (r.rows || []).map(function(x){ x.me = x.name && x.name.toLowerCase() === profile.name.toLowerCase(); return x; }); if (!rows.some(function(x){ return x.me; })) rows.push(mine); rows.sort(function(a, b){ return b.badges - a.badges; }); $('#lbinfo', s).textContent = 'Ranked by gym badges. Every gym badge counts once.'; }
    else { rows = [mine]; $('#lbinfo', s).textContent = r && r.offline ? 'The shared leaderboard is not connected yet, so only your own score shows here.' : 'Could not reach the leaderboard. Showing your own score only.'; }
    paint();
  });
}
/* My profile: the coins earned here, and how to take them to the main Math Reinforcement app (where chickens are bought) */
function coinCard(){
  if (!window.GQCoins) return '';
  var tot = GQCoins.earned(), bal = GQCoins.balance(), R = GQCoins.rules, hasLink = !!(window.GQ_CONFIG || {}).MAIN_APP_URL;
  var recent = GQCoins.recent().map(function(e){ var g = gyms[String(e.p).replace(/^Q:/, '')];
    if (e.k === 'duel') return '<li>+' + e.c + ' &middot; &#9876;&#65039; ' + esc(e.p) + '</li>';
    return '<li>+' + e.c + ' &middot; ' + (g ? esc(g.name) : 'Badges you already had') + ' &middot; ' + (e.k === 'first' ? 'first perfect score' : e.k === 'improve' ? 'better score' : e.k === 'redo' ? 'perfect replay' : esc(e.k)) + '</li>'; }).join('');
  return '<div class="card" id="coins"><h2>&#129689; My coins</h2>' +
    '<p class="lead">You have <b>' + bal + ' coin' + (bal === 1 ? '' : 's') + ' to spend</b> (' + tot + ' earned in Gym Quest). Spend them on houses, gardens and pets for your <b>home island in the 3D World</b>, or send them to the <b>Math Reinforcement</b> app, where a chicken costs ' + R.cost + ' coins.</p>' +
    '<ul class="coinlist"><li><b>' + R.first + ' coins</b> the first time you get 10 out of 10 in a gym.</li><li><b>' + R.redo + ' coins</b> for a perfect replay of a gym you already won (once a day for each gym).</li><li><b>' + R.improve + ' coins</b> when you beat your best score in a gym.</li><li><b>' + GQCoins.DUEL.win + ' coins</b> for winning a duel against another player (' + GQCoins.DUEL.draw + ' for a draw), if you got at least half right. Up to ' + GQCoins.DUEL.perDay + ' paid duels a day.</li></ul>' +
    (recent ? '<div class="lbl">Recent coins</div><ul class="coinlist">' + recent + '</ul>' : '') +
    '<h3 style="margin:14px 0 4px">Send coins to Math Reinforcement</h3>' +
    '<p class="note" style="margin-top:0">A coin code moves <b>all ' + bal + '</b> of your coins to Math Reinforcement. Once sent, they can no longer be spent on your island.</p>' +
    '<button class="btn primary wide" id="coinsend"' + (bal ? '' : ' disabled') + '>' + (bal ? 'Send my ' + bal + ' coin' + (bal === 1 ? '' : 's') + (hasLink ? ' (opens Math Reinforcement)' : ': make a code') : 'No coins to send yet') + '</button>' +
    '<div id="coinout" hidden><label class="lbl" for="coincode">My coin code</label><textarea class="inp coincode" id="coincode" rows="3" readonly spellcheck="false"></textarea>' +
    '<button class="btn ghost" id="coincopy" style="margin-top:8px">Copy code</button></div>' +
    '<div class="note">In Math Reinforcement open <b>Home</b>, then <b>Chicken collection, coins and how to earn them</b>, paste the code and press <b>Add Gym Quest coins</b>. Coins are never counted twice.</div></div>';
}
/* profile photo: kept on this device only (js/profile-photo.js); shown on the profile button and in the 3D world, never to other players */
function photoCard(){
  if (!window.ProfilePhoto) return '';
  var p = ProfilePhoto.get();
  return '<div class="card"><h2>📷 My profile picture</h2><div class="photo-row"><div class="photo-big">' + ProfilePhoto.html(96, '<span>No picture yet</span>') + '</div><div><p class="lead">Add a picture of yourself (or anything you like). It stays on this device: only you see it, on your profile button and in the 3D World. Other players see your character.</p>' +
    '<button class="btn primary" id="phPick">' + (p ? 'Change picture' : 'Upload a picture') + '</button>' + (p ? ' <button class="btn ghost" id="phDel">Remove</button>' : '') + '<div class="note" id="phNote"></div></div></div></div>';
}
function bindPhoto(s){
  var pk = $('#phPick', s), dl = $('#phDel', s);
  if (pk) pk.addEventListener('click', function(){ ProfilePhoto.pick(function(d, msg){ if (d){ toast('Profile picture saved.'); go('me'); } else if (msg) $('#phNote', s).textContent = msg; }); });
  if (dl) dl.addEventListener('click', function(){ ProfilePhoto.clear(); toast('Picture removed.'); go('me'); });
}
function meFace(){ return window.ProfilePhoto && ProfilePhoto.get() ? ProfilePhoto.html(40) : AV.svg(profile.char, {bust: true, label: 'My character'}); }

function vMe(){
  chrome('My profile', to3D);
  var earned = Object.keys(prog.badges).map(function(id){ return gyms[id]; }).filter(Boolean);
  var s = screen('<div class="card"><div class="expert"><div class="big" style="width:120px">' + AV.svg(profile.char, {}) + '</div><div class="talk"><div class="tag-line">Student</div><h2>' + esc(profile.name) + '</h2><p class="lead" style="margin:4px 0 8px">' + profile.stream + ' · ' + LV[profile.level] + ' · 🔒 locked</p><button class="btn ghost" id="edit">Edit character</button></div></div></div>' + photoCard() + coinCard() +
    '<div class="card"><h2>🏅 My badges (' + earned.length + ')</h2>' + (earned.length ? '<div class="badges" style="margin-top:10px">' + earned.map(function(g){ return '<span class="medal" title="' + esc(g.name) + '">' + badgeSVG(g) + '</span>'; }).join('') + '</div>' : '<p class="lead">No badges yet. Challenge a gym expert to earn your first!</p>') + '</div>' +
    '<div class="card"><h2>🏫 My class</h2><p class="lead">Add your class code so your teacher can see your badges, quiz scores and the questions you missed. Open <b>My Progress</b> in Math Reinforcement to see them too.</p>' +
    '<label class="lbl" for="ccin">Class code</label><input class="inp" id="ccin" maxlength="40" autocomplete="off" autocapitalize="characters" placeholder="e.g. 2A-MATH" value="' + esc(profile.classCode || '') + '">' +
    '<div class="note" id="ccnote">' + esc(classNote(profile.classCode ? (window.GQClass && GQClass.status() !== 'idle' ? GQClass.status() : '') : 'no class')) + '</div>' +
    '<button class="btn primary wide" id="ccsave" style="margin-top:10px">Save class code</button></div>');
  $('#edit', s).addEventListener('click', function(){ go('character', {first: false}); });
  bindPhoto(s);
  var cs = $('#coinsend', s);
  if (cs) cs.addEventListener('click', function(){
    if (!confirm('Send all ' + GQCoins.balance() + ' coins to Math Reinforcement? You will not be able to spend them on your island.')) return;
    var link = GQCoins.link(profile.name), code = GQCoins.code(profile.name);
    if (link) window.open(link, '_blank', 'noopener');
    $('#coinout', s).hidden = false; $('#coincode', s).value = code; cs.disabled = true; cs.textContent = 'Coins sent: copy the code below';
    chrome($('#ttl').textContent, backFn);
  });
  var cc = $('#coincopy', s);
  if (cc) cc.addEventListener('click', function(){
    var box = $('#coincode', s); box.focus(); box.select();
    function done(ok){ toast(ok ? 'Coin code copied. Paste it in Math Reinforcement (Home > Chicken collection).' : 'Select the code and copy it.'); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(box.value).then(function(){ done(true); }, function(){ done(false); });
    else { try{ done(document.execCommand('copy')); }catch(e){ done(false); } }
  });
  $('#ccsave', s).addEventListener('click', function(){
    var code = GQClass.cleanCode($('#ccin', s).value), note = $('#ccnote', s);
    if (code && !GQClass.validCode(code)){ note.textContent = 'Check your class code.'; return; }
    profile.classCode = code; save(K.profile, profile);
    if (!code){ note.textContent = classNote('no class'); return; }
    note.innerHTML = '<span class="spin"></span>Linking…';
    sendHistory().then(function(st){ note.textContent = classNote(st); });
  });
}

window.__gq = {go: go, state: function(){ return {profile: profile, prog: prog, view: view}; }, gyms: gyms, towns: towns};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
