// INSPECTOR SQUINT: one puppet picks up another (lift test v3, 22 Dec 2026).  Runs in an episode's `afterActing(stage, t)`, on top of the acting layer's finished poses:
//   key(t, [[time, value, settle?], ...])        eased keys (numbers or arrays); `settle` = a small damped overshoot after arriving
//   lower(ch, { drop, back, side, lean, twist, tilt })     hips down / back / sideways in metres, torso in degrees, while BOTH FEET STAY EXACTLY WHERE THEY STAND
//   aim(ch, target, { w, yaw, pitch })            the head turns toward a world point, limited; returns nothing
//   eyesTo(ch, target)                            [x, y] for a face's `look`, what is left for the eyes after the head turn
//   under(ch, body, w)                            both hands under another puppet's arms, blended in by w; returns how far out of reach they are (metres)
import * as THREE from 'three';
import { grab } from './squint-family.js';
const V = THREE.Vector3, Q = THREE.Quaternion, E = THREE.Euler, rad = d => d * Math.PI / 180, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mj = u => u * u * u * (u * (6 * u - 15) + 10);
const EASE = { io: mj, in: u => u * u * u * 0.55 + u * u * 0.45, out: u => 1 - (1 - u) ** 3 };
const mixv = (a, b, k) => Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * k) : a + (b - a) * k, addv = (a, b, k) => Array.isArray(a) ? a.map((x, i) => x + b[i] * k) : a + b * k, subv = (a, b) => Array.isArray(a) ? a.map((x, i) => x - b[i]) : a - b;
// key: [time, value, { settle, ease }]
export function key(t, ks) {
  if (t <= ks[0][0]) return ks[0][1]; let v = ks.at(-1)[1];
  for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) { const [a, x] = ks[i - 1], [b, y, o] = ks[i]; v = mixv(x, y, EASE[o?.ease ?? 'io'](cl((t - a) / (b - a)))); break; }
  for (let i = 1; i < ks.length; i++) { const [b, y, o] = ks[i], u = t - b, s = o?.settle, end = ks[i + 1]?.[0] ?? 1e9; if (s && u > 0 && u < 1.6) v = addv(v, subv(y, ks[i - 1][1]), Math.exp(-5 * u) * Math.sin(u * 11) * s * cl((end - t) / 0.15)); }
  return v;
}
export function lower(ch, { drop = 0, back = 0, side = 0, lean = 0, twist = 0, tilt = 0, flat = 1, steps = null } = {}) {
  const S = ch.scale, T = ch.torso, G = ch.dim; ch.group.updateWorldMatrix(true, true);
  const feet = ['L', 'R'].map(s => { const o = ch.group.getObjectByName(s === 'L' ? 'LeftShoe' : 'RightShoe'), p = o.getWorldPosition(new V()), q = o.getWorldQuaternion(new Q()); p.y += (Math.max(p.y, G.an) === p.y && p.y > G.an + 0.012 ? 0 : G.an - p.y) * flat; return { s, o, p, q }; });       // a standing ankle is exactly one ankle height above the floor
  if (steps) { ch.group.position.x += steps.body[0]; ch.group.position.z += steps.body[1]; for (const f of feet) { const m = steps[f.s]; f.p.x += m[0]; f.p.z += m[1]; f.p.y += m[2]; } }          // a step placed by hand: body and each foot move by [x, z] metres, the foot also lifts [.., .., y]
  T.position.y -= drop / S; T.position.z -= back / S; T.position.x += side / S; T.quaternion.premultiply(new Q().setFromEuler(new E(rad(lean), rad(twist), rad(-tilt), 'YXZ'))); ch.group.updateWorldMatrix(true, true);
  const A = (G.hip - G.kn), B = (G.kn - G.an), fwd = new V(0, 0, 1).applyQuaternion(ch.group.quaternion);
  for (const { s, o, p, q } of feet) {
    const leg = ch['leg' + s], knee = ch['knee' + s], h = leg.getWorldPosition(new V()), d = p.clone().sub(h), D = cl(d.length(), 0.08, (A + B) * 0.9995); d.normalize();
    const toe = new V(0, 0, 1).applyQuaternion(q); toe.y = 0; toe.normalize().addScaledVector(fwd, 0.6).addScaledVector(new V(1, 0, 0).applyQuaternion(ch.group.quaternion), (s === 'L' ? 1 : -1) * cl(drop * 2.2, 0, 0.45)).normalize();
    const al = Math.acos(cl((A * A + D * D - B * B) / (2 * A * D), -1, 1)), be = Math.PI - Math.acos(cl((A * A + B * B - D * D) / (2 * A * B), -1, 1)), up = d.clone().negate(), xa = new V().crossVectors(up, toe).normalize(), za = new V().crossVectors(xa, up);
    const wq = new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xa, up, za)).multiply(new Q().setFromAxisAngle(new V(1, 0, 0), -al)); leg.quaternion.copy(T.getWorldQuaternion(new Q()).invert().multiply(wq)); knee.quaternion.setFromAxisAngle(new V(1, 0, 0), be); leg.updateWorldMatrix(true, true);
    o.quaternion.copy(knee.getWorldQuaternion(new Q()).invert().multiply(q));
  }
  ch.group.updateWorldMatrix(true, true);
}
const eyeY = ch => ch.headH * 0.55;
// around: true = a target that passes behind the back: the head comes round through straight ahead, instead of flipping from one shoulder to the other in one frame
export function aim(ch, target, { w = 1, yaw = 60, pitch = 40, tilt = 0, keep = 0.6, around = false } = {}) {
  const H = ch.head, P = H.parent; P.updateWorldMatrix(true, false); const l = P.worldToLocal(new V(...target)).sub(H.position); l.y -= eyeY(ch);
  const a = Math.atan2(l.x, l.z), y = around && Math.abs(a) > rad(yaw) ? Math.sign(a) * rad(yaw) * (Math.PI - Math.abs(a)) / (Math.PI - rad(yaw)) : cl(a, -rad(yaw), rad(yaw)), p = cl(Math.atan2(l.y, Math.hypot(l.x, l.z)), -rad(pitch), rad(pitch)), life = new Q().slerp(H.quaternion, keep);
  H.quaternion.setFromEuler(new E(-p * w, y * w, rad(-tilt), 'YXZ')).multiply(life); H.updateWorldMatrix(true, true);
}
export function eyesTo(ch, target) { const l = ch.head.worldToLocal(new V(...target)); l.y -= eyeY(ch); return [cl(Math.atan2(l.x, l.z) / rad(32), -0.95, 0.95), cl(Math.atan2(l.y, Math.hypot(l.x, l.z)) / rad(26), -0.95, 0.9)]; }
// where a pair of hands goes: just under the armpits, a palm's thickness outside the coat
export function pits(sq, { low = 0.185, half = 0.122, fwd = 0.0 } = {}) { sq.group.updateWorldMatrix(true, true); return [1, -1].map(m => sq.torso.localToWorld(new V(m * half, low, fwd))); }
export function under(ch, sq, w, { spread = 0, low, half, fwd, roll = 0.035 } = {}) {
  const hold = pits(sq, { low, half, fwd }), q = sq.torso.getWorldQuaternion(new Q()), ax = new V(1, 0, 0).applyQuaternion(q), fz = new V(0, 0, 1).applyQuaternion(q), up = new V(0, 1, 0).applyQuaternion(q); let miss = 0;
  // her left hand takes the side of him that is nearer to her left shoulder
  const lx = new V(1, 0, 0).applyQuaternion(ch.group.quaternion), swap = lx.dot(ax) < 0;
  for (const [i, s] of [[0, 'L'], [1, 'R']]) { const j = swap ? 1 - i : i, m = j ? -1 : 1, J = [ch['arm' + s], ch['elbow' + s], ch['hand' + s]], old = J.map(o => o.quaternion.clone()), p = hold[j].clone().addScaledVector(ax, m * spread);
    const sh = ch['arm' + s].getWorldPosition(new V()), reach = p.clone().sub(sh).normalize(), f = fz.clone().multiplyScalar(0.8).addScaledVector(reach, 0.75).addScaledVector(up, 0.10);
    const A = ch['arm' + s], opt = { hand: 'hold', fingers: f.toArray(), palm: ax.clone().multiplyScalar(-m).toArray(), pole: new V((s === 'L' ? 1 : -1) * 0.55, -0.85, -0.25).applyQuaternion(ch.group.quaternion).toArray() }; (ch.shoulder0 ??= {})[s] ??= A.position.clone(); A.position.copy(ch.shoulder0[s]);
    let d = grab(ch, s, p.toArray(), opt); if (d > -0.004) { const go = Math.min(d + 0.004, roll) * w, e = reach.clone().transformDirection(A.parent.matrixWorld.clone().invert()); A.position.addScaledVector(e, go / ch.scale); d = grab(ch, s, p.toArray(), opt); } miss = Math.max(miss, d);          // the shoulder rolls forward a little, as shoulders do at full stretch
    if (w < 1) J.forEach((o, k) => o.quaternion.copy(old[k].slerp(o.quaternion.clone(), w))); if (w < 0.55) ch.show(s, w > 0.12 ? 'open' : 'relax'); }
  ch.group.updateWorldMatrix(true, true); return miss;
}
// A standing pose with the weight on one leg (pilot 1: Mom stood like a post).  hip 'L' | 'R' = the leg that carries her; k = how much; foot = where the free foot rests [sideways, forward] in metres.
// Hips go over the standing leg, the shoulders lean back the other way, the free knee is soft.  Both feet stay on the floor.  Call it in afterActing, before hands are placed.
export function stance(ch, hip = 'R', k = 1, { shift = 0.040, foot = [0.050, 0.085], twist = 7, tilt = 4.5, drop = 0.012 } = {}) {
  if (k <= 0) return; const m = hip === 'L' ? 1 : -1, f = new V(0, 0, 1).applyQuaternion(ch.group.quaternion), l = new V(1, 0, 0).applyQuaternion(ch.group.quaternion), go = l.clone().multiplyScalar(-m * foot[0] * k).addScaledVector(f, foot[1] * k);
  const free = [go.x, go.z, 0], still = [0, 0, 0]; lower(ch, { drop: drop * k, side: m * shift * k, tilt: -m * tilt * k, twist: m * twist * k, steps: { body: [0, 0], L: m > 0 ? still : free, R: m > 0 ? free : still } });
  ch.head.quaternion.premultiply(new Q().setFromEuler(new E(0, rad(-m * twist * 0.6 * k), rad(-m * tilt * 0.8 * k), 'YXZ'))); ch.group.updateWorldMatrix(true, true);
}
