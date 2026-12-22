// Look 2 (December 2026): everything the render look adds on top of the lights in stage.js. Numbers live in quality.js `look2`.
//   1. materials: every set material gets broken-up colour/roughness and falls off behind the subject; every character/prop material gets
//      a camera-relative rim light, a soft face fill and a highlight shoulder (a face can never clip to white and never blooms)
//   2. shadows: contact-hardening soft shadows (sharp at the feet, soft further away) instead of a hard-edged 2048 map
//   3. moonlight that enters through the set's own window (panes on the floor) instead of through the wall
//   4. depth of field that reads the AO pass's depth buffer (one scene render less) and keeps the sharp subject from bleeding into the blur
//   5. one finishing pass: tone curve, grade, vignette, sharpen for the phone, dither against banding
import * as THREE from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { QUALITY as Q } from '../quality.js';
const L = Q.look2;

// ---------- 1. materials ----------
const U = { lkFocus: { value: 2 }, lkDim: { value: new THREE.Vector3() }, lkDimTint: { value: new THREE.Color() }, lkRim: { value: new THREE.Color() }, lkRimDir: { value: new THREE.Vector2(-0.6, 0.8) },
  lkRim2: { value: new THREE.Color() }, lkFill: { value: new THREE.Color() }, lkShoulder: { value: new THREE.Vector2(0.6, 0.35) }, lkCeil: { value: 0 }, lkVar: { value: 0 } };
const NOISE = `
  float lkH(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float lkN(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(lkH(i), lkH(i + vec3(1,0,0)), f.x), mix(lkH(i + vec3(0,1,0)), lkH(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(lkH(i + vec3(0,0,1)), lkH(i + vec3(1,0,1)), f.x), mix(lkH(i + vec3(0,1,1)), lkH(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
const VERT = `
  { vec4 lp = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    lp = instanceMatrix * lp;
  #endif
    vLk = (modelMatrix * lp).xyz; }`;
const SET_COLOR = `
  float lkA = lkN(vLk * 1.7) - 0.5, lkB = lkN(vLk * 11.0) - 0.5;
  diffuseColor.rgb *= 1.0 + lkVar * (lkA * 0.9 + lkB * 0.35);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.03, 1.0, 0.95), lkA * 2.0 * lkVar);`;
const SET_OUT = `
  { vec3 em = totalEmissiveRadiance, c = outgoingLight - em;
    c *= 1.0 - lkCeil * smoothstep(1.1, 2.7, vLk.y);
    float k = lkDim.x * smoothstep(lkDim.y, lkDim.z, vViewPosition.z - lkFocus);
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = mix(c, mix(vec3(l), c, 0.8) * lkDimTint, k);
    outgoingLight = c + em; }`;
const HERO_OUT = `
  { vec3 em = totalEmissiveRadiance, c = (outgoingLight - em) * LK_LIT, lkV = normalize(vViewPosition);
    float nv = clamp(dot(normal, lkV), 0.0, 1.0), fr = 1.0 - nv; fr *= fr; fr *= fr; fr *= LK_RIM;                        // 4th power: rounded edges light up, a flat side turned away does not
    float side = dot(normal.xy, lkRimDir);
    vec3 body = diffuseColor.rgb * 0.8 + LK_BASE;
    c += diffuseColor.rgb * lkFill * (0.62 + 0.38 * dot(normal, vec3(0.30, 0.45, 0.84)));
    c += body * lkRim * fr * smoothstep(-0.1, 0.75, side) + body * lkRim2 * fr * smoothstep(0.0, 0.8, -side);
    float m = max(c.r, max(c.g, c.b)), t = lkShoulder.x, w = lkShoulder.y;
    if (m > t) c *= (t + w * (1.0 - exp(-(m - t) / w))) / m;
    outgoingLight = c + em; }`;
function patch(m, kind) {
  const calm = kind === 'set' ? L.calm[m.name] : null;     // loud patterns (the plaid rug) are quietened: they pull the eye off the faces and turn to mush in the upload
  const screen = !!m.emissiveMap && m.emissiveIntensity > 0;      // a glowing phone/tablet/TV: no rim, little room light. (stage.label signs have an emissive map too, at 0: they are lit like paper)
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
  m.onBeforeCompile = function (s, r) {
    prev?.call(this, s, r); Object.assign(s.uniforms, U);
    const uni = `uniform float lkFocus, lkCeil, lkVar; uniform vec3 lkDim, lkDimTint, lkRim, lkRim2, lkFill; uniform vec2 lkRimDir, lkShoulder; varying vec3 vLk;`;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLk;').replace('#include <project_vertex>', '#include <project_vertex>' + VERT);
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\n' + uni + (kind === 'set' ? NOISE : `\n#define LK_RIM ${kind === 'hero' ? '1.0' : screen ? '0.0' : '0.4'}\n#define LK_LIT ${screen ? '0.4' : '1.0'}\n#define LK_BASE ${m.transparent && m.map ? '0.0' : '0.06'}\n`));
    if (kind === 'set') f = f.replace('#include <color_fragment>', '#include <color_fragment>' + SET_COLOR + (calm ? `\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${new THREE.Color(calm.color).toArray().map(v => v.toFixed(4)).join(', ')}), ${calm.k.toFixed(2)});` : ''))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor + lkVar * (lkA * 1.6 + lkB * 0.8), 0.08, 1.0);');
    s.fragmentShader = f.replace('#include <opaque_fragment>', (kind === 'set' ? SET_OUT : HERO_OUT) + '\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = function () { return 'look2-' + kind + (calm ? m.name : '') + (screen ? 'e' : '') + (m.transparent && m.map ? 'd' : '') + (prevKey ? prevKey.call(this) : ''); };
  m.needsUpdate = true;
}
const _s = new THREE.Sphere(), _c = new THREE.Vector3(), _p = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Vector3();
// Finds materials that are new since the last frame. Children of a set root are "set"; characters and library creatures are "hero", everything else is a "prop" (weaker rim),
// except very large meshes (a backdrop or wall an episode built in code), which behave like the set.
function patchScene(stage, seen) {
  const actors = new Set([...Object.values(stage.chars).map(c => c.group), ...Object.values(stage.lib ?? {})]);
  const walk = (o, set, actor) => {
    set ||= stage._setRoots.has(o); actor ||= actors.has(o);
    if (o.isMesh) for (const m of [].concat(o.material)) {
      if (!m?.isMeshStandardMaterial || seen.has(m)) continue;
      if (o.name === 'FaceDecal') o.receiveShadow = true;        // the drawn face used to ignore shadows: eyes glowed blue on a shaded head
      seen.add(m); if (m.blending === THREE.AdditiveBlending) continue;
      let kind = set ? 'set' : actor ? 'hero' : 'prop';
      if (!set) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); _s.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); if (_s.radius > 0.9) kind = 'set'; }
      patch(m, kind);
    }
    for (const c of o.children) walk(c, set, actor);
  };
  walk(stage.scene, false, false);
}

// ---------- 2. soft shadows (replaces three's PCFSoft filter; a negative radius marks a perspective/spot map with near 0.5, far 9) ----------
const PCSS = `
      float lkAng = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
      bool lkP = shadowRadius < 0.0; float lkR = abs(shadowRadius) > 0.9 ? LK_DEFAULT : abs(shadowRadius), lkZ = shadowCoord.z, lkSum = 0.0, lkCnt = 0.0;
      #define LKZ(d) (lkP ? 4.5 / (9.0 - (d) * 8.5) : (d))
      float lkRec = LKZ(lkZ);
      for (int i = 0; i < 8; i++) { float r = sqrt((float(i) + 0.5) / 8.0), a = float(i) * 2.3999632 + lkAng;
        float d = unpackRGBAToDepth(texture2D(shadowMap, shadowCoord.xy + r * lkR * LK_SEARCH * vec2(cos(a), sin(a)))); if (d < lkZ) { lkSum += LKZ(d); lkCnt += 1.0; } }
      if (lkCnt > 0.0) {
        float zb = lkSum / lkCnt, pen = lkR * clamp(lkP ? (lkRec - zb) / zb * 2.2 : (lkRec - zb) * LK_ORTHO, 0.05, 1.0);
        float s = 0.0;
        for (int i = 0; i < LK_TAPS; i++) { float r = sqrt((float(i) + 0.5) / float(LK_TAPS)), a = float(i) * 2.3999632 + lkAng;
          s += texture2DCompare(shadowMap, shadowCoord.xy + r * pen * vec2(cos(a), sin(a)), lkZ - pen * LK_SLOPE); }
        shadow = s / float(LK_TAPS);
      }`;
export function installSoftShadows() {
  const C = THREE.ShaderChunk, src = C.shadowmap_pars_fragment; if (src.includes('LK_TAPS')) return;
  const a = src.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'), b = src.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', a);
  if (a < 0 || b < 0) { console.warn('look2: shadow chunk changed in this three.js version, keeping the stock filter'); return; }
  const D = `#define LK_DEFAULT ${L.shadow.sun.toFixed(4)}   // lights a location or episode adds without a radius of their own\n#define LK_TAPS ${L.shadow.taps}\n#define LK_SEARCH 0.7\n#define LK_ORTHO ${L.shadow.ortho.toFixed(1)}\n#define LK_SLOPE ${L.shadow.slope.toFixed(3)}\n`;
  C.shadowmap_pars_fragment = D + src.slice(0, a) + '#elif defined( SHADOWMAP_TYPE_PCF_SOFT )\n' + PCSS + '\n\t\t' + src.slice(b);
}

// ---------- 3. moonlight through the window ----------
// Shadow-only boards behind the back wall with a hole where the set's window is, so the moon (stage.rim) draws window panes on the floor.
function windowGobo(root) {
  let glass = null; root.traverse(o => { if (o.isMesh && /^(MoonGlass|\w*Win_Sky)/.test(o.name)) glass ||= o; });
  const g = new THREE.Group(); g.name = 'MoonGobo';
  const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), z0 = glass ? new THREE.Box3().setFromObject(glass) : null;
  const add = (x0, x1, y0, y1, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, 0.02), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); m.castShadow = true; m.name = 'WallMoonGobo'; g.add(m); };
  if (!z0) { add(-9, 9, -3, 9, -4); return g; }
  const { min: a, max: b } = z0, z = a.z - 0.22, cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2, dx = L.moon.dir[0] / L.moon.dir[2] * 0.22, dy = L.moon.dir[1] / L.moon.dir[2] * 0.22;   // hole shifted along the beam so it lines up with the glass
  const x0 = a.x - dx, x1 = b.x - dx, y0 = a.y - dy, y1 = b.y - dy, mx = cx - dx, my = cy - dy;
  add(-9, x0, -3, 9, z); add(x1, 9, -3, 9, z); add(x0, x1, y1, 9, z); add(x0, x1, -3, y0, z);
  add(mx - 0.03, mx + 0.03, y0, y1, z); add(x0, x1, my - 0.03, my + 0.03, z);
  g.userData.win = { min: a.clone(), max: b.clone() }; return g;
}
// a faint beam of light in the air between the window and the floor patch
function windowBeam(win) {
  const d = new THREE.Vector3(...L.moon.dir), k = -win.max.y / d.y, z = win.max.z + 0.03, P = (x, y, t) => [x + d.x * t, y + d.y * t, z + d.z * t], g = new THREE.BufferGeometry(), v = [], a = [], N = 10;
  for (let i = 0; i < N; i++) { const y = win.min.y + (win.max.y - win.min.y) * (i + 0.5) / N, q = [[win.min.x, 0], [win.max.x, 0], [win.max.x, 1], [win.min.x, 1]].map(([x, t]) => [P(x, y, t * k * y / win.max.y), t, x === win.min.x ? 0 : 1]);
    for (const j of [0, 1, 2, 0, 2, 3]) { v.push(...q[j][0]); a.push(q[j][1], q[j][2]); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('lt', new THREE.Float32BufferAttribute(a, 2));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { col: { value: new THREE.Color(L.moon.color) }, k: { value: 0 } },
    vertexShader: 'attribute vec2 lt; varying vec2 v; void main(){ v = lt; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 col; uniform float k; varying vec2 v; void main(){ float e = smoothstep(0.0, 0.18, v.y) * smoothstep(1.0, 0.82, v.y); gl_FragColor = vec4(col * k * e * pow(1.0 - v.x, 1.4) / ${N}.0, 1.0); }` });
  const o = new THREE.Mesh(g, m); o.name = 'MoonBeam'; o.raycast = () => {}; return o;
}

// ---------- 4 + 5. post ----------
const quadVert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const DofShader = {
  uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, focus: { value: 2 }, near: { value: 0.05 }, far: { value: 40 }, aperture: { value: 0 }, maxR: { value: 0 }, dead: { value: new THREE.Vector2(0.25, 0.3) }, res: { value: new THREE.Vector2() } },
  vertexShader: quadVert,
  fragmentShader: `uniform sampler2D tDiffuse, tDepth; uniform float focus, near, far, aperture, maxR; uniform vec2 dead, res; varying vec2 vUv;
    bool bad(float x){ return (floatBitsToUint(x) & 0x7f800000u) == 0x7f800000u; }          // NaN or infinite, read from the bits: a plain comparison gets optimised away
    float Z(vec2 uv){ float d = texture2D(tDepth, uv).x; return near * far / (far - d * (far - near)); }
    float coc(float z){ float e = z > focus ? max(0.0, z - focus - dead.y) : -max(0.0, focus - z - dead.x); return clamp(aperture * e / (z * focus), -maxR * 0.3, maxR); }   // thin lens: closer focus = more blur; a small zone around the subject stays sharp
    void main(){
      float ja = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), z = Z(vUv), c = coc(z), R = abs(c); vec4 base = texture2D(tDiffuse, vUv);
      if (R * res.y < 0.6) { gl_FragColor = base; return; }
      bool ok = !bad(base.r + base.g + base.b); vec3 s = ok ? clamp(base.rgb, 0.0, 200.0) : vec3(0.0); float w = ok ? 1.0 : 1e-4;
      for (int i = 1; i < 64; i++) { float r = sqrt(float(i) / 63.0), a = float(i) * 2.3999632 + ja; vec2 uv = vUv + r * R * vec2(cos(a) * res.y / res.x, sin(a));
        float zs = Z(uv), cs = abs(coc(zs)); float k = zs < z - 0.12 ? smoothstep(r * R * 0.5, r * R, cs) : 1.0;            // the sharp subject in front never smears into the background
        vec3 q = texture2D(tDiffuse, uv).rgb; if (bad(q.r + q.g + q.b)) continue;            // a broken pixel (NaN or infinite highlight) would otherwise be smeared into a white disc for one frame
        s += clamp(q, 0.0, 6.0) * k; w += k; }
      gl_FragColor = vec4(s / w, 1.0);
    }`,
};
const FinishShader = {
  defines: {},
  uniforms: { tDiffuse: { value: null }, exposure: { value: 1 }, warmth: { value: 0 }, saturation: { value: 1 }, contrast: { value: 1 }, lift: { value: 0 }, vignette: { value: 0 }, softness: { value: 0.6 }, hue: { value: 0.4 }, sharpen: { value: 0.2 }, res: { value: new THREE.Vector2() },
    shadowTint: { value: new THREE.Vector3() }, lightTint: { value: new THREE.Vector3() } },
  vertexShader: quadVert,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float exposure, warmth, saturation, contrast, lift, vignette, softness, hue, sharpen; uniform vec2 res; uniform vec3 shadowTint, lightTint; varying vec2 vUv;
    vec3 fit(vec3 v){ return (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081); }
    vec3 aces(vec3 c){ const mat3 A = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777), B = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
      return clamp(B * fit(A * c), 0.0, 1.0); }
    vec3 tone(vec3 c){ c *= exposure / 0.6; vec3 a = aces(c);
      float m = max(c.r, max(c.g, c.b)) + 1e-5; vec3 h = (c / m) * aces(vec3(m)).g; float d = smoothstep(0.7, 5.0, m); h = mix(h, vec3(max(h.r, max(h.g, h.b))), d * 0.8);     // hue-true version: orange stays orange instead of turning yellow
      return mix(a, h, hue); }
    vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
    void main(){
      vec2 px = 1.0 / res; vec3 c = tone(texture2D(tDiffuse, vUv).rgb);
      vec3 n = tone(texture2D(tDiffuse, vUv + vec2(px.x, 0.0)).rgb), s = tone(texture2D(tDiffuse, vUv - vec2(px.x, 0.0)).rgb), e = tone(texture2D(tDiffuse, vUv + vec2(0.0, px.y)).rgb), w = tone(texture2D(tDiffuse, vUv - vec2(0.0, px.y)).rgb);
      vec3 lo = min(c, min(min(n, s), min(e, w))), hi = max(c, max(max(n, s), max(e, w)));
      c = srgb(clamp(c + (c - (n + s + e + w) * 0.25) * sharpen, lo, hi));                                                  // sharpen without halos (clamped to the neighbours)
      c += lift * (1.0 - c);
      c *= vec3(1.0 + warmth, 1.0 + warmth * 0.3, 1.0 - warmth * 0.9);
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, saturation);
      c = mix(c, c * c * (3.0 - 2.0 * c), contrast);                                                                       // S-curve: 0 = none
      c += lightTint * smoothstep(0.45, 1.0, l) + shadowTint * (1.0 - smoothstep(0.0, 0.45, l));
      vec2 q = (vUv - vec2(0.5, 0.56)) * vec2(0.9, 1.0); c *= 1.0 - vignette * smoothstep(0.62 - softness * 0.45, 0.72, length(q));
      vec2 fc = gl_FragCoord.xy; float r1 = fract(52.9829189 * fract(dot(fc, vec2(0.06711056, 0.00583715)))), r2 = fract(52.9829189 * fract(dot(fc + 5.588238, vec2(0.06711056, 0.00583715))));
      gl_FragColor = vec4(clamp(c + (r1 + r2 - 1.0) * 1.0 / 255.0, 0.0, 1.0), 1.0);                                          // dither: dark walls keep a smooth gradient through H.264
    }`,
};
export const makeDof = gtao => { const p = new ShaderPass(DofShader); p.uniforms.tDepth.value = gtao.depthTexture; p.uniforms.res.value.set(Q.width, Q.height); return p; };
export const makeFinish = () => { const p = new ShaderPass(FinishShader); p.uniforms.res.value.set(Q.width, Q.height); return p; };

// ---------- wiring ----------
export class Look2 {
  constructor(stage) {
    this.stage = stage; this.seen = new WeakSet(); this.gobos = new Map(); stage._setRoots = new Set(); stage.lookU = U;
    // a shader that does not compile would silently drop a character from the picture: stop the render instead
    stage.renderer.debug.onShaderError = (gl, prog, vs, fs) => { throw new Error('look2 shader error: ' + (gl.getShaderInfoLog(fs) || gl.getShaderInfoLog(vs) || gl.getProgramInfoLog(prog))); };
    this.halfAO();
    // transparent glows, smoke, water and beams must not write into the AO/focus depth
    const g = stage.gtao, ov = g.overrideVisibility.bind(g), re = g.restoreVisibility.bind(g); let hid = [];
    g.overrideVisibility = () => { ov(); hid = []; stage.scene.traverseVisible(o => { const m = o.material; if (o.isMesh && m && !Array.isArray(m) && (m.blending === THREE.AdditiveBlending || (m.transparent && !m.depthWrite))) hid.push(o); }); for (const o of hid) o.visible = false; };
    g.restoreVisibility = () => { for (const o of hid) o.visible = true; re(); };
  }
  // AO is a soft effect: working it out at half size costs a quarter and looks the same. Its depth/normal pictures stay full size (the DOF uses them).
  halfAO() {
    const g = this.stage.gtao, w = Q.width / 2, h = Q.height / 2;
    g.gtaoRenderTarget.setSize(w, h); g.pdRenderTarget.setSize(w, h); g.gtaoMaterial.uniforms.resolution.value.set(w, h); g.pdMaterial.uniforms.resolution.value.set(w, h); g.pdMaterial.uniforms.radius.value = 7;
    // blow it back up edge by edge: only half-size samples at the same depth count, so no dark fuzz leaks across an outline
    const m = g.blendMaterial; Object.assign(m.uniforms, { tDepth: { value: g.depthTexture }, half2: { value: new THREE.Vector2(w, h) }, nf: { value: new THREE.Vector2(this.stage.camera.near, this.stage.camera.far) } });
    m.fragmentShader = `uniform float intensity; uniform sampler2D tDiffuse, tDepth; uniform vec2 half2, nf; varying vec2 vUv;
      float Z(vec2 uv){ return nf.x * nf.y / (nf.y - texture2D(tDepth, uv).x * (nf.y - nf.x)); }
      void main(){ vec2 p = vUv * half2 - 0.5, i = floor(p), f = p - i; float z = Z(vUv), s = 0.0, w = 1e-4 ; s = w;
        for (int k = 0; k < 4; k++) { vec2 o = vec2(float(k == 1 || k == 3), float(k >= 2)), uv = (i + o + 0.5) / half2; float b = (o.x > 0.5 ? f.x : 1.0 - f.x) * (o.y > 0.5 ? f.y : 1.0 - f.y) + 0.02;
          b *= exp(-abs(Z(uv) - z) / (0.015 * z)); s += b * texture2D(tDiffuse, uv).r; w += b; }
        gl_FragColor = vec4(vec3(mix(1.0, s / w, intensity)), 1.0); }`; m.needsUpdate = true;
  }
  // Sharp zone [metres before, metres behind the focus point]. It grows to include the nearest face that looks at the camera, so a shot whose
  // focus is a prop, a floor point or the other character never leaves the acting face soft. Every weight fades, so focus never pops.
  sharpZone(focusDist) {
    const s = this.stage, cam = s.camera, [a, b] = L.dof.dead, out = [a, b], fade = (x, x0, x1) => { const k = Math.min(1, Math.max(0, (x - x0) / (x1 - x0))); return k * k * (3 - 2 * k); };
    let gapF = 9, gapB = 9; cam.getWorldPosition(_c);
    for (const c of Object.values(s.chars)) {
      if (!c.group.visible || !c.head) continue;
      c.head.getWorldPosition(_p); _p.y += c.headH * c.scale * 0.5; c.head.getWorldDirection(_d); _q.copy(_c).sub(_p); const dist = _q.length(), facing = _d.dot(_q.divideScalar(dist)); _q.copy(_p).project(cam);
      if (_q.z > 1) continue;
      const w = fade(facing, -0.1, 0.35) * fade(-Math.max(Math.abs(_q.x), Math.abs(_q.y)), -1.15, -0.85), g = dist - focusDist, e = Math.abs(g) + (1 - w) * 3;
      if (g < 0) gapF = Math.min(gapF, e); else gapB = Math.min(gapB, e);
    }
    out[0] = Math.max(a, (gapF + 0.2) * (1 - fade(gapF, 1.2, 2.0))); out[1] = Math.max(b, (gapB + 0.2) * (1 - fade(gapB, 1.2, 2.0)));
    return out;
  }
  // which preset the current picture uses: a daylight set, or an indoor/night one
  get mode() { const s = this.stage; return s.day || s.townSun?.visible ? 'day' : 'night'; }
  // the gobo and beam only exist while a frame is drawn: the framing lint and the overlap check never see them
  after() { for (const g of this.gobos.values()) g.visible = false; }
  before(focusDist) {
    const s = this.stage, m = L[this.mode], night = this.mode === 'night', lit = s.lit ?? 0;
    s._setRoots.add(s.room); for (const l of Object.values(s.locs ?? {})) s._setRoots.add(l.root);
    s.scene.updateMatrixWorld(); patchScene(s, this.seen);
    U.lkFocus.value = focusDist; U.lkDim.value.set(m.behind.dim * (s.look2?.behind ?? 1), m.behind.from, m.behind.to); U.lkDimTint.value.set(m.behind.tint).multiplyScalar(1 - m.behind.dim);
    const h = s.look2?.hero ?? 1;
    U.lkRim.value.set(m.rim.color).multiplyScalar(m.rim.intensity * h); U.lkRim2.value.set(m.rim2.color).multiplyScalar(m.rim2.intensity * h); U.lkRimDir.value.set(...m.rim.dir).normalize();
    U.lkFill.value.set(m.fill.color).multiplyScalar(m.fill.intensity * h); U.lkShoulder.value.set(...m.shoulder); U.lkCeil.value = m.ceilingFalloff * (1 - 0.6 * lit); U.lkVar.value = m.variation;
    // moon through this set's window
    if (!s.day) {
      const root = s.loc?.root ?? s.room;
      if (!this.gobos.has(root)) { const g = windowGobo(root); if (g.userData.win) { g.userData.beam = windowBeam(g.userData.win); g.add(g.userData.beam); } this.gobos.set(root, g); s.scene.add(g); }
      for (const [r, g] of this.gobos) { g.visible = r === root && s.rim.intensity > 0.01; const b = g.userData.beam; if (b) b.material.uniforms.k.value = L.moon.beam * s.rim.intensity * (1 - lit * 0.8); }
    }
  }
}
