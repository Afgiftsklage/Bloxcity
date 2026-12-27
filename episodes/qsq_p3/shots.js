// qsq_p3 — "When a Little Kid Won't Stop Asking WHY"  (AUTOSTAGED by tools/autostage.mjs on 2026-12-27: a first draft to judge and then edit by hand)
// Inspector Squint, kitchen: the room, the clay look, faces, pointing and held props are web/src/squint-auto.js; the camera is the edit() grammar.
// Regenerate: node tools/autostage.mjs qsq_p3 --force   (steer it from script.json "stage" instead of editing, while you still want to regenerate)
// Once you edit this file by hand, delete the AUTOSTAGED word above so nothing overwrites it. Evidence and gags go into setup / afterActing below.
import { edit, shot, on, both, ots, prop } from '../../web/src/engine/grammar.js';
import { squintCast, roomOf, squintLook, autoSquint } from '../../web/src/squint-auto.js';

const DRAFT = new URLSearchParams(globalThis.location?.search ?? '').has('draft');
squintLook();
const ROOM = roomOf('kitchen', { moss: false });
export const characters = squintCast(['squint', 'bo']), props = ROOM.props, set = ROOM.set, acting = { life: 0.8, gaze: 1, spring: 1 };
const STILL = { torso: [0, 0, 0], armL: [0, 16, 0], armR: [0, 16, 0], elbowL: 20, elbowR: 20 };

const B = (id, o) => ({ id, ...o });
export const beats = [
  B('l01', {line: 'L01', pad: [0, 0.15], music: 'sneak'}),
  B('l02', {line: 'L02', pad: [0.05, 0.15]}),
  B('l03', {line: 'L03', pad: [0.05, 0.3]}),
  B('l04', {line: 'L04', pad: [0.05, 0.15]}),
  B('l05', {line: 'L05', pad: [0.05, 0.15]}),
  B('l06', {line: 'L06', pad: [0.05, 0.15]}),
  B('l07', {line: 'L07', pad: [0.05, 0.3]}),
  B('l08', {line: 'L08', pad: [0.05, 0.15]}),
  B('l09', {line: 'L09', pad: [0.05, 0.3]}),
  B('l10', {line: 'L10', pad: [0.05, 0.15]}),
  B('l11', {line: 'L11', pad: [0.05, 0.15]}),
  B('l12', {line: 'L12', pad: [0.05, 0.15]}),
  B('l13', {line: 'L13', pad: [0.05, 0.15]}),
  B('l14', {line: 'L14', pad: [0.05, 0.3]}),
  B('l15', {line: 'L15', pad: [0.05, 0.45], cards: [{style: 'end', text: 'Follow for more!', at: -1.5}]}),
];

export const fx = [
  {at: 'e:l03-0.1', do: 'pop', text: '?', on: 'squint'},
  {at: 'w:l06:moon', do: 'pop', text: '!', on: 'squint'},
  {at: 'e:l07-0.1', do: 'pop', text: '?', on: 'squint'},
  {at: 'e:l09-0.1', do: 'pop', text: '?', on: 'squint'},
  {at: 'w:l10:im', do: 'speed', on: 'squint'},
  {at: 'w:l12:face', do: 'pop', text: '!', on: 'squint'},
  {at: 'e:l14-0.1', do: 'pop', text: '?', on: 'bo'},
];

const A = autoSquint({ room: 'kitchen', draft: DRAFT, pets: {}, lines: [
  {id: 'l01', who: 'squint', to: 'bo', mood: 'cross', point: true},
  {id: 'l02', who: 'squint', to: 'bo', mood: 'cross', point: true},
  {id: 'l03', who: 'bo', to: 'squint', mood: 'happy'},
  {id: 'l04', who: 'squint', to: 'bo', mood: 'smug', point: true},
  {id: 'l05', who: 'bo', to: 'squint', mood: 'happy'},
  {id: 'l06', who: 'squint', to: 'bo', mood: 'shock', point: true},
  {id: 'l07', who: 'bo', to: 'squint', mood: 'happy'},
  {id: 'l08', who: 'squint', to: 'bo', mood: 'cross', point: true},
  {id: 'l09', who: 'bo', to: 'squint', mood: 'suspicious'},
  {id: 'l10', who: 'squint', to: 'bo', mood: 'furious'},
  {id: 'l11', who: 'bo', to: 'squint', mood: 'cross'},
  {id: 'l12', who: 'squint', to: 'bo', mood: 'shock'},
  {id: 'l13', who: 'bo', to: 'squint', mood: 'cross', point: true},
  {id: 'l14', who: 'squint', to: 'bo', mood: 'scared'},
  {id: 'l15', who: 'bo', to: 'squint', mood: 'happy'},
] });
export const setup = A.setup, base = A.base, afterActing = A.afterActing, beforeRender = A.beforeRender;

export const scene = {
  tracks: {
    squint: [
      { t: 0, at: [-0.14, -0.78], y: 0.66, face: 15, look: null, expr: { mood: 'cross' } },
      { t: 'b:l01', face: 15, turn: 0.3, look: null, pose: STILL, blend: 0.3, expr: { mood: 'cross' } },
      { t: 'b:l02', face: 15, turn: 0.3, look: null, pose: STILL, blend: 0.3, expr: { mood: 'cross' } },
      { t: 'b:l03+0.15', face: 15, turn: 0.4 },
      { t: 'b:l04', face: 15, turn: 0.3, look: null, pose: STILL, blend: 0.3, expr: { mood: 'smug' } },
      { t: 'b:l05+0.15', face: 15, turn: 0.4 },
      { t: 'b:l06', face: 15, turn: 0.3, look: null, pose: STILL, blend: 0.3, expr: { mood: 'shock' } },
      { t: 'b:l07+0.15', face: 15, turn: 0.4 },
      { t: 'b:l08', face: 15, turn: 0.3, look: null, pose: STILL, blend: 0.3, expr: { mood: 'cross' } },
      { t: 'b:l09+0.15', face: 15, turn: 0.4 },
      { t: 'b:l10', face: 15, turn: 0.3, look: null, pose: STILL, blend: 0.3, expr: { mood: 'furious' } },
      { t: 'b:l11+0.15', face: 15, turn: 0.4 },
      { t: 'b:l12', face: 15, turn: 0.3, look: null, pose: STILL, blend: 0.3, expr: { mood: 'shock' } },
      { t: 'b:l13+0.15', face: 15, turn: 0.4 },
      { t: 'b:l14', face: 15, turn: 0.3, look: null, pose: STILL, blend: 0.3, expr: { mood: 'scared' } },
      { t: 'b:l15+0.15', face: 15, turn: 0.4 },
    ],
    bo: [
      { t: 0, at: [0.4, -0.4], face: -69, look: 'squint', expr: { mood: 'happy' } },
      { t: 'b:l01+0.15', look: 'squint' },
      { t: 'b:l02+0.15', look: 'squint' },
      { t: 'b:l03', face: -69, turn: 0.3, look: 'squint', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l04+0.15', look: 'squint' },
      { t: 'b:l05', face: -69, turn: 0.3, look: 'squint', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l06+0.15', look: 'squint' },
      { t: 'b:l07', face: -69, turn: 0.3, look: 'squint', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l08+0.15', look: 'squint' },
      { t: 'b:l09', face: -69, turn: 0.3, look: 'squint', pose: {}, blend: 0.3, expr: { mood: 'suspicious' } },
      { t: 'b:l10+0.15', look: 'squint' },
      { t: 'b:l11', face: -69, turn: 0.3, look: 'squint', pose: {}, blend: 0.3, expr: { mood: 'cross' } },
      { t: 'b:l12+0.15', look: 'squint' },
      { t: 'b:l13', face: -69, turn: 0.3, look: 'squint', pose: {}, blend: 0.3, expr: { mood: 'cross' } },
      { t: 'b:l14+0.15', look: 'squint' },
      { t: 'b:l15', face: -69, turn: 0.3, look: 'squint', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
    ],
  },
  camera: edit('kitchen', [
  shot(0, on('squint', 'cu', { w: 0.21 })),
  shot('b:l03', on('bo', 'cu', { w: 0.24 })),
  shot('b:l04', ots('bo', 'squint', { share: 0.31 })),
  shot('b:l05', on('bo', 'cu', { w: 0.24 })),
  shot('b:l06', on('squint', 'cu', { w: 0.21 })),
  shot('b:l07', on('bo', 'mcu', { w: 0.24 })),
  shot('b:l08', both(['squint', 'bo'])),
  shot('b:l09', on('bo', 'mcu', { w: 0.24 })),
  shot('b:l10', on('squint', 'cu', { w: 0.21 }), { punch: 'w:l10:im' }),
  shot('b:l11', on('bo', 'cu', { w: 0.24 })),
  shot('b:l12', ots('bo', 'squint', { share: 0.31 })),
  shot('b:l13', on('bo', 'cu', { w: 0.24 })),
  shot('b:l14', on('squint', 'mcu', { w: 0.21 })),
  shot('b:l15', on('bo', 'cu', { w: 0.24 })),
  ], { react: ['squint', 'bo'], bounds: {x: [-2.3, 2.3], y: [0.08, 2.55], z: [-1.95, 2.6]}, avoid: {table: [-0.66, 0.38, 0, 0.66, -1.24, -0.62], counter: [-0.37, 2.53, 0, 0.84, -2.12, -1.5], stool: [0.74, 1.16, 0, 0.51, -0.93, -0.51], stool2: [1.21, 1.71, 0, 0.51, -1.05, -0.55]}, maxHold: 1.6 }),
};
