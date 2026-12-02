// EP06 — "POV: You ate your sister's SECRET cookie"  (EP01/EP04/EP05 recipe: toy characters, the cozy room at night, ~55 s, Mom catches them)
// Built from the channel's two best patterns: the sister + cookie rivalry and the 3 AM sneak. Bean ate the cookie on the table,
// Dottie wakes up for it at 3 AM, so he fakes a new one out of a brown coaster and a marker. Twist: it was never Dottie's cookie.
// Pure data + pose functions (no three.js imports) so the same file drives the renderer and tools/retime.mjs.
// Stage space: x right, y up, z toward the viewer. Facing 0 = toward +z, 90 = toward +x. Table top y = 0.42, spans x -0.175..0.775, z -1.0..-0.4.
import { seg, smooth, easeOut, easeInOut, backOut, lerp, sat, rad } from '../../web/src/engine/util.js';

export const characters = {
  bean:   { scale: 1.0,  skin: '#F7C59A' },
  dottie: { scale: 1.12, skin: '#F2B890' },
  mom:    { scale: 1.65, skin: '#EDB48C' },
};

// ---- blocking marks
const BL = [-0.38, -0.7];                                       // Bean, left end of the table (faces +x when working)
const DT = [0.95, -0.66];                                       // Dottie, right end of the table (faces -x)
const DOT = [0.96, -1.74], DY = 0.5 - 0.30 * 1.12 + 0.03;       // Dottie's couch cushion (under the blanket)
const UP = [0.96, -1.25];                                       // where she stands up
const LUMP = [0.96, 0.9, -1.85];
const PLATE = [0.5, 0.42, -0.66], CRAFT = [-0.02, 0.42, -0.62], STACK = [0.14, 0.42, -0.86], CARD = [0.66, 0.5, -0.88];
const CLOCK = [-0.92, 0.57, -2.0];
const DOOR = [-1.8, 1.05];
const MOMT = [0.45, -1.22];                                     // Mom behind the table in the last beat
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / Math.PI;
const mix2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const along = (pts, u) => {          // position + heading along a polyline
  const L = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), tot = L.reduce((a, b) => a + b, 0);
  let d = sat(u) * tot, i = 0; while (i < L.length - 1 && d > L[i]) d -= L[i++];
  return { p: mix2(pts[i], pts[i + 1], L[i] ? d / L[i] : 0), h: faceTo(pts[i], pts[i + 1]) };
};
const sin = Math.sin, PI = Math.PI;
const tremble = (c, amp = 1) => sin(c.T * 38) * 1.6 * amp;

// ---- shared camera setups
const beanCU = (yaw = -42, dist = 0.95, pitch = 3) => ({ on: 'bean', dist, yaw, pitch });
const dotCU = (yaw = 36, dist = 0.95, pitch = 3) => ({ on: 'dottie', dist, yaw, pitch });
const plateHero = { pos: [-0.12, 0.74, 0.02], look: [0.54, 0.45, -0.72], fov: 34, focus: PLATE };
const lumpShot = { pos: [0.55, 0.66, -0.1], look: [0.95, 0.9, -1.85], fov: 34, focus: LUMP };
const craftCU = { pos: [0.06, 0.92, -0.26], look: [-0.05, 0.45, -0.62], fov: 36, focus: CRAFT };
const wideFront = { pos: [0.3, 1.0, 2.2], look: [0.3, 0.62, -0.7], fov: 58 };
const otsBean = { pos: [-0.86, 1.0, -0.42], look: 'dottie', fov: 40, focus: 'dottie' };          // over Bean's shoulder onto Dottie
const otsDot = { pos: [1.5, 1.08, -0.36], look: 'bean', fov: 40, focus: 'bean' };                 // over Dottie's shoulder onto Bean

// ---- props built in code (setup runs once)
function cookie(s, parent, pos, k = 1) {                          // a coaster with marker "chips" on both faces
  const g = s.prim('group', [], { parent, pos });
  s.prim('cyl', [0.058, 0.058, 0.014], { color: '#b88a55', rough: 0.85, parent: g });
  s.prim('cyl', [0.0585, 0.0585, 0.006], { color: '#9a6e3e', rough: 0.85, parent: g });
  const chips = [];
  [[0.0, 0.0], [0.03, 0.018], [-0.028, 0.022], [0.012, -0.034], [-0.03, -0.018], [0.036, -0.012], [-0.006, 0.04]].forEach(([x, z], i) => {
    chips.push([1, -1].map(y => s.prim('cyl', [0.0085 - (i % 3) * 0.001, 0.0085, 0.003], { color: '#2b1a12', rough: 0.5, parent: g, pos: [x, y * 0.0078, z], cast: false })));
  });
  g.scale.setScalar(k); s.rest.get(g).s.setScalar(k);
  return { g, chips };
}
export function setup(s) {
  // the plate with the crumbs of the real cookie
  s.prim('cyl', [0.105, 0.08, 0.012], { color: '#f4f1ea', rough: 0.3, pos: [PLATE[0], 0.426, PLATE[2]] });
  s.prim('cyl', [0.08, 0.08, 0.004], { color: '#e6e1d6', rough: 0.3, pos: [PLATE[0], 0.4335, PLATE[2]], cast: false });
  s.crumbs = [];
  for (let i = 0; i < 11; i++) s.crumbs.push(s.prim('box', [0.012 - (i % 3) * 0.003, 0.006, 0.01], { color: i % 4 ? '#b47a3c' : '#3a2416', rough: 0.9,
    pos: [PLATE[0] + Math.cos(i * 2.4) * (0.02 + (i % 4) * 0.014), 0.438, PLATE[2] + Math.sin(i * 2.4) * (0.02 + (i % 4) * 0.014)], rot: [0, i, 0], cast: false }));
  // the note that stands behind the plate ("— MOM" only reads in the reveal)
  const card = s.prim('group', [], { pos: CARD, rot: [-0.3, -0.12, 0] });
  s.prim('box', [0.215, 0.145, 0.006], { color: '#efe6cf', rough: 0.8, parent: card, pos: [0, 0, -0.004] });
  const note = signed => (c, cv) => {
    const W = cv.width, H = cv.height; c.fillStyle = '#fff8e6'; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#d83a3a'; c.lineWidth = 10; c.strokeRect(12, 12, W - 24, H - 24);
    c.fillStyle = '#d83a3a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 92px "DejaVu Sans", sans-serif';
    c.fillText('DO NOT', W / 2, H * (signed ? 0.24 : 0.32)); c.fillText('EAT!', W / 2, H * (signed ? 0.52 : 0.66));
    if (signed) { c.fillStyle = '#2a2a55'; c.font = 'bold 66px "DejaVu Sans", sans-serif'; c.fillText('— MOM', W / 2, H * 0.81); }
  };
  s.noteA = s.label(card, [], { w: 0.2, h: 0.13, bg: '#fff8e6', px: 512, draw: note(false) });
  s.noteB = s.label(card, [], { w: 0.2, h: 0.13, bg: '#fff8e6', px: 512, draw: note(true) });
  // coasters: a stack of three; the top one becomes the "cookie"
  s.stack = [0, 1, 2].map(i => { const g = s.prim('group', [], { pos: [STACK[0], 0.427 + i * 0.0145, STACK[2]] });
    s.prim('cyl', [0.058, 0.058, 0.014], { color: '#b88a55', rough: 0.85, parent: g }); s.prim('cyl', [0.0585, 0.0585, 0.006], { color: '#9a6e3e', rough: 0.85, parent: g }); return g; });
  // the fake cookie in every place it can be
  s.ck = { craft: cookie(s, s.scene, [CRAFT[0], 0.427, CRAFT[2]]), plate: cookie(s, s.scene, [PLATE[0], 0.4425, PLATE[2]]),
    bean: cookie(s, s.scene, [0, 0, 0]), dottie: cookie(s, s.scene, [0, 0, 0]), mom: cookie(s, s.scene, [0, 0, 0], 0.62), floor: cookie(s, s.scene, [1.12, 0.008, -0.3]) };
  for (const k of ['bean', 'dottie', 'mom']) s.scene.remove(s.ck[k].g);
  // the marker
  const marker = parent => { const g = s.prim('group', [], { parent });
    s.prim('cyl', [0.011, 0.011, 0.1], { color: '#2b1a12', rough: 0.4, parent: g }); s.prim('cyl', [0.012, 0.012, 0.03], { color: '#f2efe6', rough: 0.4, parent: g, pos: [0, 0.02, 0] });
    s.prim('cyl', [0.004, 0.009, 0.016], { color: '#1a0f0a', rough: 0.5, parent: g, pos: [0, -0.058, 0] }); return g; };
  s.markerT = marker(s.scene); s.markerT.position.set(-0.1, 0.432, -0.47); s.markerT.rotation.set(0, 0.5, PI / 2);
  Object.assign(s.rest.get(s.markerT), { p: s.markerT.position.clone(), q: s.markerT.quaternion.clone() });
  s.markerH = marker(s.scene); s.scene.remove(s.markerH);
  // Bean's hands get marker stains
  s.beanHands = []; for (const arm of [s.bean.armL, s.bean.armR]) arm.traverse(o => { if (o.isMesh && /Hand/.test(o.name)) { o.material = o.material.clone(); o.userData.skin = o.material.color.clone(); s.beanHands.push(o); } });
}

// hold the fake cookie: local hand space, flat face along the arm's "front"
function give(ch, ck, hand = 'R', on = true, y = -0.3, z = 0.065) { ch.hold('cookie', ck.g, on, hand); ck.g.position.set(0, y, z); ck.g.rotation.set(PI / 2, 0, 0); return ch; }

// state that depends on how far the story is (pure function of the beat index, so frames can render in any order)
const ORDER = ['hook', 'craft', 'perfect', 'clock', 'eyes', 'normal', 'rise', 'sleepwalk', 'crunch', 'table', 'recipe', 'marker', 'sorry', 'notmine', 'whose', 'lights', 'mom', 'note', 'scream', 'outro'];
const I = Object.fromEntries(ORDER.map((id, i) => [id, i]));
const RISE_AT = 0.3;
export function base(s, c) {
  const i = I[c.id];
  s.obj('Cake').visible = false;
  s.setClock(i > I.clock || (i === I.clock && c.t > 0.72) ? '3:00' : '2:59');
  // Dottie sleeps under the blanket until 3 AM
  const asleep = i < I.rise || (i === I.rise && c.t < RISE_AT);
  s.obj('BlanketLump').visible = asleep; s.obj('BlanketPile').visible = !asleep;
  s.obj('LumpEyes').visible = asleep && i >= I.eyes;
  if (asleep) s.dottie.hide(); else s.dottie.at(DT[0], DT[1], -90);
  s.mom.hide();
  // the coaster cookie
  const made = i > I.craft || (i === I.craft && c.t >= c.w('coaster'));
  s.stack[2].visible = !made;
  s.ck.craft.g.visible = i === I.craft && made;
  if (i === I.craft) { const m = c.w('marker') + 0.35; s.ck.craft.chips.forEach((ch, n) => ch.forEach(o => { o.visible = c.t >= m + n * 0.2; })); }
  const grabbed = i > I.sleepwalk || (i === I.sleepwalk && c.t >= c.w('cookie') + 0.25);
  s.ck.plate.g.visible = i > I.perfect && !grabbed;
  s.ck.floor.g.visible = false;
  for (const o of s.crumbs) o.visible = i <= I.perfect || i >= I.sleepwalk;
  const drawing = i === I.craft && c.t >= c.w('marker') - 0.15;
  s.markerT.visible = !drawing;
  const stained = i > I.craft || (i === I.craft && c.t > c.w('marker') + 0.5);
  for (const h of s.beanHands) h.material.color.set(stained ? '#4a2c1c' : '#' + h.userData.skin.getHexString());
  s.noteA.visible = i < I.note; s.noteB.visible = i >= I.note;
  if (i > I.lights) { s.setLights(1); s.setDoor(1); }
  if (i === I.mom || i === I.note || i === I.outro) s.renderer.toneMappingExposure = s.exposure * 0.76;      // close shots under the ceiling light: keep faces and the note from clipping
  s.noteB.material.color.set('#b4b4b4');
}
function beanT(s, p = {}) {           // Bean at the left end of the table
  return s.bean.at(BL[0], BL[1], p.facing ?? 90, 0).pose({ torso: [p.lean ?? 0, p.twist ?? 0, p.side ?? 0], head: p.head ?? [0, 0, 0], lift: p.lift ?? 0 });
}
function kneel(s, c, k = 1, p = {}) { // Bean on his knees, facing Dottie
  return s.bean.at(BL[0], BL[1], 90, 0).pose({ lift: -0.2 * k, legL: -86 * k, legR: -86 * k, torso: [p.lean ?? 6, 0, p.side ?? 0], head: p.head ?? [14, 0, 0] });
}
function dotT(s, p = {}) {            // Dottie at the right end of the table, cookie in her camera-side (left) hand
  const d = s.dottie.at(DT[0], DT[1], p.facing ?? -90, 0).pose({ torso: [p.lean ?? 0, p.twist ?? 0, p.side ?? 0], head: p.head ?? [0, 0, 0], lift: p.lift ?? 0 });
  return p.cookie === false ? d : give(d, s.ck.dottie, 'L');
}
function momAtDoor(s) { s.mom.group.visible = true; return s.mom.at(DOOR[0], DOOR[1], 128).pose({ armL: [58, -42, 0], armR: [58, -42, 0], head: [-4, 0, 6] }); }
const normal = (s, c, look = 0.6) => s.bean.at(BL[0], BL[1], 0, 0)                      // "acting normal": stiff, hands behind the back, whistling at the ceiling
  .pose({ torso: [-4, 0, sin(c.T * 3) * 4], head: [10, 0, sin(c.T * 3) * 6], armL: [-34, 8, 0], armR: [-34, 8, 0], lift: Math.abs(sin(c.T * 3)) * 0.012 })
  .expr({ eyes: 'open', brows: 'raised', mouth: 'o', look: [look, 0.5], sweat: true });

export const beats = [
  // 1 ─ HOOK: Bean next to the empty plate, whispering to camera
  { id: 'hook', line: 'L01', music: 'sneak',
    shots: [{ on: 'bean', dist: 1.05, yaw: 4, pitch: 2 }, plateHero, lumpShot],
    sfx: [{ at: 'w:secret', name: 'shimmer', gain: 0.6 }, { at: 'w:cookie', name: 'chomp', gain: 0.5 }, { at: 'w:wakes', name: 'rumble', gain: 0.5 }, { at: 'w:3', name: 'tick', gain: 0.8 }],
    act(s, c) {
      const ck = c.w('cookie'), she = c.w('she'), pt = seg(c.t, ck - 0.25, ck) * (1 - seg(c.t, she - 0.3, she)), k = seg(c.t, she - 0.2, she + 0.1);
      s.bean.at(BL[0], BL[1], 0, 0).pose({ torso: [8, 0, 0], head: [2, lerp(sin(c.t * 2.2) * 8, 46, Math.max(pt * 0.6, k)), 4],
        armL: [lerp(0, 50, pt), lerp(10, 62, pt), 0], armR: [lerp(96, 20, k), lerp(-24, 10, k), 0] })
        .expr({ eyes: k > 0.5 ? 'wide' : 'half', brows: 'worried', mouth: 'whisper', look: [k > 0.5 ? 0.8 : pt * 0.7, 0], sweat: k > 0.5, blush: 0.3 });
      s.obj('BlanketLump').scale.y = 1 + 0.03 * sin(c.T * 1.6);
    } },
  // 2 ─ "I just need a new one. Brown coaster… marker chips…"
  { id: 'craft', line: 'L02',
    shots: [beanCU(-46, 0.98, 4), { on: 'bean', dist: 1.2, yaw: -18, pitch: 14 }, craftCU],
    sfx: [{ at: 'w:coaster', name: 'pop', gain: 0.6 }, { at: 'w:marker', name: 'click', gain: 0.6 },
      ...[0.4, 0.6, 0.8, 1.0, 1.2, 1.4].map((d, n) => ({ at: 2.9 + d, name: 'squeak', gain: 0.35 })), { at: 'w:chips', name: 'plink', note: 3 }],
    act(s, c) {
      const turn = 1, co = c.w('coaster'), mk = c.w('marker'), take = sin(seg(c.t, co - 0.35, co + 0.25) * PI), draw = c.t >= mk - 0.15, dot = draw ? Math.abs(sin((c.t - mk) * PI / 0.2)) : 0;
      const b = beanT(s, { facing: lerp(0, 90, turn), lean: 12 + 6 * (draw ? 1 : take), head: [-10 - 6 * (draw ? 1 : 0), 0, 0] });
      b.pose({ armL: [20 + 50 * take, -8, 0], armR: draw ? [56 + dot * 7, -22, 0] : [10, 10, 0] });
      if (draw) { b.hold('marker', s.markerH, true, 'R'); s.markerH.position.set(0, -0.31, 0.07); s.markerH.rotation.set(0.5, 0, 0); }
      b.expr(draw ? { eyes: 'squint', brows: 'angry', mouth: 'teeth', look: [0, -0.5] } : { eyes: 'open', brows: 'raised', mouth: 'whisper', look: [0, -0.4] });
    } },
  // 3 ─ "PERFECT."
  { id: 'perfect', line: 'L03', pad: [0.12, 0.5],
    shots: [{ on: 'bean', dist: 1.0, yaw: -38, pitch: -4, up: 0.02 }],
    sfx: [{ at: 0.1, name: 'sparkle', gain: 0.8 }, { at: 0.12, name: 'shimmer', gain: 0.5 }],
    act(s, c) {
      const k = backOut(seg(c.t, 0, 0.3));
      give(beanT(s, { head: [14 * k, 0, -6], lift: 0.03 * sin(seg(c.t, 0, 0.35) * PI) }), s.ck.bean, 'L', true).pose({ armL: [lerp(40, 152, k), 14, 0], armR: [20, 14, 0] })
        .expr({ eyes: 'happy', brows: 'raised', mouth: 'grin', blush: 0.6 });
    } },
  // 4 ─ the clock turns 3:00
  { id: 'clock', dur: 1.4, focus: CLOCK,
    shots: [{ pos: [-0.74, 0.68, -0.95], look: [-0.92, 0.58, -2.0], fov: 32, dolly: [-0.02, -0.01, -0.14] }],
    sfx: [{ at: 0.05, name: 'tick' }, { at: 0.4, name: 'tick' }, { at: 0.72, name: 'ding' }],
    act(s, c) {
      beanT(s, { facing: 0 }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
      const k = seg(c.t, 0.72, 0.95), pop = 1 + 0.16 * sin(k * PI); s.obj('ClockFace').scale.set(pop, pop, 1);
    } },
  // 5 ─ the blanket opens its eyes
  { id: 'eyes', dur: 1.1, focus: LUMP, music: 'spooky',
    shots: [{ pos: [0.6, 0.64, 0.12], look: [0.93, 0.88, -1.8], fov: 30, dolly: [0.04, 0.03, -0.3] }],
    sfx: [{ at: 0.22, name: 'sting' }, { at: 0.2, name: 'rumble', gain: 0.8 }],
    act(s, c) {
      beanT(s, { facing: 0 }).expr({ eyes: 'wide', brows: 'raised', mouth: 'o' });
      const k = backOut(seg(c.t, 0.22, 0.42)); s.obj('LumpEyes').scale.set(1, 1, Math.max(0.001, k));
      s.obj('BlanketLump').scale.setScalar(1 + 0.05 * sin(seg(c.t, 0.22, 0.6) * PI));
    } },
  // 6 ─ "She's up! Act normal!"
  { id: 'normal', line: 'L04',
    shots: [{ on: 'bean', dist: 0.95, yaw: 6, pitch: 3, shake: 0.4 }, { pos: [-0.5, 0.95, 1.15], look: [-0.12, 0.64, -0.9], fov: 46, focus: 'bean' }],
    sfx: [{ at: 0.05, name: 'boing', gain: 0.6 }, { at: 'w:act', name: 'slide', gain: 0.4 }],
    act(s, c) {
      const a = c.w('act'), k = seg(c.t, a - 0.05, a + 0.12);
      if (k < 1) s.bean.at(BL[0], BL[1], 0, 0).pose({ lift: 0.07 * sin(seg(c.t, 0, 0.3) * PI), torso: [0, 0, tremble(c, 0.8)], head: [4, 40 * (1 - k), 0], armL: [150 + sin(c.T * 30) * 20, 20, 0], armR: [150 - sin(c.T * 30) * 20, 20, 0], auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', sweat: true, look: [0.7 * (1 - k), 0] });
      else normal(s, c, 0.3);
      s.obj('BlanketLump').rotation.z = sin(c.T * 7) * 0.05; s.obj('BlanketLump').scale.y = 1 + 0.06 * Math.abs(sin(c.T * 5));
    } },
  // 7 ─ the blanket flies off: Dottie stands up, still asleep
  { id: 'rise', dur: 1.4, inFrame: [],
    shots: [{ pos: [0.12, 1.02, 0.42], look: [0.86, 0.72, -1.6], fov: 46, dolly: [0.05, 0, -0.1], focus: LUMP }],
    sfx: [{ at: 0.28, name: 'whoosh' }, { at: 0.42, name: 'pop', gain: 0.7 }, { at: 0.95, name: 'step', gain: 0.8 }],
    act(s, c) {
      normal(s, c, 0.8);
      const lump = s.obj('BlanketLump'), yank = seg(c.t, 0.1, RISE_AT);
      if (c.t < RISE_AT) { lump.scale.set(1 + 0.15 * yank, 1 + 0.3 * yank, 1 + 0.1 * yank); lump.position.y += 0.1 * yank; return; }
      const k = seg(c.t, RISE_AT, 0.7), pile = s.obj('BlanketPile');
      pile.position.y += sin(k * PI) * 0.35; pile.position.x = lerp(pile.position.x - 0.6, pile.position.x, easeOut(k)); pile.rotation.z = (1 - k) * 2.5;
      const up = easeInOut(seg(c.t, 0.5, 1.2)), p = mix2(DOT, UP, up);
      s.dottie.at(p[0], p[1], 0, lerp(DY, 0, up) + sin(up * PI) * 0.05).pose({ legL: 88 * (1 - up), legR: 88 * (1 - up), armL: [84, 4, 0], armR: [84, 4, 0], head: [-4, 0, 12], torso: [4, 0, sin(c.T * 2.4) * 4], auto: { blink: false } })
        .expr({ eyes: 'closed', brows: 'neutral', mouth: 'smile' });
    } },
  // 8 ─ sleepwalking to the plate: "Mmm… my 3 AM cookie…"
  { id: 'sleepwalk', line: 'L05',
    shots: [{ pos: [1.08, 0.86, 0.85], look: 'dottie', track: true, fov: 42, focus: 'dottie' }, { pos: [0.16, 0.7, -0.14], look: [0.58, 0.47, -0.66], fov: 36, focus: PLATE }],
    sfx: [0.25, 0.7, 1.15, 1.6].map((at, n) => ({ at, name: 'plink', note: n })).concat([{ at: 'w:cookie', name: 'shimmer', gain: 0.5 }]),
    act(s, c) {
      normal(s, c, 0.9);
      const g = c.w('cookie') + 0.25, u = easeInOut(seg(c.t, 0.05, g - 0.45)), { p, h } = along([UP, [1.24, -1.0], DT], u), step = c.t * 2.6 * PI, mv = u > 0 && u < 1 ? 1 : 0;
      const reach = easeOut(seg(c.t, g - 0.4, g)), has = c.t >= g;
      const d = s.dottie.at(p[0], p[1], lerp(h, -90, seg(u, 0.7, 1)), Math.abs(sin(step)) * 0.02 * mv)
        .pose({ legL: sin(step) * 30 * mv, legR: -sin(step) * 30 * mv, torso: [4 + 20 * reach * (has ? 1 - seg(c.t, g, g + 0.3) : 1), 0, sin(step) * 5 * mv], head: [-4, 0, 12 * (1 - reach)],
          armR: [84, 4, 0], armL: [lerp(84, 62, reach), 4, 0], auto: { blink: false } })
        .expr({ eyes: reach > 0.5 ? 'half' : 'closed', brows: 'raised', mouth: 'smile', look: [0, -0.5], blush: 0.4 });
      give(d, s.ck.dottie, 'L', has);
    } },
  // 9 ─ CRUNCH
  { id: 'crunch', dur: 1.3, focus: 'dottie', music: 'stop',
    shots: [{ on: 'dottie', dist: 0.9, yaw: 14, pitch: 0, shake: 0.5, anchor: 0.6 }],
    sfx: [{ at: 0.42, name: 'knock', gain: 1 }, { at: 0.42, name: 'crash', gain: 0.35 }, { at: 0.55, name: 'scratch', gain: 0.6 }],
    act(s, c) {
      normal(s, c, 0.9).expr({ eyes: 'wince', mouth: 'teeth' });
      const up = easeOut(seg(c.t, 0, 0.36)), bit = c.t >= 0.42, rec = seg(c.t, 0.42, 0.6);
      dotT(s, { head: [bit ? 6 : -4, 0, 0], lean: bit ? -6 * rec : 0 }).pose({ armL: [lerp(62, 110, up) - 6 * rec, -30 * up, 0], armR: [10, 10, 0], squash: 1 - 0.08 * sin(rec * PI), auto: { blink: false } })
        .expr(bit ? { eyes: 'shock', brows: 'raised', mouth: 'teeth', sweat: true } : { eyes: 'closed', brows: 'raised', mouth: 'o' });
    } },
  // 10 ─ "Why does my cookie taste like a TABLE?"
  { id: 'table', line: 'L06', music: 'comedy',
    shots: [dotCU(34, 0.95, 3), otsBean],
    sfx: [{ at: 'w:table', name: 'knock', gain: 0.9 }, { at: 1.95, name: 'knock', gain: 0.8 }],
    act(s, c) {
      const tb = c.w('table'), k = seg(c.t, tb - 0.12, tb), bang = c.t > tb ? Math.abs(sin((c.t - tb) * PI / 0.21)) * (1 - seg(c.t, tb + 0.42, tb + 0.5)) : 0;
      dotT(s, { head: [lerp(-8, 2, k), lerp(0, 0, k), 6 * (1 - k)], lean: 6 * k }).pose({ armL: [lerp(84, 52, k) + bang * 14, -4, 0], armR: [0, 12, 0] })
        .expr({ eyes: k > 0.5 ? 'angry' : 'squint', brows: k > 0.5 ? 'angry' : 'skeptic', mouth: 'frown', look: [0, k > 0.5 ? 0 : -0.5] });
      beanT(s, { head: [4, 0, 0], side: tremble(c, 0.3) }).pose({ armL: [-30, 8, 0], armR: [-30, 8, 0] }).expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true });
    } },
  // 11 ─ "Uh… new recipe! Extra crunchy!"
  { id: 'recipe', line: 'L07',
    shots: [beanCU(-44, 0.95, 3), beanCU(-18, 0.78, 5)],
    sfx: [{ at: 'w:new', name: 'plink', note: 2 }, { at: 'w:extra', name: 'squeak', gain: 0.7 }],
    act(s, c) {
      const nw = c.w('new'), ex = c.w('extra'), k = seg(c.t, nw - 0.1, nw + 0.15), e = backOut(seg(c.t, ex - 0.1, ex + 0.15)), sh = sin(c.T * 14) * 6 * k * (1 - e);
      beanT(s, { head: [4, 0, lerp(-8, 8, k)], side: lerp(-3, 3, k) }).pose({ armL: [lerp(-30, 70, k) + sh + 30 * e, lerp(8, 34, k), 0], armR: [lerp(-30, 70, k) - sh + 30 * e, lerp(8, 34, k), 0], lift: 0.03 * sin(e * PI) })
        .expr({ eyes: k < 0.5 ? 'wide' : e > 0.5 ? 'happy' : 'open', brows: e > 0.5 ? 'raised' : 'worried', mouth: 'teeth', sweat: true, blush: 0.4, look: [c.t < nw ? sin(c.t * 9) * 0.8 : 0, 0] });
      dotT(s, { head: [2, 0, 8] }).pose({ armL: [52, -4, 0], armR: [0, 12, 0] }).expr({ eyes: 'half', brows: 'skeptic', mouth: 'flat' });
    } },
  // 12 ─ "Then why are your hands covered in MARKER?"
  { id: 'marker', line: 'L08',
    shots: [dotCU(30, 0.92, 4), { pos: [0.52, 0.76, -0.69], look: [-0.3, 0.6, -0.7], fov: 44, focus: [-0.08, 0.57, -0.7] }],
    sfx: [{ at: 'w:hands', name: 'pop', gain: 0.5 }, { at: 'w:marker', name: 'sting', gain: 0.5 }, { at: 'w:marker', name: 'thud', gain: 0.6 }],
    act(s, c) {
      const h = c.w('hands'), m = c.w('marker'), pt = easeOut(seg(c.t, h - 0.25, h)), hide = easeOut(seg(c.t, m + 0.25, m + 0.5));
      dotT(s, { head: [2, 0, -4], lean: 8 * pt }).pose({ armR: [84 * pt, 6, 0], armL: [30, -4, 0] }).expr({ eyes: 'squint', brows: 'angry', mouth: 'frown' });
      beanT(s, { head: [lerp(4, -14, pt * (1 - hide)), 0, 0], side: tremble(c, 0.4 * hide) }).pose({ armL: [lerp(96, -36, hide), lerp(-26, 8, hide), 0], armR: [lerp(96, -36, hide), lerp(-26, 8, hide), 0], auto: { blink: false } })
        .expr(hide > 0.5 ? { eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true } : { eyes: 'happy', brows: 'raised', mouth: 'teeth', sweat: true, look: [0, -0.4 * pt] });
    } },
  // 13 ─ "Okay! I ate it! I'm sorry!"  (on his knees, bawling)
  { id: 'sorry', line: 'L09',
    shots: [{ on: 'bean', dist: 1.0, yaw: -80, pitch: 14, up: -0.04, anchor: 0.7 }, { on: 'bean', dist: 1.35, yaw: -62, pitch: 30, anchor: 0.7 }, { on: 'bean', dist: 0.74, yaw: -24, pitch: 8, anchor: 0.7 }],
    sfx: [{ at: 0.22, name: 'thud', gain: 0.7 }, { at: 'w:okay', name: 'wah', gain: 0.6 }],
    act(s, c) {
      const k = easeOut(seg(c.t, 0.1, 0.3)), ok = c.w('okay'), loud = c.t >= ok - 0.1, sob = sin(c.T * 13) * 4;
      kneel(s, c, k, { head: [loud ? 18 : -6, 0, sob * 0.6], side: tremble(c, 0.5), lean: loud ? 0 : 14 })
        .pose({ armL: loud ? [128 + sob, -12, 0] : [70, -20, 0], armR: loud ? [128 - sob, -12, 0] : [70, -20, 0], auto: { blink: false, idle: 0.3 } })
        .expr({ eyes: loud ? 'closed' : 'sad', brows: 'sad', mouth: loud ? 'scream' : 'wobble', sweat: true, blush: 0.5 });
      dotT(s, { head: [-8, 0, 6] }).pose({ armL: [30, -4, 0], armR: [0, 12, 0] }).expr({ eyes: 'open', brows: 'raised', mouth: 'smirk', look: [0, -0.4] });
    } },
  // 14 ─ (giggles) "Bean… that wasn't MY cookie."
  { id: 'notmine', line: 'L10',
    shots: [dotCU(34, 0.95, 3), { pos: [-0.9, 0.84, -0.4], look: 'dottie', fov: 40, focus: 'dottie' }, dotCU(22, 0.78, 5)],
    sfx: [{ at: 'w:my', name: 'pop', gain: 0.6 }, { at: 'w:cookie', name: 'sting', gain: 0.45 }],
    act(s, c) {
      const bn = c.w('bean'), my = c.w('my'), gig = 1 - seg(c.t, bn - 0.3, bn - 0.1), k = seg(c.t, my - 0.1, my + 0.1), shake = c.t > my - 0.5 && c.t < my + 0.5 ? sin((c.t - my) * 16) * 14 : 0;
      dotT(s, { head: [gig ? 8 : -6, shake, gig ? 0 : 6], lean: 10 * (1 - gig), lift: Math.abs(sin(c.T * 15)) * 0.018 * gig })
        .pose({ armL: [lerp(30, 64, k), -4, 0], armR: [lerp(0, 40, k), lerp(12, 40, k), 0] })
        .expr(gig ? { eyes: 'happy', brows: 'raised', mouth: 'grin', blush: 0.5 } : { eyes: k > 0.5 ? 'half' : 'open', brows: 'raised', mouth: 'smirk', look: [0, -0.4] });
      kneel(s, c, 1, { head: [16, 0, 0] }).pose({ armL: [lerp(128, 30, 1 - gig), -12, 0], armR: [lerp(128, 30, 1 - gig), -12, 0] })
        .expr(k > 0.5 ? { eyes: 'wide', brows: 'raised', mouth: 'o', look: [0, 0.4] } : { eyes: 'sad', brows: 'sad', mouth: 'wobble', look: [0, 0.4], sweat: true });
    } },
  // 15 ─ "Then… whose cookie was it?"
  { id: 'whose', line: 'L11',
    shots: [{ on: 'bean', dist: 0.92, yaw: -40, pitch: 4, anchor: 1.2 }, { pos: [0.0, 0.66, 0.02], look: [0.62, 0.5, -0.86], fov: 34, focus: CARD }],
    sfx: [{ at: 'w:whose', name: 'slide', gain: 0.35 }, { at: -0.5, name: 'creak', gain: 0.5 }],
    act(s, c) {
      const up = easeInOut(seg(c.t, 0.05, 0.6)), wh = c.w('whose'), look = c.t > wh ? sin((c.t - wh) * 4) * 24 : 0;
      kneel(s, c, 1 - up, { head: [lerp(14, 2, up), look, 6], side: tremble(c, 0.3), lean: 2 }).pose({ armL: [20, 14, 0], armR: [20, 14, 0] })
        .expr({ eyes: 'wide', brows: 'worried', mouth: 'wobble', look: [look / 40, 0], sweat: true });
      dotT(s, { head: [0, 0, 8] }).pose({ armL: [30, -4, 0], armR: [0, 12, 0] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk' });
    } },
  // 16 ─ click. Ceiling light on, door open. Two heads turn.
  { id: 'lights', dur: 1.3, inFrame: [], music: 'stop',
    shots: [{ ...wideFront, dolly: [0, 0, -0.16], focus: 'dottie' }],
    sfx: [{ at: 0.3, name: 'click' }, { at: 0.32, name: 'scratch' }, { at: 0.42, name: 'creak' }],
    act(s, c) {
      const on = c.t >= 0.3, door = easeOut(seg(c.t, 0.42, 0.95)), turn = easeOut(seg(c.t, 0.45, 0.8)); s.setLights(on ? 1 : 0); s.setDoor(door);
      beanT(s, { facing: lerp(90, -24, turn), head: [2, 0, 0] }).pose({ armL: [20, 14, 0], armR: [20, 14, 0], auto: { blink: !on, idle: on ? 0 : 1 } })
        .expr(on ? { eyes: 'shock', brows: 'raised', mouth: 'flat' } : { eyes: 'wide', brows: 'worried', mouth: 'wobble' });
      dotT(s, { head: [0, 34 * turn, 0] }).pose({ armL: [30, -4, 0], armR: [10, 12, 0], auto: { blink: !on, idle: on ? 0 : 1 } })
        .expr(on ? { eyes: 'shock', brows: 'raised', mouth: 'flat', look: [0.6, 0] } : { eyes: 'half', brows: 'raised', mouth: 'smirk' });
      if (on) momAtDoor(s).expr({ eyes: 'half', brows: 'skeptic', mouth: 'smirk' });
    } },
  // 17 ─ Mom in the doorway: "Mine."
  { id: 'mom', line: 'L12', pad: [0.4, 0.5],
    shots: [{ on: 'mom', dist: 1.15, yaw: -18, pitch: -4 }],
    sfx: [{ at: 'w:mine', name: 'boom', gain: 0.9 }],
    act(s, c) {
      const m = c.w('mine'), k = seg(c.t, m - 0.08, m + 0.12);
      momAtDoor(s).pose({ torso: [8 * k, 0, 0], head: [-6 - 6 * k, 0, 8] }).expr({ eyes: k > 0.5 ? 'wide' : 'half', brows: k > 0.5 ? 'angry' : 'skeptic', mouth: 'smirk' });
      frozenKids(s, c);
    } },
  // 18 ─ the note behind the plate: DO NOT EAT! — MOM
  { id: 'note', dur: 1.2, focus: CARD,
    shots: [{ pos: [0.3, 0.64, -0.2], look: [0.65, 0.5, -0.88], fov: 30, dolly: [0.06, -0.01, -0.12], focus: CARD }],
    sfx: [{ at: 0.05, name: 'sting', gain: 0.7 }, { at: 0.1, name: 'ding', gain: 0.7 }],
    act(s, c) { momAtDoor(s); frozenKids(s, c); } },
  // 19 ─ AAAH! RUN!
  { id: 'scream', line: 'L13', also: [{ line: 'L14', at: 0.12 }], inFrame: [], music: 'panic',
    shots: [{ ...wideFront, pos: [0.3, 1.05, 1.9], shake: 1, focus: 'dottie', dolly: [0, 0, 0] }, { pos: [-0.9, 1.35, 1.9], look: 'bean', track: true, fov: 48, focus: 'bean', dolly: [0, 0, 0] }],
    sfx: [{ at: 0.95, name: 'boing', gain: 0.6 }, { at: 1.1, name: 'whoosh' }, { at: 1.35, name: 'whoosh', gain: 0.8 }, { at: 1.25, name: 'knock', gain: 0.6 }],
    act(s, c) {
      momAtDoor(s).pose({ head: [-4, 0, 0] }).expr({ eyes: 'half', brows: 'raised', mouth: 'smirk' });
      const run = seg(c.t, 1.0, c.dur), step = c.t * 10 * PI, flail = sin(c.t * 30) * 25;
      const bp = along([BL, [-0.45, 0.1], [0.7, 0.55], [1.8, 0.35]], easeInOut(run));
      s.bean.at(bp.p[0], bp.p[1], run > 0 ? bp.h : -24, run > 0 ? Math.abs(sin(step)) * 0.05 : sin(sat(c.t / 0.4) * PI) * 0.2)
        .pose({ armL: [168 + flail, 14, 0], armR: [168 - flail, 14, 0], legL: run > 0 ? sin(step) * 48 : 20, legR: run > 0 ? -sin(step) * 48 : -20, torso: [run * 14, 0, 0], auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', sweat: true });
      const drun = seg(c.t, 0.9, c.dur), dp = along([DT, [1.3, -0.25], [1.85, -0.9]], easeInOut(drun)), drop = seg(c.t, 0.9, 1.25);
      s.dottie.at(dp.p[0], dp.p[1], drun > 0 ? dp.h : -90, drun > 0 ? Math.abs(sin(step)) * 0.05 : sin(sat(c.t / 0.4) * PI) * 0.16)
        .pose({ armL: [168 - flail, 14, 0], armR: [168 + flail, 14, 0], legL: drun > 0 ? sin(step) * 48 : 20, legR: drun > 0 ? -sin(step) * 48 : -20, head: [10, drun > 0 ? 0 : 34, 0], torso: [drun * 14, 0, 0], auto: { blink: false } })
        .expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', sweat: true });
      give(s.dottie, s.ck.dottie, 'L', c.t < 0.9);
      if (c.t >= 0.9) { const f = s.ck.floor.g; f.visible = true; f.position.y = lerp(0.9, 0.008, sat(drop) ** 2) + Math.abs(sin(drop * PI * 2)) * 0.05 * (1 - drop); f.rotation.x = (1 - drop) * 5; }
    } },
  // 20 ─ button: Mom tries the "cookie" herself. "Hmm… extra crunchy."
  { id: 'outro', line: 'L15', focus: 'mom', inFrame: ['mom'], music: 'button', pad: [0.55, 0.45],
    shots: [{ on: 'mom', dist: 1.3, yaw: 8, pitch: -2, up: -0.16 }, { on: 'mom', dist: 1.05, yaw: -12, pitch: 0, up: -0.12 }],
    sfx: [{ at: 0.3, name: 'knock', gain: 0.9 }, { at: 0.34, name: 'chomp', gain: 0.8 }, { at: 'w:crunchy', name: 'ding', gain: 0.7 }, { at: -0.35, name: 'chomp', gain: 0.6 }],
    act(s, c) {
      s.bean.hide(); s.dottie.hide(); s.mom.group.visible = true;
      const up = easeOut(seg(c.t, 0.02, 0.28)), bit = c.t >= 0.3, dn = easeOut(seg(c.t, 0.4, 0.75)), cr = c.w('crunchy'), k = seg(c.t, cr - 0.1, cr + 0.1), again = easeOut(seg(c.t, c.dur - 0.5, c.dur - 0.3));
      give(s.mom.at(MOMT[0], MOMT[1], 0, 0), s.ck.mom, 'R', true, -0.3, 0.05).pose({ armR: [lerp(lerp(60, 112, up), 86, dn) + 26 * again, -8 - 8 * again, 0], armL: [0, 10, 0], head: [bit ? 4 : -4, 0, 8 * k], torso: [0, 0, 3 * k] })
        .expr(!bit ? { eyes: 'half', brows: 'raised', mouth: 'o', look: [-0.3, 0.3] } : k > 0.5 ? { eyes: 'happy', brows: 'raised', mouth: 'smile', blush: 0.6 } : { eyes: 'closed', brows: 'raised', mouth: 'flat', blush: 0.3 });
    } },
];

function frozenKids(s, c) {
  beanT(s, { facing: -24, head: [2, 0, 0], side: tremble(c, 0.4) }).pose({ armL: [20, 14, 0], armR: [20, 14, 0], auto: { blink: false, idle: 0 } })
    .expr({ eyes: 'shock', brows: 'worried', mouth: 'wobble', sweat: true });
  dotT(s, { head: [0, 34, 0], side: tremble(c, 0.4) }).pose({ armL: [30, -4, 0], armR: [10, 12, 0], auto: { blink: false, idle: 0 } })
    .expr({ eyes: 'shock', brows: 'worried', mouth: 'wobble', look: [0.6, 0], sweat: true });
}
