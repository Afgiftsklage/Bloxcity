// sp04 — Secret Puppy, Episode 4: "When your sister floods the house giving a puppy a bath"   (recap + BATHROOM one take + HALLWAY one take)
// Built 2026-12-16 on the sp03 branch (one-scene engine, quadruped.js, recap reuse). Plan (season outline v3): Bathroom + hallway, she blames the
// cat, the cat gets punished and declares war, stars 2 -> 1/20, tease "Grandma's staying for a week". No spoken follow line; "Ep 5 tomorrow!".
//   - Recap join: the recap pushes INTO the closet where Waffles peeks out; today opens on the same framing on Waffles' head, foam on top,
//     peeking over the tub rim, and pulls back to reveal the bathroom (match-move, voice + music run across the join).
//   - BATHROOM (lib/set_bathroom.glb, built for this episode): the tub fills/overflows (BathWater + BathBubble*), FloodWater spreads over the floor.
//   - HALLWAY (lib/set_hallway.glb, as sp02): the bathroom is behind HallDoorL1 (left wall), the kitchen behind HallDoorR1 (Mom on the phone).
//     A code-built water sheet spreads from the bathroom door over the whole floor; ripples where anyone moves; Duchess sits dry on a hall table.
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
export const trackOnly = { waffles: { scale: 1, headY: 0.3 }, duchess: { scale: 1, headY: 0.3 } };
export const set = { model: 'lib/set_bedroom.glb', noCast: /^(Wall_|Ceiling|Skirting|BedroomWin_|BedroomDoor_Stub|Curtain|NightLight|GlowStar|UnderBed|ClosetDark|CeilingLamp)/ };
export const props = [{ name: 'pup', file: 'lib/char_puppy.glb' }, { name: 'cat', file: 'lib/char_cat.glb' }];
export const locations = {
  yard: LOC1.yard, bed: LOC1.bed,
  bath: { model: 'lib/set_bathroom.glb', light: 'bathNight', noCast: /^(Wall_|Ceiling|Skirting|BathWin|.*_Stub|CeilingLamp|BathWater|FloodWater|Tiles_|TileCap)/,
    bounds: { x: [-1.45, 1.45], y: [0.08, 2.45], z: [-1.55, 1.55] } },
  hall: { model: 'lib/set_hallway.glb', light: 'hallNight', noCast: /^(Wall_|Ceiling|Skirting|HallWin_|.*_Stub|HallCeilingLamp|HallLamp$)/,
    bounds: { x: [-1.1, 1.1], y: [0.08, 2.55], z: [-3.45, 3.45] } },
};
export const defaultLoc = 'bath';

const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI;
const pulse = (t, at, len = 0.22) => { const u = (t - at) / len; return u > 0 && u < 1 ? sin(u * PI) : 0; };

// ---- marks: BATHROOM (x -1.5..1.5, z -1.6..1.6; tub on the back wall, centre [0.55, -1.18], inside floor y 0.43, rim y 0.64; door: right wall z 0.85)
const PUP_TUB = [0.3, -1.16], TUB_Y = 0.43;                 // Waffles standing in the tub (left half, near Dottie)
const D_BATH = [-0.45, -0.95];                               // Dottie kneels at the left end of the tub
const B_BATH = [0.95, -0.5];                                // Bean by the right end with the big towel
const PUP_LAND = [0.72, -0.42], BATH_DOOR = [1.45, 0.85], BATH_OUT = [2.1, 0.85];
const SPOUT = [0.0, 0.84, -1.18];
// ---- marks: HALLWAY (x -1.15..1.15, z -3.5..3.5). Bathroom = HallDoorL1 (left wall, z -1.6), kitchen = HallDoorR1 (right wall, z -0.3)
const H_BATH = [-1.55, -1.6], H_BATH_DOOR = [-0.85, -1.55];
const D_HALL = [0.5, 1.15], B_HALL = [-0.5, 1.25];
const M_IN = [1.6, -0.3], M_DOOR = [0.9, -0.3], M_HALL = [0.0, -0.45];
const TABLE = [0.92, 0.6], CAT_Y = 0.76, MUG = [0.86, 0.79, 0.79];

// ---- beats
const B = (id, o) => ({ id, ...o });
export const beats = [
  ...recapBeats.map(b => ({ ...b, legacy: true })),
  // BATHROOM: match-move out of the foam: Waffles peeks over the tub rim. "So today she gave it a BATH… and flooded the HOUSE."
  B('bath', { line: 'L04', loc: 'bath', pad: [0.05, 0.3], sfx: [{ at: 0.1, name: 'squish', gain: 0.25 }, { at: 'w:bath:bath', name: 'pop', gain: 0.3 }, { at: 'w:bath:flooded', name: 'gurgle', gain: 0.35 }] }),
  // Dottie (whisper): "Five minutes. Mom's on the PHONE."
  B('five', { line: 'L05', loc: 'bath', pad: [0.05, 0.15], sfx: [{ at: 0.2, name: 'squish', gain: 0.2 }, { at: 1.2, name: 'squish', gain: 0.2 }] }),
  // Waffles stands up and SHAKES: a spray of water over Bean
  B('shake', { dur: 1.55, loc: 'bath', sfx: [{ at: 0.05, name: 'whoosh', gain: 0.3 }, { at: 0.25, name: 'gurgle', gain: 0.4 }, { at: 0.55, name: 'squish', gain: 0.35 }, { at: 0.9, name: 'squish', gain: 0.3 }] }),
  // Bean, dripping, foam on his head: "I'm SOAKED."
  B('soaked', { line: 'L06', loc: 'bath', music: 'stop', pad: [0.15, 0.3], sfx: [{ at: 0.05, name: 'tick', gain: 0.2 }] }),
  // Dottie: "Towel! Quick, before he—"  (Waffles is already leaping out on "before")
  B('towel', { line: 'L07', loc: 'bath', music: 'theme', pad: [0.05, 0.0], sfx: [{ at: 'w:towel:before', name: 'whoosh', gain: 0.4 }, { at: 'w:towel:before+0.4', name: 'squish', gain: 0.5 }] }),
  // the escape: he skids across the wet floor, between Bean's legs and out the door
  B('escape', { dur: 1.35, loc: 'bath', sfx: [{ at: 0.05, name: 'slide', gain: 0.4 }, { at: 0.45, name: 'file', file: 'audio/sfx/barkB.wav', gain: 1.2, peak: 0.95 }, { at: 0.8, name: 'squish', gain: 0.35 }] }),
  // [REHOOK] Bean: "Dottie… the TAP!"  the tub overflows and the water runs out the door
  B('tap', { line: 'L08', loc: 'bath', pad: [0.1, 0.25], sfx: [{ at: 'w:tap:tap', name: 'sting', gain: 0.35 }, { at: 'w:tap:tap+0.1', name: 'gurgle', gain: 0.5 }] }),
  B('flood', { dur: 1.05, loc: 'bath', sfx: [{ at: 0.0, name: 'gurgle', gain: 0.5 }, { at: 0.35, name: 'squish', gain: 0.4 }, { at: 0.6, name: 'squish', gain: 0.4 }] }),
  // HALLWAY: the water spreads from the bathroom door; Waffles skids out, the kids run after him, he leaps into Bean's towel
  B('hall', { dur: 2.9, loc: 'hall', sfx: [{ at: 0.05, name: 'gurgle', gain: 0.45 }, { at: 0.3, name: 'squish', gain: 0.4 }, { at: 0.6, name: 'slide', gain: 0.35 }, { at: 1.15, name: 'squish', gain: 0.35 }, { at: 1.4, name: 'squish', gain: 0.35 },
    { at: 1.7, name: 'squish', gain: 0.35 }, { at: 2.15, name: 'whoosh', gain: 0.35 }, { at: 2.5, name: 'thud', gain: 0.3 }] }),
  // Mom steps out of the kitchen into the lake: "Why are my socks… WET?"
  B('socks', { line: 'L09', loc: 'hall', music: 'stop', pad: [0.35, 0.2], sfx: [{ at: 0.0, name: 'creak', gain: 0.4 }, { at: 0.3, name: 'squish', gain: 0.55 }, { at: 0.65, name: 'squish', gain: 0.45 }] }),
  B('who', { line: 'L10', loc: 'hall', pad: [0.05, 0.2], sfx: [{ at: 'w:who:who', name: 'sting', gain: 0.4 }] }),
  // Dottie points at Duchess (dry, on the hall table): "DUCHESS! She turned on the tap!"
  B('duchess', { line: 'L11', loc: 'hall', music: 'theme', pad: [0.05, 0.2], sfx: [{ at: 'w:duchess:duchess', name: 'boing', gain: 0.3 }] }),
  B('reach', { line: 'L12', loc: 'hall', pad: [0.05, 0.2] }),
  // "She's a very TALL cat."  (Duchess stretches up, tall, and glares)
  B('tall', { line: 'L13', loc: 'hall', pad: [0.05, 0.3], sfx: [{ at: 'w:tall:tall', name: 'sparkle', gain: 0.25 }] }),
  B('tuna', { line: 'L14', loc: 'hall', pad: [0.05, 0.25], sfx: [{ at: 'w:tuna:tuna', name: 'sting', gain: 0.35 }, { at: 'e:tuna+0.05', name: 'meow', gain: 0.45 }] }),
  // "Now mop it up. That's a star OFF."  (corner tag 2 -> 1)
  B('staroff', { line: 'L15', loc: 'hall', pad: [0.05, 0.35], sfx: [{ at: 'w:staroff:off', name: 'wah', gain: 0.3 }, { at: 'e:staroff+0.1', name: 'squish', gain: 0.35 }, { at: 'e:staroff+0.35', name: 'squish', gain: 0.3 }],
    cards: [{ at: 'w:staroff:off', text: '⭐ 2 → 1', style: 'label', y: 30, size: 64 }] }),
  // Duchess stares at Dottie and pushes her mug off the table: plop
  B('war', { dur: 2.0, loc: 'hall', music: 'stop', sfx: [{ at: 0.2, name: 'slide', gain: 0.25 }, { at: 1.15, name: 'whoosh', gain: 0.25 }, { at: 1.45, name: 'gurgle', gain: 0.55 }] }),
  B('declared', { line: 'L16', loc: 'hall', music: 'theme', pad: [0.05, 0.3], sfx: [{ at: 'w:declared:war', name: 'boom', gain: 0.3 }] }),
  // Bean (VO): "Tomorrow… GRANDMA moves in for a week."  Waffles pops out of the towel and shakes again
  B('grandma', { line: 'L17', loc: 'hall', music: 'finale', pad: [0.05, 1.7],
    sfx: [{ at: 'w:grandma:grandma', name: 'ding', gain: 0.3 }, { at: 'e:grandma-0.2', name: 'pop', gain: 0.35 }, { at: 'e:grandma+0.15', name: 'squish', gain: 0.4 }, { at: 'e:grandma+0.45', name: 'file', file: 'audio/sfx/barkC.wav', gain: 1.1, peak: 0.95 }],
    cards: [{ at: -1.45, text: 'Ep 5 tomorrow!', style: 'pop', y: 81, size: 100 }] }),
];

// ---- tracks
const KNEEL = { torso: [18, 0, 0], legL: 45, legR: 45, kneeL: 100, kneeR: 100, lift: -0.13 };
const scrub = (extra = {}) => ({ t }) => ({ ...KNEEL, armL: [62 + 8 * sin(t * 9), 14, 0], elbowL: 35 + 18 * sin(t * 9), armR: [58 + 10 * sin(t * 9 + 2), 8, 0], elbowR: 40 + 20 * sin(t * 9 + 2), head: [12, 0, 0], ...extra });
const TOWEL_UP = { armL: [62, -8, 0], elbowL: 40, armR: [62, -8, 0], elbowR: 40 };        // holding the big towel up in front of him
const BUNDLE = { armL: [42, -22, 0], elbowL: 85, armR: [42, -22, 0], elbowR: 85 };       // hugging the towel bundle
export const scene = {
  tracks: {
    // Waffles: camera target + floor marks. base() poses him from the track (tub, leap, skid, hall run, into the towel).
    waffles: [
      { t: 0, at: PUP_TUB, y: TUB_Y, face: -30 },
      { t: 'w:towel:before+0.35', at: PUP_LAND, y: 0, snap: true },                                      // base() flies the leap arc
      { t: 'e:towel+1.15', at: BATH_OUT, via: [[1.05, 0.35], BATH_DOOR], leave: 'e:towel+0.05', gait: 'run', speed: 2.4 },
      { t: 'b:hall', at: H_BATH, y: 0, snap: true },
      { t: 'b:hall+1.45', at: [-0.15, 0.55], via: [H_BATH_DOOR, [-0.45, -0.75]], leave: 'b:hall+0.15', gait: 'run', speed: 2.3 },
    ],
    dottie: [
      { t: 0, at: D_BATH, face: 70, look: 'waffles', pose: scrub(), expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      { t: 'b:five', look: 'bean', pose: scrub({ torso: [4, 0, 0], head: [-8, 0, 8] }), expr: { eyes: 'half', brows: 'raised', mouth: 'whisper' } },
      { t: 'b:shake+0.15', look: 'waffles', pose: { ...KNEEL, armL: [95, 25, 0], elbowL: 70, armR: [95, 25, 0], elbowR: 70, head: [-10, 25, 0], torso: [-8, 0, 0] }, blend: 0.2, expr: { eyes: 'closed', brows: 'worried', mouth: 'teeth' } },
      { t: 'b:soaked', look: 'bean', pose: { ...KNEEL, armL: [-6, 30, 0], elbowL: 20, armR: [-6, 30, 0], elbowR: 20 }, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'b:towel', look: 'waffles', pose: { ...KNEEL, armL: [70, 10, 0], elbowL: 20, armR: [70, 10, 0], elbowR: 20, torso: [26, 0, 0] }, blend: 0.25, expr: { eyes: 'wide', brows: 'worried', mouth: 'scream' } },
      // lunges after him and lands on her tummy... then gets up and runs
      { t: 'w:towel:before+0.55', pose: { torso: [70, 0, 0], legL: -30, legR: -30, kneeL: 20, kneeR: 20, lift: -0.42, armL: [150, 10, 0], elbowL: 10, armR: [150, 10, 0], elbowR: 10, head: [-40, 0, 0] }, blend: 0.3, expr: { eyes: 'shock', brows: 'worried', mouth: 'o' } },
      { t: 'b:tap+0.35', pose: { ...KNEEL, armL: [30, 20, 0], elbowL: 40, armR: [30, 20, 0], elbowR: 40 }, blend: 0.4, look: [SPOUT[0], 0.7, SPOUT[2]], expr: { eyes: 'shock', brows: 'worried', mouth: 'scream' } },
      { t: 'e:flood+0.4', at: [1.6, 0.85], via: [[0.2, -0.2], [1.1, 0.75]], leave: 'b:flood-0.05', gait: 'run', speed: 2.4, look: null, pose: { armL: [40, 20, 0], elbowL: 70, armR: [40, 20, 0], elbowR: 70 } },
      // HALL
      { t: 'b:hall', at: H_BATH, snap: true, hide: true },
      { t: 'b:hall+0.85', hide: false },
      { t: 'b:hall+2.2', at: D_HALL, via: [H_BATH_DOOR, [0.05, -0.2]], leave: 'b:hall+0.85', gait: 'run', speed: 2.1, face: 'bean', look: 'waffles', pose: { armL: [40, 20, 0], elbowL: 70, armR: [40, 20, 0], elbowR: 70 }, expr: { eyes: 'wide', brows: 'worried', mouth: 'o', sweat: true } },
      { t: 'b:hall+2.75', face: 'bean', look: 'bean', pose: { armL: [-6, 30, 0], elbowL: 20, armR: [-6, 30, 0], elbowR: 20 }, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'b:socks+0.1', face: 'mom', look: 'mom', pose: { armL: [-30, 20, 0], elbowL: 20, armR: [-30, 20, 0], elbowR: 20 }, expr: { eyes: 'shock', brows: 'worried', mouth: 'o', sweat: true } },
      { t: 'w:duchess:duchess-0.1', look: 'duchess', pose: { armR: [85, -25, 0], elbowR: 6, armL: [-6, 20, 0], elbowL: 20 }, blend: 0.2, expr: { eyes: 'wide', brows: 'angry', mouth: 'scream' } },
      { t: 'w:duchess:she', look: 'mom', pose: { armR: [85, -25, 0], elbowR: 6, armL: [-6, 20, 0], elbowL: 20 }, expr: { eyes: 'wide', brows: 'raised', mouth: 'teeth' } },
      { t: 'b:reach+0.2', look: 'bean', pose: POSES.relaxed, expr: { eyes: 'angry', brows: 'angry', mouth: 'frown' } },
      { t: 'b:tall', look: 'mom', pose: ({ t }) => ({ armL: [30, -30, 0], elbowL: 110, armR: [30, -30, 0], elbowR: 110, head: [6, 0, 10 * sin(t * 2.2)] }), expr: { eyes: 'happy', brows: 'raised', mouth: 'smile', blush: 0.3 } },
      { t: 'w:tall:tall', pose: { armL: [-6, 30, 0], elbowL: 20, armR: [165, 10, 0], elbowR: 10 }, blend: 0.25 },          // "very TALL" — hand way up
      { t: 'b:tuna+0.3', look: 'duchess', pose: POSES.relaxed, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'w:staroff:off', look: 'mom', pose: { armL: [-20, 20, 0], elbowL: 10, armR: [-20, 20, 0], elbowR: 10, torso: [10, 0, 0] }, expr: { eyes: 'sad', brows: 'worried', mouth: 'scream' } },
      { t: 'b:war+0.3', look: 'duchess', pose: POSES.relaxed, expr: { eyes: 'wide', brows: 'worried', mouth: 'flat' } },
      { t: 'b:war+1.5', look: 'duchess', expr: { eyes: 'shock', brows: 'worried', mouth: 'o', sweat: true } },
      { t: 'b:grandma+0.2', look: 'bean', expr: { eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true } },
      { t: 'e:grandma', look: 'waffles', expr: { eyes: 'closed', brows: 'worried', mouth: 'teeth' } },
    ],
    bean: [
      { t: 0, at: B_BATH, face: faceTo(B_BATH, PUP_TUB) - 25, look: 'waffles', pose: TOWEL_UP, expr: { eyes: 'half', brows: 'worried', mouth: 'flat' } },
      { t: 'b:shake+0.25', pose: { ...TOWEL_UP, torso: [-8, 0, 0], head: [-6, 25, 0] }, blend: 0.15, expr: { eyes: 'closed', brows: 'worried', mouth: 'teeth' } },
      { t: 'b:soaked', look: 'dottie', pose: { armL: [20, 10, 0], elbowL: 30, armR: [20, 10, 0], elbowR: 30 }, blend: 0.5, expr: { eyes: 'half', brows: 'angry', mouth: 'flat' } },
      { t: 'w:towel:towel+0.1', look: 'waffles', pose: TOWEL_UP, blend: 0.25, expr: { eyes: 'wide', brows: 'raised', mouth: 'o' } },
      { t: 'e:towel+0.45', face: 100, turn: 0.45, look: [1.5, 0.3, 0.9], pose: { ...TOWEL_UP, legL: 18, legR: -18, torso: [-10, 0, 0] }, blend: 0.2, expr: { eyes: 'shock', brows: 'worried', mouth: 'scream' } },
      { t: 'b:tap-0.15', face: -150, turn: 0.4, look: [SPOUT[0], 0.75, SPOUT[2]], pose: { armL: [-6, 20, 0], elbowL: 25, armR: [82, 6, 0], elbowR: 8 }, blend: 0.2, expr: { eyes: 'shock', brows: 'worried', mouth: 'scream' } },
      { t: 'e:flood+0.3', at: [1.65, 0.75], via: [[1.15, 0.45]], leave: 'b:flood+0.15', gait: 'run', speed: 2.2, look: null, pose: TOWEL_UP },
      // HALL
      { t: 'b:hall', at: H_BATH, snap: true, hide: true },
      { t: 'b:hall+1.0', hide: false },
      { t: 'b:hall+2.3', at: B_HALL, via: [H_BATH_DOOR, [-0.55, 0.1]], leave: 'b:hall+1.0', gait: 'run', speed: 2.0, face: 'waffles', look: 'waffles', pose: TOWEL_UP, expr: { eyes: 'wide', brows: 'worried', mouth: 'o' } },
      { t: 'b:hall+2.35', face: 200, turn: 0.3, look: 'waffles', pose: { armL: [55, -14, 0], elbowL: 25, armR: [55, -14, 0], elbowR: 25 }, expr: { eyes: 'wide', brows: 'raised', mouth: 'o' } },
      { t: 'b:hall+2.75', pose: BUNDLE, blend: 0.2, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'b:socks+0.15', face: 'mom', look: 'mom', expr: { eyes: 'shock', brows: 'worried', mouth: 'flat' } },
      { t: 'b:duchess+0.2', look: 'duchess', expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      { t: 'b:reach', look: 'mom', expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      { t: 'w:tall:tall', look: [TABLE[0], 1.4, TABLE[1]], expr: { eyes: 'half', brows: 'raised', mouth: 'o' } },
      { t: 'b:tuna', look: 'mom', expr: { eyes: 'wide', brows: 'raised', mouth: 'o' } },
      { t: 'w:staroff:mop', expr: { eyes: 'half', brows: 'angry', mouth: 'frown' } },
      { t: 'b:war+0.4', look: 'duchess', expr: { eyes: 'wide', brows: 'worried', mouth: 'flat' } },
      { t: 'b:declared', look: 'dottie', expr: { eyes: 'half', brows: 'worried', mouth: 'flat' } },
      { t: 'b:grandma', look: [-0.16, 1.05, 0.0] },
      { t: 'e:grandma-1.5', look: 'waffles', expr: { eyes: 'closed', brows: 'worried', mouth: 'teeth' } },
    ],
    mom: [
      { t: 0, at: M_IN, face: -90, hide: true },
      { t: 'b:socks', hide: false },
      { t: 'w:socks:socks-0.05', at: M_HALL, via: [M_DOOR], leave: 'b:socks-0.2', speed: 1.0, face: 'bean', look: 'bean', pose: POSES.phone, expr: { eyes: 'open', brows: 'neutral', mouth: 'flat' } },
      { t: 'w:socks:socks', look: [M_HALL[0], 0.0, M_HALL[1] + 0.2], pose: { armL: [-6, 20, 0], elbowL: 20, armR: [58, -6, 0], elbowR: 70, head: [-30, 0, 0] }, blend: 0.35, expr: { eyes: 'half', brows: 'skeptic', mouth: 'o' } },
      { t: 'w:socks:wet', look: 'bean', pose: POSES.hips, blend: 0.3, expr: { eyes: 'shock', brows: 'raised', mouth: 'o' } },
      { t: 'b:who', look: 'dottie', pose: { armL: [-6, 34, 0], elbowL: 95, armR: [-6, 34, 0], elbowR: 95, torso: [8, 0, 0] }, blend: 0.2, expr: { eyes: 'angry', brows: 'angry', mouth: 'scream' } },
      { t: 'w:duchess:duchess+0.2', look: 'duchess', pose: POSES.hips, expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      { t: 'b:reach+0.3', look: 'bean' },
      { t: 'b:tall+0.3', look: 'dottie', expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      { t: 'b:tuna', face: 'duchess', turn: 0.4, look: 'duchess', pose: { armL: [-6, 34, 0], elbowL: 95, armR: [85, 4, 0], elbowR: 8 }, blend: 0.3, expr: { eyes: 'angry', brows: 'angry', mouth: 'frown' } },
      { t: 'b:staroff', face: 'dottie', turn: 0.4, look: 'dottie', pose: { armL: [-6, 34, 0], elbowL: 95, armR: [70, -10, 0], elbowR: 30 }, blend: 0.3, expr: { eyes: 'half', brows: 'angry', mouth: 'frown' } },
      { t: 'w:staroff:off', pose: { armL: [-6, 34, 0], elbowL: 95, armR: [80, 4, 0], elbowR: 8 }, blend: 0.2 },
      { t: 'e:staroff+1.5', at: M_IN, via: [M_DOOR], leave: 'e:staroff+0.05', speed: 1.15, look: null, pose: {} },
      { t: 'e:staroff+1.55', hide: true },
    ],
    duchess: [
      { t: 0, at: TABLE, y: CAT_Y, face: -90, hide: true },
      { t: 'b:hall', hide: false, pose: { sit: 1 } },
      { t: 'w:duchess:duchess+0.2', face: 'dottie', turn: 0.5, pose: { sit: 1 } },
      { t: 'w:tall:tall', pose: { sit: 0, tall: 1 }, blend: 0.3 },
      { t: 'e:tall', pose: { sit: 1, glare: 1 }, blend: 0.4 },
      { t: 'w:tuna:tuna', face: 'mom', turn: 0.3, pose: { sit: 1, glare: 0, flat: 1 }, blend: 0.2 },
      { t: 'b:war', face: 'dottie', turn: 0.6, pose: { sit: 1, glare: 1 }, blend: 0.3 },
    ],
  },

  camera: [
    // BATHROOM: ONE take. Opens close on Waffles' foamy head over the tub rim (same framing + speed as the recap's closet push), pulls back.
    cam.seg('bath', 'e:rc3', 'e:flood', cam.take(cam.F([0.42, 0.72, -0.5], [0.3, 0.66, -1.12], { fov: 40, focus: [0.3, 0.66, -1.12] }), [
      { move: 'pull', to: cam.F([0.3, 1.35, 1.45], [0.3, 0.6, -0.8], { fov: 62, focus: 'waffles' }), at: 'e:rc3+0.05', dur: 2.8, ease: 'io', subject: ['waffles', 'dottie', 'bean'] },
      { move: 'handover', to: cam.F([0.15, 1.15, 0.25], { on: 'dottie', up: -0.12 }, { fov: 44 }), at: 'b:five-0.1', dur: 1.3, subject: 'dottie' },
      { move: 'handover', to: cam.F([-0.2, 1.05, 0.35], [0.45, 0.6, -0.95], { fov: 54, focus: 'waffles' }), at: 'b:shake-0.45', dur: 1.2, ease: 'io', subject: ['waffles', 'bean'] },
      { move: 'push', to: cam.F([0.35, 1.0, 0.65], { on: 'bean', up: -0.08 }, { fov: 40 }), at: 'b:soaked-0.05', dur: 1.0, subject: 'bean' },
      { move: 'handover', to: cam.F([0.15, 1.05, 0.9], [0.6, 0.45, -0.6], { fov: 56, focus: 'waffles' }), at: 'b:towel', dur: 1.0, subject: ['dottie', 'waffles'] },
      { move: 'whip', to: cam.F([0.15, 1.05, 0.9], [1.45, 0.35, 0.85], { fov: 56, focus: [1.45, 0.35, 0.85] }), at: 'b:escape+0.35', subject: ['waffles', 'bean'] },
      { move: 'pan', to: cam.F([0.15, 1.05, 0.9], [0.1, 0.72, -1.1], { fov: 50, focus: [0.05, 0.8, -1.15] }), at: 'b:tap-0.05', dur: 1.6, ease: 'io', subject: ['bean', 'dottie'] },
      { move: 'push', to: cam.F([0.3, 2.15, 0.35], [0.3, 0.15, -0.85], { fov: 60, focus: [0.3, 0.3, -0.85] }), at: 'b:flood', dur: 1.0 },
    ])),
    cam.insert('b:tap+0.35', 1.2, null, { frame: cam.F([0.3, 1.0, -0.4], [-0.06, 0.72, -1.15], { fov: 40, focus: [-0.06, 0.75, -1.15] }), to: cam.F([0.25, 0.98, -0.5], [-0.06, 0.7, -1.15], { fov: 40, focus: [-0.06, 0.75, -1.15] }) }),
    // HALLWAY: ONE take. Starts low on the water pouring out of the bathroom door, pans with Waffles, rises to the family.
    cam.seg('hall', 'e:flood', 'end', cam.take(cam.F([0.45, 0.42, 1.0], [-1.0, 0.12, -1.55], { fov: 52, focus: [-1.0, 0.12, -1.55] }), [
      { move: 'pan', to: cam.F([0.45, 0.42, 1.0], { on: 'waffles', up: -0.02 }, { fov: 52 }), at: 'b:hall+0.2', dur: 0.8, ease: 'io', subject: 'waffles' },
      { move: 'pull', to: cam.F([0.8, 1.5, 2.6], [-0.05, 0.7, 0.35], { fov: 58, focus: 'bean' }), at: 'b:hall+1.55', dur: 1.3, ease: 'io', subject: ['bean', 'dottie', 'waffles'] },
      { move: 'handover', to: cam.F([0.0, 1.5, 2.4], [0.0, 1.05, -0.45], { fov: 42, focus: 'mom' }), at: 'b:socks+0.45', dur: 1.3, subject: 'mom' },
      { move: 'crash', fov: 36, at: 'w:who:who', subject: 'mom' },
      { move: 'pull', to: cam.F([0.0, 1.55, 2.5], [0.3, 0.85, 0.35], { fov: 58, focus: 'dottie' }), at: 'b:duchess', dur: 1.4, ease: 'io', subject: ['dottie', 'duchess', 'mom'] },
      { move: 'push', to: cam.F([0.35, 1.5, 2.3], [0.4, 0.95, -0.05], { fov: 50, focus: 'mom' }), at: 'b:tuna-0.05', dur: 1.3, ease: 'io', subject: ['mom', 'duchess'] },
      { move: 'push', to: cam.F([0.1, 1.5, 2.2], [0.0, 1.05, -0.45], { fov: 44, focus: 'mom' }), at: 'b:staroff+0.2', dur: 1.4, subject: 'mom' },
      { move: 'pull', to: cam.F([0.8, 1.5, 2.6], [0.1, 0.75, 0.6], { fov: 58, focus: 'bean' }), at: 'e:staroff+0.1', dur: 1.6, ease: 'io', subject: ['bean', 'dottie', 'duchess'] },
    ])),
    // reverse-angle cut-ins (hard cuts; the take keeps running underneath)
    cam.insert('w:duchess:duchess-0.05', 1.5, null, { frame: cam.near('dottie', { dist: 1.15, az: 170, h: 0.04, up: -0.03, fov: 40 }) }),
    cam.insert('w:reach:reach-0.35', 1.3, null, { frame: cam.near('bean', { dist: 1.3, az: 165, h: 0.12, up: -0.05, fov: 40 }) }),
    cam.insert('w:tall:tall-0.25', 1.5, null, { frame: cam.F([-0.4, 1.2, 0.2], [0.92, 1.05, 0.6], { fov: 40, focus: [0.92, 1.0, 0.6] }), to: cam.F([-0.3, 1.2, 0.22], [0.92, 1.1, 0.6], { fov: 38, focus: [0.92, 1.0, 0.6] }) }),
    cam.insert('w:staroff:off-0.1', 1.0, null, { frame: cam.near('dottie', { dist: 1.0, az: 170, h: 0.04, up: -0.03, fov: 40 }) }),
    cam.insert('b:war+0.1', 1.8, null, { frame: cam.F([-0.3, 1.15, 0.2], [0.88, 0.92, 0.68], { fov: 44, focus: [0.86, 0.85, 0.79] }), to: cam.F([-0.25, 1.1, 0.25], [0.8, 0.72, 0.72], { fov: 46, focus: [0.72, 0.55, 0.75] }) }),
    cam.insert('b:declared+0.05', 1.6, null, { frame: cam.near('bean', { dist: 1.3, az: 120, h: 0.12, up: -0.05, fov: 40 }) }),
    cam.insert('b:grandma', 4.6, null, { frame: cam.near('bean', { dist: 1.45, az: 165, h: 0.14, up: -0.12, fov: 42 }), to: cam.near('bean', { dist: 1.25, az: 165, h: 0.12, up: -0.12, fov: 42 }) }),
  ],
};

// ---- props
function mkTowel(s) {                                           // the big orange towel Bean holds up (torso space)
  const g = s.prim('group', [], { parent: s.bean.torso, pos: [0, 0.02, 0.2] });
  s.prim('box', [0.42, 0.44, 0.025], { color: '#F4A259', rough: 1, parent: g, pos: [0, -0.06, 0] });
  for (const y of [0.13, -0.25]) s.prim('box', [0.43, 0.03, 0.03], { color: '#e0803a', rough: 1, parent: g, pos: [0, y, 0.002] });
  s.rest.set(g, { p: g.position.clone(), q: g.quaternion.clone(), s: g.scale.clone(), v: false });
  return g;
}
function mkBundle(s) {                                          // the towel rolled round Waffles in Bean's arms (torso space)
  const g = s.prim('group', [], { parent: s.bean.torso, pos: [0, -0.02, 0.17] });
  const b = s.prim('sphere', [0.15], { color: '#F4A259', rough: 1, parent: g }); b.scale.set(1.25, 0.95, 0.95); s.rest.get(b).s.copy(b.scale);
  s.prim('box', [0.3, 0.025, 0.2], { color: '#e0803a', rough: 1, parent: g, pos: [0, 0.07, 0.05], rot: [0.3, 0, 0.1] });
  s.rest.set(g, { p: g.position.clone(), q: g.quaternion.clone(), s: g.scale.clone(), v: false });
  return g;
}
function mkRings(s, parent, n) {                                // ripple rings on the water
  const T3 = s.THREE, out = [];
  for (let i = 0; i < n; i++) {
    const m = new T3.Mesh(new T3.RingGeometry(0.9, 1.0, 40), new T3.MeshBasicMaterial({ color: '#e9fbff', transparent: true, opacity: 0, depthWrite: false }));
    m.rotation.x = -PI / 2; m.visible = false; parent.add(m); out.push(m);
  }
  return out;
}
function mkDrops(s, n, color = '#bfe8f7') { const out = []; for (let i = 0; i < n; i++) out.push(s.prim('sphere', [0.012 + (i % 3) * 0.005], { color, rough: 0.1, visible: false, cast: false })); return out; }
const waterMat = (s, color, opacity) => new s.THREE.MeshStandardMaterial({ color, roughness: 0.06, metalness: 0.1, transparent: true, opacity, depthWrite: false });

export function setup(s) {
  setupSeries(s);
  const BR = s.locs.bath.root, HR = s.locs.hall.root, T3 = s.THREE;
  s.towel = mkTowel(s); s.bundle = mkBundle(s); s.bundle.scale.setScalar(0.8); s.rest.get(s.bundle).s.copy(s.bundle.scale);
  // the hall glimpse through the bathroom door: lit hallway colours instead of the dark night stub
  for (const [n, c] of [['BathDoor_StubBack', '#b9cbb5'], ['BathDoor_StubSideL', '#a9c2b0'], ['BathDoor_StubSideR', '#a9c2b0'], ['BathDoor_StubTop', '#e8dcc8'], ['BathDoor_StubFloor', '#7d8bab']]) { const m = s.locs.bath.obj(n); if (m) { m.material = m.material.clone(); m.material.color.set(c); } }
  // foam: a crown of bubbles on Waffles' head, and a blob on Bean's head after the shake
  s.pupFoam = s.prim('group', [], { parent: s.pup.head, pos: [0, 0.09, -0.01] });
  [[0, 0, 0, 0.05], [0.04, -0.01, 0.02, 0.035], [-0.04, -0.01, 0.01, 0.038], [0.01, 0.03, -0.02, 0.03]].forEach(([x, y, z, r]) => s.prim('sphere', [r], { color: '#ffffff', rough: 0.55, parent: s.pupFoam, pos: [x, y, z] }));
  s.beanFoam = s.prim('group', [], { parent: s.bean.head, pos: [0.03, 0.31, 0.02], visible: false });
  [[0, 0, 0, 0.055], [0.05, -0.01, 0.02, 0.04], [-0.04, -0.015, -0.01, 0.04]].forEach(([x, y, z, r]) => s.prim('sphere', [r], { color: '#ffffff', rough: 0.55, parent: s.beanFoam, pos: [x, y, z] }));
  // bathroom: tap stream, overflow sheet over the tub front, spray drops, floor ripples
  s.stream = new T3.Mesh(new T3.CylinderGeometry(0.012, 0.016, 1, 12), waterMat(s, '#cfefff', 0.65)); s.stream.position.set(SPOUT[0], 0, SPOUT[2]); BR.add(s.stream);
  s.spill = new T3.Mesh(new T3.PlaneGeometry(1.3, 1), waterMat(s, '#9fdcf0', 0.5)); s.spill.position.set(0.55, 0.32, -0.81); BR.add(s.spill);
  s.spray = mkDrops(s, 26);
  s.bathRings = mkRings(s, BR, 6);
  // hallway: the water sheet spreads from the bathroom door (group at the door, scaled up), ripples, the hall table + Dottie's mug
  s.hallWater = new T3.Group(); s.hallWater.position.set(-1.15, 0.022, -1.6); HR.add(s.hallWater);
  const sheet = new T3.Mesh(new T3.PlaneGeometry(2.3, 7.0), waterMat(s, '#7cc6de', 0.5)); sheet.rotation.x = -PI / 2; sheet.position.set(1.15, 0, 1.6); s.hallWater.add(sheet);
  s.hallRings = mkRings(s, HR, 10);
  s.hallDrops = mkDrops(s, 18);
  const tb = s.prim('group', [], { parent: HR, pos: [TABLE[0], 0, TABLE[1]] });
  s.prim('box', [0.34, 0.04, 0.62], { color: '#8a5a3c', rough: 0.55, parent: tb, pos: [0, 0.74, 0] });
  for (const [x, z] of [[-0.13, -0.27], [0.13, -0.27], [-0.13, 0.27], [0.13, 0.27]]) s.prim('box', [0.035, 0.72, 0.035], { color: '#6e4630', rough: 0.6, parent: tb, pos: [x, 0.36, z] });
  s.prim('box', [0.3, 0.02, 0.56], { color: '#7a4c33', rough: 0.6, parent: tb, pos: [0, 0.22, 0] });
  s.mug = s.prim('group', [], { parent: HR, pos: MUG, rot: [0, -PI / 2, 0] });     // label faces the hall (-x)
  s.prim('cyl', [0.04, 0.035, 0.09], { color: '#ff7eb6', rough: 0.35, parent: s.mug, pos: [0, 0.045, 0] });
  s.prim('cyl', [0.034, 0.034, 0.004], { color: '#5a3a24', rough: 0.3, parent: s.mug, pos: [0, 0.085, 0] });
  const h = new T3.Mesh(new T3.TorusGeometry(0.025, 0.007, 8, 16), new T3.MeshStandardMaterial({ color: '#ff7eb6', roughness: 0.35 })); h.position.set(0.045, 0.05, 0); s.mug.add(h);
  s.prim('box', [0.05, 0.03, 0.002], { color: '#ffffff', rough: 0.5, parent: s.mug, pos: [0, 0.05, 0.039] });            // a little "D" label
  s.hallFill = s.addLight('point', { color: '#ffe2bd', distance: 3, parent: HR, pos: [0.2, 1.6, 1.4] });
  s.bathFill = s.addLight('point', { color: '#ffeedd', distance: 2.5, parent: BR, pos: [0.3, 1.2, 0.6] });
  s.stubLight = s.addLight('point', { color: '#ffd9a8', distance: 2.2, parent: BR, pos: [2.15, 1.7, 0.85] });   // the hall glimpse through the open door
}

// ripple ring i at [x, z], born at t0: grows and fades
function ring(m, T, t0, x, z, y, { size = 0.35, life = 0.9 } = {}) {
  const u = (T - t0) / life; if (u < 0 || u > 1) return;
  m.visible = true; m.position.set(x, y, z); const r = 0.05 + size * easeOut(u); m.scale.set(r, r, 1); m.material.opacity = 0.55 * (1 - u);
}

// ---- per-frame
export function base(s, c) {
  const T = c.T, TR = s.tracks, loc = s.locName, tm = x => c.tm(x);
  s.pup.root.visible = false; s.pupH.root.visible = false; s.cat.visible = false;
  s.towel.visible = false; s.bundle.visible = false; s.pupFoam.visible = false; s.beanFoam.visible = false;
  for (const d of [...s.spray, ...s.hallDrops]) d.visible = false;
  for (const m of [...s.bathRings, ...s.hallRings]) m.visible = false;
  if (loc === 'yard' || loc === 'bed') return recapBase(s, c);
  const st = n => TR.state(n, T), fl = n => TR.floor(n, T);
  const W = st('waffles');
  if (loc === 'bath') bathBase(s, c, T, tm, st, fl, W);
  if (loc === 'hall') hallBase(s, c, T, tm, st, fl, W);
}

function bathBase(s, c, T, tm, st, fl, W) {
  const TR = s.tracks;
  const L = s.locs.bath, R = o => s.rest.get(o);
  for (let i = 0; i < 12; i++) { const c = L.obj('ShowerCurtain' + i); if (c) c.position.x = s.rest.get(c).p.x + 1.0; }   // curtain bunched at the far end: keeps Dottie's face clear
  s.bathFill.intensity = 1.2; s.stubLight.intensity = 2.5;
  L.obj('FloodWater').visible = false;
  L.obj('BathDoor_Pivot').rotation.y = rad(88);          // opens OUT into the hall stub, keeps the room clear
  // Bean: the towel up from the start; foam blob on his head after the shake
  s.towel.visible = T < tm('e:flood+0.3') && !(T > tm('b:soaked+0.1') && T < tm('w:towel:towel'));
  const hit = tm('b:shake+0.45'); s.beanFoam.visible = T > hit;
  // the tub fills: water rises from "flooded" on and overflows on "tap"
  const water = L.obj('BathWater'), w0 = R(water).p.y;
  const rise = 0.06 + 0.05 * smooth(seg(T, tm('b:bath'), tm('b:tap'))) + 0.04 * smooth(seg(T, tm('b:tap'), tm('w:tap:tap+0.3')));
  water.position.y = w0 + rise;
  for (let i = 0; i < 9; i++) { const b = L.obj('BathBubble' + i); if (b) { b.position.y = R(b).p.y + rise + 0.01 * sin(T * 2 + i); const k = 1 + 0.25 * smooth(seg(T, tm('b:tap'), tm('e:flood'))); b.scale.set(R(b).s.x * k, R(b).s.y * k, R(b).s.z * k); } }
  // tap stream (always on: nobody turned it off) from the spout down to the water
  const top = SPOUT[1], bot = w0 + rise + 0.02; s.stream.scale.set(1 + 0.15 * sin(T * 31), top - bot, 1 + 0.15 * sin(T * 27)); s.stream.position.y = (top + bot) / 2;
  // overflow: a sheet down the tub front from "tap", and a lake on the floor
  const over = smooth(seg(T, tm('w:tap:tap'), tm('w:tap:tap+0.5')));
  s.spill.visible = over > 0.01; s.spill.scale.set(1, 0.64 * over, 1); s.spill.position.y = 0.64 - 0.32 * over; s.spill.material.opacity = 0.35 + 0.15 * sin(T * 12);
  const fw = L.obj('FloodWater'), lake = smooth(seg(T, tm('w:tap:tap+0.2'), tm('e:flood')));
  if (lake > 0.01) { fw.visible = true; fw.position.y = R(fw).p.y - 0.035 + 0.04 * lake; fw.scale.set(lake, 1, lake); fw.position.x = lerp(0.55, 0, lake); fw.position.z = lerp(-0.6, 0, lake); }
  // Waffles: in the tub, then the leap and the skid out of the door
  const leap0 = tm('w:towel:before-0.05'), land = tm('w:towel:before+0.35');
  if (T < leap0) {
    const sh = seg(T, tm('b:shake'), tm('e:shake')), shaking = sh > 0 && sh < 1 ? sin(PI * sh) : 0;
    const stand = Math.max(shaking > 0 ? 1 : 0.2, smooth(seg(T, leap0 - 0.35, leap0)));
    animPup(s.pup, T, { at: [PUP_TUB[0], TUB_Y - 0.03 * (1 - stand), PUP_TUB[1]], f: T < tm('b:five') ? -20 : T < tm('b:shake') ? -60 : T < tm('b:towel') ? 20 : 45, k: 0.66,
      sit: 0.5 * (1 - stand), shake: 1.4 * shaking, wag: 1.6, ears: 0.6 + 0.4 * shaking, tongue: 1, excite: 0.4 + 0.6 * shaking, tilt: T < tm('b:five') ? 14 : 4, beg: 0.3 * smooth(seg(T, leap0 - 0.35, leap0)), seed: 4 });
    s.pupFoam.visible = shaking < 0.3 && T < hit;
    // the spray
    if (shaking > 0) s.spray.forEach((d, i) => { const t0 = tm('b:shake') + 0.15 + (i % 6) * 0.12, u = T - t0; if (u < 0 || u > 0.7) return;
      const a = (i / s.spray.length) * 2 * PI * 3.1, sp = 1.4 + (i % 4) * 0.35, dir = i % 3 === 0 ? [cos(a), sin(a)] : [0.85 + 0.15 * cos(a), 0.55 + 0.25 * sin(a)];
      d.visible = true; d.position.set(PUP_TUB[0] + dir[0] * sp * u, 0.72 + 1.6 * u - 4.9 * u * u + 0.1 * sin(a), PUP_TUB[1] + dir[1] * sp * u); });
  } else if (T < land) {
    const u = seg(T, leap0, land), e = easeInOut(u);
    animPup(s.pup, T, { at: [lerp(PUP_TUB[0], PUP_LAND[0], e), lerp(TUB_Y, 0, e) + sin(u * PI) * 0.35, lerp(PUP_TUB[1], PUP_LAND[1], e)], f: 25, k: 0.66, run: 1, mv: 1, dist: u * 2, wag: 2, ears: 1, tongue: 1, excite: 1, seed: 4 });
  } else if (!W.hide) {
    const f = fl('waffles');
    animPup(s.pup, T, { at: [W.x, 0, W.z], f: W.face, k: 0.66, mv: W.walking, dist: f.walk?.d ?? 0, run: W.walking > 0.05 ? 1 : 0, wag: 2, ears: 1, tongue: 1, excite: 1, seed: 4 });
    // splashes behind him
    s.bathRings.forEach((m, i) => { const t0 = land + i * 0.18; if (T > t0) { const P = TR.state('waffles', t0); ring(m, T, t0, P.x, P.z, 0.04, { size: 0.3, life: 0.8 }); } });
  }
}

function hallBase(s, c, T, tm, st, fl, W) {
  const TR = s.tracks;
  const L = s.locs.hall;
  s.hallFill.intensity = 1.0;
  // doors: bathroom (L1) wide open, kitchen (R1) opens as Mom comes out, closes after she goes back in
  L.obj('HallDoorL1_Pivot').rotation.y = -rad(105) * 0.95;
  L.obj('HallDoorL2_Pivot').rotation.y = 0;
  const kOpen = smooth(seg(T, tm('b:socks-0.1'), tm('b:socks+0.35'))) * (1 - smooth(seg(T, tm('e:staroff+1.6'), tm('e:staroff+2.0'))));
  L.obj('HallDoorR1_Pivot').rotation.y = -rad(105) * kOpen;
  // the water sheet: spreads from the bathroom door over the floor in the first 1.6 s
  const sp = smooth(seg(T, tm('b:hall'), tm('b:hall+1.6')));
  s.hallWater.scale.set(0.05 + 0.95 * sp, 1, 0.05 + 0.95 * sp); s.hallWater.visible = true;
  // ripples: under Waffles' run, the kids' feet, Mom's steps, the mug's plop, the last shake
  const rings = s.hallRings, rp = (i, t0, P, o) => ring(rings[i], T, t0, P[0], P[1], 0.03, o);
  const at = (n, t) => { const P = TR.state(n, t); return [P.x, P.z]; };
  [0.4, 0.75, 1.1].forEach((d, i) => rp(i, tm('b:hall') + d, at('waffles', tm('b:hall') + d)));
  rp(3, tm('b:hall+1.5'), at('dottie', tm('b:hall+1.5'))); rp(4, tm('b:hall+1.8'), at('bean', tm('b:hall+1.8')));
  rp(5, tm('b:socks+0.3'), at('mom', tm('b:socks+0.3')), { size: 0.45 }); rp(6, tm('b:socks+0.8'), at('mom', tm('b:socks+0.8')), { size: 0.45 });
  const plop = tm('b:war+1.45'); rp(7, plop, [MUG[0] - 0.32, MUG[2] - 0.05], { size: 0.5, life: 1.2 }); rp(8, plop + 0.25, [MUG[0] - 0.32, MUG[2] - 0.05], { size: 0.3, life: 1.0 });
  rp(9, tm('e:grandma+0.15'), at('bean', tm('e:grandma')), { size: 0.5 });
  // Waffles: the run out of the bathroom, a skid, then a leap into Bean's towel; then he's the bundle
  const leap0 = tm('b:hall+2.3'), inT = tm('b:hall+2.7');
  if (T < leap0) {
    if (!W.hide) { const f = fl('waffles');
      animPup(s.pup, T, { at: [W.x, 0, W.z], f: W.face, k: 0.66, mv: W.walking, dist: f.walk?.d ?? 0, run: W.walking > 0.05 ? 1 : 0, wag: 2, ears: 1, tongue: 1, excite: 1, shake: T > tm('b:hall+1.5') ? 0.6 : 0, seed: 4 }); }
  } else if (T < inT) {
    const u = seg(T, leap0, inT), e = easeInOut(u), V = s.THREE.Vector3; s.bean.group.updateMatrixWorld(true);
    const dst = s.bean.torso.localToWorld(new V(0, -0.02, 0.2)), P0 = TR.state('waffles', leap0);
    animPup(s.pup, T, { at: [lerp(P0.x, dst.x, e), lerp(0, dst.y - 0.12, e) + sin(u * PI) * 0.3, lerp(P0.z, dst.z, e)], f: faceTo([P0.x, P0.z], [dst.x, dst.z]), k: 0.66, run: 1, mv: 1, dist: u * 1.5, wag: 2, ears: 1, tongue: 1, excite: 1, seed: 4 });
    s.towel.visible = true;
  }
  if (T < inT) s.towel.visible = T > tm('b:hall+1.0');
  if (T >= inT) {
    s.bundle.visible = true;
    const wig = sin(T * 7) * 0.08 * (1 - smooth(seg(T, inT + 0.5, inT + 1.2))) + (T > tm('w:declared:war') ? sin(T * 9) * 0.04 : 0);
    s.bundle.rotation.set(0, wig, wig * 0.6);
    // the tease: his head pops out of the bundle and he shakes (spray over Bean again)
    const pop = tm('e:grandma') - 1.6;
    if (T > pop) {
      const V = s.THREE.Vector3; s.bean.group.updateMatrixWorld(true); const P = s.bean.torso.localToWorld(new V(0, 0.02, 0.26)), fb = s.bean.group.rotation.y * 180 / PI;
      const up = backOut(seg(T, pop, pop + 0.3)), shk = seg(T, pop + 0.35, pop + 1.0);
      animPup(s.pup, T, { at: [P.x, P.y - 0.14 + 0.12 * up, P.z], f: fb, k: 0.6, sit: 1, wag: 2, ears: 1, tongue: 1, excite: 1, shake: shk > 0 && shk < 1 ? 1.4 * sin(PI * shk) : 0, seed: 4 });
      if (shk > 0 && shk < 1) s.hallDrops.forEach((d, i) => { const t0 = pop + 0.4 + (i % 5) * 0.1, u = T - t0; if (u < 0 || u > 0.6) return; const a = i * 2.39;
        d.visible = true; d.position.set(P.x + cos(a) * 1.3 * u, P.y + 1.2 * u - 4.9 * u * u, P.z + sin(a) * 1.3 * u); });
    }
  }
  // Duchess on the table: sits dry; stretches TALL; ears back at "tuna"; glares; pushes the mug off
  const D = st('duchess');
  if (!D.hide) {
    const tall = D.pose.tall ?? 0, flat = D.pose.flat ?? 0;
    animCat(s.catN, s.cat, T, { at: [D.x, CAT_Y, D.z], f: D.face, k: 0.9, sit: (D.pose.sit ?? 1) * (1 - tall), glare: (D.pose.glare ?? 0) > 0.5, look: 0, pitch: lerp(-6, -24, tall) + 10 * flat });
    if (tall > 0.01) { s.catN.body.position.y += 0.08 * tall; s.catN.body.rotation.x -= 0.55 * tall; s.cat.scale.y *= 1 + 0.35 * tall; }
    // the paw push: tilt toward the mug, then the mug slides and falls
    const p0 = tm('b:war+0.35'), p1 = tm('b:war+1.15');
    const push = seg(T, p0, p1);
    if (push > 0 && push < 1) s.catN.legs[0].rotation.x = -0.9 * sin(PI * push * 2);
  }
  const m0 = tm('b:war+0.35'), m1 = tm('b:war+1.15'), m2 = tm('b:war+1.45');
  if (T < m1) { const u = smooth(seg(T, m0, m1)); s.mug.position.set(MUG[0] - 0.15 * u, MUG[1], MUG[2]); }
  else if (T < m2) { const u = seg(T, m1, m2); s.mug.position.set(MUG[0] - 0.15 - 0.17 * u, MUG[1] - 0.76 * u * u, MUG[2] - 0.05 * u); s.mug.rotation.z = 2 * u; }
  else { s.mug.position.set(MUG[0] - 0.32, 0.0, MUG[2] - 0.05); s.mug.rotation.set(PI / 2, 0, -0.4); }
}

function recapBase(s, c) {                                   // what sp01's base() did for the recap beats
  s.bean.group.visible = false; s.mom.group.visible = c.id === 'rc2'; s.dottie.group.visible = true;
  if (s.locName === 'bed') {
    const L = s.locs.bed; L.obj('ClosetDoorR_Pivot').rotation.y = rad(100) * 0.35; L.obj('ClosetDoorL_Pivot').rotation.y = 0; L.obj('BedroomDoor_Pivot').rotation.y = 0;
    s.pupLight.intensity = 1.6; s.pupLight.position.set(1.15, 0.65, -0.75); s.pupLight.distance = 1.4;
    catPose(s, c, { at: [-1.45, 0.52, -0.95], f: 60, k: 0.95, pitch: 20, look: 0, tailWag: 0.6 });
  }
}
