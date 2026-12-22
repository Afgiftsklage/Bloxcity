// TOWN LIFE: natural movement for the v1 rig (straight arms and legs, no knees) and for the town props.
// Everything is a pure function of time, so it works with the frame-by-frame renderer: call it every frame after stage.reset().
//
//   import * as life from '../../web/src/town-life.js';
//   life.walk(s.postie, PATH, life.travel(t, 0, 1.25), t);            // walks PATH at 1.25 m/s, feet planted (no sliding)
//   life.idle(s.mayor, t, { look: [x, y, z] });                        // stands, shifts weight, glances around, keeps looking at a point
//   life.react(s.grandma, t, 12.4, 'gasp');                            // one-shot reaction starting at 12.4 s (settles like a spring)
//   life.crowdReact(s, ids, t, 12.4, 'leanBack', [x, z]);              // a whole crowd, each with its own short delay
//   life.stroll(s.jogger, t, LOOP, { speed: 2.6 });                    // endless loop for background people
//   life.chat(s.mum, s.dad, t);                                        // two people talking with their hands, taking turns
//   life.drive(lib.Car, 'Car', PATH, dist, t);  life.pigeon(lib, t, { peck: true });  life.dog(lib, t, dist);  life.townAmbient(s, lib, t);
//
// Why it looks natural: the step phase comes from the DISTANCE walked, and the hips drop by exactly what the leg angle needs,
// so a foot on the ground stays where it is.  Arms swing against the legs a beat late, the chest twists against the hips,
// the head counter-turns to keep the eyes level, and every character gets its own stride, bounce and timing from its name.
import { clamp, lerp, sat, smooth, easeOut, easeInOut, wobble, hash } from './engine/util.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos, D = 180 / PI;
const wrap = a => ((a + 540) % 360) - 180;
const seedOf = ch => ch.seed ?? 0.5;
const legOf = ch => ch.leg ?? (ch.def?.leg) ?? 0.30 * ch.scale;
// damped spring 0 -> 1 with a little overshoot (for reactions): u = seconds since the start
export const spring = (u, freq = 9, damp = 5) => u <= 0 ? 0 : 1 - Math.exp(-damp * u) * cos(freq * u);
// pulse 0 -> 1 -> 0 (ease in, hold, ease out)
export const pulse = (u, rise = 0.25, hold = 0.6, fall = 0.4) => u <= 0 ? 0 : u < rise ? easeOut(u / rise) : u < rise + hold ? 1 : 1 - smooth((u - rise - hold) / fall);

// ---------------------------------------------------------------- paths
// path = [[x, z], ...].  Returns position, heading (degrees, 0 = +z, 90 = +x) with corners rounded over `round` metres.
export function along(path, dist, round = 0.6) {
  const L = [], n = path.length - 1; let tot = 0;
  for (let i = 0; i < n; i++) { const l = Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]); L.push(l); tot += l; }
  let d = clamp(dist, 0, tot), i = 0; while (i < n - 1 && d > L[i]) d -= L[i++];
  const u = L[i] ? d / L[i] : 0, hd = j => Math.atan2(path[j + 1][0] - path[j][0], path[j + 1][1] - path[j][1]) * D;
  let h = hd(i);
  if (i < n - 1 && L[i] - d < round) h += wrap(hd(i + 1) - h) * 0.5 * smooth(1 - (L[i] - d) / round);          // lean into the next leg
  else if (i > 0 && d < round) h = hd(i) - wrap(hd(i) - hd(i - 1)) * 0.5 * smooth(1 - d / round);
  return { x: lerp(path[i][0], path[i + 1][0], u), z: lerp(path[i][1], path[i + 1][1], u), heading: h, total: tot, done: dist >= tot };
}
export const pathLength = path => path.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - path[i][0], p[1] - path[i][1]), 0);
// distance walked at time t when starting at t0 with `speed` (m/s): eases in over `accel` seconds.  Add stopAt to brake into a distance.
export function travel(t, t0, speed, { accel = 0.5, stopAt = null } = {}) {
  const u = t - t0; if (u <= 0) return 0;
  let d = u < accel ? speed * u * u / (2 * accel) : speed * (u - accel / 2);
  if (stopAt != null) { const brake = speed * accel / 2; d = d < stopAt - brake ? d : stopAt - brake * Math.pow(Math.max(0, 1 - (d - (stopAt - brake)) / (2 * brake)), 2); d = Math.min(d, stopAt); }
  return d;
}

// ---------------------------------------------------------------- walking
const GAITS = {   // leg swing (deg), arm swing factor, forward lean (deg), extra bounce
  shuffle: { amp: 15, arm: 0.5, lean: 5, bounce: 0.0 },      // grandma, careful steps
  walk:    { amp: 24, arm: 0.75, lean: 3, bounce: 0.0 },
  brisk:   { amp: 30, arm: 0.95, lean: 6, bounce: 0.005 },
  skip:    { amp: 28, arm: 1.1, lean: 2, bounce: 0.03 },     // happy kid
  run:     { amp: 44, arm: 1.5, lean: 14, bounce: 0.02 },
  sneak:   { amp: 20, arm: 0.2, lean: 12, bounce: 0.0 },
};
// Place and pose a character `dist` metres along a path.  opts: gait, y (ground height), carry ('L' | 'R' | 'both': that arm stays still), look ([x,y,z])
export function walk(ch, path, dist, t, opts = {}) {
  const g = { ...GAITS[opts.gait ?? 'walk'], ...opts }, sd = seedOf(ch), L = legOf(ch);
  const amp = g.amp * (0.92 + sd * 0.16), stride = 2 * L * sin(amp / D);                      // metres per step
  const p = along(path, dist, opts.round ?? 0.6), d = clamp(dist, 0, p.total);
  const blend = Math.min(smooth(d / 0.35), smooth((p.total - d) / 0.35), 1) * (opts.moving ?? 1);        // ease the gait in and out at the ends
  const ph = d / stride * PI + sd * 6, a = amp * sin(ph) * blend;                              // leg angle right now
  const drop = L * (1 - cos(a / D));                                                           // hips drop so the planted foot stays on the ground
  const hop = g.bounce * Math.abs(sin(ph)) * blend;
  ch.at(p.x, p.z, p.heading + (opts.turn ?? 0), (opts.y ?? 0) - drop + hop);
  const armPh = ph - 0.35, sw = amp * g.arm * blend, tw = 5 * sin(ph) * blend;
  const pose = { legL: a, legR: -a, torso: [g.lean * blend + 1.2 * cos(2 * ph) * blend, -tw, 1.8 * sin(ph) * blend], head: [-(g.lean * blend) * 0.7 - 1.5 * cos(2 * ph + 0.6) * blend, tw * 0.8, 0] };
  pose.armL = [-sw * sin(armPh) , 5 + sd * 4, 0]; pose.armR = [sw * sin(armPh), 5 + sd * 4, 0];
  if (opts.carry === 'L' || opts.carry === 'both') pose.armL = [18, 6, 0];
  if (opts.carry === 'R' || opts.carry === 'both') pose.armR = [18, 6, 0];
  ch.pose(pose);
  if (opts.look) lookAt(ch, opts.look, 0.8);
  return p;
}
// endless back-and-forth or loop walk for background people.  path closed if first point == last point; otherwise they turn round at the ends.
export function stroll(ch, t, path, { speed = 1.2, offset = 0, gait, pause = 1.5, y = 0 } = {}) {
  const sd = seedOf(ch), tot = pathLength(path), v = speed * (0.9 + sd * 0.2), closed = Math.hypot(path[0][0] - path.at(-1)[0], path[0][1] - path.at(-1)[1]) < 0.01;
  const g = gait ?? (speed > 2.2 ? 'run' : speed > 1.5 ? 'brisk' : speed < 0.8 ? 'shuffle' : 'walk');
  if (closed) { const d = ((t * v + offset * tot) % tot + tot) % tot; return walk(ch, path, d, t, { gait: g, y, moving: 1, round: 0.8 }); }
  const leg = tot / v + pause, k = Math.floor((t + offset * 2 * leg) / leg), u = (t + offset * 2 * leg) - k * leg, rev = [...path].reverse();
  const d = travel(u, 0, v, { stopAt: tot });
  const p = walk(ch, k % 2 ? rev : path, d, t, { gait: g, y });
  if (d >= tot) { const w = (u - tot / v) / pause; idle(ch, t, {}); ch.group.rotation.y += PI * easeInOut(sat((w - 0.35) / 0.5)); }      // stand a moment, then turn round
  return p;
}

// ---------------------------------------------------------------- standing
// Turn head (and a little chest) toward a world point.  amount 0..1.  Clamped so nobody twists their neck off.
export function lookAt(ch, target, amount = 1) {
  const g = ch.group.position, dx = target[0] - g.x, dz = target[2] - g.z, yaw = wrap(Math.atan2(dx, dz) * D - ch.group.rotation.y * D);
  const hy = (ch.headH ?? 0.25) * ch.scale, eye = g.y + (ch.height ?? 1.1) - hy * 0.5, pitch = Math.atan2((target[1] ?? eye) - eye, Math.hypot(dx, dz)) * D;
  const y = clamp(yaw, -95, 95) * amount;
  ch.pose({ head: [clamp(pitch, -30, 40) * amount, y * 0.72, 0], torso: [0, y * 0.28, 0] });
  return yaw;
}
// eyes follow too (pupils), for close-ups
export const glance = (ch, yawDeg, pitchDeg = 0) => ch.expr({ look: [clamp(yawDeg / 40, -1, 1), clamp(pitchDeg / 30, -1, 1)] });
// Standing still, alive: weight shifts from foot to foot, arms hang unevenly, the head makes small eased glances (not a sine wave).
// opts: look ([x,y,z] point of interest), attention 0..1 (how often they look at it), mood: 'calm' | 'bored' | 'nervous' | 'happy'
export function idle(ch, t, opts = {}) {
  const sd = seedOf(ch), s1 = sd * 17.3, mood = opts.mood ?? 'calm', k = mood === 'nervous' ? 1.9 : mood === 'bored' ? 0.7 : 1;
  const shift = sin(t * 0.33 * k + s1) * 2.2 + wobble(t * 0.21 * k, s1) * 1.4;                       // slow weight shift, side to side
  const pose = { torso: [1.5 + wobble(t * 0.3, s1 + 2) * 1.2, wobble(t * 0.17 * k, s1 + 5) * 4, shift],
    armL: [wobble(t * 0.4 * k, s1 + 7) * 5 + 2, 5 + sd * 5 - shift * 0.6, 0], armR: [wobble(t * 0.37 * k, s1 + 9) * 5 - 1, 5 + (1 - sd) * 5 + shift * 0.6, 0],
    legL: shift * 0.35, legR: -shift * 0.35 };
  // glances: hold a direction for 1.5-4 s, then move quickly to the next one
  const span = (2.2 + sd * 1.6) / k, n = Math.floor(t / span + sd), u = (t / span + sd) - n, g = j => (hash(j * 3.7 + s1) - 0.5) * (mood === 'bored' ? 70 : 44), gp = j => (hash(j * 5.1 + s1 + 1) - 0.5) * 12;
  const e = easeInOut(sat(u / 0.22)); let yaw = lerp(g(n - 1), g(n), e), pitch = lerp(gp(n - 1), gp(n), e);
  if (mood === 'happy') pose.torso[0] -= 2; if (mood === 'bored') { pose.torso[0] += 5; pitch -= 6; }
  ch.pose(pose);
  if (opts.look) { const att = opts.attention ?? 0.75, on = hash(n * 1.9 + s1 + 4) < att ? 1 : 0, onPrev = hash((n - 1) * 1.9 + s1 + 4) < att ? 1 : 0, w = lerp(onPrev, on, e);
    const base = lookAt(ch, opts.look, w); ch.pose({ head: [pitch * (1 - w) + (w ? 0 : 0), clamp(base, -95, 95) * 0.72 * w + yaw * (1 - w), wobble(t * 0.5, s1) * 2] }); }
  else ch.pose({ head: [pitch, yaw, wobble(t * 0.5, s1) * 2.5] });
  if (mood === 'nervous') ch.pose({ armL: [20 + wobble(t * 3, s1) * 6, 22, 0], armR: [20 + wobble(t * 3.3, s1 + 1) * 6, 22, 0] });
  return ch;
}
// hands move with the words: call while a character speaks (level = voice envelope 0..1, or leave it out for a steady talker)
export function talkGesture(ch, t, level = 0.6, hand = 'R') {
  const sd = seedOf(ch) * 9, beat = 0.5 + 0.5 * sin(t * 5.2 + sd), lift = 28 + 26 * level * beat + wobble(t * 1.3, sd) * 10, out = 14 + wobble(t * 0.9, sd + 2) * 8;
  ch.pose(hand === 'L' ? { armL: [lift, out, 0] } : hand === 'both' ? { armL: [lift * 0.8, out, 0], armR: [lift, out, 0] } : { armR: [lift, out, 0] });
  ch.pose({ torso: [2 + level * 3, wobble(t * 0.8, sd) * 5, 0] });
  return ch;
}
// two people in conversation: they face each other, take turns (about 2.5 s each), the listener nods now and then
export function chat(a, b, t, { turn = 2.6 } = {}) {
  const pa = a.group.position, pb = b.group.position, fa = Math.atan2(pb.x - pa.x, pb.z - pa.z) * D;
  a.group.rotation.y = fa / D; b.group.rotation.y = (fa + 180) / D;
  const k = Math.floor(t / turn), u = t / turn - k, who = hash(k * 2.3 + seedOf(a) * 7) < 0.5 ? 0 : 1, lvl = 0.5 + 0.5 * sin(u * PI);
  for (const [ch, other, speaking] of [[a, b, who === 0], [b, a, who === 1]]) {
    idle(ch, t, {}); lookAt(ch, [other.group.position.x, other.group.position.y + (other.height ?? 1.1) * 0.9, other.group.position.z], 1);
    if (speaking) { talkGesture(ch, t, lvl, seedOf(ch) < 0.5 ? 'R' : 'both'); ch.expr({ open: 0.25 + 0.35 * Math.abs(sin(t * 9 + seedOf(ch) * 5)) * lvl }); }
    else ch.pose({ head: [6 * pulse((u - 0.3 - seedOf(ch) * 0.3) * turn, 0.12, 0.05, 0.2) * (hash(k + seedOf(ch) * 3) < 0.6 ? 1 : 0), 0, 0] });
  }
}

// ---------------------------------------------------------------- reactions (one-shots that start at t0)
// kinds: gasp, leanBack, nod, shake, wave, cheer, shrug, point, laugh, facepalm, jump, turn (toward opts.to [x,z]), hideFace, sunglasses
export function react(ch, t, t0, kind, opts = {}) {
  const u = t - t0; if (u < 0) return ch; const sd = seedOf(ch), s = spring(u, 9 + sd * 3, 5), hold = opts.hold ?? 1.2, out = 1 - smooth((u - hold) / 0.5), k = s * (opts.stay ? 1 : out) * (opts.amount ?? 1);
  const P = o => ch.pose(o);
  switch (kind) {
    case 'gasp':     P({ torso: [-9 * k, 0, 0], head: [8 * k, 0, 0], armL: [22 * k, 26 * k, 0], armR: [22 * k, 26 * k, 0], lift: 0.02 * pulse(u, 0.08, 0.02, 0.15) }); if (k > 0.3) ch.expr({ eyes: 'shock', brows: 'raised', mouth: 'o' }); break;
    case 'leanBack': P({ torso: [-15 * k, 0, 0], head: [-6 * k, 0, 0], armL: [-14 * k, 16 * k, 0], armR: [-14 * k, 16 * k, 0], legL: 9 * k, legR: 9 * k }); if (k > 0.3) ch.expr({ eyes: 'wide', brows: 'raised' }); break;
    case 'nod':      P({ head: [-14 * sin(u * 9) * Math.exp(-u * 1.6) * (u < 1.6 ? 1 : 0), 0, 0] }); break;
    case 'shake':    P({ head: [0, 24 * sin(u * 10) * Math.exp(-u * 1.4), 0] }); break;
    case 'wave':     P({ armR: [0, 150 * k + 16 * sin(u * 11) * k, 0], head: [4 * k, 0, 6 * k] }); if (k > 0.3) ch.expr({ eyes: 'happy', mouth: 'smile' }); break;
    case 'cheer':    P({ armL: [0, 160 * k, 0], armR: [0, 160 * k, 0], torso: [-6 * k, 0, 0], lift: 0.09 * Math.abs(sin(u * 6.5)) * k }); if (k > 0.3) ch.expr({ eyes: 'happy', mouth: 'open' }); break;
    case 'shrug':    P({ armL: [10 * k, 42 * k, 40 * k], armR: [10 * k, 42 * k, 40 * k], head: [0, 0, 9 * k], torso: [-3 * k, 0, 0] }); break;
    case 'point':    P({ armR: [86 * k, 6, 0], torso: [5 * k, -8 * k, 0] }); break;
    case 'laugh':    P({ torso: [-8 * k + 3 * sin(u * 14) * k, 0, 0], head: [10 * k, 0, 0], armL: [30 * k, 20 * k, 0], armR: [30 * k, 20 * k, 0], lift: 0.012 * Math.abs(sin(u * 14)) * k }); if (k > 0.3) ch.expr({ eyes: 'happy', mouth: 'open' }); break;
    case 'facepalm': P({ armR: [132 * k, -8 * k, 30 * k], head: [-16 * k, 0, 0], torso: [6 * k, 0, 0] }); if (k > 0.5) ch.expr({ eyes: 'closed' }); break;
    case 'hideFace': P({ armL: [128 * k, -14 * k, -34 * k], armR: [128 * k, -14 * k, 34 * k], head: [-10 * k, 0, 0], torso: [8 * k, 0, 0] }); break;
    case 'jump':     { const j = pulse(u, 0.14, 0.0, 0.2), air = Math.max(0, sin(sat((u - 0.12) / 0.42) * PI)); P({ squash: 1 - 0.14 * pulse(u, 0.1, 0, 0.08) + 0.06 * air, lift: 0.22 * air * (opts.amount ?? 1), armL: [0, 60 * air, 0], armR: [0, 60 * air, 0], legL: -12 * air, legR: 14 * air }); break; }
    case 'turn':     { const to = opts.to ?? [0, 0], g = ch.group.position, yaw = wrap(Math.atan2(to[0] - g.x, to[1] - g.z) * D - ch.group.rotation.y * D), e = easeInOut(sat(u / (0.45 + sd * 0.25)));
                       const head = easeOut(sat(u / 0.2));      // the head leads, the body follows
                       ch.group.rotation.y += yaw / D * e; P({ head: [0, clamp(yaw, -80, 80) * (head - e) * 0.8, 0], legL: 10 * sin(e * PI), legR: -10 * sin(e * PI) }); break; }
    case 'sunglasses': P({ armR: [118 * pulse(u, 0.22, 0.12, 0.3), -6, 22 * pulse(u, 0.22, 0.12, 0.3)] }); if (opts.glasses) opts.glasses.visible = u > 0.3; break;
  }
  return ch;
}
// the same reaction rippling through a crowd: each person starts a little later (nearest to `from` first) and reacts a bit differently
export function crowdReact(stage, ids, t, t0, kind, from = null, opts = {}) {
  for (const id of ids) { const ch = stage.chars[id]; if (!ch) continue; const g = ch.group.position, dist = from ? Math.hypot(g.x - from[0], g.z - from[1]) : 0;
    react(ch, t, t0 + dist * (opts.wave ?? 0.06) + seedOf(ch) * (opts.jitter ?? 0.22), kind, { ...opts, amount: (opts.amount ?? 1) * (0.75 + seedOf(ch) * 0.5) }); }
}
// everybody turns to look at something, heads first, with human delays
export function crowdLook(stage, ids, t, t0, point, opts = {}) {
  for (const id of ids) { const ch = stage.chars[id]; if (!ch) continue; const sd = seedOf(ch), u = t - t0 - sd * (opts.jitter ?? 0.5); if (u < 0) continue; lookAt(ch, point, easeInOut(sat(u / (0.3 + sd * 0.2)))); }
}

// ---------------------------------------------------------------- vehicles, animals, town ambience
// lib = stage.lib (objects by name).  name = 'Car' | 'Van' | 'Bus'.  dist along path; wheels roll by the distance, the body rocks on bumps and pitches when braking.
export function drive(lib, name, path, dist, t, { wheelR = name === 'Bus' ? 0.36 : 0.28, y = 0, accel = 0 } = {}) {
  const root = lib[name], p = along(path, dist, 3.0); root.position.set(p.x, y + 0.012 * Math.abs(sin(dist * 1.7)), p.z); root.rotation.set(-accel * 0.02 + wobble(dist * 0.9, 3) * 0.006, p.heading / D, wobble(dist * 0.7, 5) * 0.008, 'YXZ');
  for (const w of ['FL', 'FR', 'BL', 'BR']) if (lib[name + 'Wheel' + w]) lib[name + 'Wheel' + w].rotation.x = dist / wheelR;
  return p;
}
export function bicycle(lib, path, dist, t) { const p = along(path, dist, 1.5), r = lib.Bicycle; r.position.set(p.x, 0, p.z); r.rotation.set(0, p.heading / D, sin(dist * 1.3) * 0.03, 'YXZ'); lib.BikeWheelF.rotation.x = lib.BikeWheelB.rotation.x = dist / 0.33; return p; }
// pigeon: head-bob walk (the head stays put, then snaps forward), pecking, or flying off.  opts: at [x,y,z], heading, walkDist, peck (bool), fly (0..1 take-off progress)
export function pigeon(lib, t, { at = null, heading = 0, walkDist = null, peck = false, fly = 0, look = 0 } = {}) {
  const r = lib.PigeonRoot, h = lib.PigeonHead, b = lib.PigeonBody; if (at) r.position.set(...at); r.rotation.y = heading / D;
  let hx = 0, hz = 0;
  if (walkDist != null) { const step = 0.045, ph = (walkDist / step) % 1; hz = (ph < 0.7 ? -ph / 0.7 : -(1 - ph) / 0.3) * 0.02 + 0.01; b.position.y = 0.1 + 0.004 * Math.abs(sin(walkDist / step * PI)); }
  if (peck) { const c = (t * 0.9) % 1, d = c < 0.18 ? sin(c / 0.18 * PI) : c > 0.3 && c < 0.48 ? sin((c - 0.3) / 0.18 * PI) : 0; hx = d * 1.1; b.rotation.x = d * 0.35; } else b.rotation.x = 0;
  const twitch = Math.floor(t * 1.7), tu = easeOut(sat((t * 1.7 - twitch) / 0.15)); h.rotation.set(hx, look / D + lerp((hash(twitch - 1) - 0.5) * 1.2, (hash(twitch) - 0.5) * 1.2, tu), lerp((hash(twitch + 6) - 0.5) * 0.5, (hash(twitch + 7) - 0.5) * 0.5, tu)); h.position.z = 0.07 + hz;
  const f = sat(fly), flap = f > 0 ? sin(t * 38) * 1.1 * Math.min(1, f * 6) : 0; lib.PigeonWingL.rotation.z = flap + f * 0.4; lib.PigeonWingR.rotation.z = -flap - f * 0.4;
  if (f > 0) { r.position.y += easeInOut(f) * 6; r.position.x += sin(heading / D) * f * f * 9; r.position.z += cos(heading / D) * f * f * 9; b.rotation.x = -0.5 * sin(f * PI); }
  return r;
}
// dog: trot (diagonal legs together), tail wag (faster when excited 0..1), sit (0..1), sniff
export function dog(lib, t, { at = null, heading = null, dist = null, excited = 0.4, sit = 0, sniff = 0, look = 0 } = {}) {
  const r = lib.DogRoot, b = lib.DogBody; if (at) r.position.set(at[0], at[1] ?? 0, at[2]); if (heading != null) r.rotation.y = heading / D;
  const ph = dist != null ? dist / 0.16 * PI : 0, a = dist != null ? 0.55 : 0;
  lib.DogLegFL.rotation.x = lib.DogLegBR.rotation.x = sin(ph) * a; lib.DogLegFR.rotation.x = lib.DogLegBL.rotation.x = -sin(ph) * a;
  b.position.y = 0.3 + (dist != null ? 0.012 * Math.abs(sin(ph)) : 0.004 * sin(t * 2.4)) - 0.07 * sit; b.rotation.x = -0.45 * sit + 0.25 * sniff;
  if (sit) { lib.DogLegBL.rotation.x = lib.DogLegBR.rotation.x = 1.25 * sit; lib.DogLegFL.rotation.x = lib.DogLegFR.rotation.x = 0.45 * sit; }
  lib.DogTail.rotation.set(0, sin(t * (6 + excited * 14)) * (0.3 + excited * 0.5), 0); lib.DogHead.rotation.set(0.5 * sniff + wobble(t * 0.8, 2) * 0.08 - 0.3 * sit, look / D + wobble(t * 0.5, 4) * 0.25, sin(t * 0.7) * 0.12 * excited);
  return r;
}
export function balloons(lib, t, wind = 0.5) { for (let i = 0; i < 3; i++) { const g = lib['Balloon' + i]; if (!g) continue; g.rotation.z = wobble(t * 0.7, i) * 0.12 * wind; g.position.y += 0; } if (lib.BalloonsRoot) lib.BalloonsRoot.rotation.z = wobble(t * 0.5, 9) * 0.18 * wind + 0.1 * wind; }
// set-level life: flag, fountain, clock, shop light flicker.  hour = clock time (e.g. 17.5 = half past five).  wind 0 = dead still flag.
export const ambientClock = { t: null };       // the town's own time: town-dress.js moves the background people, birds and cars by it, so a town frozen by the episode is frozen everywhere
export function townAmbient(stage, t, { wind = 0.6, hour = 10.17, fountain = 1 } = {}) {
  ambientClock.t = t;
  const o = n => stage.obj(n), f = o('TownFlagPivot');
  if (f) { f.rotation.y = wind ? sin(t * 2.6) * 0.22 * wind + wobble(t * 1.1, 1) * 0.2 * wind : 0; f.scale.x = wind ? 0.86 + 0.14 * sin(t * 5.1) * wind : 0.3; f.rotation.z = wind ? -0.05 * sin(t * 3.3) : -1.2; }
  const w = o('FountainWater'); if (w) { w.scale.y = fountain * (1 + 0.12 * sin(t * 7) + 0.06 * sin(t * 17.3)); w.scale.x = w.scale.z = fountain ? 1 + 0.08 * sin(t * 11) : 0.001; }
  const h = o('ClockTowerHourPivot'), m = o('ClockTowerMinutePivot'), now = hour + t / 3600;
  if (h) h.rotation.z = -(now % 12) / 12 * 2 * PI; if (m) m.rotation.z = -(now % 1) * 2 * PI;
  const b = o('TownBunting'); if (b) { b.rotation.x = wobble(t * 0.9, 7) * 0.006 * wind; b.position.y = wobble(t * 1.3, 8) * 0.02 * wind; }
}
