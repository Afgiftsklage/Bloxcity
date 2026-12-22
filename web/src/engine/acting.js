// ACTING LAYER: what makes a posed character look alive. It runs after an episode has posed everybody (tracks, base(), act()) and adds,
// for free and for every episode:
//   1. springs      pose changes wind up a little, overshoot and settle (was: a plain ease from A to B). Same timing as before.
//   2. life         breathing chest, weight shifts between the feet, small head re-aims: nobody is ever a still photo
//   3. gaze         pupils look at the track's `look` target (they never moved before), arrive before the head, dart, and blink on big shifts
//   4. speech       the speaker's head, chest, brows and free hands hit the stressed words (CAPS in the caption); mouth shapes from the letters
//   5. listening    everyone else reacts 0.13-0.3 s after a stressed word: brow flash, blink, flinch from a shout, nods and head tilts at sentence ends
//   6. feet         planted by leg IK: steps stay where they land, a lean bends at the hip instead of tipping the whole body, turns are stepped
//   7. follow-through  pigtails, buns and hair tufts swing after the head; jumps stretch and landings squash; shock faces "take"
//   8. gestures     named reactions with their timing built in: track key `do: 'gasp'`, or `s.mom.do('gasp', T, at)` from an act()
// Everything is a pure function of the frame number: "history" is made by re-posing the characters at neighbouring times (cached), never by keeping state.
//
// Per episode: `export const acting = false` (the old look) or `{ spring, life, gaze, speech, listen, feet }`, each 0..1.5 (default 1).
// Per character and moment: `auto: { idle: 0 }` in a pose still means "hold perfectly still" (a freeze gag, a statue).
import * as THREE from 'three';
import { clamp, lerp, sat, smooth, hash, rad, settle, blinkAt, blinks } from './util.js';
import { faceParams, mixParams, lerpParams } from './face.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos, V = THREE.Vector3, Q = THREE.Quaternion;
const PAST = 22, FUT = 5, HANN_N = { head: 7, body: 10, arm: 10, leg: 8 };
// ---- kernels over the neighbouring frames, k = frames back (negative = ahead). Each sums to 1.
const bump = (a, b) => { const o = {}; let s = 0; for (let k = a; k <= b; k++) s += o[k] = sin(PI * (k - a + 1) / (b - a + 2)) ** 2; for (const k in o) o[k] /= s; return o; };
const mk = (n, A, O, late = 12) => { const W = {}, add = (b, f) => { for (const k in b) W[k] = (W[k] || 0) + b[k] * f; };
  add(bump(0, n), 1 + A + O); if (A) add(bump(-FUT, 1), -A); if (O) add(bump(n, Math.min(PAST, n + late)), -O); return W; };
const HANN = Object.fromEntries(Object.entries(HANN_N).map(([k, n]) => [k, bump(0, n)]));
const SPRING = { head: mk(7, 0.06, 0.12), body: mk(10, 0.07, 0.1), arm: mk(10, 0.09, 0.15), leg: null };
const MAXDEV = { head: rad(6), body: rad(6), arm: rad(11) };       // wind-up and overshoot never exceed this
const FACE_W = mk(3, 0, 0.16, 8), LAGK = bump(3, 10);
const softcap = (x, m) => m * Math.tanh(x / m);

// ---- quaternion <-> rotation vector
const logQ = q => { const s = q.w < 0 ? -1 : 1, w = clamp(q.w * s, -1, 1), n = Math.hypot(q.x, q.y, q.z); if (n < 1e-7) return [0, 0, 0]; const a = 2 * Math.atan2(n, w) / n * s; return [q.x * a, q.y * a, q.z * a]; };
const expQ = (v, out = new Q()) => { const a = Math.hypot(...v); if (a < 1e-8) return out.set(0, 0, 0, 1); const s = sin(a / 2) / a; return out.set(v[0] * s, v[1] * s, v[2] * s, cos(a / 2)); };
const eul = new THREE.Euler();
const addRot = (o, x, y, z) => { if (o && (x || y || z)) o.quaternion.multiply(new Q().setFromEuler(eul.set(x, y, z, 'YXZ'))); };

const rnd = (i, s) => hash(i * 1.37 + s * 91.7) * 2 - 1;

// ---- speech: words per character on the video clock, with stress and letter-shaped mouths
const clean = s => s.toLowerCase().replace(/[^a-z]/g, '');
// [width, height, round] factors per sound group, weight = share of the word's time
const VIS = { a: [1.0, 1.15, 0], e: [1.18, 0.7, 0], i: [1.2, 0.62, 0], o: [0.66, 1.1, 1], u: [0.5, 0.72, 1], w: [0.48, 0.5, 1], m: [0.85, 0, 0], f: [0.95, 0.16, 0], s: [1.12, 0.3, 0], l: [0.95, 0.6, 0], c: [0.95, 0.5, 0] };
const GROUP = { a: 'a', e: 'e', i: 'i', y: 'i', o: 'o', u: 'u', w: 'w', q: 'w', m: 'm', b: 'm', p: 'm', f: 'f', v: 'f', s: 's', z: 's', c: 's', x: 's', j: 's', t: 'l', d: 'l', n: 'l', l: 'l', r: 'c', g: 'c', k: 'c', h: 'c' };
function visemes(text) {
  let s = clean(text); if (!s) return [['a', 1]];
  s = s.replace(/oo/g, 'u').replace(/ee|ea/g, 'e').replace(/igh/g, 'i').replace(/ou|ow/g, 'ou').replace(/th/g, 'l').replace(/sh|ch/g, 's').replace(/ph/g, 'f').replace(/ck/g, 'k'); if (s.length > 3) s = s.replace(/e$/, '');
  const out = []; for (const ch of s) { const g = GROUP[ch] ?? 'c', w = 'aeiou'.includes(g) ? 2.2 : g === 'm' ? 0.9 : 0.8; if (out.length && out.at(-1)[0] === g) out.at(-1)[1] += w * 0.5; else out.push([g, w]); }
  return out;
}
export function compileSpeech(tl) {
  const who = {}; const as = Object.fromEntries((tl.voices ?? []).map(v => [v.line, v.as ?? v.speaker]));
  for (const c of tl.captions ?? []) { const n = as[c.line]; if (n) (who[n] ||= []).push({ t0: c.startMs / 1000, t1: Math.max(c.endMs, c.startMs + 90) / 1000, text: c.text, line: c.line }); }
  for (const ws of Object.values(who)) {
    ws.sort((a, b) => a.t0 - b.t0);
    ws.forEach((w, i) => {
      const letters = w.text.replace(/[^A-Za-z]/g, ''), caps = letters.length > 1 && letters === letters.toUpperCase(), p = ws[i - 1], first = !p || p.line !== w.line || w.t0 - p.t1 > 0.35 || /[.?!…]$/.test(p.text);
      w.shout = caps && /!/.test(w.text); w.stress = caps ? 1 : /[!?]/.test(w.text) ? 0.65 : first ? 0.45 : letters.length > 3 ? 0.28 : 0.1;
      w.end = !ws[i + 1] || ws[i + 1].line !== w.line || /[.?!…]["”]?$/.test(w.text); w.start = !p || p.line !== w.line; w.i = i; w.vis = visemes(w.text); w.vsum = w.vis.reduce((a, v) => a + v[1], 0);
    });
  }
  return who;
}
function mouthShape(ws, t) {                          // blended [width, height] factors for the sound at time t
  const at = T => { const w = ws.find(x => T >= x.t0 - 0.03 && T < x.t1 + 0.05); if (!w) return null; let u = sat((T - w.t0) / (w.t1 - w.t0)) * w.vsum; for (const [g, k] of w.vis) { if (u <= k) return VIS[g]; u -= k; } return VIS[w.vis.at(-1)[0]]; };
  let a = [0, 0, 0], n = 0; for (const d of [-0.035, 0, 0.035]) { const v = at(t + 0.02 + d); if (v) { n++; a = a.map((x, i) => x + v[i]); } }   // the lips lead the sound by about half a frame
  return n ? a.map(x => x / n) : [1, 1, 0];
}
// accent on a stressed word: a small lift before it, a hit on it, a damped settle
const accent = u => u < -0.16 || u > 0.6 ? 0 : (u < -0.05 ? -0.28 * smooth((u + 0.16) / 0.11) : u < 0.1 ? lerp(-0.28, 1, smooth((u + 0.05) / 0.15)) : Math.exp(-(u - 0.1) * 6.5) * cos((u - 0.1) * 8)) * smooth((0.6 - u) / 0.2);
const pulse = (u, a, h, b) => u <= 0 ? 0 : u < a ? smooth(u / a) : u < a + h ? 1 : 1 - smooth((u - a - h) / b);
const ring = (u, f = 11, d = 6) => u <= 0 ? 0 : Math.exp(-d * u) * sin(f * u);

// ---- gestures. f(u, s) with u = seconds since the start, s = +-1 per character. Angles as in rig.pose():
//   add: { head, torso, armL, armR, elbowL, elbowR } added on top · set: { armL, elbowL, ... , w } blended toward · lift, squash · face (an expr) + faceW
export const GESTURES = {
  nod:   { dur: 0.75, f: u => ({ add: { head: [-13 * pulse(u, 0.1, 0.02, 0.14) - 8 * pulse(u - 0.3, 0.1, 0.02, 0.2), 0, 0] } }) },
  no:    { dur: 0.95, f: u => ({ add: { head: [-3 * pulse(u, 0.15, 0.5, 0.25), 20 * sin(u * 13) * pulse(u, 0.12, 0.45, 0.35), 0] } }) },
  gasp:  { dur: 1.1, f: u => { const k = pulse(u - 0.1, 0.1, 0.5, 0.38), a = pulse(u, 0.08, 0, 0.1); return { add: { torso: [6 * a - 9 * k, 0, 0], head: [-6 * a + 8 * k, 0, 0] }, set: { armL: [38, 34, 0], armR: [38, 34, 0], elbowL: 72, elbowR: 72, w: k }, lift: 0.028 * pulse(u - 0.1, 0.07, 0, 0.12), squash: 1 - 0.07 * a + 0.05 * pulse(u - 0.1, 0.07, 0.03, 0.2), face: { eyes: 'shock', brows: 'raised', mouth: 'gasp' }, faceW: sat(k * 1.6) }; } },
  flinch: { dur: 0.75, f: (u, s) => { const k = pulse(u, 0.07, 0.16, 0.45); return { add: { torso: [-9 * k, 6 * s * k, 0], head: [-4 * k, 14 * s * k, 6 * s * k], armL: [22 * k, 10 * k, 0], armR: [22 * k, 10 * k, 0], elbowL: 42 * k, elbowR: 42 * k }, squash: 1 - 0.06 * k, face: { eyes: 'wince', brows: 'worried', mouth: 'grimace' }, faceW: pulse(u, 0.05, 0.16, 0.2) }; } },
  doubletake: { dur: 1.25, f: (u, s) => { const away = pulse(u, 0.16, 0.16, 0.14), snap = pulse(u - 0.44, 0.09, 0.3, 0.35); return { add: { head: [-4 * away + 5 * snap, 30 * s * away, 0], torso: [7 * snap, 6 * s * away, 0] }, squash: 1 + 0.05 * pulse(u - 0.44, 0.06, 0.02, 0.2), face: { eyes: 'wide', brows: 'raised', mouth: 'o' }, faceW: snap }; } },
  shrug: { dur: 1.1, f: (u, s) => { const k = pulse(u, 0.18, 0.4, 0.4); return { add: { head: [0, 0, 9 * s * k] }, set: { armL: [22, 40, 0], armR: [22, 40, 0], elbowL: 82, elbowR: 82, w: k }, lift: 0.006 * k, face: { brows: 'raised', mouth: 'pout' }, faceW: k }; } },
  laugh: { dur: 1.5, f: u => { const k = pulse(u, 0.15, 0.95, 0.4), b = Math.abs(sin(u * 14)); return { add: { torso: [(-7 + 4 * b) * k, 0, 0], head: [(12 - 5 * b) * k, 0, 0], elbowL: 25 * k, elbowR: 25 * k, armL: [12 * k, 6 * k, 0], armR: [12 * k, 6 * k, 0] }, squash: 1 - 0.025 * b * k, face: { eyes: 'happy', brows: 'raised', mouth: 'laugh' }, faceW: sat(k * 1.5) }; } },
  sigh:  { dur: 1.7, f: u => { const inh = pulse(u, 0.45, 0, 0.3), out = pulse(u - 0.5, 0.35, 0.35, 0.5); return { add: { torso: [-4 * inh + 9 * out, 0, 0], head: [6 * inh - 13 * out, 0, 3 * out], armL: [-6 * out, 0, 0], armR: [-6 * out, 0, 0] }, squash: 1 + 0.025 * inh - 0.03 * out, face: { eyes: 'half', brows: 'worried', mouth: 'pout' }, faceW: out }; } },
  facepalm: { dur: 1.6, f: u => { const k = pulse(u, 0.24, 0.85, 0.45); return { add: { head: [-15 * k + 3 * ring(u - 0.24), 0, 0], torso: [5 * k, 0, 0] }, set: { armR: [80, -36, 0], elbowR: 98, w: k }, face: { eyes: 'closed', brows: 'worried', mouth: 'flat' }, faceW: sat(k * 1.4) }; } },
  stomp: { dur: 0.8, f: u => { const up = pulse(u, 0.16, 0.02, 0.07), hit = pulse(u - 0.24, 0.03, 0.05, 0.3); return { add: { torso: [-4 * up + 7 * hit, 0, 0], head: [4 * up - 8 * hit, 0, 0], armL: [-14 * hit, 8 * hit, 0], armR: [-14 * hit, 8 * hit, 0] }, footR: 0.075 * up, squash: 1 + 0.02 * up - 0.045 * hit }; } },
  jump:  { dur: 0.95, f: u => { const c = pulse(u, 0.15, 0.02, 0.07), v = u - 0.2, air = v > 0 && v < 0.4 ? 4 * (v / 0.4) * (1 - v / 0.4) : 0, land = pulse(v - 0.4, 0.04, 0.03, 0.22); return { add: { torso: [10 * c + 6 * land, 0, 0], armL: [-22 * c, 0, 0], armR: [-22 * c, 0, 0] }, set: { armL: [150, 16, 0], armR: [150, 16, 0], elbowL: 14, elbowR: 14, w: sat(air * 1.6) }, lift: 0.13 * air, squash: 1 - 0.1 * c + 0.05 * sat(air * 2) * (1 - air) - 0.11 * land }; } },
  peek:  { dur: 1.5, f: (u, s) => { const k = pulse(u, 0.3, 0.7, 0.4); return { add: { torso: [8 * k, 0, 13 * s * k], head: [0, 16 * s * k, 5 * s * k] }, face: { eyes: 'wide', brows: 'raised' }, faceW: k }; } },
  scoff: { dur: 1.0, f: (u, s) => { const k = pulse(u, 0.14, 0.4, 0.4); return { add: { head: [9 * k, -24 * s * k, 5 * s * k], torso: [-4 * k, -5 * s * k, 0] }, face: { eyes: 'smug', brows: 'skeptic', mouth: 'smirk' }, faceW: k }; } },
  beckon: { dur: 1.4, f: u => { const k = pulse(u, 0.2, 0.85, 0.35); return { add: { head: [0, 0, 6 * k], torso: [5 * k, 0, 0] }, set: { armR: [66, 6, 0], elbowR: 62 + 34 * sin(u * 11), w: k } }; } },
};

// ---- foot plan of a track walk: steps land on fixed marks. d = metres walked, side +1 = left (odd steps), -1 = right
function footAt(W, d, side) {
  const { s, N, len, run } = W, duty = run ? 0.32 : 0.5;                 // half of the body's travel (in steps) that a foot stays down
  let j = side > 0 ? 1 : 2, from = 0, to = 0, lift = 0, u = 0;
  for (; j <= N + 1; j += 2) {
    const P0 = clamp(s * (j - 2), 0, len), P1 = clamp(s * j, 0, len), a = Math.max(0, Math.min(len, s * (j - 2 + duty))), b = Math.min(len, s * (j - duty));
    from = to = P1; if (d >= b || P1 - P0 < 1e-4) { lift = 0; continue; }
    if (d <= a) { from = to = P0; lift = 0; } else { u = (d - a) / Math.max(1e-4, b - a); from = P0; to = P1; lift = sin(PI * Math.pow(u, 0.85)) * Math.min(1, (P1 - P0) / s); }
    break;
  }
  const k = lift > 0 ? smooth(u) * 0.6 + u * 0.4 : 1; return { d: lerp(from, to, k), lift, u: lift > 0 ? u : 0 };
}

export function createActing({ stage, timeline, episode, tracks }) {
  const cfg = { spring: 1, life: 1, gaze: 1, speech: 1, listen: 1, feet: 1, ...(typeof episode.acting === 'object' ? episode.acting : {}) };
  if (episode.acting === false) for (const k in cfg) cfg[k] = 0;
  const smoothOn = episode.smooth !== false && !globalThis.NOSMOOTH, fps = timeline.fps, dt = 1 / fps;
  const speech = compileSpeech(timeline), cache = new Map(), names = Object.keys(stage.chars);
  let S = null;                                                          // the samples round the current frame
  const lvl = (n, t) => timeline.mouth[n]?.[clamp(Math.round((t - 0.5 * dt) * fps), 0, timeline.frames - 1)] ?? 0;

  function snapAll() { const o = {}; for (const n of names) { const c = stage.chars[n], s = c.snapshot(); s.f = c.faceState; s.free = c.legsFree(); s.point = c.pointing(); s.idle = c.auto.idle ?? 1; s.blink = c.auto.blink; o[n] = s; } return o; }
  // runAct(t) poses everyone at t. After smooth() the stage shows time t with blended joints; life(t) adds the acting on top.
  function smoothPose(runAct, t, t0, t1) {
    const at = {}, get = ts => { const key = Math.round(ts * fps * 4); let s = cache.get(key); if (!s) { runAct(ts); s = snapAll(); if (cache.size > 500) cache.clear(); cache.set(key, s); } return s; };
    const lo = Math.max(t0, 0), hi = Math.max(t, t1 - 0.5 * dt);
    if (smoothOn) for (let k = PAST; k >= -FUT; k--) if (k) at[k] = get(clamp(t - k * dt, lo, hi)); 
    const out = runAct(t), now = snapAll(); at[0] = now; if (!smoothOn) for (let k = PAST; k >= -FUT; k--) at[k] = now;
    S = { t, t0: lo, at: {}, first: t - lo < 0.5 * dt };
    for (const n of names) {
      const c = stage.chars[n]; if (!c.group.visible) continue;
      // hold the nearest valid sample across a jump (snap, hidden, new location)
      const a = { 0: now[n] }; let last = now[n];
      const step = k => { const s = at[k][n]; if (s.vis && s.pos.distanceTo(last.pos) < 0.35) last = s; a[k] = last; };
      for (let k = 1; k <= PAST; k++) step(k); last = now[n]; for (let k = -1; k >= -FUT; k--) step(k);
      S.at[n] = a;
      if (!smoothOn) continue;
      c.joints().forEach(([o, kind], i) => {
        const H = HANN[kind], base = a[0].q[i].clone(); let ws = H[0];
        for (let k = HANN_N[kind]; k >= 1; k--) { const w = H[k], sq = a[k].q[i]; ws += w; if (base.dot(sq) < 0) base.slerp(new Q(-sq.x, -sq.y, -sq.z, -sq.w), w / ws); else base.slerp(sq, w / ws); }
        (a.plain ||= new Map()).set(o, base.clone()); const W = SPRING[kind];
        if (W && cfg.spring) {
          const inv = base.clone().invert(), d = [0, 0, 0], q = new Q();
          for (const k in W) { const v = logQ(q.copy(inv).multiply(a[k].q[i])); d[0] += v[0] * W[k]; d[1] += v[1] * W[k]; d[2] += v[2] * W[k]; }
          const m = Math.hypot(...d) * cfg.spring; if (m > 1e-6) { const g = softcap(m, MAXDEV[kind]) / m * cfg.spring; base.multiply(expQ(d.map(x => x * g), q)); }
        }
        o.quaternion.copy(base);
      });
      // position: the plain blend, exactly as before (cameras and captions are staged against it)
      const W = HANN.body; let ws = W[0]; const p = now[n].pos.clone(), use = [[0, W[0]]];
      if (!S.first) for (let k = 10; k >= 1; k--) { const s = at[k][n]; if (!s.vis || s.pos.distanceTo(now[n].pos) >= 0.35) continue; ws += W[k]; p.lerp(s.pos, W[k] / ws); use.push([k, W[k]]); }
      c.group.position.copy(p); a.use = use.map(([k, w]) => [k, w / ws]);
    }
    return out;
  }

  const wavg = (a, f, K = HANN.body) => { let s = 0; for (const k in K) s += f(a[k]) * K[k]; return s; };
  const _v = new V(), _q = new Q();

  function life(t) {
    if (!S) return;
    for (const n of names) if (stage.chars[n].group.visible) act(n, stage.chars[n], t);
  }

  function act(n, c, t) {
    const a = S.at[n], sd = c.seed + n.length * 0.137, sg = hash(sd * 31) > 0.5 ? 1 : -1, sc = c.scale, idle = clamp(wavg(a, s => s.idle), 0, 1), L = cfg.life * idle, words = speech[n] ?? [];
    const mine = words.find(w => t > w.t0 - 0.2 && t < w.t1 + 0.2), level = lvl(n, t);
    const add = { head: [0, 0, 0], torso: [0, 0, 0], armL: [0, 0, 0], armR: [0, 0, 0], elbowL: 0, elbowR: 0 }, put = (g, k = 1) => { for (const j in g) { if (Array.isArray(g[j])) g[j].forEach((v, i) => add[j][i] += v * k); else add[j] += g[j] * k; } };
    let hipX = 0, drop = 0, sq = 1, brow = 0, blink = 0, lift = 0, footR = 0, breath = 0;
    const free = wavg(a, s => s.free), walk = tracks?.walkOf?.(n, t) ?? null, moving = walk ? walk.mv : 0, still = 1 - moving;

    // ---- life: breath, weight, small re-aims (values held between moves)
    if (L) {
      breath = sin(t * (2.0 + 0.5 * hash(sd * 3)) + sd * 40);
      const wt = settle(t, 2.3 + sd % 0.7, sd + 0.1, 0.38) * still * L;
      hipX = wt * 0.022; drop = -(0.004 + 0.003 * breath + Math.abs(wt) * 0.003) * L * still;
      put({ torso: [settle(t, 1.9, sd + 0.2, 0.5) * 1.3 + breath * 0.5, settle(t, 2.6, sd + 0.3, 0.35) * 3.4, wt * 2.2],
        head: [settle(t, 1.25, sd + 0.4, 0.3) * 3.4 - breath * 0.6, settle(t, 1.55, sd + 0.5, 0.26) * 6.2, -wt * 2.0 + settle(t, 2.1, sd + 0.6, 0.3) * 4.0],
        armL: [settle(t, 1.7, sd + 0.7, 0.6) * 2.4, breath * 0.8, 0], armR: [settle(t, 1.9, sd + 0.8, 0.6) * 2.4, breath * 0.8, 0], elbowL: settle(t, 1.6, sd + 0.9, 0.5) * 4, elbowR: settle(t, 1.8, sd + 1.0, 0.5) * 4 }, L * (0.35 + 0.65 * still));
    }
    // ---- speech: the body hits the stressed words
    if (cfg.speech && idle) {
      const k = cfg.speech * idle;
      for (const w of words) {
        const u = t - w.t0; if (u < -0.6 || u > 0.7) continue;
        const A = accent(u - 0.02) * w.stress * k, side = w.i % 2 ? 1 : -1; if (w.start) { const inh = pulse(u + 0.38, 0.22, 0.05, 0.14) * k; put({ torso: [-2.5, 0, 0], head: [3, 0, 0] }, inh); breath += inh * 1.6; }
        put({ head: [-7, 2.2 * side, 2.8 * side], torso: [3.2, 1.5 * side, 0], armL: [side > 0 ? 9 : 3, 2, 0], armR: [side < 0 ? 9 : 3, 2, 0], elbowL: side > 0 ? 15 : 5, elbowR: side < 0 ? 15 : 5 }, A);
        brow += A * 13; drop -= Math.max(0, A) * 0.006; if (w.shout) sq += 0.022 * A;
      }
    }
    // ---- listening
    if (cfg.listen && idle && !mine) {
      const k = cfg.listen * idle; let lastR = -9;
      for (const m of names) {
        if (m === n || !speech[m]) continue; const o = stage.chars[m]; if (!o.group.visible || o.group.position.distanceTo(c.group.position) > 3.2) continue;
        for (const w of speech[m]) {
          const r = hash(w.t0 * 13.7 + sd * 57), d = 0.13 + 0.15 * r, u = t - w.t0 - d; if (u < -2.2) break;
          if (w.stress >= 0.65 && w.t0 - lastR > 0.8) { lastR = w.t0; if (u > 0 && u < 1.1) {
            const h = pulse(u, 0.11, 0.08, 0.42), g = w.shout ? 1 : 0.5; put({ head: [6.5 * g, 4 * sg * g, 3 * sg], torso: [-4.8 * g, 0, 0], armL: [5 * g, 5 * g, 0], armR: [5 * g, 5 * g, 0], elbowL: 10 * g, elbowR: 10 * g }, h * k);
            put({ head: [-1.8, 0, 0], torso: [0.9, 0, 0] }, ring(u - 0.3, 12, 6) * g * k); sq += (0.02 * ring(u, 13, 7)) * g * k; brow += 18 * pulse(u, 0.06, 0.22, 0.4) * g * k; if (w.shout && u < 0.17) blink = Math.max(blink, blinkAt(u - 0.01)); } }
          if (w.end) { const v = t - w.t1 - 0.12 - 0.2 * r; if (v > 0 && v < 0.95) { if (r < 0.42) put({ head: [-6.5 * pulse(v, 0.12, 0.02, 0.15) - 4 * pulse(v - 0.3, 0.12, 0.02, 0.2), 0, 0] }, k); else if (r < 0.8) put({ head: [0, 0, 7 * sg], torso: [0, 0, 1.5 * sg] }, pulse(v, 0.2, 0.3, 0.4) * k); } }
        }
      }
    }
    // ---- gestures (authored, so they ignore the cfg switches)
    const G = [...(tracks?.gestures?.(n, t) ?? []), ...(c.gest ?? [])], sets = [], faces = [];
    for (const { name, u, amp = 1 } of G) { const def = GESTURES[name]; if (!def || u < 0 || u > def.dur) continue; const g = def.f(u, sg);
      if (g.add) put(g.add, amp); if (g.set) sets.push(g.set); lift += (g.lift ?? 0) * amp; if (g.squash) sq *= 1 + (g.squash - 1) * amp; footR += g.footR ?? 0; if (g.face) faces.push([g.face, g.faceW ?? 1]); }

    // ---- lean into a start, back into a stop; stretch in the air, squash on the landing
    if (cfg.life && smoothOn) {
      const P = k => a[clamp(k, -FUT, PAST)].pos, h = 4 * dt, ax = (P(-4).x - 2 * P(0).x + P(4).x) / (h * h), az = (P(-4).z - 2 * P(0).z + P(4).z) / (h * h), r = eul.setFromQuaternion(c.group.quaternion, 'YXZ').y;
      if (moving > 0) add.torso[0] += clamp((ax * sin(r) + az * cos(r)) * 1.7, -5, 5);
      const g = 2 * dt, ay = (P(-2).y - 2 * P(0).y + P(2).y) / (g * g) / sc; if (Math.abs(ay) > 0.25) sq *= 1 - clamp(ay * 0.0065, -0.035, 0.085);
    }

    // ---- hands off props: an arm that carries something keeps its pose (accents would shake the prop)
    const busy = { L: 1, R: 1 }; for (const key in c.held) if (c.held[key].visible) busy[c.heldHand?.[key] ?? 'R'] = 0.25;
    const E = (o, v, k = 1) => addRot(o, rad(-v[0] * k), rad(v[1] * k), rad(-v[2] * k));
    addRot(c.torso, rad(add.torso[0]), rad(add.torso[1]), rad(-add.torso[2])); E(c.head, add.head);
    const carry = 1 - 0.7 * smooth((Math.min(c.armFwd('L'), c.armFwd('R')) - 22) / 16);                    // both arms in front = holding something between them
    for (const s of ['L', 'R']) { const arm = c['arm' + s], el = c['elbow' + s], m = s === 'L' ? 1 : -1, up = 1 - 0.7 * smooth((c.armFwd(s) - 55) / 40), k = busy[s] * up * carry, v = add['arm' + s];   // raised or carrying arms move less
      addRot(arm, rad(-v[0] * k), 0, rad(v[1] * k * m)); if (el) addRot(el, rad(-add['elbow' + s] * k), 0, 0);
      for (const g of sets) { if (!g['arm' + s]) continue; const p = g['arm' + s], w = g.w * (busy[s] < 1 ? 0 : 1); arm.quaternion.slerp(_q.setFromEuler(eul.set(rad(-p[0]), rad((p[2] || 0) * m), rad(p[1] * m), 'YXZ')), w); if (el) el.quaternion.slerp(_q.setFromEuler(eul.set(rad(-(g['elbow' + s] ?? 14)), 0, 0)), w); } }
    guard(c, a);
    // chest: breathing you can see
    if (c.chest && L) { const b = breath * 0.011 * L; c.chest.scale.set(c.chest.scale.x * (1 + b * 0.7), c.chest.scale.y * (1 + b * 0.4), c.chest.scale.z * (1 + b * 2.0)); c.head.position.y += b * 0.35; }
    c.torso.position.x += hipX; c.torso.position.y += drop; c.group.position.y += lift * sc;
    // ---- the "take": the head stretches when the eyes go wide
    if (cfg.spring && smoothOn) { let d = 0; const TK = SPRING.arm; const open = s => /^(shock|wide)$/.test(s.f.eyes) ? 1 : 0; for (const k in TK) d += open(a[k]) * (TK[k] - (HANN.arm[k] ?? 0)); const s = clamp(d * 0.75, -0.05, 0.075); c.head.scale.y *= 1 + s; c.head.scale.x *= 1 - s * 0.45; c.head.scale.z *= 1 - s * 0.45; }
    if (sq !== 1) { const s = clamp(sq, 0.86, 1.1); c.group.scale.set(c.group.scale.x * (1 + (1 - s) * 0.5), c.group.scale.y * s, c.group.scale.z * (1 + (1 - s) * 0.5)); }
    // ---- hair follows the head late
    if (c.hair.length && cfg.life && smoothOn) {
      const hq = s => new Q().copy(s.q[0]).multiply(s.q[1]).multiply(s.q[2]), now = hq(a[0]).invert(), v = [0, 0, 0]; let vy = 0;
      for (const k in LAGK) { const l = logQ(now.clone().multiply(hq(a[k]))); for (let i = 0; i < 3; i++) v[i] += l[i] * LAGK[k]; vy += (a[k].pos.y - a[0].pos.y) * LAGK[k]; }
      const m = Math.hypot(...v), g = m > 1e-5 ? softcap(m * 0.75, rad(13)) / m : 0, r = v.map(x => x * g); r[0] += rad(add.head[0]) * 0.35; r[2] += rad(add.head[2]) * 0.35;
      expQ(r, _q); for (const o of c.hair) { _v.copy(o.position).sub(c.hairPivot).applyQuaternion(_q).add(c.hairPivot); o.position.copy(_v); o.position.y += clamp(vy, -0.02, 0.02); o.quaternion.premultiply(_q); }
    }
    c.showFinger('L', wavg(a, s => s.point.L) * (busy.L === 1 ? 1 : 0)); c.showFinger('R', wavg(a, s => s.point.R) * (busy.R === 1 ? 1 : 0));
    if (cfg.feet && c.kneeL) feet(n, c, t, a, free, walk, footR, moving);
    // ---- the face
    face(n, c, t, a, { mine, level, words, brow, blink, faces, idle, sd });
  }

  // a wind-up, an overshoot or a nod must never push a hand into the character's own head: back off toward the plain pose until it is out
  function guard(c, a) {
    if (!a.plain) return; const R = c.headR * 0.95, inHead = s => { const h = c.finger[s] && c.finger[s].parent; if (!h) return false; c.torso.updateWorldMatrix(true, true); h.localToWorld(_v.set(0, -0.215 + (c.bend ? 0.072 : 0), 0)); c.head.worldToLocal(_v); return Math.abs(_v.x) < R && Math.abs(_v.z) < R && _v.y > -0.03 && _v.y < c.headH + 0.02; };
    for (const s of ['L', 'R']) {
      if (!inHead(s)) continue; const J = [c['arm' + s], c['elbow' + s], c.head].filter(Boolean), q = J.map(o => o.quaternion.clone());
      for (let k = 1; k <= 10; k++) { J.forEach((o, i) => o.quaternion.copy(q[i]).slerp(a.plain.get(o), k / 10)); if (!inHead(s)) break; }
    }
  }

  // ---- feet: solve each leg so that its sole stays on its mark (rig units, group space)
  function feet(n, c, t, a, free, walk, footR, moving) {
    const w0 = walk ? Math.max(free, walk.mv) : free; if (w0 < 0.02) return;
    const sc = c.scale, yaw = new THREE.Euler().setFromQuaternion(c.group.quaternion, 'YXZ').y, yq = new Q().setFromEuler(eul.set(0, yaw, 0)), iq = yq.clone().invert();
    const A = c.legA, B = c.legB, side = { L: 1, R: -1 }, hipOf = s => _v.copy(c['leg' + s].position).applyQuaternion(c.torso.quaternion).add(c.torso.position).clone();
    // standing: under the body; turning on the spot: one foot, then the other, each lifted while it swings round
    const stand = {}; {
      const yw = s => { eul.setFromQuaternion(s.q[0], 'YXZ'); return eul.y; }, y0 = yw(a[0]), wr = x => ((x + 5 * PI) % (2 * PI)) - PI, rel = s => wr(yw(s) - y0), base = wr(y0 - yaw);
      const dir = rel(a[PAST]) > 0 ? 'R' : 'L';                              // the foot on the inside of the turn goes first
      for (const s of ['L', 'R']) { const K = s === dir ? bump(1, 7) : bump(6, 14), K2 = s === dir ? bump(2, 8) : bump(7, 15); let y = 0, y2 = 0; for (const k in K) y += rel(a[k]) * K[k]; for (const k in K2) y2 += rel(a[k]) * K2[k];
        const fy = clamp(base + y, -0.7, 0.7), v = Math.abs(y - y2) / dt; _v.set(0.065 * side[s], 0, 0).applyAxisAngle(new V(0, 1, 0), fy);
        stand[s] = { x: _v.x, z: _v.z, y: Math.min(0.045, Math.max(0, v - 0.2) * 0.012), yaw: fy, pitch: 0 }; }
      if (footR) { stand.R.y += footR; stand.R.z += footR * 0.5; }
    }
    let tgt = stand;
    if (walk) {
      tgt = {}; let d = 0; for (const [k, w] of a.use ?? [[0, 1]]) d += walk.dAt(Math.max(S.t0, t - k * dt)) * w;
      let low = 0; const kw = smooth((t - walk.t0) / 0.2) * (1 - smooth((t - walk.t1) / 0.36));       // fades from and to standing, so the feet never jump
      for (const s of ['L', 'R']) {
        const f = footAt(walk, d, side[s]), p = walk.pathAt(f.d), hd = p[2], ox = cos(hd) * 0.058 * sc * side[s], oz = -sin(hd) * 0.058 * sc * side[s], q = stand[s];
        _v.set(p[0] + ox - c.group.position.x, 0, p[1] + oz - c.group.position.z).applyQuaternion(iq).divideScalar(sc);
        const high = walk.run ? 0.1 : walk.gait === 'stomp' ? 0.11 : walk.gait === 'tiptoe' ? 0.075 : 0.06, fy = clamp(((hd - yaw + 5 * PI) % (2 * PI)) - PI, -0.9, 0.9);
        tgt[s] = { x: lerp(q.x, _v.x, kw), z: lerp(q.z, _v.z, kw), y: lerp(q.y, f.lift * high, kw), yaw: lerp(q.yaw, fy, kw), pitch: kw * (f.lift > 0 ? lerp(0.55, -0.35, smooth(f.u)) * Math.min(1, f.lift * 1.6) : walk.gait === 'tiptoe' ? 0.35 : 0) };
        // the hips drop just enough for the standing leg to reach its mark; the need fades in while a foot comes down and out after it leaves, so a long step never yanks the body in one frame
        const need = f.lift ? smooth(Math.abs(f.u - 0.5) * 2) : 1, h = hipOf(s), r = Math.min(0.24, Math.hypot(h.x - tgt[s].x, h.z - tgt[s].z));
        low = Math.max(low, need * (h.y - (f.lift ? 0 : tgt[s].y) - Math.sqrt((A + B) ** 2 - r * r) + 0.002));
      }
      c.torso.position.y -= (softcap(Math.max(0, low), 0.055) + 0.004 * moving) * w0; const st = tgt.L.y > tgt.R.y ? -1 : tgt.R.y > tgt.L.y ? 1 : 0, m = Math.min(1, Math.abs(tgt.L.y - tgt.R.y) / 0.05) * moving; c.torso.position.x += st * 0.012 * m; addRot(c.torso, 0, 0, rad(-2.2) * st * m);
    }
    for (const s of ['L', 'R']) {
      const leg = c['leg' + s], knee = c['knee' + s], shoe = c['shoe' + s], T = tgt[s]; if (!leg || !knee) continue;
      const hip = hipOf(s), d = new V(T.x, T.y, T.z).sub(hip), D = clamp(d.length(), 0.1, (A + B) * 0.9995); d.normalize();
      const ca = clamp((A * A + D * D - B * B) / (2 * A * D), -1, 1), cb = clamp((A * A + B * B - D * D) / (2 * A * B), -1, 1), alpha = Math.acos(ca), beta = PI - Math.acos(cb);
      const up = d.clone().negate(), fwd = new V(sin(T.yaw * 0.7), 0, cos(T.yaw * 0.7)), xa = new V().crossVectors(up, fwd).normalize(), za = new V().crossVectors(xa, up);
      const qg = new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xa, up, za)).multiply(new Q().setFromAxisAngle(new V(1, 0, 0), -alpha)), kq = new Q().setFromAxisAngle(new V(1, 0, 0), beta);
      leg.quaternion.slerp(c.torso.quaternion.clone().invert().multiply(qg), w0); knee.quaternion.slerp(kq, w0);
      if (shoe) shoe.quaternion.slerp(qg.clone().multiply(kq).invert().multiply(new Q().setFromEuler(eul.set(T.pitch, T.yaw, 0, 'YXZ'))), w0);
    }
  }

  function face(n, c, t, a, { mine, level, words, brow, blink, faces, idle, sd }) {
    // expression: blended over the last few frames with a tiny overshoot, so a switch is a move and not a swap
    let P = null; const st0 = c.faceState, mix = [];
    for (const k in FACE_W) { const st = a[k].f, last = mix.at(-1); if (last && last[0] === st) last[1] += FACE_W[k]; else mix.push([st, FACE_W[k]]); }
    P = S.first || !smoothOn ? faceParams(st0) : mixParams(mix.map(([s, w]) => [faceParams(s), w]), faceParams(st0));
    for (const [f, w] of faces) P = lerpParams(P, faceParams({ ...st0, ...f, open: undefined }), w);
    const explicit = st0.eyes && EXPL.test(st0.eyes);
    // ---- gaze
    let gx = 0, gy = 0;
    if (cfg.gaze) {
      const g = tracks?.gaze?.(n, t + 0.09) ?? null; let target = g?.p ? new V(...g.p) : null, k = 1;
      if (g?.name && stage.chars[g.name]?.group.visible) target = stage.chars[g.name].headPos(new V());
      if (st0.look) { gx = st0.look[0]; gy = st0.look[1]; target = null; k = 0.4; }
      else if (!target && !tracks?.has?.(n) && !mine && idle) { const m = names.find(x => x !== n && speech[x]?.some(w => t > w.t0 + 0.15 && t < w.t1 + 0.5) && stage.chars[x].group.visible && stage.chars[x].group.position.distanceTo(c.group.position) < 3); if (m) { target = stage.chars[m].headPos(new V()); k = 0.8; } }
      const D = target ? look(c, target) : null;
      if (D && Math.abs(D[0]) < 2.4) { gx = clamp(D[0] / 0.6, -0.92, 0.92) * k; gy = clamp(-D[1] / 0.5, -0.8, 0.8) * k; }
      else if (!st0.look && smoothOn) { const hq = s => s.q[0].clone().multiply(s.q[1]).multiply(s.q[2]), f = new V(0, 0, 1).applyQuaternion(hq(a[0]).invert().multiply(hq(a[-4]))), y = Math.atan2(f.x, f.z), p = Math.asin(clamp(f.y, -1, 1)); gx = clamp(y / 0.35, -0.8, 0.8); gy = clamp(-p / 0.4, -0.5, 0.5); }   // no target: the eyes go where the head is about to go
      // darts: tiny jumps between two holds; now and then a listener glances away
      const step = 0.62 + 0.5 * hash(sd * 17), u = t / step + sd * 9, i = Math.floor(u), m = smooth((u - i) * step / 0.07), dart = j => { const r = hash(j * 3.1 + sd * 41), away = !mine && !g?.fresh && r > 0.86; return [rnd(j, sd + 2) * (away ? 0.55 : 0.14), rnd(j, sd + 3) * (away ? 0.22 : 0.09)]; }, d0 = dart(i - 1), d1 = dart(i), kd = idle * cfg.gaze * (st0.look ? 0.5 : 1);
      gx += lerp(d0[0], d1[0], m) * kd; gy += lerp(d0[1], d1[1], m) * kd;
      if (g?.since != null && g.since > 0.02 && g.since < 0.25 && g.turn > 22) blink = Math.max(blink, blinkAt(g.since - 0.03));      // big gaze shifts come with a blink
    } else if (st0.look) { gx = st0.look[0]; gy = st0.look[1]; }
    P.lookX = clamp(gx, -1, 1); P.lookY = clamp(gy, -1, 1);
    // ---- blinks: 5 frames, irregular, sometimes double
    if (a[0].blink && (!explicit || !cfg.life)) blink = Math.max(blink, blinks(t, sd));
    if (P.shut < 0.5) P.shut = Math.max(P.shut, blink);
    P.brow = brow; if (cfg.life) P.brow += settle(t, 1.7, sd + 1.3, 0.2) * 4 * idle;
    // ---- mouth: closed <-> open from the voice, shape from the letters
    let o = st0.open;
    if (o == null) {
      if (st0.mouth === 'chew') { const ph = (t * 2.6 + c.seed) % 1; o = 0.5 + 0.5 * sin(ph * 2 * PI); P.vis = Math.floor(t * 2.6) % 2 ? 0.25 : 0.75; }
      else { const e = (lvl(n, t - dt) + 2 * level + lvl(n, t + dt)) / 4; o = e > 0.05 && c.auto.talk ? Math.pow(e, 0.7) : 0; if (o > 0 && cfg.speech) { const v = mouthShape(words, t); const w = words.find(x => t > x.t0 - 0.02 && t < x.t1), big = w && w.stress === 1 ? 1 : 0; P.vh = lerp(1, v[1], big ? 0.45 : 0.8) * (big ? 1.12 : 1); P.vw = lerp(v[0], 1, big ? 0.45 : 0) * (big ? 1.12 : 1); P.round = v[2]; P.word = w?.shout ? 3 : big ? 2 : w ? 1 : 0; if (big) o = Math.pow(o, 0.75); } else { P.vw = 0.72 + 0.5 * (0.5 + 0.32 * sin(t * 5.3 + c.seed * 7)); } P.speaking = !!mine; }
    } else P.speaking = false;
    P.open = o; P.t = t; c.face.setParams(P);
  }
  const EXPL = /^(shock|wide)$/;
  function look(c, p) { c.group.updateWorldMatrix(true, true); const l = c.head.worldToLocal(p.clone()); l.y -= c.headH * 0.55; return [Math.atan2(l.x, l.z), Math.atan2(l.y, Math.hypot(l.x, l.z))]; }

  return { smooth: smoothPose, life, cfg, speech, enabled: episode.acting !== false };
}
