// INSPECTOR SQUINT, pilot 2: "When Mom Helps You Look for the Candy SHE Ate" (staged 23 Dec 2026 on ESTIMATED line lengths: tools/estimate-voices.mjs; silent draft).
// Mom ate Wren's candy and hides the wrappers in her pocket.  Squint blames Moss, the monster under the bed.  Every time Mom "helps", red wrappers fall out of
// her pocket; Wren matches one to the pocket and, instead of telling, hugs her.  The pocket bursts.  Squint defends Mom.  Wren hands Mom Moss's tiny suitcase.
//   MAP (side-on, never changes): bed along the back wall with the dark gap under it, Mom's end LEFT (lamp beyond), Moss's end RIGHT, doorway far RIGHT. +z is toward us.
//   ONLY THE WRAPPERS ARE RED.  Uses the look fix (22 Dec): Squint's one-finger point (its target is always in the same picture), mom4, soften(mom).
import * as THREE from 'three';
import * as cam from '../../web/src/engine/cam.js';
import { SQUINT2 } from '../../web/src/squint2.js';
import { FAMILY, grab, drape, soften } from '../../web/src/squint-family.js';
import { aim, eyesTo } from '../../web/src/squint-carry.js';
import { kitchenLook } from '../../web/src/squint-kitchen.js';
import { BEDROOM, dressBedroom, bedroomLight, bedroomDraw } from '../../web/src/squint-bedroom.js';
import { GAIT } from '../../web/src/engine/tracks.js';
import { rad, blinks } from '../../web/src/engine/util.js';

const DRAFT = new URLSearchParams(globalThis.location?.search ?? '').has('draft');
if (globalThis.document) kitchenLook();
GAIT.scamper = { name: 'run', speed: 0.62, amp: 44, step: 0.33 }; GAIT.creep = { name: 'walk', speed: 0.30, amp: 26, step: 0.20 };
export const characters = { squint: SQUINT2, wren: FAMILY.wren3, mom: FAMILY.mom3 }, props = BEDROOM.props, set = BEDROOM.set, acting = { life: 0.75, gaze: 0, spring: 1 };

// ==================================================================== the lines
export const beats = [
  { id: 'open', line: 'L01', pad: [0.35, 0.9], min: 3.2, music: 'sneak', sfx: [{ at: 'b:open+0.05', name: 'door', gain: 0.5 }, { at: 'w:open:candy+0.6', name: 'thud', gain: 0.25 }], shots: [] },
  { id: 'monster', line: 'L02', pad: [0.1, 0.25], min: 2.2, shots: [] },
  { id: 'bed', line: 'L03', pad: [0.1, 1.1], min: 3.0, sfx: [{ at: 'b:bed+0.05', name: 'whoosh', gain: 0.4 }], shots: [] },
  { id: 'help', line: 'L04', pad: [0.1, 2.4], min: 3.8, music: 'chase', shots: [] },
  { id: 'lead', line: 'L05', pad: [0.2, 1.0], min: 2.8, shots: [] },
  { id: 'hall', line: 'L06', pad: [0.2, 0.9], min: 3.0, sfx: [{ at: 'w:hall:hall', name: 'thud', gain: 0.3 }], shots: [] },
  { id: 'socks', line: 'L07', pad: [0.1, 0.8], min: 2.3, sfx: [{ at: 'e:socks-0.6', name: 'squish', gain: 0.5 }], shots: [] },
  { id: 'pack', line: 'L08', pad: [0.1, 1.7], min: 3.2, music: 'stop', sfx: [{ at: 'w:pack:pack+0.2', name: 'cloth', gain: 0.5 }, { at: 'e:pack-0.9', name: 'thud', gain: 0.3 }], shots: [] },
  { id: 'helpful', line: 'L09', pad: [1.0, 0.4], min: 2.8, music: 'return', shots: [] },
  { id: 'tight', line: 'L10', pad: [0.3, 2.7], min: 4.7, music: 'finale', sfx: [{ at: 'w:tight:tight+0.3', name: 'cloth', gain: 0.6 }, { at: 'e:tight-2.5', name: 'pop', gain: 0.9 }, { at: 'e:tight-2.4', name: 'whoosh', gain: 0.5 }], shots: [] },
  { id: 'framed', line: 'L11', pad: [0.15, 0.35], min: 2.2, shots: [] },
  { id: 'last', line: 'L12', pad: [0.9, 0.3], shots: [], cards: [{ style: 'end', text: 'Follow for more!', at: -1.2 }] },
];

// ==================================================================== staging (metres)
const BF = BEDROOM.bed.front, DUV = 0.52;
const MOM_SIT = [-0.72, -1.22], MOM_UP = [-0.74, -0.82], MOM_END = [-0.02, -0.80], MOM_PACK = [0.22, -0.66], MOM_LAST = [0.08, -0.62];
const BASKET0 = [-1.16, -0.64], BASKET_DOWN = [-0.98, -0.60], JAR_BED = [-0.20, DUV, -1.45];
const MOSS_IN = [0.44, -1.62], MOSS_OUT = [0.92, -0.78], MOSS_DOOR = [1.22, -0.90], MOSS_SQ = 0.30;
const SUIT_IN = [0.16, -1.20], SUIT_OPEN = [0.52, -0.40];
const W_HALL = [1.70, -2.90], W_JAR = [0.10, -0.95], W_BACK = [1.18, -1.22], W_GUARD = [0.78, -0.24], W_PICK = [-0.22, -0.42], W_SHOW = [0.42, -0.36], W_HUG = [0.36, -0.58], W_TAKE = [0.66, -0.56];
const SQ_OUT = [-0.72, -0.48], SQ_FEET = [0.06, -0.36];
const TRAIL = [[-0.62, -0.74], [-0.47, -0.76], [-0.33, -0.74], [-0.19, -0.77], [-0.06, -0.80]];
const LAST_W = [-0.11, -0.84];          // the trail's last wrapper, at Mom's heel
const MSIT = { legL: 80, legR: 80, kneeL: 96, kneeR: 96, torso: [6, 0, 0], armL: [30, 10, 0], armR: [30, 10, 0], elbowL: 70, elbowR: 70 };
const STILL = { torso: [0, 0, 0], armL: [0, 16, 0], armR: [0, 16, 0], elbowL: 20, elbowR: 20 };
const CREEP = { torso: [52, 0, 0], armL: [-20, 20, 0], armR: [-20, 20, 0], elbowL: 40, elbowR: 40 };
const momSitY = DUV + 0.065 - FAMILY.mom3.leg;

export const scene = {
  tracks: {
    squint: [
      { t: 0, at: BASKET0, y: 0, face: 60, pose: STILL },
      { t: 'b:help+1.0', at: SQ_OUT, y: 0, snap: true, blend: 0.001, turn: 0.001, face: 20, pose: STILL },
      { t: 'e:lead-0.5', at: [0.14, -0.50], via: [[-0.58, -0.64], [-0.40, -0.66], [-0.22, -0.66], [-0.08, -0.60], [0.0, -0.50]], leave: 'b:lead-0.1', gait: 'creep', speed: 0.42, face: 90, pose: CREEP, swing: 0.6 },
      { t: 'e:lead-0.3', face: 70, pose: STILL },
      { t: 'w:hall:he', at: [SUIT_IN[0] + 0.04, -0.98], leave: 'b:hall', speed: 0.7, gait: 'scamper', face: 180, pose: STILL },
      { t: 'e:hall-0.3', at: [SUIT_OPEN[0] - 0.24, SUIT_OPEN[1] + 0.06], leave: 'w:hall:sleeps', speed: 0.55, face: 20, pose: STILL, turn: 0.3 },
      { t: 'e:hall', face: 90, pose: STILL },
      { t: 'e:socks', at: [-0.45, -0.35], leave: 'b:socks+0.1', speed: 0.6, face: 60, pose: STILL },
      { t: 'b:tight+1.0', at: SQ_FEET, leave: 'b:tight', speed: 0.6, face: 150, pose: STILL },
      { t: 'b:framed', face: 10, pose: STILL },
    ],
    mom: [
      { t: 0, at: MOM_SIT, y: momSitY, face: 10, pose: MSIT },
      { t: 'e:open-0.55', at: MOM_UP, y: 0, leave: 'e:open-1.05', speed: 0.9, face: 30, pose: {}, blend: 0.45, turn: 0.4 },
      { t: 'b:help+0.95', face: 20, pose: {} },
      { t: 'e:help-0.5', at: MOM_END, leave: 'b:help+1.05', gait: 'walk', speed: 0.42, face: 90, pose: {} },
      { t: 'e:help', face: 60, pose: {} },
      { t: 'w:pack:pack-0.1', at: MOM_PACK, leave: 'b:pack', speed: 0.5, face: 60, pose: {} },
      { t: 'b:helpful+0.5', at: MOM_LAST, leave: 'e:pack-0.3', speed: 0.4, face: 80, pose: {} },
    ],
    wren: [
      { t: 0, at: W_HALL, y: 0, face: 180, pose: STILL },
      { t: 'w:open:candy+0.15', at: W_JAR, via: [[1.62, -2.0], [1.20, -1.00], [0.30, -0.80]], leave: 'b:open+0.1', gait: 'run', speed: 1.35, face: -150, pose: {} },
      { t: 'e:monster', at: W_BACK, leave: 'b:monster+0.2', speed: 0.6, face: -110, pose: {} },
      { t: 'b:bed+0.5', face: -60, pose: {} },
      { t: 'b:help+0.5', face: -10, pose: {} },
      { t: 'b:socks+0.2', at: W_GUARD, via: [[1.45, -0.70], [1.20, -0.25]], leave: 'e:hall-0.9', gait: 'run', speed: 1.3, face: -45, pose: {} },
      { t: 'e:pack-0.6', at: W_PICK, via: [[0.30, -0.32]], leave: 'e:pack-1.6', speed: 0.8, face: -120, pose: {} },
      { t: 'b:helpful+0.7', at: W_SHOW, leave: 'e:pack-0.25', speed: 0.6, face: -110, pose: {} },
      { t: 'b:tight+0.3', at: W_HUG, leave: 'w:helpful:mom', speed: 0.4, face: -100, pose: {} },
      { t: 'b:last+0.35', at: W_TAKE, leave: 'b:last-0.6', speed: 0.9, face: 70, pose: {} },
      { t: 'w:last:pack-0.3', at: [0.46, -0.50], leave: 'b:last+0.4', speed: 0.8, face: -100, pose: {} },
    ],
  },
  camera: null,
};

// ==================================================================== the camera: one line per picture
const F = (pos, look, fov = 36, focus = null) => cam.F(pos, look, { fov, focus });
const CUTS = [          // [name, from, first framing, last framing (a slow push, or null), subject].  Squint's lens ~0.45 m above his feet; Wren's face ~1.05; Mom's ~1.50 standing, ~1.10 sitting
  ['open', 0, F([0.05, 1.00, 0.60], [-0.62, 0.80, -1.20], 50, 'mom'), F([0.03, 1.00, 0.54], [-0.62, 0.80, -1.20], 50, 'mom'), 'mom'],
  ['tip', 'w:open:candy-0.2', F([-0.55, 1.15, -1.70], [0.10, 0.93, -0.80], 60, 'wren'), null, 'wren'],
  ['monster', 'b:monster', F([0.25, 1.25, 1.05], [-0.50, 1.00, -0.80], 46, 'mom'), null, 'mom'],
  ['mon2', 'w:monster:monster', F([-0.10, 1.35, 0.55], [-0.62, 1.30, -0.82], 40, 'mom'), null, 'mom'],
  ['popup', 'b:bed', F([0.60, 1.30, 0.30], [-0.55, 1.10, -0.75], 46, 'squint'), null, 'squint'],
  ['hands', 'w:bed:bed', F([0.10, 0.42, 0.25], [0.40, 0.22, -1.20], 40, [0.40, 0.2, -1.1]), F([0.10, 0.42, 0.18], [0.40, 0.22, -1.20], 40, [0.40, 0.2, -1.1]), null],
  ['walk', 'b:help+0.6', F([0.05, 1.10, 1.45], [-0.25, 0.85, -0.85], 54, 'mom'), null, 'mom'],
  ['out', 'b:help+2.3', F([0.20, 0.90, 0.75], [0.55, 0.55, -1.00], 46, 'squint'), null, null],
  ['lead', 'b:lead', F([0.55, 0.70, 0.55], [-0.30, 0.30, -0.66], 50, 'squint'), F([0.55, 0.70, 0.52], [0.0, 0.30, -0.62], 50, 'squint'), 'squint'],
  ['him', 'e:lead-0.6', F([-0.15, 0.80, 0.75], [0.45, 0.45, -0.65], 50, 'squint'), null, 'squint'],
  ['drag', 'b:hall+0.1', F([0.30, 0.85, -1.75], [0.20, 0.40, -0.85], 46, 'squint'), null, 'squint'],
  ['drag2', 'w:hall:sleeps', F([0.35, 0.75, 0.55], [0.25, 0.40, -0.70], 44, 'squint'), null, 'squint'],
  ['suit', 'e:hall-1.0', F([0.20, 0.75, 0.60], [0.70, 0.45, -0.62], 44, [0.55, 0.3, -0.45]), null, null],
  ['socks', 'b:socks', F([-0.40, 1.10, 1.20], [0.70, 0.85, -0.40], 46, 'wren'), F([-0.38, 1.10, 1.14], [0.70, 0.85, -0.40], 46, 'wren'), 'wren'],
  ['slurp', 'w:socks:socks', F([1.15, 0.60, 0.00], [0.90, 0.45, -0.78], 64, [0.92, 0.45, -0.70]), null, null],
  ['pack', 'b:pack', F([0.20, 1.35, 1.60], [0.30, 0.95, -0.55], 50, 'mom'), null, 'mom'],
  ['heel', 'e:pack-0.75', F([-1.25, 1.05, 0.45], [-0.30, 0.68, -0.55], 50, 'wren'), null, 'wren'],
  ['match', 'b:helpful+0.3', F([0.10, 1.05, 1.35], [0.12, 0.70, -0.45], 50, 'wren'), null, 'wren'],
  ['ots', 'b:helpful+0.9', F([-0.85, 1.05, -0.22], [0.42, 0.86, -0.36], 44, 'wren'), null, 'wren'],
  ['hug', 'b:tight', F([0.10, 1.30, 1.30], [0.18, 1.05, -0.62], 46, 'mom'), null, 'mom'],
  ['squeeze', 'w:tight:tight-0.2', F([0.32, 0.95, 0.45], [0.14, 0.84, -0.52], 46, [0.08, 0.86, -0.52]), null, null],
  ['burst', 'e:tight-2.6', F([0.10, 1.10, 1.45], [0.15, 0.80, -0.62], 54, [0.15, 0.9, -0.6]), F([0.10, 1.12, 1.55], [0.15, 0.80, -0.62], 54, [0.15, 0.9, -0.6]), null],
  ['framed', 'b:framed', F([0.05, 0.75, 0.95], [0.08, 0.52, -0.50], 50, 'squint'), null, 'squint'],
  ['last', 'b:last', F([0.86, 1.38, 1.58], [0.35, 0.99, -0.62], 46, 'mom'), null, 'mom'],
  ['wide', 'w:last:pack-0.5', F([0.30, 1.50, 2.35], [0.20, 0.78, -0.70], 50, 'mom'), null, 'mom'],
];
scene.camera = CUTS.map(([name, a, p, q, subject], i) => { const b = CUTS[i + 1]?.[1] ?? 'end'; return cam.seg('bedroom', a, b, cam.take(p, q ? [{ move: 'push', to: q, at: a, end: b === 'end' ? 'e:last' : b, ease: 'out' }] : []), { subject, name, cut: true }); });

// ==================================================================== props
const V = THREE.Vector3, E = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(x), rad(y), rad(z), 'YXZ')), sat = x => Math.min(1, Math.max(0, x)), mix = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), sm = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const pulse = (t, a, b, r = 0.14) => sm(a - r, a, t) * (1 - sm(b, b + r, t));
let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const group = (s, names) => { const g = new THREE.Group(); s.scene.add(g); for (const n of names) { const m = s.thing(n); if (m) g.attach(m); } return g; };

export function setup(s) {
  dressBedroom(s, { looks: { wren: 'wren3', mom: 'mom4' }, squint: { point: true } });
  if (DRAFT) s.sq.bg.setSize(135, 240);
  s.basket = group(s, ['Basket', 'BasketRib0', 'BasketRib1', 'BasketRib2', 'BasketSlot-1', 'BasketSlot1']); s.towel = s.thing('Towel'); s.basket.add(s.towel);
  s.suit = group(s, ['SuitBody', 'SuitClasp', 'SuitLidPivot']); s.lid = s.thing('SuitLidPivot');
  s.jar = group(s, ['JarGlass2', 'JarLid2', 'JarLabel']);
  s.moss = s.thing('MossRoot'); s.scene.attach(s.moss); s.mossArms = ['L', 'R'].map(n => s.thing('MossArm' + n));
  s.sock = s.thing('Sock'); s.moss.add(s.sock); s.sock.position.set(0.02, 0.40, 0.31); s.sock.rotation.set(rad(-10), 0, rad(12));
  // the wrappers: one shape, many copies.  0..4 = the trail, 5..12 the clump in the suitcase, 13..18 in her lap, the rest = the burst
  const W = s.thing('Wrapper'); W.visible = false; s.wrapMat = W.material; s.look2fx.seen.add(W.material);
  const N = 420; s.wr = new THREE.InstancedMesh(W.geometry, W.material, N); s.wr.castShadow = true; s.wr.receiveShadow = true; s.wr.frustumCulled = false; s.scene.add(s.wr);
  s.wrList = []; for (let i = 0; i < N; i++) s.wrList.push({ yaw: rnd() * 6.28, roll: (rnd() - 0.5) * 0.6, sc: 0.85 + rnd() * 0.3 });
  // where the burst lands: a sheet round her feet, ankle-deep, and a heap over Squint
  for (let i = 19; i < N; i++) { const w = s.wrList[i], heap = i % 3 === 0, a = rnd() * 6.28, r = heap ? Math.sqrt(rnd()) * 0.17 : 0.10 + Math.sqrt(rnd()) * 0.48;
    const c = heap ? SQ_FEET : MOM_LAST, x = c[0] + Math.cos(a) * r, z = c[1] + Math.sin(a) * r * 0.85, h = heap ? 0.34 * (1 - r / 0.19) : 0.11 * (1 - Math.max(0, r - 0.40) / 0.2);
    w.rest = [x, 0.008 + rnd() * Math.max(0.01, h), z]; w.go = rnd() * 0.9; w.up = 0.6 + rnd() * 0.8; }
  // Mom's overstuffed pocket on the hip toward us, with red corners showing
  const pk = s.pocket = new THREE.Group(), S = s.mom.scale; const bag = new THREE.Mesh(new THREE.SphereGeometry(0.070, 24, 16), new THREE.MeshStandardMaterial({ name: 'clay_pocket', color: '#6a5f8c', roughness: 0.9 })); bag.scale.set(1.0, 0.9, 0.42); bag.castShadow = true; pk.add(bag);
  for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(W.geometry, W.material); c.position.set(-0.03 + i * 0.022, 0.055 + (i % 2) * 0.01, 0.01); c.rotation.set(0, 0, rad(70 + i * 15)); pk.add(c); }
  pk.scale.setScalar(1 / S); s.mom.torso.add(pk); pk.position.set(-0.13 / S, -0.03 / S, 0.08 / S); s.pocketBag = bag;
  // the wrapper on her cheek after the burst
  s.cheek = new THREE.Mesh(W.geometry, W.material); s.cheek.scale.setScalar(0.9 / S); s.mom.head.add(s.cheek); s.cheek.visible = false;
  // the one Wren picks up
  s.lastW = new THREE.Mesh(W.geometry, W.material); s.scene.add(s.lastW);
  // the label on the jar: Wren's face, drawn
  { const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#f6f0df'; g.fillRect(0, 0, 256, 160); g.strokeStyle = '#3a3226'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.arc(128, 82, 46, 0, 6.3); g.stroke(); g.beginPath(); g.arc(110, 72, 4, 0, 6.3); g.arc(146, 72, 4, 0, 6.3); g.fill(); g.beginPath(); g.arc(128, 92, 18, 0.3, 2.84); g.stroke();
    g.beginPath(); g.moveTo(92, 44); g.quadraticCurveTo(128, 20, 164, 44); g.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const L = s.thing('JarLabel'); L.material = L.material.clone(); L.material.map = t; L.material.color.set('#ffffff'); }
}
export function base(s, c) {
  s.c = c; s.now = c.T; const M = s.M ??= marks(c.tm), t = c.T;
  bedroomLight(s, { at: t < M.help ? [-0.5, 0.7, -0.9] : t < M.helpful ? [0.25, 0.5, -0.7] : [0.15, 0.7, -0.6] });
}

// ==================================================================== the performance.  All times come from words and beats
export function marks(w) {
  return { open: w('b:open'), candy: w('w:open:candy'), tipJar: w('w:open:candy') + 0.15, cram: w('b:open') + 0.3, jarDown: w('w:open:candy') - 0.45, rise: w('e:open') - 1.05, lift: w('e:open') - 0.5,
    monster: w('b:monster'), mon: w('w:monster:monster'), bed: w('b:bed'), pop: w('b:bed') + 0.02, under: w('w:bed:under'), bedw: w('w:bed:bed'), hands: w('w:bed:bed') + 0.1,
    help: w('b:help'), down: w('b:help') + 0.55, hop: w('b:help') + 1.0, walk0: w('b:help') + 1.05, walk1: w('e:help') - 0.5, squeeze: w('e:help') - 1.7, outM: w('e:help') - 0.4,
    lead: w('b:lead'), him: w('w:lead:him'), hall: w('b:hall'), grabS: w('w:hall:he'), sleeps: w('w:hall:sleeps'), flip: w('e:hall') - 0.3, socks: w('b:socks'), slurp: w('e:socks') - 0.6,
    pack: w('b:pack'), bend: w('w:pack:pack') - 0.1, clump: w('w:pack:pack') + 0.15, shut: w('e:pack') - 1.4, carry: w('e:pack') - 1.0, pick: w('e:pack') - 0.55,
    helpful: w('b:helpful'), show: w('b:helpful') + 0.3, arms: w('w:helpful:mom') - 0.2, tight: w('b:tight'), squeeze1: w('w:tight:careful'), squeeze2: w('w:tight:tight'), burst: w('e:tight') - 2.5,
    framed: w('b:framed'), up: w('b:framed') + 0.05, fr: w('w:framed:framed'), last: w('b:last'), takeS: w('b:last') - 0.3, give: w('w:last:pack') - 0.25, end: w('e:last') };
}
export function afterActing(s, t) {
  s.now = t; const M = s.M; if (!M) return;
  mossAct(s, t, M); momAct(s, t, M); things(s, t, M); squintAct(s, t, M); wrenAct(s, t, M); things(s, t, M);
}

// ---- basket, jar, suitcase, wrappers
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new V(), _s = new V();
function things(s, t, M) {
  const m = s.mom, S = m.scale; m.torso.updateWorldMatrix(true, true);
  // basket: on the floor, on her far hip (L01 end .. L04), down in front of her
  if (t < M.lift) { s.basket.position.set(BASKET0[0], 0, BASKET0[1]); s.basket.rotation.set(0, rad(10), 0); }
  else if (t < M.down) { const hip = m.torso.localToWorld(new V(0.27 / S, -0.20 / S, -0.02 / S)); const k = sm(M.lift, M.lift + 0.3, t); s.basket.position.set(mix(BASKET0[0], hip.x, k), mix(0, hip.y - 0.16, k), mix(BASKET0[1], hip.z, k)); s.basket.quaternion.copy(m.group.quaternion); }
  else { const k = sm(M.down - 0.2, M.down + 0.1, t); s.basket.position.lerp(new V(BASKET_DOWN[0], 0, BASKET_DOWN[1]), k); s.basket.quaternion.slerp(E(0, 20, 0), k); }
  // the towel comes off when he shoots up
  if (t > M.pop) { const u = sm(M.pop, M.pop + 0.4, t); s.towel.position.set(-0.30 * u, -0.27 * u + 0.10 * Math.sin(Math.PI * u), 0.12 * u); s.towel.rotation.set(0, 0, rad(-70 * u)); if (u >= 1) { s.basket.remove(s.towel); s.scene.add(s.towel); s.towel.position.set(BASKET_DOWN[0] - 0.55, 0.0, -0.95); s.towel.rotation.set(0, 0, 0); s.towel.scale.set(1, 0.3, 1); } }
  // jar: in her arms, on the bed, upside down in Wren's hands, back on the bed
  const tipK = pulse(t, M.tipJar, M.tipJar + 0.9, 0.2);
  if (t < M.jarDown) { const lap = m.torso.localToWorld(new V(0.06 / S, -0.10 / S, 0.16 / S)); s.jar.position.copy(lap); s.jar.quaternion.copy(m.group.quaternion); }
  else { const k = sm(M.jarDown, M.jarDown + 0.3, t); s.jar.position.set(JAR_BED[0], JAR_BED[1], JAR_BED[2]); if (k < 1) { const lap = m.torso.localToWorld(new V(0.06 / S, -0.10 / S, 0.16 / S)); s.jar.position.lerp(lap, 1 - k); }
    if (tipK > 0) { s.jar.position.y += 0.30 * tipK; s.jar.position.z += 0.25 * tipK; s.jar.quaternion.copy(E(0, 0, 170 * sm(M.tipJar + 0.1, M.tipJar + 0.4, t) * (1 - sm(M.tipJar + 0.7, M.tipJar + 0.9, t)))); } else s.jar.quaternion.identity(); }
  // suitcase: under the bed (a corner out), dragged out and opened, shut and carried by Moss, in Mom's hands at the end
  const lidOpen = sm(M.flip - 0.05, M.flip + 0.25, t) * (1 - sm(M.shut, M.shut + 0.25, t)); s.lid.rotation.x = rad(-105 * lidOpen);
  if (t < M.grabS + 0.2) { s.suit.position.set(SUIT_IN[0], 0, SUIT_IN[1]); s.suit.rotation.set(0, rad(28), 0); }
  else if (t < M.carry) { const k = sm(M.grabS + 0.2, M.flip - 0.1, t), a = new V(SUIT_IN[0], 0, SUIT_IN[1]).lerp(new V(SUIT_OPEN[0], 0, SUIT_OPEN[1]), k); s.suit.position.copy(a); s.suit.rotation.set(0, rad(mix(28, -8, k)), 0); }
  else if (t < M.give - 0.3) { const h = s.moss.localToWorld(new V(0.30, 0.20, 0.30)), k = sm(M.carry, M.carry + 0.3, t); s.suit.position.lerp(h, k); s.suit.rotation.set(0, rad(-8), 0); }
  else { const h = m.torso.localToWorld(new V(0.0, -0.22 / S, 0.20 / S)), k = sm(M.give - 0.3, M.give + 0.1, t); s.suit.position.lerp(h, k); s.suit.quaternion.slerp(m.group.quaternion.clone().multiply(E(0, 90, 0)), k); }
  // the pocket: fuller and fuller, gone after the burst
  const full = 1 + 0.08 * sm(M.cram, M.jarDown, t) + 0.15 * pulse(t, M.squeeze1, M.squeeze1 + 0.25, 0.08) + 0.22 * sm(M.squeeze2, M.burst, t);
  s.pocketBag.scale.set(1.0 * full, 0.9 * full, 0.42 * full); s.pocket.visible = t < M.burst + 0.02 && t > M.cram - 0.3; s.cheek.visible = t > M.burst + 1.2;
  if (s.cheek.visible) { s.cheek.position.set(0.055 / S, 0.02 / S, 0.06 / S); s.cheek.rotation.set(0, rad(60), rad(30)); }
  const pocketW = s.pocket.getWorldPosition(new V());
  // the wrappers
  const put = (i, p, yaw, roll = 0, sc = 1) => { const w = s.wrList[i]; _q.setFromEuler(new THREE.Euler(roll, yaw, w.roll)); _s.setScalar(w.sc * sc); _p.set(...p); _m.compose(_p, _q, _s); s.wr.setMatrixAt(i, _m); };
  const hide = i => { _m.makeScale(0, 0, 0); s.wr.setMatrixAt(i, _m); };
  const fall = (i, t0, to, from = pocketW) => { const u = sat((t - t0) / 0.30); if (u <= 0) return hide(i); put(i, [mix(from.x, to[0], u), mix(from.y, to[1], u) + 0.06 * Math.sin(Math.PI * u), mix(from.z, to[2], u)], s.wrList[i].yaw + u * 3, u < 1 ? u * 4 : 0); };
  // trail: one per step behind her back (L04)
  TRAIL.forEach((p, i) => { const t0 = mix(M.walk0, M.walk1, (i + 0.5) / TRAIL.length); if (i === TRAIL.length - 1 && t > M.pick) return hide(i); fall(i, t0, [p[0], 0.006, p[1]]); });
  // clump into the suitcase (L08), then they go with it
  for (let i = 5; i < 13; i++) { if (t < M.clump || t > M.shut) { hide(i); continue; } const u = sat((t - M.clump - (i - 5) * 0.03) / 0.35), sp = s.suit.position; put(i, [mix(pocketW.x, sp.x + ((i % 3) - 1) * 0.05, u), mix(pocketW.y, sp.y + 0.04, u), mix(pocketW.z, sp.z + ((i % 2) - 0.5) * 0.06, u)], s.wrList[i].yaw, 0); }
  // lap (frame 1): she crams them away one by one
  for (let i = 13; i < 19; i++) { const gone = M.cram + (i - 13) * 0.28; if (t > gone) { hide(i); continue; } const lap = m.torso.localToWorld(new V((-0.07 + (i - 13) * 0.028) / S, -0.30 / S, (0.18 + (i % 2) * 0.04) / S)); put(i, lap.toArray(), s.wrList[i].yaw, 0.2); }
  // the burst: up out of the pocket, over everyone, down into the pile
  for (let i = 19; i < s.wrList.length; i++) { const w = s.wrList[i], t0 = M.burst + w.go * 0.5; if (t < t0) { hide(i); continue; } const u = sat((t - t0) / (0.55 + w.up * 0.5)), r = w.rest;
    put(i, [mix(pocketW.x, r[0], u), mix(pocketW.y, r[1], u) + w.up * Math.sin(Math.PI * Math.min(1, u * 1.15)) * 0.9, mix(pocketW.z, r[2], u)], w.yaw + (1 - u) * 6, (1 - u) * 5); }
  s.wr.instanceMatrix.needsUpdate = true;
  // the last wrapper in Wren's hand
  if (t > M.pick) { const h = s.wren.handR.getWorldPosition(new V()); s.lastW.position.copy(h); s.lastW.visible = t < M.burst; } else { s.lastW.visible = false; }
  if (t > M.pick) s.lastW.rotation.set(0, 0, rad(80));
}

// ==================================================================== Squint
const SQ = {
  blank: [1.18, 34, 0, 62, 0.95, 0.120, 0, 0.094, -0.04], huge: [1.85, 70, 0, 76, 1.16, 0.190, -0.06, 0.084, -0.10], proud: [1.24, 22, -10, 56, 1.05, 0.130, -0.12, 0.120, 0.28],
  study: [1.50, 60, -2, 72, 0.95, 0.158, 0.06, 0.092, -0.12], keen: [1.45, 62, -4, 74, 0.92, 0.160, -0.10, 0.108, 0.10], stern: [1.30, 30, 8, 60, 0.95, 0.120, 0.14, 0.108, -0.20],
  alarm: [1.62, 74, 0, 80, 0.78, 0.176, -0.06, 0.096, -0.34], cross: [1.34, 34, 10, 64, 0.96, 0.124, 0.16, 0.112, -0.30],
};
function speak(s, n, t) { const T = globalThis.BT?.timeline ?? s.tl, a = T?.mouth?.[n]; if (!a) return 0; const f = t * T.fps - 0.5, i = Math.floor(f), g = j => a[Math.min(a.length - 1, Math.max(0, j))] ?? 0; return mix(g(i), g(i + 1), f - i) * 0.7 + 0.15 * (g(i - 1) + g(i + 2)); }
function squintAct(s, t, M) {
  const q = s.squint, G = q.group;
  const arm = (S, a, k) => { if (k <= 0) return; const m = S === 'L' ? 1 : -1; q['arm' + S].quaternion.slerp(E(-a[0], 0, m * a[1]), k); q['elbow' + S].quaternion.slerp(E(-a[3], 0, 0), k); };
  // in the basket: only his rim under the towel until he shoots up; he rides on her hip
  if (t < M.hop) { const b = s.basket.position, sink = t < M.pop ? 0.43 : mix(0.43, -0.10, sm(M.pop, M.pop + 0.18, t)); G.position.set(b.x, b.y - sink + 0.03, b.z);
    G.quaternion.copy(s.basket.quaternion).multiply(E(0, t < M.lift ? 30 : -30, 0)); if (t > M.down - 0.3) G.position.y = mix(G.position.y, -0.12, sm(M.down - 0.3, M.down, t)); }
  if (t > M.down && t < M.hop) { const u = sm(M.down + 0.15, M.hop, t); G.position.y += 0.20 * Math.sin(Math.PI * u); G.position.x = mix(G.position.x, SQ_OUT[0], u); G.position.z = mix(G.position.z, SQ_OUT[1], u); }
  // L03: points under the bed (the gap is in the picture)
  arm('R', [80, 8, 0, 6], pulse(t, M.under - 0.15, M.help, 0.12));
  // L05 bent over the trail, then points at Moss
  arm('R', [70, 12, 0, 6], pulse(t, M.him - 0.1, M.hall, 0.12));
  // L06 drags the case by its corner
  const drag = pulse(t, M.grabS + 0.1, M.flip, 0.1); if (drag > 0) { q.torso.quaternion.slerp(E(34, 0, 0), drag); arm('R', [50, 10, 0, 6], drag); arm('L', [50, 10, 0, 6], drag); }
  arm('R', [64, 8, 0, 6], pulse(t, M.sleeps, M.socks, 0.12));
  // L10 buried to the rim; L11 up out of the pile, arms spread in front of her
  const bury = sm(M.burst + 0.4, M.burst + 1.6, t) * (1 - sm(M.up, M.up + 0.25, t)); if (bury > 0) G.position.y -= 0.30 * bury;
  if (t > M.up) { G.position.y += 0.11 * sm(M.up, M.up + 0.25, t); const wide = sm(M.up + 0.1, M.up + 0.35, t); arm('L', [12, 84, 0, 10], wide); arm('R', [12, 84, 0, 10], wide); }
  G.updateWorldMatrix(true, true);
  const ks = [[0, 'blank'], [M.pop, 'huge'], [M.bedw, 'proud'], [M.help + 0.5, 'keen'], [M.lead, 'study'], [M.him, 'proud'], [M.hall, 'stern'], [M.socks + 0.3, 'cross'], [M.pack, 'blank'], [M.burst, 'alarm'], [M.up, 'huge'], [M.fr, 'proud'], [M.last + 0.3, 'blank']];
  let v = SQ[ks[0][1]]; for (let i = 1; i < ks.length; i++) { const u = t - ks[i][0]; if (u > 0) v = mix3(v, SQ[ks[i][1]], sm(0, 0.20, u)); }
  const lv = speak(s, 'squint', t), lookAt = t > M.lead && t < M.him ? [0, -0.6] : [0.3, 0.05];
  s.sq.update({ swell: v[0], lid: v[1], lidTilt: v[2], low: v[3], pupil: v[4], look: lookAt, gaze: 0, ownBlinks: true, blink: blinks(t, 0.19, 2.4), brow: { y: v[5] + 0.010 * lv, tilt: v[6], curve: -0.26, thick: 0.0182 }, mouth: { w: v[7] * (1 + 0.10 * Math.sin(t * 19) * lv), open: 0.006 + 0.046 * Math.min(1, lv * 1.4), smile: v[8] } });
}

// ==================================================================== Mom and Wren
const MOMF = {
  chew: { lid: [30, 30], low: 46, lidT: -3, browY: [0.10, 0.12], browT: [0.04, 0.04], mouth: { w: 0.36, c: 0.06, s: 0.10, x: 0.04 } },
  shock: { lid: [58, 58], low: 72, lidT: -3, browY: [0.40, 0.40], browT: [-0.10, -0.10], mouth: { w: 0.40, c: -0.06, s: 0, x: 0 } },
  bright: { lid: [34, 34], low: 40, lidT: -2, browY: [0.26, 0.30], browT: [0.10, 0.10], mouth: { w: 0.48, c: 0.16, s: 0.05, x: 0 } },
  warm: { lid: [28, 28], low: 40, lidT: -2, browY: [0.12, 0.16], browT: [0.08, 0.08], mouth: { w: 0.46, c: 0.12, s: 0.04, x: 0 } },
  squeezed: { lid: [14, 14], low: 66, lidT: 3, browY: [0.30, 0.34], browT: [0.30, 0.30], mouth: { w: 0.42, c: -0.08, s: 0, x: 0 } },
  dry: { lid: [24, 28], low: 54, lidT: -4, browY: [-0.02, 0.44], browT: [-0.02, 0.04], mouth: { w: 0.40, c: 0.03, s: 0.07, x: 0 } },
};
const WRENF = {
  shock: { lid: [64, 64], low: 74, lidT: 3, browY: [0.55, 0.62], browT: [0.30, 0.30], mouth: { w: 0.28, c: -0.05, s: 0, x: 0.04 } },
  worry: { lid: [52, 52], low: 66, lidT: 4, browY: [0.40, 0.44], browT: [0.34, 0.34], mouth: { w: 0.36, c: -0.10, s: 0.02, x: 0 } },
  flat: { lid: [20, 24], low: 56, lidT: -4, browY: [-0.10, 0.02], browT: [-0.06, -0.06], mouth: { w: 0.40, c: -0.07, s: 0, x: 0 } },
  set: { lid: [26, 26], low: 54, lidT: -4, browY: [-0.18, -0.18], browT: [-0.12, -0.10], mouth: { w: 0.36, c: -0.06, s: 0, x: 0 } },
  call: { lid: [40, 40], low: 60, lidT: -2, browY: [0.26, 0.32], browT: [0, 0], mouth: { w: 0.42, c: 0.04, s: 0.02, x: 0 } },
  fond: { lid: [26, 28], low: 36, lidT: -3, browY: [0.10, 0.22], browT: [0.06, 0.06], mouth: { w: 0.48, c: 0.14, s: 0.06, x: 0 } },
};
const flatF = f => [...f.lid, f.low, f.lidT, ...f.browY, ...f.browT, f.mouth.w, f.mouth.c, f.mouth.s, f.mouth.x], unF = v => ({ lid: [v[0], v[1]], low: v[2], lidT: v[3], browY: [v[4], v[5]], browT: [v[6], v[7]], mouth: { w: v[8], c: v[9], s: v[10], x: v[11] } });
function faceAt(t, ks, SETS) { let v = flatF(SETS[ks[0][1]]); for (let i = 1; i < ks.length; i++) { const k = sm(ks[i][0], ks[i][0] + 0.22, t); if (k > 0) v = mix3(v, flatF(SETS[ks[i][1]]), k); } return unF(v); }
function talk(f, lv, t) { if (lv < 0.05) return; const o = Math.min(1, lv * 1.5); f.mouth.open = 0.15 * o; f.mouth.w *= 1 + 0.12 * Math.sin(t * 17) * o; f.mouth.teeth = 0.25; f.browY = f.browY.map(x => x + 0.14 * o); }
const reach = (ch, side, at, k, hand = 'open') => { if (k > 0.02) { const J = ['arm', 'elbow', 'hand'].map(n => ch[n + side]), old = J.map(o => o.quaternion.clone()); grab(ch, side, at, { hand }); if (k < 1) J.forEach((o, i) => o.quaternion.copy(old[i].slerp(o.quaternion.clone(), k))); } };
function momAct(s, t, M) {
  const m = s.mom, S = m.scale; soften(m); drape(m); m.group.updateWorldMatrix(true, true);
  const sqLens = s.squint.group.getObjectByName('GlassFront').getWorldPosition(new V()).toArray(), wrenHead = s.wren.head.getWorldPosition(new V()).toArray();
  const target = t < M.candy ? JAR_BED : t < M.bed ? wrenHead : t < M.help ? [0.40, 0.2, BF] : t < M.pack ? sqLens : t < M.helpful ? s.suit.position.toArray() : t < M.framed ? wrenHead : t < M.last ? sqLens : wrenHead;
  aim(m, target, { w: 0.8, yaw: 70, pitch: 40 });
  // frame 1: right hand crams wrappers into the pocket, left arm round the jar; then the jar goes on the bed and the left hand takes the basket
  if (t < M.jarDown + 0.3) { const p = s.pocket.getWorldPosition(new V()), up = 0.06 * Math.abs(Math.sin((t - M.cram) * 7)); reach(m, 'R', [p.x, p.y + 0.04 + up, p.z + 0.03], sm(M.cram - 0.2, M.cram, t) * (1 - sm(M.jarDown - 0.2, M.jarDown, t)), 'grip');
    reach(m, 'L', s.jar.position.clone().add(new V(-0.06, 0.10, 0.02)).toArray(), 1 - sm(M.jarDown + 0.1, M.jarDown + 0.3, t), 'grip'); }
  if (t > M.lift - 0.2 && t < M.down + 0.1) reach(m, 'L', s.basket.position.clone().add(new V(0, 0.27, 0)).toArray(), pulse(t, M.lift - 0.1, M.down, 0.15), 'grip');
  if (t > M.down - 0.4 && t < M.down + 0.2) { const b = s.basket.position; reach(m, 'R', [b.x + 0.18, b.y + 0.27, b.z], pulse(t, M.down - 0.35, M.down, 0.12), 'grip'); }
  // L08: bends over the case
  const bend = pulse(t, M.bend, M.shut - 0.1, 0.2); if (bend > 0) { m.torso.quaternion.slerp(E(24, 0, 0), bend); reach(m, 'R', s.suit.position.clone().add(new V(0, 0.18, 0)).toArray(), bend); }
  // L10: squeezed; L11 nods; L12 hands out for the case
  const sq = pulse(t, M.squeeze1, M.squeeze1 + 0.3, 0.1) + pulse(t, M.squeeze2, M.burst + 0.2, 0.1); if (sq > 0) m.torso.scale.set(1 - 0.05 * sq, 1 + 0.03 * sq, 1 - 0.05 * sq); else m.torso.scale.set(1, 1, 1);
  if (t > M.up && t < M.last) m.head.quaternion.multiply(E(12 * Math.max(0, Math.sin((t - M.up) * 9)) * pulse(t, M.up + 0.2, M.last - 0.3, 0.1), 0, 0));
  if (t > M.give - 0.4) { const sp = s.suit.position; reach(m, 'L', [sp.x - 0.10, sp.y, sp.z], sm(M.give - 0.4, M.give, t), 'grip'); reach(m, 'R', [sp.x + 0.10, sp.y, sp.z], sm(M.give - 0.4, M.give, t), 'grip'); }
  const e = eyesTo(m, target), f = faceAt(t, [[0, 'chew'], [M.open + 0.3, 'shock'], [M.monster, 'shock'], [M.mon, 'dry'], [M.help, 'bright'], [M.lead, 'warm'], [M.pack, 'bright'], [M.helpful + 0.6, 'warm'], [M.tight, 'squeezed'], [M.burst + 0.3, 'shock'], [M.framed, 'warm'], [M.last + 0.6, 'dry']], MOMF);
  if (t < M.open + 0.3) { f.mouth.w *= 1 + 0.10 * Math.sin(t * 13); f.mouth.s = 0.10 + 0.04 * Math.sin(t * 11); }
  f.look = [e[0], e[1]]; talk(f, speak(s, 'mom', t), t); m.face.shape(f, blinks(t, 0.31, 2.9));
}
function wrenAct(s, t, M) {
  const w = s.wren; drape(w); w.group.updateWorldMatrix(true, true);
  const momHead = s.mom.head.getWorldPosition(new V()).toArray(), pocket = s.pocket.getWorldPosition(new V()).toArray();
  const target = t < M.monster ? s.jar.position.toArray() : t < M.help ? [0.40, 0.2, BF] : t < M.socks ? s.moss.position.clone().add(new V(0, 0.4, 0)).toArray() : t < M.pack ? s.squint.group.getObjectByName('GlassFront').getWorldPosition(new V()).toArray() : t < M.pick - 0.6 ? momHead : t < M.helpful ? [LAST_W[0], 0.02, LAST_W[1]] : t < M.arms ? pocket : t < M.last ? momHead : t < M.give - 0.3 ? s.suit.position.toArray() : momHead;
  aim(w, target, { w: 0.85, yaw: 70, pitch: 50 });
  // L01: tips the jar upside down with both hands
  const tip = pulse(t, M.tipJar - 0.05, M.tipJar + 0.85, 0.15); if (tip > 0) { const j = s.jar.position; reach(w, 'L', [j.x - 0.07, j.y + 0.10, j.z], tip, 'grip'); reach(w, 'R', [j.x + 0.07, j.y + 0.10, j.z], tip, 'grip'); }
  // L07: arms out in front of Moss
  const guard = pulse(t, M.socks + 0.1, M.pack + 0.2, 0.15); if (guard > 0) { w.armL.quaternion.slerp(E(-20, 0, 70), guard); w.armR.quaternion.slerp(E(-20, 0, -70), guard); }
  // L08: bends and picks up the last wrapper
  const pk = pulse(t, M.pick - 0.35, M.pick + 0.25, 0.2); if (pk > 0) { w.torso.quaternion.slerp(E(28, 0, 0), pk); w.legL.quaternion.slerp(E(-75, 0, 0), pk); w.legR.quaternion.slerp(E(-75, 0, 0), pk); w.kneeL.quaternion.slerp(E(115, 0, 0), pk); w.kneeR.quaternion.slerp(E(115, 0, 0), pk); w.group.position.y -= 0.24 * pk; w.group.updateWorldMatrix(true, true); reach(w, 'R', [LAST_W[0], 0.03, LAST_W[1]], pk, 'grip'); }
  // L09: holds it up beside the pocket, then opens her arms; L10: hugs round the middle
  const show = pulse(t, M.show, M.arms, 0.2); if (show > 0) reach(w, 'R', [pocket[0] + 0.05, pocket[1] + 0.02, pocket[2] + 0.12], show, 'grip');
  const open = pulse(t, M.arms, M.tight + 0.1, 0.15); if (open > 0) { w.armL.quaternion.slerp(E(-50, 0, 80), open); w.armR.quaternion.slerp(E(-50, 0, -80), open); }
  const hug = pulse(t, M.tight, M.burst + 0.6, 0.2); if (hug > 0) { s.mom.torso.updateWorldMatrix(true, true); const S = s.mom.scale; const a = s.mom.torso.localToWorld(new V(0.13 / S, -0.15 / S, 0.0)), b = s.mom.torso.localToWorld(new V(-0.13 / S, -0.15 / S, 0.0)); reach(w, 'L', a.toArray(), hug); reach(w, 'R', b.toArray(), hug); }
  // L12: takes the case from Moss and puts it in Mom's hands
  const carry = pulse(t, M.takeS, M.give + 0.1, 0.15); if (carry > 0) { const sp = s.suit.position; reach(w, 'L', [sp.x - 0.06, sp.y + 0.06, sp.z + 0.06], carry, 'grip'); reach(w, 'R', [sp.x + 0.06, sp.y + 0.06, sp.z + 0.06], carry, 'grip'); }
  const e = eyesTo(w, target), f = faceAt(t, [[0, 'call'], [M.candy, 'shock'], [M.monster + 0.3, 'worry'], [M.lead, 'worry'], [M.socks, 'set'], [M.pick - 0.4, 'flat'], [M.show + 0.4, 'set'], [M.arms, 'fond'], [M.burst, 'flat'], [M.last, 'fond']], WRENF);
  f.look = [e[0], e[1]]; talk(f, speak(s, 'wren', t), t); w.face.shape(f, blinks(t, 0.37, 2.6));
}

// ==================================================================== Moss: flat under the bed, hands up, squeezes out, packs, slides back
function mossAct(s, t, M) {
  const g = s.moss; let at = MOSS_IN, sy = MOSS_SQ, yaw = 0;
  const out = sm(M.squeeze, M.outM, t), back = sm(M.give - 0.1, M.end - 0.2, t), step = sm(M.carry, M.carry + 0.6, t);
  if (out > 0) { at = [mix(MOSS_IN[0], MOSS_OUT[0], out), mix(MOSS_IN[1], MOSS_OUT[1], out)]; sy = mix(MOSS_SQ, 1, sm(0.55, 1, out)) * (1 + 0.08 * Math.sin(Math.PI * sm(0.8, 1, out) * 2)); }
  if (step > 0) at = [mix(MOSS_OUT[0], MOSS_DOOR[0], step), mix(MOSS_OUT[1], MOSS_DOOR[1], step)];
  if (back > 0) { at = [mix(MOSS_DOOR[0], 0.55, back), mix(MOSS_DOOR[1], -1.46, back)]; sy = mix(1, MOSS_SQ, sm(0.3, 0.7, back)); yaw = 180 * sm(0, 0.3, back); }
  g.position.set(at[0], 0, at[1]); g.scale.set(1 + (1 - sy) * 0.25, sy, 1 + (1 - sy) * 0.15); g.rotation.set(0, rad(yaw), 0);
  // hands: hidden in the dark, rise in surrender on 'bed', always up after that (counter-squashed so they keep their size)
  const rise = sm(M.hands, M.hands + 0.4, t), wave = 0.06 * Math.sin(t * 5);
  for (const [i, a] of s.mossArms.entries()) { const as = out <= 0 ? 1.7 : 1.2; a.scale.set(as, as / sy, as); a.rotation.set(rad(-10), 0, rad((i ? -1 : 1) * (12 + 10 * wave))); a.visible = rise > 0.01; a.position.y = mix(0.10, 0.34, rise) ; }
  const under = out <= 0; s.mossArms.forEach((a, i) => { a.position.z = under ? 0.56 : 0.18; a.position.x = (i ? 1 : -1) * (under ? 0.14 : 0.36); }); //          // hands stick out from the gap's edge while he is under
  // the sock: hanging from his mouth, slurped in on L07
  const sl = sm(M.slurp, M.slurp + 0.4, t); s.sock.visible = out > 0.6 && sl < 1; s.sock.scale.set(1, 1 / Math.max(0.3, sy) * (1 - sl), 1); s.sock.position.y = 0.40 + 0.12 * sl;
  // a puzzled tilt at the suitcase
  if (t > M.flip && t < M.socks + 0.5) g.rotation.z = rad(8 * sm(M.flip, M.flip + 0.3, t));
}

// ==================================================================== before each picture
export function beforeRender(s, info) {
  bedroomDraw(s, info, { draft: DRAFT });
}
