// almost3 — "When your sister ALMOST gets away with it", v3 (28 Dec 2026)
// Rebuilt after watching the "ahh almost almost" trend (Mads: "The almost is more energetic than calm"): Dottie groans it herself,
// loud, right after each near-miss on Mom's cookie jar (top of a tall cabinet), and her own groans bring Mom. Staged by hand.
import { POSES } from '../../web/src/engine/tracks.js';
import { edit, shot, on, free } from '../../web/src/engine/grammar.js';
import { makeGags } from '../../web/src/engine/gags.js';

export const characters = {bean: {scale: 1, skin: '#F7C59A', bend: true}, dottie: {scale: 1.12, skin: '#F2B890', bend: true}, mom: {scale: 1.65, skin: '#EDB48C', bend: true}};

const B = (id, o) => ({ id, ...o });
export const beats = [
  B('l01', {line: 'L01', pad: [0, 0.1]}),
  B('l02', {line: 'L02', pad: [0.05, 1.7]}),
  B('l03', {line: 'L03', pad: [0.05, 0.2]}),
  B('l04', {line: 'L04', pad: [0.05, 3.4]}),
  B('l05', {line: 'L05', pad: [0.05, 1.6]}),
  B('l06', {line: 'L06', pad: [0.05, 0.6]}),
  B('l07', {line: 'L07', pad: [0.05, 0.15]}),
  B('l08', {line: 'L08', pad: [0.05, 2.5]}),
  B('l09', {line: 'L09', pad: [0.05, 1.0], cards: [{style: 'end', text: 'Follow for more!', at: -1.5}]}),
];

export const fx = [
  {at: 'w:l01:whole', do: 'pop', text: '!', on: 'bean'},
  {at: 'b:l05+3.0', do: 'pop', text: '?', on: 'mom'},
  {at: 's:l06+0.25', do: 'pop', text: '!', on: 'dottie'},
];

// the room's coffee table, cake, blanket lump and toy blocks stand where the cast stands
const CLUTTER = ['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3', 'Cake', 'BlanketLump', 'ToyBlock0', 'ToyBlock1', 'ToyBlock2', 'ToyBlockTop'];

const CAB = [-0.1, 0, -2.15], CAB_H = 0.8;              // tall cabinet against the back wall: its top is out of a kid's reach
const JAR = [-0.1, CAB_H, -2.05], JAR_BACK = [-0.05, CAB_H, -2.19];
const BOX0 = [-0.75, 0, -1.45], BOX1 = [-0.36, 0, -1.72], BOX_H = 0.18;

const G = makeGags([
  {prop: 'cab', kind: 'counter', do: 'place', at: 0, w: 0.5, d: 0.3, h: CAB_H, color: '#a8744a', top: '#7a5232', pos: CAB},
  {prop: 'box', do: 'place', at: 0, w: 0.3, h: BOX_H, d: 0.3, color: '#c8a26b', pos: BOX0},
  {prop: 'jar', do: 'place', at: 0, size: 2.0, pos: JAR},
  // miss 1: tiptoe stretch, an inch short (the arm can't go higher)
  {do: 'reach', at: 0, dur: 0.9, who: 'dottie', to: {prop: 'jar', up: 0.12}},
  {do: 'reach', at: 's:l02+0.35', dur: 1.35, who: 'dottie', to: {prop: 'jar', up: 0.12}},
  // miss 2: she pushes the box over, climbs it, her fingertips touch the jar and it scoots to the back
  {prop: 'box', do: 'slide', at: 's:l04+0.75', dur: 1.0, to: BOX1},
  {do: 'reach', at: 's:l04+2.15', dur: 1.15, who: 'dottie', to: {prop: 'jar', up: 0.1}},
  {prop: 'jar', do: 'slide', at: 's:l04+2.6', dur: 0.45, to: JAR_BACK},
  // try 3: a jump, and she has it
  {prop: 'jar', do: 'hold', at: 's:l05+0.45', who: 'dottie', hand: 'R', size: 2.0, up: -0.36, until: 's:l08+0.55'},
  // the verdict: she hands it over, Mom puts it back on top, the box goes
  {prop: 'jar', do: 'hold', at: 's:l08+0.55', who: 'mom', hand: 'R', size: 2.0, up: -0.1, dur: 1.0},
  {do: 'reach', at: 's:l08+1.55', dur: 0.6, who: 'mom', to: {prop: 'jar'}},
  {prop: 'jar', do: 'place', at: 's:l08+1.6', size: 2.0, pos: JAR, insert: false},
  {prop: 'box', do: 'hide', at: 's:l08+1.9'},
  // the loop: she stretches again
  {do: 'reach', at: 's:l08+2.3', dur: 0.75, who: 'dottie', to: {prop: 'jar', up: 0.12}},
]);
export function setup(s) { G.setup(s); }
export const afterActing = G.afterActing;
export function base(s, c) { for (const n of CLUTTER) { const o = s.obj(n); if (o) o.visible = false; } G.base(s, c); }

// poses
const TIPTOE = { lift: 0.035, legL: -4, legR: -4 };
const GROAN = { head: [24, 0, 0], torso: [-8, 0, 0], armL: [-8, 16, 0], elbowL: 10, armR: [-8, 16, 0], elbowR: 10 };          // head thrown back, arms limp
const GROAN2 = { head: [28, 0, 0], torso: [-12, 0, 0], armL: [30, 50, 0], elbowL: 110, armR: [30, 50, 0], elbowR: 110 };        // bigger: fists to her head
const CARRY = { armR: [22, -16, 0], elbowR: 72, armL: [22, -16, 0], elbowL: 72 };
const JUMP = ({ t }) => ({ lift: 0.17 * Math.max(0, Math.sin(Math.min(t, 0.55) / 0.55 * Math.PI)), armR: [160, 8, 0], elbowR: 8, armL: [150, 8, 0], elbowL: 8, kneeL: 30 * Math.max(0, Math.cos(Math.min(t, 0.55) / 0.55 * Math.PI)), kneeR: 30 * Math.max(0, Math.cos(Math.min(t, 0.55) / 0.55 * Math.PI)) });

const DSH = [-0.36, -1.72], DBOX = [-0.75, -1.2], DPUSH = [-0.36, -1.47], DOFF = [-0.04, -1.42];
const DOOR = [-1.45, 0.35], MOMP = [-0.66, -1.3], MOMSH = [-0.68, -1.7];
const JAR_PT = [JAR[0], CAB_H + 0.12, JAR[2]];
const WIDE = free([0.75, 0.85, -0.78], [-0.3, 0.68, -1.95], { fov: 55 });

export const scene = {
  tracks: {
    bean: [
      { t: 0, at: [-1.1, -0.95], face: 146, look: 'dottie', expr: { mood: 'shock' } },
      { t: 'b:l01', look: 'dottie', expr: { mood: 'shock' }, do: { name: 'gasp', at: 'w:l01:whole' } },
      { t: 'b:l03', look: 'dottie', expr: { mood: 'shock' } },
      { t: 'b:l04', look: [DOOR[0], 0.8, DOOR[1]], face: 20, turn: 0.3, expr: { mood: 'shock' } },
      { t: 's:l04', face: 146, turn: 0.4, look: 'dottie' },
      { t: 'b:l05+2.8', look: 'mom', face: 40, turn: 0.4, expr: { mood: 'happy' } },
      { t: 'b:l07', look: 'dottie', face: 120, turn: 0.4, expr: { mood: 'smug' } },
      { t: 'b:l09', look: 'dottie', expr: { mood: 'happy' } },
    ],
    dottie: [
      { t: 0, at: DSH, face: 110, look: null, pose: TIPTOE, expr: { mood: 'happy' } },
      { t: 0.85, pose: {}, blend: 0.25 },
      { t: 'b:l02', face: 60, turn: 0.3, look: 'bean', pose: {}, expr: { mood: 'smug' } },
      { t: 's:l02+0.25', face: 110, turn: 0.25, look: null, pose: TIPTOE, blend: 0.25, expr: { mood: 'happy' } },
      { t: 'b:l03', face: 70, turn: 0.15, look: null, pose: GROAN, blend: 0.18, expr: { mood: 'sad', mouth: 'o' } },
      { t: 's:l03', face: 50, turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { mood: 'suspicious' } },
      { t: 's:l04+0.6', at: DBOX, leave: 's:l04+0.05', face: 160, look: null, pose: {} },
      { t: 's:l04+1.75', at: DPUSH, leave: 's:l04+0.75', face: 125, look: null, pose: { armR: [70, -10, 0], elbowR: 30, armL: [70, -10, 0], elbowL: 30 }, swing: 0, gait: 'stomp' },
      { t: 's:l04+2.1', at: DSH, leave: 's:l04+1.8', y: BOX_H, face: 110, look: JAR_PT, pose: TIPTOE, blend: 0.25, expr: { mood: 'happy' } },
      { t: 'b:l05', face: 70, turn: 0.15, look: null, pose: GROAN2, blend: 0.15, expr: { mood: 'angry', mouth: 'o' } },
      { t: 's:l05', face: 125, turn: 0.2, look: JAR_PT, pose: {}, blend: 0.2, expr: { mood: 'angry' } },
      { t: 's:l05+0.2', pose: JUMP, blend: 0.08 },
      { t: 's:l05+0.85', pose: CARRY, blend: 0.25, look: null, expr: { mood: 'smug' } },
      { t: 'b:l06', face: 40, turn: 0.4, look: [0.7, 0.9, -0.3], pose: CARRY, expr: { mood: 'smug' } },
      { t: 's:l06+0.15', face: -100, turn: 0.25, look: 'mom', pose: CARRY, expr: { mood: 'shock' } },
      { t: 'b:l07+0.3', at: DOFF, leave: 'b:l07', y: 0, face: -50, look: 'mom', pose: CARRY, expr: { mood: 'happy' } },
      { t: 's:l08+0.5', face: -110, look: 'mom', pose: { armR: [70, -10, 0], elbowR: 20, armL: [70, -10, 0], elbowL: 20 }, blend: 0.3, expr: { mood: 'sad' } },
      { t: 's:l08+1.2', pose: {}, blend: 0.4, look: JAR_PT },
      { t: 's:l08+2.3', at: DSH, leave: 's:l08+1.95', face: 70, look: null, pose: TIPTOE, expr: { mood: 'happy' } },
      { t: 'b:l09', face: 70, turn: 0.15, look: null, pose: GROAN2, blend: 0.15, expr: { mood: 'angry', mouth: 'o' } },
    ],
    mom: [
      { t: 0, at: DOOR, face: 150, hide: true },
      { t: 'b:l05+2.6', hide: false, at: DOOR, snap: true, face: 140, look: 'dottie', pose: POSES.hips, expr: { mood: 'bored' } },
      { t: 'b:l06+0.9', at: MOMP, leave: 'b:l05+3.7', face: 150, look: 'dottie', pose: POSES.hips, expr: { mood: 'bored' } },
      { t: 'b:l08', look: 'dottie', pose: POSES.point, blend: 0.3 },
      { t: 's:l08+0.4', pose: {}, blend: 0.3, look: 'dottie' },
      { t: 's:l08+1.3', at: MOMSH, leave: 's:l08+0.75', face: 150, look: JAR_PT },
      { t: 's:l08+2.4', face: 110, turn: 0.4, look: 'dottie', pose: POSES.hips, expr: { mood: 'smug' } },
    ],
  },
  camera: edit('room', [
    shot(0, on('bean', 'mcu')),
    shot('s:l01', free([0.3, 0.9, -1.35], [-0.18, 0.84, -1.95], { fov: 45 })),
    shot('b:l02', on('dottie', 'mcu')),
    shot('s:l02+0.3', WIDE),
    shot('b:l03', on('dottie', 'cu')),
    shot('b:l04', on('bean', 'cu')),
    shot('s:l04+0.1', free([0.55, 0.95, -0.2], [-0.5, 0.45, -1.55], { fov: 55 })),
    shot('s:l04+2.0', free([0.68, 0.95, -1.2], [-0.27, 0.92, -1.92], { fov: 50 })),
    shot('b:l05', on('dottie', 'cu')),
    shot('b:l05+1.6', on('bean', 'mcu')),
    shot('b:l05+2.9', on('mom', 'ms')),
    shot('b:l05+4.0', on('dottie', 'mcu')),
    shot('s:l05+0.05', free([0.68, 0.95, -1.2], [-0.27, 0.92, -1.92], { fov: 50 })),
    shot('b:l06', free([0.38, 1.0, -0.4], [-0.42, 0.88, -1.55], { fov: 50 })),
    shot('b:l07', free([0.42, 1.0, -0.5], [-0.12, 0.8, -1.45], { fov: 45 })),
    shot('b:l07+0.6', free([-0.42, 0.88, -0.3], [-0.04, 0.72, -1.42], { fov: 50 })),
    shot('b:l08', on('mom', 'mcu')),
    shot('s:l08+0.45', free([0.53, 1.15, -0.3], [-0.34, 0.62, -1.75], { fov: 55 })),
    shot('s:l08+2.0', WIDE),
    shot('b:l09+0.1', on('dottie', 'cu')),
    shot('b:l09+1.6', on('mom', 'mcu')),
    shot('b:l09+3.3', WIDE),
  ], { react: null }),
};
