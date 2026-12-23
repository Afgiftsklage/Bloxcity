// INSPECTOR SQUINT: "Why Does Your Cat SQUINT at You?" (pet-mystery format test, 22 Dec 2026).
// Pebble the cat slow-blinks at Squint; he reads it as a rival detective and tries to arrest her under the laundry basket;
// Wren slow-blinks at Pebble, Pebble blinks back: a slow blink is a cat's smile (Humphrey et al. 2020, Scientific Reports).
// He has been squinting at her all day, so she thinks he likes her: she lies down on him.  He blinks back. "STILL suspicious."
//   MAP: door LEFT, table back MIDDLE, Wren's stool RIGHT.  Pebble on the floor in front of the stool, Squint left of her, the basket behind him.
//   Pebble changes place only on a cut (no walk cycle): sit -> (cut) rubbing Wren's socks -> (cut) lying on Squint.
//   NOTHING IS RED in this one: there is no crime, so there is no evidence.
import * as THREE from 'three';
import * as cam from '../../web/src/engine/cam.js';
import { SQUINT2 } from '../../web/src/squint2.js';
import { FAMILY, drape } from '../../web/src/squint-family.js';
import { key, aim, eyesTo } from '../../web/src/squint-carry.js';
import { KITCHEN, kitchenLook, dressKitchen, kitchenLight, kitchenDraw } from '../../web/src/squint-kitchen.js';
import { Cat } from '../../web/src/squint-cat.js';
import { rad, blinks } from '../../web/src/engine/util.js';

const DRAFT = new URLSearchParams(globalThis.location?.search ?? '').has('draft');
if (globalThis.document) kitchenLook();
export const characters = { squint: SQUINT2, wren: FAMILY.wren3 }, props = KITCHEN.props, set = KITCHEN.set, acting = { life: 0.75, gaze: 0, spring: 1 };

// ==================================================================== the lines
export const beats = [
  { id: 'open', dur: 0.55, music: 'sneak', shots: [] },
  { id: 'squinted', line: 'L01', pad: [0.05, 0.25], min: 1.6, shots: [] },
  { id: 'nobody', line: 'L02', pad: [0.1, 0.2], shots: [] },
  { id: 'slow', dur: 1.25, sfx: [{ at: 0.15, name: 'tick', gain: 0.25 }], shots: [] },
  { id: 'again', line: 'L03', pad: [0.05, 0.25], sfx: [{ at: 0.02, name: 'sting', gain: 0.22 }], shots: [] },
  { id: 'cat', line: 'L04', pad: [0.1, 0.3], shots: [] },
  { id: 'arrest', line: 'L05', pad: [0.15, 0.3], min: 2.8, sfx: [{ at: 'w:arrest:basket', name: 'scratch', gain: 0.35 }, { at: 'w:arrest:arrest', name: 'scratch', gain: 0.3 }], shots: [] },
  { id: 'wait', line: 'L06', pad: [0.1, 0.15], shots: [] },
  { id: 'demo', dur: 1.9, music: 'stop', sfx: [{ at: 1.05, name: 'purr', gain: 0.45 }], shots: [] },
  { id: 'smile', line: 'L07', pad: [0.15, 0.6], music: 'return', sfx: [{ at: 0.1, name: 'purr', gain: 0.5 }], shots: [], cards: [{ style: 'label', text: 'Scientists tested it (2020):\ncats slow-blink back,\nthen come closer', at: 0.2, dur: 3.6, y: 27, size: 46 }] },
  { id: 'likes', line: 'L08', pad: [0.15, 0.3], shots: [] },
  { id: 'allday', line: 'L09', pad: [0.1, 0.25], shots: [] },
  { id: 'smiling', line: 'L10', pad: [0.1, 0.3], sfx: [{ at: 'w:smiling:suspect', name: 'sting', gain: 0.2 }], shots: [] },
  { id: 'flop', dur: 2.2, music: 'finale', sfx: [{ at: 0.05, name: 'thud', gain: 0.5 }, { at: 0.2, name: 'purr', gain: 0.6 }], shots: [] },
  { id: 'still', line: 'L11', pad: [0.1, 0.9], shots: [], cards: [{ style: 'end', text: 'Follow for more!', at: -1.5 }] },
];
export const music = null;

// ==================================================================== staging (metres)
const STOOL = [0.80, -0.82], SQ0 = [0.02, -0.28], CAT0 = [0.44, -0.32], BASK0 = [-0.40, -0.55], BASK1 = [-0.08, -0.42], LIE = [0.10, -0.55];
const SIT = { legL: 80, legR: 76, kneeL: 74, kneeR: 66 }, CALM = { ...SIT, torso: [10, 0, 0], armL: [30, 12, 0], armR: [30, 12, 0], elbowL: 62, elbowR: 62 };
const seat = (hip, sc) => 0.51 + 0.065 - hip * sc;
export const scene = {
  tracks: {
    squint: [
      { t: 0, at: SQ0, face: 55, pose: {} },
      { t: 'b:arrest', at: [BASK0[0] + 0.18, BASK0[1] + 0.05], snap: true, blend: 0.001, turn: 0.001, face: 60 },
      { t: 'e:arrest-0.2', at: [BASK1[0] + 0.20, BASK1[1] + 0.10], leave: 'w:arrest:basket', speed: 0.30, face: 66 },
      { t: 'b:likes', at: SQ0, snap: true, blend: 0.001, turn: 0.001, face: 55 },
    ],
    wren: [
      { t: 0, at: STOOL, y: seat(0.38, 1.40), face: -30, pose: CALM },
    ],
  },
  camera: null,
};

// ==================================================================== the camera: one line per picture
const F = (pos, look, fov = 34, focus = null) => cam.F(pos, look, { fov, focus });
const CH = [0.44, 0.34, -0.30];
const CUTS = [          // [name, from, first framing, last framing (a slow push, or null), subject]
  ['trio', 0, F([0.50, 0.66, 1.58], [0.26, 0.42, -0.48], 44, CH), F([0.48, 0.64, 1.48], [0.26, 0.40, -0.46], 44, CH), 'squint'],
  ['nobody', 'b:nobody', F([0.40, 0.50, 0.28], [0.02, 0.44, -0.28], 36, 'squint'), F([0.38, 0.50, 0.22], [0.02, 0.44, -0.28], 36, 'squint'), 'squint'],
  ['blinkcu', 'b:slow', F([0.06, 0.38, 0.22], [0.42, 0.30, -0.32], 34, CH), F([0.08, 0.38, 0.16], [0.42, 0.30, -0.32], 34, CH), null],
  ['again', 'b:again', F([0.36, 0.48, 0.18], [0.02, 0.44, -0.28], 32, 'squint'), F([0.34, 0.48, 0.12], [0.02, 0.44, -0.28], 32, 'squint'), 'squint'],
  ['wren', 'b:cat', F([0.40, 1.00, -0.18], [0.80, 0.88, -0.82], 36, 'wren'), F([0.42, 1.00, -0.22], [0.80, 0.88, -0.82], 36, 'wren'), 'wren'],
  ['basket', 'b:arrest', F([-0.05, 0.66, 1.30], [0.05, 0.26, -0.40], 42, 'squint'), F([0.00, 0.62, 1.20], [0.08, 0.26, -0.38], 42, 'squint'), 'squint'],
  ['wait', 'b:wait', F([0.40, 1.00, -0.18], [0.80, 0.88, -0.82], 36, 'wren'), null, 'wren'],
  ['demo', 'b:demo', F([0.22, 0.78, 0.75], [0.62, 0.55, -0.62], 38, CH), F([0.24, 0.76, 0.68], [0.62, 0.53, -0.62], 38, CH), null],
  ['rub', 'b:smile', F([0.02, 0.52, 0.80], [0.56, 0.28, -0.58], 36, [0.56, 0.22, -0.56]), F([0.04, 0.52, 0.72], [0.56, 0.28, -0.58], 36, [0.56, 0.22, -0.56]), null],
  ['likes', 'b:likes', F([0.40, 0.50, 0.28], [0.02, 0.44, -0.28], 36, 'squint'), null, 'squint'],
  ['allday', 'b:allday', F([0.40, 1.00, -0.18], [0.80, 0.88, -0.82], 36, 'wren'), null, 'wren'],
  ['smiling', 'b:smiling', F([0.34, 0.48, 0.14], [0.02, 0.44, -0.28], 30, 'squint'), F([0.32, 0.48, 0.10], [0.02, 0.44, -0.28], 30, 'squint'), 'squint'],
  ['flop', 'b:flop', F([0.20, 0.27, 0.42], [0.17, 0.20, -0.24], 36, [0.17, 0.22, -0.2]), F([0.20, 0.27, 0.36], [0.17, 0.20, -0.24], 36, [0.17, 0.22, -0.2]), null],
  ['still', 'b:still', F([0.17, 0.21, 0.34], [0.16, 0.14, -0.22], 36, [0.16, 0.22, -0.2]), F([0.17, 0.21, 0.29], [0.16, 0.14, -0.22], 36, [0.16, 0.22, -0.2]), null],
];
scene.camera = CUTS.map(([name, a, p, q, subject], i) => { const b = CUTS[i + 1]?.[1] ?? 'end'; return cam.seg('kitchen', a, b, cam.take(p, q ? [{ move: 'push', to: q, at: a, end: b === 'end' ? 'e:still' : b, ease: 'out' }] : []), { subject, name, cut: true }); });

export function setup(s) {
  dressKitchen(s, { looks: { wren: 'wren3' }, table: [-0.24, -0.15], put: { Toast: false, Stool: [...STOOL, 12], Stool2: [1.46, -1.20, 40], PopBowl: false, Bucket: [1.05, -1.40, 0, 0, 0.95], Mop: false, JamJar: false, Knife: false } });
  for (const n of ['ToastJam', 'JarJam', 'KnifeJam']) { const m = s.thing(n); if (m) m.visible = false; }
  if (DRAFT) s.sq.bg.setSize(135, 240);
  for (const ch of [s.wren, s.squint]) ch.group.traverse(o => { if (o.isMesh) o.frustumCulled = false; });          // her hair was culled when the top of her head left the frame
  s.cat = new Cat(s, { at: [CAT0[0], 0, CAT0[1]], face: -55 });
  const b = s.basket = s.thing('Basket'); b.visible = true; b.traverse(o => { if (/^Laundry/.test(o.name)) o.visible = false; });
  s.mop = s.thing('Mop'); if (s.mop) s.mop.visible = false;
  s.subjects = { pebble: () => s.cat.headWorld().toArray() };
}
export function base(s, c) { s.c = c; s.now = c.T; s.M ??= marks(c.tm); kitchenLight(s, { at: [0.30, 0.40, -0.30] }); }

// ==================================================================== the performance
const V = THREE.Vector3, E = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(x), rad(y), rad(z), 'YXZ')), QI = new THREE.Quaternion(), sat = x => Math.min(1, Math.max(0, x)), mix = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), sm = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export function marks(w) {
  return { squinted: w('b:squinted'), sq1: w('w:squinted:squinted'), nobody: w('b:nobody'), me: w('w:nobody:me'), slow: w('b:slow'), again: w('b:again'), det: w('w:again:detective'), cat: w('b:cat'), arrest: w('b:arrest'), basket: w('w:arrest:basket'), arr: w('w:arrest:arrest'), wait: w('b:wait'), watch: w('w:wait:watch'), demo: w('b:demo'), smile: w('b:smile'), likes: w('b:likes'), allday: w('b:allday'), smiling: w('b:smiling'), suspect: w('w:smiling:suspect'), flop: w('b:flop'), still: w('b:still'), end: w('e:still') };
}
const world = o => o.getWorldPosition(new V()).toArray();
const slowBlink = (t, a, hold = 0.55) => sm(a, a + 0.38, t) * (1 - sm(a + 0.38 + hold, a + 0.38 + hold + 0.42, t));          // half-shut, hold, open: about 1.3 s

export function afterActing(s, t) { s.now = t; const M = s.M; if (!M) return; catAct(s, t, M); wrenAct(s, t, M); squintAct(s, t, M); things(s, t, M); }

function things(s, t, M) {
  const b = s.basket, push = sm(M.basket - 0.1, M.wait + 0.1, t), p = mix3([BASK0[0], 0, BASK0[1]], [BASK1[0], 0, BASK1[1]], push * 0.85 + 0.15 * sm(M.arrest, M.wait, t) * 0);
  b.position.set(p[0], 0.0, p[2]); b.rotation.set(Math.PI, rad(20), 0); b.position.y = 0.33; b.visible = t < M.flop;          // upside down: the rim on the floor
}

// ==================================================================== Pebble
function catAct(s, t, M) {
  const c = s.cat, sq = world(s.squint.group.getObjectByName('Lens')), toW = [STOOL[0] - 0.05, 0.95, STOOL[1]];
  const yawTo = (p, at, face) => { const d = [p[0] - at[0], p[2] - at[2]]; return ((Math.atan2(d[0], d[1]) * 180 / Math.PI - face + 540) % 360) - 180; };
  if (t < M.smile) {           // sitting in front of the stool: first at Wren, then at Squint
    const at = [CAT0[0], 0, CAT0[1]], face = -55, wy = yawTo(toW, at, face), sy = yawTo(sq, at, face);
    const toSq = key(t, [[0, 0], [0.30, 1], [M.demo + 0.1, 1], [M.demo + 0.45, 0]]), up = key(t, [[0, -34], [0.30, -2], [M.demo + 0.1, -2], [M.demo + 0.45, -34]]);
    const bl = Math.max(slowBlink(t, -0.55, 0.45), slowBlink(t, 0.40, 0.60), slowBlink(t, M.slow + 0.05, 0.80), slowBlink(t, M.demo + 0.85, 0.55));
    const open = 1 + 0.6 * sm(M.arrest + 0.2, M.arrest + 0.5, t) * (1 - sm(M.wait, M.wait + 0.4, t));
    c.update({ at, face, sit: 1, head: [mix(wy * 0.9, Math.max(-80, Math.min(80, sy)), toSq), up, 6 * Math.sin(t * 0.7)], blink: bl, open, look: [0, 0], tail: 0.6 + 0.6 * (open - 1), purr: sm(M.demo + 1.0, M.demo + 1.4, t), t });
  } else if (t < M.flop) {     // rubbing her head along Wren's socks
    const at = [0.50, 0, -0.52], face = 90, rub = 0.5 + 0.5 * Math.sin((t - M.smile) * 3.2);
    c.update({ at, face, sit: 0, stand: 1, head: [-18 + 10 * rub, 8, 0], blink: 0.55 + 0.25 * rub, rub, tail: 1.2, purr: 1, t });
  } else {                     // lying on Squint
    const at = [LIE[0] + 0.15, 0.06, LIE[1] + 0.14], face = -6, bl = Math.max(slowBlink(t, M.flop + 0.35, 0.5), slowBlink(t, M.end - 0.25, 1));
    c.update({ at, face, sit: 0, lie: 1, head: [-12, -6, 16], blink: bl, tail: 0.8, purr: 1, t });
  }
}

// ==================================================================== Wren (on the stool all through)
const WREN = {
  deadpan: { lid: [30, 30], low: 58, lidT: -4, browY: [0.02, 0.08], browT: [-0.04, -0.04], mouth: { w: 0.42, c: -0.02, s: 0.02, x: 0 } },
  fond: { lid: [26, 28], low: 36, lidT: -3, browY: [0.10, 0.22], browT: [0.06, 0.06], mouth: { w: 0.48, c: 0.14, s: 0.06, x: 0 } },
  flat: { lid: [20, 24], low: 56, lidT: -4, browY: [-0.10, 0.02], browT: [-0.06, -0.06], mouth: { w: 0.40, c: -0.07, s: 0, x: 0 } },
  brow: { lid: [26, 34], low: 56, lidT: -4, browY: [-0.06, 0.52], browT: [-0.06, 0.04], mouth: { w: 0.38, c: -0.03, s: 0.06, x: 0 } },
  set: { lid: [26, 26], low: 54, lidT: -4, browY: [-0.18, -0.18], browT: [-0.12, -0.10], mouth: { w: 0.36, c: -0.06, s: 0, x: 0 } },
};
const flatF = f => [...f.lid, f.low, f.lidT, ...f.browY, ...f.browT, f.mouth.w, f.mouth.c, f.mouth.s, f.mouth.x], unF = v => ({ lid: [v[0], v[1]], low: v[2], lidT: v[3], browY: [v[4], v[5]], browT: [v[6], v[7]], mouth: { w: v[8], c: v[9], s: v[10], x: v[11] } });
function faceAt(t, ks, SETS) { let v = flatF(SETS[ks[0][1]]); for (let i = 1; i < ks.length; i++) { const k = sm(ks[i][0], ks[i][0] + 0.22, t); if (k > 0) v = mix3(v, flatF(SETS[ks[i][1]]), k); } return unF(v); }
function speak(s, n, t) { const T = globalThis.BT?.timeline ?? s.tl, a = T?.mouth[n]; if (!a) return 0; const f = t * T.fps - 0.5, i = Math.floor(f), g = j => a[Math.min(a.length - 1, Math.max(0, j))] ?? 0; return mix(g(i), g(i + 1), f - i) * 0.7 + 0.15 * (g(i - 1) + g(i + 2)); }
function talk(f, lv, t) { if (lv < 0.05) return; const o = Math.min(1, lv * 1.5); f.mouth.open = 0.17 * o; f.mouth.w *= 1 + 0.12 * Math.sin(t * 17) * o; f.mouth.teeth = 0.30; f.browY = f.browY.map(x => x + 0.16 * o); }
const lookPath = (t, ks, P) => { let v = P[ks[0][1]]; for (let i = 1; i < ks.length; i++) { const k = sm(ks[i][0], ks[i][0] + 0.28, t); if (k > 0) v = mix3(v, P[ks[i][1]], k); } return v; };
function wrenAct(s, t, M) {
  const w = s.wren; drape(w);
  const pts = { cat: s.cat.headWorld().toArray(), sq: world(s.squint.group.getObjectByName('Lens')), you: [0.0, 0.9, 2.0], feet: [STOOL[0] - 0.22, 0.12, STOOL[1] + 0.25] };
  const lk = u => lookPath(t + u, [[-9, 'cat'], [M.nobody, 'sq'], [M.cat + 0.5, 'sq'], [M.wait, 'cat'], [M.smile, 'feet'], [M.likes + 0.2, 'sq'], [M.allday + 0.9, 'you'], [M.smiling, 'sq']], pts);
  aim(w, lk(-0.05), { w: 0.78, yaw: 72, pitch: 22, tilt: key(t, [[0, 6], [M.cat, 0], [M.wait, 6], [M.smile, 4], [M.allday, 0]]) });
  const e = eyesTo(w, lk(0.08)), f = faceAt(t, [[0, 'fond'], [M.nobody, 'deadpan'], [M.cat, 'flat'], [M.arrest + 0.3, 'brow'], [M.wait, 'set'], [M.demo + 0.2, 'fond'], [M.likes, 'deadpan'], [M.allday, 'flat'], [M.smiling + 0.3, 'brow']], WREN);
  f.look = [e[0], e[1]]; talk(f, speak(s, 'wren', t), t);
  const slow = Math.max(slowBlink(t, -0.95, 0.45), slowBlink(t, M.demo + 0.15, 0.6)) * 0.72;
  w.face.shape(f, Math.max(slow, slow > 0.05 ? 0 : blinks(t, 0.37, 2.6)));
}

// ==================================================================== Squint
const SQ = {          // swell lid lidTilt low pupil | brow y tilt | mouth w curve
  keen: [1.45, 62, -4, 74, 0.92, 0.160, -0.10, 0.108, 0.10], alarm: [1.62, 74, 0, 80, 0.78, 0.176, -0.06, 0.096, -0.34], huge: [1.85, 70, 0, 76, 1.16, 0.190, -0.06, 0.084, -0.10],
  proud: [1.24, 22, -10, 56, 1.05, 0.130, -0.12, 0.120, 0.28], cross: [1.34, 34, 10, 64, 0.96, 0.124, 0.16, 0.112, -0.30], study: [1.50, 60, -2, 72, 0.95, 0.158, 0.06, 0.092, -0.12], blank: [1.18, 34, 0, 62, 0.95, 0.120, 0, 0.094, -0.04],
  squint: [1.30, -6, -8, 40, 0.9, 0.110, -0.20, 0.100, -0.10],
};
function squintAct(s, t, M) {
  const q = s.squint; q.group.updateWorldMatrix(true, true);
  if (t >= M.flop) {           // flat on his back under the cat, lens up and turned to us
    q.group.position.set(LIE[0], 0.05, LIE[1]); q.group.quaternion.copy(E(90, 0, 0));
    for (const S of ['L', 'R']) { const m = S === 'L' ? 1 : -1; q['arm' + S].quaternion.copy(E(-10, 0, m * 70)); q['elbow' + S].quaternion.copy(E(-20, 0, 0)); q['leg' + S].quaternion.copy(E(-8, 0, m * 6)); q['knee' + S].quaternion.copy(E(10, 0, 0)); }
    q.head.quaternion.copy(E(-80, 0, 6)); q.group.updateWorldMatrix(true, true);
  } else {
    const cat = s.cat.headWorld().toArray(), lens = world(q.group.getObjectByName('Lens')); let yawC;
    const yaw = Math.atan2(cat[0] - lens[0], cat[2] - lens[2]) * 180 / Math.PI, up = Math.atan2(cat[1] - lens[1], Math.hypot(cat[0] - lens[0], cat[2] - lens[2])) * 180 / Math.PI;
    const youY = 20; yawC = mix(yaw, 0, 0.42); const h = key(t, [[0, [yawC, up]], [M.nobody + 0.1, [mix(yaw, youY, 0.6), 4]], [M.slow, [yawC, up]], [M.cat, [yawC - 20, 24]], [M.arrest + 0.2, [yawC, up]], [M.wait, [yawC - 15, 22]], [M.demo + 0.4, [yawC - 5, 12]], [M.likes, [mix(yaw, youY, 0.5), 6]], [M.allday, [yawC - 20, 22]], [M.smiling, [youY, 4]]]);
    const by = new THREE.Euler().setFromQuaternion(q.group.quaternion, 'YXZ').y * 180 / Math.PI, hy = Math.max(-80, Math.min(80, ((h[0] - by + 540) % 360) - 180));
    q.head.quaternion.copy(E(-h[1], hy, 0)).multiply(QI.clone().identity().slerp(q.head.quaternion, 0.18));
    const on = (a, b, r = 0.14) => sm(a - r, a, t) * (1 - sm(b, b + r, t)), arm = (S, a, k) => { if (k <= 0) return; const m = S === 'L' ? 1 : -1; q['arm' + S].quaternion.slerp(E(-a[0], 0, m * a[1]), k); q['elbow' + S].quaternion.slerp(E(-a[3], 0, 0), k); };
    arm('R', [70, 20, 0, 10], on(M.sq1 - 0.1, M.nobody - 0.1)); arm('L', [-10, 40, 0, 88], on(M.me - 0.2, M.me + 0.6)); arm('R', [80, 14, 0, 8], on(M.det - 0.2, M.cat));
    for (const S of ['L', 'R']) arm(S, [70, 30, 0, 30], on(M.basket - 0.1, M.wait + 0.1));          // pushing the basket
    for (const S of ['L', 'R']) arm(S, [20, 60, 0, 80], on(M.smiling + 0.05, M.flop - 0.05));
    q.group.updateWorldMatrix(true, true);
  }
}
function squintFace(s, t, M) {
  const ks = [[0, 'keen'], [0.45, 'alarm'], [M.nobody, 'cross'], [M.slow + 0.1, 'study'], [M.again, 'huge'], [M.cat + 0.2, 'keen'], [M.arrest, 'proud'], [M.wait, 'blank'], [M.demo + 0.3, 'study'], [M.likes, 'huge'], [M.allday + 0.3, 'blank'], [M.smiling, 'alarm'], [M.flop, 'blank'], [M.flop + 0.6, 'squint'], [M.still, 'cross']];
  let v = SQ[ks[0][1]]; for (let i = 1; i < ks.length; i++) { const u = t - ks[i][0], k = sm(0, 0.20, u); if (u > 0) v = mix3(v, SQ[ks[i][1]], k); }
  const lv = speak(s, 'squint', t), cat = s.cat.headWorld(), lens = s.squint.group.getObjectByName('Lens'), l = lens.worldToLocal(cat.clone()), look = [Math.max(-0.7, Math.min(0.7, Math.atan2(l.x, l.z) * 1.2)), Math.max(-0.7, Math.min(0.7, Math.atan2(l.y, Math.hypot(l.x, l.z)) * 1.2))];
  const back = slowBlink(t, M.flop + 1.15, 0.5);          // he blinks back, slowly
  s.sq.update({ swell: v[0], lid: v[1], lidTilt: v[2], low: v[3], pupil: v[4], look, gaze: 0, ownBlinks: true, blink: Math.max(back * 0.85, v[0] > 1.55 || t > M.flop ? 0 : blinks(t, 0.19, 2.4)), brow: { y: v[5] + 0.010 * lv, tilt: v[6], curve: -0.26, thick: 0.0182 }, mouth: { w: v[7] * (1 + 0.10 * Math.sin(t * 19) * lv), open: 0.004 + 0.046 * Math.min(1, lv * 1.35), curve: v[8], tilt: 0.05 * Math.sin(t * 2.1) } });
}

export function beforeRender(s, info) {
  squintFace(s, s.now, s.M);
  kitchenDraw(s, info, { draft: DRAFT });
}
