// THE TOWN'S LOOK: moods (sky + light + haze), surface detail and glowing windows/lamps for lib/set_town.glb, all added at load time.
//
//   locations: { town: { model: 'lib/set_town.glb', light: 'townDay' | 'townDusk' | 'townNight' | 'townStorm', ... } }      several-set episodes
//   setup(s) { applyTown(s, THREE, s.room, 'night') }  or  townDay / townDusk / townNight / townStorm from lib-views.js     TOWN_SET episodes
//
// What it adds, without touching the GLB's layout or object names:
//   sky      one procedural sky per mood, drawn once at load; it is also the ambient light, so sky and light always match.  Clouds drift.
//   surfaces world-space patterns in the materials: pavers, slabs, asphalt, clapboard, brick, shingles, mown grass, planks, ripples (+ relief)
//   windows  every pane is its own window: curtains, sky reflections, goods on the shelves of the shops; at night a mix of lit and dark ones
//   glow map one small top-down texture with every lamp, door lantern and shop window: warm pools of light on ground and walls for one texture read
//   depth    haze to the horizon colour, two rings of tall misty peaks behind the hills, low mist in the dark moods
//   life     props, string lights, background townspeople, parked and passing cars, birds (town-dress.js)
// Everything is a pure function of time, so frames can still render in any order.
import * as THREE from 'three';
import { dressTown } from './town-dress.js';
import { clamp, lerp, hash, smooth } from './engine/util.js';

const C = h => new THREE.Color(h);
// ------------------------------------------------------------------------------------------------ moods
// sun.offset = direction the key light comes from; pool = intensity of the real lamps nearest to the action; glow = strength of the glow map;
// lit = share of house windows that are lit; mist = [density, height]; haze = fog colour = horizon colour of the sky.
export const MOODS = {
  day: {
    exposure: 0.98, env: 0.66, bg: 1.0, fog: [38, 235], haze: '#aed8f4', mist: [0.0011, 14],
    sun: { color: '#ffe2b4', intensity: 3.5, offset: [11, 12, 9] }, rim: { color: '#cfe6ff', intensity: 1.7, offset: [-7, 6, -9] }, hemi: ['#a8cdf5', '#a08f70', 0.42],
    sky: { zenith: '#1f74d6', mid: '#58b0f2', horizon: '#b4e0fa', ground: '#8f9a86', cloud: '#ffffff', shade: '#a9c6e4', cover: 0.42, glow: '#fff3d6', glowI: 0.5, stars: 0 },
    lit: 0.12, win: 0.35, shop: 0.55, lamp: 0.5, bulb: 1.5, glow: 0, pool: 0, albedo: 0.86, bloom: [0.2, 0.6, 0.98], birds: 1, fireflies: 0,
  },
  dusk: {
    exposure: 0.92, env: 0.5, bg: 1.0, fog: [30, 215], haze: '#d99a8c', mist: [0.0035, 7],
    sun: { color: '#ffa55c', intensity: 3.3, offset: [-13, 7, 8] }, rim: { color: '#9a8cff', intensity: 1.9, offset: [8, 6, -9] }, hemi: ['#7f9be8', '#5f5a70', 0.6],
    sky: { zenith: '#22408f', mid: '#6f78c8', horizon: '#ffb684', ground: '#565468', cloud: '#ffa988', shade: '#6a5ea6', cover: 0.5, glow: '#ffd08a', glowI: 1.1, stars: 0.25 },
    lit: 0.6, win: 1.2, shop: 0.8, lamp: 4.0, bulb: 4.0, glow: 0.6, pool: 4, albedo: 0.88, bloom: [0.36, 0.7, 0.9], birds: 1, fireflies: 0.6,
  },
  night: {
    exposure: 1.02, env: 0.42, bg: 1.0, fog: [22, 190], haze: '#2a3f6e', mist: [0.010, 4.5],
    sun: { color: '#9db8ff', intensity: 1.15, offset: [-9, 12, -8] }, rim: { color: '#7fa2ff', intensity: 1.5, offset: [9, 7, -8] }, hemi: ['#5f7fd0', '#2c2f45', 0.55],
    sky: { zenith: '#070d2a', mid: '#13244f', horizon: '#33507f', ground: '#1b2238', cloud: '#4a639c', shade: '#101a3a', cover: 0.45, glow: '#cfdcff', glowI: 0.6, stars: 1, moon: [-0.38, 0.40, -0.83] },
    lit: 0.72, win: 1.45, shop: 0.85, lamp: 6.0, bulb: 6.0, glow: 1.25, pool: 10, albedo: 0.9, bloom: [0.45, 0.75, 0.88], birds: 0, fireflies: 1,
  },
  // overcast and uneasy: for a monster in town, a mystery, something wrong with the rule.  Grey-green light, every lamp on in daytime.
  storm: {
    exposure: 0.95, env: 0.5, bg: 1.0, fog: [14, 150], haze: '#7d90a0', mist: [0.012, 7],
    sun: { color: '#c3d4e6', intensity: 1.5, offset: [-7, 13, 6] }, rim: { color: '#a8d4ff', intensity: 2.0, offset: [6, 7, -9] }, hemi: ['#8aa0b4', '#3f4646', 0.45],
    sky: { zenith: '#2c3a50', mid: '#5f7488', horizon: '#a5b9c2', ground: '#454d52', cloud: '#b6c6cf', shade: '#27313f', cover: 0.66, glow: '#c9d8e4', glowI: 0.25, stars: 0 },
    lit: 0.6, win: 1.3, shop: 0.8, lamp: 5.0, bulb: 5.0, glow: 0.8, pool: 5.5, albedo: 0.74, bloom: [0.36, 0.7, 0.9], birds: 1, fireflies: 0,
  },
};

const NOISE = `
  float th(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
  vec3 flatN(vec3 p, vec3 vn){ vec3 g = normalize(cross(dFdx(p), dFdy(p))); if (dot(g, vn) < 0.0) g = -g; return normalize(floor(g * 48.0 + 0.5) / 48.0); }      // the true face normal (the models have rounded shading normals)
  float tn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(th(i), th(i + vec2(1, 0)), f.x), mix(th(i + vec2(0, 1)), th(i + vec2(1, 1)), f.x), f.y); }`;

// ------------------------------------------------------------------------------------------------ sky (equirect, drawn once)
function makeSky(renderer, S, haze) {
  const rt = new THREE.WebGLRenderTarget(3072, 1536, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const moon = S.moon ? new THREE.Vector3(...S.moon).normalize() : new THREE.Vector3(0, -1, 0), sun = new THREE.Vector3(...S.sunDir).normalize();
  const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: { zenith: { value: C(S.zenith) }, mid: { value: C(S.mid) }, horizon: { value: C(S.horizon) }, hazeC: { value: C(haze) }, ground: { value: C(S.ground) }, cloud: { value: C(S.cloud) }, shade: { value: C(S.shade) }, glow: { value: C(S.glow) },
      cover: { value: S.cover }, glowI: { value: S.glowI }, stars: { value: S.stars }, sun: { value: sun }, moon: { value: moon }, hasMoon: { value: S.moon ? 1 : 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform vec3 zenith, mid, horizon, hazeC, ground, cloud, shade, glow, sun, moon; uniform float cover, glowI, stars, hasMoon; ${NOISE}
      float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * tn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= 0.5; } return s; }
      float cl(vec2 p){ float big = fbm(p * 0.55 + 3.1), d = fbm(p * 1.5); return smoothstep(1.02 - cover * 0.62, 1.22 - cover * 0.62, big + d * 0.62); }
      void main(){
        float la = (vUv.x - 0.5) * 6.2831853, ph = (vUv.y - 0.5) * 3.14159265; vec3 d = vec3(cos(ph) * cos(la), sin(ph), cos(ph) * sin(la));
        float h = max(d.y, 0.0);
        vec3 c = mix(mix(horizon, mid, smoothstep(0.02, 0.30, h)), zenith, smoothstep(0.22, 0.85, h));
        c = mix(hazeC, c, smoothstep(-0.01, 0.13, d.y));
        float sd = max(dot(d, sun), 0.0); c += glow * glowI * (0.35 * pow(sd, 6.0) + 0.5 * pow(sd, 40.0));
        if (stars > 0.0 && d.y > 0.03) { vec2 g = vec2(la * 60.0 * max(cos(ph), 0.2), ph * 60.0), i = floor(g); float r = th(i + 0.5); vec2 o = vec2(th(i + 3.7), th(i + 9.1)) * 0.7 + 0.15;
          c += vec3(0.9, 0.95, 1.1) * stars * step(0.86, r) * smoothstep(0.13, 0.02, length(fract(g) - o)) * (0.4 + 2.2 * fract(r * 57.0)) * smoothstep(0.03, 0.3, d.y); }
        if (hasMoon > 0.5) { float a = acos(clamp(dot(d, moon), -1.0, 1.0)); vec3 mx = normalize(cross(vec3(0, 1, 0), moon)); vec2 q = vec2(dot(d, mx), dot(d, cross(moon, mx))) * 22.0;
          float crat = smoothstep(0.45, 0.7, tn(q * 1.6 + 5.0)) * 0.22; c = mix(c, vec3(1.45, 1.42, 1.28) * (1.0 - crat), smoothstep(0.083, 0.079, a)); c += glow * (0.20 * exp(-a * 9.0) + 0.05 * exp(-a * 2.4)); }
        if (d.y > 0.0) { vec2 p = d.xz / (d.y + 0.16) * 1.25; float k = cl(p), fade = smoothstep(0.02, 0.16, d.y);
          vec2 to = normalize(sun.xz + 1e-3) * 0.16; float occ = cl(p + to) * 0.85;                      // thick toward the light = shaded
          vec3 cc = mix(cloud, shade, clamp(occ * 0.95 - (1.0 - k) * 0.4, 0.0, 1.0)); cc = mix(hazeC, cc, 0.35 + 0.65 * fade);
          c = mix(c, cc, k * fade * 0.96); }
        c = mix(c, ground, smoothstep(-0.02, -0.25, d.y));
        gl_FragColor = vec4(c, 1.0); }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), sc = new THREE.Scene(), cam = new THREE.Camera(); q.frustumCulled = false; sc.add(q);
  const old = renderer.getRenderTarget(), tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; renderer.setRenderTarget(rt); renderer.render(sc, cam); renderer.setRenderTarget(old); renderer.toneMapping = tm;
  rt.texture.mapping = THREE.EquirectangularReflectionMapping; mat.dispose(); q.geometry.dispose();
  return rt.texture;
}

// ------------------------------------------------------------------------------------------------ surfaces
// kind -> GLSL that changes `c` (albedo) and `h` (relief, metres-ish).  p = world position, n = world normal, u/v = along / up the surface.
const PAT = {
  plain: 'c *= 0.94 + 0.12 * tn(vec2(u, v) * 1.7);',
  plaza: `vec2 q = p.xz / vec2(0.62, 0.42); float row = floor(q.y); q.x += 0.5 * mod(row, 2.0); vec2 i = vec2(floor(q.x), row), f = fract(q); float r = th(i + 1.3);
    vec2 e = min(f, 1.0 - f) * vec2(0.62, 0.42); float g = smoothstep(0.008, 0.026, min(e.x, e.y)); h = g * 0.016 + r * 0.004;
    c *= mix(0.60, mix(0.80, 1.10, r), mix(1.0, g, near)); c *= mix(vec3(1.0), vec3(1.06, 0.97, 0.88), step(0.7, fract(r * 7.7))); c *= mix(vec3(1.0), vec3(0.88, 0.95, 1.06), step(0.8, fract(r * 3.3)));
    c *= 0.80 + 0.32 * tn(p.xz * 0.55) + 0.06 * tn(p.xz * 9.0);`,
  walk: `vec2 q = p.xz / 1.1, i = floor(q), f = fract(q); float r = th(i + 4.1); vec2 e = min(f, 1.0 - f) * 1.1; float g = smoothstep(0.008, 0.024, min(e.x, e.y)); h = g * 0.014;
    float cr = abs(tn(p.xz * 1.3 + 9.0) - 0.5); float crack = (1.0 - smoothstep(0.0, 0.008, cr)) * step(0.72, r) * near; c *= mix(0.62, 0.90 + 0.18 * r, mix(1.0, g, near)) * (1.0 - 0.30 * crack);
    c *= 0.80 + 0.30 * tn(p.xz * 0.6 + 2.0) + 0.10 * tn(p.xz * 14.0) * near;`,
  road: `float sp = tn(p.xz * 60.0) * 0.6 + tn(p.xz * 130.0) * 0.4; c *= 1.0 + (sp - 0.5) * 0.55 * near; c *= 0.78 + 0.34 * tn(p.xz * 0.45) + 0.12 * tn(p.xz * 3.0); h = sp * 0.003;
    float lane = abs(abs(abs(p.z) < 2.6 ? p.z : abs(p.x) - 21.0) - 1.25); c *= 1.0 - 0.20 * smoothstep(0.25, 0.0, abs(lane - 0.62));                       // tyre tracks
    vec2 pq = floor(p.xz / vec2(3.7, 1.9)); float pr = th(pq + 2.0); vec2 pf = abs(fract(p.xz / vec2(3.7, 1.9)) - 0.5); float patch_ = step(0.80, pr) * smoothstep(0.42, 0.40, max(pf.x, pf.y)); c *= 1.0 - 0.24 * patch_;   // repairs
    float cr = abs(tn(p.xz * 0.7 + 0.35 * tn(p.xz * 3.0) + 3.0) - 0.5); c *= 1.0 - 0.35 * (1.0 - smoothstep(0.0, 0.007, cr)) * near * smoothstep(0.55, 0.72, tn(p.xz * 0.4 + 31.0));`,
  line: 'float w = tn(p.xz * 6.0) * 0.6 + tn(p.xz * 21.0) * 0.4; c *= mix(0.52, 0.95, smoothstep(0.20, 0.34, w));',
  grass: `float a = tn(p.xz * 0.22), b = tn(p.xz * 1.6 + 5.0), d = 0.5 * tn(mat2(0.8, 0.6, -0.6, 0.8) * p.xz * 34.0) + 0.5 * tn(mat2(0.6, -0.8, 0.8, 0.6) * p.xz * 61.0); c *= 0.62 + 0.36 * a + 0.22 * b + 0.26 * (d - 0.5) * near; c = mix(c, c * vec3(1.28, 1.08, 0.55), smoothstep(0.52, 0.85, tn(p.xz * 0.6 + 19.0)) * 0.6);
    c *= 1.0 + 0.09 * step(0.5, fract(p.x * 0.42)); float fl = th(floor(p.xz * 6.0)); vec2 ff = fract(p.xz * 6.0) - 0.5; c = mix(c, fl > 0.985 ? vec3(1.0, 0.85, 0.25) : vec3(0.95), step(0.962, fl) * step(length(ff), 0.20) * near); h = d * 0.022;`,
  soil: 'float d = tn(p.xz * 14.0); c *= 0.6 + 0.6 * d; h = d * 0.03;',
  board: `float q = v / 0.21, r = th(vec2(floor(q), 3.0)), f = fract(q); h = -f * 0.018; c *= 0.93 + 0.12 * r; c *= mix(1.0, 0.66, smoothstep(0.86, 0.97, f) * near); c *= 1.0 + 0.10 * smoothstep(0.14, 0.02, f) * near;
    float sx = fract(u / 2.6 + r); c *= 1.0 - 0.22 * near * smoothstep(0.004, 0.001, abs(sx - 0.5)); c *= 0.90 + 0.18 * tn(vec2(u * 0.5, v * 2.0));`,
  brick: `vec2 q = vec2(u / 0.34, v / 0.125); float row = floor(q.y); q.x += 0.5 * mod(row, 2.0); vec2 i = vec2(floor(q.x), row), f = fract(q); float r = th(i + 2.7); vec2 e = min(f, 1.0 - f) * vec2(0.34, 0.125);
    float g = smoothstep(0.004, 0.013, min(e.x, e.y)); h = g * 0.012; vec3 mortar = mix(c, vec3(0.80, 0.76, 0.70), 0.65) * 0.86; vec3 b = c * mix(0.76, 1.10, r); b *= mix(vec3(1.0), vec3(1.04, 0.86, 0.80), step(0.78, fract(r * 5.1)));
    c = mix(mix(c * 0.93, mortar, (1.0 - g) * near), mix(c * 0.93, b, near), g); c *= 0.88 + 0.22 * tn(vec2(u, v) * 0.8);`,
  stucco: 'float d = tn(vec2(u, v) * 16.0), b = tn(vec2(u, v) * 0.9 + 3.0); c *= 0.84 + 0.20 * b + 0.10 * d * near; h = d * 0.010 * near;',
  ashlar: `vec2 q = vec2(u / 0.95, v / 0.48); float row = floor(q.y); q.x += 0.5 * mod(row, 2.0); vec2 i = vec2(floor(q.x), row), f = fract(q); float r = th(i + 6.7); vec2 e = min(f, 1.0 - f) * vec2(0.95, 0.48);
    float g = smoothstep(0.006, 0.022, min(e.x, e.y)); h = g * 0.015; c *= mix(0.66, 0.90 + 0.14 * r, mix(1.0, g, mid_)); c *= 0.86 + 0.22 * tn(vec2(u, v) * 0.7);`,
  shingle: `vec2 q = vec2(u / 0.36, v / 0.30); float row = floor(q.y); q.x += 0.5 * mod(row, 2.0); vec2 i = vec2(floor(q.x), row), f = fract(q); float r = th(i + 8.1); h = (1.0 - f.y) * 0.03;
    c *= mix(0.95, 0.74 + 0.42 * r, mid_); c *= mix(1.0, 0.55, smoothstep(0.82, 0.97, f.y) * mid_); c *= 1.0 - 0.30 * near * smoothstep(0.05, 0.02, min(f.x, 1.0 - f.x)); c *= 0.84 + 0.28 * tn(vec2(u, v) * 0.6);
    c = mix(c, c * vec3(0.72, 0.95, 0.62), 0.55 * smoothstep(0.62, 0.85, tn(vec2(u, v) * 0.9 + 11.0)));`,
  leaf: 'float b = tn(p.xz * 4.5 + p.y * 3.1), d = tn(vec2(p.x + p.y, p.z - p.y) * 11.0); c *= 0.52 + 0.45 * b + 0.36 * d; c *= 0.80 + 0.30 * n.y; c = mix(c, c * vec3(1.30, 1.10, 0.6), smoothstep(0.55, 0.9, b) * 0.5); h = (b + d) * 0.05;',
  hill: `float a = tn(p.xz * 0.10), b = tn(p.xz * 0.45), d = tn(p.xz * 1.7 + p.y); c *= 0.50 + 0.45 * a + 0.30 * b; c = mix(c, vec3(0.05, 0.14, 0.09), 0.62 * smoothstep(0.50, 0.62, b * 0.6 + d * 0.45)); h = d * 0.35;`,
  wood: `float gr = tn(vec2(u * 1.6, v * 26.0)) * 0.7 + 0.3 * tn(vec2(u * 6.0, v * 60.0)); c *= 0.72 + 0.42 * gr; h = gr * 0.004;`,
  stone: 'float b = tn(vec2(u, v) * 3.0), d = tn(vec2(u, v) * 24.0); c *= 0.74 + 0.28 * b + 0.12 * d * near; h = (b * 0.5 + d * 0.3) * 0.012;',
  cloth: 'c *= 0.92 + 0.10 * tn(vec2(u, v) * 40.0);',
  water: `vec2 q = p.xz * 2.2; float a = tn(q + vec2(uT * 0.35, uT * 0.22)), b = tn(q * 2.3 - vec2(uT * 0.5, uT * 0.1)); h = (a + b * 0.5) * 0.05; float s = smoothstep(0.03, 0.0, abs(a - b * 0.55 - 0.22)); c = mix(c * vec3(0.42, 0.62, 0.80), c * vec3(0.75, 1.0, 1.05), a) + vec3(0.32) * s * near;`,
};
const KIND = name => {
  const n = name.replace(/^town_/, '');
  if (/^plaza/.test(n) || n === 'shopfloor') return n === 'shopfloor' ? 'wood' : 'plaza';
  if (n === 'sidewalk') return 'walk'; if (n === 'road') return 'road'; if (n === 'line') return 'line'; if (n === 'grass') return 'grass'; if (n === 'soil' || n === 'sand') return 'soil';
  if (n === 'wall_hall') return 'ashlar'; if (n === 'brick') return 'brick'; if (/^wall_#(F2A99A|F4C7A1|F4D58D|F7D9C4)/.test(n)) return 'brick'; if (/^wall_#(F6E3B4|FBE9A8|F7F3EA)/.test(n)) return 'stucco'; if (/^wall_/.test(n)) return 'board';
  if (/^roof_/.test(n)) return 'shingle'; if (/^(leaf|blossom|forest)/.test(n)) return 'leaf'; if (/^hill/.test(n)) return 'hill';
  if (/^(wood|woodlight|trunk|planter|door_)/.test(n)) return 'wood'; if (n === 'stone') return 'stone'; if (/^(awn|bunt|flag)/.test(n)) return 'cloth'; if (n === 'water') return 'water';
  return 'plain';
};
// soft, washed-out pastels read as white in the sun: a little deeper and richer, so walls and ground hold their colour
const RECOLOR = { town_plaza: '#b59468', town_plaza2: '#93724c', town_sidewalk: '#9a958c', town_road: '#4d525f', town_grass: '#6fb350', town_wall_hall: '#e3d6bd', 'town_wall_#F7F3EA': '#eadfc8', town_trim: '#efe6d2', town_stone: '#b3a998',
  'town_wall_#BCD9F2': '#8fbfe6', 'town_wall_#BFE3D0': '#93cfb2', 'town_wall_#D8C8EE': '#b9a0e0', 'town_wall_#F3BCD0': '#ee96b6', 'town_wall_#F6E3B4': '#efcf86', 'town_wall_#FBE9A8': '#f4d670', 'town_wall_#C9E4A6': '#a9d27c', 'town_wall_#F4C7A1': '#e8a070', 'town_wall_#F2A99A': '#df7f6c',
  'town_wall_#F7D9C4': '#e9b492', 'town_wall_#CFE8D8': '#a3d3b8', town_wall_pickle: '#93cfb2', 'town_wall_#F4D58D': '#e6bd62', town_forest: '#3d8450', town_hill0: '#5fa455', town_hill1: '#54985a', town_hill2: '#70b25e', town_leaf0: '#4fa549', town_leaf1: '#6bbd4c', town_leaf2: '#3f9560', town_leaf3: '#86c457' };

// chain onto a material's shader (keeps whatever another module already put there)
function hook(m, key, fn) {
  const old = m.onBeforeCompile, k = m.customProgramCacheKey?.bind(m), ok = old && old !== THREE.Material.prototype.onBeforeCompile ? old : null, base = ok ? k?.() ?? '' : '';
  m.onBeforeCompile = (sh, r) => { ok?.call(m, sh, r); fn(sh, r); }; m.customProgramCacheKey = () => base + '|' + key; m.needsUpdate = true;
}
const VARY = 'varying vec3 vTW; varying vec3 vTN;';
const VERT = `#include <worldpos_vertex>
  { vec4 tw = vec4(transformed, 1.0); vec3 tn_ = objectNormal;
  #ifdef USE_INSTANCING
    tw = instanceMatrix * tw; tn_ = mat3(instanceMatrix) * tn_;
  #endif
  vTW = (modelMatrix * tw).xyz; vTN = normalize(mat3(modelMatrix) * tn_); }`;
const GLOWFN = `uniform sampler2D uGlow; uniform float uGlowI, uT, uLit, uWinI, uShopI; uniform vec4 uBox, uMist; uniform vec3 uHaze;
  vec4 townMap(vec3 p){ return texture2D(uGlow, (p.xz - uBox.xy) / uBox.zw); }
  vec3 townGlow(vec3 p, vec3 n){ vec3 q = p + n * 0.35; float up = max(n.y, 0.0), h = p.y > 2.6 ? exp(-(p.y - 2.6) * 0.75) : 1.0; return townMap(q).rgb * townMap(q).rgb * uGlowI * h * mix(0.85, 0.75, up) * (n.y < -0.5 ? 0.3 : 1.0)
      + (p.x > -14.85 && p.x < -8.12 && p.z > -11.1 && p.z < -5.4 && p.y < 3.4 ? vec3(1.0, 0.66, 0.34) * uGlowI * 1.9 : vec3(0.0)); }`;   // Pickle's is a real room behind the glass: its ceiling light
const MIST = `#include <fog_fragment>
  { float td = distance(vTW, cameraPosition); float mf = 1.0 - exp(-td * uMist.x * exp(-max(vTW.y, 0.0) / uMist.y)); gl_FragColor.rgb = mix(gl_FragColor.rgb, uHaze, clamp(mf, 0.0, 0.92)); }`;

export function patchTownMaterial(m, U, kind, { skin = false } = {}) {
  if (!m.isMeshStandardMaterial) return; if (RECOLOR[m.name]) m.color.set(RECOLOR[m.name]);
  const ground = /^(plaza|walk|road|line|grass|soil)$/.test(kind), wall = /^(board|brick|stucco|ashlar)$/.test(kind);
  hook(m, 'town-' + kind + (skin ? 'S' : ''), sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VARY).replace('#include <worldpos_vertex>', VERT);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${VARY}\nuniform float uAlb;\n${NOISE}\n${GLOWFN}\nfloat tH;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 p = vTW, n = ${/^(leaf|hill|water)$/.test(kind) || skin ? 'normalize(vTN)' : 'flatN(vTW, vTN)'}, c = diffuseColor.rgb; float h = 0.0, td = distance(p, cameraPosition), near = 1.0 - smoothstep(7.0, 26.0, td), mid_ = 1.0 - smoothstep(18.0, 60.0, td);
          vec3 T = abs(n.y) > 0.98 ? vec3(1.0, 0.0, 0.0) : normalize(cross(vec3(0.0, 1.0, 0.0), n)), B = cross(n, T); float u = dot(p, T), v = abs(n.y) > 0.98 ? p.z : dot(p, B);
          ${ground ? `if (n.y > 0.7) { ${PAT[kind]} }` : PAT[kind]}
          ${ground ? 'if (n.y > 0.7) c *= mix(1.0, 0.50, townMap(p).a);' : ''}
          ${wall ? 'c *= mix(0.60, 1.0, smoothstep(0.0, 1.1, p.y + 0.35 * tn(vec2(u * 2.0, 1.0)))); c *= 0.92 + 0.10 * smoothstep(0.5, 5.0, p.y);' : ''}
          diffuseColor.rgb = c * uAlb; tH = h * near; }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1) * faceDirection; vec3 g = sign(dt) * (clamp(dFdx(tH), -0.02, 0.02) * r1 + clamp(dFdy(tH), -0.02, 0.02) * r2); normal = normalize(abs(dt) * normal - g); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * townGlow(vTW, normalize(vTN));')
      .replace('#include <fog_fragment>', MIST);
  });
}

// every connected piece of a merged mesh (a pane, a door): Map piece -> { c, ux, uz, w, h, y0, idx }
export function pieces(geo) {
  const p = geo.attributes.position, n = p.count, id = new Int32Array(n), key = new Map(), par = [];
  const find = a => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; };
  for (let i = 0; i < n; i++) { const k = `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`; let g = key.get(k); if (g === undefined) { g = par.length; par.push(g); key.set(k, g); } id[i] = g; }
  const ix = geo.index.array; for (let i = 0; i < ix.length; i += 3) { const a = find(id[ix[i]]), b = find(id[ix[i + 1]]), c = find(id[ix[i + 2]]); par[b] = a; par[c] = a; par[find(b)] = a; }
  const out = new Map(); for (let i = 0; i < n; i++) { const r = find(id[i]); let o = out.get(r); if (!o) out.set(r, o = { idx: [] }); o.idx.push(i); }
  for (const o of out.values()) {
    let x = 0, z = 0, y0 = 1e9, y1 = -1e9, sxx = 0, szz = 0, sxz = 0; for (const i of o.idx) { x += p.getX(i); z += p.getZ(i); y0 = Math.min(y0, p.getY(i)); y1 = Math.max(y1, p.getY(i)); } x /= o.idx.length; z /= o.idx.length;
    for (const i of o.idx) { const a = p.getX(i) - x, b = p.getZ(i) - z; sxx += a * a; szz += b * b; sxz += a * b; }
    const an = 0.5 * Math.atan2(2 * sxz, sxx - szz); o.ux = Math.cos(an); o.uz = Math.sin(an); let lo = 1e9, hi = -1e9, d = 0;
    for (const i of o.idx) { const a = (p.getX(i) - x) * o.ux + (p.getZ(i) - z) * o.uz; lo = Math.min(lo, a); hi = Math.max(hi, a); d = Math.max(d, Math.abs((p.getX(i) - x) * -o.uz + (p.getZ(i) - z) * o.ux)); }
    Object.assign(o, { x, z, y0, h: y1 - y0, w: hi - lo, lo, d });
  }
  return [...out.values()];
}
function paneAttributes(geo) {
  const p = geo.attributes.position, A = new Float32Array(p.count * 4), H = new Float32Array(p.count), all = pieces(geo);
  for (const o of all) { const r = hash(o.x * 3.17 + o.z * 7.31 + o.y0 * 1.93); for (const i of o.idx) { A[i * 4] = ((p.getX(i) - o.x) * o.ux + (p.getZ(i) - o.z) * o.uz - o.lo) / (o.w || 1); A[i * 4 + 1] = (p.getY(i) - o.y0) / (o.h || 1); A[i * 4 + 2] = r; A[i * 4 + 3] = o.w; H[i] = o.h; } }
  geo.setAttribute('aPane', new THREE.BufferAttribute(A, 4)); geo.setAttribute('aPaneH', new THREE.BufferAttribute(H, 1)); return all;
}
// windows: curtains, a sky reflection by day, warm rooms (some with somebody in them) by night.  shop = shelves with goods and a bright ceiling.
function patchWindow(m, U, shop) {
  m.color.set('#ffffff'); m.roughness = 0.22; m.metalness = 0; m.emissive.set('#000000');
  hook(m, 'town-win' + (shop ? 'S' : ''), sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${VARY} attribute vec4 aPane; attribute float aPaneH; varying vec4 vP; varying float vPH;`).replace('#include <worldpos_vertex>', VERT + '\n vP = aPane; vPH = aPaneH;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${VARY} varying vec4 vP; varying float vPH;\n${NOISE}\n${GLOWFN}\nvec3 tE;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec2 q = clamp(vP.xy, 0.0, 1.0), mm = q * vec2(vP.w, vPH); float r = floor(vP.z * 512.0 + 0.5) / 512.0, r2 = fract(r * 17.3), r3 = fract(r * 71.7); vec3 V = normalize(vTW - cameraPosition), n = normalize(vTN), R = reflect(V, n);
          float streak = smoothstep(0.0, 0.05, fract(q.x * 0.8 + q.y * 0.5 + r)) * smoothstep(0.34, 0.28, fract(q.x * 0.8 + q.y * 0.5 + r));
          vec3 refl = mix(uHaze * 0.55, vec3(0.30, 0.52, 0.80) * (0.25 + 0.75 * dot(uHaze, vec3(0.4))), smoothstep(0.0, 0.6, R.y)) + streak * 0.07; float fr = 0.22 + 0.55 * pow(1.0 - abs(dot(V, n)), 3.0);
          ${shop ? `float ceil_ = smoothstep(0.90, 0.97, q.y); vec3 room = mix(vec3(0.50, 0.33, 0.20), vec3(0.72, 0.54, 0.34), q.y);
          float sy = mm.y / 0.56, row = floor(sy), fy = fract(sy); vec2 cell = vec2(floor(mm.x / 0.23 + row * 0.4), row); float cr = th(cell + floor(r * 90.0)), fx = fract(mm.x / 0.23 + row * 0.4);
          vec3 good = cr < 0.25 ? vec3(0.78, 0.40, 0.14) : cr < 0.42 ? vec3(0.80, 0.12, 0.10) : cr < 0.56 ? vec3(0.95, 0.62, 0.10) : cr < 0.70 ? vec3(0.10, 0.38, 0.62) : cr < 0.84 ? vec3(0.14, 0.45, 0.20) : vec3(0.92, 0.80, 0.62);
          float gh = 0.34 + 0.40 * fract(cr * 9.0), round_ = step(0.45, fract(cr * 23.0)), top = 0.10 + gh * mix(1.0, sqrt(max(0.0, 1.0 - pow(abs(fx - 0.5) / 0.42, 2.0))), round_);      // boxes, jars and loaves
          float inG = step(0.09, fx) * step(fx, 0.91) * step(0.10, fy) * step(fy, top) * step(0.12, th(cell + 40.0)); good *= 0.72 + 0.45 * smoothstep(0.1, top, fy); good = mix(good, vec3(0.95, 0.90, 0.78), (1.0 - round_) * step(abs(fy - 0.10 - gh * 0.5), 0.05) * 0.8);
          vec3 rm = mix(room * (0.45 + 0.55 * smoothstep(0.0, 0.25, 1.0 - fy)), good, inG); rm = mix(rm, vec3(0.30, 0.17, 0.09), step(fy, 0.10));
          rm = mix(rm, vec3(1.0, 0.92, 0.72), ceil_); rm *= 0.75 + 0.35 * q.y; diffuseColor.rgb = mix(rm * 0.75, refl, fr * 0.6); tE = rm * vec3(1.0, 0.80, 0.52) * uShopI;`
        : `float cw = 0.16 + 0.12 * r2, cx = min(q.x, 1.0 - q.x), cur = step(cx, cw * (1.0 + 0.25 * smoothstep(0.7, 0.0, q.y))) * step(0.25, r3); float fold = 0.78 + 0.22 * sin(q.x * vP.w * 42.0);
          vec3 cc = mix(mix(vec3(0.95, 0.90, 0.80), vec3(0.88, 0.45, 0.40), step(0.55, r2)), vec3(0.45, 0.62, 0.80), step(0.8, r2)) * fold; float blind = step(0.86, r3) * step(0.45, q.y); vec3 bl = vec3(0.92, 0.88, 0.76) * (0.8 + 0.2 * step(0.5, fract(mm.y / 0.09)));
          vec3 room = mix(vec3(0.05, 0.07, 0.11), vec3(0.11, 0.13, 0.18), q.y); vec3 day = mix(mix(room, cc * 0.62, cur), bl * 0.62, blind); diffuseColor.rgb = mix(day, refl, fr);
          float lit = step(fract(r * 7.31), uLit); vec3 tone = mix(vec3(1.0, 0.62, 0.26), vec3(1.0, 0.82, 0.52), r2); tone = mix(tone, vec3(0.45, 0.75, 1.0), step(0.93, r3));             // now and then a blue TV
          float lampg = 0.45 + 0.75 * exp(-3.0 * length((q - vec2(0.35 + 0.3 * r2, 0.78)) * vec2(1.0, 0.8))); vec3 inside = tone * lampg;
          float px = 0.5 + 0.17 * sin(uT * 0.35 + r * 40.0), who = step(0.70, fract(r * 29.7)) * lit; vec2 hd = (q - vec2(px, 0.46)) * vec2(vP.w, vPH);
          float sil = max(step(max(abs(hd.x), abs(hd.y)), 0.125), step(abs(hd.x), 0.21) * step(hd.y, -0.13)) * who; inside *= 1.0 - 0.80 * sil;                                       // somebody is home
          inside = mix(inside, cc * tone * 0.62, cur); inside = mix(inside, bl * tone * 0.66, blind); tE = inside * lit * uWinI;`} }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += tE;').replace('#include <fog_fragment>', MIST);
  });
}

// ------------------------------------------------------------------------------------------------ glow + contact map (top-down)
const BOX = [-64, -48, 128, 96], PX = 10;                 // x0, z0, width, depth in metres; pixels per metre
function glowMap(root, lights, spills) {
  const W = BOX[2] * PX, H = BOX[3] * PX, mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const X = x => (x - BOX[0]) * PX, Z = z => (z - BOX[1]) * PX;
  const occ = mk(), o = occ.getContext('2d', { willReadFrequently: true }); o.fillStyle = '#000'; o.fillRect(0, 0, W, H); const soft = mk(), sf = soft.getContext('2d', { willReadFrequently: true });
  o.fillStyle = '#fff'; const v = new THREE.Vector3();
  root.traverse(m => { if (!m.isMesh || !/^Town(Houses|Street|Trees)/.test(m.parent?.name + m.name)) return; const p = m.geometry.attributes.position, ix = m.geometry.index.array;
    for (let i = 0; i < ix.length; i += 3) { let top = 0; const t = [0, 1, 2].map(j => { v.fromBufferAttribute(p, ix[i + j]); top = Math.max(top, v.y); return [X(v.x), Z(v.z)]; }); if (top > 0.65) continue;
      o.beginPath(); o.moveTo(...t[0]); o.lineTo(...t[1]); o.lineTo(...t[2]); o.fill(); } });
  o.fillStyle = '#000'; o.fillRect(X(-14.8), Z(-11), 6.6 * PX, 5.6 * PX);        // Pickle's has a real, lit floor
  sf.filter = 'blur(6px)'; sf.drawImage(occ, 0, 0); sf.globalCompositeOperation = 'lighter'; sf.filter = 'blur(12px)'; sf.globalAlpha = 0.6; sf.drawImage(occ, 0, 0);
  const g = mk(), c = g.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'lighter';
  const rgb = (h, a) => { const k = new THREE.Color(h).convertLinearToSRGB(), q = new THREE.Color(h); return `rgba(${Math.round(q.r ** 0.4545 * 255)},${Math.round(q.g ** 0.4545 * 255)},${Math.round(q.b ** 0.4545 * 255)},${a})`; };
  for (const l of lights) { const gr = c.createRadialGradient(X(l.x), Z(l.z), 0, X(l.x), Z(l.z), l.r * PX); for (const [s, a] of [[0, 1], [0.15, 0.82], [0.35, 0.5], [0.6, 0.2], [1, 0]]) gr.addColorStop(s, rgb(l.c, a * l.i)); c.fillStyle = gr; c.fillRect(X(l.x - l.r), Z(l.z - l.r), 2 * l.r * PX, 2 * l.r * PX); }
  c.filter = 'blur(5px)';
  for (const s of spills) { const n = [s.nx, s.nz], t = [-s.nz, s.nx], L = s.reach, P = (a, b) => [X(s.x + t[0] * a + n[0] * b), Z(s.z + t[1] * a + n[1] * b)]; const [gx, gz] = P(0, 0), [ex, ez] = P(0, L), gr = c.createLinearGradient(gx, gz, ex, ez); gr.addColorStop(0, rgb(s.c, s.i)); gr.addColorStop(1, rgb(s.c, 0));
    c.fillStyle = gr; c.beginPath(); c.moveTo(...P(-s.w / 2, 0)); c.lineTo(...P(s.w / 2, 0)); c.lineTo(...P(s.w / 2 + L * 0.35, L)); c.lineTo(...P(-s.w / 2 - L * 0.35, L)); c.fill(); }
  const a = c.getImageData(0, 0, W, H), b = sf.getImageData(0, 0, W, H).data, out = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H * 4; i += 4) { out[i] = a.data[i]; out[i + 1] = a.data[i + 1]; out[i + 2] = a.data[i + 2]; out[i + 3] = b[i]; }
  const tx = new THREE.DataTexture(out, W, H, THREE.RGBAFormat); tx.magFilter = tx.minFilter = THREE.LinearFilter; tx.needsUpdate = true; return tx;       // sampled squared in the shader (8 bit, soft falloff)
}

// ------------------------------------------------------------------------------------------------ peaks behind the hills
function peaks(root, U, M) {
  const g = [], R = i => hash(i * 1.37 + 4.2); let k = 0;
  for (const [n, r0, r1, h0, h1, w0, w1] of [[20, 118, 136, 26, 50, 11, 19], [22, 160, 200, 52, 92, 17, 30]]) for (let i = 0; i < n; i++, k++) {
    const a = (i + 0.7 * R(k)) / n * Math.PI * 2, r = lerp(r0, r1, R(k + 50)), h = lerp(h0, h1, R(k + 90) ** 1.3), w = lerp(w0, w1, R(k + 130)), c = new THREE.CylinderGeometry(w * 0.30, w, h, 7, 5), p = c.attributes.position;
    for (let j = 0; j < p.count; j++) { const an = Math.round(Math.atan2(p.getZ(j), p.getX(j)) * 10), y = p.getY(j) / h + 0.5, s = (1 + (R(k * 7 + an + Math.round(y * 5) * 3) - 0.5) * 0.42) * (y > 0.95 ? 0.32 : y > 0.75 ? 1.12 : 1); p.setXYZ(j, p.getX(j) * s + w * 0.35 * Math.sin(k + y * 2.4) * y, p.getY(j) + (y > 0.95 ? (R(k + an) - 0.4) * h * 0.05 : 0), p.getZ(j) * s); }
    c.translate(Math.cos(a) * r, h / 2 - 6, Math.sin(a) * r); g.push(c);
  }
  let nv = 0, ni = 0; for (const c of g) { nv += c.attributes.position.count; ni += c.index.count; }
  const P = new Float32Array(nv * 3), I = new Uint32Array(ni); let v = 0, q = 0; for (const c of g) { P.set(c.attributes.position.array, v * 3); for (let i = 0; i < c.index.count; i++) I[q++] = c.index.array[i] + v; v += c.attributes.position.count; }
  let geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setIndex(new THREE.BufferAttribute(I, 1)); geo = geo.toNonIndexed(); geo.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ color: '#4f8062', roughness: 1, name: 'town_peak' }); patchTownMaterial(m, U, 'hill');
  const o = new THREE.Mesh(geo, m); o.name = 'TownFarPeaks'; root.add(o); return o;
}

// ------------------------------------------------------------------------------------------------ put it all together
// opts: crowd (default true; false = no background people), traffic, dress (false = no added props), sun ([x,y,z] light direction), any mood value to override,
//       clear: [[x, z, radius], ...] spots that must stay empty on every shot.
export function applyTown(s, T, root, moodName = 'day', opts = {}) {
  const M = { ...MOODS[moodName], ...opts }; if (!MOODS[moodName]) throw new Error('unknown town mood ' + moodName);
  const own = new Set(root.children), sc = s.scene, sunOff = opts.sunDir ?? M.sun.offset;
  const U = { uGlow: { value: null }, uGlowI: { value: M.glow }, uT: { value: 0 }, uLit: { value: M.lit }, uWinI: { value: M.win }, uShopI: { value: M.shop }, uBox: { value: new THREE.Vector4(...BOX) }, uMist: { value: new THREE.Vector4(M.mist[0], M.mist[1], 0, 0) }, uHaze: { value: C(M.haze) }, uAlb: { value: M.albedo } };
  // sky + ambient
  const sky = makeSky(s.renderer, { ...M.sky, sunDir: M.sky.moon ?? sunOff }, M.haze), pm = new THREE.PMREMGenerator(s.renderer);
  sc.environment = pm.fromEquirectangular(sky).texture; pm.dispose(); sc.background = sky; sc.backgroundIntensity = M.bg; sc.environmentIntensity = M.env; sc.backgroundRotation.y = sc.environmentRotation.y = 0;
  sc.fog = new THREE.Fog(M.haze, ...M.fog); s.exposure = s.renderer.toneMappingExposure = M.exposure;
  // materials + where the light comes from
  const seen = new Set(), doors = [], shops = [], lampAt = [];
  root.updateMatrixWorld(true);
  root.traverse(o => { if (!o.isMesh) return; const m = o.material, n = m.name;
    if (n === 'town_win' || n === 'town_shopwin') { const ps = paneAttributes(o.geometry); if (n === 'town_shopwin') shops.push(...ps.filter(p => p.w > 1.5)); }
    if (n === 'town_lamp') lampAt.push(...pieces(o.geometry)); if (/^town_door_/.test(n)) doors.push(...pieces(o.geometry).filter(p => p.h > 1.9));
    if (seen.has(m)) return; seen.add(m);
    if (n === 'town_glass') { m.transparent = true; m.opacity = 0.18; m.depthWrite = false; return; }
    if (n === 'town_win' || n === 'town_shopwin') return patchWindow(m, U, n === 'town_shopwin');
    if (n === 'town_lamp') { m.emissive.set('#ffc46b'); m.emissiveIntensity = M.lamp; return; } if (n === 'town_shoplight') { m.emissive.set('#ffe2ae'); m.emissiveIntensity = 1.2 + M.shop; return; }
    patchTownMaterial(m, U, KIND(n)); });
  const out = p => Math.abs(p.ux) > Math.abs(p.uz) ? [0, p.z < 0 ? 1 : -1] : [Math.abs(p.x) < 9.5 ? -Math.sign(p.x) : Math.sign(Math.sign(p.x) * 21 - p.x), 0];
  for (const d of [...doors, ...shops]) [d.nx, d.nz] = out(d);
  const lamps = lampAt.map(p => ({ x: p.x, y: p.y0 + p.h / 2, z: p.z }));
  U.uGlow.value = glowMap(root, [...lamps.map(l => ({ ...l, r: 6.5, c: '#ffb050', i: 0.92 })), ...doors.map(d => ({ x: d.x + d.nx * 0.5, z: d.z + d.nz * 0.5, r: 2.6, c: '#ff9c48', i: 0.75 })), { x: -11.5, z: -8.0, r: 4.2, c: '#ffd590', i: 0.75 }],
    [...shops.map(p => ({ x: p.x, z: p.z, nx: p.nx, nz: p.nz, w: p.w, reach: 4.4, c: '#ffc070', i: 0.85 })), { x: -12.5, z: -5.2, nx: 0, nz: 1, w: 4, reach: 4.4, c: '#ffc070', i: 0.85 }]);
  peaks(root, U, M);
  // lights
  let sun, rim; const located = !s.day;
  if (located) { sun = new THREE.DirectionalLight(); sun.castShadow = true; rim = new THREE.DirectionalLight(); sc.add(sun, sun.target, rim, rim.target); s.townSun = sun; s.townRim = rim; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; }
  else { sun = s.key; rim = s.rim; }
  sun.color.set(M.sun.color); sun.intensity = M.sun.intensity; rim.color.set(M.rim.color); rim.intensity = M.rim.intensity; s.hemi.color.set(M.hemi[0]); s.hemi.groundColor.set(M.hemi[1]); s.hemi.intensity = M.hemi[2];
  const h = opts.shadowHalf ?? 17; Object.assign(sun.shadow.camera, { left: -h, right: h, top: h, bottom: -h, near: 0.5, far: 95 }); sun.shadow.camera.updateProjectionMatrix();
  const dir = new THREE.Vector3(...sunOff).normalize().multiplyScalar(38);
  const aim = f => { sun.target.position.set(...f); sun.position.set(f[0] + dir.x, f[1] + dir.y, f[2] + dir.z); rim.target.position.set(...f); rim.position.set(f[0] + M.rim.offset[0], f[1] + M.rim.offset[1], f[2] + M.rim.offset[2]); };
  if (located) { s.aimTownSun = aim; aim([0, 0, 0]); } else { s.sunOffset = [dir.x, dir.y, dir.z]; s.rimOffset = M.rim.offset; }
  // the real lamps: a few point lights that move to the lanterns nearest to the action (they light faces; the glow map lights the set)
  const pool = M.pool ? [0, 1, 2].map(() => { const l = new THREE.PointLight('#ffb968', 0, 10, 2); sc.add(l); return l; }) : [];
  if (s.bloom) [s.bloom.strength, s.bloom.radius, s.bloom.threshold] = M.bloom;
  const life = opts.dress === false ? null : dressTown(s, root, U, M, { doors, shops, lamps, opts, patch: patchTownMaterial, ready: null });
  const look = s.townLook = { mood: moodName, M, U, root, lamps, life, ready: life?.ready ?? Promise.resolve(),
    bloom: { strength: M.bloom[0], radius: M.bloom[1], threshold: M.bloom[2] },
    // main.js calls this after posing a frame: { t, shot, focus, chars, samples() -> [{ t, cam, focus, chars }] } (samples = the same shot a few times, for the automatic clearing)
    tick({ t, shot, focus, samples }) {
      if (!root.visible) return; const lt = life?.clock?.(t) ?? t; U.uT.value = lt; sc.backgroundRotation.y = -lt * 0.0035;
      if (pool.length && focus) { const near = lamps.map(l => ({ l, d: Math.hypot(l.x - focus.x, l.z - focus.z) })).sort((a, b) => a.d - b.d).slice(0, 3);
        pool.forEach((p, i) => { const { l, d } = near[i], k = Math.min(1, 3.4 / d);      // a far lamp is pulled in, so a face is never left black: same direction, softer
          p.position.set(focus.x + (l.x - focus.x) * k, Math.max(1.9, l.y - 0.4), focus.z + (l.z - focus.z) * k); p.intensity = M.pool * (i ? 0.45 : 1) * (0.55 + 0.45 * k); });
        // a gathered crowd is lit from the thing they look at: warm faces across the ring, dark outlines in front
        if (opts.crowd?.gather) { const [gx, gz] = opts.crowd.gather; pool[1].position.set(gx, (opts.crowd.y ?? 1.4) + 1.6, gz); pool[1].intensity = M.pool * 3.2; pool[0].position.y = 4.2; pool[0].intensity *= 0.7; }
        // the third one is the face light: lamp-coloured, always three-quarter from the camera's side, on the side of the nearest lantern
        const c = s.camera.position, dx = c.x - focus.x, dz = c.z - focus.z, L = Math.hypot(dx, dz) || 1, sd = Math.sign(dz * (near[0].l.x - focus.x) - dx * (near[0].l.z - focus.z)) || 1, q = Math.min(3.8, Math.max(Math.min(2.1, L * 0.95), L * 0.5));   // further back in wide shots, so it never burns a spot into something big
        pool[2].position.set(focus.x + (dx / L * 0.72 + sd * dz / L * 0.7) * q, focus.y + 0.75, focus.z + (dz / L * 0.72 - sd * dx / L * 0.7) * q); pool[2].intensity = M.pool * 0.85 * (q / 2.1) ** 2; }
      if (focus) life?.aim(focus, s.camera.position); life?.update(lt, t, shot, samples, own);
    } };
  return look;
}
