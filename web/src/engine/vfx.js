// Studio VFX switches (22 Dec 2026, from the "studio-level Roblox VFX" study: research/2026-12-22-roblox-vfx in project files). All OFF by default.
//
//   1. Motion blur: every frame is the average of N renders spread over the shutter (half a frame by default, a film camera's 180 degrees).
//      Characters, props and the camera are re-posed for each sub-render, so a fast arm, a dash or a whip pan smears the way a real camera sees it.
//      Never across a cut: the sub-renders stay inside the shot. Cost: about N times the scene draw (the AO, focus, bloom and grade run once).
//   2. Film finish: fine moving grain and a light colour fringe toward the frame edges (a real lens), drawn after the grade.
//   3. Impact frame + freeze-on-hit (hit-stop): two effect kinds for `export const fx = [...]`, see fx-list.mjs:
//        { at: 'w:busted:busted', do: 'impactframe' }            2 frames: inverted, then black ink on white (mode: 'invert' | 'ink' | 'both')
//        { at: 'w:busted:busted', do: 'hitstop', dur: 0.13 }     everything freezes on that frame for 4 frames while the camera shakes, then
//                                                                 the action jumps back to the real time (the voice never stops)
//      They need no `on:`. Use them together on the one big hit of a Short, not on every beat (one impact frame per second at most).
//
// How an episode switches 1 and 2 on (shots.js):  export const vfx = { blur: 8, film: true };
// New episodes get the film finish by default (see BEFORE_VFX below); motion blur stays opt-in.
//   blur: true = 8 sub-renders, or a number (4 is a quick look, 8 the default, 12 for very fast moves); shutter: 0.5 (share of a frame).
//   film: true, or { grain: 0.035, fringe: 0.0016, impact: true }.
// For an A/B without touching the episode: page URL `&blur=8&film=1` (and `&blur=0&film=0` forces both off), or render-frames `--blur 8 --film`.
// Impact frames and hit-stop work whenever the episode lists them; `&nohit` in the URL drops both (the old picture).
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { fxList, BEFORE_VFX } from './fx-list.mjs';

const quadVert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

// ---------- 1. motion blur ----------
// Replaces the first pass (RenderPass). Each frame, main.js puts `stage.motion.frame = { subs: [pose functions], restore }` before drawing.
export class MotionPass extends Pass {
  constructor(scene, camera, w, h, samples) {
    super(); Object.assign(this, { scene, camera, needsSwap: false, samples, frame: null });
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 });
    this.sum = new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType, depthBuffer: false });
    this.add = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { t: { value: this.rt.texture }, k: { value: 1 } }, vertexShader: quadVert,
      fragmentShader: 'uniform sampler2D t; uniform float k; varying vec2 vUv; void main(){ gl_FragColor = vec4(min(texture2D(t, vUv).rgb, vec3(16.0)) * k, 1.0); }',
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false }));
    this.out = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { t: { value: this.sum.texture } }, vertexShader: quadVert,
      fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(t, vUv).rgb, 1.0); }', depthTest: false, depthWrite: false }));
  }
  setSize(w, h) { this.rt.setSize(w, h); this.sum.setSize(w, h); }
  render(r, writeBuffer, readBuffer) {
    const F = this.frame, ac = r.autoClear, sm = r.shadowMap; this.frame = null;
    if (!F || F.subs.length < 2) { r.setRenderTarget(this.renderToScreen ? null : readBuffer); r.clear(); r.render(this.scene, this.camera); return; }   // a frozen frame: one plain render
    r.autoClear = true; r.setRenderTarget(this.sum); r.setClearColor(0, 1); r.clear();
    const k = 1 / F.subs.length;
    for (const pose of F.subs) {
      pose(); this.camera.updateMatrixWorld(true); sm.needsUpdate = true;                  // shadows move with the pose (engine/fastpost.js draws them once per frame otherwise)
      r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, this.camera);
      this.add.material.uniforms.k.value = k; r.autoClear = false; r.setRenderTarget(this.sum); this.add.render(r); r.autoClear = true;
    }
    F.restore(); this.camera.updateMatrixWorld(true); sm.needsUpdate = false;            // the centre pose again: AO, focus and the effects layer use it
    r.setRenderTarget(this.renderToScreen ? null : readBuffer); this.out.render(r); r.autoClear = ac;
  }
}

// ---------- 2. film finish + 3. impact frame (one pass after the grade) ----------
const FilmShader = {
  uniforms: { tDiffuse: { value: null }, grain: { value: 0 }, fringe: { value: 0 }, seed: { value: 0 }, impact: { value: 0 }, res: { value: new THREE.Vector2(1080, 1920) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float grain, fringe, seed, impact; uniform vec2 res; varying vec2 vUv;
    float h(vec2 p){ p = fract(p * vec2(443.897, 441.423) + seed); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
    void main(){
      vec2 d = vUv - 0.5; float e = dot(d * vec2(0.5625, 1.0), d * vec2(0.5625, 1.0)) * 4.0;          // 0 in the middle, ~1 in the corners (9:16)
      vec2 o = d * fringe * e;                                                                     // lens fringe: red out, blue in, only toward the edges
      vec3 c = vec3(texture2D(tDiffuse, vUv + o).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - o).b);
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      // grain: two octaves of per-frame noise, strongest in the mid-tones (film), almost none in clean whites and deep blacks
      float n = (h(floor(gl_FragCoord.xy)) - 0.5) * 0.7 + (h(floor(gl_FragCoord.xy * 0.5) + 7.0) - 0.5) * 0.6;
      c += n * grain * (0.35 + 2.6 * l * (1.0 - l));
      if (impact > 0.5) {                                                                          // 1 = inverted, 2 = black ink on white paper
        float k = smoothstep(0.30, 0.42, l);
        c = impact < 1.5 ? vec3(1.0 - l) * vec3(1.0, 0.96, 0.92) : mix(vec3(0.02), vec3(0.98, 0.96, 0.93), k);
      }
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`,
};

const HOLD_IMPACT = 2;    // frames
export function makeVfx(stage, episode, timeline, { params = new URLSearchParams(), wide = false } = {}) {
  const fps = timeline.fps, num = (k, d) => params.has(k) ? +(params.get(k) || 1) : d;
  const E = episode.vfx ?? {}, filmDefault = !BEFORE_VFX.has(timeline.ep) && E.film === undefined;
  const film0 = E.film === true || filmDefault ? {} : E.film || null;
  const blurN = Math.round(num('blur', E.blur === true ? 8 : +E.blur || 0)), filmOn = num('film', film0 ? 1 : 0) > 0, film = { grain: 0.035, fringe: 0.0016, ...(film0 ?? {}) };
  const shutter = +(params.get('shutter') ?? E.shutter ?? 0.5);
  let hits = [];
  if (!params.has('nohit')) try { hits = fxList(episode, timeline).filter(e => e.do === 'impactframe' || e.do === 'hitstop'); } catch { hits = []; }
  const stops = hits.filter(e => e.do === 'hitstop').map(e => ({ f0: Math.round(e.t * fps), n: Math.max(1, Math.round(e.dur * fps)), amp: e.size ?? 1 }));
  const impacts = hits.filter(e => e.do === 'impactframe').map(e => ({ f0: Math.round(e.t * fps), mode: e.mode ?? 'both' }));
  if (!blurN && !filmOn && !hits.length) return null;

  let motion = null, pass = null;
  if (blurN > 1) {
    const s = stage.composer.renderTarget1;
    if (stage.soft) { stage.soft.motionSamples = true; motion = stage.soft; }              // Squint's soft renderer already averages N renders: spread those over the shutter
    else { motion = new MotionPass(stage.scene, stage.camera, s.width, s.height, blurN); stage.composer.passes[0] = motion; }
  }
  if (filmOn || impacts.length) {
    pass = new ShaderPass(FilmShader); pass.uniforms.res.value.set(stage.composer.renderTarget1.width, stage.composer.renderTarget1.height);
    pass.uniforms.grain.value = filmOn ? film.grain : 0; pass.uniforms.fringe.value = filmOn ? film.fringe * (wide ? 0.6 : 1) : 0;
    stage.composer.addPass(pass);
  }
  // hit-stop: frame f is drawn with the pose of the stop's first frame (fractional frames too, so motion-blur sub-renders freeze with it)
  const freeze = f => { for (const s of stops) if (f >= s.f0 - 0.5 && f < s.f0 + s.n - 0.5) return { f: s.f0, s, k: (f - s.f0) / s.n }; return null; };
  const impactAt = f => { for (const i of impacts) { const d = f - i.f0; if (d >= 0 && d < HOLD_IMPACT) return i.mode === 'invert' ? 1 : i.mode === 'ink' ? 2 : d === 0 ? 1 : 2; } return 0; };
  // a small, fast, decaying shake while frozen (deterministic: a pure function of the frame)
  const shake = (cam, fr) => {
    if (!fr) return; const k = 1 - fr.k, a = 0.009 * fr.s.amp * k * k, j = fr.f * 7.31 + fr.k * 40;
    cam.rotateY(Math.sin(j * 3.1) * a); cam.rotateX(Math.sin(j * 4.7 + 1.3) * a * 0.8); cam.rotateZ(Math.sin(j * 2.3 + 0.4) * a * 0.35); cam.updateMatrixWorld(true);
  };
  return {
    blur: blurN, film: filmOn, hits: hits.length, shutter,
    // main.js: pose(fr) poses fractional frame fr; info = that frame's info (shot + camera seg); lo/hi = the shot's frame window
    frame(f, pose, restore, { lo = -Infinity, hi = Infinity } = {}) {
      const fz = freeze(f);
      if (pass) { pass.uniforms.seed.value = (f * 0.6180339) % 1; pass.uniforms.impact.value = impactAt(f); }
      if (!motion) return fz;
      const N = motion === stage.soft ? motion.samples : blurN, subs = [];
      if (!fz) for (let i = 0; i < N; i++) {
        const off = ((i + 0.5) / N - 0.5) * shutter, g = Math.min(hi - 0.02, Math.max(lo + 0.02, f + off));
        subs.push(() => { pose(g); });
      }
      if (motion === stage.soft) motion.timeSubs = subs.length ? subs : null, motion.timeRestore = restore;
      else motion.frame = { subs, restore };
      return fz;
    },
    freeze, shake, impactAt,
  };
}
