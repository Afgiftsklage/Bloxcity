// Render test for voice-free videos: text cards + the shared music library (8.2 s). Not an episode.
// It is the opening of a dropped December gag ("warm in bed, FREEZING on the floor"), kept because it exercises every new piece:
// the full-length premise card, a label, a speech bubble, a pop word, two library cues and a landed ending, plus the new ice effects.
// Pure data + pose functions (no three.js imports) so the same file drives the renderer and tools/retime.mjs.
// Each beat: { id, dur, shots:[camera setups], act(stage, ctx), sfx:[{at,name,gain}], music, cards:[{at,dur,text,style,…}] }
//   ctx: t (s since beat start), u (0..1), dur, T (absolute s)
// Timing: the hook is one bar of the cozy cue (2.667 s at 90 bpm); every beat after it is a multiple of 0.5 s, so each cut lands on a beat of the 120 bpm comedy cue.
import { seg, smooth, easeOut, backOut, lerp, rad, hash } from '../../web/src/engine/util.js';

export const characters = { bean: { scale: 1.0, skin: '#F7C59A' } };

// ---- blocking marks
const BX = -1.78;                                   // centre line of the bed
const SEAT = [-1.34, -0.95], EDGE = -1.1;           // sitting on the bed's right edge / hanging off it
const TOE = [-1.02, -0.9], TOUCH = 0.9;             // where and when (toe beat) the toe meets the floor
const sin = Math.sin, cos = Math.cos, PI = Math.PI, abs = Math.abs;
const tremble = (c, amp = 1) => sin(c.T * 41) * 1.8 * amp;

// ---- code-built props (setup runs once)
function icicle(s, [x, y, z], h, r = 0.022) {
  const m = s.prim('cyl', [r, 0, h], { color: '#d9f3ff', emissive: '#8fd0ff', ei: 0.35, rough: 0.05, pos: [x, y - h / 2, z], cast: false, visible: false });
  return { m, y, h };
}
function penguin(s) {
  const g = s.prim('group', [], { visible: false }); g.rotation.order = 'YXZ';
  const B = '#20232e', W = '#f4f6fa', O = '#ff9a2e';
  s.prim('box', [0.2, 0.26, 0.16], { color: B, rough: 0.5, parent: g, pos: [0, 0.16, 0] });
  s.prim('box', [0.15, 0.2, 0.02], { color: W, rough: 0.6, parent: g, pos: [0, 0.15, 0.075] });
  const head = s.prim('group', [], { parent: g, pos: [0, 0.3, 0] });
  s.prim('box', [0.18, 0.14, 0.15], { color: B, rough: 0.5, parent: head, pos: [0, 0.07, 0] });
  s.prim('box', [0.13, 0.085, 0.02], { color: W, rough: 0.6, parent: head, pos: [0, 0.065, 0.068] });
  for (const sx of [-1, 1]) s.prim('box', [0.026, 0.034, 0.02], { color: '#15161c', rough: 0.3, parent: head, pos: [sx * 0.036, 0.082, 0.074], cast: false });
  s.prim('box', [0.05, 0.03, 0.06], { color: O, rough: 0.5, parent: head, pos: [0, 0.048, 0.1] });
  s.prim('box', [0.215, 0.04, 0.175], { color: '#e33b3b', rough: 0.8, parent: g, pos: [0, 0.295, 0] });                 // scarf
  s.prim('box', [0.045, 0.11, 0.03], { color: '#e33b3b', rough: 0.8, parent: g, pos: [0.06, 0.23, 0.085], rot: [0, 0, 0.12] });
  for (const sx of [-1, 1]) s.prim('box', [0.075, 0.02, 0.11], { color: O, rough: 0.5, parent: g, pos: [sx * 0.052, 0.01, 0.03] });
  const wings = [-1, 1].map(sx => { const w = s.prim('group', [], { parent: g, pos: [sx * 0.112, 0.27, 0] }); s.prim('box', [0.03, 0.18, 0.1], { color: B, rough: 0.5, parent: w, pos: [0, -0.09, 0] }); return w; });
  // the score sign: a stick in the left wing, a white board with a number on each side
  const sign = s.prim('group', [], { parent: g, pos: [0.2, 0.2, 0.04] });
  s.prim('cyl', [0.008, 0.008, 0.26], { color: '#b98a52', rough: 0.7, parent: sign, pos: [0, 0.08, 0] });
  const board = s.prim('group', [], { parent: sign, pos: [0, 0.27, 0] });
  s.prim('box', [0.24, 0.17, 0.012], { color: '#ffffff', rough: 0.6, parent: board });
  const num = (t, z, ry) => { const l = s.label(board, [t], { w: 0.22, h: 0.155, bg: '#ffffff', color: '#16181f', font: 'bold 150px "DejaVu Sans", sans-serif', px: 320 }); l.position.z = z; l.rotation.y = ry; return l; };
  num('1.5', 0.0068, 0); num('10', -0.0068, PI);
  return { g, head, wings, sign, board };
}

export function setup(s) {
  // ---- the ice: one disc that grows from the toe until it covers the floor
  s.ice = s.prim('cyl', [1, 1, 0.012], { color: '#c6e9ff', emissive: '#4f9fe0', ei: 0.16, rough: 0.06, pos: [TOE[0], 0.031, TOE[1]], cast: false, visible: false });
  s.footIce = s.prim('box', [0.15, 0.13, 0.18], { color: '#d6f1ff', emissive: '#7cc4ff', ei: 0.3, rough: 0.04, parent: s.bean.legR, pos: [0, -0.255, 0.02], cast: false, visible: false });
  s.footIce.material.transparent = true; s.footIce.material.opacity = 0.8;
  s.icicles = [];
  for (let k = 0; k < 9; k++) s.icicles.push(icicle(s, [-0.62 + k * 0.145, 0.94, -2.3], 0.1 + 0.11 * hash(k * 3.1)));                        // window sill
  for (let k = 0; k < 7; k++) s.icicles.push(icicle(s, [-1.2, 0.3, -2.1 + k * 0.26], 0.07 + 0.09 * hash(k * 1.7 + 4)));                       // bed frame
  for (let k = 0; k < 6; k++) { const a = k / 6 * 2 * PI; s.icicles.push(icicle(s, [0.25 * cos(a), 2.6, -0.4 + 0.25 * sin(a)], 0.16 + 0.14 * hash(k * 2.9 + 1), 0.03)); }   // ceiling lamp
  for (let k = 0; k < 4; k++) s.icicles.push(icicle(s, [-0.92 - 0.2 + k * 0.13, 0.5, -1.885], 0.06 + 0.05 * hash(k * 5.3)));                  // nightstand
  for (const y of [0.46, 0.92, 1.38]) for (let k = 0; k < 5; k++) s.icicles.push(icicle(s, [2.07, y, 0.25 + k * 0.24], 0.07 + 0.09 * hash(k * 2.1 + y)));   // bookshelf
  for (let k = 0; k < 5; k++) s.icicles.push(icicle(s, [-2.33, 2.0, 0.66 + k * 0.2], 0.1 + 0.1 * hash(k * 1.3 + 9), 0.026));                  // above the door
  for (let k = 0; k < 6; k++) s.icicles.push(icicle(s, [0.55 + k * 0.3, 0.68, -1.47], 0.05 + 0.06 * hash(k * 4.4 + 2)));                      // couch
  s.snow = Array.from({ length: 80 }, () => s.prim('sphere', [0.011], { color: '#ffffff', emissive: '#dff1ff', ei: 0.9, cast: false, visible: false }));
  s.peng = penguin(s);

  s.bedGlow = s.addLight('point', { color: '#ffa850', distance: 3.2, pos: [-1.55, 1.25, -1.45] });      // the warm glow over the bed
}

// ---- per-frame state that depends on how far the story is (a pure function of the beat, so frames can render in any order)
const ORDER = ['cozy', 'toe', 'frozen', 'mom'];
const I = Object.fromEntries(ORDER.map((id, i) => [id, i]));
const mix3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
export function base(s, c) {
  const i = I[c.id], t = c.t;
  for (const n of ['TableTop', 'TableLeg0', 'TableLeg1', 'TableLeg2', 'TableLeg3', 'Cake', 'BlanketLump']) s.obj(n).visible = false;      // a clear rink
  s.setClock('7:00');
  // how frozen the room is: the ice sheet grows from the toe, the light turns cold
  const R = i < I.toe ? 0 : i === I.toe ? 2.3 * easeOut(seg(t, TOUCH, 2.0)) : i === I.frozen ? lerp(2.3, 6.6, easeOut(seg(t, 0, 0.55))) : 6.6;
  const cold = i < I.toe ? 0 : i === I.toe ? 0.55 * smooth(seg(t, TOUCH, 1.8)) : i === I.frozen ? lerp(0.55, 1, seg(t, 0, 0.5)) : 1;
  s.ice.visible = R > 0.01; s.ice.scale.set(Math.max(0.01, R), 1, Math.max(0.01, R));
  s.grade.uniforms.warmth.value = lerp(0.06, -0.03, cold);
  s.hemi.color.setRGB(...mix3([0.39, 0.47, 0.72], [0.56, 0.74, 1.0], cold), 'srgb'); s.hemi.intensity *= 1 + 1.1 * cold;
  s.key.color.setRGB(...mix3([1, 0.75, 0.54], [0.82, 0.9, 1.0], 0.75 * cold), 'srgb'); s.practical.intensity *= 1 - 0.6 * cold; s.rim.intensity *= 1 + 0.5 * cold;
  s.bedGlow.intensity = i === I.cozy ? 2.6 : 1.3;
  // icicles drop in one by one during the "frozen" beat; snow starts with them
  s.icicles.forEach(({ m, y, h }, k) => { const g = i < I.frozen ? 0 : i === I.frozen ? backOut(seg(t, 0.2 + (k % 13) * 0.06, 0.42 + (k % 13) * 0.06)) : 1;
    m.visible = g > 0.01; m.scale.set(1, Math.max(0.01, g), 1); m.position.y = y - h * g / 2; });
  const snowOn = i < I.frozen ? 0 : i === I.frozen ? seg(t, 0.3, 1.1) : 1;
  s.snow.forEach((m, k) => { m.visible = snowOn > hash(k * 7.7); if (!m.visible) return; const sp = 0.22 + 0.2 * hash(k * 3.7);
    m.position.set(-2.3 + 4.6 * hash(k * 1.13) + 0.08 * sin(c.T * 1.3 + k), 2.6 - ((c.T * sp + hash(k * 9.1) * 2.6) % 2.6), -2.3 + 4.6 * hash(k * 2.31 + 5)); });
  // the duvet: a warm lump over Bean at first, flat once he sits on the edge
  const d = s.obj('Duvet'), f = s.obj('DuvetFold');
  if (i === I.cozy) { const br = 1 + 0.035 * sin(c.T * 2.4); d.position.y = 0.625; d.scale.y = 2.6 * br; f.position.y = 0.695; f.position.z = -1.76; f.scale.y = 2.3 * br; }
  s.footIce.visible = (i === I.toe && t > TOUCH + 0.04) || i > I.toe;       // an ice cube on the foot after the toe test
  s.peng.g.visible = false;
}

// ---- helpers
const lie = (ch, x, y, zFeet, yaw = 0, k = 1) => { ch.at(x, zFeet, yaw, y); ch.group.rotation.x = -PI / 2 * k; return ch; };       // on the back, head toward -z at yaw 0
// the penguin: o = { y, pitch (deg, 90 = on its belly), flap (deg, wings out), sign (0..1 raised), flip (0 = "1.5" side, 1 = "10" side), nod }
function peng(s, x, z, yaw, o = {}) {
  const p = s.peng; p.g.visible = true; p.g.scale.setScalar(1.3); p.g.position.set(x, o.y ?? 0, z); p.g.rotation.set(rad(o.pitch ?? 0), rad(yaw), rad(o.roll ?? 0));
  p.wings.forEach((w, k) => { w.rotation.z = (k ? 1 : -1) * rad(o.flap ?? 6); });
  p.head.rotation.set(rad(o.nod ?? 0), rad(o.turn ?? 0), 0);
  const up = o.sign ?? 0; p.sign.visible = up > 0.01; p.sign.scale.setScalar(Math.max(0.01, up)); p.sign.rotation.z = rad(lerp(-70, -8, up));
  p.board.rotation.y = PI * (o.flip ?? 0);
  if (up > 0.01) p.wings[1].rotation.z = rad(lerp(6, 50, up));
}
const HUG = { armL: [62, -28, 0], armR: [62, -28, 0] };

export const beats = [
  // 1 ─ warm, asleep, smiling; the alarm goes off and his eyes open
  { id: 'cozy', dur: 2.667, music: 'cozy', cuts: 2,
    shots: [{ pos: [-1.62, 1.72, -1.3], look: [-1.78, 0.62, -1.9], fov: 36, focus: 'bean', dolly: [0, -0.06, -0.02] }],
    sfx: [{ at: 1.3, name: 'alarm', gain: 0.9 }, { at: 1.95, name: 'alarm', gain: 0.9 }],
    act(s, c) {
      const wake = c.t > 1.42, grump = c.t > 2.0;
      lie(s.bean, BX, 0.64, -1.28).pose({ head: [0, 7 * sin(c.T * 1.6), 3 * sin(c.T * 2.1)], armL: [0, 6, 0], armR: [0, 6, 0], auto: { blink: false, idle: 0.4 } })
        .expr(grump ? { eyes: 'half', brows: 'angry', mouth: 'flat', look: [0.6, 0] } : wake ? { eyes: 'wide', brows: 'raised', mouth: 'o' } : { eyes: 'closed', brows: 'raised', mouth: 'smile', blush: 0.75 });
    } },
  // 2 ─ one toe. The floor freezes from the spot he touched.
  { id: 'toe', dur: 2.0, music: 'sneak',
    shots: [{ pos: [0.9, 0.55, 0.32], look: [-1.14, 0.6, -0.95], fov: 44, focus: 'bean', dolly: [-0.1, 0, -0.06] }],
    sfx: [{ at: 0.3, name: 'squeak', gain: 0.5 }, { at: TOUCH, name: 'freeze', gain: 1 }, { at: TOUCH + 0.02, name: 'clink', gain: 0.8 }, { at: TOUCH + 0.12, name: 'boing', gain: 0.55 }, { at: 1.45, name: 'shiver', gain: 0.8 }],
    act(s, c) {
      const t = c.t, down = seg(t, 0.15, TOUCH), after = t > TOUCH, up = backOut(seg(t, TOUCH + 0.02, TOUCH + 0.32));
      const x = after ? lerp(EDGE, SEAT[0] - 0.03, up) : lerp(SEAT[0], EDGE, smooth(seg(down, 0, 0.65)));
      const y = after ? lerp(0.035, 0.21, up) + 0.16 * sin(seg(t, TOUCH, TOUCH + 0.4) * PI) : lerp(0.21, 0.035, smooth(seg(down, 0.4, 1)));
      const sh = after ? tremble(c, seg(t, TOUCH + 0.3, TOUCH + 0.6)) : 0;
      s.bean.at(x, SEAT[1], 90, y)
        .pose(after ? { legL: lerp(64, 104, up), legR: lerp(4, 96, up), armL: [lerp(-34, 66, up), lerp(14, -26, up), 0], armR: [lerp(-34, 66, up), lerp(14, -26, up), 0], torso: [0, sh, sh * 0.6], head: [lerp(-24, -6, up), 0, 0], auto: { blink: false } }
          : { legL: lerp(88, 64, smooth(seg(down, 0.2, 1))), legR: lerp(88, 4, smooth(seg(down, 0.2, 1))) + 5 * sin(t * 20) * (1 - down), armL: [lerp(10, -34, down), 14, 0], armR: [lerp(10, -34, down), 14, 0], head: [lerp(0, -24, down), 0, 0] })
        .expr(after ? { eyes: 'shock', brows: 'worried', mouth: t < TOUCH + 0.55 ? 'scream' : 'wobble', look: [0, 0.5] } : { eyes: 'wide', brows: 'worried', mouth: 'flat', look: [0, 0.7], sweat: down > 0.5 });
    } },
  // 3 ─ the whole room is a rink: icicles, snow, and a penguin on its belly
  { id: 'frozen', dur: 2.0,
    shots: [{ pos: [1.3, 1.5, 2.1], look: [-0.7, 0.75, -1.0], fov: 56, focus: 'bean', dolly: [-0.06, -0.02, -0.1] }],
    sfx: [{ at: 0, name: 'freeze', gain: 0.7 }, ...[0, 1, 2, 3, 4].map(k => ({ at: 0.25 + k * 0.13, name: 'plink', note: k, gain: 0.6 })), { at: 0.95, name: 'whoosh', gain: 0.6 }, { at: 1.0, name: 'glide', gain: 0.7 }, { at: 1.45, name: 'shiver', gain: 0.6 }],
    cards: [{ at: 0.45, dur: 1.5, text: 'FLOOR: -40°', style: 'label', y: 64 }],
    act(s, c) {
      const look = sin(c.t * 5);
      s.bean.at(SEAT[0] - 0.03, SEAT[1], 62, 0.21).pose({ legL: 104, legR: 96, ...HUG, torso: [0, tremble(c), tremble(c, 0.6)], head: [-4, 30 * look, 0], auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'wobble', look: [0.6 * look, 0.2] });
      const u = seg(c.t, 0.95, 1.95); if (u > 0 && u < 1) peng(s, lerp(2.2, -1.9, u), 0.75 + 0.1 * sin(u * 6), -90, { y: 0.11, pitch: 82, flap: 55 });
    } },
  // 4 ─ a voice from the hallway. Bean: no. The comedy cue's own ending lands on the last frame.
  { id: 'mom', dur: 1.5, music: 'button',
    shots: [{ pos: [0.2, 0.95, -0.2], look: [-1.32, 0.85, -0.95], fov: 44, focus: 'bean' }],
    sfx: [{ at: 0.04, name: 'knock', gain: 0.8 }, { at: 0.2, name: 'knock', gain: 0.8 }, { at: 0.75, name: 'boing', gain: 0.5 }],
    cards: [{ at: 0.05, dur: 1.4, text: 'SCHOOL! NOW!', style: 'bubble', x: 34, y: 27.5, tail: 'left' }, { at: 0.75, dur: 0.75, text: 'NOPE', style: 'pop' }],
    act(s, c) {
      const no = c.t > 0.72, shake = no ? 34 * sin((c.t - 0.72) * 22) * (1 - seg(c.t, 1.2, 1.5)) : 0;
      s.bean.at(SEAT[0] - 0.03, SEAT[1], 78, 0.21).pose({ legL: 104, legR: 96, ...HUG, torso: [0, tremble(c, 0.7), 0], head: [no ? 0 : 6, no ? shake : -38 * smooth(seg(c.t, 0.05, 0.3)), 0], auto: { blink: false } })
        .expr(no ? { eyes: 'closed', brows: 'angry', mouth: 'frown' } : { eyes: 'wide', brows: 'worried', mouth: 'flat', look: [0.8, 0], sweat: true });
    } },
];
