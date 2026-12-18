// dec18b — "When your sister SELLS you online"  (Sister Stories #25, same-day #roblox title test 18 Dec; toy family, cozy room at night, ~43 s)
// 30K-study fixes (research/2026-12-17): bigger premise, end ~2 s after BUSTED, comment-question ending (+ pinned comment).
// Frame 1: Dottie holds the tablet out at Bean: his photo, a red FOR SALE banner, $5. Bean: "Dottie! Why does my picture say FOR SALE?!"
// LOOP 1 "FIVE dollars." -> "FIVE DOLLARS?!" -> "...Fine. FOUR." (taps: $5 crossed out, $4)
// LOOP 2 the listing "Little brother. Barely used. SNORES." -> "I do NOT snore!" -> ding ding: SOLD -> "Someone BOUGHT you!" -> "MOM!"
// LOOP 3 Mom comes in with the ad on her phone; Dottie hides the tablet behind her back. Fake sobs: "He wants a NEW family!" [REHOOK]
// LOOP 4 the trap baits her pride: "Whoever took this photo... it's REALLY good." -> pulls the tablet out: "THANKS! I used the SPARKLE filter!" ...Oops. BUSTED.
// Payback: Mom takes the tablet: "Now YOUR tablet is for sale."  Ending: Bean asks the viewer; behind him Dottie snaps his photo again (flash) -> frame 1.
// One-scene episode (dec17 blocking): everyone on their own track, one continuous take + short inserts. The tablet/phone ride the character groups.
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
export const D0 = [0.05, -0.95], D_HIDE = [-0.12, -0.7], D_END = [0.25, -0.15];
export const B0 = [0.72, -0.35], B_YELL = [0.42, 0.12], B1 = [0.7, -0.3], B_END = [0.62, 0.25];
export const MDOOR = [-2.05, 1.05], M1 = [-0.75, -0.55], M_END = [-1.3, 0.2];
const F_D0 = faceTo(D0, B0), F_B0 = faceTo(B0, D0);

// ---- beats
const B = (id, o) => ({ id, ...o });
export const beats = [
  B('hook', { line: 'L01', pad: [0.0, 0.1], music: 'sneak', sfx: [{ at: 0.02, name: 'boing', gain: 0.2 }, { at: 'w:hook:sale', name: 'sting', gain: 0.3 }] }),
  B('price', { line: 'L02', pad: [0.05, 0.1], sfx: [{ at: 'w:price:five', name: 'ding', gain: 0.25 }] }),
  B('five', { line: 'L03', pad: [0.05, 0.1], music: 'stop', sfx: [{ at: 0.0, name: 'whoosh', gain: 0.22 }] }),
  B('four', { line: 'L04', pad: [0.1, 0.2], sfx: [{ at: 'w:four:four', name: 'plink', gain: 0.3 }] }),
  B('read', { line: 'L05', pad: [0.1, 0.1], music: 'sneak', sfx: [{ at: 'w:read:snores', name: 'boing', gain: 0.22 }] }),
  B('snore', { line: 'L06', pad: [0.05, 0.15], sfx: [{ at: 0.05, name: 'step', gain: 0.3 }] }),
  B('sold', { line: 'L07', pad: [0.55, 0.1], music: 'stop', sfx: [{ at: 0.0, name: 'ding', gain: 0.35 }, { at: 0.22, name: 'ding', gain: 0.35 }, { at: 'w:sold:bought', name: 'sting', gain: 0.35 }] }),
  B('yell', { line: 'L08', pad: [0.35, 0.1], sfx: [{ at: 0.05, name: 'step', gain: 0.25 }] }),
  B('enter', { line: 'L09', pad: [0.35, 0.15], music: 'stop', sfx: [{ at: 0.0, name: 'creak', gain: 0.45 }, { at: 'w:enter:online', name: 'sting', gain: 0.35 }] }),
  B('sob', { line: 'L10', pad: [0.05, 0.15], music: 'bells', sfx: [{ at: 'w:sob:new', name: 'whoosh', gain: 0.2 }] }),
  B('photo', { line: 'L11', pad: [0.05, 0.2], sfx: [{ at: 'w:photo:photo', name: 'whoosh', gain: 0.22 }] }),
  B('trap', { line: 'L12', pad: [0.2, 0.1], music: 'stop', sfx: [{ at: 'w:trap:really', name: 'shimmer', gain: 0.25 }] }),
  B('thanks', { line: 'L13', pad: [0.05, 0.2], music: 'sneak', sfx: [{ at: 0.0, name: 'pop', gain: 0.3 }, { at: 'w:thanks:sparkle', name: 'sparkle', gain: 0.3 }] }),
  B('oops', { line: 'L14', pad: [0.25, 0.25], music: 'stop', sfx: [{ at: 0.0, name: 'freeze', gain: 0.3 }] }),
  B('busted', { line: 'L15', pad: [0.05, 0.15], music: 'finale', sfx: [{ at: 'w:busted:busted', name: 'boing', gain: 0.35 }] }),
  B('payback', { line: 'L16', pad: [0.2, 0.25], sfx: [{ at: 0.1, name: 'whoosh', gain: 0.25 }, { at: 'w:payback:sale+0.3', name: 'wah', gain: 0.22 }] }),
  B('ask', { line: 'L17', pad: [0.25, 1.4], sfx: [{ at: -0.75, name: 'pop', gain: 0.3 }, { at: -0.55, name: 'sparkle', gain: 0.35 }] }),
];

// ---- poses
const SHOW = { armR: [78, -18, 0], elbowR: 40, armL: [78, 18, 0], elbowL: 40, torso: [-4, 0, 0] };              // tablet held out, screen to the front
const SHOW_HI = { armR: [96, -18, 0], elbowR: 30, armL: [96, 18, 0], elbowL: 30, torso: [-6, 0, 0], head: [6, 0, 0] };
const TAP = ({ t }) => ({ armR: [70, -18, 0], elbowR: 40, armL: [84 + 10 * Math.max(0, sin(t * 16)), 34, 0], elbowL: 70, head: [-10, 0, 0] });
const READ = { armR: [70, -18, 0], elbowR: 50, armL: [70, 18, 0], elbowL: 50, head: [-14, 0, -6] };
const BEHIND = { armL: [-34, 10, 0], elbowL: 40, armR: [-34, -10, 0], elbowR: 40, torso: [-4, 0, 0], head: [4, 0, 8] };     // tablet hidden behind her back
const SOB = ({ t }) => ({ armL: [66, -16, 0], elbowL: 100, armR: [66, -16, 0], elbowR: 100, head: [-8 + 4 * sin(t * 9), 0, 0], torso: [8 + 3 * sin(t * 9), 0, 0] });
const PEEK = { armL: [66, -16, 0], elbowL: 100, armR: [40, 10, 0], elbowR: 70, head: [-4, -10, 0], torso: [6, 0, 0] };
const JUMP_SHOW = ({ t }) => ({ armR: [110, -18, 0], elbowR: 24, armL: [110, 18, 0], elbowL: 24, torso: [-6, 0, 0], lift: 0.05 * Math.abs(sin(t * 8)) });
const OOPS = { armL: [62, -22, 0], elbowL: 125, armR: [62, -22, 0], elbowR: 125, head: [-6, 0, 0], torso: [4, 0, 0] };
const CUP = { armL: [120, -40, 0], elbowL: 110, armR: [120, -40, 0], elbowR: 110, torso: [-6, 0, 0], head: [12, 0, 0] };
const FISTS = ({ t }) => ({ armL: [30, 30, 0], elbowL: 100, armR: [30, 30, 0], elbowR: 100, torso: [4, 0, 0], lift: 0.03 * Math.abs(sin(t * 10)) });
const POINT_R = { armR: [82, 4, 0], elbowR: 6, armL: [-4, 14, 0], elbowL: 18 };
const MOM_PHONE = { armR: [64, -12, 0], elbowR: 60, armL: [-6, 34, 0], elbowL: 95, head: [-14, 0, 0] };          // looking at the ad on her phone
const MOM_SHOWPH = { armR: [82, -6, 0], elbowR: 20, armL: [-6, 34, 0], elbowL: 95 };                            // holds the phone out at Bean
const MOM_TAB = { armR: [62, -16, 0], elbowR: 50, armL: [62, 16, 0], elbowL: 50, head: [-6, 0, 0] };            // holding the tablet
const ASK = { armR: [60, -10, 0], elbowR: 70, armL: [100, 20, 0], elbowL: 30 };

// ---- camera helpers (dec17)
const TWO = (A, Bp, az, { fov = 50, h = 0.95, lookY = 0.6, pad = 0.3, focus = null } = {}) => {
  const r = az * PI / 180, mid = [(A[0] + Bp[0]) / 2, (A[1] + Bp[1]) / 2], span = Math.abs((Bp[0] - A[0]) * Math.cos(r) - (Bp[1] - A[1]) * Math.sin(r));
  const halfW = span / 2 + pad; let d = halfW / (Math.tan(fov * PI / 360) * 9 / 16);
  const lim = 2.1, sx = Math.sin(r), sz = Math.cos(r);
  const dMax = Math.min(sx > 1e-3 ? (lim - mid[0]) / sx : sx < -1e-3 ? (-lim - mid[0]) / sx : 99, sz > 1e-3 ? (lim - mid[1]) / sz : sz < -1e-3 ? (-lim - mid[1]) / sz : 99);
  if (d > dMax) { d = dMax; fov = Math.min(72, 2 * Math.atan(halfW / d * 16 / 9) * 180 / PI); }
  return cam.F([mid[0] + sx * d, h, mid[1] + sz * d], [mid[0], lookY, mid[1]], { fov, focus });
};
// a point in front of a character standing at mark P facing `face` degrees (dist forward, y up)
const fwd = (P, face, dist, y) => [P[0] + sin(rad(face)) * dist, y, P[1] + cos(rad(face)) * dist];
const TAB_Y = 0.6;                                           // tablet centre height (world) when Dottie holds it out
const TAB_AT = fwd(D0, F_D0, 0.3, TAB_Y);                    // where the screen is in frame 1
// screen close-up: the camera sits between Bean and the tablet, looking at the screen
const SCREEN = (d = 0.9, fov = 42) => cam.F(fwd(D0, F_D0 + 28, 0.3 + d, TAB_Y + 0.12), [TAB_AT[0], TAB_Y + 0.16, TAB_AT[2]], { fov, focus: 'dottie' });
const OTS = (back, side, y) => { const f = rad(F_B0); return [B0[0] - sin(f) * back - cos(f) * side, y, B0[1] - cos(f) * back + sin(f) * side]; };

// ---- tracks
const EXPR = (eyes, brows, mouth, extra = {}) => ({ eyes, brows, mouth, ...extra });
export const scene = {
  tracks: {
    dottie: [
      { t: 0, at: D0, face: F_D0, look: 'bean', pose: SHOW, expr: EXPR('half', 'raised', 'smirk') },
      { t: 'b:price', pose: SHOW, expr: EXPR('happy', 'raised', 'grin') },
      { t: 'b:five+0.1', expr: EXPR('half', 'raised', 'smirk') },
      // LOOP 1: "Fine. FOUR." taps the screen
      { t: 'b:four', pose: TAP, blend: 0.2, look: [TAB_AT[0], TAB_AT[1], TAB_AT[2]], expr: EXPR('half', 'skeptic', 'flat') },
      { t: 'w:four:four+0.2', pose: SHOW, blend: 0.25, look: 'bean', expr: EXPR('happy', 'raised', 'smile') },
      // LOOP 2: reads the listing off the side of the screen
      { t: 'b:read', pose: READ, blend: 0.3, look: [TAB_AT[0], TAB_AT[1] - 0.05, TAB_AT[2]], expr: EXPR('half', 'raised', 'smile') },
      { t: 'w:read:snores', look: 'bean', expr: EXPR('happy', 'raised', 'grin') },
      { t: 'b:snore+0.3', pose: SHOW, blend: 0.3, expr: EXPR('half', 'raised', 'smirk') },
      // ding ding: SOLD
      { t: 'b:sold+0.25', pose: SHOW_HI, blend: 0.2, look: [TAB_AT[0], TAB_AT[1] + 0.1, TAB_AT[2]], expr: EXPR('shock', 'raised', 'o') },
      { t: 'w:sold:someone', look: 'bean', pose: JUMP_SHOW, blend: 0.2, expr: EXPR('happy', 'raised', 'scream') },
      // LOOP 3: Mom! -> tablet behind the back, angel face
      { t: 'b:enter+0.4', at: D_HIDE, leave: 'b:yell+0.2', speed: 1.2, face: faceTo(D_HIDE, M1) - 20, turn: 0.3, look: 'mom', pose: BEHIND, blend: 0.3, expr: EXPR('wide', 'worried', 'flat', { sweat: true }) },
      { t: 'b:enter+1.4', expr: EXPR('happy', 'raised', 'smile', { sweat: false }) },
      { t: 'b:sob', look: null, pose: SOB, blend: 0.25, expr: EXPR('closed', 'sad', 'frown') },
      { t: 'w:sob:wants', look: 'bean', pose: PEEK, blend: 0.25, expr: EXPR('half', 'sad', 'smirk') },
      { t: 'w:sob:family', look: null, pose: SOB, blend: 0.2, expr: EXPR('closed', 'sad', 'frown') },
      { t: 'b:photo+0.2', look: 'bean', pose: BEHIND, blend: 0.3, expr: EXPR('half', 'raised', 'smirk') },
      // LOOP 4: the trap
      { t: 'w:trap:really', look: 'mom', expr: EXPR('happy', 'raised', 'grin') },
      { t: 'b:thanks', face: faceTo(D_HIDE, M1), turn: 0.2, pose: JUMP_SHOW, blend: 0.15, look: 'mom', expr: EXPR('happy', 'raised', 'scream') },
      { t: 'b:oops+0.05', pose: SHOW, blend: 0.2, expr: EXPR('shock', 'worried', 'flat', { sweat: true }) },
      { t: 'b:busted+0.1', look: 'bean', expr: EXPR('sad', 'worried', 'frown', { sweat: true }) },
      // payback: Mom takes it
      { t: 'b:payback+0.35', look: 'mom', pose: { armL: [-6, 10, 0], elbowL: 10, armR: [-6, 10, 0], elbowR: 10, head: [8, 0, 0] }, blend: 0.3, expr: EXPR('sad', 'sad', 'frown', { sweat: false }) },
      // the loop: sneaks behind Bean, raises the tablet: flash
      { t: 'e:ask-0.9', at: D_END, leave: 'b:ask+0.1', gait: 'tiptoe', speed: 0.9, face: faceTo(D_END, B_END), look: 'bean', pose: SHOW, blend: 0.3, expr: EXPR('half', 'raised', 'smirk') },
      { t: 'e:ask-0.75', pose: SHOW_HI, blend: 0.15, expr: EXPR('happy', 'raised', 'grin') },
    ],
    bean: [
      { t: 0, at: B0, face: F_B0, look: 'dottie', pose: POINT_R, expr: EXPR('angry', 'angry', 'scream') },
      { t: 'b:price+0.2', pose: POSES.hips, blend: 0.3, expr: EXPR('half', 'skeptic', 'flat') },
      { t: 'b:five', pose: FISTS, blend: 0.2, expr: EXPR('shock', 'angry', 'scream') },
      { t: 'e:five', pose: POSES.hips, blend: 0.3, expr: EXPR('angry', 'angry', 'frown') },
      { t: 'w:read:snores+0.1', expr: EXPR('shock', 'angry', 'o') },
      { t: 'b:snore', pose: FISTS, blend: 0.15, expr: EXPR('angry', 'angry', 'scream') },
      { t: 'e:snore', pose: POSES.hips, blend: 0.3, expr: EXPR('angry', 'angry', 'frown') },
      { t: 'w:sold:bought', pose: { armL: [40, 30, 0], elbowL: 60, armR: [40, 30, 0], elbowR: 60 }, blend: 0.2, expr: EXPR('shock', 'worried', 'o', { sweat: true }) },
      // MOM!
      { t: 'b:yell+0.3', at: B_YELL, leave: 'e:sold-0.7', speed: 1.3, face: faceTo(B_YELL, MDOOR), turn: 0.3, look: [MDOOR[0], 1.2, MDOOR[1]], pose: CUP, blend: 0.25, expr: EXPR('closed', 'angry', 'scream', { sweat: false }) },
      { t: 'e:yell+0.3', pose: POSES.hips, blend: 0.3, expr: EXPR('angry', 'angry', 'flat') },
      { t: 'w:enter:why', look: 'mom', expr: EXPR('shock', 'worried', 'o', { sweat: true }) },
      { t: 'b:sob+0.3', look: 'dottie', face: faceTo(B_YELL, D_HIDE), turn: 0.3, expr: EXPR('shock', 'angry', 'o', { sweat: false }) },
      { t: 'b:photo', at: B1, leave: 'e:sob-1.0', speed: 1.1, face: faceTo(B1, D_HIDE), turn: 0.3, look: 'mom', pose: POINT_R, blend: 0.25, expr: EXPR('angry', 'angry', 'scream') },
      { t: 'e:photo+0.1', pose: POSES.hips, blend: 0.3, expr: EXPR('angry', 'angry', 'frown') },
      { t: 'b:trap', look: 'mom', expr: EXPR('open', 'raised', 'flat') },
      { t: 'w:thanks:sparkle', look: 'dottie', expr: EXPR('wide', 'raised', 'grin') },
      { t: 'b:busted', look: 'dottie', pose: POINT_R, blend: 0.15, expr: EXPR('happy', 'raised', 'scream') },
      { t: 'e:busted+0.2', pose: POSES.hips, blend: 0.3, expr: EXPR('happy', 'raised', 'grin') },
      // to the front for the question
      { t: 'b:ask+0.3', at: B_END, leave: 'e:payback-0.6', speed: 1.1, face: 6, turn: 0.3, look: null, pose: ASK, blend: 0.3, expr: EXPR('happy', 'raised', 'grin') },
      { t: 'e:ask-0.7', look: 'dottie', face: faceTo(B_END, D_END), turn: 0.3, pose: { armL: [40, 30, 0], elbowL: 60, armR: [40, 30, 0], elbowR: 60 }, blend: 0.2, expr: EXPR('shock', 'raised', 'o') },
    ],
    mom: [
      { t: 0, at: MDOOR, face: 100, hide: true },
      { t: 'b:enter', hide: false, pose: MOM_SHOWPH, expr: EXPR('shock', 'worried', 'o') },
      { t: 'b:sob-0.3', at: M1, via: [[-1.35, 0.25]], leave: 'b:enter+0.15', speed: 1.1, face: faceTo(M1, B_YELL), look: 'bean', pose: MOM_SHOWPH, expr: EXPR('half', 'worried', 'flat') },
      { t: 'b:sob+0.3', face: faceTo(M1, D_HIDE), turn: 0.4, look: 'dottie', pose: POSES.hips, blend: 0.3, expr: EXPR('open', 'worried', 'flat') },
      { t: 'w:sob:family', look: 'bean', face: faceTo(M1, B1), turn: 0.4, expr: EXPR('half', 'angry', 'frown') },
      { t: 'b:photo+0.3', look: 'bean', expr: EXPR('half', 'skeptic', 'flat') },
      // the trap: admires the photo on her phone
      { t: 'b:trap', face: (faceTo(M1, D_HIDE) + faceTo(M1, B1)) / 2, turn: 0.4, look: null, pose: MOM_PHONE, blend: 0.3, expr: EXPR('half', 'raised', 'smirk') },
      { t: 'w:trap:its', look: 'dottie', expr: EXPR('half', 'raised', 'smile') },
      { t: 'b:oops', look: 'dottie', face: faceTo(M1, D_HIDE), turn: 0.4, pose: POSES.hips, blend: 0.3, expr: EXPR('half', 'skeptic', 'smirk') },
      // payback: takes the tablet
      { t: 'b:payback+0.1', pose: { armR: [80, -10, 0], elbowR: 20, armL: [-6, 34, 0], elbowL: 95, torso: [10, 0, 0] }, blend: 0.25, expr: EXPR('half', 'raised', 'smirk') },
      { t: 'b:payback+0.5', pose: MOM_TAB, blend: 0.3, expr: EXPR('happy', 'raised', 'smile') },
      { t: 'e:ask-1.0', at: M_END, leave: 'b:ask', speed: 0.8, face: faceTo(M_END, MDOOR), look: null, pose: MOM_TAB },
    ],
  },

  camera: [
    cam.seg('room', 0, 'end', cam.take(
      // frame 1: over Bean's shoulder onto Dottie holding the FOR SALE tablet out at him
      cam.F(OTS(0.35, 0.34, 0.82), [D0[0], 0.68, D0[1]], { fov: 42, focus: 'dottie' }), [
        { move: 'push', to: cam.F(OTS(0.2, 0.32, 0.8), [D0[0], 0.68, D0[1]], { fov: 42, focus: 'dottie' }), at: 0, dur: 2.0, ease: 'out', subject: ['dottie'] },
        { move: 'handover', to: TWO(D0, B0, 15, { fov: 50, h: 0.85, lookY: 0.55, pad: 0.25, focus: 'dottie' }), at: 'b:price', dur: 1.2, subject: ['dottie', 'bean'] },
        { move: 'handover', to: TWO(D0, B0, 0, { fov: 50, h: 0.85, lookY: 0.55, pad: 0.25, focus: 'bean' }), at: 'b:snore', dur: 1.2, subject: ['dottie', 'bean'] },
        // MOM! Bean at the front yelling at the door, Dottie behind
        { move: 'handover', to: cam.F([1.35, 1.0, 1.55], [0.25, 0.55, -0.45], { fov: 56, focus: 'bean' }), at: 'b:yell-0.2', dur: 1.0, subject: ['bean'] },
        // Mom in the door with the phone
        { move: 'handover', to: cam.F([0.4, 1.2, -1.2], 'mom', { fov: 56 }), at: 'b:enter-0.3', dur: 2.0, subject: 'mom' },
        { move: 'handover', to: TWO(M1, D_HIDE, 40, { fov: 50, h: 1.05, lookY: 0.78, pad: 0.45, focus: 'dottie' }), at: 'b:sob-0.2', dur: 1.4, subject: ['dottie', 'mom'] },
        { move: 'handover', to: TWO(D_HIDE, B1, 15, { fov: 50, h: 0.9, lookY: 0.6, pad: 0.25, focus: 'bean' }), at: 'b:photo-0.2', dur: 1.2, subject: ['dottie', 'bean'] },
        // the trap: Mom + Dottie
        { move: 'handover', to: TWO(M1, D_HIDE, 40, { fov: 50, h: 1.05, lookY: 0.78, pad: 0.3, focus: 'mom' }), at: 'b:trap', dur: 1.3, subject: ['mom', 'dottie'] },
        { move: 'handover', to: cam.near('dottie', { dist: 1.45, az: -18, h: 0.15, up: 0.04, fov: 46 }), at: 'b:thanks', dur: 1.0, subject: ['dottie'] },
        // payback wide
        { move: 'handover', to: TWO(M1, D_HIDE, 30, { fov: 54, h: 1.15, lookY: 0.85, pad: 0.55, focus: 'mom' }), at: 'b:payback-0.2', dur: 1.0, subject: ['dottie', 'mom'] },
        // the question: Bean front, Dottie sneaking in behind
        { move: 'handover', to: cam.F([0.6, 0.85, 1.85], [0.45, 0.52, -0.1], { fov: 54, focus: 'bean' }), at: 'b:ask-0.2', dur: 1.1, subject: ['bean'] },
      ]),
    ),
    // inserts (hard cut-ins; the take keeps running underneath)
    cam.insert('w:hook:dottie+0.12', 1.0, null, { frame: cam.near('bean', { dist: 1.2, az: -100, h: 0.08, up: -0.04, fov: 42 }), to: cam.near('bean', { dist: 1.08, az: -100, h: 0.08, up: -0.04, fov: 42 }) }),
    cam.insert('w:hook:say', 1.0, null, { frame: SCREEN(0.95), to: SCREEN(0.85) }),
    cam.insert('b:five', 1.4, null, { frame: cam.near('bean', { dist: 1.1, az: -110, h: 0.06, up: -0.04, fov: 42 }) }),
    cam.insert('w:four:four-0.1', 1.1, null, { frame: SCREEN(0.85) }),
    cam.insert('w:read:barely-0.05', 1.9, null, { frame: SCREEN(0.85), to: SCREEN(0.75) }),
    cam.insert('b:snore', 1.5, null, { frame: cam.near('bean', { dist: 1.15, az: -105, h: 0.06, up: -0.04, fov: 42 }) }),
    cam.insert('b:sold+0.05', 1.0, null, { frame: SCREEN(0.8) }),
    cam.insert('w:sold:someone-0.05', 0.9, null, { frame: cam.near('dottie', { dist: 1.25, az: 18, h: 0.08, up: -0.02, fov: 42 }) }),
    cam.insert('w:enter:why', 1.3, null, { frame: cam.near('bean', { dist: 1.15, az: -50, h: 0.04, up: -0.06, fov: 42 }) }),
    cam.insert('w:trap:photo-0.2', 1.2, null, { frame: cam.near('mom', { dist: 1.7, az: 70, h: 0.04, up: -0.06, fov: 40 }) }),
    cam.insert('w:thanks:sparkle-0.1', 1.0, null, { frame: cam.near('dottie', { dist: 1.2, az: -22, h: 0.06, up: -0.02, fov: 40 }) }),
    cam.insert('b:oops+0.1', 1.1, null, { frame: cam.near('dottie', { dist: 1.15, az: -22, h: 0.04, up: -0.02, fov: 40 }) }),
    cam.insert('b:busted', 1.0, null, { frame: TWO(D_HIDE, B1, 12, { fov: 46, h: 0.9, lookY: 0.62, pad: 0.22, focus: 'bean' }) }),
  ],
};

// ---- props built in code
const RED = '#d4142c', INK = '#1d2330';
function drawBean(c, x, y, s) {            // Bean's "photo": head, hair, shocked face, plus the sparkle filter
  c.fillStyle = '#bfe3ff'; c.fillRect(x - s * 0.62, y - s * 0.62, s * 1.24, s * 1.24);
  c.fillStyle = '#F7C59A'; c.fillRect(x - s * 0.36, y - s * 0.3, s * 0.72, s * 0.66);
  c.fillStyle = '#6b3b1f'; c.fillRect(x - s * 0.4, y - s * 0.42, s * 0.8, s * 0.18);
  c.fillStyle = INK; c.beginPath(); c.arc(x - s * 0.14, y, s * 0.06, 0, 7); c.arc(x + s * 0.14, y, s * 0.06, 0, 7); c.fill();
  c.beginPath(); c.ellipse(x, y + s * 0.2, s * 0.08, s * 0.1, 0, 0, 7); c.fill();
  c.fillStyle = '#ffe14a';
  const star = (sx, sy, r) => { c.beginPath(); for (let k = 0; k < 8; k++) { const a = k * PI / 4, rr = k % 2 ? r * 0.35 : r; c.lineTo(sx + cos(a) * rr, sy + sin(a) * rr); } c.closePath(); c.fill(); };
  star(x - s * 0.48, y - s * 0.45, s * 0.12); star(x + s * 0.5, y - s * 0.2, s * 0.09); star(x + s * 0.42, y + s * 0.48, s * 0.12); star(x - s * 0.45, y + s * 0.35, s * 0.08);
}
function drawAd(c, cv, state) {           // state 0: $5 | 1: $4 (5 crossed out) | 2: $4 + SOLD!
  const W = cv.width, H = cv.height;
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H);
  c.fillStyle = RED; c.fillRect(0, 0, W, H * 0.2);
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `bold ${H * 0.15}px "DejaVu Sans", sans-serif`; c.fillText('FOR SALE', W / 2, H * 0.105);
  drawBean(c, W * 0.3, H * 0.55, H * 0.42);
  c.fillStyle = '#18a03a'; c.font = `bold ${H * 0.24}px "DejaVu Sans", sans-serif`;
  if (state === 0) c.fillText('$5', W * 0.76, H * 0.44);
  else {
    c.fillStyle = '#999'; c.font = `bold ${H * 0.13}px "DejaVu Sans", sans-serif`; c.fillText('$5', W * 0.76, H * 0.32);
    c.strokeStyle = RED; c.lineWidth = H * 0.025; c.beginPath(); c.moveTo(W * 0.68, H * 0.36); c.lineTo(W * 0.84, H * 0.27); c.stroke();
    c.fillStyle = '#18a03a'; c.font = `bold ${H * 0.24}px "DejaVu Sans", sans-serif`; c.fillText('$4', W * 0.76, H * 0.52);
  }
  c.fillStyle = INK; c.font = `bold ${H * 0.065}px "DejaVu Sans", sans-serif`;
  c.fillText('Little brother', W * 0.76, H * 0.7); c.fillText('Barely used', W * 0.76, H * 0.79); c.fillText('Snores', W * 0.76, H * 0.88);
  if (state === 2) {
    c.save(); c.translate(W * 0.5, H * 0.56); c.rotate(-0.25);
    c.strokeStyle = RED; c.lineWidth = H * 0.03; c.strokeRect(-W * 0.3, -H * 0.13, W * 0.6, H * 0.26);
    c.fillStyle = RED; c.font = `bold ${H * 0.2}px "DejaVu Sans", sans-serif`; c.fillText('SOLD!', 0, 0); c.restore();
  }
}
// a tablet (or phone) on a character group: returns { g, screens[] }. Sizes in world metres; the group is scaled by the character.
function mkDevice(s, who, { w, h, states, scaleK }) {
  const k = 1 / scaleK, g = s.prim('group', [], { parent: s[who].group });
  s.prim('box', [w * k, h * k, 0.012 * k], { color: '#2a2d36', rough: 0.4, parent: g });
  const screens = states.map(st => {
    const lab = s.label(g, [], { w: w * 0.9 * k, h: h * 0.88 * k, bg: '#ffffff', px: 768, emissive: 0.12, draw: (c, cv) => drawAd(c, cv, st) });
    lab.position.set(0, 0, 0.0065 * k); s.rest.set(lab, { p: lab.position.clone(), q: lab.quaternion.clone(), s: lab.scale.clone(), v: true });
    return lab;
  });
  return { g, screens, k };
}

export function setup(s) {
  // ---- Christmas tree in front of the window (dec17 recipe)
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
  s.tbl = ['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3'].map(n => s.obj(n)).filter(Boolean).map(o => ({ o, p: o.position.clone() }));

  // ---- the tablet: Dottie's, later Mom's; Mom's phone with the same ad
  s.tabD = mkDevice(s, 'dottie', { w: 0.3, h: 0.21, states: [0, 1, 2], scaleK: characters.dottie.scale });
  s.tabM = mkDevice(s, 'mom', { w: 0.3, h: 0.21, states: [2], scaleK: characters.mom.scale });
  s.phone = mkDevice(s, 'mom', { w: 0.085, h: 0.16, states: [1], scaleK: characters.mom.scale });
  s.fx = makeFx(s, 200);
  s.flash = s.addLight('point', { color: '#ffffff', distance: 3.0, pos: [0, 1, 0] });
}

// place a device in its character's group space: y = height (world m), z = forward (world m), flip = screen faces the holder
function place(dev, y, z, { flip = false, tilt = 0, x = 0, on = true } = {}) {
  const k = dev.k; dev.g.visible = on; dev.g.position.set(x * k, y * k, z * k); dev.g.rotation.set(rad(tilt), flip ? PI : 0, 0);
}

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

  // ---- Dottie's tablet: shown -> read -> SOLD -> hidden behind her back -> shown to Mom -> taken by Mom -> back with Dottie (loop)
  const tFour = tm('w:four:four'), tSold = tm('b:sold+0.25'), tHide = tm('b:enter+0.4'), tThanks = tm('b:thanks+0.1');
  const tTake = tm('b:payback+0.35'), tLoop = tm('e:ask-0.75');
  const st = T >= tLoop ? 0 : T < tFour ? 0 : T < tSold ? 1 : 2;
  s.tabD.screens.forEach((m, i) => { m.visible = i === st; });
  const dHas = T < tTake || T >= tLoop;
  if (!dHas) place(s.tabD, 0, 0, { on: false });
  else if (T >= tLoop) place(s.tabD, 0.78, 0.3, { tilt: -8 });
  else if (T >= tHide - 0.3 && T < tThanks) place(s.tabD, 0.42, -0.16, { flip: true, tilt: 10 });           // behind her back
  else if (T >= tThanks) place(s.tabD, 0.74, 0.3, { tilt: -6 });                                            // held high, shown to Mom
  else place(s.tabD, TAB_Y, 0.3, { tilt: -6 });
  // Mom: the phone with the ad until the trap, then Dottie's tablet
  place(s.phone, 0.82, 0.3, { x: -0.12, tilt: -10, on: T >= tm('b:enter') && T < tm('b:oops') });
  place(s.tabM, 0.8, 0.3, { flip: false, tilt: -10, on: T >= tTake && T < tLoop });

  // ---- the flash on the loop (her photo of Bean again)
  const fl = Math.exp(-Math.max(0, T - tm('e:ask-0.55')) * 9) * (T >= tm('e:ask-0.55') ? 1 : 0);
  const dH = s.dottie.headPos(new s.THREE.Vector3());
  s.fx.update(T, [
    { at: tm('w:thanks:sparkle'), pos: [dH.x, dH.y + 0.25, dH.z], kind: 'gold' },
    { at: tm('e:ask-0.55'), pos: [dH.x, dH.y - 0.1, dH.z + 0.2], kind: 'glint' },
  ]);
  s.flash.position.set(dH.x, dH.y - 0.05, dH.z + 0.3); s.flash.intensity = 6 * fl;
}
