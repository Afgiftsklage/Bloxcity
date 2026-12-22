// qseat — "When your sister steals your SEAT every single TIME"  (AUTOSTAGED by tools/autostage.mjs on 2026-12-22: a first draft to judge and then edit by hand)
// Regenerate: node tools/autostage.mjs qseat --force   (steer it from script.json "stage" instead of editing, while you still want to regenerate)
// Once you edit this file by hand, delete the AUTOSTAGED word above so nothing overwrites it.
import { POSES } from '../../web/src/engine/tracks.js';
import { edit, shot, on, both, ots } from '../../web/src/engine/grammar.js';

export const characters = {bean: {scale: 1, skin: '#F7C59A', bend: true}, dottie: {scale: 1.12, skin: '#F2B890', bend: true}, mom: {scale: 1.65, skin: '#EDB48C', bend: true}};

const B = (id, o) => ({ id, ...o });
export const beats = [
  B('l01', {line: 'L01', pad: [0, 0.15], music: 'main'}),
  B('l02', {line: 'L02', pad: [0.05, 0.15]}),
  B('l03', {line: 'L03', pad: [0.05, 0.15]}),
  B('l04', {line: 'L04', pad: [0.05, 0.15]}),
  B('l05', {line: 'L05', pad: [0.05, 0.15]}),
  B('l06', {line: 'L06', pad: [0.05, 0.15]}),
  B('l07', {line: 'L07', pad: [0.05, 0.15]}),
  B('l08', {line: 'L08', pad: [0.05, 0.15]}),
  B('l09', {line: 'L09', pad: [0.05, 0.3]}),
  B('l10', {line: 'L10', pad: [0.05, 0.15]}),
  B('l11', {line: 'L11', pad: [0.05, 0.15]}),
  B('l12', {line: 'L12', pad: [0.05, 0.15]}),
  B('l13', {line: 'L13', pad: [0.05, 0.15]}),
  B('l14', {line: 'L14', pad: [0.05, 0.15]}),
  B('l15', {line: 'L15', pad: [0.05, 0.45], cards: [{style: 'end', text: 'Follow for more!', at: -1.5}]}),
];

export const fx = [
  {at: 'e:l09-0.1', do: 'pop', text: '?', on: 'bean'},
  {at: 'b:l09+0.25', do: 'sweat', on: 'mom'},
  {at: 'b:l12+0.25', do: 'pop', text: '!', on: 'dottie'},
];

// the room's coffee table, cake, blanket lump and toy blocks stand where the cast stands: off unless script.json stage.keep names them
const CLUTTER = ['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3', 'Cake', 'BlanketLump', 'ToyBlock0', 'ToyBlock1', 'ToyBlock2', 'ToyBlockTop'];
export function base(s) { for (const n of CLUTTER) { const o = s.obj(n); if (o) o.visible = false; } }

export const scene = {
  tracks: {
    bean: [
      { t: 0, at: [0.4, -0.95], face: 0, look: null, expr: { mood: 'bored' } },
      { t: 'b:l01', face: 0, turn: 0.3, look: null, pose: {}, blend: 0.3, expr: { mood: 'bored' }, do: { name: 'sigh', at: 'w:l01:seat' } },
      { t: 'b:l02', face: -51, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'suspicious' } },
      { t: 'b:l03', face: -51, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l04+0.15', look: 'dottie' },
      { t: 'b:l05+0.15', look: 'dottie' },
      { t: 'b:l06', face: -51, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l07+0.15', look: 'dottie' },
      { t: 'b:l08', face: -51, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l09+0.15', look: 'mom' },
      { t: 'b:l10+0.15', look: 'dottie' },
      { t: 'b:l11+0.15', look: 'mom' },
      { t: 'b:l12+0.15', look: 'dottie' },
      { t: 'b:l13', face: -51, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'scared' } },
      { t: 'b:l14', face: -57, turn: 0.3, look: 'mom', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l15+0.15', look: 'mom' },
    ],
    dottie: [
      { t: 0, at: [-0.32, -0.98], face: 48, look: 'bean', expr: { mood: 'happy' } },
      { t: 'b:l01+0.15', look: 'bean' },
      { t: 'b:l02+0.15', look: 'bean' },
      { t: 'b:l03+0.15', look: 'bean' },
      { t: 'b:l04', face: 48, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'smug' } },
      { t: 'b:l05', face: 48, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'bored' } },
      { t: 'b:l06+0.15', look: 'bean' },
      { t: 'b:l07', face: 48, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'smug' } },
      { t: 'b:l08+0.15', look: 'bean' },
      { t: 'b:l09+0.15', look: 'mom' },
      { t: 'b:l10', face: -63, turn: 0.3, look: 'mom', pose: POSES.point, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l11+0.15', look: 'mom' },
      { t: 'b:l12', face: -63, turn: 0.3, look: 'mom', pose: POSES.point, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l13+0.15', look: 'bean' },
      { t: 'b:l14+0.15', look: 'bean' },
      { t: 'b:l15+0.15', look: 'mom' },
    ],
    mom: [
      { t: 0, at: [-2.05, 1.05], face: 100, hide: true },
      { t: 'b:l09-2.6', hide: false },
      { t: 'b:l09', at: [-1.05, -1.3], face: 42, look: 'bean', expr: { mood: 'suspicious' } },
      { t: 'b:l09+0.05', face: 42, turn: 0.3, look: 'bean', pose: POSES.think, blend: 0.3, expr: { mood: 'suspicious' } },
      { t: 'b:l10+0.15', look: 'dottie' },
      { t: 'b:l11', face: 36, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'bored' } },
      { t: 'b:l12+0.15', look: 'dottie' },
      { t: 'b:l13+0.15', look: 'bean' },
      { t: 'b:l14+0.15', look: 'bean' },
      { t: 'b:l15', face: 42, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'bored' } },
    ],
  },
  camera: edit('room', [
  shot(0, on('bean', 'cu')),
  shot('b:l04', both(['dottie', 'bean'])),
  shot('b:l06', on('bean', 'mcu')),
  shot('b:l07', on('dottie', 'cu')),
  shot('b:l08', ots('dottie', 'bean')),
  shot('b:l09', on('mom', 'ms')),
  shot('b:l10', on('dottie', 'cu')),
  shot('b:l11', on('mom', 'cu', { side: 25 })),   // re-picked by --fix (round 2)
  shot('b:l12', on('dottie', 'cu', { side: 25 })),   // re-picked by --fix (round 2)
  shot('b:l13', on('bean', 'mcu')),
  shot('b:l15', on('mom', 'cu')),
  ], { react: ['bean', 'dottie', 'mom'] }),
};
