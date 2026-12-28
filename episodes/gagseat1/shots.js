// gagseat1 — "When your sister guards the LAST cookie"  (AUTOSTAGED by tools/autostage.mjs on 2026-12-28: a first draft to judge and then edit by hand)
// Regenerate: node tools/autostage.mjs gagseat1 --force   (steer it from script.json "stage" instead of editing, while you still want to regenerate)
// Once you edit this file by hand, delete the AUTOSTAGED word above so nothing overwrites it.
import { POSES } from '../../web/src/engine/tracks.js';
import { edit, shot, on, both, ots, prop } from '../../web/src/engine/grammar.js';
import { makeGags } from '../../web/src/engine/gags.js';

export const characters = {dottie: {scale: 1.12, skin: '#F2B890', bend: true}, bean: {scale: 1, skin: '#F7C59A', bend: true}, mom: {scale: 1.65, skin: '#EDB48C', bend: true}};

const B = (id, o) => ({ id, ...o });
export const beats = [
  B('l01', {line: 'L01', pad: [0, 0.15], music: 'main'}),
  B('l02', {line: 'L02', pad: [0.05, 0.15]}),
  B('l03', {line: 'L03', pad: [0.05, 0.15]}),
  B('l04', {line: 'L04', pad: [0.05, 0.75]}),
  B('l05', {line: 'L05', pad: [0.05, 1.5499999999999998]}),
  B('l06', {line: 'L06', pad: [0.05, 0.15]}),
  B('l07', {line: 'L07', pad: [0.05, 0.3]}),
  B('l08', {line: 'L08', pad: [0.05, 1.65], cards: [{style: 'end', text: 'Follow for more!', at: -1.5}]}),
];

export const fx = [
  {at: 'w:l07:jar', do: 'speed', on: 'mom'},
  {at: 'w:l08:he', do: 'speed', on: 'dottie'},
  {at: 'b:l07+0.25', do: 'pop', text: '!', on: 'mom'},
  {at: 'b:l05+1.35', do: 'dust', on: [-0.11360269200786449, -0.4974410768031458]},
  {at: 'b:l08+0.75', do: 'dust', on: 'bean'},
  {at: 'b:l07+0.05', do: 'impact', on: 'bean'},
];

// the room's coffee table, cake, blanket lump and toy blocks stand where the cast stands: off unless script.json stage.keep names them
const CLUTTER = ['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3', 'Cake', 'BlanketLump', 'ToyBlock0', 'ToyBlock1', 'ToyBlock2', 'ToyBlockTop'];

// props and gags from script.json stage.gags (web/src/engine/gags.js)
const G = makeGags([
  {prop: 'table', do: 'place', pos: [-0.1, 0, -0.6], w: 0.9, d: 0.4, h: 0.44},
  {prop: 'jar', do: 'place', pos: [-0.3, 0.44, -0.66], size: 1.3},
  {do: 'reach', line: 'L01', at: 0, dur: 1.5, who: 'dottie', to: {prop: 'jar', up: 0.1}},
  {do: 'reach', line: 'L02', at: 0.3, dur: 1, who: 'bean', to: [0.05, 0.6, -0.66]},
  {prop: 'jar', do: 'slide', line: 'L02', at: 0.5, dur: 0.6, to: [-0.42, 0.44, -0.62], insert: true, w: 0.6, look: [-0.15, 0.55, -0.64]},
  {prop: 'ball', do: 'reveal', line: 'L04', at: 0.2, dur: 0.3, pos: {on: 'bean', hand: 'R', up: 0.03}, r: 0.07},
  {prop: 'ball', do: 'hold', line: 'L04', at: 0.5, dur: 0.6, who: 'bean', high: true},
  {prop: 'ball', do: 'throw', line: 'L05', at: 0, dur: 0.45, h: 0.2, spin: 2, to: [-0.4, 0.62, -0.62], insert: true},
  {prop: 'jar', do: 'push', line: 'L05', at: 0.45, dur: 0.9, nudge: 0.03, dir: [1, 0, 0.4], out: 0.3, insert: false},
  {prop: 'ball', do: 'throw', line: 'L05', at: 0.45, dur: 0.6, h: 0.15, spin: 2, to: [-0.9, 0, -0.3]},
  {prop: 'jar', do: 'throw', line: 'L06', at: 0.4, dur: 0.5, h: 0.15, spin: 0, to: {on: 'bean', hand: 'R'}, insert: true},
  {prop: 'jar', do: 'hold', line: 'L06', at: 0.9, who: 'bean', both: true, high: true},
  {do: 'pratfall', line: 'L08', at: 0.4, who: 'bean', insert: true},
]);
export const setup = G.setup, afterActing = G.afterActing;
export function base(s, c) { for (const n of CLUTTER) { const o = s.obj(n); if (o) o.visible = false; } G.base(s, c); }

export const scene = {
  tracks: {
    dottie: [
      { t: 0, at: [-0.38, -0.98], face: 48, look: 'bean', expr: { mood: 'smug' } },
      { t: 'b:l01', face: 48, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'smug' } },
      { t: 'b:l02+0.15', look: 'bean' },
      { t: 'b:l03', face: 48, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'smug' } },
      { t: 'b:l04+0.15', look: 'bean' },
      { t: 'b:l05', face: 48, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'smug' } },
      { t: 'b:l06+0.15', look: 'bean' },
      { t: 'b:l07+0.15', look: 'mom' },
      { t: 'b:l08', face: -64, turn: 0.3, look: 'mom', pose: {}, blend: 0.3, expr: { mood: 'furious' }, do: { name: 'stomp', at: 'w:l08:he' } },
    ],
    bean: [
      { t: 0, at: [0.42, -0.95], face: -51, look: 'dottie', expr: { mood: 'happy' } },
      { t: 'b:l01+0.15', look: 'dottie' },
      { t: 'b:l02', face: -51, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l03+0.15', look: 'dottie' },
      { t: 'b:l04', face: -51, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'suspicious' } },
      { t: 'b:l05+0.15', look: 'dottie' },
      { t: 'b:l06', face: -51, turn: 0.3, look: 'dottie', pose: POSES.point, blend: 0.3, expr: { mood: 'smug' } },
      { t: 'b:l07+0.15', look: 'mom' },
      { t: 'b:l08+0.15', look: 'dottie' },
    ],
    mom: [
      { t: 0, at: [-2.05, 1.05], face: 100, hide: true },
      { t: 'b:l07-2.6', hide: false },
      { t: 'b:l07', at: [-1.05, -1.3], face: 42, look: 'bean', expr: { mood: 'furious' } },
      { t: 'b:l07+0.05', face: 42, turn: 0.3, look: 'bean', pose: POSES.hips, blend: 0.3, expr: { mood: 'furious' }, do: { name: 'stomp', at: 'w:l07:jar' } },
      { t: 'b:l08+0.15', look: 'dottie' },
    ],
  },
  camera: edit('room', [
  shot(0, on('dottie', 'cu')),
  shot('b:l02', prop([-0.15, 0.55, -0.64], 0.6), { fill: false }),   // gag: slide jar
  shot('b:l03', on('dottie', 'mcu')),
  shot('b:l04', both(['bean', 'dottie'])),
  shot('b:l05', prop([0.01, 0.72, -0.685], 1.18), { fill: false }),   // gag: throw ball
  shot('b:l06', prop([0.126, 0.515, -0.705], 0.66, { az: -35 }), { fill: false }),   // gag: throw jar
  shot('b:l07', on('mom', 'ms'), { punch: 'w:l07:jar' }),
  shot('b:l08', prop([0.42, 0.255, -0.652], 1.06), { fill: false }),   // gag: pratfall bean
  shot(14.07, on('mom', 'mcu')),   // back from the gag
  ], { react: ['dottie', 'bean', 'mom'], avoid: {table: [-0.55, 0.35, 0, 0.44, -0.8, -0.4]} }),
};
