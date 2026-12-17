// dec17 — "When your sister drinks Mom's SECRET hot cocoa"  (Sister Stories #22, Christmas; toy family, the cozy room at night, ~46 s)
// Quest chain (QUALITY.md 2026-12-17): four small problem -> payoff loops, each closed on screen.
// Frame 1: Dottie on the rug by the tree slurping Mom's big MOM'S mug. Bean: "Dottie! That's Mom's SECRET hot cocoa!"
// LOOP 1 "I'm drinking WATER." -> "Then why do you have a MUSTACHE?" (cocoa mustache) -> "...I'm growing it."
// LOOP 2 Bean yells MOM; behind his back she licks the mustache off and pushes the mug into his hands -> Mom: "Bean! Is that my SECRET cocoa?"
// LOOP 3 fake sobs, Bean: "Look at her MUSTACHE!" -> Mom peers: clean -> "...What mustache?" [REHOOK]. Whisper: "Yeah, Bean. What mustache?"
// LOOP 4 trap baits her pride: "NOBODY could guess what's in it." -> "EASY! Cinnamon, THREE marshmallows and whipped cream!" ...Oops. BUSTED.
// Payback (callback to loop 1): the one cocoa spot she missed: "And you missed a SPOT."  Ending A: Bean "Follow for more!"; Dottie snatches the mug, slurp -> frame 1.
// ONE-SCENE episode (dec24 blocking): everyone on their own track on the video clock, one continuous camera take + short face/prop inserts.
import * as cam from '../../web/src/engine/cam.js';
import { POSES } from '../../web/src/engine/tracks.js';
import { makeFx } from '../../web/src/engine/fx.js';
import { seg, smooth, easeOut, easeIn, easeInOut, lerp, sat, rad } from '../../web/src/engine/util.js';

export const characters = {
  bean:   { scale: 1.0,  skin: '#F7C59A', bend: true },
  dottie: { scale: 1.12, skin: '#F2B890', bend: true },
  mom:    { scale: 1.65, skin: '#EDB48C', bend: true },
};

const pin = (s, o) => s.rest.set(o, { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), v: o.visible });   // re-record a prop's rest pose after placing it
const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI;

const MUG_D = { p: [0.02, -0.2, 0.07], r: [-PI / 2, 0, 0] }, MUG_B = { p: [0.02, -0.2, 0.07], r: [-PI / 2, 0, 0] };   // mug in the right fist (hand space)

// ---- blocking marks
export const TREE = [-0.42, -1.98];
export const D_SIT = [-0.02, -1.2];                   // Dottie on the rug by the tree, Mom's mug in her hands
export const D_UP = [0.1, -0.85], D_GIVE = [0.66, -0.12], D_W = [-0.12, -0.6], D_END = [0.32, 0.2];
export const B0 = [1.05, -0.5], B_YELL = [0.42, 0.12], B1 = [0.95, -0.22], B_END = [0.68, 0.08];
export const MDOOR = [-2.05, 1.05], M1 = [-0.62, -1.0], M_IN = [0.12, -1.28], M_END = [-0.3, -0.5];

// ---- beats: timing, lines, sound, music. The action lives in scene.tracks + base().
const B = (id, o) => ({ id, ...o });
export const beats = [
  // Frame 1: slurp. Bean: "Dottie! That's Mom's SECRET hot cocoa!"
  B('hook', { line: 'L01', pad: [0.0, 0.1], music: 'sneak', sfx: [{ at: 0.02, name: 'slurp', gain: 0.5 }, { at: 'w:hook:dottie', name: 'boing', gain: 0.18 }] }),
  // [LOOP 1] the lie -> the mustache
  B('water', { line: 'L02', pad: [0.05, 0.1], sfx: [{ at: 'w:water:water', name: 'sparkle', gain: 0.14 }] }),
  B('stache', { line: 'L03', pad: [0.05, 0.15], sfx: [{ at: 'w:stache:mustache', name: 'sting', gain: 0.28 }] }),
  B('grow', { line: 'L04', pad: [0.15, 0.25], music: 'stop', sfx: [{ at: 'w:grow:growing', name: 'boing', gain: 0.22 }] }),
  // [LOOP 2] Bean yells for Mom; behind his back she licks the mustache off and pushes the mug into his hands
  B('yell', { line: 'L05', pad: [0.45, 0.1], music: 'sneak', sfx: [{ at: 0.1, name: 'step', gain: 0.25 }] }),
  B('stash', { dur: 2.1, sfx: [{ at: 0.1, name: 'slurp', gain: 0.35 }, { at: 0.45, name: 'slurp', gain: 0.3 }, { at: 0.9, name: 'step', gain: 0.2 }, { at: 1.55, name: 'pop', gain: 0.3 }] }),
  B('enter', { line: 'L06', pad: [0.25, 0.15], music: 'stop', sfx: [{ at: 0.0, name: 'creak', gain: 0.45 }, { at: 'w:enter:cocoa', name: 'sting', gain: 0.35 }] }),
  B('sob', { line: 'L07', pad: [0.05, 0.1], music: 'bells' }),
  // [LOOP 3] the evidence is gone
  B('look', { line: 'L08', pad: [0.05, 0.2], sfx: [{ at: 'w:look:mustache', name: 'whoosh', gain: 0.25 }] }),
  // [REHOOK] Mom checks her face: clean
  B('what', { line: 'L09', pad: [0.6, 0.3], music: 'stop', sfx: [{ at: 0.1, name: 'step', gain: 0.25 }, { at: 0.45, name: 'squeak', gain: 0.2 }, { at: 'w:what:mustache', name: 'sting', gain: 0.4 }] }),
  B('whisper', { line: 'L10', pad: [0.05, 0.25], music: 'sneak' }),
  // [LOOP 4] the trap baits her pride
  B('recipe', { line: 'L11', pad: [0.15, 0.1], music: 'stop', sfx: [{ at: 'w:recipe:secret', name: 'shimmer', gain: 0.25 }] }),
  B('guess', { line: 'L12', pad: [0.05, 0.15], sfx: [{ at: 'w:guess:nobody', name: 'sparkle', gain: 0.25 }] }),
  B('easy', { line: 'L13', pad: [0.05, 0.2], music: 'sneak', sfx: [{ at: 0.0, name: 'ding', gain: 0.3 }, { at: 'w:easy:three', name: 'plink', gain: 0.25 }, { at: 'w:easy:cream', name: 'shimmer', gain: 0.22 }] }),
  B('oops', { line: 'L14', pad: [0.25, 0.25], music: 'stop', sfx: [{ at: 0.0, name: 'freeze', gain: 0.3 }] }),
  B('busted', { line: 'L15', pad: [0.05, 0.2], music: 'finale', sfx: [{ at: 'w:busted:busted', name: 'boing', gain: 0.35 }] }),
  // payback: the spot she missed
  B('spot', { line: 'L16', pad: [0.45, 0.3], sfx: [{ at: 'w:spot:spot', name: 'squeak', gain: 0.3 }, { at: 'w:spot:spot+0.3', name: 'wah', gain: 0.22 }] }),
  // Ending A: "Follow for more!"  Dottie snatches the mug and slurps -> frame 1
  B('follow', { line: 'L17', pad: [0.3, 0.9], sfx: [{ at: -0.75, name: 'whoosh', gain: 0.3 }, { at: -0.5, name: 'slurp', gain: 0.5 }] }),
];

// ---- poses
const SIT_FLOOR = { legL: 84, legR: 84, kneeL: 8, kneeR: 8, lift: -0.255, torso: [10, 0, 0] };
const CRUNCH = ({ t }) => ({ ...SIT_FLOOR, armR: [30 + 4 * sin(t * 12), -26, 0], elbowR: 88, armL: [-4, 18, 0], elbowL: 20, head: [-4 + 3 * sin(t * 12), 0, 0] });
const CRUNCH_STAND = ({ t }) => ({ armR: [30 + 4 * sin(t * 12), -26, 0], elbowR: 88, armL: [-4, 18, 0], elbowL: 20, head: [-4 + 3 * sin(t * 12), 0, 0] });
const TO_HAIR = { ...SIT_FLOOR, armR: [160, 40, 0], elbowR: 70, armL: [-4, 18, 0], elbowL: 20, head: [0, 0, -8] };
const INNOCENT = { ...SIT_FLOOR, armL: [40, -34, 0], elbowL: 70, armR: [40, -34, 0], elbowR: 70, head: [4, 0, 10] };
const PAT_HAIR = { ...SIT_FLOOR, armR: [150, 36, 0], elbowR: 80, armL: [-4, 18, 0], elbowL: 20, head: [0, 0, -6] };
const SCOOP = ({ t }) => ({ torso: [44, 0, 0], kneeL: 30, kneeR: 30, legL: 22, legR: 22, lift: -0.04, armL: [70 + 10 * sin(t * 10), -16, 0], elbowL: 30, armR: [70 + 10 * sin(t * 10 + 1), -16, 0], elbowR: 30 });
const ARMFUL = { armL: [58, -30, 0], elbowL: 80, armR: [58, -30, 0], elbowR: 80, torso: [6, 0, 0] };
const STUFF = ({ t }) => ({ armR: [62 + 14 * Math.max(0, sin(t * 13)), 0, 0], elbowR: 30, armL: [50, -10, 0], elbowL: 40, torso: [16, 0, 0] });
const SOB = ({ t }) => ({ armL: [66, -16, 0], elbowL: 100, armR: [66, -16, 0], elbowR: 100, head: [-8 + 4 * sin(t * 9), 0, 0], torso: [8 + 3 * sin(t * 9), 0, 0] });
const PEEK = { armL: [66, -16, 0], elbowL: 100, armR: [40, 10, 0], elbowR: 70, head: [-4, -10, 0], torso: [6, 0, 0] };
const WHISPER = { armR: [70, -30, 0], elbowR: 120, armL: [-6, 18, 0], elbowL: 20, torso: [10, 0, 6], head: [4, 0, 10] };
const JUMP = ({ t }) => ({ armR: [150, 10, 0], elbowR: 10, armL: [150, -10, 0], elbowL: 10, lift: 0.06 * Math.abs(sin(t * 8)) });
const OOPS = { armL: [62, -22, 0], elbowL: 125, armR: [62, -22, 0], elbowR: 125, head: [-6, 0, 0], torso: [4, 0, 0] };
const POINT_R = { armR: [82, 4, 0], elbowR: 6, armL: [-4, 14, 0], elbowL: 18 };
const CUP = { armL: [120, -40, 0], elbowL: 110, armR: [120, -40, 0], elbowR: 110, torso: [-6, 0, 0], head: [12, 0, 0] };     // hands round the mouth, yelling
const WIDE = { armL: [80, 50, 0], elbowL: 10, armR: [80, 50, 0], elbowR: 10, torso: [-4, 0, 0] };
const MOM_BEND = { torso: [40, 0, 0], kneeL: 26, kneeR: 26, legL: 18, legR: 18, lift: -0.035, armR: [74, 0, 0], elbowR: 14, armL: [-4, 18, 0], elbowL: 24 };
const MOM_SHOW = { armR: [55, -5, 0], elbowR: 22, armL: [-6, 34, 0], elbowL: 95, head: [-6, 0, 0] };                    // holds the wrappers up at Bean
const MOM_PLUCK = { armR: [128, -16, 0], elbowR: 50, armL: [-6, 34, 0], elbowL: 95, torso: [12, 0, 0], head: [-14, 0, 0] };
const MOM_GIVE = { armR: [56, 20, 0], elbowR: 24, armL: [-6, 34, 0], elbowL: 95, torso: [8, 0, 0] };
const BEAN_HOLD = { armR: [62, -6, 0], elbowR: 60, armL: [-4, 12, 0], elbowL: 18 };

// ---- camera helpers (dec18/dec23)
const TWO = (A, B, az, { fov = 50, h = 0.95, lookY = 0.6, pad = 0.3, focus = null } = {}) => {
  const r = az * PI / 180, mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], span = Math.abs((B[0] - A[0]) * Math.cos(r) - (B[1] - A[1]) * Math.sin(r));
  const halfW = span / 2 + pad; let d = halfW / (Math.tan(fov * PI / 360) * 9 / 16);
  const lim = 2.1, sx = Math.sin(r), sz = Math.cos(r);
  const dMax = Math.min(sx > 1e-3 ? (lim - mid[0]) / sx : sx < -1e-3 ? (-lim - mid[0]) / sx : 99, sz > 1e-3 ? (lim - mid[1]) / sz : sz < -1e-3 ? (-lim - mid[1]) / sz : 99);
  if (d > dMax) { d = dMax; fov = Math.min(72, 2 * Math.atan(halfW / d * 16 / 9) * 180 / PI); }
  return cam.F([mid[0] + sx * d, h, mid[1] + sz * d], [mid[0], lookY, mid[1]], { fov, focus });
};
const ON = (P, az, d, { h = 0, fov = 38, focus = null } = {}) => { const r = az * PI / 180; return cam.F([P[0] + sin(r) * d, P[1] + h, P[2] + cos(r) * d], P, { fov, focus: focus ?? P }); };

const SIP = ({ t }) => ({ ...SIT_FLOOR, armR: [34 + 3 * sin(t * 5), -24, 0], elbowR: 92, armL: [30, 22, 0], elbowL: 92, head: [-10, 0, 0] });   // mug at the lips, both hands
const LAP = { ...SIT_FLOOR, armR: [40, -20, 0], elbowR: 62, armL: [-4, 18, 0], elbowL: 20, head: [4, 0, 10] };            // mug lowered, innocent
const STROKE = ({ t }) => ({ ...SIT_FLOOR, armR: [40, -20, 0], elbowR: 62, armL: [44, 22 + 6 * sin(t * 6), 0], elbowL: 112, head: [-6, 0, -4] });  // strokes the "mustache"
const LICK = ({ t }) => ({ armR: [40, -20, 0], elbowR: 62, armL: [-4, 18, 0], elbowL: 20, head: [-6 + 4 * sin(t * 14), 8 * sin(t * 7), 0] });
const PUSH = { armR: [70, -10, 0], elbowR: 20, armL: [-4, 18, 0], elbowL: 20, torso: [10, 0, 0] };
const HOLD_MUG = { armR: [52, -14, 0], elbowR: 60, armL: [46, 16, 0], elbowL: 66, head: [10, 0, 0] };                     // Bean staring at the mug in his hands
const SIP_STAND = ({ t }) => ({ armR: [34 + 3 * sin(t * 5), -24, 0], elbowR: 92, armL: [30, 22, 0], elbowL: 92, head: [-10, 0, 0] });
const COUNT = ({ t }) => ({ armL: [70, -20, 0], elbowL: 70, armR: [96 + 12 * sin(t * 9), 10, 0], elbowR: 30, head: [-6, 0, 6], torso: [-4, 0, 0] });
const MOM_PEER = { torso: [30, 0, 0], kneeL: 12, kneeR: 12, legL: 8, legR: 8, lift: -0.015, armL: [-6, 34, 0], elbowL: 95, armR: [-6, 34, 0], elbowR: 95, head: [-12, 0, 0] };
const MOM_WIPE = { armR: [96, -12, 0], elbowR: 40, armL: [-6, 34, 0], elbowL: 95, torso: [24, 0, 0], head: [-14, 0, 0] };

// ---- tracks
export const scene = {
  tracks: {
    dottie: [
      { t: 0, at: D_SIT, face: 18, pose: SIP, look: [0.1, 0.55, 0.2], expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      // "Dottie!" -> startled, lowers the mug
      { t: 'w:hook:dottie+0.1', look: 'bean', expr: { eyes: 'shock', brows: 'raised', mouth: 'o', sweat: true } },
      { t: 'w:hook:dottie+0.25', pose: LAP, blend: 0.25 },
      { t: 'w:hook:cocoa', expr: { eyes: 'open', brows: 'raised', mouth: 'flat', sweat: false } },
      // [LOOP 1] the lie
      { t: 'b:water', look: 'bean', pose: LAP, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      { t: 'w:stache:mustache', expr: { eyes: 'wide', brows: 'worried', mouth: 'flat', sweat: true } },
      { t: 'b:grow+0.05', pose: STROKE, blend: 0.3, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk', sweat: false } },
      // [LOOP 2] behind Bean's back: up, lick, push the mug into his hands
      { t: 'b:yell+0.75', at: D_UP, leave: 'b:yell', speed: 1.3, face: faceTo(D_UP, D_GIVE), turn: 0.25, look: 'bean', pose: LICK, blend: 0.25, expr: { eyes: 'half', brows: 'raised', mouth: 'grin' } },
      { t: 'b:stash+1.4', at: D_GIVE, leave: 'b:stash+0.5', speed: 1.3, face: faceTo(D_GIVE, B_YELL), turn: 0.2, look: 'bean', pose: PUSH, blend: 0.25, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:enter+0.5', at: D_W, leave: 'b:stash+1.75', speed: 1.4, face: faceTo(D_W, M1), turn: 0.3, look: 'mom', pose: { armL: [-20, 30, 0], elbowL: 95, armR: [-20, 30, 0], elbowR: 95 }, blend: 0.3, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      // fake tears, the peek
      { t: 'b:sob', face: faceTo(D_W, M1) + 95, turn: 0.3, look: null, pose: SOB, blend: 0.25, expr: { eyes: 'closed', brows: 'sad', mouth: 'frown' } },
      { t: 'w:sob:all', look: null, pose: PEEK, blend: 0.25, expr: { eyes: 'half', brows: 'sad', mouth: 'frown' } },
      { t: 'w:sob:mommy', look: null, pose: SOB, blend: 0.2, expr: { eyes: 'closed', brows: 'sad', mouth: 'frown' } },
      { t: 'b:look', look: 'bean', pose: {}, blend: 0.3, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      // Mom inspects: sweet angel face
      { t: 'b:what+0.3', face: 40, turn: 0.3, look: 'mom', pose: { armL: [-20, 30, 0], elbowL: 95, armR: [-20, 30, 0], elbowR: 95, head: [-8, 0, 8] }, blend: 0.3, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      // whisper to Bean behind Mom's back
      { t: 'b:whisper+0.1', face: faceTo(D_W, B1), turn: 0.3, look: 'bean', pose: WHISPER, blend: 0.3, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'e:whisper', face: 40, turn: 0.4, look: 'mom', pose: {}, blend: 0.3, expr: { eyes: 'open', brows: 'raised', mouth: 'smile' } },
      // [LOOP 4] the trap: NOBODY could guess -> the show-off can't resist
      { t: 'w:guess:nobody', expr: { eyes: 'half', brows: 'skeptic', mouth: 'smirk' } },
      { t: 'b:easy', pose: JUMP, blend: 0.15, look: 'mom', expr: { eyes: 'happy', brows: 'raised', mouth: 'scream' } },
      { t: 'w:easy:cinnamon', pose: COUNT, blend: 0.2, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'b:oops+0.1', face: 15, turn: 0.3, pose: OOPS, blend: 0.18, expr: { eyes: 'shock', brows: 'worried', mouth: 'flat', sweat: true } },
      { t: 'b:busted+0.1', look: 'bean', pose: {}, blend: 0.4, expr: { eyes: 'sad', brows: 'worried', mouth: 'frown', sweat: true } },
      { t: 'b:spot+0.2', look: 'mom', pose: { head: [8, 0, 0] }, blend: 0.3, expr: { eyes: 'wide', brows: 'worried', mouth: 'flat', sweat: true } },
      { t: 'w:spot:spot+0.25', pose: { head: [-12, 0, 0], armL: [-6, 10, 0], elbowL: 10, armR: [-6, 10, 0], elbowR: 10 }, blend: 0.35, expr: { eyes: 'sad', brows: 'sad', mouth: 'frown', sweat: false } },
      // the loop: sneaks up behind Bean, snatches the mug, slurp
      { t: 'e:follow-1.0', at: D_END, via: [[0.3, -0.3]], leave: 'b:follow-0.1', gait: 'tiptoe', speed: 0.9, face: faceTo(D_END, B_END), look: 'bean', pose: { armR: [56, -8, 0], elbowR: 60, armL: [56, 8, 0], elbowL: 70, torso: [10, 0, 0] }, blend: 0.3, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'e:follow-0.8', pose: { armR: [80, 20, 0], elbowR: 10, armL: [-4, 14, 0], elbowL: 18 }, blend: 0.12 },
      { t: 'e:follow-0.6', face: 20, turn: 0.2, look: null, pose: SIP_STAND, blend: 0.2, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
    ],
    bean: [
      { t: 0, at: B0, face: faceTo(B0, D_SIT), look: 'dottie', pose: { armL: [60, 30, 0], elbowL: 40, armR: [60, 30, 0], elbowR: 40 }, expr: { eyes: 'angry', brows: 'angry', mouth: 'scream' } },
      { t: 'b:water', pose: POSES.hips, blend: 0.3, expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      { t: 'b:stache', pose: { armR: [100, 20, 0], elbowR: 8, armL: [-4, 14, 0], elbowL: 18 }, blend: 0.25, expr: { eyes: 'half', brows: 'skeptic', mouth: 'smirk' } },
      { t: 'b:grow+0.6', pose: POSES.hips, blend: 0.3, expr: { eyes: 'angry', brows: 'angry', mouth: 'frown' } },
      // to the door side and yells, back to Dottie
      { t: 'b:yell+0.45', at: B_YELL, leave: 'e:grow-0.2', speed: 1.2, face: faceTo(B_YELL, MDOOR), turn: 0.3, look: [MDOOR[0], 1.2, MDOOR[1]], pose: CUP, blend: 0.25, expr: { eyes: 'closed', brows: 'angry', mouth: 'scream' } },
      { t: 'e:yell+0.4', pose: POSES.hips, blend: 0.3, expr: { eyes: 'angry', brows: 'angry', mouth: 'flat' } },
      // the mug lands in his hands
      { t: 'b:stash+1.45', face: faceTo(B_YELL, D_GIVE) - 40, turn: 0.25, look: [0.5, 0.55, 0.1], pose: HOLD_MUG, blend: 0.2, expr: { eyes: 'wide', brows: 'raised', mouth: 'o' } },
      { t: 'b:enter+0.2', face: faceTo(B_YELL, MDOOR), turn: 0.3, look: 'mom', expr: { eyes: 'shock', brows: 'worried', mouth: 'o', sweat: true } },
      { t: 'b:sob+0.2', look: 'dottie', expr: { eyes: 'shock', brows: 'worried', mouth: 'o', sweat: false } },
      { t: 'b:look', at: B1, leave: 'b:sob+0.6', speed: 1.1, face: faceTo(B1, D_W), turn: 0.3, look: 'dottie', pose: { armR: [82, 4, 0], elbowR: 6, armL: [46, 16, 0], elbowL: 66 }, blend: 0.25, expr: { eyes: 'angry', brows: 'angry', mouth: 'scream' } },
      { t: 'w:what:mustache', look: 'dottie', pose: HOLD_MUG, blend: 0.3, expr: { eyes: 'shock', brows: 'worried', mouth: 'o' } },
      { t: 'b:whisper+0.2', look: 'dottie', expr: { eyes: 'angry', brows: 'angry', mouth: 'frown' } },
      { t: 'b:recipe', look: 'mom', expr: { eyes: 'open', brows: 'raised', mouth: 'flat' } },
      { t: 'w:easy:three', look: 'dottie', expr: { eyes: 'wide', brows: 'raised', mouth: 'grin' } },
      { t: 'b:busted', look: 'dottie', pose: { armR: [82, 4, 0], elbowR: 6, armL: [46, 16, 0], elbowL: 66 }, blend: 0.15, expr: { eyes: 'happy', brows: 'raised', mouth: 'scream' } },
      { t: 'e:busted+0.15', pose: HOLD_MUG, blend: 0.3, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      // to the front for the CTA, the mug in hand
      { t: 'b:follow+0.45', at: B_END, leave: 'w:spot:spot+0.45', speed: 1.0, face: 4, turn: 0.3, look: null, pose: { ...HOLD_MUG, head: [0, 0, 0] }, blend: 0.3, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'w:follow:more', pose: { armR: [52, -14, 0], elbowR: 60, armL: [120, -10, 0], elbowL: 40 }, blend: 0.25 },
      { t: 'e:follow-0.7', look: 'dottie', face: faceTo(B_END, D_END), turn: 0.3, pose: { armR: [-6, 12, 0], elbowR: 18, armL: [-6, 12, 0], elbowL: 18 }, blend: 0.2, expr: { eyes: 'shock', brows: 'raised', mouth: 'o' } },
    ],
    mom: [
      { t: 0, at: MDOOR, face: 100, hide: true },
      { t: 'b:enter', hide: false, expr: { eyes: 'half', brows: 'angry', mouth: 'frown' } },
      { t: 'b:sob', at: M1, via: [[-1.25, 0.0]], leave: 'b:enter+0.1', speed: 1.1, face: faceTo(M1, B_YELL), look: 'bean', pose: POSES.hips, expr: { eyes: 'half', brows: 'angry', mouth: 'frown' } },
      { t: 'b:sob+0.3', face: faceTo(M1, D_W), turn: 0.4, look: 'dottie', expr: { eyes: 'open', brows: 'worried', mouth: 'flat' } },
      { t: 'b:look+0.2', look: 'bean', expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      // inspects Dottie's face: clean
      { t: 'b:what+0.5', at: M_IN, leave: 'e:look-0.4', speed: 1.0, face: faceTo(M_IN, D_W), turn: 0.3, look: 'dottie', pose: MOM_PEER, blend: 0.35, expr: { eyes: 'squint', brows: 'skeptic', mouth: 'flat' } },
      { t: 'w:what:mustache', face: faceTo(M_IN, B1), turn: 0.5, look: 'bean', pose: POSES.hips, blend: 0.4, expr: { eyes: 'half', brows: 'angry', mouth: 'frown' } },
      { t: 'b:recipe', face: faceTo(M_IN, D_W), turn: 0.4, look: 'dottie', pose: { armR: [-6, 30, 0], elbowR: 95, armL: [-6, 34, 0], elbowL: 95 }, blend: 0.35, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:oops', look: 'dottie', pose: POSES.hips, blend: 0.3, expr: { eyes: 'half', brows: 'skeptic', mouth: 'smirk' } },
      // payback: wipes the spot she missed
      { t: 'b:spot+0.1', face: faceTo(M_IN, D_W), turn: 0.3, look: 'dottie', pose: MOM_PLUCK, blend: 0.3, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'w:spot:spot+0.35', pose: POSES.hips, blend: 0.35, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      { t: 'e:follow-0.3', at: M_END, leave: 'b:follow+0.2', speed: 0.8, face: faceTo(M_END, B_END), look: 'bean', pose: POSES.hips },
    ],
  },

  camera: [
    cam.seg('room', 0, 'end', cam.take(
      // frame 1: low on Dottie slurping Mom's mug, the tree behind her
      cam.F([0.2, 0.72, 0.15], [0.05, 0.45, -1.3], { fov: 50, focus: 'dottie' }), [
        { move: 'push', to: cam.F([0.18, 0.7, -0.1], [0.05, 0.45, -1.3], { fov: 50, focus: 'dottie' }), at: 0, dur: 1.8, ease: 'out', subject: ['dottie'] },
        { move: 'handover', to: TWO(D_SIT, B0, 22, { fov: 50, h: 0.85, lookY: 0.45, pad: 0.25, focus: 'dottie' }), at: 'b:water', dur: 1.2, subject: ['dottie', 'bean'] },
        // the yell + the hand-off: Bean front-left yelling at the door, Dottie sneaking up with the mug
        { move: 'handover', to: cam.F([1.35, 1.0, 1.55], [0.4, 0.5, -0.45], { fov: 56, focus: 'bean' }), at: 'b:yell', dur: 1.2, subject: ['dottie', 'bean'] },
        // Mom in the door
        { move: 'handover', to: cam.F([0.12, 1.25, -1.75], 'mom', { fov: 54 }), at: 'b:enter-0.35', dur: 3.0, subject: 'mom' },
        { move: 'handover', to: TWO(M1, D_W, 24, { fov: 48, h: 1.05, lookY: 0.75, pad: 0.25, focus: 'dottie' }), at: 'b:sob-0.2', dur: 1.6, subject: ['dottie', 'mom'] },
        { move: 'handover', to: cam.near('bean', { dist: 1.3, az: -30, h: 0.08, up: -0.05, fov: 42 }), at: 'b:look-0.3', dur: 2.0, subject: ['bean'] },
        // Mom peers at Dottie
        { move: 'handover', to: cam.F([0.55, 1.1, 0.6], [-0.02, 0.72, -0.95], { fov: 56, focus: 'dottie' }), at: 'b:what', dur: 1.3, subject: ['mom', 'dottie'] },
        { move: 'handover', to: TWO(D_W, B1, 10, { fov: 48, h: 0.9, lookY: 0.6, pad: 0.25, focus: 'dottie' }), at: 'b:whisper', dur: 1.1, subject: ['dottie', 'bean'] },
        // the trap: Mom and Dottie
        { move: 'handover', to: cam.F([0.55, 1.1, 0.6], [-0.02, 0.72, -0.95], { fov: 56, focus: 'mom' }), at: 'b:recipe', dur: 1.3, subject: ['mom', 'dottie'] },
        { move: 'handover', to: cam.near('dottie', { dist: 1.5, az: 40, h: 0.12, up: 0.04, fov: 46 }), at: 'b:easy', dur: 1.2, subject: ['dottie'] },
        // payback wide
        { move: 'handover', to: cam.F([-0.05, 1.1, 1.0], [0.3, 0.7, -0.85], { fov: 60, focus: 'mom' }), at: 'b:busted+1.0', dur: 1.2, subject: ['dottie', 'mom'] },
        // the CTA: Bean front, Dottie sneaking in behind
        { move: 'handover', to: cam.F([0.55, 0.85, 1.95], [0.5, 0.5, 0.1], { fov: 54, focus: 'bean' }), at: 'b:follow-0.3', dur: 1.3, subject: ['bean'] },
      ]),
    ),
    // inserts (hard cut-ins; the take keeps running underneath)
    cam.insert('w:hook:dottie+0.12', 1.0, null, { frame: cam.near('bean', { dist: 1.25, az: -35, h: 0.08, up: -0.04, fov: 42 }), to: cam.near('bean', { dist: 1.12, az: -35, h: 0.08, up: -0.04, fov: 42 }) }),
    cam.insert('w:stache:mustache-0.15', 1.2, null, { frame: cam.F([0.42, 0.74, -0.3], [0.06, 0.6, -1.2], { fov: 32, focus: 'dottie' }), to: cam.F([0.4, 0.73, -0.4], [0.06, 0.6, -1.2], { fov: 32, focus: 'dottie' }) }),
    cam.insert('b:stash+0.15', 1.25, null, { frame: cam.near('dottie', { dist: 1.0, az: -40, h: 0.04, up: -0.02, fov: 38 }) }),
    cam.insert('b:stash+1.5', 0.45, null, { frame: cam.near('bean', { dist: 1.1, az: 10, h: 0.0, up: -0.12, fov: 42 }) }),
    cam.insert('b:enter-0.15', 1.45, null, { frame: cam.F([0.12, 1.25, -1.75], [-1.9, 1.1, 1.0], { fov: 50, focus: 'mom' }) }),
    cam.insert('w:enter:that', 1.47, null, { frame: cam.near('bean', { dist: 1.15, az: -40, h: 0.04, up: -0.06, fov: 42 }) }),
    cam.insert('e:enter-0.25', 1.05, null, { frame: cam.near('mom', { dist: 1.9, az: 60, h: 0.0, up: -0.05, fov: 44 }) }),
    cam.insert('w:sob:all', 0.9, null, { frame: cam.near('dottie', { dist: 1.15, az: -25, h: 0.06, up: -0.02, fov: 40 }) }),
    cam.insert('w:what:what-0.3', 1.25, null, { frame: cam.near('dottie', { dist: 1.0, az: 100, h: 0.02, up: -0.02, fov: 38 }) }),
    cam.insert('b:whisper+0.1', 1.1, null, { frame: cam.near('dottie', { dist: 1.2, az: 40, h: 0.1, up: -0.08, fov: 40 }) }),
    cam.insert('w:recipe:secret-0.15', 1.3, null, { frame: cam.near('mom', { dist: 1.6, az: -10, h: 0.04, up: -0.05, fov: 40 }) }),
    cam.insert('w:guess:guess-0.1', 1.0, null, { frame: cam.near('dottie', { dist: 1.1, az: 100, h: 0.06, up: -0.02, fov: 40 }) }),
    cam.insert('w:easy:three-0.1', 1.3, null, { frame: cam.near('dottie', { dist: 1.15, az: 100, h: 0.06, up: -0.02, fov: 40 }) }),
    cam.insert('b:oops+0.15', 1.2, null, { frame: cam.near('dottie', { dist: 1.1, az: 100, h: 0.04, up: -0.02, fov: 40 }) }),
    cam.insert('b:busted', 1.1, null, { frame: TWO(D_W, B1, 8, { fov: 46, h: 0.9, lookY: 0.62, pad: 0.22, focus: 'bean' }) }),
    cam.insert('w:spot:a', 1.0, null, { frame: cam.near('dottie', { dist: 1.0, az: 100, h: 0.02, up: -0.02, fov: 38 }) }),
  ],
};

// ---- props built in code
const RED = '#d4142c', WHITE = '#f6f3ee', COCOA = '#5a2f17';
// Mom's big mug: white with a red band and MOM'S on it, cocoa + marshmallows on top. Origin at the bottom centre, label faces +z.
function mkMug(s, parent) {
  const g = s.prim('group', [], { parent }), r = 0.048, h = 0.105;
  s.prim('cyl', [r, r * 0.92, h], { color: WHITE, rough: 0.35, parent: g, pos: [0, h / 2, 0] });
  s.prim('cyl', [r * 1.01, r * 1.0, 0.022], { color: RED, rough: 0.4, parent: g, pos: [0, h - 0.018, 0] });
  s.prim('cyl', [r * 0.9, r * 0.9, 0.006], { color: COCOA, rough: 0.2, parent: g, pos: [0, h - 0.006, 0] });
  for (const [x, z] of [[-0.018, 0.01], [0.014, -0.012], [0.02, 0.018]]) s.prim('box', [0.02, 0.016, 0.02], { color: '#fffaf0', rough: 0.7, parent: g, pos: [x, h + 0.002, z], rot: [0.2, x * 30, 0.1] });
  for (const [y, rz] of [[0.075, 0], [0.03, 0]]) s.prim('box', [0.03, 0.012, 0.014], { color: WHITE, rough: 0.35, parent: g, pos: [r + 0.012, y, 0], rot: [0, 0, rz] });
  s.prim('box', [0.012, 0.057, 0.014], { color: WHITE, rough: 0.35, parent: g, pos: [r + 0.026, 0.052, 0] });
  const lab = s.label(g, [], { w: 0.075, h: 0.035, bg: null, px: 512, draw: (c, cv) => {
    c.clearRect(0, 0, cv.width, cv.height); c.fillStyle = '#c8102e'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `bold 170px "DejaVu Sans", sans-serif`; c.fillText("MOM'S", cv.width / 2, cv.height / 2 + 6);
  } });
  lab.position.set(0, 0.048, r + 0.002); pin(s, lab);
  return g;
}

export function setup(s) {
  // ---- Christmas tree in front of the window (EP09/dec18/dec23 recipe), 
  const tree = s.prim('group', [], { pos: [TREE[0], 0, TREE[1]] });
  s.prim('cyl', [0.06, 0.07, 0.3], { color: '#6b4226', rough: 0.8, parent: tree, pos: [0, 0.15, 0] });
  const layers = [[0.5, 0.56, 0.5], [0.4, 0.5, 0.85], [0.3, 0.46, 1.17], [0.19, 0.4, 1.47]];
  for (const [r, h, y] of layers) s.prim('cyl', [0, r, h], { color: '#2e8a4c', rough: 0.85, parent: tree, pos: [0, y, 0] });
  const star = s.prim('group', [], { parent: tree, pos: [0, 1.73, 0] });
  for (const rz of [0, PI / 4]) s.prim('box', [0.15, 0.15, 0.035], { color: '#ffd84a', emissive: '#ffc93a', ei: 2.6, parent: star, rot: [0, 0, rz], cast: false });
  s.twinkle = [];
  const cols = ['#ff4a4a', '#ffd23a', '#4aa8ff', '#ff7fd0', '#ffffff', '#5dff8a'];
  layers.forEach(([r, h, y], li) => {
    const n = [9, 8, 6, 4][li];
    for (let k = 0; k < n; k++) {
      const a = k / n * 2 * PI + li * 0.9, f = 0.12 + 0.5 * ((k * 7 + li * 3) % 5) / 5, rr = r * (1 - f) + 0.012, py = y - h / 2 + f * h;
      if (k % 2 === 0) s.prim('sphere', [0.04], { color: ['#3f7fe0', '#f2b632', '#e04a9a', '#39b36b'][(k / 2 + li) % 4 | 0], rough: 0.25, metal: 0.4, parent: tree, pos: [sin(a) * rr, py, cos(a) * rr] });
      else { const col = cols[(k + li * 2) % cols.length], m = s.prim('sphere', [0.022], { color: col, emissive: col, ei: 3, parent: tree, pos: [sin(a) * rr, py, cos(a) * rr], cast: false }); s.twinkle.push({ m: m.material, ph: k * 1.7 + li * 2.3 }); }
    }
  });
  s.treeGlow = s.addLight('point', { color: '#ffc27a', distance: 4.0, pos: [TREE[0] + 0.3, 1.1, TREE[1] + 0.7] });
  for (let k = 0; k < 15; k++) { const x = -2.1 + k * 0.3, col = cols[k % cols.length];
    const m = s.prim('sphere', [0.035], { color: col, emissive: col, ei: 3, pos: [x, 1.86 - 0.1 * sin(k / 14 * PI) + 0.035 * sin(k * 2.1), 2.36], cast: false }); s.twinkle.push({ m: m.material, ph: k * 0.9 }); }

  // ---- coffee table out of the way (room.glb parts)
  s.tbl = ['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3'].map(n => s.obj(n)).filter(Boolean).map(o => ({ o, p: o.position.clone() }));

  // ---- coffee table out of the way (room.glb parts)
  s.tbl = ['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3'].map(n => s.obj(n)).filter(Boolean).map(o => ({ o, p: o.position.clone() }));

  // ---- the mug: Dottie's hands -> Bean's hands -> Dottie's hands (the loop)
  const hold = (who, key, hand, p, r) => { const m = mkMug(s, s.scene); s[who].hold(key, m, false, hand); m.position.set(...p); m.rotation.set(...r);
    s.rest.set(m, { p: m.position.clone(), q: m.quaternion.clone(), s: m.scale.clone(), v: false }); return m; };
  s.mugD = hold('dottie', 'mug', 'R', MUG_D.p, MUG_D.r);
  s.mugB = hold('bean', 'mug', 'R', MUG_B.p, MUG_B.r);
  s.mugD2 = hold('dottie', 'mug2', 'R', MUG_D.p, MUG_D.r);
  s.fx = makeFx(s, 200);
}

// ---- per-frame: the room, the props
export function base(s, c) {
  const T = c.T, tm = x => c.tm(x);
  for (const nm of ['Cake', 'CakePlate', 'CakeStandFoot', 'Crumbs', 'BlanketLump', 'BlanketPile', 'ToyBlock0', 'ToyBlock1', 'ToyBlock2', 'ToyBlockTop']) { const o = s.obj(nm); if (o) o.visible = false; }
  for (let i = 0; i < 8; i++) { const o = s.obj('CakeSlice' + i); if (o) o.visible = false; }
  for (const { o, p } of s.tbl) { o.visible = true; o.position.set(p.x + 1.5, p.y, p.z + 1.0); }
  s.setClock('8:15');
  s.setLights(0);
  s.setDoor(easeOut(seg(T, tm('b:enter-0.1'), tm('b:enter+0.4'))) * (1 - 0.6 * smooth(seg(T, tm('b:sob'), tm('b:sob+1.0')))));
  s.treeGlow.intensity = 1.6;
  for (const { m, ph } of s.twinkle) m.emissiveIntensity = 2.2 + 1.2 * sin(T * 2.2 + ph);

  // the mug
  const tGive = tm('b:stash+1.45'), tSnatch = tm('e:follow-0.75');
  s.dottie.hold('mug', null, T < tGive);
  s.bean.hold('mug', null, T >= tGive && T < tSnatch);
  s.dottie.hold('mug2', null, T >= tSnatch);

  // the cocoa mustache: on from frame 1, licked off behind Bean's back; one spot stays until Mom wipes it
  const tLick0 = tm('b:yell+0.1'), tLick1 = tm('b:stash+0.6'), tWipe = tm('w:spot:spot+0.1');
  const k = 1 - seg(T, tLick0, tLick1);
  const loopK = T >= tSnatch ? smooth(seg(T, tSnatch + 0.2, tSnatch + 0.6)) : 0;
  s.dottie.expr({ stache: Math.round(Math.max(k, loopK) * 8) / 8, dot: T >= tLick1 && T < tWipe });

  const dH = s.dottie.headPos(new s.THREE.Vector3());
  s.fx.update(T, [
    { at: tm('w:spot:spot'), pos: [dH.x, dH.y + 0.05, dH.z + 0.1], kind: 'glint' },
    { at: tm('w:guess:nobody'), pos: [dH.x, dH.y + 0.25, dH.z], kind: 'gold' },
  ]);
}
