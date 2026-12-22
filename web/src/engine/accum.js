// Soft-light renderer (Inspector Squint, 2026-12-22).  Opt-in: call softRender(stage, {...}) in an episode's setup().
// Every frame is the average of N sub-renders.  Each one moves the camera a hair inside a round lens (real depth of field), nudges the
// pixel grid (anti-aliasing) and slides every lamp inside its own size (real soft shadows).  One extra "sky" light comes from another
// direction of the dome each time, so its shadows add up to soft contact shadow in every crease.  It replaces the first pass of the
// post chain and switches the screen-space AO and blur off; bloom, tone mapping, grade and vignette stay as they are.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const disc = (u, v) => { const r = Math.sqrt(u), a = 6.28318 * v; return [r * Math.cos(a), r * Math.sin(a)]; };

export class AccumPass extends Pass {
  constructor(scene, camera, w, h, o) {
    super(); Object.assign(this, { scene, camera, w, h, needsSwap: false, ...o });
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType });
    this.sum = new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType, depthBuffer: false });
    this.add = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { t: { value: this.rt.texture }, k: { value: 1 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'uniform sampler2D t; uniform float k; varying vec2 vUv; void main(){ gl_FragColor = vec4(min(texture2D(t, vUv).rgb, vec3(12.0)) * k, 1.0); }', blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false }));
    this.out = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { t: { value: this.sum.texture } }, vertexShader: this.add.material.vertexShader, fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(t, vUv).rgb, 1.0); }', depthTest: false, depthWrite: false }));
  }
  render(r, writeBuffer, readBuffer) {
    const c = this.camera, P0 = c.projectionMatrix.clone(), p0 = c.position.clone(), N = this.samples, ac = r.autoClear;
    const right = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 1), F = this.focus, v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
    const area = this.area().filter(l => l.light.intensity > 0).map(l => ({ ...l, p: l.light.position.clone() })), d = this.dome, dI = d?.light.intensity;
    r.autoClear = true; r.setRenderTarget(this.sum); r.setClearColor(0, 1); r.clear();
    const TS = this.timeSubs; this.timeSubs = null;                                                       // motion blur (engine/vfx.js): sample i is also posed at its own moment of the shutter
    for (let i = 0; i < N; i++) {
      if (TS) { c.projectionMatrix.copy(P0); c.position.copy(p0); TS[(i * 7) % TS.length](); c.updateMatrixWorld(true); p0.copy(c.position); P0.copy(c.projectionMatrix); right.setFromMatrixColumn(c.matrixWorld, 0); up.setFromMatrixColumn(c.matrixWorld, 1); r.shadowMap.needsUpdate = true; }
      const n = i + 1, [lx, ly] = disc((i + 0.5) / N, halton(n, 2)), R = this.lens;
      c.position.copy(p0).addScaledVector(right, lx * R).addScaledVector(up, ly * R);
      c.projectionMatrix.copy(P0); const e = c.projectionMatrix.elements;                                     // off-axis: the focus plane stays still while the lens point moves
      e[8] += -P0.elements[0] * lx * R / F + (halton(n, 3) - 0.5) * 2 * 1.25 / this.w; e[9] += -P0.elements[5] * ly * R / F + (halton(n, 5) - 0.5) * 2 * 1.25 / this.h;
      c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld(true);
      area.forEach((l, k) => { const [x, y] = disc(((i * 7 + k * 3) % N + 0.5) / N, halton(n, 3 + 2 * k)); v.copy(l.light.target.position).sub(l.p).normalize();
        a.set(0, 1, 0).cross(v).normalize(); b.copy(v).cross(a); l.light.position.copy(l.p).addScaledVector(a, x * l.radius).addScaledVector(b, y * l.radius); });
      if (d) {                                                                                                // cosine-weighted dome, a different direction per sub-render
        const [x, z] = disc(((i * 5) % N + 0.5) / N, halton(n, 7)), y = Math.sqrt(Math.max(0.06, 1 - x * x - z * z)), t = d.light.target.position;
        d.light.position.set(t.x + x * 3, t.y + y * 3, t.z + z * 3); d.light.color.set(d.high).lerp(d.tmp ??= new THREE.Color(), 0); d.light.color.lerp(d.tmp.set(d.low), 1 - y);
      }
      r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, c);
      this.add.material.uniforms.k.value = 1 / N; r.autoClear = false; r.setRenderTarget(this.sum); this.add.render(r); r.autoClear = true;
    }
    for (const l of area) l.light.position.copy(l.p); if (d) d.light.intensity = dI;
    if (TS) { this.timeRestore?.(); c.updateMatrixWorld(true); p0.copy(c.position); P0.copy(c.projectionMatrix); r.shadowMap.needsUpdate = false; }
    c.position.copy(p0); c.projectionMatrix.copy(P0); c.projectionMatrixInverse.copy(P0).invert(); c.updateMatrixWorld(true);
    r.setRenderTarget(this.renderToScreen ? null : readBuffer); this.out.render(r); r.autoClear = ac;
  }
}

// area: () => [{ light, radius }]   dome: { light (DirectionalLight with target), high, low }   lens: aperture radius in metres
export function softRender(stage, { samples = 16, lens = 0.012, area = () => [], dome = null }) {
  const s = stage.composer.renderTarget1, p = new AccumPass(stage.scene, stage.camera, s.width, s.height, { samples, lens, area, dome, focus: 2 });
  stage.composer.passes[0] = p; stage.fx.ao = false; stage.fx.dof = false; stage.soft = p;
  stage.renderer.shadowMap.type = THREE.BasicShadowMap; return p;               // the average softens the shadows, so each sub-render can use the cheapest lookup
}
