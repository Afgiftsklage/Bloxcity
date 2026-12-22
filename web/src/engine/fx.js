// Two layers.
// 1. makeFx: small glowing particles inside the 3D picture (dec18, hour). Kept as it was.
// 2. makeEffects (below): the named toy effects of `export const fx = [...]` in shots.js. Kinds and options: fx-list.mjs.
// Particle bursts for story beats (Reel study 12 Dec 2026: the hits sell action with effects, not limb animation).
// Deterministic: each frame is a pure function of the video time, so frames render in any order.
//   import { makeFx } from '../../web/src/engine/fx.js';
//   setup: s.fx = makeFx(s, 220);   per frame (base): s.fx.update(T, [{ at: tm('w:beat:word'), pos: [x, y, z], kind: 'gold' }, ...]);
// kinds: gold (sparkle burst that floats up), frost (blue-white shards that fly out and hang), sparks (warm, fast, fall), glint (one star flash)
import { fxList, SCREEN } from './fx-list.mjs';
import { FREDOKA_BOLD } from '../../../remotion/src/font.ts';
const KIND = {
  gold: { color: ['#ffe08a', '#ffc94a', '#fff6d0'], n: 34, speed: 1.1, life: 1.4, size: 0.07, grav: -0.35, drag: 2.2 },
  frost: { color: ['#d8f3ff', '#9fd8ff', '#ffffff'], n: 40, speed: 2.2, life: 1.2, size: 0.06, grav: 0, drag: 3.5 },
  sparks: { color: ['#ffb347', '#ffd27a', '#ff8a3d'], n: 26, speed: 2.4, life: 0.7, size: 0.035, grav: 3.5, drag: 1.2 },
  glint: { color: ['#ffffff'], n: 1, speed: 0, life: 0.5, size: 0.35, grav: 0, drag: 0 },
};
const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
export function makeFx(s, max = 220) {
  const T3 = s.THREE, cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,255,255,0.9)'; c.fillRect(30, 2, 4, 60); c.fillRect(2, 30, 60, 4);       // a little star cross
  const tex = new T3.CanvasTexture(cv);
  // one Points cloud with a per-particle size + colour (Points, not Sprites: the AO pass draws Sprites as black squares)
  const pos = new Float32Array(max * 3), col = new Float32Array(max * 3), size = new Float32Array(max);
  const geo = new T3.BufferGeometry(); geo.setAttribute('position', new T3.BufferAttribute(pos, 3)); geo.setAttribute('color', new T3.BufferAttribute(col, 3)); geo.setAttribute('size', new T3.BufferAttribute(size, 1));
  const mat = new T3.ShaderMaterial({ uniforms: { map: { value: tex }, H: { value: 1920 } }, transparent: true, depthWrite: false, blending: T3.AdditiveBlending,
    vertexShader: 'attribute float size; attribute vec3 color; varying vec3 vC; uniform float H; void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * projectionMatrix[1][1] * H * 0.5 / max(0.05, -mv.z); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform sampler2D map; varying vec3 vC; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vC * t.rgb * t.a, 1.0); }' });
  const pts = new T3.Points(geo, mat); pts.frustumCulled = false; pts.castShadow = false; s.scene.add(pts);
  const C = new T3.Color();
  const pool = Array.from({ length: max }, (_, i) => ({ visible: false, position: { set: (x, y, z) => { pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; } },
    scale: { set: v => { size[i] = v; } }, material: { color: { set: c => { C.set(c); col[i * 3] = C.r; col[i * 3 + 1] = C.g; col[i * 3 + 2] = C.b; } }, set opacity(o) { col[i * 3] *= o; col[i * 3 + 1] *= o; col[i * 3 + 2] *= o; } } }));
  return {
    ...s.fx,                                              // s.fx also holds the ao / dof / bloom switches: assigning `s.fx = makeFx(s)` must not drop them
    update(T, events) {
      let used = 0;
      for (const [ei, e] of events.entries()) {
        const K = { ...KIND[e.kind ?? 'gold'], ...e }, u = T - e.at; if (u < 0 || u > K.life) continue;
        const P = typeof e.pos === 'function' ? e.pos() : e.pos; if (!P) continue;
        for (let i = 0; i < K.n && used < max; i++) {
          const sp = pool[used++], r1 = rnd(i, ei), r2 = rnd(i, ei + 7), r3 = rnd(i, ei + 13), r4 = rnd(i, ei + 19);
          const th = r1 * Math.PI * 2, ph = Math.acos(2 * r2 - 1), v = K.speed * (0.4 + 0.6 * r3) * (e.spread ?? 1);
          const d = K.drag ? (1 - Math.exp(-K.drag * u)) / K.drag : u, life = K.life * (0.6 + 0.4 * r4), k = u / life;
          if (k > 1) { sp.visible = false; size[used - 1] = 0; continue; }
          sp.visible = true;
          sp.position.set(P[0] + Math.sin(ph) * Math.cos(th) * v * d, P[1] + Math.cos(ph) * v * d * 0.8 - 0.5 * K.grav * u * u, P[2] + Math.sin(ph) * Math.sin(th) * v * d);
          const tw = 0.65 + 0.35 * Math.sin(u * 30 + i), sz = K.size * (e.scale ?? 1) * (K.n === 1 ? Math.sin(Math.PI * k) * 1.3 : (0.6 + 0.8 * r3) * tw);
          sp.scale.set(sz, sz, sz); sp.material.color.set(K.color[i % K.color.length]); sp.material.opacity = Math.min(1, (1 - k) * 1.6) * Math.min(1, u * 12);
        }
      }
      for (let i = 0; i < max; i++) if (i >= used || !pool[i].visible) size[i] = 0;
      geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = geo.attributes.size.needsUpdate = true;
    },
  };
}

// ---- layer 2: named toy effects -------------------------------------------------------------------------------------------------------
// Drawn on top of the finished picture (after depth of field, bloom and grade), so they stay crisp and saturated like stickers at phone size.
// They still live in the 3D space: placed on a character or a point, scaled with it, hidden behind whatever stands in front of them.
// Pure function of the frame: seeded per effect, no state between frames, so parallel workers can draw them in any order.
// Rules built in: never over a face (the pixels of every visible head that faces the camera are left alone), faded behind the caption band,
// kept inside the safe zones (the big sticker), and over at the cut unless the effect says `through: true`.
const INK = '#151a2e', TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), eo = k => 1 - (1 - clamp(k)) ** 3;
const spring = f => [0.55, 1.22, 1.1, 0.97, 1][Math.min(4, Math.max(0, Math.floor(f)))];                                 // same pop as the captions
const S = 512, COLS = 5, CELLS = {};
// atlas colours are channels, not colours: red = the effect's own colour, green = white highlight, black = outline
const TINT = '#f00', LIGHT = '#0f0';
function drawAtlas(font) {
  const cv = document.createElement('canvas'); cv.width = S * COLS; cv.height = S * 4; const c = cv.getContext('2d'); let n = 0;
  const cell = (name, fn) => { const x = (n % COLS) * S, y = Math.floor(n / COLS) * S; c.save(); c.beginPath(); c.rect(x, y, S, S); c.clip(); c.translate(x + S / 2, y + S / 2); c.lineJoin = 'round'; c.lineCap = 'round'; fn(); c.restore(); CELLS[name] = n++; };
  const inked = (path, w = 34, fill = TINT) => { path(); c.lineWidth = w * 2; c.strokeStyle = '#000'; c.stroke(); path(); c.fillStyle = fill; c.fill(); };
  const starPath = (pts, R, r, a0 = -Math.PI / 2, jit = 0) => () => { c.beginPath(); for (let i = 0; i < pts * 2; i++) { const a = a0 + i * Math.PI / pts, q = i % 2 ? r : R * (1 - jit * rnd(i, 3)); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); };
  const blob = (w, f) => { const g = c.createRadialGradient(0, 0, 0, 0, 0, w); f.forEach(([p, a]) => g.addColorStop(p, `rgba(255,0,0,${a})`)); c.fillStyle = g; c.fillRect(-S / 2, -S / 2, S, S); };
  cell('burst', () => { inked(starPath(11, 232, 138, -Math.PI / 2, 0.24), 12); });
  cell('puff', () => { const P = [[0, 20, 132], [-104, 44, 92], [104, 50, 88], [-58, -62, 98], [62, -58, 92]]; const all = r2 => { c.beginPath(); for (const [x, y, r] of P) { c.moveTo(x + r + r2, y); c.arc(x, y, r + r2, 0, TAU); } c.fill(); }; c.fillStyle = '#000'; all(20); c.fillStyle = TINT; all(0); c.fillStyle = LIGHT; c.beginPath(); c.ellipse(-62, -88, 44, 26, -0.6, 0, TAU); c.fill(); });
  cell('star5', () => { inked(starPath(5, 190, 92), 30); c.fillStyle = LIGHT; c.beginPath(); c.ellipse(-34, -46, 34, 16, -0.9, 0, TAU); c.fill(); });
  cell('star4', () => { const q = (R, w) => { c.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, b = a + Math.PI / 4; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R, Math.sin(a) * R); c.quadraticCurveTo(Math.cos(b) * w * 0.55, Math.sin(b) * w * 0.55, Math.cos(a + Math.PI / 2) * R, Math.sin(a + Math.PI / 2) * R); } c.closePath(); }; q(236, 60); c.fillStyle = TINT; c.fill(); q(150, 44); c.fillStyle = LIGHT; c.fill(); });
  cell('dot', () => blob(250, [[0, 1], [0.25, 0.62], [0.6, 0.16], [1, 0]]));
  cell('rays', () => { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, w = i % 2 ? 0.09 : 0.14, g = c.createRadialGradient(0, 0, 30, 0, 0, 250); g.addColorStop(0, 'rgba(255,0,0,0.9)'); g.addColorStop(1, 'rgba(255,0,0,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 250, a - w, a + w); c.fill(); } });
  cell('drop', () => { inked(() => { c.beginPath(); c.moveTo(0, -196); c.bezierCurveTo(40, -96, 126, -8, 126, 76); c.arc(0, 76, 126, 0, Math.PI); c.bezierCurveTo(-126, -8, -40, -96, 0, -196); c.closePath(); }, 24); c.fillStyle = LIGHT; c.beginPath(); c.ellipse(-50, 88, 22, 48, 0.3, 0, TAU); c.fill(); });
  cell('heart', () => { inked(() => { c.beginPath(); c.moveTo(0, 176); c.bezierCurveTo(-250, -10, -170, -196, -60, -160); c.bezierCurveTo(-24, -148, -6, -120, 0, -98); c.bezierCurveTo(6, -120, 24, -148, 60, -160); c.bezierCurveTo(170, -196, 250, -10, 0, 176); c.closePath(); }, 26); c.fillStyle = LIGHT; c.beginPath(); c.ellipse(-94, -82, 38, 22, -0.7, 0, TAU); c.fill(); });
  cell('anger', () => { for (const pass of [0, 1]) for (let i = 0; i < 4; i++) { c.save(); c.rotate(i * Math.PI / 2 + 0.12); c.beginPath(); c.moveTo(52, -188); c.quadraticCurveTo(58, -58, 188, -52); c.lineWidth = pass ? 50 : 104; c.strokeStyle = pass ? TINT : '#000'; c.stroke(); c.restore(); } });
  const glyph = (t, px, sq = 1) => () => { c.scale(sq, 1); c.font = `700 ${px}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; const y = px * 0.352; c.lineWidth = 92; c.strokeStyle = '#000'; c.strokeText(t, 0, y); c.lineWidth = 52; c.strokeStyle = LIGHT; c.strokeText(t, 0, y); c.fillStyle = TINT; c.fillText(t, 0, y); };
  cell('!', glyph('!', 470)); cell('?', glyph('?', 430)); cell('!?', glyph('!?', 400, 0.98)); cell('...', glyph('...', 520, 0.86)); cell('z', () => { c.font = `700 400px ${font}`; c.textAlign = 'center'; c.lineWidth = 60; c.strokeStyle = '#000'; c.strokeText('Z', 0, 140); c.fillStyle = TINT; c.fillText('Z', 0, 140); });
  cell('paper', () => { c.fillStyle = TINT; c.fillRect(-170, -170, 340, 340); });
  cell('ring', () => { c.beginPath(); c.arc(0, 0, 200, 0, TAU); c.lineWidth = 58; c.strokeStyle = TINT; c.stroke(); });
  cell('streak', () => { inked(() => { c.beginPath(); c.moveTo(-226, 0); c.quadraticCurveTo(60, -56, 206, -30); c.arc(206, 0, 30, -Math.PI / 2, Math.PI / 2); c.quadraticCurveTo(60, 56, -226, 0); c.closePath(); }, 13); });
  cell('wedge', () => { c.beginPath(); c.moveTo(-250, 0); c.lineTo(250, -250); c.lineTo(250, 250); c.closePath(); c.fillStyle = TINT; c.fill(); });
  cell('full', () => { c.fillStyle = TINT; c.fillRect(-256, -256, 512, 512); });
  return cv;
}

export async function makeEffects(stage, episode, timeline, { wide = false } = {}) {
  const list = fxList(episode, timeline); if (!list.length) return null;
  const T3 = stage.THREE, R = stage.renderer, ff = new FontFace('BloxFx', `url(${FREDOKA_BOLD})`); await ff.load(); document.fonts.add(ff);
  const tex = new T3.CanvasTexture(drawAtlas('BloxFx')); tex.generateMipmaps = true; tex.minFilter = T3.LinearMipmapLinearFilter; tex.premultiplyAlpha = true; tex.anisotropy = 4;
  const MAX = 700, W = R.domElement.width, H = R.domElement.height, attr = { a: 4, b: 4, col: 4, opt: 4 };      // a = centre px + half size px · b = rotation, cell, eye distance, outline tint · col · opt = occlude, face mask, additive, caption fade
  const geo = new T3.InstancedBufferGeometry(); geo.setAttribute('position', new T3.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
  const A = Object.fromEntries(Object.entries(attr).map(([k, n]) => { const b = new T3.InstancedBufferAttribute(new Float32Array(MAX * n), n); geo.setAttribute(k, b); return [k, b]; }));
  const depth = new T3.WebGLRenderTarget(W >> 1, H >> 1, { depthTexture: new T3.DepthTexture(W >> 1, H >> 1, T3.UnsignedIntType) }), MF = 6;
  const uni = { map: { value: tex }, tD: { value: depth.depthTexture }, res: { value: new T3.Vector2(W, H) }, nf: { value: new T3.Vector2() }, faces: { value: Array.from({ length: MF }, () => new T3.Vector4()) }, band: { value: new T3.Vector2() }, ink: { value: new T3.Color(INK).convertLinearToSRGB() } };
  const mat = new T3.ShaderMaterial({ uniforms: uni, transparent: true, side: T3.DoubleSide, depthTest: false, depthWrite: false, blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneMinusSrcAlphaFactor, blendEquation: T3.AddEquation,
    vertexShader: `attribute vec4 a, b, col, opt; uniform vec2 res; varying vec2 vU; varying vec4 vC, vO; varying vec2 vB; varying vec2 vP;
      void main(){ float s = sin(b.x), c = cos(b.x); vec2 q = position.xy * a.zw; vec2 p = a.xy + vec2(q.x * c - q.y * s, q.x * s + q.y * c); vP = p; vC = col; vO = opt; vB = b.zw;
        float n = floor(b.y + 0.5); vec2 cell = vec2(mod(n, ${COLS}.0), floor(n / ${COLS}.0)); vec2 l = position.xy * 0.496 + 0.5; vU = vec2((cell.x + l.x) / ${COLS}.0, 1.0 - (cell.y + l.y) / 4.0);
        gl_Position = vec4(p.x / res.x * 2.0 - 1.0, 1.0 - p.y / res.y * 2.0, 0.0, 1.0); }`,
    fragmentShader: `uniform sampler2D map, tD; uniform vec2 res, nf, band; uniform vec4 faces[${MF}]; uniform vec3 ink; varying vec2 vU, vB, vP; varying vec4 vC, vO;
      void main(){ vec4 t = texture2D(map, vU); if (t.a < 0.004) discard; float k = vC.a; vec2 uv = vec2(vP.x, res.y - vP.y) / res;
        if (vO.x > 0.5) { float d = texture2D(tD, uv).r, z = nf.x * nf.y / (nf.y - d * (nf.y - nf.x)); k *= smoothstep(-0.03, 0.012, z - vB.x); }                    // something stands in front
        if (vO.y > 0.5) for (int i = 0; i < ${MF}; i++) { vec4 f = faces[i]; if (f.z > 0.0) { vec2 q = (vP - f.xy) / f.zw; k *= smoothstep(0.94, 1.06, pow(pow(abs(q.x), 4.0) + pow(abs(q.y), 4.0), 0.25)); } }   // never over a face
        if (vO.w > 0.5 && band.y > band.x) { float y = vP.y / res.y; k *= 1.0 - 0.8 * smoothstep(band.x - 0.02, band.x + 0.01, y) * (1.0 - smoothstep(band.y - 0.01, band.y + 0.02, y)); }                              // quiet behind a caption
        vec3 edge = mix(ink, vC.rgb * 0.5, vB.y); vec3 c = vC.rgb * t.r + vec3(t.g) + edge * max(0.0, t.a - t.r - t.g);
        gl_FragColor = vec4(c * k, t.a * k * (1.0 - vO.z)); }` });
  const mesh = new T3.Mesh(geo, mat); mesh.frustumCulled = false; const scene = new T3.Scene(); scene.add(mesh); const cam2 = new T3.Camera(), depthMat = new T3.MeshBasicMaterial({ colorWrite: false }), V = T3.Vector3, C = new T3.Color();
  const rgb = {}, hex = h => (rgb[h] ??= (C.set(h), C.convertLinearToSRGB(), [C.r, C.g, C.b]));
  let n = 0;
  const put = (cell, x, y, hw, hh, rot, color, alpha, { z = 0, occ = 0, face = 1, add = 0, cap = 1, edge = 0 } = {}) => { if (n >= MAX || alpha <= 0.003 || hw <= 0.3 || hh <= 0.3) return; const c = hex(color), i = n++ * 4;
    A.a.array.set([x, y, hw, hh], i); A.b.array.set([rot, CELLS[cell], z, edge], i); A.col.array.set([c[0], c[1], c[2], alpha], i); A.opt.array.set([occ, face, add, cap], i); };

  function anchor(e) {                                      // -> { p: world point, u: unit = the subject's head radius in metres } or null (not on stage)
    const o = e.on, p = new V(); let u = 0.16, head = null;
    if (typeof o === 'string') { const c = stage.chars[o];
      if (c) { if (!c.group.visible) return null; head = c.headPos(new V()); u = c.headR * c.scale; const feet = c.group.getWorldPosition(new V()); p.copy(e.part === 'head' ? head : e.part === 'feet' ? feet : feet.lerp(head, e.part === 'chest' ? 0.86 : 0.62)); }
      else { const s = stage.tracks?.state(o, stage.fxT), d = episode.trackOnly?.[o] ?? {}; if (!s || s.hide) return null; const h = d.headY ?? 0.3; u = Math.min(0.16, h * 0.42); p.set(s.x, (s.y ?? 0) + (e.part === 'feet' ? 0 : e.part === 'head' ? h : h * 0.6), s.z); } }
    else if (typeof o === 'function') { const q = o(stage); if (!q) return null; if (q.isObject3D) q.getWorldPosition(p); else if (q.isVector3) p.copy(q); else p.set(...q); }
    else if (o) p.set(o[0], o.length > 2 ? o[1] : 0, o.at(-1)); else return { p, u };
    return { p: p.add(new V(e.dx ?? 0, e.dy ?? 0, e.dz ?? 0)), u };
  }
  const DRAW = {
    impact(E) { const { f, k, u, X, Y, col, r } = E, out = 1 - clamp((k - 0.68) / 0.32), g = spring(f) * (0.35 + 0.65 * out), tw = Math.floor(f / 2) % 2 ? 0.14 : -0.08, back = { z: E.z + E.U * 0.55, occ: 1, cap: 0 };
      put('burst', X, Y, 3.5 * u * g, 3.5 * u * g, tw, col ?? '#ff5b45', 1, back); put('burst', X, Y, 2.7 * u * g, 2.7 * u * g, tw + 0.25, '#ffcf3f', 1, back); put('burst', X, Y, 1.7 * u * g, 1.7 * u * g, tw - 0.1, '#ffffff', 1, back);
      for (let i = 0; i < 9; i++) { const a = (i + 0.5 * r(i, 1)) / 9 * TAU, d = (3.1 + 1.9 * eo(k * 1.5)) * u, l = 0.75 * u * (1 - k); put('streak', X + Math.cos(a) * d, Y + Math.sin(a) * d, l, l, a, '#ffffff', 1, back); }
      for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.62 + (r(i, 2) - 0.5) * 0.3, d = (1.2 + 3.4 * eo(k * 1.2)) * u, s = (0.42 + 0.22 * r(i, 3)) * u * out * Math.min(1, f / 2 + 0.4); put('star5', X + Math.cos(a) * d, Y + Math.sin(a) * d + 1.6 * u * k * k, s, s, r(i, 4) * 6 + k * 5, i % 2 ? '#ffcf3f' : '#ffffff', 1); } },
    dust(E) { const { k, u, r, col } = E; for (let i = 0; i < 11; i++) { const a = (i + r(i, 1) * 0.6) / 11 * TAU, d = (0.8 + 2.5 * eo(k * 1.25) * (0.7 + 0.5 * r(i, 2))) * E.U, h = (0.55 + 0.4 * r(i, 4)) * Math.min(1, 0.45 + k * 4) * (1 - clamp((k - 0.4) / 0.6) ** 2);
        const q = E.at(E.p.x + Math.cos(a) * d, E.p.y + (0.95 * h + 0.5 * k * r(i, 3)) * E.U, E.p.z + Math.sin(a) * d * 0.8), s = h * u;      // sits on the ground by its own size, so the floor never slices it flat
        put('puff', q.x, q.y, s, s, (r(i, 5) - 0.5) * 0.9 + k * 0.6, col ?? '#fff6e6', 0.97, { z: q.z - 0.3 * E.U, occ: 1, edge: 0.45, cap: 0 }); } },
    sparkle(E) { const { t, d, u, X, Y, r, col } = E; for (let i = 0; i < 11; i++) { const t0 = i / 11 * Math.max(0.05, d - 0.45), k = (t - t0) / 0.45; if (k < 0 || k > 1) continue; const a = i * 2.4 + r(i, 1), rad = (1 + 1.5 * r(i, 2)) * u, s = Math.sin(Math.PI * k) * (0.65 + 0.7 * r(i, 3)) * u, x = X + Math.cos(a) * rad, y = Y + Math.sin(a) * rad * 0.9 - 0.4 * u * k;
        put('dot', x, y, s * 1.1, s * 1.1, 0, col ?? '#ffc23c', 0.55, { add: 1 }); put('star4', x, y, s, s, (r(i, 4) - 0.5) * 0.5 + k * 0.5, i % 3 ? col ?? '#ffd75a' : '#ffffff', 1); } },
    glow(E) { const { t, k, d, u, X, Y, col } = E, e = clamp(t / 0.16) * clamp((d - t) / 0.35), s = (4.6 + 0.4 * Math.sin(t * 6)) * u, back = { z: E.z + E.U * 1.0, occ: 1, add: 1, cap: 0 }; put('dot', X, Y, s, s, 0, col ?? '#ffb833', 0.95 * e, back); put('rays', X, Y, s * 1.15, s * 1.15, t * 0.7, col ?? '#ffd873', 0.6 * e, back); put('rays', X, Y, s * 0.85, s * 0.85, -t * 0.5, '#fff0c0', 0.4 * e, back); },
    steam(E) { const { t, d, u, X, Y, r } = E; for (const sd of [-1, 1]) for (let i = 0; i < 6; i++) { const t0 = i * 0.13, q = (t - t0) / 0.5; if (q < 0 || q > 1 || t0 > d - 0.4) continue; const s = (0.3 + 0.42 * eo(q)) * u * (1 - q ** 3); put('puff', X + sd * (1.05 + 1.5 * eo(q)) * u, Y - (0.25 + 0.75 * q + 0.3 * r(i, sd + 3)) * u, s, s, sd * q, '#ffffff', 0.95, { edge: 0.6 }); }
      const g = spring(E.f) * (1 + 0.13 * Math.sin(t * 22)) * Math.min(1, (d - t) / 0.1), a = 0.62 * u * g; put('anger', X + 0.95 * u, Y - 1.2 * u, a, a, 0, '#ff3b30', 1, { face: 0 }); },
    sweat(E) { const { t, u, X, Y, r } = E; for (let i = 0; i < 8; i++) { const t0 = i < 4 ? 0 : 0.28, q = (t - t0) / 0.55; if (q < 0 || q > 1) continue; const sd = i % 2 ? 1 : -1, vx = sd * (1 + 1.3 * r(i, 1)), vy = -(2.5 + 1.3 * r(i, 2)), x = X + (sd * 1.05 + vx * q) * u, y = Y + (-0.75 + vy * q + 4.2 * q * q) * u, a = Math.atan2(vy + 8.4 * q, vx), s = (0.42 + 0.16 * r(i, 3)) * u * Math.min(1, (1 - q) * 5) * Math.min(1, 0.5 + q * 6); put('drop', x, y, s, s, a + Math.PI / 2 + Math.PI, '#58c4ff', 1); } },
    pop(E) { const { f, t, d, u, X, Y, col } = E, txt = CELLS[E.e.text ?? '!'] == null ? '!' : E.e.text ?? '!', g = spring(f) * Math.min(1, (d - t) / 0.1), s = clamp(1.15 * u, 0.1 * W, 0.17 * W) * (E.e.size ?? 1) * g, shakeK = Math.max(0, 1 - f / 9), sx = E.e.side ?? 1;
      const lo = W * 0.04 + s * 0.8, hi = W * (wide ? 0.96 : 0.85) - s * 0.8, top = H * 0.145 + s * 0.8, want = Y - 1.35 * u - s * 0.75; const room = want >= top - s * 0.1, x = room ? clamp(X + sx * 0.62 * u, lo, hi) : hi - X > X - lo ? hi : lo, y = clamp(want, top, H * 0.56);      // no room over a tall head: the free top corner instead of the forehead
      put(txt, x + Math.sin(f * 2.6) * 0.09 * u * shakeK, y, s, s, sx * 0.14 + 0.04 * Math.sin(t * 7), col ?? (txt.includes('!') ? '#ff4b3a' : txt === '?' ? '#ffcf3f' : '#ffffff'), 1, { face: 0, cap: 0 }); },
    stars(E) { const { t, d, u, X, Y } = E, e = Math.min(1, t / 0.12, (d - t) / 0.15); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + t * 5.2, s = 0.42 * u * e * (1 + 0.25 * Math.sin(a)); put('star5', X + Math.cos(a) * 1.5 * u, Y - 1.5 * u + Math.sin(a) * 0.4 * u, s, s, t * 4 + i, i % 2 ? '#ffffff' : '#ffcf3f', 1, { z: E.z - Math.sin(a) * E.U * 1.3, occ: 1 }); } },
    hearts(E) { const { t, d, u, X, Y, r, col } = E; for (let i = 0; i < 7; i++) { const t0 = i / 7 * (d - 0.8), q = (t - t0) / 0.8; if (q < 0 || q > 1) continue; const sd = i % 2 ? 1 : -1, s = (0.36 + 0.24 * r(i, 1)) * u * Math.min(1, 0.4 + q * 6) * (1 - q ** 4); put('heart', X + sd * (0.7 + 0.6 * r(i, 2)) * u + Math.sin(q * 7 + i) * 0.18 * u, Y - (0.7 + 2 * q) * u, s, s, sd * 0.2 + Math.sin(q * 7 + i) * 0.16, col ?? '#ff5f8f', 1); } },
    zzz(E) { const { t, d, u, Y } = E, sd = E.X + 3 * u > W * 0.85 ? -1 : 1, X = clamp(E.X, W * 0.1, W * 0.8); for (let i = 0; i < 6; i++) { const q = (t - i * 0.55) / 1.6; if (q < 0 || q > 1) continue; const s = (0.26 + 0.5 * q) * u * Math.min(1, q * 8, (1 - q) * 5, (d - t) * 6); put('z', X + sd * (0.7 + 1.3 * q + 0.16 * Math.sin(q * 8)) * u, Y - (0.8 + 2.1 * q) * u, s, s, sd * (0.18 + 0.14 * Math.sin(q * 6)), '#bfe0ff', 1); } },
    confetti(E) { const { t, d, u, r } = E, K = ['#ff5b45', '#ffcf3f', '#4fd16b', '#4bb4ff', '#ff7ac6', '#ffffff'], n2 = E.e.n ?? 90; for (let i = 0; i < n2; i++) { const sd = i % 2 ? 1 : -1, a = -Math.PI / 2 + sd * (0.12 + 0.75 * r(i, 1)), v = (9 + 9 * r(i, 2)) * u, dr = 2.6, m = (1 - Math.exp(-dr * t)) / dr, x = E.X + Math.cos(a) * v * m + Math.sin(t * (3 + 3 * r(i, 3)) + i) * 0.3 * u * Math.min(1, t * 2), y = E.Y - 0.6 * u + Math.sin(a) * v * m + 2.3 * u * t * t, fl = Math.cos(t * (9 + 8 * r(i, 4)) + i), s = (0.13 + 0.07 * r(i, 5)) * u * clamp((d - t) / 0.35); put('paper', x, y, s * 1.4, s * Math.max(0.14, Math.abs(fl)), r(i, 6) * 6 + t * (r(i, 7) - 0.5) * 8, K[i % K.length], 1, { edge: 1 }); } },
    splash(E) { const { k, u, r, col } = E, c = col ?? '#6fd0ff', g = E.at(E.p.x, E.p.y + 0.01, E.p.z); for (const j of [0, 0.22]) { const q = clamp((k - j) / 0.7); if (q > 0 && q < 1) put('ring', g.x, g.y, (0.8 + 2.9 * eo(q)) * u, (0.8 + 2.9 * eo(q)) * u * 0.3, 0, '#ffffff', 0.75 * (1 - q), { z: g.z - 0.1, occ: 1 }); }
      for (let i = 0; i < 14; i++) { const a = -Math.PI / 2 + (i - 6.5) * 0.17, v = (5 + 3.5 * r(i, 1)) * u, x = g.x + Math.cos(a) * v * k * 0.85, vy = Math.sin(a) * v, y = g.y + vy * k + 6.2 * u * k * k, s = (0.24 + 0.2 * r(i, 2)) * u * Math.min(1, (1 - k) * 4); if (y < g.y + 0.3 * u) put('drop', x, y, s, s, Math.atan2(vy + 12.4 * u * k, Math.cos(a) * v) - Math.PI / 2, c, 1, { z: g.z - 0.06, occ: 1 }); } },
    speed(E) { const { f, k, col } = E, on2 = Math.floor(f / 2), e = Math.min(1, 0.6 + f / 3) * (1 - clamp((k - 0.6) / 0.4)), cx = clamp(E.X, W * 0.3, W * 0.7), cy = clamp(E.Y, H * 0.25, H * 0.55), R0 = 0.44 * W; for (let i = 0; i < 34; i++) { const a = (i + 0.7 * E.r(i, on2)) / 34 * TAU, ca = Math.cos(a), sa = Math.sin(a), edge = Math.min(ca > 0 ? (W - cx) / ca : -cx / (ca || 1e-6), sa > 0 ? (H - cy) / sa : -cy / (sa || 1e-6)), in0 = Math.max(R0, edge * (0.5 + 0.34 * E.r(i, on2 + 9))), len = edge + 60 - in0; if (len < 30) continue; put('wedge', cx + ca * (in0 + len / 2), cy + sa * (in0 + len / 2), len / 2, (8 + 17 * E.r(i, on2 + 5)) * (W / 1080), a, col ?? '#ffffff', 0.92 * e, { cap: 1 }); } },
    impactframe() {}, hitstop() {},                         // whole-frame kinds: engine/vfx.js draws them
    flash(E) { put('full', W / 2, H / 2, W / 2 + 4, H / 2 + 4, 0, E.col ?? '#ffffff', [0.72, 0.5, 0.32, 0.18, 0.08, 0.03][E.f] ?? 0, { face: 0, cap: 0 }); },
  };

  function draw(info, frame) {
    const cam = stage.camera, fps = timeline.fps, T = frame / fps, shot = info.shot; stage.fxT = (frame + 0.5) / fps; n = 0; let occ = false;
    const on = list.filter(e => { if (SCREEN.has(e.do) && e.do !== 'flash') return false; const f0 = Math.round(e.t * fps), s0 = Math.round(shot.start * fps); if (frame < f0 || frame >= f0 + Math.round(e.dur * fps)) return false; return e.through || f0 >= s0 - 3; });     // over at the cut (an effect up to 3 frames before a cut belongs to the new shot)
    if (!on.length) return 0;
    cam.updateMatrixWorld(); const pr = cam.projectionMatrix.elements[5] * H / 2, q0 = new V(), at = (x, y, z) => { q0.set(x, y, z).applyMatrix4(cam.matrixWorldInverse); const zz = -q0.z; q0.applyMatrix4(cam.projectionMatrix); return { x: (q0.x + 1) / 2 * W, y: (1 - q0.y) / 2 * H, z: zz }; };
    // the faces that look at the camera
    let nf = 0; const fwd = new V(), q = new T3.Quaternion(); for (const v of uni.faces.value) v.set(0, 0, 0, 0);
    for (const c of Object.values(stage.chars)) { if (!c.group.visible || nf >= MF) continue; const h = c.headPos(new V()), a = at(h.x, h.y, h.z); if (a.z < 0.05) continue; c.head.getWorldQuaternion(q); fwd.set(0, 0, 1).applyQuaternion(q); if (fwd.dot(h.clone().sub(cam.position).normalize()) > 0.25) continue; const r2 = c.headR * c.scale * pr / a.z; uni.faces.value[nf++].set(a.x, a.y, r2 * 0.95, r2 * 0.84); }
    const capOn = !wide && (timeline.captions ?? []).some(c => T >= c.startMs / 1000 - 0.05 && T < c.endMs / 1000 + 0.3), lastCap = (timeline.captions ?? []).at(-1), isEnd = lastCap && T >= lastCap.startMs / 1000 - 0.7; uni.band.value.set(...(capOn || isEnd ? (isEnd ? [0.59, 0.79] : [0.635, 0.725]) : [0, 0]));
    for (const e of on) {
      const A0 = anchor(e); if (!A0) continue; const s = at(A0.p.x, A0.p.y, A0.p.z); if (s.z < 0.08 && e.do !== 'flash') continue;
      const f = frame - Math.round(e.t * fps), size = e.do === 'pop' ? 1 : e.size ?? 1, u = clamp(A0.u * pr / Math.max(0.08, s.z), 0.05 * W, 0.17 * W) * size, t = f / fps;           // unit in px: big enough for a phone in a wide shot, not a wall of colour in a close-up
      DRAW[e.do]({ e, f, t, d: e.dur, k: t / e.dur, u, U: u * s.z / pr, X: s.x, Y: s.y, z: s.z, p: A0.p, at, col: e.color, r: (i, j) => rnd(i * 1.7 + e.i * 13.1, j * 2.3 + 1) });
    }
    if (!n) return 0;
    for (let i = 0; i < n; i++) if (A.opt.array[i * 4] > 0.5) { occ = true; break; }
    if (occ) {                                              // a half-size depth picture, only on frames where an effect can go behind something
      const hid = []; stage.scene.traverse(o => { if (o.visible && (o.isPoints || o.isLine || o.isSprite || (o.isMesh && [].concat(o.material).every(m => m.transparent && m.opacity < 0.9 || m.blending === T3.AdditiveBlending)))) { hid.push(o); o.visible = false; } });
      const bg = stage.scene.background, om = stage.scene.overrideMaterial, sh = R.shadowMap.autoUpdate; stage.scene.background = null; stage.scene.overrideMaterial = depthMat; R.shadowMap.autoUpdate = false;
      R.setRenderTarget(depth); R.clear(); R.render(stage.scene, cam); R.setRenderTarget(null); stage.scene.background = bg; stage.scene.overrideMaterial = om; R.shadowMap.autoUpdate = sh; for (const o of hid) o.visible = true;
    }
    uni.nf.value.set(cam.near, cam.far); geo.instanceCount = n; for (const b of Object.values(A)) b.needsUpdate = true;
    const ac = R.autoClear; R.autoClear = false; R.setRenderTarget(null); R.render(scene, cam2); R.autoClear = ac; return n;
  }
  return { list, draw };
}
