// INSPECTOR SQUINT, pilot 3: "When a Little Kid Won't Stop Asking WHY" (staged 22 Dec 2026 on ESTIMATED line lengths: tools/estimate-voices.mjs; silent draft).
// Squint is face-first in Bo's birthday cake and blames spotless Bo. Every WHY puts more of Squint in the cake, until the hole is his own shape, and the seats swap.
//   MAP (side-on, never changes): Bo's LOW chair LEFT, table with one wide tray cake in the MIDDLE, the TALL stool RIGHT, window with a pale moon behind. +z is toward us.
//   ONLY THE JAM IS RED: the cake's jam, the jam that comes off on Squint, the red view through his lens.
//   Uses the look fix (22 Dec): Squint's one-finger point; a point's target is always in the same picture.
//   Bo is not built yet as his own puppet: for the draft he is the third Wren model (short crop, ears out) at a six-year-old's size, with a party hat and napkin.
import * as THREE from 'three';
import * as cam from '../../web/src/engine/cam.js';
import { SQUINT2 } from '../../web/src/squint2.js';
import { grab, drape, soften } from '../../web/src/squint-family.js';
import { key, aim, eyesTo } from '../../web/src/squint-carry.js';
import { KITCHEN, kitchenLook, dressKitchen, kitchenLight, kitchenDraw } from '../../web/src/squint-kitchen.js';
import { GAIT } from '../../web/src/engine/tracks.js';
import { rad, blinks } from '../../web/src/engine/util.js';

const DRAFT = new URLSearchParams(globalThis.location?.search ?? '').has('draft');
if (globalThis.document) kitchenLook();
GAIT.scamper = { name: 'run', speed: 0.62, amp: 44, step: 0.33 }; GAIT.totter = { name: 'walk', speed: 0.42, amp: 30, step: 0.22 };
const BO = { model: 'lib/char_wren2_c', scale: 1.05, skin: '#C9A06A', leg: 0.398, height: 0.87, head: { type: 'box', w: 0.128, h: 0.165, d: 0.128 } };
export const characters = { squint: SQUINT2, bo: BO }, props = KITCHEN.props, set = KITCHEN.set, acting = { life: 0.75, gaze: 0, spring: 1 };

// ==================================================================== the lines
export const beats = [
  { id: 'pop', dur: 0.5, music: 'sneak', sfx: [{ at: 0.04, name: 'squish', gain: 0.3 }, { at: 0.2, name: 'squish', gain: 0.3 }, { at: 0.37, name: 'pop', gain: 0.6 }], shots: [] },
  { id: 'smash', line: 'L01', pad: [0.05, 0.2], min: 2.4, shots: [] },
  { id: 'nocake', line: 'L02', pad: [0.15, 0.2], min: 2.6, sfx: [{ at: 'w:nocake:cake', name: 'whoosh', gain: 0.3 }], shots: [] },
  { id: 'why1', line: 'L03', pad: [0.2, 0.3], min: 1.3, music: 'stop', shots: [] },
  { id: 'covered', line: 'L04', pad: [0.1, 0.5], min: 3.0, sfx: [{ at: 'w:covered:covered', name: 'squish', gain: 0.6 }], shots: [] },
  { id: 'sticky', line: 'L05', pad: [0.35, 0.3], min: 2.0, sfx: [{ at: 'b:sticky+0.12', name: 'thud', gain: 0.4 }], shots: [] },
  { id: 'moon', line: 'L06', pad: [0.35, 1.7], min: 3.8, sfx: [{ at: 'w:moon:moon', name: 'squish', gain: 0.6 }], shots: [] },
  { id: 'why2', line: 'L07', pad: [0.15, 0.3], min: 1.3, shots: [] },
  { id: 'close', line: 'L08', pad: [0.1, 1.0], min: 4.6, music: 'chase', sfx: [{ at: 'w:close:this+0.15', name: 'squish', gain: 0.9 }, { at: 'w:close:this+0.15', name: 'thud', gain: 0.4 }, { at: 'e:close-0.25', name: 'pop', gain: 0.6 }], shots: [] },
  { id: 'why3', line: 'L09', pad: [0.6, 0.6], min: 2.6, music: 'stop', shots: [] },
  { id: 'det', line: 'L10', pad: [0.1, 1.2], min: 2.9, sfx: [{ at: 'w:det:detective+0.35', name: 'whoosh', gain: 0.4 }, { at: 'w:det:detective+0.55', name: 'squish', gain: 1.0 }], shots: [] },
  { id: 'still', line: 'L11', pad: [0.5, 1.4], min: 3.0, music: 'return', sfx: [{ at: 'w:still:still+0.3', name: 'cloth', gain: 0.5 }], shots: [] },
  { id: 'face', line: 'L12', pad: [0.25, 0.5], min: 2.2, shots: [] },
  { id: 'flip', line: 'L13', pad: [0.1, 1.1], min: 2.8, sfx: [{ at: 'w:flip:cake', name: 'whoosh', gain: 0.3 }], shots: [] },
  { id: 'why4', line: 'L14', pad: [0.2, 0.3], min: 1.3, music: 'finale', shots: [] },
  { id: 'so', line: 'L15', pad: [0.1, 0.55], sfx: [{ at: 'w:so:so', name: 'squish', gain: 0.4 }], shots: [], cards: [{ style: 'end', text: 'Follow for more!', at: -1.2 }] },
];

// ==================================================================== staging (metres)
const K = 0.46, TOP = 0.668, SEAT_T = 0.61, SEAT_L = 0.30;          // table top (with cloth), tall stool top, low chair seat
const CAKE = { x: 0.41, z: -0.96, w: 0.56, d: 0.30, h: 0.085 }, CTOP = TOP + CAKE.h, STRIP = -0.71;
const STOOL = [0.97, -0.88], CHAIR = [-0.46, -0.90], PLATE = [-0.13, -0.82];
const HOLE_A = 0.53, HOLE_B = 0.41;          // world x of the round holes (A nearest the stool)
const STAND = [0.86, -0.88], END = [-0.10, STRIP], NEAR_STOOL = [0.72, STRIP];
const SIT = { legL: 84, legR: 84, kneeL: 84, kneeR: 84, torso: [4, 0, 0], armL: [30, 10, 0], armR: [30, 10, 0], elbowL: 60, elbowR: 60 };
const STILL = { torso: [0, 0, 0], armL: [0, 16, 0], armR: [0, 16, 0], elbowL: 20, elbowR: 20 };
const STRUT = { torso: [-7, 0, 0], armL: [-14, 20, 0], armR: [-14, 20, 0], elbowL: 48, elbowR: 48 };
const seat = (top, sc) => top + 0.065 - 0.38 * sc;          // how high a Wren-model figure stands so that its hips are on a seat

export const scene = {
  tracks: {
    squint: [
      { t: 0, at: STAND, y: SEAT_T, face: -90, pose: STILL, gait: 'scamper', swing: 0.7 },
      { t: 'e:nocake-0.8', at: END, y: TOP, via: [[0.78, -0.76], [0.66, STRIP]], leave: 'e:smash-0.5', speed: 0.6, face: -90, pose: STRUT, swing: 0.2 },
      { t: 'b:why1', face: -100, pose: STILL },
      { t: 'w:moon:moon-0.25', face: 180, turn: 0.30 },
      { t: 'e:moon', at: STAND, y: SEAT_T, via: [[0.40, STRIP], NEAR_STOOL, [0.80, -0.78]], leave: 'e:moon-1.55', speed: 0.8, face: -90, pose: STRUT, swing: 0.2 },
      { t: 'b:why2', pose: STILL },
      { t: 'e:why3-0.15', at: END, y: TOP, via: [[0.78, -0.76], [0.66, STRIP]], leave: 'b:why3+0.05', gait: 'totter', speed: 0.42, face: -90, pose: STILL, swing: 1.6 },
      { t: 'w:det:detective-0.3', face: 0, turn: 0.35 },
      { t: 'b:still+0.35', at: NEAR_STOOL, y: TOP, snap: true, blend: 0.001, turn: 0.001, face: 90, pose: STILL },
      { t: 'b:face+0.45', at: [HOLE_A + 0.02, -0.77], speed: 0.6, leave: 'b:face', face: 180, pose: STILL },
      { t: 'w:flip:cake+0.1', face: 120, turn: 0.25 },
      { t: 'e:flip-0.35', at: [-0.12, STRIP], leave: 'w:flip:cake+0.2', speed: 0.9, gait: 'scamper', face: 120, turn: 0.001, swing: 0.8 },
      { t: 'e:flip-0.05', at: [CHAIR[0] + 0.06, CHAIR[1] + 0.06], y: SEAT_L + 0.035, snap: true, blend: 0.001, turn: 0.001, face: 90, pose: STILL },
    ],
    bo: [
      { t: 0, at: CHAIR, y: seat(SEAT_L, BO.scale), face: 90, pose: SIT },
      { t: 'w:close:this', pose: SIT },
      { t: 'e:close-0.1', at: [-0.38, -1.42], y: 0, via: [[-0.62, -1.18]], leave: 'w:close:this', speed: 0.9, gait: 'walk', pose: {}, blend: 0.25 },
      { t: 'b:why3+0.75', at: [1.12, -1.28], via: [[0.5, -1.46]], speed: 1.6, gait: 'walk', pose: {} },
      { t: 'b:why3+1.85', at: [STOOL[0] + 0.03, STOOL[1] + 0.02], y: seat(SEAT_T, BO.scale), speed: 0.6, face: -90, pose: SIT, blend: 0.4, turn: 0.4 },
      { t: 'b:det', face: -100, pose: SIT },
    ],
  },
  camera: null,
};

// ==================================================================== the camera: one line per picture
const F = (pos, look, fov = 34, focus = null) => cam.F(pos, look, { fov, focus });
const CX = 0.30, CZ = -0.86;
const A = (pos, look, fov = 36, focus = null) => F(pos, look, fov, focus);
const CUTS = [          // [name, from, first framing, last framing (a slow push, or null), subject].  Squint's lens is ~0.40 m above his feet; Bo's head ~0.85 seated low, ~1.15 on the stool
  ['open', 0, A([0.30, 1.16, -0.38], [0.70, 0.82, -0.92], 40, [0.6, 0.85, -0.9]), A([0.31, 1.15, -0.41], [0.70, 0.82, -0.92], 40, [0.6, 0.85, -0.9]), 'squint'],
  ['blame', 'w:smash:you', A([1.36, 1.42, -0.66], [0.10, 0.72, -0.92], 46, [0.8, 1.0, -0.88]), null, 'squint'],
  ['bo', 'w:smash:birthday', A([0.24, 0.98, -0.48], [-0.46, 0.64, -0.90], 36, 'bo'), A([0.21, 0.98, -0.50], [-0.46, 0.64, -0.90], 36, 'bo'), 'bo'],
  ['hop', 'b:nocake', A([-0.45, 1.20, 0.30], [0.25, 0.95, -0.75], 46, [0.3, 1.0, -0.72]), null, 'squint'],
  ['take', 'e:nocake-1.0', A([-0.78, 1.26, -0.42], [-0.15, 1.00, -0.72], 44, 'squint'), A([-0.76, 1.26, -0.45], [-0.15, 1.00, -0.72], 44, 'squint'), 'squint'],
  ['why1', 'b:why1', A([-0.16, 0.96, -0.30], [-0.46, 0.60, -0.92], 40, 'bo'), A([-0.17, 0.96, -0.33], [-0.46, 0.60, -0.92], 40, 'bo'), 'bo'],
  ['pov1', 'w:covered:covered-0.1', 'POV', null, null],
  ['drip', 'w:covered:jam', A([-0.56, 1.28, -0.24], [-0.10, 1.12, -0.72], 34, 'squint'), A([-0.54, 1.28, -0.28], [-0.10, 1.12, -0.72], 34, 'squint'), 'squint'],
  ['palms', 'b:sticky', A([-0.10, 1.10, -0.20], [-0.40, 0.62, -0.84], 42, 'bo'), A([-0.11, 1.08, -0.24], [-0.40, 0.62, -0.84], 42, 'bo'), 'bo'],
  ['spin', 'b:moon', A([-0.10, 1.30, -0.06], [-0.10, 1.00, -0.76], 44, 'squint'), null, 'squint'],
  ['pov2', 'w:moon:moon-0.1', 'POV', null, null],
  ['moon', 'w:moon:moon+0.75', A([0.20, 1.02, -0.40], [0.72, 1.40, -2.25], 30, [0.7, 1.4, -2.2]), null, null],
  ['back', 'e:moon-1.30', A([0.45, 1.18, 0.58], [0.50, 0.92, -0.85], 44, [0.6, 1.0, -0.8]), null, 'squint'],
  ['why2', 'b:why2', A([0.10, 1.14, -0.20], [-0.28, 0.66, -0.92], 46, 'bo'), null, 'bo'],
  ['lean', 'b:close', A([0.30, 1.28, -0.28], [0.80, 1.04, -0.90], 40, 'squint'), A([0.31, 1.27, -0.32], [0.80, 1.04, -0.90], 40, 'squint'), 'squint'],
  ['splat', 'w:close:this', A([0.48, 1.16, 0.34], [0.60, 0.70, -0.92], 42, [0.62, 0.85, -0.92]), null, 'squint'],
  ['two', 'e:close-0.45', A([0.48, 1.48, -0.42], [0.52, 0.74, -0.96], 38, [0.55, 0.76, -0.96]), null, 'squint'],
  ['climb', 'b:why3', A([0.35, 1.18, 0.98], [0.35, 0.90, -0.90], 48, [0.4, 0.9, -0.8]), A([0.35, 1.17, 0.92], [0.35, 0.90, -0.90], 48, [0.4, 0.9, -0.8]), 'bo'],
  ['arms', 'b:det', A([-0.10, 1.30, 0.20], [-0.10, 1.04, -0.72], 46, 'squint'), null, 'squint'],
  ['gone', 'w:det:detective+0.5', A([0.40, 1.32, -0.30], [0.42, 0.76, -0.94], 42, [0.45, 0.76, -0.94]), null, null],
  ['scrub', 'b:still', A([0.66, 1.40, 0.30], [0.84, 1.00, -0.84], 44, 'squint'), A([0.66, 1.39, 0.25], [0.84, 1.00, -0.84], 44, 'squint'), 'bo'],
  ['pov3', 'e:still-0.95', 'POV', null, null],
  ['fit', 'b:face', A([0.40, 1.22, -0.34], [0.60, 0.86, -0.92], 40, [0.6, 0.8, -0.94]), A([0.41, 1.20, -0.38], [0.60, 0.86, -0.92], 40, [0.6, 0.8, -0.94]), 'squint'],
  ['flip', 'b:flip', A([0.30, 1.36, -0.02], [0.78, 0.96, -0.86], 48, 'bo'), null, 'bo'],
  ['plop', 'w:flip:cake+0.35', A([0.05, 1.12, 0.78], [0.05, 0.84, -0.88], 46, [0, 0.8, -0.8]), null, 'squint'],
  ['why4', 'b:why4', A([0.12, 1.02, -0.32], [-0.40, 0.74, -0.86], 44, 'squint'), A([0.10, 1.02, -0.35], [-0.40, 0.74, -0.86], 44, 'squint'), 'squint'],
  ['so', 'b:so', A([-1.30, 1.38, -0.02], [0.45, 0.80, -0.92], 50, [0.3, 0.9, -0.9]), A([-1.26, 1.37, -0.05], [0.45, 0.80, -0.92], 50, [0.3, 0.9, -0.9]), 'bo'],
];
const POV = name => ['pov1', 'pov2', 'pov3'].includes(name);
scene.camera = CUTS.map(([name, a, p, q, subject], i) => { const b = CUTS[i + 1]?.[1] ?? 'end'; if (typeof p === 'string') p = F([0, 0.9, 0], [0, 0.8, -1], 40); return cam.seg('kitchen', a, b, cam.take(p, q ? [{ move: 'push', to: q, at: a, end: b === 'end' ? 'e:so' : b, ease: 'out' }] : []), { subject, name, cut: true }); });

// ==================================================================== props, light
const V = THREE.Vector3, E = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(x), rad(y), rad(z), 'YXZ')), sat = x => Math.min(1, Math.max(0, x)), mix = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), sm = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const BERRY = '#b3122b', CRUMB = '#a8743f', ICING = '#f4ead6';
const clayMat = (name, color, rough = 0.85) => new THREE.MeshStandardMaterial({ name, color, roughness: rough });

// the cake's top: cream icing, a red jam layer, and the holes his face (and then all of him) leave.  Drawn once per state.
function cakeTop(state) {
  const W = 1024, H = Math.round(1024 * CAKE.d / CAKE.w), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), px = W / CAKE.w;
  const X = wx => (wx - (CAKE.x - CAKE.w / 2)) * px, Z = dz => H / 2 + dz * px;          // world x -> canvas x; z offset from the cake's middle -> canvas y
  g.fillStyle = ICING; g.fillRect(0, 0, W, H);
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = BERRY; g.beginPath(); const b = 0.026 * px; for (let i = 0; i <= 64; i++) { const u = i / 64, edge = (rnd() - 0.5) * 6; const p = u < 0.25 ? [b + u * 4 * (W - 2 * b), b + edge] : u < 0.5 ? [W - b + edge, b + (u - 0.25) * 4 * (H - 2 * b)] : u < 0.75 ? [W - b - (u - 0.5) * 4 * (W - 2 * b), H - b + edge] : [b + edge, H - b - (u - 0.75) * 4 * (H - 2 * b)]; i ? g.lineTo(...p) : g.moveTo(...p); } g.fill();
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,${140 + rnd() * 60},${150 + rnd() * 50},${0.10 + rnd() * 0.12})`; g.beginPath(); g.ellipse(b + rnd() * (W - 2 * b), b + rnd() * (H - 2 * b), 6 + rnd() * 18, 3 + rnd() * 8, rnd() * 3, 0, 6.3); g.fill(); }
  const hole = draw => { g.save(); g.fillStyle = '#8a5a34'; g.filter = 'blur(6px)'; g.beginPath(); draw(1.10); g.fill(); g.filter = 'none'; g.fillStyle = CRUMB; g.beginPath(); draw(1); g.fill(); g.fillStyle = 'rgba(120,70,40,0.35)'; for (let i = 0; i < 160; i++) { g.beginPath(); g.arc(rnd() * W, rnd() * H, 1 + rnd() * 3, 0, 6.3); g.save(); g.clip(); g.restore(); } g.restore(); };
  const round = (wx, r = 0.050) => k => { g.ellipse(X(wx), Z(0), r * px * k, r * px * k * 1.04, 0, 0, 6.3); };
  if (state === 'A') hole(round(HOLE_A));
  if (state === 'B') { hole(round(HOLE_A)); hole(round(HOLE_B)); }
  if (state === 'C') hole(k => {          // all of him, lying face down, head at the stool end, arms thrown wide
    const r = 0.056 * k; g.ellipse(X(HOLE_A + 0.02), Z(0), r * px, r * px, 0, 0, 6.3); g.moveTo(X(HOLE_A - 0.03), Z(-0.040 * k));
    const P = [[HOLE_A - 0.03, -0.040], [HOLE_A - 0.07, -0.130], [HOLE_A - 0.11, -0.128], [HOLE_A - 0.10, -0.045], [HOLE_A - 0.22, -0.055], [HOLE_A - 0.33, -0.040], [HOLE_A - 0.33, -0.012], [HOLE_A - 0.24, -0.016], [HOLE_A - 0.24, 0.016], [HOLE_A - 0.33, 0.012], [HOLE_A - 0.33, 0.040], [HOLE_A - 0.22, 0.055], [HOLE_A - 0.10, 0.045], [HOLE_A - 0.11, 0.128], [HOLE_A - 0.07, 0.130], [HOLE_A - 0.03, 0.040]];
    const ctr = [HOLE_A - 0.14, 0]; P.forEach(([x, z], i) => { const xx = ctr[0] + (x - ctr[0]) * k, zz = z * k; g.lineTo(X(xx), Z(zz)); }); g.closePath(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// a red splat seen through his lens: a soft disc with drips, on a clear ground
function splatTex() {
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = 'rgba(204,30,52,0.92)'; g.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * 6.283, r = 150 + rnd() * 40 + (i % 6 === 0 ? 40 : 0); g.lineTo(n / 2 + Math.cos(a) * r, n / 2 + Math.sin(a) * r * 0.9); } g.fill();
  for (let i = 0; i < 7; i++) { const x = n / 2 - 140 + rnd() * 280, w = 14 + rnd() * 16, l = 80 + rnd() * 120; g.fillRect(x - w / 2, n / 2 + 80, w, l); g.beginPath(); g.arc(x, n / 2 + 80 + l, w * 0.7, 0, 6.3); g.fill(); }
  g.fillStyle = 'rgba(255,190,200,0.35)'; g.beginPath(); g.ellipse(n / 2 - 50, n / 2 - 60, 60, 26, -0.5, 0, 6.3); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// jam blobs stuck to his surfaces: sampled once from the meshes' own vertices, shown by stage
function jamBlobs(s, names, count, size, seed) {
  let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, out = [], q = s.squint.group;
  for (const n of names) { const m = q.getObjectByName(n); if (!m) continue; const P = m.geometry.attributes.position, N = m.geometry.attributes.normal, wsc = m.getWorldScale(new V()).x;
    for (let i = 0; i < count; i++) { const j = Math.floor(rnd() * P.count), b = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), s.jam); const sz = size * (0.6 + rnd() * 0.8) / wsc; b.scale.set(sz, sz * 0.22, sz * (0.8 + rnd() * 0.4)); b.position.set(P.getX(j), P.getY(j), P.getZ(j));
      if (N) b.quaternion.setFromUnitVectors(new V(0, 1, 0), new V(N.getX(j), N.getY(j), N.getZ(j)).normalize()); b.castShadow = false; b.visible = false; m.add(b); out.push(b); } }
  return out;
}
export function setup(s) {
  dressKitchen(s, { looks: { bo: 'wren2c' }, table: [0.21, 0.28], squint: { point: true }, put: { Toast: null, Stool: [...STOOL, 0], Stool2: null, PopBowl: null, Bucket: null, Mop: null, JamJar: null, Knife: null, Loaf: null, LemonBowl: null } });
  soften(s.bo, 18);
  for (const n of ['LeftSole', 'RightSole']) { const m = s.squint.group.getObjectByName(n); m.material = s.squint.group.getObjectByName('LeftShoe').material; }          // his soles are clean in this one
  { const st = s.thing('Stool'); st.scale.y = SEAT_T / 0.51; s.rest?.get(st)?.s?.copy(st.scale); }
  if (DRAFT) s.sq.bg.setSize(135, 240);
  for (const [n, m] of s.props) if (/^TableMug/.test(n)) m.visible = false;
  // white cloth
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.010, 0.68), clayMat('cloth', '#f2efe6', 0.9)); cloth.position.set(0.31, TOP - 0.004, -0.90); cloth.receiveShadow = cloth.castShadow = true; s.scene.add(cloth);
  // the cake: sponge sides, a cream base layer, the jam top
  const C = s.cake = { tex: { A: cakeTop('A'), B: cakeTop('B'), C: cakeTop('C') } }, side = clayMat('sponge', '#e9cf9c', 0.9), top = new THREE.MeshStandardMaterial({ name: 'caketop', map: C.tex.A, roughness: 0.55 });
  C.mesh = new THREE.Mesh(new THREE.BoxGeometry(CAKE.w, CAKE.h, CAKE.d), [side, side, top, side, side, side]); C.mesh.position.set(CAKE.x, TOP + CAKE.h / 2, CAKE.z); C.mesh.castShadow = C.mesh.receiveShadow = true; top.color.set('#9a9a9a'); s.scene.add(C.mesh); C.top = top; s.look2fx.seen.add(top);
  const tray = new THREE.Mesh(new THREE.BoxGeometry(CAKE.w + 0.06, 0.008, CAKE.d + 0.06), clayMat('tray', '#d8d4c8', 0.4)); tray.position.set(CAKE.x, TOP + 0.002, CAKE.z); s.scene.add(tray);
  // icing puffs for the swaps
  s.puff = new THREE.Group(); for (let i = 0; i < 14; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.018 + (i % 4) * 0.006, 10, 8), clayMat('icing', ICING, 0.7)); b.userData.d = [Math.cos(i * 2.4), 0.6 + (i % 3) * 0.25, Math.sin(i * 2.4)]; s.puff.add(b); } s.puff.visible = false; s.scene.add(s.puff);
  // low chair (Bo's end): seat, back, four legs
  const wood = clayMat('chair', '#7f9a8c', 0.8), chair = s.chair = new THREE.Group(); const box = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; chair.add(m); };
  box(0.30, 0.03, 0.28, 0, SEAT_L - 0.015, 0); for (const [x, z] of [[-0.13, -0.12], [0.13, -0.12], [-0.13, 0.12], [0.13, 0.12]]) box(0.03, SEAT_L - 0.03, 0.03, x, (SEAT_L - 0.03) / 2, z); box(0.03, 0.34, 0.26, -0.14, SEAT_L + 0.17, 0);
  chair.position.set(CHAIR[0] - 0.02, 0, CHAIR[1]); s.scene.add(chair);
  // plate, fork
  s.plate = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.032, 0.008, 32), clayMat('plate', '#f6f1e2', 0.4)); s.plate.castShadow = true; s.scene.add(s.plate);
  s.fork = new THREE.Group(); { const m = clayMat('fork', '#c9c6bb', 0.3); const h = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.004, 0.11), m); h.position.z = 0.05; s.fork.add(h); for (const x of [-0.006, 0, 0.006]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.003, 0.04), m); p.position.set(x, 0, -0.02); s.fork.add(p); } } s.scene.add(s.fork);
  // Bo's party hat and napkin
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.060, 0.15, 24, 1, true), clayMat('hat', '#e8c44a', 0.8)); hat.material.side = THREE.DoubleSide; const hb = s.bo.head, hs = 1 / s.bo.scale; hat.scale.setScalar(hs); hat.position.set(0, 0.165 * hs + 0.06 * hs, 0); hat.rotation.z = rad(-8); hb.add(hat);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 8), clayMat('pom', '#f4ead6', 0.9)); pom.position.y = 0.075; hat.add(pom);
  s.napkin = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.13, 6, 6), clayMat('napkin', '#f3ecdc', 0.95)); s.napkin.material.side = THREE.DoubleSide; s.napkin.castShadow = true; s.scene.add(s.napkin);
  // moon behind the window
  s.moon = new THREE.Mesh(new THREE.CircleGeometry(0.17, 48), new THREE.MeshBasicMaterial({ color: '#f7f0d8' })); s.moon.position.set(0.78, 1.46, -2.40); s.scene.add(s.moon);
  // the red view through his lens
  s.splat = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: splatTex(), transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); s.splat.renderOrder = 999; s.splat.visible = false; s.scene.add(s.splat);
  // jam on Squint: lens, then head, then all of him
  s.jamLens = jamBlobs(s, ['GlassFront'], 14, 0.011, 3); s.jamHead = jamBlobs(s, ['HeadMesh', 'RimJaw', 'BrowRoll'], 22, 0.009, 5); s.jamBody = jamBlobs(s, ['TorsoMesh', 'SkirtMesh', 'LeftArmMesh', 'RightArmMesh', 'LeftLegMesh', 'RightLegMesh', 'Collar'], 12, 0.008, 9);
}
export function base(s, c) {
  s.c = c; s.now = c.T; const M = s.M ??= marks(c.tm), t = c.T;
  kitchenLight(s, { at: t > M.why3 && t < M.still ? [0.55, 0.75, -0.9] : [0.25, 0.75, -0.90], key: 52 });
}

// ==================================================================== the performance.  All times come from words and beats
export function marks(w) {
  const cut = x => Math.round(x * 30) / 30;
  return { pop: w('b:smash') - 0.12, smash: w('b:smash'), you1: w('w:smash:you'), nocake: w('b:nocake'), take: w('e:nocake') - 0.7, why1: w('b:why1'), covered: w('b:covered'), pov1: cut(w('w:covered:covered') - 0.1), drip: cut(w('w:covered:jam')),
    sticky: w('b:sticky'), moon: w('b:moon'), pov2: cut(w('w:moon:moon') - 0.1), moonClean: cut(w('w:moon:moon') + 0.75), moonE: w('e:moon'), why2: w('b:why2'), close: w('b:close'), watch: w('w:close:watch'), tip: w('w:close:this'), pop2: w('e:close') - 0.25,
    why3: w('b:why3'), det: w('b:det'), arms: w('w:det:detective') - 0.3, slip: w('w:det:detective') + 0.35, still: w('b:still'), up: w('b:still') + 0.35, pov3: cut(w('e:still') - 0.95), face: w('b:face'), flip: w('b:flip'), give: w('w:flip:cake'), plop: w('e:flip') - 0.05,
    why4: w('b:why4'), so: w('b:so'), fork: w('w:so:so'), end: w('e:so') };
}
export function afterActing(s, t) {
  s.now = t; const M = s.M; if (!M) return;
  squintAct(s, t, M); things(s, t, M); boAct(s, t, M); things(s, t, M);          // things() before boAct (boAct reads the plate it sets; without it a frame depended on the frame drawn before) and after (napkin, fork, lap follow Bo's final pose)
}

// ---- the cake state, the plate, the fork, the napkin, the puffs
function things(s, t, M) {
  const st = t < M.tip + 0.15 ? 'A' : t < M.slip + 0.15 ? 'B' : 'C'; if (s.cake.top.map !== s.cake.tex[st]) { s.cake.top.map = s.cake.tex[st]; s.cake.top.needsUpdate = true; }
  // a puff of icing on each splat
  const puffAt = [[M.tip + 0.15, [HOLE_B, CTOP, CAKE.z]], [M.slip + 0.15, [HOLE_A - 0.12, CTOP, CAKE.z]], [M.pop - 0.02, [HOLE_A, CTOP, CAKE.z]]].find(([a]) => t > a && t < a + 0.45);
  s.puff.visible = !!puffAt; if (puffAt) { const u = (t - puffAt[0]) / 0.45; s.puff.children.forEach(b => { const d = b.userData.d; b.position.set(puffAt[1][0] + d[0] * 0.09 * u, puffAt[1][1] + d[1] * 0.10 * Math.sin(Math.PI * Math.min(1, u * 1.4)), puffAt[1][2] + d[2] * 0.07 * u); b.scale.setScalar(1 - u * 0.6); }); }
  // plate: on the table, under his arm (L02 .. L13), in Bo's lap
  const q = s.squint, b = s.bo, P = s.plate;
  if (t < M.take) { P.position.set(PLATE[0], TOP + 0.006, PLATE[1]); P.rotation.set(0, 0, 0); }
  else if (t < M.give + 0.15) { q.torso.updateWorldMatrix(true, true); P.position.copy(q.torso.localToWorld(new V(0.11, 0.17, 0.06))); P.quaternion.copy(q.torso.getWorldQuaternion(new THREE.Quaternion())).multiply(E(0, 0, 90)); }
  else { b.torso.updateWorldMatrix(true, true); const lap = b.torso.localToWorld(new V(0, 0.05 / b.scale, 0.16 / b.scale)); P.position.copy(lap); P.quaternion.copy(b.group.quaternion); }
  // fork: beside the plate, then in Bo's hand for the last word
  const F = s.fork; if (t < M.so - 0.4) { F.position.set(PLATE[0] + 0.11, TOP + 0.004, PLATE[1] + 0.02); F.rotation.set(0, rad(10), 0); }
  else { const hand = b.handR.getWorldPosition(new V()), tip = new V(HOLE_A + 0.12, CTOP - 0.02, CAKE.z + 0.10), k = sm(M.fork - 0.35, M.fork, t), p = hand.clone().lerp(tip, 0.0); F.position.copy(p); F.lookAt(tip); F.rotateY(Math.PI); F.visible = true; void k; }
  // napkin: under Bo's chin, in his hand while he scrubs
  b.torso.updateWorldMatrix(true, true); const scrub = sm(M.up, M.up + 0.2, t) * (1 - sm(M.face - 0.2, M.face, t));
  if (scrub > 0.5) { const h = b.handR.getWorldPosition(new V()); s.napkin.position.copy(h).add(new V(-0.03, 0, 0.02)); s.napkin.quaternion.copy(b.group.quaternion).multiply(E(0, 90, 0)); s.napkin.scale.setScalar(0.4); }
  else { const hq = b.group.quaternion, fwd = new V(0, 0, 1).applyQuaternion(hq), h = b.head.getWorldPosition(new V()); s.napkin.position.copy(h).add(new V(0, -0.085, 0)).addScaledVector(fwd, 0.062); s.napkin.quaternion.copy(hq).multiply(E(-12, 0, 45)); s.napkin.scale.setScalar(0.55); }
}

// ==================================================================== Squint
const SQ = {
  strut: [1.20, 24, -8, 58, 1.05, 0.128, -0.10, 0.122, 0.30], study: [1.50, 60, -2, 72, 0.95, 0.158, 0.06, 0.092, -0.12], proud: [1.24, 22, -10, 56, 1.05, 0.130, -0.12, 0.120, 0.28],
  alarm: [1.62, 74, 0, 80, 0.78, 0.176, -0.06, 0.096, -0.34], huge: [1.85, 70, 0, 76, 1.16, 0.190, -0.06, 0.084, -0.10], keen: [1.45, 62, -4, 74, 0.92, 0.160, -0.10, 0.108, 0.10],
  cross: [1.34, 34, 10, 64, 0.96, 0.124, 0.16, 0.112, -0.30], blank: [1.18, 34, 0, 62, 0.95, 0.120, 0, 0.094, -0.04], stern: [1.30, 30, 8, 60, 0.95, 0.120, 0.14, 0.108, -0.20], meek: [1.40, 58, 0, 72, 1.0, 0.168, 0.20, 0.090, -0.16],
};
function speak(s, n, t) { const T = globalThis.BT?.timeline ?? s.tl, a = T?.mouth?.[n]; if (!a) return 0; const f = t * T.fps - 0.5, i = Math.floor(f), g = j => a[Math.min(a.length - 1, Math.max(0, j))] ?? 0; return mix(g(i), g(i + 1), f - i) * 0.7 + 0.15 * (g(i - 1) + g(i + 2)); }
const pulse = (t, a, b, r = 0.14) => sm(a - r, a, t) * (1 - sm(b, b + r, t));
function squintAct(s, t, M) {
  const q = s.squint, G = q.group; G.updateWorldMatrix(true, true);
  const arm = (S, a, k) => { if (k <= 0) return; const m = S === 'L' ? 1 : -1; q['arm' + S].quaternion.slerp(E(-a[0], 0, m * a[1]), k); q['elbow' + S].quaternion.slerp(E(-a[3], 0, 0), k); };
  const leg = (S, a, kn, k) => { if (k <= 0) return; q['leg' + S].quaternion.slerp(E(a, 0, 0), k); q['knee' + S].quaternion.slerp(E(kn, 0, 0), k); };
  // face-first in the cake: frame 1 and again on 'THIS'.  Torso tips forward over the stool's edge, legs kick
  const dive1 = 1 - sm(M.pop - 0.08, M.pop + 0.10, t), lean = sm(M.watch, M.tip, t) * (1 - sm(M.pop2 - 0.08, M.pop2 + 0.10, t)), dive = Math.max(dive1, lean);
  if (dive > 0) { const k = t < M.close ? dive : lean, pitch = t < M.close ? 98 : mix(40, 98, sm(M.tip - 0.15, M.tip + 0.05, t));
    q.torso.quaternion.slerp(E(pitch, 0, 0), k); q.head.quaternion.slerp(E(20, 0, 0), k);
    const kick = Math.sin(t * 17), kk = k * (t < M.close ? 1 : sm(M.tip, M.tip + 0.15, t)); leg('L', -40 + 30 * kick, 50, kk); leg('R', -40 - 30 * kick, 50, kk);
    arm('L', [60, 42, 0, 4], k); arm('R', [60, 42, 0, 4], k); G.position.y -= 0.01 * k; }
  // L01: he points down at Bo (one finger, Bo in the same picture); L02: the plate goes under his left arm
  arm('R', [60, 6, 0, 8], pulse(t, M.you1, M.nocake + 0.1, 0.12));
  const hug = pulse(t, M.take + 0.12, M.give + 0.05, 0.12); arm('L', [36, 18, 0, 100], hug);
  // L04 points at Bo, L06 at the moon (both in frame), L08 shows how Bo 'leaned'
  arm('R', [60, 10, 0, 8], pulse(t, M.covered + 0.1, M.sticky, 0.12)); arm('R', [120, 14, 0, 8], pulse(t, M.moon + 0.25, M.moonClean, 0.12));
  // L09 blind stagger, arms out in front
  const blind = pulse(t, M.why3 + 0.05, M.arms, 0.15); arm('L', [80 + 10 * Math.sin(t * 9), 22, 0, 10], blind * (1 - hug)); arm('R', [80 - 10 * Math.sin(t * 9), 22, 0, 10], blind);
  // L10 arms wide ... and gone
  const wide = pulse(t, M.arms, M.slip, 0.12); arm('L', [10, 85, 0, 10], wide); arm('R', [10, 85, 0, 10], wide);
  if (t > M.slip && t < M.up) { const u = sm(M.slip, M.slip + 0.30, t), yaw = rad(90); G.quaternion.setFromEuler(new THREE.Euler(0, yaw, 0, 'YXZ')).multiply(E(mix(0, 88, u), 0, 0));          // down on his face in the cake, head toward the stool
    G.position.set(mix(-0.10, HOLE_A - 0.30, u), mix(TOP, CTOP - 0.035, u), mix(STRIP, CAKE.z, u)); q.torso.quaternion.identity(); q.head.quaternion.identity(); arm('L', [10, 85, 0, 10], 1); arm('R', [10, 85, 0, 10], 1); leg('L', 0, -100, 1); leg('R', 0, -100, 1); G.updateWorldMatrix(true, true); }
  // L11: Bo holds him up by the rim and scrubs his lens; L12 he bends to fit the hole
  if (t > M.up && t < M.face) { q.head.quaternion.slerp(E(-10 + 6 * Math.sin(t * 22) * pulse(t, M.up + 0.25, M.pov3 - 0.1), 0, 4 * Math.sin(t * 22)), 0.8); }
  const bend = pulse(t, M.face + 0.55, M.flip - 0.05, 0.25); if (bend > 0) { q.torso.quaternion.slerp(E(78, 0, 0), bend); q.head.quaternion.slerp(E(12, 0, 0), bend); arm('L', [20, 40, 0, 8], bend); arm('R', [20, 40, 0, 8], bend); }
  // L13 .. L15: in the low chair, chin on the table
  if (t > M.plop) { q.head.quaternion.slerp(E(-12, 0, 0), 0.8); arm('L', [74, 16, 0, 40], 1); arm('R', [74, 16, 0, 40], 1); }
  G.updateWorldMatrix(true, true);
  // jam on him: lens (frame 1 on), head (after 'THIS'), all of him (after the slip); Bo wipes the lens clean
  const lensOn = t < M.pov3 + 0.4, headOn = t > M.tip + 0.12, bodyOn = t > M.slip + 0.12;
  s.jamLens.forEach(b => b.visible = lensOn); s.jamHead.forEach(b => b.visible = headOn); s.jamBody.forEach(b => b.visible = bodyOn);
  squintFace(s, t, M);
}
function squintFace(s, t, M) {
  const ks = [[0, 'blank'], [M.pop, 'alarm'], [M.smash, 'cross'], [M.nocake, 'stern'], [M.why1 + 0.2, 'keen'], [M.covered, 'proud'], [M.drip + 0.1, 'alarm'], [M.sticky + 0.4, 'study'], [M.moon, 'huge'], [M.moonClean + 0.1, 'alarm'], [M.moonE - 1.0, 'stern'],
    [M.why2 + 0.2, 'keen'], [M.close, 'proud'], [M.tip, 'alarm'], [M.pop2, 'huge'], [M.why3 + 0.2, 'alarm'], [M.det, 'proud'], [M.slip, 'alarm'], [M.up + 0.2, 'blank'], [M.pov3 + 0.5, 'study'], [M.face + 0.4, 'meek'], [M.flip + 0.3, 'alarm'], [M.why4 - 0.1, 'meek'], [M.so + 0.3, 'blank']];
  let v = SQ[ks[0][1]]; for (let i = 1; i < ks.length; i++) { const u = t - ks[i][0]; if (u > 0) v = mix3(v, SQ[ks[i][1]], sm(0, 0.20, u)); }
  const lv = speak(s, 'squint', t), dive = t < M.pop || (t > M.tip && t < M.pop2) || (t > M.slip && t < M.up);
  s.sq.update({ swell: v[0], lid: v[1], lidTilt: v[2], low: v[3], pupil: v[4], look: t > M.why4 - 0.2 ? [0.4, 0.3] : [0.2, -0.1], gaze: 0, ownBlinks: true, blink: dive ? 1 : blinks(t, 0.19, 2.4), brow: { y: v[5] + 0.010 * lv, tilt: v[6], curve: -0.26, thick: 0.0182 }, mouth: { w: v[7] * (1 + 0.10 * Math.sin(t * 19) * lv), open: 0.006 + 0.046 * Math.min(1, lv * 1.35), curve: v[8], tilt: 0.05 * Math.sin(t * 2.1) } });
}

// ==================================================================== Bo
const BOF = {
  calm: { lid: [26, 26], low: 52, lidT: -3, browY: [0.10, 0.12], browT: [0.04, 0.04], mouth: { w: 0.40, c: 0.02, s: 0.02, x: 0 } },
  ask: { lid: [44, 44], low: 60, lidT: 2, browY: [0.46, 0.50], browT: [0.24, 0.24], mouth: { w: 0.34, c: 0.00, s: 0.0, x: 0 } },
  flat: { lid: [20, 22], low: 54, lidT: -4, browY: [-0.08, 0.02], browT: [-0.06, -0.06], mouth: { w: 0.40, c: -0.06, s: 0, x: 0 } },
  parent: { lid: [18, 18], low: 48, lidT: -5, browY: [-0.14, -0.10], browT: [-0.10, -0.08], mouth: { w: 0.42, c: 0.06, s: 0.04, x: 0 } },
  pleased: { lid: [24, 26], low: 34, lidT: -3, browY: [0.12, 0.20], browT: [0.06, 0.06], mouth: { w: 0.50, c: 0.18, s: 0.06, x: 0 } },
};
const flatF = f => [...f.lid, f.low, f.lidT, ...f.browY, ...f.browT, f.mouth.w, f.mouth.c, f.mouth.s, f.mouth.x], unF = v => ({ lid: [v[0], v[1]], low: v[2], lidT: v[3], browY: [v[4], v[5]], browT: [v[6], v[7]], mouth: { w: v[8], c: v[9], s: v[10], x: v[11] } });
function faceAt(t, ks, SETS) { let v = flatF(SETS[ks[0][1]]); for (let i = 1; i < ks.length; i++) { const k = sm(ks[i][0], ks[i][0] + 0.22, t); if (k > 0) v = mix3(v, flatF(SETS[ks[i][1]]), k); } return unF(v); }
function talk(f, lv, t) { if (lv < 0.05) return; const o = Math.min(1, lv * 1.5); f.mouth.open = 0.15 * o; f.mouth.w *= 1 + 0.12 * Math.sin(t * 17) * o; f.mouth.teeth = 0.25; f.browY = f.browY.map(x => x + 0.14 * o); }
function boAct(s, t, M) {
  const b = s.bo; drape(b);
  const lens = s.squint.group.getObjectByName('GlassFront').getWorldPosition(new V()).toArray(), pts = { sq: lens, hole: [HOLE_A - 0.1, CTOP, CAKE.z], plate: s.plate.position.toArray(), cam: [0.2, 0.9, 1.0] };
  const target = t > M.give + 0.2 && t < M.why4 - 0.1 ? pts.plate : t > M.why2 && t < M.why2 + 1.0 ? pts.hole : pts.sq;
  aim(b, target, { w: 0.8, yaw: 70, pitch: 40 });
  // hands: on his plate (frame 1), both palms slapped down and lifted (L05), pointing at the hole (L07), pulling Squint up and scrubbing (L11), taking the plate (L13), fork (L15)
  const onTable = (side, at, k) => { if (k > 0.02) { const J = ['arm', 'elbow', 'hand'].map(n => b[n + side]), old = J.map(o => o.quaternion.clone()); grab(b, side, at, { hand: 'open' }); if (k < 1) J.forEach((o, i) => o.quaternion.copy(old[i].slerp(o.quaternion.clone(), k))); } };
  const plateK = 1 - sm(M.take - 0.15, M.take, t); onTable('L', [PLATE[0] - 0.06, TOP + 0.03, PLATE[1] + 0.03], plateK * (t < M.why3 ? 1 : 0)); onTable('R', [PLATE[0] - 0.02, TOP + 0.03, PLATE[1] + 0.07], plateK * (t < M.why3 ? 1 : 0));
  const slap = pulse(t, M.sticky + 0.05, M.moon - 0.2, 0.10), lift = 0.05 * sm(M.sticky + 0.45, M.sticky + 0.7, t);
  onTable('L', [-0.30, TOP + 0.02 + lift, -0.74], slap); onTable('R', [-0.20, TOP + 0.02 + lift, -0.74], slap);
  const pointK = pulse(t, M.why2 + 0.05, M.close, 0.12); if (pointK > 0) onTable('R', [0.05, TOP + 0.14, -0.86], pointK);
  if (t > M.up - 0.2 && t < M.face + 0.2) { const k = sm(M.up - 0.2, M.up, t) * (1 - sm(M.face, M.face + 0.2, t)); s.squint.group.updateWorldMatrix(true, true); const sc = pulse(t, M.up + 0.25, M.pov3 - 0.1, 0.1); onTable('R', [lens[0] + 0.03, lens[1] + 0.01 * Math.sin(t * 22) * sc, lens[2] + 0.05 + 0.012 * Math.cos(t * 22) * sc], k); onTable('L', [lens[0] + 0.02, lens[1] + 0.10, lens[2] - 0.02], k); }
  if (t > M.give - 0.3 && t < M.plop + 0.3) { const k = pulse(t, M.give - 0.1, M.give + 0.35, 0.15); onTable('L', s.plate.position.toArray(), k); }
  if (t > M.so - 0.4) { const k = sm(M.so - 0.4, M.so - 0.1, t), dip = 0.05 * sm(M.fork - 0.25, M.fork, t); onTable('R', [HOLE_A + 0.13, CTOP + 0.10 - dip, CAKE.z + 0.11], k); }
  // face
  const e = eyesTo(b, target), f = faceAt(t, [[0, 'calm'], [M.why1 - 0.2, 'ask'], [M.covered + 0.3, 'calm'], [M.sticky, 'flat'], [M.why2 - 0.2, 'ask'], [M.close + 0.3, 'calm'], [M.why3 - 0.2, 'ask'], [M.det + 0.4, 'flat'], [M.still, 'parent'], [M.flip, 'parent'], [M.why4 + 0.2, 'flat'], [M.so, 'pleased']], BOF);
  f.look = [e[0], e[1]]; talk(f, speak(s, 'bo', t), t); b.face.shape(f, blinks(t, 0.53, 2.7));
}

// ==================================================================== before each picture: the views through his lens, the grade
export function beforeRender(s, info) {
  const t = s.now, M = s.M, cm = s.camera, name = info?.shot?.name ?? info?.name;
  const seg = scene.camera.find(c => c.name && t >= (c.t0 ?? -1)); void seg;
  const inPov = [[M.pov1, M.drip, 'bo'], [M.pov2, M.moonClean, 'moon'], [M.pov3, M.face, 'hole']].find(([a, b]) => t >= a && t < b);
  s.splat.visible = false; s.squint.group.visible = true;
  if (inPov) {
    const lensObj = s.squint.group.getObjectByName('GlassFront'), from = lensObj.getWorldPosition(new V()), [, , what] = inPov;
    const to = what === 'bo' ? s.bo.head.getWorldPosition(new V()) : what === 'moon' ? s.moon.position.clone() : new V(HOLE_A - 0.12, CTOP, CAKE.z);
    const eye = what === 'hole' ? new V(HOLE_A - 0.12, CTOP + 0.42, CAKE.z + 0.30) : from.clone().add(new V(0, 0.01, 0));
    cm.position.copy(eye); cm.lookAt(to); cm.fov = what === 'moon' ? 30 : what === 'hole' ? 42 : 36; cm.updateProjectionMatrix(); s.squint.group.visible = what === 'hole';
    // the splat sits right in front of the lens, over the target; for the hole it wipes away
    const d = 0.25, h = 2 * d * Math.tan(rad(cm.fov / 2)), wipe = what === 'hole' ? sm(M.pov3 + 0.05, M.pov3 + 0.55, t) : 0;
    s.splat.visible = wipe < 0.99; s.splat.material.opacity = 1 - wipe; s.splat.position.copy(cm.position).add(cm.getWorldDirection(new V()).multiplyScalar(d)); s.splat.quaternion.copy(cm.quaternion); s.splat.scale.setScalar(h * 0.62 * (1 + 0.5 * wipe)); s.splat.translateX(-h * 0.4 * wipe);
    if (what === 'moon') s.splat.position.add(new V(0, 0, 0));
    s.moon.visible = true; info.focusDist = cm.position.distanceTo(to);
  }
  void name;
  kitchenDraw(s, info, { draft: DRAFT });
}
