// dec24 — "When your sister eats ALL the candy canes"  (Sister Stories #21, Christmas; toy family, the cozy room at night, ~50 s)
// The first QUEST CHAIN Short (QUALITY.md 2026-12-17): four small problem -> payoff loops, each closed on screen.
// Frame 1: Dottie on the rug by the bare tree, crunching the LAST candy cane, sitting on a pile of wrappers. Bean: "You ate ALL the candy canes!"
// She panics and hooks the cane in her hair.  LOOP 1 "I don't even LIKE candy canes." -> "Then why is one in your HAIR?" -> "...It's a hair clip."
// LOOP 2 "And what are you SITTING on?" -> she stands: the wrapper pile -> "Wow, Bean. You're SO messy." While Bean yells MOM at the door she
// stuffs the wrappers into the stocking that says BEAN (hung on the couch arm).  LOOP 3 Mom: "Who ate the candy canes?" fake sobs "Bean did!",
// Bean: "Check EVERYWHERE!" -> Mom pulls the wrappers out of BEAN's stocking [REHOOK]. Whisper: "Merry Christmas, Bean."
// LOOP 4 trap: "Those were MAGIC candy canes. Whoever ate all TWELVE gets a WISH." -> "ME! I ate all TWELVE! I wish for a PONY!" ...Oops. BUSTED.
// Payback (callback to loop 1): Mom plucks the "hair clip" and gives it to Bean: "Nice hair CLIP."
// Ending A: Bean "Follow for more!"; Dottie snatches the cane out of his hand and crunches it -> loops to frame 1.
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

const pin = (s, o) => s.rest.set(o, { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), v: o.visible });   // re-record a prop's rest pose after placing it
const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI;

// ---- blocking marks
export const TREE = [-0.42, -1.98];
export const D_SIT = [-0.02, -1.2];                   // Dottie on the rug, on top of the wrapper pile
export const PILE = [-0.02, -1.22];
export const STK_B = [0.42, -1.5], STK_D = [0.6, -1.5];  // stockings on the front of the couch's left arm (x 0.5); BEAN nearer the tree
export const STK_Y = 0.5;
const HAIR_OFF = [0.17, 0.02, -0.02], HAIR_ROT = [0, PI, 0.75];   // the candy cane in Dottie's left bun (head space, metres)                              // top of the stockings
export const D_UP = [0.14, -0.9], D_ST = [0.38, -1.2], D_W = [-0.12, -0.6], D_END = [0.32, 0.2];
export const B0 = [1.05, -0.5], B_YELL = [0.42, 0.12], B1 = [0.95, -0.22], B_END = [0.68, 0.08];
export const MDOOR = [-2.05, 1.05], M1 = [-0.62, -1.0], M_ST = [0.12, -1.28], M_END = [-0.3, -0.5];

// ---- beats: timing, lines, sound, music. The action lives in scene.tracks + base().
const B = (id, o) => ({ id, ...o });
export const beats = [
  // Frame 1: crunch. Bean: "Dottie! You ate ALL the candy canes!"  she hooks the cane in her hair
  B('hook', { line: 'L01', pad: [0.0, 0.1], music: 'sneak', sfx: [{ at: 0.02, name: 'chomp', gain: 0.45 }, { at: 0.4, name: 'chomp', gain: 0.35 }, { at: 'w:hook:you', name: 'boing', gain: 0.18 }] }),
  // [LOOP 1] the lie
  B('like', { line: 'L02', pad: [0.05, 0.1], sfx: [{ at: 'w:like:like', name: 'sparkle', gain: 0.14 }] }),
  B('hair', { line: 'L03', pad: [0.05, 0.15], sfx: [{ at: 'w:hair:hair', name: 'sting', gain: 0.28 }] }),
  B('clip', { line: 'L04', pad: [0.15, 0.25], music: 'stop', sfx: [{ at: 'w:clip:clip', name: 'boing', gain: 0.25 }] }),
  // [LOOP 2] the pile
  B('sit', { line: 'L05', pad: [0.05, 0.1], music: 'sneak', sfx: [{ at: 'e:sit-0.2', name: 'rattle', gain: 0.3 }] }),
  B('reveal', { dur: 1.3, sfx: [{ at: 0.0, name: 'rattle', gain: 0.35 }, { at: 0.35, name: 'sting', gain: 0.3 }] }),
  B('messy', { line: 'L06', pad: [0.05, 0.15] }),
  // Bean goes to the door and yells; behind his back Dottie stuffs the wrappers into BEAN's stocking
  B('yell', { line: 'L07', pad: [0.5, 0.1], sfx: [{ at: 0.1, name: 'step', gain: 0.25 }] }),
  B('stash', { dur: 1.7, sfx: [{ at: 0.05, name: 'rattle', gain: 0.4 }, { at: 0.75, name: 'scratch', gain: 0.25 }, { at: 1.05, name: 'squish', gain: 0.35 }, { at: 1.3, name: 'rattle', gain: 0.25 }] }),
  // [LOOP 3] Mom
  B('enter', { line: 'L08', pad: [0.25, 0.15], music: 'stop', sfx: [{ at: 0.0, name: 'creak', gain: 0.45 }, { at: 'w:enter:canes', name: 'sting', gain: 0.25 }] }),
  B('sob', { line: 'L09', pad: [0.05, 0.1], music: 'bells' }),
  B('check', { line: 'L10', pad: [0.05, 0.2], sfx: [{ at: 'w:check:everywhere', name: 'whoosh', gain: 0.25 }] }),
  // [REHOOK] Mom pulls the wrappers out of BEAN's stocking
  B('stocking', { line: 'L11', pad: [0.55, 0.25], music: 'stop', sfx: [{ at: 0.1, name: 'step', gain: 0.3 }, { at: 0.55, name: 'step', gain: 0.25 }, { at: 0.85, name: 'rattle', gain: 0.45 }, { at: 'w:stocking:stocking', name: 'sting', gain: 0.45 }] }),
  B('merry', { line: 'L12', pad: [0.05, 0.25], music: 'sneak' }),
  // [LOOP 4] the trap
  B('magic', { line: 'L13', pad: [0.15, 0.1], music: 'stop', sfx: [{ at: 'w:magic:magic', name: 'shimmer', gain: 0.3 }] }),
  B('wish', { line: 'L14', pad: [0.05, 0.15], sfx: [{ at: 'w:wish:wish', name: 'sparkle', gain: 0.3 }] }),
  B('me', { line: 'L15', pad: [0.05, 0.2], music: 'sneak', sfx: [{ at: 0.0, name: 'ding', gain: 0.3 }, { at: 'w:me:pony', name: 'shimmer', gain: 0.25 }] }),
  B('oops', { line: 'L16', pad: [0.25, 0.25], music: 'stop', sfx: [{ at: 0.0, name: 'freeze', gain: 0.3 }] }),
  B('busted', { line: 'L17', pad: [0.05, 0.2], music: 'finale', sfx: [{ at: 'w:busted:busted', name: 'boing', gain: 0.35 }] }),
  // payback: Mom plucks the "hair clip" and hands it to Bean
  B('nice', { line: 'L18', pad: [0.45, 0.3], sfx: [{ at: 0.3, name: 'pop', gain: 0.3 }, { at: 'w:nice:clip', name: 'wah', gain: 0.22 }] }),
  // Ending A: "Follow for more!"  Dottie snatches the cane and crunches it -> frame 1
  B('follow', { line: 'L19', pad: [0.3, 0.9], sfx: [{ at: -0.75, name: 'whoosh', gain: 0.3 }, { at: -0.55, name: 'chomp', gain: 0.45 }, { at: -0.25, name: 'chomp', gain: 0.35 }] }),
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

// ---- tracks
export const scene = {
  tracks: {
    dottie: [
      { t: 0, at: D_SIT, face: 18, pose: CRUNCH, look: [0.1, 0.55, 0.2], expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      // "Dottie!" -> panic, the cane goes into her hair
      { t: 'w:hook:dottie+0.1', look: 'bean', expr: { eyes: 'shock', brows: 'raised', mouth: 'o', sweat: true } },
      { t: 'w:hook:dottie+0.25', pose: TO_HAIR, blend: 0.2 },
      { t: 'w:hook:all', pose: INNOCENT, blend: 0.3, expr: { eyes: 'open', brows: 'raised', mouth: 'flat' } },
      // [LOOP 1] innocent lie
      { t: 'b:like', look: 'bean', pose: INNOCENT, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      { t: 'w:hair:hair', expr: { eyes: 'wide', brows: 'worried', mouth: 'flat', sweat: true } },
      { t: 'b:clip+0.1', pose: PAT_HAIR, blend: 0.3, expr: { eyes: 'half', brows: 'neutral', mouth: 'flat' } },
      // [LOOP 2] stands up: the pile
      { t: 'w:sit:sitting', expr: { eyes: 'wide', brows: 'worried', mouth: 'o' } },
      { t: 'b:reveal+0.45', at: D_UP, leave: 'b:reveal', speed: 1.0, face: faceTo(D_UP, B0), turn: 0.3, look: 'bean', pose: {}, blend: 0.3, expr: { eyes: 'wide', brows: 'worried', mouth: 'flat', sweat: true } },
      { t: 'b:messy', face: faceTo(D_UP, B0), look: 'bean', pose: POSES.hips, blend: 0.3, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'w:messy:messy', pose: { armR: [70, 30, 0], elbowR: 8, armL: [-4, 14, 0], elbowL: 18 }, blend: 0.2, expr: { eyes: 'half', brows: 'skeptic', mouth: 'smirk' } },
      // behind Bean's back: scoop the pile, stuff it into BEAN's stocking
      { t: 'b:yell+0.35', at: [PILE[0] + 0.08, PILE[1] + 0.22], leave: 'b:yell', speed: 1.2, face: 180, turn: 0.25, look: [PILE[0], 0.05, PILE[1]], pose: SCOOP, blend: 0.25, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:stash+0.15', pose: ARMFUL, blend: 0.25 },
      { t: 'b:stash+0.7', at: D_ST, leave: 'b:stash+0.15', speed: 1.1, face: faceTo(D_ST, STK_B), turn: 0.2, look: [STK_B[0], 0.35, STK_B[1]], pose: STUFF, blend: 0.25 },
      { t: 'b:enter+0.5', at: D_W, leave: 'b:stash+1.05', speed: 1.0, face: faceTo(D_W, M1), turn: 0.3, look: 'mom', pose: { armL: [-20, 30, 0], elbowL: 95, armR: [-20, 30, 0], elbowR: 95 }, blend: 0.3, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      // fake tears, the peek
      { t: 'b:sob', face: faceTo(D_W, M1) + 95, turn: 0.3, look: null, pose: SOB, blend: 0.25, expr: { eyes: 'closed', brows: 'sad', mouth: 'frown' } },
      { t: 'w:sob:he', look: 'mom', pose: PEEK, blend: 0.25, expr: { eyes: 'half', brows: 'sad', mouth: 'frown' } },
      { t: 'w:sob:all', look: null, pose: SOB, blend: 0.2, expr: { eyes: 'closed', brows: 'sad', mouth: 'frown' } },
      { t: 'b:check', look: 'bean', pose: {}, blend: 0.3, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'w:stocking:stocking', look: 'bean', expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      // whisper to Bean behind Mom's back
      { t: 'b:merry+0.1', face: faceTo(D_W, B1), turn: 0.3, look: 'bean', pose: WHISPER, blend: 0.3, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'e:merry', face: faceTo(D_W, M_ST), turn: 0.3, look: 'mom', pose: {}, blend: 0.3, expr: { eyes: 'open', brows: 'raised', mouth: 'smile' } },
      // [LOOP 4] the trap: MAGIC -> eyes light up
      { t: 'b:magic+0.3', face: 40, turn: 0.4 },
      { t: 'w:magic:magic', expr: { eyes: 'wide', brows: 'raised', mouth: 'o' } },
      { t: 'w:wish:wish', pose: { armL: [52, -30, 0], elbowL: 120, armR: [52, -30, 0], elbowR: 120 }, blend: 0.3, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'b:me', pose: JUMP, blend: 0.15, look: 'mom', expr: { eyes: 'happy', brows: 'raised', mouth: 'scream' } },
      { t: 'w:me:i#2', pose: { armL: [150, -10, 0], elbowL: 10, armR: [-6, 30, 0], elbowR: 95 }, blend: 0.2, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'b:oops+0.1', face: 15, turn: 0.3, pose: OOPS, blend: 0.18, expr: { eyes: 'shock', brows: 'worried', mouth: 'flat', sweat: true } },
      { t: 'b:busted+0.1', look: 'bean', pose: {}, blend: 0.4, expr: { eyes: 'sad', brows: 'worried', mouth: 'frown', sweat: true } },
      { t: 'b:nice+0.2', look: 'mom', pose: { head: [8, 0, 0] }, blend: 0.3, expr: { eyes: 'wide', brows: 'worried', mouth: 'flat', sweat: true } },
      { t: 'w:nice:clip+0.2', pose: { head: [-12, 0, 0], armL: [-6, 10, 0], elbowL: 10, armR: [-6, 10, 0], elbowR: 10 }, blend: 0.35, expr: { eyes: 'sad', brows: 'sad', mouth: 'frown' } },
      // the loop: sneaks up behind Bean, snatches the cane, crunch
      { t: 'e:follow-1.0', at: D_END, via: [[0.3, -0.3]], leave: 'b:follow-0.1', gait: 'tiptoe', speed: 0.9, face: faceTo(D_END, B_END), look: 'bean', pose: { armR: [56, -8, 0], elbowR: 60, armL: [56, 8, 0], elbowL: 70, torso: [10, 0, 0] }, blend: 0.3, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'e:follow-0.8', pose: { armR: [80, 20, 0], elbowR: 10, armL: [-4, 14, 0], elbowL: 18 }, blend: 0.12 },
      { t: 'e:follow-0.6', face: 20, turn: 0.2, look: null, pose: CRUNCH_STAND, blend: 0.2, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
    ],
    bean: [
      { t: 0, at: B0, face: faceTo(B0, D_SIT), look: 'dottie', pose: { armL: [60, 30, 0], elbowL: 40, armR: [60, 30, 0], elbowR: 40 }, expr: { eyes: 'angry', brows: 'angry', mouth: 'scream' } },
      { t: 'b:like', pose: POSES.hips, blend: 0.3, expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      { t: 'b:hair', pose: { armR: [100, 20, 0], elbowR: 8, armL: [-4, 14, 0], elbowL: 18 }, blend: 0.25, expr: { eyes: 'half', brows: 'skeptic', mouth: 'smirk' } },
      { t: 'b:clip+0.6', pose: POSES.hips, blend: 0.3, expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      { t: 'b:sit', pose: { armR: [60, 10, 0], elbowR: 8, armL: [-4, 14, 0], elbowL: 18 }, blend: 0.25, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:reveal+0.3', look: [PILE[0], 0.05, PILE[1]], pose: { armL: [60, 30, 0], elbowL: 40, armR: [60, 30, 0], elbowR: 40 }, blend: 0.25, expr: { eyes: 'shock', brows: 'raised', mouth: 'o' } },
      { t: 'w:messy:messy', look: 'dottie', pose: { armL: [-20, 30, 0], elbowL: 10, armR: [-20, 30, 0], elbowR: 10 }, blend: 0.3, expr: { eyes: 'angry', brows: 'angry', mouth: 'frown' } },
      // to the door side and yells, back to Dottie
      { t: 'b:yell+0.5', at: B_YELL, leave: 'e:messy-0.45', speed: 1.2, face: faceTo(B_YELL, MDOOR), turn: 0.3, look: [MDOOR[0], 1.2, MDOOR[1]], pose: CUP, blend: 0.25, expr: { eyes: 'closed', brows: 'angry', mouth: 'scream' } },
      { t: 'e:yell+0.4', pose: POSES.hips, blend: 0.3, expr: { eyes: 'angry', brows: 'angry', mouth: 'flat' } },
      { t: 'b:enter+0.4', look: 'mom', expr: { eyes: 'open', brows: 'raised', mouth: 'smile' } },
      { t: 'b:sob+0.2', look: 'dottie', expr: { eyes: 'shock', brows: 'worried', mouth: 'o' } },
      { t: 'b:check', at: B1, leave: 'b:sob+0.6', speed: 1.1, face: faceTo(B1, M1), turn: 0.3, look: 'mom', pose: WIDE, blend: 0.25, expr: { eyes: 'angry', brows: 'angry', mouth: 'scream' } },
      { t: 'w:stocking:bean', face: faceTo(B1, M_ST), turn: 0.4, look: 'mom', pose: {}, blend: 0.3, expr: { eyes: 'wide', brows: 'raised', mouth: 'o' } },
      { t: 'w:stocking:stocking', expr: { eyes: 'shock', brows: 'worried', mouth: 'o', sweat: true } },
      { t: 'b:merry+0.2', look: 'dottie', pose: { armL: [-20, 30, 0], elbowL: 10, armR: [-20, 30, 0], elbowR: 10 }, expr: { eyes: 'angry', brows: 'angry', mouth: 'frown' } },
      { t: 'b:magic', look: 'mom', pose: {}, blend: 0.3, expr: { eyes: 'open', brows: 'raised', mouth: 'flat' } },
      { t: 'w:me:twelve', look: 'dottie', expr: { eyes: 'wide', brows: 'raised', mouth: 'grin' } },
      { t: 'b:busted', face: faceTo(B1, D_W), look: 'dottie', pose: JUMP, blend: 0.15, expr: { eyes: 'happy', brows: 'raised', mouth: 'scream' } },
      { t: 'e:busted+0.15', pose: POINT_R, blend: 0.3, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'w:nice:clip+0.3', face: faceTo(B1, M_ST), turn: 0.3, look: 'mom', pose: BEAN_HOLD, blend: 0.3, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      // to the front for the CTA, the cane in hand
      { t: 'b:follow+0.45', at: B_END, leave: 'w:nice:clip+0.45', speed: 1.0, face: 4, turn: 0.3, look: null, pose: BEAN_HOLD, blend: 0.3, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'w:follow:more', pose: { armR: [62, -6, 0], elbowR: 60, armL: [120, -10, 0], elbowL: 40 }, blend: 0.25 },
      { t: 'e:follow-0.7', look: 'dottie', face: faceTo(B_END, D_END), turn: 0.3, pose: { armR: [-6, 12, 0], elbowR: 18, armL: [-6, 12, 0], elbowL: 18 }, blend: 0.2, expr: { eyes: 'shock', brows: 'raised', mouth: 'o' } },
    ],
    mom: [
      { t: 0, at: MDOOR, face: 100, hide: true },
      { t: 'b:enter', hide: false, expr: { eyes: 'half', brows: 'angry', mouth: 'frown' } },
      { t: 'b:sob', at: M1, via: [[-1.25, 0.0]], leave: 'b:enter+0.1', speed: 1.1, face: faceTo(M1, D_W), look: 'dottie', pose: POSES.hips, expr: { eyes: 'half', brows: 'angry', mouth: 'frown' } },
      { t: 'b:sob+0.3', look: 'dottie', expr: { eyes: 'open', brows: 'worried', mouth: 'flat' } },
      { t: 'b:check+0.2', look: 'bean', expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      // searches: straight to the stockings, pulls out the wrappers from BEAN's
      { t: 'b:stocking+0.5', at: M_ST, leave: 'e:check-0.9', speed: 1.1, face: faceTo(M_ST, STK_B), turn: 0.3, look: [STK_B[0], 0.4, STK_B[1]], pose: MOM_BEND, blend: 0.35, expr: { eyes: 'squint', brows: 'skeptic', mouth: 'flat' } },
      { t: 'w:stocking:bean', face: faceTo(M_ST, B1), turn: 0.5, look: 'bean', pose: MOM_SHOW, blend: 0.4, expr: { eyes: 'half', brows: 'angry', mouth: 'frown' } },
      { t: 'b:magic', face: faceTo(M_ST, [0.45, -0.6]), turn: 0.4, look: 'dottie', pose: { armR: [-6, 30, 0], elbowR: 95, armL: [-6, 34, 0], elbowL: 95 }, blend: 0.35, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:wish', look: 'dottie', expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:oops', look: 'dottie', pose: POSES.hips, blend: 0.3, expr: { eyes: 'half', brows: 'skeptic', mouth: 'smirk' } },
      // payback: plucks the "hair clip", hands it to Bean
      { t: 'b:nice+0.1', face: faceTo(M_ST, D_W), turn: 0.3, look: 'dottie', pose: MOM_PLUCK, blend: 0.3, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'w:nice:clip+0.15', face: faceTo(M_ST, B1), turn: 0.4, look: 'bean', pose: MOM_GIVE, blend: 0.35, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      { t: 'e:follow-0.3', at: M_END, leave: 'b:follow+0.2', speed: 0.8, face: faceTo(M_END, B_END), look: 'bean', pose: POSES.hips },
    ],
  },

  camera: [
    cam.seg('room', 0, 'end', cam.take(
      // frame 1: low on Dottie crunching the cane, the bare tree behind her, the stockings on the couch arm (right)
      cam.F([0.2, 0.72, 0.15], [0.05, 0.45, -1.3], { fov: 50, focus: 'dottie' }), [
        { move: 'push', to: cam.F([0.18, 0.7, -0.1], [0.05, 0.45, -1.3], { fov: 50, focus: 'dottie' }), at: 0, dur: 1.8, ease: 'out', subject: ['dottie'] },
        // Bean in: two-shot, Dottie low left, Bean right
        { move: 'handover', to: TWO(D_SIT, B0, 22, { fov: 50, h: 0.85, lookY: 0.45, pad: 0.25, focus: 'dottie' }), at: 'b:like', dur: 1.2, subject: ['dottie', 'bean'] },
        // [LOOP 2] the stand-up: wide enough for the pile and Bean
        { move: 'handover', to: TWO(PILE, B0, 12, { fov: 52, h: 0.95, lookY: 0.4, pad: 0.3, focus: 'dottie' }), at: 'b:sit', dur: 1.2, subject: ['dottie'] },
        // the stash: Bean front-left yelling at the door, Dottie behind stuffing the stocking
        { move: 'handover', to: cam.F([1.25, 1.0, 1.55], [0.35, 0.45, -0.6], { fov: 56, focus: 'dottie' }), at: 'b:yell', dur: 1.2, subject: ['dottie', 'bean'] },
        // Mom in the door
        { move: 'handover', to: cam.F([0.9, 1.2, -1.0], 'mom', { fov: 54 }), at: 'b:enter-0.35', dur: 2.7, subject: 'mom' },
        // fake tears, Mom listening
        { move: 'handover', to: TWO(M1, D_W, 24, { fov: 48, h: 1.05, lookY: 0.75, pad: 0.25, focus: 'dottie' }), at: 'b:sob-0.2', dur: 1.6, subject: ['dottie', 'mom'] },
        // Bean: check everywhere
        { move: 'handover', to: cam.near('bean', { dist: 1.3, az: -30, h: 0.08, up: -0.05, fov: 42 }), at: 'b:check-0.3', dur: 1.7, subject: ['bean'] },
        // Mom to the stockings
        { move: 'handover', to: cam.F([0.15, 1.15, 0.65], [0.42, 0.62, -1.15], { fov: 56, focus: 'mom' }), at: 'b:stocking+0.1', dur: 1.3, subject: ['mom'] },
        // the whisper: the kids, Mom's back
        { move: 'handover', to: TWO(D_W, B1, 10, { fov: 48, h: 0.9, lookY: 0.6, pad: 0.25, focus: 'dottie' }), at: 'b:merry', dur: 1.1, subject: ['dottie', 'bean'] },
        // the trap: Mom and Dottie
        { move: 'handover', to: cam.F([0.55, 1.1, 0.6], [-0.02, 0.72, -0.95], { fov: 56, focus: 'mom' }), at: 'b:magic', dur: 1.3, subject: ['mom', 'dottie'] },
        { move: 'handover', to: cam.near('dottie', { dist: 1.5, az: 40, h: 0.12, up: 0.04, fov: 46 }), at: 'b:me', dur: 1.2, subject: ['dottie'] },
        // payback wide: Mom plucks the cane, hands it to Bean
        { move: 'handover', to: cam.F([-0.05, 1.1, 1.0], [0.3, 0.7, -0.85], { fov: 60, focus: 'mom' }), at: 'b:busted+1.0', dur: 1.2, subject: ['dottie', 'mom'] },
        // the CTA: Bean front, Dottie sneaking in behind
        { move: 'handover', to: cam.F([0.55, 0.85, 1.95], [0.5, 0.5, 0.1], { fov: 54, focus: 'bean' }), at: 'b:follow-0.3', dur: 1.3, subject: ['bean'] },
      ]),
    ),
    // inserts (hard cut-ins; the take keeps running underneath)
    cam.insert('w:hook:dottie-0.05', 1.05, null, { frame: cam.near('bean', { dist: 1.25, az: -35, h: 0.08, up: -0.04, fov: 42 }), to: cam.near('bean', { dist: 1.12, az: -35, h: 0.08, up: -0.04, fov: 42 }) }),
    cam.insert('w:hair:hair-0.1', 1.0, null, { frame: cam.F([0.42, 0.74, -0.3], [0.06, 0.64, -1.2], { fov: 40, focus: 'dottie' }), to: cam.F([0.4, 0.74, -0.4], [0.07, 0.64, -1.2], { fov: 40, focus: 'dottie' }) }),
    cam.insert('w:clip:hair-0.25', 1.0, null, { frame: cam.F([0.12, 0.62, -0.35], [0.0, 0.56, -1.2], { fov: 40, focus: 'dottie' }) }),
    cam.insert('b:reveal+0.55', 0.8, null, { frame: ON([PILE[0], 0.05, PILE[1]], -25, 0.6, { h: 0.55, fov: 40 }), to: ON([PILE[0], 0.05, PILE[1]], -25, 0.52, { h: 0.48, fov: 40 }) }),
    cam.insert('b:stash+0.95', 0.75, null, { frame: ON([STK_B[0] + 0.04, 0.38, STK_B[1]], 50, 0.8, { h: 0.15, fov: 40 }) }),
    cam.insert('b:enter', 1.05, null, { frame: cam.F([0.9, 1.2, -1.0], [-1.9, 1.05, 1.0], { fov: 50, focus: 'mom' }) }),
    cam.insert('w:enter:who-0.05', 1.0, null, { frame: cam.near('mom', { dist: 1.1, az: 150, h: 0.04, up: -0.03, fov: 40 }) }),
    cam.insert('b:sob', 1.3, null, { frame: TWO(M1, D_W, 24, { fov: 48, h: 1.05, lookY: 0.75, pad: 0.25, focus: 'dottie' }) }),
    cam.insert('w:sob:he', 0.9, null, { frame: cam.near('dottie', { dist: 1.15, az: -25, h: 0.06, up: -0.02, fov: 40 }) }),
    cam.insert('w:stocking:theyre-0.1', 1.3, null, { frame: ON([STK_B[0], 0.5, STK_B[1]], 40, 1.05, { h: 0.2, fov: 44 }) }),
    cam.insert('b:merry+0.1', 1.1, null, { frame: cam.near('dottie', { dist: 1.2, az: 40, h: 0.1, up: -0.08, fov: 40 }) }),
    cam.insert('w:wish:twelve-0.1', 1.3, null, { frame: cam.near('dottie', { dist: 1.15, az: 40, h: 0.06, up: -0.02, fov: 40 }) }),
    cam.insert('b:oops+0.15', 1.0, null, { frame: cam.near('dottie', { dist: 1.1, az: 15, h: 0.04, up: -0.02, fov: 40 }) }),
    cam.insert('b:busted', 1.1, null, { frame: TWO(D_W, B1, 8, { fov: 46, h: 0.9, lookY: 0.62, pad: 0.22, focus: 'bean' }) }),
  ],
};

// ---- props built in code
const RED = '#d4142c', WHITE = '#f6f3ee';
// a candy cane: striped shaft + hook, origin at the bottom of the shaft, hook toward +x
function mkCane(s, parent, len = 0.16) {
  const g = s.prim('group', [], { parent }), r = 0.011, n = 8, segH = len / n;
  for (let i = 0; i < n; i++) s.prim('cyl', [r, r, segH * 1.02], { color: i % 2 ? WHITE : RED, rough: 0.3, parent: g, pos: [0, segH * (i + 0.5), 0] });
  const R = 0.03, m = 7;                              // the hook: a half circle of short segments
  for (let k = 0; k < m; k++) {
    const a = (k + 0.5) / m * PI, x = R - R * cos(a), y = len + R * sin(a);
    s.prim('cyl', [r, r, R * PI / m * 1.25], { color: k % 2 ? WHITE : RED, rough: 0.3, parent: g, pos: [x, y, 0], rot: [0, 0, -a] });
  }
  return g;
}
// one crumpled wrapper: a small flat clear-ish piece with red/white bits
function mkWrapper(s, parent, seed) {
  const rr = k => { const x = sin(seed * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  const g = s.prim('group', [], { parent });
  s.prim('box', [0.075 + 0.03 * rr(1), 0.014, 0.045 + 0.02 * rr(2)], { color: '#f4f6f8', rough: 0.2, metal: 0.1, parent: g });
  for (const dx of [-0.022, 0.0, 0.022]) s.prim('box', [0.01, 0.018, 0.05], { color: RED, rough: 0.3, parent: g, pos: [dx, 0.002, 0], rot: [0, 0.5, 0] });
  g.rotation.set((rr(4) - 0.5) * 0.9, rr(5) * PI * 2, (rr(6) - 0.5) * 0.9); pin(s, g);
  return g;
}
function mkPile(s, o, n = 34, rad0 = 0.2) {
  const g = s.prim('group', [], o);
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996, d = rad0 * Math.sqrt((i + 0.5) / n), w = mkWrapper(s, g, i + 1);
    w.position.set(sin(a) * d, 0.03 + 0.05 * (1 - d / rad0) * ((i % 3) / 2), cos(a) * d); pin(s, w);
  }
  for (let i = 0; i < 3; i++) { const c = mkCane(s, g, 0.06); c.position.set(-0.08 + 0.08 * i, 0.03, 0.05 * (i - 1)); c.rotation.set(PI / 2, 0, 0.7 * i); pin(s, c); }
  return g;
}
function mkBunch(s, parent, n = 9) {                    // a handful/armful of wrappers
  const g = s.prim('group', [], { parent });
  for (let i = 0; i < n; i++) { const w = mkWrapper(s, g, i + 40); w.position.set(sin(i * 2.4) * 0.04, (i % 3) * 0.018, cos(i * 2.4) * 0.04); pin(s, w); }
  return g;
}
function mkStocking(s, o, name, col) {
  const g = s.prim('group', [], o);
  s.prim('box', [0.11, 0.24, 0.06], { color: col, rough: 0.8, parent: g, pos: [0, -0.15, 0] });                         // leg
  s.prim('box', [0.17, 0.09, 0.062], { color: col, rough: 0.8, parent: g, pos: [0.035, -0.255, 0] });                   // foot
  s.prim('sphere', [0.045], { color: col, rough: 0.8, parent: g, pos: [0.11, -0.255, 0] }).scale.set(1, 0.95, 0.68);
  s.prim('box', [0.135, 0.07, 0.075], { color: WHITE, rough: 0.9, parent: g, pos: [0, -0.02, 0] });                     // cuff
  s.prim('cyl', [0.003, 0.003, 0.05], { color: '#c9a24a', rough: 0.4, parent: g, pos: [0, 0.03, -0.02] });               // hook loop
  const lab = s.label(g, [], { w: 0.13, h: 0.06, bg: null, px: 512, draw: (c, cv) => {
    c.clearRect(0, 0, cv.width, cv.height); c.fillStyle = '#c8102e'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `bold ${name.length > 4 ? 150 : 190}px "DejaVu Sans", sans-serif`; c.fillText(name, cv.width / 2, cv.height / 2 + 8);
  } });
  lab.position.set(0, -0.02, 0.0385); pin(s, lab);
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
  // empty silver hooks where the candy canes hung
  [[0.42, 0.42, 0.3], [-0.2, 0.6, 0.32], [0.15, 0.95, 0.3], [-0.3, 1.0, 0.18], [0.05, 1.25, 0.24], [0.3, 0.72, 0.26]].forEach(([ax, y, d]) => {
    const a = ax * 3; s.prim('cyl', [0.003, 0.003, 0.05], { color: '#d9dde2', metal: 0.8, rough: 0.3, parent: tree, pos: [sin(a) * d, y, cos(a) * d + 0.02] });
  });
  s.treeGlow = s.addLight('point', { color: '#ffc27a', distance: 4.0, pos: [TREE[0] + 0.3, 1.1, TREE[1] + 0.7] });
  for (let k = 0; k < 15; k++) { const x = -2.1 + k * 0.3, col = cols[k % cols.length];
    const m = s.prim('sphere', [0.035], { color: col, emissive: col, ei: 3, pos: [x, 1.86 - 0.1 * sin(k / 14 * PI) + 0.035 * sin(k * 2.1), 2.36], cast: false }); s.twinkle.push({ m: m.material, ph: k * 0.9 }); }

  // ---- coffee table out of the way (room.glb parts)
  s.tbl = ['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3'].map(n => s.obj(n)).filter(Boolean).map(o => ({ o, p: o.position.clone() }));

  // ---- stockings on the front of the couch's left arm
  s.stkB = mkStocking(s, { pos: [STK_B[0], STK_Y, STK_B[1] + 0.035], rot: [0, 0, 0] }, 'BEAN', '#c42a2a');
  s.stkD = mkStocking(s, { pos: [STK_D[0], STK_Y, STK_D[1] + 0.035], rot: [0, 0, 0] }, 'DOTTIE', '#2f8f57');
  s.stuff = mkBunch(s, s.stkB, 10); s.stuff.position.set(0, 0.0, 0.0); s.stuff.scale.setScalar(1.1);   // wrappers sticking out of BEAN's stocking
  s.rest.set(s.stuff, { p: s.stuff.position.clone(), q: s.stuff.quaternion.clone(), s: s.stuff.scale.clone(), v: false });

  // ---- the wrapper pile Dottie sits on
  s.pile = mkPile(s, { pos: [PILE[0], 0, PILE[1]] });

  // ---- the candy cane: Dottie's hand -> her hair -> Mom's hand -> Bean's hand -> Dottie's hand (the loop)
  const hold = (who, key, hand, p, r) => { const c = mkCane(s, s.scene); s[who].hold(key, c, false, hand); c.position.set(...p); c.rotation.set(...r);
    s.rest.set(c, { p: c.position.clone(), q: c.quaternion.clone(), s: c.scale.clone(), v: false }); return c; };
  s.caneD = hold('dottie', 'cane', 'R', [0, -0.2, 0.04], [PI, 0, 0]);
  s.caneD2 = hold('dottie', 'cane2', 'R', [0, -0.2, 0.04], [PI, 0, 0]);
  s.caneM = hold('mom', 'cane', 'R', [0, -0.24, 0.03], [PI / 2, 0, 0]);
  s.caneB = hold('bean', 'cane', 'R', [0, -0.23, 0.03], [PI / 2, 0, 0]);
  s.caneHair = mkCane(s, s.scene, 0.15);
  s.rest.set(s.caneHair, { p: s.caneHair.position.clone(), q: s.caneHair.quaternion.clone(), s: s.caneHair.scale.clone(), v: false });
  // armful (Dottie) and handful (Mom) of wrappers
  s.armful = mkBunch(s, s.scene, 14); s.dottie.hold('armful', s.armful, false, 'R'); s.armful.position.set(-0.05, -0.24, 0.08);
  s.rest.set(s.armful, { p: s.armful.position.clone(), q: s.armful.quaternion.clone(), s: s.armful.scale.clone(), v: false });
  s.handful = mkBunch(s, s.scene, 10); s.mom.hold('handful', s.handful, false, 'R'); s.handful.position.set(0, -0.25, 0.06);
  s.rest.set(s.handful, { p: s.handful.position.clone(), q: s.handful.quaternion.clone(), s: s.handful.scale.clone(), v: false });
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

  // the cane
  const tHair = tm('w:hook:dottie+0.55'), tPluck = tm('w:nice:nice+0.05'), tGive = tm('w:nice:clip+0.35'), tSnatch = tm('e:follow-0.75');
  s.dottie.hold('cane', null, T < tHair);
  s.caneHair.visible = T >= tHair && T < tPluck;
  if (s.caneHair.visible) {                           // hooked into her left bun: placed in head space every frame
    const V = s.THREE.Vector3, q = s.dottie.head.getWorldQuaternion(new s.THREE.Quaternion()), hp = s.dottie.headPos(new V());
    s.caneHair.position.copy(hp).add(new V(...HAIR_OFF).applyQuaternion(q));
    s.caneHair.quaternion.copy(q).multiply(new s.THREE.Quaternion().setFromEuler(new s.THREE.Euler(...HAIR_ROT)));
  }
  s.mom.hold('cane', null, T >= tPluck && T < tGive);
  s.bean.hold('cane', null, T >= tGive && T < tSnatch);
  s.dottie.hold('cane2', null, T >= tSnatch);
  // the cane gets shorter while she crunches (frame 1 and the loop)
  const bite = x => 1 - 0.35 * x;
  if (T < tHair) s.caneD.scale.set(1, bite(sat(T / 1.0)), 1);
  if (T >= tSnatch) s.caneD2.scale.set(1, bite(sat((T - tSnatch) / 0.7)), 1);

  // the pile: under Dottie -> scooped (shrinks) -> armful -> BEAN's stocking
  const tScoop0 = tm('b:yell+0.35'), tScoop1 = tm('b:stash+0.15'), tStuff = tm('b:stash+0.95'), tPull = tm('w:stocking:theyre-0.15');
  const k = 1 - smooth(seg(T, tScoop0, tScoop1));
  s.pile.visible = k > 0.02; s.pile.scale.setScalar(Math.max(0.02, k));
  s.dottie.hold('armful', null, T >= tScoop1 - 0.1 && T < tStuff);
  s.stuff.visible = T >= tStuff;
  if (T >= tStuff) { const p = easeOut(seg(T, tStuff, tStuff + 0.3)); s.stuff.position.y = 0.02 + 0.045 * p - (T >= tPull ? 0.03 * smooth(seg(T, tPull, tPull + 0.3)) : 0); }
  s.mom.hold('handful', null, T >= tPull && T < tm('b:magic'));
  // the stocking swells when stuffed
  const sw = T >= tStuff ? 1 + 0.18 * easeOut(seg(T, tStuff, tStuff + 0.25)) * (T >= tPull ? 1 - smooth(seg(T, tPull, tPull + 0.3)) * 0.6 : 1) : 1;
  s.stkB.scale.set(sw, 1, sw);

  const dH = s.dottie.headPos(new s.THREE.Vector3());
  s.fx.update(T, [
    { at: tm('w:stocking:stocking'), pos: [STK_B[0], 0.5, STK_B[1] + 0.15], kind: 'glint' },
    { at: tm('w:wish:wish'), pos: [dH.x, dH.y + 0.25, dH.z], kind: 'gold' },
  ]);
}

