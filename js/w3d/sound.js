/* Gym Quest 3D: all sound is made here with WebAudio, no sound files.
   - wind: filtered noise with slow random gusts, louder near island edges, on bridges and up high
   - waterfalls: a rushing noise that grows as you get near a fall
   - animals: barks, meows and purrs, moos, chick cheeps, a fox yip and bird chirps, panned and faded by distance
   - moves (the 💃 menu): a little beat for the dances, squeaky shoes for the moonwalk, whooshes and thumps for the
     flips and kicks, chimes for sitting and relaxing; they stop the moment the move stops
   - sky: jets and airliners roar as they pass (the pitch drops as they fly away), dragons give a friendly rumbling
     roar now and then and a whoosh on every wing beat; eagles cry, gulls laugh, parrots squawk and geese honk
   The audio starts on the first click or key press (browsers block sound before that). The mute choice is kept in
   localStorage under gq.w3d.mute. */

const KEY = 'gq.w3d.mute';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function makeSound() {
  let ac = null, master = null, muted = false, noise = null;
  try { muted = localStorage.getItem(KEY) === '1'; } catch (e) {}
  let wind = null, water = null, calls = 0, rush = null, eng = null;

  function noiseBuf() {
    const n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    let br = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; br = (br + 0.02 * w) / 1.02; d[i] = w * 0.5 + br * 3; }   // white mixed with brown, softer
    return b;
  }
  function loopNoise() { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; s.loopStart = Math.random(); s.start(0, Math.random() * 1.5); return s; }

  function start() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); noise = noiseBuf();
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4; comp.connect(ac.destination);
    master = ac.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(comp);
    // wind: noise through a band-pass whose centre wanders, so it whooshes
    { const src = loopNoise(), bp = ac.createBiquadFilter(), g = ac.createGain();
      bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = 0.8; g.gain.value = 0;
      src.connect(bp); bp.connect(g); g.connect(master); wind = {bp, g, gust: 0, target: 0.4, t: 0}; }
    // flying on a mount: air rushing past, louder and higher the faster you go or climb
    { const src = loopNoise(), bp = ac.createBiquadFilter(), g = ac.createGain();
      bp.type = 'bandpass'; bp.frequency.value = 600; bp.Q.value = 0.7; g.gain.value = 0;
      src.connect(bp); bp.connect(g); g.connect(master); rush = {bp, g, air: false, kind: '', acc: 0, acc2: 0, t: 0}; }
    // ground mounts: one engine voice, a buzzy putter for the scooter or a smooth hum for the hover-board
    { const saw = ac.createOscillator(), sine = ac.createOscillator(), vib = ac.createOscillator(), vg = ac.createGain(), lp = ac.createBiquadFilter(), gs = ac.createGain(), gh = ac.createGain(), g = ac.createGain();
      saw.type = 'sawtooth'; saw.frequency.value = 80; sine.type = 'sine'; sine.frequency.value = 200; vib.frequency.value = 5; vg.gain.value = 6;
      vib.connect(vg); vg.connect(sine.frequency); lp.type = 'lowpass'; lp.frequency.value = 600; gs.gain.value = 0; gh.gain.value = 0; g.gain.value = 1;
      saw.connect(lp); lp.connect(gs); sine.connect(gh); gs.connect(g); gh.connect(g); g.connect(master);
      saw.start(); sine.start(); vib.start(); eng = {saw, sine, lp, gs, gh, kind: '', air: false, step: 0, call: 0, phase: 0}; }
    // waterfall: a steady rush (low-passed noise) whose level follows the nearest fall
    { const src = loopNoise(), lp = ac.createBiquadFilter(), hp = ac.createBiquadFilter(), g = ac.createGain(), pan = ac.createStereoPanner();
      lp.type = 'lowpass'; lp.frequency.value = 1500; hp.type = 'highpass'; hp.frequency.value = 180; g.gain.value = 0;
      src.connect(hp); hp.connect(lp); lp.connect(g); g.connect(pan); pan.connect(master); water = {g, pan}; }
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => window.addEventListener(ev, start, {passive: true}));

  function setMuted(m) {
    muted = !!m; try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch (e) {}
    if (master) master.gain.setTargetAtTime(muted ? 0 : 0.9, ac.currentTime, 0.05);
  }

  /* ---------- one-shot voices, placed in the world ---------- */
  const listener = {x: 0, y: 0, z: 0, yaw: 0};
  function place(x, y, z, range) {   // a gain + panner for a sound at (x, y, z); null when too far
    const dx = x - listener.x, dz = z - listener.z, d = Math.hypot(dx, dz, (y - listener.y) * 0.5);
    if (d > range) return null;
    const g = ac.createGain(), p = ac.createStereoPanner();
    const ang = Math.atan2(dx, dz) - listener.yaw;   // 0 = straight ahead of the camera
    p.pan.value = clamp(-Math.sin(ang), -1, 1) * 0.85;
    g.gain.value = Math.pow(1 - d / range, 1.6);
    g.connect(p); p.connect(master); return g;
  }
  function env(g, t0, a, peak, hold, rel) {
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + a);
    g.gain.setValueAtTime(peak, t0 + a + hold); g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + hold + rel);
  }
  function tone(out, t0, type, f0, f1, dur, peak, filt) {   // an oscillator gliding f0 -> f1, optional filter [type, freq, Q]
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    let node = o; if (filt) { const f = ac.createBiquadFilter(); f.type = filt[0]; f.frequency.value = filt[1]; f.Q.value = filt[2] || 1; o.connect(f); node = f; }
    node.connect(g); g.connect(out); env(g, t0, Math.min(0.03, dur * 0.2), peak, dur * 0.5, dur * 0.4);
    o.start(t0); o.stop(t0 + dur + 0.1); return o;
  }
  function burst(out, t0, dur, peak, freq, q) {   // a short filtered noise puff
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    s.connect(f); f.connect(g); g.connect(out); env(g, t0, 0.005, peak, dur * 0.3, dur * 0.7); s.start(t0, Math.random()); s.stop(t0 + dur + 0.05);
  }
  const VOICES = {
    dog(out, t) {   // "woof woof"
      const n = 1 + Math.floor(Math.random() * 3), p = 0.85 + Math.random() * 0.4;
      for (let i = 0; i < n; i++) { const t0 = t + i * 0.22; tone(out, t0, 'sawtooth', 520 * p, 260 * p, 0.13, 0.5, ['bandpass', 900, 1.2]); burst(out, t0, 0.08, 0.35, 1400, 1); }
      return 0.25 * n;
    },
    cat(out, t) {   // a "mee-ow", or a purr when lazing
      const p = 0.9 + Math.random() * 0.3, o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(480 * p, t); o.frequency.linearRampToValueAtTime(760 * p, t + 0.2); o.frequency.linearRampToValueAtTime(430 * p, t + 0.65);
      f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(1800, t + 0.22); f.frequency.linearRampToValueAtTime(700, t + 0.65);
      o.connect(f); f.connect(g); g.connect(out); env(g, t, 0.06, 0.45, 0.35, 0.25); o.start(t); o.stop(t + 0.8); return 0.8;
    },
    purr(out, t) {
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), am = ac.createOscillator(), ag = ac.createGain();
      s.buffer = noise; s.loop = true; f.type = 'lowpass'; f.frequency.value = 260; am.frequency.value = 24; ag.gain.value = 0.25;
      am.connect(ag); ag.connect(g.gain); s.connect(f); f.connect(g); g.connect(out); env(g, t, 0.3, 0.3, 1.4, 0.5); s.start(t); am.start(t); s.stop(t + 2.4); am.stop(t + 2.4); return 2.4;
    },
    cow(out, t) {   // "mmm-ooo"
      const p = 0.85 + Math.random() * 0.25, o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(120 * p, t); o.frequency.linearRampToValueAtTime(135 * p, t + 0.35); o.frequency.linearRampToValueAtTime(98 * p, t + 1.3);
      f.type = 'lowpass'; f.Q.value = 4; f.frequency.setValueAtTime(280, t); f.frequency.linearRampToValueAtTime(950, t + 0.45); f.frequency.linearRampToValueAtTime(380, t + 1.3);
      o.connect(f); f.connect(g); g.connect(out); env(g, t, 0.15, 0.3, 0.85, 0.35); o.start(t); o.stop(t + 1.5); return 1.5;
    },
    chick(out, t) { const n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) tone(out, t + i * 0.13, 'sine', 2600 + Math.random() * 500, 3700, 0.07, 0.25); return 0.13 * n; },
    fox(out, t) { tone(out, t, 'square', 850, 1350, 0.12, 0.22, ['bandpass', 1300, 2]); tone(out, t + 0.14, 'square', 1250, 700, 0.18, 0.2, ['bandpass', 1100, 2]); return 0.4; },
    roar(out, t) {   // a friendly dragon roar: a deep growl that rises and falls, with a breathy rush and a wobble
      const p = 0.85 + Math.random() * 0.3, o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), vib = ac.createOscillator(), vg = ac.createGain();
      o.type = 'sawtooth'; o2.type = 'square'; o2.detune.value = -1200;
      o.frequency.setValueAtTime(110 * p, t); o.frequency.linearRampToValueAtTime(175 * p, t + 0.35); o.frequency.linearRampToValueAtTime(80 * p, t + 1.5);
      o2.frequency.setValueAtTime(110 * p, t); o2.frequency.linearRampToValueAtTime(175 * p, t + 0.35); o2.frequency.linearRampToValueAtTime(80 * p, t + 1.5);
      vib.frequency.value = 9; vg.gain.value = 9; vib.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency);
      f.type = 'lowpass'; f.Q.value = 3; f.frequency.setValueAtTime(400, t); f.frequency.linearRampToValueAtTime(1300, t + 0.35); f.frequency.linearRampToValueAtTime(350, t + 1.5);
      const og = ac.createGain(); og.gain.value = 0.5; o2.connect(og);
      o.connect(f); og.connect(f); f.connect(g); g.connect(out); env(g, t, 0.12, 0.55, 0.8, 0.6);
      o.start(t); o2.start(t); vib.start(t); o.stop(t + 1.7); o2.stop(t + 1.7); vib.stop(t + 1.7);
      burst(out, t + 0.05, 1.2, 0.18, 700, 0.6);   // breath
      return 1.7;
    },
    flap(out, t) { burst(out, t, 0.32, 0.5, 260, 0.7); burst(out, t + 0.02, 0.2, 0.18, 700, 0.8); return 0.4; },   // a big soft wing whoosh
    eagle(out, t) {   // a long, high, raspy cry that falls away: "kee-eeer"
      const p = 0.9 + Math.random() * 0.2;
      tone(out, t, 'sawtooth', 2300 * p, 1500 * p, 0.9, 0.22, ['bandpass', 2400, 3]);
      tone(out, t, 'square', 1150 * p, 760 * p, 0.9, 0.07, ['bandpass', 1800, 2]);
      burst(out, t, 0.8, 0.06, 3000, 2);   // rasp
      return 1.0;
    },
    gull(out, t) {   // a seaside "kee-ow" then a few quick laughing "ha-ha-ha"s
      const p = 0.9 + Math.random() * 0.25, n = Math.floor(Math.random() * 4);
      tone(out, t, 'sawtooth', 1300 * p, 900 * p, 0.32, 0.22, ['bandpass', 1600, 2.5]);
      for (let i = 0; i < n; i++) tone(out, t + 0.4 + i * 0.14, 'sawtooth', 1200 * p, 950 * p, 0.09, 0.18, ['bandpass', 1500, 2.5]);
      return 0.5 + n * 0.14;
    },
    parrot(out, t) {   // a bright squawk or two
      const p = 0.85 + Math.random() * 0.35, n = 1 + Math.floor(Math.random() * 2);
      for (let i = 0; i < n; i++) { const t0 = t + i * 0.22; tone(out, t0, 'square', 1500 * p, 2300 * p, 0.12, 0.17, ['bandpass', 2200, 1.8]); burst(out, t0, 0.12, 0.12, 2800, 1.5); }
      return 0.22 * n + 0.1;
    },
    goose(out, t) {   // a nasal "honk" (or two)
      const p = 0.9 + Math.random() * 0.2, n = 1 + Math.floor(Math.random() * 2);
      for (let i = 0; i < n; i++) { const t0 = t + i * 0.3; tone(out, t0, 'sawtooth', 420 * p, 360 * p, 0.2, 0.3, ['bandpass', 900, 4]); tone(out, t0, 'square', 840 * p, 720 * p, 0.2, 0.08, ['bandpass', 1400, 3]); }
      return 0.3 * n;
    },
    bird(out, t) {   // a little trill
      const n = 3 + Math.floor(Math.random() * 5), b = 2600 + Math.random() * 1800;
      for (let i = 0; i < n; i++) tone(out, t + i * 0.085, 'sine', b * (1 + (i % 2) * 0.25), b * (1.35 - (i % 2) * 0.3), 0.06, 0.18);
      return n * 0.085;
    },
  };
  function voice(kind, x, y, z, range = 40) {
    if (!ac || muted || ac.state !== 'running' || calls > 5) return;
    const out = place(x, y, z, range); if (!out) return;
    calls++; const len = VOICES[kind](out, ac.currentTime + 0.01);
    setTimeout(() => { calls--; out.disconnect(); }, (len + 0.5) * 1000);
  }

  /* ---------- engines: a looping roar for each jet team and airliner while it is near ----------
     noise through a band-pass (the rush) plus a low buzzing oscillator (the rumble); the pitch follows how fast the
     plane is coming closer or going away, so a fly-by sounds high, then drops */
  const engines = new Map();
  const ENG = {jet: {range: 230, peak: 0.55, rush: 1500, rumble: 85, q: 0.9}, airliner: {range: 300, peak: 0.3, rush: 600, rumble: 55, q: 0.7}};
  function engine(n) {
    let e = engines.get(n.o); if (e) return e;
    const E = ENG[n.kind], src = loopNoise(), bp = ac.createBiquadFilter(), o = ac.createOscillator(), lp = ac.createBiquadFilter(), og = ac.createGain(), g = ac.createGain(), pan = ac.createStereoPanner();
    bp.type = 'bandpass'; bp.frequency.value = E.rush; bp.Q.value = E.q; o.type = 'sawtooth'; o.frequency.value = E.rumble; lp.type = 'lowpass'; lp.frequency.value = 220; og.gain.value = 0.35;
    src.connect(bp); bp.connect(g); o.connect(lp); lp.connect(og); og.connect(g); g.gain.value = 0; g.connect(pan); pan.connect(master); o.start();
    e = {E, bp, o, g, pan, d: null}; engines.set(n.o, e); return e;
  }

  /* ---------- moves: a short soundtrack for each 💃 move, scheduled all at once and cut off if the move stops ---------- */
  function kick(out, t, v = 0.55) { tone(out, t, 'sine', 130, 42, 0.16, v); }
  function hat(out, t, v = 0.1) { burst(out, t, 0.04, v, 7500, 1.2); }
  function clap(out, t, v = 0.22) { burst(out, t, 0.12, v, 1400, 0.9); burst(out, t + 0.012, 0.09, v * 0.7, 2200, 1); }
  function beat(out, t0, dur, bpm, bass) {   // kick on every beat, claps on 2 and 4, hats in between, an optional bass line
    const b = 60 / bpm, notes = bass || [55, 55, 65.4, 49];
    for (let i = 0; i * b < dur; i++) {
      const t = t0 + i * b; kick(out, t); hat(out, t + b / 2); if (i % 2) clap(out, t);
      if (bass) tone(out, t, 'sawtooth', notes[i % notes.length], notes[i % notes.length], b * 0.8, 0.12, ['lowpass', 380, 2]);
    }
  }
  function whoosh(out, t, dur, f0, f1, v = 0.35) {   // filtered noise sweeping f0 -> f1
    const sr = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    sr.buffer = noise; f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    sr.connect(f); f.connect(g); g.connect(out); env(g, t, dur * 0.35, v, dur * 0.15, dur * 0.5); sr.start(t, Math.random()); sr.stop(t + dur + 0.05);
  }
  function thump(out, t, v = 0.5) { tone(out, t, 'sine', 95, 40, 0.22, v); burst(out, t, 0.12, v * 0.4, 300, 0.8); }
  function chime(out, t, f, v = 0.12, len = 1.6) {   // a bell: a sine with a slightly sharp partial and a long fade
    [[1, v], [2.76, v * 0.35]].forEach(([m, a]) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f * m;
      o.connect(g); g.connect(out); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(a, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.start(t); o.stop(t + len + 0.05); });
  }
  function tada(out, t) { [523, 659, 784, 1047].forEach((f, i) => tone(out, t + i * 0.08, 'triangle', f, f, i === 3 ? 0.5 : 0.12, 0.16)); }
  const MOVE_SND = {
    groove(o, t) { beat(o, t, 6.2, 116, [55, 55, 73.4, 65.4]); [659, 784, 880, 784, 659, 587].forEach((f, i) => tone(o, t + 1.03 + i * 0.52, 'square', f, f, 0.16, 0.05, ['lowpass', 2400, 1])); whoosh(o, t + 3.0, 0.8, 500, 2400, 0.2); },
    stretch(o, t) { tone(o, t + 0.1, 'triangle', 196, 294, 1.8, 0.1, ['lowpass', 900, 1]); whoosh(o, t + 2.3, 1.2, 400, 900, 0.12); whoosh(o, t + 3.7, 1.2, 900, 400, 0.12); tone(o, t + 5.0, 'sine', 330, 196, 0.9, 0.08); chime(o, t + 6.4, 1568, 0.08); },
    robot(o, t) { beat(o, t, 6.2, 104); for (let i = 0; i < 16; i++) { const tt = t + i / 2.6; tone(o, tt, 'square', 700 + Math.floor(Math.random() * 5) * 180, 700 + Math.floor(Math.random() * 5) * 180, 0.05, 0.05); tone(o, tt + 0.02, 'sawtooth', 260, 520, 0.12, 0.035, ['bandpass', 900, 3]); } },
    squats(o, t) { for (let i = 0; i < 4; i++) { const b = t + 0.75 + i * 1.5; tone(o, b, 'sawtooth', 190, 140, 0.14, 0.12, ['lowpass', 700, 2]); burst(o, b, 0.18, 0.08, 900, 0.7); tone(o, b + 0.75, 'sine', 330, 392, 0.08, 0.05); } },
    relax(o, t) { tone(o, t + 0.2, 'sine', 110, 110, 8.0, 0.05, ['lowpass', 300, 1]); for (let i = 0; i < 9; i++) chime(o, t + 0.6 + i * 0.9 + Math.random() * 0.3, [1047, 1175, 1319, 1568, 1760][Math.floor(Math.random() * 5)], 0.06, 2.2); },
    moonwalk(o, t) { beat(o, t, 5.0, 112, [49, 49, 58.3, 65.4]); for (let i = 0; i < 10; i++) tone(o, t + 0.3 + i * 0.449, 'sine', 2100, 2700, 0.07, 0.06); },
    backflip(o, t) { tone(o, t + 0.3, 'sine', 180, 620, 0.25, 0.14); whoosh(o, t + 0.45, 0.6, 300, 2600, 0.42); thump(o, t + 1.25); tada(o, t + 1.6); },
    handstand(o, t) { whoosh(o, t + 0.3, 0.7, 300, 1800, 0.3); tone(o, t + 1.1, 'sine', 300, 500, 0.3, 0.07); tone(o, t + 2.6, 'sine', 320, 260, 0.4, 0.05); whoosh(o, t + 4.4, 0.7, 1800, 300, 0.28); thump(o, t + 5.1, 0.4); },
    kata(o, t) { thump(o, t + 0.2, 0.3); [0.95, 1.65].forEach(d => { whoosh(o, t + d - 0.08, 0.16, 800, 3000, 0.4); thump(o, t + d + 0.06, 0.25); }); whoosh(o, t + 2.55, 0.35, 500, 3500, 0.5); chime(o, t + 4.6, 196, 0.16, 2.5); chime(o, t + 4.62, 294, 0.08, 2.2); },
    floorspin(o, t) { thump(o, t + 0.4, 0.4); beat(o, t, 4.9, 120, [55, 55, 49, 49]); for (let i = 0; i < 7; i++) whoosh(o, t + 0.6 + i * 0.5, 0.5, 600, 1800, 0.16); },
  };
  /* play the soundtrack for move `kind` at (x, y, z); the handle's stop() fades it out (when the move is stopped early) */
  function move(kind, x, y, z) {
    if (!ac || muted || ac.state !== 'running' || !MOVE_SND[kind]) return null;
    const out = place(x, y, z, 45); if (!out) return null;
    MOVE_SND[kind](out, ac.currentTime + 0.02);
    let done = false; const stop = () => { if (done) return; done = true; out.gain.cancelScheduledValues(ac.currentTime); out.gain.setTargetAtTime(0, ac.currentTime, 0.06); setTimeout(() => out.disconnect(), 400); };
    setTimeout(stop, 10000);   // every move is under 10 s
    return {stop};
  }

  /* ---------- mounts: a sound for hopping on, and one per stride while riding (called by main.js about 3 times a second) ---------- */
  const RIDE = {
    hoof: (o, t) => { tone(o, t, 'triangle', 820, 520, 0.05, 0.16, ['bandpass', 1100, 3]); tone(o, t + 0.11, 'triangle', 760, 480, 0.05, 0.13, ['bandpass', 1000, 3]); },   // clip-clop
    plod: (o, t) => thump(o, t, 0.28),
    motor: (o, t) => { tone(o, t, 'sawtooth', 120, 135, 0.3, 0.035, ['lowpass', 700, 1]); },
    hum: (o, t) => { tone(o, t, 'sine', 220, 233, 0.33, 0.05); tone(o, t, 'sine', 440, 466, 0.33, 0.018); },
    wind: (o, t) => whoosh(o, t, 0.4, 500, 900, 0.09),
    flap: (o, t) => VOICES.flap(o, t),
  };
  function ride(kind, ev, x, y, z) {   // ev: 'on' (a happy chime), 'off' (a soft thump) or 'step'
    if (!ac || muted || ac.state !== 'running') return;
    const out = place(x, y, z, 35); if (!out) return;
    const t = ac.currentTime + 0.01;
    if (ev === 'on') { chime(out, t, 784, 0.1, 0.8); chime(out, t + 0.09, 1175, 0.08, 0.8); }
    else if (ev === 'off') thump(out, t, 0.3);
    else if (RIDE[kind]) RIDE[kind](out, t);
    setTimeout(() => out.disconnect(), 2500);
  }

  /* ---------- flying mounts: called every frame while you ride one (st null when you are not on a flier) ----------
     st: {kind: 'dragon' | 'carpet' | 'cloud', air, speed 0..1, climb (m/s up), x, y, z}
     - a wind rush that follows speed and climbing
     - take-off: a rising whoosh (and a roar from the dragon); landing: a falling whoosh and a soft bump
     - while airborne: dragon wingbeats (faster while climbing), carpet cloth flutter and sparkles, cloud puffs and twinkles */
  /* another player's mount: sound.fly / sound.ground with mem = rideMem(); no loop, puffs and putters instead */
  const rideMem = () => ({kind: '', air: false, acc: 0, acc2: 0, t: 0, step: 0, call: 0, loop: 0});
  function fly(dt, st, mem) {
    if (!ac || !rush || ac.state !== 'running') return;
    const now = ac.currentTime, own = !mem, r = mem || rush;
    if (!st || muted) { if (own) r.g.gain.setTargetAtTime(0, now, 0.25); r.air = false; r.kind = ''; return; }
    const up = Math.max(0, st.climb), air = !!st.air;
    r.t += dt;
    const out = () => place(st.x, st.y, st.z, 35);
    if (own) {
      let lvl = air ? 0.035 + st.speed * 0.09 + Math.min(1, up / 7) * 0.05 : 0;
      if (air && st.kind === 'carpet') lvl *= 0.8 + 0.2 * Math.sin(r.t * 23);   // the carpet's edges flap in the wind
      r.g.gain.setTargetAtTime(lvl, now, 0.15);
      r.bp.frequency.setTargetAtTime(380 + st.speed * 900 + up * 60 + (st.kind === 'cloud' ? -120 : 0), now, 0.2);
    } else if (air && (r.loop -= dt) <= 0) { const o = out(); if (o) { whoosh(o, now + 0.01, 0.6, 400 + st.speed * 600, 700 + st.speed * 700, 0.05); setTimeout(() => o.disconnect(), 2000); } r.loop = 0.5; }
    if (air !== r.air || st.kind !== r.kind) {   // took off or landed
      const o = out();
      if (o) {
        if (air) { whoosh(o, now + 0.01, 0.6, 300, 1500, 0.2); if (st.kind === 'dragon') VOICES.roar(o, now + 0.05); else if (st.kind === 'pelican') honk(o, now + 0.08); else chime(o, now + 0.1, 1319, 0.06, 0.9); }
        else if (r.kind) { whoosh(o, now + 0.01, 0.45, 1200, 300, 0.14); thump(o, now + 0.2, 0.22); }
        setTimeout(() => o.disconnect(), 3000);
      }
      r.air = air; r.kind = st.kind; r.acc = 0.15; r.acc2 = 0.6;
    }
    if (!air) return;
    r.acc -= dt; r.acc2 -= dt;
    if (st.kind === 'dragon' || st.kind === 'pelican') {   // wingbeats in time with the wings (st.beat: the downstroke just started)
      if (st.beat) {
        const o = out();
        if (o) {
          const t = now + 0.01;
          if (st.kind === 'dragon') VOICES.flap(o, t);
          else { burst(o, t, 0.26, 0.4, 420, 0.8); burst(o, t + 0.02, 0.16, 0.13, 950, 0.8); if (Math.random() < 0.1) honk(o, t + 0.35); }   // a pelican wingbeat: a soft whump of air, now and then a honk
          setTimeout(() => o.disconnect(), 2500);
        }
      }
      if (st.kind === 'pelican' && r.acc <= 0) { const o = out(); if (o) { if (Math.random() < 0.5) honk(o, now + 0.01); else whoosh(o, now + 0.01, 0.9, 900, 500, 0.06); setTimeout(() => o.disconnect(), 2500); } r.acc = 5 + Math.random() * 5; }   // on long glides: the odd honk or a sigh of wind past the wings
    } else if (r.acc <= 0) {
      const o = out();
      if (o) {
        const t = now + 0.01;
        if (st.kind === 'carpet') { for (let i = 0; i < 3; i++) burst(o, t + i * 0.045, 0.04, 0.05, 2600 + Math.random() * 900, 1.5); r.acc = 0.35 + Math.random() * 0.25; }   // cloth fluttering
        else { whoosh(o, t, 0.7, 180, 420, 0.07); r.acc = 0.9 + Math.random() * 0.4; }   // soft cloud puffs
        setTimeout(() => o.disconnect(), 2500);
      } else r.acc = 0.5;
    }
    if (r.acc2 <= 0 && (st.kind === 'carpet' || st.kind === 'cloud')) {   // magic sparkles (carpet) or gentle twinkles (cloud)
      const o = out();
      if (o) { const base = st.kind === 'carpet' ? 1568 : 1175, f = base * [1, 1.25, 1.5, 2][Math.floor(Math.random() * 4)]; chime(o, now + 0.01, f, 0.035, 1.1); setTimeout(() => o.disconnect(), 2500); }
      r.acc2 = (st.kind === 'carpet' ? 1.0 : 1.6) + Math.random() * 0.8;
    }
  }

  /* ---------- ground mounts: called every frame while you ride one (st null when you are not on a ground mount) ----------
     st: {kind: 'pony' | 'alpaca' | 'tortoise' | 'scooter' | 'hoverboard', air, speed 0..1, x, y, z}
     - hopping on: the mount's own call (a whinny, a hum, a grunt, a bell, a power-up)
     - moving: a gallop that speeds up (pony, padded for the alpaca), heavy plods with a shell creak (tortoise),
       a motor that revs with speed (scooter), a hum that rises with speed (hover-board)
     - jumping and landing, and now and then a happy call from the animals */
  const CALL = {
    pony: (o, t) => { tone(o, t, 'sawtooth', 700, 1250, 0.25, 0.08, ['bandpass', 1400, 2]); tone(o, t + 0.25, 'sawtooth', 1250, 600, 0.55, 0.07, ['bandpass', 1200, 2]); for (let i = 0; i < 5; i++) tone(o, t + 0.3 + i * 0.09, 'sawtooth', 1000 - i * 70, 900 - i * 70, 0.07, 0.04, ['bandpass', 1100, 3]); },   // a whinny with a flutter at the end
    alpaca: (o, t) => { tone(o, t, 'sine', 300, 360, 0.3, 0.12, ['lowpass', 900, 1]); tone(o, t + 0.3, 'sine', 360, 270, 0.45, 0.1, ['lowpass', 900, 1]); },   // a soft hum, up then down
    tortoise: (o, t) => { tone(o, t, 'sawtooth', 120, 80, 0.35, 0.09, ['lowpass', 320, 1]); },   // a slow happy grunt
    scooter: (o, t) => { chime(o, t, 2093, 0.08, 0.6); chime(o, t + 0.16, 2093, 0.08, 0.6); },   // ding ding
    hoverboard: (o, t) => { tone(o, t, 'sine', 180, 900, 0.5, 0.08); tone(o, t + 0.05, 'triangle', 360, 1800, 0.45, 0.03); },   // a power-up sweep
  };
  function honk(o, t) { tone(o, t, 'sawtooth', 240, 190, 0.22, 0.07, ['bandpass', 700, 2]); burst(o, t + 0.26, 0.03, 0.12, 1300, 3); burst(o, t + 0.33, 0.03, 0.1, 1300, 3); }   // the pelican: a low grok and two bill clacks
  function ground(dt, st, mem) {
    if (!ac || !eng || ac.state !== 'running') return;
    const now = ac.currentTime, own = !mem, e = mem || eng;
    if (!st || muted) { if (own) { e.gs.gain.setTargetAtTime(0, now, 0.1); e.gh.gain.setTargetAtTime(0, now, 0.1); } e.kind = ''; return; }
    const sp = Math.max(0, Math.min(1, st.speed)), out = () => place(st.x, st.y, st.z, 35), done = o => setTimeout(() => o.disconnect(), 3000);
    if (st.kind !== e.kind) { const o = out(); if (o) { CALL[st.kind] && CALL[st.kind](o, now + 0.15); done(o); } e.kind = st.kind; e.air = !!st.air; e.step = 0.3; e.call = 9 + Math.random() * 6; }
    // engines (another player's scooter or board: a putter or hum every third of a second instead)
    if (!own) { if ((st.kind === 'scooter' || st.kind === 'hoverboard') && (e.loop -= dt) <= 0) { const o = out(); if (o) { RIDE[st.kind === 'scooter' ? 'motor' : 'hum'](o, now + 0.01); done(o); } e.loop = 0.33; } }
    else if (st.kind === 'scooter') {
      e.saw.frequency.setTargetAtTime(70 + sp * 120 + (st.air ? 25 : 0), now, 0.12); e.lp.frequency.setTargetAtTime(420 + sp * 1100, now, 0.12);
      e.gs.gain.setTargetAtTime(0.018 + sp * 0.045, now, 0.12); e.gh.gain.setTargetAtTime(0, now, 0.1);
    } else if (st.kind === 'hoverboard') {
      e.sine.frequency.setTargetAtTime(170 + sp * 140 + (st.air ? 60 : 0), now, 0.15);
      e.gh.gain.setTargetAtTime(0.03 + sp * 0.035, now, 0.15); e.gs.gain.setTargetAtTime(0, now, 0.1);
    } else { e.gs.gain.setTargetAtTime(0, now, 0.1); e.gh.gain.setTargetAtTime(0, now, 0.1); }
    // jumping and landing
    if (!!st.air !== e.air) {
      const o = out();
      if (o) {
        const t = now + 0.01, animal = st.kind === 'pony' || st.kind === 'alpaca' || st.kind === 'tortoise';
        if (st.air) { if (st.kind === 'hoverboard') whoosh(o, t, 0.35, 400, 1400, 0.12); else if (st.kind === 'scooter') burst(o, t, 0.05, 0.12, 1800, 2); else if (st.kind === 'pony') tone(o, t, 'sawtooth', 900, 1300, 0.18, 0.05, ['bandpass', 1300, 2]); }
        else if (animal) { thump(o, t, st.kind === 'tortoise' ? 0.45 : 0.32); if (st.kind !== 'tortoise') RIDE.hoof(o, t + 0.05); }
        else { burst(o, t, 0.06, 0.16, 1600, 1.5); thump(o, t, 0.15); }   // wheels or board clack down
        done(o);
      }
      e.air = !!st.air;
    }
    // strides
    e.step -= dt;
    if (!st.air && sp > 0.12 && e.step <= 0) {
      const o = out(), t = now + 0.01;
      if (o) {
        if (st.kind === 'pony' || st.kind === 'alpaca') {   // a three-beat gallop, quicker as you speed up; the alpaca's feet are padded and softer
          const hi = st.kind === 'pony' ? 1 : 0.62, v = st.kind === 'pony' ? 0.15 : 0.1;
          [0, 0.075, 0.15].forEach((d, i) => tone(o, t + d, 'triangle', 820 * hi * (1 - i * 0.06), 500 * hi, 0.05, v * (i === 2 ? 1.2 : 1), ['bandpass', 1100 * hi, 3]));
        } else if (st.kind === 'tortoise') {
          thump(o, t, 0.3); if (Math.random() < 0.35) tone(o, t + 0.12, 'sawtooth', 170, 120, 0.25, 0.025, ['lowpass', 450, 2]);   // heavy step, sometimes a shell creak
        } else if (st.kind === 'scooter') { burst(o, t, 0.03, 0.035, 900 + Math.random() * 400, 2); }   // little bumps in the ground
        else { chime(o, t, 1568 + Math.random() * 600, 0.015, 0.5); }   // the hover-board's faint sparkle trail
        done(o);
      }
      e.step = st.kind === 'pony' || st.kind === 'alpaca' ? 0.55 - sp * 0.27 : st.kind === 'tortoise' ? 0.7 - sp * 0.25 : st.kind === 'scooter' ? 0.35 : 0.6;
    }
    // a happy call every so often from the animals
    e.call -= dt;
    if (e.call <= 0) { if (st.kind === 'pony' || st.kind === 'alpaca' || st.kind === 'tortoise') { const o = out(); if (o) { CALL[st.kind](o, now + 0.01); done(o); } } e.call = 10 + Math.random() * 10; }
  }

  /* humming was removed on 18 Dec 2026 (the user found it annoying); hop() stays so callers keep working */
  function hop() {}

  /* ---------- per frame ---------- */
  /* s: {x, y, z, yaw (camera), edge 0..1 (near an island edge / on a bridge), falls: [{x, y, z}], animals, flocks} */
  function update(dt, s) {
    listener.x = s.x; listener.y = s.y; listener.z = s.z; listener.yaw = s.yaw;
    if (!ac || ac.state !== 'running') return;
    const now = ac.currentTime;
    // wind gusts: a random walk towards a new target every few seconds
    wind.t -= dt; if (wind.t <= 0) { wind.t = 2 + Math.random() * 5; wind.target = Math.random(); }
    wind.gust += (wind.target - wind.gust) * Math.min(1, dt * 0.6);
    const wl = (0.035 + s.edge * 0.09 + clamp(s.y / 30, 0, 1) * 0.08) * (0.5 + wind.gust);
    wind.g.gain.setTargetAtTime(wl, now, 0.3);
    wind.bp.frequency.setTargetAtTime(320 + wind.gust * 700 + s.edge * 200, now, 0.4);
    // waterfall: nearest fall
    let best = null, bd = 1e9;
    for (const f of s.falls || []) { const d = Math.hypot(f.x - s.x, f.z - s.z, (f.y - s.y) * 0.4); if (d < bd) { bd = d; best = f; } }
    const wv = best ? Math.pow(clamp(1 - bd / 45, 0, 1), 1.5) * 0.35 : 0;
    water.g.gain.setTargetAtTime(wv, now, 0.25);
    if (best) water.pan.pan.setTargetAtTime(clamp(-Math.sin(Math.atan2(best.x - s.x, best.z - s.z) - s.yaw), -1, 1) * 0.7, now, 0.2);
    // animals: each nearby one now and then
    for (const a of s.animals || []) {
      const d = Math.hypot(a.x - s.x, a.z - s.z); if (d > 38) continue;
      const rate = {dog: 0.06, cat: 0.03, cow: 0.035, chick: 0.08, fox: 0.03, bunny: 0}[a.kind] || 0;
      if (Math.random() < rate * dt) voice(a.kind === 'cat' && !a.moving && Math.random() < 0.6 ? 'purr' : a.kind, a.x, 0.5, a.z, a.kind === 'cow' ? 55 : 38);
    }
    // engines of passing planes
    for (const n of s.noisy || []) {
      const e = engine(n), E = e.E, p = n.o.position, d = Math.hypot(p.x - s.x, p.z - s.z, (p.y - s.y) * 0.6);
      const on = n.o.visible && d < E.range, v = on ? Math.pow(1 - d / E.range, 2) * E.peak : 0;
      const close = e.d == null || !on ? 0 : (e.d - d) / Math.max(dt, 1e-3); e.d = on ? d : null;   // + when coming closer
      const k = clamp(1 + close / 120, 0.6, 1.5);
      e.g.gain.setTargetAtTime(v, now, 0.15);
      if (on) { e.bp.frequency.setTargetAtTime(E.rush * k, now, 0.2); e.o.frequency.setTargetAtTime(E.rumble * k, now, 0.2);
        e.pan.pan.setTargetAtTime(clamp(-Math.sin(Math.atan2(p.x - s.x, p.z - s.z) - s.yaw), -1, 1) * 0.8, now, 0.1); }
    }
    // dragon roars and wing beats
    const RANGE = {roar: 140, flap: 70, eagle: 110, gull: 70, parrot: 60, goose: 120};   // how far away each call carries
    for (const ev of (s.skyEvents || []).splice(0)) voice(ev.kind, ev.x, ev.y, ev.z, RANGE[ev.kind] || 70);
    for (const fl of s.flocks || []) {
      const b = fl.birds[Math.floor(Math.random() * fl.birds.length)]; if (!b) continue;
      const p = b.g.position; if (Math.hypot(p.x - s.x, p.z - s.z) < 60 && Math.random() < 0.5 * dt) voice('bird', p.x, p.y, p.z, 70);
    }
  }

  return {update, hop, voice, move, ride, fly, ground, rideMem, start, setMuted, get muted() { return muted; }, debug: () => ({ac, master, wind, water, calls, eng: eng && {kind: eng.kind, saw: +eng.gs.gain.value.toFixed(3), hum: +eng.gh.gain.value.toFixed(3), air: eng.air}, rush: rush && {gain: +rush.g.gain.value.toFixed(3), air: rush.air, kind: rush.kind}, engines: [...engines.values()].map(e => +e.g.gain.value.toFixed(3))})};
}
