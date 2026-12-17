// dec24b — "When your sister drinks Santa's MILK"  (Sister Stories #22, Christmas Eve; toy family, the cozy room at night, ~50 s)
// QUEST CHAIN (QUALITY.md 2026-12-17): four small problem -> payoff loops, each closed on screen.
// Frame 1: Christmas Eve. By the tree: Santa's plate (carrot + a FOR SANTA card). Dottie on her knees GULPING Santa's glass of milk.
// Bean: "That's SANTA'S milk!"  LOOP 1 "I'm ALLERGIC to milk." -> "Then why the milk MUSTACHE?" -> "...It's a Santa BEARD."
// LOOP 2 "What's behind your BACK?" -> the empty glass. Bean yells MOM; behind his back she wipes the mustache on her sleeve and, as the
// door opens, pushes the glass into his hands: "Quick, hold this!"  LOOP 3 Mom walks in with two mugs of cocoa (plant): "Who drank Santa's
// MILK?" fake sobs "Bean did!"; Bean: "Look at her milk MUSTACHE!" -> clean face, and Bean holds the glass [REHOOK]. "Merry Christmas Eve, Bean."
// LOOP 4 trap (pride): "Only a CHAMPION drinks that fast." -> "Thanks! I did it in FIVE seconds!" ...Oops. BUSTED.
// Payback (callback to loop 1): Mom hands Bean a cocoa. "Can I have cocoa too?" "Sorry, sweetie. You're ALLERGIC." (she sips the other one)
// Ending B: Bean's send line + "Follow for more!" on screen; behind him Dottie grabs his cocoa and gulps it (cocoa mustache) -> frame 1.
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

const pin = (s, o) => s.rest.set(o, { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), v: o.visible });
const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI;

// ---- blocking marks
export const TREE = [-0.42, -1.98];
export const D_SIT = [-0.02, -1.2];                   // Dottie on her knees by Santa's plate
export const PLATE = [0.24, -1.32];
export const STK_B = [0.42, -1.5], STK_D = [0.6, -1.5], STK_Y = 0.5;
export const D_UP = [0.14, -0.9], D_HAND = [0.78, 0.02], D_W = [-0.12, -0.6], D_END = [0.32, 0.2];
export const B0 = [1.05, -0.5], B_YELL = [0.42, 0.12], B1 = [0.95, -0.22], B_END = [0.68, 0.08];
export const MDOOR = [-2.05, 1.05], M1 = [-0.62, -1.0], M2 = [0.35, -0.72], M_END = [-0.3, -0.5];

// ---- beats: timing, lines, sound, music. The action lives in scene.tracks + base().
const B = (id, o) => ({ id, ...o });
export const beats = [
  // Frame 1: gulp gulp. Bean: "Dottie! That's SANTA'S milk!"  she hides the empty glass behind her back
  B('hook', { line: 'L01', pad: [0.0, 0.1], music: 'sneak', sfx: [{ at: 0.02, name: 'squish', gain: 0.3 }, { at: 0.3, name: 'squish', gain: 0.25 }, { at: 'w:hook:milk', name: 'boing', gain: 0.18 }] }),
  // [LOOP 1] the lie
  B('allergic', { line: 'L02', pad: [0.05, 0.1], sfx: [{ at: 'w:allergic:allergic', name: 'sparkle', gain: 0.14 }] }),
  B('stache', { line: 'L03', pad: [0.05, 0.15], sfx: [{ at: 'w:stache:mustache', name: 'sting', gain: 0.28 }] }),
  B('beard', { line: 'L04', pad: [0.15, 0.25], music: 'stop', sfx: [{ at: 'w:beard:beard', name: 'boing', gain: 0.25 }] }),
  // [LOOP 2] the glass behind her back
  B('back', { line: 'L05', pad: [0.05, 0.1], music: 'sneak', sfx: [{ at: 'w:back:back', name: 'sting', gain: 0.25 }] }),
  B('peek', { dur: 0.9, sfx: [{ at: 0.1, name: 'whoosh', gain: 0.2 }] }),
  // Bean yells; behind his back she wipes the mustache on her sleeve, then sneaks up and pushes the glass into his hands
  B('yell', { line: 'L06', pad: [0.4, 0.1], sfx: [{ at: 0.05, name: 'step', gain: 0.25 }] }),
  B('wipe', { dur: 1.3, sfx: [{ at: 0.15, name: 'whoosh', gain: 0.25 }, { at: 0.55, name: 'squeak', gain: 0.18 }] }),
  B('hold', { line: 'L07', pad: [0.8, 0.1], sfx: [{ at: 0.05, name: 'step', gain: 0.2 }, { at: 'w:hold:this', name: 'pop', gain: 0.3 }] }),
  // [LOOP 3] Mom with two cocoas
  B('enter', { line: 'L08', pad: [0.3, 0.15], music: 'stop', sfx: [{ at: 0.0, name: 'creak', gain: 0.45 }, { at: 'w:enter:milk', name: 'sting', gain: 0.25 }] }),
  B('sob', { line: 'L09', pad: [0.05, 0.1], music: 'bells' }),
  B('look', { line: 'L10', pad: [0.05, 0.2], sfx: [{ at: 'w:look:mustache', name: 'whoosh', gain: 0.25 }] }),
  // [REHOOK] her face is clean, and Bean has the glass
  B('clean', { line: 'L11', pad: [0.3, 0.25], music: 'stop', sfx: [{ at: 'w:clean:clean', name: 'sparkle', gain: 0.3 }, { at: 'w:clean:glass', name: 'sting', gain: 0.45 }] }),
  B('merry', { line: 'L12', pad: [0.05, 0.25], music: 'sneak' }),
  // [LOOP 4] the trap
  B('champ', { line: 'L13', pad: [0.15, 0.1], music: 'stop', sfx: [{ at: 'w:champ:champion', name: 'shimmer', gain: 0.3 }] }),
  B('five', { line: 'L14', pad: [0.05, 0.2], music: 'sneak', sfx: [{ at: 0.0, name: 'ding', gain: 0.3 }, { at: 'w:five:five', name: 'sparkle', gain: 0.25 }] }),
  B('oops', { line: 'L15', pad: [0.25, 0.25], music: 'stop', sfx: [{ at: 0.0, name: 'freeze', gain: 0.3 }] }),
  B('busted', { line: 'L16', pad: [0.05, 0.2], music: 'finale', sfx: [{ at: 'w:busted:busted', name: 'boing', gain: 0.35 }] }),
  // payback: a cocoa for Bean, none for the "allergic" one
  B('cocoa', { line: 'L17', pad: [0.45, 0.15], sfx: [{ at: 0.2, name: 'pop', gain: 0.25 }] }),
  B('sorry', { line: 'L18', pad: [0.1, 0.35], sfx: [{ at: 'w:sorry:allergic', name: 'wah', gain: 0.22 }] }),
  // Ending B: send line, "Follow for more!" on screen; Dottie snatches the cocoa and gulps it -> frame 1
  B('send', { line: 'L19', pad: [0.05, 1.3], cards: [{ style: 'label', text: 'Follow for more!', at: -1.6, y: 25, size: 64 }], sfx: [{ at: -0.95, name: 'whoosh', gain: 0.3 }, { at: -0.7, name: 'squish', gain: 0.3 }, { at: -0.4, name: 'squish', gain: 0.25 }] }),
];

// ---- poses
const KNEEL = { legL: 84, legR: 84, kneeL: 8, kneeR: 8, lift: -0.255, torso: [6, 0, 0] };
const GULP = ({ t }) => ({ ...KNEEL, armL: [80, -10, 0], elbowL: 90, armR: [-4, -18, 0], elbowR: 20, head: [22 + 3 * sin(t * 14), 0, 0], torso: [-6, 0, 0] });
const GULP_STAND = ({ t }) => ({ armL: [80, -10, 0], elbowL: 90, armR: [-4, -18, 0], elbowR: 20, head: [22 + 3 * sin(t * 14), 0, 0], torso: [-6, 0, 0] });
const BEHIND = { armR: [-40, 10, 0], elbowR: 40, armL: [-30, -10, 0], elbowL: 40 };          // hands (and the glass) behind her back
const K_BEHIND = { ...KNEEL, ...BEHIND, head: [4, 0, 10] };
const K_BEARD = { ...KNEEL, armR: [-40, 10, 0], elbowR: 40, armL: [70, -30, 0], elbowL: 115, head: [-8, 0, -6] };   // strokes the "beard"
const WIPE = ({ t }) => ({ ...BEHIND, armL: [92, -40 + 10 * sin(t * 12), 0], elbowL: 118, head: [6, 0, -8 * sin(t * 12)] });
const SHOVE = { armR: [70, 6, 0], elbowR: 20, armL: [70, -6, 0], elbowL: 20, torso: [10, 0, 0] };
const SOB = ({ t }) => ({ armL: [66, -16, 0], elbowL: 100, armR: [66, -16, 0], elbowR: 100, head: [-8 + 4 * sin(t * 9), 0, 0], torso: [8 + 3 * sin(t * 9), 0, 0] });
const PEEK = { armL: [60, -20, 0], elbowL: 90, armR: [40, 10, 0], elbowR: 70, head: [-4, -10, 0], torso: [6, 0, 0] };
const SWEET = { armL: [-20, 30, 0], elbowL: 95, armR: [-20, 30, 0], elbowR: 95, head: [4, 0, 8] };
const WHISPER = { armR: [70, -30, 0], elbowR: 120, armL: [-6, 18, 0], elbowL: 20, torso: [10, 0, 6], head: [4, 0, 10] };
const JUMP5 = ({ t }) => ({ armR: [160, 10, 0], elbowR: 6, armL: [-6, 30, 0], elbowL: 95, lift: 0.06 * Math.abs(sin(t * 8)) });   // five fingers up
const JUMP = ({ t }) => ({ armR: [150, 10, 0], elbowR: 10, armL: [150, -10, 0], elbowL: 10, lift: 0.06 * Math.abs(sin(t * 8)) });
const OOPS = { armL: [58, -22, 0], elbowL: 108, armR: [58, -22, 0], elbowR: 108, head: [-6, 0, 0], torso: [4, 0, 0] };
const PLEASE = { armL: [60, -26, 0], elbowL: 100, armR: [60, -26, 0], elbowR: 100, head: [10, 0, 8] };     // clasped hands, hopeful
const POINT_R = { armR: [82, 4, 0], elbowR: 6, armL: [-4, 14, 0], elbowL: 18 };
const CUP = { armL: [104, -46, 0], elbowL: 96, armR: [104, -46, 0], elbowR: 96, torso: [-6, 0, 0], head: [12, 0, 0] };
const WIDE = { armL: [80, 50, 0], elbowL: 10, armR: [80, 50, 0], elbowR: 10, torso: [-4, 0, 0] };
const BEAN_HOLD = { armR: [62, -6, 0], elbowR: 60, armL: [-4, 12, 0], elbowL: 18 };
const BEAN_TAKE = { armR: [62, -6, 0], elbowR: 60, armL: [55, 10, 0], elbowL: 55 };
const MOM_MUGS = { armR: [52, -8, 0], elbowR: 62, armL: [52, 8, 0], elbowL: 62 };
const MOM_GIVE = { armR: [70, 12, 0], elbowR: 16, armL: [52, 8, 0], elbowL: 62, torso: [8, 0, 0] };
const MOM_SIP = { armR: [-6, 34, 0], elbowR: 95, armL: [52, 24, 0], elbowL: 96, head: [16, 0, 0] };
const MOM_ONE = { armR: [-6, 34, 0], elbowR: 95, armL: [52, 8, 0], elbowL: 62 };

// ---- camera helpers (dec18/dec23/dec24)
const TWO = (A, B, az, { fov = 50, h = 0.95, lookY = 0.6, pad = 0.3, focus = null } = {}) => {
  const r = az * PI / 180, mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], span = Math.abs((B[0] - A[0]) * Math.cos(r) - (B[1] - A[1]) * Math.sin(r));
  const halfW = span / 2 + pad; let d = halfW / (Math.tan(fov * PI / 360) * 9 / 16);
  const lim = 2.1, sx = Math.sin(r), sz = Math.cos(r);
  const dMax = Math.min(sx > 1e-3 ? (lim - mid[0]) / sx : sx < -1e-3 ? (-lim - mid[0]) / sx : 99, sz > 1e-3 ? (lim - mid[1]) / sz : sz < -1e-3 ? (-lim - mid[1]) / sz : 99);
  if (d > dMax) { d = dMax; fov = Math.min(72, 2 * Math.atan(halfW / d * 16 / 9) * 180 / PI); }
  return cam.F([mid[0] + sx * d, h, mid[1] + sz * d], [mid[0], lookY, mid[1]], { fov, focus });
};
const ON = (P, az, d, { h = 0, fov = 38, focus = null } = {}) => { const r = az * PI / 180; return cam.F([P[0] + sin(r) * d, P[1] + h, P[2] + cos(r) * d], P, { fov, focus: focus ?? P }); };
const DFACE = cam.F([0.26, 0.6, 0.0], [-0.01, 0.5, -1.2], { fov: 38, focus: 'dottie' });           // Dottie's face, kneeling
const DFACE2 = cam.F([0.24, 0.58, -0.12], [-0.01, 0.5, -1.2], { fov: 36, focus: 'dottie' });

// ---- tracks
export const scene = {
  tracks: {
    dottie: [
      { t: 0, at: D_SIT, face: 14, pose: GULP, look: null, expr: { eyes: 'closed', brows: 'raised', mouth: 'o' } },
      // "Dottie!" -> the glass comes down, the mustache shows; the glass goes behind her back
      { t: 'w:hook:dottie+0.05', pose: { ...KNEEL, armR: [60, -10, 0], elbowR: 70, armL: [-4, 18, 0], elbowL: 20 }, blend: 0.18, look: 'bean', expr: { eyes: 'shock', brows: 'raised', mouth: 'o', sweat: true } },
      { t: 'w:hook:milk', pose: K_BEHIND, blend: 0.3, expr: { eyes: 'open', brows: 'raised', mouth: 'flat' } },
      // [LOOP 1] innocent lie
      { t: 'b:allergic', look: 'bean', pose: K_BEHIND, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      { t: 'w:stache:mustache', expr: { eyes: 'wide', brows: 'worried', mouth: 'flat', sweat: true } },
      { t: 'b:beard+0.1', pose: K_BEARD, blend: 0.3, expr: { eyes: 'half', brows: 'raised', mouth: 'smile' } },
      // [LOOP 2] stands up, glass behind her back
      { t: 'b:back', pose: K_BEHIND, blend: 0.3 },
      { t: 'w:back:back', expr: { eyes: 'wide', brows: 'worried', mouth: 'o' } },
      { t: 'b:peek+0.45', at: D_UP, leave: 'b:peek', speed: 1.0, face: faceTo(D_UP, B0), turn: 0.3, look: 'bean', pose: BEHIND, blend: 0.3, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile', sweat: true } },
      // behind Bean's back: wipe the mustache on her sleeve, sneak up, push the glass into his hands
      { t: 'b:wipe', face: -15, turn: 0.3, look: null, pose: WIPE, blend: 0.2, expr: { eyes: 'closed', brows: 'neutral', mouth: 'flat' } },
      { t: 'e:wipe-0.15', pose: BEHIND, blend: 0.2, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:hold+0.75', at: D_HAND, leave: 'e:wipe-0.3', gait: 'tiptoe', speed: 1.4, face: faceTo(D_HAND, B_YELL), turn: 0.2, look: 'bean', pose: BEHIND, blend: 0.2 },
      { t: 'w:hold:hold', pose: SHOVE, blend: 0.15, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:enter+1.1', at: D_W, leave: 'e:hold+0.05', speed: 1.3, face: faceTo(D_W, M1), turn: 0.3, look: 'mom', pose: SWEET, blend: 0.3, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      // fake tears, the peek
      { t: 'b:sob', face: faceTo(D_W, M1) + 95, turn: 0.3, look: null, pose: SOB, blend: 0.25, expr: { eyes: 'closed', brows: 'sad', mouth: 'frown' } },
      { t: 'w:sob:he', look: 'mom', pose: PEEK, blend: 0.25, expr: { eyes: 'half', brows: 'sad', mouth: 'frown' } },
      { t: 'w:sob:all', look: null, pose: SOB, blend: 0.2, expr: { eyes: 'closed', brows: 'sad', mouth: 'frown' } },
      // "look at her milk mustache!" -> she turns her clean face to Mom, all sweetness
      { t: 'w:look:look', face: faceTo(D_W, M1), turn: 0.3, look: 'mom', pose: SWEET, blend: 0.3, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile', blush: 0.6 } },
      { t: 'w:clean:glass', look: 'bean', expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      // whisper to Bean behind Mom's back
      { t: 'b:merry+0.1', face: faceTo(D_W, B1), turn: 0.3, look: 'bean', pose: WHISPER, blend: 0.3, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'e:merry', face: faceTo(D_W, M1), turn: 0.3, look: 'mom', pose: {}, blend: 0.3, expr: { eyes: 'open', brows: 'raised', mouth: 'smile' } },
      // [LOOP 4] the trap: CHAMPION -> chest out
      { t: 'w:champ:champion', look: 'mom', pose: POSES.hips, blend: 0.3, expr: { eyes: 'wide', brows: 'raised', mouth: 'grin' } },
      { t: 'b:five', pose: JUMP5, blend: 0.15, look: 'mom', expr: { eyes: 'happy', brows: 'raised', mouth: 'scream' } },
      { t: 'b:oops+0.1', face: 15, turn: 0.3, pose: OOPS, blend: 0.18, expr: { eyes: 'shock', brows: 'worried', mouth: 'flat', sweat: true } },
      { t: 'b:busted+0.1', look: 'bean', pose: {}, blend: 0.4, expr: { eyes: 'sad', brows: 'worried', mouth: 'frown', sweat: true } },
      // payback: hopeful... denied
      { t: 'b:cocoa+0.2', face: faceTo(D_W, M2), turn: 0.3, look: 'mom', pose: PLEASE, blend: 0.3, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile', blush: 0.5 } },
      { t: 'w:sorry:allergic+0.1', pose: { head: [-12, 0, 0], armL: [-6, 10, 0], elbowL: 10, armR: [-6, 10, 0], elbowR: 10 }, blend: 0.35, expr: { eyes: 'sad', brows: 'sad', mouth: 'frown' } },
      // the loop: sneaks up behind Bean, snatches the cocoa, gulps it
      { t: 'e:send-1.25', at: D_END, via: [[0.3, -0.3]], leave: 'b:send+0.2', gait: 'tiptoe', speed: 0.9, face: faceTo(D_END, B_END), look: 'bean', pose: { armR: [56, -8, 0], elbowR: 60, armL: [56, 8, 0], elbowL: 70, torso: [10, 0, 0] }, blend: 0.3, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'e:send-1.05', pose: { armR: [80, 20, 0], elbowR: 10, armL: [-4, 14, 0], elbowL: 18 }, blend: 0.12 },
      { t: 'e:send-0.85', face: 20, turn: 0.2, look: null, pose: GULP_STAND, blend: 0.2, expr: { eyes: 'closed', brows: 'raised', mouth: 'o' } },
    ],
    bean: [
      { t: 0, at: B0, face: faceTo(B0, D_SIT), look: 'dottie', pose: { armL: [60, 30, 0], elbowL: 40, armR: [60, 30, 0], elbowR: 40 }, expr: { eyes: 'angry', brows: 'angry', mouth: 'scream' } },
      { t: 'b:allergic', pose: POSES.hips, blend: 0.3, expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      { t: 'b:stache', pose: POINT_R, blend: 0.25, expr: { eyes: 'half', brows: 'skeptic', mouth: 'smirk' } },
      { t: 'b:beard+0.6', pose: POSES.hips, blend: 0.3, expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      { t: 'b:back', pose: POINT_R, blend: 0.25, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:peek+0.2', pose: POSES.hips, blend: 0.3, expr: { eyes: 'angry', brows: 'angry', mouth: 'frown' } },
      // to the door side and yells, back to Dottie
      { t: 'b:yell+0.4', at: B_YELL, leave: 'b:peek+0.3', speed: 1.2, face: faceTo(B_YELL, MDOOR), turn: 0.3, look: [MDOOR[0], 1.2, MDOOR[1]], pose: CUP, blend: 0.25, expr: { eyes: 'closed', brows: 'angry', mouth: 'scream' } },
      { t: 'e:yell+0.3', pose: POSES.hips, blend: 0.3, expr: { eyes: 'angry', brows: 'angry', mouth: 'flat' } },
      // the glass lands in his hands
      { t: 'w:hold:hold', look: 'dottie', face: faceTo(B_YELL, D_HAND) - 40, turn: 0.2, pose: BEAN_TAKE, blend: 0.15, expr: { eyes: 'wide', brows: 'raised', mouth: 'o' } },
      { t: 'b:enter+0.2', face: faceTo(B_YELL, M1), turn: 0.3, look: 'mom', pose: BEAN_HOLD, blend: 0.3, expr: { eyes: 'open', brows: 'raised', mouth: 'smile' } },
      { t: 'w:enter:milk', look: [B_YELL[0], 0.5, B_YELL[1] + 0.2], expr: { eyes: 'shock', brows: 'worried', mouth: 'o', sweat: true } },
      { t: 'b:sob+0.2', look: 'dottie', expr: { eyes: 'shock', brows: 'worried', mouth: 'o' } },
      { t: 'b:look', at: B1, leave: 'b:sob+0.6', speed: 1.1, face: faceTo(B1, D_W), turn: 0.3, look: 'dottie', pose: { ...BEAN_HOLD, armL: [82, -10, 0], elbowL: 6 }, blend: 0.25, expr: { eyes: 'angry', brows: 'angry', mouth: 'scream' } },
      { t: 'w:clean:face', face: faceTo(B1, M1), turn: 0.4, look: 'mom', pose: BEAN_HOLD, blend: 0.3, expr: { eyes: 'wide', brows: 'raised', mouth: 'o' } },
      { t: 'w:clean:glass', look: [B1[0], 0.5, B1[1] + 0.2], expr: { eyes: 'shock', brows: 'worried', mouth: 'o', sweat: true } },
      { t: 'b:merry+0.2', look: 'dottie', expr: { eyes: 'angry', brows: 'angry', mouth: 'frown' } },
      { t: 'b:champ', look: 'mom', expr: { eyes: 'open', brows: 'raised', mouth: 'flat' } },
      { t: 'w:five:five', look: 'dottie', expr: { eyes: 'wide', brows: 'raised', mouth: 'grin' } },
      { t: 'b:busted', face: faceTo(B1, D_W), look: 'dottie', pose: JUMP, blend: 0.15, expr: { eyes: 'happy', brows: 'raised', mouth: 'scream' } },
      { t: 'e:busted+0.15', pose: POINT_R, blend: 0.3, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'b:cocoa+0.1', face: faceTo(B1, M2), turn: 0.3, look: 'mom', pose: BEAN_TAKE, blend: 0.3, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'b:cocoa+0.7', pose: BEAN_HOLD, blend: 0.3 },
      // to the front for the CTA, cocoa in hand
      { t: 'b:send+0.45', at: B_END, leave: 'e:sorry-0.2', speed: 1.0, face: 4, turn: 0.3, look: null, pose: BEAN_HOLD, blend: 0.3, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'w:send:sister', pose: { armR: [62, -6, 0], elbowR: 60, armL: [120, -10, 0], elbowL: 40 }, blend: 0.25 },
      { t: 'e:send-0.95', look: 'dottie', face: faceTo(B_END, D_END), turn: 0.3, pose: { armR: [-6, 12, 0], elbowR: 18, armL: [-6, 12, 0], elbowL: 18 }, blend: 0.2, expr: { eyes: 'shock', brows: 'raised', mouth: 'o' } },
    ],
    mom: [
      { t: 0, at: MDOOR, face: 100, hide: true },
      { t: 'b:enter', hide: false, pose: MOM_MUGS, expr: { eyes: 'half', brows: 'angry', mouth: 'frown' } },
      { t: 'b:sob', at: M1, via: [[-1.25, 0.0]], leave: 'b:enter+0.1', speed: 1.1, face: faceTo(M1, B1), look: 'bean', pose: MOM_MUGS, expr: { eyes: 'half', brows: 'angry', mouth: 'frown' } },
      { t: 'b:sob+0.3', face: faceTo(M1, D_W), turn: 0.4, look: 'dottie', expr: { eyes: 'open', brows: 'worried', mouth: 'flat' } },
      { t: 'w:look:look', look: 'dottie', expr: { eyes: 'squint', brows: 'skeptic', mouth: 'flat' } },
      { t: 'w:clean:and', face: faceTo(M1, B1), turn: 0.4, look: 'bean', expr: { eyes: 'half', brows: 'angry', mouth: 'frown' } },
      { t: 'b:champ', face: faceTo(M1, D_W), turn: 0.4, look: 'dottie', expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:oops', look: 'dottie', expr: { eyes: 'half', brows: 'skeptic', mouth: 'smirk' } },
      // payback: one cocoa to Bean, the other one for herself
      { t: 'b:cocoa+0.3', at: M2, leave: 'e:busted-0.6', speed: 1.1, face: faceTo(M2, B1), turn: 0.3, look: 'bean', pose: MOM_GIVE, blend: 0.3, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      { t: 'b:cocoa+0.75', pose: MOM_ONE, blend: 0.3 },
      { t: 'b:sorry', face: faceTo(M2, D_W), turn: 0.4, look: 'dottie', expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'e:sorry-0.55', pose: MOM_ONE, blend: 0.3, expr: { eyes: 'closed', brows: 'raised', mouth: 'smile' } },
      { t: 'e:send-0.3', face: faceTo(M2, B_END), look: 'bean', pose: MOM_ONE, blend: 0.3, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
    ],
  },

  camera: [
    cam.seg('room', 0, 'end', cam.take(
      // frame 1: low on Dottie gulping Santa's milk, the plate with the FOR SANTA card beside her, the tree behind
      cam.F([0.28, 0.72, 0.15], [0.08, 0.5, -1.3], { fov: 50, focus: 'dottie' }), [
        { move: 'push', to: cam.F([0.24, 0.7, -0.1], [0.08, 0.5, -1.3], { fov: 50, focus: 'dottie' }), at: 0, dur: 1.8, ease: 'out', subject: ['dottie'] },
        { move: 'handover', to: TWO(D_SIT, B0, 22, { fov: 50, h: 0.85, lookY: 0.45, pad: 0.25, focus: 'dottie' }), at: 'b:allergic', dur: 1.2, subject: ['dottie', 'bean'] },
        { move: 'handover', to: TWO(D_UP, B0, 14, { fov: 52, h: 0.95, lookY: 0.5, pad: 0.3, focus: 'dottie' }), at: 'b:back', dur: 1.2, subject: ['dottie', 'bean'] },
        // Bean front-left yelling at the door, Dottie behind wiping her mustache
        { move: 'handover', to: cam.F([1.25, 1.0, 1.55], [0.35, 0.5, -0.5], { fov: 56, focus: 'dottie' }), at: 'b:yell', dur: 1.2, subject: ['dottie', 'bean'] },
        // the hand-off
        { move: 'handover', to: TWO(B_YELL, D_HAND, 20, { fov: 50, h: 0.85, lookY: 0.55, pad: 0.3, focus: 'bean' }), at: 'e:wipe-0.3', dur: 1.0, subject: ['bean', 'dottie'] },
        // Mom in the door with two mugs
        { move: 'handover', to: cam.F([0.9, 1.2, -1.0], 'mom', { fov: 54 }), at: 'b:enter-0.35', dur: 2.4, subject: 'mom' },
        { move: 'handover', to: TWO(M1, D_W, 24, { fov: 48, h: 1.05, lookY: 0.75, pad: 0.25, focus: 'dottie' }), at: 'b:sob-0.3', dur: 2.1, subject: ['dottie', 'mom'] },
        { move: 'whip', to: cam.near('bean', { dist: 1.3, az: -30, h: 0.08, up: -0.05, fov: 42 }), at: 'b:look-0.15', subject: ['bean'] },
        // the whisper: the kids
        { move: 'handover', to: TWO(D_W, B1, 10, { fov: 48, h: 0.9, lookY: 0.6, pad: 0.25, focus: 'dottie' }), at: 'b:merry', dur: 1.1, subject: ['dottie', 'bean'] },
        // the trap: Mom and Dottie
        { move: 'handover', to: cam.F([0.45, 1.1, 0.75], [-0.35, 0.78, -0.8], { fov: 56, focus: 'mom' }), at: 'b:champ', dur: 1.3, subject: ['mom', 'dottie'] },
        { move: 'handover', to: cam.near('dottie', { dist: 1.5, az: -60, h: 0.12, up: 0.04, fov: 46 }), at: 'b:five-0.2', dur: 1.8, subject: ['dottie'] },
        // payback wide: Mom gives Bean a cocoa, Dottie asks
        { move: 'handover', to: cam.F([0.5, 1.1, 1.6], [0.42, 0.72, -0.5], { fov: 60, focus: 'mom' }), at: 'b:cocoa-0.4', dur: 2.1, subject: ['mom', 'bean', 'dottie'] },
        // the CTA: Bean front, Dottie sneaking in behind
        { move: 'handover', to: cam.F([0.55, 0.85, 1.95], [0.5, 0.5, 0.1], { fov: 54, focus: 'bean' }), at: 'b:send-0.2', dur: 1.3, subject: ['bean'] },
      ]),
    ),
    // inserts (hard cut-ins; the take keeps running underneath)
    cam.insert('w:hook:dottie-0.05', 1.0, null, { frame: cam.near('bean', { dist: 1.25, az: -35, h: 0.08, up: -0.04, fov: 42 }), to: cam.near('bean', { dist: 1.12, az: -35, h: 0.08, up: -0.04, fov: 42 }) }),
    cam.insert('w:allergic:im-0.1', 1.1, null, { frame: DFACE }),
    cam.insert('w:stache:milk-0.1', 1.15, null, { frame: DFACE2, to: cam.F([0.22, 0.56, -0.28], [-0.01, 0.5, -1.2], { fov: 34, focus: 'dottie' }) }),
    cam.insert('w:beard:its-0.05', 1.3, null, { frame: DFACE }),
    cam.insert('b:peek', 0.9, null, { frame: cam.near('dottie', { dist: 1.15, az: 40, h: 0.08, up: -0.03, fov: 42 }) }),
    cam.insert('b:wipe+0.1', 1.0, null, { frame: cam.near('dottie', { dist: 1.1, az: -20, h: 0.06, up: -0.04, fov: 40 }) }),
    cam.insert('w:hold:hold-0.05', 0.8, null, { frame: ON([B_YELL[0] + 0.12, 0.55, B_YELL[1]], 60, 0.85, { h: 0.12, fov: 42 }) }),
    cam.insert('b:enter', 0.95, null, { frame: cam.F([0.9, 1.2, -1.0], [-1.9, 1.05, 1.0], { fov: 50, focus: 'mom' }) }),
    cam.insert('w:enter:who-0.05', 1.0, null, { frame: cam.near('mom', { dist: 1.15, az: 150, h: 0.04, up: -0.03, fov: 40 }) }),
    cam.insert('w:sob:he', 0.9, null, { frame: cam.near('dottie', { dist: 1.15, az: -40, h: 0.06, up: -0.02, fov: 40 }) }),
    cam.insert('w:clean:face-0.05', 1.4, null, { frame: cam.near('dottie', { dist: 1.15, az: -62, h: 0.05, up: -0.02, fov: 40 }) }),
    cam.insert('w:clean:you-0.05', 1.3, null, { frame: ON([B1[0], 0.55, B1[1]], -80, 0.95, { h: 0.12, fov: 44 }) }),
    cam.insert('b:merry+0.1', 1.1, null, { frame: cam.near('dottie', { dist: 1.2, az: 40, h: 0.1, up: -0.08, fov: 40 }) }),
    cam.insert('w:five:did-0.1', 1.3, null, { frame: cam.near('dottie', { dist: 1.25, az: -68, h: 0.1, up: 0.02, fov: 44 }) }),
    cam.insert('b:oops+0.15', 1.0, null, { frame: cam.near('dottie', { dist: 1.3, az: 15, h: 0.04, up: -0.02, fov: 40 }) }),
    cam.insert('b:busted', 1.1, null, { frame: TWO(D_W, B1, 8, { fov: 46, h: 0.9, lookY: 0.62, pad: 0.22, focus: 'bean' }) }),
    cam.insert('w:sorry:youre-0.1', 1.2, null, { frame: cam.near('mom', { dist: 1.3, az: -75, h: 0.04, up: -0.04, fov: 40 }) }),
  ],
};

// ---- props built in code
const WHITE = '#f6f3ee';
function mkStocking(s, o, name, col) {
  const g = s.prim('group', [], o);
  s.prim('box', [0.11, 0.24, 0.06], { color: col, rough: 0.8, parent: g, pos: [0, -0.15, 0] });
  s.prim('box', [0.17, 0.09, 0.062], { color: col, rough: 0.8, parent: g, pos: [0.035, -0.255, 0] });
  s.prim('sphere', [0.045], { color: col, rough: 0.8, parent: g, pos: [0.11, -0.255, 0] }).scale.set(1, 0.95, 0.68);
  s.prim('box', [0.135, 0.07, 0.075], { color: WHITE, rough: 0.9, parent: g, pos: [0, -0.02, 0] });
  s.prim('cyl', [0.003, 0.003, 0.05], { color: '#c9a24a', rough: 0.4, parent: g, pos: [0, 0.03, -0.02] });
  const lab = s.label(g, [], { w: 0.13, h: 0.06, bg: null, px: 512, draw: (c, cv) => {
    c.clearRect(0, 0, cv.width, cv.height); c.fillStyle = '#c8102e'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `bold ${name.length > 4 ? 150 : 190}px "DejaVu Sans", sans-serif`; c.fillText(name, cv.width / 2, cv.height / 2 + 8);
  } });
  lab.position.set(0, -0.02, 0.0385); pin(s, lab);
  return g;
}
// a glass of milk: clear-ish tumbler + a white milk column whose height is set per frame (g.milk). Origin at the bottom.
function mkGlass(s, parent) {
  const g = s.prim('group', [], { parent });
  const glass = s.prim('cyl', [0.032, 0.027, 0.11], { color: '#dfeaf2', rough: 0.05, metal: 0.1, parent: g, pos: [0, 0.055, 0] });
  glass.material.transparent = true; glass.material.opacity = 0.6; glass.material.depthWrite = false;
  s.prim('cyl', [0.0335, 0.0335, 0.006], { color: '#ffffff', rough: 0.2, parent: g, pos: [0, 0.108, 0] });     // rim
  const film = s.prim('cyl', [0.029, 0.025, 0.095], { color: '#ffffff', rough: 0.5, parent: g, pos: [0, 0.055, 0] }); film.material.transparent = true; film.material.opacity = 0.45;   // milk film on the inside
  const milk = s.prim('group', [], { parent: g });
  s.prim('cyl', [0.028, 0.025, 0.1], { color: '#fbfbf7', rough: 0.5, parent: milk, pos: [0, 0.05, 0] });
  s.prim('cyl', [0.0265, 0.0245, 0.006], { color: '#ffffff', rough: 0.5, parent: g, pos: [0, 0.006, 0] });     // the white film left at the bottom
  g.milk = milk; return g;
}
// a cocoa mug: red mug, brown top, a marshmallow, handle. Origin at the bottom.
function mkMug(s, parent, col = '#c8302c') {
  const g = s.prim('group', [], { parent });
  s.prim('cyl', [0.04, 0.036, 0.09], { color: col, rough: 0.45, parent: g, pos: [0, 0.045, 0] });
  s.prim('cyl', [0.034, 0.034, 0.004], { color: '#5a2f17', rough: 0.4, parent: g, pos: [0, 0.087, 0] });
  s.prim('box', [0.018, 0.014, 0.018], { color: '#fffaf0', rough: 0.8, parent: g, pos: [0.008, 0.092, 0.006], rot: [0.3, 0.5, 0] });
  const h = s.prim('cyl', [0.007, 0.007, 0.05], { color: col, rough: 0.45, parent: g, pos: [0.048, 0.046, 0] });
  for (const dy of [-0.024, 0.024]) s.prim('box', [0.016, 0.009, 0.012], { color: col, rough: 0.45, parent: g, pos: [0.04, 0.046 + dy, 0] });
  return g;
}

export function setup(s) {
  // ---- Christmas tree in front of the window (EP09/dec18/dec23/dec24 recipe)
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
  // presents under the tree (Christmas Eve)
  for (const [x, z, w, h, c, r] of [[-0.12, -1.78, 0.2, 0.14, '#3f7fe0', '#ffd23a'], [-0.66, -1.72, 0.16, 0.18, '#d4142c', '#f6f3ee'], [-0.32, -1.62, 0.14, 0.1, '#39b36b', '#d4142c']]) {
    const g = s.prim('group', [], { pos: [x, 0, z], rot: [0, x * 2, 0] });
    s.prim('box', [w, h, w], { color: c, rough: 0.6, parent: g, pos: [0, h / 2, 0] });
    s.prim('box', [w + 0.004, h + 0.004, 0.025], { color: r, rough: 0.5, parent: g, pos: [0, h / 2, 0] });
    s.prim('box', [0.025, h + 0.004, w + 0.004], { color: r, rough: 0.5, parent: g, pos: [0, h / 2, 0] });
  }

  // ---- coffee table out of the way (room.glb parts)
  s.tbl = ['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3'].map(n => s.obj(n)).filter(Boolean).map(o => ({ o, p: o.position.clone() }));

  // ---- stockings on the couch arm
  mkStocking(s, { pos: [STK_B[0], STK_Y, STK_B[1] + 0.035] }, 'BEAN', '#c42a2a');
  mkStocking(s, { pos: [STK_D[0], STK_Y, STK_D[1] + 0.035] }, 'DOTTIE', '#2f8f57');

  // ---- Santa's plate on the rug: a carrot for the reindeer and a folded FOR SANTA card
  const plate = s.prim('group', [], { pos: [PLATE[0], 0, PLATE[1]], rot: [0, -0.4, 0] });
  s.prim('cyl', [0.12, 0.1, 0.015], { color: '#f4f4f0', rough: 0.3, parent: plate, pos: [0, 0.008, 0] });
  s.prim('cyl', [0.09, 0.09, 0.003], { color: '#d4142c', rough: 0.4, parent: plate, pos: [0, 0.016, 0] });
  const carrot = s.prim('cyl', [0.016, 0.004, 0.13], { color: '#f07a1a', rough: 0.6, parent: plate, pos: [0.02, 0.03, 0.03], rot: [0, 0, PI / 2] });
  s.prim('cyl', [0.004, 0.004, 0.03], { color: '#3a9a3a', rough: 0.6, parent: plate, pos: [0.1, 0.03, 0.03], rot: [0, 0, PI / 2] });
  const card = s.label(plate, [], { w: 0.17, h: 0.11, bg: '#fff8ea', px: 512, draw: (c, cv) => {
    c.fillStyle = '#fff8ea'; c.fillRect(0, 0, cv.width, cv.height); c.strokeStyle = '#d4142c'; c.lineWidth = 14; c.strokeRect(12, 12, cv.width - 24, cv.height - 24);
    c.fillStyle = '#c8102e'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 118px "DejaVu Sans", sans-serif';
    c.fillText('FOR', cv.width / 2, cv.height * 0.32); c.fillText('SANTA', cv.width / 2, cv.height * 0.7);
  } });
  card.position.set(-0.03, 0.065, -0.06); card.rotation.set(-0.25, 0, 0); pin(s, card);
  s.plateGlass = mkGlass(s, plate); s.plateGlass.position.set(-0.07, 0.016, 0.04); s.plateGlass.milk.scale.y = 0.001; pin(s, s.plateGlass); pin(s, s.plateGlass.milk);
  s.rest.set(s.plateGlass, { p: s.plateGlass.position.clone(), q: s.plateGlass.quaternion.clone(), s: s.plateGlass.scale.clone(), v: false });

  // ---- hand props: the glass (Dottie -> Bean -> plate), two cocoa mugs (Mom -> Bean -> Dottie; Mom keeps one)
  const hold = (who, key, hand, obj, p, r) => { s[who].hold(key, obj, false, hand); obj.position.set(...p); obj.rotation.set(...r);
    s.rest.set(obj, { p: obj.position.clone(), q: obj.quaternion.clone(), s: obj.scale.clone(), v: false }); return obj; };
  s.glassD = hold('dottie', 'glass', 'R', mkGlass(s, s.scene), [0, -0.24, 0.03], [PI / 2, 0, 0]);
  s.glassB = hold('bean', 'glass', 'R', mkGlass(s, s.scene), [0, -0.23, 0.03], [PI / 2, 0, 0]);
  s.mugMR = hold('mom', 'mugR', 'R', mkMug(s, s.scene), [0, -0.25, 0.03], [PI / 2, 0, 0]);
  s.mugML = hold('mom', 'mugL', 'L', mkMug(s, s.scene, '#2f8f57'), [0, -0.25, 0.03], [PI / 2, 0, 0]);
  s.mugB = hold('bean', 'mug', 'R', mkMug(s, s.scene), [0, -0.23, 0.03], [PI / 2, 0, 0]);
  s.mugD = hold('dottie', 'mug', 'R', mkMug(s, s.scene), [0, -0.24, 0.03], [PI / 2, 0, 0]);
  s.glassMouth = mkGlass(s, s.scene); s.glassMouth.visible = false;   // gulp shots: placed in head space at her mouth
  s.mugMouth = mkMug(s, s.scene); s.mugMouth.visible = false;
  s.fx = makeFx(s, 200);
}
// a cup tipped up against a character's mouth, placed in head space each frame (rim at the lips, bottom up and out)
const MOUTH_OFF = [0.09, -0.045, 0.2], MOUTH_ROT = [-0.35, 0, 2.5];
function atMouth(s, who, obj) {
  const V = s.THREE.Vector3, q = s[who].head.getWorldQuaternion(new s.THREE.Quaternion()), hp = s[who].headPos(new V());
  obj.position.copy(hp).add(new V(...MOUTH_OFF).applyQuaternion(q));
  obj.quaternion.copy(q).multiply(new s.THREE.Quaternion().setFromEuler(new s.THREE.Euler(...MOUTH_ROT)));
  obj.visible = true;
}

// ---- per-frame: the room, the props, the mustache
export function base(s, c) {
  const T = c.T, tm = x => c.tm(x);
  for (const nm of ['Cake', 'CakePlate', 'CakeStandFoot', 'Crumbs', 'BlanketLump', 'BlanketPile', 'ToyBlock0', 'ToyBlock1', 'ToyBlock2', 'ToyBlockTop']) { const o = s.obj(nm); if (o) o.visible = false; }
  for (let i = 0; i < 8; i++) { const o = s.obj('CakeSlice' + i); if (o) o.visible = false; }
  for (const { o, p } of s.tbl) { o.visible = true; o.position.set(p.x + 1.5, p.y, p.z + 1.0); }
  s.setClock('9:30');
  s.setLights(0);
  s.setDoor(easeOut(seg(T, tm('b:enter-0.1'), tm('b:enter+0.4'))) * (1 - 0.6 * smooth(seg(T, tm('b:sob'), tm('b:sob+1.0')))));
  s.treeGlow.intensity = 1.6;
  for (const { m, ph } of s.twinkle) m.emissiveIntensity = 2.2 + 1.2 * sin(T * 2.2 + ph);

  // the glass: Dottie (gulping, then behind her back) -> Bean's hands (at "hold") -> set down on the plate at BUSTED
  const tGive = tm('w:hold:this'), tDown = tm('b:busted+0.05');
  const tGulp = tm('w:hook:dottie+0.05');
  s.dottie.hold('glass', null, T >= tGulp && T < tGive);
  s.glassMouth.visible = false; if (T < tGulp) atMouth(s, 'dottie', s.glassMouth);
  s.bean.hold('glass', null, T >= tGive && T < tDown);
  s.plateGlass.visible = T >= tDown;
  const level = 1 - easeIn(sat(T / 0.75));                     // she drains it in frame 1
  s.glassD.milk.scale.y = 0.001; s.glassMouth.milk.scale.y = Math.max(0.001, 0.35 * level); s.glassB.milk.scale.y = 0.001;
  // the mugs
  const tHand = tm('b:cocoa+0.45'), tSnatch = tm('e:send-1.0');
  s.mom.hold('mugR', null, T >= tm('b:enter-0.2') && T < tHand);
  s.mom.hold('mugL', null, T >= tm('b:enter-0.2'));
  s.bean.hold('mug', null, T >= tHand && T < tSnatch);
  const tSip = tm('e:send-0.75');
  s.dottie.hold('mug', null, T >= tSnatch && T < tSip);
  s.mugMouth.visible = false; if (T >= tSip) atMouth(s, 'dottie', s.mugMouth);

  // the milk mustache: on from frame 1, wiped off on her sleeve; a cocoa one at the very end
  const tWipe0 = tm('b:wipe+0.2'), tWipe1 = tm('e:wipe-0.2');
  const milk = T < tWipe0 ? 1 : 1 - smooth(seg(T, tWipe0, tWipe1));
  const cocoa = smooth(seg(T, tm('e:send-0.45'), tm('e:send-0.2')));
  if (cocoa > 0) s.dottie.expr({ milk: cocoa, milkCol: '#6b3a1e' });
  else if (milk > 0) s.dottie.expr({ milk });

  const dH = s.dottie.headPos(new s.THREE.Vector3());
  s.fx.update(T, [
    { at: tm('w:clean:clean'), pos: [dH.x, dH.y, dH.z + 0.1], kind: 'glint' },
    { at: tm('w:champ:champion'), pos: [dH.x, dH.y + 0.25, dH.z], kind: 'gold' },
  ]);
}
