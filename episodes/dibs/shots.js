// dibs — "When your sister calls DIBS on EVERYTHING"  (Sister Stories; toy family, the KITCHEN after dinner, ~38 s)
// Script: research/2026-12-22-storytelling/scripts/w1-dibs, revised 27 Dec after a cold read (kitchen instead of the cozy room, fridge instead of a chair).
// Everything in the kitchen already wears one of Dottie's yellow notes (her smirk doodled on it). The only thing without one: the dirty plates.
// Frame 1: Bean guards the fridge with his back to it; Dottie slaps a note on the door beside his head. She pats his back: a BIG note stays there.
// LOOP 1 banana -> SLAP "DIBS."  LOOP 2 Mom walks in -> SLAP on her sweater. "If it has a note, it's MINE."  The plates have no note -> Bean's.
// [REHOOK] the note slides off his back, he catches it and slaps it on his own chest. LOOP 3 "Your Bean. Your DISHES." -> "Un-dibs!" "No UN-DIBS."
// JUMP CUT: Dottie behind a tower of plates with the towel. "Your Bean is HUNGRY" (bowl on top), "And your mom is THIRSTY" (mug on top). Out.
// Stage space: x right, y up, z toward the viewer. Facing 0 = toward +z, 90 = toward +x.
import { POSES } from '../../web/src/engine/tracks.js';
import { edit, shot, on, both, ots, prop, free } from '../../web/src/engine/grammar.js';
import { seg, smooth, easeOut, easeIn, lerp, sat, rad } from '../../web/src/engine/util.js';

export const characters = {
  bean:   { scale: 1.0,  skin: '#F7C59A', bend: true },
  dottie: { scale: 1.12, skin: '#F2B890', bend: true },
  mom:    { scale: 1.65, skin: '#EDB48C', bend: true },
};
const KIT_NOCAST = /^(Wall_|Ceiling|Skirting|KitchenWin_|KitchenDoor_Stub|Pendant|FridgeLight|OvenGlow|Curtain)/;
export const KITCHEN = { x: [-2.33, 2.33], y: [0.08, 2.6], z: [-2.25, 2.25] };
export const set = { model: 'lib/set_kitchen.glb', noCast: KIT_NOCAST, bounds: KITCHEN };
export const locations = { kitchen: { main: true, light: 'kitchenNight', bounds: KITCHEN } };
export const defaultLoc = 'kitchen';

const sin = Math.sin, cos = Math.cos, PI = Math.PI, abs = Math.abs;
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI;

// ---- blocking marks
export const B_FRIDGE = [1.62, -1.1], D_SLAP = [1.1, -1.17];          // Bean's back against the fridge door; Dottie on his right (our left)
export const B_TABLE = [-0.22, -0.12], D_TABLE = [-0.86, -0.12];     // behind the table, facing the viewer
export const D_DOOR = [-1.08, -0.36], M_IN = [-2.0, 0.72], M_TABLE = [-1.62, 0.16];
export const TOP = 0.5;                                              // table top
export const S0 = [-0.56, 0.44], S1 = [-0.05, 0.42], S2 = [-0.84, 0.3];   // the plate stack: start, pushed to Bean, pushed to Dottie
export const BOWL = [0.2, 0.24];                                     // fruit bowl with the banana, at Bean's end
const NOTE_FRIDGE = [1.3, 1.02, -1.385];

// ---- beats
const B = (id, o) => ({ id, ...o });
const SLAP = at => [{ at, name: 'thud', gain: 0.34 }, { at, name: 'click', gain: 0.55 }];   // the one paper-slap sound, used for every dibs
export const beats = [
  B('hook', { line: 'L01', pad: [0.0, 0.05], music: 'main', sfx: [...SLAP('w:hook:fridge+0.05')] }),
  B('late', { line: 'L02', pad: [0.02, 0.1], sfx: [{ at: 0.05, name: 'thud', gain: 0.25 }, ...SLAP('w:late:dibs+0.32')] }),
  B('me', { line: 'L03', pad: [0.05, 0.2] }),
  // [LOOP 1] silent: he reaches for the banana
  B('reach', { dur: 1.0, sfx: [{ at: 0.1, name: 'step', gain: 0.25 }] }),
  B('banana', { line: 'L04', pad: [0.0, 0.3], sfx: [...SLAP(0.02)] }),
  // [LOOP 2] Mom walks in
  B('note', { line: 'L05', pad: [1.05, 0.15], sfx: [{ at: 0.0, name: 'creak', gain: 0.4 }, ...SLAP(0.9)] }),
  B('mine', { line: 'L06', pad: [0.05, 0.15] }),
  B('dishes', { line: 'L07', pad: [0.1, 0.2] }),
  B('beans', { line: 'L08', pad: [0.05, 0.25], sfx: [{ at: 'w:beans:those', name: 'slide', gain: 0.35 }] }),
  // [REHOOK] the note slides off his back; he catches it and puts it back on
  B('catch', { dur: 2.0, music: 'stop', sfx: [{ at: 0.15, name: 'clink', gain: 0.25 }, { at: 0.55, name: 'whoosh', gain: 0.18 }, { at: 1.05, name: 'pop', gain: 0.3 }, ...SLAP(1.72)] }),
  B('anything', { line: 'L09', pad: [0.05, 0.15], music: 'main2' }),
  B('rule', { line: 'L10', pad: [0.05, 0.15] }),
  B('yours', { line: 'L11', pad: [0.05, 0.2], sfx: [{ at: 'w:yours:bean+0.05', name: 'tick', gain: 0.4 }, { at: 'w:yours:dishes', name: 'slide', gain: 0.4 }] }),
  B('undibs', { line: 'L12', pad: [0.05, 0.1], sfx: [{ at: 0.02, name: 'whoosh', gain: 0.3 }] }),
  B('verdict', { line: 'L13', pad: [0.05, 0.3], music: 'stop', sfx: [{ at: 'e:verdict-0.3', name: 'squish', gain: 0.3 }] }),
  // JUMP CUT: the tower
  B('hungry', { line: 'L14', pad: [0.55, 0.15], music: 'main3', sfx: [{ at: 0.0, name: 'clink', gain: 0.35 }, { at: 'e:hungry-0.1', name: 'clink', gain: 0.4 }] }),
  // last story line; the follow ask is text only
  B('thirsty', { line: 'L15', pad: [0.05, 0.75], sfx: [{ at: 'e:thirsty-0.62', name: 'clink', gain: 0.45 }], cards: [{ style: 'end', text: 'Follow for more!', at: -1.5 }] }),
];

// ---- poses (degrees). arms: [forward, out, twist]
const GUARD = { armL: [10, 70, 0], elbowL: 10, armR: [10, 70, 0], elbowR: 10, torso: [-6, 0, 0], head: [6, 0, 0] };                 // back flat on the fridge, arms spread
const SLAP_UP = { armR: [128, 22, 0], elbowR: 30, armL: [-4, 20, 0], elbowL: 20, torso: [-4, 0, 6] };                               // wind-up
const SLAP_HIT = { armR: [96, 8, 0], elbowR: 6, armL: [-4, 20, 0], elbowL: 20, torso: [8, 0, 0] };                                 // flat hand on the target
const PAT = ({ t }) => ({ armL: [72 + 8 * sin(t * 13), 18, 0], elbowL: 30, armR: [-4, 14, 0], elbowR: 18, head: [4, 0, 6] });
const CROSS = { armL: [70, -24, 0], elbowL: 118, armR: [66, -30, 0], elbowR: 118, head: [10, 0, 0], torso: [-6, 0, 0] };            // arms folded, chin up
const STOMP = ({ t }) => ({ armL: [-20, 18, 0], elbowL: 40, armR: [-20, 18, 0], elbowR: 40, torso: [6, 0, 4 * sin(t * 9)] });
const REACH = { armR: [84, -6, 0], elbowR: 6, torso: [18, 0, 0], head: [-12, 0, 0] };
const SIDE_SLAP = { armL: [70, 58, 0], elbowL: 6, armR: [-6, 30, 0], elbowR: 95, head: [6, 0, 0] };                                  // slaps Mom without looking
const POINT_MUG = { armR: [80, -8, 0], elbowR: 30, armL: [-6, 34, 0], elbowL: 95 };
const MUG = { armR: [50, -6, 0], elbowR: 66, armL: [-6, 34, 0], elbowL: 95 };
const PUSH = { armL: [84, 4, 0], elbowL: 20, armR: [84, 4, 0], elbowR: 20, torso: [16, 0, 0] };
const LIFT = { armL: [70, -6, 0], elbowL: 30, armR: [70, -6, 0], elbowR: 30, torso: [30, 0, 0], head: [-14, 0, 0] };
const CATCH = { armL: [52, -16, 0], elbowL: 60, armR: [52, -16, 0], elbowR: 60, torso: [2, 0, 0], head: [-16, 0, 0] };             // the note in both hands, looking down at it
const CHEST_SLAP = { armR: [44, -40, 0], elbowR: 100, armL: [-6, 14, 0], elbowL: 18, head: [-6, 0, 0], torso: [-6, 0, 0] };
const TAP = ({ t }) => ({ armR: [44, -40, 0], elbowR: 100 + 6 * sin(t * 16), armL: [-6, 14, 0], elbowL: 18, torso: [-8, 0, 0], head: [8, 0, 0] });
const LUNGE = ({ t }) => ({ armL: [86 + 10 * sin(t * 19), -10, 0], elbowL: 10, armR: [86 - 10 * sin(t * 19), -10, 0], elbowR: 10, torso: [8, 0, 0] });
const GIVE = { armL: [64, 6, 0], elbowL: 30, armR: [50, -6, 0], elbowR: 66, torso: [10, 0, 0] };
const WIPE = ({ t }) => ({ armR: [62, -14 + 14 * sin(t * 7), 0], elbowR: 50, armL: [40, 0, 0], elbowL: 70, torso: [4, 0, 0], head: [-4, 0, 0] });
const BOWL_UP = { armR: [100, -10, 0], elbowR: 20, armL: [-6, 14, 0], elbowL: 18, torso: [6, 0, 0] };
const MUG_UP = { armR: [104, -10, 0], elbowR: 20, armL: [-6, 34, 0], elbowL: 95, torso: [8, 0, 0] };

// ---- 3D effects (one per loop at least)
export const fx = [
  { at: 'w:hook:fridge+0.05', do: 'impact', on: 'dottie' },
  { at: 'w:note:wearing', do: 'pop', text: '?', on: 'mom' },
  { at: 'w:yours:dishes+0.1', do: 'pop', text: '!', on: 'dottie' },
  { at: 'b:undibs+0.05', do: 'speed', on: 'dottie' },
];

const BACK_TO = [-0.8, -0.6];
export const scene = {
  tracks: {
    bean: [
      { t: 0, at: B_FRIDGE, face: -8, pose: GUARD, look: 'dottie', expr: { mood: 'furious' } },
      { t: 'w:late:dibs-0.1', at: [1.4, -0.82], leave: 'w:late:too', speed: 0.9, face: -60, turn: 0.2, look: 'dottie', pose: { armL: [-4, 20, 0], elbowL: 30, armR: [-4, 20, 0], elbowR: 30 }, blend: 0.25, swing: 0, expr: { mood: 'cross' } },
      // "Well, you can't dibs ME!" -- he storms off towards the table: his back (and the note) to us
      { t: 'e:me+0.25', at: [0.25, -0.45], leave: 'b:me+0.35', gait: 'stomp', speed: 0.95, look: null, pose: STOMP, blend: 0.3, expr: { mood: 'cross' } },
      { t: 'e:reach', at: B_TABLE, leave: 'e:me+0.25', speed: 0.9, face: 6, turn: 0.25, look: [BOWL[0], TOP + 0.05, BOWL[1]], pose: REACH, poseAt: 'e:reach-0.35', blend: 0.3, expr: { mood: 'happy' } },
      { t: 'b:banana+0.1', pose: { armR: [40, 20, 0], elbowR: 40 }, blend: 0.12, look: 'dottie', expr: { eyes: 'shock', brows: 'raised', mouth: 'o' }, do: 'flinch' },
      { t: 'e:banana', pose: {}, blend: 0.4, look: 'dottie', expr: { mood: 'cross' } },
      { t: 'b:note+0.3', look: 'mom', face: -20, turn: 0.4, expr: { mood: 'suspicious' } },
      { t: 'b:dishes+0.2', look: [S0[0], TOP + 0.1, S0[1]], expr: { eyes: 'wide', brows: 'worried', mouth: 'flat' } },
      { t: 'w:beans:those', look: 'dottie', face: 0, turn: 0.3, expr: { eyes: 'shock', brows: 'worried', mouth: 'o' } },
      // [REHOOK] he bends over the plates; the note slides off his back; he catches it and slaps it on his own chest
      { t: 'b:catch+0.1', face: 30, turn: 0.2, look: [S1[0], TOP, S1[1]], pose: { ...LIFT, torso: [8, 0, 0], head: [-8, 0, 0] }, blend: 0.3, expr: { mood: 'sad' } },
      { t: 'b:catch+0.75', face: 0, turn: 0.25, pose: CATCH, blend: 0.22, look: null, expr: { eyes: 'wide', brows: 'raised', mouth: 'o' } },
      { t: 'b:catch+1.2', look: 'dottie', face: -24, turn: 0.25, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:catch+1.55', pose: CHEST_SLAP, blend: 0.16, look: null, face: 0, turn: 0.2, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:anything', look: 'dottie', face: -24, turn: 0.3, pose: { armR: [-4, 14, 0], elbowR: 20 }, blend: 0.4, expr: { mood: 'smug' } },
      { t: 'b:yours', pose: TAP, blend: 0.2, look: 'dottie', expr: { mood: 'smug' } },
      { t: 'w:yours:your#2-0.05', pose: PUSH, blend: 0.2, expr: { mood: 'smug' } },
      { t: 'b:undibs+0.3', face: -20, look: 'dottie', pose: { armR: [44, -40, 0], elbowR: 104, armL: [-10, 40, 0], elbowL: 30, torso: [-16, 0, 0] }, blend: 0.15, swing: 0, expr: { eyes: 'wide', brows: 'raised', mouth: 'grin' } },
      { t: 'b:verdict+0.2', look: 'mom', pose: { armR: [44, -40, 0], elbowR: 104 }, blend: 0.3, expr: { mood: 'happy' } },
      // jump cut: back at his place, the bowl
      { t: 'b:hungry', at: B_TABLE, snap: true, turn: 0.01, face: -20, look: 'dottie', pose: { armR: [56, -10, 0], elbowR: 60, armL: [44, -40, 0], elbowL: 100 }, blend: 0.01, expr: { mood: 'happy' } },
      { t: 'w:hungry:hungry-0.15', pose: BOWL_UP, blend: 0.25, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'e:hungry+0.1', pose: { armR: [-4, 14, 0], elbowR: 20, armL: [44, -40, 0], elbowL: 100 }, blend: 0.4, look: 'mom', expr: { mood: 'happy' } },
    ],
    dottie: [
      { t: 0, at: D_SLAP, face: 112, pose: SLAP_UP, look: [0.9, 0.95, 1.2], expr: { mood: 'smug' } },
      { t: 'w:hook:fridge-0.06', pose: SLAP_HIT, blend: 0.08, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'e:hook', pose: POSES.hips, blend: 0.3, look: 'bean', expr: { mood: 'smug' } },
      // "Too late." hip-bumps him off the fridge, "DIBS." pats his back
      { t: 'w:late:dibs', at: [1.18, -1.02], face: 120, turn: 0.2, look: 'bean', pose: PAT, poseAt: 'w:late:dibs+0.05', blend: 0.15, expr: { mood: 'smug' } },
      { t: 'e:late', pose: POSES.hips, blend: 0.3, look: 'bean', expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'e:me', look: null, face: 20, turn: 0.3, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      // follows him to the table, slaps the banana
      { t: 'e:reach+0.05', at: D_TABLE, leave: 'b:me+0.9', gait: 'run', speed: 1.6, face: 70, turn: 0.15, look: [BOWL[0], TOP + 0.05, BOWL[1]], pose: SLAP_UP, poseAt: 'e:reach-0.3', blend: 0.2, expr: { mood: 'smug' } },
      { t: 'b:banana-0.04', pose: SLAP_HIT, blend: 0.07, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'e:banana-0.1', pose: POSES.hips, blend: 0.3, look: 'bean', expr: { mood: 'smug' } },
      // Mom comes in; Dottie steps over and slaps her without even looking
      { t: 'b:note+0.75', at: D_DOOR, leave: 'b:note+0.1', speed: 1.0, face: 10, turn: 0.2, look: null, pose: POSES.hips, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:note+0.82', pose: SIDE_SLAP, blend: 0.08 },
      { t: 'b:note+1.2', pose: POSES.hips, blend: 0.3 },
      { t: 'b:mine-0.05', at: D_TABLE, leave: 'b:note+1.3', speed: 1.0, face: -35, turn: 0.3, look: 'mom', expr: { mood: 'smug' } },
      { t: 'w:beans:no', look: [S0[0], TOP, S0[1]], pose: PUSH, poseAt: 'w:beans:those-0.15', blend: 0.2, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'e:beans', pose: CROSS, blend: 0.35, look: null, face: 6, expr: { eyes: 'closed', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:yours+0.3', look: 'bean', expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'w:yours:dishes+0.05', pose: { armL: [20, 55, 0], elbowL: 20, armR: [20, 55, 0], elbowR: 20 }, blend: 0.15, expr: { eyes: 'shock', brows: 'raised', mouth: 'o' } },
      // "Un-dibs! UN-DIBS!" lunges at the note on his chest
      { t: 'b:undibs+0.3', at: [D_TABLE[0] + 0.14, D_TABLE[1] - 0.02], leave: 'b:undibs-0.1', speed: 1.4, face: 70, turn: 0.15, look: 'bean', pose: LUNGE, poseAt: 'b:undibs', blend: 0.12, swing: 0, expr: { mood: 'furious' } },
      { t: 'w:verdict:no+0.15', face: -20, turn: 0.25, look: 'mom', pose: { armL: [50, 0, 0], elbowL: 40, armR: [50, 0, 0], elbowR: 40 }, blend: 0.25, expr: { eyes: 'shock', brows: 'worried', mouth: 'o' } },
      // jump cut: behind the tower of plates, towel in hand
      { t: 'b:hungry', at: [D_TABLE[0] + 0.02, D_TABLE[1]], snap: true, turn: 0.01, face: 6, look: [S2[0], TOP + 0.3, S2[1]], pose: WIPE, blend: 0.01, expr: { mood: 'sad' } },
      { t: 'w:hungry:hungry', look: 'bean', expr: { mood: 'cross' } },
      { t: 'w:thirsty:mom', look: 'mom', expr: { eyes: 'shock', brows: 'worried', mouth: 'flat' } },
    ],
    mom: [
      { t: 0, at: M_IN, face: 100, hide: true },
      { t: 'b:note', hide: false, pose: MUG, look: [D_DOOR[0], 0.8, D_DOOR[1]], expr: { mood: 'happy' } },
      { t: 'b:note+0.9', at: M_TABLE, leave: 'b:note-0.05', speed: 1.0, face: 40, turn: 0.3, pose: MUG, swing: 0, look: 'dottie', expr: { eyes: 'open', brows: 'raised', mouth: 'flat' } },
      { t: 'w:note:wearing-0.2', look: [M_TABLE[0], 0.75, M_TABLE[1] + 0.3], expr: { mood: 'suspicious' } },
      { t: 'b:mine+0.3', look: 'dottie', expr: { mood: 'suspicious' } },
      { t: 'b:dishes', pose: POINT_MUG, blend: 0.25, look: [S0[0], TOP, S0[1]], expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      { t: 'e:dishes+0.2', pose: MUG, blend: 0.4, look: 'dottie', expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      { t: 'b:anything+0.3', look: 'bean', expr: { eyes: 'half', brows: 'raised', mouth: 'smile' } },
      { t: 'b:verdict', at: [M_TABLE[0] + 0.06, M_TABLE[1] - 0.04], leave: 'e:undibs-0.5', speed: 0.8, face: 80, turn: 0.3, look: 'dottie', pose: GIVE, poseAt: 'b:verdict', blend: 0.25, swing: 0, expr: { eyes: 'half', brows: 'raised', mouth: 'smile' } },
      { t: 'e:verdict', pose: MUG, blend: 0.4, look: 'dottie', expr: { eyes: 'half', brows: 'raised', mouth: 'smile' } },
      // jump cut: beside the tower, mug in hand
      { t: 'b:hungry', at: M_TABLE, snap: true, turn: 0.01, face: 60, look: 'bean', pose: MUG, blend: 0.01, expr: { mood: 'happy' } },
      { t: 'b:thirsty', look: 'dottie', expr: { eyes: 'half', brows: 'raised', mouth: 'smile' } },
      { t: 'w:thirsty:thirsty-0.2', pose: MUG_UP, blend: 0.3 },
      { t: 'e:thirsty-0.3', pose: { armR: [30, -6, 0], elbowR: 40, armL: [-6, 34, 0], elbowL: 95 }, blend: 0.35, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
    ],
  },

  camera: edit('kitchen', [
    shot(0, both(['dottie', 'bean'], { az: -8 })),                                   // frame 1: guard + slap, the note-covered fridge
    shot('w:hook:fridge-0.15', free([1.32, 1.05, -0.35], [1.4, 0.78, -1.38], { fov: 40, focus: [1.45, 0.85, -1.3] })),                  // the note lands beside his head
    shot('b:late', free([1.25, 0.98, 0.05], [1.3, 0.62, -1.05], { fov: 38, focus: 'dottie' })),
    shot('w:late:dibs+0.1', free([0.45, 0.95, 0.15], [1.3, 0.72, -0.95], { fov: 42, focus: 'bean' })),                     // the pat
    shot('b:me+0.25', free([2.0, 0.95, -0.15], [1.0, 0.62, -0.62], { fov: 46, focus: 'bean' })),     // his BACK, with the note, fills the frame
    shot('b:reach-0.05', on('bean', 'ms')),                                            // he goes for the banana
    shot('b:banana+0.05', free([0.3, 0.92, 1.05], [-0.08, 0.58, 0.2], { fov: 40, focus: [BOWL[0], TOP + 0.08, BOWL[1]] })),
    shot('b:note+0.05', free([-0.2, 1.15, 1.7], [-1.6, 0.95, 0.4], { fov: 48, focus: 'mom' })),       // Mom comes in, SLAP
    shot('w:note:why-0.05', on('mom', 'mcu')),
    shot('b:mine', free([-1.22, 0.98, 0.98], [-0.88, 0.74, -0.12], { fov: 36, focus: 'dottie' })),
    shot('w:mine:mine', free([-0.75, 1.12, 1.4], [-1.2, 0.86, -0.05], { fov: 44, focus: 'dottie' })),
    shot('b:dishes', on('mom', 'mcu', { side: -30 })),
    shot('w:dishes:dishes', prop([S0[0], TOP + 0.08, S0[1]], 0.42, { az: 0 })),         // the one thing without a note
    shot('b:beans', on('dottie', 'mcu')),
    shot('w:beans:those', free([-0.5, 1.05, 1.6], [-0.55, 0.72, -0.12], { fov: 46, focus: [-0.54, 0.8, -0.12] })),
    shot('b:catch', on('bean', 'mcu')),
    shot('b:catch+0.5', free([-0.62, 1.0, 0.62], [-0.2, 0.62, -0.1], { fov: 38, focus: [B_TABLE[0], 0.6, B_TABLE[1] + 0.12] })),   // INSERT: the note flutters into his hands
    shot('b:catch+1.2', on('bean', 'cu')),
    shot('b:anything', on('bean', 'mcu')),
    shot('b:rule', on('dottie', 'cu')),
    shot('b:yours', free([-0.5, 1.05, 1.6], [-0.55, 0.72, -0.12], { fov: 46, focus: [-0.54, 0.8, -0.12] })),
    shot('w:yours:dishes', on('dottie', 'cu')),
    shot('b:undibs', free([-0.72, 1.02, 1.2], [-0.42, 0.7, -0.1], { fov: 42, focus: [-0.45, 0.76, -0.12] })),
    shot('b:verdict', on('mom', 'mcu')),
    shot('w:verdict:undibs', free([-0.7, 1.12, 1.4], [-1.1, 0.86, -0.05], { fov: 44, focus: 'dottie' })),
    shot('b:hungry', free([-0.5, 1.0, 1.55], [-0.6, 0.74, 0.0], { fov: 42, focus: [S2[0], 0.8, S2[1]] })),                             // JUMP CUT: the tower
    shot('w:hungry:hungry-0.1', prop([S2[0], TOP + 0.42, S2[1]], 0.5, { az: 8 })),
    shot('b:thirsty', on('mom', 'mcu')),
    shot('w:thirsty:thirsty-0.1', free([-0.62, 1.08, 1.5], [-0.78, 0.72, 0.15], { fov: 48, focus: [S2[0], 0.75, S2[1]] })),           // the last picture: Dottie behind the tower
  ], { bounds: KITCHEN, avoid: {}, react: ['bean', 'dottie'] }),
};

// ---- props built in code
const YEL = '#ff7ab8';                     // hot pink: Dottie's colour, and it reads on Bean's yellow shirt and Mom's teal sweater
function noteTex(s) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d');
  c.fillStyle = YEL; c.fillRect(0, 0, 256, 256);
  c.fillStyle = 'rgba(0,0,0,0.08)'; c.fillRect(0, 0, 256, 26);                       // the sticky strip
  c.strokeStyle = '#3a2a14'; c.lineWidth = 13; c.lineCap = 'round';
  // Dottie's smirk: two half-closed eyes, raised brows, a lopsided smile
  for (const x of [88, 168]) { c.beginPath(); c.arc(x, 118, 22, PI * 0.05, PI * 0.95); c.stroke(); c.beginPath(); c.moveTo(x - 26, 82 - (x > 100 ? 8 : 0)); c.lineTo(x + 24, 76 - (x > 100 ? 12 : 0)); c.stroke(); }
  c.beginPath(); c.moveTo(86, 178); c.quadraticCurveTo(140, 206, 184, 160); c.stroke();
  c.fillStyle = '#3a2a14'; for (const x of [88, 168]) { c.beginPath(); c.arc(x, 124, 9, 0, 2 * PI); c.fill(); }
  const tex = new s.THREE.CanvasTexture(cv); tex.colorSpace = s.THREE.SRGBColorSpace; tex.anisotropy = 8; return tex;
}
function mkNote(s, parent, size, pos, rotY, tilt = 0) {
  const m = new s.THREE.Mesh(s.noteGeo, s.noteMat); m.scale.setScalar(size); m.position.set(...pos); m.rotation.set(0, rotY, tilt); m.castShadow = false; m.receiveShadow = true;
  parent.add(m); s.rest.set(m, { p: m.position.clone(), q: m.quaternion.clone(), s: m.scale.clone(), v: true }); return m;
}
function mkPlate(s, parent, y, dirty) {
  const g = s.prim('group', [], { parent, pos: [0, y, 0] });
  s.prim('cyl', [0.092, 0.07, 0.014], { color: '#f6f3ec', rough: 0.35, parent: g, pos: [0, 0.007, 0] });
  if (dirty) s.prim('cyl', [0.04, 0.04, 0.003], { color: dirty, rough: 0.8, parent: g, pos: [0.02, 0.0155, -0.01], cast: false });
  return g;
}
function mkMug(s, parent, col) {
  const g = s.prim('group', [], { parent });
  s.prim('cyl', [0.042, 0.037, 0.095], { color: col, rough: 0.45, parent: g, pos: [0, 0.047, 0] });
  s.prim('cyl', [0.036, 0.036, 0.004], { color: '#5a2f17', rough: 0.4, parent: g, pos: [0, 0.092, 0] });
  s.prim('cyl', [0.007, 0.007, 0.05], { color: col, rough: 0.45, parent: g, pos: [0.05, 0.048, 0] });
  for (const dy of [-0.024, 0.024]) s.prim('box', [0.018, 0.009, 0.012], { color: col, rough: 0.45, parent: g, pos: [0.042, 0.048 + dy, 0] });
  return g;
}
function mkBowl(s, parent) {
  const g = s.prim('group', [], { parent });
  s.prim('cyl', [0.075, 0.045, 0.05], { color: '#e8603c', rough: 0.4, parent: g, pos: [0, 0.025, 0] });
  s.prim('cyl', [0.066, 0.066, 0.003], { color: '#fff4e4', rough: 0.5, parent: g, pos: [0, 0.049, 0], cast: false });
  return g;
}
const pinIt = (s, o) => s.rest.set(o, { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), v: o.visible });
const DIRT = ['#b5652b', '#7a4a1f', null, '#c9a227', '#9b3a22', null, '#b5652b', '#6d8a2c'];

export function setup(s) {
  const T3 = s.THREE;
  s.noteGeo = new T3.PlaneGeometry(1, 1); s.noteMat = new T3.MeshStandardMaterial({ map: noteTex(s), roughness: 0.75, side: T3.DoubleSide });
  // chairs: the two front ones go (they would stand between the lens and the table); the other two move to the ends / the counter
  for (const n of ['Chair2', 'Chair3']) { const o = s.obj(n); if (o) s.rest.get(o).v = false; }
  { const o = s.obj('Chair1'); if (o) { const r = s.rest.get(o); r.p.set(-1.2, 0, -1.22); r.q.setFromEuler(new T3.Euler(0, -0.25, 0)); } }
  { const o = s.obj('Chair0'); if (o) { const r = s.rest.get(o); r.p.set(-1.75, 0, -1.15); r.q.setFromEuler(new T3.Euler(0, 0.3, 0)); } }
  // the table, 20 % lower: the kids' faces clear it
  for (const n of ['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3']) { const o = s.obj(n); if (!o) continue; const r = s.rest.get(o); if (n === 'TableTop') r.p.y -= 0.12; else { r.s.y *= 0.8; r.p.y *= 0.8; } }
  // fruit bowl (with the banana) to Bean's end of the table
  for (const n of ['FruitBowl', 'Fruit0', 'Fruit1', 'Fruit2', 'Fruit3', 'Banana']) { const o = s.obj(n); if (o) { const r = s.rest.get(o); r.p.x += BOWL[0] + 0.55; r.p.z += BOWL[1] - 0.45; r.p.y -= 0.12; } }
  // every thing in the kitchen already wears her note (but not the plates)
  const N = (pos, ry, size = 0.1, tilt = 0) => mkNote(s, s.scene, size, pos, ry, tilt);
  N([1.62, 1.55, -1.385], 0, 0.1, 0.12);                    // freezer
  N([0.3, 0.48, -1.535], 0, 0.1, -0.1);                     // oven door
  N([-0.35, 0.93, -1.865], 0, 0.07, 0.1);                   // kettle
  N([-1.17, 0.47, -1.585], 0, 0.1, 0.08); N([-0.29, 0.47, -1.585], 0, 0.1, -0.14);   // cupboards
  N([2.275, 1.95, -0.45], -PI / 2, 0.09, 0.1);              // clock
  N([2.275, 1.42, 0.55], -PI / 2, 0.1, -0.08);              // calendar
  N([-2.0, 1.0, -1.79], 0, 0.08, 0.06);                     // bread box
  N([-1.63, 1.75, -1.85], 0, 0.1, -0.06);                   // upper cupboard
  N([-0.95, 1.38, -2.16], 0, 0.1, 0.1);                     // window
  N([-1.2 + 0.04, 0.62, -1.22 - 0.17], -0.25 + PI, 0.09, 0.05);   // second chair by the counter
  N([-1.75 - 0.05, 0.62, -1.15 - 0.17], 0.3 + PI, 0.09, 0.05);   // chair by the counter
  N([BOWL[0] - 0.02, TOP + 0.1, BOWL[1] + 0.078], 0, 0.06, 0.1);   // the fruit bowl (front)
  // notes that arrive during the story
  s.nFridge = N(NOTE_FRIDGE, 0, 0.11, -0.1);
  s.nBanana = N([BOWL[0] + 0.03, TOP + 0.13, BOWL[1] + 0.02], 0, 0.055, 0.3);
  // Bean's back / chest and Mom's sweater: on the torso, from its own box
  const torsoBox = c => { const m = c.chest ?? c.torso; m.geometry?.computeBoundingBox?.(); const b = m.geometry ? m.geometry.boundingBox.clone().applyMatrix4(m.matrix) : new T3.Box3(new T3.Vector3(-0.15, 0, -0.1), new T3.Vector3(0.15, 0.3, 0.1)); return { b, parent: m.parent ?? c.torso }; };
  { const { b, parent } = torsoBox(s.bean), cy = lerp(b.min.y, b.max.y, 0.55), cx = (b.min.x + b.max.x) / 2;
    s.nBack = mkNote(s, parent, 0.16, [cx, cy, b.min.z - 0.004], PI, 0.12);              // BIG: the one thing to follow
    s.nChest = mkNote(s, parent, 0.15, [cx, cy, b.max.z + 0.004], 0, -0.1); }
  { const { b, parent } = torsoBox(s.mom), cy = lerp(b.min.y, b.max.y, 0.55);
    s.nMom = mkNote(s, parent, 0.09, [(b.min.x + b.max.x) / 2 + 0.03, cy, b.max.z + 0.004], 0, 0.15); }
  s.flyNote = mkNote(s, s.scene, 0.16, [0, 0, 0], 0, 0);
  // the plates: one stack, slid across the table; after the jump cut a tower
  s.stack = s.prim('group', [], { pos: [S0[0], TOP, S0[1]] });
  for (let i = 0; i < 9; i++) mkPlate(s, s.stack, i * 0.017, DIRT[i % DIRT.length]);
  s.tower = s.prim('group', [], { pos: [S2[0], TOP, S2[1] + 0.06] });
  for (let i = 0; i < 26; i++) { const p = mkPlate(s, s.tower, i * 0.017, DIRT[(i * 3) % DIRT.length]); p.rotation.y = i * 0.7; p.position.x = 0.006 * sin(i * 1.9); pinIt(s, p); }
  s.towerBowl = mkBowl(s, s.scene); s.towerBowl.position.set(S2[0] + 0.01, TOP + 26 * 0.017 + 0.002, S2[1] + 0.06); pinIt(s, s.towerBowl);
  s.towerMug = mkMug(s, s.scene, '#2f8f57'); s.towerMug.position.set(S2[0] - 0.005, TOP + 26 * 0.017 + 0.052, S2[1] + 0.06); s.towerMug.rotation.y = 0.6; pinIt(s, s.towerMug);
  // held props: Mom's mug and towel, Bean's bowl, Dottie's towel
  const holdOn = (c, key, g, hand, pos, rot) => { c.hold(key, g, false, hand); g.position.set(...pos); g.rotation.set(...rot); s.rest.set(g, { p: g.position.clone(), q: g.quaternion.clone(), s: g.scale.clone(), v: false }); };
  s.mug = mkMug(s, s.scene, '#2f8f57'); holdOn(s.mom, 'mug', s.mug, 'R', [0, -0.255, -0.02], [PI / 2, PI / 2, 0]);
  const towel = col => { const g = s.prim('group', []); s.prim('box', [0.11, 0.012, 0.16], { color: col, rough: 0.9, parent: g }); s.prim('box', [0.112, 0.013, 0.02], { color: '#ffffff', rough: 0.9, parent: g, pos: [0, 0, 0.05] }); return g; };
  s.towelM = towel('#4f8fd6'); holdOn(s.mom, 'towel', s.towelM, 'L', [0, -0.25, 0.0], [0, 0, PI / 2]);
  s.towelD = towel('#4f8fd6'); holdOn(s.dottie, 'towel', s.towelD, 'R', [0, -0.24, 0.0], [0, 0, PI / 2]);
  s.bowl = mkBowl(s, s.scene); holdOn(s.bean, 'bowl', s.bowl, 'R', [0, -0.25, 0.03], [PI / 2, 0, 0]);
  s.V = T3.Vector3;
}

// a note being slapped on: 0 before, pops a little bigger, settles
const slapIn = (T, t0) => T < t0 ? 0 : T > t0 + 0.12 ? 1 : 1 + 0.25 * sin(PI * (T - t0) / 0.12) * 0;

export function base(s, c) {
  const T = c.T, tm = x => c.tm(x);
  for (const nm of ['CandyJar']) { const o = s.obj(nm); if (o) o.visible = false; }
  // Mom's door
  const dOpen = easeOut(seg(T, tm('b:note-0.1'), tm('b:note+0.3'))) * (1 - easeIn(seg(T, tm('b:note+1.4'), tm('b:note+1.9'))));
  { const d = s.obj('KitchenDoor_Pivot'); if (d) d.rotation.y = rad(100) * dOpen; }

  // notes that arrive
  const vis = (o, t0) => { o.visible = T >= t0; if (o.visible) o.scale.multiplyScalar(1 + 0.3 * Math.max(0, 1 - (T - t0) / 0.1)); };
  vis(s.nFridge, tm('w:hook:fridge+0.05'));
  vis(s.nBanana, tm('b:banana+0.02'));
  vis(s.nMom, tm('b:note+0.9'));
  const tBack = tm('w:late:dibs+0.32'), tOff = tm('b:catch+0.4'), tIn = tm('b:catch+1.0'), tChest = tm('b:catch+1.72');
  s.nBack.visible = T >= tBack && T < tOff; if (s.nBack.visible) s.nBack.scale.multiplyScalar(1 + 0.3 * Math.max(0, 1 - (T - tBack) / 0.1));
  s.nChest.visible = T >= tChest && T < tm('b:hungry') + 999;
  // the flight: off his back, up over his shoulder, flutters down into his hands
  s.flyNote.visible = T >= tOff && T < tChest;
  if (s.flyNote.visible) {
    s.bean.group.updateWorldMatrix(true, true);
    const back = s.nBack.parent.localToWorld(s.nBack.position.clone()), g = s.bean.group.position, f = s.bean.group.rotation.y;
    const hands = new s.V(g.x + sin(f) * 0.24, 0.5, g.z + cos(f) * 0.24), side = new s.V(cos(f), 0, -sin(f));
    const u = sat((T - tOff) / (tIn - tOff)), e = smooth(u);
    const p = back.clone().lerp(hands, e); const arc = sin(PI * Math.min(1, u * 1.1)); p.y += 0.12 * arc; p.addScaledVector(side, -0.3 * arc + 0.05 * sin(u * 9) * (1 - u));      // round his side, never through his head
    s.flyNote.position.copy(p);
    s.flyNote.rotation.set(-PI / 2 * e + 0.5 * sin(u * 11) * (1 - u), f + PI * (1 - e), 0.4 * sin(u * 7) * (1 - u));
    if (T >= tIn) { s.flyNote.position.copy(hands); s.flyNote.rotation.set(-1.1, f, 0); }
  }

  // the plate stack: pushed to Bean, lifted a little while he bends, pushed to Dottie; gone after the jump cut (the tower takes over)
  const pA = smooth(seg(T, tm('w:beans:those-0.1'), tm('w:beans:those+0.45'))), pB = smooth(seg(T, tm('w:yours:dishes-0.1'), tm('w:yours:dishes+0.4')));
  const sx = lerp(lerp(S0[0], S1[0], pA), S2[0], pB), sz = lerp(lerp(S0[1], S1[1], pA), S2[1], pB);
  const lift = 0.05 * smooth(seg(T, tm('b:catch+0.15'), tm('b:catch+0.35'))) * (1 - smooth(seg(T, tm('b:catch+0.4'), tm('b:catch+0.55'))));
  s.stack.position.set(sx, TOP + lift, sz);
  const jump = T >= tm('b:hungry');
  s.stack.visible = !jump; s.tower.visible = jump;
  s.towerBowl.visible = T >= tm('e:hungry-0.1');
  s.towerMug.visible = T >= tm('e:thirsty-0.62');
  // held props
  s.mom.hold('mug', null, T >= tm('b:note') && !(T >= tm('e:thirsty-0.62')) && !(T >= tm('b:verdict') && T < tm('e:verdict')));
  s.mom.hold('towel', null, T >= tm('b:verdict') && T < tm('e:verdict-0.3'));
  s.dottie.hold('towel', null, T >= tm('e:verdict-0.3'));
  s.bean.hold('bowl', null, jump && T < tm('e:hungry-0.1'));
}
