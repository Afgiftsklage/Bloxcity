// sqcat — "Why Do Cats Knock Things OFF Tables? 🐈"  (AUTOSTAGED by tools/autostage.mjs on 2026-12-27: a first draft to judge and then edit by hand)
// Inspector Squint, kitchen: the room, the clay look, faces, pointing and held props are web/src/squint-auto.js; the camera is the edit() grammar.
// Regenerate: node tools/autostage.mjs sqcat --force   (steer it from script.json "stage" instead of editing, while you still want to regenerate)
// Once you edit this file by hand, delete the AUTOSTAGED word above so nothing overwrites it. Evidence and gags go into setup / afterActing below.
import { edit, shot, on, both, ots, prop } from '../../web/src/engine/grammar.js';
import { squintCast, roomOf, squintLook, autoSquint } from '../../web/src/squint-auto.js';

const DRAFT = new URLSearchParams(globalThis.location?.search ?? '').has('draft');
squintLook();
const ROOM = roomOf('kitchen', { moss: true });
export const characters = squintCast(['squint', 'wren']), props = ROOM.props, set = ROOM.set, acting = { life: 0.8, gaze: 1, spring: 1 };
const STILL = { torso: [0, 0, 0], armL: [0, 16, 0], armR: [0, 16, 0], elbowL: 20, elbowR: 20 };

const B = (id, o) => ({ id, ...o });
export const beats = [
  B('l01', {line: 'L01', pad: [0, 0.75], music: 'main'}),
  B('l02', {line: 'L02', pad: [0.05, 0.15]}),
  B('l03', {line: 'L03', pad: [0.05, 0.15]}),
  B('l04', {line: 'L04', pad: [0.05, 0.75]}),
  B('l05', {line: 'L05', pad: [0.05, 1.5499999999999998]}),
  B('l06', {line: 'L06', pad: [0.05, 0.15]}),
  B('l07', {line: 'L07', pad: [0.05, 0.3]}),
  B('l08', {line: 'L08', pad: [0.05, 1.5499999999999998]}),
  B('l09', {line: 'L09', pad: [0.05, 2.15]}),
  B('l10', {line: 'L10', pad: [0.05, 0.15]}),
  B('l11', {line: 'L11', pad: [0.05, 1.45], cards: [{style: 'end', text: 'Follow for more!', at: -1.5}]}),
];

export const fx = [
  {at: 'e:l07-0.1', do: 'pop', text: '?', on: 'wren'},
  {at: 'b:l07+0.25', do: 'sweat', on: 'squint'},
  {at: 'b:l09+0.25', do: 'pop', text: '!', on: 'squint'},
];

const A = autoSquint({ room: 'kitchen', draft: DRAFT, pets: {moss: [1.05, -0.3, 0], pebble: [0.95, 0.1, 0]}, lines: [
  {id: 'l01', who: 'squint', to: 'wren', mood: 'cross'},
  {id: 'l02', who: 'moss', to: 'squint', mood: 'scared'},
  {id: 'l03', who: 'wren', to: 'squint', mood: 'cross'},
  {id: 'l04', who: 'squint', to: 'wren', mood: 'smug'},
  {id: 'l05', who: 'squint', to: 'wren', mood: 'cross'},
  {id: 'l06', who: 'moss', to: 'squint', mood: 'scared'},
  {id: 'l07', who: 'squint', to: 'wren', mood: 'suspicious'},
  {id: 'l08', who: 'wren', to: 'squint', mood: 'bored'},
  {id: 'l09', who: 'squint', to: 'wren', mood: 'cross'},
  {id: 'l10', who: 'wren', to: 'squint', mood: 'happy'},
  {id: 'l11', who: 'squint', to: 'wren', mood: 'scared'},
] });
export const setup = A.setup, base = A.base, afterActing = A.afterActing, beforeRender = A.beforeRender;

export const scene = {
  tracks: {
    squint: [
      { t: 0, at: [-0.14, -0.78], y: 0.66, face: 17, look: null, expr: { mood: 'cross' } },
      { t: 'b:l01', face: 17, turn: 0.3, look: null, pose: STILL, blend: 0.3, expr: { mood: 'cross' } },
      { t: 'b:l03+0.15', face: 17, turn: 0.4 },
      { t: 'b:l04', face: 17, turn: 0.3, look: null, pose: STILL, blend: 0.3, expr: { mood: 'smug' } },
      { t: 'b:l05', face: 17, turn: 0.3, look: null, pose: STILL, blend: 0.3, expr: { mood: 'cross' } },
      { t: 'b:l07', face: 17, turn: 0.3, look: null, pose: STILL, blend: 0.3, expr: { mood: 'suspicious' } },
      { t: 'b:l08+0.15', face: 17, turn: 0.4 },
      { t: 'b:l09', face: 17, turn: 0.3, look: null, pose: STILL, blend: 0.3, expr: { mood: 'cross' } },
      { t: 'b:l10+0.15', face: 17, turn: 0.4 },
      { t: 'b:l11', face: 17, turn: 0.3, look: null, pose: STILL, blend: 0.3, expr: { mood: 'scared' } },
    ],
    wren: [
      { t: 0, at: [0.56, -0.36], face: -67, look: 'squint', expr: { mood: 'happy' } },
      { t: 'b:l01+0.15', look: 'squint' },
      { t: 'b:l03', face: -67, turn: 0.3, look: 'squint', pose: {}, blend: 0.3, expr: { mood: 'cross' } },
      { t: 'b:l04+0.15', look: 'squint' },
      { t: 'b:l05+0.15', look: 'squint' },
      { t: 'b:l07+0.15', look: 'squint' },
      { t: 'b:l08', face: -67, turn: 0.3, look: 'squint', pose: {}, blend: 0.3, expr: { mood: 'bored' } },
      { t: 'b:l09+0.15', look: 'squint' },
      { t: 'b:l10', face: -67, turn: 0.3, look: 'squint', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l11+0.15', look: 'squint' },
    ],
  },
  camera: edit('kitchen', [
  shot(0, on('squint', 'cu', { w: 0.21 })),
  shot('b:l02', prop([1.05, 0.42, -0.3], 0.4)),   // moss (no rig: framed as an object)
  shot('b:l03', on('wren', 'cu', { w: 0.3 })),
  shot('b:l04', ots('wren', 'squint', { share: 0.31 })),
  shot('b:l06', prop([1.05, 0.42, -0.3], 0.4)),   // moss (no rig: framed as an object)
  shot('b:l07', on('squint', 'cu', { w: 0.21 })),
  shot('b:l08', ots('squint', 'wren', { share: 0.36 })),
  shot('b:l09', on('squint', 'cu', { w: 0.21 })),
  shot('b:l10', on('wren', 'mcu', { w: 0.3 })),
  shot('b:l11', on('squint', 'cu', { w: 0.21 })),
  ], { react: ['squint', 'wren'], bounds: {x: [-2.3, 2.3], y: [0.08, 2.55], z: [-1.95, 2.6]}, avoid: {table: [-0.66, 0.38, 0, 0.66, -1.24, -0.62], counter: [-0.37, 2.53, 0, 0.84, -2.12, -1.5], stool: [0.74, 1.16, 0, 0.51, -0.93, -0.51], stool2: [1.21, 1.71, 0, 0.51, -1.05, -0.55]}, maxHold: 1.6 }),
};
