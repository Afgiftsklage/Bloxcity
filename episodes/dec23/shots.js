// dec23 — "When your sister steals YOUR Christmas present"  (Sister Stories #20, Christmas; toy family, the cozy room at night, ~45 s)
// Frame 1: Dottie on the rug by the BIG present under the tree, blue marker in hand, finishing a new tag "To: DOTTIE" with a HEART dotting
// the i (her habit = the plant; DOTtie dots her i's). Mom's neat tag "To: BEAN" lies on the rug. Bean (off): "That's MY present!"
// "Not anymore. Read the TAG." She slaps her tag on the big present and Bean's old tag on a lumpy sock-shaped package. Mom comes in,
// believes Dottie, scolds Bean. Fake tears; whispered gloat "Enjoy your SOCKS." [REHOOK] Mom straightens the tag: "This tag is still WET"
// (the ink smears under her thumb). Trap = praise the forgery: "Whoever drew this HEART is an ARTIST." Dottie can't let anyone else have the
// credit: "Thanks! I ALWAYS dot my i's with a HEART!" ...Oops. BUSTED. Mom hands Dottie the socks: "Dottie? Enjoy your SOCKS."
// Ending B: Bean's send line + "Follow for more!" on screen; behind him Dottie uncaps the marker at the big present -> loops to frame 1.
// ONE-SCENE episode: everyone on their own track on the video clock, one continuous camera take with eased moves + short face/prop inserts.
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

const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI;

// ---- blocking marks
export const TREE = [-0.42, -1.98];
export const BIG = [0.26, -1.42], BIG_YAW = -12, BIG_DIM = [0.46, 0.36, 0.4];     // the big present (red, gold ribbon)
export const SOCK = [-0.5, -1.1];                                                  // the sock-shaped package
export const OLDTAG = [-0.32, -0.8];                                               // Mom's tag "To: BEAN" on the rug
export const D_SIT = [-0.1, -1.0], D_UP = [-0.15, -0.92], D_WH = [0.7, -0.75], D_END = [-0.02, -1.0];
export const B0 = [1.2, -0.95], B1 = [1.08, -0.6], B_END = [0.55, 0.55];
export const MDOOR = [-2.05, 1.05], M1 = [-0.95, -0.5], M_BIG = [-0.05, -0.86], M_SOCK = [-0.35, -0.72], M_GIVE = [0.02, -0.62], M_END = [-1.15, -0.25];
// where the tag hangs on the big present (front face, right of the ribbon), in world space
const by = rad(BIG_YAW), BIG_FRONT = [BIG[0] + sin(by) * (BIG_DIM[2] / 2 + 0.004), BIG[1] + cos(by) * (BIG_DIM[2] / 2 + 0.004)];
const TAGP = [BIG_FRONT[0] + cos(by) * 0.12, 0.2, BIG_FRONT[1] - sin(by) * 0.12];

// ---- beats: timing, lines, sound, music. The action lives in scene.tracks + base().
const B = (id, o) => ({ id, ...o });
export const beats = [
  // Frame 1: Dottie writing her own tag, the big present, Mom's tag on the rug. Bean (off): "Dottie! That's MY present!"
  B('hook', { line: 'L01', pad: [0.0, 0.1], music: 'sneak', sfx: [{ at: 0.05, name: 'scratch', gain: 0.22 }, { at: 0.45, name: 'scratch', gain: 0.2 }] }),
  // "Not anymore. Read the TAG."  she slaps the tag on the present
  B('slap', { line: 'L02', pad: [0.05, 0.1], sfx: [{ at: 0.15, name: 'scratch', gain: 0.18 }, { at: 'w:tag', name: 'squish', gain: 0.35 }, { at: 'w:tag+0.08', name: 'sparkle', gain: 0.18 }] }),
  // Bean's old tag onto the lumpy sock package, pat pat
  B('plant', { dur: 1.35, sfx: [{ at: 0.2, name: 'slide', gain: 0.25 }, { at: 0.75, name: 'squish', gain: 0.3 }, { at: 1.0, name: 'squish', gain: 0.22 }] }),
  B('tiny', { line: 'L03', pad: [0.05, 0.15], sfx: [{ at: 'w:tiny', name: 'boing', gain: 0.2 }] }),
  // Mom (in the door): "What is all this YELLING?"
  B('mom', { line: 'L04', pad: [0.15, 0.15], music: 'stop', sfx: [{ at: 0.0, name: 'creak', gain: 0.45 }, { at: 'w:yelling', name: 'sting', gain: 0.3 }] }),
  // Dottie jumps up, hugs the present, points: "Bean's trying to STEAL my present!"
  B('steal', { line: 'L05', pad: [0.1, 0.1], music: 'bells', sfx: [{ at: 0.0, name: 'whoosh', gain: 0.3 }, { at: 'w:steal', name: 'boing', gain: 0.22 }] }),
  B('switched', { line: 'L06', pad: [0.05, 0.15] }),
  // fake tears + the peek
  B('sob', { line: 'L07', pad: [0.05, 0.15], sfx: [{ at: 'w:christmas', name: 'sparkle', gain: 0.18 }] }),
  // Mom points at Bean: "Bean. Hands OFF your sister's present."
  B('hands', { line: 'L08', pad: [0.05, 0.15], music: 'stop', sfx: [{ at: 'w:off', name: 'sting', gain: 0.35 }] }),
  // Mom turns to the present to straighten the tag; behind her back Dottie whispers to Bean: "Enjoy your SOCKS."
  B('socks', { line: 'L09', pad: [1.0, 0.35], music: 'sneak', sfx: [{ at: 0.1, name: 'step', gain: 0.3 }, { at: 'w:socks', name: 'squish', gain: 0.2 }] }),
  // [REHOOK] Mom's thumb smears the tag: "Hmm. This tag is still WET."
  B('wet', { line: 'L10', pad: [0.1, 0.2], music: 'stop', sfx: [{ at: 'w:hmm', name: 'squeak', gain: 0.18 }, { at: 'w:wet', name: 'sting', gain: 0.45 }, { at: 'w:wet+0.05', name: 'shimmer', gain: 0.25 }] }),
  // the trap
  B('artist', { line: 'L11', pad: [0.05, 0.15], music: 'sneak', sfx: [{ at: 'w:heart', name: 'sparkle', gain: 0.25 }] }),
  // Dottie can't let anyone else have the credit
  B('thanks', { line: 'L12', pad: [0.05, 0.2], sfx: [{ at: 'w:thanks', name: 'ding', gain: 0.3 }, { at: 'w:heart', name: 'shimmer', gain: 0.3 }] }),
  B('oops', { line: 'L13', pad: [0.25, 0.25], music: 'stop', sfx: [{ at: 0.0, name: 'freeze', gain: 0.3 }] }),
  B('busted', { line: 'L14', pad: [0.05, 0.2], music: 'finale', sfx: [{ at: 'w:busted', name: 'boing', gain: 0.35 }] }),
  // Mom holds out the sock package: "Dottie? Enjoy your SOCKS."
  B('payback', { line: 'L15', pad: [0.1, 0.35], sfx: [{ at: 'w:socks', name: 'squish', gain: 0.3 }, { at: 'w:socks+0.3', name: 'wah', gain: 0.25 }] }),
  // Bean: send line; "Follow for more!" on screen; behind him Dottie uncaps the marker at the present (loops to frame 1)
  B('send', { line: 'L16', pad: [0.05, 1.3], cards: [{ style: 'label', text: 'Follow for more!', at: -1.6, y: 25, size: 64 }], sfx: [{ at: -0.5, name: 'click', gain: 0.25 }, { at: -0.2, name: 'scratch', gain: 0.18 }] }),
];

// ---- poses
const SIT_FLOOR = { legL: 84, legR: 84, kneeL: 8, kneeR: 8, lift: -0.255, torso: [10, 0, 0] };
const WRITE = ({ t }) => ({ ...SIT_FLOOR, head: [-18, 0, 0], armL: [38, -36, 0], elbowL: 58, armR: [32 + 5 * sin(t * 14), -34 + 4 * sin(t * 9), 0], elbowR: 60 + 6 * sin(t * 11) });
const SLAP = { ...SIT_FLOOR, torso: [18, 0, 0], armL: [86, 10, 0], elbowL: 8, armR: [-4, 14, 0], elbowR: 30, head: [0, 0, 0] };
const SHOWTAG = { ...SIT_FLOOR, torso: [8, 0, 0], armL: [72, -6, 0], elbowL: 28, armR: [30, -20, 0], elbowR: 50, head: [6, 0, 6] };
const REACH_SOCK = { ...SIT_FLOOR, torso: [20, 0, -14], armR: [-4, 14, 0], elbowR: 20, armL: [74, 18, 0], elbowL: 10 };
const PAT = ({ t }) => ({ ...SIT_FLOOR, torso: [22, 0, -12], armR: [-4, 14, 0], elbowR: 20, armL: [66 + 12 * Math.max(0, sin(t * 11)), 18, 0], elbowL: 16 });
const HUG = { armL: [74, -40, 0], elbowL: 70, armR: [74, -40, 0], elbowR: 70, torso: [10, 0, 0] };
const SOB = ({ t }) => ({ armL: [66, -16, 0], elbowL: 100, armR: [66, -16, 0], elbowR: 100, head: [-8 + 4 * sin(t * 9), 0, 0], torso: [8 + 3 * sin(t * 9), 0, 0] });
const PEEK = { armL: [66, -16, 0], elbowL: 100, armR: [40, 10, 0], elbowR: 70, head: [-4, -10, 0], torso: [6, 0, 0] };
const WHISPER = { armR: [70, -30, 0], elbowR: 120, armL: [-6, 18, 0], elbowL: 20, torso: [10, 0, 6], head: [4, 0, 10] };
const PROUD = { armL: [-6, 30, 0], elbowL: 95, armR: [60, -20, 0], elbowR: 110, torso: [-8, 0, 0], head: [10, 0, 0] };
const SWOON = ({ t }) => ({ armL: [52, -30, 0], elbowL: 120, armR: [52, -30, 0], elbowR: 120, torso: [-4, 0, 6 * sin(t * 4)], head: [2, 0, 10 * sin(t * 4)] });
const OOPS = { armL: [62, -22, 0], elbowL: 125, armR: [62, -22, 0], elbowR: 125, head: [-6, 0, 0], torso: [4, 0, 0] };
const POINT_L = { armL: [82, 4, 0], elbowL: 6, armR: [-4, 14, 0], elbowR: 18 };
const JUMP = ({ t }) => ({ armR: [150, 10, 0], elbowR: 10, armL: [150, -10, 0], elbowL: 10, lift: 0.06 * Math.abs(sin(t * 8)) });
const MOM_POINT = { armR: [82, 4, 0], elbowR: 8, armL: [-6, 34, 0], elbowL: 95 };
const MOM_BEND = { torso: [40, 0, 0], kneeL: 26, kneeR: 26, legL: 18, legR: 18, lift: -0.035, armR: [74, 0, 0], elbowR: 14, armL: [-4, 18, 0], elbowL: 24 };
const MOM_HOLD = { armR: [70, -24, 0], elbowR: 70, armL: [60, 22, 0], elbowL: 72, head: [-10, 0, 0] };               // holds the tag up, the other hand's thumb on it
const MOM_GIVE = { armR: [46, -8, 0], elbowR: 26, armL: [46, 8, 0], elbowL: 26, torso: [10, 0, 0] };
const D_SAD_HOLD = { armL: [40, -14, 0], elbowL: 50, armR: [40, -14, 0], elbowR: 50, head: [-14, 0, 0], torso: [6, 0, 0] };
const SNEAK = { armR: [56, -8, 0], elbowR: 60, armL: [56, 8, 0], elbowL: 70, torso: [16, 0, 0], head: [6, 0, 0] };

// ---- camera helper: a two-shot of two floor marks seen from world azimuth az (0 = from +z), sized to fit both (dec18)
const TWO = (A, B, az, { fov = 50, h = 0.95, lookY = 0.6, pad = 0.3, focus = null } = {}) => {
  const r = az * PI / 180, mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], span = Math.abs((B[0] - A[0]) * Math.cos(r) - (B[1] - A[1]) * Math.sin(r));
  const halfW = span / 2 + pad; let d = halfW / (Math.tan(fov * PI / 360) * 9 / 16);
  const lim = 2.1, sx = Math.sin(r), sz = Math.cos(r);
  const dMax = Math.min(sx > 1e-3 ? (lim - mid[0]) / sx : sx < -1e-3 ? (-lim - mid[0]) / sx : 99, sz > 1e-3 ? (lim - mid[1]) / sz : sz < -1e-3 ? (-lim - mid[1]) / sz : 99);
  if (d > dMax) { d = dMax; fov = Math.min(72, 2 * Math.atan(halfW / d * 16 / 9) * 180 / PI); }
  return cam.F([mid[0] + sx * d, h, mid[1] + sz * d], [mid[0], lookY, mid[1]], { fov, focus });
};
// close on a world point P from azimuth az at distance d
const ON = (P, az, d, { h = 0, fov = 38, focus = null } = {}) => { const r = az * PI / 180; return cam.F([P[0] + sin(r) * d, P[1] + h, P[2] + cos(r) * d], P, { fov, focus: focus ?? P }); };

// ---- tracks
export const scene = {
  tracks: {
    dottie: [
      { t: 0, at: D_SIT, face: 28, pose: WRITE, look: [-0.06, 0.32, -0.78], expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'w:hook:dottie+0.15', look: 'bean', expr: { eyes: 'wide', brows: 'raised', mouth: 'o' } },
      { t: 'w:hook:present', look: 'bean', expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      // "Not anymore." shows him the tag ... "Read the TAG." turns and slaps it on the present
      { t: 'b:slap', pose: SHOWTAG, blend: 0.3, look: 'bean' },
      { t: 'w:slap:read-0.25', face: faceTo(D_SIT, TAGP.filter((_, i) => i !== 1)), turn: 0.35, look: TAGP, pose: SLAP, blend: 0.3, poseAt: 'w:slap:read-0.05' },
      { t: 'w:slap:tag+0.25', face: 40, turn: 0.4, look: 'bean', pose: { ...SIT_FLOOR, armL: [-4, 18, 0], elbowL: 20, armR: [-4, 14, 0], elbowR: 20, head: [8, 0, 8] }, blend: 0.3, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      // Bean's tag onto the sock package (left), pat pat
      { t: 'b:plant+0.1', face: faceTo(D_SIT, SOCK) + 25, turn: 0.4, look: [SOCK[0], 0.1, SOCK[1]], pose: REACH_SOCK, blend: 0.35, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:plant+0.7', pose: PAT, blend: 0.15 },
      { t: 'e:plant', face: 30, turn: 0.4, look: 'bean', pose: { ...SIT_FLOOR, armL: [-4, 18, 0], elbowL: 20, armR: [-4, 14, 0], elbowR: 20 }, blend: 0.3 },
      { t: 'w:tiny:tiny', expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'b:mom+0.15', look: [-1.6, 1.4, 0.9], expr: { eyes: 'shock', brows: 'raised', mouth: 'o', sweat: true } },
      // up, hugging the present side, pointing at Bean
      { t: 'w:steal:steal', at: D_UP, snap: false, leave: 'b:steal', speed: 1.0, face: faceTo(D_UP, M1), turn: 0.25, look: 'mom', pose: HUG, blend: 0.3, expr: { eyes: 'sad', brows: 'worried', mouth: 'frown' } },
      { t: 'w:steal:present', face: faceTo(D_UP, B1), turn: 0.3, look: 'mom', pose: { armL: [-4, 14, 0], elbowL: 18, armR: [82, 4, 0], elbowR: 6 }, blend: 0.25 },
      { t: 'b:switched+0.1', face: faceTo(D_UP, B1), look: 'bean', pose: POSES.hips, blend: 0.4, expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      // fake tears, the peek
      { t: 'b:sob', face: faceTo(D_UP, M1), turn: 0.3, look: 'mom', pose: SOB, blend: 0.25, expr: { eyes: 'closed', brows: 'sad', mouth: 'frown' } },
      { t: 'w:sob:christmas', pose: PEEK, blend: 0.25, expr: { eyes: 'half', brows: 'sad', mouth: 'frown' } },
      { t: 'w:hands:bean', pose: {}, blend: 0.4, look: 'bean', expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      // behind Mom's back: over to Bean, whisper
      { t: 'w:socks:enjoy-0.05', at: D_WH, via: [[0.25, -0.45]], leave: 'b:socks+0.05', speed: 0.95, face: faceTo(D_WH, B1), turn: 0.3, look: 'bean', pose: WHISPER, blend: 0.3, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'e:socks', pose: { armL: [-6, 30, 0], elbowL: 95, armR: [-6, 30, 0], elbowR: 95 }, blend: 0.35, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      { t: 'w:wet:wet', face: faceTo(D_WH, M_BIG), turn: 0.3, look: 'mom', pose: {}, blend: 0.3, expr: { eyes: 'wide', brows: 'worried', mouth: 'flat', sweat: true } },
      // the trap: a swoon at "ARTIST", then the proud claim
      { t: 'w:artist:artist', face: -35, turn: 0.4, look: null, pose: SWOON, blend: 0.3, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'b:thanks', pose: PROUD, blend: 0.2, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'w:thanks:heart', pose: { armL: [60, -30, 0], elbowL: 115, armR: [60, -30, 0], elbowR: 115, torso: [-6, 0, 0], head: [12, 0, 10] }, blend: 0.2, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'b:oops+0.1', pose: OOPS, blend: 0.18, expr: { eyes: 'shock', brows: 'worried', mouth: 'flat', sweat: true } },
      { t: 'b:busted+0.1', look: 'bean', pose: {}, blend: 0.4, expr: { eyes: 'sad', brows: 'worried', mouth: 'frown', sweat: true } },
      // takes the socks
      { t: 'b:payback', look: [SOCK[0], 0.1, SOCK[1]], face: faceTo(D_WH, [0.1, 0.9]), turn: 0.4, pose: { armL: [-10, 14, 0], elbowL: 10, armR: [-10, 14, 0], elbowR: 10, head: [-10, 0, 0] }, blend: 0.35, expr: { eyes: 'sad', brows: 'sad', mouth: 'frown' } },
      // the loop: tiptoes back to the big present with the marker
      { t: 'b:send+1.1', at: D_END, via: [[0.4, -0.35], [0.15, -0.75]], leave: 'e:payback-0.2', gait: 'tiptoe', speed: 0.75, face: faceTo(D_END, TAGP.filter((_, i) => i !== 1)), look: TAGP, pose: SNEAK, blend: 0.4, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'e:send-0.5', face: 20, turn: 0.4, look: null, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
    ],
    bean: [
      { t: 0, at: B0, face: -100, look: 'dottie', pose: { armL: [-4, 12, 0], elbowL: 18, armR: [-4, 12, 0], elbowR: 18 }, expr: { eyes: 'shock', brows: 'raised', mouth: 'o' } },
      { t: 'w:hook:present', look: 'dottie', pose: { armL: [60, 30, 0], elbowL: 40, armR: [60, 30, 0], elbowR: 40 }, blend: 0.25, expr: { eyes: 'angry', brows: 'angry', mouth: 'scream' } },
      { t: 'b:plant+0.3', at: B1, leave: 'b:slap+0.2', speed: 0.8, face: faceTo(B1, D_SIT), look: 'dottie', pose: { armL: [40, 20, 0], elbowL: 40, armR: [40, 20, 0], elbowR: 40 }, expr: { eyes: 'wide', brows: 'worried', mouth: 'o' } },
      { t: 'b:tiny', pose: { armR: [82, 30, 0], elbowR: 8, armL: [-6, 18, 0], elbowL: 20 }, look: [SOCK[0], 0.1, SOCK[1]], blend: 0.25, expr: { eyes: 'angry', brows: 'angry', mouth: 'scream' } },
      { t: 'b:mom+0.1', face: faceTo(B1, M1), turn: 0.4, look: 'mom', pose: {}, expr: { eyes: 'wide', brows: 'raised', mouth: 'o' } },
      { t: 'w:steal:steal+0.2', look: 'dottie', expr: { eyes: 'shock', brows: 'worried', mouth: 'o' } },
      { t: 'b:switched', face: faceTo(B1, M1), look: 'mom', pose: { armL: [-20, 30, 0], elbowL: 10, armR: [82, 10, 0], elbowR: 8, torso: [8, 0, 0] }, blend: 0.2, expr: { eyes: 'angry', brows: 'angry', mouth: 'scream' } },
      { t: 'b:sob+0.2', look: 'dottie', pose: { armL: [42, -30, 0], elbowL: 80, armR: [42, -30, 0], elbowR: 80 }, expr: { eyes: 'half', brows: 'angry', mouth: 'frown' } },
      { t: 'w:hands:bean', look: 'mom', pose: { armL: [-6, 12, 0], elbowL: 18, armR: [-6, 12, 0], elbowR: 18, head: [-10, 0, 0] }, expr: { eyes: 'sad', brows: 'sad', mouth: 'frown' } },
      { t: 'w:socks:enjoy', look: 'dottie', face: faceTo(B1, D_WH), turn: 0.4, pose: { armL: [-20, 30, 0], elbowL: 10, armR: [-20, 30, 0], elbowR: 10 }, blend: 0.3, expr: { eyes: 'angry', brows: 'angry', mouth: 'frown' } },
      { t: 'w:wet:wet', look: 'mom', face: faceTo(B1, M_BIG), turn: 0.4, pose: {}, expr: { eyes: 'wide', brows: 'raised', mouth: 'o' } },
      { t: 'w:thanks:always+0.3', look: 'dottie', expr: { eyes: 'wide', brows: 'raised', mouth: 'grin' } },
      { t: 'b:busted', face: faceTo(B1, D_WH), look: 'dottie', pose: JUMP, blend: 0.15, expr: { eyes: 'happy', brows: 'raised', mouth: 'scream' } },
      { t: 'e:busted+0.15', pose: { armR: [82, 4, 0], elbowR: 8, armL: [-6, 34, 0], elbowL: 95 }, blend: 0.3, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      // to the front for the send line
      { t: 'b:send+0.6', at: B_END, via: [[0.95, -0.1]], leave: 'w:payback:socks', speed: 0.8, face: 6, turn: 0.3, look: null, pose: { armR: [70, 30, 0], elbowR: 30, armL: [-4, 12, 0], elbowL: 18 }, blend: 0.3, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'w:send:sister', pose: { armR: [120, -10, 0], elbowR: 40, armL: [-4, 12, 0], elbowL: 18 }, blend: 0.3 },
      { t: 'e:send-0.6', pose: POSES.wave, blend: 0.3 },
    ],
    mom: [
      { t: 0, at: MDOOR, face: 100, hide: true },
      { t: 'b:mom', hide: false },
      { t: 'b:steal+0.2', at: M1, via: [[-1.05, 0.15]], leave: 'b:mom-0.2', speed: 1.1, face: faceTo(M1, D_SIT), look: 'dottie', pose: POSES.hips, expr: { eyes: 'half', brows: 'angry', mouth: 'frown' } },
      { t: 'w:steal:present', face: faceTo(M1, B1), look: 'bean', expr: { eyes: 'angry', brows: 'skeptic', mouth: 'frown' } },
      { t: 'b:switched+0.2', look: 'bean', expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      { t: 'b:sob+0.3', look: 'dottie', pose: {}, expr: { eyes: 'open', brows: 'worried', mouth: 'flat' } },
      { t: 'w:hands:bean', face: faceTo(M1, B1), look: 'bean', pose: MOM_POINT, blend: 0.2, expr: { eyes: 'angry', brows: 'angry', mouth: 'frown' } },
      // to the present, bends to straighten the tag (so she misses the whisper)
      { t: 'b:socks+1.3', at: M_BIG, leave: 'b:socks+0.05', speed: 0.9, face: 172, look: TAGP, pose: MOM_BEND, blend: 0.45, poseAt: 'b:socks+1.05', expr: { eyes: 'half', brows: 'neutral', mouth: 'smile' } },
      { t: 'w:wet:hmm', look: TAGP, expr: { eyes: 'squint', brows: 'skeptic', mouth: 'flat' } },
      // up with the tag, rubbing it with her thumb, turns to the kids
      { t: 'w:wet:this', face: faceTo(M_BIG, [0.75, -0.6]), turn: 0.6, look: [M_BIG[0] + 0.12, 1.55, M_BIG[1] + 0.25], pose: MOM_HOLD, blend: 0.5, expr: { eyes: 'squint', brows: 'skeptic', mouth: 'flat' } },
      { t: 'w:wet:wet+0.25', look: 'dottie', expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:artist+0.4', look: 'dottie', pose: { ...MOM_HOLD, head: [4, 0, 10] }, blend: 0.4, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:oops', pose: POSES.hips, blend: 0.3, expr: { eyes: 'half', brows: 'skeptic', mouth: 'smirk' } },
      // payback: points down at the sock package, then the smirk at Dottie
      { t: 'b:payback', face: faceTo(M_BIG, D_WH), turn: 0.5, look: 'dottie', pose: { armR: [-6, -10, 0], elbowR: 14, armL: [40, 40, 0], elbowL: 6 }, blend: 0.4, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'w:payback:socks+0.3', face: faceTo(M_BIG, D_WH), turn: 0.5, look: 'dottie', pose: { armR: [-6, -10, 0], elbowR: 14, armL: [-6, 10, 0], elbowL: 14 }, blend: 0.4, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      { t: 'e:send-0.4', at: M_END, leave: 'b:send+0.1', speed: 0.8, face: faceTo(M_END, B_END), look: 'bean', pose: POSES.hips },
    ],
  },

  camera: [
    cam.seg('room', 0, 'end', cam.take(
      // frame 1: low on Dottie writing the tag, the big present beside her, Mom's tag on the rug
      cam.F([0.22, 0.78, 0.5], [0.06, 0.42, -1.12], { fov: 50, focus: 'dottie' }), [
        { move: 'push', to: cam.F([0.2, 0.75, 0.25], [0.06, 0.42, -1.12], { fov: 50, focus: 'dottie' }), at: 0, dur: 1.6, ease: 'out', subject: ['dottie'] },
        // the slap: a little closer on Dottie and the present
        { move: 'push', to: cam.F([0.24, 0.72, 0.05], [0.08, 0.4, -1.15], { fov: 50, focus: 'dottie' }), at: 'w:slap:read-0.4', dur: 0.9, ease: 'io', subject: ['dottie'] },
        // the plant: wide enough for the sock package (left) and Bean walking in (right)
        { move: 'handover', to: TWO(SOCK, B1, 8, { fov: 50, h: 0.85, lookY: 0.42, pad: 0.22, focus: 'dottie' }), at: 'b:plant', dur: 1.2, subject: ['dottie'] },
        // Mom in the door: the camera turns with her as she walks in
        { move: 'handover', to: cam.F([0.55, 1.15, 0.55], 'mom', { fov: 52 }), at: 'b:mom-0.1', dur: 2.0, subject: 'mom' },
        // the accusation: Mom left, Dottie hugging the present, Bean right
        { move: 'handover', to: TWO(M1, B1, 14, { fov: 54, h: 1.15, lookY: 0.62, pad: 0.35, focus: 'dottie' }), at: 'b:steal+0.3', dur: 1.4, subject: ['dottie', 'mom'] },
        // Bean protests
        { move: 'handover', to: cam.near('bean', { dist: 1.25, az: -35, h: 0.08, up: -0.05, fov: 42 }), at: 'b:switched', dur: 1.1, subject: ['bean'] },
        // fake tears, Mom listening
        { move: 'handover', to: TWO(M1, D_UP, 20, { fov: 46, h: 1.05, lookY: 0.75, pad: 0.25, focus: 'dottie' }), at: 'b:sob', dur: 1.0, subject: ['dottie', 'mom'] },
        // Mom's verdict, Bean small
        { move: 'handover', to: cam.near('mom', { dist: 1.8, az: 70, h: 0.0, up: -0.12, fov: 46 }), at: 'b:hands-0.1', dur: 1.4, subject: ['mom'] },
        // the whisper: the two kids, Mom's back at the present
        { move: 'handover', to: cam.F([0.95, 0.95, 0.7], [0.8, 0.6, -0.75], { fov: 54, focus: 'dottie' }), at: 'b:socks', dur: 1.3, subject: ['dottie', 'bean'] },
        // [REHOOK] Mom turns with the tag
        { move: 'push', to: cam.F([0.15, 1.05, 0.45], [0.2, 0.85, -0.85], { fov: 52, focus: 'mom' }), at: 'w:wet:this', dur: 1.3, ease: 'io', subject: ['mom'] },
        // the trap: Dottie swoons / claims it
        { move: 'handover', to: cam.near('dottie', { dist: 1.5, az: -20, h: 0.12, up: 0.04, fov: 46 }), at: 'w:artist:artist-0.4', dur: 1.4, subject: ['dottie'] },
        // payback: Mom gives Dottie the socks
        { move: 'handover', to: cam.F([0.35, 1.15, 1.2], [0.15, 0.68, -0.9], { fov: 64, focus: 'mom' }), at: 'b:busted+1.3', dur: 1.2, subject: ['dottie', 'mom'] },
        // the CTA: Bean front, Dottie sneaking to the present behind him
        { move: 'handover', to: cam.F([0.5, 0.9, 2.15], [0.35, 0.5, -0.2], { fov: 56, focus: 'bean' }), at: 'b:send-0.4', dur: 1.5, subject: ['bean'] },
      ]),
    ),
    // inserts (hard cut-ins; the take keeps running underneath)
    cam.insert("w:hook:that's-0.1", 1.25, null, { frame: cam.near('bean', { dist: 1.3, az: -30, h: 0.08, up: -0.04, fov: 42 }), to: cam.near('bean', { dist: 1.18, az: -30, h: 0.08, up: -0.04, fov: 42 }) }),
    cam.insert('w:slap:tag+0.05', 1.1, null, { frame: ON(TAGP, BIG_YAW + 8, 0.42, { h: 0.04, fov: 36 }), to: ON(TAGP, BIG_YAW + 8, 0.36, { h: 0.04, fov: 36 }) }),
    cam.insert('w:tiny:tiny-0.3', 1.1, null, { frame: ON([SOCK[0], 0.08, SOCK[1] + 0.06], 6, 0.5, { h: 0.12, fov: 36 }), to: ON([SOCK[0], 0.08, SOCK[1] + 0.06], 6, 0.43, { h: 0.1, fov: 36 }) }),
    cam.insert('w:mom:yelling-0.05', 1.0, null, { frame: cam.near('mom', { dist: 1.1, az: 172, h: 0.04, up: -0.03, fov: 40 }) }),
    cam.insert('w:sob:christmas', 1.0, 'dottie', { dist: 1.2, side: 30, h: 0.06, up: -0.02, fov: 40 }),
    cam.insert('w:socks:enjoy-0.05', 1.15, 'dottie', { dist: 1.25, side: 35, h: 0.1, up: -0.09, fov: 40 }),
    cam.insert('w:wet:wet-0.15', 0.65, null, { frame: cam.F([0.62, 1.0, -0.42], [0.121, 1.239, -0.556], { fov: 40 }) }),
    cam.insert('w:artist:heart-0.15', 1.0, null, { frame: cam.F([0.45, 1.06, -0.45], [0.114, 1.235, -0.541], { fov: 30 }) }),
    cam.insert('w:thanks:heart-0.1', 0.75, 'dottie', { dist: 1.15, side: 0, h: 0.06, up: -0.02, fov: 40 }),
    cam.insert('b:oops+0.15', 1.0, 'dottie', { dist: 1.1, side: 0, h: 0.04, up: -0.02, fov: 40 }),
    cam.insert('b:busted', 1.3, null, { frame: cam.F([0.92, 0.95, 0.75], [0.9, 0.68, -0.68], { fov: 48, focus: 'bean' }) }),
  ],
};

// ---- props built in code
const RED = '#c8102e', GOLD = '#f2c14e', INK = '#1f4fd1';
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
// a gift tag (card with a punched hole and a string loop): kind 'bean' = Mom's neat red writing; 'dottie' = blue marker, heart over the i;
// 'smudge' = Dottie's tag with Mom's thumb smear through it
function heartPath(c, x, y, r) {
  c.beginPath(); c.moveTo(x, y + r * 0.9);
  c.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.8, y - r * 1.5, x, y - r * 0.55);
  c.bezierCurveTo(x + r * 0.8, y - r * 1.5, x + r * 1.6, y - r * 0.2, x, y + r * 0.9); c.closePath();
}
function tagDraw(kind) {
  return (c, cv) => {
    const W = cv.width, H = cv.height;
    c.clearRect(0, 0, W, H);
    // card shape: rectangle with clipped left corners + hole
    c.fillStyle = '#fffaf0'; c.beginPath(); c.moveTo(W * 0.16, 0); c.lineTo(W, 0); c.lineTo(W, H); c.lineTo(W * 0.16, H); c.lineTo(0, H * 0.62); c.lineTo(0, H * 0.38); c.closePath(); c.fill();
    c.strokeStyle = '#d8c7a0'; c.lineWidth = 10; c.stroke();
    c.fillStyle = '#b8a77f'; c.beginPath(); c.arc(W * 0.1, H * 0.5, H * 0.08, 0, 2 * PI); c.fill();
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    if (kind === 'bean') {
      c.fillStyle = '#b5121f'; c.font = 'italic 150px "DejaVu Serif", serif'; c.fillText('To:', W * 0.24, H * 0.42);
      c.font = 'bold 230px "DejaVu Sans", sans-serif'; c.fillText('BEAN', W * 0.24, H * 0.86);
      return;
    }
    c.fillStyle = INK; c.font = 'italic bold 140px "DejaVu Sans", sans-serif'; c.fillText('To:', W * 0.22, H * 0.38);
    // DOTTıE with a heart over the dotless i
    c.font = 'italic bold 205px "DejaVu Sans", sans-serif';
    const x0 = W * 0.2, y0 = H * 0.86, pre = 'DOTT', i = 'ı';
    c.save(); c.translate(x0, y0); c.rotate(-0.05);
    c.fillText(pre + i + 'E', 0, 0);
    const xi = c.measureText(pre).width + c.measureText(i).width / 2 + 14;
    c.fillStyle = '#ff2f6d'; heartPath(c, xi, -205 * 0.95, 34); c.fill();
    c.restore();
    if (kind === 'smudge') {             // thumb smear: a soft blue streak dragged to the right across the letters
      const g = c.createLinearGradient(W * 0.35, 0, W * 0.95, 0); g.addColorStop(0, 'rgba(31,79,209,0.55)'); g.addColorStop(1, 'rgba(31,79,209,0)');
      c.fillStyle = g; c.beginPath(); c.ellipse(W * 0.62, H * 0.7, W * 0.3, H * 0.11, -0.08, 0, 2 * PI); c.fill();
    }
  };
}
function mkTag(s, parent, kind, w = 0.12) {
  const g = s.prim('group', [], { parent });
  const lab = s.label(g, [], { w, h: w * 0.5, bg: null, px: 1024, draw: tagDraw(kind) });
  lab.material.side = s.THREE.DoubleSide; lab.material.alphaTest = 0.4; lab.material.transparent = false; lab.castShadow = true;
  return g;
}
function mkMarker(s, parent) {
  const g = s.prim('group', [], { parent });
  s.prim('cyl', [0.011, 0.011, 0.1], { color: INK, rough: 0.35, parent: g });
  s.prim('cyl', [0.009, 0.011, 0.02], { color: '#f3f3f3', rough: 0.4, parent: g, pos: [0, 0.06, 0] });
  s.prim('cyl', [0.002, 0.006, 0.012], { color: '#0d2b8a', rough: 0.5, parent: g, pos: [0, 0.076, 0] });
  return g;
}
function mkSock(s, o) {                        // a present wrapped round a sock: the shape gives it away
  const g = s.prim('group', [], o), col = '#2f9e58', rib = '#f2f2f2';
  s.prim('box', [0.1, 0.2, 0.07], { color: col, rough: 0.6, parent: g, pos: [0, 0.1, 0] });                       // leg
  s.prim('box', [0.17, 0.08, 0.075], { color: col, rough: 0.6, parent: g, pos: [0.045, 0.04, 0] });                 // foot
  s.prim('sphere', [0.045], { color: col, rough: 0.6, parent: g, pos: [0.12, 0.04, 0] }).scale.set(1, 0.85, 0.85);    // toe
  s.prim('sphere', [0.045], { color: col, rough: 0.6, parent: g, pos: [-0.03, 0.04, 0] }).scale.set(1, 0.85, 0.85);   // heel
  s.prim('box', [0.11, 0.025, 0.08], { color: rib, rough: 0.4, parent: g, pos: [0, 0.17, 0] });
  for (const sx of [-1, 1]) s.prim('box', [0.04, 0.02, 0.03], { color: rib, rough: 0.4, parent: g, pos: [sx * 0.02, 0.2, 0], rot: [0, 0, sx * 0.6] });
  return g;
}

export function setup(s) {
  // ---- Christmas tree in front of the window (EP09/dec18 recipe)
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
  gift(s, [0.2, 0.16, 0.2], '#3f6fe0', '#e8eef5', { pos: [-0.75, 0.08, -1.6], rot: [0, 0.4, 0] });

  // ---- coffee table out of the way (room.glb parts; re-placed every frame in base)
  s.tbl = ['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3'].map(n => s.obj(n)).filter(Boolean).map(o => ({ o, p: o.position.clone() }));

  // ---- THE big present
  s.big = gift(s, BIG_DIM, RED, GOLD, { pos: [BIG[0], BIG_DIM[1] / 2, BIG[1]], rot: [0, by, 0] });
  // gold string loop from the ribbon to the tag hole
  s.prim('cyl', [0.002, 0.002, 0.06], { color: GOLD, rough: 0.4, parent: s.big, pos: [0.05, 0.05, BIG_DIM[2] / 2 + 0.004], rot: [0, 0, PI / 2] });

  // ---- tags: Dottie's (in her hand -> on the present -> in Mom's hand), Mom's "BEAN" tag (rug -> Dottie's hand -> sock package)
  const tagOn = (g, x, y, z, ry = 0, rz = 0) => { g.position.set(x, y, z); g.rotation.set(0, ry, rz); };
  s.tagHandD = mkTag(s, s.scene, 'dottie', 0.13); s.dottie.hold('tagD', s.tagHandD, false, 'L'); s.tagHandD.position.set(0.02, -0.22, 0.05); s.tagHandD.rotation.set(-0.9, PI, PI);
  s.rest.set(s.tagHandD, { p: s.tagHandD.position.clone(), q: s.tagHandD.quaternion.clone(), s: s.tagHandD.scale.clone(), v: false });
  s.tagBig = mkTag(s, s.scene, 'dottie', 0.13); tagOn(s.tagBig, TAGP[0], TAGP[1], TAGP[2], by, 0.06);
  s.rest.set(s.tagBig, { p: s.tagBig.position.clone(), q: s.tagBig.quaternion.clone(), s: s.tagBig.scale.clone(), v: true });
  s.tagMom = mkTag(s, s.scene, 'dottie', 0.14); s.mom.hold('tagM', s.tagMom, false, 'R'); s.tagMom.position.set(0, -0.22, 0.06); s.tagMom.rotation.set(PI, 0, 0);
  s.rest.set(s.tagMom, { p: s.tagMom.position.clone(), q: s.tagMom.quaternion.clone(), s: s.tagMom.scale.clone(), v: false });
  s.tagMomSm = mkTag(s, s.scene, 'smudge', 0.14); s.mom.hold('tagMs', s.tagMomSm, false, 'R'); s.tagMomSm.position.set(0, -0.22, 0.06); s.tagMomSm.rotation.set(PI, 0, 0);
  s.rest.set(s.tagMomSm, { p: s.tagMomSm.position.clone(), q: s.tagMomSm.quaternion.clone(), s: s.tagMomSm.scale.clone(), v: false });
  s.tagRug = mkTag(s, s.scene, 'bean', 0.12); s.tagRug.position.set(OLDTAG[0], 0.012, OLDTAG[1]); s.tagRug.rotation.set(-PI / 2, 0, 0.5);
  s.rest.set(s.tagRug, { p: s.tagRug.position.clone(), q: s.tagRug.quaternion.clone(), s: s.tagRug.scale.clone(), v: true });
  s.tagHandB = mkTag(s, s.scene, 'bean', 0.11); s.dottie.hold('tagB', s.tagHandB, false, 'L'); s.tagHandB.position.set(0, -0.22, 0.05); s.tagHandB.rotation.set(0, PI, 0);
  s.rest.set(s.tagHandB, { p: s.tagHandB.position.clone(), q: s.tagHandB.quaternion.clone(), s: s.tagHandB.scale.clone(), v: false });

  // ---- the sock package: on the rug -> in Mom's hands -> in Dottie's hands
  s.sock = mkSock(s, { pos: [SOCK[0], 0, SOCK[1]], rot: [0, 0.35, 0] });
  s.tagSock = mkTag(s, s.sock, 'bean', 0.1); s.tagSock.position.set(0.02, 0.1, 0.04); s.tagSock.rotation.set(0, 0, 0.12);
  s.rest.set(s.tagSock, { p: s.tagSock.position.clone(), q: s.tagSock.quaternion.clone(), s: s.tagSock.scale.clone(), v: true });
  s.sockMom = mkSock(s, {}); s.mom.hold('sock', s.sockMom, false, 'R'); s.sockMom.position.set(0.02, -0.26, 0.06); s.sockMom.rotation.set(PI, 0, 0);
  const st2 = mkTag(s, s.sockMom, 'bean', 0.1); st2.position.set(0.02, 0.1, 0.04);
  s.rest.set(s.sockMom, { p: s.sockMom.position.clone(), q: s.sockMom.quaternion.clone(), s: s.sockMom.scale.clone(), v: false });
  s.sockD = mkSock(s, {}); s.dottie.hold('sock', s.sockD, false, 'R'); s.sockD.position.set(0.03, -0.24, 0.05); s.sockD.rotation.set(PI, 0, 0);
  const st3 = mkTag(s, s.sockD, 'bean', 0.1); st3.position.set(0.02, 0.1, 0.04);
  s.rest.set(s.sockD, { p: s.sockD.position.clone(), q: s.sockD.quaternion.clone(), s: s.sockD.scale.clone(), v: false });

  // ---- Dottie's blue marker (right hand) + its cap
  s.marker = mkMarker(s, s.scene); s.dottie.hold('marker', s.marker, false, 'R'); s.marker.position.set(0, -0.22, 0.05); s.marker.rotation.set(0.4, 0, 0);
  s.rest.set(s.marker, { p: s.marker.position.clone(), q: s.marker.quaternion.clone(), s: s.marker.scale.clone(), v: false });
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
  s.setDoor(easeOut(seg(T, tm('b:mom-0.1'), tm('b:mom+0.4'))) * (1 - 0.6 * smooth(seg(T, tm('b:steal'), tm('b:steal+1.0')))));
  s.treeGlow.intensity = 1.6;
  for (const { m, ph } of s.twinkle) m.emissiveIntensity = 2.2 + 1.2 * sin(T * 2.2 + ph);

  // Dottie's tag: in her left hand until the slap, then on the present until Mom picks it up, then in Mom's hand (smeared from "WET")
  const tSlap = tm('w:slap:tag'), tPick = tm('w:wet:hmm+0.2'), tSmear = tm('w:wet:wet-0.1'), tDrop = tm('b:busted+0.3');
  s.dottie.hold('tagD', null, T < tSlap);
  s.tagBig.visible = T >= tSlap && T < tPick;
  if (T >= tSlap && T < tSlap + 0.25) { const k = easeOut(seg(T, tSlap, tSlap + 0.25)); s.tagBig.rotation.z = 0.06 + 0.35 * (1 - k) * cos(k * 9); }
  s.mom.hold('tagM', null, T >= tPick && T < tSmear);
  s.mom.hold('tagMs', null, T >= tSmear && T < tDrop);
  // Mom's "BEAN" tag: on the rug -> Dottie's left hand (plant) -> on the sock package
  const tGrab = tm('b:plant+0.35'), tStick = tm('b:plant+0.75');
  s.tagRug.visible = T < tGrab;
  s.dottie.hold('tagB', null, T >= tGrab && T < tStick);
  s.tagSock.visible = T >= tStick;
  if (T >= tStick && T < tStick + 0.25) s.tagSock.rotation.z = 0.12 + 0.3 * (1 - easeOut(seg(T, tStick, tStick + 0.25)));
  // the marker: in her right hand at the start (writing) and again in the loop
  const tCapOff = tm('e:payback');
  s.dottie.hold('marker', null, T < tm('w:slap:read') || T >= tCapOff);
  // sock package: rug -> Mom (picks it up at busted+0.95) -> Dottie (on "socks" in payback)
  s.mom.hold('sock', null, false); s.dottie.hold('sock', null, false);

  const momH = s.mom.headPos(new s.THREE.Vector3()), dH = s.dottie.headPos(new s.THREE.Vector3());
  s.fx.update(T, [
    { at: tm('w:slap:tag'), pos: [TAGP[0], TAGP[1] + 0.05, TAGP[2] + 0.05], kind: 'glint' },
    { at: tm('w:wet:wet'), pos: [momH.x + 0.12, momH.y - 0.22, momH.z + 0.2], kind: 'glint' },
    { at: tm('w:thanks:heart'), pos: [dH.x, dH.y + 0.2, dH.z], kind: 'gold' },
  ]);
}
