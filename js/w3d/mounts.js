/* Gym Quest 3D: mounts a player can buy with coins and ride around the world (the 🐴 button, R to hop on or off).
   Nine Tripo models (the pelican is free; the other eight are bought with coins) (assets/models/mount-*.glb, ~5 MB each, loaded only when someone rides one).
   Ground mounts run faster than walking; the three flying ones (dragon, carpet, cloud) also rise while Space is held
   and glide down slowly, so they can reach the small isles without the bounce pads.
   Each mount sways, bobs or flaps in code (the models have no rig). Everything here is made up for this game. */
import * as THREE from 'three';
import {A, loadProp, propMesh} from './assets.js';

/* len: metres nose to tail once scaled; seat: where the rider sits, as a share of the model's height;
   sit: 'astride' (legs either side), 'kneel' (cross-legged on a carpet or cloud) or 'stand' (scooter, board);
   face: extra turn if the model's nose does not point along +z; back: metres the rider sits behind the middle; hover: metres it floats above the ground */
export const MOUNTS = [
  {id: 'pelican', name: 'Pelican', icon: '🐦', cost: 0, speed: 15, len: 2.4, seat: 0.6, sit: 'astride', face: -Math.PI / 2, anim: 'flap', fly: true, snd: 'flap'},   // free for everyone, so anyone can try flying
  {id: 'pony', name: 'Pony', icon: '🐴', cost: 40, speed: 15, len: 2.1, seat: 0.66, sit: 'astride', face: 0, anim: 'gallop', snd: 'hoof'},
  {id: 'alpaca', name: 'Alpaca', icon: '🦙', cost: 60, speed: 14, len: 1.9, seat: 0.55, sit: 'astride', face: 0, back: 0.3, anim: 'gallop', snd: 'hoof'},
  {id: 'tortoise', name: 'Giant tortoise', icon: '🐢', cost: 50, speed: 12.5, len: 2.2, seat: 0.92, sit: 'kneel', face: 0, anim: 'plod', snd: 'plod'},
  {id: 'scooter', name: 'Scooter', icon: '🛴', cost: 80, speed: 16, len: 1.5, seat: 0.12, sit: 'stand', face: Math.PI, anim: 'roll', snd: 'motor'},
  {id: 'hoverboard', name: 'Hover-board', icon: '🛹', cost: 120, speed: 17, len: 1.5, seat: 1, sit: 'stand', face: 0, anim: 'hover', hover: 0.35, snd: 'hum'},
  {id: 'carpet', name: 'Magic carpet', icon: '🧞', cost: 150, speed: 16, len: 2.2, seat: 1, sit: 'kneel', face: 0, anim: 'ripple', hover: 0.5, fly: true, snd: 'wind'},
  {id: 'cloud', name: 'Cloud', icon: '☁️', cost: 200, speed: 15, len: 2.2, seat: 1, sit: 'kneel', face: 0, anim: 'puff', hover: 0.45, fly: true, snd: 'wind'},
  {id: 'dragon', name: 'Dragon', icon: '🐉', cost: 300, speed: 18, len: 3.2, seat: 0.55, sit: 'astride', face: -Math.PI / 2, anim: 'flap', fly: true, snd: 'flap'},
];
/* shape-bending animation (the models have no rig): a vertex shader moves parts of the mesh found by position.
   legs: everything below legTop (share of height) swings in a trot, diagonal pairs together, feet lift on the way forward
   wings: everything further out than wing0 (base: a fixed turn first, stroke: scales the flap) (share of half the span) turns about a line along the body at pivY (share of height)
   ripple: a wave runs nose to tail, stronger at the edges; puff: the surface breathes in and out in soft lumps */
const DEFORM = {
  pony: {mode: 2, legTop: 0.42, swing: 0.5}, alpaca: {mode: 2, legTop: 0.38, swing: 0.45}, tortoise: {mode: 2, legTop: 0.24, swing: 0.6},
  pelican: {mode: 1, wing0: 0.3, pivY: 0.62, base: -0.75, stroke: 0.75}, dragon: {mode: 1, wing0: 0.24, pivY: 0.62, stroke: 1.7},
  carpet: {mode: 3}, cloud: {mode: 4},
};
const DEFORM_GLSL = `
  {
    vec2 fw = uFwd, sd = vec2(fw.y, -fw.x);
    float al = dot(transformed.xz, fw), si = dot(transformed.xz, sd);
    if (uMode == 1) {
      float as = abs(si);
      if (as > uWing0) {
        float a = uFlap * smoothstep(uWing0, uWing0 + 0.3 * uHalfS, as), d = as - uWing0, yy = transformed.y - uPivY;
        float nd = d * cos(a) - yy * sin(a), ny = d * sin(a) + yy * cos(a);
        si = sign(si) * (uWing0 + nd); transformed.y = uPivY + ny;
      }
    } else if (uMode == 2) {
      if (transformed.y < uLegTop) {
        float w = uLegTop - transformed.y;
        float ph = uPhase + (((al > 0.0) == (si > 0.0)) ? 0.0 : 3.14159);
        al += w * sin(uSwing * sin(ph));
        transformed.y += max(0.0, cos(ph)) * uSwing * 0.3 * w;
      }
    } else if (uMode == 3) {
      float e = clamp(abs(si) / uHalfS, 0.0, 1.0), f = clamp(abs(al) / uHalfL, 0.0, 1.0);
      transformed.y += uHalfL * 0.07 * sin(al / uHalfL * 4.0 - uT * 6.0) * (0.3 + 0.7 * max(e, f));
    } else if (uMode == 4) {
      transformed += objectNormal * uHalfL * 0.035 * sin(uT * 2.2 + transformed.x * 9.0 / uHalfL + transformed.z * 7.0 / uHalfL + transformed.y * 8.0 / uHalfL);
    }
    transformed.xz = fw * al + sd * si;
  }`;
export const FREE_MOUNTS = MOUNTS.filter(m => !m.cost).map(m => m.id);
export const MOUNT_BY_ID = Object.fromEntries(MOUNTS.map(m => [m.id, m]));
const KEY = 'gq.w3d.mounts';

/* what you own and what you last rode: {own: Set, on: id | null} */
export function loadMounts() {
  let s = null; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  const own = new Set(Array.isArray(s && s.own) ? s.own.filter(id => MOUNT_BY_ID[id]) : []);
  FREE_MOUNTS.forEach(id => own.add(id));   // the pelican is yours from the start; everything else (the hover-board too) is locked until bought
  return {own, on: s && own.has(s.on) ? s.on : null};
}
export function saveMounts(m) { try { localStorage.setItem(KEY, JSON.stringify({own: [...m.own], on: m.on})); } catch (e) {} }

/* a mount ready to ride: resolves to {group, def, seatY, update(dt, speed, air, t)} or null if the model failed to load.
   group sits at the rider's feet position; seatY is how high the rider's feet go */
export async function makeMount(id) {
  const def = MOUNT_BY_ID[id]; if (!def) return null;
  const name = 'mount-' + id, src = await loadProp(name);
  if (!src) return null;
  const mesh = propMesh(name); if (!mesh) return null;
  // give this mount its own copy of the materials with the bending shader (geometry stays shared)
  const D = DEFORM[id], U = {uT: {value: 0}, uFlap: {value: 0}, uSwing: {value: 0}, uPhase: {value: 0}};
  if (D) {
    const nose = new THREE.Vector2(-Math.sin(def.face), Math.cos(def.face));   // the nose in the model's own space (face turns the model)
    const alongX = Math.abs(nose.x) > 0.5, halfL = (alongX ? src.size.x : src.size.z) / 2, halfS = (alongX ? src.size.z : src.size.x) / 2;
    Object.assign(U, {uMode: {value: D.mode}, uFwd: {value: nose}, uHalfS: {value: halfS}, uHalfL: {value: halfL},
      uWing0: {value: (D.wing0 || 0) * halfS}, uPivY: {value: (D.pivY || 0) * src.size.y}, uLegTop: {value: (D.legTop || 0) * src.size.y}});
    mesh.traverse(o => {
      if (!o.isMesh) return;
      const m = o.material.clone();
      m.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, U);
        sh.vertexShader = 'uniform float uT, uFlap, uSwing, uPhase, uHalfS, uHalfL, uWing0, uPivY, uLegTop; uniform int uMode; uniform vec2 uFwd;\n' +
          sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + DEFORM_GLSL);
      };
      m.customProgramCacheKey = () => 'gq-mount-deform';
      o.material = m;
    });
  }
  const s = def.len / Math.max(src.size.x, src.size.z, 0.01);   // longest side across the ground = len
  mesh.scale.setScalar(s); mesh.rotation.y = def.face; mesh.position.z = def.back || 0;   // back: slide the model forward so the rider sits further back
  const h = src.size.y * s, body = new THREE.Group(); body.add(mesh);
  const group = new THREE.Group(); group.add(body);
  const hover = def.hover || 0, seatY = hover + h * def.seat;
  body.position.y = hover;
  let ph = 0, flapPh = 0, flapAmp = 0, lastCos = 1;
  /* climb: m/s up (for flapping harder); returns true on each wing downstroke, so main.js can play the wingbeat in time */
  function update(dt, speed, air, t, climb = 0) {
    const mv = Math.min(1, speed / def.speed);
    ph += dt * (2 + mv * 9);
    let beat = false;
    if (D) {
      U.uT.value = t;
      if (D.mode === 2) { U.uPhase.value = ph; U.uSwing.value = D.swing * mv; }
      if (D.mode === 1) {   // big fast strokes while climbing, slow lazy ones while gliding, a gentle stir on the ground
        const up = air && climb > 0.5, hz = up ? (id === 'pelican' ? 2.4 : 1.8) : air ? 0.9 : 0.6;
        const amp = up ? 0.6 : air ? 0.22 + 0.15 * mv : 0.08 + 0.15 * mv;
        flapAmp += (amp - flapAmp) * Math.min(1, dt * 4); flapPh += dt * hz * Math.PI * 2;
        U.uFlap.value = (D.base || 0) + flapAmp * (D.stroke || 1) * Math.sin(flapPh);   // base: the pelican's wings stand up in a V as made, so they are first lowered to level, then flap about that
        const c = Math.cos(flapPh); if (lastCos > 0 && c <= 0 && flapAmp > 0.15) beat = true; lastCos = c;   // wings at the top: the downstroke starts
      }
    }
    body.rotation.set(0, 0, 0); body.position.y = hover;
    switch (def.anim) {
      case 'gallop': body.position.y += Math.abs(Math.sin(ph)) * 0.12 * mv; body.rotation.x = Math.sin(ph * 2) * 0.05 * mv; break;
      case 'plod': body.rotation.z = Math.sin(ph * 0.6) * 0.04 * mv; body.position.y += Math.abs(Math.sin(ph * 0.6)) * 0.04 * mv; break;
      case 'roll': body.rotation.z = Math.sin(t * 1.3) * 0.02; break;
      case 'hover': body.position.y += Math.sin(t * 3) * 0.06; body.rotation.x = -0.06 * mv; body.rotation.z = Math.sin(t * 2.1) * 0.04; break;
      case 'ripple': body.position.y += Math.sin(t * 2.2) * 0.08; body.rotation.x = Math.sin(t * 3.1) * 0.05 - 0.05 * mv; body.rotation.z = Math.sin(t * 1.7) * 0.05; break;
      case 'puff': body.position.y += Math.sin(t * 1.6) * 0.1; body.scale.setScalar(1 + Math.sin(t * 2.4) * 0.025); break;
      case 'flap': body.position.y += (air ? -Math.sin(flapPh) * 0.12 * flapAmp / 0.6 : 0) + Math.sin(t * 1.1) * (air ? 0.12 : 0.02); body.rotation.x = air ? -0.12 * mv - 0.08 * Math.min(1, Math.max(0, climb) / 6) : Math.sin(ph * 2) * 0.03 * mv; body.rotation.z = air ? Math.sin(t * 0.8) * 0.06 : 0; break;   // rises a little on each downstroke, banks gently
    }
    return beat;
  }
  return {group, def, seatY, body, update};
}

/* the rider's pose channels (the same channels as poses.js) for each way of sitting */
export function ridePose(def, t, c) {
  if (def.sit === 'astride') {
    c.legL.out = 0.55; c.legR.out = 0.55; c.legL.fwd = 0.9; c.legR.fwd = 0.9; c.legL.knee = 1.2; c.legR.knee = 1.2;
    c.armL.fwd = 1.0; c.armR.fwd = 1.0; c.armL.bend = 0.9; c.armR.bend = 0.9; c.lean = 0.12; c.y = -0.55;
  } else if (def.sit === 'kneel') {
    c.legL.fwd = 1.35; c.legR.fwd = 1.35; c.legL.out = 0.75; c.legR.out = 0.75; c.legL.knee = 1.9; c.legR.knee = 1.9;
    c.armL.out = 0.45; c.armR.out = 0.45; c.armL.fwd = 0.55; c.armR.fwd = 0.55; c.armL.bend = 0.7; c.armR.bend = 0.7; c.y = -0.62;
  } else {   // standing on a scooter or board: knees soft, arms out for balance (or on the handlebar)
    c.legL.knee = 0.25; c.legR.knee = 0.25; c.legL.fwd = 0.15; c.legR.fwd = 0.1; c.y = -0.06; c.lean = 0.08;
    if (def.id === 'scooter') { c.armL.fwd = 1.2; c.armR.fwd = 1.2; c.armL.bend = 0.6; c.armR.bend = 0.6; }
    else { c.armL.out = 0.9 + Math.sin(t * 2) * 0.08; c.armR.out = 0.9 - Math.sin(t * 2) * 0.08; c.turnHead = 0; }
  }
  return c;
}
export const mountModel = id => A['mount-' + id] || null;
