// INSPECTOR SQUINT, look test v1 (22 Dec 2026): ten silent seconds, one shot.  Squint studies a crumb; Memo is behind him with the jam.
// No voices, no captions, no music, so there is no script.json; timeline.json is written by hand (one beat, one shot, 300 frames).
// Render:  node tools/squint-stills.mjs out 0,75,150,225,299      node tools/render-frames.mjs squint_look --workers 2
import * as cam from '../../web/src/engine/cam.js';
import { applyFraming } from '../../web/src/engine/camera.js';
import { clayify, clay } from '../../web/src/engine/clay.js';
import { softRender } from '../../web/src/engine/accum.js';
import { SQUINT_CAST, SquintFace, MemoFace, reach, curveAt } from '../../web/src/squint-cast.js';
import { wobble, rad } from '../../web/src/engine/util.js';

export const smooth = false;                              // every key below is already eased; no extra lag filter
const T = [-1.0, 0.72, 0.35];                             // centre of the table top (world)
export const characters = SQUINT_CAST;
export const props = [{ name: 'sq', file: 'lib/prop_squint.glb' }];
export const set = { model: 'lib/set_kitchen.glb', noCast: /^(Wall_|Ceiling|Skirting|KitchenWin_|KitchenDoor_Stub|Pendant|FridgeLight|OvenGlow|Curtain|Floor)/ };
export const locations = { kitchen: { main: true, light: 'squintDusk', bounds: { x: [-2.25, 2.25], y: [0.1, 2.6], z: [-2.15, 2.6] } } };
export const defaultLoc = 'kitchen';

// ---- keys: [time, value, ease?]; min-jerk between keys, 'settle' = a small damped overshoot after the key it arrives at
const mj = u => u * u * u * (u * (6 * u - 15) + 10), cl = u => Math.min(1, Math.max(0, u));
export function key(t, ks) {
  if (t <= ks[0][0]) return ks[0][1];
  let v = ks.at(-1)[1]; for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) { const [a, x] = ks[i - 1], [b, y] = ks[i]; v = add(x, y, mj(cl((t - a) / (b - a)))); break; }
  for (let i = 1; i < ks.length; i++) { const [b, y, s] = ks[i], u = t - b; if (s && u > -0.12 && u < 1.6) { const d = sub(y, ks[i - 1][1]), w = Math.exp(-3.6 * Math.max(0, u)) * Math.sin(Math.max(0, u) * 7.5) * s; v = plus(v, d, w); } }
  return v;
}
const add = (x, y, k) => Array.isArray(x) ? x.map((a, i) => a + (y[i] - a) * k) : x + (y - x) * k, sub = (x, y) => Array.isArray(x) ? x.map((a, i) => a - y[i]) : x - y, plus = (v, d, w) => Array.isArray(v) ? v.map((a, i) => a + d[i] * w) : v + d * w;

// ---- one calm push-in, already under way at frame 1 (it started 4 s before the film does)
const A = cam.F([T[0] + 0.02, T[1] + 0.30, T[2] + 2.10], [T[0] + 0.01, T[1] + 0.132, T[2]], { fov: 28, focus: [T[0] - 0.1, T[1] + 0.2, T[2] + 0.10] });
const B = cam.F([T[0] + 0.02, T[1] + 0.30, T[2] + 1.97], [T[0] + 0.01, T[1] + 0.136, T[2]], { fov: 28, focus: [T[0] - 0.1, T[1] + 0.3, T[2] + 0.02] });
export const scene = { camera: [cam.seg('kitchen', 0, 10, cam.take(A, [{ move: 'push', to: B, at: -4, dur: 15.5, ease: 'io' }]), { subject: ['squint', 'memo'] })] };

const HIDE = /^(TableTop|TableLeg|Chair|FruitBowl|Fruit\d|Banana|Pendant|Kettle|DishTowel|CandyJar|ShelfMug0|Magnet|Calendar|KidDrawing|KitchenWin_Moon|KitchenWin_Star|SinkMat|DoorBottle|Jelly|Veg|SillLeaf|SillPot|Clock|Curtain|BreadBox|CuttingBoard|Wall_Front|Skirting_Front)/;
// teal and cream: every colour of the borrowed kitchen, and nothing in the red family
const PAINT = { kitchen_wall: '#3E7F84', kitchen_cab: '#DCCFB0', kitchen_kick: '#2C5559', KitchenDoor__paint: '#D9CBA8', trim: '#EADFC6', kitchen_ceiling: '#CFC6B2', fridge: '#D9D0B8', oven: '#D8CDB2', hood: '#D5CAAF', pot: '#D8C9A0', ovenglow: '#000000' };

export function setup(s) {
  const L = s.lib.sq, o = n => L.getObjectByName(n); s.squintTable = T;
  for (const [n, m] of s.props) if (HIDE.test(n) && m.parent) { m.visible = false; s.rest.get(m).v = false; }
  for (const [n, c] of Object.entries(PAINT)) if (s.mats[n]) s.mats[n].color.set(c);
  if (s.mats.ovenglow) s.mats.ovenglow.emissive.set('#000');
  if (s.mats.kitchen_counter) s.mats.kitchen_counter.color.set('#6f9a90');
  if (s.mats.nightsky) { s.mats.nightsky.color.set('#000'); s.mats.nightsky.emissive.set('#fff'); s.mats.nightsky.emissiveMap = duskSky(s.THREE); s.mats.nightsky.emissiveIntensity = 0.62; s.mats.nightsky.needsUpdate = true; const w = s.obj('KitchenWin_Sky'); w.geometry.computeBoundingBox(); const bb = w.geometry.boundingBox, P = w.geometry.attributes.position, uv = w.geometry.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, (P.getX(i) - bb.min.x) / (bb.max.x - bb.min.x), (P.getY(i) - bb.min.y) / (bb.max.y - bb.min.y)); }
  const put = (n, x, z, ry = 0, y = 0) => { const m = o(n); m.position.set(T[0] + x, T[1] + y, T[2] + z); m.rotation.y = rad(ry); return m; };
  put('Table', 0, -0.05); put('Lamp', -0.17, -0.60, 0, 0.575); put('Jar', 0.30, -0.36, 10); put('Mug', 0.195, 0.80, 40).traverse(x => { x.castShadow = false; }); put('Crumb', CRUMB[0], CRUMB[1], 25);
  put('JamDrop0', 0.225, -0.085); put('JamDrop1', 0.262, -0.045, 40); put('JamDrop2', 0.205, -0.030);
  s.spoon = o('Spoon'); s.drip = o('JamDrip'); s.spoon.scale.setScalar(1.12);
  s.face = { squint: new SquintFace(s.squint, { layout: SQ.layout }), memo: new MemoFace(s.memo) };
  for (const r of [s.squint.group, s.memo.group, L]) clayify(r, { clay_note: { dents: 0.0007, prints: 0.00030, colour: 0.07 }, clay_notestrip: { dents: 0.0007, prints: 0.00030, colour: 0.07 } }); 
  for (const n of ['LampBulb', 'LampShade', 'LampInner', 'LampTrim', 'LampCord']) o(n).castShadow = false;
  const jam = new Set(); for (const r of [s.memo.group, L]) r.traverse(m => { if (m.isMesh && m.material.name === 'jam') jam.add(m); });
  const jm = s.jamMat = new s.THREE.MeshStandardMaterial({ name: 'jam', color: '#cc0620', roughness: 0.24, emissive: '#5c0008', emissiveIntensity: 0.35, envMapIntensity: 1.4 }); for (const m of jam) m.material = jm;
  s.squint.headR = 0.132;                                   // the real rim radius, so the framing lint measures the lens and not a box
  softRender(s, { samples: SQ.samples, lens: 0.011, dome: { light: s.squintDome, high: '#a9ccd4', low: '#d8b98c' }, area: () => [{ light: s.key, radius: 0.16 }, { light: s.rim, radius: 0.35 }, { light: s.squintLamp, radius: 0.045 }] });
  s.key.shadow.camera.near = 0.4; s.key.shadow.mapSize.set(1536, 1536); s.rim.shadow.mapSize.set(1024, 1024);
}
// dusk outside: deep blue falling to a pale band behind two dark rooftops and a tree (out of focus, so only the shapes matter)
function duskSky(THREE) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 420; const g = c.getContext('2d'), k = g.createLinearGradient(0, 0, 0, 420);
  for (const [p, q] of [[0, '#16324f'], [0.35, '#2c5a7c'], [0.62, '#6d9db0'], [0.80, '#c9d2bd'], [1, '#e9dcae']]) k.addColorStop(p, q); g.fillStyle = k; g.fillRect(0, 0, 512, 420);
  g.filter = 'blur(5px)'; g.fillStyle = '#1d3b4b'; g.beginPath(); g.moveTo(-10, 430); g.lineTo(-10, 330); g.lineTo(70, 285); g.lineTo(150, 335); g.lineTo(190, 335); g.lineTo(190, 375); g.lineTo(300, 375); g.lineTo(300, 345); g.lineTo(385, 300); g.lineTo(470, 350); g.lineTo(530, 350); g.lineTo(530, 430); g.fill();
  for (const [x, y, r] of [[235, 345, 34], [285, 338, 40], [330, 352, 26], [262, 318, 30]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.fillStyle = '#ffd98c'; g.fillRect(60, 345, 16, 20); g.fillRect(410, 352, 16, 18);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export const SQ = globalThis.SQ ??= { samples: 16, layout: 'lens', ...Object.fromEntries([...new URLSearchParams(location.search)].filter(([k]) => ['samples', 'layout'].includes(k)).map(([k, v]) => [k, isNaN(+v) ? v : +v])) };

const CRUMB = [-0.108, 0.215], S0 = [-0.110, 0.03], M0 = [0.122, -0.27];
const at2 = (c, p, face, y = 0) => c.at(T[0] + p[0], T[2] + p[1], face, T[1] + y);

export function act(s, { T: t }) {
  const q = s.squint, m = s.memo; q.auto = { idle: 0, blink: false, talk: 0 }; m.auto = { idle: 0, blink: false, talk: 0 };
  // ---- SQUINT
  const bow = key(t, [[-0.8, 0.95], [1.2, 1.03], [3.2, 1.05], [3.55, 1.08], [4.75, 0, 0.10]]);                  // 1 = nose to the crumb, 0 = drawn up to full height
  const turn = key(t, [[6.0, 0], [6.18, 0.05], [7.25, 1, 0.07]]), headTurn = key(t, [[5.75, 0], [6.75, 1, 0.08]]), breath = Math.sin(t * 2.1) * (0.5 + 0.5 * bow);
  at2(q, S0, 3 - 38 * turn);
  q.pose({ torso: [46 * bow - 4 * (1 - bow) + breath * 0.7, 0, 0], head: [22 * bow + 5 * (1 - bow) + 5 * headTurn + breath * 0.5, -(9 * (headTurn - turn) + 9 * headTurn), key(t, [[-0.6, -5], [1.0, 6, 0.06], [1.7, 6], [2.9, -3, 0.06], [3.6, -3], [4.7, 0]]) + 3 * headTurn],
    armL: [mix(-34, -38, 1 - bow), mix(20, 26, 1 - bow), mix(0, -30, 1 - bow)], elbowL: mix(20, 60, 1 - bow), legL: -6 * bow, legR: 8 * bow, kneeL: 0, kneeR: 0 });
  reach(q, 'R', add([-0.062, 0.004, 0.080], [-0.030, 0.083, 0.062], 1 - bow), [-1, -0.7, 0]);          // hand on the knee, then on the lapel
  // ---- MEMO: caught in the middle of a step
  const down = key(t, [[4.3, 0], [5.4, 1, 0.06]]), hide = key(t, [[5.9, 0], [6.15, -0.03], [8.5, 1, 0.03]]), fr = Math.sin(t * 9.1) * 0.35 * (1 - down) + wobble(t * 0.8, 3) * 0.8;
  at2(m, M0, 14 - 14 * down, 0);
  m.pose({ torso: [2 - 3 * hide + fr * 0.4, 0, 5 * (1 - down) + fr], legR: 58 * (1 - down) - 2, kneeR: 62 * (1 - down), legL: -7 * (1 - down), kneeL: 4,
    armR: [-18, 20, 0], elbowR: 24 });
  if (down > 0) { const a0 = m.armR.quaternion.clone(), e0 = m.elbowR.quaternion.clone(); reach(m, 'R', [-0.104, -0.008, -0.045], [-1, -0.3, -0.4]); m.armR.quaternion.slerpQuaternions(a0, m.armR.quaternion.clone(), cl(down)); m.elbowR.quaternion.slerpQuaternions(e0, m.elbowR.quaternion.clone(), cl(down)); }     // the free hand goes behind him first
  // the spoon: from in front of his belly, out round the edge and behind him, where the bowl still sticks out
  const hx = curveAt([[0.072, 0.008, 0.076], [0.135, 0.004, 0.092], [0.158, 0.000, 0.010], [0.062, 0.036, -0.066]], Math.max(0, hide)), hand = reach(m, 'L', hx, [1, -0.6, mix(-0.2, -0.3, hide)]);
  m.group.updateWorldMatrix(true, true); s.spoon.position.copy(hand.getWorldPosition(new s.THREE.Vector3()));
  const lean = curveAt([[47, 0, 0], [16, 0, 0], [6, 0, 0], [-33, 0, 0]], hide)[0] + fr; s.spoon.rotation.set(rad(mix(12, -4, hide)), rad(mix(-6, 0, hide)), rad(lean), 'YXZ'); s.drip.rotation.z = -rad(lean) * 0.9;
}
const mix = (a, b, k) => a + (b - a) * k;
export const beats = [{ id: 'crumb', act, shots: [{ pos: A.pos, look: A.look }] }];

const blinkAt = (t, times) => Math.max(0, ...times.map(b => { const u = (t - b) / 0.26; return u > 0 && u < 1 ? Math.sin(Math.PI * u) : 0; }));
export function faces(s, t) {
  const swell = key(t, [[-0.4, 1.56], [1.1, 1.72, 0.08], [2.6, 1.75], [3.5, 1.75], [4.5, 1.12, 0.10]]), k = cl((swell - 1.12) / 0.60), glance = key(t, [[1.55, 0], [1.75, 1], [2.35, 1], [2.6, 0]]), sure = key(t, [[5.6, 0], [6.7, 1]]);
  const dart = [0.10 * Math.sin(t * 1.9) * k, -0.05 * Math.sin(t * 1.3) * k];
  s.face.squint.set({ swell, pupil: mix(1, 1.12, k), look: [dart[0] - 0.42 * key(t, [[5.45, 0], [5.85, 1], [7.4, 0.55]]), mix(0.06, -0.50, k) + dart[1]], lid: mix(mix(34, 14, sure), 60, k), lidTilt: mix(-6, 0, k), low: mix(56, 74, k), blink: blinkAt(t, [4.55, 8.35]),
    brow: { tilt: mix(0.10, 0.20, sure) * (1 - k), y: mix(mix(0.083, 0.087, sure), 0.113, k) }, mouth: { w: mix(mix(0.044, 0.058, sure), 0.022, k), curve: mix(mix(0.05, 0.42, sure), -0.15, k), skew: mix(0, 0.4, sure) * (1 - k), thick: mix(0.0042, 0.0046, k) } });
  const see = key(t, [[3.9, 0], [4.15, 1]]), inn = key(t, [[7.9, 0], [8.7, 1]]);
  s.face.memo.set({ look: [mix(mix(mix(-0.60, 0.05, glance), -0.62, see), 0.45, inn), mix(mix(mix(-0.30, -0.85, glance), 0.0, see), 0.55, inn)], open: mix(1.06, 1.16, see * (1 - inn)), lid: mix(mix(48, 70, see), 24, inn), low: 66, browY: mix(0.002, 0.007, see * (1 - inn)), browTilt: -0.32 * (1 - inn), blink: blinkAt(t, [2.36, 5.7, 9.2]), slide: [-0.006 * (1 - inn) + 0.004 * inn, 0], mouth: { w: mix(0.024, 0.030, inn), curve: -0.12 * (1 - inn) } });
  s.drip.scale.set(1, key(t, [[0, 0.75], [3.4, 1.15]]), 1);
}
export function beforeRender(s, info) {
  const f = globalThis.SQ_T ?? 0; faces(s, s.now);
  if (info.cam) { const drift = 0.18, c = s.camera; applyFraming(c, { ...info.cam }, 0, 0); c.position.set(info.cam.pos[0] + wobble(s.now * 1.1, 1) * 0.012 * drift, info.cam.pos[1] + wobble(s.now * 1.3, 2) * 0.010 * drift, info.cam.pos[2]); c.up.set(0, 1, 0); c.lookAt(...info.cam.look); c.updateMatrixWorld(true); }
  s.soft.focus = info.focusDist; SQ.hook?.(s, info);
}
export function base(s, c) { s.now = c.T; }
