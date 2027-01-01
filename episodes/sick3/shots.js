// sick3 — "When your sister FAKES being sick 🤒 (part 3: No Arms)"  (AUTOSTAGED by tools/autostage.mjs on 2027-01-01: a first draft to judge and then edit by hand)
// Regenerate: node tools/autostage.mjs sick3 --force   (steer it from script.json "stage" instead of editing, while you still want to regenerate)
// Once you edit this file by hand, delete the AUTOSTAGED word above so nothing overwrites it.
import { POSES } from '../../web/src/engine/tracks.js';
import { edit, shot, on, both, ots, prop } from '../../web/src/engine/grammar.js';
import { makeGags } from '../../web/src/engine/gags.js';

export const characters = {bean: {scale: 1, skin: '#F7C59A', bend: true}, dottie: {scale: 1.12, skin: '#F2B890', bend: true}, mom: {scale: 1.65, skin: '#EDB48C', bend: true}};

const B = (id, o) => ({ id, ...o });
export const beats = [
  B('l01', {line: 'L01', pad: [0, 4.550000000000001], music: 'main'}),
  B('l02', {line: 'L02', pad: [0.05, 0.15]}),
  B('l03', {line: 'L03', pad: [0.05, 4.550000000000001]}),
  B('l04', {line: 'L04', pad: [0.05, 4.550000000000001]}),
  B('l05', {line: 'L05', pad: [0.05, 4.550000000000001]}),
  B('l06', {line: 'L06', pad: [0.05, 0.15]}),
  B('l07', {line: 'L07', pad: [0.05, 0.15]}),
  B('l08', {line: 'L08', pad: [0.05, 4.550000000000001]}),
  B('l09', {line: 'L09', pad: [0.05, 4.550000000000001]}),
  B('l10', {line: 'L10', pad: [0.05, 0.15]}),
  B('l11', {line: 'L11', pad: [0.05, 4.550000000000001]}),
  B('l12', {line: 'L12', pad: [0.05, 0.3]}),
  B('l13', {line: 'L13', pad: [0.05, 4.550000000000001]}),
  B('l14', {line: 'L14', pad: [0.05, 4.7]}),
  B('l15', {line: 'L15', pad: [0.05, 0.45], cards: [{style: 'end', text: 'Follow for more!', at: -1.5}]}),
];

export const fx = [
  {at: 'e:l12-0.1', do: 'pop', text: '?', on: 'dottie'},
  {at: 'w:l14:tell', do: 'speed', on: 'dottie'},
  {at: 'b:l12+0.25', do: 'pop', text: '!', on: 'mom'},
  {at: 'b:l14+0.05', do: 'impact', on: 'bean'},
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
  {prop: 'bowl', do: 'hold', line: 'L01', at: 0, dur: 9, who: 'bean', both: true, scoop: '#e8a33d'},
  {prop: 'thermometer', do: 'hold', line: 'L01', at: 0, dur: 1.5, who: 'dottie', insert: true, w: 0.5},
  {prop: 'thermometer', do: 'place', line: 'L02', at: 0, pos: [1, 0.47, -1.7]},
  {prop: 'bowl', do: 'place', line: 'L06', at: -0.5, pos: [0.95, 0.44, -1.2]},
  {prop: 'remote', do: 'hold', line: 'L06', at: 0.5, dur: 5, who: 'bean'},
  {prop: 'bell', do: 'shake', line: 'L09', at: -0.4, dur: 0.8, insert: true},
  {prop: 'thermometer', do: 'slide', line: 'L10', at: -1.6, dur: 0.5, to: [0.95, 0.5, -1.2], insert: true, w: 0.5},
  {prop: 'thermometer', do: 'level', line: 'L10', at: -1, to: 1},
  {prop: 'thermometer', do: 'hold', line: 'L12', at: 0, dur: 1, who: 'bean'},
  {prop: 'thermometer', do: 'place', line: 'L12', at: 1.1, pos: [0.2, 0.3, -1.3]},
  {prop: 'thermometer', do: 'place', line: 'L15', at: 0.3, pos: {on: 'dottie', head: true, up: -0.1, fwd: 0.12}},
]);
export const setup = G.setup, afterActing = G.afterActing;
export function base(s, c) { for (const n of CLUTTER) { const o = s.obj(n); if (o) o.visible = false; } G.base(s, c); }

export const scene = {
  tracks: {
    bean: [
      { t: 0, at: [0.2, -1], face: 50, look: 'dottie', expr: { mood: 'happy' } },
      { t: 'b:l01', face: 50, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l02+0.15', look: 'dottie' },
      { t: 'b:l03+0.15', look: 'dottie' },
      { t: 'b:l04+0.15', look: 'dottie' },
      { t: 'b:l05+0.15', look: 'dottie' },
      { t: 'b:l06', face: 50, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'suspicious' } },
      { t: 'b:l07+0.15', look: 'dottie' },
      { t: 'b:l08', face: 50, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'suspicious' } },
      { t: 'b:l09+0.15', look: 'dottie' },
      { t: 'b:l10', face: 50, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l11+0.15', look: 'dottie' },
      { t: 'b:l12+0.15', look: 'mom' },
      { t: 'b:l13+0.15', look: 'dottie' },
      { t: 'b:l14+0.15', look: 'dottie' },
      { t: 'b:l15', face: 50, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'smug' } },
    ],
    dottie: [
      { t: 0, at: [1.6, -1], face: -50, look: 'bean', expr: { mood: 'happy' } },
      { t: 'b:l01+0.15', look: 'bean' },
      { t: 'b:l02', face: -50, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l03', face: -50, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l04', face: -50, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l05', face: -50, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l06+0.15', look: 'bean' },
      { t: 'b:l07', face: -50, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'bored' } },
      { t: 'b:l08+0.15', look: 'bean' },
      { t: 'b:l09', face: -50, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l10+0.15', look: 'bean' },
      { t: 'b:l11', face: -50, turn: 0.3, look: 'bean', pose: POSES.shrug, blend: 0.3, expr: { mood: 'cross' }, do: { name: 'shrug', at: 'w:l11:legarm' } },
      { t: 'b:l12+0.15', look: 'mom' },
      { t: 'b:l13', face: -57, turn: 0.3, look: 'mom', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l14', face: -50, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'furious' }, do: { name: 'stomp', at: 'w:l14:tell' } },
      { t: 'b:l15+0.15', look: 'bean' },
    ],
    mom: [
      { t: 0, at: [-2.05, 1.05], face: 100, hide: true },
      { t: 'b:l12-2.6', hide: false },
      { t: 'b:l12', at: [-0.3, -1.45], face: 42, look: 'dottie', expr: { mood: 'bored' } },
      { t: 'b:l12+0.05', face: 42, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'bored' } },
      { t: 'b:l13+0.15', look: 'dottie' },
      { t: 'b:l14+0.15', look: 'dottie' },
      { t: 'b:l15+0.15', look: 'bean' },
    ],
  },
  camera: edit('room', [
  shot(0, on('bean', 'ms')),   // re-picked by --fix (round 4)
  shot('b:l01+0.6', prop([1.6, 0.475, -0.8], 0.5), { fill: false }),   // gag: hold thermometer
  shot(2.5, on('mom', 'mcu')),   // back from the gag
  shot('b:l02', prop([1.399, 0.776, -1.934], 0.42)),
  shot('b:l04', prop([1.399, 0.776, -1.934], 0.6)),
  shot('b:l06', on('bean', 'mcu')),   // re-picked by --fix (round 1)
  shot('b:l07', prop([1.399, 0.776, -1.934], 0.42)),
  shot('b:l08', on('bean', 'ws')),   // re-picked by --fix (round 8)
  shot('b:l09', prop([1.399, 0.776, -1.934], 0.6)),
  shot('b:l10', prop([0.95, 0.5, -1.2], 0.5), { fill: false }),   // gag: slide thermometer
  shot(43.97, on('mom', 'mcu')),   // back from the gag
  shot('b:l11', prop([1.399, 0.776, -1.934], 0.6)),
  shot('b:l12', on('mom', 'ms')),
  shot('b:l13', prop([1.399, 0.776, -1.934], 0.42)),
  shot('b:l15', on('bean', 'ws')),   // re-picked by --fix (round 8)
  ], { react: ['bean', 'dottie', 'mom'], avoid: {table: [0.4, 1.3, 0, 0.44, -1.41, -0.99]} }),
};
