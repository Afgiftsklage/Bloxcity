// sp03 — Secret Puppy, Episode 3: "When your sister walks a puppy in a BABY stroller"   (recap + ONE take on Main Street)
// Mads 2026-12-11: try the new skills on this one; keep Waffles lively; one-scene engine (continuous take, several people moving at once,
// they keep moving out of frame, camera moves instead of cuts). Recap-to-episode join: the recap pushes INTO the closet where Waffles peeks
// out; today opens on the same framing INSIDE the stroller canopy (Waffles in a baby bonnet looking at us) and pulls back to reveal the street.
//   - First Secret Puppy episode in the TOWN (Bloxcity, daylight). locations.js got a `townDay` preset so a night-rigged stage (bedroom main
//     set for the recap) can also show the sunny town: own sun + sky rim + day HDRI, swapped per location.
//   - Waffles rides in Bean's old baby stroller, which is parented to Dottie (she pushes it the whole time, so it can never drift off her hands).
//   - Townspeople: a grandpa (George's voice) and the postie (Charlie's voice) speak; a mum + kid stare from the shop window, a jogger and the
//     florist pass in the background. Mom steps out of Mr. Pickle's general store.
// Stage space: x right, y up, z toward the viewer. Facing 0 = toward +z, 90 = toward +x. Main Street runs along x; the north sidewalk is z -2.5..-4.7,
// Pickle's shop front is at z -5.3 with its door hinge at x -9.78 (door centre x -9.3).
import * as cam from '../../web/src/engine/cam.js';
import { POSES } from '../../web/src/engine/tracks.js';
import { animPup } from '../../web/src/engine/quadruped.js';
import * as life from '../../web/src/town-life.js';
import { TOWN_CAST } from '../../web/src/town-cast.js';
import { seg, smooth, easeOut, easeInOut, backOut, lerp, rad } from '../../web/src/engine/util.js';
import { recapBeats, setupSeries, catPose, locations as LOC1 } from '../sp01/shots.js';

export const characters = {
  bean:   { scale: 1.0,  skin: '#F7C59A', bend: true },
  dottie: { scale: 1.12, skin: '#F2B890', bend: true },
  mom:    { scale: 1.65, skin: '#EDB48C', bend: true },
  grandpa: { ...TOWN_CAST.grandpa },
  postie:  { ...TOWN_CAST.postie },
  mum:     { ...TOWN_CAST.mum },
  kid:     { ...TOWN_CAST.kid_pigtails },
  jogger:  { ...TOWN_CAST.jogger },
  florist: { ...TOWN_CAST.florist },
};
const EXTRAS = ['mum', 'kid', 'jogger', 'florist'];
export const trackOnly = { waffles: { scale: 1, headY: 0.2 } };
export const set = { model: 'lib/set_bedroom.glb', noCast: /^(Wall_|Ceiling|Skirting|BedroomWin_|BedroomDoor_Stub|Curtain|NightLight|GlowStar|UnderBed|ClosetDark|CeilingLamp)/ };
export const props = [{ name: 'pup', file: 'lib/char_puppy.glb' }, { name: 'cat', file: 'lib/char_cat.glb' }];
export const locations = {
  yard: LOC1.yard, bed: LOC1.bed,
  town: { model: 'lib/set_town.glb', light: 'townDay', noCast: /^(TownGround|TownFar|TownBunting|ShopWindow|ShopLight|FountainWater)/ },
};
export const defaultLoc = 'town';

const sin = Math.sin, cos = Math.cos, PI = Math.PI;

// ---- marks (Main Street, in front of Pickle's)
const DZ = -3.75, BZ = -3.12;
const D0 = [-13.5, DZ], D1 = [-11.6, DZ];                // Dottie: waits at the start, then walks on to the shop
const B0 = [-13.75, BZ], B1 = [-11.85, BZ];
const SOFF = 0.56 / 1.12;
let FIXS = null; const fix = o => FIXS?.rest.set(o, { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), v: o.visible });
                                 // stroller centre ahead of Dottie (in her group space: her group is scaled 1.12)
const W_OFF = 0.56, W_Y = 0.28;                           // Waffles' head track: stroller seat in world space
const G0 = [-5.2, -3.95], G1 = [-10.3, -3.95];            // grandpa walks up from the right
const P0 = [-4.4, -4.05], P1 = [-9.95, -3.98], P2 = [-8.45, -4.45], P3 = [-10.45, -3.98];   // postie: up to the stroller, backs off, comes back
const M_IN = [-9.3, -6.1], M_OUT = [-10.3, -3.95];         // Mom: inside the shop, on the step
const PUDDLE = [-10.28, -2.78];

// ---- beats
const B = (id, o) => ({ id, ...o });
export const beats = [
  ...recapBeats.map(b => ({ ...b, legacy: true })),
  // MAIN STREET: match-move out of the stroller canopy: Waffles in a pink bonnet. "So today, she walked it... in my old BABY stroller."
  B('walk', { line: 'L04', loc: 'town', pad: [0.05, 0.3], sfx: [{ at: 'w:baby', name: 'boing', gain: 0.25 }] }),
  // Bean (whisper): "Everybody's STARING at us."  they start walking; the mum and kid at the shop window turn to look
  B('stare', { line: 'L05', loc: 'town', pad: [0.15, 0.1], sfx: [{ at: 0.2, name: 'squeak', gain: 0.18 }, { at: 1.0, name: 'squeak', gain: 0.15 }, { at: 1.8, name: 'squeak', gain: 0.18 }] }),
  // Dottie, smiling through her teeth: "Smile. It's a BABY. Act natural."
  B('natural', { line: 'L06', loc: 'town', pad: [0.05, 0.3], sfx: [{ at: 0.3, name: 'squeak', gain: 0.15 }, { at: 1.1, name: 'squeak', gain: 0.15 }] }),
  // the grandpa bends over the stroller: "Ohh, what a SWEET little baby!"
  B('sweet', { line: 'L07', loc: 'town', pad: [0.05, 0.1] }),
  // Waffles pops up and licks his nose
  B('lick', { dur: 1.25, loc: 'town', sfx: [{ at: 0.1, name: 'pop', gain: 0.3 }, { at: 0.35, name: 'slurp', gain: 0.55 }, { at: 0.75, name: 'slurp', gain: 0.4 }] }),
  B('hairy', { line: 'L08', loc: 'town', pad: [0.1, 0.15] }),
  B('dad', { line: 'L09', loc: 'town', pad: [0.05, 0.45], sfx: [{ at: 'w:dad', name: 'sparkle', gain: 0.25 }] }),
  // Bean spots the postie walking up: "Dottie. The MAILMAN."
  B('mailman', { line: 'L10', loc: 'town', pad: [0.1, 0.1] }),
  // Waffles stands up in the stroller and barks his head off (the stroller rocks)
  B('bark', { dur: 1.7, loc: 'town', music: 'stop', sfx: [{ at: 0.05, name: 'file', file: 'audio/sfx/growl.mp3', gain: 0.6 }, { at: 0.55, name: 'file', file: 'audio/sfx/barkA.wav', gain: 1.4, peak: 0.95 }, { at: 0.95, name: 'file', file: 'audio/sfx/barkB.wav', gain: 1.4, peak: 0.95 }, { at: 1.3, name: 'file', file: 'audio/sfx/barkC.wav', gain: 1.3, peak: 0.95 }] }),
  // [REHOOK] the postie: "Did that baby just… BARK?"
  B('justbark', { line: 'L11', loc: 'town', pad: [0.15, 0.2], sfx: [{ at: 'w:bark', name: 'sting', gain: 0.35 }] }),
  B('sleep', { line: 'L12', loc: 'town', music: 'theme', pad: [0.05, 0.1] }),
  B('asleep', { line: 'L13', loc: 'town', pad: [0.05, 0.25] }),
  B('barkcmd', { line: 'L14', loc: 'town', pad: [0.1, 0.35] }),
  B('woof', { line: 'L15', loc: 'town', pad: [0.05, 0.3], sfx: [{ at: -0.05, name: 'tick', gain: 0.25 }] }),
  // the postie backs away: "O-kay then."  and the shop door swings open behind him
  B('okay', { line: 'L16', loc: 'town', pad: [0.05, 0.15], sfx: [{ at: -0.2, name: 'creak', gain: 0.4 }] }),
  // Mom on the shop step: "BEAN?! Why are you barking at the MAILMAN?"
  B('mom', { line: 'L17', loc: 'town', music: 'stop', pad: [0.1, 0.2], sfx: [{ at: 'w:bean', name: 'sting', gain: 0.4 }] }),
  B('babysit', { line: 'L18', loc: 'town', music: 'theme', pad: [0.05, 0.2] }),
  // "So responsible. That's a GOLD star."  (corner tag 2/20)
  B('star', { line: 'L19', loc: 'town', pad: [0.05, 0.15], sfx: [{ at: 'w:gold', name: 'shimmer', gain: 0.35 }, { at: 'w:star', name: 'ding', gain: 0.3 }] }),
  B('nomore', { line: 'L20', loc: 'town', pad: [0.05, 0.35], sfx: [{ at: 'e:nomore-0.2', name: 'step', gain: 0.25 }] }),
  // Mom goes back inside; Bean, tiny: "Woof."
  B('woof2', { line: 'L21', loc: 'town', pad: [0.25, 0.45], sfx: [{ at: 'e:woof2+0.35', name: 'knock', gain: 0.2 }] }),
  // the postie leans into the stroller, Waffles licks him; he whispers: "Cute baby." (and winks)
  B('cute', { line: 'L22', loc: 'town', pad: [0.75, 0.5], sfx: [{ at: 0.35, name: 'slurp', gain: 0.45 }, { at: 'e:cute+0.05', name: 'click', gain: 0.25 }] }),
  // Bean (VO): "And tomorrow… it needs a BATH."  Waffles leaps out of the stroller into a mud puddle
  B('bath', { line: 'L23', loc: 'town', music: 'finale', pad: [0.05, 1.7],
    sfx: [{ at: 'w:bath-0.55', name: 'whoosh', gain: 0.35 }, { at: 'w:bath-0.05', name: 'squish', gain: 0.6 }, { at: 'w:bath', name: 'gurgle', gain: 0.35 }, { at: 'w:bath+0.35', name: 'file', file: 'audio/sfx/barkC.wav', gain: 1.1, peak: 0.95 }],
    cards: [{ at: -1.45, text: 'Ep 4 tomorrow!', style: 'pop', y: 81, size: 100 }] }),
];

// ---- tracks: everyone on the video clock
const PUSH = { armL: [52, 6, 0], elbowL: 22, armR: [52, 6, 0], elbowR: 22 };     // both hands on the stroller handle
const pushPose = (extra = {}) => ({ ...PUSH, ...extra });
const wk = (o) => o;
// Waffles' head track mirrors Dottie's walk (same timing), so the camera can aim at him while the stroller moves
const wAt = p => [p[0] + W_OFF, p[1]];
export const scene = {
  tracks: {
    dottie: [
      { t: 0, at: D0, face: 90, pose: pushPose(), swing: 0, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      { t: 'b:natural+0.4', at: D1, leave: 'b:stare+0.15', speed: 0.62, swing: 0, face: 90, look: 'bean', pose: pushPose(), expr: { eyes: 'happy', brows: 'raised', mouth: 'teeth' } },
      { t: 'b:sweet+0.2', look: 'grandpa', expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'w:hairy:very', look: 'grandpa', pose: pushPose({ torso: [0, 0, 0] }), expr: { eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true } },
      { t: 'b:dad', pose: pushPose({ head: [4, 0, 10] }), expr: { eyes: 'happy', brows: 'raised', mouth: 'smile', blush: 0.4 } },
      { t: 'w:mailman:mailman', look: 'postie', pose: pushPose(), expr: { eyes: 'shock', brows: 'worried', mouth: 'o' } },
      { t: 'b:bark+0.3', look: 'waffles', pose: pushPose({ torso: [12, 0, 0] }), expr: { eyes: 'wide', brows: 'worried', mouth: 'whisper', sweat: true } },
      { t: 'b:justbark+0.3', look: 'postie', pose: pushPose(), expr: { eyes: 'wide', brows: 'raised', mouth: 'teeth', sweat: true } },
      { t: 'b:sleep', look: 'postie', pose: pushPose({ armL: [60, -10, 0], elbowL: 70 }), expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      { t: 'w:sleep:brother', look: 'bean', pose: pushPose({ armL: [70, 30, 0], elbowL: 10 }) },
      { t: 'w:sleep:he', look: 'postie', pose: pushPose() },
      { t: 'b:barkcmd-0.1', look: 'bean', pose: pushPose({ torso: [6, -10, 0], head: [0, 0, -8] }), expr: { eyes: 'angry', brows: 'angry', mouth: 'teeth' } },
      { t: 'e:woof', look: 'postie', pose: pushPose(), expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'w:mom:bean', look: 'mom', pose: pushPose(), expr: { eyes: 'shock', brows: 'raised', mouth: 'o' } },
      { t: 'b:babysit', look: 'mom', pose: pushPose({ head: [6, 0, 10] }), expr: { eyes: 'happy', brows: 'raised', mouth: 'smile', blush: 0.4 } },
      { t: 'w:star:gold', look: 'mom', pose: pushPose({ head: [4, 0, -8] }), expr: { eyes: 'happy', brows: 'raised', mouth: 'grin', blush: 0.6 } },
      { t: 'b:nomore+0.4', look: 'bean', expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:cute', look: 'postie', expr: { eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true } },
      { t: 'e:cute', look: 'waffles', expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      { t: 'w:bath:needs', look: [PUDDLE[0], 0.1, PUDDLE[1]], pose: pushPose({ armR: [80, 10, 0], elbowR: 30 }), expr: { eyes: 'shock', brows: 'worried', mouth: 'scream' } },
    ],
    waffles: [
      { t: 0, at: wAt(D0), y: W_Y, face: 90 },
      { t: 'b:natural+0.4', at: wAt(D1), y: W_Y, leave: 'b:stare+0.15', speed: 0.62, face: 90 },
      { t: 'w:bath:tomorrow+0.2', at: PUDDLE, y: 0.02, leave: 'w:bath:tomorrow-0.35', speed: 2.2, gait: 'run' },
    ],
    bean: [
      { t: 0, at: B0, face: 90, look: [-14.4, 0.9, -4.6], pose: { armL: [-6, 20, 0], elbowL: 25, armR: [-6, 20, 0], elbowR: 25, torso: [6, 0, 0] }, expr: { eyes: 'half', brows: 'worried', mouth: 'flat' } },
      { t: 'b:natural+0.45', at: B1, leave: 'b:stare+0.1', speed: 0.62, swing: 0.4, face: 80, look: 'dottie', pose: { armL: [20, -10, 0], elbowL: 90, armR: [20, -10, 0], elbowR: 90, torso: [8, 0, 0] }, expr: { eyes: 'half', brows: 'worried', mouth: 'frown', sweat: true } },
      { t: 'b:sweet+0.3', face: 60, look: 'grandpa', pose: { armL: [-6, 20, 0], elbowL: 30, armR: [-6, 20, 0], elbowR: 30 }, expr: { eyes: 'wide', brows: 'worried', mouth: 'teeth' } },
      { t: 'b:lick+0.4', expr: { eyes: 'closed', brows: 'worried', mouth: 'teeth' } },
      { t: 'b:hairy', expr: { eyes: 'wide', brows: 'worried', mouth: 'flat' } },
      { t: 'b:dad+0.2', look: 'dottie', pose: { armL: [-6, 30, 0], elbowL: 95, armR: [-6, 30, 0], elbowR: 95 }, expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      { t: 'b:mailman-0.4', face: 75, look: 'postie', pose: { armL: [-6, 20, 0], elbowL: 25, armR: [40, -10, 0], elbowR: 60 }, expr: { eyes: 'shock', brows: 'worried', mouth: 'whisper' } },
      { t: 'w:mailman:mailman', pose: { armL: [-6, 20, 0], elbowL: 25, armR: [82, 6, 0], elbowR: 8 } },
      { t: 'b:bark', look: 'waffles', pose: { armL: [70, 10, 0], elbowL: 40, armR: [70, 10, 0], elbowR: 40 }, expr: { eyes: 'shock', brows: 'worried', mouth: 'scream' } },
      { t: 'b:justbark+0.4', look: 'postie', pose: { armL: [-6, 20, 0], elbowL: 25, armR: [-6, 20, 0], elbowR: 25 }, expr: { eyes: 'wide', brows: 'worried', mouth: 'o' } },
      { t: 'w:sleep:brother', look: 'dottie', expr: { eyes: 'shock', brows: 'raised', mouth: 'o' } },
      { t: 'b:asleep', look: 'dottie', pose: { armL: [-20, 30, 0], elbowL: 20, armR: [-20, 30, 0], elbowR: 20, torso: [-6, 0, 0] }, expr: { eyes: 'angry', brows: 'angry', mouth: 'scream' } },
      { t: 'b:barkcmd+0.3', look: 'dottie', pose: { armL: [-6, 20, 0], elbowL: 25, armR: [-6, 20, 0], elbowR: 25 }, expr: { eyes: 'shock', brows: 'worried', mouth: 'flat' } },
      { t: 'w:woof:woof-0.25', face: 40, look: 'postie', pose: { armL: [30, 10, 0], elbowL: 100, armR: [30, 10, 0], elbowR: 100, head: [-4, 0, 6] }, expr: { eyes: 'half', brows: 'worried', mouth: 'o', blush: 0.7 } },
      { t: 'e:woof', pose: { armL: [-6, 20, 0], elbowL: 25, armR: [-6, 20, 0], elbowR: 25 }, expr: { eyes: 'half', brows: 'worried', mouth: 'frown', blush: 0.5 } },
      { t: 'w:mom:bean', face: 50, look: 'mom', expr: { eyes: 'shock', brows: 'worried', mouth: 'o' } },
      { t: 'w:babysit:babysitting', look: 'dottie', pose: { armL: [-20, 30, 0], elbowL: 20, armR: [-20, 30, 0], elbowR: 20 }, expr: { eyes: 'angry', brows: 'angry', mouth: 'scream' } },
      { t: 'b:star+0.2', look: 'mom', pose: { armL: [-6, 20, 0], elbowL: 25, armR: [-6, 20, 0], elbowR: 25 }, expr: { eyes: 'half', brows: 'angry', mouth: 'frown' } },
      { t: 'w:nomore:bean', look: 'mom', expr: { eyes: 'wide', brows: 'worried', mouth: 'o' } },
      { t: 'b:woof2+0.15', look: [-9.5, 1.2, -5.6], pose: { armL: [10, 10, 0], elbowL: 40, armR: [10, 10, 0], elbowR: 40, torso: [10, 0, 0], head: [-10, 0, 0] }, expr: { eyes: 'sad', brows: 'worried', mouth: 'o' } },
      { t: 'e:woof2', look: 'postie', pose: { armL: [-6, 20, 0], elbowL: 25, armR: [-6, 20, 0], elbowR: 25 }, expr: { eyes: 'wide', brows: 'raised', mouth: 'flat' } },
      { t: 'w:bath:needs', look: [PUDDLE[0], 0.1, PUDDLE[1]], pose: { armL: [70, 20, 0], elbowL: 30, armR: [70, 20, 0], elbowR: 30, torso: [-8, 0, 0] }, expr: { eyes: 'shock', brows: 'raised', mouth: 'scream' } },
    ],
    grandpa: [
      { t: 0, at: [-2.5, -3.95], face: -90, hide: true },
      { t: 'b:stare', hide: false },
      { t: 'b:sweet+0.15', at: G1, via: [G0], leave: 'b:stare+0.2', speed: 0.85, face: -90, look: 'waffles', expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      { t: 'b:sweet+0.25', pose: { torso: [22, 0, 0], armL: [30, 10, 0], elbowL: 70, armR: [30, 10, 0], elbowR: 70, head: [10, 0, 0] }, blend: 0.5, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'b:lick+0.35', pose: { torso: [-14, 0, 0], armL: [40, 20, 0], elbowL: 40, armR: [40, 20, 0], elbowR: 40, head: [-12, 0, 0] }, blend: 0.18, expr: { eyes: 'closed', brows: 'raised', mouth: 'o' } },
      { t: 'b:hairy', look: 'waffles', pose: { torso: [8, 0, 0], armL: [-6, 10, 0], armR: [60, -10, 0], elbowR: 110, head: [6, 0, 8] }, blend: 0.4, expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      { t: 'w:dad:dad', look: 'dottie', pose: {}, expr: { eyes: 'open', brows: 'raised', mouth: 'o' } },
      // ...and shuffles off behind them, still puzzled (keeps walking out of frame)
      { t: 'b:justbark+0.6', at: [-12.4, -4.55], via: [[-10.6, -4.5]], leave: 'e:dad-0.1', speed: 0.6, look: null, pose: {}, expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      { t: 'b:barkcmd+1.0', at: [-18.5, -4.2], via: [[-14.0, -4.15]], speed: 0.75, leave: 'b:justbark+0.7' },
      { t: 'b:barkcmd+1.1', hide: true },
    ],
    postie: [
      { t: 0, at: [-1.5, -4.05], face: -90, hide: true },
      { t: 'b:hairy', hide: false },
      { t: 'b:bark+0.25', at: P1, via: [P0], leave: 'b:hairy+0.1', speed: 1.0, face: -90, pose: { armL: [20, 10, 0], elbowL: 60, armR: [-6, 14, 0], elbowR: 20 }, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      { t: 'b:bark+0.55', look: 'waffles', pose: { torso: [-10, 0, 0], armL: [20, 10, 0], elbowL: 60, armR: [40, 20, 0], elbowR: 30 }, blend: 0.2, expr: { eyes: 'shock', brows: 'raised', mouth: 'o' } },
      { t: 'b:justbark', look: 'waffles', pose: { torso: [8, 0, 0], armL: [20, 10, 0], elbowL: 60, armR: [-6, 14, 0], elbowR: 20, head: [8, 0, 12] }, expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      { t: 'w:sleep:brother', look: 'bean' },
      { t: 'b:asleep', look: 'bean', expr: { eyes: 'half', brows: 'skeptic', mouth: 'smirk' } },
      { t: 'w:woof:woof', look: 'bean', pose: { torso: [-8, 0, 0], armL: [20, 10, 0], elbowL: 60, armR: [30, 20, 0], elbowR: 60 }, expr: { eyes: 'wide', brows: 'raised', mouth: 'o' } },
      // backs away slowly, then waits by the shop sorting letters
      { t: 'e:okay', at: P2, leave: 'b:okay+0.05', speed: 0.55, face: -100, look: 'bean', pose: { armL: [20, 10, 0], elbowL: 60, armR: [30, 20, 0], elbowR: 60 }, expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      { t: 'e:okay+0.4', face: -150, look: [-8.7, 0.9, -4.8], pose: { armL: [30, 0, 0], elbowL: 80, armR: [40, -10, 0], elbowR: 90, head: [-16, 0, 0] }, expr: { eyes: 'open', brows: 'neutral', mouth: 'flat' } },
      { t: 'b:woof2+0.6', look: 'bean' },
      // ...comes back to the stroller and leans in
      { t: 'b:cute+0.6', at: P3, leave: 'b:woof2+0.35', speed: 0.9, face: -90, look: 'waffles', pose: { torso: [16, 0, 0], armL: [30, 0, 0], elbowL: 80, armR: [30, 10, 0], elbowR: 60, head: [10, 0, 0] }, blend: 0.4, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      { t: 'w:cute:baby+0.35', look: 'bean', pose: { torso: [6, 0, 0], armL: [30, 0, 0], elbowL: 80, armR: [-6, 14, 0], elbowR: 20, head: [4, 0, 10] }, expr: { eyes: 'wink', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:bath+2.2', at: [-7.6, -4.05], leave: 'e:cute+0.05', speed: 1.1, look: null, pose: { armL: [20, 10, 0], elbowL: 60 }, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
    ],
    mom: [
      { t: 0, at: M_IN, face: 0, hide: true },
      { t: 'b:okay+0.2', hide: false },
      { t: 'b:mom+0.15', at: M_OUT, via: [[-9.3, -4.9], [-9.4, -4.0]], leave: 'b:okay+0.2', speed: 1.1, face: 'bean', look: 'bean', pose: { armL: [-6, 20, 0], elbowL: 25, armR: [-6, 20, 0], elbowR: 25 }, expr: { eyes: 'shock', brows: 'raised', mouth: 'o' } },
      { t: 'w:mom:why', pose: { armL: [-6, 20, 0], elbowL: 25, armR: [22, 12, 0], elbowR: 75 }, expr: { eyes: 'half', brows: 'angry', mouth: 'frown' } },
      { t: 'b:babysit+0.2', face: 'dottie', look: 'dottie', pose: { armL: [-6, 20, 0], elbowL: 25, armR: [-6, 20, 0], elbowR: 25 }, expr: { eyes: 'open', brows: 'raised', mouth: 'flat' } },
      { t: 'b:star', look: 'dottie', pose: { armL: [-6, 20, 0], elbowL: 25, armR: [55, -15, 0], elbowR: 45, head: [6, 0, 10] }, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      { t: 'b:nomore', face: 'bean', look: 'bean', pose: { armL: [-6, 20, 0], elbowL: 25, armR: [85, 4, 0], elbowR: 8 }, blend: 0.3, expr: { eyes: 'half', brows: 'angry', mouth: 'frown' } },
      { t: 'e:woof2-0.05', at: M_IN, via: [[-9.4, -4.0], [-9.3, -4.9]], leave: 'e:nomore-0.6', speed: 1.35, look: null, pose: {} },
      { t: 'e:woof2', hide: true },
    ],
  },

  camera: [
    // MAIN STREET: ONE take. It opens inside the stroller canopy on Waffles (same framing + speed as the recap's closet push) and pulls back.
    cam.seg('town', 'e:rc3', 'end', cam.take(cam.F([wAt(D0)[0] + 0.6, 0.62, DZ + 0.06], { on: 'waffles', up: -0.02 }, { fov: 40 }), [
      { move: 'pull', to: cam.F([-10.7, 1.1, -1.35], [-13.1, 0.62, -3.85], { fov: 50, focus: 'dottie' }), at: 'e:rc3+0.05', dur: 2.6, ease: 'io', subject: ['dottie', 'waffles'] },
      { move: 'pan', to: cam.F([-10.7, 1.1, -1.35], { on: 'dottie', up: -0.3, side: 0.3 }, { fov: 50 }), at: 'b:stare+0.2', dur: 2.6, ease: 'io', subject: ['dottie', 'bean'] },
      { move: 'handover', to: cam.F([-9.45, 1.2, -1.45], [-10.65, 0.88, -3.9], { fov: 50, focus: 'grandpa' }), at: 'b:sweet-0.35', dur: 1.5, subject: ['grandpa', 'waffles'] },
      { move: 'push', to: cam.F([-9.8, 1.0, -2.05], [-10.7, 0.72, -3.9], { fov: 46, focus: 'waffles' }), at: 'b:lick-0.2', dur: 1.2, subject: ['waffles', 'grandpa'] },
      { move: 'handover', to: cam.F([-11.0, 0.95, -2.0], { on: 'dottie', up: -0.1, side: 0.15 }, { fov: 42 }), at: 'b:dad-0.1', dur: 1.1, subject: 'dottie' },
      { move: 'handover', to: cam.F([-10.6, 1.15, -0.55], [-10.4, 0.72, -3.9], { fov: 54, focus: 'bean' }), at: 'b:mailman', dur: 1.3, subject: ['bean', 'postie'] },
      { move: 'crash', fov: 47, at: 'b:bark+0.55', subject: ['waffles', 'postie'] },
      { move: 'handover', to: cam.F([-10.9, 1.25, -2.1], { on: 'postie', up: -0.15 }, { fov: 38 }), at: 'b:justbark-0.05', dur: 1.0, subject: 'postie' },
      { move: 'handover', to: cam.F([-10.55, 1.0, -1.6], [-11.6, 0.68, -3.45], { fov: 48, focus: 'dottie' }), at: 'b:sleep+0.05', dur: 1.9, ease: 'io', subject: ['dottie', 'bean'] },
      { move: 'push', to: cam.F([-10.65, 0.95, -2.2], { on: 'bean', up: -0.1 }, { fov: 44 }), at: 'b:barkcmd+0.1', dur: 0.9, subject: 'bean' },
      { move: 'pull', to: cam.F([-10.2, 1.3, -0.35], [-10.1, 0.95, -4.4], { fov: 56, focus: 'mom' }), at: 'b:okay', dur: 1.4, subject: ['mom', 'bean', 'postie'] },
      { move: 'crash', fov: 50, at: 'w:mom:bean', subject: ['mom', 'bean'] },
      { move: 'handover', to: cam.F([-10.85, 1.05, -1.85], { on: 'dottie', up: -0.1, side: 0.1 }, { fov: 42 }), at: 'b:babysit+0.1', dur: 1.0, subject: 'dottie' },
      { move: 'handover', to: cam.F([-11.25, 1.2, -1.55], { on: 'mom', up: -0.35 }, { fov: 48 }), at: 'b:star', dur: 1.0, subject: 'mom' },
      { move: 'handover', to: cam.F([-10.3, 1.05, -1.0], [-10.9, 0.75, -3.6], { fov: 52, focus: 'bean' }), at: 'b:nomore+0.9', dur: 1.3, subject: ['bean', 'mom'] },
      { move: 'push', to: cam.F([-11.6, 1.1, -2.1], [-10.6, 0.75, -3.95], { fov: 50, focus: 'waffles' }), at: 'b:cute-0.1', dur: 1.2, subject: ['postie', 'waffles'] },
      { move: 'pull', to: cam.F([-9.7, 1.0, -0.9], [-10.5, 0.45, -3.2], { fov: 50, focus: [PUDDLE[0], 0.2, PUDDLE[1]] }), at: 'b:bath+0.1', dur: 1.5, subject: ['waffles', 'dottie'] },
    ])),
  ],
};

// ---- the stroller (Bean's old baby stroller, toy scale: handle at the kids' hands), built in Dottie's group space (her group is scaled 1.12)
function mkStroller(s, parent) {
  FIXS = s;
  const g = s.prim('group', [], { parent, pos: [0, 0, SOFF] }), k = 1 / 1.12;
  const S = (x, y, z) => [x * k, y * k, z * k];
  const blue = '#8cc4e8', dark = '#3d6f99', frame = '#e9edf2', tyre = '#2b2f36';
  const bask = s.prim('box', [0.32 * k, 0.16 * k, 0.46 * k], { color: blue, rough: 0.7, parent: g, pos: S(0, 0.33, 0) });
  s.prim('box', [0.27 * k, 0.02 * k, 0.4 * k], { color: '#2c3e57', rough: 1, parent: g, pos: S(0, 0.405, 0.02) });              // dark inside
  for (const sx of [-1, 1]) { s.prim('box', [0.025 * k, 0.03 * k, 0.47 * k], { color: '#ffffff', rough: 0.6, parent: g, pos: S(sx * 0.155, 0.415, 0) }); s.prim('box', [0.33 * k, 0.03 * k, 0.025 * k], { color: '#ffffff', rough: 0.6, parent: g, pos: S(0, 0.415, sx * 0.225) }); }   // white rim
  // canopy: a quarter dome over the back half, open toward the front (+z) and the camera
  const T3 = s.THREE, mkDome = (r, col) => { const m = new T3.Mesh(new T3.SphereGeometry(r, 28, 14, PI, PI, 0, PI / 2), new T3.MeshStandardMaterial({ color: col, roughness: 0.8, side: T3.DoubleSide }));
    m.castShadow = true; m.receiveShadow = true; m.position.set(...S(0, 0.405, 0.0)); m.scale.set(0.8, 1.0, 1.0); g.add(m); fix(m); return m; };
  s.strollerCanopy = [mkDome(0.2 * k, dark)];
  { const ring = new T3.Mesh(new T3.TorusGeometry(0.16 * k, 0.012 * k, 8, 28, PI), new T3.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 })); ring.position.set(...S(0, 0.405, 0.0)); ring.scale.set(0.8 * 1.25, 1.25, 1); g.add(ring); fix(ring); }
  // stripes on the side + a white star
  for (const sx of [-1, 1]) s.prim('box', [0.005 * k, 0.03 * k, 0.4 * k], { color: '#ffffff', rough: 0.6, parent: g, pos: S(sx * 0.162, 0.33, 0) });
  // frame, wheels, handle
  for (const sx of [-1, 1]) {
    s.prim('cyl', [0.012 * k, 0.012 * k, 0.26 * k], { color: frame, rough: 0.35, metal: 0.6, parent: g, pos: S(sx * 0.15, 0.17, 0.14), rot: [0.35, 0, 0] });
    s.prim('cyl', [0.012 * k, 0.012 * k, 0.26 * k], { color: frame, rough: 0.35, metal: 0.6, parent: g, pos: S(sx * 0.15, 0.17, -0.14), rot: [-0.35, 0, 0] });
    s.prim('cyl', [0.012 * k, 0.012 * k, 0.3 * k], { color: frame, rough: 0.35, metal: 0.6, parent: g, pos: S(sx * 0.15, 0.47, -0.31), rot: [-0.85, 0, 0] });
    for (const sz of [-1, 1]) {
      const w = s.prim('cyl', [0.065 * k, 0.065 * k, 0.03 * k], { color: tyre, rough: 0.8, parent: g, pos: S(sx * 0.17, 0.065, sz * 0.22), rot: [0, 0, PI / 2] });
      s.prim('cyl', [0.032 * k, 0.032 * k, 0.034 * k], { color: frame, rough: 0.4, metal: 0.5, parent: w, pos: [0, 0, 0] });
      (s.strollerWheels ||= []).push(w);
    }
  }
  s.prim('cyl', [0.016 * k, 0.016 * k, 0.36 * k], { color: '#f3f5f8', rough: 0.4, parent: g, pos: S(0, 0.575, -0.42), rot: [0, 0, PI / 2] });   // handle bar
  // blanket (pink with dots) folded over the front of the basket
  s.prim('box', [0.28 * k, 0.03 * k, 0.16 * k], { color: '#f6b3cf', rough: 0.9, parent: g, pos: S(0, 0.405, 0.14) });
  for (let i = 0; i < 5; i++) s.prim('sphere', [0.012 * k], { color: '#ffffff', rough: 0.8, parent: g, pos: S(-0.1 + i * 0.05, 0.422, 0.11 + (i % 2) * 0.05) });
  s.rest.set(g, { p: g.position.clone(), q: g.quaternion.clone(), s: g.scale.clone(), v: true });
  return g;
}
// pink baby bonnet + bow on Waffles' head (head space of the library puppy)
function mkBonnet(s, head) {
  const g = s.prim('group', [], { parent: head, pos: [0, 0.035, -0.02] });
  const cap = s.prim('sphere', [0.085], { color: '#f7a9c9', rough: 0.85, parent: g, pos: [0, 0, -0.01] }); cap.scale.set(1.12, 0.95, 1.0);
  cap.material = cap.material.clone(); cap.material.clippingPlanes = [];
  const brim = s.prim('cyl', [0.098, 0.098, 0.022], { color: '#ffd6e6', rough: 0.7, parent: g, pos: [0, 0.005, 0.045], rot: [PI / 2, 0, 0] }); brim.scale.set(1.05, 1, 0.95);
  for (const sx of [-1, 1]) s.prim('box', [0.012, 0.07, 0.012], { color: '#ffffff', rough: 0.7, parent: g, pos: [sx * 0.07, -0.07, 0.03] });   // ties
  s.prim('sphere', [0.022], { color: '#ffffff', rough: 0.7, parent: g, pos: [0.0, -0.11, 0.05] });                                          // bow under the chin
  s.rest.set(g, { p: g.position.clone(), q: g.quaternion.clone(), s: g.scale.clone(), v: false });
  return g;
}
// mailbag for the postie (left hip) + a letter in his right hand
function mkMail(s) {
  const bag = s.prim('box', [0.16, 0.13, 0.06], { color: '#a8562f', rough: 0.8 }); s.postie.hold('bag', bag, true, 'L'); bag.position.set(0.03, -0.38, 0.0);
  const env = s.prim('box', [0.1, 0.004, 0.065], { color: '#fbf6ea', rough: 0.7 }); s.postie.hold('env', env, true, 'R'); env.position.set(0, -0.36, 0.05); env.rotation.set(0.3, 0, 0);
  for (const o of [bag, env]) s.rest.set(o, { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), v: true });
}

export function setup(s) {
  setupSeries(s);
  s.stroller = mkStroller(s, s.dottie.group);
  s.bonnet = mkBonnet(s, s.pup.head);
  mkMail(s);
  // the mud puddle at the curb + splash drops
  const T = s.locs.town.root;
  s.puddle = s.prim('cyl', [0.22, 0.22, 0.006], { color: '#6a5038', rough: 0.2, parent: T, pos: [PUDDLE[0], 0.004, PUDDLE[1]] }); s.puddle.scale.set(1.35, 1, 0.85); fix(s.puddle);
  s.drops = []; for (let i = 0; i < 14; i++) s.drops.push(s.prim('sphere', [0.022 + (i % 3) * 0.008], { color: '#6b5038', rough: 0.2, parent: T, pos: [PUDDLE[0], 0.02, PUDDLE[1]], visible: false }));
}

// ---- per-frame
export function base(s, c) {
  const T = c.T, TR = s.tracks, loc = s.locName, tm = x => c.tm(x);
  s.pup.root.visible = false; s.pupH.root.visible = false; s.cat.visible = false; s.bonnet.visible = false;
  s.stroller.visible = loc === 'town';
  for (const n of ['grandpa', 'postie', ...EXTRAS]) if (loc !== 'town') s[n].group.visible = false;
  { const land = tm('w:bath:tomorrow+0.2'), mud = loc === 'town' && T > land ? Math.min(1, (T - land) / 0.25) : 0;
    s.pup.root.traverse(o => { if (!o.isMesh || !o.material?.color || /Eye|Nose|Tongue/i.test(o.name)) return; if (!o.userData.mud) o.userData.mud = o.material.color.clone(); o.material.color.copy(o.userData.mud).lerp(MUD, 0.65 * mud); }); }
  if (loc === 'yard' || loc === 'bed') return recapBase(s, c);
  const st = n => TR.state(n, T);
  const D = st('dottie');
  s.aimTownSun?.([D.x + 1.2, 0, D.z]);
  // ---- Mr. Pickle's door: opens as Mom comes out, closes after she goes back in
  const L = s.locs.town, door = L.obj('ShopDoor_Pivot');
  const op = smooth(seg(T, tm('b:okay-0.1'), tm('b:okay+0.45'))) * (1 - smooth(seg(T, tm('e:woof2+0.05'), tm('e:woof2+0.4'))));
  door.rotation.y = -rad(95) * Math.min(1, op);
  // ---- the stroller: rocks while Waffles barks, wheels turn while Dottie walks
  const bk0 = tm('b:bark+0.45'), bk1 = tm('e:bark'), rock = T > bk0 && T < bk1 ? sin((T - bk0) * 26) * 0.06 * (1 - (T - bk0) / (bk1 - bk0 + 0.2)) : 0;
  s.stroller.rotation.set(rock, 0, rock * 0.6);
  const fl = TR.floor('dottie', T), dist = fl.walk?.d ?? 0;
  for (const w of s.strollerWheels) w.rotation.x = -dist / 0.065;
  // ---- Waffles in the stroller (seat in stroller space), or out of it at the end
  const leap0 = tm('w:bath:tomorrow-0.35'), land = tm('w:bath:tomorrow+0.2');
  const lick1 = [tm('b:lick'), tm('e:lick')], lick2 = [tm('w:cute:cute-0.55'), tm('w:cute:cute+0.25')];
  const momIn = tm('w:okay:then-0.2'), momGone = tm('b:woof2+0.4');
  if (T < leap0) {
    if (s.pup.root.parent !== s.stroller) s.stroller.add(s.pup.root);
    // peek height: 0 = ducked under the blanket, 1 = sitting up, >1 = standing up on the rim
    let up = 1;
    if (T > momIn && T < momGone) up = lerp(1, 0, smooth(seg(T, momIn, momIn + 0.35))) + lerp(0, 1, smooth(seg(T, momGone - 0.3, momGone)));
    if (T > momIn - 0.01 && T < momGone - 0.3) up = 1 - smooth(seg(T, momIn, momIn + 0.35));
    const barkOn = T > tm('b:bark+0.4') && T < tm('e:bark');
    const stand = Math.max(smooth(seg(T, tm('b:bark+0.2'), tm('b:bark+0.45'))) * (1 - smooth(seg(T, tm('e:bark'), tm('e:bark+0.4')))), smooth(seg(T, leap0 - 0.4, leap0)));
    const lickA = Math.max(...[lick1, lick2].map(([a, b]) => T > a && T < b ? Math.sin(PI * (T - a) / (b - a)) : 0));
    const barkA = barkOn ? Math.max(0, sin((T - bk0) * 15)) : 0;
    const look = T < tm('b:sweet') ? 0 : T < tm('b:mailman') ? -30 : T < tm('e:okay') ? 0 : T < tm('b:cute') ? 25 : 0;    // toward the grandpa / postie side
    const k = 0.62 / 1.12;
    animPup(s.pup, T, { at: [0, (0.27 + 0.06 * stand - 0.1 * (1 - up)) / 1.12, (-0.02 + 0.05 * lickA) / 1.12], f: 0, k, sit: 1 - 0.6 * stand, beg: 0.5 * stand, wag: 1.2 + barkA + lickA, ears: 0.5 + 0.5 * stand, tongue: (lickA > 0.05 || T < tm('b:stare')) ? 1 : 0.4,
      bark: barkA, excite: 0.3 + 0.7 * stand, yaw: look, pitch: -10 * lickA - 8 * stand, tilt: T < tm('b:stare') ? 14 : 6, seed: 2 });
    s.bonnet.visible = up > 0.25;
  } else {
    if (s.pup.root.parent !== s.scene) s.scene.add(s.pup.root);
    // the leap: an arc from the stroller seat to the puddle, then a happy shake
    const W = st('waffles'), seat = s.stroller.localToWorld(new s.THREE.Vector3(0, 0.3, 0.02));
    const u = Math.min(1, (T - leap0) / (land - leap0)), e = easeInOut(u);
    const x = lerp(seat.x, PUDDLE[0], e), z = lerp(seat.z, PUDDLE[1], e), y = lerp(seat.y, 0.0, e) + sin(u * PI) * 0.32;
    const after = T - land;
    animPup(s.pup, T, { at: [x, y, z], f: lerp(90, 165, e), k: 0.6, sit: after > 0.5 ? 0.8 : 0, shake: after > 0.15 && after < 0.9 ? 0.8 : 0, wag: 2, ears: 1, tongue: 1, excite: 1, run: u < 1 ? 1 : 0, mv: u < 1 ? 1 : 0, dist: u * 2, seed: 2 });
    s.bonnet.visible = true;
    // the splash
    s.drops.forEach((d, i) => { const a = (i / s.drops.length) * 2 * PI + 0.4, r = 0.15 + (i % 4) * 0.08, vt = Math.max(0, after);
      d.visible = after > 0 && after < 0.75; d.position.set(PUDDLE[0] + cos(a) * r * (0.6 + vt * 2.2), 0.03 + Math.max(0, (1.6 + (i % 3) * 0.4) * vt - 4.9 * vt * vt), PUDDLE[1] + sin(a) * r * (0.6 + vt * 2.2)); });
  }
  // ---- background townspeople: they keep living out of frame too
  life.idle(s.mum, T, { look: [D.x + 0.6, 0.5, D.z], attention: T > tm('b:stare') ? 0.95 : 0.4, mood: 'calm' }); s.mum.at(-14.35, -4.6, 160);
  life.lookAt(s.mum, [D.x + 0.6, 0.45, D.z], T > tm('b:stare') ? 1 : 0.3);
  s.kid.at(-13.7, -4.25, 150); life.idle(s.kid, T, { mood: 'happy' }); life.lookAt(s.kid, [D.x + 0.6, 0.45, D.z], T > tm('b:stare+0.4') ? 1 : 0.2);
  if (T > tm('b:bark+0.5') && T < tm('b:sleep')) s.kid.pose({ armR: [150, 20, 0] }).expr({ eyes: 'wide', mouth: 'o' });
  life.stroll(s.jogger, T, [[-27, -4.35], [-16.2, -4.35]], { speed: 2.4, offset: 0.1 });
  life.stroll(s.florist, T, [[-3.5, -7.2], [3.5, -9.5]], { speed: 0.7, offset: 0.35 });
}
const MUD = { r: 0.32, g: 0.22, b: 0.13, isColor: true };
function recapBase(s, c) {                                   // what sp01's base() did for the recap beats
  s.bean.group.visible = false; s.mom.group.visible = c.id === 'rc2'; s.dottie.group.visible = true;
  if (s.locName === 'bed') {
    const L = s.locs.bed; L.obj('ClosetDoorR_Pivot').rotation.y = rad(100) * 0.35; L.obj('ClosetDoorL_Pivot').rotation.y = 0; L.obj('BedroomDoor_Pivot').rotation.y = 0;
    s.pupLight.intensity = 1.6; s.pupLight.position.set(1.15, 0.65, -0.75); s.pupLight.distance = 1.4;
    catPose(s, c, { at: [-1.45, 0.52, -0.95], f: 60, k: 0.95, pitch: 20, look: 0, tailWag: 0.6 });
  }
}
