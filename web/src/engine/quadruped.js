// Livelier puppy animation (Secret Puppy Ep 2, Mads 2026-12-11: "also animate the dog plz, it was a bit stiff in the first one").
// Drives the library puppy (char_puppy.glb: PuppyRoot > PuppyBody > head / jaw / ears / 4 hip-pivot legs / 6-segment tail).
// Pure maths on the node objects (no three.js import), so it runs the same in the renderer and in tests.
//
//   animPup(P, T, o)       P = nodes from setupSeries (s.pup / s.pupH), T = video time (s), o = state (all optional, all blendable numbers):
//     at [x,y,z]  f facing (deg)  k scale
//     mv 0..1 (moving: from tracks.state().walking)  dist metres walked (drives the gait phase, so feet never slide)  run 0..1 (bound/gallop instead of trot)
//     sit 0..1   lie 0..1   bow 0..1 (play bow: chest down, bum up, tail going)   sniff 0..1 (nose to the floor, quick sniffs)
//     shake 0..1 (wet-dog shake)   tug 0..1 (head yanks side to side: chewing / tugging a shoe)   hop metres (jump height)   beg 0..1 (stands on hind legs)
//     yaw / pitch / tilt (deg, head)   head [pitch, yaw] (from a track's `look`)   wag 0..2   bark 0..1   tongue 0..1 (pant)   ears 0..1 (perked)
//     carry 0..1 (jaw half open around something)   excite 0..1 (faster wag, bouncy idle)   shiver 0..1
// What makes it alive (vs Ep 1, where only the tail wagged and the legs swung in place):
//   - diagonal trot (FL+BR / FR+BL) locked to distance, legs lift on the swing, body bobs twice per stride, rolls and pitches with it
//   - the head counter-bobs and lags a turn, ears flop with a delay after every bob, the tail rises and whips (each segment lags the one before)
//   - idle: breathing, weight shifts, little head looks and ear twitches, so he is never frozen
import { lerp, settle, blinks, smooth } from './util.js';

const R = Math.PI / 180, sin = Math.sin, cos = Math.cos, abs = Math.abs;
const sat = x => Math.min(1, Math.max(0, x));
// smooth pseudo-noise (sum of sines) for idle looks
const wob = (t, s) => sin(t * 1.13 + s) * 0.6 + sin(t * 2.37 + s * 1.7) * 0.3 + sin(t * 0.61 + s * 2.3) * 0.5;

export function animPup(P, T, o = {}) {
  const { at = [0, 0, 0], f = 0, k = 0.75, mv = 0, dist = 0, run = 0, sit = 0, lie = 0, bow = 0, sniff = 0, shake = 0, tug = 0, hop = 0, beg = 0,
    yaw = 0, pitch = 0, tilt = 0, wag = 1, bark = 0, tongue = 0, ears = 0, carry = 0, excite = 0, shiver = 0, seed = 0 } = o;
  const lookP = o.head ? o.head[0] : 0, lookY = o.head ? o.head[1] : 0;
  // tail segment rest positions (captured once)
  if (!P._tail) { P._tail = P.tail.children.filter(c => c.isMesh).map(c => ({ c, p: c.position.clone() })); }
  P.root.visible = true; P.root.position.set(at[0], at[1] + hop, at[2]); P.root.rotation.set(0, f * R, 0); P.root.scale.setScalar(k);

  // ---- gait phase (one stride = 2π) from the distance walked: stride ~0.16 m at scale 1 (trot), 0.26 m (run)
  const stride = lerp(0.16, 0.26, run) * k / 0.75, ph = dist / stride * 2 * Math.PI;
  const m = sat(mv), still = 1 - m;
  const trot = m * (1 - run), gal = m * run;

  // ---- body
  const rest = sat(Math.max(lie, sit)), br0 = sin(T * lerp(5.5 + 3 * excite, 2.8 + 6 * excite, lie)), br = br0 * 0.004 * still;       // breathing (slower and deeper lying down)
  const sway = (wob(T * 0.8, seed) * 0.003 + settle(T, 2.4, seed + 0.3, 0.3) * 0.008) * still;                           // weight shift
  const bobT = abs(sin(ph)) * 0.014 * trot, bobG = (0.5 + 0.5 * sin(ph)) * 0.03 * gal;
  const idleBounce = excite * still * abs(sin(T * 7.5)) * 0.012;
  const sitDrop = 0.07 * sit, lieDrop = 0.1 * lie, bowDrop = 0.035 * bow, begUp = 0.06 * beg;
  const shk = sin(T * 30) * shake, shk2 = sin(T * 30 - 0.9) * shake;
  const tugA = sin(T * 9.5) * tug, tugB = sin(T * 9.5 - 0.7) * tug;
  P.body.position.set(sway + (shiver ? sin(T * 55) * 0.004 * shiver : 0) + shk * 0.01, 0.17 - sitDrop - lieDrop - bowDrop + begUp + br + bobT + bobG + idleBounce, -0.02 * tug);
  const bodyPitch = -0.45 * sit + 0.38 * bow - 0.9 * beg - 0.12 * tug + sin(ph * 2) * 0.035 * trot + sin(ph) * 0.16 * gal;
  P.body.rotation.set(bodyPitch, tugB * 0.12, sin(ph) * 0.05 * trot + shk * 0.32 + sway * 2);
  P.body.scale.set(1 + br0 * 0.022 * still, 1 + br * 2 + br0 * 0.02 * still * lie, 1 + sin(ph + 1.2) * 0.07 * gal);           // stretch / gather while galloping

  // ---- head: counter-bob, lag, looks, sniffs, tug
  // small quick re-aims with rests between them (a dog looks, holds, looks again); the eyes get there first, the ears a beat late
  const calm = still * (1 - sniff) * (1 - tug), aimY = t => settle(t, 1.5, seed + 0.4, 0.17) * 13 + wob(t * 0.55, seed + 4) * 3, aimP = t => settle(t, 1.9, seed + 0.9, 0.2) * 5 + wob(t * 0.47, seed + 9) * 1.5;
  const idleYaw = aimY(T) * calm, idlePitch = aimP(T) * calm, idleTilt = settle(T, 3.1, seed + 0.6, 0.14) * 8 * calm * (0.4 + 0.6 * sat(1 - Math.abs(tilt) / 15));
  const lagY = (aimY(T - 0.07) - aimY(T + 0.03)) * calm, lagP = (aimP(T - 0.07) - aimP(T + 0.03)) * calm;
  const sniffBob = sniff * (sin(T * 16) * 4 + 30);                           // nose down + quick sniffs
  const hx = -(pitch + lookP) * R + 0.45 * sit - 0.38 * bow + 0.72 * beg + sniffBob * R + idlePitch * R      // + = nose down
    - sin(ph * 2 - 0.6) * 0.06 * trot - sin(ph - 0.5) * 0.12 * gal + 0.12 * tug;                                  // counter-bob against the body
  P.head.rotation.set(hx, (yaw + lookY + idleYaw) * R + tugA * 0.55 - shk2 * 0.15, (tilt + 2 * sin(T * 1.7 + seed) + idleTilt) * R - shk2 * 0.45);

  // ---- mouth
  const pant = tongue > 0 ? 0.12 + 0.08 * sin(T * 14) : 0;
  P.jaw.rotation.set(Math.max(0.55 * bark, 0.32 * carry, pant * tongue, tug * (0.25 + 0.1 * sin(T * 19))), 0, 0);
  P.tongue.scale.setScalar(tongue > 0.05 && carry < 0.5 ? 1 : 0.001); P.tongue.rotation.set(tongue > 0 ? -0.25 + 0.25 * sin(T * 14) * tongue : 0, 0, 0);

  // ---- ears: floppy, delayed after every bob and turn; perk up with `ears`; whip during a shake
  const flop = sin(ph * 2 - 1.4) * 0.35 * trot + sin(ph - 1.2) * 0.55 * gal + sin(T * 9) * 0.05 * still + bark * 0.35 + shk2 * 0.9 + tugB * 0.35 + lagP * 0.03, swing = lagY * 0.035;
  const twitchL = Math.max(0, sin(T * 0.9 + seed * 3) - 0.96) * 6, twitchR = Math.max(0, sin(T * 1.1 + seed * 5 + 2) - 0.96) * 6;
  P.earL.rotation.set(-0.15 * flop, 0, 0.25 * ears + flop + 0.4 * twitchL + 0.35 * bow + swing);
  P.earR.rotation.set(-0.15 * flop, 0, -(0.25 * ears + flop + 0.4 * twitchR + 0.35 * bow) + swing);

  // ---- eyes: blink, and small darts ahead of the head (the shine moves with them)
  const blink = 1 - 0.9 * blinks(T, seed * 0.37 + 0.13, 3.1), dart = (aimY(T + 0.13) - aimY(T)) * 0.03 * calm + settle(T, 0.9, seed + 0.7, 0.08) * 0.13; for (const e of P.eyes) { e.scale.set(1, blink, 1); e.rotation.set(0, dart, 0); }

  // ---- tail: rises with excitement / movement, whips (each segment lags the last)
  const wsp = 13 + 9 * excite + 6 * bow, slow = still * sat(1 - wag * 3), wa = wag * (0.55 + 0.25 * excite + 0.3 * bow);
  P.tail.rotation.set(-0.35 - 0.45 * sat(m + excite + bow) + 0.5 * sit + 0.2 * lie, sin(T * wsp) * 0.55 * wa + shk * 0.4 + settle(T, 1.7, seed + 0.8, 0.35) * 0.4 * slow, 0);
  P._tail.forEach(({ c, p }, i) => { const u = i / (P._tail.length - 1); c.position.set(p.x + sin(T * wsp - u * 2.2) * 0.022 * u * wa, p.y + abs(sin(T * wsp * 0.5)) * 0.004 * u * wa, p.z); });

  // ---- legs: trot (diagonal pairs), gallop (front pair / back pair), sit, lie, bow, beg; feet lift on the swing
  const A = 0.55, lift = (x) => Math.max(0, cos(x));                         // swing phase lifts the paw
  const tFL = sin(ph) * A, tBR = sin(ph) * A, tFR = -sin(ph) * A, tBL = -sin(ph) * A;
  const gF = sin(ph) * 0.8, gB = sin(ph + 2.0) * 0.85;
  const leg = (L, swing, gallop, sitA, lieA, bowA, begA, braceA, liftAmt) => {
    L.rotation.set(swing * trot + gallop * gal + sitA * sit + lieA * lie + bowA * bow + begA * beg + braceA * tug + shk * 0.08, 0, 0);
    L.position.y = L.userData.y0 ?? (L.userData.y0 = L.position.y); L.position.y += liftAmt * 0.012 * trot;
  };
  leg(P.legs.FL, tFL, gF, 0.45, -1.35, -1.05, -1.3, -0.25, lift(ph));
  leg(P.legs.FR, tFR, gF * 0.9, 0.45, -1.35, -1.05, -1.1, -0.25, lift(ph + Math.PI));
  leg(P.legs.BL, tBL, gB * 0.9, 1.25, 1.35, -0.3, 0.9, 0.35, lift(ph + Math.PI));
  leg(P.legs.BR, tBR, gB, 1.25, 1.35, -0.3, 0.9, 0.35, lift(ph));
}

// Duchess (library cat: CatBody > CatHead / 4 legs / tail): a walk cycle + idle, so she can stroll in dragging a shoe.
export function animCat(N, cat, T, { at = [0, 0, 0], f = 0, k = 1, mv = 0, dist = 0, look = 0, pitch = -6, glare = false, tail = 1, drag = 0, sit = 0 } = {}) {
  cat.visible = true; cat.position.set(at[0], at[1], at[2]); cat.rotation.set(0, f * R, 0); cat.scale.setScalar(k);
  const ph = dist / (0.2 * k) * 2 * Math.PI, m = sat(mv);
  N.body.position.set(0, 0.2 + sin(T * 3.0) * 0.004 * (1 - m) + abs(sin(ph)) * 0.008 * m - 0.05 * sit, 0);
  N.body.rotation.set(-0.35 * sit + 0.06 * drag, sin(ph) * 0.06 * m, sin(ph) * 0.04 * m);
  N.head.rotation.set((pitch * R) + 0.35 * sit + 0.25 * drag - sin(ph * 2) * 0.04 * m, (look + (glare ? 0.3 : 1) * settle(T, 2.1, 0.37, 0.12) * 9 * (1 - m)) * R, (3 * sin(T * 1.3) + settle(T, 2.9, 0.71, 0.15) * 5) * R);
  N.body.scale.set(1 + sin(T * 3.0) * 0.018 * (1 - m), 1, 1);
  N.tail.rotation.set(-10 * R - 0.5 * m, 22 * R * sin(T * 2.1) * tail + sin(ph) * 0.2 * m, 0);
  const A = 0.5 * m; const L = N.legs;          // FL FR BL BR
  L[0].rotation.set(sin(ph) * A + 0.4 * sit, 0, 0); L[3].rotation.set(sin(ph) * A + 1.1 * sit, 0, 0);
  L[1].rotation.set(-sin(ph) * A + 0.4 * sit, 0, 0); L[2].rotation.set(-sin(ph) * A + 1.1 * sit, 0, 0);
  // tail: the tip flicks after the base; slow blinks
  if (!N._tail) N._tail = (N.tail.children ?? []).filter(c => c.isMesh).map(c => ({ c, p: c.position.clone() }));
  N._tail.forEach(({ c, p }, i) => { const u = i / Math.max(1, N._tail.length - 1); c.position.set(p.x + (sin(T * 2.1 - u * 1.6) * 0.03 + Math.max(0, sin(T * 0.83 + 1)) ** 6 * sin(T * 13 - u * 2) * 0.03) * u * u * tail, p.y, p.z); });
  const bk = 1 - 0.92 * smooth(blinks(T * 0.6, 0.29, 2.6)), hy = glare ? 0.45 : 1;
  for (const w of N.eyeW) w.scale.set(1, hy * bk, 1);
  for (const p of N.pupils) p.scale.set(glare ? 0.7 : 1, hy * bk, 1);
}
