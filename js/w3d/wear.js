/* Gym Quest 3D: things to wear. 100 Tripo models (wear-extra.js) in four slots: head, face, back and hand.
   Bought with Gym Quest coins in the wardrobe (a few starters are free), saved on this device in 'gq.w3d.wear.v1'
   = {own: [ids], on: {head, face, back, hand}}, and sent to other players as an array of up to four ids.
   Models load only when someone wears them. Works on both characters: the code-built avatar (kit.js: anchors on the
   head group, the waving arm and the body) and the rigged student (assets.js: the Head, RightHand and Spine02 bones). */
import * as THREE from '../../vendor/three/three.module.min.js';
import {A, loadProp, propMesh} from './assets.js';
import {WEAR} from './wear-extra.js';

export {WEAR};
export const SLOTS = [['head', '🎩 Head'], ['face', '👓 Face'], ['back', '🎒 Back'], ['hand', '✋ Hand']];
export const WEAR_BY_ID = Object.fromEntries(WEAR.map(w => [w.id, w]));
export const FREE = new Set(['cap', 'party-hat', 'round-glasses', 'backpack', 'pencil']);   // starter items, no coins needed
export const priceOf = w => FREE.has(w.id) ? 0 : w.cost;

const KEY = 'gq.w3d.wear.v1';
export function loadWear() {
  let w = null; try { w = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  const own = new Set(Array.isArray(w && w.own) ? w.own.filter(id => WEAR_BY_ID[id]) : []);
  FREE.forEach(id => own.add(id));
  const on = {}; SLOTS.forEach(([s]) => { const id = w && w.on && w.on[s]; if (WEAR_BY_ID[id] && WEAR_BY_ID[id].slot === s && own.has(id)) on[s] = id; });
  return {own, on};
}
export function saveWear(w) { try { localStorage.setItem(KEY, JSON.stringify({own: [...w.own], on: w.on})); } catch (e) {} }
/* what goes over the network: the worn ids, and back again (anything unknown is dropped) */
export const wornList = on => SLOTS.map(([s]) => on[s]).filter(Boolean);
export function cleanWorn(list) {
  const on = {}; if (!Array.isArray(list)) return on;
  list.slice(0, 4).forEach(id => { const w = typeof id === 'string' && WEAR_BY_ID[id]; if (w && !on[w.slot]) on[w.slot] = w.id; });
  return on;
}
export const wornKey = on => wornList(on).join(',');

/* where things sit, in the character's own space (y up, facing +z) */
function frame(char) {
  const u = char.userData;
  if (u.rig) {   // rigged student: measured from its bones in the rest pose
    const P = n => u.rig.rest[n].p, hb = P('Head'), he = P('head_end'), hf = P('headfront'), ch = P('Spine02');
    const R = (he.y - hb.y) / 2, cy = (he.y + hb.y) / 2;
    return {R, top: he.y + 0.02, headW: 0.6, seatY: cy - R * 0.15, headZ: hb.z, eyeY: cy - R * 0.25, faceZ: hf.z + R * 0.2, chestY: ch.y + 0.02, backZ: ch.z - 0.2, backH: 0.62, hand: P('RightHand').clone(),
      bones: {head: 'Head', face: 'Head', back: 'Spine02', hand: 'RightHand'}};
  }
  return {R: 0.4, top: 2.04, headW: 0.86, seatY: 1.74, headZ: 0, eyeY: 1.62, faceZ: 0.4, chestY: 0.98, backZ: -0.3, backH: 0.72, hand: new THREE.Vector3(0.42, 0.68, 0)};
}
/* a group on the anchor whose children are in character space (unit scale, facing +z), with its origin at `at` */
function holder(char, slot, F, at) {
  const u = char.userData, h = new THREE.Group();
  if (u.rig) {
    const r = u.rig.rest[F.bones[slot]], inner = new THREE.Group();
    inner.quaternion.copy(r.q).invert(); inner.scale.set(1 / r.s.x, 1 / r.s.y, 1 / r.s.z);
    h.position.copy(at).sub(r.p); inner.add(h); r.bone.add(inner); h.userData.wrap = inner;
  } else {
    const a = u.anchors[slot === 'face' ? 'head' : slot]; a.updateMatrix();
    const base = slot === 'head' || slot === 'face' ? new THREE.Vector3(0, 1.62, 0) : slot === 'hand' ? new THREE.Vector3(0.37, 1.18, 0) : new THREE.Vector3();
    h.position.copy(at).sub(base); a.add(h); h.userData.wrap = h;
  }
  return h;
}
/* per-item fit: w = width as a share of the head (hair included), y and x = moved up / sideways in head radii,
   h = height (back items), m = longest side (hand items), turn = extra turn when the shape-based guess is wrong */
const FIT = {
  headphones: {w: 1.25, y: -0.9}, earmuffs: {w: 1.25, y: -0.9}, 'flower-crown': {w: 0.95}, bow: {w: 0.4, x: 0.5},
  crown: {w: 0.6}, 'party-hat': {w: 0.75}, 'unicorn-horn': {w: 0.62}, 'jester-hat': {w: 1.45}, visor: {w: 1.05, y: -0.5},
  'chef-hat': {w: 0.95}, 'top-hat': {w: 0.85}, 'wizard-hat': {w: 1.15}, 'sun-hat': {w: 1.5}, 'cowboy-hat': {w: 1.4}, 'safari-hat': {w: 1.25}, cap: {w: 1.15}, 'bunny-ears': {w: 0.8}, 'cat-ears': {w: 0.9}, 'bear-ears': {w: 1.1},
  monocle: {w: 0.32, x: -0.32}, snorkel: {w: 1.15}, 'ski-goggles': {w: 1.1}, 'swim-goggles': {w: 1.05},
  'butterfly-wings': {wd: 1.5}, 'bee-wings': {wd: 1.0}, 'dragon-wings': {wd: 1.5}, 'bird-wings': {wd: 1.6, turn: Math.PI / 2},
  'red-cape': {h: 0.95}, 'star-cape': {h: 0.95}, 'pi-cape': {h: 0.95}, guitar: {h: 0.95}, skateboard: {h: 0.95}, kite: {h: 0.9}, 'balloon-pack': {h: 1.1}, 'map-tube': {h: 0.8},
  net: {m: 0.95}, 'fishing-rod': {m: 1.0}, umbrella: {m: 0.8}, wand: {m: 0.6}, racket: {m: 0.7}, balloon: {m: 0.9}, 'bubble-wand': {m: 0.6}, spyglass: {m: 0.55}
};
/* Tripo models do not all face the same way, so each item is turned from its own shape: a brim (the mass sits off
   the middle, away from the brim) goes to the front; glasses and headbands go across the face; a pack goes flat on the back */
const YAW = new Map();
function yawOf(w) {
  if (YAW.has(w.id)) return YAW.get(w.id);
  const {parts, size: S} = A[w.model]; let cx = 0, cz = 0, n = 0;
  for (const p of parts) { const a = p.geo.attributes.position; for (let i = 0; i < a.count; i += 3) { cx += a.getX(i); cz += a.getZ(i); n++; } }
  cx /= n; cz /= n;
  const across = S.x >= S.z ? 0 : Math.PI / 2, zAfter = yaw => -cx * Math.sin(yaw) + cz * Math.cos(yaw);
  let y = 0;
  if (w.slot === 'head') y = Math.hypot(cx, cz) > 0.04 * Math.max(S.x, S.z) ? -Math.atan2(-cx, -cz) : across;
  else if (w.slot === 'face') y = across + (zAfter(across) < 0 ? Math.PI : 0);
  else if (w.slot === 'back') y = across + (zAfter(across) > 0 ? Math.PI : 0);
  YAW.set(w.id, y); return y;
}
/* the model for one item, sized and placed in character space; null until its model has loaded */
function piece(w, F) {
  if (!A[w.model]) return null;
  const m = propMesh(w.model), f = FIT[w.id] || {}, g = new THREE.Group();
  m.traverse(o => { if (o.isMesh) o.castShadow = true; });
  m.rotation.y = (f.yaw != null ? f.yaw : yawOf(w)) + (f.turn || 0); g.add(m);
  const S = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());   // size after turning, before scaling
  if (w.slot === 'head') {
    const k = F.headW * (f.w || 1.05) / Math.max(S.x, S.z), H = S.y * k; m.scale.setScalar(k);
    // the head goes up into the hat: deep for a beanie, a little for a crown (f.y moves it, in head radii)
    const sink = Math.min(H * 0.5, F.R * 0.7);
    return {g, at: new THREE.Vector3((f.x || 0) * F.R, F.top - sink + (f.y || 0) * F.R, F.headZ)};
  }
  if (w.slot === 'face') {
    const k = 2 * F.R * (f.w || 0.95) / S.x; m.scale.setScalar(k);
    return {g, at: new THREE.Vector3((f.x || 0) * F.R, F.eyeY - S.y * k / 2, F.faceZ - S.z * k * 0.3)};
  }
  if (w.slot === 'back') {
    const k = f.wd ? f.wd / S.x : Math.min((f.h || F.backH) / S.y, 1.0 / S.x); m.scale.setScalar(k);
    return {g, at: new THREE.Vector3(0, F.chestY - S.y * k * (f.h ? 0.62 : 0.5), F.backZ - S.z * k / 2)};
  }
  const k = (f.m || 0.5) / Math.max(S.x, S.y, S.z); m.scale.setScalar(k);
  return {g, at: new THREE.Vector3(F.hand.x, F.hand.y - S.y * k * 0.35, F.hand.z + 0.08)};
}
/* put `on` ({slot: id}) on a character, replacing what it wore; models that are not loaded yet are fetched and added
   when they arrive (if the character still wants them) */
export function dress(char, on) {
  const u = char.userData; if (!u) return;
  const key = wornKey(on || {}); u.wearKey = key;
  (u.worn || []).forEach(h => { const w = h.userData.wrap; w.parent && w.parent.remove(w); });
  u.worn = [];
  const F = frame(char);
  for (const id of wornList(on || {})) {
    const w = WEAR_BY_ID[id], p = piece(w, F);
    if (p) { const h = holder(char, w.slot, F, p.at); h.add(p.g); u.worn.push(h); }
    else loadProp(w.model).then(r => { if (r && u.wearKey === key) dress(char, on); });
  }
}
export function wearModelReady(id) { const w = WEAR_BY_ID[id]; return !!(w && A[w.model]); }
export function preloadWear(id) { const w = WEAR_BY_ID[id]; return w ? loadProp(w.model) : Promise.resolve(null); }
