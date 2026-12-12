// Particle bursts for story beats (Reel study 12 Dec 2026: the hits sell action with effects, not limb animation).
// Deterministic: each frame is a pure function of the video time, so frames render in any order.
//   import { makeFx } from '../../web/src/engine/fx.js';
//   setup: s.fx = makeFx(s, 220);   per frame (base): s.fx.update(T, [{ at: tm('w:beat:word'), pos: [x, y, z], kind: 'gold' }, ...]);
// kinds: gold (sparkle burst that floats up), frost (blue-white shards that fly out and hang), sparks (warm, fast, fall), glint (one star flash)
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
