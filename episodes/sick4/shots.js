// sick4 — "When your sister FAKES being sick 🤒 (part 4: The Best Nurse)"  (AUTOSTAGED by tools/autostage.mjs on 2026-12-27: a first draft to judge and then edit by hand)
// Regenerate: node tools/autostage.mjs sick4 --force   (steer it from script.json "stage" instead of editing, while you still want to regenerate)
// Once you edit this file by hand, delete the AUTOSTAGED word above so nothing overwrites it.
import { POSES } from '../../web/src/engine/tracks.js';
import { edit, shot, on, both, ots } from '../../web/src/engine/grammar.js';

export const characters = {bean: {scale: 1, skin: '#F7C59A', bend: true}, dottie: {scale: 1.12, skin: '#F2B890', bend: true}, mom: {scale: 1.65, skin: '#EDB48C', bend: true}};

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
export function base(s) { for (const n of CLUTTER) { const o = s.obj(n); if (o) o.visible = false; } }

export const scene = {
  tracks: {
    bean: [
      { t: 0, at: [0.4, -0.95], face: -51, look: 'dottie', expr: { mood: 'happy' } },
      { t: 'b:l01', face: -51, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l02+0.15', look: 'dottie' },
      { t: 'b:l03', face: -51, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l04+0.15', look: 'dottie' },
      { t: 'b:l05', face: -51, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l06+0.15', look: 'dottie' },
      { t: 'b:l07', face: -51, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l08+0.15', look: 'dottie' },
      { t: 'b:l09', face: -51, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l10+0.15', look: 'dottie' },
      { t: 'b:l11+0.15', look: 'mom' },
      { t: 'b:l12', face: -57, turn: 0.3, look: 'mom', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l13', face: -51, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:l14+0.15', look: 'dottie' },
      { t: 'b:l15', face: -51, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'happy' } },
    ],
    dottie: [
      { t: 0, at: [-0.32, -0.98], face: 48, look: 'bean', expr: { mood: 'happy' } },
      { t: 'b:l01+0.15', look: 'bean' },
      { t: 'b:l02', face: 48, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'smug' } },
      { t: 'b:l03+0.15', look: 'bean' },
      { t: 'b:l04', face: 48, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'smug' } },
      { t: 'b:l05+0.15', look: 'bean' },
      { t: 'b:l06', face: 48, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'smug' } },
      { t: 'b:l07+0.15', look: 'bean' },
      { t: 'b:l08', face: 48, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'smug' } },
      { t: 'b:l09+0.15', look: 'bean' },
      { t: 'b:l10', face: 48, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'smug' } },
      { t: 'b:l11+0.15', look: 'mom' },
      { t: 'b:l12+0.15', look: 'bean' },
      { t: 'b:l13+0.15', look: 'bean' },
      { t: 'b:l14', face: 48, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'smug' } },
      { t: 'b:l15+0.15', look: 'bean' },
    ],
    mom: [
      { t: 0, at: [-2.05, 1.05], face: 100, hide: true },
      { t: 'b:l11-2.6', hide: false },
      { t: 'b:l11', at: [-1.05, -1.3], face: 36, look: 'dottie', expr: { mood: 'bored' } },
      { t: 'b:l11+0.05', face: 36, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'bored' } },
      { t: 'b:l12+0.15', look: 'bean' },
      { t: 'b:l13+0.15', look: 'bean' },
      { t: 'b:l14+0.15', look: 'dottie' },
      { t: 'b:l15+0.15', look: 'bean' },
    ],
  },
  camera: edit('room', [
  shot(0, on('bean', 'cu')),
  shot('b:l02', on('dottie', 'cu')),
  shot('b:l03', on('bean', 'mcu')),
  shot('b:l04', both(['dottie', 'bean'])),
  shot('b:l05', on('bean', 'mcu')),
  shot('b:l06', on('dottie', 'cu')),
  shot('b:l07', on('bean', 'mcu')),
  shot('b:l08', on('dottie', 'mcu')),   // re-picked by --fix (round 1)
  shot('b:l09', on('bean', 'cu')),
  shot('b:l10', on('dottie', 'mcu')),
  shot('b:l11', on('mom', 'ms')),
  shot('b:l12', on('bean', 'mcu')),   // re-picked by --fix (round 1)
  shot('b:l14', on('dottie', 'cu')),
  shot('b:l15', on('bean', 'mcu')),
  ], { react: ['bean', 'dottie', 'mom'] }),
};
