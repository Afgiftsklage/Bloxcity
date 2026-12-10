// onescene: engine demo for Mads (10 Dec 2026), not an episode. ~15 s, voice-free, the cozy room at night.
// Shows the new one-scene engine: three characters on their own tracks moving AT THE SAME TIME, and one continuous camera take
// (push-in, pan with Mom, hand-over, orbit, pull-back) with no cuts. Labels name each camera move.
// Pure data + pose functions (no three.js imports) so the same file drives the renderer and tools/retime.mjs.
import * as cam from '../../web/src/engine/cam.js';
import { POSES } from '../../web/src/engine/tracks.js';
import { seg, smooth, easeOut } from '../../web/src/engine/util.js';

export const characters = {
  bean:   { scale: 1.0,  skin: '#F7C59A', bend: true },
  dottie: { scale: 1.12, skin: '#F2B890', bend: true },
  mom:    { scale: 1.65, skin: '#EDB48C', bend: true },
};

// ---- beats: only timing + cards + sound here (voice-free: each beat has a dur). The action lives in the tracks below.
export const beats = [
  { id: 'open',    dur: 3.5, music: 'sneak', cards: [{ at: 0.4, dur: 2.6, text: 'push-in', style: 'label', y: 22 }] },
  { id: 'enter',   dur: 3.5, sfx: [{ at: 0.05, name: 'creak', gain: 0.7 }, { at: 0.6, name: 'step', gain: 0.4 }, { at: 1.2, name: 'step', gain: 0.4 }, { at: 1.8, name: 'step', gain: 0.4 }, { at: 2.4, name: 'step', gain: 0.4 }],
    cards: [{ at: 0.5, dur: 2.8, text: 'pan with Mom', style: 'label', y: 22 }] },
  { id: 'meet',    dur: 3.0, music: 'jolly', sfx: [{ at: 0.35, name: 'sting', gain: 0.5 }], cards: [{ at: 0.3, dur: 2.4, text: 'hand-over (no cut)', style: 'label', y: 22 }] },
  { id: 'scatter', dur: 3.2, sfx: [{ at: 0.5, name: 'step', gain: 0.35 }, { at: 1.0, name: 'step', gain: 0.35 }, { at: 0.7, name: 'step', gain: 0.35 }, { at: 1.3, name: 'step', gain: 0.35 }],
    cards: [{ at: 0.2, dur: 2.8, text: 'orbit 18°, all 3 move', style: 'label', y: 22 }] },
  { id: 'reveal',  dur: 2.8, music: 'outro', cards: [{ at: 0.3, dur: 2.4, text: 'pull back: one take, 0 cuts', style: 'label', y: 22 }] },
];

// ---- blocking marks (stage space: x right, y up, z toward the viewer; facing 0 = toward +z). The open floor in front of the
// coffee table (z 0..1.2) is the stage; the door is on the left wall at z ~1.05. 9:16 is narrow: keep the cast within ~0.8 m across.
const DOOR = [-2.05, 1.05], MOM_MID = [0.05, -0.12];
const DOT_DANCE = [0.42, 0.45], DOT_HIDE = [0.8, 0.55];
const BEAN_FLOOR = [-0.08, 0.62], BEAN_SIDE = [-0.25, 0.9];

export const scene = {
  tracks: {
    dottie: [
      { t: 0, at: DOT_DANCE, face: -20, pose: POSES.dance, expr: { eyes: 'happy', mouth: 'grin' } },
      { t: 'b:enter+0.9', pose: {}, face: 'mom', look: 'mom', expr: { eyes: 'wide', brows: 'worried', mouth: 'o' } },
      { t: 'b:meet+0.5', pose: POSES.shrug, expr: { eyes: 'open', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:scatter+1.7', at: DOT_HIDE, leave: 'b:scatter+0.2', pose: {}, look: 'mom', expr: { eyes: 'half', brows: 'worried', mouth: 'flat' } },
      { t: 'b:scatter+1.8', face: 'mom', pose: POSES.hips },
    ],
    bean: [
      { t: 0, at: BEAN_FLOOR, face: -45, pose: POSES.build, look: null, expr: { eyes: 'open', mouth: 'smile' } },        // on the floor, playing with the blocks
      { t: 'b:enter+1.3', pose: {}, blend: 0.7, face: 'mom', look: 'mom', expr: { eyes: 'wide', brows: 'raised', mouth: 'o' } },
      { t: 'b:scatter+1.6', at: BEAN_SIDE, leave: 'b:scatter+0.3', face: 'dottie', look: 'dottie', expr: { eyes: 'open', brows: 'neutral', mouth: 'grin' } },
      { t: 'b:scatter+1.7', pose: POSES.point },
      { t: 'b:reveal+1.2', pose: {}, look: 'mom' },
    ],
    mom: [
      { t: 0, at: DOOR, face: 95, hide: true },
      { t: 'b:enter', hide: false },
      { t: 'b:enter+3.0', at: MOM_MID, leave: 'b:enter+0.25', via: [[-1.05, 0.95], [-0.75, -0.25]], speed: 1.1, face: 'dottie', look: 'dottie', expr: { eyes: 'angry', brows: 'angry', mouth: 'frown' } },
      { t: 'b:enter+3.05', pose: POSES.hips },
      { t: 'b:scatter+0.6', face: 'bean', look: 'bean', pose: POSES.hips, expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      { t: 'b:reveal+0.6', face: 'dottie', look: 'dottie' },
    ],
  },
  // ONE take in one place = no cuts. Moves run one after another with a hold between (the checker in `npm run retime` enforces it).
  camera: [
    cam.seg('room', 0, 'end', cam.take(cam.F([0.1, 0.95, 2.2], [0.1, 0.6, 0.5], { fov: 56, focus: 'dottie' }), [
      { move: 'push', to: cam.F([0.16, 0.85, 1.65], [0.16, 0.6, 0.5], { fov: 54, focus: 'dottie' }), at: 0, dur: 3.0, ease: 'out', subject: ['dottie', 'bean'] },   // already moving on frame 1
      { move: 'pan', to: cam.F([1.55, 1.35, 2.2], { on: 'mom', up: -0.12 }, { fov: 54 }), at: 'b:enter+0.05', dur: 2.2, subject: 'mom' },   // turns to the door, then keeps panning with Mom (look = her head)
      { move: 'handover', to: cam.F([0.2, 1.25, 2.2], [0.08, 0.8, 0.25], { fov: 58, focus: 'mom' }), at: 'b:meet+0.1', dur: 1.6, subject: ['mom', 'dottie', 'bean'] },
      { move: 'orbit', around: [0.05, 0.85, 0.25], deg: -18, at: 'b:scatter+0.1', dur: 2.6, subject: ['mom', 'bean'] },
      { move: 'pull', to: cam.F([0.3, 1.85, 2.28], [0.28, 0.55, 0.3], { fov: 66, focus: 'mom' }), at: 'b:reveal+0.1', dur: 2.4, subject: ['mom', 'dottie', 'bean'] },
    ])),
  ],
};

export function base(s, c) {
  const tEnter = 3.5;                   // beat 'enter' starts at 3.5 s (voice-free: beat starts are fixed)
  s.setLights(c.T >= tEnter + 0.15 ? 1 : 0);
  s.setDoor(easeOut(seg(c.T, tEnter - 0.1, tEnter + 0.5)) * (1 - smooth(seg(c.T, tEnter + 2.6, tEnter + 3.4)) * 0.7));
}
