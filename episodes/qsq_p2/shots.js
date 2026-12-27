// qsq_p2 — "When Mom Helps You Look for the Candy SHE Ate"  (AUTOSTAGED by tools/autostage.mjs on 2026-12-27: a first draft to judge and then edit by hand)
// Inspector Squint, bedroom: the room, the clay look, faces, pointing and held props are web/src/squint-auto.js; the camera is the edit() grammar.
// Regenerate: node tools/autostage.mjs qsq_p2 --force   (steer it from script.json "stage" instead of editing, while you still want to regenerate)
// Once you edit this file by hand, delete the AUTOSTAGED word above so nothing overwrites it. Evidence and gags go into setup / afterActing below.
import { edit, shot, on, both, ots, prop } from '../../web/src/engine/grammar.js';
import { squintCast, roomOf, squintLook, autoSquint } from '../../web/src/squint-auto.js';

const DRAFT = new URLSearchParams(globalThis.location?.search ?? '').has('draft');
squintLook();
const ROOM = roomOf('bedroom', { moss: true });
export const characters = squintCast(['squint', 'mom', 'wren']), props = ROOM.props, set = ROOM.set, acting = { life: 0.8, gaze: 1, spring: 1 };
const STILL = { torso: [0, 0, 0], armL: [0, 16, 0], armR: [0, 16, 0], elbowL: 20, elbowR: 20 };

const B = (id, o) => ({ id, ...o });
export const beats = [
  B('l01', {line: 'L01', pad: [0, 0.15], music: 'sneak'}),
  B('l02', {line: 'L02', pad: [0.05, 0.3]}),
  B('l03', {line: 'L03', pad: [0.05, 0.15]}),
  B('l04', {line: 'L04', pad: [0.05, 0.15]}),
  B('l05', {line: 'L05', pad: [0.05, 0.15]}),
  B('l06', {line: 'L06', pad: [0.05, 0.15]}),
  B('l07', {line: 'L07', pad: [0.05, 0.15]}),
  B('l08', {line: 'L08', pad: [0.05, 0.15]}),
  B('l09', {line: 'L09', pad: [0.05, 0.15]}),
  B('l10', {line: 'L10', pad: [0.05, 0.15]}),
  B('l11', {line: 'L11', pad: [0.05, 0.15]}),
  B('l12', {line: 'L12', pad: [0.05, 0.45], cards: [{style: 'end', text: 'Follow for more!', at: -1.5}]}),
];

export const fx = [
  {at: 'w:l01:all', do: 'pop', text: '!', on: 'wren'},
  {at: 'w:l02:monster', do: 'pop', text: '!', on: 'mom'},
  {at: 'w:l10:tight', do: 'pop', text: '!', on: 'mom'},
];

const A = autoSquint({ room: 'bedroom', draft: DRAFT, pets: {moss: [1.02, -0.62, 0]}, lines: [
  {id: 'l01', who: 'wren', to: 'mom', mood: 'shock'},
  {id: 'l02', who: 'mom', to: 'wren', mood: 'shock'},
  {id: 'l03', who: 'squint', to: 'mom', mood: 'smug', point: true},
  {id: 'l04', who: 'mom', to: 'squint', mood: 'happy'},
  {id: 'l05', who: 'squint', to: 'mom', mood: 'happy', point: true},
  {id: 'l06', who: 'squint', to: 'wren', mood: 'smug', point: true},
  {id: 'l07', who: 'wren', to: 'squint', mood: 'cross'},
  {id: 'l08', who: 'mom', to: 'wren', mood: 'happy'},
  {id: 'l09', who: 'wren', to: 'mom', mood: 'bored'},
  {id: 'l10', who: 'mom', to: 'wren', mood: 'shock'},
  {id: 'l11', who: 'squint', to: 'mom', mood: 'cross'},
  {id: 'l12', who: 'wren', to: 'squint', mood: 'bored'},
] });
export const setup = A.setup, base = A.base, afterActing = A.afterActing, beforeRender = A.beforeRender;

export const scene = {
  tracks: {
    squint: [
      { t: 0, at: [-0.04, -1.26], y: 0.5, face: 15, look: null, expr: { mood: 'happy' } },
      { t: 'b:l01+0.15', face: 15, turn: 0.4 },
      { t: 'b:l02+0.15', face: -17, turn: 0.4 },
      { t: 'b:l03', face: -17, turn: 0.3, look: null, pose: STILL, blend: 0.3, expr: { mood: 'smug' } },
      { t: 'b:l04+0.15', face: -17, turn: 0.4 },
      { t: 'b:l05', face: -17, turn: 0.3, look: null, pose: STILL, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l06', face: 15, turn: 0.3, look: null, pose: STILL, blend: 0.3, expr: { mood: 'smug' } },
      { t: 'b:l07+0.15', face: 15, turn: 0.4 },
      { t: 'b:l08+0.15', face: -17, turn: 0.4 },
      { t: 'b:l09+0.15', face: 15, turn: 0.4 },
      { t: 'b:l10+0.15', face: -17, turn: 0.4 },
      { t: 'b:l11', face: -17, turn: 0.3, look: null, pose: STILL, blend: 0.3, expr: { mood: 'cross' } },
      { t: 'b:l12+0.15', face: 15, turn: 0.4 },
    ],
    mom: [
      { t: 0, at: [-0.74, -0.84], face: 49, look: 'wren', expr: { mood: 'happy' } },
      { t: 'b:l01+0.15', look: 'wren' },
      { t: 'b:l02', face: 49, turn: 0.3, look: 'wren', pose: {}, blend: 0.3, expr: { mood: 'shock' }, do: { name: 'gasp', at: 'w:l02:monster' } },
      { t: 'b:l03+0.15', look: 'squint' },
      { t: 'b:l04', face: 67, turn: 0.3, look: 'squint', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l05+0.15', look: 'squint' },
      { t: 'b:l06+0.15', look: 'squint' },
      { t: 'b:l07+0.15', look: 'wren' },
      { t: 'b:l08', face: 49, turn: 0.3, look: 'wren', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l09+0.15', look: 'wren' },
      { t: 'b:l10', face: 49, turn: 0.3, look: 'wren', pose: {}, blend: 0.3, expr: { mood: 'shock' }, do: { name: 'gasp', at: 'w:l10:tight' } },
      { t: 'b:l11+0.15', look: 'squint' },
      { t: 'b:l12+0.15', look: 'wren' },
    ],
    wren: [
      { t: 0, at: [0.6, -0.8], face: -50, look: 'mom', expr: { mood: 'shock' } },
      { t: 'b:l01', face: -50, turn: 0.3, look: 'mom', pose: {}, blend: 0.3, expr: { mood: 'shock' }, do: { name: 'gasp', at: 'w:l01:all' } },
      { t: 'b:l02+0.15', look: 'mom' },
      { t: 'b:l03+0.15', look: 'squint' },
      { t: 'b:l04+0.15', look: 'mom' },
      { t: 'b:l05+0.15', look: 'squint' },
      { t: 'b:l06+0.15', look: 'squint' },
      { t: 'b:l07', face: -69, turn: 0.3, look: 'squint', pose: {}, blend: 0.3, expr: { mood: 'cross' }, do: { name: 'shrug', at: 'w:l07:socks' } },
      { t: 'b:l08+0.15', look: 'mom' },
      { t: 'b:l09', face: -50, turn: 0.3, look: 'mom', pose: {}, blend: 0.3, expr: { mood: 'bored' } },
      { t: 'b:l10+0.15', look: 'mom' },
      { t: 'b:l11+0.15', look: 'squint' },
      { t: 'b:l12', face: -69, turn: 0.3, look: 'squint', pose: {}, blend: 0.3, expr: { mood: 'bored' } },
    ],
  },
  camera: edit('bedroom', [
  shot(0, on('wren', 'cu', {w: 0.3})),
  shot('b:l02', on('mom', 'cu', {w: 0.32})),
  shot('b:l03', on('squint', 'cu', {w: 0.21})),
  shot('b:l04', ots('squint', 'mom', { share: 0.52 })),
  shot('b:l05', on('squint', 'cu', {w: 0.21})),
  shot('b:l07', on('wren', 'mcu', {w: 0.3})),
  shot('b:l08', both(['mom', 'wren'])),
  shot('b:l09', on('wren', 'mcu', {w: 0.3})),
  shot('b:l10', on('mom', 'cu', {w: 0.32})),
  shot('b:l11', on('squint', 'cu', {w: 0.21})),
  shot('b:l12', ots('squint', 'wren', { share: 0.36 })),
  ], { react: ['squint', 'mom', 'wren'], bounds: {x: [-2.3, 2.3], y: [0.08, 2.55], z: [-1.9, 2.5]}, avoid: {bed: [-1.17, 0.77, 0, 0.5, -2.1, -1.11], nightstand: [-1.76, -1.34, 0, 0.92, -1.98, -1.58]}, maxHold: 1.6 }),
};
