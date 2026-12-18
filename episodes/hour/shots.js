// hour — "One Extra Hour ⏰" (narrated run test, video 2 of 3, 12 Dec 2026).
// First-person kid narrator (Liam), fast read. Rule: the clock tower gives every family one extra hour a year; the town freezes except
// your family, and only while you're together. Twist: the rule says "per FAMILY", not per house, so the kid moves Grandma's name plate
// next to Grandpa's on the family wheel, and she walks into their frozen pond.
// Staging (Mads 2026-12-10/11): one-scene engine. Several people move at once, the camera moves instead of cutting, and a cut only
// changes place or time. 15 places in 4 sets:
//   town  (townDay)  street (frozen Main Street) · queue (town square at the clock tower) · nap (dentist family on a bench) ·
//                    cat (the bakery) · road (Grandma leaves) · pondPast · pond · end (park pond, bench at 40.5, 11.4 facing +z)
//   tower (code-built room inside the clock tower, on the hallway set with its meshes hidden)  towerAM · wheel · towerPM
//   home  (living room = main set)  home · home2 · clues
// Stage space: x right, y up, z toward the viewer. Facing 0 = toward +z, 90 = toward +x.
import * as cam from '../../web/src/engine/cam.js';
import { POSES } from '../../web/src/engine/tracks.js';
import { animCat } from '../../web/src/engine/quadruped.js';
import * as life from '../../web/src/town-life.js';
import { TOWN_CAST } from '../../web/src/town-cast.js';
import { makeFx } from '../../web/src/engine/fx.js';
import { seg, smooth, easeOut, easeInOut, lerp, rad, wobble } from '../../web/src/engine/util.js';

const T_ = (id, x = {}) => ({ ...TOWN_CAST[id], bend: true, ...x });
export const characters = {
  kid: T_('kid_cap'), grandpa: T_('grandpa'), grandma: T_('grandma'),
  mayor: T_('mayor'), kid_afro: T_('kid_afro'), kid_backpack: T_('kid_backpack'),
  dad: T_('dad'), mum: T_('mum'), teen: T_('teen'), officer: T_('officer'),
  artist: T_('artist'), kid_pigtails: T_('kid_pigtails'), jogger: T_('jogger'), florist: T_('florist'), postie: T_('postie'), baker: T_('baker'),
  // background crowd (12 Dec, Reel study: every shot packed with people)
  c1: T_('pickle'), c2: T_('builder'), c3: T_('boss'), c4: T_('fishmonger'), c5: T_('florist'), c6: T_('jogger'), c7: T_('dad'), c8: T_('mum'),
  c9: T_('kid_afro'), c10: T_('teen'), c11: T_('postie'), c12: T_('kid_pigtails'),
};
const CROWD_IDS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9', 'c10', 'c11', 'c12'];
const EXTRAS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9', 'c10', 'c11', 'c12', 'mayor', 'kid_afro', 'kid_backpack', 'dad', 'mum', 'teen', 'officer', 'artist', 'kid_pigtails', 'jogger', 'florist', 'postie', 'baker'];
export const set = { model: 'lib/set_livingroom.glb', noCast: /^(Wall_|Ceiling|Skirting|Curtain|LivingWin_|LivingDoor_Stub|CeilingLamp)/ };
export const props = [{ name: 'pack', file: 'lib/prop_town_pack.glb' }, { name: 'cat', file: 'lib/char_cat.glb' }];
export const locations = {
  home: { main: true },
  town: { model: 'lib/set_town.glb', light: 'townDay', noCast: /^(TownGround|TownFar|TownBunting|ShopWindow|ShopLight|FountainWater)/,
    bounds: { x: [-60, 60], y: [0.1, 40], z: [-40, 40] } },
  tower: { model: 'lib/set_hallway.glb', light: 'hallNight', noCast: /^(Wall_|Ceiling|Skirting|HallWin_|.*_Stub|HallCeilingLamp|HallLamp$)/,
    bounds: { x: [-2.1, 2.1], y: [0.08, 3.3], z: [-2.0, 2.6] } },
};
export const defaultLoc = 'town';

const sin = Math.sin, cos = Math.cos, PI = Math.PI;
let FIXS = null; const fix = o => FIXS?.rest.set(o, { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), v: o.visible });

// ---------------------------------------------------------------- beats
const B = (id, line, loc, o = {}) => ({ id, line, loc, pad: [0.03, 0.09], ...o });
const BELL = (at, gain = 0.7) => ({ at, name: 'file', file: 'audio/sfx/bell.wav', gain, peak: 0.9 });
export const beats = [
  // STREET (frozen Main Street): a family strolls through the frozen town under its golden watch
  B('rule', 'L01', 'town', { music: 'play', pad: [0.03, 0.12], sfx: [{ at: 0.02, name: 'tick', gain: 0.25 }, { at: 'w:rule:extra', name: 'shimmer', gain: 0.3 }] }),
  // the little girl lets go of her mum's hand -> freezes mid-hop; Mum takes her hand -> she moves again
  B('freeze', 'L02', 'town', { pad: [0.05, 0.22], sfx: [{ at: 'w:freeze:freezes-0.1', name: 'freeze', gain: 0.35 }, { at: 'w:freeze:only', name: 'pop', gain: 0.3 }, { at: 'w:freeze:together', name: 'sparkle', gain: 0.3 }] }),
  // QUEUE: the kid (us) winks at the camera, Grandpa next to him
  B('trick', 'L03', 'town', { sfx: [{ at: 'w:trick:tricked', name: 'click', gain: 0.25 }] }),
  B('lineup', 'L04', 'town', { sfx: [{ at: 'w:lineup:clock', name: 'tick', gain: 0.25 }] }),
  B('families', 'L05', 'town', { sfx: [{ at: 'w:families:dog', name: 'boing', gain: 0.2 }, { at: 'w:families:sorry', name: 'wah', gain: 0.18 }] }),
  B('golden', 'L06', 'town', { pad: [0.05, 0.45], sfx: [BELL('w:golden:bell'), { at: 'w:golden:drops', name: 'whoosh', gain: 0.3 }, { at: 'w:golden:golden', name: 'shimmer', gain: 0.4 }, { at: 'w:golden:hour+0.2', name: 'sparkle', gain: 0.3 }] }),
  // NAP: the dentist's family asleep on a bench in the frozen street; the goldfish wears a sleep mask
  B('nap', 'L07', 'town', { pad: [0.05, 0.2], sfx: [{ at: 'w:nap:goldfish', name: 'pop', gain: 0.25 }] }),
  // CAT: a cat trots past the frozen baker with a golden watch in its mouth, then curls up on his head
  B('catsteal', 'L08', 'town', { sfx: [{ at: 'w:catsteal:cat', name: 'meow', gain: 0.25 }] }),
  B('baker', 'L09', 'town', { pad: [0.05, 0.3], sfx: [{ at: 'w:baker:naps-0.35', name: 'boing', gain: 0.25 }, { at: 'w:baker:frozen', name: 'tick', gain: 0.2 }] }),
  // TOWER (day): the kid winds the clock; gears; the family wheel with its name plates
  B('winds', 'L10', 'tower', { sfx: [{ at: 0.05, name: 'rattle', gain: 0.22 }, { at: 0.6, name: 'click', gain: 0.2 }, { at: 1.2, name: 'click', gain: 0.2 }, { at: 1.8, name: 'click', gain: 0.2 }] }),
  B('turns', 'L11', 'tower', { sfx: [{ at: 0.3, name: 'click', gain: 0.18 }, { at: 0.9, name: 'click', gain: 0.18 }, { at: 'w:turns:gear', name: 'tick', gain: 0.25 }] }),
  B('wheel', 'L12', 'tower', { pad: [0.05, 0.25], sfx: [{ at: 'w:wheel:plate', name: 'ding', gain: 0.2 }] }),
  // HOME: Grandpa at the old fishing photo; Grandma's empty armchair
  B('wish', 'L13', 'home', { pad: [0.1, 0.12] }),
  B('fishing', 'L14', 'home', { pad: [0.05, 0.3], sfx: [{ at: 'w:fishing:grandma', name: 'plink', gain: 0.2 }] }),
  // ROAD: last spring, Grandma walks off toward the hill with her suitcase
  B('hill', 'L15', 'town', { pad: [0.05, 0.2] }),
  // WHEEL: two plates, far apart
  B('apart', 'L16', 'tower', { pad: [0.05, 0.3], sfx: [{ at: 'w:apart:two', name: 'tick', gain: 0.2 }, { at: 'w:apart:apart', name: 'tick', gain: 0.25 }] }),
  // POND (past years): Grandpa and the kid fishing in the frozen town; an empty spot on the bench
  B('bench', 'L17', 'town', { pad: [0.05, 0.15], sfx: [{ at: 'w:bench:frozen', name: 'freeze', gain: 0.2 }] }),
  B('rules', 'L18', 'town', { music: 'stop', pad: [0.12, 0.42] }),
  // HOME 2: Grandpa got weird: two rods (takes one), the circled date, a penny a night
  B('weird', 'L19', 'home', { music: 'play', pad: [0.05, 0.12] }),
  B('rods', 'L20', 'home', { sfx: [{ at: 'w:rods:takes', name: 'click', gain: 0.2 }, { at: 'e:rods-0.4', name: 'creak', gain: 0.3 }] }),
  B('cal', 'L21', 'home', { sfx: [{ at: 'w:cal:circled', name: 'squeak', gain: 0.18 }, { at: 'w:cal:again', name: 'squeak', gain: 0.18 }, { at: 'w:cal:again#2', name: 'squeak', gain: 0.2 }] }),
  B('penny', 'L22', 'home', { sfx: [{ at: 'w:penny:jar-0.05', name: 'clink', gain: 0.35 }] }),
  B('old', 'L23', 'home', { pad: [0.05, 0.25] }),
  // TOWER (night) [REHOOK]: sneaking in with a flashlight and a screwdriver; the rule; the swap; 201 turns
  B('sneak', 'L24', 'tower', { music: 'night', pad: [0.05, 0.12], sfx: [{ at: 0.05, name: 'creak', gain: 0.25 }, { at: 'w:sneak:screwdriver', name: 'click', gain: 0.25 }] }),
  B('read', 'L25', 'tower', { sfx: [{ at: 0.05, name: 'click', gain: 0.2 }] }),
  B('rule2', 'L26', 'tower', { pad: [0.15, 0.3] }),
  B('house', 'L27', 'tower', { sfx: [{ at: 'w:house:house', name: 'knock', gain: 0.2 }, { at: 'w:house:street', name: 'knock', gain: 0.2 }] }),
  B('swap', 'L28', 'tower', { sfx: [{ at: 'w:swap:unscrewed', name: 'rattle', gain: 0.3 }, { at: 'w:swap:next+0.15', name: 'click', gain: 0.3 }] }),
  B('wind2', 'L29', 'tower', { pad: [0.05, 0.35], sfx: [{ at: 'w:wind2:wound', name: 'rattle', gain: 0.3 }, { at: 'w:wind2:harder', name: 'rattle', gain: 0.3 }, { at: 'w:wind2:201', name: 'ding', gain: 0.25 }] }),
  // POND (this year): the bell, the freeze, footsteps, Grandma
  B('nextday', 'L30', 'town', { music: 'pondday', pad: [0.05, 0.12], sfx: [{ at: 'w:nextday:water', name: 'plink', gain: 0.25 }] }),
  B('froze', 'L31', 'town', { music: 'hush', pad: [0.05, 0.3], sfx: [BELL(0.0, 0.75), { at: 'w:froze:froze', name: 'freeze', gain: 0.4 }] }),
  B('steps', 'L32', 'town', { pad: [0.15, 0.25], sfx: [0.05, 0.6, 1.15, 1.7, 2.25, 2.8].map((at, i) => ({ at, name: 'step', gain: 0.18 + i * 0.05 })) }),
  B('nobody', 'L33', 'town', { pad: [0.05, 0.25], sfx: [0.3, 0.85, 1.4, 1.95].map((at, i) => ({ at, name: 'step', gain: 0.4 + i * 0.03 })) }),
  B('saverod', 'L34', 'town', { music: 'stop', pad: [0.2, 0.25] }),
  B('hand', 'L35', 'town', { music: 'tender', pad: [0.05, 0.3], sfx: [{ at: 'w:hand:second', name: 'shimmer', gain: 0.25 }] }),
  B('gotit', 'L36', 'town', { pad: [0.2, 0.2], sfx: [{ at: 'w:gotit:got', name: 'sparkle', gain: 0.3 }] }),
  // CLUES (home, re-read): the rod with the pink bow, the circled date + the 1976 photo, the full penny jar
  B('clue1', 'L37', 'home', { pad: [0.05, 0.2], sfx: [{ at: 'w:clue1:hers', name: 'sparkle', gain: 0.25 }] }),
  B('clue2', 'L38', 'home', { pad: [0.05, 0.2], sfx: [{ at: 'w:clue2:50', name: 'sparkle', gain: 0.25 }] }),
  B('clue3', 'L39', 'home', { pad: [0.05, 0.25], sfx: [{ at: 'w:clue3:pennies', name: 'clink', gain: 0.3 }] }),
  // END: the three of them on the bench in the frozen town; crane up to the clock tower
  B('waiting', 'L40', 'town', { pad: [0.05, 0.35] }),
  B('rules2', 'L41', 'town', { pad: [0.1, 0.35], sfx: [{ at: 'w:rules2:family', name: 'ding', gain: 0.15 }] }),
  B('echo', 'L42', 'town', { pad: [0.05, 1.5], sfx: [BELL('w:echo:together+0.25', 0.45)],
    cards: [{ at: -1.4, text: 'Follow for more!', style: 'pop', y: 80, size: 96 }] }),
];
const PLACE = {};
for (const [p, ids] of Object.entries({ street: 'rule freeze', queue: 'trick lineup families golden', nap: 'nap', cat: 'catsteal baker', towerAM: 'winds turns wheel',
  home: 'wish fishing', road: 'hill', wheel: 'apart', pondPast: 'bench rules', home2: 'weird rods cal penny old', towerPM: 'sneak read rule2 house swap wind2',
  pond: 'nextday froze steps nobody saverod hand gotit', clues: 'clue1 clue2 clue3', end: 'waiting rules2 echo' })) for (const id of ids.split(' ')) PLACE[id] = p;

// ---------------------------------------------------------------- marks
// queue on the square, front (at the town-hall steps) to back
const Q = { mayor: [0.75, -17.8], dog: [1.35, -17.55], afro: [0.55, -16.6], backpack: [1.05, -16.65], dad: [0.45, -15.35], mum: [1.05, -15.25], teen: [1.6, -15.45],
  officer: [0.8, -14.1], kid: [0.75, -12.7], grandpa: [1.4, -12.85] };
const QCAM = [1.2, 1.05, -10.2];
// nap bench (Main Street south sidewalk, faces -z)
const NB = { dad: [-3.72, 4.14], mum: [-3.12, 4.14], teen: [-2.57, 4.14] }, BOWL = [-2.55, 0.73, 3.86];
// bakery sidewalk
const BAKER = [11.0, -3.7], CAT0 = [7.9, -3.35], CAT1 = [10.4, -3.4];
// tower room
const K_CRANK = [1.0, -0.42], WHEEL = [-0.2, 1.12, -1.03], STOOL = [-0.2, -0.62], DOORT = [-2.75, 0.8];
// pond bench (faces +z)
const SITZ = 11.38, P_GMA = [39.95, SITZ], P_GPA = [40.55, SITZ], P_KID = [41.15, SITZ];
const sitY = id => 0.54 - TOWN_CAST[id].leg;
const SIT = { legL: 86, legR: 86, kneeL: 86, kneeR: 86 };
const FISH = (o = {}) => ({ ...SIT, armL: [52, -8, 0], elbowL: 38, armR: [52, 8, 0], elbowR: 38, torso: [6, 0, 0], ...o });
// home (living room): rods by the door, calendar on the left wall, photo on the back wall, penny jar on the coffee table
const RODS = [[-2.4, 0.86], [-2.4, 0.97]], CAL = [-2.455, 1.42, 0.15], PHOTO = [-1.7, 1.14, -2.27], JAR = [0.02, 0.39, 0.0];
const H_GPA_PHOTO = [-2.0, -1.3], H_GPA_DOOR = [-2.0, 1.62], H_GPA_JAR = [-0.55, 0.0];


// ---------------------------------------------------------------- inserts: face close-ups (and a few prop/extra close-ups) cut into the takes
const I = (at, who, o = {}) => cam.insert(at, o.dur ?? 1.0, who, o);
const IF = (at, dur, pos, look, o = {}) => cam.insert(at, dur, null, { frame: cam.F(pos, look, { fov: o.fov ?? 40 }), to: o.to ? cam.F(o.to[0], o.to[1], { fov: o.fov ?? 40 }) : null });
const INSERTS = [
  // street: the frozen postie (letter in the air), the frozen jogger
  IF('w:rule:hour', 0.85, [1.85, 1.32, -2.55], [2.55, 1.18, -3.35], { to: [[1.95, 1.3, -2.65], [2.55, 1.18, -3.35]] }),
  IF('w:freeze:freezes', 0.9, [-1.25, 1.32, -2.75], [0.15, 1.12, -3.1], { to: [[-1.1, 1.3, -2.8], [0.15, 1.12, -3.1]] }),
  // queue
  I('w:trick:tricked-0.05', 'kid', { dur: 1.1, side: 12 }),
  I('w:lineup:clock', 'kid', { dur: 1.0, side: -10 }),
  IF('w:families:mayor', 1.0, [0.65, 1.3, -18.75], [0.75, 1.15, -17.8], { fov: 46 }),
  I('w:golden:golden', 'kid', { dur: 1.43, side: 18 }),
  // nap: the dentist dad asleep
  IF('w:baker:frozen', 0.75, [10.0, 1.32, -3.55], [11.0, 1.3, -3.7], { fov: 46 }),
  // tower, morning
  I('b:winds', 'kid', { dur: 1.3, side: -65 }),
  I('w:turns:every', 'kid', { dur: 1.0, side: -50 }),
  IF('w:turns:gear', 1.0, [-1.3, 1.6, -0.6], [-2.08, 1.75, -0.95], { fov: 44 }),
  // home
  IF('w:fishing:grandma', 1.0, [-1.2, 1.22, -2.0], [-2.0, 1.12, -1.3], { fov: 44 }),
  // road
  I('w:hill:help', 'kid', { dur: 1.55, side: 10 }),
  // pond, past years
  I('w:bench:frozen', 'kid', { dur: 1.1, side: 15 }),
  I('w:bench:empty', 'grandpa', { dur: 1.2, side: -15 }),
  I('w:rules:kiddo', 'kid', { dur: 1.3, side: 20 }),
  // home 2
  I('b:weird+0.35', 'kid', { dur: 1.0 }),
  IF('w:rods:two', 1.0, [-1.55, 1.05, 0.25], [-2.4, 0.85, 0.92], { fov: 40 }),
  I('w:penny:one', 'grandpa', { dur: 1.0, side: 35 }),
  I('w:old:old', 'kid', { dur: 0.7 }),
  // tower, night
  I('w:sneak:screwdriver', 'kid', { dur: 1.0 }),
  I('w:read:rule', 'kid', { dur: 1.0, side: 90 }),
  I('w:house:house', 'kid', { dur: 1.0, side: 50 }),
  IF('w:swap:next-0.2', 1.2, [-0.3, 1.28, -0.45], [-0.35, 1.28, -1.03], { fov: 40 }),
  I('w:wind2:harder', 'kid', { dur: 1.0, side: -60 }),
  // pond, this year
  I('w:nextday:pond', 'kid', { dur: 0.9, side: 15 }),
  I('w:froze:froze', 'kid', { dur: 0.9, side: -15 }),
  I('w:steps:footsteps', 'kid', { dur: 1.0, side: 20 }),
  I('w:nobody:nobody', 'grandpa', { dur: 1.0, side: -20 }),
  I('w:saverod:save', 'grandma', { dur: 1.1 }),
  I('w:hand:word', 'grandpa', { dur: 1.0, side: -15 }),
  // clues
  IF('w:clue1:hers', 0.9, [-2.0, 0.86, 1.3], [-2.38, 0.78, 0.98], { fov: 34 }),
  IF('w:clue3:missed', 1.0, [0.35, 0.62, 0.4], [0.02, 0.47, 0.0], { fov: 36 }),
  // end
  I('w:waiting:waiting', 'grandpa', { dur: 1.2, side: 15 }),
  I('w:rules2:per', 'grandma', { dur: 1.1, side: 15 }),
];

// ---------------------------------------------------------------- tracks
const crank = (fast = 1) => ({ T }) => { const a = T * 2 * PI * 0.9 * fast; return { armL: [80 + 18 * sin(a), -6, 0], elbowL: 35 + 20 * cos(a), armR: [80 + 18 * sin(a), 6, 0], elbowR: 35 + 20 * cos(a), torso: [10 + 4 * sin(a), 0, 0] }; };
const flash = (o = {}) => ({ armR: [62, 4, 0], elbowR: 30, armL: [30, -10, 0], elbowL: 70, torso: [10, 0, 0], ...o });
export const scene = {
  tracks: {
    kid: [
      { t: 0, at: Q.kid, face: 180, hide: true },
      { t: 'b:trick-0.01', hide: false, at: Q.kid, snap: true, face: 12, look: QCAM, pose: { armL: [-28, 12, 0], elbowL: 70, armR: [-28, 12, 0], elbowR: 70 }, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'w:trick:tricked', expr: { eyes: 'wink', brows: 'raised', mouth: 'smirk' } },
      { t: 'w:trick:grandpa-0.2', look: 'grandpa', expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      { t: 'b:lineup+0.2', face: 180, look: [0, 9.6, -22.6], pose: {}, expr: { eyes: 'open', brows: 'raised', mouth: 'smile' } },
      { t: 'w:golden:golden', look: [1.05, 1.5, -13.3], expr: { eyes: 'wide', brows: 'raised', mouth: 'open' } },
      // tower, morning: winding (200 turns)
      { t: 'b:winds-0.01', at: K_CRANK, snap: true, face: 90, look: null, pose: crank(1), expr: { eyes: 'half', brows: 'angry', mouth: 'teeth' } },
      { t: 'w:turns:know', look: [-1.6, 1.4, -1.0], expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      { t: 'b:wheel+0.9', at: [0.42, -0.62], leave: 'b:wheel', speed: 0.9, face: -110, look: [-0.2, 1.15, -1.03], pose: POSES.point, expr: { eyes: 'open', brows: 'raised', mouth: 'smile' } },
      // home: watching Grandpa at the photo
      { t: 'b:wish-0.01', at: [0.35, -0.35], snap: true, face: -120, look: 'grandpa', pose: {}, expr: { eyes: 'sad', brows: 'worried', mouth: 'flat' } },
      // road: waving Grandma off
      { t: 'b:hill-0.01', at: [-12.25, -3.95], snap: true, face: -95, look: 'grandma', pose: POSES.wave, expr: { eyes: 'sad', brows: 'worried', mouth: 'flat' } },
      { t: 'b:apart-0.01', hide: true },
      // pond, past years
      { t: 'b:bench-0.01', hide: false, at: P_KID, snap: true, y: sitY('kid_cap'), face: 0, look: [41.2, 0.2, 13.3], pose: FISH(), expr: { eyes: 'half', brows: 'worried', mouth: 'flat' } },
      { t: 'b:rules', look: 'grandpa', expr: { eyes: 'sad', brows: 'worried', mouth: 'flat' } },
      // home 2: watching Grandpa get weird
      { t: 'b:weird-0.01', at: [0.75, 0.55], snap: true, y: 0, face: -110, look: 'grandpa', pose: {}, expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      { t: 'w:old:old-0.2', face: 30, look: [1.15, 1.15, 1.95], pose: POSES.shrug, expr: { eyes: 'half', brows: 'raised', mouth: 'flat' } },
      // tower, night: sneaks in through the side door with a flashlight + screwdriver
      { t: 'b:sneak-0.01', at: DOORT, snap: true, face: 90, look: null, pose: flash(), expr: { eyes: 'wide', brows: 'worried', mouth: 'whisper' } },
      { t: 'e:sneak', at: [0.32, -0.42], via: [[-1.3, 0.55], [-0.2, 0.0]], leave: 'b:sneak+0.15', speed: 0.75, gait: 'tiptoe', face: 180, look: [-0.2, 0.6, -1.04], pose: flash() },
      { t: 'b:rule2', face: -140, look: [-0.2, 0.55, -1.04], pose: flash({ armR: [48, 4, 0] }), expr: { eyes: 'open', brows: 'raised', mouth: 'o' } },
      { t: 'b:house+0.1', look: [-0.2, 0.55, -1.04], pose: flash({ armL: [62, 0, 0], elbowL: 15 }), expr: { eyes: 'happy', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:swap+0.3', at: STOOL, y: 0.28, leave: 'e:house-0.55', speed: 0.8, face: 180, look: [0.0, 0.88, -1.0], pose: flash({ armL: [118, -10, 0], elbowL: 30 }), expr: { eyes: 'open', brows: 'angry', mouth: 'teeth' } },
      { t: 'w:swap:next-0.3', look: [-0.45, 1.33, -1.0], pose: flash({ armL: [150, -6, 0], elbowL: 20 }) },
      { t: 'w:wind2:clock', at: K_CRANK, y: 0, leave: 'b:wind2-0.2', speed: 1.6, gait: 'run', face: 90, look: null, pose: crank(2.6), expr: { eyes: 'half', brows: 'angry', mouth: 'teeth', sweat: true } },
      // pond, this year
      { t: 'b:nextday-0.01', at: P_KID, snap: true, y: sitY('kid_cap'), face: 0, look: [41.3, 0.2, 13.3], pose: FISH({ armL: [0, 10, 0], elbowL: 20, armR: [0, 10, 0], elbowR: 20 }), expr: { eyes: 'half', brows: 'raised', mouth: 'smile' } },
      { t: 'w:froze:froze', look: [40.5, 2.6, 15.0], expr: { eyes: 'wide', brows: 'raised', mouth: 'o' } },
      { t: 'w:steps:footsteps', look: [34.5, 0.9, 10.0], expr: { eyes: 'shock', brows: 'worried', mouth: 'o' } },
      { t: 'b:saverod', look: 'grandma', expr: { eyes: 'wide', brows: 'raised', mouth: 'o' } },
      { t: 'b:hand+0.4', look: 'grandpa', expr: { eyes: 'open', brows: 'raised', mouth: 'smile' } },
      { t: 'b:gotit', look: [41.5, 0.85, 12.6], expr: { eyes: 'wide', brows: 'raised', mouth: 'open' } },
      { t: 'w:gotit:got', expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'b:clue1-0.01', hide: true },
      // end
      { t: 'b:waiting-0.01', hide: false, at: P_KID, snap: true, y: sitY('kid_cap'), face: 0, look: 'grandpa', pose: FISH({ armL: [0, 10, 0], elbowL: 20, armR: [0, 10, 0], elbowR: 20 }), expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      { t: 'w:rules2:per', look: 'grandpa', expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'b:echo+0.6', look: [41.2, 0.2, 13.3], pose: FISH(), expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
    ],
    grandpa: [
      { t: 0, at: Q.grandpa, face: 180, hide: true },
      { t: 'b:trick-0.01', hide: false, at: Q.grandpa, snap: true, face: -15, look: QCAM, expr: { eyes: 'half', brows: 'worried', mouth: 'flat' } },
      { t: 'w:trick:grandpa', look: 'kid', expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      { t: 'b:lineup+0.4', face: 180, look: [0, 9.6, -22.6], expr: { eyes: 'open', brows: 'worried', mouth: 'flat' } },
      { t: 'b:winds-0.01', hide: true },
      // home: at the fishing photo
      { t: 'b:wish-0.01', hide: false, at: H_GPA_PHOTO, snap: true, face: 180, look: PHOTO, pose: { armR: [40, -10, 0], elbowR: 70 }, expr: { eyes: 'sad', brows: 'worried', mouth: 'flat' } },
      { t: 'w:fishing:grandma', pose: { armR: [70, -12, 0], elbowR: 25 }, expr: { eyes: 'happy', brows: 'worried', mouth: 'smile' } },
      // road: waves her off
      { t: 'b:hill-0.01', at: [-11.65, -4.1], snap: true, face: -95, look: 'grandma', pose: { armR: [120, 14, 0], elbowR: 30 }, expr: { eyes: 'sad', brows: 'worried', mouth: 'flat' } },
      { t: 'b:apart-0.01', hide: true },
      // pond, past years
      { t: 'b:bench-0.01', hide: false, at: P_GPA, snap: true, y: sitY('grandpa'), face: 0, look: [40.5, 0.2, 13.2], pose: FISH(), expr: { eyes: 'half', brows: 'worried', mouth: 'flat' } },
      { t: 'w:bench:empty-0.3', look: [39.95, 0.55, 11.4], expr: { eyes: 'sad', brows: 'worried', mouth: 'flat' } },
      { t: 'b:rules', look: 'kid', pose: FISH({ armR: [24, 38, 0], elbowR: 40 }), expr: { eyes: 'sad', brows: 'worried', mouth: 'smile' } },
      // home 2: weird
      { t: 'b:weird-0.01', at: H_GPA_DOOR, snap: true, y: 0, face: -120, look: [-2.4, 0.9, 0.9], pose: { armR: [30, -10, 0], elbowR: 80 }, expr: { eyes: 'half', brows: 'worried', mouth: 'flat' } },
      { t: 'w:rods:takes', pose: { armL: [40, -20, 0], elbowL: 30 }, blend: 0.3 },
      { t: 'e:rods+0.95', at: [-3.25, 1.65], leave: 'w:rods:one-0.1', speed: 0.9, look: null, pose: { armL: [18, 6, 0], elbowL: 20 } },
      { t: 'e:rods+1.0', hide: true },
      { t: 'b:penny-0.55', hide: false, at: H_GPA_JAR, snap: true, face: 90, look: [JAR[0], 0.5, JAR[2]], pose: { armR: [55, 0, 0], elbowR: 35, torso: [16, 0, 0] }, expr: { eyes: 'half', brows: 'raised', mouth: 'smile' } },
      { t: 'w:penny:jar+0.2', pose: { armR: [30, 4, 0], elbowR: 30, torso: [8, 0, 0] } },
      { t: 'b:old', look: null, pose: { armL: [-30, 20, 0], elbowL: 100, armR: [-30, 20, 0], elbowR: 100, torso: [-10, 0, 0], head: [-14, 0, 0] }, blend: 0.4, expr: { eyes: 'closed', brows: 'raised', mouth: 'o' } },
      // tower: not there
      { t: 'b:sneak-0.01', hide: true },
      // pond, this year: two rods (the second lies on the bench next to him)
      { t: 'b:nextday-0.01', hide: false, at: P_GPA, snap: true, y: sitY('grandpa'), face: 0, look: [40.5, 0.2, 13.2], pose: FISH(), expr: { eyes: 'half', brows: 'raised', mouth: 'smile' } },
      { t: 'w:froze:froze', look: [40.5, 2.6, 15.0], expr: { eyes: 'open', brows: 'raised', mouth: 'flat' } },
      { t: 'w:steps:footsteps+0.3', look: [34.5, 0.9, 10.0], expr: { eyes: 'wide', brows: 'worried', mouth: 'o' } },
      { t: 'b:saverod+0.2', look: 'grandma', expr: { eyes: 'wide', brows: 'raised', mouth: 'o' } },
      // hands her the second rod (the one with the pink bow)
      { t: 'w:hand:handed', look: 'grandma', pose: FISH({ armL: [70, -36, 0], elbowL: 10, torso: [8, 0, 0] }), blend: 0.5, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      { t: 'e:hand', pose: FISH(), blend: 0.6 },
      { t: 'b:clue1-0.01', hide: true },
      // end: side by side
      { t: 'b:waiting-0.01', hide: false, at: P_GPA, snap: true, y: sitY('grandpa'), face: 0, look: 'grandma', pose: FISH(), expr: { eyes: 'happy', brows: 'raised', mouth: 'smile', blush: 0.4 } },
      { t: 'b:rules2', look: 'kid', expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      { t: 'w:rules2:family', expr: { eyes: 'wink', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:echo+0.8', look: [40.5, 0.2, 13.2], expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
    ],
    grandma: [
      { t: 0, at: [-13.4, -3.7], face: -90, hide: true },
      // road (last spring): walks off west toward the hill with her suitcase, turns to wave
      { t: 'b:hill-0.01', hide: false, at: [-13.4, -3.7], snap: true, face: -90, pose: {}, expr: { eyes: 'happy', brows: 'worried', mouth: 'smile' } },
      { t: 'e:hill+2', at: [-19.6, -3.6], leave: 'b:hill+0.1', speed: 0.85, swing: 0.6, look: null },
      { t: 'w:hill:hill-0.2', look: [-12, 1.0, -4], pose: POSES.wave },
      { t: 'w:hill:help', look: null, pose: {} },
      { t: 'b:apart-0.01', hide: true },
      // pond (this year): comes down the park path, unfrozen
      { t: 'b:steps-0.01', hide: false, at: [32.6, 9.85], snap: true, face: 90, look: null, pose: {}, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile' } },
      { t: 'e:saverod', at: [39.0, 12.45], via: [[37.3, 9.9], [37.6, 12.55]], leave: 'b:steps+0.2', speed: 1.05, gait: 'walk', look: 'grandpa' },
      { t: 'w:saverod:save-0.1', look: 'grandpa', pose: { armR: [40, 30, 0], elbowR: 60 }, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'w:hand:second+0.3', pose: { armR: [62, 20, 0], elbowR: 20 }, blend: 0.35 },
      { t: 'b:gotit+1.75', at: P_GMA, y: sitY('grandma'), leave: 'w:hand:second+0.45', speed: 0.7, face: 0, look: 'grandpa', pose: FISH(), expr: { eyes: 'happy', brows: 'raised', mouth: 'smile', blush: 0.4 } },
      { t: 'b:clue1-0.01', hide: true },
      { t: 'b:waiting-0.01', hide: false, at: P_GMA, snap: true, y: sitY('grandma'), face: 0, look: 'grandpa', pose: FISH({ head: [6, 0, -14] }), expr: { eyes: 'happy', brows: 'raised', mouth: 'smile', blush: 0.5 } },
      { t: 'b:echo+0.8', look: [40.0, 0.2, 13.2], pose: FISH() },
    ],
  },

  camera: [
    // STREET: close on the frozen jogger + a pigeon stuck in the air, pull back to the strolling family with the clock tower behind
    cam.seg('street', 0, 'b:trick', cam.take(cam.F([1.35, 1.45, 0.65], [0.1, 1.25, -2.4], { fov: 46, focus: [0.15, 1.2, -3.1] }), [
      { move: 'pull', to: cam.F([3.0, 1.4, 2.9], [-0.4, 2.6, -8.0], { fov: 56, focus: [0.3, 1.1, -1.45] }), at: 0.5, dur: 2.6, ease: 'io', subject: [] },
      { move: 'truck', to: cam.F([3.6, 1.15, 1.7], [1.0, 0.9, -1.6], { fov: 52, focus: [1.4, 0.7, -0.9] }), at: 'b:freeze+0.15', dur: 2.0, ease: 'io', subject: [] },
    ])),
    // QUEUE: the kid winks; crane up to the line at the clock tower; the mayor + his dog; the twins; the bell; golden watches rain down
    cam.seg('queue', 'b:trick', 'b:nap', cam.take(cam.F(QCAM, [1.05, 0.82, -12.75], { fov: 50, focus: 'kid' }), [
      { move: 'crane', to: cam.F([3.7, 2.8, -8.0], [0.4, 4.2, -19.5], { fov: 60 }), at: 'b:lineup-0.1', dur: 2.2, ease: 'io', subject: [] },
      { move: 'move', to: cam.F([2.45, 1.25, -15.0], [0.85, 0.75, -17.55], { fov: 50, focus: [0.75, 1.2, -17.8] }), at: 'b:families-0.15', dur: 1.7, subject: [] },
      { move: 'pan', to: cam.F([2.45, 1.25, -15.0], [0.8, 0.62, -16.62], { fov: 50, focus: [0.55, 0.75, -16.6] }), at: 'w:families:twins-0.4', dur: 0.9, subject: [] },
      { move: 'crane', to: cam.F([2.7, 1.6, -12.9], [0.0, 8.7, -22.6], { fov: 56 }), at: 'b:golden-0.3', dur: 1.1, ease: 'io', subject: [] },
      { move: 'crane', to: cam.F([2.9, 1.7, -10.9], [0.7, 1.4, -15.6], { fov: 60 }), at: 'w:golden:drops+0.3', dur: 1.4, ease: 'io', subject: [] },
    ])),
    // NAP: the dentist's family asleep on the bench; push in on the goldfish in its sleep mask
    cam.seg('nap', 'b:nap', 'b:catsteal', cam.take(cam.F([-3.15, 1.12, 1.35], [-3.15, 0.8, 4.1], { fov: 58, focus: [-3.12, 0.9, 4.14] }), [
      { move: 'push', to: cam.F([-2.62, 0.84, 3.2], BOWL, { fov: 40, focus: BOWL }), at: 'w:nap:goldfish-0.7', dur: 1.1, subject: [] },
    ]), { subject: [] }),
    // CAT: low, the cat trots in with a golden watch; crane up to the frozen baker as it curls up on his head
    cam.seg('cat', 'b:catsteal', 'b:winds', cam.take(cam.F([9.3, 0.45, -1.35], [8.3, 0.28, -3.35], { fov: 50, focus: [8.3, 0.25, -3.35] }), [
      { move: 'pan', to: cam.F([9.3, 0.45, -1.35], [10.2, 0.4, -3.4], { fov: 50, focus: [10.2, 0.3, -3.4] }), at: 'b:catsteal+0.2', dur: 2.0, ease: 'io', subject: [] },
      { move: 'crane', to: cam.F([9.7, 1.8, -1.3], [10.95, 1.55, -3.7], { fov: 52, focus: [11.0, 1.4, -3.7] }), at: 'b:baker-0.05', dur: 1.3, subject: [] },
    ])),
    // TOWER, MORNING: cranking; the gears; the family wheel
    cam.seg('towerAM', 'b:winds', 'b:wish', cam.take(cam.F([-0.15, 1.05, 1.7], [1.05, 0.75, -0.45], { fov: 52, focus: 'kid' }), [
      { move: 'pan', to: cam.F([-0.15, 1.05, 1.7], [-1.45, 1.45, -1.0], { fov: 52, focus: [-1.9, 1.6, -0.9] }), at: 'w:turns:know-0.8', dur: 1.6, subject: [] },
      { move: 'handover', to: cam.F([-0.2, 1.15, 0.85], WHEEL, { fov: 50, focus: WHEEL }), at: 'b:wheel-0.05', dur: 1.2, subject: [] },
      { move: 'push', to: cam.F([-0.32, 1.28, -0.2], [-0.45, 1.33, -1.03], { fov: 44, focus: [-0.45, 1.33, -1.03] }), at: 'w:wheel:plate-0.2', dur: 1.0, subject: [] },
    ])),
    // HOME: Grandpa at the photo, Grandma's empty armchair; push in on the photo
    cam.seg('home', 'b:wish', 'b:hill', cam.take(cam.F([0.75, 1.12, 0.95], [-1.25, 0.95, -1.75], { fov: 54, focus: 'grandpa' }), [
      { move: 'push', to: cam.F([-1.3, 1.2, -1.42], PHOTO, { fov: 42, focus: PHOTO }), at: 'b:fishing-0.25', dur: 1.5, subject: [] },
    ]), { subject: ['grandpa'] }),
    // ROAD: Grandma walks off toward the hill
    cam.seg('road', 'b:hill', 'b:apart', cam.take(cam.F([-7.4, 1.55, -1.15], [-16.5, 1.0, -3.8], { fov: 48, focus: 'grandma' }), [
      { move: 'push', to: cam.F([-8.6, 1.45, -1.6], [-18.0, 1.0, -3.7], { fov: 44, focus: 'grandma' }), at: 'b:hill+0.3', dur: 3.0, ease: 'io', subject: ['grandma'] },
    ])),
    // WHEEL: GRANDPA + ME at the top left, GRANDMA down with Aunt May's family: two plates, apart
    cam.seg('wheel', 'b:apart', 'b:bench', cam.take(cam.F([-0.35, 1.3, -0.15], [-0.48, 1.33, -1.03], { fov: 42, focus: [-0.45, 1.33, -1.03] }), [
      { move: 'pan', to: cam.F([-0.35, 1.3, -0.15], [0.05, 0.85, -1.03], { fov: 42, focus: [0.05, 0.85, -1.03] }), at: 'w:apart:two-0.45', dur: 1.4, subject: [] },
      { move: 'pull', to: cam.F([-0.2, 1.15, 0.9], WHEEL, { fov: 50, focus: WHEEL }), at: 'w:apart:two#2+0.2', dur: 1.3, subject: [] },
    ])),
    // POND, PAST YEARS: Grandpa + me fishing, one empty spot; the frozen duck
    cam.seg('pondPast', 'b:bench', 'b:weird', cam.take(cam.F([40.35, 0.98, 14.2], [40.45, 0.72, 11.4], { fov: 56, focus: 'grandpa' }), [
      { move: 'push', to: cam.F([40.25, 1.02, 13.35], [40.3, 0.92, 11.4], { fov: 50, focus: 'grandpa' }), at: 'b:rules-0.3', dur: 1.6, ease: 'io', subject: ['grandpa'] },
    ]), { subject: ['grandpa', 'kid'] }),
    // HOME 2: the rods by the door (he takes ONE); the calendar; the penny jar; "getting OLD"
    cam.seg('home2', 'b:weird', 'b:sneak', cam.take(cam.F([0.2, 1.3, 2.3], [-2.1, 0.95, 1.2], { fov: 52, focus: 'grandpa' }), [
      { move: 'handover', to: cam.F([-1.25, 1.4, 0.28], CAL, { fov: 42, focus: CAL }), at: 'b:cal-0.2', dur: 1.2, subject: [] },
      { move: 'handover', to: cam.F([1.15, 1.15, 1.95], [-0.2, 0.7, 0.05], { fov: 54, focus: 'grandpa' }), at: 'b:penny-0.45', dur: 1.5, subject: ['grandpa'] },
      { move: 'pan', to: cam.F([1.15, 1.15, 1.95], [0.3, 0.62, 0.15], { fov: 54, focus: 'kid' }), at: 'w:old:just', dur: 0.8, subject: ['kid', 'grandpa'] },
    ])),
    // TOWER, NIGHT: sneaking in; the rule on the plaque; the swap; winding HARDER
    cam.seg('towerPM', 'b:sneak', 'b:nextday', cam.take(cam.F([0.95, 1.0, 1.55], [-1.6, 0.7, 0.55], { fov: 52, focus: 'kid' }), [
      { move: 'pan', to: cam.F([0.95, 1.0, 1.55], [-0.3, 0.75, -0.6], { fov: 52, focus: 'kid' }), at: 'b:sneak+1.4', dur: 2.4, ease: 'io', subject: ['kid'] },
      { move: 'push', to: cam.F([-0.28, 0.72, -0.25], [-0.2, 0.52, -1.04], { fov: 46, focus: [-0.2, 0.52, -1.04] }), at: 'b:rule2-0.1', dur: 3.0, ease: 'io', subject: [] },
      { move: 'pull', to: cam.F([0.55, 1.1, 0.75], [-0.15, 0.95, -0.85], { fov: 50, focus: 'kid' }), at: 'b:house+0.05', dur: 1.2, subject: ['kid'] },
      { move: 'handover', to: cam.F([-0.05, 1.05, 1.35], [1.05, 0.75, -0.45], { fov: 52, focus: 'kid' }), at: 'b:wind2-0.15', dur: 1.7, subject: ['kid'] },
    ])),
    // POND, THIS YEAR: the bell, the freeze (birds stuck in the sky, a duck stuck mid-flap), footsteps on the path, Grandma
    cam.seg('pond', 'b:nextday', 'b:clue1', cam.take(cam.F([40.65, 0.98, 14.3], [40.55, 0.72, 11.4], { fov: 56, focus: 'grandpa' }), [
      { move: 'crane', to: cam.F([40.9, 1.25, 14.9], [40.2, 2.0, 10.0], { fov: 60, focus: [39.4, 0.8, 13.0] }), at: 'b:froze-0.2', dur: 1.6, ease: 'io', subject: [] },
      { move: 'pan', to: cam.F([40.9, 1.25, 14.9], [34.8, 0.95, 10.3], { fov: 52, focus: 'grandma' }), at: 'b:steps+0.3', dur: 1.7, ease: 'io', subject: ['grandma'] },
      { move: 'handover', to: cam.F([42.4, 1.12, 13.95], [40.75, 0.92, 11.45], { fov: 52, focus: 'grandpa' }), at: 'b:nobody', dur: 1.3, subject: ['grandpa', 'kid'] },
      { move: 'pan', to: cam.F([42.4, 1.12, 13.95], [39.0, 1.0, 12.3], { fov: 52, focus: 'grandma' }), at: 'b:saverod-0.25', dur: 1.25, subject: ['grandma'] },
      { move: 'handover', to: cam.F([39.5, 1.3, 15.4], [39.55, 0.86, 11.9], { fov: 56, focus: 'grandpa' }), at: 'b:hand+0.05', dur: 1.2, subject: ['grandpa', 'grandma'] },
      { move: 'push', to: cam.F([42.1, 0.95, 12.45], { on: 'kid', up: -0.05 }, { fov: 42 }), at: 'b:gotit-0.15', dur: 1.2, subject: ['kid'] },
    ])),
    // CLUES: the rod with the pink bow; the circled date; the 1976 photo; the full jar
    cam.seg('clues', 'b:clue1', 'b:waiting', cam.take(cam.F([-1.45, 1.3, 2.0], [-2.4, 0.78, 0.92], { fov: 42, focus: [-2.4, 0.9, 0.97] }), [
      { move: 'handover', to: cam.F([-1.5, 1.42, 0.22], CAL, { fov: 36, focus: CAL }), at: 'b:clue2-0.15', dur: 1.15, subject: [] },
      { move: 'handover', to: cam.F([-1.72, 1.16, -1.3], PHOTO, { fov: 38, focus: PHOTO }), at: 'w:clue2:day-0.15', dur: 1.5, subject: [] },
      { move: 'handover', to: cam.F([0.62, 0.82, 0.62], [0.02, 0.5, 0.0], { fov: 36, focus: [0.02, 0.5, 0.0] }), at: 'b:clue3-0.1', dur: 0.9, subject: [] },
    ])),
    // END: Grandpa + Grandma side by side; the wink; crane up over the frozen town to the clock tower
    cam.seg('end', 'b:waiting', 'end', cam.take(cam.F([40.5, 1.6, 15.1], [40.5, 0.85, 11.4], { fov: 54, focus: 'grandpa' }), [
      { move: 'push', to: cam.F([40.55, 1.48, 14.55], [40.55, 0.87, 11.4], { fov: 52, focus: 'grandpa' }), at: 'b:rules2-0.1', dur: 1.6, subject: ['grandpa', 'kid'] },
      { move: 'crane', to: cam.F([46.0, 8.0, 21.0], [20.0, 3.2, -7.0], { fov: 56, focus: [24.0, 3.0, -4.0] }), at: 'b:echo+0.5', dur: 4.6, ease: 'io', subject: [] },
    ]), { subject: ['grandpa', 'grandma'] }),

    // ---- INSERTS (12 Dec, Mads OKed the Reel study: twice the shots, mostly faces). Hard cut-ins on top of the long takes.
    ...INSERTS,
  ],
};

// ---------------------------------------------------------------- code-built props
const GOLD = { color: '#e9b949', emissive: '#ffcf5a', ei: 0.35, rough: 0.25, metal: 0.85 };
function mkWatch(s, parent, k = 1) {
  const g = s.prim('group', [], { parent });
  s.prim('cyl', [0.07 * k, 0.07 * k, 0.022 * k], { ...GOLD, parent: g, rot: [PI / 2, 0, 0] });
  s.prim('cyl', [0.058 * k, 0.058 * k, 0.024 * k], { color: '#fff8e6', emissive: '#fff1c4', ei: 0.5, rough: 0.4, parent: g, rot: [PI / 2, 0, 0] });
  s.prim('box', [0.006 * k, 0.04 * k, 0.004 * k], { color: '#3b2a14', parent: g, pos: [0, 0.017 * k, 0.014 * k] });
  s.prim('box', [0.028 * k, 0.006 * k, 0.004 * k], { color: '#3b2a14', parent: g, pos: [0.012 * k, 0, 0.014 * k] });
  s.prim('sphere', [0.016 * k], { ...GOLD, parent: g, pos: [0, 0.082 * k, 0] });
  return g;
}
function mkRod(s, parent, bow = false) {
  const g = s.prim('group', [], { parent });
  s.prim('cyl', [0.018, 0.02, 0.32], { color: '#6b4a2b', rough: 0.8, parent: g, pos: [0, 0.16, 0] });                  // cork/wood handle
  s.prim('cyl', [0.006, 0.012, 1.3], { color: '#2f4f7a', rough: 0.35, metal: 0.3, parent: g, pos: [0, 0.97, 0] });     // blank
  s.prim('cyl', [0.032, 0.032, 0.03], { color: '#b8bec7', rough: 0.3, metal: 0.8, parent: g, pos: [0.03, 0.36, 0], rot: [0, 0, PI / 2] });   // reel
  if (bow) { for (const sx of [-1, 1]) s.prim('sphere', [0.04], { color: '#ff7fb0', rough: 0.7, parent: g, pos: [sx * 0.04, 0.78, 0.02] }); s.prim('sphere', [0.02], { color: '#e0558f', rough: 0.7, parent: g, pos: [0, 0.78, 0.03] }); }
  return g;
}
function mkGear(s, parent, r, teeth, color = '#a87d3a') {
  const g = s.prim('group', [], { parent });
  s.prim('cyl', [r, r, 0.06], { color, rough: 0.35, metal: 0.75, parent: g, rot: [PI / 2, 0, 0] });
  s.prim('cyl', [r * 0.25, r * 0.25, 0.09], { color: '#5a4022', rough: 0.4, metal: 0.6, parent: g, rot: [PI / 2, 0, 0] });
  for (let i = 0; i < 4; i++) s.prim('box', [r * 1.5, r * 0.12, 0.07], { color: '#7c5a2a', rough: 0.4, metal: 0.6, parent: g, rot: [0, 0, i * PI / 4] }).visible = true;
  for (let i = 0; i < teeth; i++) { const a = i / teeth * 2 * PI; s.prim('box', [0.05, r * 0.16 + 0.03, 0.055], { color, rough: 0.35, metal: 0.75, parent: g, pos: [sin(a) * (r + 0.03), cos(a) * (r + 0.03), 0], rot: [0, 0, -a] }); }
  return g;
}
const plateDraw = (txt, size = Math.min(100, Math.floor(1220 / txt.length))) => ({ w: 0.22, h: 0.064, bg: '#ecd59a', color: '#3b2a14', font: `bold ${size}px "DejaVu Sans", sans-serif`, px: 840,
  draw: (c, cv) => { c.strokeStyle = '#8a6a2e'; c.lineWidth = 14; c.strokeRect(7, 7, cv.width - 14, cv.height - 14); c.fillStyle = '#6e5424'; for (const x of [24, cv.width - 24]) { c.beginPath(); c.arc(x, cv.height / 2, 9, 0, 7); c.fill(); } } });

function buildTower(s) {
  const L = s.locs.tower, R = L.root;
  R.traverse(o => { if (o.isMesh) { o.visible = false; fix(o); } });
  const P = (k, d, o) => s.prim(k, d, { parent: R, ...o });
  const stone = '#6f655c', wood = '#7a5638';
  P('box', [4.4, 0.1, 4.8], { color: '#6b4a30', rough: 0.85, pos: [0, -0.05, 0.2] });
  for (let i = 0; i < 9; i++) P('box', [0.02, 0.005, 4.8], { color: '#4e3522', rough: 0.9, pos: [-2.0 + i * 0.5, 0.003, 0.2] });
  P('box', [4.4, 3.6, 0.12], { color: stone, rough: 0.95, pos: [0, 1.8, -2.25] });
  P('box', [0.12, 3.6, 2.6], { color: stone, rough: 0.95, pos: [-2.2, 1.8, -1.0] }); P('box', [0.12, 3.6, 1.3], { color: stone, rough: 0.95, pos: [-2.2, 1.8, 1.95] });
  P('box', [0.12, 1.4, 0.8], { color: stone, rough: 0.95, pos: [-2.2, 2.9, 0.7] }); P('box', [0.6, 2.2, 1.0], { color: '#0d0b0a', rough: 1, pos: [-2.62, 1.1, 0.7] });   // side door, dark beyond
  P('box', [0.12, 3.6, 4.8], { color: stone, rough: 0.95, pos: [2.2, 1.8, 0.2] });
  P('box', [4.4, 0.12, 4.8], { color: '#3d2c20', rough: 0.9, pos: [0, 3.5, 0.2] });
  for (const z of [-1.4, -0.2, 1.0]) P('box', [4.4, 0.16, 0.16], { color: '#4a3424', rough: 0.85, pos: [0, 3.34, z] });
  // the back of the clock face: glowing glass (day light through it) with the hands seen from behind
  s.clockGlass = P('cyl', [1.05, 1.05, 0.04], { color: '#fff3d6', emissive: '#ffe9b8', ei: 1.0, rough: 0.6, cast: false, pos: [0, 1.9, -2.17], rot: [PI / 2, 0, 0] });
  P('cyl', [1.12, 1.12, 0.06], { color: '#3a2a1c', rough: 0.6, metal: 0.4, pos: [0, 1.9, -2.19], rot: [PI / 2, 0, 0] });
  for (let h = 0; h < 12; h++) { const a = h / 12 * 2 * PI; P('box', [0.05, h % 3 ? 0.08 : 0.16, 0.01], { color: '#2a1f16', cast: false, pos: [sin(a) * 0.86, 1.9 + cos(a) * 0.86, -2.14], rot: [0, 0, -a] }); }
  s.handH = P('group', [], { pos: [0, 1.9, -2.13] }); P('box', [0.07, 0.5, 0.012], { color: '#1e1610', parent: s.handH, pos: [0, 0.22, 0] });
  s.handM = P('group', [], { pos: [0, 1.9, -2.125] }); P('box', [0.045, 0.78, 0.012], { color: '#1e1610', parent: s.handM, pos: [0, 0.35, 0] });
  P('cyl', [0.06, 0.06, 0.05], { color: '#2a1f16', metal: 0.5, pos: [0, 1.9, -2.12], rot: [PI / 2, 0, 0] });
  // gears
  const gear = (r, n, pos, ry = 0) => { const g = mkGear(s, R, r, n); g.position.set(...pos); g.rotation.y = ry; fix(g); return g; };
  s.gears = [gear(0.62, 22, [-2.08, 1.75, -0.95], PI / 2), gear(0.34, 12, [-2.06, 0.85, -0.05], PI / 2), gear(0.46, 16, [1.0, 2.75, -2.08]), gear(0.3, 11, [-0.85, 2.85, -2.08]), gear(0.38, 14, [2.06, 1.85, -1.3], PI / 2)];
  s.gearRate = [0.5, -0.91, -0.7, 1.07, 0.85];
  P('cyl', [0.035, 0.035, 2.3], { color: '#5a4022', metal: 0.6, rough: 0.4, pos: [1.65, 1.95, -0.42] });                                // drive shaft up to the clock
  // the winding crank: a big wheel on the right wall, handle toward the kid
  s.crank = P('group', [], { pos: [1.62, 0.72, -0.42] }); fix(s.crank);
  s.prim('cyl', [0.36, 0.36, 0.05], { color: '#8b6a3a', rough: 0.4, metal: 0.6, parent: s.crank, rot: [0, 0, PI / 2] });
  for (let i = 0; i < 3; i++) s.prim('box', [0.05, 0.66, 0.05], { color: '#5a4022', metal: 0.5, parent: s.crank, rot: [i * PI / 3, 0, 0] });
  s.prim('cyl', [0.022, 0.022, 0.26], { color: '#d9c39a', rough: 0.5, parent: s.crank, pos: [-0.13, 0.27, 0], rot: [0, 0, PI / 2] });
  s.prim('cyl', [0.035, 0.035, 0.12], { color: '#6b4a2b', rough: 0.7, parent: s.crank, pos: [-0.3, 0.27, 0], rot: [0, 0, PI / 2] });
  P('box', [0.16, 0.3, 0.16], { color: '#4a3424', rough: 0.8, pos: [1.7, 0.36, -0.42] });
  // the family wheel: brass disc on a pedestal, 8 name plates, the rule on a plaque below
  P('box', [0.6, 0.72, 0.32], { color: wood, rough: 0.75, pos: [WHEEL[0], 0.36, WHEEL[2] - 0.17] });
  P('cyl', [0.46, 0.46, 0.05], { color: '#c9a35a', rough: 0.3, metal: 0.8, pos: [WHEEL[0], WHEEL[1], WHEEL[2] - 0.02], rot: [PI / 2, 0, 0] });
  P('cyl', [0.43, 0.43, 0.052], { color: '#a8833f', rough: 0.35, metal: 0.8, pos: [WHEEL[0], WHEEL[1], WHEEL[2] - 0.019], rot: [PI / 2, 0, 0] });
  P('cyl', [0.05, 0.05, 0.08], { color: '#7a5a28', metal: 0.8, rough: 0.3, pos: [WHEEL[0], WHEEL[1], WHEEL[2]], rot: [PI / 2, 0, 0] });
  for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; P('box', [0.012, 0.14, 0.008], { color: '#7a5a28', metal: 0.7, pos: [WHEEL[0] + sin(a) * 0.09, WHEEL[1] + cos(a) * 0.09, WHEEL[2] + 0.004], rot: [0, 0, -a] }); }
  const names = ['MAYOR + REX', 'THE TWINS', 'DR. MOLAR', 'AUNT MAY', 'THE BAKER', 'THE PICKLES', 'OFFICER DOT', 'GRANDPA + ME'];
  s.plates = {};
  names.forEach((t, i) => { const a = i / 8 * 2 * PI, pl = s.label(R, [t], plateDraw(t)); pl.position.set(WHEEL[0] + sin(a) * 0.29, WHEEL[1] + cos(a) * 0.29, WHEEL[2] + 0.012); fix(pl); s.plates[t] = pl; });
  s.gmaPlate = s.label(R, ['GRANDMA'], plateDraw('GRANDMA')); s.gmaPlate.material.color.set('#ffd9e6'); fix(s.gmaPlate);
  const pm = s.plates['AUNT MAY'].position, pg = s.plates['GRANDPA + ME'].position;
  s.gmaFrom = [pm.x, pm.y - 0.068, pm.z + 0.002]; s.gmaTo = [pg.x, pg.y - 0.068, pg.z + 0.002];
  const plaque = s.label(R, ['ONE HOUR.', 'PER FAMILY.', 'SPENT TOGETHER.'], { w: 0.5, h: 0.26, bg: '#5b3a22', color: '#f3d27a', font: 'bold 96px "DejaVu Sans", sans-serif', px: 1024,
    draw: (c, cv) => { c.strokeStyle = '#c9a35a'; c.lineWidth = 16; c.strokeRect(10, 10, cv.width - 20, cv.height - 20); } });
  plaque.position.set(WHEEL[0], 0.5, WHEEL[2] + 0.002); fix(plaque); s.plaque = plaque;
  P('box', [0.42, 0.28, 0.42], { color: '#8a6440', rough: 0.8, pos: [STOOL[0], 0.14, STOOL[1]] });                                        // stool
  P('box', [0.5, 0.06, 0.4], { color: '#4a3424', rough: 0.8, pos: [1.75, 0.95, 1.4] });                                                 // tool shelf + oil can
  P('cyl', [0.06, 0.07, 0.14], { color: '#b33b2e', rough: 0.5, metal: 0.4, pos: [1.7, 1.05, 1.4] });
  // lights (intensity set per frame)
  s.towerLamp = s.addLight('point', { color: '#ffd9a0', distance: 6, parent: R, pos: [0.6, 2.7, 0.6] });
  s.prim('sphere', [0.07], { color: '#ffe2a8', emissive: '#ffcf7a', ei: 2, parent: R, pos: [0.6, 2.85, 0.6], cast: false });
  s.prim('cyl', [0.005, 0.005, 0.5], { color: '#222', parent: R, pos: [0.6, 3.15, 0.6] });
  s.towerGlow = s.addLight('point', { color: '#ffe7b0', distance: 5, parent: R, pos: [0, 1.9, -1.6] });
  // the kid's flashlight (night): a little torch in the right hand + a spot light that follows it
  s.torch = s.prim('group', [], { parent: s.scene }); s.prim('cyl', [0.022, 0.026, 0.13], { color: '#2b5fae', rough: 0.4, parent: s.torch, rot: [PI / 2, 0, 0] });
  s.prim('cyl', [0.03, 0.03, 0.015], { color: '#fffbe0', emissive: '#fff2b0', ei: 2, parent: s.torch, pos: [0, 0, 0.07], rot: [PI / 2, 0, 0] });
  s.torchLight = s.addLight('spot', { color: '#fff2cc', distance: 7, angle: 0.42, penumbra: 0.55, parent: s.scene });
  s.screwdriver = s.prim('group', [], { parent: s.scene }); s.prim('cyl', [0.016, 0.016, 0.07], { color: '#e0a21c', rough: 0.5, parent: s.screwdriver, pos: [0, 0, 0] });
  s.prim('cyl', [0.005, 0.005, 0.08], { color: '#c9ccd2', metal: 0.8, rough: 0.3, parent: s.screwdriver, pos: [0, -0.07, 0] });
}

function buildHome(s) {
  const R = s.locs.home.root, V = s.THREE.Vector3;
  // the fishing photo (June 12, 1976) on the back wall
  const photo = s.label(R, [], { w: 0.5, h: 0.4, bg: '#f4ecd8', px: 900, draw: (c, cv) => {
    const W = cv.width, H = cv.height, m = 34;
    const sky = c.createLinearGradient(0, m, 0, H * 0.55); sky.addColorStop(0, '#d9c9a3'); sky.addColorStop(1, '#efe0bd'); c.fillStyle = sky; c.fillRect(m, m, W - 2 * m, H - 2 * m - 90);
    c.fillStyle = '#a7a06a'; c.beginPath(); c.moveTo(m, H * 0.45); c.quadraticCurveTo(W * 0.3, H * 0.28, W * 0.6, H * 0.42); c.quadraticCurveTo(W * 0.8, H * 0.5, W - m, H * 0.4); c.lineTo(W - m, H - m - 90); c.lineTo(m, H - m - 90); c.fill();
    c.fillStyle = '#7f9aa0'; c.beginPath(); c.ellipse(W * 0.5, H * 0.66, W * 0.34, H * 0.1, 0, 0, 7); c.fill();
    const person = (x, hair, dress) => { c.fillStyle = dress; c.fillRect(x - 26, H * 0.43, 52, 70); c.fillStyle = '#e8c59c'; c.beginPath(); c.arc(x, H * 0.4, 24, 0, 7); c.fill(); c.fillStyle = hair; c.beginPath(); c.arc(x, H * 0.385, 25, PI, 0); c.fill();
      c.strokeStyle = '#4a3b2a'; c.lineWidth = 5; c.beginPath(); c.moveTo(x + 20, H * 0.5); c.lineTo(x + 150, H * 0.28); c.stroke(); c.lineWidth = 2; c.beginPath(); c.moveTo(x + 150, H * 0.28); c.lineTo(x + 165, H * 0.63); c.stroke(); };
    person(W * 0.36, '#5b3a22', '#8a6a9a'); person(W * 0.5, '#3b2a1c', '#6a7a5a');
    c.fillStyle = '#c98a8a'; c.beginPath(); c.arc(W * 0.43, H * 0.33, 10, 0, 7); c.fill();                                      // a little heart-ish dot
    c.fillStyle = '#5b4a36'; c.font = 'bold 54px "DejaVu Sans", sans-serif'; c.textAlign = 'center'; c.fillText('JUNE 12, 1976', W / 2, H - m - 30);
    c.fillStyle = 'rgba(120,90,40,0.12)'; c.fillRect(0, 0, W, H); } });
  photo.position.set(...PHOTO); fix(photo);
  const fr = s.prim('box', [0.56, 0.46, 0.02], { color: '#6b4a2b', rough: 0.6, parent: R, pos: [PHOTO[0], PHOTO[1], PHOTO[2] - 0.012] });
  // the calendar on the left wall: JUNE, the 12th circled three times
  const CW = 0.38, CH = 0.5, cell = i => [-CW / 2 + ((i % 7) + 0.5) * CW / 7, CH / 2 - 0.13 - (Math.floor(i / 7) + 0.5) * (CH - 0.15) / 5];
  const calm = s.label(R, [], { w: CW, h: CH, bg: '#fbf8f0', px: 760, draw: (c, cv) => {
    const W = cv.width, H = cv.height; c.fillStyle = '#c84b3c'; c.fillRect(0, 0, W, H * 0.22); c.fillStyle = '#fff'; c.font = 'bold 110px "DejaVu Sans", sans-serif'; c.textAlign = 'center'; c.fillText('JUNE', W / 2, H * 0.15);
    c.fillStyle = '#3b3b3b'; c.font = 'bold 50px "DejaVu Sans", sans-serif';
    for (let i = 0; i < 30; i++) { const [x, y] = cell(i); c.fillText(String(i + 1), (x / CW + 0.5) * W, (0.5 - y / CH) * H + 18); } } });
  calm.position.set(...CAL); calm.rotation.y = PI / 2; fix(calm);
  s.circles = [0, 1, 2].map(k => { const [x, y] = cell(11); const m = new s.THREE.Mesh(new s.THREE.TorusGeometry(0.026 + k * 0.006, 0.003, 6, 40), new s.THREE.MeshStandardMaterial({ color: '#d12a2a', roughness: 0.6 }));
    m.position.set(x, y, 0.004); m.scale.set(1.25 + k * 0.08, 1, 1); m.rotation.z = k * 0.4; calm.add(m); fix(m); return m; });
  // two rods by the door (one with a pink bow: hers)
  s.homeRods = RODS.map((p, i) => { const r = mkRod(s, R, i === 1); r.position.set(p[0], 0, p[1]); r.rotation.set(0, 0, 0.1); fix(r); return r; });
  // the penny jar on the coffee table
  const jar = s.jar = s.prim('group', [], { parent: R, pos: JAR });
  const glass = s.prim('cyl', [0.072, 0.072, 0.17], { color: '#dff2f5', rough: 0.05, parent: jar, pos: [0, 0.085, 0] }); glass.material.transparent = true; glass.material.opacity = 0.28; glass.material.depthWrite = false; glass.castShadow = false;
  s.prim('cyl', [0.076, 0.076, 0.012], { color: '#c9ccd2', metal: 0.7, rough: 0.3, parent: jar, pos: [0, 0.174, 0] });
  s.coins = []; for (let i = 0; i < 70; i++) { const a = i * 2.39996, r = 0.018 + (i % 4) * 0.012; s.coins.push(s.prim('cyl', [0.012, 0.012, 0.004], { color: '#b8733a', rough: 0.35, metal: 0.8, parent: jar, pos: [cos(a) * r, 0.006 + Math.floor(i / 4) * 0.0085, sin(a) * r], rot: [0.3 * sin(i), 0, 0.3 * cos(i)] })); }
  s.coinDrop = s.prim('cyl', [0.012, 0.012, 0.004], { color: '#d08845', rough: 0.3, metal: 0.85, parent: R });
  // warm evening lamps
  s.homeLamp = s.addLight('point', { color: '#ffcf8f', distance: 6, parent: R, pos: [2.2, 1.5, -1.6] });
  s.homeFill = s.addLight('point', { color: '#ffe2b8', distance: 6, parent: R, pos: [0.3, 2.2, 1.2] });
}

function mkDuck(s, parent) {
  const g = s.prim('group', [], { parent });
  const body = s.prim('sphere', [0.11], { color: '#8a6a4a', rough: 0.8, parent: g, pos: [0, 0.08, 0] }); body.scale.set(0.85, 0.75, 1.3);
  s.prim('sphere', [0.06], { color: '#2f6b3d', rough: 0.6, parent: g, pos: [0, 0.2, 0.11] });
  s.prim('box', [0.04, 0.015, 0.05], { color: '#f0a326', rough: 0.6, parent: g, pos: [0, 0.195, 0.17] });
  for (const sx of [-1, 1]) s.prim('sphere', [0.009], { color: '#111', parent: g, pos: [sx * 0.045, 0.215, 0.14] });
  const wings = [-1, 1].map(sx => { const w = s.prim('group', [], { parent: g, pos: [sx * 0.08, 0.12, 0] }); const m = s.prim('box', [0.16, 0.02, 0.2], { color: '#6e5238', rough: 0.8, parent: w, pos: [sx * 0.08, 0, 0] }); return w; });
  g.wings = wings; return g;
}

export function setup(s) {
  FIXS = s;
  // ---- library prop pack: pigeons, the mayor's dog, Grandma's suitcase
  const pack = s.lib.pack, N = {}; pack.traverse(o => { if (o.name) N[o.name] = o; });
  const take = n => { const o = N[n]; s.scene.attach(o); o.position.set(0, -50, 0); return o; };
  s.dog = { DogRoot: take('DogRoot') }; for (const n of ['DogBody', 'DogHead', 'DogTail', 'DogLegFL', 'DogLegFR', 'DogLegBL', 'DogLegBR']) s.dog[n] = N[n];
  s.suitcase = take('Suitcase');
  const pig0 = take('PigeonRoot'); s.pigeons = [pig0, ...[1, 2, 3].map(() => { const c = pig0.clone(true); s.scene.add(c); return c; })].map(r => ({ PigeonRoot: r, PigeonHead: r.getObjectByName('PigeonHead'), PigeonBody: r.getObjectByName('PigeonBody'), PigeonWingL: r.getObjectByName('PigeonWingL'), PigeonWingR: r.getObjectByName('PigeonWingR') }));
  pack.visible = false;
  // ---- the cat (library cat, ginger)
  const cat = s.cat = s.lib.cat, cn = k => cat.getObjectByName(k);
  s.catN = { body: cn('CatBody'), head: cn('CatHead'), tail: cn('CatTail'), legs: ['CatLegFL', 'CatLegFR', 'CatLegBL', 'CatLegBR'].map(cn), eyeW: [cn('CatEyeWhiteL'), cn('CatEyeWhiteR')], pupils: [cn('CatPupilL'), cn('CatPupilR')] };
  cat.traverse(o => { if (o.isMesh) { const m = o.material; if (m.name === 'catfur') m.color.set('#e39a4f'); if (m.name === 'catstripe') m.color.set('#b8652a'); } });
  // ---- golden hour watches: one floats over the street family, five drop on the queue, one in the cat's mouth
  const TR = s.locs.town.root;
  s.watches = Array.from({ length: 7 }, () => { const w = mkWatch(s, TR, 1.6); fix(w); return w; });
  s.catWatch = mkWatch(s, s.catN.head, 0.9); s.catWatch.position.set(0, 0.02, 0.2); s.catWatch.rotation.set(0, PI / 2, 0); fix(s.catWatch);
  s.goldLight = s.addLight('point', { color: '#ffd36b', distance: 3, parent: TR });
  // ---- street: a floating letter (the frozen postie's), a bouquet (the florist)
  s.letter = s.prim('box', [0.16, 0.005, 0.1], { color: '#fbf6ea', rough: 0.7, parent: TR, pos: [2.05, 1.55, -2.55], rot: [0.5, 0.4, 0.2] });
  s.bouquet = s.prim('group', [], { parent: s.scene });
  s.prim('cyl', [0.05, 0.02, 0.22], { color: '#4f9a4a', parent: s.bouquet, pos: [0, -0.08, 0] }); for (let i = 0; i < 5; i++) s.prim('sphere', [0.04], { color: ['#ff6f91', '#ffd166', '#ef476f', '#f78c6b', '#c77dff'][i], parent: s.bouquet, pos: [sin(i * 1.3) * 0.05, 0.05 + (i % 2) * 0.03, cos(i * 1.3) * 0.05] });
  // ---- nap: the goldfish bowl (the fish wears a sleep mask)
  const bowl = s.bowl = s.prim('group', [], { parent: TR, pos: BOWL });
  const gl = s.prim('sphere', [0.1], { color: '#e8f6ff', rough: 0.05, parent: bowl, pos: [0, 0.08, 0] }); gl.material.transparent = true; gl.material.opacity = 0.25; gl.material.depthWrite = false; gl.castShadow = false;
  const wt = s.prim('sphere', [0.088], { color: '#7cc4ea', rough: 0.1, parent: bowl, pos: [0, 0.07, 0] }); wt.material.transparent = true; wt.material.opacity = 0.35; wt.material.depthWrite = false; wt.castShadow = false;
  const fish = s.fish = s.prim('group', [], { parent: bowl, pos: [0, 0.07, 0] });
  const fb = s.prim('sphere', [0.03], { color: '#ff8a2a', emissive: '#ff6a00', ei: 0.15, rough: 0.5, parent: fish }); fb.scale.set(1.4, 1, 0.75);
  s.prim('box', [0.012, 0.035, 0.03], { color: '#ff8a2a', parent: fish, pos: [-0.05, 0, 0], rot: [0, 0, 0.3] });
  s.prim('box', [0.026, 0.014, 0.05], { color: '#2a2440', rough: 0.6, parent: fish, pos: [0.022, 0.008, 0] });                           // sleep mask
  s.prim('box', [0.004, 0.004, 0.055], { color: '#ff9ccf', parent: fish, pos: [0.022, 0.008, 0] });
  // ---- bakery: the frozen baker's tray of loaves
  s.tray = s.prim('group', [], { parent: s.scene }); s.prim('box', [0.42, 0.02, 0.3], { color: '#b0b6bf', metal: 0.6, rough: 0.35, parent: s.tray });
  for (let i = 0; i < 3; i++) { const l = s.prim('sphere', [0.07], { color: '#c98a45', rough: 0.7, parent: s.tray, pos: [-0.13 + i * 0.13, 0.04, 0] }); l.scale.set(0.8, 0.6, 1.6); }
  // ---- pond: rods (his, the pink-bow one, the kid's), lines + bobbers, ducks, splash drops
  s.pondRods = [mkRod(s, TR), mkRod(s, TR, true), mkRod(s, TR)]; s.pondRods.forEach(fix);
  s.lines = [0, 1, 2].map(() => s.prim('cyl', [0.0025, 0.0025, 1], { color: '#e9e9e9', parent: TR, cast: false }));
  s.bobbers = [0, 1, 2].map(() => { const b = s.prim('sphere', [0.022], { color: '#e0403a', rough: 0.5, parent: TR }); s.prim('sphere', [0.0225], { color: '#ffffff', parent: b, pos: [0, 0.008, 0] }); return b; });
  s.ducks = [0, 1, 2, 3].map(() => mkDuck(s, TR));
  s.drops = Array.from({ length: 10 }, () => s.prim('sphere', [0.014], { color: '#bfe6f7', rough: 0.1, parent: TR }));
  s.blanket = s.prim('box', [0.42, 0.06, 0.34], { color: '#c77d9e', rough: 0.9, parent: TR, pos: [P_GMA[0], 0.56, SITZ - 0.02] });
  buildTower(s);
  buildHome(s);
  s.fx = makeFx(s, 260);
}

// ---------------------------------------------------------------- per frame
const V3 = (s, x, y, z) => new s.THREE.Vector3(x, y, z);
// a frozen mid-stride walker (planted feet, arms mid-swing, no blink)
function frozenWalk(ch, x, z, f, { amp = 24, ph = 1, lean = 4, arms = 1, lift = 0, extra = {} } = {}) {
  const L = ch.leg ?? 0.55, a = amp * ph, drop = L * (1 - cos(rad(a)));
  ch.at(x, z, f, lift - drop).pose({ legL: a, legR: -a, kneeL: a < 0 ? 20 : 6, kneeR: a > 0 ? 20 : 6, armL: [-a * 0.9 * arms, 8, 0], armR: [a * 0.9 * arms, 8, 0], elbowL: 18, elbowR: 18, torso: [lean, -4 * ph, 0], head: [-2, 6, 0], auto: { blink: false }, ...extra });
  return ch;
}
const show = (s, ids, on) => { for (const n of ids) s[n].group.visible = on; };

export function base(s, c) {
  const T = c.T, tm = x => c.tm(x), place = PLACE[c.id], TH = s.THREE;
  const inTown = s.locName === 'town';
  // the main set is the living room (far 40 m): the town needs the town's far plane or the end crane loses the clock tower
  const far = inTown ? 260 : 40; if (s.camera.far !== far) { s.camera.far = far; s.camera.updateProjectionMatrix(); }
  // everything off by default; each place turns on what it needs
  show(s, EXTRAS, false);
  s.cat.visible = false; s.dog.DogRoot.visible = false; s.suitcase.visible = false; s.pigeons.forEach(p => { p.PigeonRoot.visible = false; });
  s.watches.forEach(w => { w.visible = false; }); s.letter.visible = false; s.bouquet.visible = false; s.bowl.visible = false; s.tray.visible = false;
  s.pondRods.forEach(r => { r.visible = false; }); s.lines.forEach(l => { l.visible = false; }); s.bobbers.forEach(b => { b.visible = false; }); s.ducks.forEach(d => { d.visible = false; }); s.drops.forEach(d => { d.visible = false; });
  s.blanket.visible = false; s.torch.visible = false; s.screwdriver.visible = false; s.coinDrop.visible = false;
  if (inTown) { s.aimTownSun?.(FOCUS[place] ?? [0, 0, 0]); const fz = FROZEN[place]?.(tm) ?? null; life.townAmbient(s.locs.town ? { obj: n => s.locs.town.obj(n) } : s, fz ?? T, { wind: fz != null ? 0.0001 : 0.5, hour: 10.2, fountain: 1 }); }
  PLACES[place]?.(s, c, T, tm);
  crowd(s, place, T, tm);
  s.fx.update(T, FX(s, place, tm));
}
// ---- one effect per action beat (Reel study): gold = the extra hour, frost = the freeze, sparks = the crank
const wp = o => { if (!o?.visible) return null; o.updateWorldMatrix(true, false); const v = o.getWorldPosition(new o.position.constructor()); return [v.x, v.y, v.z]; };
const headOf = (s, n, dy = 0) => { const g = s[n]?.group; if (!g?.visible) return null; const p = g.position; return [p.x, p.y + (s[n].height ?? 1.2) * 0.85 + dy, p.z]; };
function FX(s, place, tm) {
  const E = (at, pos, kind, o = {}) => ({ at: tm(at), pos, kind, ...o });
  switch (place) {
    case 'street': return [E('w:rule:extra', () => wp(s.watches[0]), 'gold', { scale: 1.3 }), E('w:freeze:freezes', [0.15, 1.25, -3.1], 'frost'), E('w:freeze:freezes+0.1', [2.55, 1.3, -3.35], 'frost'),
      E('w:freeze:together', () => headOf(s, 'kid_pigtails'), 'gold')];
    case 'queue': return [E('w:golden:bell', [0, 9.0, -21.8], 'glint', { scale: 4 }), E('w:golden:drops', [1.0, 3.2, -15.0], 'gold', { n: 60, spread: 2.2, scale: 1.4 }),
      E('w:golden:golden', [1.05, 1.9, -13.3], 'gold', { n: 40, spread: 1.4 }), E('w:trick:tricked', () => headOf(s, 'kid', 0.1), 'glint', { scale: 0.8 })];
    case 'nap': return [E('w:nap:goldfish', BOWL, 'gold', { spread: 0.25, scale: 0.6 })];
    case 'cat': return [E('w:catsteal:steals', () => wp(s.catWatch), 'gold', { spread: 0.4, scale: 0.8 }), E('w:baker:frozen', [11.0, 1.25, -3.7], 'frost', { spread: 0.6 })];
    case 'towerAM': return [E('w:winds:winds', [1.5, 0.95, -0.42], 'sparks'), E('w:turns:gear', [-2.0, 1.75, -0.95], 'sparks', { spread: 0.7 }), E('w:wheel:plate', [-0.45, 1.33, -1.0], 'glint', { scale: 0.5 })];
    case 'wheel': return [E('w:apart:apart', [-0.2, 1.12, -1.0], 'frost', { spread: 0.25, scale: 0.6 })];
    case 'pondPast': return [E('w:bench:frozen', [40.5, 1.6, 12.6], 'frost', { spread: 1.4 })];
    case 'home2': return [E('w:penny:jar', [JAR[0], 0.6, JAR[2]], 'gold', { spread: 0.25, scale: 0.5 }), E('w:cal:again#2', CAL, 'glint', { scale: 0.4 })];
    case 'towerPM': return [E('w:rule2:together', [-0.2, 0.55, -0.98], 'gold', { spread: 0.35, scale: 0.6 }), E('w:swap:next+0.15', () => s.gmaTo, 'gold', { spread: 0.3, scale: 0.6 }),
      E('w:wind2:harder', [1.5, 0.95, -0.42], 'sparks'), E('w:wind2:201', [1.5, 0.95, -0.42], 'sparks', { n: 40, spread: 1.4 }), E('w:wind2:201+0.1', [0, 1.9, -2.0], 'gold', { spread: 1.2 })];
    case 'pond': return [E('w:froze:froze', [40.5, 1.8, 13.2], 'frost', { n: 60, spread: 2.0 }), E('w:saverod:rod', () => headOf(s, 'grandma', 0.1), 'gold', { spread: 0.6 }),
      E('w:hand:second', [39.7, 0.95, 12.2], 'gold', { spread: 0.5 }), E('w:gotit:got', () => headOf(s, 'kid', 0.1), 'gold', { spread: 0.8 })];
    case 'clues': return [E('w:clue1:hers', [-2.38, 0.8, 0.98], 'glint', { scale: 0.4 }), E('w:clue2:50', PHOTO, 'gold', { spread: 0.3, scale: 0.5 }), E('w:clue3:pennies', [JAR[0], 0.55, JAR[2]], 'gold', { spread: 0.25, scale: 0.5 })];
    case 'end': return [E('w:echo:together', [40.5, 1.6, 11.6], 'gold', { n: 60, spread: 1.6, scale: 1.3 })];
  }
  return [];
}
// ---- background crowd per place: [id, x, z, facing, kind] (walk = frozen mid-stride, stand = frozen standing, idle = alive, queueing)
const CROWD = {
  street: [['c1', -2.6, -5.2, 80, 'walk'], ['c5', 3.4, -5.6, -100, 'walk'], ['c9', -0.6, -6.6, 160, 'stand'], ['c7', 1.4, -7.4, 200, 'walk'], ['c8', 2.0, -7.6, 170, 'stand'],
    ['c2', -3.8, -8.6, 20, 'stand'], ['c10', 4.6, -8.8, -60, 'walk'], ['c12', -1.6, -9.6, 90, 'walk']],
  queue: [['c1', -1.2, -16.9, 180, 'idle'], ['c2', -1.0, -15.6, 180, 'idle'], ['c3', -1.3, -14.3, 175, 'idle'], ['c9', -0.85, -14.4, 185, 'idle'], ['c4', -1.1, -13.0, 180, 'idle'],
    ['c5', 2.6, -17.0, 185, 'idle'], ['c7', 2.5, -15.7, 175, 'idle'], ['c8', 3.05, -15.8, 180, 'idle'], ['c12', 2.75, -14.6, 190, 'idle'], ['c6', 2.6, -13.3, 180, 'idle'],
    ['c10', 3.2, -13.2, 170, 'idle'], ['c11', -1.4, -11.6, 175, 'idle']],
  nap: [['c6', -6.0, 6.2, 90, 'walk'], ['c11', -1.0, 6.6, -80, 'walk'], ['c8', -4.6, 7.4, 150, 'stand'], ['c9', -4.1, 7.3, 170, 'stand']],
  road: [['c2', -17.5, -6.2, 80, 'stand'], ['c4', -15.2, -1.6, 200, 'walk']],
  pondPast: [['c1', 37.9, 10.6, 90, 'walk'], ['c5', 43.2, 10.4, -90, 'walk'], ['c9', 38.4, 9.6, 20, 'stand'], ['c12', 42.7, 9.4, -20, 'stand'], ['c3', 44.0, 8.6, 200, 'stand'], ['c6', 36.8, 8.8, 90, 'walk'],
    ['c7', 40.2, 7.3, 10, 'stand'], ['c8', 41.0, 7.1, -10, 'stand']],
  pond: [['c1', 37.9, 10.6, 90, 'walk'], ['c5', 43.2, 10.4, -90, 'walk'], ['c9', 38.4, 9.6, 20, 'stand'], ['c12', 42.7, 9.4, -20, 'stand'], ['c3', 44.0, 8.6, 200, 'stand'], ['c6', 36.8, 8.8, 90, 'walk'],
    ['c7', 40.2, 7.3, 10, 'stand'], ['c8', 41.0, 7.1, -10, 'stand']],
  end: [['c1', 37.9, 10.6, 90, 'walk'], ['c5', 43.2, 10.4, -90, 'walk'], ['c9', 38.4, 9.6, 20, 'stand'], ['c12', 42.7, 9.4, -20, 'stand'], ['c3', 44.0, 8.6, 200, 'stand'], ['c6', 36.8, 8.8, 90, 'walk'],
    ['c7', 40.2, 7.3, 10, 'stand'], ['c8', 41.0, 7.1, -10, 'stand']],
};
const STAND = [{ armR: [40, 10, 0], elbowR: 70 }, { armL: [-20, -6, 0], armR: [110, 14, 0], elbowR: 30 }, { armL: [30, -10, 0], elbowL: 80, armR: [30, 10, 0], elbowR: 80 }, { head: [-14, 20, 0] }];
function crowd(s, place, T, tm) {
  const L = CROWD[place]; if (!L) return;
  const frozenNow = place !== 'queue' && !(place === 'pond' && T < tm('w:froze:froze'));
  L.forEach(([id, x, z, f, kind], i) => {
    const ch = s[id]; ch.group.visible = true;
    if (kind === 'idle' || !frozenNow) {
      ch.at(x, z, f); life.idle(ch, T, place === 'queue' ? { look: [0, 9.6, -22.6], attention: 0.4 } : {});
      if (place === 'queue' && T > tm('w:golden:bell')) life.crowdLook(s, [id], T, tm('w:golden:bell'), [0, 9.6, -22.6]);
      return;
    }
    if (kind === 'walk') frozenWalk(ch, x, z, f, { amp: 18 + (i % 3) * 8, ph: i % 2 ? 1 : -1, lean: 4 });
    else ch.at(x, z, f).pose({ ...STAND[i % STAND.length], auto: { blink: false } });
    ch.expr([{ eyes: 'open', brows: 'raised', mouth: 'o' }, { eyes: 'happy', brows: 'raised', mouth: 'smile' }, { eyes: 'open', brows: 'raised', mouth: 'flat' }][i % 3]);
  });
}
const FOCUS = { street: [0.5, 0, -1.5], queue: [1.0, 0, -15.0], nap: [-3.1, 0, 3.8], cat: [10.2, 0, -3.5], road: [-14, 0, -3.7], pondPast: [40.5, 0, 12.4], pond: [39.5, 0, 13.0], end: [40.5, 0, 12.4] };
const FROZEN = { street: () => 0.5, nap: () => 3.1, cat: () => 7.3, pondPast: () => 4.4, pond: tm => tm('w:froze:froze'), end: () => 6.0 };
// a pigeon hanging in the air, wings up (frozen) — or flapping across (moving)
function pigeonAt(s, i, pos, heading, T, { frozen = true } = {}) {
  const p = s.pigeons[i]; p.PigeonRoot.visible = true; life.pigeon(p, T, { at: [pos[0], 0, pos[2]], heading });
  p.PigeonRoot.position.y = pos[1]; p.PigeonBody.rotation.x = -0.25;
  const flap = frozen ? 0.95 : sin(T * 34) * 1.0; p.PigeonWingL.rotation.z = flap + 0.3; p.PigeonWingR.rotation.z = -flap - 0.3;
}
function rodInHands(s, rod, ch, line, bob, T, { pitch = 55, yawOff = 0, still = false, len = 1.62 } = {}) {
  rod.visible = true; const g = ch.group; g.updateWorldMatrix(true, false);
  const butt = g.localToWorld(new s.THREE.Vector3(0.0, (ch === s.kid ? 0.42 : 0.62) / g.scale.y, 0.22 / g.scale.z));
  rod.position.copy(butt); rod.rotation.set(rad(pitch) + (still ? 0 : 0.02 * sin(T * 1.3 + butt.x)), g.rotation.y + rad(yawOff), 0, 'YXZ');
  rod.updateWorldMatrix(true, false); const tip = rod.localToWorld(new s.THREE.Vector3(0, len, 0));
  const wy = 0.02; line.visible = true; const h = Math.max(0.05, tip.y - wy); line.position.set(tip.x, wy + h / 2, tip.z); line.scale.set(1, h, 1); line.rotation.set(0, 0, 0);
  bob.visible = true; bob.position.set(tip.x, wy + (still ? 0 : 0.008 * sin(T * 2.2 + tip.x * 3)), tip.z);
}
function catWalk(s, T, from, to, t0, t1, { k = 0.9 } = {}) {
  const u = Math.max(0, Math.min(1, (T - t0) / (t1 - t0))), x = lerp(from[0], to[0], easeInOut(u)), z = lerp(from[1], to[1], easeInOut(u));
  const f = Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI, dist = Math.hypot(x - from[0], z - from[1]);
  animCat(s.catN, s.cat, T, { at: [x, 0, z], f, k, mv: u > 0 && u < 1 ? 1 : 0, dist, pitch: -4 });
}
function sitPose(ch, x, z, f, extra = {}) { ch.at(x, z, f, 0.54 - (ch.leg ?? 0.55)).pose({ ...SIT, ...extra }); return ch; }

const PLACES = {
  // ---- STREET: frozen Main Street; a mum + her girl walk through with their golden watch overhead
  street(s, c, T, tm) {
    const t0 = 0;
    show(s, ['artist', 'kid_pigtails', 'jogger', 'florist', 'postie'], true);
    frozenWalk(s.jogger, 0.15, -3.1, -95, { amp: 34, ph: 1, lean: 12, arms: 1.3, lift: 0.05, extra: { expr: undefined } }).expr({ eyes: 'open', brows: 'raised', mouth: 'o' });
    frozenWalk(s.florist, -1.45, 1.55, 25, { amp: 18, ph: -1 }).pose({ armR: [55, 0, 0], elbowR: 60 }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile' });
    s.bouquet.visible = true; { const h = s.florist.group; h.updateWorldMatrix(true, false); s.bouquet.position.copy(h.localToWorld(V3(s, 0.12, 0.95, 0.32))); }
    s.postie.at(2.55, -3.35, -40).pose({ armR: [130, 10, 0], elbowR: 20, torso: [-6, 0, 0], head: [-10, 0, 0], legL: 10, legR: -6, auto: { blink: false } }).expr({ eyes: 'open', brows: 'raised', mouth: 'o' });
    s.letter.visible = true;
    pigeonAt(s, 0, [0.35, 1.75, -1.25], 120, T); pigeonAt(s, 1, [-1.9, 2.3, -3.4], 200, T);
    // the strolling family (the girl hops off toward the pigeon at "only", freezes mid-hop, Mum takes her hand at "together")
    const v = 0.62, path = [[-3.4, -1.45], [3.6, -1.45]], d = v * (T - t0) + 0.15;
    const pm = life.walk(s.artist, path, d, T, { gait: 'walk' });
    const off = tm('w:freeze:only'), back = tm('w:freeze:together') - 0.2;
    const hop = smooth(seg(T, off - 0.35, off)), stuck = T > off && T < back, ret = smooth(seg(T, back, back + 0.35));
    const girlD = stuck ? v * (off - t0) + 0.15 + 0.35 : d + 0.35;
    if (!stuck && T < off - 0.35 || T > back + 0.35) { life.walk(s.kid_pigtails, [[-3.4, -1.0], [3.6, -1.0]], girlD, T, { gait: 'skip' }); s.artist.pose({ armL: [22, -12, 0] }); s.kid_pigtails.pose({ armR: [26, 12, 0] }); }
    else {
      const gx = -3.4 + girlD, gz = lerp(-1.0, -0.62, hop * (1 - ret));
      s.kid_pigtails.at(gx, gz, lerp(90, 20, hop * (1 - ret)), stuck ? 0.12 : 0.12 * Math.sin(hop * PI) ).pose({ armL: [150, 20, 0], armR: [120, 20, 0], legL: 30, kneeL: 40, legR: -10, kneeR: 10, torso: [8, 0, 0], auto: stuck ? { blink: false } : undefined })
        .expr({ eyes: 'wide', brows: 'raised', mouth: 'open' });
      if (T > back - 0.1) s.artist.pose({ armL: [60, -40, 0], elbowL: 10 });
      if (T > off) s.artist.expr({ eyes: 'wide', brows: 'worried', mouth: 'o' });
    }
    life.lookAt(s.artist, [s.kid_pigtails.group.position.x, 0.7, s.kid_pigtails.group.position.z], 0.8);
    if (T > back + 0.3) s.kid_pigtails.expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
    // their golden watch floats over them
    const w = s.watches[0]; w.visible = true; w.position.set(pm.x + 0.25, 1.95 + 0.05 * sin(T * 2.2), -1.2); w.rotation.set(0, T * 1.2, 0);
    s.goldLight.intensity = 1.6; s.goldLight.position.set(pm.x + 0.25, 1.8, -1.0);
  },
  // ---- QUEUE: the line at the clock tower; the bell; golden watches rain down onto every family
  queue(s, c, T, tm) {
    const ids = ['mayor', 'kid_afro', 'kid_backpack', 'dad', 'mum', 'teen', 'officer'];
    show(s, ids, true);
    const P = (n, q, f) => s[n].at(q[0], q[1], f);
    P('mayor', Q.mayor, 185); life.idle(s.mayor, T, { mood: 'happy' });
    if (T > tm('w:families:mayor-0.2')) life.react(s.mayor, T, tm('w:families:mayor-0.1'), 'wave', { hold: 1.0 });
    P('kid_afro', Q.afro, -90); P('kid_backpack', Q.backpack, 90);
    for (const n of ['kid_afro', 'kid_backpack']) { s[n].pose({ armL: [62, -36, 0], elbowL: 105, armR: [62, -36, 0], elbowR: 105, head: [-6, n === 'kid_afro' ? -25 : 25, 0] }).expr({ eyes: 'half', brows: 'angry', mouth: 'frown' }); }
    if (T > tm('w:families:sorry')) { life.react(s.kid_afro, T, tm('w:families:sorry'), 'shrug'); }
    P('dad', Q.dad, 175); P('mum', Q.mum, 185); P('teen', Q.teen, 190); P('officer', Q.officer, 180);
    for (const n of ['dad', 'mum', 'teen', 'officer']) life.idle(s[n], T, { look: [0, 9.6, -22.6], attention: 0.5 });
    s.teen.pose(POSES.phone).expr({ eyes: 'half', mouth: 'flat' });
    // the mayor's dog
    s.dog.DogRoot.visible = true; life.dog(s.dog, T, { at: [Q.dog[0], 0, Q.dog[1]], heading: 150, sit: 1, excited: T > tm('w:families:dog-0.2') ? 1 : 0.4, look: T > tm('w:families:dog-0.2') ? 30 : 0 });
    // the bell: everybody looks up; five watches drop from the clock face, one per family
    const bell = tm('w:golden:bell'), drop = tm('w:golden:drops');
    if (T > bell) for (const n of ids) life.lookAt(s[n], [0, 9.6, -22.6], smooth(seg(T, bell, bell + 0.5)) * (1 - smooth(seg(T, drop + 0.9, drop + 1.6))));
    const FAM = [[Q.mayor[0] + 0.3, -17.45], [0.8, -16.3], [1.05, -14.95], [0.8, -13.75], [1.08, -12.35]];
    FAM.forEach((p, i) => { const w = s.watches[i + 1], t0 = drop + i * 0.16, u = seg(T, t0, t0 + 1.25); if (T < t0) return; w.visible = true;
      const e = easeInOut(u), y = lerp(9.6, 1.55, e) + 0.6 * sin(u * PI); w.position.set(lerp(0, p[0], e), y + (u >= 1 ? 0.05 * sin(T * 2 + i) : 0), lerp(-22.4, p[1], e)); w.rotation.set(0, T * 1.4 + i, 0); });
    if (T > drop + 1.2) { for (const n of ['dad', 'mum', 'mayor', 'officer']) s[n].expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' }); }
    s.goldLight.intensity = T > drop + 1.0 ? 1.4 : 0; s.goldLight.position.set(1.0, 1.8, -13.3);
  },
  // ---- NAP: the dentist's family asleep on the bench (frozen town), the goldfish in its sleep mask
  nap(s, c, T, tm) {
    show(s, ['dad', 'mum', 'teen', 'jogger'], true);
    const br = k => 1 + 0.012 * sin(T * 1.6 + k);
    sitPose(s.dad, NB.dad[0], NB.dad[1], 180, { torso: [-14, 0, 6], head: [-22, 0, 14], armL: [10, 10, 0], elbowL: 50, armR: [10, 30, 0], elbowR: 20 }).expr({ eyes: 'closed', brows: 'raised', mouth: 'o' });
    s.dad.group.scale.y *= br(0);
    sitPose(s.mum, NB.mum[0], NB.mum[1], 180, { torso: [-6, 0, -12], head: [6, 0, -24], armL: [20, 0, 0], elbowL: 60, armR: [20, 0, 0], elbowR: 60 }).expr({ eyes: 'closed', brows: 'raised', mouth: 'smile' });
    sitPose(s.teen, NB.teen[0], NB.teen[1], 180, { torso: [4, 0, -16], head: [10, 0, -26], armL: [40, -12, 0], elbowL: 60, armR: [40, 12, 0], elbowR: 60 }).expr({ eyes: 'closed', brows: 'raised', mouth: 'flat' });
    s.bowl.visible = true; s.fish.position.y = 0.07 + 0.004 * sin(T * 1.1); s.fish.rotation.set(0, PI / 2 + 0.15, 0.12);
    frozenWalk(s.jogger, -1.5, 0.6, 85, { amp: 34, lean: 12, arms: 1.3, lift: 0.05 }).expr({ eyes: 'open', brows: 'raised', mouth: 'o' });
    pigeonAt(s, 0, [-4.25, 1.85, 3.25], 70, T);
  },
  // ---- CAT: past the frozen baker with a stolen golden watch, then a nap on his head
  cat(s, c, T, tm) {
    show(s, ['baker', 'postie'], true);
    frozenWalk(s.baker, BAKER[0], BAKER[1], -88, { amp: 20, arms: 0, lean: 3, extra: { armL: [62, 10, 0], elbowL: 40, armR: [62, 10, 0], elbowR: 40 } }).expr({ eyes: 'open', brows: 'raised', mouth: 'o' });
    s.baker.group.updateWorldMatrix(true, false);
    s.tray.visible = true; s.tray.position.copy(s.baker.group.localToWorld(V3(s, 0, 0.92 / s.baker.group.scale.y, 0.36 / s.baker.group.scale.z))); s.tray.rotation.set(0, s.baker.group.rotation.y, 0);
    frozenWalk(s.postie, 12.6, -4.25, -70, { amp: 16, ph: -1 }).pose({ armR: [150, 18, 0], elbowR: 30 }).expr({ eyes: 'happy', brows: 'raised', mouth: 'open' });
    const jump = tm('w:baker:naps-0.45'), land = jump + 0.5;
    s.catWatch.visible = true;
    if (T < jump) catWalk(s, T, CAT0, CAT1, tm('b:catsteal+0.1'), tm('b:catsteal') + 2.7);
    else {
      const bb = new s.THREE.Box3().setFromObject(s.baker.group), top = s.baker.headPos(V3(s, 0, 0, 0)); top.y = bb.max.y - 0.02;
      const u = seg(T, jump, land), e = easeInOut(u), x = lerp(CAT1[0], top.x, e), z = lerp(CAT1[1], top.z, e), y = lerp(0, top.y, e) + 0.45 * sin(u * PI);
      animCat(s.catN, s.cat, T, { at: [x, y, z], f: lerp(95, 20, e), k: 0.75, mv: u < 1 ? 0.6 : 0, dist: u * 0.4, sit: u >= 1 ? 1 : 0, pitch: u >= 1 ? 18 : -6, tail: 0.4 });
      if (u >= 1) s.catN.body.scale.set(1.05, 0.85, 1.0);
    }
    s.goldLight.intensity = 0.8; s.goldLight.position.set(s.cat.position.x, s.cat.position.y + 0.5, s.cat.position.z + 0.3);
  },
  // ---- TOWER, MORNING
  towerAM(s, c, T, tm) { tower(s, T, tm, false); },
  wheel(s, c, T, tm) { tower(s, T, tm, false); },
  towerPM(s, c, T, tm) { tower(s, T, tm, true); },
  // ---- HOME (photo), HOME 2 (rods, calendar, pennies), CLUES
  home(s, c, T, tm) { home(s, T, tm, { rods: 2, circles: 3, coins: 40 }); },
  home2(s, c, T, tm) {
    const took = T > tm('w:rods:takes');
    home(s, T, tm, { rods: took ? 1 : 2, circles: [tm('w:cal:circled'), tm('w:cal:again'), tm('w:cal:again#2')].filter(x => T > x - 0.1).length, coins: 40 });
    // the door: opens as Grandpa leaves with one rod, then shuts
    const door = s.locs.home.obj('LivingDoor_Pivot'), o = smooth(seg(T, tm('w:rods:one-0.2'), tm('w:rods:one+0.25'))) * (1 - smooth(seg(T, tm('e:rods+1.0'), tm('e:rods+1.4'))));
    if (door) door.rotation.y = -rad(100) * o;
    if (took && T < tm('e:rods+1.0')) { const g = s.grandpa; g.group.updateWorldMatrix(true, true); const r = s.homeRods[0]; r.visible = true;
      r.position.copy(g.group.localToWorld(V3(s, 0.2, 0.55 / g.group.scale.y, 0.15))); r.rotation.set(-0.35, g.group.rotation.y, 0, 'YXZ'); }
    // the penny: from his fingers into the jar
    const pd = tm('w:penny:jar-0.35'), pl = pd + 0.3;
    if (T > pd - 0.6 && T < pl + 0.05) { s.coinDrop.visible = true; const u = seg(T, pd, pl), e = u * u; s.coinDrop.position.set(JAR[0] - 0.02, lerp(0.75, 0.42, e), JAR[2]); s.coinDrop.rotation.set(T * 9, 0, 0.4); }
  },
  clues(s, c, T, tm) { home(s, T, tm, { rods: 2, circles: 3, coins: 70, glowRod: true }); },
  // ---- ROAD: Grandma leaves for Aunt May's, over the hill
  road(s, c, T, tm) {
    show(s, ['florist', 'jogger'], true);
    life.stroll(s.florist, T, [[-6, 4.0], [-18, 4.0]], { speed: 0.8, offset: 0.2 });
    life.stroll(s.jogger, T, [[-26, 3.0], [-8, 3.0]], { speed: 2.4, offset: 0.55 });
    const g = s.grandma.group; g.updateWorldMatrix(true, false); s.suitcase.visible = true;
    s.suitcase.position.copy(g.localToWorld(V3(s, 0.26, 0.02, 0.0))); s.suitcase.rotation.set(0, g.rotation.y + PI / 2, 0); s.suitcase.scale.setScalar(0.8);
  },
  // ---- POND, PAST YEARS: everyone else frozen, an empty spot next to Grandpa
  pondPast(s, c, T, tm) { pond(s, T, tm, { frozenAt: -1, gma: false }); },
  pond(s, c, T, tm) { pond(s, T, tm, { frozenAt: tm('w:froze:froze'), gma: true }); },
  end(s, c, T, tm) { pond(s, T, tm, { frozenAt: -1, gma: true, end: true }); },
};

function tower(s, T, tm, night) {
  s.gears.forEach((g, i) => { g.rotation.z = T * s.gearRate[i] * (night && T > tm('w:wind2:clock') ? 4 : 1); });
  const fast = night && T > tm('w:wind2:clock') ? 2.6 : 1, crankOn = !night || T > tm('w:wind2:clock');
  s.crank.rotation.x = crankOn ? -T * 2 * PI * 0.9 * fast : 0;
  s.handH.rotation.z = -(night ? 11.9 : 7.6) / 12 * 2 * PI * -1; s.handM.rotation.z = -(night ? 0.95 : 0.1) * 2 * PI * -1;
  s.clockGlass.material.emissiveIntensity = night ? 0.45 : 1.0; s.clockGlass.material.emissive.set(night ? '#9fb6ff' : '#ffe9b8');
  s.towerLamp.intensity = night ? 0 : 3.2; s.towerGlow.intensity = night ? 1.6 : 3.0; s.towerGlow.color.set(night ? '#8ea6ff' : '#ffe7b0');
  for (const [i, l] of s.locs.tower.lights.entries()) l.intensity = s.locs.tower.lightI[i] * (night ? 0.3 : 0.55);
  s.hemi.intensity *= night ? 0.6 : 1;
  // GRANDMA plate: with Aunt May's family, until the kid moves it next to Grandpa's (L28)
  const u = night ? seg(T, tm('w:swap:unscrewed+0.1'), tm('w:swap:next+0.15')) : 0, e = easeInOut(u);
  s.gmaPlate.position.set(lerp(s.gmaFrom[0], s.gmaTo[0], e), lerp(s.gmaFrom[1], s.gmaTo[1], e) + 0.06 * sin(u * PI), lerp(s.gmaFrom[2], s.gmaTo[2], e) + 0.05 * sin(u * PI));
  s.gmaPlate.rotation.z = 0.25 * sin(u * PI);
  if (night) {
    const k = s.kid, g = k.group; g.updateWorldMatrix(true, true);
    const hand = (k.elbowR ?? k.armR).localToWorld(V3(s, 0, -0.16, 0.02));
    s.torch.visible = true; s.torch.position.copy(hand);
    const aim = T < tm('b:rule2') ? V3(s, -0.2, 0.7, -1.04) : T < tm('w:wind2:clock') ? V3(s, -0.2, 0.75, -1.04) : V3(s, 1.6, 0.8, -0.4);
    s.torch.lookAt(aim); s.torchLight.intensity = 9; s.torchLight.position.copy(hand); s.torchLight.target.position.copy(aim); s.torchLight.target.updateMatrixWorld();
    const lh = (k.elbowL ?? k.armL).localToWorld(V3(s, 0, -0.16, 0.03)); s.screwdriver.visible = T < tm('w:wind2:clock'); s.screwdriver.position.copy(lh); s.screwdriver.rotation.set(0.4, 0, 0.2);
  }
}

function home(s, T, tm, { rods = 2, circles = 0, coins = 40, glowRod = false }) {
  s.homeRods.forEach((r, i) => { r.visible = i === 1 || rods === 2; });
  s.circles.forEach((m, i) => { m.visible = i < circles; });
  s.coins.forEach((m, i) => { m.visible = i < coins; });
  s.homeLamp.intensity = 2.2; s.homeFill.intensity = 1.0;
  if (glowRod) s.homeFill.intensity = 1.4;
}

function pond(s, T, tm, { frozenAt, gma, end = false }) {
  const frozen = frozenAt < 0 || T >= frozenAt, Tf = frozenAt < 0 ? 4.0 : Math.min(T, frozenAt);
  // rods: Grandpa's + the kid's in the water; the pink-bow rod lies on the bench (past years: no second rod) until he hands it over
  rodInHands(s, s.pondRods[0], s.grandpa, s.lines[0], s.bobbers[0], T, { still: frozen && false });
  rodInHands(s, s.pondRods[2], s.kid, s.lines[2], s.bobbers[2], T, { pitch: 50, len: 1.3 });
  const hand = PLACE_HAND(s, T, tm, gma, end);
  if (hand) { const r = s.pondRods[1]; r.visible = true;
    if (hand === 'bench') { r.position.set(P_GMA[0] + 0.12, 0.56, SITZ + 0.12); r.rotation.set(PI / 2 - 0.05, PI / 2 + 0.25, 0, 'YXZ'); }
    else if (hand === 'gpa') { const g = s.grandpa; const p = g.elbowL.localToWorld(V3(s, 0, -0.17, 0.03)); r.position.copy(p); r.rotation.set(rad(55), rad(-60), 0, 'YXZ'); }
    else rodInHands(s, r, s.grandma, s.lines[1], s.bobbers[1], T, { pitch: 52 });
  }
  if (!gma) { s.blanket.visible = true; }
  // ducks: paddling, then (this year) one takes off as the bell rings and hangs in the air
  const D = [[38.7, 13.7], [39.35, 13.05], [42.3, 13.5], [41.6, 15.9]];
  D.forEach((p, i) => { const d = s.ducks[i]; d.visible = true; const tt = frozen ? Tf : T, sx = 0.25 * sin(tt * 0.3 + i * 2);
    d.position.set(p[0] + sx, 0.015 + 0.01 * sin(tt * 2.1 + i), p[1] + 0.2 * cos(tt * 0.25 + i)); d.rotation.set(0, i * 1.7 + 0.3 * sin(tt * 0.3 + i), 0);
    d.wings.forEach((w, j) => { w.rotation.z = 0; });
    if (i === 1) { const up = frozenAt < 0 ? 1 : smooth(seg(T, frozenAt - 1.0, frozenAt)); d.position.y += 0.75 * up; d.rotation.x = -0.35 * up;
      d.wings.forEach((w, j) => { w.rotation.z = (j ? -1 : 1) * (frozen ? 1.1 : 1.1 * sin(T * 30)) * up; });
      s.drops.forEach((q, k) => { q.visible = up > 0.3; const a = k / s.drops.length * 2 * PI; q.position.set(d.position.x + cos(a) * 0.18, 0.08 + (k % 4) * 0.12 * up, d.position.z + sin(a) * 0.18); }); }
  });
  // birds stuck in the sky
  const fly = (i, a, b, h, ph) => { const tt = frozen ? Tf : T, u = ((tt * 0.12 + ph) % 1); pigeonAt(s, i, [lerp(a[0], b[0], u), h + 0.2 * sin(tt * 2 + i), lerp(a[1], b[1], u)], Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / PI, T, { frozen }); };
  fly(0, [35, 10], [46, 8], 2.5, 0.42); fly(1, [46, 7], [34, 9], 3.1, 0.55); fly(2, [37, 6], [44, 9.5], 3.6, 0.3);
  // a jogger on the far path, frozen mid-stride
  show(s, ['jogger'], true);
  if (frozen) frozenWalk(s.jogger, 35.95, 16.2, 180, { amp: 34, lean: 12, arms: 1.3, lift: 0.05 }).expr({ eyes: 'open', brows: 'raised', mouth: 'o' });
  else life.walk(s.jogger, [[35.95, 24], [35.95, 8]], 2.2 * T % 16, T, { gait: 'run' });
  if (end) { s.goldLight.intensity = 1.2; s.goldLight.position.set(40.5, 1.9, 12.2); const w = s.watches[6]; w.visible = true; w.position.set(40.25, 1.75 + 0.05 * sin(T * 2), 11.6); w.rotation.set(0, T, 0); }
}
// where the pink-bow rod is: on the bench, in Grandpa's hand (handing it over), or in Grandma's
function PLACE_HAND(s, T, tm, gma, end) {
  if (end) return 'gma';
  if (!gma) return null;
  if (T < tm('w:hand:handed')) return 'bench';
  if (T < tm('w:hand:second+0.35')) return 'gpa';
  return 'gma';
}
