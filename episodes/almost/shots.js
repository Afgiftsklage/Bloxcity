// almost — "When your sister ALMOST gets away with it"  (staged by hand from an autostage draft, 28 Dec 2026)
// Regenerate: node tools/autostage.mjs almost --force   (steer it from script.json "stage" instead of editing, while you still want to regenerate)
import { POSES } from '../../web/src/engine/tracks.js';
import { edit, shot, on, both, ots, prop, free } from '../../web/src/engine/grammar.js';
import { makeGags } from '../../web/src/engine/gags.js';

export const characters = {bean: {scale: 1, skin: '#F7C59A', bend: true}, dottie: {scale: 1.12, skin: '#F2B890', bend: true}, mom: {scale: 1.65, skin: '#EDB48C', bend: true}};

const B = (id, o) => ({ id, ...o });
export const beats = [
  B('l01', {line: 'L01', pad: [0, 0.15]}),
  B('l02', {line: 'L02', pad: [0.05, 2.15]}),
  B('l03', {line: 'L03', pad: [0.05, 0.15]}),
  B('l04', {line: 'L04', pad: [0.05, 0.3]}),
  B('l05', {line: 'L05', pad: [0.05, 3.15]}),
  B('l06', {line: 'L06', pad: [0.05, 0.15]}),
  B('l07', {line: 'L07', pad: [0.05, 0.15]}),
  B('l08', {line: 'L08', pad: [0.05, 1.05]}),
  B('l09', {line: 'L09', pad: [0.05, 0.15]}),
  B('l10', {line: 'L10', pad: [0.05, 3.6500000000000004], cards: [{style: 'end', text: 'Follow for more!', at: -1.5}]}),
];

export const fx = [
  {at: 'w:l01:whole', do: 'pop', text: '!', on: 'bean'},
  {at: 'b:l06+0.1', do: 'pop', text: '?', on: 'bean'},
  {at: 'b:l08+0.1', do: 'pop', text: '!', on: 'dottie'},
];

// the room's coffee table, cake, blanket lump and toy blocks stand where the cast stands: off unless script.json stage.keep names them
const CLUTTER = ['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3', 'Cake', 'BlanketLump', 'ToyBlock0', 'ToyBlock1', 'ToyBlock2', 'ToyBlockTop'];

// props and gags from script.json stage.gags (web/src/engine/gags.js)
const G = makeGags([
  {prop: 'mug', do: 'hold', at: 0, who: 'mom', hand: 'L', color: '#3f7cc4'},
  {prop: 'jar', do: 'hold', at: 0, who: 'dottie', hand: 'R', size: 2.0, up: -0.36, dur: 4.8, note: 'in her arms from frame 1'},
  {prop: 'jar', do: 'place', line: 'L02', at: 's:l02+0.25', pos: {on: 'dottie', head: true, up: 0}, insert: false, repeat: 'freeze'},
  {prop: 'jar', do: 'place', at: 'e:l04', pos: {on: 'dottie', hand: 'R', up: -0.3}, insert: false},
  {prop: 'cookie', do: 'place', at: 's:l05+1.3', size: 1.6, pos: {on: 'mom', hand: 'R'}, insert: false},
  {do: 'reach', line: 'L05', at: 's:l05+0.5', dur: 1.0, who: 'mom', to: {prop: 'jar', up: 0.25}},
  {prop: 'cookie2', kind: 'cookie', do: 'hold', at: 's:l10+2.0', who: 'bean', hand: 'R', insert: false},
  {do: 'reach', line: 'L10', at: 's:l10+1.5', dur: 0.8, who: 'bean', to: {prop: 'jar', up: 0.25}},
]);
// the floor lamp moves next to Mom's window (Dottie freezes as a lamp beside it, in the same frame as Mom's back)
const LAMP_MOVE = [-1.12, -0.3];
export function setup(s) { G.setup(s); for (const n of ['LampFoot', 'LampPole', 'LampShade']) { const o = s.obj(n); if (o) { o.position.x += LAMP_MOVE[0]; o.position.z += LAMP_MOVE[1]; } } }
export const afterActing = G.afterActing;
export function base(s, c) { for (const n of CLUTTER) { const o = s.obj(n); if (o) o.visible = false; } G.base(s, c); }


// poses: carrying the big jar in both arms; the frozen "lamp"
const CARRY = { armR: [22, -16, 0], elbowR: 72, armL: [22, -16, 0], elbowL: 72 };
const LAMP = { armR: [-2, 3, 0], elbowR: 0, armL: [-2, 3, 0], elbowL: 0, head: [0, 0, 0] };
const WIN = [-0.1, 1.55, -2.4], LAMPPT = [0.95, 1.0, -1.2];
const D0 = [0.98, -1.38], D1 = [0.74, -1.1], D2 = [0.28, -1.42], DMID = [-0.85, -0.55], DOOR = [-1.45, 0.35], DBEAN = [-0.66, -0.5], DBACK = [0.12, -1.42];

export const scene = {
  tracks: {
    bean: [
      { t: 0, at: [-0.28, -0.42], face: 62, look: 'dottie', expr: { mood: 'shock' } },
      { t: 'b:l01', look: 'dottie', expr: { mood: 'shock' }, do: { name: 'gasp', at: 'w:l01:whole' } },
      { t: 'b:l03', face: 50, turn: 0.3, look: 'dottie', expr: { mood: 'sad' } },
      { t: 'b:l05', look: 'dottie', expr: { mood: 'bored' } },
      { t: 's:l05+0.6', look: 'mom', expr: { mood: 'shock' } },
      { t: 'b:l06', face: 20, turn: 0.4, look: 'mom', expr: { mood: 'happy' } },
      { t: 'b:l07+0.2', look: 'dottie', expr: { mood: 'happy' } },
      { t: 'b:l08+0.15', look: 'mom' },
      { t: 'b:l09+0.15', look: 'dottie' },
      { t: 's:l10+0.4', look: 'dottie', face: -10, turn: 0.3, expr: { mood: 'happy' } },
      { t: 's:l10+2.4', look: [0, 1.0, 1.5], face: 0, turn: 0.3, expr: { mood: 'smug' } },
    ],
    dottie: [
      { t: 0, at: D0, face: 12, look: null, pose: CARRY, expr: { mood: 'smug' } },
      { t: 'e:l01', at: D1, leave: 0.05, face: -30, look: null, pose: CARRY },
      { t: 'b:l02', face: -45, turn: 0.3, look: 'bean', pose: CARRY, blend: 0.2, expr: { mood: 'smug' } },
      { t: 's:l02+0.2', face: 0, turn: 0.12, look: null, pose: LAMP, blend: 0.12, expr: { mood: 'shock' } },
      { t: 'b:l03', face: -30, turn: 0.3, look: 'bean', pose: LAMP, expr: { mood: 'smug' } },
      { t: 'b:l04', look: 'bean', pose: { ...LAMP, armR: [10, 30, 0], elbowR: 80 }, blend: 0.3, expr: { mood: 'suspicious' } },
      { t: 'b:l05', face: -100, turn: 0.3, look: 'mom', pose: CARRY, blend: 0.25, expr: { mood: 'smug' } },
      { t: 's:l05+0.3', at: D2, leave: 'b:l05+0.1', face: -85, look: 'mom', pose: CARRY },
      { t: 's:l05+0.55', face: -85, turn: 0.15, look: 'mom', pose: CARRY, expr: { mood: 'shock' } },
      { t: 's:l05+2.1', face: -100, turn: 0.3, look: null, pose: CARRY, expr: { mood: 'happy' } },
      { t: 'b:l06+0.6', at: DMID, leave: 's:l05+2.4', face: -120, look: null, pose: CARRY },
      { t: 'b:l07', at: DOOR, leave: 'b:l06+0.7', face: -95, look: null, pose: CARRY },
      { t: 'b:l07', face: 60, turn: 0.15, look: null, pose: CARRY, expr: { mood: 'smug' } },
      { t: 's:l07+0.15', face: -100, turn: 0.3, look: null, pose: CARRY },
      { t: 'b:l08+0.15', look: 'mom', face: -150, turn: 0.15, pose: CARRY, expr: { mood: 'shock' } },
      { t: 'b:l09', face: 150, turn: 0.3, look: 'mom', pose: CARRY, expr: { mood: 'happy' } },
      { t: 'b:l10+0.2', look: 'mom', pose: CARRY, expr: { mood: 'sad' } },
      { t: 's:l10+1.5', at: DBEAN, leave: 's:l10+0.25', face: 140, look: 'mom', pose: CARRY, expr: { mood: 'sad' } },
      { t: 's:l10+3.1', at: DBACK, leave: 's:l10+2.0', face: 155, look: 'mom', pose: CARRY },
    ],
    mom: [
      { t: 0, at: [-0.15, -1.8], face: 180, look: WIN, expr: { mood: 'happy' } },
      { t: 's:l02+0.45', look: LAMPPT, turn: 0.2 },
      { t: 's:l02+1.75', look: WIN, turn: 0.3 },
      { t: 'b:l08', look: WIN },
      { t: 's:l08+0.15', face: -28, turn: 0.45, look: 'dottie', expr: { mood: 'bored' } },
      { t: 'b:l10', look: 'dottie', expr: { mood: 'bored' }, pose: POSES.point, blend: 0.3 },
      { t: 's:l10+0.4', pose: {}, blend: 0.4, look: 'dottie' },
    ],
  },
  camera: edit('room', [
    shot(0, on('dottie', 'ms')),
    shot('b:l02', on('dottie', 'mcu')),
    shot('s:l02+0.2', free([0.1, 1.1, 0.9], [0.45, 0.95, -1.35], { fov: 55 })),
    shot('b:l03', on('bean', 'mcu')),
    shot('b:l04', on('dottie', 'mcu')),
    shot('b:l05', on('bean', 'cu')),
    shot('s:l05+0.15', free([-1.45, 1.0, 0.45], [0.05, 0.62, -1.6], { fov: 40 })),
    shot('s:l05+2.2', on('dottie', 'cu')),
    shot('b:l06', on('bean', 'cu')),
    shot('s:l06+0.1', on('dottie', 'ms')),
    shot('b:l07', on('dottie', 'mcu')),
    shot('b:l08', free([-1.55, 1.3, 1.0], [-0.1, 1.2, -1.8], { fov: 50 })),
    shot('s:l08+0.25', on('mom', 'mcu')),
    shot('b:l09', free([-0.75, 1.0, -0.8], [-1.45, 0.62, 0.36], { fov: 42 })),
    shot('b:l10', on('mom', 'cu')),
    shot('s:l10+0.3', free([-0.5, 1.0, 1.1], [-0.5, 0.8, -0.6], { fov: 55 })),
    shot('s:l10+2.6', free([0.3, 0.72, 1.6], [0.0, 0.92, -1.0], { fov: 50 })),
  ], { react: null }),
};
