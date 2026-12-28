// gagseat2 — "When your sister hides a WHOOPEE cushion"  (AUTOSTAGED by tools/autostage.mjs on 2026-12-28: a first draft to judge and then edit by hand)
// Regenerate: node tools/autostage.mjs gagseat2 --force   (steer it from script.json "stage" instead of editing, while you still want to regenerate)
// Once you edit this file by hand, delete the AUTOSTAGED word above so nothing overwrites it.
import { POSES } from '../../web/src/engine/tracks.js';
import { edit, shot, on, both, ots, prop } from '../../web/src/engine/grammar.js';
import { makeGags } from '../../web/src/engine/gags.js';

export const characters = {dottie: {scale: 1.12, skin: '#F2B890', bend: true}, bean: {scale: 1, skin: '#F7C59A', bend: true}, mom: {scale: 1.65, skin: '#EDB48C', bend: true}};

const B = (id, o) => ({ id, ...o });
export const beats = [
  B('l01', {line: 'L01', pad: [0, 0.75], music: 'main'}),
  B('l02', {line: 'L02', pad: [0.05, 0.15]}),
  B('l03', {line: 'L03', pad: [0.05, 2.75]}),
  B('l04', {line: 'L04', pad: [0.05, 0.3]}),
  B('l05', {line: 'L05', pad: [0.05, 0.3]}),
  B('l06', {line: 'L06', pad: [0.05, 1.15]}),
  B('l07', {line: 'L07', pad: [0.05, 1.8499999999999999], cards: [{style: 'end', text: 'Follow for more!', at: -1.5}]}),
];

export const fx = [
  {at: 'e:l04-0.1', do: 'pop', text: '?', on: 'dottie'},
  {at: 'e:l05-0.1', do: 'pop', text: '?', on: 'bean'},
  {at: 'w:l06:sit', do: 'speed', on: 'bean'},
  {at: 'b:l04+0.5', do: 'impact', on: 'bean'},
  {at: 's:l06+0.35', do: 'dust', on: 'bean'},
  {at: 'b:l06+0.05', do: 'impact', on: 'mom'},
];

// the room's coffee table, cake, blanket lump and toy blocks stand where the cast stands: off unless script.json stage.keep names them
const CLUTTER = ['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3', 'Cake', 'BlanketLump', 'ToyBlock0', 'ToyBlock1', 'ToyBlock2', 'ToyBlockTop'];

// props and gags from script.json stage.gags (web/src/engine/gags.js)
const G = makeGags([
  {prop: 'cushion', do: 'reveal', line: 'L01', at: 0, dur: 0.2, pos: {on: 'dottie', hand: 'R', up: 0.03}, size: 1.6},
  {prop: 'cushion', do: 'hold', line: 'L01', at: 0.2, dur: 0.8, who: 'dottie'},
  {prop: 'cushion', do: 'throw', line: 'L01', at: 1, dur: 0.6, h: 0.3, spin: 1, to: [1.15, 0.44, -1.75], insert: true, w: 0.75, look: [1.12, 0.5, -1.62]},
  {prop: 'balloon', do: 'pop', line: 'L03', at: 'b:l03+0.6', pos: [1.86, 0.8, -1.16], big: 1.8, victim: 'bean', insert: true, w: 0.8, until: 'b:l04+0.5'},
  {prop: 'mug', do: 'hold', line: 'L05', at: 0, who: 'mom', color: '#f4a261'},
  {do: 'pratfall', line: 'L06', at: 's:l06', who: 'bean', insert: true},
  {prop: 'juice', do: 'squirt', line: 'L07', at: 1, dur: 2.4, from: {prop: 'mug', up: 0.08}, dir: [1, 0.6, 0.5], speed: 1.6, color: '#f4a261', insert: true, w: 0.7, drop: 0.03},
]);
export const setup = G.setup, afterActing = G.afterActing;
export function base(s, c) { for (const n of CLUTTER) { const o = s.obj(n); if (o) o.visible = false; } G.base(s, c); }

export const scene = {
  tracks: {
    dottie: [
      { t: 0, at: [0.85, -1.12], face: 50, look: 'bean', expr: { mood: 'suspicious' } },
      { t: 'b:l01', face: 50, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'suspicious' } },
      { t: 'b:l02+0.15', look: 'bean' },
      { t: 'b:l03', face: 50, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'smug' } },
      { t: 'b:l04+0.15', look: 'bean' },
      { t: 'b:l05+0.15', look: 'mom' },
      { t: 'b:l06+0.15', look: 'bean' },
      { t: 'b:l07+0.15', look: 'mom' },
    ],
    bean: [
      { t: 0, at: [1.45, -1.12], face: -50, look: 'dottie', expr: { mood: 'happy' } },
      { t: 'b:l01+0.15', look: 'dottie' },
      { t: 'b:l02', face: -50, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'bored' } },
      { t: 'b:l03+0.15', look: 'dottie' },
      { t: 'b:l04', face: -50, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'scared' } },
      { t: 'b:l05+0.15', look: 'mom' },
      { t: 'b:l06', face: -54, turn: 0.3, look: 'mom', pose: {}, blend: 0.3, expr: { mood: 'furious' }, do: { name: 'stomp', at: 'w:l06:sit' } },
      { t: 'b:l07+0.15', look: 'mom' },
    ],
    mom: [
      { t: 0, at: [-2.05, 1.05], face: 100, hide: true },
      { t: 'b:l05-2.6', hide: false },
      { t: 'b:l05', at: [0.25, -1.3], face: 45, look: 'bean', expr: { mood: 'happy' } },
      { t: 'b:l05+0.05', face: 45, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l06+0.15', look: 'bean' },
      { t: 'b:l07', face: 45, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'bored' } },
    ],
  },
  camera: edit('room', [
  shot(0, on('dottie', 'cu')),
  shot('b:l01+0.9', prop([1.12, 0.5, -1.62], 0.75), { fill: false }),   // gag: throw cushion
  shot('b:l02', on('bean', 'cu')),
  shot('b:l03', on('dottie', 'cu', { side: 25 })),   // re-picked by --fix (round 2)
  shot('b:l03+0.9', prop([1.86, 0.8, -1.16], 0.8), { fill: false }),   // gag: pop balloon
  shot('b:l04', on('bean', 'mcu')),   // re-picked by --fix (round 1)
  shot('b:l05', on('mom', 'ms')),
  shot('b:l06', on('bean', 'cu'), { punch: 'w:l06:sit' }),
  shot('s:l06', prop([1.45, 0.255, -0.823], 1.06), { fill: false }),   // gag: pratfall bean
  shot('b:l07', on('mom', 'mcu')),
  shot('b:l07+1.05', prop([0.25, 0.58, -0.875], 0.7), { fill: false }),   // gag: squirt juice
  ], { react: ['dottie', 'bean', 'mom'] }),
};
