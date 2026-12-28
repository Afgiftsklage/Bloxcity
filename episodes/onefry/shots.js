// onefry — "Mom's "Just ONE" Fry 🍟"  (AUTOSTAGED by tools/autostage.mjs on 2026-12-28: a first draft to judge and then edit by hand)
// Regenerate: node tools/autostage.mjs onefry --force   (steer it from script.json "stage" instead of editing, while you still want to regenerate)
// Once you edit this file by hand, delete the AUTOSTAGED word above so nothing overwrites it.
import { POSES } from '../../web/src/engine/tracks.js';
import { edit, shot, on, both, ots, prop } from '../../web/src/engine/grammar.js';
import { makeGags } from '../../web/src/engine/gags.js';

export const characters = {bean: {scale: 1, skin: '#F7C59A', bend: true}, mom: {scale: 1.65, skin: '#EDB48C', bend: true}, dottie: {scale: 1.12, skin: '#F2B890', bend: true}};

const B = (id, o) => ({ id, ...o });
export const beats = [
  B('l01', {line: 'L01', pad: [0, 0.55], music: 'main'}),
  B('l02', {line: 'L02', pad: [0.05, 0.9500000000000001]}),
  B('l03', {line: 'L03', pad: [0.05, 0.15]}),
  B('l04', {line: 'L04', pad: [0.05, 1.65]}),
  B('l05', {line: 'L05', pad: [0.05, 0.9500000000000001]}),
  B('l06', {line: 'L06', pad: [0.05, 0.15]}),
  B('l07', {line: 'L07', pad: [0.05, 2.65]}),
  B('l08', {line: 'L08', pad: [0.05, 0.15]}),
  B('l09', {line: 'L09', pad: [0.05, 0.15]}),
  B('l10', {line: 'L10', pad: [0.05, 2.1]}),
  B('l11', {line: 'L11', pad: [0.05, 0.15]}),
  B('l12', {line: 'L12', pad: [0.05, 0.15]}),
  B('l13', {line: 'L13', pad: [0.05, 1.25], cards: [{style: 'end', text: 'Follow for more!', at: -1.5}]}),
];

export const fx = [
  {at: 'e:l10-0.1', do: 'pop', text: '?', on: 'bean'},
  {at: 'b:l08+0.25', do: 'sweat', on: 'dottie'},
  {at: 'b:l11+0.25', do: 'pop', text: '!', on: 'mom'},
];

// the room's coffee table, cake, blanket lump and toy blocks stand where the cast stands: off unless script.json stage.keep names them
const CLUTTER = ['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3', 'Cake', 'BlanketLump', 'ToyBlock0', 'ToyBlock1', 'ToyBlock2', 'ToyBlockTop'];

// props and gags from script.json stage.gags (web/src/engine/gags.js)
const G = makeGags([
  {prop: 'table', do: 'place', pos: [0.05, 0, -0.62], w: 1.05, d: 0.42, h: 0.44},
  {prop: 'counter', do: 'place', pos: [1.6, 0, -0.95], w: 0.9, d: 0.42, h: 0.62},
  {prop: 'fries1', kind: 'fries', do: 'place', pos: [0.4, 0.44, -0.72]},
  {prop: 'fries2', kind: 'fries', do: 'place', pos: [-0.36, 0.44, -0.72]},
  {prop: 'cake', do: 'place', pos: [1.8, 0.62, -0.95]},
  {prop: 'fry1', kind: 'fry', do: 'place', pos: [0.4, 0.47, -0.74]},
  {do: 'reach', line: 'L01', at: 0.3, dur: 0.6, who: 'mom', to: {prop: 'fry1'}},
  {prop: 'fry1', do: 'hold', line: 'L01', at: 0.75, dur: 1.6, who: 'mom', insert: true, w: 0.6, repeat: 'theft'},
  {prop: 'fry1', do: 'hide', line: 'L02', at: 0.9},
  {prop: 'fry2', kind: 'fry', do: 'place', pos: [-0.36, 0.47, -0.74]},
  {do: 'reach', line: 'L02', at: 0.2, dur: 0.6, who: 'mom', hand: 'L', to: {prop: 'fry2'}},
  {prop: 'fry2', do: 'hold', line: 'L02', at: 0.65, dur: 1.4, who: 'mom', hand: 'L', repeat: 'theft'},
  {prop: 'fry2', do: 'hide', line: 'L03', at: 0.6},
  {prop: 'bigfry', kind: 'giantfry', do: 'reveal', line: 'L05', at: 0.2, path: [[0.08, 0.78, -1.18], [-0.1, 0.5, -0.85], [-0.2, 0.455, -0.62], [0, 0.455, -0.52], [0.15, 0.455, -0.62], [0.02, 0.455, -0.72], [0.3, 0.455, -0.6], [0.62, 0.44, -0.5], [0.85, 0.05, -0.42], [1.3, 0.02, -0.55], [1.45, 0.3, -0.75], [1.55, 0.64, -0.9]], insert: true, look: [0.05, 0.46, -0.62], w: 0.7},
  {do: 'reach', line: 'L06', at: 0.4, who: 'mom', to: [0.08, 0.78, -1.18]},
  {prop: 'bigfry', do: 'reel', line: 'L07', at: 0.4, dur: 2.6, by: 0.4, insert: true, look: [0.15, 0.75, -0.9], w: 1.1, repeat: 'pull', who: 'mom'},
  {do: 'reach', line: 'L07', at: 0.2, dur: 3, who: 'mom', to: [0.08, 0.78, -1.18]},
  {prop: 'bigfry', do: 'reel', line: 'L09', at: 0, dur: 0.6, by: 0.15, repeat: 'pull', who: 'mom'},
  {prop: 'bigfry', do: 'reel', line: 'L10', at: 0.3, dur: 1.4, by: 0.2},
  {prop: 'cake', do: 'slide', line: 'L10', at: 0.3, dur: 1.2, to: [1.2, 0.62, -0.95], insert: true, w: 0.7},
  {prop: 'cake', do: 'throw', line: 'L10', at: 1.55, dur: 0.7, h: 0.35, spin: 0, to: {on: 'dottie', hand: 'R'}},
  {prop: 'cake', do: 'hold', line: 'L10', at: 2.25, who: 'dottie', both: true},
  {prop: 'fry3', kind: 'fry', do: 'place', pos: [0.4, 0.47, -0.7]},
  {prop: 'fry3', do: 'hold', line: 'L13', at: 0.2, who: 'bean', high: true},
  {prop: 'fry3', do: 'bite', line: 'L13', at: 0.9, who: 'bean'},
]);
export const setup = G.setup, afterActing = G.afterActing;
export function base(s, c) { for (const n of CLUTTER) { const o = s.obj(n); if (o) o.visible = false; } G.base(s, c); }

export const scene = {
  tracks: {
    bean: [
      { t: 0, at: [0.56, -0.95], face: -72, look: 'mom', expr: { mood: 'happy' } },
      { t: 'b:l01', face: -72, turn: 0.3, look: 'mom', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l02+0.15', look: 'mom' },
      { t: 'b:l03', face: -72, turn: 0.3, look: 'mom', pose: {}, blend: 0.3, expr: { mood: 'bored' } },
      { t: 'b:l04+0.15', look: 'dottie' },
      { t: 'b:l05+0.15', look: 'dottie' },
      { t: 'b:l06+0.15', look: 'mom' },
      { t: 'b:l07+0.15', look: 'mom' },
      { t: 'b:l08+0.15', look: 'dottie' },
      { t: 'b:l09', face: -50, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'bored' } },
      { t: 'b:l10+0.15', look: 'mom' },
      { t: 'b:l11+0.15', look: 'mom' },
      { t: 'b:l12+0.15', look: 'dottie' },
      { t: 'b:l13', face: -50, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
    ],
    mom: [
      { t: 0, at: [0.02, -1.42], face: 27, look: 'bean', expr: { mood: 'happy' } },
      { t: 'b:l01+0.15', look: 'bean' },
      { t: 'b:l02', face: 27, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l03+0.15', look: 'bean' },
      { t: 'b:l04+0.15', look: 'dottie' },
      { t: 'b:l05+0.15', look: 'dottie' },
      { t: 'b:l06', face: -25, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'bored' } },
      { t: 'b:l07', face: -25, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l08+0.15', look: 'dottie' },
      { t: 'b:l09+0.15', look: 'bean' },
      { t: 'b:l10', face: 27, turn: 0.3, look: 'bean', pose: POSES.think, blend: 0.3, expr: { mood: 'suspicious' } },
      { t: 'b:l11', face: -25, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l12+0.15', look: 'dottie' },
      { t: 'b:l13+0.15', look: 'bean' },
    ],
    dottie: [
      { t: 0, at: [-0.42, -0.98], face: 49, look: 'bean', expr: { mood: 'happy' } },
      { t: 'b:l01+0.15', look: 'bean' },
      { t: 'b:l02+0.15', look: 'mom' },
      { t: 'b:l03+0.15', look: 'bean' },
      { t: 'b:l04', face: 49, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'suspicious' } },
      { t: 'b:l05', face: 74, turn: 0.3, look: 'mom', pose: {}, blend: 0.3, expr: { mood: 'smug' } },
      { t: 'b:l06+0.15', look: 'mom' },
      { t: 'b:l07+0.15', look: 'mom' },
      { t: 'b:l08', face: 74, turn: 0.3, look: 'mom', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l09+0.15', look: 'bean' },
      { t: 'b:l10+0.15', look: 'mom' },
      { t: 'b:l11+0.15', look: 'mom' },
      { t: 'b:l12', face: 74, turn: 0.3, look: 'mom', pose: {}, blend: 0.3, expr: { mood: 'smug' } },
      { t: 'b:l13+0.15', look: 'bean' },
    ],
  },
  camera: edit('room', [
  shot(0, on('bean', 'ms')),   // re-picked by --fix (round 4)
  shot('b:l01+0.75', prop([0.02, 0.7, -1.22], 0.6), { fill: false }),   // gag: hold fry1
  shot('b:l02', on('mom', 'cu')),
  shot('b:l03', on('bean', 'ms')),   // re-picked by --fix (round 4)
  shot('b:l04', on('dottie', 'mcu')),   // re-picked by --fix (round 1)
  shot('b:l05', prop([0.05, 0.46, -0.62], 0.7), { fill: false }),   // gag: reveal bigfry
  shot(10.37, on('dottie', 'mcu')),   // back from the gag
  shot('b:l06', on('mom', 'mcu')),
  shot('b:l07', prop([0.15, 0.75, -0.9], 1.1), { fill: false }),   // gag: reel bigfry
  shot('b:l08', on('dottie', 'mcu')),   // re-picked by --fix (round 1)
  shot('b:l09', prop([0.3, 0.455, -0.6], 0.5), { fill: false }),   // gag: reel bigfry
  shot('b:l10', prop([1.2, 0.62, -0.95], 0.7), { fill: false }),   // gag: slide cake
  shot('b:l10+1.45', prop([0.147, 0.795, -0.84], 1.6), { fill: false }),   // gag: throw cake
  shot(21.38, on('bean', 'mcu')),   // back from the gag
  shot('b:l11', on('mom', 'mcu')),
  shot('b:l12', on('dottie', 'mcu')),   // re-picked by --fix (round 1)
  shot('b:l13', on('bean', 'cu')),
  shot('b:l13+0.9', prop([0.56, 0.93, -0.95], 0.5), { fill: false }),   // gag: bite fry3
  ], { react: ['bean', 'mom', 'dottie'], avoid: {table: [-0.475, 0.575, 0, 0.44, -0.83, -0.41], counter: [1.15, 2.05, 0, 0.62, -1.16, -0.74]} }),
};
