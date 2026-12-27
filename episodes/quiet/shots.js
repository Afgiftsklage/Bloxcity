// quiet — "Who can stay quiet the LONGEST? 🤫"  (AUTOSTAGED by tools/autostage.mjs on 2026-12-27: a first draft to judge and then edit by hand)
// Regenerate: node tools/autostage.mjs quiet --force   (steer it from script.json "stage" instead of editing, while you still want to regenerate)
// Once you edit this file by hand, delete the AUTOSTAGED word above so nothing overwrites it.
import { POSES } from '../../web/src/engine/tracks.js';
import { edit, shot, on, both, ots, prop } from '../../web/src/engine/grammar.js';
import { makeGags } from '../../web/src/engine/gags.js';

export const characters = {mom: {scale: 1.65, skin: '#EDB48C', bend: true}, dottie: {scale: 1.12, skin: '#F2B890', bend: true}, bean: {scale: 1, skin: '#F7C59A', bend: true}};
export const props = [{name: 'cat', file: 'lib/char_cat.glb'}];

const B = (id, o) => ({ id, ...o });
export const beats = [
  B('l01', {line: 'L01', pad: [0, 19.15], music: 'main'}),
  B('l02', {line: 'L02', pad: [0.05, 0.9500000000000001]}),
  B('l03', {line: 'L03', pad: [0.05, 0.15]}),
  B('l04', {line: 'L04', pad: [0.05, 0.15]}),
  B('l05', {line: 'L05', pad: [0.05, 1.45], cards: [{style: 'end', text: 'Follow for more!', at: -1.5}]}),
];

export const fx = [
  {at: 'w:l02:aaaah', do: 'speed', on: 'dottie'},
  {at: 'b:l04+0.25', do: 'sweat', on: 'bean'},
  {at: 'b:l05+0.25', do: 'pop', text: '!', on: 'mom'},
  {at: 'b:l02+0', do: 'impact', on: 'dottie'},
  {at: 'b:l02+0.05', do: 'impact', on: 'mom'},
];

// the room's coffee table, cake, blanket lump and toy blocks stand where the cast stands: off unless script.json stage.keep names them
const CLUTTER = ['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3', 'Cake', 'BlanketLump', 'ToyBlock0', 'ToyBlock1', 'ToyBlock2', 'ToyBlockTop'];

// props and gags from script.json stage.gags (web/src/engine/gags.js)
const G = makeGags([
  {do: 'lie', who: 'mom', pos: [0.55, 0.42, -1.86]},
  {prop: 'bowl', do: 'place', pos: [1.2, 0.74, -1.86]},
  {prop: 'remote', do: 'hold', line: 'L01', at: 0, dur: 1.7, who: 'bean', shake: 1},
  {do: 'reach', line: 'L01', at: 0, dur: 1.6, who: 'dottie', to: {prop: 'remote'}},
  {prop: 'remote', do: 'throw', line: 'L01', at: 1.8, dur: 0.5, h: 0.2, spin: 1, to: [1.15, 0, -0.85]},
  {prop: 'feather', do: 'reveal', line: 'L01', at: 3.4, dur: 0.3, pos: {on: 'dottie', hand: 'R', up: 0.03}},
  {prop: 'feather', do: 'hold', line: 'L01', at: 3.7, dur: 0.9, who: 'dottie', high: true},
  {prop: 'feather', do: 'slide', line: 'L01', at: 4.6, dur: 0.6, to: {on: 'bean', head: true, up: -0.16, fwd: 0.17, side: 0.04}, insert: true, w: 0.45},
  {prop: 'feather', do: 'shake', line: 'L01', at: 5.2, dur: 2.6},
  {prop: 'feather', do: 'hide', line: 'L01', at: 8.2},
  {prop: 'duchess', kind: 'lib:cat', do: 'reveal', line: 'L01', at: 8.6, dur: 0.3, pos: {on: 'dottie', hand: 'R', up: 0.02}, scale: 0.55},
  {prop: 'duchess', do: 'hold', line: 'L01', at: 8.9, dur: 0.8, who: 'dottie', both: true, high: true},
  {prop: 'duchess', do: 'throw', line: 'L01', at: 9.7, dur: 0.6, h: 0.25, spin: 0, to: {on: 'bean', head: true}, insert: true},
  {prop: 'duchess', do: 'place', line: 'L01', at: 10.3, pos: {on: 'bean', head: true}},
  {prop: 'balloon', do: 'pop', line: 'L01', at: 'b:l02-5.2', dur: 5.2, pos: [1.18, 0.8, -1], big: 1.9, victim: 'dottie', insert: true, w: 0.8},
  {prop: 'bowl', do: 'throw', line: 'L05', at: 0.25, dur: 0.6, h: 0.12, spin: 0, to: {on: 'bean', hand: 'R'}, insert: true},
  {prop: 'bowl', do: 'hold', line: 'L05', at: 0.85, who: 'bean', both: true},
]);
export const setup = G.setup, afterActing = G.afterActing;
export function base(s, c) { for (const n of CLUTTER) { const o = s.obj(n); if (o) o.visible = false; } G.base(s, c); }

export const scene = {
  tracks: {
    mom: [
      { t: 0, at: [1.3, -1.85], face: 8, look: 'bean', expr: { mood: 'bored' } },
      { t: 'b:l01', face: 8, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'bored' }, do: { name: 'sigh', at: 'w:l01:ice' } },
      { t: 'b:l02+0.15', look: 'dottie' },
      { t: 'b:l03', face: -16, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'bored' } },
      { t: 'b:l04+0.15', look: 'bean' },
      { t: 'b:l05', face: 8, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'bored' } },
    ],
    dottie: [
      { t: 0, at: [0.88, -1.12], face: 83, look: 'mom', expr: { mood: 'happy' } },
      { t: 'b:l01+0.15', look: 'mom' },
      { t: 'b:l02', face: 83, turn: 0.3, look: 'mom', pose: {}, blend: 0.3, expr: { mood: 'furious' }, do: { name: 'stomp', at: 'w:l02:aaaah' } },
      { t: 'b:l03+0.15', look: 'mom' },
      { t: 'b:l04+0.15', look: 'bean' },
      { t: 'b:l05+0.15', look: 'mom' },
    ],
    bean: [
      { t: 0, at: [1.48, -1.12], face: -91, look: 'mom', expr: { mood: 'happy' } },
      { t: 'b:l01+0.15', look: 'mom' },
      { t: 'b:l02+0.15', look: 'dottie' },
      { t: 'b:l03+0.15', look: 'mom' },
      { t: 'b:l04', face: -91, turn: 0.3, look: 'mom', pose: {}, blend: 0.3, expr: { mood: 'suspicious' } },
      { t: 'b:l05+0.15', look: 'mom' },
    ],
  },
  camera: edit('room', [
  shot(0, prop([1.82, 0.58, -1.86], 0.9)),   // re-picked by --fix (round 4)
  shot('b:l01+1.7', prop([1.315, 0.525, -0.885], 0.69), { fill: false }),   // gag: throw remote
  shot('b:l01+4.6', prop([1.52, 0.77, -0.95], 0.45), { fill: false }),   // gag: slide feather
  shot('b:l01+9.6', prop([1.18, 1.055, -1.02], 0.98), { fill: false }),   // gag: throw duchess
  shot('b:l02-4.9', prop([1.18, 0.8, -1], 0.8), { fill: false }),   // gag: pop balloon
  shot('b:l02', on('dottie', 'ms')),   // re-picked by --fix (round 4)
  shot('b:l03', prop([1.82, 0.58, -1.86], 0.9)),   // re-picked by --fix (round 4)
  shot('b:l04', on('bean', 'ms')),   // re-picked by --fix (round 4)
  shot('b:l05', prop([1.34, 0.8, -1.39], 1.33), { fill: false }),   // gag: throw bowl
  shot(27.08, prop([1.82, 0.58, -1.86], 0.6)),   // back from the gag
  ], { react: ['mom', 'dottie', 'bean'] }),
};
