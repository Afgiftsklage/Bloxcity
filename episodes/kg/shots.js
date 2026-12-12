// kg — "Kindness Grows 🐹" (narrated-run test, video 3 of 3, Dec 2026). Kid narrator (Bean) in first person, ~4 words/s.
// Rule: every time you're kind to your pet, it grows one size. Many cheap town places, a new place every few lines; inside one place the
// camera hands over with moves (one-scene engine), a new place = a cut. Everyone lives in Bloxcity (set_town.glb, townDay light).
// Stage space: x right, y up, z toward the viewer. Facing 0 = toward +z, 90 = toward +x.
//   Main Street along x at z 0 (road z -2.5..2.5, sidewalks to ±4.7). Square x -7..7, z -19.5..-4.7, fountain (0,-10).
//   Town hall (0,-23.6), front steps end ~z -18.7, clock face (0, 9.6, -22.7). Pickle's shop (= the pet shop) interior, counter ~(-9.9,-8.8).
//   Dottie's house: Main Street south side x 13 (front z 5.2). Park x 27..45, z 6..22.
import * as cam from '../../web/src/engine/cam.js';
import { animPup } from '../../web/src/engine/quadruped.js';
import * as life from '../../web/src/town-life.js';
import { TOWN_CAST } from '../../web/src/town-cast.js';
import { seg, smooth, easeOut, easeInOut, backOut, lerp, rad } from '../../web/src/engine/util.js';

export const characters = {
  bean:   { scale: 1.0,  skin: '#F7C59A', bend: true },
  dottie: { scale: 1.12, skin: '#F2B890', bend: true },
  mayor:  { ...TOWN_CAST.mayor },
  lee:    { ...TOWN_CAST.grandma },
  vet:    { ...TOWN_CAST.mum },
  joe:    { ...TOWN_CAST.grandpa },
  kid:    { ...TOWN_CAST.kid_cap },
  baker:  { ...TOWN_CAST.baker },
  postie: { ...TOWN_CAST.postie },
  pickle: { ...TOWN_CAST.pickle },
  florist: { ...TOWN_CAST.florist },
  jogger: { ...TOWN_CAST.jogger },
  teen:   { ...TOWN_CAST.teen },
  kid2:   { ...TOWN_CAST.kid_pigtails },
  kid3:   { ...TOWN_CAST.kid_afro },
  dad:    { ...TOWN_CAST.dad },
  artist: { ...TOWN_CAST.artist },
};
const CROWD = ['kid', 'baker', 'postie', 'pickle', 'florist', 'jogger', 'teen', 'kid2', 'kid3', 'dad', 'artist'];
export const set = { model: 'lib/set_bedroom.glb', far: 90 };
export const props = [
  { name: 'ham', file: 'lib/char_hamster.glb' }, { name: 'fish', file: 'lib/char_goldfish.glb' }, { name: 'turtle', file: 'lib/char_turtle.glb' },
  { name: 'cat', file: 'lib/char_cat.glb' }, { name: 'pup', file: 'lib/char_puppy.glb' },
  { name: 'veh', file: 'lib/prop_town_vehicles.glb' }, { name: 'pack', file: 'lib/prop_town_pack.glb' },
];
export const locations = {
  room: { main: true },
  town: { model: 'lib/set_town.glb', light: 'townDay', noCast: /^(TownGround|TownFar|TownBunting|ShopWindow|ShopLight|FountainWater)/,
          bounds: { x: [-46, 48], y: [0.05, 30], z: [-34, 26] } },
};
export const defaultLoc = 'town';
const sin = Math.sin, cos = Math.cos, PI = Math.PI, abs = Math.abs;

// ---- places
const HOUSE_X = 13, HZ = 3.75;                       // Dottie's house (south side of Main Street), kids stand on the sidewalk in front
const TABLE = [HOUSE_X + 0.55, HZ - 0.15];          // little garden table with the teacup
const SHOP_B = [-10.25, -9.55];                     // Bean behind the pet-shop counter (on a crate)
const JAR = [-10.85, 1.08, -8.72];
const PARROT = [-9.45, -9.05];                      // the Parkers' parrot on its perch (counter)                  // the treat jar on the counter
const STEPS = [0.35, -18.2];                        // the mayor on the town-hall steps
const MDOG = [1.55, -17.6];                         // his sock-sized dog
const POOL = [36.2, 9.0], CATP = [-4.75, -10.6], LADDER = [-2.8, -10.6];
const PARK_H = [33.6, 13.2], PARK_D = [37.7, 12.4];

// ---- beats (one per line; sfx and music on the beats)
const B = (id, o) => ({ id, loc: 'town', ...o });
const POP = (at, gain = 0.4) => [{ at, name: 'pop', gain }, { at: typeof at === 'string' ? at + '+0.02' : at + 0.02, name: 'boing', gain: gain * 0.5 }];
export const beats = [
  B('rule',    { line: 'L01', music: 'a', pad: [0.0, 0.12], sfx: [...POP('w:rule:grows-0.05'), ...POP('w:rule:time#2', 0.45)] }),
  B('pool',    { line: 'L02', pad: [0.05, 0.1], sfx: [{ at: 'w:pool:kissed', name: 'blip', gain: 0.25 }, { at: 'w:pool:pool', name: 'gurgle', gain: 0.45 }] }),
  B('vet',     { line: 'L03', pad: [0.05, 0.1], sfx: [{ at: 'w:vet:ladder-0.1', name: 'creak', gain: 0.3 }, { at: 'w:vet:ladder+0.3', name: 'meow', gain: 0.35 }] }),
  B('sock',    { line: 'L04', pad: [0.05, 0.15], sfx: [{ at: 'w:sock:sock', name: 'plink', gain: 0.35 }] }),
  B('shop',    { line: 'L05', pad: [0.1, 0.1], sfx: [{ at: 0.05, name: 'ding', gain: 0.25 }, { at: 'w:shop:turtle', name: 'step', gain: 0.35 }, { at: 'w:shop:bingo', name: 'kaching', gain: 0.25 }] }),
  B('never',   { line: 'L06', pad: [0.05, 0.2] }),
  B('dottie',  { line: 'L07', music: 'h', pad: [0.05, 0.1], sfx: [{ at: 'w:dottie:teacup', name: 'clink', gain: 0.3 }] }),
  B('wish',    { line: 'L08', pad: [0.05, 0.1], sfx: [{ at: 'w:wish:nice', name: 'sparkle', gain: 0.2 }] }),
  B('cute',    { line: 'L09', pad: [0.05, 0.05] }),
  B('grow',    { line: 'L10', pad: [0.05, 0.15], sfx: [...POP('w:grow:two'), ...POP('w:grow:four', 0.45), { at: 'w:grow:bath-0.2', name: 'gurgle', gain: 0.3 }, ...POP('w:grow:seven', 0.5), ...POP('w:grow:fifteen', 0.55)] }),
  B('friday',  { line: 'L11', pad: [0.05, 0.2], sfx: [{ at: 0.05, name: 'boom', gain: 0.35 }] }),
  B('drive',   { line: 'L12', music: 'b', pad: [0.1, 0.1], sfx: [{ at: 0.0, name: 'glide', gain: 0.3 }] }),
  B('ban',     { line: 'L13', pad: [0.05, 0.2], sfx: [{ at: 'w:ban:banned', name: 'sting', gain: 0.45 }] }),
  B('cry',     { line: 'L14', pad: [0.05, 0.15], sfx: [{ at: 'w:cry:bucket-0.1', name: 'squish', gain: 0.5 }, { at: 'w:cry:bucket+0.2', name: 'squish', gain: 0.4 }] }),
  B('rehook',  { line: 'L15', pad: [0.1, 0.15], sfx: [{ at: 'w:rehook:impossible', name: 'sting', gain: 0.35 }] }),
  B('hide',    { line: 'L16', pad: [0.05, 0.1], sfx: [{ at: 'w:hide:both', name: 'wah', gain: 0.3 }] }),
  B('mean',    { line: 'L17', pad: [0.05, 0.2], sfx: [...POP('w:mean:thirty', 0.55)] }),
  B('hit',     { line: 'L18', music: 'stop', pad: [0.15, 0.15], sfx: [{ at: 'w:hit:me', name: 'shimmer', gain: 0.3 }, { at: 'w:hit:size', name: 'tick', gain: 0.3 }, { at: 'w:hit:socksized', name: 'tick', gain: 0.3 }, { at: 'w:hit:treats', name: 'tick', gain: 0.3 }, { at: 'w:hit:nobody', name: 'tick', gain: 0.3 }] }),
  B('kind',    { line: 'L19', music: 'a', pad: [0.1, 0.1] }),
  B('pets',    { line: 'L20', pad: [0.05, 0.2], sfx: [{ at: 'w:pets:mayors', name: 'sparkle', gain: 0.3 }] }),
  B('ran',     { line: 'L21', music: 'c', pad: [0.1, 0.1], sfx: [{ at: 0.0, name: 'tick', gain: 0.4 }, { at: 0.45, name: 'tick', gain: 0.4 }, { at: 'w:ran:ran', name: 'whoosh', gain: 0.3 }, { at: 'w:ran:waved', name: 'shimmer', gain: 0.3 }] }),
  B('forme',   { line: 'L22', music: 'stop', pad: [0.15, 0.2] }),
  B('patted',  { line: 'L23', music: 'c2', pad: [0.05, 0.1] }),
  B('goodboy', { line: 'L24', pad: [0.1, 0.15] }),
  B('sizes',   { line: 'L25', pad: [0.05, 0.15], sfx: [...POP('w:sizes:two'), ...POP('w:sizes:five', 0.5), ...POP('w:sizes:twenty', 0.6)] }),
  B('welcome', { line: 'L26', pad: [0.05, 0.2], sfx: [{ at: 'w:welcome:welcome', name: 'jingle', gain: 0.3 }] }),
  B('friends', { line: 'L27', music: 'fin', pad: [0.1, 0.1], sfx: [...POP('w:friends:forty', 0.45), ...POP('w:friends:fortyone', 0.5)] }),
  B('echo',    { line: 'L28', pad: [0.05, 1.6], sfx: [{ at: 'w:echo:mayor-0.05', name: 'pop', gain: 0.55 }, { at: 'w:echo:mayor', name: 'sparkle', gain: 0.4 }],
    cards: [{ at: -1.55, text: 'Follow for more!', style: 'pop', y: 81, size: 100 }] }),
];

// ---- poses
const P = {
  rest: { armL: [-6, 20, 0], elbowL: 25, armR: [-6, 20, 0], elbowR: 25 },
  point: { armL: [-6, 20, 0], elbowL: 25, armR: [82, 6, 0], elbowR: 8 },
  talkHand: { armL: [-6, 20, 0], elbowL: 25, armR: [40, 10, 0], elbowR: 70 },
  hips: { armL: [-20, 30, 0], elbowL: 100, armR: [-20, 30, 0], elbowR: 100 },
  cheer: { armL: [160, 25, 0], elbowL: 10, armR: [160, 25, 0], elbowR: 10 },
  wave: { armL: [-6, 20, 0], elbowL: 25, armR: [150, 25, 0], elbowR: 35 },
  waveOut: { armL: [-6, 20, 0], elbowL: 25, armR: [135, 55, 0], elbowR: 15 },
  hug: { armL: [75, -32, 0], elbowL: 45, armR: [75, -32, 0], elbowR: 45, torso: [8, 0, 0] },
  cup: { armL: [55, -12, 0], elbowL: 70, armR: [55, -12, 0], elbowR: 70 },
  sob: { armL: [60, -20, 0], elbowL: 130, armR: [60, -20, 0], elbowR: 130, torso: [14, 0, 0], head: [-14, 0, 0] },
  shush: { armL: [-6, 20, 0], elbowL: 25, armR: [72, -18, 0], elbowR: 100, torso: [6, 0, 0] },
  think: { armL: [-6, 20, 0], elbowL: 25, armR: [50, -10, 0], elbowR: 130, head: [6, 0, 10] },
  give: { armL: [-6, 20, 0], elbowL: 25, armR: [70, -5, 0], elbowR: 20, torso: [8, 0, 0] },
  sit: { legL: 88, legR: 88, kneeL: 80, kneeR: 80 },
};
const H = { happy: { eyes: 'happy', brows: 'raised', mouth: 'smile' }, grin: { eyes: 'happy', brows: 'raised', mouth: 'grin' }, sad: { eyes: 'sad', brows: 'worried', mouth: 'frown' },
  shock: { eyes: 'shock', brows: 'raised', mouth: 'o' }, angry: { eyes: 'angry', brows: 'angry', mouth: 'teeth' }, half: { eyes: 'half', brows: 'skeptic', mouth: 'flat' },
  cry: { eyes: 'closed', brows: 'worried', mouth: 'scream' }, wide: { eyes: 'wide', brows: 'worried', mouth: 'teeth' }, idea: { eyes: 'wide', brows: 'raised', mouth: 'grin' } };

// ---- tracks: bean, dottie, mayor (the camera aims at them by name). Snap keys jump them between places at the cuts.
const S = (t, at, face, o = {}) => ({ t, at, face, snap: true, hide: false, turn: 0.01, blend: 0.05, ...o });
export const scene = {
  tracks: {
    bean: [
      { t: 0, at: [-30, 20], hide: true },
      S('b:shop-0.3', SHOP_B, 0, { y: 0.55, pose: P.talkHand, expr: H.happy, look: [-9.7, 1.3, -6.4] }),
      { t: 'w:shop:size', pose: { armL: [-6, 20, 0], elbowL: 25, armR: [60, 30, 0], elbowR: 60 }, expr: H.grin },
      { t: 'e:shop-0.6', pose: P.rest },
      { t: 'b:never', look: [-10.85, 1.15, -8.72], pose: { armL: [40, -10, 0], elbowL: 80, armR: [-6, 20, 0], elbowR: 25, head: [-12, 0, 0] }, expr: H.sad },
      S('b:dottie', [HOUSE_X - 0.75, HZ - 0.05], 160, { y: 0, look: 'dottie', pose: P.rest, expr: H.half }),
      { t: 'b:grow', look: [TABLE[0], 0.6, TABLE[1]], expr: H.shock },
      { t: 'w:grow:fifteen', pose: { armL: [40, 30, 0], elbowL: 20, armR: [40, 30, 0], elbowR: 20 }, expr: H.wide },
      { t: 'e:friday', hide: true },
      S('b:cry', [HOUSE_X - 0.9, HZ - 0.2], 190, { look: 'dottie', pose: { armL: [-6, 20, 0], elbowL: 25, armR: [70, -30, 0], elbowR: 40 }, expr: H.sad }),
      { t: 'e:cry', hide: true },
      S('b:hide', [-1.9, -1.6], 15, { look: [0, 2, -24], pose: P.shush, expr: H.wide }),
      S('b:mean', [-3.4, -0.3], 95, { look: [1.0, 2.2, 0.6], pose: P.hips, expr: H.angry }),
      { t: 'w:mean:sausage-0.3', pose: P.point, expr: { eyes: 'angry', brows: 'angry', mouth: 'scream' } },
      { t: 'w:mean:loved', pose: P.rest, expr: H.shock },
      { t: 'w:mean:thirty', pose: { armL: [30, 30, 0], elbowL: 30, armR: [30, 30, 0], elbowR: 30, torso: [-8, 0, 0] }, expr: H.wide },
      { t: 'b:hit', face: -25, look: null, pose: P.think, expr: { eyes: 'half', brows: 'worried', mouth: 'flat' } },
      { t: 'w:hit:me', expr: H.idea, pose: { armL: [-6, 20, 0], elbowL: 25, armR: [150, 10, 0], elbowR: 30 } },
      { t: 'w:hit:me+0.6', pose: P.think, expr: { eyes: 'half', brows: 'worried', mouth: 'flat' } },
      { t: 'b:pets', look: 'dottie', pose: P.talkHand, expr: H.happy },
      { t: 'w:pets:mayors', pose: P.point, expr: H.idea },
      S('b:ran', [-2.0, -14.4], 160, { pose: {}, expr: H.happy, look: null }),
      { t: 'w:ran:card-0.15', at: [-0.15, -17.15], gait: 'run', leave: 'w:ran:we-0.05', face: 'mayor', look: 'mayor', expr: H.grin },
      { t: 'w:ran:hug-0.1', at: [0.05, -17.55], pose: P.hug, expr: { eyes: 'closed', brows: 'raised', mouth: 'smile' } },
      { t: 'w:ran:waved+0.2', at: [-0.55, -17.0], pose: P.wave, expr: H.grin, look: 'mayor' },
      { t: 'b:forme', pose: P.rest },
      { t: 'b:welcome', pose: P.cheer, expr: H.grin },
      S('b:friends', [PARK_H[0] + 0.9, PARK_H[1] - 3.6], 190, { pose: P.wave, expr: H.grin, look: [PARK_H[0], 2.5, PARK_H[1]] }),
      { t: 'b:echo', look: null, face: 180, pose: P.rest, expr: H.happy },
      { t: 'w:echo:mayor', look: 'mayor', pose: P.cheer, expr: H.idea },
    ],
    dottie: [
      { t: 0, at: [-30, 21], face: 200, hide: true },
      S('b:dottie', [HOUSE_X + 0.05, HZ + 0.1], 200, { look: [TABLE[0], 0.55, TABLE[1]], pose: P.rest, expr: H.happy }),
      { t: 'b:wish', look: [TABLE[0], 0.55, TABLE[1]], pose: { armL: [40, -14, 0], elbowL: 35, armR: [40, -14, 0], elbowR: 35, torso: [14, 0, 0] }, expr: { eyes: 'happy', brows: 'raised', mouth: 'smile', blush: 0.6 } },
      { t: 'b:cute', pose: { armL: [45, -14, 0], elbowL: 30, armR: [45, -14, 0], elbowR: 30, torso: [26, 0, 0] }, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin', blush: 0.8 } },
      { t: 'w:grow:two', pose: P.rest, expr: H.grin },
      { t: 'w:grow:seed-0.2', pose: P.give, expr: H.happy },
      { t: 'w:grow:bath-0.1', pose: P.cheer, expr: H.grin },
      { t: 'w:grow:party', pose: P.cheer, expr: H.grin },
      { t: 'e:friday', hide: true },
      S('b:cry', [HOUSE_X + 0.1, HZ - 0.1], 200, { pose: P.sob, expr: H.cry, look: null }),
      { t: 'e:cry', hide: true },
      S('b:hide', [-1.0, -1.95], 5, { look: [0, 2, -24], pose: P.shush, expr: H.wide }),
      S('b:mean', [-4.3, -1.0], 80, { look: [1.0, 2.2, 0.6], pose: P.rest, expr: H.shock }),
      { t: 'w:mean:loved', expr: H.happy },
      { t: 'b:pets', face: 'bean', look: 'bean', expr: H.shock },
      { t: 'w:pets:mayors', expr: H.idea, pose: P.cheer },
      { t: 'e:pets', hide: true },
      S('b:ran', [-0.3, -14.3], 160, { pose: P.give, expr: H.happy, look: null }),
      { t: 'w:ran:card+0.05', at: [1.45, -17.4], gait: 'run', leave: 'w:ran:we-0.15', face: 'mayor', look: 'mayor', pose: P.give, expr: H.grin },
      { t: 'w:ran:hug+0.35', at: [2.1, -16.95], speed: 1.2, face: 'mayor', look: 'mayor', pose: P.rest },
      { t: 'w:ran:waved+0.2', pose: P.wave },
      { t: 'b:forme', pose: P.rest },
      { t: 'w:sizes:twenty+0.5', at: [0.85, -15.65], leave: 'w:sizes:two+0.1', speed: 1.4, face: 'mayor', look: 'mayor', expr: H.shock },
      { t: 'b:welcome', pose: P.cheer, expr: H.grin },
      S('b:friends', [PARK_H[0] + 1.7, PARK_H[1] - 3.0], 175, { pose: P.cheer, expr: H.grin, look: [PARK_D[0], 2, PARK_D[1]] }),
      { t: 'b:echo', look: null, face: 180, pose: P.rest, expr: H.happy },
      { t: 'w:echo:mayor', look: 'mayor', pose: P.cheer, expr: H.idea },
    ],
    mayor: [
      S(0, STEPS, 10, { pose: P.rest, expr: H.half }),     // L04: on the steps with his tiny dog
      { t: 'e:sock', hide: true },
      // L12: drives down Main Street in his red convertible (sits in it; base() puts the car under him)
      S('b:drive', [HOUSE_X - 8.0, -1.15], 90, { y: 0.05, pose: { ...P.sit, ...P.rest }, expr: H.happy, speed: 3.4 }),
      { t: 'e:drive-0.05', at: [HOUSE_X - 0.4, -1.15], leave: 'b:drive', speed: 2.4, face: 90, y: 0.05, pose: { ...P.sit, ...P.rest } },
      { t: 'w:drive:waved-0.25', pose: { ...P.sit, ...P.wave }, expr: H.happy },
      { t: 'w:drive:nobody', pose: { ...P.sit, ...P.rest }, expr: { eyes: 'half', brows: 'worried', mouth: 'flat' } },
      S('b:ban', [HOUSE_X - 0.6, -0.15], 170, { y: 0, pose: P.talkHand, expr: H.shock, look: [HOUSE_X + 0.2, 5.5, 7.7] }),
      { t: 'w:ban:thats', pose: P.hips, expr: H.angry, look: null, face: 175 },
      { t: 'w:ban:five', pose: P.point, expr: { eyes: 'angry', brows: 'angry', mouth: 'scream' } },
      { t: 'e:ban', hide: true },
      S('b:rehook', STEPS, 10, { pose: P.rest, expr: H.half, look: null }),
      { t: 'e:rehook', hide: true },
      S('w:hit:socksized', STEPS, 10, { pose: P.rest, expr: H.half }),
      { t: 'w:hit:nobody-0.2', pose: P.wave, expr: H.happy, look: [-2.5, 1.2, -14] },
      { t: 'w:hit:waving', pose: P.rest, expr: H.sad },
      { t: 'b:kind', look: null, pose: P.rest, expr: H.sad },
      { t: 'w:kind:how', look: [MDOG[0], 0.1, MDOG[1]] },
      { t: 'e:kind', hide: true },
      S('b:ran', STEPS, 10, { pose: P.rest, expr: H.half }),
      { t: 'w:ran:card+0.2', look: 'dottie', pose: { armL: [-6, 20, 0], elbowL: 25, armR: [60, -10, 0], elbowR: 80 }, expr: H.shock },
      { t: 'w:ran:hug', look: 'bean', pose: { armL: [25, 55, 0], elbowL: 20, armR: [25, 55, 0], elbowR: 20 }, expr: H.shock },
      { t: 'w:ran:waved', look: [-1, 1.3, -14], expr: { eyes: 'wide', brows: 'raised', mouth: 'o' } },
      { t: 'b:forme', pose: { armL: [-6, 20, 0], elbowL: 25, armR: [60, -10, 0], elbowR: 80, head: [4, 0, 8] }, expr: { eyes: 'wide', brows: 'worried', mouth: 'o', blush: 0.5 } },
      { t: 'w:patted:patted-0.35', at: [MDOG[0] - 0.55, MDOG[1] + 0.02], leave: 'b:patted+0.1', speed: 0.9, face: 90, look: null, pose: P.rest, expr: { eyes: 'wide', brows: 'raised', mouth: 'smile' } },
      { t: 'w:patted:patted-0.3', pose: { armL: [62, -18, 0], elbowL: 85, armR: [-6, 20, 0], elbowR: 25, torso: [10, 0, 0], head: [12, 0, 0] }, blend: 0.5, expr: H.happy },
      { t: 'b:goodboy', pose: t => ({ armL: [62, -18, 0], elbowL: 85, armR: [58 + 9 * sin(t.t * 9), -22, 0], elbowR: 95, torso: [10, 0, 0], head: [12, 0, 0] }), expr: { eyes: 'happy', brows: 'raised', mouth: 'smile', blush: 0.4 } },
      { t: 'w:sizes:two', y: 0, pose: { armL: [-6, 20, 0], elbowL: 25, armR: [30, 20, 0], elbowR: 20, torso: [-6, 0, 0] }, expr: H.shock, look: [MDOG[0], 0.6, MDOG[1]] },
      { t: 'w:sizes:twenty', at: [-0.55, -18.0], speed: 2.2, face: 60, look: [MDOG[0] + 0.6, 1.5, MDOG[1]], expr: { eyes: 'shock', brows: 'raised', mouth: 'scream' } },
      { t: 'b:welcome', face: 10, look: null, pose: P.cheer, expr: H.grin },
      S('b:friends', [PARK_H[0] + 2.6, PARK_H[1] - 3.9], 180, { pose: P.waveOut, expr: H.grin, look: null }),
      { t: 'w:echo:mayor', pose: P.cheer, expr: H.idea },
    ],
  },

  camera: [
    // L01 Main Street by the bakery: a kid pats a dog, the dog GROWS
    cam.seg('rule', 0, 'b:pool', cam.take(cam.F([11.3, 0.95, -1.75], [10.0, 0.65, -4.1], { fov: 50 }), [
      { move: 'pull', to: cam.F([11.75, 1.3, -0.9], [10.0, 0.85, -4.1], { fov: 54 }), at: 'w:rule:grows-0.1', dur: 1.8, ease: 'out' },
    ])),
    // L02 the park: the goldfish lives in the swimming pool
    cam.seg('pool', 'b:pool', 'b:vet', cam.take(cam.F([POOL[0] + 0.5, 1.45, POOL[1] + 2.6], [POOL[0] + 0.1, 0.8, POOL[1] - 1.2], { fov: 50 }), [
      { move: 'pull', to: cam.F([POOL[0] + 0.8, 2.0, POOL[1] + 3.6], [POOL[0] + 0.1, 0.55, POOL[1] - 0.6], { fov: 56 }), at: 'w:pool:now-0.2', dur: 1.3, ease: 'out' },
    ])),
    // L03 the square: the vet on a ladder, checking a giant cat's teeth
    cam.seg('vet', 'b:vet', 'b:sock', cam.take(cam.F([-2.3, 1.1, -6.5], [-3.6, 1.15, -10.6], { fov: 52 }), [
      { move: 'crane', to: cam.F([-2.45, 0.65, -6.9], [-3.5, 1.65, -10.6], { fov: 58 }), at: 'w:vet:so-0.1', dur: 1.5, ease: 'io' },
    ])),
    // L04 the town-hall steps: the mayor's dog, the size of a sock
    cam.seg('steps', 'b:sock', 'b:shop', cam.take(cam.F([1.9, 1.25, -14.4], [0.95, 0.9, -17.8], { fov: 48 }), [
      { move: 'push', to: cam.F([MDOG[0] + 0.3, 0.35, MDOG[1] + 1.4], [MDOG[0], 0.1, MDOG[1]], { fov: 42 }), at: 'w:sock:the-0.1', dur: 1.1, ease: 'io' },
    ])),
    // L05 the pet shop (Pickle's interior): Bean behind the counter, on a crate
    cam.seg('shop', 'b:shop', 'w:shop:grandpa-0.08', cam.take(cam.F([-9.75, 1.3, -6.7], { on: 'bean', up: -0.1 }, { fov: 44 }), [
      { move: 'push', to: cam.F([-9.95, 1.28, -7.4], { on: 'bean', up: -0.08 }, { fov: 40 }), at: 'w:shop:know-0.1', dur: 1.4, ease: 'io' },
      { move: 'pan', to: cam.F([-9.95, 1.28, -7.4], [PARROT[0], 1.38, PARROT[1]], { fov: 40 }), at: 'w:shop:parrot-0.25', dur: 0.55, ease: 'io' },
    ])),
    // L05b Grandpa Joe rides his size-twelve turtle down Main Street
    cam.seg('turtle', 'w:shop:grandpa-0.08', 'b:never', cam.take(cam.F([-3.6, 1.0, 3.4], [-4.4, 0.9, -0.9], { fov: 50 }), [
      { move: 'pan', to: cam.F([-3.6, 1.0, 3.4], [-1.9, 0.9, -0.9], { fov: 50 }), at: 'w:shop:turtle', end: 'b:never', ease: 'io' },
    ])),
    // L06 back in the shop: the mayor's treat jar, never opened
    cam.seg('shop', 'b:never', 'b:dottie', cam.take(cam.F([-10.05, 1.5, -6.95], [-10.5, 1.3, -9.2], { fov: 50 }), [
      { move: 'push', to: cam.F([-10.6, 1.3, -7.85], [-10.85, 1.12, -8.72], { fov: 40, focus: JAR }), at: 'w:never:mayors-0.5', dur: 1.0, ease: 'io' },
    ])),
    // L07-L10 Dottie's house: Nugget in a teacup, then the growth montage (the camera backs off every time he grows)
    cam.seg('house', 'b:dottie', 'b:friday', cam.take(cam.F([HOUSE_X + 0.1, 0.95, HZ - 2.9], [HOUSE_X + 0.05, 0.62, HZ], { fov: 50 }), [
      { move: 'push', to: cam.F([TABLE[0] - 0.05, 0.78, TABLE[1] - 0.85], [TABLE[0], 0.52, TABLE[1]], { fov: 40, focus: [TABLE[0], 0.52, TABLE[1]] }), at: 'w:dottie:size-0.1', dur: 1.05, ease: 'io' },
      { move: 'handover', to: cam.F([HOUSE_X + 0.3, 1.12, HZ - 2.55], [HOUSE_X + 0.3, 0.98, HZ], { fov: 50 }), at: 'b:wish', dur: 1.2 },
      { move: 'push', to: cam.F([HOUSE_X + 0.3, 1.02, HZ - 2.0], [HOUSE_X + 0.3, 0.86, HZ], { fov: 46 }), at: 'b:cute', dur: 1.6, ease: 'io' },
      { move: 'pull', to: cam.F([HOUSE_X + 0.4, 1.08, HZ - 2.45], [HOUSE_X + 0.4, 0.82, HZ], { fov: 50 }), at: 'w:grow:two-0.05', dur: 0.7, ease: 'out' },
      { move: 'pull', to: cam.F([HOUSE_X + 0.6, 1.2, HZ - 3.3], [HOUSE_X + 0.7, 0.85, HZ + 0.2], { fov: 54 }), at: 'w:grow:seven-0.1', dur: 0.8, ease: 'out' },
      { move: 'pull', to: cam.F([HOUSE_X + 1.0, 1.55, HZ - 5.2], [HOUSE_X + 1.0, 1.0, HZ + 0.4], { fov: 60 }), at: 'w:grow:fifteen-0.1', dur: 0.65, ease: 'out' },
    ])),
    // L11 By Friday: Nugget sleeps on the roof like a fluffy hat
    cam.seg('roof', 'b:friday', 'b:drive', cam.take(cam.F([HOUSE_X + 0.6, 1.6, -4.15], [HOUSE_X, 4.8, 6.5], { fov: 60 }), [
      { move: 'push', to: cam.F([HOUSE_X + 0.5, 1.9, -2.9], [HOUSE_X, 5.3, 6.5], { fov: 58 }), at: 'b:friday+0.2', end: 'b:drive', ease: 'io' },
    ])),
    // L12 the mayor drives by in his convertible and waves; nobody waves back
    cam.seg('drive', 'b:drive', 'b:ban', cam.take(cam.F([HOUSE_X - 2.6, 1.2, -4.0], [HOUSE_X - 6.5, 1.0, -1.15], { fov: 52 }), [
      { move: 'pan', to: cam.F([HOUSE_X - 2.6, 1.2, -4.0], { on: 'mayor', up: -0.25 }, { fov: 52 }), at: 'b:drive+0.05', dur: 0.85, ease: 'io' },
      { move: 'pan', to: cam.F([HOUSE_X - 2.6, 1.2, -4.0], [HOUSE_X - 1.6, 1.15, 3.6], { fov: 56 }), at: 'w:drive:nobody-0.15', dur: 1.5, ease: 'io' },
    ])),
    // L13 he stops and stares at the hamster on the roof: BANNED
    cam.seg('ban', 'b:ban', 'b:cry', cam.take(cam.F([HOUSE_X - 1.6, 1.0, -3.4], [HOUSE_X, 3.4, 4.0], { fov: 64 }), [
      { move: 'handover', to: cam.F([HOUSE_X - 1.25, 1.35, -1.95], { on: 'mayor', up: -0.12 }, { fov: 44 }), at: 'w:ban:thats-0.2', dur: 1.1 },
      { move: 'crash', fov: 38, at: 'w:ban:banned-0.1' },
    ])),
    // L14 Dottie cries, Nugget cries, every tear is a bucket
    cam.seg('cry', 'b:cry', 'b:rehook', cam.take(cam.F([HOUSE_X - 1.4, 1.0, HZ - 3.2], [HOUSE_X + 0.4, 1.0, HZ - 0.3], { fov: 52 }), [
      { move: 'pan', to: cam.F([HOUSE_X - 1.4, 1.0, HZ - 3.2], [HOUSE_X + 3.3, 2.1, 1.0], { fov: 60 }), at: 'w:cry:nugget#2-0.15', dur: 1.6, ease: 'io' },
    ])),
    // L15 [REHOOK] ten years, and the mayor's dog never grew
    cam.seg('steps', 'b:rehook', 'b:hide', cam.take(cam.F([2.3, 1.4, -14.6], [0.55, 0.85, -17.9], { fov: 50 }), [
      { move: 'push', to: cam.F([MDOG[0] + 0.35, 0.38, MDOG[1] + 1.4], [MDOG[0], 0.12, MDOG[1]], { fov: 42, focus: [MDOG[0], 0.12, MDOG[1]] }), at: 'w:rehook:not-0.2', dur: 1.8, ease: 'io' },
    ])),
    // L16 hiding him behind the town hall: he sticks out on both sides
    cam.seg('hall', 'b:hide', 'b:mean', cam.take(cam.F([0.0, 3.6, -8.0], [0.0, 4.6, -26.0], { fov: 62 }), [
      { move: 'pull', to: cam.F([0.0, 4.8, -1.5], [0.0, 5.0, -26.0], { fov: 66 }), at: 'w:hide:his-0.25', dur: 1.4, ease: 'out' },
    ])),
    // L17-L18a Main Street: Bean calls him a sausage (size THIRTY), then "it hit me"
    cam.seg('street', 'b:mean', 'w:hit:size-0.12', cam.take(cam.F([-6.2, 1.0, 2.6], [-1.0, 1.9, 0.4], { fov: 56 }), [
      { move: 'pull', to: cam.F([-7.3, 1.4, 3.4], [-0.5, 2.6, 0.4], { fov: 62 }), at: 'w:mean:thirty-0.1', dur: 0.5, ease: 'out' },
      { move: 'handover', to: cam.F([-4.15, 1.0, 0.85], { on: 'bean', up: -0.08 }, { fov: 40 }), at: 'b:hit+0.35', dur: 1.2 },
    ])),
    // L18 the clues, re-read: the size chart (shop) / the sock-sized dog / no treats, ever (the jar) / nobody waving back
    cam.seg('shop', 'w:hit:size-0.12', 'w:hit:socksized-0.12', cam.take(cam.F([-10.0, 1.35, -7.4], [-10.6, 1.3, -10.6], { fov: 46 }), [
      { move: 'push', to: cam.F([-10.1, 1.35, -7.9], [-10.6, 1.3, -10.6], { fov: 42 }), at: 'w:hit:size-0.1', dur: 0.7, ease: 'io' },
    ])),
    cam.seg('steps', 'w:hit:socksized-0.12', 'w:hit:treats-0.12', cam.take(cam.F([MDOG[0] + 0.45, 0.35, MDOG[1] + 1.3], [MDOG[0], 0.12, MDOG[1]], { fov: 42 }), [
      { move: 'push', to: cam.F([MDOG[0] + 0.25, 0.28, MDOG[1] + 0.9], [MDOG[0], 0.12, MDOG[1]], { fov: 38 }), at: 'w:hit:socksized-0.1', dur: 1.0, ease: 'io' },
    ])),
    cam.seg('shop', 'w:hit:treats-0.12', 'w:hit:nobody-0.12', cam.take(cam.F([-10.55, 1.25, -7.95], [-10.85, 1.12, -8.72], { fov: 40, focus: JAR }), [
      { move: 'push', to: cam.F([-10.65, 1.2, -8.2], [-10.85, 1.12, -8.72], { fov: 36, focus: JAR }), at: 'w:hit:treats-0.1', dur: 1.0, ease: 'io' },
    ])),
    // ...nobody waving back -> L19 the mayor alone on the steps
    cam.seg('hall', 'w:hit:nobody-0.12', 'b:pets', cam.take(cam.F([-3.4, 1.25, -13.2], [-0.6, 1.1, -17.6], { fov: 54 }), [
      { move: 'handover', to: cam.F([1.3, 1.35, -15.6], { on: 'mayor', up: -0.15 }, { fov: 40 }), at: 'b:kind', dur: 1.8, ease: 'io' },
      { move: 'push', to: cam.F([1.05, 1.3, -16.3], { on: 'mayor', up: -0.12 }, { fov: 36 }), at: 'w:kind:so-0.2', dur: 1.0, ease: 'io' },
    ])),
    // L20 Bean gets it (Dottie listens)
    cam.seg('street', 'b:pets', 'b:ran', cam.take(cam.F([-4.6, 1.0, 1.9], [-3.8, 0.85, -0.05], { fov: 46 }), [
      { move: 'push', to: cam.F([-4.3, 0.95, 1.2], { on: 'bean', up: -0.06 }, { fov: 40 }), at: 'w:pets:never-0.1', dur: 1.2, ease: 'io' },
    ])),
    // L21 four fifty-nine (clock tower) -> everyone runs to the town hall
    cam.seg('clock', 'b:ran', 'w:ran:we-0.1', cam.take(cam.F([0.0, 8.7, -17.8], [0.0, 9.6, -22.7], { fov: 30 }), [
      { move: 'push', to: cam.F([0.0, 8.9, -18.8], [0.0, 9.6, -22.7], { fov: 28 }), at: 'b:ran', dur: 0.7, ease: 'io' },
    ])),
    cam.seg('square', 'w:ran:we-0.1', 'b:friends', cam.take(cam.F([3.6, 1.4, -11.4], [-0.9, 0.9, -15.6], { fov: 56 }), [
      { move: 'push', to: cam.F([2.1, 1.25, -14.9], [0.25, 1.0, -17.4], { fov: 46 }), at: 'w:ran:card-0.2', dur: 0.85, ease: 'io' },
      { move: 'pull', to: cam.F([3.2, 2.6, -10.6], [-0.4, 1.0, -16.0], { fov: 62 }), at: 'w:ran:whole-0.1', dur: 1.05, ease: 'out' },
      { move: 'handover', to: cam.F([1.35, 1.35, -15.6], { on: 'mayor', up: -0.12 }, { fov: 40 }), at: 'b:forme-0.05', dur: 0.9 },
      { move: 'handover', to: cam.F([MDOG[0] + 0.75, 1.3, MDOG[1] + 2.0], [MDOG[0] - 0.3, 1.08, MDOG[1]], { fov: 44 }), at: 'w:patted:he#2-0.7', dur: 1.5 },
      { move: 'pull', to: cam.F([3.9, 1.8, -13.1], [1.9, 1.2, -17.9], { fov: 58 }), at: 'w:sizes:two', end: 'w:sizes:twenty+0.2', ease: 'out' },
      { move: 'crane', to: cam.F([2.9, 3.3, -9.8], [0.9, 1.4, -17.2], { fov: 62 }), at: 'b:welcome+0.35', dur: 1.6, ease: 'io' },
    ])),
    // L27-L28 the park: Nugget and the mayor's dog, best friends; the mayor grows too
    cam.seg('park', 'b:friends', 'end', cam.take(cam.F([PARK_H[0] + 2.4, 1.6, PARK_H[1] - 9.2], [PARK_H[0] + 1.8, 2.4, PARK_H[1]], { fov: 60 }), [
      { move: 'pull', to: cam.F([PARK_H[0] + 2.4, 2.0, PARK_H[1] - 10.4], [PARK_H[0] + 1.8, 2.8, PARK_H[1]], { fov: 62 }), at: 'w:friends:forty-0.1', dur: 0.85, ease: 'out' },
      { move: 'handover', to: cam.F([PARK_H[0] + 2.6, 1.3, PARK_H[1] - 7.6], [PARK_H[0] + 2.6, 1.1, PARK_H[1] - 3.6], { fov: 52 }), at: 'b:echo+0.1', dur: 1.6 },
      { move: 'crane', to: cam.F([PARK_H[0] + 2.6, 4.2, PARK_H[1] - 10.8], [PARK_H[0] + 2.2, 2.2, PARK_H[1] - 1.0], { fov: 60 }), at: 'w:echo:mayor+0.3', end: 'e:echo', ease: 'io' },
    ])),
  ],
};

// ---- growth: a size that pops at given times (spring overshoot on each pop)
function grow(T, tm, keys) {           // keys: [[time, size], ...] (first entry = start size)
  let k = keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const t0 = tm(keys[i][0]); if (T < t0) break;
    const u = T - t0, from = keys[i - 1][1], to = keys[i][1];
    const sp = u > 0.6 ? 1 : 1 - Math.exp(-9 * u) * cos(16 * u);
    k = from + (to - from) * sp;
  }
  return k;
}

// ---- the animals
function hamsterNodes(root) { const n = k => root.getObjectByName(k);
  return { root, body: n('HamsterBody'), head: n('HamsterHead'), eyes: [n('HamsterEyeL'), n('HamsterEyeR')], cheeks: [n('HamsterCheekL'), n('HamsterCheekR')],
    ears: [n('HamsterEarL'), n('HamsterEarR')], nose: n('HamsterNose'), jaw: n('HamsterJaw'), paws: ['FL', 'FR', 'BL', 'BR'].map(x => n('HamsterPaw' + x)), tail: n('HamsterTail') }; }
function hamster(Hm, T, { at = [0, 0, 0], f = 0, k = 1, sx = 1, sleep = 0, cry = 0, happy = 0, chew = 0, look = [0, 0], hop = 0, puff = 0 } = {}) {
  const r = Hm.root; r.visible = true; r.position.set(at[0], at[1] + hop * k * 0.03, at[2]); r.rotation.set(0, rad(f), 0); r.scale.set(k * sx, k, k);
  const br = sin(T * (sleep ? 2.2 : 6.5)) * 0.012;
  Hm.body.scale.set(1 + br, 1 - br * 0.6, 1 + br * 0.4);
  Hm.head.rotation.set(rad(-look[1] + 6 * sleep + 4 * cry), rad(look[0] + 3 * sin(T * 0.9)), rad(4 * sin(T * 1.3) * (1 - sleep)));
  const blink = (T * 0.8 + 0.37) % 2.9 < 0.1 ? 0.1 : 1, eyeY = sleep > 0.5 ? 0.12 : cry > 0.5 ? 0.35 : happy > 0.5 ? 0.45 : blink;
  for (const e of Hm.eyes) e.scale.set(1, eyeY, 1);
  const ch = 1 + 0.25 * puff + 0.06 * chew * abs(sin(T * 14));
  for (const c of Hm.cheeks) c.scale.setScalar(ch);
  Hm.nose.position.y = Hm.nose.userData.y ??= Hm.nose.position.y; Hm.nose.rotation.x = 0.15 * sin(T * (sleep ? 3 : 18)) * (1 - sleep * 0.7);
  Hm.jaw.rotation.x = 0.25 * chew * abs(sin(T * 14)) + 0.5 * cry * (0.6 + 0.4 * sin(T * 7)) + 0.25 * happy;
  for (const [i, e] of Hm.ears.entries()) e.rotation.z = (i ? -1 : 1) * (0.15 * sin(T * 3 + i) - 0.4 * cry);
  Hm.tail.rotation.y = 0.4 * sin(T * 6) * (1 - sleep);
}
function catNodes(cat) { const n = k => cat.getObjectByName(k);
  return { root: cat, body: n('CatBody'), head: n('CatHead'), tail: n('CatTail'), legs: ['CatLegFL', 'CatLegFR', 'CatLegBL', 'CatLegBR'].map(n), eyeW: [n('CatEyeWhiteL'), n('CatEyeWhiteR')] }; }
function pupNodes(root) { const n = k => root.getObjectByName(k);
  return { root, body: n('PuppyBody'), head: n('PuppyHead'), jaw: n('PuppyJaw'), tongue: n('PuppyTongue'), earL: n('PuppyEarL'), earR: n('PuppyEarR'),
    eyes: [n('PuppyEyeL'), n('PuppyEyeR')], tail: n('PuppyTail'), legs: { FL: n('PuppyLegFL'), FR: n('PuppyLegFR'), BL: n('PuppyLegBL'), BR: n('PuppyLegBR') } }; }

// ---- code-built glue props
function prim(s, kind, args, o) { const m = s.prim(kind, args, o); s.rest.set(m, { p: m.position.clone(), q: m.quaternion.clone(), s: m.scale.clone(), v: true }); return m; }
function group(s, pos = [0, 0, 0]) { return prim(s, 'group', [], { pos }); }

export function setup(s) {
  const T3 = s.THREE;
  s.hm = hamsterNodes(s.lib.ham);
  s.fishR = s.lib.fish; s.fishTail = s.lib.fish.getObjectByName('FishTail');
  s.turt = s.lib.turtle; s.turtN = { head: s.turt.getObjectByName('TurtleHead'), legs: ['FL', 'FR', 'BL', 'BR'].map(x => s.turt.getObjectByName('TurtleLeg' + x)) };
  s.catN = catNodes(s.lib.cat);
  s.pupN = pupNodes(s.lib.pup);
  // vehicles: only the red car, as a convertible
  const V = s.lib.veh; s.car = V.getObjectByName('Car');
  for (const n of ['Van', 'Bus', 'Bicycle', 'Scooter', 'IceCreamCart']) { const o = V.getObjectByName(n); if (o) o.visible = false; }
  s.car.traverse(o => { if (/Cabin|Windscreen|RearGlass|SideGlass/.test(o.name)) o.visible = false; });
  s.carWheels = ['FL', 'FR', 'BL', 'BR'].map(x => V.getObjectByName('CarWheel' + x)).filter(Boolean);
  // pack: the dog (L01) and the party balloons
  const K = s.lib.pack; for (const c of [...K.children]) c.visible = false;
  s.dog = K.getObjectByName('DogRoot'); s.dogTail = K.getObjectByName('DogTail'); s.balloons = K.getObjectByName('BalloonsRoot');
  // the swimming pool (park)
  s.pool = group(s, [POOL[0], 0, POOL[1]]);
  for (const [w, d, x, z] of [[4.6, 0.16, 0, -1.42], [4.6, 0.16, 0, 1.42], [0.16, 3.0, -2.22, 0], [0.16, 3.0, 2.22, 0]]) prim(s, 'box', [w, 0.62, d], { color: '#f4f6fa', rough: 0.6, parent: s.pool, pos: [x, 0.31, z] });
  s.water = prim(s, 'box', [4.3, 0.04, 2.7], { color: '#4fb3e8', rough: 0.08, metal: 0.1, parent: s.pool, pos: [0, 0.45, 0] });
  for (const sx of [-1, 1]) prim(s, 'box', [0.06, 0.9, 0.06], { color: '#c9ced8', rough: 0.3, metal: 0.7, parent: s.pool, pos: [sx * 0.35 - 1.6, 0.75, -1.5] });   // ladder rails
  s.fishBubbles = []; for (let i = 0; i < 6; i++) s.fishBubbles.push(prim(s, 'sphere', [0.05], { color: '#e8f7ff', rough: 0.1, parent: s.pool, pos: [0, 0.6, 0] }));
  // the vet's ladder + flashlight
  s.ladder = group(s, [LADDER[0], 0, LADDER[1]]);
  for (const sz of [-1, 1]) prim(s, 'box', [0.06, 2.3, 0.06], { color: '#c98d4a', rough: 0.8, parent: s.ladder, pos: [0.25, 1.1, sz * 0.24], rot: [0, 0, 0.12] });
  for (let i = 0; i < 6; i++) prim(s, 'box', [0.05, 0.04, 0.5], { color: '#b77c3c', rough: 0.8, parent: s.ladder, pos: [0.25 - 0.12 * (0.2 + i * 0.36) / 1.1 * 1.0, 0.2 + i * 0.36, 0] });
  s.torch = prim(s, 'cyl', [0.025, 0.03, 0.16], { color: '#ffd54a', rough: 0.4 }); s.vet.hold('torch', s.torch, true, 'R'); s.torch.position.set(0, -0.36, 0.06); s.torch.rotation.set(PI / 2, 0, 0);
  s.rest.set(s.torch, { p: s.torch.position.clone(), q: s.torch.quaternion.clone(), s: s.torch.scale.clone(), v: true });
  // the sock (next to the mayor's dog)
  s.sock = group(s, [MDOG[0] - 0.32, 0, MDOG[1] + 0.12]);
  prim(s, 'box', [0.08, 0.05, 0.2], { color: '#e0554f', rough: 0.9, parent: s.sock, pos: [0, 0.025, 0] });
  prim(s, 'box', [0.08, 0.051, 0.1], { color: '#ffffff', rough: 0.9, parent: s.sock, pos: [0, 0.025, 0.14] });
  prim(s, 'box', [0.082, 0.052, 0.03], { color: '#ffffff', rough: 0.9, parent: s.sock, pos: [0, 0.025, -0.04] });
  s.sock.rotation.y = 0.5; s.rest.get(s.sock).q.copy(s.sock.quaternion);
  // the pet-shop counter: a crate under Bean, the treat jar with the mayor's name, a size chart on the back wall
  prim(s, 'box', [0.55, 0.55, 0.45], { color: '#b07a45', rough: 0.85, pos: [SHOP_B[0], 0.275, SHOP_B[1]] });
  s.jar = group(s, JAR);
  prim(s, 'cyl', [0.09, 0.09, 0.2], { color: '#cfe6ee', rough: 0.15, parent: s.jar, pos: [0, 0.1, 0] });
  prim(s, 'cyl', [0.095, 0.095, 0.04], { color: '#e0554f', rough: 0.5, parent: s.jar, pos: [0, 0.22, 0] });
  for (let i = 0; i < 4; i++) prim(s, 'box', [0.09, 0.025, 0.03], { color: '#f3d9a8', rough: 0.8, parent: s.jar, pos: [(i % 2 - 0.5) * 0.06, 0.04 + i * 0.03, (i - 1.5) * 0.02], rot: [0, i, 0] });
  prim(s, 'box', [0.11, 0.06, 0.005], { color: '#ffffff', rough: 0.7, parent: s.jar, pos: [0, 0.11, 0.092] });                 // label
  { const lb = s.label(s.jar, ["MAYOR'S", 'DOG'], { w: 0.105, h: 0.058, bg: '#ffffff', color: '#c0392b', font: 'bold 150px "DejaVu Sans", sans-serif' }); lb.position.set(0, 0.11, 0.0965); }
  { const lb = s.label(s.jar, ['0 SOLD'], { w: 0.14, h: 0.04, bg: '#fff3b0', color: '#2b2b2b', font: 'bold 150px "DejaVu Sans", sans-serif' }); lb.position.set(0, 0.035, 0.2); lb.rotation.x = -0.5; }
  for (let i = 0; i < 5; i++) prim(s, 'sphere', [0.004], { color: '#9a9a9a', rough: 1, parent: s.jar, pos: [-0.07 + i * 0.035, 0.245, 0.03 * (i % 2)] });   // dust
  s.chart = group(s, [-10.6, 1.3, -10.68]);                                                                                          // size chart: 1..12 bars
  prim(s, 'box', [1.5, 0.9, 0.02], { color: '#fff7e6', rough: 0.8, parent: s.chart });
  { const lb = s.label(s.chart, ['PET SIZES'], { w: 1.2, h: 0.16, color: '#5a3a1a', font: 'bold 130px "DejaVu Sans", sans-serif' }); lb.position.set(0, 0.34, 0.013); }
  { const lb = s.label(s.chart, [''], { w: 1.5, h: 0.08, color: '#5a3a1a', draw: (c, cv) => { c.font = 'bold 60px "DejaVu Sans", sans-serif'; ['1', '2', '4', '7', '12', '15', '30', '41'].forEach((t, i) => c.fillText(t, cv.width * (0.5 + (-0.6 + i * 0.17) / 1.5), cv.height / 2 + 4)); } }); lb.position.set(0, -0.42, 0.013); }
  for (let i = 0; i < 8; i++) prim(s, 'box', [0.12, 0.08 + i * 0.085, 0.02], { color: ['#e0554f', '#f2b134', '#7cc36a', '#3d7ea6', '#a8516e', '#e58fa8', '#2e6f68', '#6b4fb0'][i], rough: 0.7, parent: s.chart, pos: [-0.6 + i * 0.17, -0.38 + (0.08 + i * 0.085) / 2, 0.015] });
  s.parrot = group(s, [PARROT[0], 1.08, PARROT[1]]);
  prim(s, 'cyl', [0.015, 0.015, 0.32], { color: '#8a5a32', rough: 0.8, parent: s.parrot, pos: [0, 0.16, 0] });
  prim(s, 'cyl', [0.012, 0.012, 0.3], { color: '#8a5a32', rough: 0.8, parent: s.parrot, pos: [0, 0.32, 0], rot: [0, 0, PI / 2] });
  prim(s, 'cyl', [0.09, 0.09, 0.02], { color: '#6b4428', rough: 0.8, parent: s.parrot, pos: [0, 0.01, 0] });
  s.pBody = group(s, [0, 0.33, 0]); s.parrot.add(s.pBody);
  { const B = s.pBody, add = (k, d, c, pos, rot = [0, 0, 0], sc = null) => { const m = prim(s, k, d, { color: c, rough: 0.55, parent: B, pos, rot }); if (sc) { m.scale.set(...sc); s.rest.get(m).s.set(...sc); } return m; };
    add('sphere', [0.1], '#e0302a', [0, 0.11, 0], [0, 0, 0], [1, 1.35, 0.95]);                 // body
    add('sphere', [0.07], '#f2c14e', [0, 0.06, 0.05], [0, 0, 0], [1, 1.2, 0.7]);                // belly
    s.pHead = group(s, [0, 0.27, 0.01]); B.add(s.pHead);
    prim(s, 'sphere', [0.075], { color: '#e0302a', rough: 0.55, parent: s.pHead });
    for (const x of [-1, 1]) { prim(s, 'sphere', [0.024], { color: '#ffffff', rough: 0.3, parent: s.pHead, pos: [x * 0.042, 0.015, 0.055] }); prim(s, 'sphere', [0.012], { color: '#111111', rough: 0.2, parent: s.pHead, pos: [x * 0.046, 0.016, 0.074] }); }
    prim(s, 'cyl', [0.001, 0.03, 0.07], { color: '#f2b134', rough: 0.4, parent: s.pHead, pos: [0, -0.015, 0.09], rot: [PI / 2 + 0.5, 0, 0] });   // beak
    prim(s, 'box', [0.02, 0.06, 0.03], { color: '#3d7ea6', rough: 0.6, parent: s.pHead, pos: [0, 0.08, -0.01], rot: [-0.3, 0, 0] });       // crest
    s.pWings = [-1, 1].map(x => { const w = group(s, [x * 0.085, 0.2, 0]); B.add(w); prim(s, 'box', [0.03, 0.17, 0.12], { color: '#3d7ea6', rough: 0.6, parent: w, pos: [0, -0.085, 0] }); prim(s, 'box', [0.032, 0.06, 0.12], { color: '#7cc36a', rough: 0.6, parent: w, pos: [0, -0.03, 0] }); return w; });
    add('box', [0.06, 0.22, 0.025], '#3d7ea6', [0, -0.07, -0.08], [-0.35, 0, 0]);             // tail
    for (const x of [-1, 1]) add('box', [0.03, 0.02, 0.05], '#555555', [x * 0.035, -0.01, 0.01]); }
  s.parrot.scale.setScalar(1.25); s.rest.get(s.parrot).s.setScalar(1.25);
  s.apron = prim(s, 'box', [0.2, 0.24, 0.02], { color: '#3f8f86', rough: 0.8, parent: s.bean.torso, pos: [0, -0.02, 0.105] });
  // Dottie's house: garden table + teacup, seeds, bubble bath, bouncy castle, party hat
  s.table = group(s, [TABLE[0], 0, TABLE[1]]);
  prim(s, 'cyl', [0.24, 0.24, 0.04], { color: '#ffffff', rough: 0.5, parent: s.table, pos: [0, 0.45, 0] });
  prim(s, 'cyl', [0.03, 0.03, 0.45], { color: '#dcdcdc', rough: 0.4, metal: 0.5, parent: s.table, pos: [0, 0.225, 0] });
  s.cup = group(s, [TABLE[0], 0.47, TABLE[1]]);
  prim(s, 'cyl', [0.055, 0.04, 0.06], { color: '#f6c6d8', rough: 0.35, parent: s.cup, pos: [0, 0.03, 0] });
  prim(s, 'cyl', [0.08, 0.08, 0.008], { color: '#ffffff', rough: 0.35, parent: s.cup, pos: [0, 0.004, 0] });
  { const h = new T3.Mesh(new T3.TorusGeometry(0.02, 0.006, 6, 12), new T3.MeshStandardMaterial({ color: '#f6c6d8', roughness: 0.35 })); h.position.set(0.062, 0.035, 0); s.cup.add(h); }
  s.seed = prim(s, 'sphere', [0.012], { color: '#3a3226', rough: 0.6 }); s.dottie.hold('seed', s.seed, true, 'R'); s.seed.position.set(0, -0.36, 0.04); s.seed.scale.set(1, 1.6, 0.8);
  s.rest.set(s.seed, { p: s.seed.position.clone(), q: s.seed.quaternion.clone(), s: s.seed.scale.clone(), v: true });
  s.bubbles = []; for (let i = 0; i < 16; i++) s.bubbles.push(prim(s, 'sphere', [0.04 + (i % 4) * 0.02], { color: '#f2fbff', rough: 0.05, pos: [0, 0, 0] }));
  s.castle = group(s, [HOUSE_X + 2.5, 0, HZ + 0.5]);
  prim(s, 'box', [1.8, 0.35, 1.5], { color: '#3d7ea6', rough: 0.6, parent: s.castle, pos: [0, 0.175, 0] });
  for (const [x, z] of [[-0.8, -0.65], [0.8, -0.65], [-0.8, 0.65], [0.8, 0.65]]) { prim(s, 'cyl', [0.17, 0.2, 1.4], { color: '#e0554f', rough: 0.6, parent: s.castle, pos: [x, 0.7, z] }); prim(s, 'cyl', [0.001, 0.22, 0.35], { color: '#f2b134', rough: 0.6, parent: s.castle, pos: [x, 1.57, z] }); }
  for (const z of [-0.7, 0.7]) prim(s, 'box', [1.4, 0.6, 0.15], { color: '#f2b134', rough: 0.6, parent: s.castle, pos: [0, 0.65, z] });
  s.hat = group(s); s.hm.head.add(s.hat); s.hat.position.set(0, 0.034, 0.0);
  prim(s, 'cyl', [0.0005, 0.014, 0.04], { color: '#e58fa8', rough: 0.6, parent: s.hat, pos: [0, 0.02, 0] }); prim(s, 'sphere', [0.006], { color: '#f2b134', rough: 0.6, parent: s.hat, pos: [0, 0.042, 0] });
  // tears: big drops (Nugget) and small ones (Dottie), plus splash puddles
  s.tears = []; for (let i = 0; i < 10; i++) s.tears.push(prim(s, 'sphere', [1], { color: '#7cc8f2', rough: 0.05, metal: 0.1, pos: [0, -5, 0] }));
  s.tearPud = prim(s, 'cyl', [1, 1, 0.01], { color: '#8fd0f5', rough: 0.05, pos: [0, 0.01, 0] });
  // card for the mayor
  s.cardD = prim(s, 'box', [0.12, 0.16, 0.01], { color: '#ff8fb3', rough: 0.6 }); s.dottie.hold('card', s.cardD, true, 'R'); s.cardD.position.set(0, -0.37, 0.06); s.cardD.rotation.set(0.3, 0, 0);
  s.cardM = prim(s, 'box', [0.12, 0.16, 0.01], { color: '#ff8fb3', rough: 0.6 }); s.mayor.hold('card', s.cardM, true, 'R'); s.cardM.position.set(0, -0.4, 0.07); s.cardM.rotation.set(0.5, 0, 0);
  for (const o of [s.cardD, s.cardM]) s.rest.set(o, { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), v: true });
  s.mayorS = s.mayor.group.scale.x;
}

// which place a time is in (by beat)
const PLACE = { rule: 'rule', pool: 'pool', vet: 'vet', sock: 'steps', shop: 'shop', never: 'shop', dottie: 'house', wish: 'house', cute: 'house', grow: 'house', friday: 'roof',
  drive: 'drive', ban: 'drive', cry: 'cry', rehook: 'steps', hide: 'hall', mean: 'street', hit: 'hit', kind: 'steps', pets: 'street', ran: 'square', forme: 'square', patted: 'square',
  goodboy: 'square', sizes: 'square', welcome: 'square', friends: 'park', echo: 'park' };

// ---- per-frame
export function base(s, c) {
  const T = c.T, tm = x => c.tm(x), id = c.id, pl = PLACE[id];
  const on = (a, b) => T >= tm(a) && T < tm(b);
  // everything off by default; each place switches on what it needs
  for (const o of [s.parrot, s.hm.root, s.fishR, s.turt, s.lib.cat, s.pupN.root, s.car, s.dog, s.balloons, s.pool, s.ladder, s.sock, s.jar, s.chart, s.table, s.cup, s.castle, s.hat, s.tearPud, s.seed, s.apron, s.torch, s.cardD, s.cardM, ...s.bubbles, ...s.tears, ...s.fishBubbles]) o.visible = false;
  s.pool.visible = s.ladder.visible = false;
  for (const n of ['lee', 'vet', 'joe', ...CROWD]) s[n].group.visible = false;
  s.mayor.group.scale.setScalar(s.mayorS);
  s.jar.visible = s.chart.visible = true;                         // they live in the shop (only seen there)
  const sunAt = [...({ rule: [10, 0, -3.7], pool: [36, 0, 9], vet: [-5, 0, -15], steps: [0.5, 0, -18], shop: [-10, 0, -8.5], house: [HOUSE_X + 0.5, 0, 3.6], roof: [HOUSE_X, 0, 5],
    drive: [HOUSE_X - 2, 0, -1], cry: [HOUSE_X + 1.5, 0, 2.5], hall: [-1, 0, -18], street: [-2, 0, 0], hit: [-3, 0, -2], square: [0.5, 0, -16], park: [35, 0, 12] }[pl] ?? [0, 0, 0])];
  if (id === 'hit' && T >= tm('w:hit:size-0.12')) { const inShop = on('w:hit:size-0.12', 'w:hit:socksized-0.12') || on('w:hit:treats-0.12', 'w:hit:nobody-0.12'); sunAt.splice(0, 3, ...(inShop ? [-10, 0, -8.5] : [0.5, 0, -17])); }
  s.aimTownSun?.(sunAt);

  // ---------------- L01: the dog grows (Main Street by the bakery)
  if (id === 'rule') {
    const k = grow(T, tm, [[0, 1], ['w:rule:grows-0.05', 1.45], ['w:rule:time#2', 2.0]]);
    s.dog.visible = true; s.dog.position.set(9.6, 0, -3.85); s.dog.rotation.set(0, rad(25), 0); s.dog.scale.setScalar(k);
    if (s.dogTail) s.dogTail.rotation.y = 0.7 * sin(T * 16);
    const kid = s.kid; kid.group.visible = true; kid.at(10.05, -4.2, -25);
    const pat = (t0) => { const u = T - tm(t0); return u > -0.5 && u < 0.3 ? 1 : 0; };
    const patting = Math.max(pat('w:rule:kind'), pat('w:rule:time#2'), T < 0.6 ? 1 : 0);
    kid.pose({ armR: [62 + 16 * sin(T * 11) * patting, 8, 0], elbowR: 25, armL: [-6, 20, 0], elbowL: 25, torso: [22 * patting + 6, 0, 0], head: [-16, 0, 0], kneeL: 25 * patting, kneeR: 25 * patting })
      .expr(T > tm('w:rule:grows') ? { eyes: 'wide', brows: 'raised', mouth: 'o' } : { eyes: 'happy', brows: 'raised', mouth: 'smile' });
    life.stroll(s.jogger, T, [[2, -4.3], [20, -4.3]], { speed: 2.2, offset: 0.4 }); s.jogger.group.visible = true;
    s.florist.group.visible = true; s.florist.at(12.4, -4.4, -120); life.idle(s.florist, T, { look: [9.6, 0.5, -3.75], attention: 0.9 });
  }
  // ---------------- L02: the goldfish in the swimming pool (park)
  if (id === 'pool') {
    s.pool.visible = true; s.water.visible = true;
    const a = T * 0.8, fx = cos(a) * 1.15, fz = sin(a) * 0.55;
    s.fishR.visible = true; s.fishR.position.set(POOL[0] + fx, 0.4, POOL[1] + fz); s.fishR.rotation.set(0, -a + PI, 0); s.fishR.scale.setScalar(13);
    if (s.fishTail) s.fishTail.rotation.y = 0.5 * sin(T * 10);
    s.fishBubbles.forEach((b, i) => { const u = (T * 0.9 + i / 6) % 1; b.visible = true; b.position.set(fx + 0.3 * sin(i * 2.1), 0.55 + u * 0.5, fz + 0.2 * cos(i * 1.7)); b.scale.setScalar(1 - u); });
    s.lee.group.visible = true; s.lee.at(POOL[0] + 0.15, POOL[1] - 1.85, 0);
    life.idle(s.lee, T, {}); life.lookAt(s.lee, [s.fishR.position.x, 0.6, s.fishR.position.z], 1);
    const kiss = on('w:pool:kissed-0.2', 'w:pool:year');
    s.lee.pose({ torso: [kiss ? 22 : 8, 0, 0], armR: [kiss ? 70 : 20, 10, 0], elbowR: kiss ? 100 : 40 }).expr(kiss ? { eyes: 'closed', brows: 'raised', mouth: 'o' } : { eyes: 'happy', brows: 'raised', mouth: 'smile' });
  }
  // ---------------- L03: the vet on a ladder, the giant cat
  if (id === 'vet') {
    s.ladder.visible = true;
    const cat = s.lib.cat, N = s.catN; cat.visible = true; cat.position.set(CATP[0], 0, CATP[1]); cat.rotation.set(0, rad(90), 0); cat.scale.setScalar(4.6);
    N.body.position.y = (N.body.userData.y ??= N.body.position.y) + sin(T * 2.5) * 0.004;
    N.head.rotation.set(rad(-14 + 4 * sin(T * 1.2)), rad(-10), 0); if (N.tail) N.tail.rotation.set(rad(-10), rad(25 * sin(T * 2)), 0);
    const open = on('w:vet:teeth-0.2', 'e:vet+0.5'); for (const w of N.eyeW) w?.scale.set(1, open ? 0.45 : 1, 1);
    const v = s.vet; v.group.visible = true; v.at(LADDER[0] - 0.22, LADDER[1], -90, 0.72); s.torch.visible = true;
    v.pose({ legL: 20, legR: -5, kneeL: 30, armR: [75, 10, 0], elbowR: 15, armL: [60, -10, 0], elbowL: 40, torso: [8, 0, 0], head: [12, 0, 0] }).expr({ eyes: 'wide', brows: 'raised', mouth: 'o' });
  }
  // ---------------- the mayor's dog (steps, square)
  const dogK = grow(T, tm, [[0, 0.3], ['w:sizes:two', 0.5], ['w:sizes:five', 0.95], ['w:sizes:twenty', 3.0]]);
  if (on('b:sock', 'e:sock') || on('b:rehook', 'e:rehook') || on('w:hit:socksized-0.12', 'e:kind') || on('w:ran:we-0.1', 'e:welcome')) {
    s.sock.visible = dogK < 0.4;
    const ham = id === 'sizes' || id === 'welcome';
    const sat0 = pl === 'square' && T < tm('w:patted:patted') ? 1 : 0;
    const pet = on('w:patted:patted-0.2', 'w:sizes:two');
    let dAt = [MDOG[0] + (dogK - 0.3) * 0.55, 0, MDOG[1] - (dogK - 0.3) * 0.2], dF = dogK > 1.5 ? -30 : -15;
    const up0 = tm('w:patted:patted-0.05'), dn0 = tm('w:sizes:two-0.4'), dn1 = tm('w:sizes:two-0.05');
    if (T > up0 - 0.3 && T < dn1) {
      s.scene.updateMatrixWorld(true); const hv = s.mayor.group.getObjectByName('LeftHand').getWorldPosition(new s.THREE.Vector3());
      const inArm = [hv.x + 0.02, hv.y + 0.035, hv.z + 0.01];
      const u = T < up0 ? easeInOut((T - (up0 - 0.3)) / 0.3) : T > dn0 ? 1 - easeInOut((T - dn0) / (dn1 - dn0)) : 1;
      dAt = [lerp(dAt[0], inArm[0], u), lerp(0, inArm[1], u) + (T > dn0 ? 0.12 * sin(PI * (T - dn0) / (dn1 - dn0)) : 0), lerp(dAt[2], inArm[2], u)]; dF = lerp(dF, 180, u);
    }
    animPup(s.pupN, T, { at: dAt, f: dF, k: dogK, sit: pet ? 0.3 : sat0 ? 0.6 : 0.85, wag: pet || ham ? 2.2 : 0.15, tongue: pet || ham ? 1 : 0,
      ears: pet || ham ? 0.9 : 0, excite: pet || ham ? 1 : 0, pitch: pet ? 18 : -8, yaw: pet ? 25 : 0, tilt: pet ? 12 : 0, bark: ham ? Math.max(0, sin(T * 9)) * 0.7 : 0, seed: 4 });
  }
  // ---------------- the pet shop
  if (pl === 'shop' || (id === 'hit' && (on('w:hit:size-0.12', 'w:hit:socksized-0.12') || on('w:hit:treats-0.12', 'w:hit:nobody-0.12')))) {
    s.apron.visible = pl === 'shop';
  }
  if (pl === 'shop' || id === 'hit') {                            // the Parkers' parrot (size FOUR) on its perch, bobbing; flaps on "FOUR"
    s.parrot.visible = true;
    const fl = id === 'shop' && on('w:shop:four-0.15', 'w:shop:four+0.7') ? 1 : 0;
    s.pBody.position.y = 0.33 + 0.012 * abs(sin(T * 4)) + fl * 0.04 * abs(sin(T * 22));
    s.pHead.rotation.set(0.25 * sin(T * 2.6) * (1 - fl), 0.5 * sin(T * 0.9), 0.2 * sin(T * 3.3));
    s.pWings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (0.1 + fl * (0.6 + 0.5 * sin(T * 26))); });
  }
  if (on('w:hit:nobody-0.12', 'e:kind')) {
    [['baker', [[-6, -14.6], [6, -14.2]], 0.9, 0], ['teen', [[5.5, -15.6], [-6, -15.2]], 1.0, 0.3], ['jogger', [[-6.5, -13.6], [7, -13.4]], 2.0, 0.6]].forEach(([n, path, sp, off]) => {
      const ch = s[n]; ch.group.visible = true; life.stroll(ch, T, path, { speed: sp, offset: off }); });
  }
  // ---------------- L05b Grandpa Joe on his turtle
  if (id === 'shop' && T >= tm('w:shop:grandpa-0.08')) {
    const u = T - tm('w:shop:grandpa-0.08'), x = -5.2 + u * 0.55;
    s.turt.visible = true; s.turt.position.set(x, 0, -0.9); s.turt.rotation.set(0, rad(90), 0); s.turt.scale.setScalar(9);
    s.turtN.head.rotation.set(rad(5 * sin(T * 2)), 0, rad(6 * sin(T * 1.5)));
    s.turtN.legs.forEach((l, i) => l && (l.rotation.x = 0.35 * sin(T * 4 + (i % 3 ? PI : 0))));
    const j = s.joe; j.group.visible = true; j.at(x - 0.1, -0.9, 90, 0.5); j.pose({ ...P.sit, armL: [40, 10, 0], elbowL: 40, armR: [140, 20, 0], elbowR: 30, torso: [-4, 0, 0] }).expr(H.grin);
    life.lookAt(j, [-3.6, 1.0, 3.4], 0.7);
  }
  // ---------------- Dottie's house: Nugget grows (teacup -> table -> sidewalk), party, roof
  const hamK = grow(T, tm, [[0, 1], ['w:grow:two', 1.8], ['w:grow:four', 3.4], ['w:grow:seven', 6], ['w:grow:fifteen', 12.5]]);
  if (pl === 'house') {
    s.table.visible = true; s.cup.visible = T < tm('w:grow:two+0.3');
    const onTable = T < tm('w:grow:seven-0.15');
    const hx = TABLE[0] + (onTable ? 0 : 0.35 + (hamK - 6) * 0.03), hz = TABLE[1] + (onTable ? 0 : 0.35 + (hamK - 6) * 0.05);
    const hy = T < tm('w:grow:two') ? 0.475 : onTable ? 0.47 : 0;
    const jumpU = T > tm('w:grow:seven-0.15') && T < tm('w:grow:seven+0.25') ? sin(PI * (T - tm('w:grow:seven-0.15')) / 0.4) * 0.25 : 0;
    hamster(s.hm, T, { at: [hx, hy + jumpU, hz], f: 200, k: hamK, happy: T > tm('b:cute') ? 1 : 0, chew: on('w:grow:seed', 'w:grow:bath') ? 1 : 0, puff: on('w:grow:seed+0.2', 'w:grow:bath') ? 1 : 0, look: [10, 10] });
    s.seed.visible = on('w:grow:seed-0.2', 'w:grow:seed+0.15');
    if (T > tm('w:grow:bath-0.25') && T < tm('w:grow:party')) s.bubbles.forEach((b, i) => { b.visible = true; const a = i * 2.4 + T * 0.7, r = 0.2 + (i % 5) * 0.08;
      b.position.set(hx + 0.15 + abs(cos(a)) * r, (onTable ? 0.47 : 0) + 0.05 + (i % 4) * 0.08 + 0.03 * sin(T * 3 + i), hz + sin(a) * r * 0.7); });
    if (T > tm('w:grow:party-0.1')) { s.castle.visible = true; s.balloons.visible = true; s.balloons.position.set(HOUSE_X + 1.35, 0, HZ + 0.9); s.balloons.scale.setScalar(1.4); s.balloons.rotation.y = 0.2 * sin(T * 1.3); s.hat.visible = true; }
  }
  // ---------------- L11 By Friday: asleep on the roof
  if (id === 'friday' || id === 'drive' || id === 'ban') {
    hamster(s.hm, T, { at: [HOUSE_X + 0.2, 5.3, 6.9], f: 185, k: 50, sleep: id === 'ban' && T > tm('w:ban:house') ? 0 : 1, look: id === 'ban' && T > tm('w:ban:house') ? [0, 12] : [0, 0] });
    s.castle.visible = false;
  }
  // ---------------- L12 the mayor's convertible
  if (id === 'drive' || id === 'ban') {
    s.car.visible = true;
    const g = s.mayor.group.position, x = id === 'drive' ? g.x : HOUSE_X;
    s.car.position.set(id === 'drive' ? x + 0.05 : HOUSE_X + 1.6, 0, -1.15); s.car.rotation.set(0, rad(90), 0);
    for (const w of s.carWheels) w.rotation.x = (id === 'drive' ? x : HOUSE_X + 1.6) / 0.28;
    // townspeople on the far sidewalk who turn away when he waves
    const wv = T > tm('w:drive:nobody-0.3') || id === 'ban';
    [['baker', -3.6, 4.0], ['teen', -2.0, 4.25], ['postie', -0.9, 3.9]].forEach(([n, x0, z0], i) => {
      const ch = s[n]; ch.group.visible = true; ch.at(HOUSE_X + x0, z0, wv ? i * 20 - 20 : 180 - i * 15); life.idle(ch, T, { mood: wv ? 'bored' : 'calm' });
      if (wv) ch.pose({ armL: [-20, 30, 0], elbowL: 100, armR: [-20, 30, 0], elbowR: 100, head: [-6, 0, 0] });
      if (!wv) life.lookAt(ch, [g.x, 1.2, -1.15], 1);
    });
  }
  // ---------------- L14 crying: giant Nugget on the road, bucket tears
  if (id === 'cry') {
    const hx = HOUSE_X + 4.3, hz = 1.2;
    hamster(s.hm, T, { at: [hx, 0, hz], f: -100, k: 38, cry: T > tm('w:cry:nugget#2-0.1') ? 1 : 0.4, look: [-14, -6] });
    s.scene.updateMatrixWorld(true);
    const eyes = s.hm.eyes.map(e => e.getWorldPosition(new s.THREE.Vector3()));
    s.tears.forEach((d, i) => { const e = eyes[i % 2], ph = ((T - tm('b:cry')) * 0.9 + i * 0.21) % 1, fall = ph * ph * 2.6;
      d.visible = T > tm('w:cry:nugget#2'); d.position.set(e.x + (i % 2 ? -0.1 : 0.1), Math.max(0.12, e.y - fall), e.z - 0.15); d.scale.set(0.14, 0.18, 0.14); });
    s.tearPud.visible = T > tm('w:cry:nugget#2+0.3'); const pu = Math.min(1, (T - tm('w:cry:nugget#2+0.3')) / 1.5);
    s.tearPud.position.set(hx - 0.8, 0.012, hz - 1.0); s.tearPud.scale.set(0.3 + 1.6 * Math.max(0, pu), 1, 0.25 + 1.2 * Math.max(0, pu));
  }
  // ---------------- L16 hidden behind the town hall (sticks out both sides)
  if (id === 'hide') hamster(s.hm, T, { at: [0, 0, -34.0], f: 0, k: 58, look: [0, -4], happy: 0 }), s.hm.root.scale.set(250, 172, 80);
  // ---------------- L17-L20 Main Street: Bean vs Nugget
  if (id === 'mean' || (id === 'hit' && T < tm('w:hit:size-0.12'))) {
    const k = grow(T, tm, [[0, 58], ['w:mean:thirty', 70]]);
    hamster(s.hm, T, { at: [2.2, 0, 0.8], f: -80, k, happy: T > tm('w:mean:loved') ? 1 : 0, look: [-6, -10] });
  }
  // ---------------- the square at 4:59 and after: the town waves, the dog grows
  if (pl === 'square' || id === 'ran') {
    const L = s.locs.town, hr = L.obj('ClockTowerHourPivot'), mn = L.obj('ClockTowerMinutePivot');
    const mins = 59 + Math.max(0, T - tm('b:ran')) * 0.15;
    if (hr && mn) { hr.rotation.set(0, 0, -((4 + mins / 60) / 12) * 2 * PI); mn.rotation.set(0, 0, -(mins / 60) * 2 * PI); }
    if (T >= tm('w:ran:we-0.1')) {
      s.cardD.visible = T < tm('w:ran:card+0.35'); s.cardM.visible = T >= tm('w:ran:card+0.35') && T < tm('b:patted');
      const wav = T > tm('w:ran:waved-0.15'), cheer = T > tm('b:welcome');
      const spots = [[-4.6, -13.6], [-3.2, -12.9], [-1.6, -12.5], [-0.2, -12.2], [4.9, -15.8], [5.6, -14.4], [-5.6, -15.2], [5.9, -17.0], [-2.6, -11.4], [-4.2, -11.6], [1.0, -11.5]];
      CROWD.forEach((n, i) => { const ch = s[n], [x, z] = spots[i]; ch.group.visible = true;
        ch.at(x, z, Math.atan2(STEPS[0] - x, STEPS[1] - z) * 180 / PI); life.idle(ch, T + i, { look: [STEPS[0], 1.3, STEPS[1]], attention: 1 });
        const d = i * 0.07;
        if (cheer) ch.pose({ ...P.cheer, armR: [150 + 15 * sin(T * 9 + i), 25, 0] }).expr(H.grin);
        else if (wav && T > tm('w:ran:waved-0.15') + d) ch.pose({ armR: [150, 25, 0], elbowR: 30 + 25 * sin(T * 10 + i), armL: [-6, 20, 0] }).expr(H.happy); });
    }
  }
  // ---------------- L27-L28 the park: best friends
  if (pl === 'park') {
    const hk = grow(T, tm, [[0, 40], ['w:friends:forty', 44]]), dk = grow(T, tm, [[0, 4.0], ['w:friends:fortyone', 4.5]]);
    hamster(s.hm, T, { at: [PARK_H[0], 0, PARK_H[1]], f: 160, k: hk, happy: 1, look: [20, 0] });
    animPup(s.pupN, T, { at: [PARK_D[0], 0, PARK_D[1]], f: -150, k: dk, sit: 0.8, wag: 2, tongue: 1, ears: 0.8, excite: 1, yaw: -20, seed: 4 });
    const mk = grow(T, tm, [[0, 1], ['w:echo:mayor-0.05', 1.35]]); s.mayor.group.scale.setScalar(s.mayorS * mk);
    [['kid2', PARK_H[0] - 0.5, PARK_H[1] - 3.4], ['kid3', PARK_H[0] + 5.6, PARK_H[1] - 4.2], ['florist', PARK_H[0] + 6.2, PARK_H[1] - 2.6], ['jogger', PARK_H[0] - 1.6, PARK_H[1] - 2.0]].forEach(([n, x, z], i) => {
      const ch = s[n]; ch.group.visible = true; ch.at(x, z, i % 2 ? 160 : 200); life.idle(ch, T + i * 3, { look: [PARK_H[0] + 2, 2.5, PARK_H[1]], attention: 0.8, mood: 'happy' });
      if (T > tm('w:echo:mayor')) ch.pose(P.cheer).expr(H.grin); });
  }
}
