// One-scene camera: named, eased camera moves on the VIDEO's clock instead of a cut every 1-2 s.
// Ported from Afgiftsklage's pipeline3d/blender/cam.py (10 Dec 2026) to three.js and adapted to long takes (Mads 2026-12-10:
// "if you build everything in one scene ... instead we just move the camera"). Pure (no three.js): tools/retime.mjs runs check().
//
//   import * as cam from '../../web/src/engine/cam.js';
//   const WIDE = cam.F([0, 1.3, 2.2], [0, 0.7, -0.4], { fov: 44 });                  // a framing: camera position, what it looks at
//   const ON_MOM = cam.F([-0.6, 1.25, 1.1], 'mom', { fov: 38 });                       // look at a character's head (follows them)
//   export const scene = { tracks: {...}, camera: [
//     cam.seg('room', 0, 'e:end', cam.take(WIDE, [                                     // ONE take: no cut while we stay in the room
//       { move: 'push',     to: TWO_SHOT, at: 0, dur: 3 },                             // the moves run one after another,
//       { move: 'follow',   who: 'mom', offset: [0.2, 0.45, 1.3], at: 'b:enter', dur: 0.8, until: 'w:noise:noise' },
//       { move: 'handover', to: ON_JADE, at: 'w:blame:she+0.1', dur: 1.2 },           // with a hold between them
//       { move: 'pull',     to: WIDE, at: 'b:end', dur: 2.5 } ]), { subject: 'mom' }) ] };
//
// Each step can name its `subject` (who the eye should be on from then on; checked to stay in frame and above the captions).
// Moves (each step of a take): push / pull / pan / truck / crane / move / handover { to: F }, rack { focus }, orbit { around, deg <= 25 },
// follow { who, offset, aim, until, lag }, path { points, look }, whip { to } (0.22 s, max one per video), crash { fov } (lens punch).
//   at   when it starts (seconds | 'b:beat+0.2' | 'e:beat' | 'w:beat:word', see when.js)    dur  seconds (or end: a time)    ease  'io5' (default) | 'io' | 'out' | 'in' | 'lin'
// A new seg = a CUT. Cut only for a change of place or time; inside one place hand over with a camera move (check() fails it otherwise).
import { lerp } from './util.js';
import { compileEdit } from './grammar.js';       // grammar v2 (edit(...) instead of a list of takes)

const sat = x => Math.min(1, Math.max(0, x));
export const EASE = { io: u => u * u * (3 - 2 * u), io5: u => u * u * u * (u * (6 * u - 15) + 10), out: u => 1 - (1 - u) ** 3, in: u => u ** 3, lin: u => u };
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = a => Math.hypot(a[0], a[1], a[2]), unit = a => mul(a, 1 / (len(a) || 1)), mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const DEG = 180 / Math.PI;

// ---- a framing: where the camera is, what it looks at (a point or a character's head, optionally { on, up, side }), lens, focus
export function F(pos, look, { fov = 38, focus = null, shake = 0 } = {}) { return { pos, look, fov, focus, shake }; }
// a framing near a character that moves with them: dist metres away at world azimuth az (0 = from +z, the viewer's side), h above their head
export function near(who, { dist = 1.2, az = 0, h = 0.12, up = -0.05, fov = 38 } = {}) { return { near: who, dist, az, h, up, fov, focus: who, shake: 0 }; }
export function take(start, steps = []) { return { start, steps }; }
export function seg(place, a, b, body, { subject = null, name = null, cut = false } = {}) { return { place, a, b, body, subject, name, cut }; }          // cut: true = this seg starts with a planned hard cut inside the place (an edited scene)
// an INSERT: a short hard cut-in on top of the takes (Reel study 12 Dec 2026: a new shot every 1-1.5 s, mostly faces). The take under it
// keeps running on the video clock, so cutting back lands where the long take would be anyway. A cut into or out of an insert is allowed
// inside one place. who: a face close-up, from the front of the character (side = degrees off their facing, dist m, push = fraction the
// camera creeps in over the insert). Or frame: cam.F(...) (+ to: cam.F(...) for a slow drift).
export function insert(at, dur, who, { dist = 1.4, side = 0, h = 0.1, up = -0.17, fov = 40, push = 0.1, frame = null, to = null, shake = 0 } = {}) {
  return { insert: true, at, dur, who, dist, side, h, up, fov, push, frame, to, shake };
}

// blend two RESOLVED framings: position lerps, the aim turns as a direction (slerp) so a pan turns at an even speed
export function blend(A, B, k) {
  if (k <= 0) return A; if (k >= 1) return B;
  const pos = mix(A.pos, B.pos, k), da = sub(A.look, A.pos), db = sub(B.look, B.pos), la = len(da), lb = len(db), ua = unit(da), ub = unit(db);
  const om = Math.acos(Math.max(-1, Math.min(1, dot(ua, ub))));
  const u = om < 1e-6 ? ua : add(mul(ua, Math.sin((1 - k) * om) / Math.sin(om)), mul(ub, Math.sin(k * om) / Math.sin(om)));
  return { pos, look: add(pos, mul(u, lerp(la, lb, k))), fov: lerp(A.fov, B.fov, k), focus: mix(A.focus, B.focus, k), shake: lerp(A.shake || 0, B.shake || 0, k) };
}

// compile the camera timeline against the timeline (when) and the character tracks (tracks.head(name, t) -> [x, y, z])
export function compileCamera(segsRaw, when, tracks, { lag = 0.1, duration = null } = {}) {
  if (segsRaw.grammar === 2) return compileEdit(segsRaw, when, tracks, { duration });
  const head = (name, t) => tracks?.head(name, t - lag) ?? (() => { throw new Error(`camera: no track for "${name}" (give the character a track to aim at them)`); })();
  const point = (p, t) => typeof p === 'string' ? head(p, t) : p?.on ? add(head(p.on, t), [p.side ?? 0, p.up ?? 0, 0]) : p;
  const resolve = (spec, t) => {
    if (spec.near) {
      const h = head(spec.near, t), az = spec.az / DEG, look = add(h, [0, spec.up, 0]);
      const pos = add(h, [Math.sin(az) * spec.dist, spec.h, Math.cos(az) * spec.dist]);
      return { pos, look, fov: spec.fov, focus: h, shake: spec.shake || 0 };
    }
    const look = point(spec.look, t);
    return { pos: point(spec.pos, t), look, fov: spec.fov ?? 38, focus: spec.focus != null ? point(spec.focus, t) : look, shake: spec.shake || 0 };
  };
  const insRaw = segsRaw.filter(s => s.insert); segsRaw = segsRaw.filter(s => !s.insert);
  const segs0 = segsRaw.map((s, i) => {
    const a = when(s.a), b = s.b === 'end' ? duration : when(s.b);
    const steps = s.body.steps.map(st => {
      const s0 = when(st.at), s1 = st.end != null ? when(st.end) : s0 + (st.dur ?? (st.move === 'whip' ? 0.22 : st.move === 'crash' ? 0.28 : 1.5));
      if (st.move === 'orbit' && Math.abs(st.deg) > 25) throw new Error(`camera: orbit of ${st.deg}° at ${s0.toFixed(2)} s (rule: at most 25°)`);
      const until = st.move === 'follow' ? (st.until != null ? when(st.until) : b) : s1;
      return { ...st, s0, s1, until, ease: EASE[st.ease ?? (st.move === 'whip' ? 'io' : 'io5')] };
    });
    return { ...s, i, a, b, steps, name: s.name ?? `${s.place} ${a.toFixed(2)}` };
  });
  // inserts: cut the takes around them (a piece of a take keeps the take's body and moves)
  const ins = insRaw.map(x => { const a = when(x.at); return { ...x, a, b: a + x.dur }; }).sort((p, q) => p.a - q.a);
  for (let k = 1; k < ins.length; k++) if (ins[k].a < ins[k - 1].b - 1e-6) throw new Error(`camera: inserts overlap at ${ins[k].a.toFixed(2)} s`);
  const segs = [];
  for (const sg of segs0) {
    let t0 = sg.a; let first = true;
    for (const x of ins) {
      if (x.a < sg.a - 1e-6 || x.a >= sg.b - 1e-6) continue;
      const MIN = 0.15, xa = x.a - t0 < MIN ? t0 : x.a, xb = sg.b - x.b < MIN ? sg.b : Math.min(x.b, sg.b);      // no sliver shots
      if (xa - t0 > 1e-6) { segs.push({ ...sg, a: t0, b: xa, piece: true, later: !first, cut: !first }); first = false; }
      const face = x.who && tracks?.state ? tracks.state(x.who, Math.min(x.a + 0.4, x.b)).face : 0;
      segs.push({ place: sg.place, a: xa, b: xb, insert: x, face, steps: [], body: null, subject: x.who ?? [], cut: true, name: `insert ${x.who ?? 'frame'} ${x.a.toFixed(2)}` });
      t0 = xb; first = false;
    }
    if (sg.b - t0 > 1e-6) segs.push({ ...sg, a: t0, piece: !first, later: !first, cut: !first || !!sg.cut });
  }
  segs.forEach((sg, i) => { sg.i = i; });
  function evalInsert(sg, t) {
    const x = sg.insert, u = EASE.io(sat((t - sg.a) / Math.max(0.01, sg.b - sg.a)));
    if (x.frame) { const A = resolve(x.frame, t); return x.to ? blend(A, resolve(x.to, t), u) : A; }
    const hd = tracks.head(x.who, t), az = (sg.face + x.side) / DEG, d = x.dist * (1 - x.push * u), look = add(hd, [0, x.up, 0]);
    return { pos: add(hd, [Math.sin(az) * d, x.h, Math.cos(az) * d]), look, fov: x.fov, focus: hd, shake: x.shake };
  }

  function spring(who, from, t, l = 0.35) {      // critically damped spring on the subject's head: lags a little, never jerks
    const n = Math.max(1, Math.round((t - from) * 60)), dt = (t - from) / n, w = 2 * Math.PI / Math.max(0.05, l * 2.2);
    let x = head(who, from), v = [0, 0, 0];
    for (let i = 1; i <= n; i++) { const g = head(who, from + i * dt), acc = sub(mul(sub(g, x), w * w), mul(v, 2 * w)); v = add(v, mul(acc, dt)); x = add(x, mul(v, dt)); }
    return x;
  }
  function evalTake(sg, t) {
    let cur = tt => resolve(sg.body.start, tt);
    for (const st of sg.steps) {
      if (t < st.s0) return { fr: cur(t), moving: null };
      const k = st.ease(sat((t - st.s0) / (st.s1 - st.s0))), prev = cur;
      if (st.move === 'rack') {
        const fp = tt => point(st.focus, tt);
        if (t < st.s1) return { fr: { ...prev(t), focus: mix(prev(t).focus, fp(t), k) }, moving: st };
        cur = tt => ({ ...prev(tt), focus: fp(tt) }); continue;
      }
      if (st.move === 'orbit') {
        const rot = (fr, deg, tt) => { const c = point(st.around, tt), r = sub(fr.pos, c), a = deg / DEG; return { ...fr, pos: add(c, [r[0] * Math.cos(a) + r[2] * Math.sin(a), r[1], -r[0] * Math.sin(a) + r[2] * Math.cos(a)]) }; };
        if (t < st.s1) return { fr: rot(prev(t), st.deg * k, t), moving: st };
        cur = tt => rot(prev(tt), st.deg, tt); continue;
      }
      if (st.move === 'crash') {
        const u = sat((t - st.s0) / (st.s1 - st.s0)), over = u < 1 ? 1 + 0.08 * Math.sin(Math.PI * u) * (1 - u) : 1;
        if (t < st.s1) { const fr = prev(t); return { fr: { ...fr, fov: lerp(fr.fov, st.fov, EASE.out(u)) * over }, moving: st }; }
        cur = tt => ({ ...prev(tt), fov: st.fov }); continue;
      }
      if (st.move === 'follow') {
        const fol = tt => { const p = spring(st.who, st.s0, tt, st.lag ?? 0.35), look = add(p, st.aim ?? [0, -0.05, 0]); return { pos: add(p, st.offset), look, fov: st.fov ?? prev(st.s0).fov, focus: p, shake: 0 }; };
        if (t < st.s1) return { fr: blend(prev(t), fol(t), k), moving: st };
        if (t < st.until) return { fr: fol(t), moving: st };
        const end = fol(st.until); cur = () => end; continue;
      }
      if (st.move === 'path') {
        const P0 = prev(st.s0).pos, pts = [P0, ...st.points], curve = catmull(pts), lk = tt => point(st.look ?? prev(tt).look, tt);
        if (t < st.s1) { const fr = prev(t), pos = curve(k), look = mix(fr.look, lk(t), k); return { fr: { ...fr, pos, look, focus: look, fov: lerp(fr.fov, st.fov ?? fr.fov, k) }, moving: st }; }
        cur = tt => { const fr = prev(tt), look = lk(tt); return { ...fr, pos: pts.at(-1), look, focus: look, fov: st.fov ?? fr.fov }; }; continue;
      }
      // push / pull / pan / truck / crane / move / handover / whip: an eased move to `to`
      const to = tt => resolve(st.to, tt);
      if (t < st.s1) return { fr: blend(prev(t), to(t), k), moving: st };
      cur = to;
    }
    return { fr: cur(t), moving: null };
  }
  const segAt = t => segs.find(s => t >= s.a && t < s.b) ?? (t < segs[0].a ? segs[0] : segs.at(-1));
  const at = t => { const sg = segAt(t); if (sg.insert) return { ...evalInsert(sg, t), seg: sg, moving: null }; const { fr, moving } = evalTake(sg, t); return { ...fr, seg: sg, moving }; };
  // who the viewer should be looking at, at time t: the latest finished move's `subject` (or the character it aims at / follows), else the seg's
  const subjectAt = t => { const sg = segAt(t); if (sg.insert) return [].concat(sg.subject ?? []); let s = sg.subject ?? (typeof sg.body.start.look === 'string' ? sg.body.start.look : sg.body.start.near ?? null);
    for (const st of sg.steps) { if (t < st.s1) break; s = st.subject ?? st.who ?? (typeof st.to?.look === 'string' ? st.to.look : st.to?.near) ?? (typeof st.focus === 'string' ? st.focus : null) ?? s; }
    return [].concat(s ?? []).filter(n => typeof n !== 'string' || !tracks?.state || !tracks.names.includes(n) || !tracks.state(n, t).hide); };
  return { segs, at, segAt, resolve, point, subjectAt, check: (opts) => check(segs, at, point, { subjects: subjectAt, ...opts }) };
}

function catmull(P) {                               // Catmull-Rom through P at even speed, u in 0..1
  const pts = [P[0], ...P, P.at(-1)], S = [];
  for (let i = 1; i < pts.length - 2; i++) { const [p0, p1, p2, p3] = pts.slice(i - 1, i + 3);
    for (let j = 0; j < 40; j++) { const s = j / 40; S.push([0, 1, 2].map(c => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * s + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * s * s + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * s ** 3))); } }
  S.push(P.at(-1)); const d = [0]; for (let i = 1; i < S.length; i++) d.push(d[i - 1] + len(sub(S[i], S[i - 1])));
  return u => { const x = sat(u) * d.at(-1); let i = 1; while (i < d.length - 1 && d[i] < x) i++; const f = d[i] > d[i - 1] ? (x - d[i - 1]) / (d[i] - d[i - 1]) : 1; return mix(S[i - 1], S[i], f); };
}

// where a world point lands on screen for a resolved framing: [x, y] in NDC (-1..1, y up) or null behind the camera. 9:16 by default.
export function project(fr, p, aspect = 9 / 16) {
  const fwd = unit(sub(fr.look, fr.pos)), right = unit(cross(fwd, [0, 1, 0])), up = cross(right, fwd), d = sub(p, fr.pos), z = dot(d, fwd);
  if (z <= 1e-6) return null;
  const th = Math.tan(fr.fov / 2 / DEG);
  return [dot(d, right) / z / (th * aspect), dot(d, up) / z / th];
}

// ---- the checker: run before rendering (retime prints it). FAIL breaks a rule, WARN wants a look.
// Rules: Mads' calm-camera rule (QUALITY.md, 7 Dec) adapted to long takes + Afgiftsklage cam.check (10 Dec):
//   one move at a time, with a hold (>= 0.5 s) between moves; at most one whip per video; no pan faster than 60°/s outside a whip;
//   no cut inside one place; no one-frame pops; segs back to back; the subject stays in frame; camera inside the set bounds.
export function check(segs, at, point, { fps = 30, bounds = null, holdMin = 0.5, panMax = 60, whipDeg = 150, subjects = null } = {}) {
  const out = []; let fails = 0, whips = 0;
  const F_ = m => { out.push('  FAIL: ' + m); fails++; }, W_ = m => out.push('  WARN: ' + m);
  for (const sg of segs) {
    const kinds = sg.insert ? ['insert'] : sg.steps.map(s => s.move);
    out.push(`  ${String(sg.i + 1).padStart(2)} ${sg.place.padEnd(12)} ${sg.a.toFixed(2)}-${sg.b.toFixed(2)} s  ${kinds.length} move(s): ${kinds.join(', ') || 'hold'}`);
    const ws = sg.steps.map(s => [s.s0, s.until ?? s.s1, s]).sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < ws.length; i++) {
      const gap = ws[i][0] - ws[i - 1][1];
      if (gap < -1e-3) F_(`two moves at once at ${ws[i][0].toFixed(2)} s (${ws[i - 1][2].move} still running when ${ws[i][2].move} starts)`);
      else if (gap < holdMin) W_(`only ${gap.toFixed(2)} s hold between ${ws[i - 1][2].move} and ${ws[i][2].move} at ${ws[i][0].toFixed(2)} s (calm camera: hold >= ${holdMin} s)`);
    }
    if (!sg.piece) for (const [s0, s1, st] of ws) if (s0 < sg.a - 1e-3 || s1 > sg.b + 1e-3) W_(`${st.move} at ${s0.toFixed(2)} s runs outside its seg (${sg.a.toFixed(2)}-${sg.b.toFixed(2)})`);
    if (!sg.later) whips += sg.steps.filter(s => s.move === 'whip').length;
    // sample every frame: speeds, pops, subject in frame, bounds
    const n = Math.max(2, Math.floor((sg.b - sg.a) * fps)), fr = [], ts = [];
    for (let k = 0; k < n; k++) { const t = sg.a + (k + 0.5) / fps; ts.push(t); fr.push(at(t)); }
    const ang = [0], trav = [0];
    for (let k = 1; k < n; k++) {
      const a = unit(sub(fr[k].look, fr[k].pos)), b = unit(sub(fr[k - 1].look, fr[k - 1].pos));
      ang.push(Math.acos(Math.max(-1, Math.min(1, dot(a, b)))) * DEG * fps); trav.push(len(sub(fr[k].pos, fr[k - 1].pos)) * fps);
    }
    let fastAt = null, popped = false, outside = false; const offs = {};   // per subject: first frame out, frames out
    for (let k = 1; k < n; k++) {
      const inWhip = fr[k].moving?.move === 'whip';
      if (ang[k] > whipDeg && !inWhip) { whips++; F_(`camera turns ${ang[k].toFixed(0)}°/s at ${ts[k].toFixed(2)} s: that is a whip (use { move: 'whip' } and only one per video)`); break; }
      if (ang[k] > panMax && !inWhip && fastAt == null) fastAt = k;
      if (!popped && k >= 2 && k < n - 2) {
        const nb = Math.max(1e-3, median([trav[k - 2], trav[k - 1], trav[k + 1], trav[k + 2]])), na = Math.max(1e-2, median([ang[k - 2], ang[k - 1], ang[k + 1], ang[k + 2]]));
        if ((trav[k] > 6 * nb && trav[k] > 0.8) || (ang[k] > 6 * na && ang[k] > 40)) { F_(`one-frame pop at ${ts[k].toFixed(2)} s`); popped = true; }
      }
      if (bounds && !outside) { const p = fr[k].pos; if (p[0] < bounds.x[0] || p[0] > bounds.x[1] || p[1] < bounds.y[0] || p[1] > bounds.y[1] || p[2] < bounds.z[0] || p[2] > bounds.z[1]) { F_(`camera outside the set at ${ts[k].toFixed(2)} s [${p.map(v => v.toFixed(2))}]`); outside = true; } }
      const mv = fr[k].moving, blending = mv && ts[k] < mv.s1;                 // while the camera travels between subjects, nobody has to be in frame
      const subj = blending ? [] : [].concat((subjects ? subjects(ts[k]) : sg.subject) ?? []);
      for (const [s, o] of Object.entries(offs)) if (!subj.includes(s)) { if (o.n > fps * 0.3) W_(`${s} out of frame (or behind the captions) ${ts[o.at].toFixed(2)}-${ts[k].toFixed(2)} s`); o.n = 0; o.at = null; }
      for (const s of subj) {
        let pt; try { pt = point(s, ts[k]); } catch { pt = null; } if (!pt) continue;
        const q = project(fr[k], pt), off = !q || Math.abs(q[0]) > 0.92 || q[1] > 0.92 || q[1] < -0.5, o = offs[s] ??= { at: null, n: 0 };     // below -0.5 = behind the captions
        if (off) { o.n++; o.at ??= k; } else { if (o.n > fps * 0.3) W_(`${s} out of frame (or behind the captions) ${ts[o.at].toFixed(2)}-${ts[k].toFixed(2)} s`); o.n = 0; o.at = null; }
      }
    }
    for (const [s, o] of Object.entries(offs)) if (o.n > fps * 0.3) W_(`${s} out of frame (or behind the captions) from ${ts[o.at].toFixed(2)} s`);
    if (fastAt != null) W_(`fast pan (${ang[fastAt].toFixed(0)}°/s) at ${ts[fastAt].toFixed(2)} s: give the move more time (max ${panMax}°/s)`);
  }
  if (whips > 1) F_(`${whips} whips (rule: at most one per video)`);
  for (let i = 1; i < segs.length; i++) {
    const A = segs[i - 1], B = segs[i];
    if (Math.abs(A.b - B.a) > 1e-3) F_(`gap or overlap between seg ${i} and ${i + 1} (${A.b.toFixed(2)} vs ${B.a.toFixed(2)})`);
    if (A.place === B.place && (A.cut || B.cut)) out.push(`  note: cut-in at ${B.a.toFixed(2)} s (${A.place})`);
    else if (A.place === B.place) F_(`cut at ${B.a.toFixed(2)} s inside one place (${A.place}): hand over with a camera move instead`);
    else out.push(`  note: cut at ${B.a.toFixed(2)} s (${A.place} -> ${B.place})`);
  }
  return `camera check: ${segs.length} take(s), ${segs.length - 1} cut(s), ${whips} whip(s): ${fails ? fails + ' FAIL' : 'OK'}\n` + out.join('\n');
}
const median = a => { const s = [...a].sort((x, y) => x - y); return (s[1] + s[2]) / 2; };
