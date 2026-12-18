// sp02 — Secret Puppy, Episode 2: "When your sister blames the chewed shoes on me"   (~65 s; recap + hallway take + kitchen take)
// FIRST ONE-SCENE EPISODE OF THE SEASON (Mads 2026-12-11: "now try with the new engine"; "also animate the dog plz, it was a bit stiff").
//   - Recap (rc1-rc3) = Ep 1's first scene, unchanged: imported from ../sp01 and kept on its own per-beat shots (`legacy: true`).
//   - HALLWAY = one continuous take from the match-move out of Dottie's door to Mom leading Dottie off to the kitchen: everyone runs on
//     their own track on the video clock (Waffles, Dottie, Bean, Mom move at the same time), the camera follows / hands over instead of cutting.
//   - KITCHEN = one continuous take (the only cut is the change of place).
//   - Waffles + Duchess run on tracks too (trackOnly) and are posed by web/src/engine/quadruped.js: trot locked to distance, body bob/roll,
//     floppy ears, whipping tail, play-bow, zoomies, tug, idle looks.
// Stage space: x right, y up, z toward the viewer. Facing 0 = toward +z, 90 = toward +x.
import * as cam from '../../web/src/engine/cam.js';
import { POSES } from '../../web/src/engine/tracks.js';
import { animPup, animCat } from '../../web/src/engine/quadruped.js';
import { seg, smooth, easeOut, easeInOut, backOut, lerp, rad } from '../../web/src/engine/util.js';
import { recapBeats, setupSeries, catPose, locations as LOC1 } from '../sp01/shots.js';

export const characters = {
  bean:   { scale: 1.0,  skin: '#F7C59A', bend: true },
  dottie: { scale: 1.12, skin: '#F2B890', bend: true },
  mom:    { scale: 1.65, skin: '#EDB48C', bend: true },
};
// non-rig actors with tracks (the camera can aim at them; base() poses them)
export const trackOnly = { waffles: { scale: 1, headY: 0.33 }, duchess: { scale: 1, headY: 0.3 } };
export const set = { model: 'lib/set_bedroom.glb', noCast: /^(Wall_|Ceiling|Skirting|BedroomWin_|BedroomDoor_Stub|Curtain|NightLight|GlowStar|UnderBed|ClosetDark|CeilingLamp)/ };
export const props = [{ name: 'pup', file: 'lib/char_puppy.glb' }, { name: 'cat', file: 'lib/char_cat.glb' }];
export const locations = {
  yard: LOC1.yard, bed: LOC1.bed,
  hall: { model: 'lib/set_hallway.glb', light: 'hallNight', noCast: /^(Wall_|Ceiling|Skirting|HallWin_|.*_Stub|HallCeilingLamp|HallLamp$)/,
    bounds: { x: [-1.1, 1.1], y: [0.08, 2.55], z: [-3.45, 3.45] } },
  kitchen: LOC1.kitchen,
};
export const defaultLoc = 'hall';

const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI;
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// ---- marks: HALLWAY (x -1.15..1.15, z -3.5..3.5; front door at z +3.5, window at z -3.5)
// Dottie's room = HallDoorL2 (left wall, z 1.2), Bean's room = HallDoorL1 (left wall, z -1.6), kitchen = HallDoorR1 (right wall, z -0.3, lit)
const PUP_PEEK = [-0.98, 0.86], SHOE_A = [0.36, 3.12], SHOE_B = [0.56, 3.16], PUP_SHOE = [0.36, 2.86];
const D_IN = [-1.55, 1.2], D_DOOR = [-0.95, 1.15], D_MID = [0.0, 2.05], D_THROW = [-0.55, 0.75];
const B_IN = [-1.6, -1.6], B_DOOR = [-0.95, -1.55], B_MID = [-0.42, -0.62];
const M_IN = [1.6, -0.3], M_DOOR = [0.9, -0.3], M_MID = [0.42, -0.55];
const PUP_SIT = [0.3, 2.45];
// ---- marks: KITCHEN (from sp01)
const KBS = [-0.25, -0.17], KMFR = [1.08, -1.0], KDFR = [0.45, -0.42], KDOOR = [-2.05, 0.75], KCAT_END = [0.3, 0.22], KBSTAND = [-0.08, -0.12];
const CHART = [1.6, 0.98, -1.372];

// ---- beats (timing, lines, sound, music). The action lives in scene.tracks + base(); act() only for hand-built moments (scoop, throw, star).
const B = (id, o) => ({ id, ...o });
export const beats = [
  ...recapBeats.map(b => ({ ...b, legacy: true })),
  // HALLWAY ─ match-move out of Dottie's door: Waffles noses it open and trots down the hall to Mom's new shoes by the front door
  B('shoes', { line: 'L04', loc: 'hall', pad: [0.05, 0.35], sfx: [{ at: 0.1, name: 'creak', gain: 0.35 }, { at: 1.6, name: 'tick', gain: 0.2 }, { at: 2.0, name: 'tick', gain: 0.2 }] }),
  // grab, turn, tug + shake the shoe (growl)
  B('chew', { dur: 2.7, loc: 'hall', sfx: [{ at: 0.35, name: 'file', file: 'audio/sfx/growl.mp3', gain: 0.9 }, { at: 0.55, name: 'chomp', gain: 0.35 }, { at: 1.25, name: 'chomp', gain: 0.35 }, { at: 1.9, name: 'chomp', gain: 0.35 }] }),
  // Dottie bursts out of her room: "Waffles, NO! Mom's gonna FREAK out!"  Waffles play-bows
  B('freak', { line: 'L05', loc: 'hall', pad: [0.25, 0.15], sfx: [{ at: 0.0, name: 'creak', gain: 0.4 }, { at: 0.2, name: 'step', gain: 0.35 }, { at: 0.45, name: 'step', gain: 0.35 }, { at: 0.7, name: 'step', gain: 0.35 }] }),
  // zoomies round Dottie with the shoe
  B('zoom', { dur: 3.1, loc: 'hall', sfx: [{ at: 0.15, name: 'file', file: 'audio/sfx/barkB.wav', gain: 1.3, peak: 0.95 }, { at: 0.4, name: 'whoosh', gain: 0.3 }, { at: 1.4, name: 'whoosh', gain: 0.3 }, { at: 2.1, name: 'whoosh', gain: 0.25 }, { at: 2.5, name: 'file', file: 'audio/sfx/barkC.wav', gain: 1.1, peak: 0.95 }] }),
  // Mom (off, from the kitchen): "Has anyone seen my NEW shoes?"  everyone freezes
  B('seen', { line: 'L06', loc: 'hall', music: 'stop', pad: [0.15, 0.25] }),
  // "Into the hood. NOW!"  scoop
  B('hood', { line: 'L07', loc: 'hall', music: 'theme', pad: [0.05, 0.5], sfx: [{ at: 'w:hood', name: 'whoosh', gain: 0.45 }, { at: 'w:now+0.35', name: 'squish', gain: 0.4 }] }),
  // Dottie hurries up the hall with the shoe; Bean's door opens, he wanders out playing on his tablet (camera turns with Dottie)
  B('turn', { dur: 2.1, loc: 'hall', sfx: [{ at: 0.1, name: 'step', gain: 0.3 }, { at: 0.45, name: 'step', gain: 0.3 }, { at: 0.8, name: 'creak', gain: 0.35 }, { at: 1.1, name: 'blip', gain: 0.25 }, { at: 1.5, name: 'blip', gain: 0.25 }] }),
  // "Bean! CATCH!"  the throw, Bean catches it
  B('catch', { line: 'L08', loc: 'hall', pad: [0.05, 0.55], sfx: [{ at: 'w:catch+0.1', name: 'whoosh', gain: 0.45 }, { at: 'w:catch+0.75', name: 'thud', gain: 0.4 }, { at: -0.25, name: 'creak', gain: 0.4 }] }),
  // [REHOOK] Mom in the kitchen door: "BEAN! You chewed my SHOES?!"
  B('chewed', { line: 'L09', loc: 'hall', music: 'stop', pad: [0.1, 0.2], sfx: [{ at: 'w:bean', name: 'sting', gain: 0.45 }] }),
  B('dog', { line: 'L10', loc: 'hall', music: 'theme', pad: [0.05, 0.15], sfx: [{ at: 'w:dog', name: 'boing', gain: 0.35 }] }),
  // Dottie, sweet as pie; behind her back Waffles pops out of the hood, Bean points, Waffles ducks
  B('puppy', { line: 'L11', loc: 'hall', pad: [0.05, 0.25], sfx: [{ at: 'w:everything', name: 'squish', gain: 0.3 }, { at: 'w:puppy', name: 'pop', gain: 0.35 }] }),
  B('week', { line: 'L12', loc: 'hall', pad: [0.05, 0.2], sfx: [{ at: 'w:tablet', name: 'slide', gain: 0.4 }, { at: 'w:week', name: 'sting', gain: 0.35 }] }),
  B('clean', { line: 'L13', loc: 'hall', pad: [0.05, 0.1] }),
  B('anything', { line: 'L14', loc: 'hall', pad: [0.05, 0.75], sfx: [{ at: 'w:mommy', name: 'sparkle', gain: 0.3 }, { at: 0.9, name: 'step', gain: 0.3 }, { at: 1.3, name: 'step', gain: 0.3 }] }),
  // KITCHEN ─ "One gold star. For being SO helpful."  (chart 1/20)
  B('star', { line: 'L15', loc: 'kitchen', pad: [0.35, 0.2], sfx: [{ at: 0.25, name: 'pop', gain: 0.45 }, { at: 'w:star', name: 'shimmer', gain: 0.35 }, { at: 'w:helpful', name: 'ding', gain: 0.3 }] }),
  B('unbeliev', { line: 'L16', loc: 'kitchen', pad: [0.05, 0.3] }),
  // Duchess strolls in dragging the OTHER shoe, drops it at Bean's feet
  B('drag', { dur: 3.8, loc: 'kitchen', sfx: [{ at: 0.3, name: 'slide', gain: 0.3 }, { at: 1.3, name: 'slide', gain: 0.3 }, { at: 0.9, name: 'slide', gain: 0.3 }, { at: 3.15, name: 'thud', gain: 0.35 }, { at: 3.3, name: 'meow', gain: 0.45 }] }),
  B('teeth', { line: 'L17', loc: 'kitchen', pad: [0.05, 0.2], sfx: [{ at: 'w:tiny', name: 'sparkle', gain: 0.3 }] }),
  B('look', { line: 'L18', loc: 'kitchen', pad: [0.05, 0.3] }),
  B('another', { line: 'L19', loc: 'kitchen', music: 'stop', pad: [0.15, 0.2], sfx: [{ at: 'w:another', name: 'sting', gain: 0.45 }, { at: 'w:weeks', name: 'boom', gain: 0.3 }] }),
  B('ugh', { line: 'L20', loc: 'kitchen', music: 'finale', pad: [0.05, 0.2], sfx: [{ at: 'w:ugh', name: 'wah', gain: 0.3 }] }),
  // Bean (VO): "And tomorrow… it needs a WALK."  Waffles pops out of the hood with his leash
  B('walk', { line: 'L21', loc: 'kitchen', pad: [0.05, 1.7],
    sfx: [{ at: 'w:walk-0.1', name: 'pop', gain: 0.4 }, { at: 'w:walk+0.3', name: 'file', file: 'audio/sfx/barkC.wav', gain: 1.1, peak: 0.95 }],
    cards: [{ at: -1.45, text: 'Ep 3 tomorrow!', style: 'pop', y: 81, size: 100 }] }),
];

// ---- tracks: everyone on the video clock
const HIDE = { hide: true }, SHOW = { hide: false };
const SITK = { legL: 88, legR: 88, kneeL: 88, kneeR: 88 };              // sitting on a chair (bendy rig: shins hang down)
export const scene = {
  tracks: {
    // ── Waffles: pose fields are animPup state (blended between keys)
    waffles: [
      { t: 0, at: PUP_PEEK, face: 135, pose: { sit: 0.7, wag: 0.8, ears: 0.6, tongue: 1, tilt: 14 } },
      { t: 'b:shoes+0.35', pose: { wag: 1.3, ears: 0.5, tongue: 1, excite: 0.6 }, blend: 0.4 },
      { t: 'b:shoes+2.85', at: PUP_SHOE, via: [[-0.55, 1.15], [0.05, 1.75], [0.32, 2.45]], leave: 'b:shoes+0.5', face: 0, pose: { sniff: 0.8, wag: 1.2, ears: 0.3 } },
      { t: 'b:chew+0.35', pose: { sniff: 1, wag: 1.5, tongue: 0, ears: 0.2 }, blend: 0.3 },
      { t: 'b:chew+0.75', face: 180, turn: 0.55, pose: { carry: 1, tug: 0.3, wag: 1.6, ears: 0.4 }, blend: 0.35 },
      { t: 'b:chew+1.3', pose: { carry: 1, tug: 1, shake: 0.35, wag: 1.8, excite: 0.5 }, blend: 0.3 },
      { t: 'b:freak+0.55', face: 'dottie', pose: { carry: 1, bow: 1, wag: 2, excite: 1, ears: 0.3 }, blend: 0.4 },
      // zoomies: a full lap round Dottie, then a skid to a sit
      { t: 'b:zoom+2.6', at: PUP_SIT, gait: 'run', leave: 'b:zoom+0.2', speed: 2.2,
        via: [[0.75, 2.2], [0.55, 1.5], [-0.05, 1.3], [-0.6, 1.7], [-0.55, 2.5], [0.05, 2.75], [0.55, 2.55]], pose: { carry: 1, run: 1, excite: 1, wag: 2 } },
      { t: 'b:zoom+2.65', face: 'dottie', pose: { carry: 1, sit: 1, wag: 1.5, excite: 0.4, tongue: 0.5 }, blend: 0.35 },
      { t: 'w:seen:anyone', pose: { sit: 1, wag: 0.2, tilt: 22, ears: 1, carry: 0 }, blend: 0.4 },
      { t: 'w:hood:hood', hide: true },                                                   // scooped (act() flies him into the hood)
      // kitchen: still in the hood (hoodPup); hidden here
    ],
    dottie: [
      { t: 0, at: D_IN, face: 90, hide: true },
      { t: 'b:freak-0.15', hide: false },                                                      // inside her room (behind the door)
      { t: 'b:freak+0.5', at: D_DOOR, leave: 'b:freak-0.05', gait: 'run', speed: 1.8, pose: { armL: [40, 20, 0], elbowL: 70, armR: [40, 20, 0], elbowR: 70 }, expr: { eyes: 'shock', brows: 'worried', mouth: 'o' } },
      { t: 'b:freak+1.45', at: D_MID, gait: 'run', speed: 1.7, face: 'waffles', look: 'waffles', pose: { armL: [60, 20, 0], elbowL: 40, armR: [60, 20, 0], elbowR: 40, torso: [14, 0, 0] }, expr: { eyes: 'wide', brows: 'worried', mouth: 'whisper', sweat: true } },
      { t: 'b:zoom+0.2', face: 'waffles', turn: 0.3, pose: ({ t }) => ({ armL: [70 + 15 * sin(t * 8), 30, 0], elbowL: 30, armR: [70 + 15 * sin(t * 8 + 2), 30, 0], elbowR: 30, torso: [22, 0, 0], kneeL: 25, kneeR: 25, legL: 15, legR: 15 }), expr: { eyes: 'wide', brows: 'worried', mouth: 'teeth' } },
      { t: 'w:seen:has', face: 160, look: [0.9, 1.3, -0.3], pose: { armL: [-10, 18, 0], elbowL: 20, armR: [-10, 18, 0], elbowR: 20, torso: [0, 0, 0] }, blend: 0.25, expr: { eyes: 'shock', brows: 'raised', mouth: 'o', sweat: true } },
      { t: 'b:hood', face: 'waffles', look: 'waffles', pose: {}, expr: { eyes: 'wide', brows: 'worried', mouth: 'whisper', sweat: true } },   // act() poses the scoop
      { t: 'e:turn-0.15', at: D_THROW, leave: 'b:turn+0.05', gait: 'tiptoe', speed: 0.9, swing: 0.3, face: 'bean', look: 'bean', pose: { armR: [70, -10, 0], elbowR: 60 }, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'e:catch', face: 'mom', look: 'mom', pose: POSES.relaxed, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      { t: 'b:dog+0.3', face: 'mom', look: 'bean', pose: { armL: [-6, 30, 0], elbowL: 20, armR: [-6, 30, 0], elbowR: 20 }, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:puppy', face: 'mom', look: 'mom', pose: ({ t }) => ({ armL: [30, -30, 0], elbowL: 110, armR: [30, -30, 0], elbowR: 110, head: [6, 0, 10 * sin(t * 2.2)], torso: [0, 0, 6 * sin(t * 2.2)] }), expr: { eyes: 'happy', brows: 'raised', mouth: 'smile', blush: 0.4 } },
      { t: 'b:week+0.3', look: 'bean', pose: { armL: [-6, 30, 0], elbowL: 20, armR: [-6, 30, 0], elbowR: 20 }, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:clean+0.2', look: 'mom', expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'w:anything:mommy', pose: { armL: [130, 20, 0], elbowL: 30, armR: [130, 20, 0], elbowR: 30 }, blend: 0.3 },
      { t: 'e:anything-0.05', at: [0.85, -0.3], via: [[0.2, 0.15]], leave: 'b:anything+0.15', speed: 1.4, pose: POSES.relaxed },
      { t: 'e:anything', hide: true },
      // KITCHEN
      { t: 'b:star', at: KDFR, snap: true, hide: false, face: faceTo(KDFR, KMFR), look: [1.6, 1.0, -1.37], pose: { armL: [40, -20, 0], elbowL: 100, armR: [40, -20, 0], elbowR: 100 }, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin', blush: 0.4 } },
      { t: 'w:star:helpful', look: 'mom', pose: ({ t }) => ({ armL: [-6, 30, 0], elbowL: 20, armR: [-6, 30, 0], elbowR: 20, torso: [0, 0, 5 * sin(t * 3)], head: [6, 0, 8 * sin(t * 3)] }) },
      { t: 'w:teeth:shoe', look: 'bean', expr: { eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true } },
      { t: 'w:another:another', look: 'mom', pose: POSES.relaxed, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      { t: 'b:ugh+0.5', look: 'bean', expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:walk+0.1', face: -90, turn: 0.8, look: null, pose: POSES.relaxed },
    ],
    bean: [
      { t: 0, at: B_IN, face: 90, hide: true },
      { t: 'b:turn+0.75', hide: false, at: B_IN },
      { t: 'e:turn+0.2', at: B_MID, via: [B_DOOR], leave: 'b:turn+0.8', speed: 0.85, swing: 0.25, face: 'dottie', look: [-0.42, 0.55, -0.35], pose: { armL: [48, -14, 0], elbowL: 58, armR: [50, -14, 0], elbowR: 60, head: [-14, 0, 0] }, expr: { eyes: 'half', brows: 'neutral', mouth: 'smile' } },
      { t: 'w:catch:catch', look: 'dottie', pose: { armL: [48, -14, 0], elbowL: 58, armR: [80, 10, 0], elbowR: 30 }, expr: { eyes: 'wide', brows: 'raised', mouth: 'o' } },
      { t: 'e:catch-0.1', look: [-0.3, 0.6, -0.3], pose: { armL: [48, -14, 0], elbowL: 58, armR: [60, 0, 0], elbowR: 60, head: [-10, 0, 0] }, expr: { eyes: 'open', brows: 'skeptic', mouth: 'flat' } },
      { t: 'b:chewed+0.15', face: 'mom', look: 'mom', expr: { eyes: 'shock', brows: 'worried', mouth: 'o' } },
      { t: 'w:dog:she', face: 'dottie', look: 'dottie', pose: { armL: [48, -14, 0], elbowL: 58, armR: [85, 0, 0], elbowR: 8 }, blend: 0.3, expr: { eyes: 'angry', brows: 'angry', mouth: 'scream' } },
      { t: 'w:puppy:hes', face: 'mom', look: 'mom', pose: { armL: [48, -14, 0], elbowL: 58, armR: [60, 0, 0], elbowR: 60 }, expr: { eyes: 'shock', brows: 'worried', mouth: 'o' } },
      { t: 'w:puppy:like', look: 'dottie', pose: ({ t }) => ({ armL: [48, -14, 0], elbowL: 58, armR: [88 + 8 * sin(t * 18), 0, 0], elbowR: 6 }), blend: 0.2, expr: { eyes: 'wide', brows: 'raised', mouth: 'scream' } },
      { t: 'b:week+0.1', look: 'mom', pose: { armL: [48, -14, 0], elbowL: 58, armR: [60, 0, 0], elbowR: 60 }, expr: { eyes: 'shock', brows: 'worried', mouth: 'o' } },
      { t: 'w:week:tablet', pose: { armL: [40, -6, 0], elbowL: 40, armR: [60, 0, 0], elbowR: 60 }, expr: { eyes: 'sad', brows: 'worried', mouth: 'frown' } },
      { t: 'b:clean+0.3', look: 'dottie', pose: { armL: [-6, 20, 0], elbowL: 15, armR: [55, 0, 0], elbowR: 70, torso: [8, 0, 0] }, expr: { eyes: 'angry', brows: 'angry', mouth: 'frown' } },
      { t: 'e:anything', look: [0.85, 1.0, -0.3], expr: { eyes: 'half', brows: 'angry', mouth: 'frown' } },
      // KITCHEN: on his chair at the table, arms folded
      { t: 'b:star', at: KBS, snap: true, y: 0.08, face: 0, look: [1.1, 1.3, -1.0], pose: { ...SITK, armL: [42, -30, 0], elbowL: 80, armR: [42, -30, 0], elbowR: 80 }, expr: { eyes: 'half', brows: 'angry', mouth: 'frown' } },
      { t: 'b:unbeliev', look: null, expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      { t: 'b:drag+1.0', look: 'duchess', expr: { eyes: 'open', brows: 'raised', mouth: 'flat' } },
      { t: 'b:drag+3.3', look: [0.0, 0.2, -0.45], pose: { ...SITK, armL: [30, 0, 0], elbowL: 30, armR: [30, 0, 0], elbowR: 30, torso: [18, -20, 0] }, expr: { eyes: 'wide', brows: 'raised', mouth: 'o' } },
      { t: 'w:teeth:the', at: KBSTAND, y: 0, leave: 'w:teeth:the-0.45', speed: 0.9, look: [0.2, 0.75, -0.2], pose: { armL: [-6, 20, 0], elbowL: 20, armR: [75, 8, 0], elbowR: 35 }, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'b:look', face: 'mom', look: 'mom', pose: { armL: [-6, 20, 0], elbowL: 20, armR: [150, 10, 0], elbowR: 20 }, blend: 0.25, expr: { eyes: 'wide', brows: 'raised', mouth: 'scream' } },
      { t: 'w:another:two', pose: { armL: [-6, 20, 0], elbowL: 20, armR: [60, 10, 0], elbowR: 60 }, expr: { eyes: 'shock', brows: 'worried', mouth: 'o' } },
      { t: 'w:ugh:ugh', pose: ({ t }) => ({ armL: [-20, 20, 0], elbowL: 10, armR: [-20, 20, 0], elbowR: 10, torso: [24, 0, 0], head: [-8, 0, 0], kneeL: 10, kneeR: 10 }), blend: 0.3, expr: { eyes: 'closed', brows: 'worried', mouth: 'scream' } },
      { t: 'e:ugh', expr: { eyes: 'half', brows: 'worried', mouth: 'frown' } },
    ],
    mom: [
      { t: 0, at: M_IN, face: -90, hide: true },
      { t: 'b:catch-0.05', hide: false },
      { t: 'b:chewed+0.15', at: M_MID, via: [M_DOOR], leave: 'b:catch', speed: 1.3, face: 'bean', look: 'bean', pose: POSES.hips, expr: { eyes: 'shock', brows: 'angry', mouth: 'o' } },
      { t: 'w:chewed:you', pose: { armL: [-6, 34, 0], elbowL: 95, armR: [85, 4, 0], elbowR: 8 }, blend: 0.25, expr: { eyes: 'angry', brows: 'angry', mouth: 'scream' } },
      { t: 'b:dog+0.2', pose: POSES.hips, expr: { eyes: 'half', brows: 'angry', mouth: 'frown' } },
      { t: 'w:dog:she+0.2', look: 'dottie' },
      { t: 'b:puppy+0.1', face: 'dottie', expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      { t: 'w:week:a', face: 'bean', look: 'bean', pose: POSES.hips, expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      { t: 'w:week:tablet-0.3', pose: { armL: [-6, 34, 0], elbowL: 95, armR: [55, -8, 0], elbowR: 30 }, blend: 0.3 },        // reaches for the tablet
      { t: 'w:week:week', pose: { armL: [-6, 34, 0], elbowL: 95, armR: [40, 0, 0], elbowR: 70 }, expr: { eyes: 'angry', brows: 'angry', mouth: 'frown' } },
      { t: 'b:clean', face: 'dottie', look: 'dottie', pose: { armL: [-6, 20, 0], elbowL: 20, armR: [40, 0, 0], elbowR: 70 }, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      { t: 'e:anything-0.05', at: M_IN, via: [[0.85, -0.3]], leave: 'b:anything', speed: 1.3, face: 90 },
      { t: 'e:anything', hide: true },
      // KITCHEN: at the fridge, sticking a gold star on the chart
      { t: 'b:star', at: KMFR, snap: true, hide: false, face: faceTo(KMFR, [1.6, -1.37]), look: [1.6, 1.0, -1.37], pose: { armL: [-6, 30, 0], elbowL: 20, armR: [95, 0, 0], elbowR: 25 }, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      { t: 'b:star+0.75', face: faceTo(KMFR, KDFR), turn: 0.6, look: 'dottie', pose: { armL: [-6, 30, 0], elbowL: 20, armR: [-6, 30, 0], elbowR: 20 } },
      { t: 'b:look+0.3', face: 'bean', look: 'bean', turn: 0.5, expr: { eyes: 'open', brows: 'raised', mouth: 'flat' } },
      { t: 'b:another', pose: { armL: [-6, 34, 0], elbowL: 95, armR: [85, 4, 0], elbowR: 8 }, blend: 0.25, expr: { eyes: 'angry', brows: 'angry', mouth: 'scream' } },
      { t: 'e:another', pose: POSES.hips, expr: { eyes: 'angry', brows: 'angry', mouth: 'frown' } },
      { t: 'b:walk', face: faceTo(KMFR, [1.6, -1.37]), look: null, pose: POSES.relaxed, expr: { eyes: 'open', brows: 'neutral', mouth: 'flat' } },
    ],
    duchess: [
      { t: 0, at: [-2.5, 0.75], face: 90, hide: true },
      { t: 'b:drag', hide: false },
      { t: 'b:drag+3.1', at: KCAT_END, via: [[-1.5, 1.0], [-0.5, 1.05], [0.32, 0.72]], leave: 'b:drag+0.05', speed: 1.1, pose: { drag: 1 } },
      { t: 'b:drag+3.2', face: 'bean', turn: 0.4, pose: { drag: 0, sit: 1 } },
      { t: 'w:teeth:the', face: 'dottie', pose: { sit: 1, glare: 1 } },
    ],
  },

  camera: [
    // the recap keeps its own shots (legacy). HALLWAY: one take, starting exactly where the recap pushed into the closet: here a push OUT of Dottie's door
    cam.seg('hall', 'e:rc3', 'e:anything', cam.take(cam.F([0.85, 0.5, 0.45], [-0.98, 0.3, 0.95], { fov: 46, focus: [-0.98, 0.3, 0.95] }), [
      { move: 'pan', to: cam.F([0.85, 0.5, 0.45], { on: 'waffles', up: -0.04 }, { fov: 36 }), at: 'e:rc3', dur: 1.2, ease: 'io', subject: 'waffles' },
      { move: 'handover', to: cam.F([0.05, 0.42, 1.75], [0.36, 0.22, 2.85], { fov: 44, focus: 'waffles' }), at: 'b:shoes+3.2', dur: 1.5, subject: 'waffles' },
      { move: 'handover', to: cam.F([0.75, 1.15, 1.15], [0.1, 0.35, 2.55], { fov: 56, focus: 'dottie' }), at: 'b:freak+0.1', dur: 1.6, subject: ['dottie', 'waffles'] },
      { move: 'handover', to: cam.F([0.85, 1.0, 0.9], { on: 'dottie', up: -0.12 }, { fov: 38 }), at: 'b:seen+0.05', dur: 1.7, subject: 'dottie' },
      { move: 'handover', to: cam.F([0.05, 1.2, 1.75], [0.0, 0.85, -0.6], { fov: 56, focus: 'bean' }), at: 'b:turn+0.7', dur: 2.2, ease: 'io', subject: ['dottie', 'bean'] },
      { move: 'crash', fov: 48, at: 'w:chewed:bean', subject: ['mom', 'bean'] },
      { move: 'handover', to: cam.F([0.35, 1.0, 0.35], { on: 'bean', up: -0.1 }, { fov: 44 }), at: 'b:dog+0.15', dur: 1.1, subject: 'bean' },
      { move: 'handover', to: cam.F([-0.2, 1.05, 1.75], [0.05, 0.8, -0.3], { fov: 50, focus: 'dottie' }), at: 'b:puppy+0.1', dur: 1.2, subject: ['dottie', 'mom'] },
      { move: 'push', to: cam.F([0.1, 1.15, 1.35], [0.25, 0.9, -0.55], { fov: 54, focus: 'mom' }), at: 'b:week+0.2', dur: 1.3, subject: ['mom', 'bean'] },
      { move: 'pull', to: cam.F([0.65, 1.25, 1.7], [-0.1, 0.8, -0.5], { fov: 56, focus: 'bean' }), at: 'b:clean+0.6', dur: 2.0, subject: ['bean'] },
    ])),
    // KITCHEN: one take. Start close on the chart as the star goes on, pull back to the room, hand over to Bean, pan with Duchess, back to the room, push to the hood.
    cam.seg('kitchen', 'e:anything', 'end', cam.take(cam.F([1.95, 1.0, -0.62], [1.6, 0.98, -1.37], { fov: 40, focus: [1.6, 0.98, -1.37] }), [
      { move: 'pull', to: cam.F([0.6, 1.3, 1.65], [0.35, 0.8, -0.6], { fov: 58, focus: 'mom' }), at: 'e:anything', dur: 2.4, ease: 'io', subject: ['mom', 'dottie'] },
      { move: 'handover', to: cam.F([0.1, 0.95, 1.3], { on: 'bean', up: -0.1 }, { fov: 44 }), at: 'b:unbeliev-0.2', dur: 1.1, subject: 'bean' },
      { move: 'handover', to: cam.F([0.7, 0.8, 2.15], [-1.3, 0.22, 0.95], { fov: 58, focus: [-1.3, 0.22, 0.95] }), at: 'b:drag-0.15', dur: 1.35, subject: 'duchess' },
      { move: 'pan', to: cam.F([0.7, 0.8, 2.15], { on: 'duchess', up: 0.05 }, { fov: 58 }), at: 'b:drag+1.75', dur: 1.05, ease: 'io', subject: ['duchess', 'bean'] },
      { move: 'handover', to: cam.F([0.75, 0.95, 0.9], [-0.05, 0.45, -0.45], { fov: 50, focus: 'bean' }), at: 'b:teeth', dur: 1.2, subject: ['bean', 'duchess'] },
      { move: 'pull', to: cam.F([0.65, 1.3, 1.75], [0.45, 0.85, -0.6], { fov: 58, focus: 'mom' }), at: 'b:look+0.1', dur: 1.3, subject: ['mom', 'bean'] },
      { move: 'crash', fov: 50, at: 'w:another:another', subject: ['mom', 'bean'] },
      { move: 'handover', to: cam.F([0.6, 1.0, 1.0], [0.62, 0.88, -0.42], { fov: 42, focus: [0.55, 0.95, -0.42] }), at: 'b:walk+0.2', dur: 1.4, subject: 'dottie' },
    ])),
  ],
};

// ---- props + series setup
const mkShoe = (s, parent, { chewed = false, pos = [0, 0, 0], rot = [0, 0, 0] } = {}) => {
  const g = s.prim('group', [], { parent, pos, rot }), red = '#d8263a';
  s.prim('box', [0.06, 0.018, 0.15], { color: '#2a1416', rough: 0.5, parent: g, pos: [0, 0.009, 0] });                    // sole
  s.prim('box', [0.058, 0.04, 0.09], { color: red, rough: 0.25, metal: 0.1, parent: g, pos: [0, 0.035, 0.025] });         // vamp
  s.prim('sphere', [0.032], { color: red, rough: 0.25, parent: g, pos: [0, 0.03, 0.068] }).scale.set(0.9, 0.7, 0.8);       // toe
  s.prim('cyl', [0.012, 0.008, 0.06], { color: '#2a1416', rough: 0.4, parent: g, pos: [0, 0.03, -0.06] });               // heel
  s.prim('box', [0.062, 0.03, 0.05], { color: red, rough: 0.25, parent: g, pos: [0, 0.05, -0.048] });                     // back
  s.prim('box', [0.024, 0.006, 0.024], { color: '#f2c84b', rough: 0.3, metal: 0.6, parent: g, pos: [0, 0.058, 0.04] });  // buckle
  if (chewed) for (let k = 0; k < 5; k++) s.prim('sphere', [0.007], { color: '#3a0d12', rough: 1, parent: g, pos: [0.03, 0.03 + (k % 2) * 0.012, -0.03 + k * 0.016] });
  return g;
};
const mkTablet = (s, parent, pos, rot) => { const g = s.prim('group', [], { parent, pos, rot });
  s.prim('box', [0.16, 0.012, 0.11], { color: '#2b2f3a', rough: 0.4, parent: g });
  s.prim('box', [0.145, 0.004, 0.095], { color: '#5fd0ff', emissive: '#3fb6ff', ei: 1.4, rough: 0.3, parent: g, pos: [0, 0.007, 0] }); return g; };

export function setup(s) {
  setupSeries(s);
  const H = s.locs.hall.root, K = s.locs.kitchen.root;
  // Mom's new shoes on the mat by the front door
  s.prim('box', [0.5, 0.012, 0.32], { color: '#6b4a3a', rough: 1, parent: H, pos: [0.46, 0.006, 3.15] });
  s.shoeA = mkShoe(s, H, { pos: [SHOE_A[0], 0.012, SHOE_A[1]], rot: [0, 0.15, 0] });
  s.shoeB = mkShoe(s, H, { chewed: true, pos: [SHOE_B[0], 0.012, SHOE_B[1]], rot: [0, -0.1, 0] });
  // the chewed shoe in Waffles' mouth (sideways in the jaw), in Dottie's hand, in the air, in Bean's hand
  s.shoeMouth = mkShoe(s, s.pup.jaw, { chewed: true, pos: [0.02, -0.03, 0.06], rot: [0, PI / 2, 0.2] });
  s.shoeAir = mkShoe(s, s.scene, { chewed: true });
  s.shoeD = mkShoe(s, s.scene, { chewed: true }); s.dottie.hold('shoe', s.shoeD, false, 'R'); s.shoeD.position.set(0, -0.2, 0.06); s.shoeD.rotation.set(PI / 2, 0, 0);
  s.shoeBn = mkShoe(s, s.scene, { chewed: true }); s.bean.hold('shoe', s.shoeBn, false, 'R'); s.shoeBn.position.set(0, -0.22, 0.05); s.shoeBn.rotation.set(PI / 2, 0, 0);
  for (const o of [s.shoeD, s.shoeBn]) s.rest.set(o, { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), v: false });
  // kitchen: shoe B dragged by Duchess (in her mouth), then on the floor
  s.shoeCat = mkShoe(s, s.catN.head, { chewed: true, pos: [0, -0.07, 0.13], rot: [0.5, PI / 2, 0] });
  s.shoeFloorK = mkShoe(s, K, { chewed: true, pos: [KCAT_END[0] - 0.13, 0.012, KCAT_END[1] - 0.1], rot: [0, 0.9, 0] });
  // Bean's tablet (left hand), then in Mom's hand
  s.tabB = mkTablet(s, s.scene, [0, 0, 0], [0, 0, 0]); s.bean.hold('tab', s.tabB, false, 'L'); s.tabB.position.set(0, -0.2, 0.07); s.tabB.rotation.set(0.2, 0, 0);
  s.tabM = mkTablet(s, s.scene, [0, 0, 0], [0, 0, 0]); s.mom.hold('tab', s.tabM, false, 'R'); s.tabM.position.set(0, -0.19, 0.06); s.tabM.rotation.set(0.2, 0, 0);
  for (const o of [s.tabB, s.tabM]) s.rest.set(o, { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), v: false });
  // the gold star sticker (Mom's hand) + the chart with 1 star (kitchen fridge)
  const starShape = (g, cx, cy, r, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(cx + cos(a) * rr, cy + sin(a) * rr); } g.closePath(); g.fill(); };
  s.chart = s.prim('group', [], { parent: K, pos: CHART });
  s.label(s.chart, [], { w: 0.42, h: 0.5, bg: '#fff8e6', px: 600, draw: (g, cv) => {
    g.fillStyle = '#e8a516'; g.font = 'bold 74px "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.fillText('GOLD STARS', cv.width / 2, 86);
    g.strokeStyle = '#d9c9a3'; g.lineWidth = 4;
    for (let i = 0; i < 20; i++) { const x = 60 + (i % 5) * 120, y = 160 + Math.floor(i / 5) * 120; g.strokeRect(x - 45, y - 45, 90, 90); }
    g.fillStyle = '#3a2f20'; g.font = 'bold 60px "DejaVu Sans", sans-serif'; g.fillText('1 / 20', cv.width / 2, cv.height - 22);
  } });
  s.chartStar = s.prim('group', [], { parent: s.chart, pos: [-0.168, 0.118, 0.004] });       // box 1 (top left)
  s.label(s.chartStar, [], { w: 0.07, h: 0.07, bg: null, px: 128, draw: (g, cv) => starShape(g, 64, 66, 60, '#ffc21a') });
  s.star = s.prim('group', [], {}); s.mom.hold('star', s.star, false, 'R'); s.star.position.set(0, -0.24, 0.05);
  s.label(s.star, [], { w: 0.08, h: 0.08, bg: null, px: 128, draw: (g, cv) => starShape(g, 64, 66, 60, '#ffc21a') });
  s.rest.set(s.star, { p: s.star.position.clone(), q: s.star.quaternion.clone(), s: s.star.scale.clone(), v: false });
  // Waffles' leash (in his mouth at the end): a red strap hanging from the jaw + a loop
  s.leash = s.prim('group', [], { parent: s.pupH.jaw, pos: [0, -0.02, 0.07] });
  s.prim('box', [0.14, 0.014, 0.02], { color: '#e0302f', rough: 0.6, parent: s.leash, pos: [0, 0, 0] });
  for (let i = 0; i < 6; i++) s.prim('box', [0.016, 0.05, 0.012], { color: '#e0302f', rough: 0.6, parent: s.leash, pos: [0.07 + 0.006 * i, -0.03 - 0.045 * i, 0.004 * i] });
  s.prim('cyl', [0.012, 0.012, 0.02], { color: '#c9ccd2', rough: 0.3, metal: 0.8, parent: s.leash, pos: [0.1, -0.3, 0.03] });
  s.rest.set(s.leash, { p: s.leash.position.clone(), q: s.leash.quaternion.clone(), s: s.leash.scale.clone(), v: false });
  s.kitchenLamp = s.addLight('point', { color: '#ffd9a0', distance: 3, parent: K, pos: [0.6, 1.6, 0.2] });
}

// Waffles in the hood (new rig): peek 0 = hidden in the pouch, 1 = head over Dottie's shoulder
function hoodPup2(s, T, peek, o = {}) {
  animPup(s.pupH, T, { at: [0, lerp(-0.13, 0.12, peek), lerp(-0.17, -0.27, peek)], f: 180, k: 0.45, sit: 1, wag: 0.8 * peek, excite: 0.5 * peek, seed: 3, ...o });
  s.pupH.root.visible = peek > 0.02;
}

// ---- per-frame: who is where (tracks), the doors, the shoes, the dog + cat
export function base(s, c) {
  const T = c.T, TR = s.tracks, loc = s.locName;
  s.pup.root.visible = false; s.pupH.root.visible = false; s.cat.visible = false;
  for (const o of [s.shoeAir, s.shoeMouth]) o.visible = false;
  s.dottie.hold('shoe', null, false); s.bean.hold('shoe', null, false); s.bean.hold('tab', null, false); s.mom.hold('tab', null, false); s.mom.hold('star', null, false);
  if (loc === 'yard' || loc === 'bed') return recapBase(s, c);
  const st = n => TR.state(n, T), fl = n => TR.floor(n, T);
  // Waffles
  const W = st('waffles');
  if (!W.hide) {
    const f = fl('waffles'), run = f.walk?.k.g.name === 'run' ? 1 : 0;
    animPup(s.pup, T, { ...W.pose, at: [W.x, W.y, W.z], f: W.face, k: 0.7, mv: W.walking, dist: f.walk?.d ?? 0, run: Math.max(run, W.pose.run ?? 0) * (W.walking > 0.05 ? 1 : 0), seed: 1 });
    s.shoeMouth.visible = (W.pose.carry ?? 0) > 0.5;
  }
  if (loc === 'hall') {
    const L = s.locs.hall, tm = x => c.tm(x);
    // Dottie's door (L2): cracked at the match-move, Waffles noses it open; flung open when she runs out
    const dOpen = T < tm('b:freak-0.1') ? lerp(0.32, 0.9, smooth(seg(T, tm('b:shoes+0.15'), tm('b:shoes+0.8')))) : lerp(0.9, 1, easeOut(seg(T, tm('b:freak-0.1'), tm('b:freak+0.2'))));
    L.obj('HallDoorL2_Pivot').rotation.y = -rad(105) * dOpen * (1 - 0.85 * smooth(seg(T, tm('b:hood+0.3'), tm('b:hood+1.1'))));
    L.obj('HallDoorL1_Pivot').rotation.y = -rad(105) * (T < tm('b:turn+0.6') ? 0 : easeOut(seg(T, tm('b:turn+0.6'), tm('b:turn+1.1'))));
    L.obj('HallDoorR1_Pivot').rotation.y = -rad(105) * (T < tm('e:catch-0.5') ? 0.12 : lerp(0.12, 1, easeOut(seg(T, tm('e:catch-0.5'), tm('e:catch-0.1')))));
    // shoe A: on the mat until Waffles grabs it
    s.shoeA.visible = T < tm('b:chew+0.6');
    // Dottie carries the chewed shoe from the scoop to the throw; it flies; Bean holds it from the catch on
    const grab = tm('w:hood:now'), thr = tm('w:catch:catch+0.1'), land = thr + 0.6;
    if (T > grab && T < thr) s.dottie.hold('shoe', null, true);
    if (T >= thr && T < land) { const u = (T - thr) / 0.6, d = s.dottie.group.position, b = s.bean.group.position;
      s.shoeAir.visible = true; s.shoeAir.position.set(lerp(d.x, b.x + 0.12, u), lerp(1.05, 0.62, u) + sin(u * PI) * 0.55, lerp(d.z - 0.1, b.z + 0.15, u)); s.shoeAir.rotation.set(u * 9, u * 3, 0); }
    if (T >= land) s.bean.hold('shoe', null, true);
    if (T > tm('b:turn+0.75') && T < tm('w:week:tablet+0.15')) s.bean.hold('tab', null, true);
    if (T >= tm('w:week:tablet+0.15')) s.mom.hold('tab', null, true);
    // in the hood from the scoop on
    if (T >= tm('w:hood:now+0.4')) {
      const pk = tm('w:puppy:everything'), duck = tm('w:puppy:like+0.35');
      const peek = T < pk ? 0 : T < duck ? backOut(seg(T, pk, pk + 0.3)) : 1 - smooth(seg(T, duck, duck + 0.18));
      hoodPup2(s, T, peek, { yaw: 0, tongue: 1, ears: 0.6, tilt: 12 });
    }
  }
  if (loc === 'kitchen') {
    const L = s.locs.kitchen, tm = x => c.tm(x);
    for (const n of ['Chair2', 'Chair3', 'FruitBowl', 'Banana', 'Fruit0', 'Fruit1', 'Fruit2', 'Fruit3']) { const o = L.obj(n); if (o) o.visible = false; }
    L.obj('KitchenDoor_Pivot').rotation.y = -rad(100) * smooth(seg(T, tm('b:drag-0.3'), tm('b:drag+0.2')));
    s.kitchenLamp.intensity = 0.8;
    // the star: in Mom's hand, pressed onto box 1
    const press = tm('b:star+0.3');
    s.chartStar.visible = T >= press; if (T < press) s.mom.hold('star', null, true);
    s.chartStar.scale.setScalar(1 + 0.4 * Math.max(0, 1 - (T - press) / 0.25) * (T >= press ? 1 : 0));
    // Duchess drags shoe B in; it lies at Bean's feet; Bean picks it up
    const D = st('duchess');
    if (!D.hide) { const f = fl('duchess');
      animCat(s.catN, s.cat, T, { at: [D.x, 0, D.z], f: D.face, k: 0.95, mv: D.walking, dist: f.walk?.d ?? 0, drag: D.pose.drag ?? 0, sit: D.pose.sit ?? 0, glare: (D.pose.glare ?? 0) > 0.5, look: D.pose.glare ? 0 : 0 }); }
    const drop = tm('b:drag+3.15'), pick = tm('w:teeth:the');
    s.shoeCat.visible = !D.hide && T < drop; s.shoeFloorK.visible = T >= drop && T < pick;
    if (T >= pick) s.bean.hold('shoe', null, true);
    // Waffles in the hood: hidden until the tease, then pops up with his leash
    const pop = tm('w:walk:walk-0.15');
    const peek = T < pop ? 0 : backOut(seg(T, pop, pop + 0.35));
    if (peek > 0) { hoodPup2(s, T, peek, { yaw: 25, ears: 0.8, carry: 1, wag: 1.6, excite: 1, bark: 0 }); s.leash.visible = true; }
    else s.leash.visible = false;
  }
}
function recapBase(s, c) {                                   // what sp01's base() did for the recap beats
  s.bean.group.visible = false; s.mom.group.visible = c.id === 'rc2'; s.dottie.group.visible = true;
  if (s.locName === 'bed') {
    const L = s.locs.bed; L.obj('ClosetDoorR_Pivot').rotation.y = rad(100) * 0.35; L.obj('ClosetDoorL_Pivot').rotation.y = 0; L.obj('BedroomDoor_Pivot').rotation.y = 0;
    s.pupLight.intensity = 1.6; s.pupLight.position.set(1.15, 0.65, -0.75); s.pupLight.distance = 1.4;
    catPose(s, c, { at: [-1.45, 0.52, -0.95], f: 60, k: 0.95, pitch: 20, look: 0, tailWag: 0.6 });
  }
}

// hand-built moments on top of the tracks
const actOf = {
  // the scoop: Dottie crouches, Waffles arcs over her shoulder into the hood; she grabs the shoe
  hood(s, c) {
    const T = c.T, w0 = c.tm('w:hood:hood'), n0 = c.tm('w:hood:now');
    const crouch = smooth(seg(T, w0 - 0.35, w0)) * (1 - smooth(seg(T, n0 + 0.1, n0 + 0.5)));
    const fly = easeInOut(seg(T, w0, n0 + 0.35)), rest = 1 - smooth(seg(T, n0 + 0.3, n0 + 0.9));   // rest: the arms ease from the previous key's pose to rest, so the hand-back to the track at the beat end is seamless
    s.dottie.pose({ torso: [35 * crouch, 0, 0], kneeL: 50 * crouch, kneeR: 50 * crouch, legL: 30 * crouch, legR: 30 * crouch, lift: -0.06 * crouch,
      armL: [lerp(-10 * rest, 75, crouch) + 90 * fly * (1 - smooth(seg(T, n0 + 0.2, n0 + 0.5))), lerp(18 * rest, 10, crouch), 0], elbowL: lerp(20 * rest, 30, crouch),
      armR: [lerp(-10 * rest, 75, crouch), lerp(18 * rest, 10, crouch), 0], elbowR: lerp(20 * rest, 30, crouch) });
    if (T >= w0 && fly < 1) {               // arcs round her shoulder into the hood (torso space, so it lands exactly in the hood)
      const V = s.THREE.Vector3, tor = s.dottie.torso; s.dottie.group.updateMatrixWorld(true);
      const W = (x, y, z) => { const v = tor.localToWorld(new V(x, y, z)); return [v.x, v.y, v.z]; };
      const a = [PUP_SIT[0], 0, PUP_SIT[1]], m = W(0.42, 0.35, -0.05), b = W(0, -0.13, -0.19), u = fly, w = 1 - u;
      const arc = [0, 1, 2].map(i => w * w * a[i] + 2 * w * u * m[i] + u * u * b[i]);
      const fd = s.dottie.group.rotation.y * 180 / PI;
      animPup(s.pup, T, { at: arc, f: fd + 180 * smooth(seg(u, 0.2, 0.9)), k: lerp(0.62, 0.45, smooth(seg(u, 0.5, 1))), sit: 1 - u * 0.6, wag: 2, ears: 1, tongue: 1, excite: 1 });
    }
  },
  // the throw: wind-up and release on "catch"
  catch(s, c) {
    const T = c.T, r = c.tm('w:catch:catch');
    const wind = smooth(seg(T, r - 0.45, r - 0.05)), rel = easeOut(seg(T, r - 0.05, r + 0.2)), back = smooth(seg(T, r + 0.4, r + 0.9));
    s.dottie.pose({ armR: [lerp(lerp(70, 150, wind), 60, rel) * (1 - back) - 6 * back, 0, 0], elbowR: lerp(lerp(60, 100, wind), 10, rel) * (1 - back) + 20 * back, torso: [lerp(-8 * wind, 10, rel) * (1 - back), 0, 0] });
  },
};
for (const b of beats) if (actOf[b.id]) b.act = actOf[b.id];
