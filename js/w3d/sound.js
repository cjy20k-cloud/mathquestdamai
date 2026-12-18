/* Gym Quest 3D: all sound is made here with WebAudio, no sound files.
   - wind: filtered noise with slow random gusts, louder near island edges, on bridges and up high
   - waterfalls: a rushing noise that grows as you get near a fall
   - animals: barks, meows and purrs, moos, chick cheeps, a fox yip and bird chirps, panned and faded by distance
   - sky: jets and airliners roar as they pass (the pitch drops as they fly away), dragons give a friendly rumbling
     roar now and then and a whoosh on every wing beat; eagles cry, gulls laugh, parrots squawk and geese honk
   The audio starts on the first click or key press (browsers block sound before that). The mute choice is kept in
   localStorage under gq.w3d.mute. */

const KEY = 'gq.w3d.mute';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function makeSound() {
  let ac = null, master = null, muted = false, noise = null;
  try { muted = localStorage.getItem(KEY) === '1'; } catch (e) {}
  let wind = null, water = null, calls = 0;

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

  return {update, hop, voice, start, setMuted, get muted() { return muted; }, debug: () => ({ac, master, wind, water, calls, engines: [...engines.values()].map(e => +e.g.gain.value.toFixed(3))})};
}
