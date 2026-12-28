// sqcat — "Why Do Cats Knock Things OFF Tables? 🐈"  (AUTOSTAGED by tools/autostage.mjs on 2026-12-27: a first draft to judge and then edit by hand)
// Inspector Squint, kitchen: the room, the clay look, faces, pointing and held props are web/src/squint-auto.js; the camera is the edit() grammar.
// Regenerate: node tools/autostage.mjs sqcat --force   (steer it from script.json "stage" instead of editing, while you still want to regenerate)
// Once you edit this file by hand, delete the AUTOSTAGED word above so nothing overwrites it. Evidence and gags go into setup / afterActing below.
import { edit, shot, on, both, ots, prop } from '../../web/src/engine/grammar.js';
import { squintCast, roomOf, squintLook, autoSquint } from '../../web/src/squint-auto.js';
import { makeGags } from '../../web/src/engine/gags.js';
import { clayify } from '../../web/src/engine/clay.js';
import { grab } from '../../web/src/squint-family.js';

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
  {at: 'b:l01+1.15', do: 'impact', on: 'squint'},
  {at: 's:l05+1.25', do: 'impact', on: 'squint'},
  {at: 's:l09+1.1', do: 'dust', on: 'squint'},
  {at: 's:l09+1.7', do: 'dust', on: [0.42, -1.17]},
  {at: 's:l11+0.95', do: 'dust', on: [0.75, -1.23]},
  {at: 's:l11+1.07', do: 'dust', on: [0.52, -1.28]},
  {at: 's:l11+1.19', do: 'dust', on: [0.29, -1.1600000000000001]},
  {at: 's:l11+1.31', do: 'dust', on: [0.07, -1.21]},
];

const A = autoSquint({ room: 'kitchen', draft: DRAFT, pets: {moss: [-0.2, -0.95, 0], pebble: [1.05, -1.7, 0, 0.84]}, lines: [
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
// props and gags from script.json stage.gags (web/src/engine/gags.js)
const G = makeGags([
  {prop: 'bag', do: 'place', pos: [0.69, 0.84, -1.56]},
  {do: 'paw', line: 'L01', at: 0, dur: 0.9, who: 'pebble', to: {prop: 'bag', up: 0.08}},
  {prop: 'bag', do: 'push', line: 'L01', at: 0.15, dur: 1, nudge: 0.06, dir: [0, 0, 1], onto: {on: 'squint', head: true}, insert: true, w: 0.75, look: [0.65, 0.75, -1.45]},
  {prop: 'sock', do: 'reveal', line: 'L04', at: 0.1, dur: 0.3, pos: [-0.02, 0.3, -0.56], size: 1.4},
  {prop: 'sock', do: 'throw', line: 'L04', at: 1.6, dur: 0.5, h: 0.1, to: [-0.6, 0, -0.72], insert: true},
  {prop: 'bag', do: 'throw', line: 'L05', at: 0.4, dur: 0.7, h: 0.3, spin: 0, to: [0.69, 0.84, -1.56], look: [0.62, 0.45, -1.42], w: 0.8},
  {do: 'paw', line: 'L05', at: 's:l05+0.1', dur: 0.9, who: 'pebble', to: {prop: 'bag', up: 0.08}},
  {prop: 'bag', do: 'push', line: 'L05', at: 's:l05+0.25', dur: 1, nudge: 0.06, dir: [0, 0, 1], onto: {on: 'squint', head: true}, insert: true, w: 0.75, look: [0.65, 0.75, -1.45]},
  {do: 'reach', line: 'L08', at: 0.2, dur: 1.1, who: 'wren', to: {on: 'squint', up: 0.1}},
  {do: 'move', line: 'L08', at: 0.6, dur: 0.7, who: 'squint', from: [0.55, 0, -1.28], to: [0.63, 0.84, -1.64], h: 0.25, insert: true, w: 0.8, look: [0.6, 0.95, -1.5]},
  {prop: 'bag', do: 'throw', line: 'L08', at: 0.9, dur: 0.5, h: 0.2, spin: 0, to: [0.77, 0.84, -1.56], insert: false},
  {do: 'paw', line: 'L09', at: 's:l09+0.05', dur: 0.8, who: 'pebble', to: {on: 'squint', up: 0.1}, insert: true, look: [0.5, 0.45, -1.4], w: 1.2},
  {do: 'move', line: 'L09', at: 's:l09+0.3', dur: 0.45, who: 'squint', from: [0.63, 0.84, -1.64], to: [0.42, 0, -1.25], fall: true, h: 0.1, insert: false},
  {do: 'pratfall', line: 'L09', at: 's:l09+0.75', who: 'squint', insert: false, dur: 2.4},
  {prop: 'bag', do: 'push', line: 'L09', at: 's:l09+0.8', dur: 0.9, nudge: 0.05, dir: [0, 0, 1], onto: [0.42, 0.18, -1.17], insert: false, w: 0.8, look: [0.5, 0.45, -1.3]},
  {prop: 'badge', do: 'reveal', line: 'L11', at: 0, dur: 0.3, pos: [0.07, 0.84, -1.56], size: 1.3},
  {prop: 'bag', do: 'reveal', line: 'L11', at: 0, dur: 0.3, pos: [0.29, 0.84, -1.56]},
  {prop: 'jar', do: 'reveal', line: 'L11', at: 0, dur: 0.3, pos: [0.52, 0.84, -1.58]},
  {prop: 'fruitbowl', do: 'reveal', line: 'L11', at: 0, dur: 0.3, pos: [0.75, 0.84, -1.58]},
  {do: 'paw', line: 'L11', at: 's:l11+0.05', dur: 0.9, who: 'pebble', to: {prop: 'fruitbowl', up: 0.06}},
  {prop: 'fruitbowl', do: 'push', line: 'L11', at: 's:l11+0.2', dur: 0.75, nudge: 0.05, dir: [0, 0, 1], out: 0.3, insert: true, w: 1.1, look: [0.45, 0.55, -1.35]},
  {prop: 'jar', do: 'push', line: 'L11', at: 's:l11+0.32', dur: 0.75, nudge: 0.05, dir: [0, 0, 1], out: 0.25},
  {prop: 'bag', do: 'push', line: 'L11', at: 's:l11+0.44', dur: 0.75, nudge: 0.05, dir: [0, 0, 1], out: 0.35},
  {prop: 'badge', do: 'push', line: 'L11', at: 's:l11+0.56', dur: 0.75, nudge: 0.05, dir: [0, 0, 1], out: 0.3},
], { clay: o => clayify(o), grab });
export const setup = s => { A.setup(s); G.setup(s); }, base = (s, c) => { A.base(s, c); G.base(s, c); }, afterActing = (s, t) => { A.afterActing(s, t); G.afterActing(s, t); }, beforeRender = A.beforeRender;

export const scene = {
  tracks: {
    squint: [
      { t: 0, at: [0.55, -1.28], face: -5, look: null, expr: { mood: 'cross' } },
      { t: 'b:l01', face: -5, turn: 0.3, look: null, pose: STILL, blend: 0.3, expr: { mood: 'cross' } },
      { t: 'b:l03+0.15', face: -5, turn: 0.4 },
      { t: 'b:l04', face: -5, turn: 0.3, look: null, pose: STILL, blend: 0.3, expr: { mood: 'smug' } },
      { t: 'b:l05', face: -5, turn: 0.3, look: null, pose: STILL, blend: 0.3, expr: { mood: 'cross' } },
      { t: 'b:l07', face: -5, turn: 0.3, look: null, pose: STILL, blend: 0.3, expr: { mood: 'suspicious' } },
      { t: 'b:l08+0.15', face: -5, turn: 0.4 },
      { t: 'b:l08+1.3', at: [0.63, -1.64], y: 0.84 },
      { t: 'b:l09', face: -5, turn: 0.3, look: null, pose: STILL, blend: 0.3, expr: { mood: 'cross' } },
      { t: 's:l09+0.75', at: [0.42, -1.25], y: 0 },
      { t: 'b:l10+0.15', face: -5, turn: 0.4 },
      { t: 'b:l11', face: -5, turn: 0.3, look: null, pose: STILL, blend: 0.3, expr: { mood: 'scared' } },
    ],
    wren: [
      { t: 0, at: [0.42, -0.86], face: 90, look: 'squint', expr: { mood: 'happy' } },
      { t: 'b:l01+0.15', look: 'squint' },
      { t: 'b:l03', face: 90, turn: 0.3, look: 'squint', pose: {}, blend: 0.3, expr: { mood: 'cross' } },
      { t: 'b:l04+0.15', look: 'squint' },
      { t: 'b:l05+0.15', look: 'squint' },
      { t: 'b:l07+0.15', look: 'squint' },
      { t: 'b:l08', face: 90, turn: 0.3, look: 'squint', pose: {}, blend: 0.3, expr: { mood: 'bored' } },
      { t: 'b:l09+0.15', look: 'squint' },
      { t: 'b:l10', face: 90, turn: 0.3, look: 'squint', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l11+0.15', look: 'squint' },
    ],
  },
  camera: edit('kitchen', [
  shot(0, on('squint', 'ms', { w: 0.21 })),   // re-picked by --fix (round 4)
  shot('b:l01+0.6', prop([0.65, 0.75, -1.45], 0.75), { fill: false }),   // gag: push bag
  shot('b:l02', prop([-0.2, 0.42, -0.95], 0.4)),   // moss (no rig: framed as an object)
  shot('b:l03', on('wren', 'cu', { w: 0.3 })),
  shot('b:l04', ots('wren', 'squint', { share: 0.31 })),
  shot('b:l04+1.5', prop([-0.31, 0.35, -0.64], 0.95), { fill: false }),   // gag: throw sock
  shot('b:l05', prop([0.62, 0.45, -1.42], 0.8), { fill: false }),   // gag: throw bag
  shot(10.9, on('squint', 'mcu', { w: 0.21 })),   // back from the gag
  shot('s:l05+0.35', prop([0.65, 0.75, -1.45], 0.75), { fill: false }),   // gag: push bag
  shot('b:l06', prop([-0.2, 0.42, -0.95], 0.4)),   // moss (no rig: framed as an object)
  shot('b:l07', on('squint', 'ms', { w: 0.21 })),   // re-picked by --fix (round 4)
  shot('b:l08', ots('squint', 'wren', { share: 0.36 })),
  shot('b:l08+0.6', prop([0.6, 0.95, -1.5], 0.8), { fill: false }),   // gag: move squint
  shot(19, on('squint', 'mcu', { w: 0.21 })),   // back from the gag
  shot('b:l09', on('squint', 'cu', { w: 0.21, side: 25 })),   // re-picked by --fix (round 2)
  shot('s:l09+0.05', prop([0.5, 0.45, -1.4], 1.2), { fill: false }),   // gag: paw pebble
  shot(24.32, on('wren', 'mcu', { w: 0.3 })),   // back from the gag
  shot('b:l11', on('squint', 'ws', { w: 0.21 })),   // re-picked by --fix (round 8)
  shot('s:l11+0.3', prop([0.45, 0.55, -1.35], 1.1), { fill: false }),   // gag: push fruitbowl
  ], { react: ['squint', 'wren'], bounds: {x: [-2.3, 2.3], y: [0.08, 2.55], z: [-1.95, 2.6]}, avoid: {table: [-0.66, 0.38, 0, 0.66, -1.24, -0.62], counter: [-0.37, 2.53, 0, 0.84, -2.12, -1.5], stool: [0.74, 1.16, 0, 0.51, -0.93, -0.51], stool2: [1.21, 1.71, 0, 0.51, -1.05, -0.55]}, maxHold: 1.6 }),
};
