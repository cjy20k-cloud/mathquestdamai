/* Gym Quest 3D: generated 3D models (assets/models/*.glb, made with Higgsfield from concept art, textures shrunk by
   tools/shrink-glb.cjs). Every model is optional: if one fails to load, the world falls back to the shapes in kit.js.
   Props are normalised so their base sits on y = 0 and they are centred on x/z; size gives their real extent. */
import * as THREE from '../../vendor/three/three.module.min.js';
import {GLTFLoader} from '../../vendor/three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '../../vendor/three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from '../../vendor/three/addons/utils/SkeletonUtils.js';
import {litMat} from './kit.js';

export const PROPS = ['pavilion', 'pi-statue', 'pedestal', 'tree-round', 'tree-pine', 'signpost',   // island-rock and bridge are code-built now (islands.js)
  // Tripo text-to-3D (through Higgsfield), 16 Dec 2026: tool stands and the Hub's Tool Library
  'tool-kiosk', 'tool-library'];
/* home-island models: not needed to start the world, so they load afterwards (loadHomeAssets) and the island is
   redrawn when they arrive; until then its items use their code-built shapes */
export const HOME_PROPS = ['house-hut', 'house-cottage', 'house-tower', 'house-castle', 'pet-cat', 'pet-dog', 'pet-bunny', 'pet-chick',
  'home-villa', 'home-bush', 'home-fence', 'home-flowers', 'home-lamp', 'home-bench', 'home-fountain', 'home-pond',
  'sculpt-pyramid', 'sculpt-sphere', 'sculpt-icosa', 'sculpt-cubes', 'sculpt-dice', 'pet-fox'];
let homeLoad = null, homeReady = false;
export const homeAssetsReady = () => homeReady;
export function loadHomeAssets() {
  if (!homeLoad) {
    const loader = gltfLoader();
    homeLoad = Promise.all(HOME_PROPS.map(n => loader.loadAsync('assets/models/' + n + '.glb')
      .then(g => { A[n] = prepProp(g); })
      .catch(e => console.warn('model not loaded: ' + n, e && e.message)))).then(() => { homeReady = true; return A; });
  }
  return homeLoad;
}
/* one model on demand (the Tripo home items and wearables): resolves to A[name], or null if it failed to load */
const propLoads = new Map();
export const propRequested = name => propLoads.has(name);
export function loadProp(name) {
  if (A[name]) return Promise.resolve(A[name]);
  if (!propLoads.has(name)) propLoads.set(name, gltfLoader().loadAsync('assets/models/' + name + '.glb')
    .then(g => (A[name] = prepProp(g)))
    .catch(e => { console.warn('model not loaded: ' + name, e && e.message); propLoads.delete(name); return null; }));   // forget a failure so a later call tries again
  return propLoads.get(name);
}
export const CHARS = ['student-boy', 'student-girl'];
export const A = {};

export async function loadAssets(onProgress) {
  const loader = gltfLoader(), all = PROPS.concat(CHARS); let done = 0;
  await Promise.all(all.map(n => loader.loadAsync('assets/models/' + n + '.glb')
    .then(g => { A[n] = CHARS.includes(n) ? prepChar(g) : prepProp(g); })
    .catch(e => console.warn('model not loaded: ' + n, e && e.message))
    .finally(() => onProgress && onProgress(++done, all.length))));
  return A;
}

/* Tripo Studio exports are meshopt-compressed with quantized (integer) vertices */
function gltfLoader() { return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder); }
function toFloat(geo) {
  for (const k of Object.keys(geo.attributes)) {
    const a = geo.attributes[k]; if (a.array instanceof Float32Array && !a.isInterleavedBufferAttribute) continue;
    const f = new Float32Array(a.count * a.itemSize);
    for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) f[i * a.itemSize + c] = a.getComponent(i, c);
    geo.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize));
  }
  return geo;
}
function toonFrom(m) {
  return litMat({map: m.map || null, color: m.map ? 0xffffff : (m.color || 0xffffff), transparent: !!m.transparent, alphaTest: m.alphaTest || 0});
}
function prepProp(gltf) {
  const root = gltf.scene; root.updateMatrixWorld(true);
  const geos = [], mats = [];
  root.traverse(o => { if (o.isMesh) { const g = toFloat(o.geometry.clone()); g.applyMatrix4(o.matrixWorld); geos.push(g); mats.push(toonFrom(o.material)); } });
  const box = new THREE.Box3(); geos.forEach(g => { g.computeBoundingBox(); box.union(g.boundingBox); });
  const c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  geos.forEach(g => { g.translate(-c.x, -box.min.y, -c.z); g.computeVertexNormals(); });
  return {parts: geos.map((g, i) => ({geo: g, mat: mats[i]})), size};
}

/* one InstancedMesh per part of a prop. items: [{x, y, z, ry, sx, sy, sz}] (sx/sy/sz are absolute scale factors) */
export function instanceProp(name, items, opts = {}) {
  const p = A[name], grp = new THREE.Group();
  if (!p || !items.length) return grp;
  const d = new THREE.Object3D();
  p.parts.forEach(part => {
    const m = new THREE.InstancedMesh(part.geo, part.mat, items.length);
    items.forEach((it, i) => { d.position.set(it.x, it.y || 0, it.z); d.rotation.set(0, it.ry || 0, 0); d.scale.set(it.sx || 1, it.sy || it.sx || 1, it.sz || it.sx || 1); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
    m.castShadow = opts.shadow !== false; m.receiveShadow = !!opts.receive; m.frustumCulled = false; grp.add(m);
  });
  return grp;
}
/* a single placed copy */
export function propMesh(name, opts = {}) {
  const p = A[name], grp = new THREE.Group();
  if (!p) return null;
  p.parts.forEach(part => { const m = new THREE.Mesh(part.geo, part.mat); m.castShadow = opts.shadow !== false; m.receiveShadow = !!opts.receive; grp.add(m); });
  return grp;
}
/* a single copy whose texture is tinted towards `color` (amount 0-1); materials are cached per name + colour */
const TINTS = new Map();
export function tintedPropMesh(name, color, amount = 0.45, opts = {}) {
  const p = A[name]; if (!p) return null;
  if (!color || !amount) return propMesh(name, opts);
  const key = name + '|' + color + '|' + amount;
  if (!TINTS.has(key)) TINTS.set(key, p.parts.map(part => { const m = part.mat.clone(); m.color = new THREE.Color(0xffffff).lerp(new THREE.Color(color), amount); return m; }));
  const mats = TINTS.get(key), grp = new THREE.Group();
  p.parts.forEach((part, i) => { const m = new THREE.Mesh(part.geo, mats[i]); m.castShadow = opts.shadow !== false; m.receiveShadow = !!opts.receive; grp.add(m); });
  return grp;
}
/* scale factor so the prop's largest horizontal side (or its height) becomes `target` */
export const fitWidth = (name, target) => A[name] ? target / Math.max(A[name].size.x, A[name].size.z) : 1;
export const fitHeight = (name, target) => A[name] ? target / A[name].size.y : 1;

/* ---------------- rigged students with a walk cycle ---------------- */
function prepChar(gltf) {
  const root = gltf.scene; root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  root.traverse(o => { if (o.isMesh) { o.material = toonFrom(o.material); o.castShadow = true; o.frustumCulled = false; } });
  return {root, clips: gltf.animations, size, center: c, minY: box.min.y};
}
const HEIGHT = 1.9;
export function hasStudents() { return !!(A['student-boy'] && A['student-girl']); }
export function modelCharacter(sex) {
  const src = A[sex === 'F' ? 'student-girl' : 'student-boy'] || A['student-boy'] || A['student-girl'];
  if (!src) return null;
  const outer = new THREE.Group(), body = SkeletonUtils.clone(src.root), s = HEIGHT / src.size.y;
  body.scale.setScalar(s); body.position.set(-src.center.x * s, -src.minY * s, -src.center.z * s);
  outer.add(body);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.45, 20), new THREE.MeshBasicMaterial({color: 0x241d3b, transparent: true, opacity: 0.22, depthWrite: false}));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.02; outer.add(shadow);
  const mixer = new THREE.AnimationMixer(body), clip = src.clips[0];
  const walk = clip ? mixer.clipAction(clip) : null;
  if (walk) { walk.play(); walk.timeScale = 0; }
  /* rest pose of the bones that carry worn things (wear.js), in the character's own space, before any animation */
  outer.updateMatrixWorld(true); const rest = {};
  body.traverse(o => { if (o.isBone && ['Head', 'head_end', 'headfront', 'Spine02', 'RightHand'].includes(o.name)) rest[o.name] = {bone: o, p: o.getWorldPosition(new THREE.Vector3()), q: o.getWorldQuaternion(new THREE.Quaternion()), s: o.getWorldScale(new THREE.Vector3())}; });
  let hop = 0, lean = 0; const baseY = body.position.y;
  const elbows = []; body.traverse(o => { if (o.isBone && (o.name === 'LeftForeArm' || o.name === 'RightForeArm')) elbows.push([o, 1]); });
  outer.userData = {
    model: true, head: body, rig: {rest},
    animate(dt, speed, air) {
      if (!walk) return;
      const moving = speed > 0.4 && !air;
      // the clip is a walk; play it faster for running, and ease back to the first frame when standing still
      // running: a quicker cycle, a forward lean and a bounce on every stride
      walk.timeScale = moving ? Math.min(3.1, 0.5 + speed / 4.2) : 0;
      if (!moving) walk.time += (0 - walk.time) * Math.min(1, dt * 8);
      mixer.update(dt);
      hop = air ? Math.min(1, hop + dt * 6) : Math.max(0, hop - dt * 6);
      const runAmt = moving ? Math.min(1, Math.max(0, (speed - 4) / 6)) : 0;
      lean += (runAmt - lean) * Math.min(1, dt * 8);
      const dur = walk.getClip().duration || 1, stride = Math.abs(Math.sin(2 * Math.PI * walk.time / dur));
      body.rotation.x = -lean * 0.2 - hop * 0.12;   // this model leans forward with a negative x turn
      body.position.y = baseY + lean * stride * 0.1;
      for (const [b, sgn] of elbows) b.rotation.x += lean * 0.9 * sgn;   // bend the arms like a runner
    },
    wave() { body.position.y = -src.minY * s + Math.abs(Math.sin(performance.now() / 120)) * 0.12; }
  };
  return outer;
}
