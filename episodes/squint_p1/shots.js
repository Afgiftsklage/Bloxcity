// INSPECTOR SQUINT, pilot 1: "WHO Walked on Mom's CLEAN Floor?" (staged 22 Dec 2026 on ESTIMATED line lengths: tools/estimate-voices.mjs).
// He steps in his own jam toast, prints it across Mom's clean floor, accuses Wren, runs from his own footprints, and ends up mopping them himself, printing.
//   MAP: door LEFT, table MIDDLE, stools RIGHT.  +z is toward us.  Everything is timed on words and beats, so real voices only need `npm run retime`.
//   Who does what:  scene.tracks = where everybody walks and when;  afterActing = hands, props, the lift, heads and faces;  CUTS = the camera.
//   ONLY THE EVIDENCE IS RED: jam, soles, prints.  Captions and end card are gold and white (script.json `key`).
//   Framing rule: faces above 60 % of the height, prints between 40 and 63 %, because captions sit at 68 % and the apps cover the bottom 20 %.
import * as THREE from 'three';
import * as cam from '../../web/src/engine/cam.js';
import { SQUINT2 } from '../../web/src/squint2.js';
import { FAMILY, FACES, FACES2, grab, drape, soften } from '../../web/src/squint-family.js';
import { key, lower, aim, eyesTo, under, stance } from '../../web/src/squint-carry.js';
import { KITCHEN, kitchenLook, dressKitchen, kitchenLight, kitchenDraw, Prints } from '../../web/src/squint-kitchen.js';
import { reach } from '../../web/src/squint-cast.js';
import { applyFraming } from '../../web/src/engine/camera.js';
import { GAIT } from '../../web/src/engine/tracks.js';
import { rad, blinks } from '../../web/src/engine/util.js';

const DRAFT = new URLSearchParams(globalThis.location?.search ?? '').has('draft');
if (globalThis.document) kitchenLook();
GAIT.scamper = { name: 'run', speed: 0.62, amp: 44, step: 0.33 }; GAIT.dash = { name: 'run', speed: 1.5, amp: 50, step: 0.50 };
export const characters = { squint: SQUINT2, wren: FAMILY.wren3, mom: FAMILY.mom3 }, props = KITCHEN.props, set = KITCHEN.set, acting = { life: 0.75, gaze: 0, spring: 1 };

// ==================================================================== the lines
export const beats = [
  { id: 'crime', dur: 0.85, music: 'sneak', sfx: [{ at: 0.03, name: 'squish', gain: 0.5 }, { at: 0.24, name: 'squish', gain: 0.42 }, { at: 0.46, name: 'squish', gain: 0.38 }, { at: 0.7, name: 'squish', gain: 0.32 }], shots: [] },
  { id: 'who', line: 'L01', pad: [0.05, 0.15], min: 2.1, shots: [] },
  { id: 'proof', line: 'L02', pad: [0.1, 0.15], min: 2.2, sfx: [{ at: 'w:proof:have', name: 'squish', gain: 0.3 }], shots: [] },
  { id: 'rule', line: 'L03', pad: [0.1, 0.25], min: 2.9, sfx: [{ at: 'w:rule:movie+0.05', name: 'squish', gain: 0.45 }, { at: 'w:rule:movie+0.38', name: 'squish', gain: 0.42 }, { at: 'w:rule:movie+0.72', name: 'squish', gain: 0.42 }], shots: [] },
  { id: 'swap', line: 'L04', pad: [0.25, 0.3], min: 2.8, sfx: [{ at: 'b:swap+0.1', name: 'squish', gain: 0.3 }, { at: 'w:swap:mop', name: 'whoosh', gain: 0.25 }, { at: 'w:swap:mop+0.14', name: 'thud', gain: 0.35 }], shots: [] },
  { id: 'prints', line: 'L05', pad: [0.15, 0.35], min: 1.7, sfx: [{ at: 'w:prints:footprints', name: 'glide', gain: 0.2 }, { at: 'w:prints:footprints+0.35', name: 'tick', gain: 0.4 }], shots: [] },
  { id: 'big', line: 'L06', pad: [0.1, 0.2], min: 2.0, sfx: [{ at: 'w:big:to+0.1', name: 'squish', gain: 0.45 }, { at: 'w:big:to+0.45', name: 'squish', gain: 0.45 }, { at: 'w:big:to+0.8', name: 'squish', gain: 0.45 }], shots: [] },
  { id: 'helper', line: 'L07', pad: [0.35, 0.9], min: 3.8, music: 'chase', sfx: [{ at: 'b:helper', name: 'squeak', gain: 0.25 }, { at: 'b:helper+0.36', name: 'sting', gain: 0.3 }, { at: 'w:helper:behind-0.05', name: 'whoosh', gain: 0.35 }, ...[0, 1, 2, 3, 4, 5, 6].map(i => ({ at: `w:helper:behind+${(0.1 + i * 0.3).toFixed(2)}`, name: 'squish', gain: 0.34 }))], shots: [] },
  { id: 'hold', line: 'L08', pad: [0.1, 0.3], min: 2.1, music: 'stop', sfx: [{ at: 'w:hold:hold+0.1', name: 'cloth', gain: 0.5 }, { at: 'w:hold:hold+0.4', name: 'whoosh', gain: 0.3 }], shots: [] },
  { id: 'gone', line: 'L09', pad: [0.3, 0.4], min: 1.9, sfx: [{ at: 'b:gone+0.1', name: 'cricket', gain: 0.25 }], shots: [] },
  { id: 'back', line: 'L10', pad: [0.75, 0.5], min: 2.2, sfx: [{ at: 'w:back:hes-0.07', name: 'squish', gain: 0.9 }, { at: 'w:back:hes-0.07', name: 'thud', gain: 0.45 }, { at: 'w:back:hes+0.5', name: 'whoosh', gain: 0.3 }], shots: [] },
  { id: 'caught', line: 'L11', pad: [0.15, 0.2], min: 1.9, shots: [] },
  { id: 'where', line: 'L12', pad: [0.1, 0.5], min: 1.3, shots: [] },
  { id: 'down', line: 'L13', pad: [0.1, 1.0], min: 2.4, sfx: [{ at: 'w:down:down+0.3', name: 'drip', gain: 0.4 }], shots: [] },
  { id: 'shoes', line: 'L14', pad: [0.15, 0.35], min: 1.9, music: 'return', shots: [] },
  { id: 'verdict', line: 'L15', pad: [0.15, 0.45], min: 2.2, sfx: [{ at: 'w:verdict:shoes', name: 'squish', gain: 0.85 }, { at: 'w:verdict:shoes', name: 'thud', gain: 0.4 }, { at: 'w:verdict:mop+0.05', name: 'thud', gain: 0.35 }], shots: [] },
  { id: 'film', dur: 1.15, music: 'finale', sfx: [{ at: 0.1, name: 'chomp', gain: 0.35 }, { at: 'b:film+0.25', name: 'squish', gain: 0.45 }, { at: 'b:film+0.6', name: 'squish', gain: 0.45 }, { at: 'b:film+0.95', name: 'squish', gain: 0.45 }, { at: 0.8, name: 'chomp', gain: 0.3 }], shots: [] },
  { id: 'again', line: 'L16', pad: [0.1, 0.62], sfx: [{ at: 'b:again+0.2', name: 'squeak', gain: 0.22 }], shots: [], cards: [{ style: 'end', text: 'Follow for more!', at: -1.2 }] },
];

// ==================================================================== staging (metres)
const K = 0.46, PIT = (0.30 + 0.185) * K;
const TOAST = [0.60, -0.28], DOOR = [-0.92, -1.16], HOP = [-0.84, -0.84], S1 = [0.36, -0.22], S2 = [-0.28, -0.14], STOOL = [0.95, -0.72], STOOL2 = [1.46, -0.80];
const W1 = [0.90, -0.24], W2 = [0.165, 0.04], WF = -62, MD = [-0.98, -1.62], MM = [-0.80, 0.00];
const STRIP = { z: 0.44, x: [0.34, -0.14] }, SEATS = { mom: [-0.36, -0.26], wren: [0.24, -0.26] };
const STRUT = { torso: [-7, 0, 0], armL: [-14, 20, 0], armR: [-14, 20, 0], elbowL: 48, elbowR: 48 }, RUN = { torso: [10, 0, 0], armL: [20, 30, 0], armR: [20, 30, 0], elbowL: 80, elbowR: 80 }, SIT = { legL: 80, legR: 76, kneeL: 74, kneeR: 66 };
const STILL = { torso: [0, 0, 0], armL: [0, 16, 0], armR: [0, 16, 0], elbowL: 20, elbowR: 20 };
const HUG = { ...SIT, torso: [4, 0, 0], armL: [34, 6, 0], armR: [34, 6, 0], elbowL: 70, elbowR: 70 };
const seat = (hip, sc) => 0.51 + 0.065 - hip * sc;                      // how high the figure stands so that its hips are on the stool

export const scene = {
  tracks: {
    squint: [
      { t: 0, at: TOAST, face: -90, pose: STRUT, gait: 'scamper', swing: 0.7 },
      { t: 'w:who:clean+0.15', at: DOOR, via: [[0.25, -0.20], [-0.30, -0.26], [-0.74, -0.70]], leave: -0.72, face: 20 },
      { t: 'w:proof:wren+0.35', at: HOP, leave: 'b:proof-0.05', speed: 1.0, face: 44, pose: STILL },
      { t: 'e:rule', at: S1, via: [[-0.46, -0.26], [0.0, -0.17]], leave: 'w:rule:mops+0.1', speed: 0.9, face: 78, pose: STRUT, poseAt: 'w:rule:mops+0.1' },
      { t: 'b:swap', pose: STILL },
      { t: 'b:prints', face: 40, pose: STILL },
      { t: 'b:big', face: 20, pose: STILL },
      { t: 'e:big-0.05', at: S2, via: [[0.10, -0.06]], leave: 'w:big:to', speed: 0.7, pose: STRUT, poseAt: 'w:big:to', face: -88 },
      { t: 'b:helper', face: 60, turn: 0.34, pose: STILL },
      { t: 'w:hold:hold+0.42', at: [-0.50, 0.30], via: [[-0.82, -0.34], [-0.90, -0.95], [-0.62, -1.32], [0.28, -1.32], [0.57, -1.12], [0.60, -0.45], [0.62, 0.10], [0.34, 0.37], [-0.04, 0.37]], leave: 'w:helper:behind-0.05', gait: 'dash', speed: 1.5, pose: RUN, poseAt: 'w:helper:behind-0.1', swing: 0.5 },
      { t: 'b:film', at: [STRIP.x[0], STRIP.z], snap: true, blend: 0.001, turn: 0.001, face: -90, pose: STILL, gait: 'scamper', swing: 0 },
      { t: 'b:again-0.05', at: [STRIP.x[1], STRIP.z], leave: 'b:film-0.05', speed: 0.62, face: -90 },
      { t: 'b:again', face: 62, turn: 0.30 },
    ],
    wren: [
      { t: 0, at: STOOL, y: seat(0.38, 1.40), face: -42, pose: HUG },
      { t: 'b:swap', at: W1, y: 0, snap: true, blend: 0.001, turn: 0.001, face: -84, pose: {} },
      { t: 'w:hold:squint', at: W2, leave: 'w:helper:behind+0.45', speed: 0.7, face: WF, swing: 0.3 },
      { t: 'b:caught', face: -92, turn: 0.45 },
      { t: 'b:film', at: SEATS.wren, y: seat(0.38, 1.40), snap: true, blend: 0.001, turn: 0.001, face: -10, pose: { ...SIT, torso: [-3, 0, 0], armL: [10, 14, 0], elbowL: 50, armR: [40, 8, 0], elbowR: 50 } },
    ],
    mom: [
      { t: 0, at: MD, face: 26, pose: {}, hide: true },
      { t: 'b:who+0.29', hide: false },
      { t: 'w:rule:movie+0.35', face: 172, turn: 0.55 },
      { t: 'e:rule', at: [-0.98, -2.55], leave: 'w:rule:night', speed: 1.0, face: 180 },
      { t: 'b:swap', hide: true },
      { t: 'b:caught+0.02', at: [-0.98, -2.35], snap: true, face: 10, hide: false },
      { t: 'e:where-0.25', at: MM, via: [[-1.0, -1.35], [-1.02, -0.45]], leave: 'b:caught+0.05', speed: 1.0, face: 84 },
      { t: 'b:film', at: SEATS.mom, y: seat(0.49, 1.62), snap: true, blend: 0.001, turn: 0.001, face: 8, pose: { ...SIT, legL: 82, legR: 84, kneeL: 70, kneeR: 78, torso: [-4, 0, 0], armR: [14, 10, 0], elbowR: 40, armL: [40, 6, 0], elbowL: 50 } },
    ],
  },
  camera: null,
};

// ==================================================================== the camera: one line per picture
const F = (pos, look, fov = 34, focus = null) => cam.F(pos, look, { fov, focus });
const CUTS = [          // [name, from, first framing, last framing (a slow push, or null), subject]
  ['strut', 0, F([-0.70, 0.62, 1.06], [0.30, 0.20, -0.40], 41, 'squint'), F([-1.00, 0.60, 1.16], [-0.26, 0.24, -0.44], 41, 'squint'), 'squint'],
  ['doorway', 'b:who+0.30', F([-0.10, 0.50, 0.95], [-0.86, 0.56, -1.50], 52, [-0.9, 1.2, -1.4]), F([-0.16, 0.52, 0.80], [-0.86, 0.56, -1.50], 52, [-0.9, 1.2, -1.4]), 'mom'],
  ['whisper', 'b:proof', F([-0.52, 0.42, 0.02], [-0.84, 0.35, -0.92], 36, 'squint'), F([-0.54, 0.42, -0.04], [-0.82, 0.35, -0.90], 36, 'squint'), 'squint'],
  ['toast', 'w:proof:have', F([0.16, 0.50, 0.46], [0.68, 0.00, -0.36], 36, [0.6, 0.03, -0.28]), F([0.20, 0.47, 0.38], [0.68, 0.01, -0.36], 36, [0.6, 0.03, -0.28]), null],
  ['eyes', 'b:rule', F([-0.62, 1.52, -0.42], [-0.90, 1.37, -1.56], 34, [-0.95, 1.4, -1.5]), F([-0.65, 1.52, -0.52], [-0.90, 1.37, -1.56], 34, [-0.95, 1.4, -1.5]), 'mom'],
  ['popcorn', 'w:rule:mops', F([0.12, 0.98, 0.72], [0.98, 0.76, -0.66], 38, 'wren'), F([0.18, 0.98, 0.64], [0.98, 0.76, -0.66], 38, 'wren'), 'wren'],
  ['march', 'w:rule:movie+0.1', F([0.14, 0.62, 1.35], [-0.60, 0.58, -0.86], 44, 'squint'), F([0.34, 0.56, 1.30], [0.06, 0.36, -0.50], 44, 'squint'), 'squint'],
  ['yours', 'b:swap', F([0.36, 0.44, 1.24], [0.45, 0.24, -0.24], 38, 'squint'), F([0.38, 0.43, 1.14], [0.45, 0.24, -0.24], 38, 'squint'), 'squint'],
  ['mop', 'w:swap:your#2', F([0.16, 0.88, 1.96], [0.60, 0.56, -0.26], 38, 'wren'), F([0.20, 0.88, 1.82], [0.60, 0.56, -0.26], 38, 'wren'), 'wren'],
  ['and', 'b:prints', F([-0.26, 1.08, -0.10], [0.84, 0.89, -0.17], 32, 'wren'), F([-0.20, 1.07, -0.11], [0.84, 0.89, -0.17], 32, 'wren'), 'wren'],
  ['trail', 'w:prints:footprints', F([1.02, 1.02, 0.66], [0.18, 0.10, -0.30], 40, 'squint'), F([0.98, 0.98, 0.60], [0.18, 0.11, -0.30], 40, 'squint'), 'squint'],
  ['wave', 'b:big', F([0.46, 0.44, 0.62], [0.34, 0.37, -0.22], 36, 'squint'), F([0.46, 0.44, 0.56], [0.33, 0.37, -0.22], 36, 'squint'), 'squint'],
  ['row', 'w:big:clue-0.1', F([-0.62, 0.52, 0.80], [0.06, 0.24, -0.20], 40, 'squint'), null, 'squint'],
  ['turn', 'b:helper', F([-0.92, 0.45, 0.72], [-0.20, 0.31, -0.14], 40, 'squint'), F([-0.84, 0.44, 0.62], [-0.20, 0.32, -0.14], 40, 'squint'), 'squint'],
  ['chase', 'w:helper:behind-0.05', F([-0.14, 2.50, 0.62], [-0.16, 0, -0.62], 60, [-0.14, 0.3, -0.6]), null, null],
  ['low', 'w:helper:me+1.02', F([-0.02, 0.34, 1.10], [0.0, 0.30, -1.2], 44, [0, 0.3, -1.36]), null, null],
  ['lift', 'b:hold', F([0.16, 0.92, 2.72], [0.10, 0.52, 0.0], 32, 'wren'), F([0.17, 0.98, 2.60], [0.115, 0.585, 0.0], 32, 'wren'), 'wren'],
  ['still', 'w:hold:still+0.15', F([0.46, 1.02, 1.90], [0.07, 0.80, 0.12], 38, [-0.1, 0.9, 0.12]), F([0.44, 1.02, 1.80], [0.04, 0.80, 0.12], 38, [-0.1, 0.9, 0.12]), 'wren'],
  ['gone', 'b:gone+0.2', F([-0.74, 0.96, 1.30], [-0.08, 0.86, 0.16], 34, [-0.12, 1.0, 0.18]), F([-0.72, 0.96, 1.22], [-0.08, 0.86, 0.16], 34, [-0.12, 1.0, 0.18]), 'squint'],
  ['stamp', 'b:back+0.12', F([-0.66, 0.46, 1.08], [-0.18, 0.24, -0.04], 38, [-0.24, 0.2, -0.06]), null, null],
  ['up', 'w:back:back+0.38', F([-0.70, 1.04, 1.74], [0.0, 0.68, 0.12], 36, [-0.1, 0.8, 0.12]), F([-0.68, 1.03, 1.64], [0.0, 0.68, 0.12], 36, [-0.1, 0.8, 0.12]), 'wren'],
  ['call', 'b:caught', F([-0.52, 1.10, 1.26], [-0.08, 0.93, 0.05], 36, 'wren'), F([-0.50, 1.10, 1.18], [-0.08, 0.93, 0.05], 36, 'wren'), 'wren'],
  ['where', 'b:where-0.24', F([0.02, 1.16, 2.10], [-0.44, 1.00, -0.10], 42, [-0.2, 1.0, 0.1]), null, null],
  ['look', 'b:down', F([0.00, 1.30, 0.84], [-0.66, 1.29, 0.02], 34, 'mom'), F([-0.03, 1.30, 0.78], [-0.66, 1.29, 0.02], 34, 'mom'), 'mom'],
  ['soles', 'w:down:down+0.05', F([-1.02, 0.70, 1.34], [-0.18, 0.72, 0.06], 41, [-0.22, 0.75, 0.08]), F([-0.98, 0.70, 1.26], [-0.18, 0.72, 0.06], 41, [-0.22, 0.75, 0.08]), 'squint'],
  ['mine', 'b:shoes', F([-0.40, 0.94, 1.12], [-0.20, 0.90, 0.06], 34, 'squint'), F([-0.40, 0.94, 1.02], [-0.20, 0.90, 0.06], 34, 'squint'), 'squint'],
  ['stare', 'w:shoes:shoes+0.42', F([0.16, 1.18, 0.86], [-0.70, 1.30, 0.0], 30, 'mom'), F([0.13, 1.18, 0.81], [-0.70, 1.30, 0.0], 30, 'mom'), 'mom'],
  ['verdict', 'b:verdict', F([-0.34, 0.90, 3.20], [-0.40, 0.62, 0.0], 40, [-0.3, 1.0, 0.0]), F([-0.34, 0.90, 3.08], [-0.40, 0.62, 0.0], 40, [-0.3, 1.0, 0.0]), 'mom'],
  ['splat', 'w:verdict:can', F([-0.34, 0.50, 1.10], [-0.28, 0.28, 0.06], 36, [-0.28, 0.4, 0.1]), null, 'squint'],
  ['cinema', 'b:film', F([0.0, 1.00, 3.90], [-0.02, 0.58, 0.0], 32, [0, 0.8, 0]), F([-0.02, 1.00, 3.76], [-0.03, 0.58, 0.0], 32, [0, 0.6, 0.3]), 'wren'],
  ['again', 'b:again+0.2', F([-0.46, 0.44, 1.54], [-0.08, 0.36, 0.43], 36, 'squint'), F([-0.45, 0.44, 1.46], [-0.08, 0.36, 0.43], 36, 'squint'), 'squint'],
  ['loop', 'w:again:my', F([0.0, 1.00, 3.80], [-0.02, 0.58, 0.0], 32, [0, 0.6, 0.3]), F([0.0, 1.00, 3.68], [-0.02, 0.58, 0.0], 32, [0, 0.6, 0.3]), 'squint'],
];
scene.camera = CUTS.map(([name, a, p, q, subject], i) => { const b = CUTS[i + 1]?.[1] ?? 'end'; return cam.seg('kitchen', a, b, cam.take(p, q ? [{ move: 'push', to: q, at: a, end: b === 'end' ? 'e:again' : b, ease: 'out' }] : []), { subject, name, cut: true }); });

// ==================================================================== props, light
export function setup(s) {
  dressKitchen(s, { squint: { point: true }, looks: { wren: 'wren3', mom: 'mom4' }, table: [-0.24, 0.25], put: { Toast: [TOAST[0], TOAST[1], 24, 0, 1.42], Stool: [...STOOL, 12], Stool2: [...STOOL2, 40], PopBowl: [...STOOL, 0, 0.503], Bucket: [0.98, -1.24, 0, 0, 0.95], Mop: [1.18, -0.40, 0], JamJar: [0.27, -0.70, 24, 0.66, 1.35], Knife: [0.08, -0.72, 28, 0.66, 1.15] } });
  { const T = s.thing('Toast'); T.scale.y *= 0.70; T.rotation.order = 'XYZ'; T.rotation.x = rad(5); s.toastAt = T.position.clone(); }
  for (const n of ['LeftSole', 'RightSole']) { const m = s.squint.group.getObjectByName(n); m.scale.set(0.98, 0.70, 0.98); s.squint.rest.get(m).s.copy(m.scale); }
  if (DRAFT) s.sq.bg.setSize(135, 240);          // quick look: the picture inside his glass is small there
  s.basket = s.thing('Basket'); s.basket.visible = false; s.mop = s.thing('Mop'); s.bowl = s.thing('PopBowl'); s.stools = [s.thing('Stool'), s.thing('Stool2')];
  // the strip that is already mopped: wet, brighter, with a soft edge
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.filter = 'blur(5px)'; g.fillStyle = '#fff'; g.fillRect(14, 16, 484, 96); g.filter = 'none'; g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(0,0,0,${0.05 + 0.10 * ((i * 0.618) % 1)})`; g.fillRect(0, (i * 37) % 128, 512, 2 + i % 3); }
  s.strip = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.36).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ name: 'wetstrip', color: '#fff6e0', map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.42, roughness: 0.10, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 2.0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
  s.strip.position.set(-0.05, 0.0004, STRIP.z); s.strip.renderOrder = -200; s.strip.receiveShadow = true; s.strip.visible = false; s.scene.add(s.strip); s.floor.hide.push(s.strip); s.look2fx.seen.add(s.strip.material);
}
export function base(s, c) {
  s.c = c; s.now = c.T; const M = s.M ??= marks(c.tm), t = c.T, near = t < M.mops && t > M.door ? [-0.75, 0.70, -1.10] : t > M.film ? [-0.05, 0.55, 0.05] : t < M.door ? [0.0, 0.45, -0.35] : t < M.swap ? [0.1, 0.55, -0.55] : [0.05, 0.55, -0.10];
  kitchenLight(s, { at: near }); const inDoor = t > M.door && t < M.swap; s.hallL.intensity = inDoor ? 1.1 : 0.35;
}

// ==================================================================== the performance.  All times come from words and beats
const V = THREE.Vector3, E = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(x), rad(y), rad(z), 'YXZ')), QI = new THREE.Quaternion(), sat = x => Math.min(1, Math.max(0, x)), mix = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), sm = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const yawOf = q => new THREE.Euler().setFromQuaternion(q, 'YXZ').y * 180 / Math.PI, wrap = a => ((a % 360) + 540) % 360 - 180;
export function marks(w) {
  const G = w('w:hold:hold') - 0.04, P = w('w:back:hes') - 0.07, Z = w('w:verdict:shoes');
  const cut = x => Math.round(x * 30) / 30;          // the frame a cut really lands on: anything that changes ON a cut uses this, or it shows one frame early
  return { door: cut(w('b:who') + 0.30) - 0.005, mopCut: cut(w('w:swap:your#2')), walked: w('w:who:walked'), on: w('w:who:on'), proof: w('b:proof'), have: w('w:proof:have'), point: w('w:proof:proof'), rule0: w('b:rule'), mops: w('w:rule:mops'), movie: w('w:rule:movie'), swap: w('b:swap'), toast: w('w:swap:toast'), your: w('w:swap:your#2'), give: w('w:swap:mop') + 0.12, prints: w('b:prints'), foot: w('w:prints:footprints'), big: w('b:big'), bigw: w('w:big:big'), walk: w('w:big:to'), helper: w('b:helper'), run: w('w:helper:behind'), hold: w('b:hold'),
    grab: G, off: G + 0.13, high: G + 0.70, still: w('w:hold:still'), gone: w('w:gone:gone'), goneB: w('b:gone'), step: P - 1.17, wind: P - 0.45, stamp: P, free: P + 0.30, up: P + 0.75, caught: w('b:caught'), caughtw: w('w:caught:caught'), where: w('w:where:where'), whereB: w('b:where'), down: w('b:down'), downw: w('w:down:down'), shoes: w('b:shoes'), my: w('w:shoes:my'), verdict: w('b:verdict'), set: Z, setOff: Z + 0.30, mop2: w('w:verdict:mop'), film: w('b:film'), again: w('b:again'), who2: w('w:again:who'), floor: w('w:again:floor') };
}
const dirOf = a => [Math.sin(rad(a)), Math.cos(rad(a))], at = (a, d, y, st = [0, 0]) => { const f = dirOf(a); return [W2[0] + st[0] + f[0] * d, y, W2[1] + st[1] + f[1] * d]; };
const STEP = [-0.035, -0.23], SPOT = at(-74, 0.385, PIT, STEP), HI = at(-62, 0.335, 0.765), HIb = at(-62, 0.325, 0.76, STEP), TOP = at(-62, 0.31, 0.83, STEP), HI2 = at(-60, 0.33, 0.73, STEP), HI3 = at(-62, 0.365, 0.775, STEP), OUT = at(-94, 0.375, 0.80, STEP), SETD = at(-96, 0.390, PIT, STEP);

export function afterActing(s, t) { s.now = t; const M = s.M; if (!M) return; if (s.scanning) { if (t < M.off || t >= M.film) squintHead(s, t, M); else carried(s, t, M); return; } if (t < M.off || t >= M.film) squintHead(s, t, M); wrenAct(s, t, M); if (t >= M.off && t < M.film) squintHead(s, t, M); soften(s.mom); momAct(s, t, M); things(s, t, M); }

// ---- where the mop, bowl and basket are: [bottom point, top direction]
function mopAt(s, t, M) {          // foot of the mop head on the floor .. direction of the pole
  const lean = [[1.18, 0, -0.40], [1.38, 1.12, -0.74]], his = [[0.465, 0.02, -0.215], [0.465, 1.15, -0.215]], hers = [[0.68, 0.02, -0.06], [0.67, 1.15, -0.04]], far = [[1.12, 1.10, -0.16], [-0.08, 0.02, -0.26]], shoe = [[1.06, 1.08, -0.10], [0.49, 0.04, -0.19]], up = [[1.00, 0.02, -0.02], [0.98, 1.15, -0.06]], table = [[0.42, 0, -0.42], [0.38, 1.12, -0.68]], moms = [[-0.46, 0.03, 0.24], [-0.50, 1.18, 0.20]], sq = [[-0.37, 0.02, -0.17], [-0.37, 1.16, -0.18]];
  const flat = p => [...p[0], ...p[1]], v = key(t, [[M.mopCut - 0.010, flat(lean)], [M.mopCut - 0.004, flat(his)], [M.mopCut + 0.09, flat(his)], [M.give, flat(hers), { settle: 0.05 }], [M.foot - 0.004, flat(hers)], [M.foot + 0.004, flat(far)], [M.foot + 0.35, flat(shoe)], [M.big - 0.010, flat(shoe)], [M.big - 0.004, flat(up)], [M.run + 0.35, flat(up)], [M.hold - 0.25, flat(table)], [M.verdict - 0.010, flat(table)], [M.verdict - 0.004, flat(moms)], [M.set + 0.05, flat(moms)], [M.mop2 + 0.10, flat(sq)], [M.film - 0.01, flat(sq)]]);
  return [new V(...v.slice(0, 3)), new V(...v.slice(3))];
}
function setMop(s, a, b) { const m = s.mop, film = s.now >= s.M.film; m.scale.setScalar(film ? 0.8 : 1);          // in the finale it is a little shorter, or the pole crosses their faces
  const d = b.clone().sub(a).normalize(); m.position.copy(a); m.quaternion.setFromUnitVectors(new V(0, 1, 0), d); m.updateWorldMatrix(true, true); return u => a.clone().addScaledVector(d, u); }          // returns the point u metres up the pole
function things(s, t, M) {
  const film = t >= M.film; s.strip.visible = film; s.thing('Toast').position.copy(s.toastAt); s.thing('Toast').visible = !film; s.thing('Bucket').position.set(...(film ? [0.62, 0, -0.10] : [0.98, 0, -1.24]));
  s.mop.traverse(o => { if (o.isMesh) o.castShadow = !(t > M.your - 0.1 && t < M.big + 0.6); });          // its thin shadow would fall across Wren's face
  s.stools[0].position.set(...(film ? [SEATS.wren[0], 0, SEATS.wren[1]] : [STOOL[0], 0, STOOL[1]])); s.stools[1].position.set(...(film ? [SEATS.mom[0], 0, SEATS.mom[1]] : [STOOL2[0], 0, STOOL2[1]]));
}

// ==================================================================== Wren
const lookPath = (t, ks, P) => { let v = P[ks[0][1]]; for (let i = 1; i < ks.length; i++) { const k = sm(ks[i][0], ks[i][0] + 0.28, t); if (k > 0) v = mix3(v, P[ks[i][1]], k); } return v; };
const world = o => o.getWorldPosition(new V()).toArray();
function wrenAct(s, t, M) {
  const w = s.wren, q = s.squint, P = s.wp ??= {}; if (!w.group.visible) return;
  const film = t >= M.film, sit = t < M.swap || film, pose = MOP(s, t, M);
  if (!sit) {
    const c = key(t, [[M.off - 0.81, [0, 0, 0, 0, 0, 0]], [M.off - 0.17, [0.215, 0.030, 0, 50, 0, 0]], [M.off, [0.220, 0.030, 0, 52, 0, 0]], [M.high, [0.008, 0.030, 0.010, -7, 4, 2], { settle: 0.14 }], [M.stamp - 0.77, [0.006, 0.026, 0.012, -5, 2, 2]], [M.stamp - 0.33, [0.012, 0.030, 0.008, -10, 2, 1]], [M.stamp, [0.250, 0.035, 0, 43, 0, 0], { ease: 'in' }], [M.free, [0.245, 0.035, 0, 42, 0, 0]], [M.up + 0.05, [0.010, 0.030, 0.010, -5, 2, 1], { settle: 0.12 }], [M.caught, [0.004, 0.022, 0.014, -4, 2, 3]], [M.caught + 0.5, [0.006, 0.030, 0.008, -8, 0, 2]], [M.set - 0.55, [0.006, 0.030, 0.008, -7, 0, 2]], [M.set, [0.250, 0.035, 0, 43, 0, 0]], [M.setOff, [0.245, 0.035, 0, 42, 0, 0]], [M.setOff + 0.5, [0.03, 0.02, 0, 10, 0, 0]]]);
    if (t > M.off - 0.81) lower(w, { drop: c[0], back: c[1], side: c[2], lean: c[3], twist: c[4], tilt: c[5], steps: { body: STEP.map(v => v * key(t, [[M.step, 0], [M.step + 0.58, 1]])), R: foot(t, M.step), L: foot(t, M.step + 0.26) } });
    else stance(w, 'L', sm(M.swap - 1, M.swap, t) * (1 - sm(M.run + 0.3, M.run + 0.5, t)), { shift: 0.026, tilt: 3.5, twist: 4, foot: [0.03, 0.05] });
  }
  drape(w); if (t >= M.off) carried(s, t, M);
  const lens = q.group.visible ? world(q.group.getObjectByName('Lens')) : [0, 0.5, 0], soles = (() => { const a = world(q.shoeL), b = world(q.shoeR); return a.map((x, i) => (x + b[i]) / 2); })();
  const pts = { sq: lens, soles, toast: [TOAST[0], 0.02, TOAST[1]], bowl: [0.6, 0.6, 0.1], door: [-0.98, 1.3, -1.7], trail: [-0.1, 0, -0.25], shoe: [S1[0], 0.02, S1[1]], you: [-0.5, 1.15, 2.2], mom: [-0.80, 1.45, 0.0], pr: [SPOT[0], 0, SPOT[2]], ahead: [-0.4, 0.45, 0.3], prints: [0.45, 0, STRIP.z] };
  const lk = u => lookPath(t + u, [[-9, 'sq'], [M.walked, 'door'], [M.have, 'toast'], [M.rule0, 'door'], [M.movie - 0.1, 'sq'], [M.swap + 0.3, 'toast'], [M.your, 'sq'], [M.prints + 0.1, 'sq'], [M.foot - 0.1, 'trail'], [M.foot + 0.45, 'shoe'], [M.big + 0.1, 'sq'], [M.run + 0.2, 'sq'], [M.high + 0.15, 'trail'], [M.high + 0.95, 'sq'], [M.step + 0.2, 'pr'], [M.up - 0.1, 'sq'], [M.up + 0.45, 'soles'], [M.caught, 'mom'], [M.where + 0.2, 'sq'], [M.down, 'mom'], [M.downw + 0.1, 'soles'], [M.shoes + 0.6, 'mom'], [M.verdict + 0.1, 'sq'], [M.film, 'sq'], [M.again + 0.5, 'prints'], [M.floor, 'you']], pts);
  const cheat = film ? 0.12 : key(t, [[M.swap, 0.12], [M.off, 0.10], [M.high, 0.22], [M.stamp, 0.42], [M.up + 0.2, 0.18], [M.caught, 0.26], [M.down, 0.18]]);
  aim(w, lk(-0.05).map((x, i) => mix(x, [-0.05, 0.85, 1.8][i], cheat)), { w: 0.78, yaw: 72, pitch: 38, around: t > M.run && t < M.off, tilt: key(t, [[M.swap, 0], [M.your + 0.3, 5], [M.prints + 0.2, 0], [M.big + 0.4, 6], [M.run, 0], [M.high + 0.6, 6], [M.stamp, 0], [M.up + 0.6, 4], [M.shoes + 0.7, 7], [M.film, 3]]) });
  // hands
  const B = s.bowl, chest = (x, y, z) => w.torso.localToWorld(new V(x, y, z)).toArray(), inArms = () => chest(0, 0.055, 0.145), seatB = [STOOL[0], 0.503, STOOL[1]];
  if (t < M.swap) { B.position.set(...inArms()); B.quaternion.copy(w.group.quaternion); hugBowl(w, B); }
  else if (!film) {
    const k = sm(M.give + 0.15, M.give + 0.75, t), a = inArms(), p = mix3(a, seatB, k); p[1] += 0.10 * Math.sin(Math.PI * k); B.position.set(...p); B.rotation.set(0, 0, 0);
    if (t < M.give + 0.95) { const back = 1 - sm(M.give + 0.70, M.give + 0.95, t); hugBowl(w, B, ['R'], back); if (t < M.give + 0.06) hugBowl(w, B, ['L']); }
    if (t >= M.give - 0.08 && t < M.hold - 0.12) { const left = M.foot - 0.1 > t ? 0.78 : 0.62, lk2 = sm(M.give - 0.08, M.give + 0.05, t) * (1 - sm(M.hold - 0.36, M.hold - 0.13, t)); pole(w, 'L', pose, mopHand(t, M, 0), lk2); }
    if (t > M.off - 0.75) { const letGo = 1 - sm(M.setOff, M.setOff + 0.30, t), hold = key(t, [[M.off - 0.37, 0], [M.grab, 1]]) * letGo; if (t >= M.off) nearer(s, w, q, t); if (hold > 0) under(w, q, hold, { spread: 0.075 * (1 - sm(M.grab - 0.16, M.grab + 0.02, t)) }); }
  } else { const m = s.mom.torso, p = [(SEATS.wren[0] + SEATS.mom[0]) / 2 + 0.03, 0.60, SEATS.wren[1] + 0.24]; B.position.set(...p); B.rotation.set(0, 0, 0); const eat = 0.5 - 0.5 * Math.cos(Math.max(0, t - M.film - 0.1) * 4.2); s.eat = eat;
    grab(w, 'R', [p[0] + 0.105, p[1] + 0.045, p[2] + 0.01], { hand: 'hold', fingers: [-0.5, -0.5, 0.5], palm: [-1, 0, 0], pole: [0.6, -0.6, -0.2] }); const mouth = w.head.localToWorld(new V(0.02, 0.045, 0.115)).toArray(), dip = [p[0] + 0.02, p[1] + 0.17, p[2]]; grab(w, 'L', mix3(dip, mouth, t > M.again + 0.2 ? 0.35 : eat), { hand: 'grip', fingers: [-0.7, 0.2, 0.2], palm: [-0.2, -0.6, -0.6], pole: [0.8, -0.5, 0.2] }); }
  // face
  const e = eyesTo(w, lk(0.08)), f = faceAt(t, [[0, 'deadpan'], [M.walked, 'side'], [M.proof + 0.2, 'side'], [M.have, 'caught'], [M.mops, 'worry'], [M.swap + 0.2, 'flat'], [M.your + 0.1, 'flat'], [M.prints, 'brow'], [M.big + 0.3, 'flat'], [M.run + 0.1, 'brow'], [M.hold, 'set'], [M.high + 0.7, 'brow'], [M.step + 0.3, 'set'], [M.up + 0.4, 'flat'], [M.caught, 'call'], [M.where + 0.25, 'flat'], [M.shoes + 0.5, 'brow'], [M.verdict + 0.3, 'fond'], [M.film, 'fond'], [M.again + 0.5, 'flat']], WREN), lv = speak(s, 'wren', t);
  f.look = [e[0], e[1]]; talk(f, lv, t); w.face.shape(f, t > M.floor ? 0 : Math.max(0, blinks(t, 0.37, 2.6)));
}
const foot = (t, a) => { const k = key(t, [[a, 0], [a + 0.30, 1]]); return [STEP[0] * k, STEP[1] * k, 0.045 * Math.sin(Math.PI * k)]; };
const MOP = (s, t, M) => { const [a, b] = t >= M.film ? stripMop(s, t, M) : mopAt(s, t, M); return setMop(s, a, b); };
const mopHand = (t, M, n) => { const point = sm(M.foot - 0.35, M.foot - 0.1, t) * (1 - sm(M.big + 0.1, M.big + 0.45, t)); return mix(n ? 0.92 : 0.70, n ? 0.34 : 0.62, point); };
function pole(ch, side, at, u, k) { const J = ['arm', 'elbow', 'hand'].map(n => ch[n + side]), old = J.map(o => o.quaternion.clone()), p = at(u), m = side === 'L' ? 1 : -1, f = new V(0, 0, 1).applyQuaternion(ch.group.quaternion), r = new V(1, 0, 0).applyQuaternion(ch.group.quaternion), d = at(1).sub(at(0)).normalize(); grab(ch, side, p.toArray(), { hand: 'grip', fingers: f.clone().addScaledVector(r, -m * 0.5).toArray(), palm: r.clone().multiplyScalar(-m).toArray(), pole: r.clone().multiplyScalar(m * 0.6).add(new V(0, -0.8, 0)).toArray() }); if (k < 1) J.forEach((o, i) => o.quaternion.copy(old[i].slerp(o.quaternion.clone(), k))); }
function hugBowl(ch, B, sides = ['L', 'R'], k = 1) { const f = new V(0, 0, 1).applyQuaternion(ch.group.quaternion), r = new V(1, 0, 0).applyQuaternion(ch.group.quaternion), c = B.position; for (const s of sides) { const m = s === 'L' ? 1 : -1, J = ['arm', 'elbow', 'hand'].map(n => ch[n + s]), old = J.map(o => o.quaternion.clone()), p = c.clone().addScaledVector(r, m * 0.103).addScaledVector(f, 0.02).add(new V(0, 0.045, 0)); grab(ch, s, p.toArray(), { hand: 'hold', fingers: f.clone().addScaledVector(r, -m * 0.55).toArray(), palm: r.clone().multiplyScalar(-m).toArray(), pole: r.clone().multiplyScalar(m * 0.8).add(new V(0, -0.7, 0)).toArray() }); if (k < 1) J.forEach((o, i) => o.quaternion.copy(old[i].slerp(o.quaternion.clone(), k))); } }
function nearer(s, w, q, t) { const k = sm(0.02, 0.22, q.group.position.y); if (k <= 0) return; const m = under(w, q, 1); if (m > -0.006) { const d = [w.group.position.x - q.group.position.x, w.group.position.z - q.group.position.z], l = Math.hypot(...d), g = Math.min(0.10, (m + 0.006) * 1.15) * k; q.group.position.x += d[0] / l * g; q.group.position.z += d[1] / l * g; q.group.updateWorldMatrix(true, true); } }          // he hangs exactly as far out as her arms are long

// ---- faces: named states, blended; the mouth opens with the voice
const WREN = {
  deadpan: { lid: [30, 30], low: 58, lidT: -4, browY: [0.02, 0.08], browT: [-0.04, -0.04], mouth: { w: 0.42, c: -0.02, s: 0.02, x: 0 } },
  side: { lid: [22, 30], low: 46, lidT: -5, browY: [-0.12, 0.40], browT: [-0.12, 0.02], mouth: { w: 0.36, c: -0.04, s: 0.08, x: -0.05 } },
  caught: { lid: [64, 64], low: 74, lidT: 3, browY: [0.55, 0.62], browT: [0.30, 0.30], mouth: { w: 0.28, c: -0.05, s: 0, x: 0.04 } },
  worry: { lid: [52, 52], low: 66, lidT: 4, browY: [0.40, 0.44], browT: [0.34, 0.34], mouth: { w: 0.36, c: -0.10, s: 0.02, x: 0 } },
  flat: { lid: [20, 24], low: 56, lidT: -4, browY: [-0.10, 0.02], browT: [-0.06, -0.06], mouth: { w: 0.40, c: -0.07, s: 0, x: 0 } },
  brow: { lid: [26, 34], low: 56, lidT: -4, browY: [-0.06, 0.52], browT: [-0.06, 0.04], mouth: { w: 0.38, c: -0.03, s: 0.06, x: 0 } },
  set: { lid: [26, 26], low: 54, lidT: -4, browY: [-0.18, -0.18], browT: [-0.12, -0.10], mouth: { w: 0.36, c: -0.06, s: 0, x: 0 } },
  call: { lid: [40, 40], low: 60, lidT: -2, browY: [0.26, 0.32], browT: [0, 0], mouth: { w: 0.42, c: 0.04, s: 0.02, x: 0 } },
  fond: { lid: [26, 28], low: 36, lidT: -3, browY: [0.10, 0.22], browT: [0.06, 0.06], mouth: { w: 0.48, c: 0.14, s: 0.06, x: 0 } },
};
const MOM = {
  shock: { lid: [58, 58], low: 72, lidT: -3, browY: [0.40, 0.40], browT: [-0.10, -0.10], mouth: { w: 0.40, c: -0.06, s: 0, x: 0 } },
  cross: { lid: [34, 34], low: 56, lidT: -9, browY: [-0.22, -0.16], browT: [-0.24, -0.22], mouth: { w: 0.38, c: -0.08, s: 0, x: 0 } },
  dry: { lid: [24, 28], low: 54, lidT: -4, browY: [-0.02, 0.44], browT: [-0.02, 0.04], mouth: { w: 0.40, c: 0.03, s: 0.07, x: 0 } },
  warm: { lid: [28, 28], low: 40, lidT: -2, browY: [0.12, 0.16], browT: [0.08, 0.08], mouth: { w: 0.46, c: 0.12, s: 0.04, x: 0 } },
};
const flatF = f => [...f.lid, f.low, f.lidT, ...f.browY, ...f.browT, f.mouth.w, f.mouth.c, f.mouth.s, f.mouth.x], unF = v => ({ lid: [v[0], v[1]], low: v[2], lidT: v[3], browY: [v[4], v[5]], browT: [v[6], v[7]], mouth: { w: v[8], c: v[9], s: v[10], x: v[11] } });
function faceAt(t, ks, SETS) { let v = flatF(SETS[ks[0][1]]); for (let i = 1; i < ks.length; i++) { const k = sm(ks[i][0], ks[i][0] + 0.22, t); if (k > 0) v = mix3(v, flatF(SETS[ks[i][1]]), k); } return unF(v); }
function speak(s, n, t) { const T = globalThis.BT?.timeline ?? s.tl, a = T?.mouth[n]; if (!a) return 0; const f = t * T.fps - 0.5, i = Math.floor(f), g = j => a[Math.min(a.length - 1, Math.max(0, j))] ?? 0; return mix(g(i), g(i + 1), f - i) * 0.7 + 0.15 * (g(i - 1) + g(i + 2)); }
function talk(f, lv, t) { if (lv < 0.05) return; const o = Math.min(1, lv * 1.5); f.mouth.open = 0.17 * o; f.mouth.w *= 1 + 0.12 * Math.sin(t * 17) * o; f.mouth.teeth = 0.30; f.browY = f.browY.map(x => x + 0.16 * o); }

// ==================================================================== Mom
function momAct(s, t, M) {
  const m = s.mom, film = t >= M.film, B = s.basket; B.visible = m.group.visible && t < M.swap; if (!m.group.visible) return;
  const first = t < M.swap;
  if (!film) stance(m, 'R', first ? 1 - sm(M.movie + 0.3, M.movie + 0.6, t) : sm(M.down - 0.55, M.down - 0.15, t), first ? { shift: 0.030, tilt: 3, twist: 5, foot: [0.05, 0.07] } : { shift: 0.045, tilt: 5, twist: 6 });
  if (!first && !film) { const c = key(t, [[M.down - 0.2, 0], [M.downw - 0.1, 1], [M.shoes, 1], [M.shoes + 0.4, 0]]); if (c > 0) { m.torso.quaternion.premultiply(E(9 * c, 0, 0)); } }
  const lens = world(s.squint.group.getObjectByName('Lens')), soles = world(s.squint.shoeR), pts = { floor: [0.05, 0, -0.25], mop: [0.8, 0.6, -0.5], out: [-0.98, 1.4, -4], wren: [0.13, 1.05, -0.15], sq: lens, soles, you: [0.1, 1.45, 2.2], film: [0.2, 0.35, STRIP.z] };
  const lk = u => lookPath(t + u, [[-9, 'floor'], [M.rule0 + 0.1, 'you'], [M.mops - 0.2, 'mop'], [M.movie + 0.45, 'out'], [M.caught, 'wren'], [M.where, 'sq'], [M.downw - 0.15, 'soles'], [M.shoes, 'sq'], [M.my + 0.25, 'wren'], [M.verdict, 'sq'], [M.film, 'film']], pts);
  aim(m, lk(-0.05).map((x, i) => mix(x, [0, 1.35, 2.2][i], first ? 0.10 : t > M.down - 0.1 && t < M.shoes + 0.3 ? 0.30 : 0.16)), { w: 0.80, yaw: 68, pitch: 34, tilt: key(t, [[M.rule0, 0], [M.rule0 + 0.4, 4], [M.down, 0], [M.down + 0.3, 6], [M.shoes, 6], [M.verdict, 2]]) }); m.group.updateWorldMatrix(true, true);
  const f = new V(0, 0, 1).applyQuaternion(m.group.quaternion), r = new V(1, 0, 0).applyQuaternion(m.group.quaternion);
  if (first) {          // the basket hides everything below her eyes
    const sway = 0.006 * Math.sin(t * 5.2), turn = key(t, [[M.mops - 0.35, 0], [M.mops, 20], [M.movie, 16], [M.movie + 0.4, 0]]); const p = m.group.position.clone().addScaledVector(f, 0.315), drop = t < M.proof - 0.005 ? 0.20 : 0; B.position.set(p.x, 0.90 + sway - drop, p.z);          /* 27 Dec fix: the basket sits 20 cm lower until the cut after her hook line, so her mouth shows in the doorway shot; the next shots (from b:proof) never show the basket */ B.quaternion.copy(m.group.quaternion).multiply(E(0, turn, 0)); B.updateWorldMatrix(true, true);
    for (const [k, q] of [['L', 1], ['R', -1]]) { const h = B.localToWorld(new V(q * 0.262, 0.15, -0.01)); grab(m, k, h.toArray(), { hand: 'hold', fingers: f.clone().addScaledVector(r, -q * 0.2).add(new V(0, -0.15, 0)).toArray(), palm: r.clone().multiplyScalar(-q).toArray(), pole: r.clone().multiplyScalar(q * 0.7).add(new V(0, -0.8, 0)).addScaledVector(f, -0.3).toArray() }); }
  } else if (!film) {
    const hip = sm(M.where - 0.6, M.where - 0.2, t),          /* look fix: she walks in with a hand on her hip, not a swinging mannequin arm */ pt = sm(M.downw - 0.30, M.downw, t) * (1 - sm(M.shoes + 0.1, M.shoes + 0.5, t)); if (hip > 0) armTo(m, 'L', hip, () => grab(m, 'L', m.torso.localToWorld(new V(0.098, 0.055, 0.005)).toArray(), { hand: 'relax', fingers: f.clone().multiplyScalar(0.5).add(new V(0, -0.8, 0)).toArray(), palm: r.clone().multiplyScalar(-1).toArray(), pole: r.clone().multiplyScalar(1).addScaledVector(f, -0.5).toArray() }));
    if (pt > 0) armTo(m, 'R', pt, () => { const sh = m.armR.getWorldPosition(new V()), d = new V(...soles).sub(sh).normalize(); grab(m, 'R', sh.addScaledVector(d, 0.40).toArray(), { hand: 'point', fingers: d.toArray(), palm: [0, -1, 0], pole: [0, -1, 0.3] }); });
    const mopK = t > M.verdict - 0.007 ? 1 - sm(M.mop2 + 0.15, M.mop2 + 0.45, t) : 0; if (mopK > 0) armTo(m, 'R', mopK, () => pole(m, 'R', MOP(s, t, M), 0.93, 1));
  } else { const p = s.bowl.position, eat = 0.5 - 0.5 * Math.cos(Math.max(0, t - M.film + 0.55) * 4.0), mouth = m.head.localToWorld(new V(0.01, 0.045, 0.10)).toArray(), dip = [p.x - 0.02, p.y + 0.17, p.z]; grab(m, 'L', mix3(dip, mouth, t > M.again + 0.1 ? 0.25 : eat), { hand: 'grip', fingers: [0.5, 0.1, 0.3], palm: [0.2, -0.6, -0.6], pole: [0.7, -0.6, 0.2] }); grab(m, 'R', [SEATS.mom[0] - 0.13, 0.66, SEATS.mom[1] + 0.20], { hand: 'relax', fingers: [0.3, -0.2, 1], palm: [0, -1, 0], pole: [-0.9, -0.3, -0.3] }); }
  const e = eyesTo(m, lk(0.08)), fc = faceAt(t, [[0, 'shock'], [M.rule0 + 0.1, 'cross'], [M.caught, 'dry'], [M.down, 'dry'], [M.shoes, 'dry'], [M.verdict, 'warm'], [M.film, 'warm'], [M.again + 0.4, 'dry']], MOM); fc.look = [e[0], e[1]]; talk(fc, speak(s, 'mom', t), t); m.face.shape(fc, blinks(t, 0.81, 2.9));
}
function armTo(ch, side, k, fn) { const J = ['arm', 'elbow', 'hand'].map(n => ch[n + side]), old = J.map(o => o.quaternion.clone()); fn(); if (k < 1) J.forEach((o, i) => o.quaternion.copy(old[i].slerp(o.quaternion.clone(), k))); }

// ==================================================================== Squint
function carried(s, t, M) {
  const q = s.squint; if (t >= M.film) return;
  const P = s.takeoff ??= takeoff(s, M), legs = key(t, [[M.off, 1], [M.high + 0.45, 1], [M.high + 1.5, 0]]), flat = key(t, [[M.stamp - 0.52, 0], [M.stamp - 0.07, 1], [M.free, 1], [M.free + 0.30, 0], [M.set - 0.45, 0], [M.set - 0.07, 1]]);
  const g = key(t, [[M.off, P.slice(0, 3)], [M.high, HI, { settle: 0.16 }], [M.step, HI], [M.step + 0.55, HIb], [M.stamp - 0.33, TOP], [M.stamp, SPOT, { ease: 'in' }], [M.free, SPOT], [M.up, HI2, { settle: 0.12 }], [M.up + 0.1, HI2], [M.caught + 0.05, HI3], [M.caught + 0.55, OUT, { settle: 0.10 }], [M.set - 0.55, OUT], [M.set, SETD]]);
  const yaw = key(t, [[M.off, P[3]], [M.high + 0.1, -30], [M.stamp - 0.5, -28], [M.stamp - 0.05, -14], [M.free, -14], [M.up + 0.1, -26], [M.caught + 0.1, -28], [M.caught + 0.6, -40], [M.set - 0.4, -36], [M.set, -20]]);
  const ph = (t - M.off) * 2 * Math.PI * 2.7 + (s.phase0 ?? 0), jig = legs * 0.0035 * Math.sin(ph * 2), hit = a => key(t, [[a - 0.01, 0], [a + 0.05, 1], [a + 0.22, 0.12], [a + 0.38, -0.35], [a + 0.7, 0]]), squash = 1 - 0.075 * hit(M.stamp) - 0.05 * hit(M.set);
  q.group.position.set(g[0], Math.max(0, g[1] - PIT + jig), g[2]); q.group.quaternion.copy(E(0, yaw, 0)); q.group.scale.set(K * (1 + (1 - squash) * 0.5), K * squash, K * (1 + (1 - squash) * 0.5));
  const k = sm(M.off, M.off + 0.16, t), T0 = q.rest.get(q.torso), swing = key(t, [[M.off, 0], [M.high - 0.1, 1], [M.high + 0.35, -0.5], [M.high + 0.75, 0.2], [M.high + 1.2, 0], [M.free, 0], [M.free + 0.3, 0.8], [M.free + 0.65, -0.4], [M.free + 1.0, 0], [M.caught + 0.3, 0.9], [M.caught + 0.7, -0.6], [M.caught + 1.1, 0.25], [M.caught + 1.5, 0]]);
  q.torso.position.lerp(T0.p, k); q.torso.quaternion.slerp(E(4 * (1 - flat) + swing * 3, 0, -swing * 2.5).multiply(new THREE.Quaternion().slerp(q.torso.quaternion, 0.15)), k);
  const show = sm(M.downw - 0.1, M.downw + 0.25, t) * (1 - sm(M.set - 0.5, M.set - 0.2, t));          // he lifts his feet toward his own eye
  for (const [S, m] of [['L', 1], ['R', -1]]) {
    const a = ph + (m > 0 ? 0 : Math.PI), run = [20 + 50 * Math.sin(a), 42 - 38 * Math.cos(a - 0.3), 22 * Math.cos(a)], drift = Math.sin(t * 1.9 + m) * 4 + swing * 12, hang = [mix(30 + m * 5 + drift, 62 + m * 5, show), mix(14 + m * 6 - drift * 0.4, 8, show), mix(-44, -34, show)];
    const v = run.map((x, i) => mix(mix(hang[i], x, legs), 0, flat)); q['leg' + S].quaternion.slerp(E(-v[0], 0, m * 3 * (1 - flat)), k); q['knee' + S].quaternion.slerp(E(v[1], 0, 0), k); q['shoe' + S].quaternion.slerp(E(v[2], m * 6 * (1 - flat), 0), k);
    const arm = key(t, [[M.off, [16, 52, 0, 70]], [M.high, [10, 60, 0, 62]], [M.stamp - 0.45, [16, 50, 0, 76]], [M.stamp, [2, 66, 0, 40]], [M.free + 0.3, [14, 54, 0, 70]], [M.caught + 0.5, [10, 48, 0, 82]], [M.whereB, [10, 48, 0, 82]], [M.where + 0.05, [58, 66, 0, 22]], [M.downw, [40, 60, 0, 40]], [M.my - 0.2, m < 0 ? [40, 60, 0, 40] : [20, 56, 0, 60]], [M.my, m < 0 ? [54, 20, 0, 6] : [20, 56, 0, 60]], [M.verdict, m < 0 ? [50, 22, 0, 10] : [16, 56, 0, 60]], [M.set, [2, 66, 0, 40]], [M.setOff + 0.2, [2, 40, 0, 40]]]);
    q['arm' + S].quaternion.slerp(E(-arm[0], 0, m * arm[1]), k); q['elbow' + S].quaternion.slerp(E(-arm[3], 0, 0), k); }
  q.group.updateWorldMatrix(true, true);
  const mk = sm(M.mop2 - 0.10, M.mop2 + 0.12, t); if (mk > 0) holdPole(s, mk, 0.20, 0.33);
}
// look fix 22 Dec: on "WREN did!" his point lands on the red prints at his feet (in frame), not at the blurred room off to the side
function pointFloor(s, t, M) { const k = sm(M.proof + 0.02, M.proof + 0.22, t) * (1 - sm(M.have - 0.20, M.have - 0.02, t)); if (k <= 0) return; const q = s.squint, c = s.camera; q.group.updateWorldMatrix(true, true);
  const r = new V(1, 0, 0).transformDirection(c.matrixWorld); r.y = 0; r.normalize(); const tw = new V(0, 0, 1).transformDirection(c.matrixWorld); tw.y = 0; tw.normalize(); const sh = q.armL.getWorldPosition(new V()), p = q.group.getWorldPosition(new V()).addScaledVector(r, 0.10).addScaledVector(tw, 0.12); p.y = 0.005;
  const J = [q.armL, q.elbowL], old = J.map(o => o.quaternion.clone()); q.torso.updateWorldMatrix(true, true); reach(q, 'L', q.torso.worldToLocal(sh.clone().addScaledVector(p.sub(sh).normalize(), 0.5)).toArray()); J.forEach((o, i) => o.quaternion.copy(old[i].slerp(o.quaternion.clone(), k))); q.group.updateWorldMatrix(true, true); s.sq.points(); }
const LAGF = 4.3;          // the picture shows him about four frames behind his path (motion smoothing), so she takes him from where he is SEEN
function takeoff(s, M) { const n = Math.round(M.off * 30 - 0.5) - 1 - LAGF, st = s.tracks.state('squint', (n + 0.5) / 30); s.phase0 = 0.6; return [st.x, PIT, st.z, st.face]; }
function holdPole(s, k, lo, hi) { const q = s.squint, at = MOP(s, s.now, s.M); for (const [S, u] of [['L', lo], ['R', hi]]) { const J = [q['arm' + S], q['elbow' + S]], old = J.map(o => o.quaternion.clone()); q.torso.updateWorldMatrix(true, true); reach(q, S, q.torso.worldToLocal(at(u)).toArray()); J.forEach((o, i) => o.quaternion.copy(old[i].slerp(o.quaternion.clone(), k))); } q.group.updateWorldMatrix(true, true); }
function stripMop(s, t, M) { const q = s.squint, st = s.tracks.state('squint', t), turn = sm(M.again - 0.02, M.again + 0.28, t), wig = 0.05 * Math.sin((t - M.film) * 9) * (1 - turn), a = new V(st.x - 0.15 + 0.04 * turn, 0.012, st.z + 0.03 + wig * 0.7 + 0.02 * turn), b = new V(st.x - 0.10 - 0.17 * turn, 1.05, st.z + 0.03 + 0.02 * turn); return [a, b]; }

// lens: which way in the world it points [yaw, up, tilt]; face numbers: swell lid lidTilt low pupil | look x y | brow y tilt | mouth w curve
const SQ = {
  strut: [1.20, 24, -8, 58, 1.05, 0.128, -0.10, 0.122, 0.30], study: [1.50, 60, -2, 72, 0.95, 0.158, 0.06, 0.092, -0.12], hiss: [1.28, 34, -10, 60, 1.0, 0.132, -0.14, 0.112, 0.16], proud: [1.24, 22, -10, 56, 1.05, 0.130, -0.12, 0.120, 0.28], bored: [1.12, 10, -4, 54, 1.0, 0.112, 0.04, 0.100, -0.06], alarm: [1.62, 74, 0, 80, 0.78, 0.176, -0.06, 0.096, -0.34], huge: [1.85, 70, 0, 76, 1.16, 0.190, -0.06, 0.084, -0.10], keen: [1.45, 62, -4, 74, 0.92, 0.160, -0.10, 0.108, 0.10], cross: [1.34, 34, 10, 64, 0.96, 0.124, 0.16, 0.112, -0.30], blank: [1.18, 34, 0, 62, 0.95, 0.120, 0, 0.094, -0.04],
};
function squintHead(s, t, M) {
  const q = s.squint; q.group.updateWorldMatrix(true, true); const head = key(t, [
    [0, [-38, 14, 7]], [M.walked + 0.4, [-30, 12, 6]], [M.proof - 0.1, [10, 10, 4]], [M.proof + 0.12, [28, 4, -8]], [M.have, [40, 0, -6]], [M.point, [58, 0, 6]], [M.mops, [40, 4, 0]], [M.mops + 0.4, [48, 14, 6]], [M.swap - 0.05, [48, 12, 5]],
    [M.swap + 0.15, [40, -8, -6]], [M.toast, [30, -14, 6]], [M.your, [58, 26, 0]], [M.give, [60, 30, 8]], [M.prints + 0.2, [54, 26, 4]], [M.foot + 0.45, [30, 4, 0]], [M.big + 0.05, [10, -26, -4]], [M.bigw - 0.02, [18, -24, 6]], [M.walk, [24, 6, -8]], [M.walk + 0.4, [-34, 12, 6]], [M.helper + 0.02, [-40, 10, 4]], [M.helper + 0.36, [30, -26, 0]], [M.run - 0.35, [18, -14, 0]], [M.run - 0.05, [-10, 2, -8]], [M.run + 0.4, [-60, 0, 0]],
    [M.off + 0.10, [6, -10, 0]], [M.high, [-22, 4, 7]], [M.high + 0.6, [-26, -14, -7]], [M.gone - 0.35, [-44, -24, 6]], [M.gone, [-8, -24, -6]], [M.gone + 0.5, [-20, -20, 4]], [M.stamp - 0.35, [-14, 2, 0]], [M.stamp + 0.05, [-14, -26, 0]], [M.free + 0.1, [-12, -10, 0]], [M.up + 0.1, [-26, -26, -4]], [M.caught, [-26, -20, -6]], [M.caughtw, [-40, 6, 6]], [M.where - 0.1, [-10, 2, 0]], [M.where + 0.15, [24, 2, -8]], [M.where + 0.55, [-56, -2, 6]], [M.down, [-58, 10, 4]], [M.downw, [-50, 12, 0]], [M.downw + 0.35, [-34, -30, 0]], [M.shoes, [-34, -30, 0]], [M.my - 0.15, [-44, 4, 6]], [M.my + 0.1, [-30, -8, -6]], [M.verdict, [-46, 8, 0]], [M.set, [-24, 0, 0]], [M.mop2, [-14, 10, 0]], [M.film - 0.01, [-8, 4, 0]],
    [M.film, [-40, 12, 6]], [M.again - 0.05, [-40, 12, 6]], [M.again + 0.22, [36, -10, 0]], [M.who2 + 0.35, [30, -14, 5]], [M.floor - 0.1, [14, 2, -6]], [M.floor + 0.2, [8, 6, -4]]]);
  // while he runs circles his face passes through straight ahead instead of flipping sides
  const by = yawOf(q.group.quaternion), d0 = wrap(head[0] - by), hy = t > M.run && t < M.off && Math.abs(d0) > 88 ? Math.sign(d0) * 88 * (180 - Math.abs(d0)) / 92 : Math.max(-88, Math.min(88, d0)); const tx = new THREE.Euler().setFromQuaternion(q.torso.quaternion, 'YXZ').x * 180 / Math.PI;
  q.head.quaternion.copy(E(-head[1] - tx, hy, -head[2])).multiply(QI.clone().identity().slerp(q.head.quaternion, 0.18));
  // ---- arms on the ground
  const arm = (S, a, k) => { if (k <= 0) return; const m = S === 'L' ? 1 : -1; q['arm' + S].quaternion.slerp(E(-a[0], 0, m * a[1]), k); q['elbow' + S].quaternion.slerp(E(-a[3], 0, 0), k); };
  const on = (a, b, r = 0.14) => sm(a - r, a, t) * (1 - sm(b, b + r, t));
  arm('L', [84, 10, 0, 4], on(M.proof + 0.42, M.mops - 0.1)); arm('R', [30, 34, 0, 96], on(M.proof + 0.05, M.proof + 0.40));
  arm('R', [60, 8, 0, 6], on(M.swap + 0.30, M.your - 0.25)); arm('R', [70 + 18 * Math.sin((t - M.bigw) * 15), 24, 0, 40], on(M.bigw - 0.05, M.walk + 0.1)); arm('L', [-10, 40, 0, 88], on(M.big + 0.05, M.walk));
  for (const S of ['L', 'R']) arm(S, [64, 40, 0, 70], on(M.helper + 0.36, M.run - 0.08, 0.10));
  q.group.updateWorldMatrix(true, true); const mk = on(M.your - 0.04, M.give + 0.02, 0.08); if (mk > 0) holdPole(s, mk, 0.22, 0.40);
  if (t >= M.film) { const out = sm(M.who2 + 0.10, M.who2 + 0.32, t); holdPole(s, 1, 0.24, 0.36); arm('L', [58, 30, 0, 4], out); }
}
function squintFace(s, t, M) {
  const ks = [[0, 'strut'], [M.proof - 0.1, 'hiss'], [M.point - 0.05, 'keen'], [M.mops, 'proud'], [M.swap + 0.1, 'study'], [M.toast, 'proud'], [M.your + 0.1, 'proud'], [M.prints + 0.2, 'bored'], [M.big, 'study'], [M.bigw - 0.02, 'bored'], [M.walk + 0.2, 'strut'], [M.helper + 0.28, 'huge'], [M.helper + 0.75, 'alarm'], [M.high + 0.3, 'alarm'], [M.high + 0.8, 'huge'], [M.stamp - 0.1, 'alarm'], [M.free + 0.2, 'keen'], [M.up + 0.1, 'huge'], [M.caught + 0.2, 'keen'], [M.where - 0.05, 'alarm'], [M.down, 'keen'], [M.downw + 0.25, 'huge'], [M.shoes + 0.05, 'cross'], [M.verdict + 0.2, 'blank'], [M.film, 'strut'], [M.again + 0.18, 'huge'], [M.who2 + 0.25, 'cross']];
  let v = SQ[ks[0][1]]; for (let i = 1; i < ks.length; i++) { const a = ks[i][0], u = t - a, k = sm(0, 0.20, u) * (1 + 0.10 * Math.exp(-6 * Math.max(0, u)) * Math.sin(Math.max(0, u) * 14)); if (u > 0) v = mix3(v, SQ[ks[i][1]], k); }
  const look = key(t, [[0, [-0.36, 0.10]], [M.proof, [-0.1, 0.45]], [M.proof + 0.35, [0.35, 0.1]], [M.point, [0.55, -0.15]], [M.mops, [0.4, 0]], [M.swap + 0.15, [0.35, -0.55]], [M.toast + 0.1, [0.5, 0.1]], [M.your, [0.3, 0.6]], [M.prints, [0.3, 0.5]], [M.big, [0.05, -0.6]], [M.bigw + 0.1, [0.5, 0.35]], [M.walk + 0.3, [-0.2, 0.1]], [M.helper + 0.30, [0.0, -0.65]], [M.helper + 0.7, [0, -0.6]], [M.run - 0.2, [0.3, 0.2]], [M.run + 0.3, [0.5, -0.2]], [M.off + 0.1, [0.1, 0.45]], [M.high + 0.45, [0.3, -0.7]], [M.gone - 0.3, [-0.52, -0.74]], [M.gone - 0.02, [0.55, -0.72]], [M.gone + 0.45, [0.2, -0.5]], [M.stamp + 0.05, [0, -0.6]], [M.free + 0.1, [0, 0]], [M.up, [0.18, -0.80]], [M.caught, [-0.4, -0.4]], [M.caughtw + 0.2, [-0.2, 0.1]], [M.where, [0.6, 0.0]], [M.where + 0.2, [0.6, -0.1]], [M.where + 0.45, [-0.6, 0.0]], [M.down + 0.2, [-0.4, 0.3]], [M.downw + 0.05, [-0.2, 0.2]], [M.downw + 0.3, [0, -0.85]], [M.shoes, [0, -0.85]], [M.my - 0.1, [-0.4, 0.2]], [M.my + 0.25, [0, -0.6]], [M.verdict + 0.1, [-0.4, 0.35]], [M.mop2, [0, 0.2]], [M.film - 0.01, [0, 0.0]], [M.film, [-0.3, 0]], [M.again, [-0.3, 0]], [M.again + 0.2, [0.3, -0.6]], [M.floor, [0.05, 0]]]);
  const lv = speak(s, 'squint', t), rest = key(t, [[M.helper, 0.005], [M.helper + 0.4, 0.016], [M.high, 0.020], [M.high + 0.8, 0.010], [M.stamp, 0.030], [M.free + 0.2, 0.010], [M.down, 0.010], [M.verdict, 0.004]]);
  s.sq.update({ swell: v[0], lid: v[1], lidTilt: v[2], low: v[3], pupil: v[4], look, gaze: 0, ownBlinks: true, blink: v[0] > 1.55 || t < M.rule0 || t > M.again || (t > M.big - 0.1 && t < M.big + 0.5) || (t > M.caught && t < M.whereB) ? 0 : blinks(t, 0.19, 2.4), brow: { y: v[5] + 0.010 * lv, tilt: v[6], curve: -0.26, thick: 0.0182 }, mouth: { w: v[7] * (1 + 0.10 * Math.sin(t * 19) * lv), open: rest + 0.046 * Math.min(1, lv * 1.35), curve: v[8], tilt: 0.05 * Math.sin(t * 2.1) } });
}

// ==================================================================== before each picture
export function beforeRender(s, info) {
  const f = Math.round(s.now * 30 - 0.5), M = s.M;
  if (!s.jamPrints) {          // the two stamped pairs land on clean floor: older prints under them are left out
    const inFilm = p => p.f / 30 >= M.film - 0.05; s.jamPrints = new Prints(s, { tone: 'berry', size: 0.20, sc: 0.58, pair: p => Math.abs(p.f / 30 - M.stamp) < 0.2 || Math.abs(p.f / 30 - M.set) < 0.2, keep: p => { const T = p.f / 30; if (T > M.off - 0.05 && T < M.stamp - 0.2) return false; for (const [t, q] of [[M.stamp, SPOT], [M.set, SETD]]) if (T < t - 0.2 && Math.hypot(p.x - q[0], p.z - q[2]) < 0.15) return false; return true; } }); BT.pose(f); }
  s.jamPrints.show(f); squintFace(s, s.now, M);
  { s.caster ??= (() => { const a = []; s.squint.group.traverse(m => { if (m.isMesh && m.castShadow) a.push(m); }); return a; })(); const cast = !(s.now > M.off && s.now < M.set); for (const m of s.caster) m.castShadow = cast; }          // while she holds him up his shadow would fall as hard black patches on her face and sleeve
  if (globalThis.P1?.hook) globalThis.P1.hook(s, info, THREE);
  kitchenDraw(s, info, { draft: DRAFT && !globalThis.P1?.mirror });
}
