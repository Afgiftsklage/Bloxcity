// mugfell — ""It fell. By ITSELF." 😳"  (AUTOSTAGED by tools/autostage.mjs on 2026-12-27: a first draft to judge and then edit by hand)
// Regenerate: node tools/autostage.mjs mugfell --force   (steer it from script.json "stage" instead of editing, while you still want to regenerate)
// Once you edit this file by hand, delete the AUTOSTAGED word above so nothing overwrites it.
import { POSES } from '../../web/src/engine/tracks.js';
import { edit, shot, on, both, ots, prop } from '../../web/src/engine/grammar.js';
import { makeGags } from '../../web/src/engine/gags.js';

export const characters = {dottie: {scale: 1.12, skin: '#F2B890', bend: true}, bean: {scale: 1, skin: '#F7C59A', bend: true}, mom: {scale: 1.65, skin: '#EDB48C', bend: true}};

const B = (id, o) => ({ id, ...o });
export const beats = [
  B('l01', {line: 'L01', pad: [0, 0.15], music: 'main'}),
  B('l02', {line: 'L02', pad: [0.05, 0.55]}),
  B('l03', {line: 'L03', pad: [0.05, 1.3499999999999999]}),
  B('l04', {line: 'L04', pad: [0.05, 0.75]}),
  B('l05', {line: 'L05', pad: [0.05, 0.3]}),
  B('l06', {line: 'L06', pad: [0.05, 0.3]}),
  B('l07', {line: 'L07', pad: [0.05, 0.15]}),
  B('l08', {line: 'L08', pad: [0.05, 2.35]}),
  B('l09', {line: 'L09', pad: [0.05, 1.65], cards: [{style: 'end', text: 'Follow for more!', at: -1.5}]}),
];

export const fx = [
  {at: 'e:l05-0.1', do: 'pop', text: '?', on: 'dottie'},
  {at: 'e:l06-0.1', do: 'pop', text: '?', on: 'bean'},
  {at: 'b:l08+0.25', do: 'pop', text: '!', on: 'mom'},
  {at: 'b:l01+1.25', do: 'dust', on: [0.66, -0.8699999999999999]},
];

// the room's coffee table, cake, blanket lump and toy blocks stand where the cast stands: off unless script.json stage.keep names them
const CLUTTER = ['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3', 'Cake', 'BlanketLump', 'ToyBlock0', 'ToyBlock1', 'ToyBlock2', 'ToyBlockTop'];

// props and gags from script.json stage.gags (web/src/engine/gags.js)
const G = makeGags([
  {prop: 'counter', do: 'place', pos: [0.9, 0, -1.25], w: 0.7, d: 0.36, h: 0.6},
  {prop: 'table', do: 'place', pos: [-0.15, 0, -0.42], w: 0.7, d: 0.34, h: 0.42},
  {prop: 'jar', do: 'place', pos: [1.08, 0.6, -1.28]},
  {prop: 'mug', do: 'place', pos: [0.66, 0.6, -1.16], color: '#3f7cc4'},
  {do: 'reach', line: 'L01', at: 0, dur: 1, who: 'bean', to: {prop: 'jar'}},
  {prop: 'mug', do: 'push', line: 'L01', at: 0.25, dur: 1, dir: [0, 0, 1], nudge: 0.09, out: 0.2, fall: 0, insert: true, w: 0.6, look: [0.66, 0.35, -1]},
  {prop: 'mug', do: 'hide', line: 'L01', at: 1.27},
  {prop: 'halfa', kind: 'mughalf', do: 'reveal', line: 'L01', at: 1.25, dur: 0.15, pos: [0.6, 0, -0.86], face: 30},
  {prop: 'halfb', kind: 'mughalf', do: 'reveal', line: 'L01', at: 1.25, dur: 0.15, pos: [0.74, 0, -0.8], face: 200},
  {prop: 'halfa', do: 'throw', line: 'L03', at: 0.2, dur: 0.45, h: 0.3, to: {on: 'dottie', hand: 'R'}, insert: true},
  {prop: 'halfb', do: 'throw', line: 'L03', at: 0.35, dur: 0.45, h: 0.3, to: {on: 'dottie', hand: 'L'}},
  {prop: 'halfa', do: 'hide', line: 'L03', at: 1.3},
  {prop: 'halfb', do: 'hide', line: 'L03', at: 1.3},
  {prop: 'cup', kind: 'mug', do: 'reveal', line: 'L03', at: 1.3, dur: 0.3, pos: {on: 'dottie', hand: 'R', up: 0.03}, text: 'PENCILS', insert: true, w: 0.45},
  {prop: 'cup', do: 'hold', line: 'L03', at: 1.6, dur: 1.5, who: 'dottie', both: true},
  {prop: 'pencils', do: 'reveal', line: 'L03', at: 1.9, dur: 0.35, pos: {prop: 'cup', up: 0.03}},
  {prop: 'pencils', do: 'place', line: 'L03', at: 2.3, pos: {prop: 'cup', up: 0.03}},
  {prop: 'cup', do: 'throw', line: 'L04', at: 0.5, dur: 0.5, h: 0.12, spin: 0, to: [-0.15, 0.42, -0.4], insert: true, w: 0.5},
  {do: 'reach', line: 'L08', at: 0.3, dur: 1.1, who: 'mom', to: {prop: 'cup', up: 0.1}},
  {prop: 'pencils', do: 'throw', line: 'L08', at: 0.6, dur: 0.6, h: 0.25, spin: 1.5, to: [-0.6, 0, -0.2], insert: false},
  {prop: 'coffee', do: 'squirt', line: 'L08', at: 1.4, dur: 3.4, from: {prop: 'cup', up: 0.035, side: 0.04, fwd: 0}, dir: [1, 0.55, 0.35], speed: 1.5, color: '#6b4423', floor: 0, insert: true, w: 0.9, look: [0.2, 0.35, -0.25]},
]);
export const setup = G.setup, afterActing = G.afterActing;
export function base(s, c) { for (const n of CLUTTER) { const o = s.obj(n); if (o) o.visible = false; } G.base(s, c); }

export const scene = {
  tracks: {
    dottie: [
      { t: 0, at: [-0.32, -0.98], face: 48, look: 'bean', expr: { mood: 'happy' } },
      { t: 'b:l01', face: 48, turn: 0.3, look: 'bean', pose: POSES.point, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l02+0.15', look: 'bean' },
      { t: 'b:l03', face: 48, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'bored' } },
      { t: 'b:l04', face: -63, turn: 0.3, look: 'mom', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l05+0.15', look: 'mom' },
      { t: 'b:l06+0.15', look: 'mom' },
      { t: 'b:l07+0.15', look: 'bean' },
      { t: 'b:l08+0.15', look: 'mom' },
      { t: 'b:l09', face: -63, turn: 0.3, look: 'mom', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
    ],
    bean: [
      { t: 0, at: [0.4, -0.95], face: -51, look: 'dottie', expr: { mood: 'happy' } },
      { t: 'b:l01+0.15', look: 'dottie' },
      { t: 'b:l02', face: -51, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'scared' } },
      { t: 'b:l03+0.15', look: 'dottie' },
      { t: 'b:l04+0.15', look: 'dottie' },
      { t: 'b:l05+0.15', look: 'mom' },
      { t: 'b:l06+0.15', look: 'mom' },
      { t: 'b:l07', face: -57, turn: 0.3, look: 'mom', pose: {}, blend: 0.3, expr: { mood: 'scared' } },
      { t: 'b:l08+0.15', look: 'mom' },
      { t: 'b:l09+0.15', look: 'dottie' },
    ],
    mom: [
      { t: 0, at: [-2.05, 1.05], face: 100, hide: true },
      { t: 'b:l05-2.6', hide: false },
      { t: 'b:l05', at: [-1.05, -1.3], face: 36, look: 'dottie', expr: { mood: 'suspicious' } },
      { t: 'b:l05+0.05', face: 36, turn: 0.3, look: 'dottie', pose: POSES.think, blend: 0.3, expr: { mood: 'suspicious' } },
      { t: 'b:l06', face: 42, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'bored' } },
      { t: 'b:l07+0.15', look: 'bean' },
      { t: 'b:l08', face: 42, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'bored' } },
      { t: 'b:l09+0.15', look: 'dottie' },
    ],
  },
  camera: edit('room', [
  shot(0, on('dottie', 'cu')),
  shot('b:l01+0.6', prop([0.66, 0.35, -1], 0.6), { fill: false }),   // gag: push mug
  shot('b:l02', on('bean', 'cu')),
  shot('b:l03', prop([0.14, 0.625, -0.82], 1.27), { fill: false }),   // gag: throw halfa
  shot('b:l03+1.3', prop([-0.32, 0.505, -0.78], 0.45), { fill: false }),   // gag: reveal cup
  shot('b:l04', prop([-0.235, 0.535, -0.59], 0.9, { az: -35 }), { fill: false }),   // gag: throw cup
  shot(10.8, on('dottie', 'mcu')),   // back from the gag
  shot('b:l05', on('mom', 'ms')),
  shot('b:l07', on('bean', 'mcu')),
  shot('b:l08', on('mom', 'mcu')),   // re-picked by --fix (round 1)
  shot('b:l08+1.45', prop([0.2, 0.35, -0.25], 0.9), { fill: false }),   // gag: squirt coffee
  shot('b:l09', on('dottie', 'cu')),
  ], { react: ['dottie', 'bean', 'mom'], avoid: {counter: [0.55, 1.25, 0, 0.6, -1.43, -1.07], table: [-0.5, 0.2, 0, 0.42, -0.59, -0.25]} }),
};
