// sick4 — "When your sister FAKES being sick 🤒 (part 4: The Best Nurse)"  (AUTOSTAGED by tools/autostage.mjs on 2027-01-01: a first draft to judge and then edit by hand)
// Regenerate: node tools/autostage.mjs sick4 --force   (steer it from script.json "stage" instead of editing, while you still want to regenerate)
// Once you edit this file by hand, delete the AUTOSTAGED word above so nothing overwrites it.
import { POSES } from '../../web/src/engine/tracks.js';
import { edit, shot, on, both, ots, prop } from '../../web/src/engine/grammar.js';
import { makeGags } from '../../web/src/engine/gags.js';

export const characters = {bean: {scale: 1, skin: '#F7C59A', bend: true}, dottie: {scale: 1.12, skin: '#F2B890', bend: true}, mom: {scale: 1.65, skin: '#EDB48C', bend: true}};
export const props = [{name: 'cat', file: 'lib/char_cat.glb'}];

const B = (id, o) => ({ id, ...o });
export const beats = [
  B('l01', {line: 'L01', pad: [0, 0.15], music: 'main'}),
  B('l02', {line: 'L02', pad: [0.05, 4.15]}),
  B('l03', {line: 'L03', pad: [0.05, 4.15]}),
  B('l04', {line: 'L04', pad: [0.05, 4.15]}),
  B('l05', {line: 'L05', pad: [0.05, 8.15]}),
  B('l06', {line: 'L06', pad: [0.05, 0.3]}),
  B('l07', {line: 'L07', pad: [0.05, 0.15]}),
  B('l08', {line: 'L08', pad: [0.05, 0.3]}),
  B('l09', {line: 'L09', pad: [0.05, 4.15]}),
  B('l10', {line: 'L10', pad: [0.05, 4.3]}),
  B('l11', {line: 'L11', pad: [0.05, 4.3]}),
  B('l12', {line: 'L12', pad: [0.05, 4.15]}),
  B('l13', {line: 'L13', pad: [0.05, 0.15]}),
  B('l14', {line: 'L14', pad: [0.05, 0.15]}),
  B('l15', {line: 'L15', pad: [0.05, 4.45], cards: [{style: 'end', text: 'Follow for more!', at: -1.5}]}),
];

export const fx = [
  {at: 'e:l06-0.1', do: 'pop', text: '?', on: 'bean'},
  {at: 'e:l08-0.1', do: 'pop', text: '?', on: 'bean'},
  {at: 'e:l10-0.1', do: 'pop', text: '?', on: 'bean'},
  {at: 'e:l11-0.1', do: 'pop', text: '?', on: 'dottie'},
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
  {prop: 'blanket2', kind: 'blanket', do: 'reveal', line: 'L01', at: 0.2, pos: [0.52, 0.5, -1.84], w: 0.68, h: 0.32, color: '#e7a0b4'},
  {prop: 'thermometer', do: 'level', line: 'L01', at: 0, dur: 0.01, to: 1},
  {prop: 'thermometer', do: 'place', line: 'L01', at: 0, pos: {on: 'dottie', head: true, up: -0.1, fwd: 0.12}},
  {prop: 'remote', do: 'hold', line: 'L03', at: 0, dur: 2, who: 'bean'},
  {prop: 'duchess', kind: 'lib:cat', do: 'place', line: 'L04', at: 1, pos: [0.38, 0.62, -1.84], scale: 0.55},
  {prop: 'thermometer', do: 'hold', line: 'L05', at: 0, dur: 2, who: 'bean', insert: true, w: 0.45},
  {prop: 'thermometer', do: 'place', line: 'L05', at: 2.1, pos: {on: 'dottie', head: true, up: -0.1, fwd: 0.12}},
  {prop: 'broom', do: 'hold', line: 'L06', at: -6, dur: 5, who: 'bean', shake: 1},
  {prop: 'broom', do: 'place', line: 'L06', at: -0.8, pos: [-0.35, 0, -1.6]},
  {prop: 'pizzabox', do: 'hold', line: 'L11', at: -1.2, dur: 1, who: 'mom', both: true},
  {prop: 'pizzabox', do: 'place', line: 'L11', at: 0, pos: [1.1, 0.44, -1.32], open: 1},
  {prop: 'slice', do: 'reveal', line: 'L12', at: 0.5, pos: {on: 'bean', hand: 'R'}},
  {prop: 'slice', do: 'hold', line: 'L12', at: 0.8, who: 'bean', insert: true, w: 0.45},
  {prop: 'thermometer', do: 'level', line: 'L15', at: 's:l15', dur: 1.5, to: 0.3},
]);
export const setup = G.setup, afterActing = G.afterActing;
export function base(s, c) { for (const n of CLUTTER) { const o = s.obj(n); if (o) o.visible = false; } G.base(s, c); }

export const scene = {
  tracks: {
    bean: [
      { t: 0, at: [0.2, -1], face: 50, look: 'dottie', expr: { mood: 'smug' } },
      { t: 'b:l01', face: 50, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'smug' } },
      { t: 'b:l02+0.15', look: 'dottie' },
      { t: 'b:l03', face: 50, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l04+0.15', look: 'dottie' },
      { t: 'b:l05', face: 50, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l06+0.15', look: 'dottie' },
      { t: 'b:l07', face: 50, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l08+0.15', look: 'dottie' },
      { t: 'b:l09', face: 50, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l10+0.15', look: 'dottie' },
      { t: 'b:l11+0.15', look: 'mom' },
      { t: 'b:l12', face: -73, turn: 0.3, look: 'mom', pose: {}, blend: 0.3, expr: { mood: 'smug' } },
      { t: 'b:l13', face: 50, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l14+0.15', look: 'dottie' },
      { t: 'b:l15', face: 50, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
    ],
    dottie: [
      { t: 0, at: [1.6, -1], face: -50, look: 'bean', expr: { mood: 'happy' } },
      { t: 'b:l01+0.15', look: 'bean' },
      { t: 'b:l02', face: -50, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l03+0.15', look: 'bean' },
      { t: 'b:l04', face: -50, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'scared' } },
      { t: 'b:l05+0.15', look: 'bean' },
      { t: 'b:l06', face: -50, turn: 0.3, look: 'bean', pose: POSES.think, blend: 0.3, expr: { mood: 'suspicious' } },
      { t: 'b:l07+0.15', look: 'bean' },
      { t: 'b:l08', face: -50, turn: 0.3, look: 'bean', pose: POSES.think, blend: 0.3, expr: { mood: 'suspicious' } },
      { t: 'b:l09+0.15', look: 'bean' },
      { t: 'b:l10', face: -50, turn: 0.3, look: 'bean', pose: POSES.think, blend: 0.3, expr: { mood: 'suspicious' } },
      { t: 'b:l11+0.15', look: 'mom' },
      { t: 'b:l12+0.15', look: 'bean' },
      { t: 'b:l13+0.15', look: 'bean' },
      { t: 'b:l14', face: -50, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l15+0.15', look: 'bean' },
    ],
    mom: [
      { t: 0, at: [-2.05, 1.05], face: 100, hide: true },
      { t: 'b:l11-2.6', hide: false },
      { t: 'b:l11', at: [-0.3, -1.45], face: 42, look: 'dottie', expr: { mood: 'bored' } },
      { t: 'b:l11+0.05', face: 42, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'bored' } },
      { t: 'b:l12+0.15', look: 'bean' },
      { t: 'b:l13+0.15', look: 'bean' },
      { t: 'b:l14+0.15', look: 'dottie' },
      { t: 'b:l15+0.15', look: 'bean' },
    ],
  },
  camera: edit('room', [
  shot(0, on('bean', 'ws')),   // re-picked by --fix (round 8)
  shot('b:l02', prop([1.399, 0.776, -1.934], 1.4)),   // re-picked by --fix (round 8)
  shot('b:l03', on('bean', 'ws')),   // re-picked by --fix (round 8)
  shot('b:l04', prop([1.399, 0.776, -1.934], 1.4)),   // re-picked by --fix (round 8)
  shot('b:l05', prop([0.2, 0.425, -0.8], 0.45), { fill: false }),   // gag: hold thermometer
  shot(23.8, on('mom', 'mcu')),   // back from the gag
  shot(26.2, on('bean', 'mcu')),   // reaction in a long gag line
  shot(28.6, on('mom', 'cu')),   // reaction in a long gag line
  shot('b:l06', prop([1.399, 0.776, -1.934], 1.4)),   // re-picked by --fix (round 8)
  shot('b:l07', on('bean', 'ws')),   // re-picked by --fix (round 8)
  shot('b:l08', prop([1.399, 0.776, -1.934], 1.4)),   // re-picked by --fix (round 8)
  shot('b:l09', on('bean', 'ws')),   // re-picked by --fix (round 8)
  shot('b:l10', prop([1.399, 0.776, -1.934], 1.4)),   // re-picked by --fix (round 8)
  shot('b:l11', on('mom', 'ws')),   // re-picked by --fix (round 8)
  shot('b:l12', on('bean', 'ws')),   // re-picked by --fix (round 8)
  shot('b:l12+0.8', prop([0.2, 0.425, -0.8], 0.45), { fill: false }),   // gag: hold slice
  shot(54.9, on('bean', 'mcu')),   // back from the gag
  shot(57.3, on('mom', 'mcu')),   // reaction in a long gag line
  shot('b:l13', on('bean', 'ws')),   // re-picked by --fix (round 8)
  shot('b:l14', prop([1.399, 0.776, -1.934], 1.4)),   // re-picked by --fix (round 8)
  shot('b:l15', on('bean', 'ws')),   // re-picked by --fix (round 8)
  ], { react: ['bean', 'dottie', 'mom'], avoid: {table: [0.4, 1.3, 0, 0.44, -1.41, -0.99]} }),
};
