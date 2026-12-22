// seat — "When your sister steals your SEAT every single TIME"  (Sister Stories #26; toy family, the cozy room at night, ~37 s)
// Script + staging notes: /mnt/project-files/storytelling/scripts/w1-bean-plan (research/2026-12-22-storytelling/scripts/w1-bean-plan).
// Frame 1: Bean is half out of his spot, still bent, and Dottie is already sliding into it, hip-bumping him away. Two steals in line 1.
// Alone: he lifts the BLUE seat cushion: six pink whoopee cushions in a row (viewer knows, Dottie does not).
// LOOP 1 "Oh no. I'm standing UP." -> she dives in, small toot, smirk -> flat, "That was the COUCH."  "ONE."
// LOOP 2 "It's HAPPY to see me." -> medium toot. "TWO."   Mom in the door: "Who was THAT?" "The COUCH did it!" [REHOOK] "Try AGAIN."
// "Then YOU sit on it!" -> she gives the seat away herself; Mom sits. "Mom. WAIT."
// LOOP 3, THE PICTURE: all six at once. Curtains flat out, lampshade spinning, hair blown back, Duchess slides off asleep, six flat discs land in
// one row on the rug. 1 s of silence. ONE tiny toot. "That was SEVEN." "That was the COUCH."  Cut on the last word -> frame 1.
// Props: the seat has its own colour (blue cushion) so the eye can follow it; Duchess sleeps on the other cushion, so there is only one seat.
// Stage space: x right, y up, z toward the viewer. Facing 0 = toward +z, 90 = toward +x.
import * as cam from '../../web/src/engine/cam.js';
import { POSES } from '../../web/src/engine/tracks.js';
import { animCat } from '../../web/src/engine/quadruped.js';
import { seg, smooth, easeOut, easeIn, lerp, sat, rad } from '../../web/src/engine/util.js';

export const characters = {
  bean:   { scale: 1.0,  skin: '#F7C59A', bend: true },
  dottie: { scale: 1.12, skin: '#F2B890', bend: true },
  mom:    { scale: 1.65, skin: '#EDB48C', bend: true },
};
export const props = [{ name: 'cat', file: 'lib/char_cat.glb' }];

const sin = Math.sin, cos = Math.cos, PI = Math.PI, abs = Math.abs;
const pin = (s, o) => s.rest.set(o, { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), v: o.visible });
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI;

// ---- blocking marks. SEAT = the floor mark in front of the blue cushion; the sitting poses go up (`lift`) and back (`back`) from there.
export const COUCH_DX = -1.01;                         // the room's couch, moved so that the seat is centred under the window
export const SX = -0.05, SEAT = [SX, -1.36], TOP_Y = 0.5;
export const D_NEAR = [-0.78, -1.02], D_RUG = [-0.72, -0.5], D_OUT = [-0.62, -1.1];
export const B_BUMP = [0.46, -1.08], B_LIFT = [0.42, -1.3], B_SIDE = [0.56, -1.06], B_ROW = [0.52, -0.86];
export const MDOOR = [-2.05, 1.05], M_STAND = [SX, -1.3];
export const ROW_Z = -0.62, ROW_DX = 0.165;            // where the six discs land

// ---- beats: timing, lines, sound, music. The action lives in scene.tracks + base().
const B = (id, o) => ({ id, ...o });
const TOOT = n => `audio/sfx/toot_${n}.mp3`;
export const beats = [
  B('hook', { line: 'L01', pad: [0.0, 0.06], music: 'sneak', sfx: [{ at: 0.02, name: 'whoosh', gain: 0.4 }, { at: 0.2, name: 'thud', gain: 0.35 }, { at: 'w:steals', name: 'whoosh', gain: 0.35 }, { at: 'w:seat', name: 'thud', gain: 0.35 }] }),
  // alone: six pink discs under his own cushion
  B('hide', { line: 'L02', pad: [0.1, 0.2], sfx: [{ at: 'w:hid', name: 'creak', gain: 0.2 }, ...[0, 1, 2, 3, 4, 5].map(i => ({ at: `w:these+${(0.12 + i * 0.12).toFixed(2)}`, name: 'plink', note: i % 5, gain: 0.3 }))] }),
  // [LOOP 1] bad acting -> her head snaps round
  B('stand', { line: 'L03', pad: [0.3, 0.15], sfx: [{ at: 'w:up', name: 'whoosh', gain: 0.2 }, { at: 'w:up+0.18', name: 'tick', gain: 0.5 }] }),
  B('lost', { line: 'L04', pad: [0.05, 0.0], sfx: [{ at: 0.1, name: 'step', gain: 0.3 }, { at: 0.35, name: 'step', gain: 0.3 }, { at: 0.6, name: 'step', gain: 0.3 }, { at: 'w:lost', name: 'whoosh', gain: 0.3 }, { at: 'w:seat+0.05', name: 'thud', gain: 0.4 }] }),
  B('toot1', { dur: 1.25, music: 'stop', cards: [{ text: 'pfft', at: 0.05, dur: 0.6, x: 44, y: 56, size: 100, rot: -6 }], sfx: [{ at: 0.03, name: 'file', file: TOOT('small'), peak: 0.75, gain: 0.95 }] }),
  B('couch', { line: 'L05', pad: [0.05, 0.25] }),
  B('one', { line: 'L06', pad: [0.05, 0.1], sfx: [{ at: 'w:one', name: 'ding', gain: 0.16 }] }),
  // [LOOP 2] she would rather explain it than leave
  B('happy', { line: 'L07', pad: [0.1, 0.0], music: 'sneak2', sfx: [{ at: 'w:happy', name: 'boing', gain: 0.16 }] }),
  B('toot2', { dur: 1.35, music: 'stop', cards: [{ text: 'PFFFFT', at: 0.05, dur: 0.95, x: 44, y: 56, size: 136, rot: 5 }], sfx: [{ at: 0.03, name: 'file', file: TOOT('medium'), peak: 0.8, gain: 1.0 }] }),
  B('two', { line: 'L08', pad: [0.05, 0.15], sfx: [{ at: 'w:two', name: 'ding', gain: 0.16 }] }),
  B('who', { line: 'L09', pad: [0.4, 0.45], sfx: [{ at: 0.0, name: 'creak', gain: 0.45 }] }),
  // [REHOOK] the one time she tells the truth
  B('did', { line: 'L10', pad: [0.05, 0.12] }),
  B('try', { line: 'L11', pad: [0.2, 0.25] }),
  B('sit', { line: 'L12', pad: [0.05, 0.15], music: 'sneak2', sfx: [{ at: 0.1, name: 'whoosh', gain: 0.25 }, { at: 1.1, name: 'step', gain: 0.35 }, { at: 1.5, name: 'step', gain: 0.35 }] }),
  // [LOOP 3] the seat is free at last, but Mom is on her way down
  B('wait', { line: 'L13', pad: [0.5, 0.1], sfx: [{ at: 0.12, name: 'step', gain: 0.4 }, { at: 0.52, name: 'step', gain: 0.4 }, { at: 0.92, name: 'step', gain: 0.4 }] }),
  B('big', { dur: 3.0, music: 'stop', cards: [{ text: 'PPFFFFFT!', at: 0.2, dur: 1.6, x: 44, y: 68, size: 150, rot: -4 }],
    sfx: [{ at: 0.0, name: 'boom', gain: 0.5 }, { at: 0.02, name: 'file', file: TOOT('big'), peak: 0.95, gain: 1.2 }, ...[0, 1, 2, 3, 4, 5].map(i => ({ at: +(2.36 + i * 0.075).toFixed(3), name: 'pop', gain: 0.3 }))] }),
  B('hush', { dur: 1.1 }),                              // 1 s of nothing at all
  B('tiny', { dur: 1.2, cards: [{ text: 'pft.', at: 0.03, dur: 0.6, x: 44, y: 63, size: 72 }], sfx: [{ at: 0.0, name: 'file', file: TOOT('tiny'), peak: 0.75, gain: 0.95 }] }),
  B('seven', { line: 'L14', pad: [0.05, 0.2] }),
  // last story line; the follow ask is text only. Cut on the last word.
  B('last', { line: 'L15', pad: [0.15, 0.42], cards: [{ style: 'end', text: 'Follow for more!', at: -1.5 }] }),
];

// ---- poses. `back` (metres, read in base) slides the body backwards onto the seat; `lift` raises it.
const sitP = (lift, back, o = {}) => ({ legL: 84, legR: 84, kneeL: 62, kneeR: 62, lift, back, armL: [22, 10, 0], elbowL: 30, armR: [22, 10, 0], elbowR: 30, ...o });
const D_SIT = (o = {}) => sitP(0.235, 0.29, o), B_SIT = (o = {}) => sitP(0.26, 0.29, o), M_SIT = (o = {}) => ({ legL: 86, legR: 86, kneeL: 84, kneeR: 84, lift: 0.105, back: 0.4, armR: [44, -6, 0], elbowR: 66, armL: [30, 4, 0], elbowL: 40, ...o });
const HOP = (P, h = 0.2, d = 0.34) => ({ t }) => ({ ...P, lift: P.lift + h * sin(PI * sat((t + 0.06) / d)) });     // hops up and lands on the seat
const DIVE = D_SIT({ torso: [-14, 0, 0], armL: [70, 40, 0], elbowL: 10, armR: [70, 40, 0], elbowR: 10, legL: 96, legR: 96, kneeL: 20, kneeR: 20 });
const COMFY = D_SIT({ torso: [-10, 0, 0], armL: [-150, -24, 0], elbowL: 100, armR: [-150, -24, 0], elbowR: 100, head: [4, 0, 0] });     // hands behind her head
const PRIM = D_SIT({ torso: [2, 0, 0], armL: [30, -10, 0], elbowL: 50, armR: [30, -10, 0], elbowR: 50 });
const PAT = ({ t }) => D_SIT({ armR: [22 + 10 * sin(t * 11), 26, 0], elbowR: 8, armL: [30, -10, 0], elbowL: 50, head: [4, 0, 6] });
const BOUNCE = ({ t }) => D_SIT({ lift: 0.235 + 0.05 * abs(sin(t * 7.4)), armL: [12, 34, 0], elbowL: 14, armR: [12, 34, 0], elbowR: 14, torso: [-4, 0, 4 * sin(t * 7.4)] });
const RISE = { legL: 40, legR: 30, kneeL: 40, kneeR: 34, lift: 0.0, back: 0.0, torso: [38, 0, 0], head: [22, 0, 0], armL: [-34, 20, 0], elbowL: 20, armR: [-34, 20, 0], elbowR: 20 };     // half out of the seat, still bent
const BUMPED = { torso: [8, 0, 20], armL: [70, 80, 0], elbowL: 14, armR: [30, 100, 0], elbowR: 14, legR: -20, legL: 22, head: [0, 0, -14] };
const FLAIL = ({ t }) => ({ torso: [6, 0, 14 * Math.exp(-t * 3)], armL: [40, 70 + 24 * sin(t * 17), 0], elbowL: 20, armR: [40, 70 - 24 * sin(t * 17), 0], elbowR: 20 });
const LIFTING = { torso: [22, 0, 0], armL: [92, 8, 0], elbowL: 16, armR: [92, 8, 0], elbowR: 16, head: [6, 0, 0] };
const SHH = { torso: [14, 0, 0], armR: [84, -34, 0], elbowR: 104, armL: [70, 10, 0], elbowL: 20, head: [2, 0, 4] };
const DRAMA = ({ t }) => ({ armR: [150, -20, 0], elbowR: 84, armL: [30, 60, 0], elbowL: 16, torso: [-12, 0, 6], head: [12, 0, -8], lift: 0.01 * sin(t * 6) });       // back of the hand to his forehead
const PRESENT = { armL: [70, 56, 0], elbowL: 10, armR: [70, 56, 0], elbowR: 10, torso: [-6, 0, 0] };
const COUNT1 = { armR: [66, -6, 0], elbowR: 92, armL: [-4, 10, 0], elbowL: 16, head: [2, 0, 5] };
const POINT_DN = D_SIT({ armR: [34, -22, 0], elbowR: 6, armL: [34, -22, 0], elbowL: 6, torso: [12, 0, 0], head: [16, 0, 0] });
const POINT_SEAT = { armR: [78, 0, 0], elbowR: 4, armL: [-10, 24, 0], elbowL: 40, torso: [10, 0, 0] };
const FREEZE = D_SIT({ armL: [40, 30, 0], elbowL: 90, armR: [40, 30, 0], elbowR: 90, torso: [-6, 0, 0], lift: 0.25 });
const REACH = { armR: [96, 0, 0], elbowR: 0, armL: [96, 0, 0], elbowL: 0, torso: [24, 0, 0], head: [16, 0, 0], legL: 24, legR: -22 };
const BLOWN = ({ t }) => ({ torso: [-24 + 4 * sin(t * 31), 0, 3 * sin(t * 23)], armL: [-64 + 10 * sin(t * 29), 26, 0], elbowL: 6, armR: [-64 + 10 * sin(t * 26 + 1), 26, 0], elbowR: 6, legL: 26, kneeL: 30, legR: -14, head: [10 + 4 * sin(t * 27), 0, 0] });
const LIMP = { torso: [2, 0, 0], armL: [4, 12, 0], elbowL: 12, armR: [4, 12, 0], elbowR: 12 };
const MUG = { armR: [50, -6, 0], elbowR: 66, armL: [-6, 34, 0], elbowL: 95 };
const MUG_LOW = { armR: [50, -6, 0], elbowR: 66, armL: [-2, 12, 0], elbowL: 18 };
const POINT_ROW = { armL: [76, 6, 0], elbowL: 2, armR: [-4, 14, 0], elbowR: 18, torso: [8, 0, 0], head: [-6, 0, 0] };

// ---- camera helper: stand off a point P at azimuth az (0 = from the viewer's side), h above it
const ON = (P, az, d, { h = 0, fov = 38, focus = null } = {}) => { const r = az * PI / 180; return cam.F([P[0] + sin(r) * d, P[1] + h, P[2] + cos(r) * d], P, { fov, focus: focus ?? P }); };
const D_FACE = [SX, 1.0, -1.6];                        // Dottie's / Bean's face when sitting (track heads use the floor mark)
const M_FACE = [SX, 1.28, -1.7];
const T_BIG = 'b:big';

// ---- 3D effects, one per loop: her doubt, being caught, his panic, the big one, the landing
export const fx = [
  { at: 'b:toot1+0.62', do: 'pop', text: '?', on: 'dottie' },
  { at: 'w:who:who', do: 'pop', text: '!', on: 'dottie' },
  { at: 'w:wait:wait', do: 'speed', on: 'bean' },
  { at: 'b:big+0.04', do: 'impact', on: 'mom' },
];

export const scene = {
  tracks: {
    dottie: [
      { t: 0, at: SEAT, face: 26, pose: DIVE, look: null, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 0.24, face: 6, turn: 0.2 },                       // (she slides in sideways: base)
      { t: 0.36, pose: COMFY, blend: 0.3, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      // steal 2 (another night, another angle): waits behind the arm of the couch, then in
      { t: 'w:hook:always-0.06', at: D_NEAR, snap: true, turn: 0.01, face: 70, look: 'bean', pose: { torso: [16, 0, 0], armL: [30, 20, 0], elbowL: 80, armR: [30, 20, 0], elbowR: 80 }, blend: 0.01, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'w:hook:my#2+0.22', at: SEAT, leave: 'w:hook:steals+0.02', via: [[-0.4, -1.2]], speed: 2.4, face: 0, look: null, swing: 0, pose: HOP(DIVE, 0.16), poseAt: 'w:hook:steals+0.16', blend: 0.2, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'w:hook:seat+0.12', pose: COMFY, blend: 0.25, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:hide-0.01', hide: true },
      // later: minding her own business on the rug, back half turned
      { t: 'b:stand', at: D_RUG, snap: true, turn: 0.01, hide: false, face: -58, look: null, pose: POSES.hips, blend: 0.01, expr: { eyes: 'half', brows: 'neutral', mouth: 'flat' } },
      { t: 'w:stand:up-0.02', face: faceTo(D_RUG, SEAT), turn: 0.16, look: 'bean', expr: { eyes: 'wide', brows: 'raised', mouth: 'grin' } },
      // "Moved your feet" (struts in, right up to him)  "lost your SEAT" (bumps him, lands on "seat")
      { t: 'w:lost:feet', at: [-0.36, -0.98], leave: 'b:lost-0.12', gait: 'run', speed: 1.5, face: faceTo([-0.36, -0.98], B_SIDE), turn: 0.2, look: 'bean', pose: ({ t }) => ({ armR: [48, -10, 0], elbowR: 70 + 20 * sin(t * 12), armL: [-6, 34, 0], elbowL: 95, torso: [6, 0, 8 * sin(t * 9)], head: [0, 0, 8 * sin(t * 9)] }), blend: 0.2, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'w:lost:seat+0.06', at: SEAT, leave: 'w:lost:lost+0.12', speed: 1.4, face: 0, turn: 0.2, look: null, swing: 0, pose: HOP(DIVE, 0.24, 0.42), poseAt: 'w:lost:seat-0.34', blend: 0.26, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'w:lost:seat+0.3', pose: COMFY, blend: 0.22, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      // smirk -> flat
      { t: 'b:toot1+0.1', expr: { eyes: 'wide', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:toot1+0.62', pose: PRIM, blend: 0.35, expr: { eyes: 'open', brows: 'neutral', mouth: 'flat' } },
      { t: 'b:couch+0.1', look: 'bean', pose: PAT, blend: 0.25, expr: { eyes: 'half', brows: 'raised', mouth: 'flat' } },
      { t: 'b:one', pose: PRIM, look: null, blend: 0.3, expr: { eyes: 'half', brows: 'raised', mouth: 'smile' } },
      { t: 'b:happy+0.04', pose: BOUNCE, look: null, blend: 0.2, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'b:toot2+0.06', pose: D_SIT({ lift: 0.27, torso: [-4, 0, 0], armL: [16, 40, 0], elbowL: 8, armR: [16, 40, 0], elbowR: 8, head: [6, 0, 0] }), blend: 0.12, expr: { eyes: 'shock', brows: 'raised', mouth: 'grin' } },
      { t: 'b:toot2+0.95', pose: PRIM, blend: 0.3, expr: { eyes: 'open', brows: 'neutral', mouth: 'flat' } },
      // Mom: freeze
      { t: 'w:who:who-0.2', look: MDOOR.concat(0).length ? [MDOOR[0], 1.25, MDOOR[1]] : null, face: -14, turn: 0.2, pose: FREEZE, blend: 0.12, expr: { eyes: 'shock', brows: 'raised', mouth: 'teeth', sweat: true } },
      { t: 'b:did', face: 0, pose: POINT_DN, blend: 0.16, look: null, expr: { eyes: 'wide', brows: 'worried', mouth: 'o', sweat: true } },
      { t: 'e:did', pose: PRIM, blend: 0.3, look: [MDOOR[0], 1.25, MDOOR[1]], expr: { eyes: 'wide', brows: 'worried', mouth: 'smile', sweat: true } },
      // jumps off and points at the empty seat
      { t: 'b:sit+0.42', at: D_OUT, leave: 'b:sit-0.02', speed: 1.8, face: faceTo(D_OUT, [SX, -1.7]), turn: 0.2, look: 'mom', pose: POINT_SEAT, poseAt: 'b:sit', blend: 0.26, expr: { eyes: 'angry', brows: 'angry', mouth: 'scream' } },
      { t: 'b:wait', look: 'mom', pose: POSES.hips, blend: 0.3, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'b:big+0.02', at: [D_OUT[0] - 0.1, D_OUT[1] + 0.06], leave: 'b:big', look: null, face: faceTo(D_OUT, M_STAND), pose: BLOWN, blend: 0.12, swing: 0, expr: { eyes: 'wince', brows: 'worried', mouth: 'wobble' } },
      { t: 'b:big+2.35', pose: LIMP, blend: 0.4, expr: { eyes: 'shock', brows: 'raised', mouth: 'flat' } },
      { t: 'b:tiny+0.12', look: [SX, 0.5, -1.7], expr: { eyes: 'shock', brows: 'raised', mouth: 'o' } },
      { t: 'b:seven+0.2', look: 'mom', expr: { eyes: 'wide', brows: 'raised', mouth: 'flat' } },
    ],
    bean: [
      { t: 0, at: [0.12, -1.24], face: 38, pose: RISE, look: null, expr: { eyes: 'wide', brows: 'raised', mouth: 'o' } },
      { t: 0.34, at: B_BUMP, leave: 0.02, face: 50, pose: BUMPED, blend: 0.18, swing: 0, expr: { eyes: 'shock', brows: 'worried', mouth: 'scream' } },
      { t: 0.44, face: faceTo(B_BUMP, SEAT) + 30, turn: 0.3, look: 'dottie', pose: FLAIL, blend: 0.25, expr: { eyes: 'angry', brows: 'angry', mouth: 'frown' } },
      // steal 2: sitting, gets up for one second
      { t: 'w:hook:always-0.06', at: SEAT, snap: true, turn: 0.01, face: 10, look: null, pose: B_SIT(), blend: 0.01, expr: { eyes: 'open', brows: 'neutral', mouth: 'smile' } },
      { t: 'w:hook:always+0.2', pose: B_SIT({ back: -0.1, lift: 0.24, legL: 66, legR: 66, kneeL: 46, kneeR: 46, torso: [26, 0, 0], head: [-12, 0, 0] }), blend: 0.14 },      // off the edge first (legs clear of the cushion)
      { t: 'w:hook:steals+0.16', at: [0.1, -1.18], leave: 'w:hook:always+0.24', speed: 1.4, face: 36, pose: RISE, poseAt: 'w:hook:always+0.34', blend: 0.2, swing: 0, expr: { eyes: 'open', brows: 'raised', mouth: 'smile' } },
      { t: 'w:hook:my#2+0.3', at: B_BUMP, leave: 'w:hook:my#2+0.02', speed: 2, face: 40, pose: BUMPED, blend: 0.16, swing: 0, expr: { eyes: 'shock', brows: 'worried', mouth: 'o' } },
      { t: 'w:hook:seat', face: 6, turn: 0.25, look: null, pose: { armL: [-4, 12, 0], elbowL: 14, armR: [-4, 12, 0], elbowR: 14, head: [2, 0, 0] }, blend: 0.3, expr: { eyes: 'half', brows: 'angry', mouth: 'frown' } },
      // alone: lifts the cushion, tells us
      { t: 'b:hide', at: B_LIFT, snap: true, turn: 0.01, face: -44, look: null, pose: SHH, blend: 0.01, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'w:hide:hid-0.15', face: faceTo(B_LIFT, [SX, -1.75]) + 10, turn: 0.3, pose: LIFTING, blend: 0.3, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'w:hide:six-0.1', face: -28, turn: 0.3, pose: { ...LIFTING, head: [6, 30, 8] }, blend: 0.25, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      // [LOOP 1] sitting, then the worst acting in the world
      { t: 'b:stand', at: SEAT, snap: true, turn: 0.01, face: 6, look: 'dottie', pose: B_SIT(), blend: 0.01, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'w:stand:oh', look: null, pose: B_SIT({ armR: [150, -20, 0], elbowR: 84, torso: [-6, 0, 0], head: [12, 0, -8] }), blend: 0.2, expr: { eyes: 'wide', brows: 'raised', mouth: 'scream' } },
      { t: 'w:stand:im-0.12', pose: B_SIT({ back: -0.1, lift: 0.24, legL: 70, legR: 70, kneeL: 50, kneeR: 50, armR: [150, -20, 0], elbowR: 84, torso: [4, 0, 0], head: [10, 0, -8] }), blend: 0.26 },      // scoots off the edge first, so his legs never pass through the cushion
      { t: 'w:stand:up', at: [0.2, -1.12], leave: 'w:stand:im-0.05', speed: 0.8, face: 14, pose: DRAMA, poseAt: 'w:stand:im+0.2', blend: 0.3, swing: 0, expr: { eyes: 'closed', brows: 'raised', mouth: 'scream' } },
      { t: 'e:stand', look: 'dottie', pose: DRAMA, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'w:lost:lost', at: B_SIDE, leave: 'w:lost:feet+0.1', speed: 0.9, face: faceTo(B_SIDE, SEAT) + 26, turn: 0.3, look: 'dottie', pose: LIMP, blend: 0.3, expr: { eyes: 'half', brows: 'raised', mouth: 'flat' } },
      { t: 'b:toot1+0.1', expr: { eyes: 'wide', brows: 'raised', mouth: 'puff' } },
      { t: 'b:couch', look: 'dottie', expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      { t: 'b:one', face: 0, turn: 0.2, look: null, pose: COUNT1, blend: 0.2, expr: { eyes: 'half', brows: 'raised', mouth: 'smirk' } },
      { t: 'e:one', face: faceTo(B_SIDE, SEAT) + 26, turn: 0.3, look: 'dottie', pose: LIMP, blend: 0.3, expr: { eyes: 'half', brows: 'raised', mouth: 'flat' } },
      { t: 'b:toot2+0.1', expr: { eyes: 'wide', brows: 'raised', mouth: 'puff' } },
      { t: 'b:two', face: 0, turn: 0.2, look: null, pose: COUNT1, blend: 0.2, expr: { eyes: 'half', brows: 'raised', mouth: 'grin' } },
      { t: 'w:who:who-0.2', face: -40, turn: 0.15, look: [MDOOR[0], 1.25, MDOOR[1]], pose: { armL: [40, 30, 0], elbowL: 90, armR: [40, 30, 0], elbowR: 90, torso: [-6, 0, 0], lift: 0.015 }, blend: 0.12, expr: { eyes: 'shock', brows: 'raised', mouth: 'teeth', sweat: true } },
      { t: 'b:did', look: 'dottie', pose: LIMP, blend: 0.3, expr: { eyes: 'wide', brows: 'raised', mouth: 'flat' } },
      { t: 'b:sit+0.3', look: [SX, 0.5, -1.7], face: -60, turn: 0.3, pose: { armL: [40, 20, 0], elbowL: 80, armR: [40, 20, 0], elbowR: 80 }, blend: 0.3, expr: { eyes: 'happy', brows: 'raised', mouth: 'grin' } },
      { t: 'b:sit+1.35', look: 'mom', face: -50, turn: 0.3, expr: { eyes: 'shock', brows: 'worried', mouth: 'o', sweat: true } },
      { t: 'w:wait:mom', pose: REACH, blend: 0.3, face: faceTo(B_SIDE, M_STAND) + 46, look: [0.1, 1.0, -0.3], expr: { eyes: 'shock', brows: 'worried', mouth: 'scream', sweat: true } },
      { t: 'b:big+0.02', at: [B_SIDE[0] + 0.1, B_SIDE[1] + 0.06], leave: 'b:big', look: null, face: faceTo(B_SIDE, M_STAND), pose: BLOWN, blend: 0.12, swing: 0, expr: { eyes: 'wince', brows: 'worried', mouth: 'wobble' } },
      { t: 'b:big+2.35', pose: LIMP, blend: 0.4, look: [0.1, 0, ROW_Z], expr: { eyes: 'shock', brows: 'raised', mouth: 'flat' } },
      { t: 'b:tiny+0.12', look: [SX, 0.5, -1.7], expr: { eyes: 'shock', brows: 'raised', mouth: 'flat' } },
      { t: 'b:seven-0.1', look: 'mom', face: -84, turn: 0.3, pose: POINT_ROW, blend: 0.3, expr: { eyes: 'wide', brows: 'raised', mouth: 'o' } },
    ],
    mom: [
      { t: 0, at: MDOOR, face: 105, hide: true },
      { t: 'b:who', hide: false, face: 118, look: [SX, 0.95, -1.5], pose: MUG, expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      { t: 'b:did', look: 'dottie', expr: { eyes: 'half', brows: 'skeptic', mouth: 'flat' } },
      { t: 'b:try', expr: { eyes: 'half', brows: 'raised', mouth: 'flat' } },
      { t: 'b:wait+0.75', at: M_STAND, via: [[-1.2, 0.4], [-0.16, -0.55]], leave: 'b:sit+0.25', speed: 1.6, face: 0, turn: 0.35, look: null, swing: 0, pose: MUG_LOW, blend: 0.3, expr: { eyes: 'half', brows: 'raised', mouth: 'flat' } },
      { t: 'w:wait:wait-0.34', pose: M_SIT({ torso: [16, 0, 0], head: [-8, 0, 0] }), blend: 0.62, expr: { eyes: 'half', brows: 'neutral', mouth: 'smile' } },
      { t: 'e:wait-0.08', pose: M_SIT(), blend: 0.2, expr: { eyes: 'half', brows: 'neutral', mouth: 'smile' } },
      { t: 'b:big+0.1', pose: M_SIT(), expr: { eyes: 'open', brows: 'neutral', mouth: 'flat' } },
      { t: 'b:tiny+0.05', expr: { eyes: 'wide', brows: 'raised', mouth: 'flat', look: [0.6, 0.3] } },
      { t: 'b:tiny+0.75', expr: { eyes: 'half', brows: 'neutral', mouth: 'flat' } },
      { t: 'b:last', face: 0, pose: M_SIT({ head: [4, 0, 0] }), blend: 0.3, expr: { eyes: 'half', brows: 'raised', mouth: 'smile' } },
    ],
  },

  camera: [
    // one long take per time of day (a new time = a cut); short cut-ins on top, a new picture about every second
    cam.seg('steals', 0, 'b:hide', cam.take(cam.F([0.24, 0.88, 0.62], [0.04, 0.62, -1.35], { fov: 50, focus: 'dottie' }), [
      { move: 'push', to: cam.F([0.26, 0.86, 0.5], [0.12, 0.64, -1.35], { fov: 50, focus: 'dottie' }), at: 0, dur: 0.8, ease: 'out', subject: ['dottie'] }])),
    cam.insert('w:hook:always-0.06', 0.86, null, { frame: cam.F([-0.42, 0.86, 0.5], [0.0, 0.62, -1.42], { fov: 50, focus: 'bean' }) }),
    cam.insert('w:hook:my#2+0.14', 0.9, null, { frame: cam.F([0.42, 0.95, 0.36], [0.2, 0.72, -1.3], { fov: 50, focus: 'bean' }), to: cam.F([0.42, 0.95, 0.26], [0.2, 0.74, -1.3], { fov: 50, focus: 'bean' }) }),
    // alone
    cam.seg('alone', 'b:hide', 'b:stand', cam.take(cam.F([0.14, 0.95, 0.05], [0.26, 0.62, -1.3], { fov: 44, focus: 'bean' }))),
    cam.insert('w:hide:hid-0.02', 0.38, null, { frame: cam.F([0.08, 1.25, 0.1], [0.12, 0.44, -1.62], { fov: 52, focus: 'bean' }) }),
    cam.insert('w:hide:these+0.06', 1.0, null, { frame: cam.F([SX, 1.42, -0.62], [SX, 0.3, -1.62], { fov: 54, focus: [SX, 0.42, -1.68] }), to: cam.F([SX, 1.34, -0.7], [SX, 0.3, -1.62], { fov: 54, focus: [SX, 0.42, -1.68] }) }),
    // the trap, one evening: everything from here on is one place and one time
    cam.seg('trap', 'b:stand', 'end', cam.take(cam.F([0.02, 1.0, 1.1], [-0.18, 0.6, -1.0], { fov: 50, focus: 'bean' }), [
      { move: 'handover', to: cam.F([0.0, 0.95, 1.0], [0.02, 0.62, -1.2], { fov: 54, focus: 'dottie' }), at: 'b:lost-0.35', dur: 0.8, subject: ['dottie', 'bean'] },
      { move: 'push', to: cam.F([0.2, 0.92, 0.55], [0.22, 0.68, -1.4], { fov: 50, focus: D_FACE }), at: 'b:couch', dur: 1.0, subject: [] },
      { move: 'handover', to: cam.F([0.45, 1.15, 1.75], [-0.18, 0.72, -1.2], { fov: 50, focus: D_FACE }), at: 'b:who', dur: 0.4, subject: [] },
      { move: 'handover', to: cam.F([-0.02, 1.05, 2.2], [-0.03, 0.84, -1.5], { fov: 58, focus: M_FACE }), at: 'b:sit+0.4', dur: 1.2, subject: [] },
      { move: 'push', to: cam.F([-0.02, 1.05, 2.0], [-0.03, 0.82, -1.5], { fov: 58, focus: M_FACE }), at: 'b:hush', dur: 1.1, ease: 'lin', subject: [] },
    ])),
    cam.insert('w:stand:im-0.06', 0.85, null, { frame: cam.F([0.16, 0.98, 0.0], [0.14, 0.72, -1.2], { fov: 46, focus: 'bean' }) }),
    cam.insert('w:stand:up+0.08', 0.55, null, { frame: cam.near('dottie', { dist: 1.25, az: 112, h: 0.08, up: -0.06, fov: 42 }) }),
    cam.insert('w:lost:lost+0.1', 1.0, null, { frame: cam.F([0.16, 0.82, 0.7], [0.12, 0.62, -1.4], { fov: 56, focus: 'dottie' }) }),
    cam.insert('b:toot1', 1.25, null, { frame: ON([SX, 0.92, -1.62], 8, 1.25, { h: 0.02, fov: 44 }), to: ON([SX, 0.95, -1.62], 8, 1.1, { h: 0.02, fov: 44 }) }),
    cam.insert('w:one:one-0.06', 0.82, null, { frame: ON([B_SIDE[0], 0.7, B_SIDE[1]], -6, 0.95, { h: 0.05, fov: 40 }) }),
    cam.insert('b:happy', 1.0, null, { frame: ON([SX, 0.86, -1.55], -22, 1.5, { h: 0.0, fov: 46 }) }),
    cam.insert('b:toot2', 1.35, null, { frame: ON([SX, 0.94, -1.62], 14, 1.2, { h: -0.12, fov: 46 }), to: ON([SX, 0.96, -1.62], 14, 1.08, { h: -0.12, fov: 46 }) }),
    cam.insert('b:two', 0.93, null, { frame: cam.F([0.7, 0.86, 0.1], [0.3, 0.72, -1.25], { fov: 47, focus: 'bean' }) }),
    cam.insert('b:who', 1.0, null, { frame: cam.F([-0.62, 1.12, 0.1], [-1.95, 1.1, 1.02], { fov: 52, focus: 'mom' }) }),
    cam.insert('w:who:that+0.12', 0.68, null, { frame: cam.F([0.02, 0.98, 0.5], [0.22, 0.74, -1.4], { fov: 52, focus: D_FACE }) }),
    cam.insert('b:did', 1.45, null, { frame: ON([SX, 0.88, -1.6], -10, 1.3, { h: 0.1, fov: 46 }), to: ON([SX, 0.88, -1.6], -10, 1.15, { h: 0.1, fov: 46 }) }),
    cam.insert('b:try', 1.45, null, { frame: cam.near('mom', { dist: 1.7, az: 122, h: 0, up: -0.1, fov: 42 }), to: cam.near('mom', { dist: 1.5, az: 122, h: -0.04, up: -0.06, fov: 42 }) }),
    cam.insert('b:wait+0.35', 0.95, null, { frame: ON([B_SIDE[0], 0.68, B_SIDE[1]], -28, 1.2, { h: 0.06, fov: 42 }) }),
    cam.insert('w:wait:wait-0.1', 0.7, null, { frame: cam.F([1.1, 0.72, 0.1], [0.06, 0.72, -1.45], { fov: 50, focus: [SX, 0.8, -1.6] }) }),
    cam.insert('b:big+0.85', 0.42, null, { frame: ON([B_SIDE[0] + 0.12, 0.66, B_SIDE[1] + 0.06], -46, 1.3, { h: 0.0, fov: 42 }) }),
    cam.insert('b:big+1.27', 0.42, null, { frame: ON([D_OUT[0] - 0.12, 0.74, D_OUT[1] + 0.06], 46, 1.4, { h: 0.0, fov: 42 }) }),
    cam.insert('b:tiny', 1.2, null, { frame: cam.F([SX + 0.04, 1.08, 0.12], [SX, 0.96, -1.65], { fov: 46, focus: M_FACE }) }),
    cam.insert('b:seven', 0.95, null, { frame: cam.F([0.02, 1.15, 1.5], [0.17, 0.6, -0.95], { fov: 55, focus: 'bean' }) }),
    cam.insert('w:seven:seven-0.14', 0.9, null, { frame: cam.F([0.0, 1.45, 0.7], [0.0, 0.0, -0.52], { fov: 50, focus: [0, 0.03, ROW_Z] }) }),
    cam.insert('b:last', 2.08, null, { frame: cam.F([0.0, 1.16, 0.72], [0.0, 1.02, -1.55], { fov: 54, focus: M_FACE }), to: cam.F([0.0, 1.16, 0.5], [0.0, 1.04, -1.55], { fov: 54, focus: M_FACE }) }),
  ],
};

// ---- props built in code
const PINK = '#ff2f86', PINK_D = '#c4145c';
// a whoopee cushion: rubber disc + rim + flat nozzle. g.puff scales the belly (1 = full, 0.15 = flat). Origin at the bottom, nozzle toward +z.
function mkDisc(s, parent, r) {
  const g = s.prim('group', [], { parent });
  s.prim('cyl', [r, r * 0.97, 0.008], { color: PINK_D, rough: 0.45, parent: g, pos: [0, 0.006, 0] });
  g.belly = s.prim('sphere', [r * 0.9], { color: PINK, rough: 0.35, parent: g, pos: [0, 0.008, 0] }); g.belly.scale.set(1, 0.28, 1); pin(s, g.belly);
  s.prim('box', [r * 0.52, 0.01, r * 0.6], { color: PINK, rough: 0.4, parent: g, pos: [0, 0.008, r * 1.15] });
  s.prim('box', [r * 0.72, 0.014, r * 0.14], { color: PINK_D, rough: 0.45, parent: g, pos: [0, 0.008, r * 1.45] });
  return g;
}
function mkMug(s, parent, col) {
  const g = s.prim('group', [], { parent });
  s.prim('cyl', [0.042, 0.037, 0.095], { color: col, rough: 0.45, parent: g, pos: [0, 0.047, 0] });
  s.prim('cyl', [0.036, 0.036, 0.004], { color: '#5a2f17', rough: 0.4, parent: g, pos: [0, 0.092, 0] });
  s.prim('cyl', [0.007, 0.007, 0.05], { color: col, rough: 0.45, parent: g, pos: [0.05, 0.048, 0] });
  for (const dy of [-0.024, 0.024]) s.prim('box', [0.018, 0.009, 0.012], { color: col, rough: 0.45, parent: g, pos: [0.042, 0.048 + dy, 0] });
  return g;
}

const COUCH = ['CouchBase', 'CouchBack', 'CouchArm-1', 'CouchArm1', 'CouchCushion-1', 'CouchCushion1', 'ThrowPillow', 'CouchFoot0', 'CouchFoot1', 'CouchFoot2', 'CouchFoot3'];
export function setup(s) {
  const V = s.THREE.Vector3;
  for (const n of COUCH) { const o = s.obj(n); if (o) s.rest.get(o).p.x += COUCH_DX; }
  { const o = s.obj('Rug'); if (o) s.rest.get(o).p.x -= 0.3; }
  // the seat: its own blue cushion, so the eye always finds it
  s.seat = s.obj('CouchCushion-1'); s.seat.material = s.seat.material.clone(); s.seat.material.map = null; s.seat.material.color.set('#3f8fe8'); s.seat.material.needsUpdate = true;
  s.mats.rug.map = null; s.mats.rug.color.set('#8fb8c9'); s.mats.rug.needsUpdate = true;                     // cool rug: the pink discs must pop
  s.curtains = [-13, -12, -11, -10, 10, 11, 12, 13].map(n => ({ o: s.obj('Curtain' + n), side: Math.sign(n), i: abs(n) - 10 })).filter(c => c.o);

  // floor lamp beside the couch, with a striped shade (so you can see it spin)
  const LX = -0.98, LZ = -1.72;
  for (const n of ['LampFoot', 'LampPole']) { const r = s.rest.get(s.obj(n)); r.p.x += LX - 2.12; r.p.z += LZ + 0.95; }
  s.shade = s.prim('group', [], { pos: [LX, 1.4, LZ] });
  s.prim('cyl', [0.13, 0.2, 0.26], { color: '#ffe2ae', emissive: '#ffb45a', ei: 0.3, rough: 0.8, parent: s.shade, cast: false });
  for (let k = 0; k < 8; k++) { const a = k / 8 * 2 * PI, g = s.prim('group', [], { parent: s.shade, rot: [0, a, 0] });
    s.prim('box', [0.05, 0.27, 0.012], { color: '#b3261a', emissive: '#c0301c', ei: 0.3, rough: 0.8, parent: g, pos: [0, 0, 0.167], rot: [-0.262, 0, 0], cast: false });
    s.prim('sphere', [0.018], { color: '#ffd23a', rough: 0.6, parent: g, pos: [0, -0.15, 0.2], cast: false }); }
  s.practical.position.set(LX + 0.1, 1.05, LZ + 0.55);
  for (const [n, o] of s.props) if (/^(Shelf|Book|Toy|Pot|Leaf|Frame|Art)/.test(n)) o.traverse?.(m => { m.castShadow = false; });      // the shelf's shadows made blotches on the rug where the discs land

  // six under the cushion, and the same six in the air / on the rug
  s.six = [0, 1, 2, 3, 4, 5].map(i => { const g = mkDisc(s, s.scene, 0.05); g.position.set(SX + (i - 2.5) * 0.112, 0.402, -1.72); pin(s, g); return g; });
  s.fly = [0, 1, 2, 3, 4, 5].map(i => { const g = mkDisc(s, s.scene, 0.07); g.visible = false; pin(s, g); return g; });
  // toot puffs + wind streaks + dust
  s.puffs = Array.from({ length: 26 }, (_, i) => { const m = s.prim('sphere', [1], { color: i % 3 ? '#ffe3ee' : '#ffffff', emissive: '#ffd9e6', ei: 0.22, rough: 1, cast: false, visible: false }); m.material.transparent = true; m.material.depthWrite = false; m.receiveShadow = false; return m; });
  s.streaks = Array.from({ length: 26 }, () => { const m = s.prim('box', [1, 0.008, 0.008], { color: '#ffffff', emissive: '#ffffff', ei: 0.5, rough: 1, cast: false, visible: false }); m.material.transparent = true; m.material.depthWrite = false; m.receiveShadow = false; return m; });

  // Mom's mug
  s.mug = mkMug(s, s.scene, '#2f8f57'); s.mom.hold('mug', s.mug, false, 'R'); s.mug.position.set(0, -0.255, -0.02); s.mug.rotation.set(PI / 2, PI / 2, 0); s.rest.set(s.mug, { p: s.mug.position.clone(), q: s.mug.quaternion.clone(), s: s.mug.scale.clone(), v: false });

  // Duchess the cat: grey, pink bow, asleep on the other cushion
  s.cat = s.lib.cat; const N = {}; s.cat.traverse(o => { N[o.name] = o; });
  s.catN = { body: N.CatBody, head: N.CatHead, tail: N.CatTail, legs: [N.CatLegFL, N.CatLegFR, N.CatLegBL, N.CatLegBR], eyeW: [N.CatEyeWhiteL, N.CatEyeWhiteR], pupils: [N.CatPupilL, N.CatPupilR] };
  s.cat.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); if (o.material.name === 'catfur') { o.material.map = null; o.material.color.set('#8d93a6'); } if (o.material.name === 'catstripe') o.material.color.set('#6b7084'); } });
  for (const sx of [-1, 1]) { const b = s.prim('cyl', [0.004, 0.034, 0.05], { color: '#ff5fa2', rough: 0.5, parent: N.CatHead, pos: [sx * 0.026, 0.085, 0.03], rot: [0, 0, sx * PI / 2] }); }
  for (const o of [...N.CatTail.children]) o.visible = false;                                              // curled round her while she sleeps
  for (let k = 0; k < 11; k++) { const a = -1.9 + k * 0.2; s.prim('sphere', [0.026 - 0.0008 * k], { color: k > 8 ? '#f4f1ea' : '#8d93a6', rough: 0.8, parent: N.CatBody, pos: [0.15 * cos(a) + 0.02, -0.075, 0.2 * sin(a) + 0.0] }); }
  for (const o of [N.CatEyeWhiteL, N.CatEyeWhiteR, N.CatPupilL, N.CatPupilR]) o.visible = false;             // closed eyes: two dark lines
  for (const sx of [-1, 1]) for (const k of [-1, 1]) s.prim('box', [0.022, 0.007, 0.006], { color: '#2a1d1a', rough: 0.6, parent: N.CatHead, pos: [sx * 0.042 + k * 0.009, 0.012, 0.083], rot: [0, 0, k * 0.35], cast: false });

  // hair that can be blown back
  const hg = (c, n) => c.group.getObjectByName(n);
  s.hairB = ['Tuft0', 'Tuft1', 'Tuft2'].map(n => hg(s.bean, n)).filter(Boolean); s.hairD = [hg(s.dottie, 'Pigtail-1'), hg(s.dottie, 'Pigtail1')].filter(Boolean); s.fringeD = hg(s.dottie, 'Fringe');
  s.V = V; s.tmpQ = new s.THREE.Quaternion(); s.AX = { x: new V(1, 0, 0), y: new V(0, 1, 0), z: new V(0, 0, 1) };
}

// turn an object about a hinge point (world = parent space for the room's own parts), from its rest pose
function hinge(s, o, pivot, axis, ang) {
  const r = s.rest.get(o), q = s.tmpQ.setFromAxisAngle(s.AX[axis], ang), P = new s.V(...pivot);
  o.position.copy(r.p).sub(P).applyQuaternion(q).add(P); o.quaternion.copy(q).multiply(r.q);
}
const rnd = (i, k) => { const x = sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

export function base(s, c) {
  const T = c.T, tm = x => c.tm(x);
  for (const nm of ['Cake', 'CakePlate', 'CakeStandFoot', 'Crumbs', 'BlanketLump', 'BlanketPile', 'ToyBlock0', 'ToyBlock1', 'ToyBlock2', 'ToyBlockTop', 'TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3', 'Nightstand', 'NightstandDrawer', 'NightstandKnob', 'Drawer', 'Knob', 'Clock', 'ClockFace', 'LampShade', 'ThrowPillow']) { const o = s.obj(nm); if (o) o.visible = false; }
  for (let i = 0; i < 8; i++) { const o = s.obj('CakeSlice' + i); if (o) o.visible = false; }
  s.setLights(0.12);
  s.setDoor(easeOut(seg(T, tm('b:who-0.12'), tm('b:who+0.3'))));

  // sitting: slide the body back onto the seat along its own facing (pose.back)
  for (const n of ['bean', 'dottie', 'mom']) { const st = s.tracks.state(n, T), b = st.pose.back || 0; if (b) { const a = rad(st.face * (1 - sat(b / 0.2))); s[n].group.position.x -= sin(a) * b; s[n].group.position.z -= cos(a) * b; } }

  if (T < 0.4) { const k = 1 - easeOut(sat((T + 0.05) / 0.32)); s.dottie.group.position.x -= 0.34 * k; s.dottie.group.rotation.z += 0.16 * k; }      // frame 1: already sliding in, hip first

  // ---- toot envelopes
  const t1 = T - tm('b:toot1+0.03'), t2 = T - tm('b:toot2+0.03'), t3 = T - tm('b:big+0.02'), t4 = T - tm('b:tiny');
  const on = (t, d) => t < 0 || t > d ? 0 : Math.min(1, t / 0.05) * Math.min(1, (d - t) / 0.18);
  const e1 = on(t1, 0.6), e2 = on(t2, 1.15), e3 = on(t3, 2.45), e4 = on(t4, 0.42);
  const wind = e3 * (0.86 + 0.14 * sin(T * 37)), hush = 1 - 0;

  // ---- the seat cushion: lifted by Bean in `hide`, squashed by whoever sits, rattling on every toot
  const up = smooth(seg(T, tm('w:hide:hid'), tm('w:hide:these+0.05'))) * (T < tm('b:stand') ? 1 : 0);
  const alone = T >= tm('b:hide') && T < tm('b:stand');
  if (alone) hinge(s, s.seat, [SX, 0.44, -2.19], 'x', -rad(74) * up);
  const bz = (0.012 * e1 + 0.02 * e2 + 0.035 * e3 + 0.006 * e4) * sin(T * 95);
  if (!alone) { s.seat.scale.y *= 1 + 0.5 * (0.012 * e1 + 0.02 * e2 + 0.05 * e3 + 0.008 * e4) * 10 * abs(sin(T * 60)); s.seat.position.y += 0.012 * (e2 + e3); s.seat.rotation.z += bz; }
  if (e2 > 0) s.dottie.group.position.y += 0.022 * e2 * (0.6 + 0.4 * sin(T * 80));
  if (e1 > 0) s.dottie.group.position.y += 0.01 * e1 * (0.6 + 0.4 * sin(T * 80));
  if (e3 > 0) s.mom.group.position.y += 0.035 * e3 * (0.7 + 0.3 * sin(T * 90));
  if (e4 > 0) s.mom.group.position.y += 0.012 * e4;

  // ---- discs: under the cushion (they wobble one by one as he shows them) ... then all six shoot out and land in one row on the rug
  s.six.forEach((g, i) => { g.visible = alone && up > 0.05; const k = T - tm('w:hide:these') - 0.12 - i * 0.12, w = k > 0 && k < 0.35 ? sin(k / 0.35 * PI) : 0; g.position.y += 0.035 * w; g.scale.multiplyScalar(1 + 0.22 * w); });
  s.fly.forEach((g, i) => {
    const t0 = tm('b:big+0.12') + i * 0.045, t9 = tm('b:big+2.36') + i * 0.075, u = sat((T - t0) / (t9 - t0)); g.visible = T >= t0; if (!g.visible) return;
    const x1 = (i - 2.5) * ROW_DX, x0 = SX + (i - 2.5) * 0.08, a = i * 1.05, out = sin(PI * Math.min(1, u * 1.0));
    // out in front of the seat, whirl round like let-go balloons, then drop into the row
    const wx = sin(T * 5.2 + a * 1.7) * 0.3 * out, wy = 1.05 * out + 0.2 * sin(T * 6.1 + a) * out, wz = 0.24 * sin(T * 4.4 + a * 2) * out;
    g.position.set(lerp(x0, x1, smooth(u)) + wx, 0.45 * (1 - smooth(sat(u * 1.6))) + wy + 0.02 + (u >= 1 ? 0 : 0.01), lerp(-1.42, ROW_Z, easeOut(u)) + wz);
    const spin = (1 - u) * (14 + i * 2); g.rotation.set(sin(T * 9 + a) * 1.1 * out, spin * (i % 2 ? 1 : -1) * (1 - u), cos(T * 8 + a) * 0.9 * out);
    const land = T - t9, sq = land > 0 && land < 0.2 ? sin(land / 0.2 * PI) : 0; g.position.y += 0.03 * sq;
    g.belly.scale.y = lerp(0.3, 0.07, sat(u * 1.05));
  });

  // ---- the room in the wind
  for (const { o, side, i } of s.curtains) { const a = rad(80 + i * 4) * e3 * (0.94 + 0.06 * sin(T * 26 + i * 1.3)) + rad(5) * sin(T * 1.1 + i * 0.5) * 0.15; const r = s.rest.get(o); hinge(s, o, [r.p.x, 2.19, r.p.z], 'z', side * a); }
  s.shade.rotation.y = 34 * easeOut(sat(t3 / 3.1)) * (t3 > 0 ? 1 : 0); s.shade.rotation.z = 0.22 * e3 * sin(T * 13) + 0.1 * e3; s.shade.position.y += 0.05 * e3 * abs(sin(T * 17));
  // hair away from the seat; a small lift on toot 2
  const back = (list, k) => { list.forEach((o, i) => { o.rotation.x -= rad(58) * k; o.position.z -= 0.055 * k; o.position.y += 0.012 * k + 0.012 * k * sin(T * 33 + i); o.scale.z *= 1 + 1.5 * k; }); };
  back(s.hairB, wind);
  s.hairD.forEach((o, i) => { const sd = i ? 1 : -1; o.position.z -= 0.17 * wind; o.position.y += (0.05 + 0.018 * sin(T * 31 + i)) * wind + (0.05 + 0.02 * sin(T * 60)) * e2 + 0.022 * e1; o.position.x -= sd * 0.02 * wind; o.scale.z *= 1 + 1.3 * wind; o.scale.y *= 1 - 0.3 * wind + 0.22 * e2; });
  if (s.fringeD) { s.fringeD.position.y += 0.04 * wind; s.fringeD.rotation.x -= 0.9 * wind; }

  // Duchess: asleep through everything; the big one slides her off the couch and out of frame
  const sl = easeIn(sat((t3 - 0.15) / 1.0)), cx = 0.68 + 1.5 * sl, cy = TOP_Y - 0.075 + 0.3 * sin(PI * sat(sl * 1.1));
  animCat(s.catN, s.cat, T, { at: [cx, cy, -1.8], f: -48, k: 0.98, tail: 0.15, pitch: 18, look: 20 });
  s.catN.body.position.y -= 0.02; s.catN.body.scale.set(1.08, 0.9 + 0.03 * sin(T * 2.2), 1); s.catN.head.position.y = s.catN.headY ??= s.catN.head.position.y; s.catN.head.position.y -= 0.09;
  s.catN.legs.forEach((L, i) => { L.rotation.x = i < 2 ? -1.35 : 1.35; L.position.y = (L.userData.y0 ??= L.position.y) - 0.02; });
  s.cat.visible = sl < 1;

  // Mom's mug: always upright
  s.mom.hold('mug', null, T >= tm('b:who-0.2'));

  // ---- puffs: out from under the front edge of the cushion
  s.puffs.forEach((m, i) => {
    const E = i < 5 ? [t1, 0.6, 0.06, 0.32] : i < 12 ? [t2, 0.7, 0.045, 0.2] : i < 24 ? [t3, 0.8, 0.1, 1.15] : [t4, 0.5, 0.032, 0.14], k0 = i < 5 ? i : i < 12 ? i - 5 : i < 24 ? i - 12 : i - 24, n = i < 5 ? 5 : i < 12 ? 7 : i < 24 ? 12 : 2;
    const rate = i < 5 ? 0.06 : i < 12 ? 0.12 : i < 24 ? 0.15 : 0.08, u = (E[0] - k0 * rate) / E[1]; m.visible = u > 0 && u < 1; if (!m.visible) return;
    const a = n > 1 ? (k0 * 0.618 % 1) * 2 - 1 : 0, e = 1 - (1 - u) ** 2;
    m.position.set(SX + a * (0.22 + E[3] * e * 0.8), 0.44 + E[3] * 0.22 * e + 0.05 * rnd(i, 3), -1.46 + E[3] * 0.55 * e * (1 - 0.5 * abs(a)));
    m.scale.setScalar(E[2] * (0.35 + 0.65 * e)); m.material.opacity = 0.8 * (1 - u) ** 0.8 * (t3 > 0.82 && t3 < 1.67 ? 0 : 1);      // (none in the two close-ups: they would hang in front of the faces)
  });
  // wind streaks: fly outward from the seat to both sides
  s.streaks.forEach((m, i) => {
    const per = 0.36, u = ((T * (1 + 0.3 * rnd(i, 1)) + rnd(i, 2)) % per) / per; m.visible = e3 > 0.1; if (!m.visible) return;
    const sd = i % 2 ? 1 : -1, y = 0.35 + 1.5 * rnd(i, 5), len = 0.22 + 0.3 * rnd(i, 7), el = (y - 0.8) * 0.35;
    m.position.set(SX + sd * (0.35 + 1.25 * u), y + el * u, -1.55 + 0.75 * rnd(i, 9)); m.scale.set(len, 1, 1); m.rotation.set(0, 0, sd * el); m.material.opacity = 0.55 * e3 * sin(PI * u);
  });
}
