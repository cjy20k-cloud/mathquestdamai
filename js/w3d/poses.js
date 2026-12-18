/* Gym Quest 3D: win and lose poses for the players' characters, played after a duel or a gym challenge
   (six of each, picked at random), and ten "moves" a player can do any time from the 💃 menu
   (the first five also on keys 5-9; win: null marks a move). A pose is a function of time t (seconds) that returns "channels":
     armL / armR: {out, fwd, bend}  out = raised sideways (0 down, ~2.8 straight up), fwd = swung forward/up, bend = elbow
     legL / legR: {out, fwd, knee}  fwd = swung forward, knee = bend
     lean (forward +), tilt (side), nod (head down +), turnHead, y (body up/down), spin (turn about y), roll (whole-body side tip),
     flip (head over heels about the hips, + = backwards), drift (metres a second the player glides backwards: the moonwalk)
   Each character (kit.js code-built, assets.js rigged) maps the channels onto its own parts with userData.pose(ch).
   All moves are made up for this game: cheerful, a bit silly, never mean. */
const Z = () => ({armL: {out: 0, fwd: 0, bend: 0}, armR: {out: 0, fwd: 0, bend: 0}, legL: {out: 0, fwd: 0, knee: 0}, legR: {out: 0, fwd: 0, knee: 0}, lean: 0, tilt: 0, nod: 0, turnHead: 0, y: 0, spin: 0, roll: 0, flip: 0, drift: 0});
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
  /* ---------- moves: any time, from the 💃 menu (walking stops them) ---------- */
  groove: {win: null, label: 'Happy dance', icon: '💃', dur: 6.5, f(t, c) {   // side steps with a bounce, arms pumping in turn, a spin in the middle
    const k = ease(t / 0.3), b = S(t * 7), a = S(t * 3.5), sp = ease((t - 3.0) / 0.8);
    c.roll = b * 0.1 * k; c.y = Math.abs(b) * 0.1 * k; c.tilt = a * 0.12 * k; c.turnHead = -a * 0.2 * k; c.nod = Math.abs(b) * 0.12 * k;
    c.armL.fwd = (0.9 + Math.max(0, a) * 1.2) * k; c.armR.fwd = (0.9 + Math.max(0, -a) * 1.2) * k; c.armL.bend = 1.3 * k; c.armR.bend = 1.3 * k;
    c.armL.out = 0.3 * k; c.armR.out = 0.3 * k;
    c.legL.knee = Math.max(0, b) * 0.55 * k; c.legR.knee = Math.max(0, -b) * 0.55 * k; c.legL.out = Math.max(0, a) * 0.25 * k; c.legR.out = Math.max(0, -a) * 0.25 * k;
    c.spin = sp * PI * 2;
  }},
  stretch: {win: null, label: 'Big stretch', icon: '🙆', dur: 7.5, f(t, c) {   // reach for the sky on tiptoe, bend to each side, then touch the toes
    const up = ease(t / 0.8) * (1 - ease((t - 5.0) / 0.6)), side = t > 2.2 && t < 5.0 ? S((t - 2.2) / 2.8 * PI * 2) : 0, toe = ease((t - 5.0) / 0.7);
    c.armL.fwd = 2.8 * up + 0.5 * toe; c.armR.fwd = 2.8 * up + 0.5 * toe; c.armL.out = 0.3 * up + 0.2 * toe; c.armR.out = 0.3 * up + 0.2 * toe;   // swung forward and up = a straight reach
    c.y = (t < 2.2 ? 0.12 : 0.04) * up; c.lean = -0.12 * up * (t < 2.2 ? 1 : 0) + 1.05 * toe; c.nod = -0.25 * up * (t < 2.2 ? 1 : 0) + 0.3 * toe;
    c.tilt = side * 0.38 * up; c.roll = side * 0.12 * up;
  }},
  robot: {win: null, label: 'Robot dance', icon: '🤖', dur: 6.5, f(t, c) {   // stiff, snappy moves: everything jumps to the next position every half beat
    const k = ease(t / 0.25), beat = Math.floor(t * 2.6), q = n => [0, 1, 0, -1][(beat + n) % 4];
    c.armL.out = 0.35 * k; c.armR.out = 0.35 * k; c.armL.bend = 1.57 * k; c.armR.bend = 1.57 * k;
    c.armL.fwd = (0.3 + 0.9 * Math.max(0, q(0))) * k; c.armR.fwd = (0.3 + 0.9 * Math.max(0, -q(0))) * k;
    c.turnHead = q(1) * 0.45 * k; c.spin = q(2) * 0.35 * k; c.tilt = q(3) * 0.08 * k;
    c.legL.knee = Math.max(0, q(0)) * 0.3 * k; c.legR.knee = Math.max(0, -q(0)) * 0.3 * k; c.y = -Math.abs(q(0)) * 0.04 * k;
  }},
  squats: {win: null, label: 'Warm-up squats', icon: '🏋️', dur: 6.5, f(t, c) {   // four slow squats with the arms straight out in front
    const k = ease(t / 0.4), d = t < 6.0 ? (1 - Math.cos(t / 1.5 * PI * 2)) / 2 : 0;
    c.armL.fwd = 1.5 * k; c.armR.fwd = 1.5 * k; c.armL.out = 0.1 * k; c.armR.out = 0.1 * k;
    c.legL.fwd = 0.95 * d; c.legR.fwd = 0.95 * d; c.legL.knee = 1.6 * d; c.legR.knee = 1.6 * d; c.legL.out = 0.18 * d; c.legR.out = 0.18 * d;
    c.y = -0.42 * d; c.lean = 0.38 * d; c.nod = -0.25 * d;
  }},
  relax: {win: null, label: 'Sit and relax', icon: '🧘', dur: 9, f(t, c) {   // sits down cross-legged, hands on knees, slow calm breaths
    const k = ease(t / 0.6), br = S(t * 1.6) * 0.5 + 0.5;
    c.y = -0.62 * k + br * 0.02 * k; c.legL.fwd = 1.35 * k; c.legR.fwd = 1.35 * k; c.legL.out = 0.75 * k; c.legR.out = 0.75 * k; c.legL.knee = 1.9 * k; c.legR.knee = 1.9 * k;
    c.armL.out = 0.45 * k; c.armR.out = 0.45 * k; c.armL.fwd = 0.55 * k; c.armR.fwd = 0.55 * k; c.armL.bend = 0.7 * k; c.armR.bend = 0.7 * k;
    c.nod = (0.12 + br * 0.08) * k; c.lean = -0.05 * k;
  }},
  moonwalk: {win: null, label: 'Moonwalk', icon: '🕺', dur: 5.2, f(t, c) {   // glides backwards while the feet look like they walk forwards
    const k = ease(t / 0.3) * (1 - ease((t - 4.5) / 0.4)), s = S(t * 7);
    c.drift = 1.15 * k;
    c.legL.knee = Math.max(0, s) * 0.95 * k; c.legL.fwd = Math.max(0, s) * 0.3 * k; c.legR.knee = Math.max(0, -s) * 0.95 * k; c.legR.fwd = Math.max(0, -s) * 0.3 * k;
    c.y = -Math.abs(s) * 0.03 * k; c.lean = 0.12 * k; c.nod = (0.1 + Math.abs(s) * 0.1) * k;
    c.armL.fwd = (0.25 + Math.max(0, -s) * 0.25) * k; c.armR.fwd = (0.25 + Math.max(0, s) * 0.25) * k; c.armL.bend = 0.9 * k; c.armR.bend = 0.9 * k; c.armL.out = 0.2 * k; c.armR.out = 0.2 * k;
  }},
  backflip: {win: null, label: 'Backflip', icon: '🤸', dur: 2.8, f(t, c) {   // crouch, spring up, tuck and turn right over backwards, land and ta-da!
    const cr = t < 0.45 ? S(t / 0.45 * PI) : 0, u = (t - 0.4) / 0.85, air = u > 0 && u < 1 ? 1 : 0;
    const land = t > 1.25 && t < 1.65 ? S((t - 1.25) / 0.4 * PI) : 0, ta = ease((t - 1.6) / 0.35);
    c.flip = PI * 2 * ease((t - 0.45) / 0.6);   // the turn is done before the feet come down
    c.y = air * 4 * u * (1 - u) * 1.4 - cr * 0.3 - land * 0.25;
    const tuck = air * S(u * PI);
    c.legL.fwd = tuck * 1.5; c.legR.fwd = tuck * 1.5; c.legL.knee = tuck * 2.0 + (cr + land) * 0.9; c.legR.knee = tuck * 2.0 + (cr + land) * 0.9;
    c.armL.fwd = -0.6 * cr + tuck * 1.4; c.armR.fwd = -0.6 * cr + tuck * 1.4; c.armL.bend = tuck * 1.2; c.armR.bend = tuck * 1.2;
    c.lean = cr * 0.35 + land * 0.3;
    c.armL.out = 2.5 * ta; c.armR.out = 2.5 * ta; c.nod = -0.2 * ta;
  }},
  handstand: {win: null, label: 'Handstand', icon: '🙃', dur: 6.0, f(t, c) {   // kicks up onto the hands, wobbles a little, then comes back down
    const up = ease((t - 0.3) / 0.7) * (1 - ease((t - 4.4) / 0.7)), wob = S(t * 4.5) * 0.06 * up;
    c.flip = -PI * up + wob;
    c.y = 0.72 * up;   // lifted so the hands, not the head, rest on the ground
    c.armL.fwd = 2.95 * up; c.armR.fwd = 2.95 * up; c.armL.out = 0.25 * up; c.armR.out = 0.25 * up;
    c.legL.out = 0.12 * up; c.legR.out = 0.12 * up; c.legR.knee = S(t * 2.2) * 0.25 * up; c.nod = -0.3 * up; c.roll = S(t * 3) * 0.05 * up;
  }},
  kata: {win: null, label: 'Karate moves', icon: '🥋', dur: 5.5, f(t, c) {   // a wide stance, punch, punch, a high kick and a bow
    const k = ease(t / 0.3) * (1 - ease((t - 4.2) / 0.4)), p1 = t > 0.6 && t < 1.3 ? S((t - 0.6) / 0.7 * PI) : 0, p2 = t > 1.3 && t < 2.0 ? S((t - 1.3) / 0.7 * PI) : 0;
    const kick = t > 2.2 && t < 3.4 ? S((t - 2.2) / 1.2 * PI) : 0, bow = t > 4.4 ? S(Math.min(1, (t - 4.4) / 0.9) * PI) : 0;
    c.legL.out = 0.35 * k * (1 - kick); c.legR.out = 0.35 * k; c.legL.knee = 0.45 * k * (1 - kick); c.legR.knee = 0.45 * k; c.y = -0.16 * k + kick * 0.05;
    c.armL.fwd = (0.8 + p1 * 0.75) * k; c.armL.bend = (1.9 - p1 * 1.8) * k; c.armR.fwd = (0.8 + p2 * 0.75) * k; c.armR.bend = (1.9 - p2 * 1.8) * k;
    c.spin = 0.35 * (p1 - p2) * k;
    c.legL.fwd = kick * 1.75; c.lean = -kick * 0.3 + bow * 0.6; c.nod = bow * 0.3; c.tilt = kick * 0.12;
  }},
  floorspin: {win: null, label: 'Floor spin', icon: '🌀', dur: 5.0, f(t, c) {   // drops to the floor, leans back on the hands and spins round twice with the legs out
    const k = ease(t / 0.5) * (1 - ease((t - 4.2) / 0.6));
    c.y = -0.62 * k; c.legL.fwd = 1.4 * k; c.legR.fwd = 1.25 * k; c.legL.out = 0.4 * k; c.legR.out = 0.25 * k; c.legR.knee = 0.6 * k;
    c.lean = -0.45 * k; c.armL.fwd = -0.8 * k; c.armR.fwd = -0.8 * k; c.armL.out = 0.3 * k; c.armR.out = 0.3 * k; c.nod = -0.15 * k;
    c.spin = PI * 4 * ease((t - 0.6) / 3.5);
  }},
};
export const WIN = Object.keys(POSES).filter(k => POSES[k].win === true), LOSE = Object.keys(POSES).filter(k => POSES[k].win === false);
export const MOVES = Object.keys(POSES).filter(k => POSES[k].win === null);   // the 💃 menu, in order
export const pickPose = win => { const L = win ? WIN : LOSE; return L[Math.floor(Math.random() * L.length)]; };
/* channels for pose `name` at time t, fading in at the start and out at the end */
export function poseFrame(name, t) {
  const P = POSES[name], c = Z(); if (!P) return c;
  P.f(t, c);
  const fade = ease(Math.min(t / 0.15, (P.dur - t) / 0.35));
  if (fade < 1) { for (const k of ['armL', 'armR', 'legL', 'legR']) for (const j in c[k]) c[k][j] *= fade; for (const k of ['lean', 'tilt', 'nod', 'turnHead', 'y', 'roll']) c[k] *= fade; }   // spin and flip are left alone: they end a whole turn round
  return c;
}
