// newyear — "When your sister's New Year's resolution lasts 3 SECONDS"  (autostaged 28 Dec 2026, then hand-edited: Mom asleep with eyes shut, TV in frame 1 and behind the L08 lie)
// Regenerate: node tools/autostage.mjs newyear --force   (steer it from script.json "stage" instead of editing, while you still want to regenerate)
// Once you edit this file by hand, delete the AUTOSTAGED word above so nothing overwrites it.
import { POSES } from '../../web/src/engine/tracks.js';
import { edit, shot, on, both, ots, prop } from '../../web/src/engine/grammar.js';
import { makeGags } from '../../web/src/engine/gags.js';

export const characters = {bean: {scale: 1, skin: '#F7C59A', bend: true}, dottie: {scale: 1.12, skin: '#F2B890', bend: true}, mom: {scale: 1.65, skin: '#EDB48C', bend: true}};

const B = (id, o) => ({ id, ...o });
export const beats = [
  B('l01', {line: 'L01', pad: [0, 0.15], music: 'main'}),
  B('l02', {line: 'L02', pad: [0.05, 0.15]}),
  B('l03', {line: 'L03', pad: [0.05, 0.75]}),
  B('l04', {line: 'L04', pad: [0.05, 0.65]}),
  B('l05', {line: 'L05', pad: [0.05, 0.3]}),
  B('l06', {line: 'L06', pad: [0.05, 0.15]}),
  B('l07', {line: 'L07', pad: [0.05, 0.3]}),
  B('l08', {line: 'L08', pad: [0.05, 0.15]}),
  B('l09', {line: 'L09', pad: [0.05, 0.15]}),
  B('l10', {line: 'L10', pad: [0.05, 2.35]}),
  B('l11', {line: 'L11', pad: [0.05, 0.15]}),
  B('l12', {line: 'L12', pad: [0.05, 1.05], cards: [{style: 'end', text: 'Follow for more!', at: -1.5}]}),
];

export const fx = [
  {at: 'w:l01:popcorn', do: 'pop', text: '!', on: 'bean'},
  {at: 'e:l05-0.1', do: 'pop', text: '?', on: 'dottie'},
  {at: 'w:l06:nice', do: 'confetti', on: 'dottie'},
  {at: 'e:l07-0.1', do: 'pop', text: '?', on: 'dottie'},
  {at: 'w:l11:stealing', do: 'pop', text: '!', on: 'dottie'},
];

// the room's coffee table, cake, blanket lump and toy blocks stand where the cast stands: off unless script.json stage.keep names them
const CLUTTER = ['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3', 'Cake', 'BlanketLump', 'ToyBlock0', 'ToyBlock1', 'ToyBlock2', 'ToyBlockTop'];

// props and gags from script.json stage.gags (web/src/engine/gags.js)
const G = makeGags([
  {do: 'lie', who: 'mom', pos: [1.98, 0.42, -1.86], head: -1},
  {prop: 'blanket', do: 'place', pos: [1.5, 0.44, -1.82], w: 1.2, h: 0.34, d: 0.44},
  {prop: 'stand', kind: 'box', do: 'place', pos: [-0.15, 0, -2], w: 0.6, h: 0.42, d: 0.32, color: '#6b4a33', face: 25},
  {prop: 'tv', do: 'place', pos: [-0.15, 0.42, -2], face: 25},
  {prop: 'tv', do: 'count', at: 'w:l06:one', from: 10},
  {prop: 'hatd', kind: 'partyhat', do: 'place', pos: {on: 'dottie', head: true}, color: '#ff7ac6'},
  {prop: 'hatb', kind: 'partyhat', do: 'place', pos: {on: 'bean', head: true}, color: '#4bb4ff'},
  {prop: 'popcorn', do: 'hold', at: 0, dur: 0.7, who: 'bean', hand: 'R'},
  {prop: 'popcorn', do: 'hold', line: 'L01', at: 0.7, who: 'dottie', hand: 'R'},
  {prop: 'popcorn', do: 'slide', line: 'L03', at: 0.6, dur: 0.6, to: [1.4, 0.6, -1.74]},
  {prop: 'popcorn', do: 'hide', line: 'L03', at: 1.25},
  {prop: 'lump', kind: 'blanket', do: 'reveal', line: 'L03', at: 1.15, pos: [1.4, 0.66, -1.74], w: 0.34, h: 0.2, d: 0.3},
  {prop: 'hatb', do: 'hold', line: 'L04', at: 0.2, dur: 0.7, who: 'dottie', hand: 'L'},
  {prop: 'hatb', do: 'slide', line: 'L04', at: 0.9, dur: 0.4, to: [1.4, 0.6, -1.74]},
  {prop: 'hatb', do: 'hide', line: 'L04', at: 1.3},
  {prop: 'lump', do: 'grow', line: 'L04', at: 1.25, to: 1.5},
  {prop: 'hatb', do: 'hold', line: 'L10', at: 0.9, dur: 0.8, who: 'dottie', hand: 'R'},
  {prop: 'hatb', do: 'place', line: 'L10', at: 1.7, pos: {on: 'bean', head: true}},
  {prop: 'lump', do: 'grow', line: 'L10', at: 0.9, to: 1},
  {prop: 'lump', do: 'hide', line: 'L10', at: 2.2},
  {prop: 'bowlempty', kind: 'popcorn', empty: true, do: 'hold', line: 'L10', at: 2.2, who: 'bean', hand: 'R', insert: true},
]);
export const setup = G.setup, afterActing = G.afterActing;
export function base(s, c) { for (const n of CLUTTER) { const o = s.obj(n); if (o) o.visible = false; } G.base(s, c); }

export const scene = {
  tracks: {
    bean: [
      { t: 0, at: [0.15, -1.05], face: 62, look: 'dottie', expr: { mood: 'shock' } },
      { t: 'b:l01', face: 62, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'shock' }, do: { name: 'gasp', at: 'w:l01:popcorn' } },
      { t: 'b:l02+0.15', look: 'dottie' },
      { t: 'b:l03+0.15', look: 'dottie' },
      { t: 'b:l04+0.15', look: 'dottie' },
      { t: 'b:l05', face: 62, turn: 0.3, look: 'dottie', pose: POSES.think, blend: 0.3, expr: { mood: 'suspicious' } },
      { t: 'b:l06+0.15', look: 'dottie' },
      { t: 'b:l07+0.15', look: 'mom' },
      { t: 'b:l08+0.15', look: 'dottie' },
      { t: 'b:l09', face: 62, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'bored' } },
      { t: 'b:l10+0.15', look: 'mom' },
      { t: 'b:l11+0.15', look: 'dottie' },
      { t: 'b:l12+0.15', look: 'mom' },
    ],
    dottie: [
      { t: 0, at: [0.75, -1.3], face: -37, look: 'bean', expr: { mood: 'happy' } },
      { t: 'b:l01+0.15', look: 'bean' },
      { t: 'b:l02', face: -37, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'smug' } },
      { t: 'b:l03', face: -37, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'smug' } },
      { t: 'b:l04', face: -37, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'smug' } },
      { t: 'b:l05+0.15', look: 'bean' },
      { t: 'b:l06', face: -37, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l07+0.15', look: 'mom' },
      { t: 'b:l08', face: 88, turn: 0.3, look: 'mom', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l09+0.15', look: 'bean' },
      { t: 'b:l10+0.15', look: 'mom' },
      { t: 'b:l11', face: 88, turn: 0.3, look: 'mom', pose: {}, blend: 0.3, expr: { mood: 'shock' }, do: { name: 'gasp', at: 'w:l11:stealing' } },
      { t: 'b:l12+0.15', look: 'mom' },
    ],
    mom: [
      { t: 0, at: [0.9, -1.7], face: -27, look: null, expr: { eyes: 'closed', brows: 'neutral', mouth: 'flat' } },
      { t: 'b:l07', look: null, blend: 0.3, expr: { eyes: 'closed', brows: 'neutral', mouth: 'smile' } },
      { t: 'b:l08+0.2', look: null, blend: 0.3, expr: { eyes: 'closed', brows: 'neutral', mouth: 'flat' } },
      { t: 'b:l10-0.3', look: 'dottie', blend: 0.25, expr: { eyes: 'squint', brows: 'skeptic', mouth: 'flat' } },
      { t: 'b:l10+1.6', look: 'bean', blend: 0.3, expr: { eyes: 'half', brows: 'neutral', mouth: 'puff' } },
      { t: 'b:l11', look: 'dottie', blend: 0.2, expr: { eyes: 'half', brows: 'raised', mouth: 'puff' } },
      { t: 'b:l12', look: 'dottie', blend: 0.3, expr: { eyes: 'half', brows: 'neutral', mouth: 'chew' } },
      { t: 'e:l12-0.4', look: null, blend: 0.4, expr: { eyes: 'closed', brows: 'neutral', mouth: 'chew' } },
    ],
  },
  camera: edit('room', [
  shot(0, both(['bean', 'dottie', [-0.15, 0.7, -2.0]], { az: 30 })),   // Bean + the TV counting down behind him   // re-picked by --fix (round 4)
  shot('b:l02', on('dottie', 'ms')),   // re-picked by --fix (round 4)
  shot('b:l03+0.6', prop([1.4, 0.6, -1.74], 0.5), { fill: false }),   // gag: slide popcorn
  shot(5.8, on('dottie', 'mcu')),   // back from the gag
  shot('b:l04', on('dottie', 'mcu')),   // re-picked by --fix (round 1)
  shot('b:l04+0.9', prop([1.4, 0.6, -1.74], 0.5), { fill: false }),   // gag: slide hatb
  shot('b:l05', on('bean', 'mcu')),   // re-picked by --fix (round 1)
  shot('b:l06', on('dottie', 'cu')),
  shot('b:l07', prop([0.774, 0.911, -1.974], 0.42)),   // tighter so Dottie's head leaves the caption band
  shot('b:l08', on('dottie', 'cu')),   // the TV flashing HAPPY NEW YEAR behind her lie   // re-picked by --fix (round 4)
  shot('b:l09', on('bean', 'cu')),
  shot('b:l10', prop([0.774, 0.911, -1.974], 0.9)),   // re-picked by --fix (round 4)
  shot('b:l10+2.2', on('bean', 'ms'), { fill: false }),   // gag: Bean holds the empty bowl, face seen
  shot('b:l11', on('dottie', 'cu')),
  shot('b:l12', prop([0.774, 0.911, -1.974], 0.9)),   // re-picked by --fix (round 4)
  ], { react: ['bean', 'dottie'] }),
};
