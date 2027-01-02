// sick2 — "When your sister FAKES being sick 🤒 (part 2: Cocoa Fever)"  (AUTOSTAGED by tools/autostage.mjs on 2027-01-01: a first draft to judge and then edit by hand)
// Regenerate: node tools/autostage.mjs sick2 --force   (steer it from script.json "stage" instead of editing, while you still want to regenerate)
// Once you edit this file by hand, delete the AUTOSTAGED word above so nothing overwrites it.
import { POSES } from '../../web/src/engine/tracks.js';
import { edit, shot, on, both, ots, prop } from '../../web/src/engine/grammar.js';
import { makeGags } from '../../web/src/engine/gags.js';

export const characters = {bean: {scale: 1, skin: '#F7C59A', bend: true}, dottie: {scale: 1.12, skin: '#F2B890', bend: true}, mom: {scale: 1.65, skin: '#EDB48C', bend: true}};

const B = (id, o) => ({ id, ...o });
export const beats = [
  B('l01', {line: 'L01', pad: [0, 7.65], music: 'main'}),
  B('l02', {line: 'L02', pad: [0.05, 3.85]}),
  B('l03', {line: 'L03', pad: [0.05, 3.85]}),
  B('l04', {line: 'L04', pad: [0.05, 3.85]}),
  B('l05', {line: 'L05', pad: [0.05, 0.15]}),
  B('l06', {line: 'L06', pad: [0.05, 0.15]}),
  B('l07', {line: 'L07', pad: [0.05, 3.85]}),
  B('l08', {line: 'L08', pad: [0.05, 3.85]}),
  B('l09', {line: 'L09', pad: [0.05, 3.85]}),
  B('l10', {line: 'L10', pad: [0.05, 3.85]}),
  B('l11', {line: 'L11', pad: [0.05, 0.45], cards: [{style: 'end', text: 'Follow for more!', at: -1.5}]}),
];

export const fx = [
  {at: 'w:l04:mom', do: 'speed', on: 'bean'},
  {at: 'b:l07+0.25', do: 'sweat', on: 'mom'},
  {at: 'b:l09+0.25', do: 'pop', text: '!', on: 'mom'},
  {at: 'b:l04+0.05', do: 'impact', on: 'dottie'},
];

// the room's coffee table, cake, blanket lump and toy blocks stand where the cast stands: off unless script.json stage.keep names them
const CLUTTER = ['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3', 'Cake', 'BlanketLump', 'ToyBlock0', 'ToyBlock1', 'ToyBlock2', 'ToyBlockTop'];

// props and gags from script.json stage.gags (web/src/engine/gags.js)
const G = makeGags([
  {do: 'lie', who: 'dottie', pos: [0.62, 0.42, -1.86]},
  {prop: 'blanket', do: 'place', pos: [0.5, 0.46, -1.84], w: 0.6, h: 0.26},
  {prop: 'table', do: 'place', pos: [0.85, 0, -1.2], w: 0.9, d: 0.42, h: 0.44},
  {prop: 'bell', do: 'place', pos: [1.2, 0.44, -1.12]},
  {prop: 'broom', do: 'place', pos: [-0.35, 0, -1.6]},
  {prop: 'bucket', do: 'place', pos: [-0.2, 0, -1.65]},
  {prop: 'duster', do: 'place', pos: [-0.05, 0, -1.65]},
  {prop: 'mug', do: 'place', pos: [1.05, 0.44, -1.2], color: '#c0563b'},
  {prop: 'thermometer', do: 'level', line: 'L01', at: 0, dur: 0.01, to: 1, drip: true},
  {prop: 'thermometer', do: 'hold', line: 'L01', at: 0, dur: 4, who: 'bean', insert: true, w: 0.4},
  {prop: 'thermometer', do: 'level', line: 'L02', at: -2.5, to: 0.3, drip: false},
  {prop: 'thermometer', do: 'slide', line: 'L02', at: -1.8, dur: 0.5, to: [1.05, 0.5, -1.2]},
  {prop: 'thermometer', do: 'level', line: 'L02', at: -1.2, to: 1},
  {prop: 'thermometer', do: 'hold', line: 'L02', at: 0, who: 'bean', insert: true, w: 0.45},
  {prop: 'mug', do: 'hold', line: 'L04', at: 0, dur: 6, who: 'bean', hand: 'L'},
  {prop: 'mug', do: 'hold', line: 'L08', at: 0, who: 'mom', insert: true},
  {prop: 'mug', do: 'hide', line: 'L10', at: 0},
  {prop: 'bell', do: 'hold', line: 'L11', at: 0, who: 'dottie', shake: 1, insert: true},
]);
export const setup = G.setup, afterActing = G.afterActing;
export function base(s, c) { for (const n of CLUTTER) { const o = s.obj(n); if (o) o.visible = false; } G.base(s, c); }

export const scene = {
  tracks: {
    bean: [
      { t: 0, at: [0.2, -1], face: 50, look: 'dottie', expr: { mood: 'suspicious' } },
      { t: 'b:l01', face: 50, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'suspicious' } },
      { t: 'b:l02', face: 50, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l03+0.15', look: 'dottie' },
      { t: 'b:l04', face: 50, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'furious' }, do: { name: 'stomp', at: 'w:l04:mom' } },
      { t: 'b:l05', face: 50, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l06+0.15', look: 'dottie' },
      { t: 'b:l07+0.15', look: 'mom' },
      { t: 'b:l08+0.15', look: 'mom' },
      { t: 'b:l09+0.15', look: 'mom' },
      { t: 'b:l10', face: -73, turn: 0.3, look: 'mom', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l11+0.15', look: 'dottie' },
    ],
    dottie: [
      { t: 0, at: [1.6, -1], face: -50, look: 'bean', expr: { mood: 'happy' } },
      { t: 'b:l01+0.15', look: 'bean' },
      { t: 'b:l02+0.15', look: 'bean' },
      { t: 'b:l03', face: -50, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l04+0.15', look: 'bean' },
      { t: 'b:l05+0.15', look: 'bean' },
      { t: 'b:l06', face: -50, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l07+0.15', look: 'mom' },
      { t: 'b:l08+0.15', look: 'mom' },
      { t: 'b:l09+0.15', look: 'mom' },
      { t: 'b:l10+0.15', look: 'bean' },
      { t: 'b:l11', face: -50, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
    ],
    mom: [
      { t: 0, at: [-2.05, 1.05], face: 100, hide: true },
      { t: 'b:l07-2.6', hide: false },
      { t: 'b:l07', at: [-0.3, -1.45], face: 42, look: 'dottie', expr: { mood: 'bored' } },
      { t: 'b:l07+0.05', face: 42, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'bored' } },
      { t: 'b:l08', face: 42, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'bored' } },
      { t: 'b:l09', face: 26, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'bored' } },
      { t: 'b:l10+0.15', look: 'bean' },
      { t: 'b:l11+0.15', look: 'dottie' },
    ],
  },
  camera: edit('room', [
  shot(0, on('bean', 'mcu')),   // re-picked by --fix (round 1)
  shot('b:l01+0.6', prop([0.2, 0.425, -0.8], 0.4), { fill: false }),   // gag: hold thermometer
  shot(5, on('bean', 'mcu')),   // back from the gag
  shot(7.4, on('mom', 'mcu')),   // reaction in a long gag line
  shot('b:l02', prop([0.2, 0.425, -0.8], 0.45), { fill: false }),   // gag: hold thermometer
  shot(10.77, on('bean', 'mcu')),   // back from the gag
  shot(13.17, on('mom', 'mcu')),   // reaction in a long gag line
  shot('b:l03', prop([1.399, 0.776, -1.934], 0.42)),
  shot('b:l04', on('bean', 'ws')),   // re-picked by --fix (round 8)
  shot('b:l05', on('bean', 'mcu')),   // re-picked by --fix (round 1)
  shot('b:l06', prop([1.399, 0.776, -1.934], 0.6)),
  shot('b:l07', on('mom', 'ws')),   // re-picked by --fix (round 8)
  shot('b:l08', prop([-0.3, 0.7, -1.25], 0.5), { fill: false }),   // gag: hold mug
  shot(40.47, on('bean', 'mcu')),   // back from the gag
  shot(42.87, on('mom', 'mcu')),   // reaction in a long gag line
  shot('b:l09', on('mom', 'ws')),   // re-picked by --fix (round 8)
  shot('b:l10', on('bean', 'cu')),
  shot('b:l11', prop([1.6, 0.475, -0.8], 0.5), { fill: false }),   // gag: hold bell
  shot(57.43, on('bean', 'mcu')),   // back from the gag
  ], { react: ['bean', 'dottie', 'mom'], avoid: {table: [0.4, 1.3, 0, 0.44, -1.41, -0.99]} }),
};
