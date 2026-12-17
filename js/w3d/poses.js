/* Gym Quest 3D: win and lose poses for the players' characters, played after a duel or a gym challenge.
   Six of each, picked at random. A pose is a function of time t (seconds) that returns "channels":
     armL / armR: {out, fwd, bend}  out = raised sideways (0 down, ~2.8 straight up), fwd = swung forward/up, bend = elbow
     legL / legR: {out, fwd, knee}  fwd = swung forward, knee = bend
     lean (forward +), tilt (side), nod (head down +), turnHead, y (body up/down), spin (turn about y), roll (whole-body side tip)
   Each character (kit.js code-built, assets.js rigged) maps the channels onto its own parts with userData.pose(ch).
   All moves are made up for this game: cheerful, a bit silly, never mean. */
const Z = () => ({armL: {out: 0, fwd: 0, bend: 0}, armR: {out: 0, fwd: 0, bend: 0}, legL: {out: 0, fwd: 0, knee: 0}, legR: {out: 0, fwd: 0, knee: 0}, lean: 0, tilt: 0, nod: 0, turnHead: 0, y: 0, spin: 0, roll: 0});
const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const S = Math.sin, PI = Math.PI;

export const POSES = {
  /* ---------- wins ---------- */
  fistPump: {win: true, label: 'Fist pump', dur: 2.6, f(t, c) {   // a little crouch, then the right fist punches the sky over and over
    const k = ease(t / 0.3), p = Math.max(0, S(t * 9));
    c.armR.out = 0.5 * k; c.armR.fwd = (2.2 + p * 0.6) * k; c.armR.bend = (1.2 - p * 0.9) * k;
    c.armL.out = 0.3 * k; c.armL.bend = 1.4 * k; c.armL.fwd = 0.5 * k;
    c.y = p * 0.12 * k; c.lean = -0.12 * k; c.legL.knee = 0.2 * (1 - p); c.legR.knee = 0.2 * (1 - p);
  }},
  twirl: {win: true, label: 'Twirl and ta-da', dur: 2.6, f(t, c) {   // a full spin, then both arms up in a V
    const s = ease(t / 1.0), v = ease((t - 0.9) / 0.4);
    c.spin = s * PI * 2; c.y = S(Math.min(1, t / 1.0) * PI) * 0.35;
    c.armL.out = 1.2 * (1 - v) + 2.5 * v; c.armR.out = 1.2 * (1 - v) + 2.5 * v;
    c.legL.out = 0.15 * v; c.legR.out = 0.15 * v; c.lean = -0.15 * v; c.nod = -0.2 * v;
  }},
  flex: {win: true, label: 'Double flex', dur: 2.6, f(t, c) {   // both arms up and bent, chest out, a proud little bounce
    const k = ease(t / 0.35), b = S(t * 7) * 0.5 + 0.5;
    c.armL.out = 1.55 * k; c.armR.out = 1.55 * k; c.armL.bend = (1.9 + b * 0.3) * k; c.armR.bend = (1.9 + b * 0.3) * k;
    c.lean = -0.18 * k; c.y = b * 0.05 * k; c.legL.out = 0.2 * k; c.legR.out = 0.2 * k; c.nod = -0.15 * k;
  }},
  starJump: {win: true, label: 'Star jumps', dur: 2.6, f(t, c) {   // jumping jacks: arms and legs out like a star on every jump
    const j = Math.abs(S(t * 5.5)), st = ease(Math.min(1, t / 0.2));
    c.y = j * 0.45 * st; c.armL.out = (0.3 + j * 2.4) * st; c.armR.out = (0.3 + j * 2.4) * st;
    c.legL.out = j * 0.45 * st; c.legR.out = j * 0.45 * st; c.nod = -0.2 * j;
  }},
  bowWave: {win: true, label: 'Bow and wave', dur: 2.8, f(t, c) {   // a polite bow, then a big happy wave
    const bow = S(Math.min(1, t / 1.1) * PI), w = ease((t - 1.0) / 0.3);
    c.lean = bow * 0.7; c.nod = bow * 0.3; c.armL.fwd = bow * 0.5; c.armL.bend = bow * 1.4; c.armR.fwd = bow * 0.3;
    c.armR.out = 2.6 * w; c.armR.bend = (0.3 + S(t * 12) * 0.35) * w; c.tilt = S(t * 6) * 0.08 * w;
  }},
  dance: {win: true, label: 'Victory wiggle', dur: 3.0, f(t, c) {   // hips side to side, arms take turns going up
    const k = ease(t / 0.3), s = S(t * 8), a = S(t * 4);
    c.roll = s * 0.12 * k; c.tilt = -s * 0.1 * k; c.y = Math.abs(s) * 0.08 * k;
    c.armL.out = (1.4 + Math.max(0, a) * 1.3) * k; c.armR.out = (1.4 + Math.max(0, -a) * 1.3) * k;
    c.armL.bend = 0.6 * k; c.armR.bend = 0.6 * k; c.legL.knee = Math.max(0, s) * 0.5 * k; c.legR.knee = Math.max(0, -s) * 0.5 * k; c.turnHead = s * 0.25 * k;
  }},
  /* ---------- losses (good sports) ---------- */
  slump: {win: false, label: 'Big sigh', dur: 2.8, f(t, c) {   // shoulders drop, head down, a long sigh
    const k = ease(t / 0.6), sigh = S(t * 2.2) * 0.5 + 0.5;
    c.lean = 0.35 * k; c.nod = 0.6 * k; c.y = -0.06 * k - sigh * 0.04 * k;
    c.armL.fwd = 0.15 * k; c.armR.fwd = 0.15 * k; c.armL.out = -0.05; c.armR.out = -0.05; c.legL.knee = 0.25 * k; c.legR.knee = 0.25 * k;
  }},
  flop: {win: false, label: 'Plop down', dur: 3.0, f(t, c) {   // sits down with a bump, legs out in front, arms behind
    const k = ease(t / 0.45), wob = S(t * 10) * Math.max(0, 1 - t) * 0.06;
    c.y = -0.62 * k + wob; c.legL.fwd = 1.45 * k; c.legR.fwd = 1.45 * k; c.legL.out = 0.15 * k; c.legR.out = 0.15 * k;
    c.lean = -0.3 * k; c.armL.fwd = -0.7 * k; c.armR.fwd = -0.7 * k; c.armL.out = 0.25 * k; c.armR.out = 0.25 * k; c.nod = 0.2 * k;
  }},
  headScratch: {win: false, label: 'Head scratch', dur: 2.8, f(t, c) {   // hmm? a puzzled scratch of the head
    const k = ease(t / 0.4), sc = S(t * 16) * 0.12;
    c.armR.out = 2.1 * k; c.armR.bend = (2.3 + sc) * k; c.armR.fwd = 0.5 * k;
    c.tilt = 0.2 * k; c.turnHead = 0.15 * k; c.armL.fwd = 0.25 * k; c.armL.bend = 1.2 * k; c.armL.out = 0.4 * k;
  }},
  facepalm: {win: false, label: 'Facepalm', dur: 2.6, f(t, c) {   // oh no! a hand to the face
    const k = ease(t / 0.35), shake = S(t * 7) * 0.12 * k;
    c.armR.fwd = 1.55 * k; c.armR.bend = 2.0 * k; c.armR.out = 0.35 * k; c.nod = 0.35 * k; c.turnHead = shake; c.lean = 0.15 * k;
  }},
  dizzy: {win: false, label: 'Dizzy wobble', dur: 3.0, f(t, c) {   // spun round, the head wobbles in circles
    const k = ease(t / 0.3), d = Math.max(0.3, 1 - t / 3);
    c.roll = S(t * 6) * 0.2 * d * k; c.lean = Math.cos(t * 6) * 0.15 * d * k; c.tilt = S(t * 6 + 1) * 0.2 * k; c.nod = Math.cos(t * 6 + 1) * 0.2 * k;
    c.armL.out = 1.1 * k; c.armR.out = 1.1 * k; c.armL.fwd = S(t * 6) * 0.4; c.armR.fwd = -S(t * 6) * 0.4; c.spin = S(t * 3) * 0.4 * d;
  }},
  shrug: {win: false, label: 'Oh well shrug', dur: 2.6, f(t, c) {   // palms up, shoulders up, then a little "next time!" bounce
    const k = ease(t / 0.35), sh = Math.max(0, S(t * 3.5));
    c.armL.out = 0.7 * k; c.armR.out = 0.7 * k; c.armL.bend = 1.5 * k; c.armR.bend = 1.5 * k; c.armL.fwd = 0.5 * k; c.armR.fwd = 0.5 * k;
    c.y = sh * 0.07; c.tilt = 0.18 * k; c.nod = -0.1 * k;
  }},
};
export const WIN = Object.keys(POSES).filter(k => POSES[k].win), LOSE = Object.keys(POSES).filter(k => !POSES[k].win);
export const pickPose = win => { const L = win ? WIN : LOSE; return L[Math.floor(Math.random() * L.length)]; };
/* channels for pose `name` at time t, fading in at the start and out at the end */
export function poseFrame(name, t) {
  const P = POSES[name], c = Z(); if (!P) return c;
  P.f(t, c);
  const fade = ease(Math.min(t / 0.15, (P.dur - t) / 0.35));
  if (fade < 1) { for (const k of ['armL', 'armR', 'legL', 'legR']) for (const j in c[k]) c[k][j] *= fade; for (const k of ['lean', 'tilt', 'nod', 'turnHead', 'y', 'roll']) c[k] *= fade; }   // spin is left alone: a twirl ends a whole turn round
  return c;
}
