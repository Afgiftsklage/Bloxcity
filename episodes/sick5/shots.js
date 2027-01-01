// sick5 — "When your sister FAKES being sick 🤒 (part 5: Healthy People)"  (AUTOSTAGED by tools/autostage.mjs on 2027-01-01: a first draft to judge and then edit by hand)
// Regenerate: node tools/autostage.mjs sick5 --force   (steer it from script.json "stage" instead of editing, while you still want to regenerate)
// Once you edit this file by hand, delete the AUTOSTAGED word above so nothing overwrites it.
import { POSES } from '../../web/src/engine/tracks.js';
import { edit, shot, on, both, ots, prop } from '../../web/src/engine/grammar.js';
import { makeGags } from '../../web/src/engine/gags.js';

export const characters = {dottie: {scale: 1.12, skin: '#F2B890', bend: true}, bean: {scale: 1, skin: '#F7C59A', bend: true}, mom: {scale: 1.65, skin: '#EDB48C', bend: true}};

const B = (id, o) => ({ id, ...o });
export const beats = [
  B('l01', {line: 'L01', pad: [0, 4.95], music: 'main'}),
  B('l02', {line: 'L02', pad: [0.05, 4.95]}),
  B('l03', {line: 'L03', pad: [0.05, 4.95]}),
  B('l04', {line: 'L04', pad: [0.05, 4.15]}),
  B('l05', {line: 'L05', pad: [0.05, 5.25], cards: [{style: 'end', text: 'Follow for more!', at: -1.5}]}),
];

export const fx = [
  {at: 'w:l01:better', do: 'speed', on: 'dottie'},
  {at: 'b:l04+0.25', do: 'sweat', on: 'mom'},
  {at: 'b:l05+0.25', do: 'pop', text: '!', on: 'mom'},
  {at: 'b:l01+0.05', do: 'impact', on: 'bean'},
];

// the room's coffee table, cake, blanket lump and toy blocks stand where the cast stands: off unless script.json stage.keep names them
const CLUTTER = ['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3', 'Cake', 'BlanketLump', 'ToyBlock0', 'ToyBlock1', 'ToyBlock2', 'ToyBlockTop'];

// props and gags from script.json stage.gags (web/src/engine/gags.js)
const G = makeGags([
  {prop: 'table', do: 'place', pos: [0.85, 0, -1.2], w: 0.9, d: 0.42, h: 0.44},
  {prop: 'bell', do: 'place', pos: [1.2, 0.44, -1.12]},
  {prop: 'broom', do: 'place', pos: [-0.35, 0, -1.6]},
  {prop: 'bucket', do: 'place', pos: [-0.2, 0, -1.65]},
  {prop: 'duster', do: 'place', pos: [-0.05, 0, -1.65]},
  {prop: 'blanket2', kind: 'blanket', do: 'place', pos: [0.52, 0.5, -1.84], w: 0.68, h: 0.32, color: '#e7a0b4'},
  {prop: 'blanket2', do: 'throw', line: 'L01', at: 0, dur: 0.6, h: 0.4, to: [1.5, 0, -1.4], insert: false},
  {prop: 'pizzabox', do: 'place', pos: [1.1, 0.44, -1.32], open: 1},
  {prop: 'thermometer', do: 'level', line: 'L01', at: 0, dur: 0.01, to: 0.3},
  {prop: 'thermometer', do: 'hold', line: 'L02', at: 0.3, dur: 2.5, who: 'bean', insert: true, w: 0.45},
  {prop: 'thermometer', do: 'place', line: 'L03', at: 0, pos: [0.3, 0.44, -1.15]},
  {do: 'reach', line: 'L03', at: 0.2, dur: 1.2, who: 'bean', to: {prop: 'broom'}},
  {prop: 'broom', do: 'hold', line: 'L05', at: -2.5, who: 'dottie', both: true},
  {prop: 'bucket', do: 'hold', line: 'L05', at: -1.5, who: 'dottie', hand: 'L'},
  {do: 'lie', who: 'mom', line: 'L05', at: -1, pos: [0.55, 0.42, -1.86]},
  {prop: 'thermometer', do: 'hold', line: 'L05', at: 0, who: 'mom'},
  {prop: 'thermometer', do: 'level', line: 'L05', at: 0.5, to: 1},
  {prop: 'bell', do: 'hold', line: 'L05', at: 0.2, who: 'mom', hand: 'L', shake: 1},
]);
export const setup = G.setup, afterActing = G.afterActing;
export function base(s, c) { for (const n of CLUTTER) { const o = s.obj(n); if (o) o.visible = false; } G.base(s, c); }

export const scene = {
  tracks: {
    dottie: [
      { t: 0, at: [1.6, -1], face: -50, look: 'bean', expr: { mood: 'furious' } },
      { t: 'b:l01', face: -50, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'furious' }, do: { name: 'stomp', at: 'w:l01:better' } },
      { t: 'b:l02', face: -50, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l03+0.15', look: 'bean' },
      { t: 'b:l04+0.15', look: 'mom' },
      { t: 'b:l05+0.15', look: 'mom' },
    ],
    bean: [
      { t: 0, at: [0.2, -1], face: 50, look: 'dottie', expr: { mood: 'happy' } },
      { t: 'b:l01+0.15', look: 'dottie' },
      { t: 'b:l02+0.15', look: 'dottie' },
      { t: 'b:l03', face: 50, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l04+0.15', look: 'mom' },
      { t: 'b:l05+0.15', look: 'mom' },
    ],
    mom: [
      { t: 0, at: [-2.05, 1.05], face: 100, hide: true },
      { t: 'b:l04-2.6', hide: false },
      { t: 'b:l04', at: [-0.3, -1.45], face: 26, look: 'bean', expr: { mood: 'bored' } },
      { t: 'b:l04+0.05', face: 26, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'bored' } },
      { t: 'b:l05', face: 26, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
    ],
  },
  camera: edit('room', [
  shot(0, on('dottie', 'cu'), { punch: 'w:l01:better' }),
  shot('b:l02', prop([0.2, 0.425, -0.8], 0.45), { fill: false }),   // gag: hold thermometer
  shot(10.63, on('bean', 'mcu')),   // back from the gag
  shot(13.03, on('dottie', 'mcu')),   // reaction in a long gag line
  shot('b:l03', on('bean', 'ms')),   // re-picked by --fix (round 4)
  shot('b:l04', prop([1.756, 0.911, -1.974], 0.9)),
  ], { react: ['dottie', 'bean', 'mom'], avoid: {table: [0.4, 1.3, 0, 0.44, -1.41, -0.99]} }),
};
