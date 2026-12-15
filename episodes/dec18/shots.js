// dec18 — "When your sister blames the DOG"  (Sister Stories #19, Christmas; toy family, the cozy room at night, ~45 s)
// Weekly stats 14 Dec 2026: sister blame + secret food + Christmas = the channel's proven mix; the dog as the scapegoat is new.
// Frame 1: Dottie on the rug by Mom's open red candy tin ("XMAS CANDY - HANDS OFF!"), cheeks full, folding a foil wrapper into a little STAR
// (her show-off habit = the plant). Pepper, the family dog, asleep on his bed next to her. She whispers "the DOG ate it" and plants star
// wrappers round his nose. Mom believes it and punishes the dog (ears down, puppy eyes, whimper). Fake tears; "Good boy" gloat (Pepper
// side-eyes her). [REHOOK] Mom picks up a wrapper: "Every wrapper is a little STAR?" Trap = praise the scapegoat: "Pepper must be a GENIUS."
// Dottie can't stand the dog getting HER credit: "A GENIUS?! I'M the star-folding CHAMPION!" ...Oops. BUSTED. Pepper gets two DOG treats
// (never candy). Ending A: Bean "Follow for more!"; behind him Dottie's hand creeps back to the tin -> loops to frame 1.
// ONE-SCENE episode (Mads 10-11 Dec): everyone runs on their own track on the video clock; one continuous camera take in the room with
// eased moves, plus short face / prop inserts (Reel lessons, approved 14 Dec) so a new picture lands every ~1.5-2.5 s like the hits.
// Stage space: x right, y up, z toward the viewer. Facing 0 = toward +z, 90 = toward +x.
import * as cam from '../../web/src/engine/cam.js';
import { POSES } from '../../web/src/engine/tracks.js';
import { animPup } from '../../web/src/engine/quadruped.js';
import { makeFx } from '../../web/src/engine/fx.js';
import { seg, smooth, easeOut, easeIn, easeInOut, backOut, lerp, sat, rad } from '../../web/src/engine/util.js';

export const characters = {
  bean:   { scale: 1.0,  skin: '#F7C59A', bend: true },
  dottie: { scale: 1.12, skin: '#F2B890', bend: true },
  mom:    { scale: 1.65, skin: '#EDB48C', bend: true },
};
export const trackOnly = { pepper: { scale: 1, headY: 0.3 } };
export const props = [{ name: 'pup', file: 'lib/char_puppy.glb' }];

const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI;
const rnd = i => { const x = sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---- blocking marks
export const TREE = [-0.42, -1.98];
export const D_SIT = [-0.3, -1.02], D_UP = [-0.35, -1.15];          // Dottie on the rug by the tin / standing
export const TIN = [-0.02, -0.86];                                   // Mom's candy tin on the floor (lid off)
export const PB = [0.42, -0.98], PF = -55;                            // Pepper's bed, his facing while he lies on it (nose toward Dottie)
export const B1 = [1.15, -1.15], B0 = B1;                  // Bean: by the bookshelf (off frame) -> next to Pepper
export const MDOOR = [-2.05, 1.05], M1 = [-1.0, -0.75];             // Mom: the door -> left of Dottie
export const TBL = [1.2, 0.3], TBL_H = 0.42;
export const GOOD = [0.02, -1.0], M_TIN = [-0.62, -0.5], M_TREAT = [0.0, -0.6], M_TBL = [1.8, 0.05], B_END = [0.88, 0.85], P_END = [1.12, 1.05], D_END = [1.15, -0.32];                        // coffee table moved right (Mom puts the tin there at the end)
const TIN_TBL = [TBL[0] + 0.18, TBL_H, TBL[1] - 0.02];
const NOSE = [0, -0.005, 0.135];                                    // star on Pepper's nose (puppy head space)

// ---- beats: timing, lines, sound, music. The action lives in scene.tracks + base(); act() only for hand-built moments.
const B = (id, o) => ({ id, ...o });
export const beats = [
  // Frame 1: Dottie folding a star, cheeks full, Pepper asleep. Bean (off, by the shelf): "Dottie! Mom's SECRET candy?!"
  B('hook', { line: 'L01', pad: [0.0, 0.1], music: 'sneak', sfx: [{ at: 0.05, name: 'squeak', gain: 0.18 }, { at: 0.35, name: 'slide', gain: 0.25 }, { at: 1.25, name: 'chomp', gain: 0.3 }] }),
  // "Shh. The DOG ate it."  finger to lips, then a star on Pepper's nose
  B('shh', { line: 'L02', pad: [0.05, 0.15], sfx: [{ at: 0.2, name: 'chomp', gain: 0.3 }, { at: 0.55, name: 'chomp', gain: 0.25 }, { at: 'w:dog', name: 'slide', gain: 0.3 }, { at: 'w:dog+0.25', name: 'sparkle', gain: 0.2 }] }),
  // more stars round his paws, one more candy; Mom's steps in the hall
  B('plant', { dur: 1.7, sfx: [{ at: 0.1, name: 'slide', gain: 0.25 }, { at: 0.45, name: 'slide', gain: 0.22 }, { at: 0.75, name: 'chomp', gain: 0.3 }, { at: 0.9, name: 'step', gain: 0.35 }, { at: 1.25, name: 'step', gain: 0.4 }, { at: 1.6, name: 'step', gain: 0.45 }] }),
  // Mom (in the door): "Who opened my Christmas CANDY?!"
  B('mom', { line: 'L03', pad: [0.15, 0.2], music: 'stop', sfx: [{ at: 0.0, name: 'creak', gain: 0.45 }, { at: 'w:candy', name: 'sting', gain: 0.3 }] }),
  // Dottie jumps up, points: "PEPPER did! I SAW him!"
  B('point', { line: 'L04', pad: [0.1, 0.1], music: 'bells', sfx: [{ at: 0.0, name: 'whoosh', gain: 0.3 }, { at: 'w:pepper', name: 'boing', gain: 0.25 }] }),
  // Pepper wakes: head up, blinks, a star stuck on his nose
  B('wake', { dur: 1.4, sfx: [{ at: 0.25, name: 'tick', gain: 0.2 }, { at: 0.7, name: 'blip', gain: 0.18 }] }),
  // Mom: "Pepper! BAD dog! No TREATS!"
  B('bad', { line: 'L05', pad: [0.05, 0.15], music: 'stop', sfx: [{ at: 'w:bad', name: 'sting', gain: 0.35 }] }),
  // the sad dog: ears down, chin on his paws, puppy eyes, a whimper (music out)
  B('sad', { dur: 2.0, sfx: [{ at: 0.25, name: 'file', file: '../sp02/audio/sfx/whimper.mp3', gain: 0.9, peak: 0.9 }] }),
  B('didnt', { line: 'L06', pad: [0.05, 0.15] }),
  // Dottie's fake tears, peek through the fingers
  B('lie', { line: 'L07', pad: [0.05, 0.15], music: 'bells', sfx: [{ at: 'w:love', name: 'sparkle', gain: 0.2 }] }),
  // "Good boy." pat pat (Mom has turned away and bends for a wrapper); Pepper side-eyes her
  B('good', { line: 'L08', pad: [0.05, 0.45], sfx: [{ at: 'w:good', name: 'squish', gain: 0.25 }, { at: 'w:boy', name: 'squish', gain: 0.25 }] }),
  // [REHOOK] Mom holds up a wrapper: "Hmm. Every wrapper is a little STAR?"
  B('star', { line: 'L09', pad: [0.1, 0.2], music: 'stop', sfx: [{ at: 'w:star', name: 'sting', gain: 0.45 }, { at: 'w:star+0.05', name: 'shimmer', gain: 0.3 }] }),
  // the trap: "Wow. Pepper must be a GENIUS."
  B('genius', { line: 'L10', pad: [0.05, 0.15], music: 'sneak', sfx: [{ at: 'w:genius', name: 'sparkle', gain: 0.25 }] }),
  // Dottie can't stand it: "A GENIUS?! I'M the star-folding CHAMPION!"
  B('champ', { line: 'L11', pad: [0.05, 0.2], sfx: [{ at: 'w:genius', name: 'boing', gain: 0.25 }, { at: 'w:champion', name: 'ding', gain: 0.35 }, { at: 'w:champion+0.1', name: 'shimmer', gain: 0.3 }] }),
  B('oops', { line: 'L12', pad: [0.25, 0.25], music: 'stop', sfx: [{ at: 0.0, name: 'freeze', gain: 0.3 }] }),
  B('busted', { line: 'L13', pad: [0.05, 0.15], music: 'finale', sfx: [{ at: 'w:busted', name: 'boing', gain: 0.35 }] }),
  // Mom takes the tin: "Dottie. NO candy till Christmas."
  B('nocandy', { line: 'L14', pad: [0.05, 0.15], sfx: [{ at: 'w:candy', name: 'rattle', gain: 0.3 }] }),
  // "Pepper? TWO treats."  happy dog: up, spin, bark
  B('treats', { line: 'L15', pad: [0.05, 0.75], sfx: [{ at: 'w:two', name: 'pop', gain: 0.3 }, { at: 'w:treats+0.45', name: 'file', file: '../sp02/audio/sfx/barkB.wav', gain: 1.1, peak: 0.95 }] }),
  // Bean: "Follow for more!"  behind him Dottie's hand creeps to the tin (loops to frame 1)
  B('follow', { line: 'L16', pad: [0.05, 1.25], sfx: [{ at: -0.6, name: 'squeak', gain: 0.2 }] }),
];

// ---- poses
const SIT_FLOOR = { legL: 84, legR: 84, kneeL: 8, kneeR: 8, lift: -0.255, torso: [10, 0, 0] };         // on the rug, legs forward
const fold = ({ t }) => ({ ...SIT_FLOOR, head: [-16, 0, 0], armL: [52 + 4 * sin(t * 9), -18, 0], elbowL: 70 + 8 * sin(t * 9), armR: [54 - 4 * sin(t * 9 + 1), -18, 0], elbowR: 72 + 8 * sin(t * 9 + 1) });
const SOB = ({ t }) => ({ armL: [66, -16, 0], elbowL: 100, armR: [66, -16, 0], elbowR: 100, head: [-8 + 4 * sin(t * 9), 0, 0], torso: [8 + 3 * sin(t * 9), 0, 0] });
const PEEK = { armL: [66, -16, 0], elbowL: 100, armR: [40, 10, 0], elbowR: 70, head: [-4, -10, 0], torso: [6, 0, 0] };
const PROUD = { armL: [-6, 30, 0], elbowL: 95, armR: [60, -20, 0], elbowR: 110, torso: [-8, 0, 0], head: [10, 0, 0] };          // hand on chest, chin up
const CHAMP = ({ t }) => ({ armL: [165, 18, 0], elbowL: 10, armR: [165, 18, 0], elbowR: 10, torso: [-6, 0, 0], head: [12, 0, 0], lift: 0.03 * Math.abs(sin(t * 7)) });
const OOPS = { armL: [62, -22, 0], elbowL: 125, armR: [62, -22, 0], elbowR: 125, head: [-6, 0, 0], torso: [4, 0, 0] };            // both hands over the mouth
const PATTING = ({ t }) => ({ torso: [42, 0, 0], kneeL: 50, kneeR: 50, legL: 30, legR: 30, lift: -0.06, armR: [72 + 10 * Math.max(0, sin(t * 7)), 4, 0], elbowR: 10, armL: [-6, 18, 0], elbowL: 20, head: [-12, 0, 0] });
const JUMP = ({ t }) => ({ armR: [150, 10, 0], elbowR: 10, armL: [150, -10, 0], elbowL: 10, lift: 0.06 * Math.abs(sin(t * 8)) });
const MOM_POINT = { armR: [82, 4, 0], elbowR: 8, armL: [-6, 34, 0], elbowL: 95 };
const MOM_HOLD = { armR: [72, -20, 0], elbowR: 25, armL: [-6, 30, 0], elbowL: 30, head: [-6, 0, 0] };                       // holds a wrapper up to look at
const MOM_BEND = { torso: [48, 0, 0], kneeL: 30, kneeR: 30, legL: 22, legR: 22, lift: -0.04, armR: [80, 0, 0], elbowR: 10 };
const MOM_TIN = { armL: [28, -8, 0], elbowL: 25, armR: [28, -8, 0], elbowR: 25 };                                       // carries the tin in both hands
const MOM_TREAT = { torso: [34, 0, 0], kneeL: 40, kneeR: 40, legL: 26, legR: 26, lift: -0.06, armR: [78, -4, 0], elbowR: 14, armL: [-6, 24, 0], elbowL: 30 };

// ---- camera helpers: a two-shot of two floor marks seen from world azimuth az (0 = from +z, the viewer's side), sized to fit both
const TWO = (A, B, az, { fov = 50, h = 0.95, lookY = 0.6, pad = 0.3, focus = null } = {}) => {
  const r = az * PI / 180, mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], span = Math.abs((B[0] - A[0]) * Math.cos(r) - (B[1] - A[1]) * Math.sin(r));
  const halfW = span / 2 + pad; let d = halfW / (Math.tan(fov * PI / 360) * 9 / 16);
  // stay inside the room (walls at +-2.38): pull the camera in and widen the lens instead
  const lim = 2.1, sx = Math.sin(r), sz = Math.cos(r);
  const dMax = Math.min(sx > 1e-3 ? (lim - mid[0]) / sx : sx < -1e-3 ? (-lim - mid[0]) / sx : 99, sz > 1e-3 ? (lim - mid[1]) / sz : sz < -1e-3 ? (-lim - mid[1]) / sz : 99);
  if (d > dMax) { d = dMax; fov = Math.min(72, 2 * Math.atan(halfW / d * 16 / 9) * 180 / PI); }
  return cam.F([mid[0] + sx * d, h, mid[1] + sz * d], [mid[0], lookY, mid[1]], { fov, focus });
};
// Pepper's face from the front (dAz: degrees off his facing), nose at about 0.17 m
const DOG = (dist, dAz = 0, h = 0.38, fov = 38, face = PF) => {
  const f = face * PI / 180, N = [PB[0] + 0.22 * Math.sin(f), PB[1] + 0.22 * Math.cos(f)], r = (face + dAz) * PI / 180;
  return cam.F([N[0] + Math.sin(r) * dist, h, N[1] + Math.cos(r) * dist], [N[0], 0.17, N[1]], { fov, focus: [N[0], 0.17, N[1]] });
};

// ---- tracks: everyone on the video clock
export const scene = {
  tracks: {
    dottie: [
      { t: 0, at: D_SIT, face: 22, pose: fold, look: [0.0, 0.25, -0.86], expr: { eyes: 'half', brows: 'raised', mouth: 'chew' } },
      { t: 'w:hook:dottie+0.1', look: 'bean', expr: { eyes: 'wide', brows: 'raised', mouth: 'chew' } },
      { t: 'b:shh', look: 'bean', pose: { ...SIT_FLOOR, armR: [96, -24, 0], elbowR: 128, armL: [40, -10, 0], elbowL: 60, head: [0, 0, 0] }, blend: 0.3, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      // the star onto Pepper's nose (left hand reaches toward the bed)
      { t: 'w:shh:the-0.2', face: 40, turn: 0.4, look: 'pepper', pose: { ...SIT_FLOOR, torso: [22, -10, 0], armL: [72, -6, 0], elbowL: 14, armR: [-6, 14, 0], elbowR: 20 }, blend: 0.35, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:plant+0.15', pose: ({ t }) => ({ ...SIT_FLOOR, torso: [24, -12, 0], armL: [60 + 14 * Math.max(0, sin(t * 8)), -4, 0], elbowL: 20, armR: [62, -10, 0], elbowR: 100 + 20 * Math.max(0, sin(t * 6)) }), blend: 0.3 },
      { t: 'b:mom', face: 10, turn: 0.35, look: [-1.6, 1.4, 0.9], pose: { ...SIT_FLOOR, armL: [20, -10, 0], elbowL: 40, armR: [20, -10, 0], elbowR: 40 }, blend: 0.25, expr: { eyes: 'shock', brows: 'raised', mouth: 'o', sweat: true } },
      // up and pointing at Pepper
      { t: 'w:point:pepper', at: D_UP, snap: false, leave: 'b:point', speed: 1.2, face: faceTo(D_UP, PB), turn: 0.25, look: 'mom', pose: { armL: [82, 4, 0], elbowL: 6, armR: [-4, 14, 0], elbowR: 18 }, blend: 0.3, expr: { eyes: 'wide', brows: 'worried', mouth: 'o' } },
      { t: 'w:point:i', face: faceTo(D_UP, M1), turn: 0.3, look: 'mom', pose: { armL: [-4, 14, 0], elbowL: 18, armR: [60, 6, 0], elbowR: 70 } },
      { t: 'b:wake', look: 'pepper', pose: { armL: [82, 4, 0], elbowL: 6, armR: [-4, 14, 0], elbowR: 18 }, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:bad+0.2', face: faceTo(D_UP, M1), look: 'mom', pose: { armL: [-6, 24, 0], elbowL: 30, armR: [-6, 24, 0], elbowR: 30, head: [0, 0, 8] }, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      { t: 'b:didnt+0.1', look: 'bean', expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      // fake tears, then the peek
      { t: 'b:lie', look: 'mom', pose: SOB, blend: 0.25, expr: { eyes: 'closed', brows: 'sad', mouth: 'frown' } },
      { t: 'w:lie:i+0.1', pose: PEEK, blend: 0.25, expr: { eyes: 'half', brows: 'sad', mouth: 'frown' } },
      // "Good boy." crouch + pat (Mom has turned away)
      { t: 'b:good+0.25', at: GOOD, leave: 'e:lie-0.55', speed: 0.9, face: faceTo(GOOD, [0.24, -0.85]), look: 'pepper', pose: PATTING, blend: 0.3, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'e:good-0.1', at: D_UP, leave: 'e:good-0.55', speed: 1.0, face: faceTo(D_UP, M1), look: 'mom', pose: {}, blend: 0.35, expr: { eyes: 'open', brows: 'neutral', mouth: 'smile' } },
      { t: 'w:star:star', expr: { eyes: 'wide', brows: 'worried', mouth: 'flat', sweat: true } },
      { t: 'w:genius:genius', pose: { armL: [-6, 34, 0], elbowL: 95, armR: [-6, 34, 0], elbowR: 95 }, blend: 0.2, expr: { eyes: 'angry', brows: 'angry', mouth: 'frown' } },
      { t: 'b:champ', pose: PROUD, blend: 0.2, expr: { eyes: 'angry', brows: 'angry', mouth: 'scream' } },
      { t: 'w:champ:champion', pose: CHAMP, blend: 0.18, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'b:oops+0.1', pose: OOPS, blend: 0.18, expr: { eyes: 'shock', brows: 'worried', mouth: 'flat', sweat: true } },
      { t: 'b:busted+0.1', look: 'bean', pose: {}, blend: 0.4, expr: { eyes: 'sad', brows: 'worried', mouth: 'frown', sweat: true } },
      { t: 'w:nocandy:no', look: 'mom', pose: ({ t }) => ({ armL: [-10, 14, 0], elbowL: 10, armR: [-10, 14, 0], elbowR: 10, head: [-14, 0, 0], torso: [6, 0, 0] }), blend: 0.4, expr: { eyes: 'sad', brows: 'sad', mouth: 'frown' } },
      // the loop: she tiptoes to the table and reaches for the tin
      { t: 'e:treats', at: D_END, via: [[0.1, -1.4], [0.85, -1.38], [1.35, -0.75]], leave: 'b:treats', gait: 'tiptoe', speed: 0.8, face: 0, look: [TIN_TBL[0], TIN_TBL[1], TIN_TBL[2]], pose: { armL: [-6, 18, 0], elbowL: 20, armR: [30, 0, 0], elbowR: 40 }, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'e:follow-0.25', pose: { armL: [-6, 18, 0], elbowL: 20, armR: [72, -8, 0], elbowR: 20, torso: [16, 0, 0] }, blend: 0.9, poseAt: 'b:follow+0.2' },
    ],
    bean: [
      { t: 0, at: B0, face: -110, look: 'dottie', pose: { armL: [-4, 12, 0], elbowL: 18, armR: [-4, 12, 0], elbowR: 18 }, expr: { eyes: 'shock', brows: 'raised', mouth: 'o' } },
      { t: 'w:hook:moms', look: 'dottie', pose: { armL: [60, 30, 0], elbowL: 40, armR: [60, 30, 0], elbowR: 40 }, blend: 0.25 },
      { t: 'b:shh+0.6', at: B1, leave: 'e:hook-0.4', speed: 0.9, face: faceTo(B1, D_SIT), look: 'dottie', pose: { armL: [40, 20, 0], elbowL: 40, armR: [40, 20, 0], elbowR: 40 }, expr: { eyes: 'wide', brows: 'worried', mouth: 'o' } },
      { t: 'b:plant+0.2', look: 'pepper', pose: { armL: [-6, 18, 0], elbowL: 20, armR: [60, 30, 0], elbowR: 40 }, expr: { eyes: 'open', brows: 'worried', mouth: 'frown' } },
      { t: 'b:mom+0.1', face: faceTo(B1, M1), turn: 0.4, look: 'mom', pose: {}, expr: { eyes: 'wide', brows: 'raised', mouth: 'o' } },
      { t: 'b:wake+0.2', look: 'pepper', expr: { eyes: 'sad', brows: 'worried', mouth: 'frown' } },
      { t: 'b:bad+0.3', look: 'mom', expr: { eyes: 'shock', brows: 'worried', mouth: 'o' } },
      { t: 'b:sad+0.4', look: 'pepper', expr: { eyes: 'sad', brows: 'sad', mouth: 'frown' } },
      { t: 'b:didnt', face: faceTo(B1, M1), look: 'mom', pose: { armL: [-20, 30, 0], elbowL: 10, armR: [-20, 30, 0], elbowR: 10, torso: [8, 0, 0] }, blend: 0.2, expr: { eyes: 'angry', brows: 'angry', mouth: 'scream' } },
      { t: 'b:lie+0.2', look: 'dottie', pose: { armL: [42, -30, 0], elbowL: 80, armR: [42, -30, 0], elbowR: 80 }, expr: { eyes: 'half', brows: 'angry', mouth: 'frown' } },
      { t: 'w:star:star', look: 'mom', pose: {}, expr: { eyes: 'wide', brows: 'raised', mouth: 'o' } },
      { t: 'w:champ:champion+0.3', look: 'dottie', expr: { eyes: 'wide', brows: 'raised', mouth: 'grin' } },
      { t: 'b:busted', face: faceTo(B1, D_UP), look: 'dottie', pose: JUMP, blend: 0.15, expr: { eyes: 'happy', brows: 'raised', mouth: 'scream' } },
      { t: 'e:busted+0.2', pose: { armR: [82, 4, 0], elbowR: 8, armL: [-6, 34, 0], elbowL: 95 }, blend: 0.3, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'b:treats+0.3', look: 'pepper', pose: {}, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      // "Follow for more!" to the camera
      { t: 'b:follow+0.1', at: B_END, via: [[0.45, -0.3], [0.5, 0.7]], leave: 'b:treats-0.6', speed: 1.0, face: 8, turn: 0.3, look: null, pose: POSES.wave, blend: 0.3, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'b:follow+0.2', pose: POSES.wave, blend: 0.3 },
    ],
    mom: [
      { t: 0, at: MDOOR, face: 100, hide: true },
      { t: 'b:mom', hide: false },
      { t: 'b:point-0.2', at: M1, via: [[-1.05, 0.05]], leave: 'b:mom-0.3', speed: 1.1, face: faceTo(M1, D_SIT), look: 'dottie', pose: POSES.hips, expr: { eyes: 'half', brows: 'angry', mouth: 'frown' } },
      { t: 'w:point:pepper+0.2', face: faceTo(M1, PB), look: 'pepper', expr: { eyes: 'angry', brows: 'angry', mouth: 'frown' } },
      { t: 'w:bad:pepper', pose: MOM_POINT, blend: 0.2, expr: { eyes: 'angry', brows: 'angry', mouth: 'scream' } },
      { t: 'b:sad', pose: POSES.hips, blend: 0.4, expr: { eyes: 'half', brows: 'angry', mouth: 'frown' } },
      { t: 'b:didnt+0.2', look: 'bean', expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      { t: 'b:lie+0.3', look: 'dottie', pose: {}, expr: { eyes: 'open', brows: 'worried', mouth: 'flat' } },
      // turns away and bends for a wrapper on the floor (so she misses the gloat)
      { t: 'b:good+0.1', face: faceTo(M1, [-0.75, -0.62]) - 30, turn: 0.45, look: [-0.75, 0.05, -0.62], pose: MOM_BEND, blend: 0.45, expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      { t: 'b:star', face: faceTo(M1, D_UP), turn: 0.45, look: [-0.75, 1.55, -0.15], pose: MOM_HOLD, blend: 0.45, expr: { eyes: 'squint', brows: 'skeptic', mouth: 'flat' } },
      { t: 'w:star:star+0.2', look: 'dottie', expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:genius', look: 'dottie', pose: { ...POSES.hips, head: [4, 0, 10] }, blend: 0.4, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:oops', pose: POSES.hips, blend: 0.3, expr: { eyes: 'half', brows: 'skeptic', mouth: 'smirk' } },
      // takes the tin (from the floor), turns to Dottie
      { t: 'b:busted+0.95', at: M_TIN, leave: 'b:busted+0.0', speed: 0.8, face: faceTo(M_TIN, TIN), look: [TIN[0], 0.1, TIN[1]], pose: MOM_BEND, blend: 0.35, expr: { eyes: 'half', brows: 'angry', mouth: 'frown' } },
      { t: 'w:nocandy:dottie-0.1', face: faceTo(M_TIN, D_UP), turn: 0.35, look: 'dottie', pose: MOM_TIN, blend: 0.35, expr: { eyes: 'angry', brows: 'angry', mouth: 'frown' } },
      // to the dog with a treat
      { t: 'b:treats+0.35', at: M_TREAT, leave: 'e:nocandy-0.6', speed: 0.9, face: faceTo(M_TREAT, [0.24, -0.85]), look: 'pepper', pose: MOM_TREAT, blend: 0.4, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      // puts the tin on the table, stands back (the loop's setup)
      { t: 'b:follow+1.0', at: M_TBL, via: [[1.85, -0.3]], leave: 'w:treats:treats+0.4', speed: 1.1, face: -90, look: [TIN_TBL[0], TIN_TBL[1], TIN_TBL[2]], pose: { armL: [40, -14, 0], elbowL: 40, armR: [40, -14, 0], elbowR: 40 }, blend: 0.35, expr: { eyes: 'open', brows: 'neutral', mouth: 'smile' } },
      { t: 'b:follow+1.5', face: -49, turn: 0.6, look: 'pepper', pose: {}, blend: 0.4 },
    ],
    // Pepper: pose fields are animPup state (+ eyes 0..1 open, droop 0..1 sad ears, glare 0..1 side-eye), blended between keys
    pepper: [
      { t: 0, at: PB, face: PF, pose: { lie: 1, wag: 0, eyes: 0, droop: 0.2, sleep: 1 } },
      { t: 'w:point:pepper+0.3', pose: { lie: 1, wag: 0, eyes: 0.15, droop: 0.2, sleep: 0.6 }, blend: 0.3 },
      { t: 'b:wake+0.1', pose: { lie: 0.75, wag: 0.2, eyes: 1, ears: 0.6, pitch: -14, tilt: 18, droop: 0 }, blend: 0.35 },
      { t: 'b:wake+0.8', face: PF - 12, turn: 0.4, pose: { lie: 0.75, wag: 0.6, eyes: 1, ears: 0.8, pitch: -18, tilt: 8, droop: 0 }, blend: 0.3 },
      { t: 'w:bad:bad', pose: { lie: 1, wag: 0, eyes: 1, ears: 0, droop: 1, pitch: 8, tilt: 0, big: 1 }, blend: 0.35 },
      { t: 'b:sad+0.3', pose: { lie: 1, wag: 0, eyes: 1, droop: 1, pitch: 6, tilt: -6, big: 1 }, blend: 0.5 },
      { t: 'b:didnt+0.3', pose: { lie: 1, wag: 0, eyes: 1, droop: 1, pitch: 18, tilt: 0, big: 1, head: [0, 30] }, blend: 0.4 },
      // "Good boy." -> side-eye
      { t: 'w:good:boy+0.1', pose: { lie: 1, wag: 0, eyes: 0.5, glare: 1, droop: 0.5, pitch: 6, head: [0, -25] }, blend: 0.3 },
      { t: 'b:star+0.4', pose: { lie: 0.8, wag: 0, eyes: 1, droop: 0.3, ears: 0.3, pitch: -10, tilt: 14 }, blend: 0.4 },
      { t: 'w:genius:genius', face: PF - 10, turn: 0.5, pose: { lie: 0.6, wag: 0.8, eyes: 1, ears: 0.8, pitch: -16, tilt: 10, droop: 0 }, blend: 0.4 },
      { t: 'w:busted:busted', pose: { sit: 1, wag: 1.4, eyes: 1, ears: 1, excite: 0.6, tongue: 1, pitch: -12 }, blend: 0.3 },
      { t: 'w:treats:two', face: faceTo(PB, M_TREAT), turn: 0.35, pose: { beg: 1, wag: 2, eyes: 1, ears: 1, excite: 1, tongue: 1, pitch: -20 }, blend: 0.3 },
      { t: 'w:treats:treats+0.35', pose: { sit: 1, wag: 2, eyes: 1, ears: 1, excite: 1, carry: 1, pitch: -6 }, blend: 0.25 },
      // trots to Bean for the CTA, sits beside him wagging
      { t: 'b:follow+1.6', at: P_END, via: [[0.3, 0.45], [0.5, 1.5], [0.95, 1.45]], leave: 'w:treats:treats+0.45', speed: 1.2, face: -15, pose: { sit: 1, wag: 2, eyes: 1, ears: 0.8, excite: 0.8, carry: 1 } },
    ],
  },

  camera: [
    cam.seg('room', 0, 'end', cam.take(
      // frame 1: low on Dottie (cheeks full, folding a star) + the open tin + Pepper asleep: the whole premise in one picture
      TWO(D_SIT, PB, 18, { fov: 48, h: 0.75, lookY: 0.38, pad: 0.24, focus: 'dottie' }), [
        { move: 'push', to: TWO(D_SIT, PB, 18, { fov: 46, h: 0.72, lookY: 0.38, pad: 0.14, focus: 'dottie' }), at: 0, dur: 1.8, ease: 'out', subject: ['dottie'] },
        // Bean, shocked, by the couch
        { move: 'handover', to: cam.near('bean', { dist: 1.35, az: -35, h: 0.08, up: -0.04, fov: 42 }), at: 'w:hook:candy-0.15', dur: 1.6, subject: ['bean'] },
        // back to Dottie + Pepper (under the "Shh" close-up)
        { move: 'handover', to: TWO(D_SIT, PB, 18, { fov: 46, h: 0.72, lookY: 0.38, pad: 0.14, focus: 'dottie' }), at: 'w:shh:shh-0.05', dur: 1.2, subject: ['dottie'] },
        // the stars round Pepper
        { move: 'push', to: TWO(D_SIT, PB, 18, { fov: 46, h: 0.7, lookY: 0.35, pad: 0.1, focus: 'dottie' }), at: 'b:plant', dur: 1.0, ease: 'io', subject: ['dottie'] },
        // Mom in the door: the camera turns with her as she walks in
        { move: 'handover', to: cam.F([0.55, 1.15, 0.55], 'mom', { fov: 52 }), at: 'b:mom', dur: 1.9, subject: 'mom' },
        // the accusation: Mom left, Dottie pointing, Pepper right
        { move: 'handover', to: TWO(M1, PB, 25, { fov: 52, h: 1.15, lookY: 0.62, pad: 0.4, focus: 'dottie' }), at: 'b:point', dur: 1.4, subject: ['dottie', 'mom'] },
        { move: 'handover', to: cam.near('mom', { dist: 1.75, az: 75, h: 0.0, up: -0.12, fov: 46 }), at: 'b:bad-0.1', dur: 1.3, subject: ['mom'] },
        // Bean protests
        { move: 'handover', to: cam.near('bean', { dist: 1.25, az: -40, h: 0.08, up: -0.05, fov: 42 }), at: 'b:sad+0.15', dur: 1.7, subject: ['bean'] },
        // Dottie's fake tears, Mom listening
        { move: 'handover', to: TWO(M1, D_UP, 20, { fov: 46, h: 1.05, lookY: 0.75, pad: 0.25, focus: 'dottie' }), at: 'b:lie', dur: 1.0, subject: ['dottie', 'mom'] },
        // "Good boy." low by the dog bed
        { move: 'handover', to: TWO(GOOD, PB, 25, { fov: 48, h: 0.75, lookY: 0.4, pad: 0.25, focus: 'dottie' }), at: 'e:lie-0.3', dur: 1.0, subject: ['dottie'] },
        // [REHOOK] Mom holds up a wrapper
        { move: 'handover', to: cam.near('mom', { dist: 1.6, az: 80, h: 0.0, up: -0.05, fov: 46 }), at: 'b:star', dur: 1.75, subject: ['mom'] },
        { move: 'push', to: cam.near('mom', { dist: 1.45, az: 75, h: -0.02, up: -0.08, fov: 44 }), at: 'b:star+2.3', dur: 1.0, ease: 'io', subject: ['mom'] },
        // the trap
        { move: 'handover', to: cam.near('dottie', { dist: 1.7, az: -15, h: 0.15, up: 0.08, fov: 46 }), at: 'b:champ-0.2', dur: 1.75, subject: ['dottie'] },
        // BUSTED: Bean jumps, Dottie caught, Pepper between them
        // (under the reverse angle) to the treat: Mom and Pepper in profile
        { move: 'handover', to: cam.F([1.35, 1.2, 0.25], [0.2, 0.68, -0.75], { fov: 52, focus: 'mom' }), at: 'b:nocandy+0.5', dur: 1.5, subject: ['mom'] },
        // Mom takes the tin: the reverse angle from behind the tree
        // the CTA: Bean front, Pepper with his treat, Dottie sneaking to the tin behind them
        { move: 'handover', to: cam.F([0.95, 0.88, 2.15], [1.0, 0.48, 0.3], { fov: 56, focus: 'bean' }), at: 'b:follow-0.7', dur: 1.65, subject: ['bean'] },
      ]),
    ),
    // inserts (hard cut-ins; the take keeps running underneath)
    cam.insert('w:shh:shh-0.1', 1.0, null, { frame: cam.F([0.5, 0.66, -0.3], [-0.27, 0.6, -0.96], { fov: 40, focus: 'dottie' }), to: cam.F([0.42, 0.65, -0.37], [-0.27, 0.6, -0.96], { fov: 40, focus: 'dottie' }) }),
    cam.insert('w:shh:dog-0.05', 1.2, null, { frame: DOG(0.78, 10), to: DOG(0.68, 10, 0.36) }),
    cam.insert('w:mom:christmas-0.05', 1.0, null, { frame: cam.near('mom', { dist: 1.1, az: 172, h: 0.04, up: -0.03, fov: 40 }) }),
    cam.insert('b:wake', 1.4, null, { frame: DOG(0.82, 0, 0.4), to: DOG(0.72, 5, 0.38) }),
    cam.insert('b:sad+0.1', 1.85, null, { frame: DOG(0.66, 10, 0.24, 36, PF - 12), to: DOG(0.58, 10, 0.22, 34, PF - 12) }),
    cam.insert('w:lie:i+0.05', 1.0, null, { frame: cam.near('dottie', { dist: 1.0, az: -20, h: 0.08, up: 0, fov: 40 }) }),
    cam.insert('w:good:boy+0.05', 1.15, null, { frame: DOG(0.72, 15, 0.26, 38, PF - 12) }),
    cam.insert('w:genius:genius-0.05', 0.9, null, { frame: cam.near('dottie', { dist: 1.0, az: -15, h: 0.06, up: 0, fov: 40 }) }),
    cam.insert('b:oops+0.15', 1.0, null, { frame: cam.near('dottie', { dist: 1.2, az: 10, h: 0.04, up: 0, fov: 40 }), to: cam.near('dottie', { dist: 1.05, az: 10, h: 0.04, up: 0, fov: 40 }) }),
    // Mom takes the tin: the reverse angle from behind the tree (a cut, not a whip)
    cam.insert('b:busted', 1.85, null, { frame: cam.near('bean', { dist: 1.45, az: -40, h: 0.12, up: 0.08, fov: 44 }) }),
    cam.insert('b:busted+1.85', 2.2, null, { frame: cam.near('mom', { dist: 1.75, az: 140, h: 0.15, up: -0.16, fov: 46 }), to: cam.near('mom', { dist: 1.62, az: 140, h: 0.14, up: -0.15, fov: 44 }) }),
    cam.insert('w:treats:two', 1.4, null, { frame: cam.F([0.1, 0.55, -0.1], [0.3, 0.32, -0.85], { fov: 44, focus: [0.3, 0.32, -0.85] }), to: cam.F([0.12, 0.53, -0.2], [0.3, 0.32, -0.85], { fov: 42, focus: [0.3, 0.32, -0.85] }) }),
  ],
};

// ---- props built in code (setup runs once)
const RED = '#c8102e', GOLD = '#f2c14e', GREEN = '#1f8a4c';
const FOIL = ['#e23b3b', '#2fb35a', '#f2c14e', '#3b8fe2', '#e23bb0', '#f2c14e'];
function starGeo(T3, r = 0.03, inner = 0.45) {
  const sh = new T3.Shape(); for (let i = 0; i < 10; i++) { const a = PI / 2 + i * PI / 5, rr = i % 2 ? r * inner : r; const x = cos(a) * rr, y = sin(a) * rr; i ? sh.lineTo(x, y) : sh.moveTo(x, y); } sh.closePath();
  return new T3.ExtrudeGeometry(sh, { depth: 0.003, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.002, bevelSegments: 1 });
}
function mkStar(s, col, parent, pos = [0, 0, 0], rot = [0, 0, 0], r = 0.03) {
  const T3 = s.THREE, m = new T3.Mesh(starGeo(T3, r), new T3.MeshStandardMaterial({ color: col, roughness: 0.22, metalness: 0.85, emissive: col, emissiveIntensity: 0.12 }));
  m.castShadow = true; m.position.set(...pos); m.rotation.set(...rot); parent.add(m);
  s.rest.set(m, { p: m.position.clone(), q: m.quaternion.clone(), s: m.scale.clone(), v: true }); return m;
}
function mkCandy(s, col, parent, pos = [0, 0, 0], rot = [0, 0, 0]) {          // a wrapped sweet: body + two twisted ends
  const g = s.prim('group', [], { parent, pos, rot });
  const b = s.prim('sphere', [0.018], { color: col, rough: 0.2, metal: 0.7, parent: g }); b.scale.set(1.35, 1, 1);
  for (const sx of [-1, 1]) { const e = s.prim('cyl', [0.002, 0.012, 0.018], { color: col, rough: 0.25, metal: 0.7, parent: g, pos: [sx * 0.032, 0, 0], rot: [0, 0, -sx * PI / 2] }); }
  return g;
}
function mkTin(s, parent, pos, { lid = false } = {}) {
  const g = s.prim('group', [], { parent, pos });
  s.prim('cyl', [0.13, 0.13, 0.1], { color: RED, rough: 0.28, metal: 0.55, parent: g, pos: [0, 0.05, 0] });
  for (const y of [0.012, 0.088]) s.prim('cyl', [0.133, 0.133, 0.012], { color: GOLD, rough: 0.25, metal: 0.85, parent: g, pos: [0, y, 0] });
  s.prim('cyl', [0.122, 0.122, 0.004], { color: '#5a0a12', rough: 0.6, parent: g, pos: [0, 0.098, 0] });           // the dark inside
  const lab = s.label(g, ['XMAS CANDY', 'HANDS OFF!'], { w: 0.2, h: 0.06, bg: '#fff4dc', color: '#b5121f', font: 'bold 150px "DejaVu Sans", sans-serif', px: 1024 });
  lab.position.set(0, 0.05, 0.1325); lab.material.roughness = 0.4;
  // curve the label a little by tilting two halves is overkill: a flat sticker on the front reads fine at 9:16
  if (lid) { const l = s.prim('group', [], { parent: g, pos: [0, 0.103, 0] }); s.prim('cyl', [0.137, 0.137, 0.014], { color: RED, rough: 0.28, metal: 0.55, parent: l });
    s.prim('cyl', [0.139, 0.139, 0.005], { color: GOLD, rough: 0.25, metal: 0.85, parent: l, pos: [0, -0.005, 0] }); }
  return g;
}
function mkTreat(s, parent, pos = [0, 0, 0], rot = [0, 0, 0]) {             // a dog biscuit bone
  const g = s.prim('group', [], { parent, pos, rot }), c = '#d9a25b';
  s.prim('cyl', [0.011, 0.011, 0.07], { color: c, rough: 0.8, parent: g, rot: [0, 0, PI / 2] });
  for (const x of [-0.037, 0.037]) for (const y of [-0.01, 0.01]) s.prim('sphere', [0.012], { color: c, rough: 0.8, parent: g, pos: [x, y, 0] });
  return g;
}
function gift(s, [w, h, d], col, rib, o = {}) {
  const g = s.prim('group', [], o);
  s.prim('box', [w, h, d], { color: col, rough: 0.55, parent: g });
  s.prim('box', [w * 1.03, h * 1.03, d * 0.17], { color: rib, rough: 0.4, parent: g });
  s.prim('box', [w * 0.17, h * 1.03, d * 1.03], { color: rib, rough: 0.4, parent: g });
  const b = Math.min(w, d) * 0.3;
  for (const sx of [-1, 1]) s.prim('box', [b, b * 0.42, b * 0.55], { color: rib, rough: 0.4, parent: g, pos: [sx * b * 0.5, h / 2 + b * 0.24, 0], rot: [0, 0, sx * 0.55] });
  s.prim('sphere', [b * 0.22], { color: rib, rough: 0.4, parent: g, pos: [0, h / 2 + b * 0.14, 0] });
  return g;
}

export function setup(s) {
  const T3 = s.THREE;
  // ---- Christmas tree in front of the window (EP09 recipe)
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
    const m = s.prim('sphere', [0.035], { color: col, emissive: col, ei: 3, pos: [x, 1.86 - 0.1 * sin(k / 14 * PI) + 0.035 * sin(k * 2.1), 2.36], cast: false }); s.twinkle.push({ m: m.material, ph: k * 0.9 });
    const c2 = cols[(k + 3) % cols.length], m2 = s.prim('sphere', [0.035], { color: c2, emissive: c2, ei: 3, pos: [x + 0.15, 1.24 - 0.12 * sin(k / 14 * PI), 2.36], cast: false }); s.twinkle.push({ m: m2.material, ph: k * 1.3 + 2 }); }
  gift(s, [0.34, 0.26, 0.3], '#2f9e58', '#e33b3b', { pos: [-1.0, 0.13, -1.78], rot: [0, 0.3, 0] });
  gift(s, [0.2, 0.14, 0.2], '#f2c230', '#e33b3b', { pos: [-0.98, 0.33, -1.78], rot: [0, -0.3, 0] });
  gift(s, [0.26, 0.22, 0.24], '#ff7fb8', '#ffffff', { pos: [0.05, 0.11, -1.62], rot: [0, -0.25, 0] });
  gift(s, [0.2, 0.16, 0.2], '#3f6fe0', '#e8eef5', { pos: [-0.72, 0.08, -1.45], rot: [0, 0.4, 0] });

  // ---- the coffee table, moved to the right (room.glb parts; re-placed every frame in base)
  s.tbl = ['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3'].map(n => s.obj(n)).filter(Boolean).map(o => ({ o, p: o.position.clone() }));

  // ---- Mom's candy tin on the rug (open, lid leaning on it), the candies inside, and the same tin on the table at the end
  s.tin = mkTin(s, s.scene, [TIN[0], 0.012, TIN[1]]); s.tin.rotation.y = rad(18);
  s.lid = s.prim('group', [], { pos: [TIN[0] - 0.2, 0.07, TIN[1] - 0.05], rot: [rad(-8), rad(30), rad(72)] });
  s.prim('cyl', [0.137, 0.137, 0.014], { color: RED, rough: 0.28, metal: 0.55, parent: s.lid });
  s.prim('cyl', [0.139, 0.139, 0.005], { color: GOLD, rough: 0.25, metal: 0.85, parent: s.lid, pos: [0, -0.005, 0] });
  const lidLab = s.label(s.lid, ['NO PEEKING!'], { w: 0.17, h: 0.05, bg: null, color: '#ffe9a6', font: 'bold 150px "DejaVu Sans", sans-serif', px: 1024 });
  lidLab.rotation.x = -PI / 2; lidLab.position.set(0, 0.0081, 0);
  s.candiesIn = [];
  for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.03 + 0.06 * rnd(i + 3);
    s.candiesIn.push(mkCandy(s, FOIL[i % FOIL.length], s.tin, [cos(a) * r, 0.1 + 0.012 * (i % 2), sin(a) * r], [0, a, 0.2 * rnd(i)])); }
  s.tinMom = mkTin(s, s.scene, [0, 0, 0], { lid: true });              // carried by Mom, then on the table
  s.tinTbl = mkTin(s, s.scene, TIN_TBL, { lid: true }); s.tinTbl.rotation.y = rad(-30);

  // ---- Pepper: the library puppy, recoloured black and white (not Waffles), a bit bigger; his bed
  const P = s.lib.pup, n = k => P.getObjectByName(k);
  P.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); const m = o.material;
    if (m.name === 'pupfur') m.color.set('#2c2a30'); if (m.name === 'pupcream') m.color.set('#f6f2ea'); if (m.name === 'pupear') m.color.set('#1e1d22');
    if (m.name === 'pupcollar') m.color.set('#2f6fd6'); } });
  s.pep = { root: P, body: n('PuppyBody'), head: n('PuppyHead'), jaw: n('PuppyJaw'), tongue: n('PuppyTongue'), earL: n('PuppyEarL'), earR: n('PuppyEarR'),
    eyes: [n('PuppyEyeL'), n('PuppyEyeR')], tail: n('PuppyTail'), legs: { FL: n('PuppyLegFL'), FR: n('PuppyLegFR'), BL: n('PuppyLegBL'), BR: n('PuppyLegBR') } };
  s.pepEyeBalls = ['PuppyEyeBallL', 'PuppyEyeBallR'].map(n); s.pepShine = ['PuppyEyeShineL', 'PuppyEyeShineR'].map(n);
  // sleepy / side-eye lids: fur-coloured half spheres over each eye (scale y = how closed)
  s.pepLids = s.pep.eyes.map((e, i) => { const l = s.prim('sphere', [0.027], { color: '#2c2a30', rough: 1, parent: e.parent, pos: [e.position.x, e.position.y + 0.004, e.position.z + 0.004] }); l.scale.set(1.05, 0.05, 0.75); return l; });
  const bed = s.prim('group', [], { pos: [PB[0], 0, PB[1]] });
  const T = new T3.Mesh(new T3.TorusGeometry(0.2, 0.06, 14, 36), new T3.MeshStandardMaterial({ color: '#b8323a', roughness: 0.95 })); T.rotation.x = -PI / 2; T.position.y = 0.06; T.castShadow = T.receiveShadow = true; bed.add(T);
  s.prim('cyl', [0.2, 0.2, 0.05], { color: '#e9dcc6', rough: 1, parent: bed, pos: [0, 0.03, 0] });
  const tag = s.label(bed, ['PEPPER'], { w: 0.16, h: 0.045, bg: '#f6f2ea', color: '#2c2a30', font: 'bold 140px "DejaVu Sans", sans-serif', px: 1024 }); tag.position.set(0.0, 0.09, 0.262); tag.rotation.x = -0.25;

  // ---- star wrappers: on the rug round Pepper (they appear as Dottie places them), on his nose, in Dottie's hands, in Mom's hand
  s.floorStars = [[PB[0] - 0.2, PB[1] + 0.22, 0], [PB[0] + 0.12, PB[1] + 0.24, 1], [PB[0] + 0.24, PB[1] - 0.16, 2], [PB[0] - 0.24, PB[1] - 0.12, 3], [0.1, -1.12, 4], [-0.08, -0.72, 5], [-0.75, -0.62, 1]]
    .map(([x, z, i]) => mkStar(s, FOIL[i], s.scene, [x, 0.016, z], [-PI / 2, 0, rnd(i + 9) * 2], 0.028));
  s.noseStar = mkStar(s, FOIL[2], s.pep.head, NOSE, [0.15, 0, 0.3], 0.024);
  s.handStar = mkStar(s, FOIL[0], s.scene, [0, 0, 0], [0, 0, 0], 0.026); s.dottie.hold('star', s.handStar, false, 'R'); s.handStar.position.set(0, -0.2, 0.06); s.handStar.rotation.set(0, 0, 0);
  s.rest.set(s.handStar, { p: s.handStar.position.clone(), q: s.handStar.quaternion.clone(), s: s.handStar.scale.clone(), v: false });
  s.handFoil = s.prim('box', [0.05, 0.05, 0.002], { color: FOIL[0], rough: 0.25, metal: 0.85, parent: s.scene }); s.dottie.hold('foil', s.handFoil, false, 'L'); s.handFoil.position.set(0, -0.2, 0.06);
  s.rest.set(s.handFoil, { p: s.handFoil.position.clone(), q: s.handFoil.quaternion.clone(), s: s.handFoil.scale.clone(), v: false });
  s.momStar = mkStar(s, FOIL[2], s.scene, [0, 0, 0], [0, 0, 0], 0.032); s.mom.hold('star', s.momStar, false, 'R'); s.momStar.position.set(0, -0.2, 0.07); s.momStar.rotation.set(0, PI, 0);
  s.rest.set(s.momStar, { p: s.momStar.position.clone(), q: s.momStar.quaternion.clone(), s: s.momStar.scale.clone(), v: false });
  // a candy in Dottie's hand (she eats it bite by bite in the hook and in 'plant')
  s.candyHand = mkCandy(s, FOIL[1], s.scene); s.dottie.hold('candy', s.candyHand, false, 'R'); s.candyHand.position.set(0, -0.2, 0.05);
  s.rest.set(s.candyHand, { p: s.candyHand.position.clone(), q: s.candyHand.quaternion.clone(), s: s.candyHand.scale.clone(), v: false });
  // Mom carries the tin (both hands: parent to her right forearm, centred between the hands)
  s.mom.hold('tin', s.tinMom, false, 'L'); s.tinMom.position.set(0, -0.2, 0.1); s.tinMom.scale.setScalar(0.62);
  s.rest.set(s.tinMom, { p: s.tinMom.position.clone(), q: s.tinMom.quaternion.clone(), s: s.tinMom.scale.clone(), v: false });
  // dog treats: in Mom's hand, then in Pepper's mouth
  s.treatMom = mkTreat(s, s.scene); s.mom.hold('treat', s.treatMom, false, 'R'); s.treatMom.position.set(0, -0.21, 0.05);
  s.rest.set(s.treatMom, { p: s.treatMom.position.clone(), q: s.treatMom.quaternion.clone(), s: s.treatMom.scale.clone(), v: false });
  s.treatPep = mkTreat(s, s.pep.jaw, [0, -0.02, 0.07], [0, PI / 2, 0]);
  s.fx = makeFx(s, 200);
}

// ---- Pepper (animPup + lids, sad ears, big eyes)
function pepper(s, T) {
  const TR = s.tracks, W = TR.state('pepper', T), f = TR.floor('pepper', T), p = W.pose ?? {};
  const P = s.pep;
  animPup(P, T, { ...p, at: [W.x, W.y ?? 0, W.z], f: W.face, k: 1.15, mv: W.walking, dist: f.walk?.d ?? 0, seed: 2, ears: (p.ears ?? 0) - 1.6 * (p.droop ?? 0) });
  // sleeping: slow breathing, head resting low
  const sl = p.sleep ?? 0;
  if (sl > 0) { P.head.rotation.x += 0.35 * sl; P.body.position.y += sin(T * 2.1) * 0.004 * sl; }
  // eyes: open amount via the lids, side-eye via lids + pupils shifted, sad = bigger and shinier
  const open = sat(p.eyes ?? 1), gl = sat(p.glare ?? 0), big = sat(p.big ?? 0);
  const blinkK = T > 17.5 && T < 20.0 ? 1 : P.eyes[0].scale.y;   // no blink in the sad close-up (read as sleepy)                    // animPup's blink
  P.eyes.forEach((e, i) => { e.scale.set(1 + 0.18 * big, blinkK * (1 + 0.18 * big) * (open < 0.05 ? 0.08 : 1), 1 + 0.18 * big); });
  s.pepLids.forEach(l => { l.visible = open < 0.98 || gl > 0.02; l.scale.set(1.05, Math.max(0.05, lerp(1.0, 0.05, open) + 0.45 * gl), 0.75); });
  s.pepShine.forEach(m => { if (m) m.scale.setScalar(1 + 0.6 * big); });
  s.pepEyeBalls.forEach((m, i) => { if (m) m.position.x = (i ? 1 : -1) * 0 + gl * 0.008 * (i ? 1 : 1); });
  s.zz?.forEach?.(z => z.visible = false);
}

// ---- per-frame: the room, the props, the dog
export function base(s, c) {
  const T = c.T, tm = x => c.tm(x);
  for (const nm of ['Cake', 'CakePlate', 'CakeStandFoot', 'Crumbs', 'BlanketLump', 'BlanketPile', 'ToyBlock0', 'ToyBlock1', 'ToyBlock2', 'ToyBlockTop']) { const o = s.obj(nm); if (o) o.visible = false; }
  for (let i = 0; i < 8; i++) { const o = s.obj('CakeSlice' + i); if (o) o.visible = false; }
  for (const { o, p } of s.tbl) { o.visible = true; o.position.set(p.x + TBL[0] - 0.3, p.y, p.z + TBL[1] + 0.7); }
  s.setClock('8:15');
  // the door opens for Mom; the ceiling light stays off (cozy tree light), Mom's door spill
  s.setLights(0);
  s.setDoor(easeOut(seg(T, tm('b:mom-0.1'), tm('b:mom+0.4'))) * (1 - 0.6 * smooth(seg(T, tm('b:point'), tm('b:point+1.0')))));
  s.treeGlow.intensity = 1.6;
  for (const { m, ph } of s.twinkle) m.emissiveIntensity = 2.2 + 1.2 * sin(T * 2.2 + ph);
  // the tin: on the rug until Mom picks it up; on the table from the moment she sets it down
  const pick = tm('b:busted+1.3'), place = tm('b:follow+0.15');
  s.tin.visible = T < pick; s.lid.visible = T < pick;
  s.mom.hold('tin', null, T >= pick && T < place);
  s.tinTbl.visible = T >= place;
  // candies left in the tin (Dottie takes two more)
  const taken = (T > tm('b:plant+0.55') ? 1 : 0) + (T > tm('b:hook+0.15') ? 0 : 0);
  s.candiesIn.forEach((m, i) => m.visible = i < 7 - taken);
  // Dottie's hands: folding a foil square into a star (hook), a candy (bites), the star she plants
  const fold0 = tm('b:hook+0.2'), fold1 = tm('w:hook:dottie');
  s.dottie.hold('foil', null, T < fold1 - 0.25);
  s.dottie.hold('star', null, T >= fold1 - 0.25 && T < tm('w:shh:dog+0.05'));
  if (T >= fold1 - 0.25) s.handStar.scale.setScalar(lerp(0.4, 1, easeOut(seg(T, fold1 - 0.25, fold1 + 0.1))));
  s.handFoil.rotation.set(0, 0, T * 1.5); s.handFoil.scale.setScalar(lerp(1, 0.7, seg(T, fold0, fold1)));
  // the 2nd candy: in 'plant', two bites
  const e = s.eat(T, [tm('b:plant+0.55'), tm('b:plant+1.1')], 0.9);
  s.dottie.hold('candy', null, T > tm('b:plant+0.3') && e.bites < 2);
  if (e.bites < 2) { s.candyHand.scale.setScalar(1 - 0.45 * e.bites); }
  if (T > tm('b:plant+0.3') && T < tm('b:mom')) s.dottie.expr({ mouth: e.chewing ? 'chew' : 'smirk' });
  // stars on the rug appear as she places them (nose star on "DOG", then two round the paws, then the rest)
  const tDog = tm('w:shh:dog'), tp = tm('b:plant');
  const showAt = [tp + 0.1, tp + 0.45, tp + 0.2, tp + 0.6, -1, -1, -1];
  s.floorStars.forEach((m, i) => { const a = showAt[i]; m.visible = T >= a; if (a > 0) m.scale.setScalar(lerp(0.3, 1, easeOut(seg(T, a, a + 0.15)))); });
  const pickW = tm('b:good+0.35');                    // Mom picks up the floor star by Dottie's spot ([-0.62, -0.58])
  if (T >= pickW) s.floorStars[6].visible = false;
  s.mom.hold('star', null, T >= pickW && T < tm('b:genius+0.1'));
  s.noseStar.visible = T >= tDog && T < tm('w:bad:bad');
  // Pepper
  pepper(s, T);
  // nose star: falls off when he drops his head on "BAD" (it lands on the bed: hidden, a floor star covers it)
  // treats
  const give = tm('w:treats:two'), chomp = tm('w:treats:treats+0.35');
  s.mom.hold('treat', null, T >= tm('b:treats') && T < chomp);
  s.treatPep.visible = T >= chomp;
  // effects: a glint on Mom's star (re-hook), a gold burst on CHAMPION, sparkles on the treat
  const momH = s.mom.headPos(new s.THREE.Vector3()), dH = s.dottie.headPos(new s.THREE.Vector3());
  s.fx.update(T, [
    { at: tm('w:star:star'), pos: [momH.x + 0.12, momH.y - 0.12, momH.z + 0.18], kind: 'glint' },
    { at: tm('w:champ:champion'), pos: [dH.x, dH.y + 0.2, dH.z], kind: 'gold' },
    { at: tm('w:treats:treats+0.35'), pos: [PB[0] - 0.1, 0.35, PB[1] + 0.1], kind: 'gold' },
  ]);
}
