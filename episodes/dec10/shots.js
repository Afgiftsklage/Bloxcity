// dec10 — wordless loop Short: "When your sister beats you at arm wrestling 💀" (13.0 s, no voices, loops seamlessly).
// Bean loses to Dottie -> trains for 30 days -> comes back huge -> Dottie tags in Grandma, who beats him with ONE finger ->
// he deflates like a balloon, lands back at the table, Dottie grabs his hand again = frame 1.
// Loop rule: the first shot (beat `lock`) and the end of the last one (beat `again`) use the same camera with `still: true`
// and the same pose function of tau (seconds from the loop point), so frame 389 runs straight into frame 0.
// Timing: every beat is a multiple of 0.5 s = one beat of the 120 bpm cue, so every cut lands on the music.
// New Blender assets (blender/library/armwrestle.py): buff Bean, Grandma, the table, the bent-forearm rigs, dumbbell, tea cup, knitting, headband, juice box.
import * as THREE from 'three';
import { seg, smooth, easeOut, easeIn, backOut, lerp, rad, hash } from '../../web/src/engine/util.js';

const V = THREE.Vector3, sin = Math.sin, cos = Math.cos, PI = Math.PI, TAU = 2 * PI, abs = Math.abs;
const BUFF_H = (0.30 + 0.40 + 0.25) * 1.25;
export const characters = {
  bean: { scale: 1.0, skin: '#F7C59A' },
  dottie: { scale: 1.12, skin: '#F2B890' },
  buff: { model: 'lib/char_bean_buff', scale: 1.25, skin: '#F7C59A', leg: 0.30 * 1.25, height: BUFF_H },
  gran: { model: 'lib/char_grandma', scale: 1.3, skin: '#EBC0A0' },
};
export const props = { aw: 'lib/prop_armwrestle.glb' };

// ---- blocking marks
const CX = 0.96, CZ = -0.3, TH = 0.42;                    // the arm-wrestling table (centre, top height)
const BEAN_AT = [CX - 0.31, CZ - 0.09], DOT_AT = [CX + 0.33, CZ + 0.09], BUFF_AT = [CX - 0.47, CZ - 0.12], GRAN_AT = [CX + 0.36, CZ + 0.09];
const GYM = [-0.15, 0.5];                                 // open floor for the training shots
const COUCH = /^(Couch|ThrowPillow|BlanketPile)/;
const CAM_A = { pos: [CX, 0.8, CZ + 2.15], look: [CX, 0.7, CZ], fov: 46, dolly: [0, 0, 0], still: true, focus: [CX, 0.7, CZ] };          // the loop shot
const CAM_B = { pos: [CX - 0.05, 0.92, CZ + 2.25], look: [CX - 0.05, 0.8, CZ], fov: 50, focus: [CX, 0.8, CZ] };                          // two-shot with buff Bean

// ---- setup (runs once)
export function setup(s) {
  const L = s.lib, fix = o => s.rest.set(o, { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), v: true });
  s.bean.head.add(L.HeadbandKit); L.HeadbandKit.position.set(0, 0, 0); fix(L.HeadbandKit);
  const part = (ch, ...names) => names.map(n => ch.group.getObjectByName(n)).filter(Boolean);
  s.hide = { bean: part(s.bean, 'RightHand'), dottie: part(s.dottie, 'RightHand'), gran: part(s.gran, 'RightHand'), buff: part(s.buff, 'RightForearm', 'RightWrist', 'RightHand') };
  s.couch = [...s.props.entries()].filter(([n, o]) => COUCH.test(n) && o.parent === s.room).map(([, o]) => o);
  s.puffs = Array.from({ length: 14 }, () => s.prim('sphere', [0.07], { color: '#ffffff', rough: 0.9, cast: false, visible: false }));
  s.stars = Array.from({ length: 9 }, () => s.prim('box', [0.034, 0.034, 0.01], { color: '#FFE45C', emissive: '#FFD23F', ei: 0.25, cast: false, visible: false }));
  s.fill = s.addLight('point', { color: '#fff0dc', distance: 6, pos: [CX - 0.2, 1.5, CZ + 1.9] });
}

// ---- helpers
const show = ch => { ch.group.visible = true; return ch; };
const still = { idle: 0, blink: false };
// aim a rigid v1 arm from the shoulder at a world point and stretch it to reach (the hand mesh is hidden; the rig forearm starts there)
function aimArm(ch, side, target, len) {
  const arm = side === 'R' ? ch.armR : ch.armL; ch.group.updateWorldMatrix(true, true);
  const p = arm.getWorldPosition(new V()), d = target.clone().sub(p), dist = d.length();
  d.normalize().applyQuaternion(arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert());
  arm.quaternion.setFromUnitVectors(new V(0, -1, 0), d); arm.scale.y = dist / (len * ch.scale);
}
const handPos = (ch, side, d = 0.25, f = 0.02) => { ch.group.updateWorldMatrix(true, true); return (side === 'R' ? ch.armR : ch.armL).localToWorld(new V(0, -d, f)); };
const put = (o, p, ry = 0, rx = 0, rz = 0) => { o.visible = true; o.position.copy(p); o.rotation.set(rx, ry, rz); return o; };
const tilt = (ch, x, y, z, yaw, pitch, roll = 0) => { ch.group.position.set(x, y, z); ch.group.rotation.set(rad(pitch), rad(yaw), rad(roll), 'YXZ'); return ch; };   // pitch forward about the feet
const worldOf = o => { o.updateWorldMatrix(true, false); return o.getWorldPosition(new V()); };
function rig(s, which, theta, parts) {      // parts: which forearms are up, e.g. { Bean: true, Dottie: true }
  const L = s.lib, r = L['Rig' + which]; r.visible = true; r.position.set(CX, TH, CZ); r.rotation.set(rad(theta), 0, 0);
  for (const [k, on] of Object.entries(parts)) L[`Rig${which}_${k}`].visible = on;
  return r;
}
function wrestleArm(s, name, ch, rigNode, len = 0.18) { for (const o of s.hide[name]) o.visible = false; aimArm(ch, 'R', worldOf(s.lib[rigNode]), len); }

// Grandma on the couch with her knitting (ph drives the needles; dy/dz move her with the couch when Bean lifts it)
function granCouch(s, ph, dy = 0, dz = 0, look = 0) {
  const k = 5 * sin(ph * TAU * 4);
  show(s.gran).at(1.02, -1.74 + dz, 0, 0.13 + dy).pose({ legL: 84, legR: 84, armL: [50 + k, -16, 0], armR: [50 - k, -16, 0], head: [-16 + 16 * look, 0, 0], auto: still })
    .expr({ eyes: look ? 'open' : 'half', brows: 'neutral', mouth: 'smile', look: [0, look ? 0 : 0.6] });
  const a = handPos(s.gran, 'L'), b = handPos(s.gran, 'R');
  put(s.lib.Knitting, a.add(b).multiplyScalar(0.5).add(new V(0, 0.02, 0.02)), 0, 0, rad(k * 0.6));
  put(s.lib.Yarn, new V(1.42, 0.57 + dy, -1.72 + dz));
}
// the tea cup in Grandma's left hand, upright (sip = 0..1 tips it toward her mouth)
function teaCup(s, sip = 0) { put(s.lib.TeaCup, handPos(s.gran, 'L', 0.3, 0.03), s.gran.facing() + PI / 2, 0, rad(-38 * sip)); }

// The loop pose. tau = seconds from the loop point (negative at the end of the video). Dottie yawns, Bean gives it everything; at tau = 1.0 she slams him.
function lockPose(s, tau) {
  const sl = tau >= 1.0, k = seg(tau, 1.0, 1.07), after = tau - 1.07;
  const theta = sl ? lerp(7, 88, easeIn(k)) - (after > 0 ? 7 * abs(sin(after * 26)) * Math.exp(-after * 9) : 0) : 7 + 4 * sin(TAU * tau / 0.5) + 1.2 * sin(TAU * tau * 12);
  rig(s, 'A', theta, { Bean: true, Dottie: true });
  const tr = 1.6 * sin(TAU * tau * 14), hit = sl ? easeOut(k) : 0;
  show(s.bean).at(BEAN_AT[0] + 0.05 * hit, BEAN_AT[1] + 0.1 * hit, 70)
    .pose({ torso: [16 + 4 * hit, tr * (1 - hit), -20 * hit], head: [-6 + 10 * hit, -30 - 14 * hit, 12 * hit], armL: sl ? [70, 60, 0] : [38, 10, 0], legL: lerp(-8, -34, hit), legR: lerp(12, 30, hit), lift: 0.05 * hit, auto: still })
    .expr(sl ? { eyes: 'wince', brows: 'worried', mouth: 'scream' } : { eyes: 'wince', brows: 'angry', mouth: 'teeth', sweat: true, blush: 0.7 });
  wrestleArm(s, 'bean', s.bean, 'RigA_Bean');
  const yawn = tau > 0.12 && tau < 0.78, smug = tau >= 0.84;
  show(s.dottie).at(DOT_AT[0], DOT_AT[1], -70)
    .pose({ torso: [10, 0, 0], head: [yawn ? 10 : 0, 30, 0], armL: sl ? [168, 14, 0] : yawn ? [112, -30, 0] : [6, 8, 0], lift: sl ? 0.05 * abs(sin(after * 14)) : 0, auto: still })
    .expr(sl ? { eyes: 'happy', brows: 'raised', mouth: 'grin' } : yawn ? { eyes: 'closed', brows: 'raised', mouth: 'o' } : smug ? { eyes: 'half', brows: 'angry', mouth: 'smirk', look: [-0.6, 0] } : { eyes: 'half', brows: 'skeptic', mouth: 'flat', look: [-0.3, 0.2] });
  wrestleArm(s, 'dottie', s.dottie, 'RigA_Dottie');
  if (sl) { const jump = 0.03 * abs(sin(after * 26)) * Math.exp(-Math.max(0, after) * 8); s.lib.AWTable.position.y = k < 1 ? 0 : jump; impact(s, after, [CX, TH + 0.03, CZ + 0.19]); }
}
// little yellow stars that burst from a slam
function impact(s, t, [x, y, z]) {
  if (t < 0 || t > 0.4) return; const u = t / 0.4;
  s.stars.forEach((m, i) => { const a = (i / s.stars.length) * PI + 0.2, r = 0.08 + 0.42 * easeOut(u); m.visible = true; m.position.set(x + r * cos(a), y + r * sin(a) * 0.9, z + 0.02); m.rotation.set(0, 0, a * 3 + u * 6); m.scale.setScalar(1.4 * (1 - u * u)); });
}
// buff Bean at the table with his giant forearm planted (theta < 0 = he is winning, > 0 = losing toward the camera)
function buffAtTable(s, theta, o = {}) {
  rig(s, 'B', theta, { Bean: true, Gran: !!o.gran });
  show(s.buff).at(BUFF_AT[0], BUFF_AT[1], 68)
    .pose({ torso: [14, o.tr ?? 0, o.side ?? 0], head: [o.up ?? 2, -32, o.tiltH ?? 0], armL: o.armL ?? [30, 14, 0], legL: -6, legR: 10, auto: { idle: 0.5, blink: !o.noBlink } }).expr(o.face ?? { eyes: 'half', brows: 'angry', mouth: 'smirk' });
  wrestleArm(s, 'buff', s.buff, 'RigB_Bean', 0.155);
}
function granAtTable(s, o = {}) {
  show(s.gran).at(GRAN_AT[0], GRAN_AT[1], -68).pose({ torso: [6, 0, 0], head: [o.up ?? 0, 30, 0], armL: o.sip ? [lerp(48, 108, o.sip), lerp(-6, -30, o.sip), 0] : [48, -6, 0], auto: { idle: 0.4, blink: false } })
    .expr(o.face ?? { eyes: 'happy', brows: 'neutral', mouth: 'smile' });
  if (o.arm) wrestleArm(s, 'gran', s.gran, 'RigB_Gran'); else s.gran.pose({ armR: [4, 6, 0] });
  teaCup(s, o.sip ?? 0);
}

// ---- per-frame defaults (a pure function of the frame)
export function base(s, c) {
  const L = s.lib;
  for (const n of ['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3', 'Cake', 'BlanketLump', 'BlanketPile', 'ToyBall']) { const o = s.obj(n); if (o) o.visible = false; }
  s.setLights(1); s.setClock('4:00'); s.fill.intensity = 1.5;
  s.renderer.toneMappingExposure = s.exposure * 0.7;
  L.AWTable.position.set(CX, 0, CZ);
  for (const n of ['RigA', 'RigB', 'Dumbbell', 'Barbell', 'TeaCup', 'Knitting', 'Yarn', 'HeadbandKit', 'JuiceBox']) L[n].visible = false;
  for (const list of Object.values(s.hide)) for (const o of list) o.visible = true;
  for (const ch of Object.values(s.chars)) ch.hide();
}

// ---- the beats (13.0 s)
export const beats = [
  // 1 ─ frame 1 is the premise: Bean gives it everything, Dottie yawns.
  { id: 'lock', dur: 1.0, music: 'intro', shots: [CAM_A],
    sfx: [{ at: 0.05, name: 'creak', gain: 0.5 }, { at: 0.55, name: 'creak', gain: 0.5 }, { at: 0.86, name: 'whoosh', gain: 0.5 }],
    act(s, c) { lockPose(s, c.t); granCouch(s, c.t); } },
  // 2 ─ SLAM. The music stops dead.
  { id: 'slam', dur: 0.5, music: 'stop', shots: [{ pos: [CX + 0.1, 0.72, CZ + 1.75], look: [CX, 0.62, CZ + 0.05], fov: 44, shake: 1.3, dolly: [0, 0, -0.05], focus: [CX, 0.6, CZ + 0.1] }],
    sfx: [{ at: 0.02, file: 'audio/sfx_slam.mp3', from: 0, dur: 0.9, gain: 1.1 }, { at: 0.07, name: 'thud', gain: 0.9 }, { at: 0.22, name: 'boing', gain: 0.5 }],
    act(s, c) { lockPose(s, 1 + c.t); granCouch(s, c.T); } },
  // 3 ─ the noodle arm, the glare, the headband: it is ON
  { id: 'lose', dur: 1.0, shots: [{ pos: [CX - 1.0, 0.92, CZ + 1.4], look: [CX - 0.22, 0.7, CZ - 0.09], fov: 40, focus: 'bean', dolly: [0.01, 0, -0.07] }],
    sfx: [{ at: 0.0, name: 'wah', gain: 0.6 }, { at: 0.52, name: 'pop', gain: 0.8 }, { at: 0.55, name: 'sting', gain: 0.6 }],
    act(s, c) {
      const on = c.t > 0.52, k = backOut(seg(c.t, 0.52, 0.7));
      s.lib.HeadbandKit.visible = on; if (on) s.lib.HeadbandKit.scale.setScalar(lerp(1.5, 1, k));
      show(s.bean).at(BEAN_AT[0], BEAN_AT[1], 28)
        .pose({ torso: [on ? 0 : 10, 0, 0], head: [on ? 6 : -18, on ? -34 : 8, 0], armR: on ? [0, 8, 0] : [14 + 16 * sin(c.t * 30), 10 + 8 * sin(c.t * 23), 0], armL: on ? [lerp(10, 150, k), 34, 0] : [0, 8, 0], auto: { blink: false } })
        .expr(on ? { eyes: 'squint', brows: 'angry', mouth: 'frown', look: [0.7, 0] } : { eyes: 'sad', brows: 'worried', mouth: 'wobble', look: [0.2, 0.8] });
      const hop = abs(sin(c.t * 12));
      show(s.dottie).at(DOT_AT[0] + 0.12, DOT_AT[1] - 0.2, -20).pose({ arms: [165, 18, 0], lift: 0.07 * hop, head: [10, 0, 8 * sin(c.t * 12)] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
      granCouch(s, c.T);
    } },
  // 4 ─ DAY 1: the smallest dumbbell in the house wins
  { id: 'day1', dur: 1.0, music: 'montage', shots: [{ pos: [GYM[0] + 0.05, 0.55, GYM[1] + 1.72], look: [GYM[0] - 0.02, 0.42, GYM[1]], fov: 50, focus: 'bean', dolly: [0, 0, -0.08] }],
    cards: [{ at: 0.03, dur: 0.94, text: 'DAY 1', style: 'label', y: 20 }],
    sfx: [{ at: 0.1, name: 'creak', gain: 0.5 }, { at: 0.68, name: 'thud', gain: 0.8 }, { at: 0.7, name: 'clink', gain: 0.6 }],
    act(s, c) {
      const t = c.t, fall = easeIn(seg(t, 0.5, 0.7)), lift = (1 - fall) * (14 + 9 * seg(t, 0, 0.4) + 5 * sin(t * 42));
      s.lib.HeadbandKit.visible = true;
      show(s.bean); tilt(s.bean, GYM[0] + 0.05 + 0.5 * fall, 0.06 * fall, GYM[1], 8, 0, 84 * fall);
      s.bean.pose({ armR: [lift + 8 * fall, 4, 0], armL: [fall ? 30 : -8, 16, 0], torso: [fall ? 0 : -6, 4 * sin(t * 42) * (1 - fall), 0], head: [fall ? 30 : 0, 0, 0], legL: fall * -8, legR: fall * 6, auto: { blink: false } })
        .expr(fall > 0.3 ? { eyes: 'wince', brows: 'worried', mouth: 'wobble' } : { eyes: 'wince', brows: 'angry', mouth: 'teeth', sweat: true, blush: 0.8 });
      put(s.lib.Dumbbell, handPos(s.bean, 'R', 0.26, 0.0), 0); if (fall > 0.6) s.lib.Dumbbell.position.y = Math.max(s.lib.Dumbbell.position.y, 0.05);
    } },
  // 5 ─ DAY 10: push-ups with a passenger
  { id: 'day10', dur: 1.0, shots: [{ pos: [GYM[0] + 0.25, 0.42, GYM[1] + 1.7], look: [GYM[0], 0.36, GYM[1] - 0.1], fov: 42, focus: 'bean', dolly: [0, 0, -0.08] }],
    cards: [{ at: 0.03, dur: 0.94, text: 'DAY 10', style: 'label', y: 20 }],
    sfx: [0, 1, 2].flatMap(k => [{ at: 0.04 + k * 0.333, name: 'whoosh', gain: 0.35 }, { at: 0.2 + k * 0.333, name: 'squeak', gain: 0.4 }]).concat([{ at: 0.5, name: 'slurp', gain: 0.6 }]),
    act(s, c) {
      const ph = c.t * 3 * TAU, up = 0.5 + 0.5 * cos(ph), h = lerp(0.13, 0.245, up), out = Math.acos(Math.min(1, h / 0.25)) * 180 / PI;
      s.lib.HeadbandKit.visible = true;
      show(s.bean); tilt(s.bean, GYM[0] - 0.05, h - 0.04, GYM[1] - 0.55, 14, 84 - 6 * up);
      s.bean.pose({ arms: [90, out, 0], head: [62, 0, 0], auto: { blink: false, idle: 0 } }).expr({ eyes: 'squint', brows: 'angry', mouth: 'teeth', sweat: true, blush: 0.5 });
      for (const a of [s.bean.armL, s.bean.armR]) { a.scale.x = 1.3; a.scale.z = 1.3; }
      show(s.dottie).at(GYM[0] + 0.03, GYM[1] - 0.2, 6, h + 0.11 - 0.33).pose({ legL: 84, legR: 84, armR: [104, -28, 0], armL: [0, 10, 0], head: [0, 0, 0], auto: { blink: false } }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'o', look: [0, 0.3] });
      put(s.lib.JuiceBox, handPos(s.dottie, 'R', 0.3, 0.02), 0);
    } },
  // 6 ─ DAY 30: he presses the couch. Grandma is on it and does not drop a stitch.
  { id: 'day30', dur: 1.0, shots: [{ pos: [1.2, 0.95, 2.25], look: [1.3, 1.22, -0.95], fov: 54, focus: 'buff', dolly: [0, 0, -0.1] }],
    cards: [{ at: 0.03, dur: 0.94, text: 'DAY 30', style: 'label', y: 12 }],
    sfx: [{ at: 0.0, name: 'whoosh', gain: 0.5 }, { at: 0.5, name: 'whoosh', gain: 0.5 }, { at: 0.25, name: 'creak', gain: 0.4 }, { at: 0.75, name: 'creak', gain: 0.4 }],
    act(s, c) {
      const rep = 0.5 - 0.5 * cos(c.t * 2 * TAU), dy = 1.165 + 0.085 * rep, dz = 0.92;
      for (const o of s.couch) { o.position.y += dy; o.position.z += dz; }
      granCouch(s, c.T, dy, dz);
      show(s.buff).at(1.32, -0.98, 0).pose({ arms: [178 - 10 * (1 - rep), 10 - 4 * rep, 0], legL: 0, legR: 0, squash: 0.94 + 0.06 * rep, head: [8, 0, 0], auto: { blink: false } }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
      show(s.dottie).at(0.52, -0.25, 40).pose({ head: [26, -6, 0], armL: [0, 12, 0], armR: [0, 12, 0] }).expr({ eyes: 'shock', brows: 'raised', mouth: 'o' });
    } },
  // 7 ─ the return: stomp, stomp, elbow on the table. Dottie looks up... and up.
  { id: 'return', dur: 1.5, cutAt: [0.75],
    shots: [{ pos: [CX + 0.42, 0.34, CZ + 1.45], look: [CX - 0.3, 0.82, CZ], fov: 50, shake: 0.7, focus: 'buff', dolly: [0, 0, -0.06] },
      { pos: [CX - 0.3, 0.98, CZ + 1.75], look: [CX + 0.3, 0.8, CZ + 0.09], fov: 36, focus: 'dottie', dolly: [0.03, 0, -0.1] }],
    sfx: [{ at: 0.1, name: 'boom', gain: 0.7 }, { at: 0.33, name: 'boom', gain: 0.7 }, { at: 0.58, name: 'thud', gain: 1 }, { at: 0.6, name: 'creak', gain: 0.6 }, { at: 0.9, name: 'slide', gain: 0.4 }, { at: 1.15, name: 'gurgle', gain: 0.5 }],
    act(s, c) {
      const t = c.t, walk = seg(t, 0, 0.5), step = abs(sin(walk * PI * 2)), planted = t > 0.56;
      if (planted) { buffAtTable(s, 0, { armL: [lerp(30, 150, backOut(seg(t, 0.62, 0.8))), 30, 0], face: { eyes: 'half', brows: 'angry', mouth: 'grin' } }); s.lib.AWTable.position.y = 0.025 * abs(sin((t - 0.56) * 26)) * Math.exp(-(t - 0.56) * 9); }
      else { show(s.buff).at(lerp(CX - 1.15, BUFF_AT[0], walk), BUFF_AT[1], 78).pose({ legL: 26 * sin(walk * PI * 4), legR: -26 * sin(walk * PI * 4), arms: [10, 26, 0], lift: 0.06 * step, head: [0, -26, 0] }).expr({ eyes: 'half', brows: 'angry', mouth: 'smirk' });
        s.lib.AWTable.position.y = 0.012 * (1 - step) * (walk > 0.1 ? 1 : 0); }
      const see = smooth(seg(t, 0.5, 0.95)), gulp = t > 1.1;
      show(s.dottie).at(DOT_AT[0], DOT_AT[1], -68).pose({ torso: [-8 * see, 0, 0], head: [30 * see, 30, 0], armL: [0, 10, 0], armR: [0, 10, 0], lift: gulp ? 0.012 * sin(t * 40) : 0, auto: { blink: false } })
        .expr(see > 0.5 ? { eyes: 'shock', brows: 'worried', mouth: gulp ? 'wobble' : 'o', look: [-0.5, -0.6], sweat: gulp } : { eyes: 'half', brows: 'angry', mouth: 'smirk', look: [-0.6, 0] });
      granCouch(s, c.T);
    } },
  // 8 ─ Dottie tags out. In comes Grandma with her tea. Bean thinks this is hilarious.
  { id: 'tagout', dur: 1.0, music: 'stop', shots: [CAM_B],
    sfx: [{ at: 0.0, name: 'scratch', gain: 0.8 }, { at: 0.22, name: 'slip', gain: 0.6 }, ...[0, 1, 2, 3].map(k => ({ at: 0.36 + k * 0.13, name: 'step', gain: 0.5 })), { at: 0.9, name: 'clink', gain: 0.5 }],
    act(s, c) {
      const t = c.t, out = easeIn(seg(t, 0.2, 0.62)), inn = smooth(seg(t, 0.28, 0.9)), ha = t > 0.62;
      buffAtTable(s, 0, { face: ha ? { eyes: 'happy', brows: 'raised', mouth: 'grin' } : { eyes: 'open', brows: 'skeptic', mouth: 'flat', look: [0.6, 0] }, up: ha ? 10 + 6 * sin(t * 40) : 2, armL: ha ? [70, 20, 0] : [30, 14, 0] });
      show(s.dottie).at(DOT_AT[0] + 1.9 * out, DOT_AT[1] + 0.35 * seg(t, 0.2, 0.4), lerp(-68, 60, seg(t, 0.18, 0.3)))
        .pose({ armL: t < 0.22 ? [20, 84, 0] : [20, 20, 0], legL: 30 * sin(t * 40) * out, legR: -30 * sin(t * 40) * out, torso: [14 * out, 0, 0], head: [0, t < 0.2 ? 30 : 0, 0] }).expr({ eyes: 'wide', brows: 'worried', mouth: 'flat', sweat: true });
      const gx = lerp(CX + 1.75, GRAN_AT[0], inn), sh = (1 - seg(t, 0.85, 0.9)) * sin(t * 48);
      show(s.gran).at(gx, GRAN_AT[1], lerp(-90, -68, seg(t, 0.8, 0.95))).pose({ legL: 12 * sh, legR: -12 * sh, torso: [8, 0, 0], head: [0, 26 * seg(t, 0.7, 0.9), 0], armL: [48, -6, 0], armR: [4, 6, 0], lift: 0.008 * abs(sh), auto: { idle: 0.4, blink: false } })
        .expr({ eyes: 'happy', brows: 'neutral', mouth: 'smile' });
      teaCup(s);
    } },
  // 9 ─ one finger. He pushes with everything he has. She sips her tea.
  { id: 'finger', dur: 2.0, cutAt: [1.0, 1.5],
    shots: [{ ...CAM_B, dolly: [0, 0, -0.14] },
      { pos: [CX - 0.1, 1.1, CZ + 1.55], look: [CX - 0.42, 1.0, CZ - 0.1], fov: 34, shake: 0.9, focus: 'buff', dolly: [0, 0, -0.05] },
      { pos: [CX - 0.05, 1.0, CZ + 1.75], look: [CX + 0.34, 0.88, CZ + 0.1], fov: 34, focus: 'gran', dolly: [0, 0, -0.05] }],
    sfx: [{ at: 0.24, name: 'ding', gain: 0.7 }, { at: 0.55, name: 'creak', gain: 0.6 }, { at: 0.9, name: 'creak', gain: 0.6 }, { at: 1.05, name: 'rumble', gain: 0.6 }, { at: 1.25, name: 'creak', gain: 0.6 }, { at: 1.56, name: 'slurp', gain: 0.9 },
      ...[0, 1, 2, 3].map(k => ({ at: 0.5 + k * 0.5, name: 'tick', gain: 0.5 }))],
    act(s, c) {
      const t = c.t, fin = t > 0.24, push = seg(t, 0.5, 0.75), eff = seg(t, 0.5, 1.5);
      const theta = fin ? -5 * push + 1.6 * sin(t * 61) * push : 0;
      buffAtTable(s, theta, { gran: fin, tr: 2.2 * sin(t * 57) * push, noBlink: true, up: push ? -4 : 8 + 5 * sin(t * 40), armL: push ? [62, 24, 0] : [70, 20, 0],
        face: push ? { eyes: 'wince', brows: 'angry', mouth: 'teeth', sweat: true, blush: 0.5 + 0.5 * eff } : { eyes: 'happy', brows: 'raised', mouth: 'grin' } });
      if (push) s.buff.group.position.y += 0.004 * sin(t * 57);
      granAtTable(s, { arm: fin, sip: smooth(seg(t, 1.45, 1.62)), face: t > 1.5 ? { eyes: 'closed', brows: 'raised', mouth: 'o' } : { eyes: 'happy', brows: 'neutral', mouth: 'smile' } });
    } },
  // 10 ─ she opens one eye. Flick. He goes off like a balloon.
  { id: 'flick', dur: 1.0, shots: [{ ...CAM_B, shake: 1.1, dolly: [0, 0, 0] }],
    sfx: [{ at: 0.31, file: 'audio/sfx_slam.mp3', from: 0, dur: 1.0, gain: 1.2 }, { at: 0.33, name: 'crash', gain: 0.6 }, { at: 0.5, file: 'audio/sfx_balloon_n.mp3', gain: 1.0 }],
    act(s, c) {
      const t = c.t, F = 0.3, k = seg(t, F, F + 0.06), after = t - F - 0.06, fly = seg(t, 0.52, 1.0);
      const theta = lerp(-5 + 1.6 * sin(t * 61), 88, easeIn(k)) - (after > 0 ? 6 * abs(sin(after * 26)) * Math.exp(-after * 9) : 0);
      if (!fly) {
        const hit = easeOut(k);
        buffAtTable(s, theta, { gran: true, noBlink: true, side: -30 * hit, tiltH: 22 * hit, tr: k ? 0 : 2.2 * sin(t * 57), armL: k ? [80, 70, 0] : [62, 24, 0],
          face: k ? { eyes: 'shock', brows: 'worried', mouth: 'scream' } : { eyes: 'squint', brows: 'angry', mouth: 'teeth', sweat: true, blush: 1 } });
      } else {                                           // pfffffft: up and away, spinning and shrinking
        const u = easeIn(fly);
        show(s.buff); tilt(s.buff, BUFF_AT[0] - 0.25 * fly + 0.2 * sin(fly * 9), 0.2 + 2.3 * u, BUFF_AT[1] + 0.3 * fly, 68 + 900 * fly, 40 * sin(fly * 14), 60 * fly);
        s.buff.group.scale.setScalar(1.25 * (1 - 0.25 * fly)); s.buff.pose({ arms: [40, 60 + 20 * sin(fly * 30), 0], legL: 30, legR: -30 }).expr({ eyes: 'shock', brows: 'worried', mouth: 'o' });
        puffs(s, fly, f => new V(BUFF_AT[0] - 0.25 * f + 0.2 * sin(f * 9), 0.5 + 2.3 * easeIn(f), BUFF_AT[1] + 0.3 * f));
        rig(s, 'B', 88, { Bean: false, Gran: false });
      }
      if (after > 0) { s.lib.AWTable.position.y = 0.04 * abs(sin(after * 26)) * Math.exp(-after * 8); impact(s, after, [CX, TH + 0.03, CZ + 0.2]); }
      granAtTable(s, { arm: !fly, sip: fly ? smooth(seg(t, 0.6, 0.8)) : 0, face: t < F ? { eyes: 'half', brows: 'skeptic', mouth: 'smirk', look: [-0.6, 0] } : fly ? { eyes: 'closed', brows: 'raised', mouth: 'o' } : { eyes: 'happy', brows: 'raised', mouth: 'smile' } });
    } },
  // 11 ─ round and round the living room
  { id: 'balloon', dur: 1.0, shots: [{ pos: [0.75, 1.0, 2.3], look: [0.9, 1.08, -0.6], fov: 56, focus: [0.9, 1.2, -0.3], dolly: [0, 0, 0], shake: 0.3 }],
    sfx: [{ at: 0.3, name: 'whoosh', gain: 0.4 }, { at: 0.7, name: 'whoosh', gain: 0.4 }],
    act(s, c) {
      const path = f => { const a = f * TAU * 1.35; return new V(0.9 + 0.85 * cos(a + 2.6), 1.45 + 0.5 * sin(a * 2) + 1.3 * easeIn(seg(f, 0.82, 1)), -0.1 + 0.55 * sin(a + 2.6)); };
      const f = c.u, p = path(f), sc = lerp(1.05, 0.7, f);
      show(s.buff); tilt(s.buff, p.x, p.y - 0.4, p.z, 720 * f, 70 + 30 * sin(f * 20), 200 * f); s.buff.group.scale.setScalar(sc);
      s.buff.pose({ arms: [30, 70 + 20 * sin(f * 40), 0], legL: 40 * sin(f * 40), legR: -40 * sin(f * 40) }).expr({ eyes: 'shock', brows: 'worried', mouth: 'o' });
      puffs(s, f, path, 0.03);
      show(s.dottie).at(DOT_AT[0], DOT_AT[1], -40).pose({ head: [34, 40 * sin(f * TAU * 1.35), 0], armL: [0, 12, 0], armR: [0, 12, 0] }).expr({ eyes: 'wide', brows: 'raised', mouth: 'o' });
      granCouch(s, c.T);
    } },
  // 12 ─ he lands back in his spot. Dottie is already waiting. Again? -> frame 1
  { id: 'again', dur: 1.0, music: 'pre', shots: [CAM_A],
    sfx: [{ at: 0.27, name: 'thud', gain: 0.8 }, { at: 0.3, name: 'boing', gain: 0.5 }, { at: 0.58, name: 'pop', gain: 0.6 }, { at: 0.7, name: 'creak', gain: 0.5 }],
    act(s, c) {
      const t = c.t, tau = t - 1.0;
      granCouch(s, tau);
      if (tau >= -0.42) return lockPose(s, tau);
      const drop = easeIn(seg(t, 0, 0.27)), land = seg(t, 0.27, 0.5), sq = t > 0.27 ? 1 - 0.3 * sin(land * PI) * (1 - land) : 1;
      rig(s, 'A', 7, { Bean: false, Dottie: true });
      show(s.bean).at(BEAN_AT[0], BEAN_AT[1], 70, 1.9 * (1 - drop)).pose({ squash: sq, torso: [10 * land, 0, 0], head: [-6, -30 + 30 * sin(land * 20) * (1 - land), 0], arms: [lerp(150, 10, land), 30, 0], legL: -8 * land, legR: 12 * land, auto: still })
        .expr({ eyes: land > 0.6 ? 'squint' : 'wince', brows: land > 0.6 ? 'angry' : 'worried', mouth: land > 0.6 ? 'teeth' : 'wobble' });
      show(s.dottie).at(DOT_AT[0], DOT_AT[1], -70).pose({ torso: [10, 0, 0], head: [0, 30, 0], armL: [6, 8, 0], auto: still }).expr({ eyes: 'half', brows: 'angry', mouth: 'smirk', look: [-0.6, 0] });
      wrestleArm(s, 'dottie', s.dottie, 'RigA_Dottie');
    } },
];

// a trail of shrinking white puffs behind the deflating Bean: f = progress 0..1, path(f) -> position
function puffs(s, f, path, gap = 0.03) {
  s.puffs.forEach((m, i) => { const fi = f - (i + 1) * gap; if (fi <= 0) return; const p = path(fi), age = (i + 1) / s.puffs.length;
    m.visible = true; m.position.copy(p).add(new V(0.05 * sin(i * 7.1), 0.05 * cos(i * 5.3), 0.05 * sin(i * 3.7))); m.scale.setScalar(Math.max(0.05, (1 - age) * (0.6 + 0.6 * hash(i * 1.7)))); });
}
