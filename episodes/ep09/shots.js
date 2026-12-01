// EP09 — "In This Town, Your NOSE Glows When You Lie"  (EP01 recipe: toy characters, the cozy room at night, ~41 s, no title card)
// Pure data + pose functions (no three.js imports) so the same file drives the renderer and tools/retime.mjs.
// Each beat: { id, line | dur, shots:[camera setups], act(stage, ctx), sfx:[{at,name,gain}], music }
//   ctx: t (s since beat start), u (0..1), dur, T (absolute s), w('word', nth) -> beat-local time of that word, level(name) -> voice loudness 0..1
// Stage space: x right, y up, z toward the viewer. Room is 4.8 x 4.8 m.  Facing 0 = toward +z, 90 = toward +x. Table top y = 0.42, x -0.1..0.7, z -0.93..-0.47.
// New in this episode (all code-built in setup()): a nose on every character that can glow (emissive sphere + a red point light that travels with the head),
// Mom's broken vase on the table, Dottie's sunglasses. The ball is the room's own ToyBall.
import { seg, smooth, easeOut, easeInOut, backOut, lerp, sat, rad } from '../../web/src/engine/util.js';

export const characters = {
  bean:   { scale: 1.0,  skin: '#F7C59A' },
  dottie: { scale: 1.12, skin: '#F2B890' },
  mom:    { scale: 1.65, skin: '#EDB48C' },
};

// ---- blocking marks
const B = [0.25, 0.28], FB = 10;                                    // Bean in front of the table, facing the viewer
const D = [0.75, 0.5], FD = -48;                                    // Dottie half a step in front of him, turned toward him
const M1 = [-1.72, 1.05], M2 = [-0.45, 0.3], FM = 80;               // Mom in the doorway / next to Bean
const VASE = [0.06, 0.42, -0.6];
const BALL0 = [-0.05, 0.11, 0.48], BALL1 = [1.02, 0.11, 0.78];      // the ball at Bean's feet / where Dottie puts it down
const WIN = [-0.05, 1.5, -2.36];
const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI;
const wrap = a => ((a + 540) % 360) - 180;
const yawTo = (pos, facing, target, max = 62) => Math.max(-max, Math.min(max, wrap(faceTo(pos, target) - facing)));
const tremble = (c, amp = 1) => sin(c.T * 38) * 1.6 * amp;
const mix2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const along = (pts, u) => {          // position + heading along a polyline
  const L = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), tot = L.reduce((a, b) => a + b, 0);
  let d = sat(u) * tot, i = 0; while (i < L.length - 1 && d > L[i]) d -= L[i++];
  return { p: mix2(pts[i], pts[i + 1], L[i] ? d / L[i] : 0), h: faceTo(pts[i], pts[i + 1]) };
};

// ---- shared camera setups
const beanCU = (yaw = 6, dist = 0.92, pitch = 2) => ({ on: 'bean', dist, yaw, pitch, fov: 44 });
const dotCU = (yaw = 30, dist = 0.92, pitch = 2) => ({ on: 'dottie', dist, yaw, pitch, fov: 44 });
const noseECU = { on: 'bean', dist: 0.42, yaw: -8, pitch: 0, fov: 40, up: -0.02 };
const two = { pos: [0.5, 0.92, 2.05], look: [0.5, 0.58, 0.35], fov: 52, focus: 'bean' };                 // both kids, the table and the vase between them
const wide = { pos: [0.16, 1.02, 2.28], look: [0.16, 0.74, 0.3], fov: 62, focus: 'bean', dolly: [0, 0, 0] };
const windowShot = { pos: [0.12, 1.32, -0.95], look: WIN, fov: 44, focus: WIN, dolly: [0, 0, -0.12] };
const vaseShot = { pos: [0.5, 0.82, -0.06], look: [0.12, 0.45, -0.6], fov: 40, focus: [0.1, 0.46, -0.6], dolly: [-0.03, -0.01, -0.07] };
const doorShot = { pos: [0.3, 1.3, 1.5], look: [-1.72, 1.16, 1.05], fov: 46, focus: 'mom' };
const momCU = { pos: [0.95, 1.25, 1.95], look: [-0.45, 1.13, 0.3], fov: 44, focus: 'mom' };            // Mom's head is 0.48 m wide: stay 2 m back
const momECU = { pos: [0.6, 1.24, 1.56], look: [-0.45, 1.17, 0.3], fov: 44, focus: 'mom' };

// ---- props built in code (setup runs once)
const NOSE_Y = 0.092;                                               // head-local: between the eyes (0.122) and the mouth (0.059)
export function setup(s) {
  // a nose for everyone: hidden until it switches on (an unlit skin-coloured nose catches the other red light and looks lit)
  s.nose = {};
  for (const n of ['bean', 'dottie', 'mom']) {
    const ch = s[n], skin = characters[n].skin;
    const m = s.prim('sphere', [0.021], { color: skin, emissive: '#ff0000', ei: 0, rough: 0.5, parent: ch.head, pos: [0, NOSE_Y, 0.152], cast: false });
    const face = s.addLight('point', { color: '#ff3a1c', distance: 1.2, parent: ch.head, pos: [0, NOSE_Y + 0.02, 0.42] });     // the blush it throws on its owner's face
    const room = s.addLight('point', { color: '#ff2610', distance: 7, parent: ch.head, pos: [0, 0.3, 0.75] });                 // what it does to the room (far enough out that it does not bleach its owner)
    s.nose[n] = { m, face, room, skin };
  }
  // ---- Mom's vase, broken: the bottom half still stands, the neck lies next to it, flowers and water everywhere
  const V = '#2fa39b', vase = s.prim('group', [], { pos: VASE });
  s.prim('cyl', [0.056, 0.066, 0.1], { color: V, rough: 0.18, parent: vase, pos: [0, 0.05, 0] });
  for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * PI; s.prim('box', [0.034, 0.03 + 0.022 * ((i * 3) % 4) / 3, 0.006], { color: V, rough: 0.18, parent: vase, pos: [sin(a) * 0.054, 0.108, cos(a) * 0.054], rot: [0, a, 0.5 * ((i % 3) - 1)], cast: false }); }
  s.prim('cyl', [0.03, 0.056, 0.13], { color: V, rough: 0.18, parent: vase, pos: [0.2, 0.036, 0.07], rot: [0.5, -0.5, -PI / 2] });
  s.prim('cyl', [0.036, 0.03, 0.02], { color: '#f4d35e', rough: 0.3, parent: vase, pos: [0.262, 0.046, 0.105], rot: [0.5, -0.5, -PI / 2] });
  s.prim('cyl', [0.19, 0.19, 0.003], { color: '#8fcbf2', rough: 0.03, metal: 0.1, parent: vase, pos: [0.08, 0.0025, 0.04], cast: false });
  const shard = (x, y, z, k, ry) => s.prim('box', [0.05 * k, 0.007, 0.03 * k], { color: V, rough: 0.18, pos: [x, y, z], rot: [0.12 * k, ry, 0.1], cast: false });
  [[0.0, 0.424, -0.5, 1, 0.4], [0.36, 0.424, -0.52, 0.8, 1.9], [0.1, 0.424, -0.74, 0.7, 2.6], [0.5, 0.424, -0.66, 0.9, 1.1]].forEach(a => shard(...a));
  [[0.1, 0.012, -0.24, 1.2, 0.3], [-0.14, 0.012, -0.12, 0.9, 1.2], [0.3, 0.012, -0.16, 1.0, 2.2], [0.0, 0.012, 0.02, 0.7, 2.9], [0.2, 0.012, -0.34, 0.8, 0.8], [-0.24, 0.012, -0.3, 0.6, 1.7]].forEach(a => shard(...a));
  const flower = (x, y, z, ry, col, tilt = 0) => { const g = s.prim('group', [], { pos: [x, y, z], rot: [0, ry, tilt] });
    s.prim('cyl', [0.005, 0.005, 0.26], { color: '#3f9a4c', rough: 0.6, parent: g, rot: [0, 0, PI / 2], cast: false });
    s.prim('box', [0.05, 0.004, 0.022], { color: '#4fb05c', rough: 0.6, parent: g, pos: [-0.03, 0, 0.016], rot: [0, 0.5, 0], cast: false });
    for (let k = 0; k < 6; k++) { const a = k / 6 * 2 * PI; s.prim('sphere', [0.017], { color: col, rough: 0.5, parent: g, pos: [0.13, 0.004 + cos(a) * 0.022, sin(a) * 0.022], cast: false }); }
    s.prim('sphere', [0.014], { color: '#ffd23a', rough: 0.5, parent: g, pos: [0.137, 0.004, 0], cast: false }); return g; };
  flower(0.2, 0.432, -0.5, -0.5, '#ff6fa8'); flower(0.22, 0.432, -0.7, 0.4, '#ffffff'); flower(0.02, 0.43, -0.45, -1.9, '#ff9a3d', -0.5);
  flower(0.06, 0.018, -0.2, -0.9, '#ff6fa8');
  s.prim('cyl', [0.13, 0.13, 0.003], { color: '#bfe6ff', rough: 0.03, metal: 0.1, pos: [0.1, 0.0125, -0.2], cast: false });
  // ---- the ball Dottie picks up (a copy of the room's toy ball that can sit in a hand)
  s.ballH = s.clone('ToyBall'); s.scene.remove(s.ballH);
  // ---- Dottie's sunglasses
  const sh = s.shades = s.prim('group', [], { parent: s.dottie.head, pos: [0, 0.122, 0] });
  for (const sx of [-1, 1]) { const a = sx * 0.33; s.prim('box', [0.074, 0.058, 0.012], { color: '#08090c', rough: 0.45, metal: 0, parent: sh, pos: [sin(a) * 0.154, 0, cos(a) * 0.154], rot: [0, a, 0], cast: false }); }
  s.prim('box', [0.036, 0.012, 0.012], { color: '#11131a', rough: 0.2, metal: 0.5, parent: sh, pos: [0, 0.012, 0.156], cast: false });
}

// ---- per-frame state that depends on how far the story is (a pure function of the beat, so frames can render in any order)
const ORDER = ['hook', 'rule', 'wind', 'closed', 'ghost', 'shades', 'ball', 'yours', 'cover', 'who', 'blame', 'nose', 'sorry', 'notmad', 'uhoh', 'run', 'little'];
const I = Object.fromEntries(ORDER.map((id, i) => [id, i]));
const SHADES_ON = 0.5, SHADES_AGAIN = 0.85;                         // seconds into the 'shades' / 'uhoh' beats
// how bright each nose is: 0 = off … 4 = lights the room … 5+ = too bright to look at. flash = how far the whole picture is blown out.
function noseState(c) {
  const i = I[c.id], t = c.t, step = (a, b, at) => a + (b - a) * backOut(seg(t, at, at + 0.16));
  let bean = 0, mom = 0, flash = 0;
  if (i === I.hook) bean = step(0, 1.2, c.w('it') + 0.24);
  else if (i === I.rule) bean = 1.2;
  else if (i === I.wind) bean = step(1.2, 2, c.w('wind') + 0.3);
  else if (i === I.closed) bean = 2;
  else if (i === I.ghost) bean = step(2, 3, c.w('ghost') + 0.3);
  else if (i <= I.ball) bean = 3;
  else if (i === I.yours) bean = step(3, 4, c.w('yours') + 0.75);
  else if (i <= I.who) bean = 4;
  else if (i === I.blame) { const a = c.dur * 0.5; bean = step(4, 5.2, a); flash = seg(t, a - 0.02, a + 0.05) * (1 - 0.7 * smooth(seg(t, a + 0.1, a + 0.75))); }
  else if (i === I.nose) bean = 4.3;
  else if (i === I.sorry) { const me = c.w('me'), off = c.w('sorry') + 0.3, fl = t > me ? (sin(t * 33) > 0.1 ? 1 : 0.3) : 1;
    bean = t >= off ? 0 : lerp(4.3, 2.2, seg(t, me, off)) * fl; }
  if (i === I.notmad) mom = step(0, 1.6, c.w('mad') + 0.42);
  else if (i === I.uhoh) mom = lerp(1.6, 3.6, smooth(c.u));
  else if (i === I.run) mom = lerp(3.6, 4, c.u);
  else if (i === I.little) { const a = c.w('little') + 0.3; mom = t < a ? 4 : lerp(4, 6, easeOut(seg(t, a, a + 0.3))); flash = Math.pow(seg(t, a, c.dur - 0.03), 1.6); }
  return { bean, mom, flash };
}
const LVL = [0, 0.12, 0.35, 1.0, 3.0, 4, 9];
function glow(s, n, k, T) {
  const o = s.nose[n], on = k > 0.02, kk = Math.min(6, Math.max(0, k)), pulse = on ? 1 + 0.1 * sin(T * 9) * Math.min(1, k / 2) : 1;
  const lo = Math.floor(kk), room = lerp(LVL[lo], LVL[Math.min(6, lo + 1)], kk - lo) * pulse;
  o.m.visible = on; o.m.material.color.set('#d00000');                 // no nose at all until it lights up (a skin-coloured one caught the other nose's red light and looked lit) o.m.material.emissiveIntensity = on ? (0.3 + 0.06 * kk) * pulse : 0;      // kept low: ACES turns a brighter red into orange
  s[n].expr({ glow: on ? Math.min(1, 0.2 + 0.16 * kk) * (0.9 + 0.1 * pulse) : 0 });                 // the red it paints on its owner's face (face.js)
  o.m.scale.setScalar(Math.min(1, kk / 0.8) * (1 + 0.1 * Math.min(kk, 5)));
  o.room.intensity = room; o.face.intensity = on ? 0.03 + 0.03 * kk : 0;
}
export function base(s, c) {
  const i = I[c.id];
  s.obj('Cake').visible = false; s.obj('BlanketLump').visible = false;
  s.setClock('8:47');
  for (const n of ['ToyBlock0', 'ToyBlock1', 'ToyBlock2', 'ToyBlockTop']) s.obj(n).position.x -= 0.85;      // out of Mom's way
  // the ball: at Bean's feet, then in Dottie's hand, then on the floor next to her
  const ball = s.obj('ToyBall'); ball.visible = i < I.ball || i > I.cover; ball.position.set(...(i < I.ball ? BALL0 : BALL1));
  if (i > I.who) s.setDoor(1);
  // the noses
  const g = s.g = noseState(c);
  glow(s, 'bean', g.bean, c.T); glow(s, 'mom', g.mom, c.T); glow(s, 'dottie', 0, c.T);
  const k = Math.min(5, Math.max(g.bean, g.mom));
  s.key.intensity *= 1 - 0.13 * k; s.practical.intensity *= 1 - 0.1 * k;                                     // the brighter the nose, the less the lamp matters
  s.renderer.toneMappingExposure = s.exposure * (1 + 2.4 * g.flash);
  // sunglasses: on while Bean's nose is too bright, off when it goes out, on again for Mom's
  s.shades.visible = (i === I.shades && c.t >= SHADES_ON) || (i > I.shades && i < I.sorry) || (i === I.sorry && c.t < c.w('sorry') + 0.95) || (i === I.uhoh && c.t >= SHADES_AGAIN) || i > I.uhoh;
  s.mom.hide();
}
const HIPS = { armL: [-8, 30, 0], armR: [-8, 30, 0] };
const HANG = { armL: [8, 8, 0], armR: [8, 8, 0] };
const momAt = (s, p, f) => { s.mom.group.visible = true; return s.mom.at(p[0], p[1], f); };
const ballIn = (ch, s, hand = 'L') => { ch.hold('ball', s.ballH, true, hand); s.ballH.position.set(0, -0.4, 0.07); s.ballH.scale.setScalar(0.82 / 1.12); return ch; };
// Dottie's default: hands on hips, watching Bean
const dotWatch = (s, c, p = {}, e = {}) => s.dottie.at(D[0], D[1], FD).pose({ ...HIPS, head: [4, yawTo(D, FD, B) * 0.5, 4], ...p }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'smirk', look: [-0.5, 0], ...e });
const beanIdle = (s, c, p = {}, e = {}) => s.bean.at(B[0], B[1], FB).pose({ armL: [-30, 8, 0], armR: [-30, 8, 0], head: [6, 0, 0], ...p }).expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true, ...e });
const momStand = (s, c, p = {}, e = {}) => momAt(s, M2, FM).pose({ ...HIPS, head: [-10, yawTo(M2, FM, B) * 0.4, 0], ...p }).expr({ eyes: 'half', brows: 'angry', mouth: 'flat', look: [0.2, 0.4], ...e });
// the kids once Mom is in the room: turned toward her
const FB2 = -34, FD2 = -62;
const kidsToMom = (s, c, bp = {}, be = {}, dp = {}, de = {}) => {
  s.bean.at(B[0], B[1], FB2).pose({ ...HANG, head: [16, yawTo(B, FB2, M2) * 0.7, 0], ...bp }).expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true, look: [-0.4, -0.5], ...be });
  s.dottie.at(D[0], D[1], FD2).pose({ ...HANG, head: [14, yawTo(D, FD2, M2) * 0.5, 0], ...dp }).expr({ eyes: 'wide', brows: 'raised', mouth: 'flat', look: [-0.3, -0.5], ...de });
};

export const beats = [
  // 1 ─ HOOK: the lie, and the nose that tells on him
  { id: 'hook', line: 'L01', music: 'sneak', pad: [0.08, 0.42],
    shots: [beanCU(-16, 0.98, 2)],
    sfx: [{ at: 'w:it+0.24', name: 'buzz', gain: 0.9, note: 0 }, { at: 'w:it+0.26', name: 'pop', gain: 0.5 }],
    act(s, c) {
      const on = c.t >= c.w('it') + 0.24, sh = sin(c.t * 16) * (on ? 0 : 1);
      s.bean.at(B[0], B[1], FB).pose({ armL: [on ? 30 : 62 + sh * 10, on ? 20 : 44, 0], armR: [on ? 30 : 62 - sh * 10, on ? 20 : 44, 0], head: [on ? -2 : 8, sh * 10, 0], torso: [on ? -4 : 0, 0, 0], auto: { blink: false } })
        .expr(on ? { eyes: 'shock', brows: 'raised', mouth: 'flat', sweat: true, look: [0, 0.75] } : { eyes: 'wide', brows: 'worried', mouth: 'grin', sweat: true });
      dotWatch(s, c);
    } },
  // 2 ─ the rule
  { id: 'rule', line: 'L02', cuts: 3,
    shots: [dotCU(30, 0.9, 2), noseECU, two],
    sfx: [{ at: 'w:nose', name: 'pop', gain: 0.4 }, { at: 'w:glows', name: 'shimmer', gain: 0.6 }, { at: 'w:lie', name: 'plink', note: 1 }],
    act(s, c) {
      const y = c.w('your'), li = c.w('when'), pt = backOut(seg(c.t, li - 0.1, li + 0.12)), lean = smooth(seg(c.t, 0.1, 0.5));
      s.dottie.at(D[0], D[1], FD).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 80, pt), lerp(30, 6, pt), 0], torso: [6 * lean, 0, 0], head: [4, yawTo(D, FD, B) * 0.5 * (c.t > y ? 1 : 0.2), 6 * lean] })
        .expr({ eyes: 'half', brows: 'raised', mouth: 'smirk', look: [c.t > y ? -0.5 : 0, 0] });
      const hide = c.t > li - 0.05;
      s.bean.at(B[0], B[1], FB).pose({ armL: hide ? [-34, 8, 0] : [30, 20, 0], armR: hide ? [-34, 8, 0] : [30, 20, 0], head: hide ? [10, -24, 0] : [-2, 0, 0], torso: [0, 0, tremble(c, 0.3)], auto: { blink: false } })
        .expr(hide ? { eyes: 'open', brows: 'raised', mouth: 'o', sweat: true, look: [-0.7, -0.5] } : { eyes: 'shock', brows: 'worried', mouth: 'wobble', sweat: true, look: [0, 0.75] });
    } },
  // 3 ─ "It was the WIND!"
  { id: 'wind', line: 'L03',
    shots: [beanCU(-8, 0.9, 2)],
    sfx: [{ at: 'w:wind', name: 'whoosh', gain: 0.5 }, { at: 'w:wind+0.3', name: 'buzz', gain: 0.9, note: 1 }],
    act(s, c) {
      const wd = c.w('wind'), pt = backOut(seg(c.t, wd - 0.2, wd)), on = c.t >= wd + 0.3;
      s.bean.at(B[0], B[1], FB).pose({ armL: [lerp(20, 158, pt), 24, 0], armR: [20, 20, 0], head: [8, 0, -6 * pt], torso: [-4 * pt, 0, 0], lift: 0.03 * sin(sat(pt) * PI), auto: { blink: false } })
        .expr(on ? { eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true, look: [0, 0.6] } : { eyes: 'happy', brows: 'raised', mouth: 'grin', sweat: true });
      dotWatch(s, c);
    } },
  // 4 ─ "The window is CLOSED."
  { id: 'closed', line: 'L04', cuts: 2,
    shots: [dotCU(26, 0.86, 2), windowShot],
    sfx: [{ at: 'w:closed', name: 'knock', gain: 0.8 }, { at: 'w:closed+0.12', name: 'knock', gain: 0.6 }],
    act(s, c) {
      const cl = c.w('closed'), pt = smooth(seg(c.t, 0.1, 0.4));
      s.dottie.at(D[0], D[1], FD).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 150, pt), 20, 0], head: [2, yawTo(D, FD, B) * 0.3, 0] })
        .expr({ eyes: 'half', brows: 'neutral', mouth: 'flat', look: [-0.3, 0] });
      beanIdle(s, c, {}, { look: [0.6, 0] });
    } },
  // 5 ─ "Then it was a GHOST!"
  { id: 'ghost', line: 'L05',
    shots: [beanCU(12, 0.8, 2)],
    sfx: [{ at: 'w:ghost', name: 'sting', gain: 0.4 }, { at: 'w:ghost+0.3', name: 'buzz', gain: 0.9, note: 2 }],
    act(s, c) {
      const gh = c.w('ghost'), up = backOut(seg(c.t, gh - 0.2, gh)), on = c.t >= gh + 0.3, wig = sin(c.t * 14) * 8 * up * (on ? 0.2 : 1);
      s.bean.at(B[0], B[1], FB).pose({ armL: [lerp(20, 96, up) + wig, lerp(20, 40, up), 0], armR: [lerp(20, 96, up) - wig, lerp(20, 40, up), 0], head: [6, 0, wig * 0.5], torso: [6 * up, 0, 0], auto: { blink: false } })
        .expr(on ? { eyes: 'shock', brows: 'worried', mouth: 'teeth', sweat: true, look: [0, 0.7] } : { eyes: 'wide', brows: 'raised', mouth: 'grin', sweat: true });
      dotWatch(s, c);
    } },
  // 6 ─ too bright: Dottie puts her sunglasses on
  { id: 'shades', dur: 1.15, focus: 'dottie',
    shots: [dotCU(24, 0.8, 2)],
    sfx: [{ at: 0.2, name: 'slide', gain: 0.4 }, { at: SHADES_ON, name: 'click', gain: 0.9 }, { at: SHADES_ON + 0.08, name: 'sparkle', gain: 0.5 }],
    act(s, c) {
      const up = sin(seg(c.t, 0.18, 0.82) * PI), on = c.t >= SHADES_ON;
      s.dottie.at(D[0], D[1], FD).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 112, up), lerp(30, -26, up), 0], head: [on ? 2 : 6, yawTo(D, FD, B) * 0.4, on ? -5 : 0] })
        .expr(on ? { eyes: 'half', brows: 'raised', mouth: 'smirk' } : { eyes: 'squint', brows: 'angry', mouth: 'flat', look: [-0.5, 0] });
      beanIdle(s, c, {}, { eyes: 'shock', look: [0, 0.7] });
    } },
  // 7 ─ "Then whose BALL is this?"
  { id: 'ball', line: 'L06',
    shots: [dotCU(20, 0.9, 2), two],
    sfx: [{ at: 'w:ball', name: 'boing', gain: 0.5 }, { at: 'w:this', name: 'pop', gain: 0.4 }],
    act(s, c) {
      const bl = c.w('ball'), out = backOut(seg(c.t, bl - 0.18, bl + 0.02));
      ballIn(s.dottie.at(D[0], D[1], FD), s).pose({ armL: [lerp(24, 84, out), lerp(10, 6, out), 0], armR: [-8, 30, 0], torso: [8 * out, 0, 0], head: [4, yawTo(D, FD, B) * 0.5, 0] })
        .expr({ eyes: 'half', brows: 'angry', mouth: 'smirk' });
      s.bean.at(B[0], B[1], FB).pose({ armL: [-30, 8, 0], armR: [-30, 8, 0], head: [8, yawTo(B, FB, D) * 0.6 * out, 0], torso: [-8 * out, 0, tremble(c, 0.3)], auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: out > 0.5 ? 'wobble' : 'teeth', sweat: true, look: [0.6 * out, 0.2] });
    } },
  // 8 ─ "…Yours?"  → the nose goes to full power
  { id: 'yours', line: 'L07', pad: [0.3, 0.95], cuts: 2,
    shots: [beanCU(2, 0.8, 2), two],
    sfx: [{ at: 'w:yours+0.75', name: 'buzz', gain: 1, note: 4 }, { at: 'w:yours+0.8', name: 'siren', gain: 0.55 }, { at: 'w:yours+0.78', name: 'rumble', gain: 0.6 }],
    act(s, c) {
      const y = c.w('yours'), on = c.t >= y + 0.75, sh = lerp(0, 1, seg(c.t, y - 0.1, y + 0.2));
      s.bean.at(B[0], B[1], FB).pose({ armL: [lerp(-30, 40, sh), lerp(8, 50, sh), 0], armR: [lerp(-30, 40, sh), lerp(8, 50, sh), 0], head: [8, on ? 0 : 14, on ? 0 : 8], torso: [0, 0, on ? tremble(c, 0.7) : 0], auto: { blink: false } })
        .expr(on ? { eyes: 'shock', brows: 'worried', mouth: 'wobble', sweat: true, look: [0, 0.75] } : { eyes: 'happy', brows: 'raised', mouth: 'teeth', sweat: true, blush: 0.4 });
      ballIn(s.dottie.at(D[0], D[1], FD), s).pose({ armL: [on ? 30 : 84, 8, 0], armR: [-8, 30, 0], head: [4, yawTo(D, FD, B) * 0.5, 0] }).expr({ eyes: 'half', brows: 'neutral', mouth: 'flat' });
    } },
  // 9 ─ he tries to cover it. It does not help. The door creaks.
  { id: 'cover', dur: 1.35, focus: 'bean',
    shots: [beanCU(14, 0.86, 2)],
    sfx: [{ at: 0.2, name: 'thud', gain: 0.6 }, { at: 0.22, name: 'squeak', gain: 0.5 }, { at: 0.85, name: 'creak', gain: 0.7 }],
    act(s, c) {
      const k = backOut(seg(c.t, 0.06, 0.22)), door = c.t > 0.95;
      s.bean.at(B[0], B[1], FB).pose({ armL: [lerp(40, 124, k), lerp(50, -30, k), 0], armR: [lerp(40, 124, k), lerp(50, -30, k), 0], head: [4, door ? -30 : 0, 0], torso: [0, 0, tremble(c, 0.4)], auto: { blink: false } })
        .expr({ eyes: door ? 'shock' : 'wide', brows: 'worried', mouth: 'flat', sweat: true, look: [door ? -0.8 : 0.5 * sin(c.t * 9), door ? 0 : -0.2] });
      ballIn(s.dottie.at(D[0], D[1], FD), s).pose({ armL: [30, 8, 0], armR: [-8, 30, 0], head: [4, door ? -40 : yawTo(D, FD, B) * 0.5, 0] }).expr({ eyes: 'half', brows: 'neutral', mouth: 'flat' });
      s.setDoor(easeOut(seg(c.t, 0.85, 1.35)) * 0.5);
    } },
  // 10 ─ Mom: "WHO broke my vase?"
  { id: 'who', line: 'L08', pad: [0.45, 0.25], cuts: 2,
    shots: [doorShot, vaseShot],
    sfx: [{ at: 0.05, name: 'creak', gain: 0.5 }, { at: 'w:who', name: 'boom', gain: 0.5 }, { at: 'w:my', name: 'sting', gain: 0.45 }, { at: 'w:vase', name: 'plink', note: 0 }],
    act(s, c) {
      s.setDoor(0.5 + 0.5 * easeOut(seg(c.t, 0, 0.35)));
      const v = c.w('my'), pt = backOut(seg(c.t, v - 0.2, v));
      momAt(s, M1, 96).pose({ armL: [-8, 30, 0], armR: [lerp(-8, 70, pt), lerp(30, 10, pt), 0], head: [-12, 0, 0], torso: [6, 0, 0] }).expr({ eyes: 'half', brows: 'angry', mouth: 'flat', look: [0, 0.4] });
      kidsToMom(s, c, { armL: [-34, 8, 0], armR: [-34, 8, 0] }, {}, { armL: [-34, 8, 0], armR: [-34, 8, 0] });
    } },
  // 11 ─ "DOTTIE did it!"  → supernova
  { id: 'blame', line: 'L09', pad: [0.1, 0.75], cuts: 2, music: 'comedy',
    shots: [beanCU(-18, 0.95, 2), { ...wide, shake: 0.6 }],
    sfx: [{ at: 'w:dottie', name: 'pop', gain: 0.5 }, { at: 1.1, name: 'buzz', gain: 1, note: 6 }, { at: 1.12, name: 'boom', gain: 0.9 }, { at: 1.14, name: 'siren', gain: 0.6 }],
    act(s, c) {
      const d = c.w('dottie'), pt = backOut(seg(c.t, d - 0.05, d + 0.12)), boom = c.t >= c.dur * 0.5;
      s.bean.at(B[0], B[1], FB2).pose({ armL: [lerp(8, 84, pt), lerp(8, 64, pt), 0], armR: [8, 14, 0], head: [10, yawTo(B, FB2, M2) * 0.6, 0], torso: [4, 0, 0], lift: 0.04 * sin(sat(pt) * PI), auto: { blink: false } })
        .expr(boom ? { eyes: 'shock', brows: 'worried', mouth: 'wobble', sweat: true, look: [0, 0.75] } : { eyes: 'angry', brows: 'angry', mouth: 'scream', look: [-0.4, -0.4] });
      s.dottie.at(D[0], D[1], boom ? FD2 + 150 : FD2).pose(boom ? { armL: [120, -24, 0], armR: [120, -24, 0], head: [-10, 0, 0], torso: [14, 0, 0] } : { ...HANG, head: [8, yawTo(D, FD2, B), 0] })
        .expr(boom ? { eyes: 'wince', brows: 'worried', mouth: 'teeth' } : { eyes: 'half', brows: 'skeptic', mouth: 'flat', look: [-0.6, 0] });
      momStand(s, c, boom ? { armL: [116, -26, 0], armR: [116, -26, 0], head: [-4, -30, 0], torso: [-10, 0, 0] } : {}, boom ? { eyes: 'wince', brows: 'worried', mouth: 'teeth' } : {});
    } },
  // 12 ─ "Bean… your NOSE."
  { id: 'nose', line: 'L10', cuts: 2,
    shots: [momCU, beanCU(26, 0.8, 2)],
    sfx: [{ at: 'w:nose', name: 'wah', gain: 0.5 }],
    act(s, c) {
      momStand(s, c, { armL: [104, -10, 0], armR: [-8, 30, 0], head: [-12, 0, 6], torso: [-4, 0, 0] }, { eyes: 'squint', brows: 'angry', mouth: 'flat', look: [0.3, 0.5] });
      s.bean.at(B[0], B[1], FB2).pose({ armL: [-34, 8, 0], armR: [-34, 8, 0], head: [14, yawTo(B, FB2, M2) * 0.5, 0], torso: [0, 0, tremble(c, 0.5)], auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'wobble', sweat: true, look: [0, c.t > c.w('nose') ? 0.75 : -0.5] });
      s.dottie.at(D[0], D[1], FD2).pose({ ...HIPS, head: [8, yawTo(D, FD2, B) * 0.6, 0] }).expr({ eyes: 'half', brows: 'neutral', mouth: 'smirk' });
    } },
  // 13 ─ "Okay! It was ME! I'm sorry!"  → the truth switches it off
  { id: 'sorry', line: 'L11', cuts: 3,
    shots: [beanCU(24, 0.9, 2), beanCU(-4, 0.72, 4), two],
    sfx: [{ at: 'w:okay', name: 'wah', gain: 0.4 }, { at: 'w:me', name: 'scratch', gain: 0.4 }, { at: 'w:sorry+0.05', name: 'powerdown', gain: 0.9 }, { at: 'w:sorry+0.32', name: 'click', gain: 0.9 }, { at: 'w:sorry+0.95', name: 'pop', gain: 0.4 }],
    act(s, c) {
      const ok = c.w('okay'), me = c.w('me'), so = c.w('sorry'), off = c.t >= so + 0.3, up = backOut(seg(c.t, ok - 0.1, ok + 0.12)), dn = smooth(seg(c.t, me + 0.5, so + 0.2)), sob = sin(c.T * 13) * 4;
      s.bean.at(B[0], B[1], FB2 + 20 * dn).pose({ armL: [lerp(lerp(8, 150, up), 40, dn) + sob, lerp(30, 14, dn), 0], armR: [lerp(lerp(8, 150, up), 40, dn) - sob, lerp(30, 14, dn), 0], head: [lerp(18, off ? 4 : -6, dn), yawTo(B, FB2, M2) * 0.5 * (1 - dn), sob * 0.5], torso: [10 * dn, 0, tremble(c, 0.4)], auto: { blink: false } })
        .expr(off ? { eyes: 'open', brows: 'raised', mouth: 'o', look: [0, 0.7] } : { eyes: c.t > me - 0.1 && c.t < so ? 'closed' : 'sad', brows: 'sad', mouth: 'scream', sweat: true, blush: 0.4 });
      s.dottie.at(D[0], D[1], FD2).pose({ armL: [-8, 30, 0], armR: off && c.t < so + 1.1 ? [112, -26, 0] : [-8, 30, 0], head: [8, yawTo(D, FD2, B) * 0.6, 0] }).expr({ eyes: 'open', brows: 'raised', mouth: off ? 'smile' : 'smirk', look: [-0.5, 0] });
      momStand(s, c, { head: [-12, 0, 0] }, { eyes: 'half', brows: off ? 'raised' : 'angry', mouth: 'flat' });
    } },
  // 14 ─ "It's okay, sweetie. I'm not mad."
  { id: 'notmad', line: 'L12', pad: [0.25, 0.8], cuts: 2, music: 'stop',
    shots: [momCU, momECU],
    sfx: [{ at: 'w:sweetie', name: 'sparkle', gain: 0.4 }, { at: 'w:mad+0.42', name: 'buzz', gain: 1, note: 0 }, { at: 'w:mad+0.44', name: 'pop', gain: 0.5 }],
    act(s, c) {
      const sw = c.w('sweetie'), on = c.t >= c.w('mad') + 0.42, tilt = smooth(seg(c.t, sw - 0.2, sw + 0.2));
      momAt(s, M2, FM).pose({ armL: [lerp(8, 40, tilt), lerp(8, 30, tilt), 0], armR: [lerp(8, 40, tilt), lerp(8, 30, tilt), 0], head: [-12, yawTo(M2, FM, B) * 0.4, on ? 0 : 8 * tilt], torso: [on ? 0 : 6 * tilt, 0, 0], auto: { blink: !on } })
        .expr(on ? { eyes: 'wide', brows: 'raised', mouth: 'teeth', look: [0, 0.7] } : { eyes: 'happy', brows: 'raised', mouth: 'smile', blush: 0.5 });
      kidsToMom(s, c, {}, { eyes: 'sad', brows: 'sad', mouth: 'wobble', sweat: false }, {}, { eyes: 'open', mouth: 'smile' });
    } },
  // 15 ─ the kids see it. Dottie's sunglasses go back on.
  { id: 'uhoh', dur: 1.55, focus: 'bean', music: 'spooky',
    shots: [{ pos: [-0.12, 0.9, 1.85], look: [0.44, 0.62, 0.4], fov: 52, focus: 'bean' }],
    sfx: [{ at: 0.05, name: 'rumble', gain: 0.7 }, { at: 0.3, name: 'tick', gain: 0.6 }, { at: SHADES_AGAIN - 0.3, name: 'slide', gain: 0.4 }, { at: SHADES_AGAIN, name: 'click', gain: 0.9 }],
    act(s, c) {
      const lk = smooth(seg(c.t, 0.25, 0.5)) * (1 - smooth(seg(c.t, 0.8, 1.05))), up = sin(seg(c.t, SHADES_AGAIN - 0.32, SHADES_AGAIN + 0.3) * PI);
      s.bean.at(B[0], B[1], FB2).pose({ ...HANG, head: [16, lerp(yawTo(B, FB2, M2) * 0.7, yawTo(B, FB2, D), lk), 0], torso: [-4, 0, tremble(c, 0.4)], auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'wobble', sweat: true, look: [lk > 0.5 ? 0.6 : -0.4, lk > 0.5 ? 0 : -0.5] });
      s.dottie.at(D[0], D[1], FD2).pose({ armL: [8, 8, 0], armR: [lerp(8, 112, up), lerp(8, -26, up), 0], head: [14, lerp(yawTo(D, FD2, M2) * 0.5, yawTo(D, FD2, B), lk), 0], auto: { blink: false } })
        .expr({ eyes: 'wide', brows: 'raised', mouth: 'flat', look: [-0.4, -0.5] });
      momAt(s, M2, FM).pose({ armL: [40, 30, 0], armR: [40, 30, 0], head: [-12, yawTo(M2, FM, B) * 0.4, 0], auto: { blink: false } }).expr({ eyes: 'wide', brows: 'raised', mouth: 'teeth', look: [0, 0.7] });
    } },
  // 16 ─ "Bean… RUN."
  { id: 'run', line: 'L13', pad: [0.1, 0.55], cuts: 2, music: 'panic',
    shots: [dotCU(2, 0.86, 2), { ...wide, pos: [0.2, 1.05, 2.28], look: [0.0, 0.8, 0.3], fov: 64 }],
    sfx: [{ at: 'w:run', name: 'boing', gain: 0.5 }, { at: 'w:run+0.2', name: 'whoosh', gain: 0.8 }, { at: 'w:run+0.42', name: 'whoosh', gain: 0.7 }, ...[0.25, 0.4, 0.55, 0.7].map(d => ({ at: 'w:run+' + d, name: 'step', gain: 0.7 }))],
    act(s, c) {
      const r = c.w('run'), go = seg(c.t, r + 0.2, r + 1.3), dgo = seg(c.t, r + 0.32, r + 1.4), step = c.t * 10 * PI, fl = sin(c.t * 30) * 22;
      const bp = along([B, [0.8, 1.2], [1.9, 2.0]], go * go), dp = along([D, [1.2, 1.1], [2.2, 1.6]], dgo * dgo);
      s.bean.at(bp.p[0], bp.p[1], go > 0 ? bp.h : FB2, go > 0 ? Math.abs(sin(step)) * 0.05 : 0)
        .pose(go > 0 ? { armL: [166 + fl, 14, 0], armR: [166 - fl, 14, 0], legL: sin(step) * 48, legR: -sin(step) * 48, torso: [14, 0, 0], head: [10, 0, 0], auto: { blink: false } } : { ...HANG, head: [14, yawTo(B, FB2, c.t > r - 0.6 ? D : M2) * 0.7, 0], torso: [0, 0, tremble(c, 0.5)], auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: go > 0 ? 'scream' : 'wobble', sweat: true });
      s.dottie.at(dp.p[0], dp.p[1], dgo > 0 ? dp.h : FD2 + 26, dgo > 0 ? Math.abs(sin(step + 1)) * 0.05 : 0)
        .pose(dgo > 0 ? { armL: [166 - fl, 14, 0], armR: [166 + fl, 14, 0], legL: -sin(step) * 48, legR: sin(step) * 48, torso: [14, 0, 0], head: [10, 0, 0], auto: { blink: false } } : { ...HANG, head: [6, yawTo(D, FD2 + 26, B) * 0.8, 0], torso: [4, 0, 0] })
        .expr({ eyes: 'wide', brows: 'worried', mouth: dgo > 0 ? 'scream' : 'whisper' });
      momAt(s, M2, FM).pose({ armL: [40, 30, 0], armR: [40, 30, 0], head: [-12, yawTo(M2, FM, B) * 0.4, 0], auto: { blink: false } }).expr({ eyes: 'wide', brows: 'raised', mouth: 'teeth', look: [0, 0.7] });
    } },
  // 17 ─ button: "Okay. A LITTLE mad."  → the picture burns out to white and loops into "I didn't do it!"
  { id: 'little', line: 'L14', pad: [0.35, 0.55], cuts: 2, focus: 'mom',
    shots: [momCU, momECU],
    sfx: [{ at: 'w:okay', name: 'wah', gain: 0.4 }, { at: 'w:little+0.3', name: 'buzz', gain: 1, note: 6 }, { at: 'w:little+0.32', name: 'boom', gain: 0.8 }, { at: 'w:little+0.34', name: 'siren', gain: 0.6 }, { at: -0.3, name: 'shimmer', gain: 0.6 }],
    act(s, c) {
      s.bean.hide(); s.dottie.hide();
      const ok = c.w('okay'), a = c.w('little') + 0.3, sigh = smooth(seg(c.t, ok - 0.1, ok + 0.5)), on = c.t >= a;
      momAt(s, M2, lerp(FM, FM - 30, sigh)).pose({ armL: [lerp(40, -8, sigh), 30, 0], armR: [lerp(40, -8, sigh), 30, 0], head: [-6 * sigh, 0, 0], torso: [on ? -6 : 4 * sigh, 0, on ? tremble(c, 0.6) : 0], auto: { blink: !on } })
        .expr(on ? { eyes: 'shock', brows: 'angry', mouth: 'teeth', look: [0, 0.75] } : { eyes: 'half', brows: 'angry', mouth: 'flat', look: [0, 0.7] });
    } },
];
