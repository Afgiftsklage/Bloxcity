// dec25 — "When your sister breaks your NEW Christmas toy"  (Sister Stories #22, Christmas Day; toy family, the cozy room, Christmas morning, ~50 s)
// Quest chain (QUALITY.md 2026-12-17): four small problem -> payoff loops, each closed on screen.
// Frame 1: torn wrapping paper on the rug, Dottie tugging the arm of Bean's brand-new toy robot. SNAP. Bean: "Dottie! That's MY new robot!"
// LOOP 1 "I didn't even TOUCH it." -> the robot is covered in her heart stickers -> "...It looked SAD."
// LOOP 2 "And where is its ARM?" -> behind her back -> "It came like that." Bean yells MOM; she slips the arm into his hand.
// LOOP 3 Mom: "What is going ON?" fake sobs "Bean broke his new robot! On CHRISTMAS!" Bean "NO! SHE did it!" (pointing with the arm)
//        -> "Bean. You're HOLDING the arm." [REHOOK]  Whisper: "Best Christmas EVER."
// LOOP 4 trap: "That arm was on SUPER tight. Only the STRONGEST kid could pull it off." -> "ME! I did it with ONE hand!" ...Oops. BUSTED.
// Payback: Mom takes the arm from Bean and hands it to Dottie: "Strong girl. Then you can FIX it."
// Ending A: Bean "Follow for more!"; behind him Dottie jams the arm back on and the robot's HEAD pops off -> loops to frame 1.
// ONE-SCENE episode: everyone on their own track on the video clock, one continuous camera take with eased moves + short cut-ins.
// Stage space: x right, y up, z toward the viewer. Facing 0 = toward +z, 90 = toward +x.
import * as cam from '../../web/src/engine/cam.js';
import { POSES } from '../../web/src/engine/tracks.js';
import { makeFx } from '../../web/src/engine/fx.js';
import { seg, smooth, easeOut, easeIn, easeInOut, lerp, sat, rad } from '../../web/src/engine/util.js';

export const characters = {
  bean:   { scale: 1.0,  skin: '#F7C59A', bend: true },
  dottie: { scale: 1.12, skin: '#F2B890', bend: true },
  mom:    { scale: 1.65, skin: '#EDB48C', bend: true },
};

const pin = (s, o, v) => s.rest.set(o, { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), v: v ?? o.visible });
const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI;

// ---- blocking marks
export const TREE = [-0.42, -1.98];
export const D_SIT = [-0.02, -1.2];                    // Dottie on the rug
export const ROBOT = [-0.09, -0.82], ROBOT_YAW = 0.55;   // the robot stands on the rug, front-right of her (her right hand side)
export const D_SLIP = [0.4, -0.22], D_W = [-0.1, -0.5], D_FIX = [0.1, -0.6];
export const B0 = [1.05, -0.5], B_YELL = [0.42, 0.12], B1 = [0.62, -0.22], B_END = [0.68, 0.12];
export const MDOOR = [-2.05, 1.05], M1 = [-0.78, -0.42], M2 = [0.4, -0.95], M_END = [1.05, -0.95];

// ---- beats
const B = (id, o) => ({ id, ...o });
export const beats = [
  // Frame 1: tug, SNAP. Bean: "Dottie! That's MY new robot!"
  B('hook', { line: 'L01', pad: [0.0, 0.1], music: 'sneak', sfx: [{ at: 0.05, name: 'squeak', gain: 0.18 }, { at: 0.32, name: 'crash', gain: 0.22 }, { at: 0.34, name: 'pop', gain: 0.4 }, { at: 0.75, name: 'blip', gain: 0.18 }] }),
  // [LOOP 1] the lie -> stickers
  B('touch', { line: 'L02', pad: [0.05, 0.1], sfx: [{ at: 'w:touch:touch', name: 'sparkle', gain: 0.14 }] }),
  B('stickers', { line: 'L03', pad: [0.05, 0.15], sfx: [{ at: 'w:stickers:stickers', name: 'sting', gain: 0.28 }] }),
  B('sad', { line: 'L04', pad: [0.15, 0.25], music: 'stop', sfx: [{ at: 'w:sad:sad', name: 'wah', gain: 0.18 }] }),
  // [LOOP 2] the missing arm
  B('arm', { line: 'L05', pad: [0.05, 0.1], music: 'sneak' }),
  B('came', { line: 'L06', pad: [0.05, 0.15], sfx: [{ at: 'w:came:came', name: 'click', gain: 0.2 }] }),
  // Bean yells at the door; Dottie slips the arm into his hand
  B('yell', { line: 'L07', pad: [0.5, 0.1], sfx: [{ at: 0.1, name: 'step', gain: 0.25 }] }),
  B('slip', { dur: 1.5, sfx: [{ at: 0.1, name: 'step', gain: 0.2 }, { at: 0.95, name: 'clink', gain: 0.3 }] }),
  // [LOOP 3] Mom
  B('enter', { line: 'L08', pad: [0.25, 0.15], music: 'stop', sfx: [{ at: 0.0, name: 'creak', gain: 0.45 }, { at: 'w:enter:on', name: 'sting', gain: 0.22 }] }),
  B('sob', { line: 'L09', pad: [0.05, 0.1], music: 'bells' }),
  B('she', { line: 'L10', pad: [0.05, 0.2], sfx: [{ at: 'w:she:she', name: 'whoosh', gain: 0.22 }] }),
  // [REHOOK] Bean is holding the arm
  B('holding', { line: 'L11', pad: [0.2, 0.25], music: 'stop', sfx: [{ at: 'w:holding:arm', name: 'sting', gain: 0.45 }] }),
  B('best', { line: 'L12', pad: [0.05, 0.25], music: 'sneak' }),
  // [LOOP 4] the trap
  B('tight', { line: 'L13', pad: [0.15, 0.1], music: 'stop', sfx: [{ at: 'w:tight:super', name: 'click', gain: 0.2 }] }),
  B('strong', { line: 'L14', pad: [0.05, 0.15], sfx: [{ at: 'w:strong:strongest', name: 'shimmer', gain: 0.28 }] }),
  B('me', { line: 'L15', pad: [0.05, 0.2], music: 'sneak', sfx: [{ at: 0.0, name: 'ding', gain: 0.3 }, { at: 'w:me:one', name: 'sparkle', gain: 0.25 }] }),
  B('oops', { line: 'L16', pad: [0.25, 0.25], music: 'stop', sfx: [{ at: 0.0, name: 'freeze', gain: 0.3 }] }),
  B('busted', { line: 'L17', pad: [0.05, 0.2], music: 'finale', sfx: [{ at: 'w:busted:busted', name: 'boing', gain: 0.35 }] }),
  // payback: Mom takes the arm from Bean and hands it to Dottie
  B('fix', { line: 'L18', pad: [0.35, 0.3], sfx: [{ at: 0.2, name: 'pop', gain: 0.25 }, { at: 'w:fix:fix', name: 'wah', gain: 0.22 }] }),
  // Ending A: "Follow for more!"  behind him Dottie jams the arm on, the robot's head pops off -> frame 1
  B('follow', { line: 'L19', pad: [0.3, 1.0], sfx: [{ at: -0.85, name: 'squeak', gain: 0.2 }, { at: -0.6, name: 'pop', gain: 0.45 }, { at: -0.58, name: 'boing', gain: 0.3 }, { at: -0.2, name: 'thud', gain: 0.25 }] }),
];

// ---- poses
const SIT_FLOOR = { legL: 84, legR: 84, kneeL: 8, kneeR: 8, lift: -0.255, torso: [10, 0, 0] };
const TUG = ({ t }) => ({ ...SIT_FLOOR, torso: [18, -6, 0], armR: [50 - 6 * sin(t * 18), 8, 0], elbowR: 8, armL: [30, 10, 0], elbowL: 40, head: [14, -10, 0] });
const YANK = { ...SIT_FLOOR, torso: [-6, -4, 0], armR: [70, -60, 0], elbowR: 70, armL: [20, 20, 0], elbowL: 30, head: [-6, 0, 0] };
const BEHIND = { ...SIT_FLOOR, armR: [-34, -6, 0], elbowR: 30, armL: [40, -34, 0], elbowL: 70, head: [4, 0, 10] };    // the arm hidden behind her back
const INNOCENT = { ...SIT_FLOOR, armR: [-34, -6, 0], elbowR: 30, armL: [20, -20, 0], elbowL: 100, head: [4, 0, 12] };
const BEHIND_STAND = { armR: [-34, -6, 0], elbowR: 30, armL: [-6, 34, 0], elbowL: 95, head: [0, 0, 8] };
const SLIP = { armR: [56, 20, 0], elbowR: 20, armL: [-4, 14, 0], elbowL: 18, torso: [14, 0, 0] };
const SOB = ({ t }) => ({ armL: [66, -16, 0], elbowL: 100, armR: [66, -16, 0], elbowR: 100, head: [-8 + 4 * sin(t * 9), 0, 0], torso: [8 + 3 * sin(t * 9), 0, 0] });
const PEEK = { armL: [66, -16, 0], elbowL: 100, armR: [40, 10, 0], elbowR: 70, head: [-4, -10, 0], torso: [6, 0, 0] };
const WHISPER = { armR: [70, -30, 0], elbowR: 120, armL: [-6, 18, 0], elbowL: 20, torso: [10, 0, 6], head: [4, 0, 10] };
const JUMP_ONE = ({ t }) => ({ armR: [-6, 20, 0], elbowR: 20, armL: [160, -8, 0], elbowL: 6, lift: 0.06 * Math.abs(sin(t * 8)) });   // ONE hand up
const FLEX = { armL: [90, -70, 0], elbowL: 110, armR: [-6, 30, 0], elbowR: 95, head: [0, 0, -8] };
const OOPS = { armL: [62, -22, 0], elbowL: 125, armR: [62, -22, 0], elbowR: 125, head: [-6, 0, 0], torso: [4, 0, 0] };
const CUP = { armL: [120, -40, 0], elbowL: 110, armR: [120, -40, 0], elbowR: 110, torso: [-6, 0, 0], head: [12, 0, 0] };
const WIDE = { armL: [80, 50, 0], elbowL: 10, armR: [80, 50, 0], elbowR: 10, torso: [-4, 0, 0] };
const B_REACH = { armR: [-34, 22, 0], elbowR: 40, armL: [120, -40, 0], elbowL: 110, torso: [-6, 0, 0], head: [12, 0, 0] };   // yelling, right hand open behind him
const B_HOLD = { armR: [50, -6, 0], elbowR: 50, armL: [-4, 12, 0], elbowL: 18 };
const B_POINT = { armR: [84, 0, 0], elbowR: 6, armL: [-4, 14, 0], elbowL: 18 };                                        // pointing at Dottie ... with the arm
const B_LOOK = { armR: [36, -30, 0], elbowR: 92, armL: [-4, 12, 0], elbowL: 18, head: [26, 0, 0] };                    // looks down at his hand
const MOM_TAKE = { armR: [44, 0, 0], elbowR: 20, armL: [-6, 34, 0], elbowL: 95, torso: [8, 0, 0] };
const MOM_GIVE = { armR: [36, 0, 0], elbowR: 22, armL: [-6, 34, 0], elbowL: 95, torso: [10, 0, 0] };
const D_TAKE = { armR: [56, -10, 0], elbowR: 40, armL: [-4, 14, 0], elbowL: 18, head: [10, 0, 0] };
const FIXIT = ({ t }) => ({ torso: [46, 0, 0], kneeL: 34, kneeR: 34, legL: 26, legR: 26, lift: -0.05, armR: [66 + 8 * sin(t * 14), -10, 0], elbowR: 30, armL: [60, 20, 0], elbowL: 30, head: [-10, 0, 0] });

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

// ---- tracks
const RLOOK = [ROBOT[0], 0.2, ROBOT[1]];
export const scene = {
  tracks: {
    dottie: [
      { t: 0, at: D_SIT, face: 18, pose: TUG, look: RLOOK, expr: { eyes: 'squint', brows: 'angry', mouth: 'grin' } },
      // SNAP: the arm comes off in her hand
      { t: 'b:hook+0.3', pose: YANK, blend: 0.07, expr: { eyes: 'shock', brows: 'raised', mouth: 'o' } },
      { t: 'w:hook:dottie+0.05', look: 'bean', expr: { eyes: 'shock', brows: 'raised', mouth: 'o', sweat: true } },
      { t: 'w:hook:new', pose: BEHIND, blend: 0.25, expr: { eyes: 'open', brows: 'raised', mouth: 'flat' } },
      // [LOOP 1] the lie
      { t: 'b:touch', look: 'bean', pose: INNOCENT, blend: 0.3, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      { t: 'w:stickers:stickers', expr: { eyes: 'wide', brows: 'worried', mouth: 'flat', sweat: true } },
      { t: 'b:sad', look: RLOOK, pose: { ...INNOCENT, head: [6, 0, -14] }, blend: 0.35, expr: { eyes: 'sad', brows: 'sad', mouth: 'frown' } },
      // [LOOP 2] the arm is behind her back
      { t: 'w:arm:arm', look: 'bean', pose: BEHIND, blend: 0.25, expr: { eyes: 'wide', brows: 'worried', mouth: 'o' } },
      { t: 'b:came', expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      // behind Bean's back: stands, sneaks up, slips the arm into his open hand
      { t: 'b:slip+0.55', at: D_SLIP, leave: 'b:yell-0.15', speed: 1.05, face: faceTo(D_SLIP, B_YELL), turn: 0.3, look: [B_YELL[0], 0.45, B_YELL[1]], pose: BEHIND_STAND, blend: 0.3, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:slip+0.7', pose: SLIP, blend: 0.22 },
      { t: 'b:enter+0.5', at: D_W, leave: 'b:slip+1.1', speed: 1.1, face: faceTo(D_W, M1), turn: 0.3, look: 'mom', pose: { armL: [-20, 30, 0], elbowL: 95, armR: [-20, 30, 0], elbowR: 95 }, blend: 0.3, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      // fake tears, the peek
      { t: 'b:sob', face: faceTo(D_W, M1) + 95, turn: 0.3, look: null, pose: SOB, blend: 0.25, expr: { eyes: 'closed', brows: 'sad', mouth: 'frown' } },
      { t: 'w:sob:robot', look: 'mom', pose: PEEK, blend: 0.25, expr: { eyes: 'half', brows: 'sad', mouth: 'frown' } },
      { t: 'w:sob:on', look: null, pose: SOB, blend: 0.2, expr: { eyes: 'closed', brows: 'sad', mouth: 'frown' } },
      { t: 'b:she', face: faceTo(D_W, M1), turn: 0.3, look: 'mom', pose: { armL: [-20, 30, 0], elbowL: 95, armR: [-20, 30, 0], elbowR: 95 }, blend: 0.3, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      { t: 'w:holding:arm', look: 'bean', expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      // whisper to Bean behind Mom's back
      { t: 'b:best+0.05', face: faceTo(D_W, B1), turn: 0.3, look: 'bean', pose: WHISPER, blend: 0.3, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'e:best', face: faceTo(D_W, M2), turn: 0.4, look: 'mom', pose: {}, blend: 0.3, expr: { eyes: 'open', brows: 'raised', mouth: 'smile' } },
      // [LOOP 4] the trap: STRONGEST -> pride
      { t: 'w:strong:strongest', expr: { eyes: 'wide', brows: 'raised', mouth: 'o' } },
      { t: 'b:me', face: 20, turn: 0.2, pose: JUMP_ONE, blend: 0.15, look: null, expr: { eyes: 'happy', brows: 'raised', mouth: 'scream' } },
      { t: 'w:me:one-0.1', pose: FLEX, blend: 0.2, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'b:oops+0.1', face: 10, turn: 0.3, pose: OOPS, blend: 0.18, expr: { eyes: 'shock', brows: 'worried', mouth: 'flat', sweat: true } },
      { t: 'b:busted+0.1', look: 'bean', pose: {}, blend: 0.4, expr: { eyes: 'sad', brows: 'worried', mouth: 'frown', sweat: true } },
      // payback: Mom hands her the arm
      { t: 'w:fix:then', face: faceTo(D_W, M2), turn: 0.3, look: 'mom', pose: D_TAKE, blend: 0.3, expr: { eyes: 'sad', brows: 'sad', mouth: 'frown' } },
      // the loop: to the robot, jams the arm back on ... the HEAD pops off
      { t: 'b:follow+0.35', at: D_FIX, leave: 'e:fix-0.1', speed: 0.8, face: faceTo(D_FIX, ROBOT), turn: 0.3, look: RLOOK, pose: { armR: [50, -10, 0], elbowR: 50, armL: [-4, 14, 0], elbowL: 18 }, blend: 0.3, expr: { eyes: 'half', brows: 'angry', mouth: 'flat' } },
      { t: 'e:follow-1.25', pose: FIXIT, blend: 0.3 },
      { t: 'e:follow-0.58', pose: { torso: [-8, 0, 0], armL: [70, 40, 0], elbowL: 20, armR: [70, 40, 0], elbowR: 20, head: [-12, 0, 0] }, blend: 0.12, look: [ROBOT[0] + 0.1, 0.9, ROBOT[1]], expr: { eyes: 'shock', brows: 'raised', mouth: 'scream', sweat: true } },
    ],
    bean: [
      { t: 0, at: B0, face: faceTo(B0, D_SIT), look: 'dottie', pose: WIDE, expr: { eyes: 'angry', brows: 'angry', mouth: 'scream' } },
      { t: 'b:touch', pose: POSES.hips, blend: 0.3, expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      { t: 'b:stickers', look: RLOOK, pose: { armR: [70, 20, 0], elbowR: 8, armL: [-4, 14, 0], elbowL: 18 }, blend: 0.25, expr: { eyes: 'half', brows: 'skeptic', mouth: 'smirk' } },
      { t: 'b:sad+0.4', look: 'dottie', pose: POSES.hips, blend: 0.3, expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      { t: 'b:arm', pose: { armR: [80, 8, 0], elbowR: 8, armL: [-4, 14, 0], elbowL: 18 }, blend: 0.25, expr: { eyes: 'angry', brows: 'angry', mouth: 'frown' } },
      { t: 'w:came:that', pose: { armL: [-20, 30, 0], elbowL: 10, armR: [-20, 30, 0], elbowR: 10 }, blend: 0.3, expr: { eyes: 'angry', brows: 'angry', mouth: 'frown' } },
      // to the door side and yells, back to Dottie, right hand open behind him
      { t: 'b:yell+0.5', at: B_YELL, leave: 'e:came-0.45', speed: 1.2, face: faceTo(B_YELL, MDOOR), turn: 0.3, look: [MDOOR[0], 1.2, MDOOR[1]], pose: B_REACH, blend: 0.25, expr: { eyes: 'closed', brows: 'angry', mouth: 'scream' } },
      { t: 'e:yell+0.3', expr: { eyes: 'angry', brows: 'angry', mouth: 'flat' } },
      { t: 'b:slip+1.0', pose: B_HOLD, blend: 0.25 },
      { t: 'b:enter+0.4', look: 'mom', expr: { eyes: 'open', brows: 'raised', mouth: 'smile' } },
      { t: 'b:sob+0.2', look: 'dottie', expr: { eyes: 'shock', brows: 'worried', mouth: 'o' } },
      // "NO! SHE did it!"  ...pointing with the robot arm
      { t: 'b:she', at: B1, leave: 'b:sob+0.8', speed: 1.1, face: faceTo(B1, D_W), turn: 0.3, look: 'dottie', pose: B_POINT, blend: 0.25, expr: { eyes: 'angry', brows: 'angry', mouth: 'scream' } },
      { t: 'w:holding:bean', face: faceTo(B1, M1), turn: 0.4, look: 'mom', pose: B_HOLD, blend: 0.3, expr: { eyes: 'wide', brows: 'raised', mouth: 'o' } },
      { t: 'w:holding:holding', pose: B_LOOK, blend: 0.25, look: null, expr: { eyes: 'shock', brows: 'worried', mouth: 'o', sweat: true } },
      { t: 'b:best+0.2', look: 'dottie', pose: B_HOLD, blend: 0.3, expr: { eyes: 'angry', brows: 'angry', mouth: 'frown' } },
      { t: 'b:tight', look: 'mom', face: faceTo(B1, M2), turn: 0.4, expr: { eyes: 'open', brows: 'raised', mouth: 'flat' } },
      { t: 'w:me:one', look: 'dottie', expr: { eyes: 'wide', brows: 'raised', mouth: 'grin' } },
      { t: 'b:busted', face: faceTo(B1, D_W), look: 'dottie', pose: ({ t }) => ({ ...B_POINT, lift: 0.06 * Math.abs(sin(t * 8)) }), blend: 0.15, expr: { eyes: 'happy', brows: 'raised', mouth: 'scream' } },
      { t: 'e:busted+0.1', face: faceTo(B1, M2), turn: 0.3, look: 'mom', pose: { armR: [52, 10, 0], elbowR: 30, armL: [-4, 12, 0], elbowL: 18 }, blend: 0.3, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'w:fix:girl+0.2', pose: POSES.hips, blend: 0.3 },
      // to the front for the CTA
      { t: 'b:follow+0.45', at: B_END, leave: 'w:fix:fix', speed: 1.0, face: 4, turn: 0.3, look: null, pose: {}, blend: 0.3, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'w:follow:for', pose: POSES.wave, blend: 0.25 },
      { t: 'e:follow-0.5', look: [ROBOT[0], 0.3, ROBOT[1]], face: faceTo(B_END, D_FIX), turn: 0.25, pose: WIDE, blend: 0.2, expr: { eyes: 'shock', brows: 'raised', mouth: 'o' } },
    ],
    mom: [
      { t: 0, at: MDOOR, face: 100, hide: true },
      { t: 'b:enter', hide: false, expr: { eyes: 'half', brows: 'angry', mouth: 'frown' } },
      { t: 'b:sob', at: M1, via: [[-1.25, 0.1]], leave: 'b:enter+0.1', speed: 1.1, face: faceTo(M1, D_W), look: 'dottie', pose: POSES.hips, expr: { eyes: 'half', brows: 'angry', mouth: 'frown' } },
      { t: 'b:sob+0.3', look: 'dottie', expr: { eyes: 'open', brows: 'worried', mouth: 'flat' } },
      { t: 'b:she+0.2', look: 'bean', face: faceTo(M1, B1), turn: 0.5, expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      { t: 'w:holding:youre', look: 'bean', expr: { eyes: 'half', brows: 'angry', mouth: 'frown' } },
      // the trap: walks over, hand on chin
      { t: 'w:tight:arm', at: M2, leave: 'b:tight-0.2', speed: 1.0, face: faceTo(M2, D_W), turn: 0.3, look: 'dottie', pose: POSES.think, blend: 0.35, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:oops', pose: POSES.hips, blend: 0.3, expr: { eyes: 'half', brows: 'skeptic', mouth: 'smirk' } },
      // payback: takes the arm from Bean, hands it to Dottie
      { t: 'b:fix', face: faceTo(M2, B1) + 30, turn: 0.35, look: 'bean', pose: MOM_TAKE, blend: 0.3, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      { t: 'w:fix:then-0.15', face: faceTo(M2, D_W), turn: 0.35, look: 'dottie', pose: MOM_GIVE, blend: 0.35, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'e:follow-0.2', at: M_END, leave: 'b:follow+0.1', speed: 0.8, face: faceTo(M_END, B_END), look: 'bean', pose: POSES.hips },
    ],
  },

  camera: [
    cam.seg('room', 0, 'end', cam.take(
      // frame 1: low on Dottie tugging the robot's arm, the tree behind, wrapping paper everywhere
      cam.F([0.32, 0.88, 0.35], [-0.08, 0.42, -1.0], { fov: 50, focus: 'dottie' }), [
        { move: 'push', to: cam.F([0.28, 0.84, 0.15], [-0.08, 0.42, -1.0], { fov: 50, focus: 'dottie' }), at: 0, dur: 1.6, ease: 'out', subject: ['dottie'] },
        // Bean in: two-shot, Dottie + robot low left, Bean right
        { move: 'handover', to: TWO(D_SIT, B0, 22, { fov: 52, h: 0.85, lookY: 0.42, pad: 0.32, focus: 'dottie' }), at: 'b:touch', dur: 1.2, subject: ['dottie', 'bean'] },
        // the slip: Bean front-left yelling at the door, Dottie sneaking up behind him
        { move: 'handover', to: cam.F([1.35, 0.95, 1.25], [0.3, 0.5, -0.25], { fov: 54, focus: 'bean' }), at: 'b:yell', dur: 1.2, subject: ['dottie', 'bean'] },
        // Mom in the door
        { move: 'handover', to: cam.F([0.9, 1.2, -1.0], 'mom', { fov: 54 }), at: 'b:enter-0.35', dur: 2.7, subject: 'mom' },
        // fake tears, Mom listening
        { move: 'handover', to: TWO(M1, D_W, 30, { fov: 48, h: 1.05, lookY: 0.75, pad: 0.25, focus: 'dottie' }), at: 'b:sob-0.2', dur: 1.6, subject: ['dottie', 'mom'] },
        // Bean: SHE did it (pointing with the arm)
        { move: 'handover', to: cam.near('bean', { dist: 1.45, az: -75, h: 0.06, up: -0.12, fov: 46 }), at: 'b:she-0.3', dur: 1.7, subject: ['bean'] },
        // Mom: you're holding the arm
        { move: 'handover', to: TWO(M1, B1, 40, { fov: 50, h: 1.05, lookY: 0.7, pad: 0.25, focus: 'mom' }), at: 'b:holding', dur: 1.2, subject: ['mom', 'bean'] },
        // the whisper: the kids
        { move: 'handover', to: TWO(D_W, B1, 10, { fov: 48, h: 0.9, lookY: 0.6, pad: 0.25, focus: 'dottie' }), at: 'b:best', dur: 1.1, subject: ['dottie', 'bean'] },
        // the trap: Mom and Dottie
        { move: 'handover', to: cam.F([-0.6, 1.05, 0.6], [0.15, 0.75, -0.75], { fov: 56, focus: 'mom' }), at: 'b:tight', dur: 1.3, subject: ['mom', 'dottie'] },
        { move: 'handover', to: cam.near('dottie', { dist: 1.7, az: 0, h: 0.12, up: 0.06, fov: 48 }), at: 'b:me', dur: 1.2, subject: ['dottie'] },
        // payback wide: Mom takes the arm from Bean, gives it to Dottie
        { move: 'handover', to: cam.F([0.2, 1.1, 1.15], [0.25, 0.7, -0.55], { fov: 60, focus: 'mom' }), at: 'b:busted+1.0', dur: 1.2, subject: ['dottie', 'mom', 'bean'] },
        // the CTA: Bean front, Dottie and the robot behind
        { move: 'handover', to: cam.F([0.5, 0.85, 1.95], [0.25, 0.45, -0.3], { fov: 56, focus: 'bean' }), at: 'b:follow-0.3', dur: 1.3, subject: ['bean'] },
      ]),
    ),
    // inserts (hard cut-ins; the take keeps running underneath)
    cam.insert('w:hook:dottie-0.05', 1.05, null, { frame: cam.near('bean', { dist: 1.25, az: -95, h: 0.08, up: -0.04, fov: 42 }), to: cam.near('bean', { dist: 1.12, az: -95, h: 0.08, up: -0.04, fov: 42 }) }),
    cam.insert('w:hook:robot-0.05', 0.75, null, { frame: ON(RLOOK, 25, 0.62, { h: 0.08, fov: 40 }) }),
    cam.insert('w:stickers:covered-0.05', 1.3, null, { frame: ON([ROBOT[0], 0.2, ROBOT[1]], 32, 0.58, { h: 0.06, fov: 40 }), to: ON([ROBOT[0], 0.2, ROBOT[1]], 32, 0.5, { h: 0.06, fov: 40 }) }),
    cam.insert('b:sad', 1.0, null, { frame: cam.F([0.32, 0.72, -0.15], [-0.04, 0.52, -1.16], { fov: 40, focus: 'dottie' }) }),
    cam.insert('b:slip+0.7', 0.75, null, { frame: cam.near('bean', { dist: 1.5, az: -105, h: -0.1, up: -0.22, fov: 46 }) }),
    cam.insert('b:enter', 0.85, null, { frame: cam.F([0.9, 1.2, -1.0], [-1.9, 1.05, 1.0], { fov: 50, focus: 'mom' }) }),
    cam.insert('w:enter:what-0.05', 1.0, null, { frame: cam.near('mom', { dist: 1.1, az: 150, h: 0.04, up: -0.03, fov: 40 }) }),
    cam.insert('w:sob:robot-0.1', 0.9, null, { frame: cam.near('dottie', { dist: 1.15, az: -25, h: 0.06, up: -0.02, fov: 40 }) }),
    cam.insert('w:holding:holding-0.1', 1.4, null, { frame: cam.near('bean', { dist: 1.25, az: -60, h: -0.08, up: -0.28, fov: 46 }) }),
    cam.insert('b:best+0.1', 1.1, null, { frame: cam.near('dottie', { dist: 1.2, az: 40, h: 0.1, up: -0.08, fov: 40 }) }),
    cam.insert('w:strong:strongest-0.1', 1.2, null, { frame: cam.near('mom', { dist: 1.65, az: -10, h: 0.04, up: -0.03, fov: 40 }) }),
    cam.insert('b:oops+0.15', 1.0, null, { frame: cam.near('dottie', { dist: 1.05, az: 10, h: 0.04, up: -0.06, fov: 44 }) }),
    cam.insert('b:busted', 1.1, null, { frame: TWO(D_W, B1, -30, { fov: 46, h: 0.9, lookY: 0.62, pad: 0.22, focus: 'bean' }) }),
    cam.insert('e:follow-0.62', 0.62, null, { frame: ON([ROBOT[0], 0.3, ROBOT[1]], -40, 1.25, { h: 0.35, fov: 48 }) }),
  ],
};

// ---- props built in code
const heart = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x, y + r * 0.9);
  c.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.7, y - r * 1.3, x, y - r * 0.45); c.bezierCurveTo(x + r * 0.7, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r * 0.9); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = r * 0.14; c.stroke(); };
function stickers(s, parent, w, h, list, pos, rot = [0, 0, 0]) {     // heart stickers on a face of the robot
  const m = s.label(parent, [], { w, h, bg: null, px: 512, draw: (c, cv) => { c.clearRect(0, 0, cv.width, cv.height);
    for (const [x, y, r, col] of list) heart(c, x * cv.width, y * cv.height, r * cv.width, col); } });
  m.position.set(...pos); m.rotation.set(...rot); pin(s, m); return m;
}
const PINK = '#ff5fb0', PURP = '#b06bff', RED = '#ff3b5c';
function mkArm(s, parent, broken = false) {       // a robot arm: origin at the shoulder, hanging down -y
  const g = s.prim('group', [], { parent });
  s.prim('sphere', [0.024], { color: '#9aa3ad', metal: 0.6, rough: 0.35, parent: g });
  s.prim('box', [0.036, 0.085, 0.036], { color: '#3d7bd9', rough: 0.35, parent: g, pos: [0, -0.05, 0] });
  s.prim('box', [0.04, 0.02, 0.04], { color: '#9aa3ad', metal: 0.6, rough: 0.35, parent: g, pos: [0, -0.1, 0] });
  for (const dx of [-0.013, 0.013]) s.prim('box', [0.01, 0.035, 0.03], { color: '#f2c230', rough: 0.4, parent: g, pos: [dx, -0.124, 0] });   // claw
  if (broken) for (const [dx, col] of [[-0.008, '#e03030'], [0.009, '#f2c230']]) s.prim('cyl', [0.003, 0.003, 0.03], { color: col, rough: 0.5, parent: g, pos: [dx, 0.028, 0], rot: [0, 0, dx * 30] });
  return g;
}
function mkRobot(s, o) {
  const g = s.prim('group', [], o), BLUE = '#3d7bd9', SILV = '#c9d0d8', DARK = '#3b4250';
  for (const dx of [-0.04, 0.04]) { s.prim('box', [0.05, 0.08, 0.06], { color: DARK, rough: 0.5, parent: g, pos: [dx, 0.04, 0] }); s.prim('box', [0.06, 0.02, 0.075], { color: '#f2c230', rough: 0.4, parent: g, pos: [dx, 0.01, 0.005] }); }
  s.prim('box', [0.16, 0.13, 0.1], { color: BLUE, rough: 0.35, parent: g, pos: [0, 0.145, 0] });
  s.prim('box', [0.09, 0.06, 0.01], { color: SILV, metal: 0.5, rough: 0.3, parent: g, pos: [0, 0.15, 0.052] });
  const lights = [];
  [['#ff4a4a', -0.025], ['#4aff8a', 0], ['#ffd23a', 0.025]].forEach(([c, dx]) => lights.push(s.prim('sphere', [0.008], { color: c, emissive: c, ei: 2.2, parent: g, pos: [dx, 0.15, 0.058], cast: false })));
  s.prim('cyl', [0.02, 0.02, 0.02], { color: SILV, metal: 0.6, rough: 0.3, parent: g, pos: [0, 0.22, 0] });
  const head = s.prim('group', [], { parent: g, pos: [0, 0.23, 0] });
  s.prim('box', [0.13, 0.1, 0.1], { color: SILV, metal: 0.45, rough: 0.3, parent: head, pos: [0, 0.05, 0] });
  const eyes = [-0.03, 0.03].map(dx => s.prim('sphere', [0.016], { color: '#6ff3ff', emissive: '#4ae6ff', ei: 2.4, parent: head, pos: [dx, 0.058, 0.05], cast: false }));
  s.prim('box', [0.05, 0.008, 0.006], { color: DARK, parent: head, pos: [0, 0.025, 0.051] });
  s.prim('cyl', [0.004, 0.004, 0.05], { color: SILV, metal: 0.6, parent: head, pos: [0, 0.125, 0] });
  const bulb = s.prim('sphere', [0.014], { color: '#ff4a4a', emissive: '#ff3030', ei: 2.0, parent: head, pos: [0, 0.155, 0], cast: false });
  for (const dx of [-0.07, 0.07]) s.prim('cyl', [0.012, 0.012, 0.01], { color: DARK, parent: head, pos: [dx, 0.055, 0], rot: [0, 0, PI / 2] });
  const armA = s.prim('group', [], { parent: g, pos: [0.095, 0.19, 0] }); mkArm(s, armA); armA.rotation.z = 0.12; pin(s, armA);   // the one that comes off (robot's left, toward Dottie)
  const armB = s.prim('group', [], { parent: g, pos: [-0.095, 0.19, 0] }); mkArm(s, armB); armB.rotation.z = -0.12; pin(s, armB);
  // Dottie's heart stickers: front, head, the near side, the legs
  stickers(s, g, 0.16, 0.13, [[0.14, 0.2, 0.07, PINK], [0.88, 0.25, 0.08, PURP], [0.16, 0.82, 0.08, PURP], [0.85, 0.8, 0.07, PINK], [0.5, 0.92, 0.05, RED]], [0, 0.145, 0.0515]);
  stickers(s, head, 0.13, 0.1, [[0.2, 0.25, 0.09, PINK], [0.82, 0.78, 0.08, RED], [0.5, 0.86, 0.05, PURP]], [0, 0.05, 0.0515]);
  stickers(s, g, 0.1, 0.13, [[0.3, 0.3, 0.14, PINK], [0.68, 0.7, 0.16, PURP], [0.3, 0.82, 0.08, RED]], [0.0815, 0.145, 0], [0, PI / 2, 0]);
  stickers(s, head, 0.1, 0.1, [[0.5, 0.5, 0.18, PINK]], [0.0655, 0.05, 0], [0, PI / 2, 0]);
  stickers(s, g, 0.13, 0.07, [[0.3, 0.45, 0.12, RED], [0.72, 0.5, 0.12, PINK]], [0, 0.045, 0.0305]);
  return { g, head, armA, armB, eyes, bulb, lights };
}
// torn wrapping paper on the rug
function mkPaper(s, parent, seed, col, stripe) {
  const rr = k => { const x = sin(seed * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  const g = s.prim('group', [], { parent }), w = 0.1 + 0.12 * rr(1), d = 0.07 + 0.1 * rr(2);
  s.prim('box', [w, 0.004, d], { color: col, rough: 0.55, parent: g });
  for (const dx of [-w / 3, 0, w / 3]) s.prim('box', [0.012, 0.0045, d * 0.98], { color: stripe, rough: 0.55, parent: g, pos: [dx, 0.0005, 0], rot: [0, 0.6, 0] });
  g.rotation.set((rr(4) - 0.5) * 0.5, rr(5) * PI * 2, (rr(6) - 0.5) * 0.5); pin(s, g);
  return g;
}
function mkOpenBox(s, o, col, lid) {               // an opened present box, tissue sticking out
  const g = s.prim('group', [], o), W = 0.24, H = 0.13, D = 0.18, t = 0.008;
  s.prim('box', [W, t, D], { color: col, rough: 0.5, parent: g, pos: [0, t / 2, 0] });
  for (const [x, z, w, d] of [[0, D / 2, W, t], [0, -D / 2, W, t], [W / 2, 0, t, D], [-W / 2, 0, t, D]]) s.prim('box', [w, H, d], { color: col, rough: 0.5, parent: g, pos: [x, H / 2, z] });
  for (let i = 0; i < 4; i++) s.prim('box', [0.09, 0.05, 0.004], { color: '#f6f3ee', rough: 0.8, parent: g, pos: [-0.06 + 0.04 * i, H + 0.01, -0.02 + 0.02 * i], rot: [0.3 * (i - 1.5), 0.7 * i, 0.2] });
  if (lid) { const l = s.prim('group', [], { parent: g, pos: [W * 0.9, 0, 0.12], rot: [0, 0.6, 0] });
    s.prim('box', [W + 0.01, 0.03, D + 0.01], { color: col, rough: 0.5, parent: l, pos: [0, 0.015, 0] });
    s.prim('box', [0.03, 0.032, D + 0.012], { color: lid, rough: 0.4, parent: l, pos: [0, 0.016, 0] }); }
  return g;
}

export function setup(s) {
  // ---- Christmas tree in front of the window (EP09/dec18/dec23 recipe), now with empty candy cane hooks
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

  // ---- Christmas morning: torn wrapping paper all over the rug, opened boxes by the tree
  const papers = [['#d4142c', '#f6f3ee'], ['#2f8f57', '#ffd23a'], ['#3f7fe0', '#f6f3ee'], ['#f2b632', '#d4142c'], ['#e04a9a', '#ffffff']];
  const paper = s.prim('group', [], {});
  for (let i = 0; i < 46; i++) {
    const a = i * 2.39996, d = 0.25 + 0.95 * Math.sqrt((i + 0.5) / 46), [col, st] = papers[i % papers.length];
    const x = -0.15 + sin(a) * d * 1.1, z = -0.95 + cos(a) * d * 0.75;
    if (Math.hypot(x - ROBOT[0], z - ROBOT[1]) < 0.16 || Math.hypot(x - D_SIT[0], z - D_SIT[1]) < 0.18) continue;
    if (z > 0.35 || x > 1.3 || x < -1.5 || z < -1.8) continue;
    const p = mkPaper(s, paper, i + 1, col, st); p.position.y = 0.004 + 0.004 * (i % 3); p.position.x = x; p.position.z = z; pin(s, p);
  }
  mkOpenBox(s, { pos: [-0.95, 0, -1.45], rot: [0, 0.5, 0] }, '#2f8f57', '#ffd23a');
  mkOpenBox(s, { pos: [0.25, 0, -1.62], rot: [0, -0.3, 0] }, '#d4142c', '#f6f3ee');
  // the robot's own box, with its name
  const rb = mkOpenBox(s, { pos: [-0.62, 0, -1.12], rot: [0, 0.9, 0] }, '#1f3f8a', null);
  const lab = s.label(rb, ['ROBO-PAL'], { w: 0.22, h: 0.06, bg: null, color: '#ffd23a', font: 'bold 150px "DejaVu Sans", sans-serif', px: 512 });
  lab.position.set(0, 0.075, 0.0905); pin(s, lab);

  // ---- the robot
  s.robot = mkRobot(s, { pos: [ROBOT[0], 0, ROBOT[1]], rot: [0, ROBOT_YAW, 0] });
  pin(s, s.robot.head);
  // the loose arm: Dottie's hand -> Bean's hand -> Mom's hand -> Dottie's hand
  const hold = (who, key, p, r) => { const a = mkArm(s, s.scene, true); s[who].hold(key, a, false, 'R'); a.position.set(...p); a.rotation.set(...r); pin(s, a, false); return a; };
  s.armD = hold('dottie', 'arm', [0, -0.2, 0.03], [PI / 2 + 0.3, 0, 0]);
  s.armB = hold('bean', 'arm', [0, -0.2, 0.03], [PI / 2, 0, 0]);
  s.armM = hold('mom', 'arm', [0, -0.24, 0.03], [PI / 2, 0, 0]);
  s.fx = makeFx(s, 200);
}

// ---- per-frame: the room, the props
export function base(s, c) {
  const T = c.T, tm = x => c.tm(x);
  for (const nm of ['Cake', 'CakePlate', 'CakeStandFoot', 'Crumbs', 'BlanketLump', 'BlanketPile', 'ToyBlock0', 'ToyBlock1', 'ToyBlock2', 'ToyBlockTop']) { const o = s.obj(nm); if (o) o.visible = false; }
  for (let i = 0; i < 8; i++) { const o = s.obj('CakeSlice' + i); if (o) o.visible = false; }
  for (const { o, p } of s.tbl) { o.visible = true; o.position.set(p.x + 1.5, p.y, p.z + 1.0); }
  s.setClock('7:05');
  s.setLights(0);
  s.setDoor(easeOut(seg(T, tm('b:enter-0.1'), tm('b:enter+0.4'))) * (1 - 0.6 * smooth(seg(T, tm('b:sob'), tm('b:sob+1.0')))));
  s.treeGlow.intensity = 1.6;
  for (const { m, ph } of s.twinkle) m.emissiveIntensity = 2.2 + 1.2 * sin(T * 2.2 + ph);

  // the arm: on the robot -> SNAP -> Dottie -> Bean -> Mom -> Dottie -> jammed back on the robot
  const tSnap = tm('b:hook+0.33'), tSlip = tm('b:slip+0.95'), tTake = tm('w:fix:girl'), tGive = tm('w:fix:fix'), tJam = tm('e:follow-0.85'), tPop = tm('e:follow-0.6');
  const R = s.robot;
  R.armA.visible = T < tSnap || T >= tJam;
  if (T < tSnap) R.armA.rotation.z = 0.12 + 0.5 * Math.max(0, sin(T * 18)) * sat(T / 0.2);      // tugged
  s.dottie.hold('arm', null, (T >= tSnap && T < tSlip) || (T >= tGive && T < tJam));
  s.bean.hold('arm', null, T >= tSlip && T < tTake);
  s.mom.hold('arm', null, T >= tTake && T < tGive);
  // robot reacts: wobble at the snap, eyes flicker, the HEAD pops off at the end (lands on the rug)
  const wob = T >= tSnap ? 0.18 * Math.exp(-(T - tSnap) * 5) * sin((T - tSnap) * 30) : 0;
  R.g.rotation.z = wob;
  const flick = T >= tSnap && T < tSnap + 1.2 ? (sin(T * 47) > 0.2 ? 0.3 : 2.4) : 2.4;
  for (const e of R.eyes) e.material.emissiveIntensity = flick;
  for (const [i, l] of R.lights.entries()) l.material.emissiveIntensity = 1.2 + 1.2 * Math.max(0, sin(T * 5 + i * 2));
  if (T >= tPop) {
    const u = T - tPop, fall = Math.min(u, 0.62);
    const y = 0.23 + 1.9 * fall - 4.9 * fall * fall;
    R.head.position.set(0.22 * sat(u / 0.62), Math.max(0.0, y), 0.1 * sat(u / 0.62));
    R.head.rotation.set(-2.2 * sat(u / 0.62), 0, 3.0 * sat(u / 0.62));
    R.bulb.material.emissiveIntensity = u > 0.62 ? 0.2 : 2.0;
    for (const e of R.eyes) e.material.emissiveIntensity = u > 0.62 ? 0.25 : 2.4;
  }
  const bH = s.bean.headPos(new s.THREE.Vector3()), dH = s.dottie.headPos(new s.THREE.Vector3());
  s.fx.update(T, [
    { at: tSnap, pos: [ROBOT[0] + 0.08, 0.2, ROBOT[1]], kind: 'sparks' },
    { at: tm('w:holding:arm'), pos: [bH.x, bH.y - 0.25, bH.z + 0.12], kind: 'glint' },
    { at: tm('w:me:one'), pos: [dH.x, dH.y + 0.25, dH.z], kind: 'gold' },
    { at: tPop, pos: [ROBOT[0], 0.24, ROBOT[1]], kind: 'sparks' },
  ]);
}
