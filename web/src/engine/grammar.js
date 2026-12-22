// Camera grammar v2: say WHO and HOW BIG, the engine finds the camera. One continuous scene (everyone on their own track), covered like a film:
// a cut or a settled move every 1-2.5 s, faces big enough for a phone, eyes at the same height in every shot, nobody under the captions.
// Pure (no three.js): tools/retime.mjs runs check() on it. Opt-in: an episode gets it by building its camera with edit() instead of a list of takes.
//
//   import { edit, shot, on, both, ots, prop } from '../../web/src/engine/grammar.js';
//   export const scene = { tracks: {...}, camera: edit('room', [
//     shot(0,               both(['dottie', 'pepper'])),                          // both faces fitted into the 9:16 frame
//     shot('w:hook:dottie', on('bean', 'mcu')),                                     // Bean's face, 36 % of the frame width, angle chosen for you
//     shot('w:shh:dog',     prop([0.3, 0.17, -0.8], 0.3)),                          // INSERT: an object 0.3 m wide
//     shot('b:mom',         ots('dottie', 'mom')),                                  // over Dottie's shoulder onto Mom
//     shot('b:champ',       on('dottie', 'cu'), { punch: 'w:champ:champion' }),     // lens punch on the word
//     shot('b:star',        on('mom', 'mcu'), { to: prop({ on: 'mom', up: 0.05, fwd: 0.35 }, 0.2), when: 'w:star:star', dur: 0.8 }),   // one real move
//   ], { react: ['bean'] }) };
//
// A shot runs until the next one. Sizes = face width / frame width: ecu 72 %, cu 52 %, mcu 36 %, ms 24 %, ws 14 % (or a number: on('mom', 0.45)).
// What you get without asking (each can be overridden per shot):
//   lens + distance per size; eyes on one line across cuts; looking room; the camera angle (three-quarter on the face, inside the room, nobody in
//   the way, on the same side of the conversation); a slow push that is moving on the first frame and settles (no handheld wobble); focus on
//   the face plane; and a cut-in when a shot would sit longer than 3 s (a listener's reaction, then the speaker closer), on a word start.
import { lerp } from './util.js';
import { blend, project } from './cam.js';
import { HEAD_Y } from './tracks.js';

const DEG = 180 / Math.PI, sat = x => Math.min(1, Math.max(0, x)), wrap = a => ((a + 180) % 360 + 360) % 360 - 180;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => a.map(v => v * k);
const len = a => Math.hypot(...a), dist = (a, b) => len(sub(a, b)), hdir = az => [Math.sin(az / DEG), 0, Math.cos(az / DEG)], azOf = v => Math.atan2(v[0], v[2]) * DEG;
const ASPECT = 9 / 16, HEAD_W = 0.27;                     // head width at scale 1 (the block and the toy head are both about this wide)
export const ROOM = { x: [-2.33, 2.33], y: [0.08, 2.62], z: [-2.33, 2.33] };
// the cozy room's fixed furniture: the lens sees past it and never sits in it. Boxes [x0, x1, y0, y1, z0, z1]; an episode adds its own (`avoid`), `node tools/shotlint.mjs <ep> --boxes` prints them
export const ROOM_BOXES = { bed: [-2.35, -1.17, 0, 0.62, -2.4, -0.38], headboard: [-2.35, -1.21, 0, 1.24, -2.4, -2.28], nightstand: [-1.16, -0.68, 0, 0.64, -2.35, -1.89], couch: [0.4, 2.24, 0, 0.55, -2.35, -1.47], 'couch back': [0.47, 2.17, 0, 1.01, -2.35, -2.1],
  lamp: [1.92, 2.32, 1.24, 1.56, -1.15, -0.75], bookshelf: [2.06, 2.38, 0, 1.9, 0.13, 1.37], plant: [-2.25, -1.75, 0, 1.22, 1.65, 2.33] };
// share of the frame width | lens (vertical fov) | where the middle of the head sits (NDC y, 0 = middle of the frame; captions start at -0.27)
export const SIZES = {
  ecu: { share: 0.72, fov: 30, y: 0.20 }, cu: { share: 0.52, fov: 32, y: 0.26 }, mcu: { share: 0.36, fov: 35, y: 0.30 },
  ms: { share: 0.24, fov: 38, y: 0.34 }, ws: { share: 0.14, fov: 44, y: 0.32 },
};
const sizeOf = z => typeof z === 'number' ? { share: z, fov: lerp(46, 30, sat((z - 0.1) / 0.6)), y: lerp(0.34, 0.2, sat((z - 0.24) / 0.5)) } : SIZES[z] ?? (() => { throw new Error(`grammar: unknown shot size "${z}" (ecu, cu, mcu, ms, ws or a number)`); })();

// ---- easing. settle: full speed on the first frame, a long soft stop (a move that starts ON a cut). glide: quick start, long soft stop (a move inside a shot).
export const settle = u => 1 - (1 - sat(u)) ** 2.4;
export const glide = (u, k = 0.28) => { u = sat(u); const A = k / 2 + (1 - k) / 3; return (u < k ? u * u / (2 * k) : k / 2 + (1 - k) / 3 * (1 - ((1 - u) / (1 - k)) ** 3)) / A; };

// ---- what the camera looks at
export const on = (who, size = 'mcu', o = {}) => ({ kind: 'on', who, size, ...o });          // o: side (deg off the face), h (camera height above the eyes, m), x / y (NDC), fov; w (width in m) + fwd / up (aim offset) for animals
export const both = (who, o = {}) => ({ kind: 'both', who, ...o });                            // 2-4 names or points; o: az (world deg, 0 = from the viewer's side), h, pad, y, fov
export const ots = (over, who, o = {}) => ({ kind: 'ots', over, who, ...o });                  // over a shoulder; o: share, shoulder (+1 / -1), back (m)
export const prop = (at, w = 0.3, o = {}) => ({ kind: 'prop', at, w, ...o });                  // an object: point | name | { on, fwd, side, up } | { hand: 'mom' (+ left: true) } = what she holds; w = its width in m; o: share, az, pitch, y
export const free = (pos, look, o = {}) => ({ kind: 'free', pos, look, ...o });                // by hand, like cam.F; o: fov, subject
// a shot: from `at` until the next shot. o: move 'creep' (default) | 'push' | 'pull' | 'arc' | 'hold'; to + when (+ dur; default: as long as the distance needs): one real move; punch: a time;
// focus: who / point; rack: { to, at, dur }; follow: false = tripod (pans, doesn't travel); trace: false = don't match the last shot's eye position;
// place + bounds + avoid: a shot in another place (bounds: null = outdoors); fill: false = no automatic cut-ins in this shot
export const shot = (at, frame, o = {}) => ({ at, frame, ...o });
export function edit(place, shots, o = {}) { const e = [...shots]; e.grammar = 2; e.place = place; e.opts = { bounds: ROOM, fill: true, maxHold: 3.0, react: null, ...o }; e.opts.avoid = { ...(e.opts.bounds === ROOM ? ROOM_BOXES : {}), ...(o.avoid ?? {}) }; return e; }

export function compileEdit(E, when, tracks, { duration = null } = {}) {
  const O = E.opts, names = tracks?.names ?? [];
  // the room of the current shot: a shot in another place brings its own `bounds` (null = outdoors) and `avoid`
  const OPEN = { x: [-1e3, 1e3], y: [0.08, 1e3], z: [-1e3, 1e3] }; let B = O.bounds ?? OPEN, boxes = Object.entries(O.avoid);
  const enter = s => { B = s.bounds === undefined ? O.bounds ?? OPEN : s.bounds ?? OPEN; boxes = Object.entries(s.avoid ?? (s.bounds === undefined || s.bounds === O.bounds ? O.avoid : {})); };
  // ---- where a head REALLY is (tracks.head ignores sitting, bending and leaning; a close-up can't)
  const rawHead = (n, t) => {
    const s = tracks.state(n, t), sc = (s.headY - s.y) / HEAD_Y, rig = s.headY - s.y > 0.5, p = rig ? s.pose ?? {} : {}, L = rig ? 0.425 * sc : 0;
    const lean = (p.torso?.[0] ?? 0) / DEG, tip = (p.torso?.[2] ?? 0) / DEG, f = s.face / DEG, fw = L * Math.sin(lean), rt = L * Math.sin(tip) * Math.cos(lean);
    return { p: [s.x + Math.sin(f) * fw + Math.cos(f) * rt, s.headY - L + L * Math.cos(lean) * Math.cos(tip) + (rig ? p.lift ?? 0 : 0), s.z + Math.cos(f) * fw - Math.sin(f) * rt],
      yaw: s.face + (p.torso?.[1] ?? 0) * 0.8 + (p.head?.[1] ?? 0), pitch: (p.head?.[0] ?? 0) - (p.torso?.[0] ?? 0), arms: rig ? [[p.armL, p.elbowL, 1], [p.armR, p.elbowR, -1]] : [], lean: p.torso?.[0] ?? 0, body: s.face, sc: rig ? sc : 0.8, hide: s.hide, y: s.y };
  };
  const cache = new Map();
  function head(n, t, a = -1e9, b = 1e9) {                 // averaged over 0.35 s inside the shot: follows the actor without copying every nod
    if (!names.includes(n)) throw new Error(`grammar: no track for "${n}"`);
    const key = `${n}|${t.toFixed(4)}|${a.toFixed(3)}`; let r = cache.get(key); if (r) return r;
    let P = [0, 0, 0], w = 0, sx = 0, sz = 0, pi = 0; const c = rawHead(n, Math.max(0, t));
    for (let i = 0; i <= 6; i++) { const tt = Math.min(b, Math.max(a, 0, t - 0.3 + i * 0.06)), k = Math.sin(Math.PI * (i + 1) / 8), h = rawHead(n, tt); P = add(P, mul(h.p, k)); sx += k * Math.sin(h.yaw / DEG); sz += k * Math.cos(h.yaw / DEG); pi += k * h.pitch; w += k; }
    r = { ...c, p: mul(P, 1 / w), yaw: Math.atan2(sx, sz) * DEG, pitch: pi / w }; cache.set(key, r); return r;
  }
  // the head `on` aims at; fwd / up move the aim point (an animal's muzzle is in front of its track point)
  const target = (f, t, s) => { const h = head(f.who, t, s.a, s.b); return f.fwd || f.up ? { ...h, p: add(h.p, add(mul(hdir(h.body), f.fwd ?? 0), [0, f.up ?? 0, 0])) } : h; };
  const point = (p, t, s) => typeof p === 'string' ? head(p, t, s?.a, s?.b).p : p?.hand ? arms(rawHead(p.hand, t))[p.left ? 2 : 5] : p?.on ? (() => { const h = head(p.on, t, s?.a, s?.b), f = hdir(h.body), r = [f[2], 0, -f[0]]; return add(add(h.p, mul(f, p.fwd ?? 0)), add(mul(r, p.side ?? 0), [0, p.up ?? 0, 0])); })() : typeof p === 'function' ? p(t) : p;
  const inBox = (p, m = 0.1) => boxes.some(([, b]) => p[0] > b[0] - m && p[0] < b[1] + m && p[1] > b[2] - m && p[1] < b[3] + m && p[2] > b[4] - m && p[2] < b[5] + m);
  const inRoom = (p, m = 0.1) => p[0] > B.x[0] + m && p[0] < B.x[1] - m && p[2] > B.z[0] + m && p[2] < B.z[1] - m;
  const room = (from, dir, d) => { let k = d; for (let i = 0; i < 40 && (!inRoom(add(from, mul(dir, k))) || inBox(add(from, mul(dir, k)))); i++) k -= d / 40; return Math.max(0.35, k); };   // how far back the camera can go
  // turn the camera until point p lands on (x, y) of the screen
  function aim(pos, p, fov, x, y) {
    let d = sub(p, pos), yaw = Math.atan2(d[0], d[2]), pit = Math.atan2(d[1], Math.hypot(d[0], d[2])); const D = len(d), th = Math.tan(fov / 2 / DEG);
    let look; for (let i = 0; i < 6; i++) { look = add(pos, [Math.sin(yaw) * Math.cos(pit) * D, Math.sin(pit) * D, Math.cos(yaw) * Math.cos(pit) * D]); const q = project({ pos, look, fov }, p, ASPECT); if (!q) break; yaw += Math.atan((x - q[0]) * th * ASPECT); pit -= Math.atan((y - q[1]) * th); }
    return look;
  }
  // elbows and hands from the pose (so nobody's raised arm ends up in front of a face, not even their own)
  const arms = h => h.arms.flatMap(([a, e, q]) => { const f = hdir(h.body), r = [f[2], 0, -f[0]], u = (a?.[0] ?? 0) - h.lean, o = (a?.[1] ?? 0) / DEG, dir = x => { const v = x / DEG; return add(mul(f, Math.sin(v) * Math.cos(o)), add(mul(r, q * Math.sin(o)), [0, -Math.cos(v) * Math.cos(o), 0])); };
    const sh = add(add(h.p, [0, -0.17 * h.sc, 0]), mul(r, q * 0.19 * h.sc)), el = add(sh, mul(dir(u), 0.15 * h.sc)), hand = add(el, mul(dir(u + (e ?? 0)), 0.17 * h.sc)); return [el, mul(add(el, hand), 0.5), hand]; });
  const nearRay = (pos, p, q, r) => { const v = sub(p, pos), u = ((q[0] - pos[0]) * v[0] + (q[1] - pos[1]) * v[1] + (q[2] - pos[2]) * v[2]) / (len(v) ** 2 || 1); return u > 0 && u < 0.99 && dist(add(pos, mul(v, u)), q) < r + 0.13 * sat(u); };      // the view of a face is a cone, not a line
  // is somebody (or a piece of furniture named in `avoid`) between the lens and the point?
  function blocked(pos, p, t, skip) {
    const v = [p[0] - pos[0], p[2] - pos[2]], L2 = v[0] ** 2 + v[1] ** 2 || 1e-6; let hit = null;
    const test = (x, z, r, top, name) => { const u = ((x - pos[0]) * v[0] + (z - pos[2]) * v[1]) / L2; if (u < -0.02 || u > 0.93) return; const dx = pos[0] + v[0] * u - x, dz = pos[2] + v[1] * u - z; if (Math.hypot(dx, dz) < r + 0.08 * sat(u) && lerp(pos[1], p[1], sat(u)) - 0.16 * sat(u) < top) hit ??= name; };
    for (const n of names) { if (skip.includes(n)) continue; const h = rawHead(n, t); if (h.hide) continue; test(h.p[0], h.p[2], h.sc < 1 ? 0.16 : 0.21 * h.sc, h.p[1] + 0.17 * h.sc, n);
      if (arms(h).some(q => nearRay(pos, p, q, 0.1 * h.sc))) hit ??= n + "'s arm"; }
    for (const [name, b] of boxes) { let lo = 0, hi = 0.86; for (let k = 0; k < 3; k++) { const d = p[k] - pos[k], a0 = (b[k * 2] - pos[k]) / (d || 1e-9), a1 = (b[k * 2 + 1] - pos[k]) / (d || 1e-9); lo = Math.max(lo, Math.min(a0, a1)); hi = Math.min(hi, Math.max(a0, a1)); } if (lo < hi) hit ??= name; }
    return hit;
  }
  const rawArms = (h, t, n, pos) => arms(rawHead(n, t)).some(q => nearRay(pos, h.p, q, 0.13 * h.sc));
  const faceVis = (h, pos) => { const d = sub(pos, h.p), f = hdir(h.yaw), c = Math.cos(h.pitch / DEG); return (d[0] * f[0] * c + d[1] * Math.sin(h.pitch / DEG) + d[2] * f[2] * c) / (len(d) || 1); };      // 1 = straight on, 0 = profile, < 0 = back of the head

  // ---- the solved framing of a spec at time t. plan = what was decided once per shot (angle, eye position), so nothing jumps inside a shot
  function solve(f, t, plan, s) {
    if (f.kind === 'free') { const look = point(f.look, t, s), pos = point(f.pos, t, s); return { pos, look, fov: f.fov ?? 38, focus: f.focus ? point(f.focus, t, s) : look }; }
    if (f.kind === 'on') {
      const z = sizeOf(f.size), h = plan.anchor && f.follow === false ? plan.anchor : target(f, t, s), w = (f.w ?? HEAD_W * h.sc), fov0 = f.fov ?? z.fov;
      const want = w / z.share / (2 * Math.tan(fov0 / 2 / DEG) * ASPECT), dir = hdir(plan.az), d = Math.min(want, plan.d ?? 1e9), up = Math.max(0.14 - h.p[1], f.h ?? plan.h ?? 0.05 * h.sc);
      const fov = Math.min(64, 2 * Math.atan(w / z.share / (2 * d * ASPECT)) * DEG), pos = add(h.p, add(mul(dir, d), [0, up, 0])), live = target(f, t, s);
      return { pos, look: aim(pos, live.p, fov, plan.x, f.y ?? z.y), fov, focus: add(live.p, mul(dir, 0.11 * live.sc)) };
    }
    if (f.kind === 'both') {
      const hs = f.who.map(n => typeof n === 'string' ? head(n, t, s.a, s.b) : { p: point(n, t, s), sc: 0.6 }), dir = hdir(plan.az), fov0 = f.fov ?? 42, pad = f.pad ?? 0.1;
      const mid = mul(hs.reduce((a, h) => add(a, h.p), [0, 0, 0]), 1 / hs.length);
      const build = (d, fov) => { const pos = add(mid, add(mul(dir, d), [0, f.h ?? 0.12, 0])); let cx = 0, cy = f.y ?? 0.2, look = mid;
        for (let i = 0; i < 3; i++) { look = aim(pos, mid, fov, cx, cy); const e = ext(pos, look, fov); if (!e) break; cx -= (e.r + e.l) / 2; cy += Math.max(0, -0.16 - e.lo) - Math.max(0, e.hi - 0.74); } look = aim(pos, mid, fov, cx, cy); return { pos, look, fov, e: ext(pos, look, fov) }; };
      const ext = (pos, look, fov) => { let l = 9, r = -9, lo = 9, hi = -9; for (const h of hs) { const q = project({ pos, look, fov }, h.p, ASPECT); if (!q) return null; const th = Math.tan(fov / 2 / DEG), k = HEAD_W * h.sc / 2 / dist(pos, h.p) / th; l = Math.min(l, q[0] - k / ASPECT); r = Math.max(r, q[0] + k / ASPECT); lo = Math.min(lo, q[1] - k); hi = Math.max(hi, q[1] + k); } return { l, r, lo, hi }; };
      const fits = g => g?.e && g.e.r - g.e.l < 2 * (1 - pad) && g.e.hi - g.e.lo < 1.0;
      const lim = plan.d ?? 1e9; let lo = 0.4, hi = 6; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (fits(build(m, fov0))) hi = m; else lo = m; }
      let g = build(Math.min(hi, lim), fov0); if (hi > lim) { let a = fov0, b = 70; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (fits(build(lim, m))) b = m; else a = m; } g = build(lim, b); }
      const fo = f.focus ? point(f.focus, t, s) : hs[0].p; return { pos: g.pos, look: g.look, fov: g.fov, focus: fo };
    }
    if (f.kind === 'ots') {
      const A = head(f.over, t, s.a, s.b), T = head(f.who, t, s.a, s.b), v = sub(A.p, T.p), dir = hdir(azOf(v)), rt = [dir[2], 0, -dir[0]], sd = plan.shoulder;
      const back = Math.min(f.back ?? 0.75 * A.sc, plan.back ?? 9), pos = add(A.p, add(mul(dir, back), add(mul(rt, sd * (plan.out ?? f.out ?? 0.34 * A.sc)), [0, (f.h ?? 0.16) * A.sc, 0])));
      pos[0] = Math.min(B.x[1] - 0.1, Math.max(B.x[0] + 0.1, pos[0])); pos[2] = Math.min(B.z[1] - 0.1, Math.max(B.z[0] + 0.1, pos[2]));
      const D = dist(pos, T.p), fov = Math.min(56, Math.max(24, 2 * Math.atan(HEAD_W * T.sc / (f.share ?? 0.3) / (2 * D * ASPECT)) * DEG));
      return { pos, look: aim(pos, T.p, fov, f.x ?? sd * 0.2, f.y ?? 0.3), fov, focus: add(T.p, mul(dir, 0.11 * T.sc)) };
    }
    const p = point(f.at, t, s), fov = f.fov ?? 30, pit = (f.pitch ?? 24) / DEG, h = hdir(plan.az), dir = [h[0] * Math.cos(pit), Math.sin(pit), h[2] * Math.cos(pit)];
    const d = Math.min(f.w / (f.share ?? 0.55) / (2 * Math.tan(fov / 2 / DEG) * ASPECT), plan.d ?? 1e9), pos = add(p, mul(dir, d));
    return { pos, look: aim(pos, p, fov, f.x ?? 0, f.y ?? 0.16), fov, focus: p };
  }

  // ---- decisions that hold for the whole shot: angle, room, looking room, eye trace. Tried on 3 moments of the shot, best score wins
  const axis = new Map(), key = (a, b) => [a, b].sort().join('|');
  const sideOf = (a, b, pos, t) => { const [m, n] = [a, b].sort(), A = rawHead(m, t).p, C = rawHead(n, t).p; return Math.sign((C[0] - A[0]) * (pos[2] - A[2]) - (C[2] - A[2]) * (pos[0] - A[0])); };   // which side of the line between two people
  // who somebody is talking to or looking at: the nearest character within 30 degrees of the gaze
  const partner = (who, t) => { const h = rawHead(who, t); let best = null; for (const n of names) { if (n === who) continue; const o = rawHead(n, t), d = sub(o.p, h.p), L = Math.hypot(d[0], d[2]); if (o.hide || Math.abs(wrap(azOf(d) - h.yaw)) > 30) continue; if (!best || L < best.L) best = { n, L }; } return best?.n ?? null; };
  function decide(f, s, prevX) {
    enter(s);
    const ts = [0.3, 0.55, 0.1, 0.8, 0.95].map(u => lerp(s.a, s.b, u));
    if (f.kind === 'free') return {};
    if (f.kind === 'ots') { const A = head(f.over, ts[1]), T = head(f.who, ts[1]), dir = hdir(azOf(sub(A.p, T.p))); let sh = f.shoulder;
      if (!sh) { const rt = [dir[2], 0, -dir[0]], sc = [1, -1].map(q => { const pos = add(A.p, add(mul(dir, 0.75 * A.sc), mul(rt, q * 0.34 * A.sc))); return { q, v: (axis.has(key(f.over, f.who)) && axis.get(key(f.over, f.who)) !== sideOf(f.over, f.who, pos, ts[1]) ? 0.4 : 0) + (inRoom(pos) ? 0 : 0.5) + (blocked(pos, T.p, ts[1], [f.over, f.who]) ? 1 : 0) - 0.3 * faceVis(T, pos) }; }); sh = sc[0].v <= sc[1].v ? 1 : -1; }
      const D = Math.hypot(A.p[0] - T.p[0], A.p[2] - T.p[2]), back = room(A.p, dir, 0.75 * A.sc), half = 0.27 * A.sc;
      let out = f.out ?? 0.34 * A.sc; if (f.out == null) while (out < 1.6 && (out - half) / back < out / (back + D) + HEAD_W * T.sc * 0.62 / (back + D)) out += 0.03;                              // the near body ends before the far face starts
      return { shoulder: sh, back, out }; }
    const cands = [];
    if (f.kind === 'on') {
      const z = sizeOf(f.size), hs = ts.map(t => target(f, t, s)), yaw = hs[1].yaw, w = f.w ?? HEAD_W * hs[1].sc, want = w / z.share / (2 * Math.tan((f.fov ?? z.fov) / 2 / DEG) * ASPECT), mate = partner(f.who, ts[1]);
      const tilt = hs[1].pitch, hh = f.h ?? Math.max(-0.55, Math.min(0.5, Math.abs(tilt) < 14 ? 0.05 * hs[1].sc : want * Math.sin((tilt - Math.sign(tilt) * 10) / DEG) * 0.8));     // a face that looks down is filmed from below, one that looks up from above
      for (const side of f.az != null ? [wrap(f.az - yaw)] : f.side != null ? [f.side] : [0, 18, -18, 30, -30, 42, -42, 56, -56, 68, -68]) {
        const az = yaw + side, dir = hdir(az), at3 = (h, d) => { const q = add(h.p, add(mul(dir, d), [0, hh, 0])); q[1] = Math.max(0.14, q[1]); return q; }, d = Math.min(...hs.map(h => room([h.p[0], Math.max(0.14, h.p[1] + hh), h.p[2]], dir, want)));
        let v = 2.2 * (1 - d / want) + Math.abs(Math.abs(side) - 26) / 70, why = null, n = 0;
        hs.forEach((h, i) => { const pos = at3(h, d), b = blocked(pos, h.p, ts[i], [f.who]); if (b) { v += 0.6; why = b; n++; } if (rawArms(h, ts[i], f.who, pos)) v += 0.3; v += 0.5 * Math.max(0, 0.55 - faceVis(h, pos)); });
        const bg = room(hs[1].p, mul(dir, -1), 2); v += 0.25 * sat(1 - bg / 1.2);                                          // depth behind the subject
        const pos = at3(hs[1], d); if (mate) { const a = axis.get(key(f.who, mate)); if (a && a !== sideOf(f.who, mate, pos, ts[1])) v += 0.35; }
        if (s.prev?.who === f.who && s.prev.az != null && Math.abs(wrap(az - s.prev.az)) < 28 && Math.max(z.share / s.prev.share, s.prev.share / z.share) < 1.35) v += 0.9;   // 30-degree rule
        if (s.near) v += Math.abs(wrap(az - s.near)) / 35;                                                                  // the end of a move: stay on this side, don't swing round the subject
        cands.push({ az, d, v, why: n > 1 ? why : null, mate, pos });
      }
      const c = cands.sort((a, b) => a.v - b.v)[0]; if (c.mate && !s.dry) axis.set(key(f.who, c.mate), axis.get(key(f.who, c.mate)) ?? sideOf(f.who, c.mate, c.pos, ts[1]));
      let x = f.x ?? -0.3 * Math.sin((yaw - c.az) / DEG) * Math.min(1, 0.36 / z.share);                                 // looking room: the head sits away from where it looks
      if (f.x == null && s.trace !== false && prevX != null && Math.abs(prevX - x) > 0.3) x = Math.max(-0.22, Math.min(0.22, prevX + Math.sign(x - prevX) * 0.3));   // eye trace: at most 15 % of the width away from where the eye was
      const room_ = Math.max(0, 0.96 - z.share * (s.punch != null ? 1.75 : s.move === 'push' ? 1.65 : 1.45)); x = Math.max(-room_, Math.min(room_, x));                                 // never crop the head at the side
      return { az: c.az, d: c.d, h: hh, x, v: c.v, why: c.why, share: z.share, anchor: hs[0] };
    }
    if (f.kind === 'both') {
      const hs = f.who.map(n => typeof n === 'string' ? head(n, ts[1], s.a, s.b) : { p: point(n, ts[1], s), sc: 0.6 }), mid = mul(hs.reduce((a, h) => add(a, h.p), [0, 0, 0]), 1 / hs.length);
      for (const az of f.az != null ? [f.az] : [-75, -60, -45, -30, -15, 0, 15, 30, 45, 60, 75]) {
        const dir = hdir(az), d = room(add(mid, [0, f.h ?? 0.12, 0]), dir, 6), g = solve(f, ts[1], { az, d }, s); let v = Math.abs(az) / 300, why = null, bad = 0;
        hs.forEach((h, i) => { v += 0.6 * Math.max(0, 0.45 - (h.yaw != null ? faceVis(h, g.pos) : 1)); const b = typeof f.who[i] === 'string' && blocked(g.pos, h.p, ts[1], [f.who[i]]); if (b) { v += 1; why = b; bad++; } if (h.yaw != null && faceVis(h, g.pos) < 0.1) bad++; v -= 1.2 * HEAD_W * h.sc / dist(g.pos, h.p) / g.fov * 40 / hs.length; });
        cands.push({ az, d, v, why, bad });
      }
      const c = cands.sort((a, b) => a.v - b.v)[0]; return c;
    }
    // prop: from the viewer's side, turned away from anything in between
    const p = point(f.at, ts[1], s), own = f.at?.on ?? f.at?.hand, owner = own ? head(own, ts[1]) : null;
    for (const az of f.az != null ? [f.az] : owner ? [30, -30, 50, -50, 0, 70, -70, 95, -95].map(q => owner.body + q) : [0, 20, -20, 40, -40, 60, -60]) {
      const dir = hdir(az), want = f.w / (f.share ?? 0.55) / (2 * Math.tan((f.fov ?? 30) / 2 / DEG) * ASPECT), d = room(p, dir, want), pos = add(p, add(mul(dir, d * 0.9), [0, d * 0.4, 0])); const b = blocked(pos, p, ts[1], own ? [own] : []);
      cands.push({ az, d, v: Math.abs(owner ? wrap(az - owner.body) - 30 : az) / 200 + 1.5 * (1 - d / want) + (b ? 1 : 0), why: b });
    }
    return cands.sort((a, b) => a.v - b.v)[0];
  }

  // ---- the shot list: times, automatic cut-ins, decisions
  const solve0 = c => { const f = c.frame, w = [].concat(f.who ?? f.at ?? f.look)[0]; return point(w, c.a + 0.1, c); };      // roughly where a shot is
  const subjectsOf = f => f.subject ? [].concat(f.subject) : f.kind === 'on' || f.kind === 'ots' ? [f.who] : f.kind === 'both' ? f.who.filter(n => typeof n === 'string') : [];
  let raw = [...E].map(x => ({ ...x, a: when(x.at) })).sort((p, q) => p.a - q.a);
  if (raw[0].a < 0.1) raw[0].a = 0;                    // (an episode with a legacy recap starts its edit later)
  raw.forEach((x, i) => { x.b = i + 1 < raw.length ? raw[i + 1].a : duration; });
  if (O.fill && when.beats) {
    const out = [];
    for (const x of raw) {
      const spare = x.to || x.fill === false ? 0 : x.b - x.a > O.maxHold ? Math.ceil((x.b - x.a) / 2.2) - 1 : 0; out.push(x); if (!spare) continue;
      let cur = x, k = 0; const B0 = x.b;
      for (let i = 1; i <= spare; i++) {
        const tgt = lerp(x.a, B0, i / (spare + 1)), bt = when.beats.find(b => tgt >= b.start && tgt < b.end) ?? when.beats.at(-1), ws = when.beats.flatMap(b => (b.words ?? []).map(w => b.start + w.start));
        const at = ws.filter(w => Math.abs(w - tgt) < 0.6 && w > cur.a + 0.9 && w < B0 - 0.9).sort((p, q) => Math.abs(p - tgt) - Math.abs(q - tgt))[0] ?? tgt;
        const sp = names.includes(bt.speaker) ? bt.speaker : null, here = solve0(cur), vis = n => n && !rawHead(n, at).hide && Math.hypot(rawHead(n, at).p[0] - here[0], rawHead(n, at).p[2] - here[2]) < 5, mate = sp && partner(sp, at), listen = [mate, ...(O.react ?? names)].filter(n => n !== sp && vis(n) && (O.react?.includes(n) || names.includes(n) && rawHead(n, at).arms.length));     // animals and props with a track only when `react` names them
        const curWho = cur.frame.kind === 'on' ? cur.frame.who : null, me = vis(sp) && !(curWho === sp && ['cu', 'ecu'].includes(cur.frame.size)) ? on(sp, 'cu') : null, them = listen.filter(n => n !== curWho).map(n => on(n, 'mcu'));
        const pool = [...(k++ % 2 === 0 && curWho === sp ? [...them, me] : [me, ...them]), vis(sp) && listen.length && cur.frame.kind !== 'both' ? both([sp, listen[0]]) : null].filter(Boolean); if (!pool.length) break;
        const f = pool.map((f, j) => { const d = decide(f, { a: at, b: Math.min(B0, at + 2.2), prev: null, dry: true, bounds: x.bounds, avoid: x.avoid }, null); return { f, v: j * 0.35 + (d.why ? 3 : 0) + (f.kind === 'both' ? 0.5 + 2 * d.bad : d.v) }; }).sort((p, q) => p.v - q.v)[0].f;
        const n = { at, place: x.place, bounds: x.bounds, avoid: x.avoid, frame: f, a: at, b: B0, auto: true }; cur.b = at; out.push(n); cur = n;
      }
    }
    raw = out;
  }
  let prev = null;
  const segs = raw.map((x, i) => {
    const s = { ...x, i, place: x.place ?? E.place, steps: [], insert: x.frame.kind === 'prop' ? { frame: x.frame } : null, cut: i > 0, subject: subjectsOf(x.frame), name: x.name ?? `${x.frame.kind} ${[].concat(x.frame.who ?? 'prop').filter(n => typeof n === 'string').join('+')}` };
    s.prev = prev?.frame.kind === 'on' ? { who: prev.frame.who, az: prev.plan.az, share: prev.plan.share } : null;
    s.plan = decide(x.frame, s, prev ? prev.endX : null);
    if (x.to) { s.t0 = x.when != null ? when(x.when) : s.a; s.t1 = s.b; s.subject2 = subjectsOf(x.to); const g0 = solve(x.frame, s.t0, s.plan, s);
      s.plan2 = decide(x.to, { ...s, a: Math.min(s.t0, s.b - 0.3), prev: null, near: azOf(sub(g0.pos, g0.look)) || 0.01 }, null); const g1 = solve(x.to, s.t0, s.plan2, s), v0 = sub(g0.look, g0.pos), v1 = sub(g1.look, g1.pos);
      s.turn = Math.acos(Math.max(-1, Math.min(1, (v0[0] * v1[0] + v0[1] * v1[1] + v0[2] * v1[2]) / len(v0) / len(v1)))) * DEG; s.t1 = s.t0 + (x.dur ?? Math.min(1.6, Math.max(0.6, s.turn / 45, dist(g0.pos, g1.pos) / 1.5))); }
    if (x.punch != null) s.tp = when(x.punch);
    if (x.rack) s.r0 = when(x.rack.at);
    const e = frameAt(s, s.b - 0.04), who = (s.to ? s.subject2 : s.subject)[0], p = who ? head(who, s.b - 0.04).p : e.focus, q = project(e, p, ASPECT); s.endX = q ? q[0] : null;
    prev = s; return s;
  });

  // ---- the picture at time t
  function frameAt(s, t) {
    enter(s);
    let g = solve(s.frame, t, s.plan, s); const tau = t - s.a, D = s.b - s.a;
    if (s.to && t > s.t0) g = blend({ shake: 0, ...g }, { shake: 0, ...solve(s.to, t, s.plan2, s) }, (s.t0 - s.a < 0.05 ? settle : glide)((t - s.t0) / (s.t1 - s.t0)));
    // the always-on move: starts at speed on the first frame, eases out, never stops dead and never wobbles
    const amt = { creep: 0.085, push: 0.2, pull: -0.16, arc: 0.05, hold: 0.02 }[s.move ?? 'creep'], T = { creep: 2.2, push: 1.1, pull: 1.1, arc: 2.2, hold: 2.2 }[s.move ?? 'creep'];
    if (amt == null) throw new Error(`grammar: unknown move "${s.move}"`);
    const u = (1 - Math.exp(-tau / T)) , back = s.move === 'pull' ? 1 - 0.16 : 1, k = back - amt * u, v = sub(g.look, g.pos);
    let pos = add(g.focus, mul(sub(g.pos, g.focus), k));                                     // scale around the subject: it keeps its place on screen and grows
    let look = add(g.focus, mul(sub(g.look, g.focus), k)); let fov = g.fov;
    if (s.move === 'arc') { const a = (s.arc ?? 9) * (u - 0.35) / DEG, r = v => { const d = sub(v, g.focus); return add(g.focus, [d[0] * Math.cos(a) + d[2] * Math.sin(a), d[1], -d[0] * Math.sin(a) + d[2] * Math.cos(a)]); }; pos = r(pos); look = r(look); }
    if (s.tp != null && t > s.tp) { const q = settle((t - s.tp) / 0.3); const kk = 1 - (s.punchBy ?? 0.2) * q; pos = add(g.focus, mul(sub(pos, g.focus), kk)); look = add(g.focus, mul(sub(look, g.focus), kk)); }
    let focus = s.focus ? point(s.focus, t, s) : g.focus;
    if (s.rack && t > s.r0) { const q = glide((t - s.r0) / (s.rack.dur ?? 0.45)), to = point(s.rack.to, t, s); focus = add(mul(focus, 1 - q), mul(to, q)); }
    pos = [Math.min(B.x[1] - 0.04, Math.max(B.x[0] + 0.04, pos[0])), Math.min(B.y[1] - 0.04, Math.max(B.y[0] + 0.04, pos[1])), Math.min(B.z[1] - 0.04, Math.max(B.z[0] + 0.04, pos[2]))];
    return { pos, look, fov, focus, shake: s.shake ?? 0, still: true };
  }
  const segAt = t => segs.find(s => t >= s.a && t < s.b) ?? (t < segs[0].a ? segs[0] : segs.at(-1));
  const at = t => { const s = segAt(t); return { ...frameAt(s, t), seg: s, moving: null }; };
  const subjectAt = t => { const s = segAt(t); return (s.to && t > s.t1 ? s.subject2 : s.subject).filter(n => !rawHead(n, t).hide); };

  // ---- the checker (retime prints it). FAIL = fix it before rendering
  function check() {
    const out = [], start = segs[0].a, events = [start]; let fails = 0, warns = 0; const F = m => { out.push('       FAIL: ' + m); fails++; }, W = m => { out.push('       WARN: ' + m); warns++; };
    let last = null, close = 0, props = 0, travel = 0, faceT = 0;
    const face = (n, t) => { const g = at(t), sg = segAt(t), fr = sg.to && t > sg.t1 ? sg.to : sg.frame, own = fr.kind === 'on' && fr.who === n, h = own ? { ...rawHead(n, t), p: target(fr, t, segAt(t)).p } : rawHead(n, t), HW = own && fr.w ? fr.w / h.sc : HEAD_W, q = project(g, h.p, ASPECT); if (!q) return null; const d = dist(g.pos, h.p), th = Math.tan(g.fov / 2 / DEG), hh = HW * h.sc / 2 / d / th; return { x: q[0], y: q[1], hh, share: hh / ASPECT, vis: faceVis(h, g.pos), by: blocked(g.pos, h.p, t, [n, ...(segAt(t).frame.over ? [segAt(t).frame.over] : [])]), hide: h.hide }; };
    for (const s of segs) {
      const D = s.b - s.a, m = s.to ? Math.min(s.b - 0.05, s.t1 + 0.05) : (s.a + s.b) / 2, subs = subjectAt(m), fs = subs.map(n => face(n, m)).filter(Boolean), main = fs[0], az = main ? azOf(sub(at(m).pos, rawHead(subs[0], m).p)) : null;
      out.push(`  ${String(s.i + 1).padStart(2)} ${s.a.toFixed(2).padStart(6)}-${s.b.toFixed(2).padEnd(6)} ${D.toFixed(1)} s  ${s.name.padEnd(20)} ${main ? `face ${Math.round(100 * main.share)} %`.padEnd(10) : 'insert    '} fov ${at(m).fov.toFixed(0)}  ${s.to ? `move at ${s.t0.toFixed(2)}` : s.move ?? 'creep'}${s.auto ? '  (automatic cut-in)' : ''}`);
      if (s.i) events.push(s.a); if (s.to) events.push(Math.min(s.t1, s.b));
      if (s.frame.kind === 'prop' || s.to?.kind === 'prop') props++; if (main && main.share >= 0.34) close++;
      for (const n of s.subject) if (rawHead(n, m).hide) F(`${n} is hidden: nobody in this shot`);
      if (D < 0.45) W(`only ${D.toFixed(2)} s: too short to read`);
      for (const n of subs) {
        let off = 0, low = 0, cov = null, back = 0, N = 0;
        for (let t = s.a + 0.08; t < s.b; t += 0.1) { if (s.to && t > s.t0 - 0.05 && t < s.t1 + 0.05 || !subjectAt(t).includes(n)) continue; const q = face(n, t); N++; if (!q || Math.abs(q.x) + q.share * 0.8 > 1.04 || q.y + q.hh > 1.0) off++; else if (q.y - q.hh < -0.30) low++; if (q?.by) cov = q.by; if (q && q.vis < -0.05) back++; }
        const w = N * 0.1; if (!N) continue; if (off / N > 0.25) F(`${n}'s head is cut off ${(off * 0.1).toFixed(1)} of ${w.toFixed(1)} s`); if (low / N > 0.25) F(`${n}'s face is under the caption band: raise it (y) or cut closer`);
        if (cov) W(`${cov} stands in front of ${n}: other side, or an over-the-shoulder shot`); if (back / N > 0.5 && s.frame.kind !== 'ots') W(`${n} shows the back of the head for most of the shot`);
      }
      if (last && main && last.sub === subs.join() && subs.length === 1 && Math.abs(wrap(az - last.az)) < 25 && Math.max(main.share / last.share, last.share / main.share) < 1.3) (Math.max(main.share / last.share, last.share / main.share) < 1.12 && Math.abs(wrap(az - last.az)) < 10 ? F : W)(`almost the same picture as the shot before (${subs[0]}, ${Math.abs(wrap(az - last.az)).toFixed(0)}° apart): change the size a full step or the angle by 30°`);
      last = main ? { sub: subs.join(), az, share: main.share } : null;
      if (s.to && s.turn / (s.t1 - s.t0) > 75) W(`the move at ${s.t0.toFixed(2)} s turns ${s.turn.toFixed(0)}° in ${(s.t1 - s.t0).toFixed(1)} s: a blur. Give it ${(s.turn / 45).toFixed(1)} s or cut`);
      if (s.to) { const g0 = at(s.t0 + 0.001), g1 = at(Math.min(s.t1, s.b - 0.02)); const mv = dist(g0.pos, g1.pos) + dist(g0.look, g1.look) / 2; if (mv > 0.5) travel += Math.min(s.t1, s.b) - s.t0; if (mv > 2.6 && s.t1 - s.t0 < 1.5) W(`the move at ${s.t0.toFixed(2)} s crosses ${mv.toFixed(1)} m: nothing to read on the way, cut instead`); }
      { const p = at(m).pos; if (!inRoom(p, 0)) F('camera outside the set'); else if (inBox(p, 0)) F('camera inside the furniture'); }
    }
    const end = segs.at(-1).b; events.sort((a, b) => a - b); const gaps = events.map((e, i) => [e, (events[i + 1] ?? end) - e]).sort((a, b) => b[1] - a[1]);
    out.push('  whole video:');
    const o = segs[0], of = o.subject.map(n => face(n, 0.05)).filter(q => q && !q.hide);
    if (start < 0.1 && o.frame.kind !== 'prop' && !of.some(q => q.share >= 0.17 && q.vis > 0.2 && Math.abs(q.x) < 0.85)) F(`weak opening frame: ${of.length ? `the biggest face is ${Math.round(100 * Math.max(...of.map(q => q.share)))} % of the width${of.every(q => q.vis <= 0.2) ? ' and turned away' : ''}` : 'no face and no object'}. Open on a face >= 17 % that we can see, or on the object the story is about`);
    if (events[1] == null || events[1] - start > 2.6) W(`the first new picture comes at ${events[1]?.toFixed(1) ?? 'never'} s (aim for < 2 s)`);
    for (const [t, g] of gaps) { if (g > 3.5) F(`nothing new on screen for ${g.toFixed(1)} s from ${t.toFixed(1)} s`); else if (g > 2.9) W(`nothing new on screen for ${g.toFixed(1)} s from ${t.toFixed(1)} s`); }
    for (let t = start + 0.05; t < end; t += 0.1) if (names.some(n => { const q = face(n, t); return q && !q.hide && q.share > 0.17 && q.vis > 0.15 && !q.by && Math.abs(q.x) < 0.8; })) faceT += 0.1;
    if (close / segs.length < 0.4) W(`only ${Math.round(100 * close / segs.length)} % close-ups (aim for 40 % or more)`); if (!props) W('no insert: show the object the story is about at least once, big'); if (travel / end > 0.12) W(`${Math.round(100 * travel / end)} % of the video is the camera travelling (the best Short: 6 %)`);
    out.push(`  new picture every ${((end - start) / events.length).toFixed(2)} s, longest gap ${gaps[0][1].toFixed(1)} s, close-ups ${Math.round(100 * close / segs.length)} %, inserts ${props}, a readable face ${Math.round(100 * faceT / (end - start))} % of the time, travelling ${Math.round(100 * travel / end)} %`);
    return `camera check (grammar 2): ${segs.length} shots, ${segs.filter(s => s.auto).length} automatic: ${fails ? fails + ' FAIL' : 'OK'}${warns ? `, ${warns} warnings` : ''}\n` + out.join('\n');
  }
  return { grammar: 2, segs, at, segAt, resolve: null, point: (p, t) => point(p, t), subjectAt, check, debug: { rawHead, arms, blocked } };
}
