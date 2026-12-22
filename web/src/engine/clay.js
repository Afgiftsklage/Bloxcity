// Matte modelling-clay surface (Inspector Squint, 2026-12-22).  Opt-in: nothing uses it unless an episode calls clayify().
//   import { clayify } from '../../web/src/engine/clay.js';
//   clayify(stage.squint.group);                 // every material whose name starts with "clay_"
// One tileable texture (soft dents, thumb prints, colour drift) is projected from three sides in the object's own space, so no UVs are
// needed and the marks stick to the character.  It bends the normal, breaks up the roughness and shifts the colour a little.
import * as THREE from 'three';

const TILE = 0.105;           // metres covered by one tile
let tex = null, tex2 = null;
// version 2 of the surface: a person's thumb on a 20 cm puppet.  Fewer, bigger prints (their ridges are still visible in a full-body shot),
// flat facets where the clay was pinched, and strokes of a modelling tool.  Used with clay(m, { v2: true, tile: 0.5, ... }).
function clayTexture2(n = 1024) {
  if (tex2) return tex2;
  let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const layer = f => { const g = Array.from({ length: f * f }, rnd), s = t => t * t * (3 - 2 * t); return (u, v) => { const x = u * f, y = v * f, i = Math.floor(x), j = Math.floor(y), a = s(x - i), b = s(y - j), at = (p, q) => g[((q % f + f) % f) * f + (p % f + f) % f]; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; }; };
  const L1 = layer(6), L2 = layer(13), L3 = layer(31), G = layer(150), C1 = layer(4), C2 = layer(11), W = layer(16), wrap = d => d - Math.round(d);
  const prints = Array.from({ length: 15 }, () => ({ x: rnd(), y: rnd(), a: rnd() * 6.283, r: 0.052 + rnd() * 0.022, cx: (rnd() - 0.5) * 0.03, k: 0.65 + rnd() * 0.35 }));
  const tools = Array.from({ length: 16 }, () => ({ x: rnd(), y: rnd(), a: rnd() * 6.283, l: 0.05 + rnd() * 0.09, w: 0.0045 + rnd() * 0.004, b: (rnd() - 0.5) * 1.6 }));
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n; let ridge = 0, dent = 0, cut = 0;
    for (const p of prints) { const dx = wrap(u - p.x), dy = wrap(v - p.y); if (Math.abs(dx) > 0.11 || Math.abs(dy) > 0.11) continue;
      const X = dx * Math.cos(p.a) + dy * Math.sin(p.a), Y = -dx * Math.sin(p.a) + dy * Math.cos(p.a), e = Math.hypot(X / p.r, Y / (p.r * 1.35)); if (e > 1.25) continue;
      dent += 0.35 * Math.exp(-(((e - 1.05) / 0.10) ** 2)) * p.k; if (e > 1) continue;
      const m = (1 - e * e) ** 0.8 * p.k, d = Math.hypot(X - p.cx, (Y + p.r * 0.35) * 0.8) + (W(u, v) - 0.5) * 0.010; ridge += Math.sin(d * 6.283 / 0.0108) * m; dent -= m * 1.3; }
    for (const p of tools) { const dx = wrap(u - p.x), dy = wrap(v - p.y), X = dx * Math.cos(p.a) + dy * Math.sin(p.a); if (Math.abs(X) > p.l) continue; const Y = -dx * Math.sin(p.a) + dy * Math.cos(p.a) - p.b * X * X, e = Y / p.w, f = Math.min(1, (p.l - Math.abs(X)) / 0.02);
      if (Math.abs(e) < 3) cut += f * (-Math.exp(-e * e) + 0.4 * Math.exp(-((Math.abs(e) - 1.7) ** 2) * 3)); }
    const i = (y * n + x) * 4, lumps = L1(u, v) * 0.45 + L2(u, v) * 0.35 + L3(u, v) * 0.20;
    data[i] = 255 * Math.min(1, Math.max(0, lumps * 0.62 + 0.24 + dent * 0.17 + cut * 0.20));
    data[i + 1] = 255 * Math.min(1, Math.max(0, 0.5 + ridge * 0.34 + (G(u, v) - 0.5) * 0.22 + cut * 0.25));
    data[i + 2] = 255 * (C1(u, v) * 0.6 + C2(u, v) * 0.4); data[i + 3] = 255;
  }
  tex2 = new THREE.DataTexture(data, n, n, THREE.RGBAFormat); tex2.wrapS = tex2.wrapT = THREE.RepeatWrapping; tex2.generateMipmaps = true;
  tex2.minFilter = THREE.LinearMipmapLinearFilter; tex2.magFilter = THREE.LinearFilter; tex2.anisotropy = 4; tex2.needsUpdate = true; return tex2;
}
function clayTexture(n = 1024) {
  if (tex) return tex;
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  // periodic value noise
  const layer = f => { const g = Array.from({ length: f * f }, rnd), s = t => t * t * (3 - 2 * t); return (u, v) => { const x = u * f, y = v * f, i = Math.floor(x), j = Math.floor(y), a = s(x - i), b = s(y - j), at = (p, q) => g[((q % f + f) % f) * f + (p % f + f) % f]; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; }; };
  const L1 = layer(5), L2 = layer(11), L3 = layer(29), G = layer(190), C1 = layer(3), C2 = layer(9), W = layer(14);
  // thumb prints: an oval of curved ridges, faded at the edge
  const prints = Array.from({ length: 9 }, () => ({ x: rnd(), y: rnd(), a: rnd() * 6.283, r: 0.085 + rnd() * 0.035, cx: (rnd() - 0.5) * 0.05, k: 0.6 + rnd() * 0.4 }));
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n; let ridge = 0, dent = 0;
    for (const p of prints) {
      let dx = u - p.x, dy = v - p.y; dx -= Math.round(dx); dy -= Math.round(dy);
      const X = dx * Math.cos(p.a) + dy * Math.sin(p.a), Y = -dx * Math.sin(p.a) + dy * Math.cos(p.a), e = Math.hypot(X / p.r, Y / (p.r * 1.35)); if (e > 1) continue;
      const m = (1 - e * e) ** 1.2 * p.k, d = Math.hypot(X - p.cx, (Y + p.r * 0.35) * 0.8) + (W(u, v) - 0.5) * 0.012;
      ridge += Math.sin(d * 6.283 / 0.0135) * m; dent -= m;
    }
    const i = (y * n + x) * 4, lumps = L1(u, v) * 0.5 + L2(u, v) * 0.32 + L3(u, v) * 0.18;
    data[i] = 255 * Math.min(1, Math.max(0, lumps * 0.8 + 0.12 + dent * 0.10));                       // R: soft dents
    data[i + 1] = 255 * Math.min(1, Math.max(0, 0.5 + ridge * 0.30 + (G(u, v) - 0.5) * 0.34));          // G: prints + grain
    data[i + 2] = 255 * (C1(u, v) * 0.6 + C2(u, v) * 0.4);                                              // B: colour drift
    data[i + 3] = 255;
  }
  tex = new THREE.DataTexture(data, n, n, THREE.RGBAFormat); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.anisotropy = 4; tex.needsUpdate = true; return tex;
}

// dents / prints in metres of relief, colour = +- share, rough = +- roughness, soft = light carried a little past the shadow edge
export function clay(m, { dents = 0.0018, prints = 0.00050, colour = 0.12, rough = 0.30, tile = TILE, soft = 0.16, v2 = false, rest = false } = {}) {      // rest: marks stick to the `restP` / `restN` attributes (a tube that is rebuilt every frame)
  if (m.userData.clay) return m; m.userData.clay = true;
  const U = { tClay: { value: v2 ? clayTexture2() : clayTexture() }, uClay: { value: new THREE.Vector4(dents, prints, colour, rough) }, uClayT: { value: new THREE.Vector2(1 / tile, soft) } };
  m.metalness = 0; m.envMapIntensity = 0.55;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vClayP, vClayN;${rest ? ' attribute vec3 restP, restN;' : ''}`).replace('#include <begin_vertex>', rest ? '#include <begin_vertex>\nvClayP = restP; vClayN = restN;' : '#include <begin_vertex>\nvClayP = position; vClayN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vClayP, vClayN; uniform sampler2D tClay; uniform vec4 uClay; uniform vec2 uClayT;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 cw = pow(abs(normalize(vClayN)), vec3(4.0)); cw /= cw.x + cw.y + cw.z; vec3 cp = vClayP * uClayT.x;
      vec3 cT = texture2D(tClay, cp.yz + 0.31).rgb * cw.x + texture2D(tClay, cp.xz + 0.67).rgb * cw.y + texture2D(tClay, cp.xy).rgb * cw.z;
      diffuseColor.rgb *= 1.0 + uClay.z * (cT.b - 0.5) * 1.6 + uClay.z * (cT.g - 0.5) * 0.45 + uClay.z * (cT.r - 0.5) * 0.5;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = clamp(roughnessFactor - uClay.w * (cT.b - 0.5) + uClay.w * 0.6 * (cT.g - 0.5), 0.45, 1.0);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float cH = cT.r * uClay.x + cT.g * uClay.y; vec2 dH = vec2(dFdx(cH), dFdy(cH))${v2 ? ' * smoothstep(0.15, 0.70, abs(dot(normal, normalize(vViewPosition))))' : ''};
        vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), R1 = cross(sy, normal), R2 = cross(normal, sx); float det = dot(sx, R1) * faceDirection;
        ${v2 ? 'vec3 cG = sign(det) * (dH.x * R1 + dH.y * R2) / max(abs(det), 1e-13); float cL = length(cG) / 0.45; normal = normalize(normal - cG / sqrt(1.0 + cL * cL));' : 'normal = normalize(abs(det) * normal - sign(det) * (dH.x * R1 + dH.y * R2));'} }`)
      .replace('#include <opaque_fragment>', `${v2 ? 'if (!(dot(abs(outgoingLight), vec3(1.0)) < 1e4)) outgoingLight = diffuseColor.rgb * 0.3;' : ''}      // one broken pixel becomes a white blob in the lens blur
      #include <opaque_fragment>`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { float fz = 1.0 - saturate(dot(normal, geometryViewDir));                       // powdery edge: clay scatters light at grazing angles instead of going black
        reflectedLight.indirectDiffuse *= 1.0 + uClayT.y * 2.2 * fz * fz; reflectedLight.directDiffuse *= 1.0 + uClayT.y * fz; }`);
  };
  m.customProgramCacheKey = () => 'clay1' + (rest ? 'r' : '') + (v2 ? 'v2' : ''); m.needsUpdate = true; return m;
}
export function clayify(root, opts = {}, match = /^clay_/) { root.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (match.test(m.name)) clay(m, opts[m.name] ?? opts.all ?? {}); }); }
