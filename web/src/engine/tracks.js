// Character tracks for one-scene episodes (Mads 2026-12-10: "not two characters move at the same time... if you build everything
// in one scene, it's easier to make them move without so many cuts, instead we just move the camera").
// Each character gets its own list of keys on the VIDEO's clock (not the beat's), so everyone moves at the same time and a walk can
// run straight across a line change. Pure (no three.js): tools/retime.mjs uses the same file for the camera check.
//
//   export const scene = { tracks: {
//     mom:   [ { t: 0, at: [-2.0, 0.9], face: 90, hide: true },
//              { t: 'b:enter', hide: false },
//              { t: 'w:enter:noise', at: [0.2, 0.1], via: [[-1.2, 0.6]], face: 'jade', pose: POSES.hips, look: 'jade', expr: { brows: 'angry' } } ],
//     jade:  [ { t: 0, at: [1.1, -0.2], face: 200, pose: POSES.dance },
//              { t: 'b:enter+0.3', pose: {}, face: 'mom', look: 'mom', expr: { eyes: 'wide' } } ] },
//     camera: [ ... cam.seg(...) ] }
//
// Key fields (all optional except t):
//   t       when the key happens (seconds | 'b:beat+0.2' | 'e:beat' | 'w:beat:word', see when.js). For a key with a new `at`, t is the ARRIVAL time.
//   at      [x, z] floor mark. A changed mark = a walk from the last mark, along `via` waypoints, eased (accelerate, cruise, slow down).
//   snap    true: jump to `at` at t with no walk (a new location / off-screen reset)
//   leave   when the walk starts (default: as late as the gait speed allows, so the character arrives exactly at t)
//   speed   m/s (default by gait)      gait  'walk' | 'run' | 'tiptoe' | 'stomp'      y  height off the floor (blended along a walk)
//   face    degrees (0 = toward +z / the viewer, 90 = +x) | 'charName' (turn to face them, follows them) | [x, z]. Default after a walk: the travel direction.
//   turn    seconds for a turn in place (default 0.5)
//   look    'charName' | [x, y, z] | null: the head turns toward it (max 60° yaw, 20° pitch), the body stays
//   pose    a pose object (rig.pose degrees) or a function ({ t, T, k }) => pose (t = seconds since this key). {} = relaxed. Blended from the last pose.
//   blend   seconds for the pose blend (default 0.45)      poseAt  when the pose starts changing (default t)
//   expr    face state, e.g. { eyes: 'wide', mouth: 'o' } (from t on, replaces the last one)
//   do      a named reaction on top of the pose, with its timing built in: 'gasp' | 'nod' | ... (acting.js GESTURES), starts at t.
//           Also { name: 'nod', at: 'w:beat:word', amp: 0.7 } or a list of them.
//   hide    true = off screen from t on (false brings them back)
//   swing   arm swing while walking (default 1; 0 for a character carrying something)
import { lerp } from './util.js';

const DEG = 180 / Math.PI;
const sat = x => Math.min(1, Math.max(0, x));
const io5 = u => { u = sat(u); return u * u * u * (u * (6 * u - 15) + 10); };
const wrap = a => ((a % 360) + 540) % 360 - 180;
const lerpA = (a, b, k) => a + wrap(b - a) * k;
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * DEG;
const dist2 = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
export const HEAD_Y = 0.725;                          // head centre above the floor for scale 1 (leg 0.30 + torso 0.30 + half the head)
export const GAIT = { walk: { name: 'walk', speed: 0.8, amp: 26, step: 0.27 }, run: { name: 'run', speed: 1.9, amp: 44, step: 0.46 }, tiptoe: { name: 'tiptoe', speed: 0.45, amp: 14, step: 0.18 }, stomp: { name: 'stomp', speed: 0.7, amp: 34, step: 0.28 } };

// ---- a few ready poses (degrees; bendy rig fields are ignored on rigid characters)
export const POSES = {
  relaxed: {},
  hips: { armL: [-6, 34, 0], elbowL: 95, armR: [-6, 34, 0], elbowR: 95 },
  point: { armR: [82, 2, 0], elbowR: 6, armL: [-4, 14, 0], elbowL: 18 },
  shrug: { armL: [20, 40, 0], elbowL: 80, armR: [20, 40, 0], elbowR: 80, head: [0, 0, 8] },
  think: { armR: [60, -10, 0], elbowR: 130, armL: [40, -20, 0], elbowL: 100, head: [8, 0, 6] },
  phone: { armR: [58, -6, 0], elbowR: 70, head: [-14, 0, 0] },
  wave: ({ T }) => ({ armR: [150, 18, 0], elbowR: 30 + 25 * Math.sin(T * 9), armL: [-4, 12, 0], elbowL: 18 }),
  dance: ({ T }) => { const b = T * 2 * Math.PI * 1.05, s = Math.sin(b), c2 = Math.sin(b * 2), hit = Math.max(0, Math.sin(b * 2 + 0.6));
    return { armL: [lerp(40, 150, (s + 1) / 2), 30 + 20 * c2, 0], elbowL: 60 + 50 * Math.max(0, -s), armR: [lerp(150, 40, (s + 1) / 2), 30 - 20 * c2, 0], elbowR: 60 + 50 * Math.max(0, s),
      torso: [4 * c2, 14 * s, 6 * s], head: [6 * hit, -10 * s, 8 * s], legL: 10 * Math.max(0, s), kneeL: 26 * Math.max(0, s), legR: 10 * Math.max(0, -s), kneeR: 26 * Math.max(0, -s), lift: 0.02 * hit }; },
  build: ({ T }) => ({ legL: 88, legR: 88, kneeL: 0, kneeR: 0, lift: -0.255, torso: [14, 0, 0], head: [-18, 0, 0],             // sitting on the floor, playing with blocks
    armL: [44 + 10 * Math.sin(T * 2.1), -8, 0], elbowL: 40, armR: [50 + 14 * Math.sin(T * 2.7 + 1), -10, 0], elbowR: 46 }),
};

// pose maths: a pose is a flat object of numbers / [3] arrays (rig.pose fields)
const ZERO = { squash: 1 };
function norm(p) {
  const o = { ...p };
  if (o.arms) { o.armL ??= o.arms; o.armR ??= o.arms; delete o.arms; }
  if (o.elbows != null) { o.elbowL ??= o.elbows; o.elbowR ??= o.elbows; delete o.elbows; }
  return o;
}
export function lerpPose(a, b, k) {
  if (k <= 0) return a; if (k >= 1) return b;
  const out = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (key === 'auto') { out.auto = b.auto ?? a.auto; continue; }
    const x = a[key], y = b[key], isArr = Array.isArray(x) || Array.isArray(y);
    if (isArr) { const xa = x ?? [0, 0, 0], ya = y ?? [0, 0, 0]; out[key] = [0, 1, 2].map(i => lerp(xa[i] || 0, ya[i] || 0, k)); }
    else out[key] = lerp(x ?? ZERO[key] ?? 0, y ?? ZERO[key] ?? 0, k);
  }
  return out;
}
const addTo = (p, key, i, v) => { if (i == null) p[key] = (p[key] || 0) + v; else { const a = p[key] ? [...p[key]] : [0, 0, 0]; a[i] = (a[i] || 0) + v; p[key] = a; } };

// trapezoid speed profile (ramp up, cruise, ramp down) -> distance fraction 0..1 at time u in [0, D]
function trapezoid(u, D, ramp) {
  const a = Math.min(ramp, D / 2), v = 1 / (D - a);
  if (u <= 0) return 0; if (u >= D) return 1;
  if (u < a) return 0.5 * v * u * u / a;
  if (u > D - a) return 1 - 0.5 * v * (D - u) * (D - u) / a;
  return v * (u - a / 2);
}

export function compileTracks(defs = {}, when, charDefs = {}) {
  const tracks = {};
  for (const [name, raw] of Object.entries(defs)) {
    const keys = []; let prev = null;
    for (const r of raw) {
      const k = { ...r, t: when(r.t ?? 0) };
      k.at = r.at ?? prev?.at ?? [0, 0]; k.y = r.y ?? prev?.y ?? 0;
      k.g = GAIT[r.gait ?? prev?.g?.name ?? 'walk'] ?? GAIT.walk;
      if (prev && !r.snap && (dist2(prev.at, k.at) > 1e-3 || r.via)) {
        const pts = [prev.at, ...(r.via || []), k.at], cum = [0];
        for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist2(pts[i - 1], pts[i]));
        const len = cum.at(-1), speed = r.speed ?? k.g.speed, need = len / speed + 0.3;
        const N = Math.max(1, Math.round(len / (k.g.step * (charDefs[name]?.scale ?? 1))));
        k.path = { pts, cum, len, y0: prev.y, N, s: len / N };      // a whole number of steps, so both feet land under the body
        k.w1 = k.t; k.w0 = r.leave != null ? when(r.leave) : Math.max(prev.t, k.t - need);
        if (k.w1 - k.w0 < need * 0.6) k.warn = `${name}: walk to [${k.at}] at ${k.t.toFixed(2)} s is rushed (${(k.w1 - k.w0).toFixed(2)} s for ${len.toFixed(2)} m)`;
        if (r.face == null) { const a = pts.at(-2), b = pts.at(-1); k.face = faceTo(a, b); }
      }
      k.face ??= prev?.face ?? 0; k.turnAt = k.path ? k.w0 : k.t;
      k.pose = r.pose === undefined ? prev?.pose ?? {} : r.pose; k.poseAt = r.poseAt != null ? when(r.poseAt) : k.t; k.blend = r.blend ?? 0.45;
      k.look = r.look === undefined ? prev?.look ?? null : r.look;
      k.expr = r.expr === undefined ? prev?.expr ?? null : r.expr;
      k.hide = r.hide === undefined ? prev?.hide ?? false : r.hide;
      k.swing = r.swing ?? prev?.swing ?? 1;
      k.do = r.do == null ? [] : [].concat(r.do).map(d => typeof d === 'string' ? { name: d, at: k.t } : { ...d, at: d.at != null ? when(d.at) : k.t });
      k.lookSet = r.look !== undefined; keys.push(k); prev = k;
    }
    keys.sort((a, b) => a.t - b.t);
    tracks[name] = { keys, scale: charDefs[name]?.scale ?? 1, headY: charDefs[name]?.headY };
  }

  // floor position (+ walk progress) of a character at time t, without posing anything
  function floor(name, t) {
    const tr = tracks[name]; if (!tr) return null;
    const ks = tr.keys; let p = ks[0].at, y = ks[0].y, walk = null;
    for (const k of ks) {
      if (!k.path) { if (t >= k.t) { p = k.at; y = k.y; } continue; }
      if (t >= k.w1) { p = k.at; y = k.y; continue; }
      if (t >= k.w0) {
        const D = k.w1 - k.w0, s = trapezoid(t - k.w0, D, 0.32), d = s * k.path.len, { pts, cum } = k.path;
        let i = 1; while (i < cum.length - 1 && cum[i] < d) i++;
        const f = cum[i] > cum[i - 1] ? (d - cum[i - 1]) / (cum[i] - cum[i - 1]) : 1;
        p = [lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)]; y = lerp(k.path.y0, k.y, s);
        walk = { k, d, vnom: k.path.len / (D - Math.min(0.32, D / 2)) };
      }
      break;
    }
    return { x: p[0], z: p[1], y, walk };
  }
  const resolveFace = (f, pos, t) => typeof f === 'number' ? f : typeof f === 'string' ? (() => { const o = floor(f, t); return o ? faceTo(pos, [o.x, o.z]) : 0; })() : Array.isArray(f) ? faceTo(pos, f) : 0;
  const lookAngles = (look, pos, facing, t, headY) => {
    if (look == null) return [0, 0];
    let tp; if (typeof look === 'string') { const o = floor(look, t); if (!o) return [0, 0]; tp = [o.x, (tracks[look].headY ?? HEAD_Y * tracks[look].scale) + o.y, o.z]; } else tp = look;
    const yaw = Math.max(-60, Math.min(60, wrap(faceTo(pos, [tp[0], tp[2]]) - facing))), d = Math.max(0.2, dist2(pos, [tp[0], tp[2]]));
    return [Math.max(-20, Math.min(20, Math.atan2(tp[1] - headY, d) * DEG)), yaw];
  };

  // everything a character does at time t: position, facing, pose (incl. walk cycle + head look), face, visibility
  function state(name, t) {
    const tr = tracks[name], ks = tr.keys, fl = floor(name, t), pos = [fl.x, fl.z], headY = (tr.headY ?? HEAD_Y * tr.scale) + fl.y;
    // facing: the keys' facing (turns blended), overridden by the travel direction while walking
    let face = resolveFace(ks[0].face, pos, t);
    for (const k of ks) { if (t < k.turnAt) break; const to = resolveFace(k.face, pos, t), dur = k.path ? 0.4 : (k.turn ?? 0.5); face = lerpA(face, to, dur < 0.01 ? 1 : io5((t - k.turnAt) / dur)); }          // turn / blend under 0.01 s = at once, also exactly on the cut
    let mv = 0, phase = 0, g = GAIT.walk, swing = 1;
    if (fl.walk) {
      const a = floor(name, t - 0.12), b = floor(name, t + 0.12), sp = Math.hypot(b.x - a.x, b.z - a.z) / 0.24;
      mv = sat(sp / (0.55 * fl.walk.vnom)); g = fl.walk.k.g; swing = fl.walk.k.swing;
      if (sp > 0.02) face = lerpA(face, Math.atan2(b.x - a.x, b.z - a.z) * DEG, mv);
      phase = fl.walk.d / fl.walk.k.path.s * Math.PI;
    }
    // pose: blend from the previous key's pose to this one's
    const ev = (k, T) => { const p = typeof k.pose === 'function' ? k.pose({ t: T - k.poseAt, T, k }) : k.pose; return norm(p || {}); };
    let cur = 0; for (let i = 0; i < ks.length; i++) if (t >= ks[i].poseAt) cur = i;
    const K = ks[cur], P = ks[cur - 1];
    let pose = P && K.pose !== P.pose ? lerpPose(ev(P, t), ev(K, t), K.blend < 0.01 ? 1 : io5((t - K.poseAt) / K.blend)) : ev(K, t);
    pose = { ...pose }; const still = v => Math.abs(v ?? 0) < 0.5, walkOnly = still(pose.legL) && still(pose.legR) && still(pose.kneeL) && still(pose.kneeR) && !(pose.lift < -0.004);
    if (mv > 0) {                                      // walk cycle on top, faded by speed so the feet stop with the body
      const s = Math.sin(phase), sw = s * g.amp * mv;
      pose.legL = lerp(pose.legL ?? 0, sw, mv); pose.legR = lerp(pose.legR ?? 0, -sw, mv);
      pose.kneeL = lerp(pose.kneeL ?? 0, Math.max(0, -sw) * 0.9 + 6, mv); pose.kneeR = lerp(pose.kneeR ?? 0, Math.max(0, sw) * 0.9 + 6, mv);
      addTo(pose, 'armL', 0, -sw * 0.75 * swing); addTo(pose, 'armR', 0, sw * 0.75 * swing);
      addTo(pose, 'torso', 0, (g.name === 'run' ? 12 : 3) * mv); addTo(pose, 'torso', 1, s * 4 * mv);
      pose.lift = (pose.lift || 0) + Math.abs(Math.cos(phase)) * 0.012 * mv * tr.scale;
    }
    // head look, blended between keys
    let la = lookAngles(ks[0].look, pos, face, t, headY);
    for (const k of ks) { if (t < k.t) break; if (k.look === undefined) continue; const to = lookAngles(k.look, pos, face, t, headY); const u = io5((t - k.t) / 0.4); la = [lerp(la[0], to[0], u), lerp(la[1], to[1], u)]; }
    if (la[0] || la[1]) { addTo(pose, 'head', 0, la[0]); addTo(pose, 'head', 1, la[1]); }
    let expr = null, hide = false; for (const k of ks) { if (t < k.t) break; expr = k.expr; hide = k.hide; }
    return { x: fl.x, z: fl.z, y: fl.y, face, pose, expr, hide, walking: mv, headY, walkOnly };
  }

  // ---- for the acting layer (acting.js)
  // the walk a character is in (it lasts 0.36 s past the arrival, because the drawn body trails the track a little)
  function walkOf(name, t) {
    const tr = tracks[name]; if (!tr) return null; let k = null; for (const x of tr.keys) if (x.path && t >= x.w0 && t < x.w1 + 0.36) k = x; if (!k) return null;
    const { pts, cum, len, N, s } = k.path, D = k.w1 - k.w0, dAt = T => trapezoid(T - k.w0, D, 0.32) * len;
    const raw = d => { d = Math.max(0, Math.min(len, d)); let i = 1; while (i < cum.length - 1 && cum[i] < d) i++; const f = cum[i] > cum[i - 1] ? (d - cum[i - 1]) / (cum[i] - cum[i - 1]) : 1; return [lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)]; };
    const e = 0.12, a = floor(name, t - 0.2), b = floor(name, t - 0.1), mv = sat(Math.hypot(b.x - a.x, b.z - a.z) / 0.1 / (0.55 * len / (D - Math.min(0.32, D / 2))));
    const endFace = resolveFace(k.face, k.at, t) / DEG;
    return { mv, len, N, s, t0: k.w0, t1: k.w1, gait: k.g.name, run: k.g.name === 'run', dAt, pathAt: d => { const p = raw(d), p0 = raw(d - e), p1 = raw(d + e); let h = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]); if (d > len - 1e-3) h = endFace; else if (len < 1e-3) h = endFace; return [p[0], p[1], h]; } };
  }
  // where a character is looking: { p: [x,y,z] | null, name, since: s since the last change, turn: how far the look jumped (deg) }
  function gaze(name, t) {
    const tr = tracks[name]; if (!tr) return null; let K = tr.keys[0], P = null; for (const k of tr.keys) { if (t < k.t) break; if (k !== K && k.look !== K.look) { P = K; K = k; } }
    const pt = l => l == null ? null : typeof l === 'string' ? (() => { const o = floor(l, t); return o ? [o.x, (tracks[l].headY ?? HEAD_Y * tracks[l].scale) + o.y, o.z] : null; })() : l;
    const f = floor(name, t), p = pt(K.look), q = P && pt(P.look), dir = x => x ? faceTo([f.x, f.z], [x[0], x[2]]) : 0;
    return { p, name: typeof K.look === 'string' ? K.look : null, since: P ? t - K.t : null, turn: p && q ? Math.abs(wrap(dir(p) - dir(q))) : 40, fresh: P && t - K.t < 0.8 };
  }
  const gestures = (name, t) => (tracks[name]?.keys ?? []).flatMap(k => k.do).filter(d => t >= d.at && t < d.at + 3).map(d => ({ name: d.name, u: t - d.at, amp: d.amp ?? 1 }));

  return {
    walkOf, gaze, gestures, has: n => !!tracks[n],
    names: Object.keys(tracks),
    warnings: Object.values(tracks).flatMap(tr => tr.keys.map(k => k.warn).filter(Boolean)),
    floor, state,
    // head position (camera aim) from the track alone: [x, y, z]
    head(name, t) { const s = floor(name, t); if (!s) return null; const tr = tracks[name]; return [s.x, (tr.headY ?? HEAD_Y * tr.scale) + s.y, s.z]; },
    apply(stage, t) {
      for (const name of Object.keys(tracks)) {
        const c = stage.chars[name]; if (!c) continue;
        const s = state(name, t);
        if (s.hide) { c.hide(); continue; }
        c.at(s.x, s.z, s.face, s.y); c.pose(s.pose); c.walkOnly = s.walkOnly; if (s.expr) c.expr(s.expr);
      }
    },
  };
}
