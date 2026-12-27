// quiet — "Who can stay quiet the LONGEST? 🤫"  (AUTOSTAGED by tools/autostage.mjs on 2026-12-27: a first draft to judge and then edit by hand)
// Regenerate: node tools/autostage.mjs quiet --force   (steer it from script.json "stage" instead of editing, while you still want to regenerate)
// Once you edit this file by hand, delete the AUTOSTAGED word above so nothing overwrites it.
import { POSES } from '../../web/src/engine/tracks.js';
import { edit, shot, on, both, ots } from '../../web/src/engine/grammar.js';

export const characters = {mom: {scale: 1.65, skin: '#EDB48C', bend: true}, dottie: {scale: 1.12, skin: '#F2B890', bend: true}, bean: {scale: 1, skin: '#F7C59A', bend: true}};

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
  {at: 'b:l02+0.05', do: 'impact', on: 'mom'},
];

// the room's coffee table, cake, blanket lump and toy blocks stand where the cast stands: off unless script.json stage.keep names them
const CLUTTER = ['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3', 'Cake', 'BlanketLump', 'ToyBlock0', 'ToyBlock1', 'ToyBlock2', 'ToyBlockTop'];
export function base(s) { for (const n of CLUTTER) { const o = s.obj(n); if (o) o.visible = false; } }

export const scene = {
  tracks: {
    mom: [
      { t: 0, at: [-1.05, -1.3], face: 42, look: 'bean', expr: { mood: 'bored' } },
      { t: 'b:l01', face: 42, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'bored' }, do: { name: 'sigh', at: 'w:l01:ice' } },
      { t: 'b:l02+0.15', look: 'dottie' },
      { t: 'b:l03', face: 36, turn: 0.3, look: 'dottie', pose: {}, blend: 0.3, expr: { mood: 'bored' } },
      { t: 'b:l04+0.15', look: 'bean' },
      { t: 'b:l05', face: 42, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'bored' } },
    ],
    dottie: [
      { t: 0, at: [-0.32, -0.98], face: -63, look: 'mom', expr: { mood: 'happy' } },
      { t: 'b:l01+0.15', look: 'mom' },
      { t: 'b:l02', face: -63, turn: 0.3, look: 'mom', pose: {}, blend: 0.3, expr: { mood: 'furious' }, do: { name: 'stomp', at: 'w:l02:aaaah' } },
      { t: 'b:l03+0.15', look: 'mom' },
      { t: 'b:l04+0.15', look: 'bean' },
      { t: 'b:l05+0.15', look: 'mom' },
    ],
    bean: [
      { t: 0, at: [0.4, -0.95], face: -57, look: 'mom', expr: { mood: 'happy' } },
      { t: 'b:l01+0.15', look: 'mom' },
      { t: 'b:l02+0.15', look: 'dottie' },
      { t: 'b:l03+0.15', look: 'mom' },
      { t: 'b:l04', face: -57, turn: 0.3, look: 'mom', pose: {}, blend: 0.3, expr: { mood: 'suspicious' } },
      { t: 'b:l05+0.15', look: 'mom' },
    ],
  },
  camera: edit('room', [
  shot(0, on('mom', 'cu')),
  shot('b:l02', on('dottie', 'cu'), { punch: 'w:l02:aaaah' }),
  shot('b:l03', on('mom', 'cu')),
  shot('b:l04', ots('mom', 'bean')),
  shot('b:l05', on('mom', 'mcu')),   // re-picked by --fix (round 1)
  ], { react: ['mom', 'dottie', 'bean'] }),
};
