/* Gym Quest 3D: the optional "cel shaded" look.
   When it is on, the world is first drawn into an off-screen picture (colour + depth), then one full-screen pass:
   - tone maps it the usual way, then flattens the shading into a few soft cel bands (like a hand-painted cartoon)
   - makes the colours brighter and more saturated, with a little extra warmth in the highlights
   - draws dark ink outlines wherever the depth jumps (the edges of characters, buildings, trees and islands);
     far-away lines fade so the distance stays soft
   When it is off, nothing here runs and the game draws exactly as before. The choice is kept per device in
   localStorage under gq.w3d.cel. If the off-screen picture cannot be made (very old devices), the switch
   simply stays off. */

import * as THREE from '../../vendor/three/three.module.min.js';

const KEY = 'gq.w3d.cel', OLD_KEY = 'gq.w3d.anime';   // it was called the anime look until 18 Dec 2026

export function makeCelShade(renderer, scene, camera) {
  let on = false, rt = null, failed = false;
  try { const v = localStorage.getItem(KEY); on = (v == null ? localStorage.getItem(OLD_KEY) : v) === '1'; } catch (e) {}

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      tCol: {value: null}, tDep: {value: null}, px: {value: new THREE.Vector2(1, 1)},
      near: {value: camera.near}, far: {value: camera.far},
      fogNear: {value: 70}, fogFar: {value: 400}, ink: {value: new THREE.Color('#2a1d2e')},
    },
    depthTest: false, depthWrite: false,
    toneMapped: true,   // so three.js gives this shader its toneMapping() function and exposure; it is called by hand below
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D tCol, tDep; uniform vec2 px; uniform float near, far, fogNear, fogFar; uniform vec3 ink;
      varying vec2 vUv;
      float lin(vec2 uv) { float z = texture2D(tDep, uv).x * 2.0 - 1.0; return 2.0 * near * far / (far + near - z * (far - near)); }
      float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
      void main() {
        vec3 c = texture2D(tCol, vUv).rgb;
        #ifdef TONE_MAPPING
          c = toneMapping(c);
        #endif
        c = clamp(c, 0.0, 1.0);
        // cel bands: snap brightness to 4 soft steps, keep the colour
        float L = luma(c), steps = 4.0;
        float q = (floor(L * steps) + smoothstep(0.38, 0.62, fract(L * steps))) / steps;
        q = max(q, 0.12);
        c = mix(c, c * (q / max(L, 1e-3)), 0.75);
        // brighter, more saturated colours, a touch of warm light in the highlights
        float g = luma(c); c = mix(vec3(g), c, 1.38);
        c += vec3(0.035, 0.02, -0.005) * smoothstep(0.55, 0.95, g);
        // cel shadows are cool: tint the darker bands violet-blue
        c = mix(c, c * vec3(0.86, 0.9, 1.18), 1.0 - smoothstep(0.22, 0.55, q));
        // ink lines where the depth jumps (relative to distance, so lines stay even near and far)
        float d = lin(vUv);
        float dl = lin(vUv - vec2(px.x, 0.0)), dr = lin(vUv + vec2(px.x, 0.0));
        float du = lin(vUv + vec2(0.0, px.y)), dd = lin(vUv - vec2(0.0, px.y));
        float jump = max(max(abs(dl - d), abs(dr - d)), max(abs(du - d), abs(dd - d))) / d;
        float e = smoothstep(0.035, 0.09, jump);
        // a lighter second line from big colour changes (faces, clothes, signs) close to the camera
        vec3 cl = texture2D(tCol, vUv - vec2(px.x, 0.0)).rgb, cu = texture2D(tCol, vUv + vec2(0.0, px.y)).rgb;
        float ce = smoothstep(0.28, 0.5, length(texture2D(tCol, vUv).rgb - cl) + length(texture2D(tCol, vUv).rgb - cu));
        float fade = 1.0 - smoothstep(fogNear * 0.6, fogFar * 0.75, d);
        float edge = max(e, ce * 0.5 * (1.0 - smoothstep(10.0, 45.0, d))) * fade;
        c = mix(c, ink, edge * 0.85);
        gl_FragColor = linearToOutputTexel(vec4(clamp(c, 0.0, 1.0), 1.0));
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false;
  const qScene = new THREE.Scene(); qScene.add(quad);
  const qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  function target() {
    const s = renderer.getDrawingBufferSize(new THREE.Vector2()), w = s.x, h = s.y;
    if (rt && rt.width === w && rt.height === h) return rt;
    if (rt) { rt.depthTexture.dispose(); rt.dispose(); }
    const dt = new THREE.DepthTexture(w, h); dt.type = THREE.UnsignedIntType;
    rt = new THREE.WebGLRenderTarget(w, h, {type: THREE.HalfFloatType, samples: 4, depthTexture: dt});
    mat.uniforms.tCol.value = rt.texture; mat.uniforms.tDep.value = dt;
    // lines about 1.5 css pixels wide, whatever the screen's pixel ratio
    const k = Math.max(1, renderer.getPixelRatio() * 1.5); mat.uniforms.px.value.set(k / w, k / h);
    return rt;
  }

  function render() {
    if (!on || failed) { renderer.render(scene, camera); return; }
    try {
      const t = target();
      mat.uniforms.near.value = camera.near; mat.uniforms.far.value = camera.far;
      if (scene.fog) { mat.uniforms.fogNear.value = scene.fog.near; mat.uniforms.fogFar.value = scene.fog.far; }
      renderer.setRenderTarget(t); renderer.render(scene, camera);
      renderer.setRenderTarget(null); renderer.render(qScene, qCam);
    } catch (e) {
      console.warn('cel shaded look off:', e); failed = true; on = false; renderer.setRenderTarget(null); renderer.render(scene, camera);
    }
  }

  function set(v) {
    on = !!v && !failed; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {}
    if (!on && rt) { rt.depthTexture.dispose(); rt.dispose(); rt = null; }   // give the memory back
    return on;
  }

  return {render, set, get on() { return on; }};
}
