// DEC06B: "In This Town, You Swap Bodies With Whoever You Hug"  (genre test 3 of 5: town world, outside narrator, about 97 s; town set by day, 20 townspeople, no title card)
// Pure data + pose functions so the same file drives the renderer and tools/retime.mjs.
// Each beat: { id, line | dur, at:[x,z], shots:[camera setups], cutAt, act(stage, ctx), sfx, music }
// Stage space (blender/library/town.py): x right, y up, z toward the viewer.  Main Street runs along x at z = 0; the square is x -7..7, z -19.5..-4.7 (fountain at 0, -10);
// the park is x 27..45, z 6..22 (plaza strip z 9..10.6).  Facing 0 = toward +z, 90 = toward +x.
// New library assets (blender/library/swap_props.py): lib/char_goat.glb (Gary) and lib/prop_swap_pack.glb (pen, notice board, jail, lectern, wedding arch, veil, bouquet, top hat, ticket).
// Who is in which body: Brick (the teen rig, key "brick") hugs the officer -> Brick drives the officer rig; Gary hugs him -> Brick drives the goat, the goat drives the officer rig;
// the real officer (in the teen rig) hugs his own body -> the officer is back, the goat drives the teen rig.  Voices follow the soul, lips follow the body ("as" in script.json).
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { seg, smooth, easeOut, backOut, lerp, sat, rad } from '../../web/src/engine/util.js';
import { TOWN_SET, townDay } from '../../web/src/lib-views.js';
import { TOWN_CAST } from '../../web/src/town-cast.js';
import * as life from '../../web/src/town-life.js';

export const set = { ...TOWN_SET, bounds: { x: [-45, 48], y: [0.05, 40], z: [-30, 25] } };
const CROWD = ['baker', 'postie', 'mayor', 'grandpa', 'builder', 'florist', 'jogger', 'boss', 'dad', 'mum', 'fishmonger', 'artist', 'kid_backpack', 'kid_afro', 'pickle'];
export const characters = { kid: TOWN_CAST.kid_cap, girl: TOWN_CAST.kid_pigtails, grandma: TOWN_CAST.grandma, officer: TOWN_CAST.officer, brick: TOWN_CAST.teen, ...Object.fromEntries(CROWD.map(i => [i, TOWN_CAST[i]])) };
const ALL = Object.keys(characters);

const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI;
const hash = i => { const x = sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };

// ---- marks [x, z]
const HZ = -6.0;                                   // the strip in front of the fountain where most of the town gags happen
const NB = [5.0, -5.4];                            // the notice board "DAYS SINCE LAST HUG"
const WA = [0, -6.75];                             // the wedding arch
const LC = [0, -17.4], JL = [2.4, -17.0];          // the lectern and the jail in front of the town hall
const PEN = [41.9, 6.9];                           // Gary's pen in the park: the gap in its front rail is at (41.9, 8.2)
const G0 = [41.1, 6.5], G1 = [41.78, 6.95], OFP = [41.9, 7.55], HAY = [42.7, 6.4];      // Gary at home, Gary hugging, where the officer stops, where the goat-in-a-body eats
const GP = [-2.9, -5.8], PG = [-2.42, -5.8];       // grandma, Poppy hugging her
const OF = [0.5, -6.0], BR = [-0.03, -5.9];        // the officer on his beat, Brick hugging him
const MT = [12.0, -3.6];                           // Max taunting on the sidewalk

// ---- setup (runs once)
export async function setup(s, THREE) {
  townDay(s, THREE, {}); s.T3 = THREE; s.lib = {};
  const gl = new GLTFLoader(), reg = (o, v = true) => { o.visible = v; s.rest.set(o, { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), v }); return o; };
  const load = async f => { const g = (await gl.loadAsync('/models/lib/' + f)).scene; g.position.set(0, -50, 0); s.scene.add(g); g.updateMatrixWorld(true);
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } if (o.name) s.lib[o.name] = o; }); return g; };
  await load('prop_town_pack.glb'); s.scene.attach(s.lib.DogRoot);
  await load('char_goat.glb'); await load('prop_swap_pack.glb');
  const L = s.lib; s.scene.add(L.GoatRoot);
  s.goatRest = Object.fromEntries(['GoatHip', 'GoatLegBL', 'GoatLegBR', 'GoatLegFL', 'GoatLegFR', 'GoatNeck', 'GoatHead', 'GoatJaw', 'GoatEarL', 'GoatEarR', 'GoatTail'].map(n => [n, L[n].rotation.clone()]));
  const fix = (n, x, z, ry = 0) => { const o = L[n]; s.scene.add(o); o.position.set(x, 0, z); o.rotation.set(0, rad(ry), 0); return o; };
  fix('GoatPen', PEN[0], PEN[1]); fix('NoticeBoard', NB[0], NB[1]); fix('JailCage', JL[0], JL[1]); fix('Lectern', LC[0], LC[1]); fix('WeddingArch', WA[0], WA[1]);
  const cl = (n, parent, pos = [0, 0, 0], sc = 1, rot = [0, 0, 0]) => { const o = L[n].clone(true); parent.add(o); o.position.set(...pos); o.rotation.set(...rot); o.scale.setScalar(sc); return reg(o, false); };
  const F = 'bold 135px "DejaVu Sans", sans-serif';
  s.label(L.GoatPenSignLabel, ['DO NOT HUG', 'THE GOAT'], { w: 0.9, h: 0.5, bg: '#FFFFFF', color: '#C8102E', font: F });
  s.label(L.JailLabel, ['JAIL'], { w: 1.0, h: 0.3, bg: '#FFFFFF', color: '#22242C', font: 'bold 230px "DejaVu Sans", sans-serif' });
  s.label(L.Lectern, ['MAYOR'], { w: 0.5, h: 0.15, bg: '#F2C14E', color: '#22242C', font: 'bold 210px "DejaVu Sans", sans-serif' }).position.set(0, 0.87, 0.214);
  const days = num => reg(s.label(L.NoticeBoardLabel, [], { w: 1.3, h: 0.86, bg: '#F7EBCF', draw(c, cv) { c.fillStyle = '#22242C'; c.font = 'bold 118px "DejaVu Sans", sans-serif';
    c.fillText('DAYS SINCE', cv.width / 2, cv.height * 0.16); c.fillText('LAST HUG', cv.width / 2, cv.height * 0.37); c.fillStyle = '#C8102E'; c.font = 'bold 300px "DejaVu Sans", sans-serif'; c.fillText(num, cv.width / 2, cv.height * 0.73); } }), false);
  s.days47 = days('47'); s.days0 = days('0'); s.days0.position.z = 0.003;
  // the swap: two souls change places in a flash
  s.orbA = s.prim('sphere', [0.1], { color: '#7FE9FF', emissive: '#7FE9FF', ei: 2.2, cast: false, visible: false });
  s.orbB = s.prim('sphere', [0.1], { color: '#FF8AD8', emissive: '#FF8AD8', ei: 2.2, cast: false, visible: false });
  s.flash = s.addLight('point', { color: '#ffffff', distance: 9 }); s.fill = s.addLight('point', { color: '#fff1dd', distance: 12 });
  // hats: the bride's veil and the groom's top hat (and the other way round after the hug), the dog's top hat
  const hatSc = ch => ch.headR / 0.11 * 0.62;
  s.veilF = cl('Veil', s.florist.head, [0, s.florist.headH, 0], s.florist.headR / 0.17); s.veilB = cl('Veil', s.boss.head, [0, s.boss.headH, 0], s.boss.headR / 0.17);
  s.hatB = cl('TopHat', s.boss.head, [0, s.boss.headH, 0], hatSc(s.boss)); s.hatF = cl('TopHat', s.florist.head, [0, s.florist.headH, 0], hatSc(s.florist));
  s.hatDog = cl('TopHat', L.DogHead, [0, 0.105, 0.0], 0.85);
  const inHand = o => { const g = s.prim('group', [], { pos: [0, -0.37, 0.05] }); g.add(o); o.position.set(0, 0, 0); s.scene.remove(g); return g; };
  s.bouquet = inHand(cl('Bouquet', s.scene, [0, 0, 0], 1.25)); s.bouquet.children[0].visible = true; s.rest.get(s.bouquet.children[0]).v = true;
  // the red ball Brick slaps away, two ice creams, Poppy's homework, three tickets, the flower the goat-in-a-body chews
  s.ball = s.prim('sphere', [0.12], { color: '#D0122F', rough: 0.45, visible: false });
  const iceMk = () => { const g = s.prim('group', [], { pos: [0, -0.37, 0.06] }); s.prim('cyl', [0.045, 0.006, 0.15], { color: '#D9A066', parent: g }); s.prim('sphere', [0.062], { color: '#FF8FB8', rough: 0.4, parent: g, pos: [0, 0.1, 0] });
    s.prim('sphere', [0.048], { color: '#FFF3D6', rough: 0.4, parent: g, pos: [0, 0.17, 0] }); s.scene.remove(g); return g; };
  s.iceK = iceMk(); s.iceO = iceMk();
  s.paper = s.prim('group', [], { pos: [0, -0.4, 0.05] }); s.prim('box', [0.2, 0.26, 0.008], { color: '#FFFFFF', parent: s.paper }); for (let i = 0; i < 4; i++) s.prim('box', [0.14, 0.014, 0.01], { color: '#3B6FD9', parent: s.paper, pos: [0, 0.08 - i * 0.05, 0] }); s.scene.remove(s.paper);
  s.tickets = [0, 1, 2, 3].map(() => cl('Ticket', s.scene, [0, 0, 0], 1.5));
  s.flower = s.prim('group', [], { parent: s.brick.head, pos: [0, s.brick.headH * 0.24, s.brick.headR * 0.95], visible: false });
  s.prim('cyl', [0.008, 0.008, 0.2], { color: '#2E7D5B', parent: s.flower, pos: [0.08, 0, 0.02], rot: [0, 0, 1.4] }); s.prim('sphere', [0.045], { color: '#F2C14E', parent: s.flower, pos: [0.19, 0.02, 0.02] });
  for (let i = 0; i < 5; i++) s.prim('sphere', [0.032], { color: '#FF6FAE', parent: s.flower, pos: [0.19 + 0.05 * cos(i * 1.257), 0.02 + 0.05 * sin(i * 1.257), 0.02] });
}

// ---- the story in order (frames render in any order: everything below is a pure function of the beat and its time)
const ORDER = ['hook', 'nohug', 'wedding', 'dog', 'best', 'poppy', 'school', 'homework', 'gary', 'everyone', 'brick', 'chase', 'tired', 'law', 'tickets', 'stuck', 'plan', 'taunt', 'ran', 'nono', 'imgoat', 'back', 'polite', 'hugsnow', 'wave'];
const I = Object.fromEntries(ORDER.map((id, i) => [id, i]));
export function base(s, c) {
  const i = I[c.id], at = AT[c.id] ?? [0, 0], L = s.lib;
  for (const n of ALL) s[n].hide();
  life.townAmbient(s, c.T, { wind: 0.5, hour: 10.2 });
  life.dog(L, c.T, { at: [0, -50, 0], heading: 0 }); L.DogRoot.scale.setScalar(1);
  L.GoatRoot.visible = false;
  L.WeddingArch.visible = i === I.wedding; L.Lectern.visible = i >= I.dog; L.JailCage.visible = i >= I.tickets;
  s.days47.visible = i < I.nohug; s.days0.visible = i >= I.nohug;
  s.fill.position.set(at[0], 2.2, at[1] + 3.2); s.fill.intensity = 5;
  s.obj('ShopWindowBroken').visible = false; s.obj('ShopWindowGlass').visible = true;
}

// ---- helpers
const put = (s, n, x, z, f = 0, y = 0) => { s[n].group.visible = true; return s[n].at(x, z, f, y); };
const stand = (s, c, n, p, f = 0, ex = {}, mood = 'calm') => { const ch = put(s, n, p[0], p[1], f); life.idle(ch, c.T, { mood }); return ch.expr({ eyes: 'open', brows: 'neutral', mouth: 'smile', ...ex }); };
// somebody stands at p and watches a point.  o: mood, ex, ly (height of the point), re: [t0, kind, opts], f
function watch(s, c, n, p, look, o = {}) {
  const ch = put(s, n, p[0], p[1], o.f ?? faceTo(p, look)); life.idle(ch, c.T, { mood: o.mood ?? 'calm' });
  life.lookAt(ch, [look[0], o.ly ?? 0.9, look[1]], o.amt ?? 0.9);
  ch.expr({ eyes: 'open', brows: 'raised', mouth: 'flat', ...(o.ex || {}) });
  if (o.re) life.react(ch, c.t, o.re[0], o.re[1], o.re[2] || {});
  return ch;
}
// walk or run along a path, then stand at its end.  o: gait, f (facing at the end), mood, look
function go(s, c, n, path, t0, speed, o = {}) {
  const ch = put(s, n, 0, 0), tot = life.pathLength(path), d = life.travel(o.t ?? c.t, t0, speed, { accel: o.accel ?? 0.3, stopAt: tot }), done = d >= tot - 0.02;
  if (!done) life.walk(ch, path, d, c.T, { gait: o.gait ?? 'run', look: o.look });
  else { const e = path.at(-1); ch.at(e[0], e[1], o.f ?? faceTo(path.at(-2), e)); life.idle(ch, c.T, { mood: o.mood ?? 'calm' }); }
  return { ch, done, d, tot };
}
const chest = (ch, k = 0.62) => [ch.group.position.x, ch.group.position.y + ch.height * k, ch.group.position.z];
// THE SWAP: u = seconds since the flash; a, b = [x, y, z] of the two chests.  Two souls arc over the heads and change places.
function swapFx(s, c, u, a, b) {
  if (u < 0 || u > 1.4) return;
  const k = sat(u / 0.6), e = smooth(k), arc = sin(k * PI), dx = b[0] - a[0], dz = b[2] - a[2], len = Math.hypot(dx, dz) || 1, nx = -dz / len, nz = dx / len;
  s.flash.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.5, (a[2] + b[2]) / 2 + 0.7); s.flash.intensity = 34 * Math.exp(-u * 7);
  [[s.orbA, a, b, 1], [s.orbB, b, a, -1]].forEach(([o, p, q, sg]) => {
    o.visible = u < 0.72; o.position.set(lerp(p[0], q[0], e) + nx * sg * 0.22 * arc, lerp(p[1], q[1], e) + 0.62 * arc, lerp(p[2], q[2], e) + nz * sg * 0.22 * arc + 0.18 * arc);
    o.scale.setScalar((1 + 0.3 * sin(c.T * 34 + sg)) * (u < 0.6 ? 1 : 1 - (u - 0.6) / 0.12)); });
}
const SWAP = (at, g = 1) => [{ at, name: 'shimmer', gain: 0.75 * g }, { at, name: 'pop', gain: 0.8 * g }, { at: typeof at === 'string' ? at + '+0.3' : at + 0.3, name: 'sparkle', gain: 0.6 * g }];
// arms round somebody: k = how tight (0..1), up = how high the arms reach (a kid hugging a grown-up reaches up)
const hugPose = (ch, k, sg = 1, up = 78) => ch.pose({ armL: [up * k, -14 * k, 0], armR: [up * k, -14 * k, 0], torso: [8 * k, 0, 3 * k * sg], head: [-4 * k, 0, 9 * k * sg] });
// "what happened to my hands": u = seconds since the swap
const handsPose = (ch, u, T) => { const k = smooth(seg(u, 0.3, 0.55)), up = smooth(seg(u, 0.95, 1.15));
  ch.pose({ armL: [58 * k * (1 - up) + 30 * up, 10 + 30 * up, 0], armR: [58 * k * (1 - up) + 30 * up, 10 + 30 * up, 0], head: [-24 * k * (1 - up), 0, 0], torso: [6 * k * (1 - up) - 8 * up, 0, 0], auto: { blink: false } })
    .expr(up > 0.5 ? { eyes: 'shock', brows: 'worried', mouth: 'scream' } : { eyes: 'shock', brows: 'raised', mouth: 'o' }); return ch; };
// a goat inside a human body: bent forward, chewing sideways, staring
const goatish = (ch, T, o = {}) => ch.pose({ torso: [o.bend ?? 34, 0, 0], head: [-(o.bend ?? 34) * 0.55 + (o.up ?? 0), 10 * sin(T * 1.3), 4 * sin(T * 9)], armL: [16, 8, 0], armR: [16, 8, 0], auto: { blink: false } })
  .expr({ eyes: 'half', brows: 'neutral', mouth: sin(T * 9) > 0 ? 'o' : 'flat', look: [0.6 * sin(T * 0.9), 0] });
// GARY.  o: rear (0..1 up on his hind legs), spread (front legs out wide for a hug), dist (metres walked), jaw, chew, neck, nod, turn, tilt, ears, y, scale
function goat(s, c, x, z, h, o = {}) {
  const L = s.lib, R = s.goatRest, r = n => { L[n].rotation.copy(R[n]); return L[n].rotation; }, T = c.T, rear = o.rear ?? 0, sp = o.spread ?? 0, sw = o.dist != null ? sin(o.dist * 9) * 0.5 * (1 - rear) : 0;
  const hop = o.dist != null ? Math.abs(sin(o.dist * 9)) * (0.02 + 0.07 * rear) : 0;
  L.GoatRoot.visible = true; L.GoatRoot.position.set(x, (o.y ?? 0) + hop, z); L.GoatRoot.rotation.set(0, rad(h), 0); L.GoatRoot.scale.setScalar(o.scale ?? 1.15);
  r('GoatHip').x -= rad(66) * rear;
  r('GoatLegBL').x += sw + 0.25 * rear * sin((o.dist ?? 0) * 9); r('GoatLegBR').x += -sw - 0.25 * rear * sin((o.dist ?? 0) * 9);
  const fl = r('GoatLegFL'), fr = r('GoatLegFR'), paddle = rear * (1 - sp) * 0.35 * sin(T * 13);
  fl.x += -sw - 0.55 * rear * (1 - 0.5 * sp) + paddle; fr.x += sw - 0.55 * rear * (1 - 0.5 * sp) - paddle; fl.z += 1.05 * sp; fr.z -= 1.05 * sp;
  r('GoatNeck').x += (o.neck ?? 0) + 0.7 * rear;
  const hd = r('GoatHead'); hd.x += (o.nod ?? 0) + 0.25 * rear; hd.y += o.turn ?? 0; hd.z += o.tilt ?? 0;
  const jw = r('GoatJaw'); jw.x += o.jaw ?? (o.chew ? 0.16 * Math.max(0, sin(T * 8.5)) : 0); jw.y += o.chew ? 0.22 * sin(T * 8.5 + 1.2) : 0;
  const ea = (o.ears ?? 0) + 0.12 * sin(T * 2.7); r('GoatEarL').z += ea; r('GoatEarR').z -= ea;
  r('GoatTail').y += 0.5 * sin(T * 11) * (o.wag ?? 0.4);
  return L.GoatRoot;
}
const goatHead = (s, k = 0.78) => { const p = s.lib.GoatRoot.position; return [p.x, p.y + k, p.z]; };
const dogAt = (s, c, x, z, heading, o = {}) => { life.dog(s.lib, c.T, { at: [x, o.y ?? 0, z], heading, ...o }); if (o.scale) s.lib.DogRoot.scale.setScalar(o.scale); s.hatDog.visible = !!o.hat; };
const stick = (s, i, ch, on = true) => { const t = s.tickets[i], f = ch.facing(), g = ch.group.position; t.visible = on; t.position.set(g.x + sin(f) * ch.height * 0.17, ch.height * 0.6, g.z + cos(f) * ch.height * 0.17); t.rotation.set(0, f, 0.12 - 0.1 * i); };

// The hook (also the last shot, so the end runs into frame 1): two friends wave, open their arms, hug, flash, and stare at hands that are not theirs.  t < 0 = before frame 1.
const HK_FLASH = 2.8;
function hookScene(s, c, t) {
  const tot = 1.17, d = life.travel(t, -0.2, 1.0, { accel: 0.3, stopAt: tot }), u = t - HK_FLASH, open = smooth(seg(t, -0.55, 0.15)), k = smooth(seg(d, 0.9, tot)) * (1 - smooth(seg(u, 0.25, 0.5)));
  for (const [n, sg] of [['builder', -1], ['artist', 1]]) {
    const ch = put(s, n, sg * (0.28 + 0.36 * smooth(seg(u, 0.3, 0.6))), HZ, -sg * 90), moving = d > 0.01 && d < tot - 0.01;
    if (moving) life.walk(ch, [[sg * 1.45, HZ], [sg * 0.28, HZ]], d, c.T, { gait: 'walk' }); else { if (d <= 0.01) ch.at(sg * 1.45, HZ, -sg * 90); life.idle(ch, c.T, { mood: 'happy' }); }
    if (u < 0.25) { ch.pose({ armL: [lerp(22, 78, k), lerp(78 * open, -14, k), 0], armR: [lerp(22, 78, k), lerp(sg > 0 ? 150 - 72 * open + 12 * sin(c.T * 11) * (1 - open) : 78 * open, -14, k), 0], torso: [8 * k, 0, 3 * k * sg], head: [-4 * k, 0, 9 * k * sg] })
      .expr({ eyes: 'happy', brows: 'raised', mouth: 'grin', blush: 0.3 }); }
    else handsPose(ch, u, c.T);
  }
  swapFx(s, c, u, chest(s.builder), chest(s.artist));
  // the town sees it happen
  [['kid_afro', [-1.0, -7.25]], ['grandpa', [1.05, -7.3]], ['mum', [-1.75, -7.9]], ['postie', [1.9, -7.8]]].forEach(([n, p], j) => {
    const ch = watch(s, c, n, p, [0, HZ], { ex: t > 0.9 ? { eyes: 'wide', brows: 'worried', mouth: 'o' } : { eyes: 'open', mouth: 'smile' } });
    if (t > 0.8) life.react(ch, t, 0.9 + 0.12 * j, 'gasp', { stay: true }); if (u > 0) life.react(ch, t, HK_FLASH + 0.1 * j, 'leanBack', { stay: true }); });
}

// The run into the pen (the end of "ran" and the start of "nono"): u = seconds since the park shot starts.
const CH_MAX = [[35.5, 9.8], [41.0, 9.5], [41.9, 8.3], [42.5, 7.2], [43.0, 6.2]], CH_OFF = [[35.5, 9.8], [41.0, 9.5], [41.9, 8.3], OFP];
function penChase(s, c, u) {
  const sp = 4.6, dm = sp * (u + 0.75), totM = life.pathLength(CH_MAX), dof = Math.max(0.01, sp * (u + 0.75) - 2.7), totO = life.pathLength(CH_OFF);
  const k = put(s, 'kid', 0, 0);
  if (dm < totM) { life.walk(k, CH_MAX, dm, c.T, { gait: 'run' }); k.expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' }); }
  else { const a = sat((dm - totM) / sp / 0.5), land = (dm - totM) / sp - 0.5;      // over the back rail
    k.at(lerp(43.0, 43.45, a), lerp(6.2, 4.75, a), 165, 0.95 * sin(a * PI)); life.idle(k, c.T, { mood: 'happy' });
    if (a < 1) k.pose({ armL: [150, 20, 0], armR: [150, 20, 0], legL: 50, legR: -30, torso: [20, 0, 0] }); else { k.at(43.45, 4.75, lerp(165, -20, smooth(sat(land / 0.3)))); k.pose({ squash: 1 - 0.15 * Math.exp(-land * 9) * cos(land * 18) }); }
    k.expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' }); }
  const o = put(s, 'officer', 0, 0), stop = dof >= totO - 0.02, since = (dof - totO) / sp;
  if (!stop) { life.walk(o, CH_OFF, Math.min(dof, totO), c.T, { gait: 'run' }); o.pose({ armR: [150, 10, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'teeth' }); }
  else { o.at(OFP[0], OFP[1], 180); life.idle(o, c.T, { mood: 'nervous' }); const sk = Math.exp(-since * 5);
    o.pose({ torso: [-14 * sk - 6, 0, 0], armL: [30, 30, 0], armR: [30, 30, 0], legL: 14 * sk, legR: -8 * sk }).expr({ eyes: since > 0.25 ? 'shock' : 'wide', brows: 'worried', mouth: since > 0.25 ? 'o' : 'teeth' }); }
  return { stop, since, max: dm };
}

// ---- cameras that are used more than once
const stripWide = { pos: [0, 1.2, -1.4], look: [0, 0.85, HZ], fov: 56 };                        // frame 1 and the last frame
const penWide = { pos: [43.6, 1.5, 11.7], look: [41.45, 0.8, 8.0], fov: 56 };
const runAtCam = { pos: [4.5, 1.0, -2.7], look: [-4, 0.7, -3.6], fov: 50 };                      // down the sidewalk: they run at the camera, every single day

export const beats = [
  // 1 ─ HOOK: the rule, shown on two strangers
  { id: 'hook', line: 'L01', at: [0, HZ], music: 'sneak', pad: [0.08, 0.7], cutAt: [1.45, 2.75],
    shots: [stripWide, { pos: [0.95, 1.25, -3.5], look: [0, 1.0, HZ], fov: 42 }, { pos: [0, 1.25, -2.9], look: [0, 1.0, HZ], fov: 52, shake: 0.5 }],
    sfx: [{ at: 0.2, name: 'step', gain: 0.5 }, { at: 0.55, name: 'step', gain: 0.5 }, { at: 0.9, name: 'step', gain: 0.5 }, { at: 1.3, name: 'squish', gain: 0.5 }, ...SWAP(HK_FLASH), { at: 3.75, name: 'sting', gain: 0.45 }],
    act(s, c) { hookScene(s, c, c.t); } },
  // 2 ─ so nobody hugs: the counter goes back to zero, people wave from very far away
  { id: 'nohug', line: 'L02', at: [2, HZ], pad: [0.1, 0.35], cutAt: [1.7, 2.9],
    shots: [{ pos: [NB[0] - 0.05, 1.6, -2.0], look: [NB[0], 1.5, NB[1]], fov: 50 }, { pos: [-6.0, 1.2, 1.7], look: [-6.0, 0.95, -3.4], fov: 50 }, { pos: [0, 9.5, -2.2], look: [0, 0, -10.2], fov: 60 }],
    sfx: [{ at: 0.5, name: 'click', gain: 0.8 }, { at: 0.55, name: 'wah', gain: 0.5 }, { at: 1.9, name: 'squeak', gain: 0.4 }, { at: 2.3, name: 'squeak', gain: 0.4 }, { at: 3.3, name: 'blip', gain: 0.4 }, { at: 3.6, name: 'blip', gain: 0.4 }, { at: 3.9, name: 'blip', gain: 0.4 }],
    act(s, c) {
      const t = c.t;
      if (t < 1.7) {      // the postie turns the number back to 0
        const flip = t - 0.5, p = put(s, 'postie', NB[0] - 0.7, -4.8, faceTo([NB[0] - 0.7, -4.8], NB)); life.idle(p, c.T, {});
        p.pose({ armR: [150 * smooth(seg(t, 0.1, 0.45)) * (1 - smooth(seg(t, 0.8, 1.2))), 4, 0], head: [10, 0, 0] }).expr({ eyes: 'half', brows: 'worried', mouth: 'flat' }); if (t > 0.9) life.react(p, t, 0.9, 'shake');
        s.days47.visible = flip < 0; s.days0.visible = flip >= 0; const m = flip < 0 ? s.days47 : s.days0; m.scale.y = flip < 0 ? 1 - 0.9 * sat((flip + 0.08) / 0.08) : backOut(sat(flip / 0.16));
      } else if (t < 2.9) {      // two neighbours: a stiff wave from three steps away
        for (const [n, x, f, t0] of [['mum', -6.75, 90, 1.75], ['dad', -5.25, -90, 1.95]]) { const ch = stand(s, c, n, [x, -3.4], f, { eyes: 'wide', brows: 'worried', mouth: 'teeth' }, 'nervous'); life.react(ch, t, t0, 'wave', { stay: true }); ch.pose({ torso: [-8, 0, 0] }); }
      } else {      // the whole square: everybody keeps their distance
        [['mum', -3.1, -6.6], ['dad', 3.2, -6.4], ['baker', -5.4, -9.8], ['florist', 5.4, -10.2], ['jogger', -3.3, -14.0], ['boss', 3.4, -14.3], ['fishmonger', 0, -16.4], ['grandpa', 0.2, -5.6], ['kid_backpack', -5.6, -13.2], ['pickle', 5.8, -6.2]].forEach(([n, x, z], j) => {
          const ch = stand(s, c, n, [x, z], faceTo([x, z], [0, -10]) + 180 * (j % 2), { eyes: 'happy', mouth: 'smile' }); life.react(ch, t, 2.6 + 0.5 * hash(j), 'wave', { stay: true }); });
      }
    } },
  // 3 ─ the last wedding: they hugged, and they still argue about who is who
  { id: 'wedding', line: 'L03', at: [0, HZ], pad: [0.1, 0.45], cutAt: [1.25, 3.0],
    shots: [{ pos: [0, 1.3, -1.6], look: [0, 1.1, -6.3], fov: 54 }, { pos: [-0.7, 1.25, -3.3], look: [0, 1.05, HZ], fov: 44, shake: 0.3 }, { pos: [0.25, 1.25, -3.0], look: [0, 1.05, HZ], fov: 48 }],
    sfx: [{ at: 0.3, name: 'jingle', gain: 0.4 }, { at: 2.2, name: 'squish', gain: 0.5 }, ...SWAP(2.62), { at: 3.4, name: 'blip', gain: 0.5 }, { at: 3.75, name: 'blip', gain: 0.5 }, { at: 4.1, name: 'blip', gain: 0.5 }, { at: 'w:who+0.42', name: 'pop', gain: 0.8 }, { at: 'w:who+0.5', name: 'boing', gain: 0.5 }],
    act(s, c) {
      const t = c.t, hugT = c.w('hugged'), fl = 2.62, u = t - fl, k = smooth(seg(t, hugT - 0.25, hugT + 0.1)) * (1 - smooth(seg(u, 0.2, 0.45))), sw = t > c.w('who', 1) + 0.02, ap = 0.27 + 0.2 * (1 - smooth(seg(t, hugT - 0.4, hugT))) + 0.3 * smooth(seg(u, 0.25, 0.55));
      const b = put(s, 'florist', -ap, HZ, 90), g = put(s, 'boss', ap, HZ, -90); life.idle(b, c.T, { mood: 'happy' }); life.idle(g, c.T, { mood: 'happy' });
      s.veilF.visible = !sw; s.hatB.visible = !sw; s.veilB.visible = sw; s.hatF.visible = sw; b.hold('bouquet', s.bouquet, true, 'L');
      if (u < 0.25) { for (const [ch, sg] of [[b, -1], [g, 1]]) { hugPose(ch, k, sg); ch.pose(k < 0.05 ? { armR: [42, -6, 0], armL: sg > 0 ? [42, -6, 0] : [30, 10, 0] } : {}).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile', blush: 0.5 }); } }
      else if (u < 0.95) { handsPose(b, u, c.T); handsPose(g, u, c.T); }
      else { const turn = Math.floor((t - fl) / 0.42) % 2;      // "I'm the bride!"  "No, I'M the bride!"
        for (const [ch, me] of [[b, 0], [g, 1]]) { const on = turn === me, j = sin(c.T * 13); ch.pose({ armR: on ? [84 + 6 * j, 0, 0] : [30, 34, 0], armL: on ? [20, 30, 0] : [50, 24, 30], torso: [on ? 9 : -5, 0, 0], head: [0, 0, on ? 6 : -6] }).expr({ eyes: 'angry', brows: 'angry', mouth: on ? 'scream' : 'teeth' }); } }
      swapFx(s, c, u, chest(b), chest(g));
      [['grandpa', [-1.2, -7.4]], ['fishmonger', [1.2, -7.4]], ['kid_backpack', [-0.5, -7.9]], ['baker', [0.55, -8.0]]].forEach(([n, p], j) => {
        const ch = watch(s, c, n, p, [0, HZ], { ex: u > 0 ? { eyes: 'wide', brows: 'worried', mouth: 'teeth' } : { eyes: 'happy', mouth: 'smile' } });
        if (u < 0) life.react(ch, t, 0.2 + 0.3 * j, j % 2 ? 'cheer' : 'wave', { hold: 1.2 }); else life.react(ch, t, fl + 0.5 + 0.2 * j, j % 2 ? 'facepalm' : 'leanBack', { stay: true }); });
    } },
  // 4 ─ the mayor hugged his dog; the dog runs the town now
  { id: 'dog', line: 'L04', at: [-4.6, -3.6], pad: [0.1, 0.3], cutAt: [2.2],
    shots: [{ pos: [-4.55, 0.85, -0.7], look: [-4.6, 0.55, -3.6], fov: 50, shake: 0.2 }, { pos: [0, 1.75, -13.3], look: [0, 1.0, -17.2], fov: 52 }],
    sfx: [{ at: 0.2, name: 'bark', gain: 0.6 }, { at: 0.95, name: 'squish', gain: 0.5 }, ...SWAP(1.66), { at: 2.3, name: 'jingle', gain: 0.5 }, { at: 2.7, name: 'bark', gain: 0.7 }, { at: 3.3, name: 'bark', gain: 0.7 }],
    act(s, c) {
      const t = c.t, fl = 1.66, u = t - fl;
      if (t < 2.2) {
        const DP = [[-2.4, -3.5], [-4.42, -3.6]], tot = life.pathLength(DP), d = life.travel(t, -0.3, 2.3, { accel: 0.2, stopAt: tot }), p = life.along(DP, d), bend = smooth(seg(t, 0.35, 0.95)) * (1 - smooth(seg(u, 0.2, 0.5)));
        dogAt(s, c, p.x, p.z, -90, { dist: d < tot - 0.02 ? d : null, excited: u > 0.2 ? 0 : 1, sit: u > 0.3 ? 0 : smooth(seg(d, tot - 0.2, tot)) * 0.5 });
        const m = put(s, 'mayor', -5.0, -3.6, 90, u > 0.3 ? -0.3 * smooth(seg(u, 0.3, 0.5)) : 0); life.idle(m, c.T, { mood: 'happy' });
        if (u < 0.3) m.pose({ torso: [46 * bend, 0, 0], armL: [70 * bend, -8, 0], armR: [70 * bend, -8, 0], head: [-20 * bend, 0, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
        else m.sit().pose({ armL: [62, 8, 0], armR: [62, 8, 0], torso: [6, 0, 0], head: [4, 0, 8 * sin(c.T * 10)] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'open' });      // he sits up and begs
        swapFx(s, c, u, [-4.95, 0.75, -3.6], [p.x, 0.35, p.z]);
      } else {
        dogAt(s, c, LC[0], LC[1] - 0.52, 0, { y: 0.84, excited: 1, hat: true });
        const a = c.T * 3.4, j = sin(c.T * 15), m = put(s, 'mayor', -0.8 + 0.3 * sin(a), -16.9 + 0.3 * cos(a), a * 180 / PI + 90);      // the mayor's body chases its own tail
        m.pose({ legL: 34 * j, legR: -34 * j, armL: [66, 8, 0], armR: [66, 8, 0], torso: [24, 0, 0], head: [-10, 30, 0], lift: 0.03 * Math.abs(j) }).expr({ eyes: 'happy', brows: 'raised', mouth: 'open' });
      }
    } },
  // 5 ─ best mayor they ever had
  { id: 'best', line: 'L05', at: [0, -16.5], pad: [0.1, 0.4], cutAt: [1.4],
    shots: [{ pos: [0.3, 1.5, -15.8], look: [0, 1.3, -17.9], fov: 40 }, { pos: [0, 1.75, -17.1], look: [0, 1.0, -15.2], fov: 60 }],
    sfx: [{ at: 0.25, name: 'bark', gain: 0.7 }, { at: 0.8, name: 'bark', gain: 0.7 }, { at: 1.45, name: 'sparkle', gain: 0.5 }, { at: 1.5, name: 'jingle', gain: 0.5 }],
    act(s, c) {
      dogAt(s, c, LC[0], LC[1] - 0.52, 0, { y: 0.84, excited: 1, hat: true });
      [['baker', [-0.6, -15.3]], ['jogger', [0.55, -15.2]], ['kid_afro', [0, -15.75]], ['grandpa', [-0.2, -14.55]], ['fishmonger', [0.85, -14.5]], ['artist', [-1.0, -14.6]], ['pickle', [1.5, -15.3]], ['dad', [-1.5, -15.4]]].forEach(([n, p], j) => {
        const ch = watch(s, c, n, p, [0, -17.9], { ly: 1.3, mood: 'happy', ex: { eyes: 'happy', brows: 'raised', mouth: j % 2 ? 'grin' : 'open' } }); life.react(ch, c.t, 0.2 + 1.3 * hash(j + 2), 'cheer', { stay: true, amount: 0.7 + 0.5 * hash(j) }); });
    } },
  // 6 ─ and little Poppy hugged her grandma.  Just once.
  { id: 'poppy', line: 'L06', at: [-2.6, -5.8], pad: [0.1, 0.5], cutAt: [2.4],
    shots: [{ pos: [-2.6, 0.95, -2.3], look: [-2.65, 0.65, -5.8], fov: 50 }, { pos: [-2.25, 0.85, -3.5], look: [-2.65, 0.7, -5.8], fov: 46, shake: 0.4 }],
    sfx: [{ at: 0.2, name: 'step', gain: 0.5 }, { at: 0.4, name: 'step', gain: 0.5 }, { at: 0.6, name: 'step', gain: 0.5 }, { at: 0.8, name: 'step', gain: 0.5 }, { at: 1.1, name: 'squish', gain: 0.5 }, ...SWAP(2.42)],
    act(s, c) {
      const t = c.t, fl = 2.42, u = t - fl, r = go(s, c, 'girl', [[0.4, -5.6], PG], -0.15, 2.9, { f: -90 }), k = (r.done ? 1 : smooth(seg(r.d, r.tot - 0.4, r.tot))) * (1 - smooth(seg(u, 0.25, 0.5))), ap = 0.25 * smooth(seg(u, 0.3, 0.6));
      const g = put(s, 'grandma', GP[0] - ap, GP[1], 90); life.idle(g, c.T, { mood: 'happy' }); if (r.done) s.girl.at(PG[0] + ap, PG[1], -90);
      if (u < 0.25) { g.pose({ torso: [26 * k, 0, 0], armL: [60 * k + 20, 30 - 40 * k, 0], armR: [60 * k + 20, 30 - 40 * k, 0], head: [-12 * k, 0, 6 * k] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile', blush: 0.4 });
        s.girl.pose({ armL: [lerp(40, 104, k), 26 - 36 * k, 0], armR: [lerp(40, 104, k), 26 - 36 * k, 0], head: [14 * k, 0, -8 * k] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' }); }
      else { handsPose(g, u, c.T); handsPose(s.girl, u, c.T); }
      swapFx(s, c, u, chest(g), chest(s.girl));
    } },
  // 7 ─ Poppy, in grandma's body: "No more SCHOOL!"
  { id: 'school', line: 'L07', at: [-2.6, -5.8], pad: [0.05, 0.25], cutAt: [1.0], focus: 'grandma',
    shots: [{ pos: [-2.2, 1.0, -4.2], look: [-3.1, 1.0, -5.8], fov: 44 }, { pos: [-1.2, 1.0, -2.5], look: [-2.2, 0.75, -5.7], fov: 52 }],
    sfx: [{ at: 0.1, name: 'boing', gain: 0.5 }, { at: 0.55, name: 'boing', gain: 0.5 }, { at: 1.5, name: 'sparkle', gain: 0.5 }],
    act(s, c) {
      const t = c.t, sk = life.travel(t, 1.25, 2.4, { accel: 0.2 }), SP = [[GP[0] - 0.25, GP[1]], [-2.6, -5.0], [1.2, -4.9], [5, -5.2]];
      const g = put(s, 'grandma', GP[0] - 0.25, GP[1], 30);
      if (sk > 0.01) { life.walk(g, SP, sk, c.T, { gait: 'skip' }); g.pose({ armL: [0, 150, 0], armR: [0, 150, 0] }); }
      else { life.idle(g, c.T, { mood: 'happy' }); const j = Math.abs(sin(t * 7)); g.pose({ armL: [0, 150, 0], armR: [0, 150, 0], lift: 0.16 * j, legL: 16 * j, legR: -12 * j, torso: [-8, 0, 0] }); }
      g.expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
      const p = put(s, 'girl', PG[0] + 0.25, PG[1], lerp(-90, -20, smooth(seg(t, 0.4, 1.0)))); life.idle(p, c.T, {}); p.pose({ torso: [20, 0, 0], armL: [-24, 6, 0], armR: [20, 10, 0], head: [-8, 0, 0] }).expr({ eyes: 'half', brows: 'worried', mouth: 'flat' });
    } },
  // 8 ─ grandma, in Poppy's body: "I have HOMEWORK?"
  { id: 'homework', line: 'L08', at: [-2.2, -5.8], pad: [0.12, 0.5], cutAt: [], focus: 'girl',
    shots: [{ pos: [-1.75, 0.72, -4.55], look: [-2.2, 0.62, -5.8], fov: 42 }],
    sfx: [{ at: 0.05, name: 'slide', gain: 0.5 }, { at: 'w:homework+0.75', name: 'wah', gain: 0.6 }],
    act(s, c) {
      const t = c.t, up = backOut(sat((t - 0.02) / 0.25)), fp = t - c.w('homework') - 0.7;
      const p = put(s, 'girl', PG[0] + 0.25, PG[1], 15); life.idle(p, c.T, {}); p.hold('paper', s.paper, true, 'R');
      p.pose({ torso: [18, 0, 0], armL: [-24, 6, 0], armR: [84 * up, -8, 0], head: [-6, -12, 0] }).expr({ eyes: fp > 0 ? 'closed' : 'half', brows: 'worried', mouth: 'flat' });
      if (fp > 0) p.pose({ armL: [128 * smooth(sat(fp / 0.25)), -8, -30], head: [-16, 0, 0] });
    } },
  // 9 ─ but the one nobody goes near is Gary the GOAT
  { id: 'gary', line: 'L09', at: [41.5, 9], pad: [0.1, 0.35], cutAt: [2.6],
    shots: [penWide, { pos: [42.4, 1.02, 9.7], look: [41.9, 0.98, 7.9], fov: 38 }],
    sfx: [{ at: 0.3, name: 'step', gain: 0.4 }, { at: 0.7, name: 'step', gain: 0.4 }, { at: 1.1, name: 'step', gain: 0.4 }, { at: 2.65, name: 'sting', gain: 0.5 }, { at: 'w:goat+0.15', name: 'bleat', gain: 0.9 }, { at: 2.7, name: 'clink', gain: 0.5 }],
    act(s, c) {
      const t = c.t;
      if (t < 2.6) { goat(s, c, 41.9, 7.75, 0, { chew: true, turn: 0.5 * sin(t * 1.4) });
        // everybody walks the long way round the pen
        const A = [[45.5, 9.4], [43.6, 10.2], [41.9, 10.55], [40.2, 10.2], [37.5, 9.5]];
        put(s, 'florist', 0, 0); life.walk(s.florist, A, life.travel(t, -1.9, 1.5, { accel: 0.3 }), c.T, { gait: 'sneak', look: [41.9, 0.7, 7.8] }); s.florist.expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth' });
        put(s, 'grandpa', 0, 0); life.walk(s.grandpa, [...A].reverse(), life.travel(t, -1.2, 1.1, { accel: 0.3 }), c.T, { gait: 'shuffle', look: [41.9, 0.7, 7.8] }); s.grandpa.expr({ eyes: 'wide', brows: 'worried', mouth: 'flat' });
      } else { const bl = t - c.w('goat') - 0.15; goat(s, c, 41.9, 7.75, 8, { chew: bl < 0, jaw: bl > 0 && bl < 0.6 ? 0.5 * sin(sat(bl / 0.6) * PI) : undefined, nod: bl > 0 && bl < 0.6 ? -0.25 * sin(sat(bl / 0.6) * PI) : 0, tilt: 0.12 }); }
    } },
  // 10 ─ Gary hugs EVERYONE
  { id: 'everyone', line: 'L10', at: [41.9, 9], pad: [0.1, 0.5], cutAt: [1.1],
    shots: [{ pos: [43.3, 1.1, 11.0], look: [41.9, 0.85, 8.4], fov: 52 }, { pos: [41.9, 1.2, 12.4], look: [41.9, 1.0, 9], fov: 52, shake: 0.7 }],
    sfx: [{ at: 0.15, name: 'step', gain: 0.5 }, { at: 0.4, name: 'step', gain: 0.5 }, { at: 0.65, name: 'step', gain: 0.5 }, { at: 0.7, name: 'bleat', gain: 0.8 }, { at: 1.15, name: 'whoosh', gain: 0.8 }, { at: 1.55, name: 'bleat', gain: 1 }, ...SWAP(2.0, 0.8)],
    act(s, c) {
      const t = c.t;
      if (t < 1.1) { const rear = backOut(sat((t - 0.45) / 0.3)); goat(s, c, 41.9, 7.9, 10, { rear, spread: rear, jaw: 0.35 * rear, dist: t * 0.4 });
        const JP = [[45.6, 9.3], [42.6, 9.25], [41.0, 10.6], [38, 11]]; put(s, 'jogger', 0, 0); life.walk(s.jogger, JP, life.travel(t, -0.75, 3.4, { accel: 0.1 }), c.T, { gait: 'run' });
        s.jogger.expr(t > 0.55 ? { eyes: 'shock', brows: 'worried', mouth: 'scream' } : { eyes: 'open', mouth: 'smile' }); }
      else { const a = easeOut(sat((t - 1.1) / 0.85)); goat(s, c, 41.9, lerp(8.1, 9.8, a), 0, { rear: 1, spread: 1, jaw: 0.3 + 0.25 * Math.abs(sin(t * 9)), dist: t * 1.6, tilt: 0.1 * sin(t * 7) });
        if (t > 2.0) { s.flash.position.set(41.9, 1.2, 11.2); s.flash.intensity = 40 * Math.exp(-(t - 2.0) * 6); } }
    } },
  // 11 ─ then there was Brick.  The MEANEST kid in town.
  { id: 'brick', line: 'L11', at: [1, HZ], music: 'villain', pad: [0.15, 0.35], cutAt: [2.2],
    shots: [{ pos: [-1.0, 0.55, -4.9], look: [1.35, 0.9, HZ], fov: 48 }, { pos: [0.6, 0.9, -2.7], look: [0.6, 0.7, HZ], fov: 50 }],
    sfx: [{ at: 0.3, name: 'thud', gain: 0.6 }, { at: 0.85, name: 'thud', gain: 0.6 }, { at: 1.4, name: 'thud', gain: 0.6 }, { at: 1.95, name: 'thud', gain: 0.6 }, { at: 2.62, name: 'whoosh', gain: 0.7 }, { at: 2.68, name: 'boing', gain: 0.7 }, { at: 3.05, name: 'boing', gain: 0.5 }, { at: 3.4, name: 'boing', gain: 0.35 }, { at: 3.0, name: 'wah', gain: 0.5 }],
    act(s, c) {
      const t = c.t, hit = c.w('meanest') + 0.1, u = t - hit, r = go(s, c, 'brick', [[4.0, HZ], [0.95, HZ]], -0.4, 1.5, { gait: 'walk', f: -90, mood: 'bored' });
      const b = r.ch; b.pose(r.done ? { armR: [u > 0 ? 30 : 86 * smooth(seg(t, hit - 0.25, hit)), u > 0 ? 40 : -10, 0], armL: [u > 0.3 ? 84 : 10, 20, 0], torso: [u > 0.3 ? -8 + 3 * sin(c.T * 14) : 6, 0, 0] } : { armL: [14, 22, 0], armR: [14, 22, 0], torso: [8, 0, 0] })
        .expr(u > 0.3 ? { eyes: 'happy', brows: 'angry', mouth: 'open' } : { eyes: 'half', brows: 'angry', mouth: 'smirk' });
      const k = stand(s, c, 'kid_afro', [0.3, HZ], 90, u > 0 ? { eyes: 'closed', brows: 'worried', mouth: 'scream', sweat: true } : { eyes: 'happy', mouth: 'smile' }, u > 0 ? 'nervous' : 'happy');
      k.pose({ armL: [u > 0 ? 20 : 62, u > 0 ? 30 : -14, 0], armR: [u > 0 ? 20 : 62, u > 0 ? 30 : -14, 0], head: u > 0 ? [-14, 0, 0] : [10, 0, 0] }); if (t < 2.2) k.hide();
      s.ball.visible = t >= 2.2; const v = Math.max(0, u); s.ball.position.set(0.52 - 3.4 * v, u < 0 ? 0.52 + 0.04 * Math.abs(sin(t * 5)) : 0.13 + Math.abs(cos(v * 4.4)) * 0.95 * Math.exp(-v * 1.3), HZ + 1.5 * v);
      for (const [n, p, j] of [['kid_backpack', [2.4, -7.2], 0], ['baker', [3.3, -7.3], 1], ['mum', [-1.2, -7.2], 2]]) watch(s, c, n, p, [b.group.position.x, b.group.position.z], { mood: 'nervous', ex: { eyes: 'wide', brows: 'worried', mouth: 'teeth' }, re: [0.3 + 0.4 * j, 'leanBack', { stay: true }] });
    } },
  // 12 ─ he chased little Max home every single day
  { id: 'chase', line: 'L12', at: [0, -3.5], pad: [0.1, 0.3], cutAt: [1.55],
    shots: [runAtCam, { pos: [2.6, 1.15, -2.9], look: [10, 0.7, -3.6], fov: 50 }],
    sfx: [0.1, 0.3, 0.5, 0.7, 0.9, 1.1, 1.3, 1.6, 1.8, 2.0, 2.2, 2.4, 2.6].map((at, i) => ({ at, name: 'step', gain: i % 2 ? 0.6 : 0.45 })),
    act(s, c) {
      const t = c.t, P = [[-9, -3.6], [14, -3.6]], dm = 4.3 * (t + 1.0), j = sin(c.T * 21);
      put(s, 'kid', 0, 0); life.walk(s.kid, P, dm, c.T, { gait: 'run' }); s.kid.pose({ armL: [150 + 20 * j, 20, 0], armR: [150 - 20 * j, 20, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', sweat: true });
      put(s, 'brick', 0, 0); life.walk(s.brick, P, Math.max(0.01, dm - 1.9), c.T, { gait: 'run' }); s.brick.pose({ armR: [150, 10, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'grin' });
      const g = watch(s, c, 'grandpa', [6.6, -4.4], [s.kid.group.position.x, -3.6], { ex: { eyes: 'half', brows: 'neutral', mouth: 'flat' } }); if (t > 1.7) life.react(g, t, 1.75, 'shrug', { stay: true });
      watch(s, c, 'postie', [-1.5, -4.45], [s.kid.group.position.x, -3.6], { ex: { eyes: 'half', mouth: 'flat' } });
    } },
  // 13 ─ but Brick was tired of being a kid.  So he hugged a POLICE officer.
  { id: 'tired', line: 'L13', at: [0.2, HZ], pad: [0.1, 0.7], cutAt: [2.5, 3.2],
    shots: [{ pos: [-0.2, 1.0, -3.9], look: [-1.0, 0.95, -5.75], fov: 44 }, { pos: [0.1, 1.2, -2.2], look: [0.2, 0.95, -5.95], fov: 50 }, { pos: [0.5, 1.4, -3.7], look: [0.25, 1.05, -5.95], fov: 48, shake: 0.5 }],
    sfx: [{ at: 0.9, name: 'wah', gain: 0.4 }, { at: 2.15, name: 'plink', note: 2, gain: 0.6 }, { at: 2.55, name: 'step', gain: 0.6 }, { at: 2.7, name: 'step', gain: 0.6 }, { at: 2.9, name: 'squish', gain: 0.7 }, ...SWAP(3.3)],
    act(s, c) {
      const t = c.t, fl = 3.3, u = t - fl, idea = t > 2.1, r = go(s, c, 'brick', [[-1.05, -5.7], BR], 2.5, 3.0, { f: 90, mood: 'bored', accel: 0.15 }), k = (r.done ? 1 : 0) * (1 - smooth(seg(u, 0.3, 0.55)));
      const b = r.ch, o = put(s, 'officer', OF[0] + 0.2 * smooth(seg(u, 0.3, 0.6)), OF[1], 0); life.idle(o, c.T, {}); if (r.d < 0.01) b.at(-1.05, -5.7, 60);
      if (u > 0.3) b.at(BR[0] - 0.2 * smooth(seg(u, 0.3, 0.6)), BR[1], 90);
      if (u < 0.25) {
        if (r.d < 0.01) { life.lookAt(b, [OF[0], 1.4, OF[1]], idea ? 1 : 0.3 + 0.3 * sin(t * 2)); b.pose({ armL: [10, 16, 0], armR: [10, 16, 0], torso: [idea ? 0 : 10, 0, 0], head: [idea ? 12 : -8, idea ? 20 : 0, 0] }).expr(idea ? { eyes: 'wide', brows: 'angry', mouth: 'smirk' } : { eyes: 'half', brows: 'angry', mouth: 'flat' }); }
        else { b.pose({ armL: [96, -10, 0], armR: [96, -10, 0], head: [10, 0, 8] }).expr({ eyes: 'happy', brows: 'angry', mouth: 'grin' }); }
        o.pose(r.done ? { armL: [20, 60, 0], armR: [20, 60, 0], head: [-18, 40, 0], torso: [-4, 0, 0] } : { armL: [-20, 6, 0], armR: [-20, 6, 0], head: [6, -20 * sin(t * 0.9), 0] }).expr(r.done ? { eyes: 'shock', brows: 'raised', mouth: 'o' } : { eyes: 'happy', brows: 'raised', mouth: 'smile' });
      } else { handsPose(b, u, c.T); handsPose(o, u, c.T); if (u > 0.95) o.expr({ eyes: 'happy', brows: 'angry', mouth: 'grin' }); }
      swapFx(s, c, u, chest(b), chest(o));
      watch(s, c, 'florist', [1.75, -7.2], OF, { ex: u > 0 ? { eyes: 'shock', mouth: 'o' } : { eyes: 'open', mouth: 'smile' }, re: [fl + 0.15, 'gasp', { stay: true }] });
      watch(s, c, 'jogger', [-1.4, -7.5], OF, { ex: u > 0 ? { eyes: 'shock', mouth: 'o' } : { eyes: 'open', mouth: 'smile' }, re: [fl + 0.3, 'leanBack', { stay: true }] });
    } },
  // 14 ─ Brick, in the officer's body: (evil laugh) "I'm the LAW now!"
  { id: 'law', line: 'L14', at: [0.5, HZ], pad: [0.05, 0.35], cutAt: [1.8], focus: 'officer',
    shots: [{ pos: [1.25, 0.85, -4.1], look: [0.68, 1.15, -6.0], fov: 50 }, { pos: [1.05, 1.4, -4.55], look: [0.68, 1.22, -6.0], fov: 40 }],
    sfx: [{ at: 0.05, name: 'sting', gain: 0.5 }, { at: 'w:law', name: 'boom', gain: 0.6 }, { at: 'w:law+0.05', name: 'siren', gain: 0.35 }],
    act(s, c) {
      const t = c.t, lw = c.w('law'), o = put(s, 'officer', OF[0] + 0.2, OF[1], 14); life.idle(o, c.T, { mood: 'happy' });
      if (t < 1.8) o.pose({ armL: [0, 120, 0], armR: [0, 120, 0], torso: [-10 + 4 * sin(c.T * 13), 0, 0], head: [5, 0, 0], lift: 0.02 * Math.abs(sin(c.T * 13)) }).expr({ eyes: 'happy', brows: 'angry', mouth: 'grin' });
      else { const p = backOut(sat((t - lw + 0.1) / 0.2)); o.pose({ armR: [lerp(40, 150, p), 10, 0], armL: [24, 40, 30], torso: [-6, 0, 0], head: [4, 0, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'grin' }); }
      const b = put(s, 'brick', BR[0] - 0.75, BR[1] - 0.35, 60); life.idle(b, c.T, { mood: 'nervous' }); handsPose(b, 0.7 + 0.2 * sin(c.T * 3), c.T);
    } },
  // 15 ─ tickets for everyone, their ice cream, and the MAYOR in jail (the mayor is the dog)
  { id: 'tickets', line: 'L15', at: [0, HZ], pad: [0.1, 0.45], cutAt: [1.75, 3.0],
    shots: [{ pos: [-2.4, 1.25, -2.2], look: [-2.4, 0.95, -6.2], fov: 52 }, { pos: [3.3, 0.95, -3.2], look: [3.3, 0.8, -5.9], fov: 48 }, { pos: [2.5, 1.35, -13.4], look: [2.45, 1.1, -17.0], fov: 50 }],
    sfx: [{ at: 0.45, name: 'click', gain: 0.8 }, { at: 0.9, name: 'click', gain: 0.8 }, { at: 1.35, name: 'click', gain: 0.8 }, { at: 2.05, name: 'whoosh', gain: 0.6 }, { at: 2.45, name: 'slurp', gain: 0.8 }, { at: 2.6, name: 'wah', gain: 0.5 }, { at: 3.05, name: 'doorslam', gain: 0.8 }, { at: 3.5, name: 'rattle', gain: 0.5 }, { at: 4.2, name: 'bark', gain: 0.5 }],
    act(s, c) {
      const t = c.t;
      if (t < 1.75) {
        const d = life.travel(t, -0.5, 1.75, { accel: 0.2 }), PP = [[-4.3, -5.5], [-0.4, -5.5]]; put(s, 'officer', 0, 0); life.walk(s.officer, PP, d, c.T, { gait: 'brisk' }); const ox = s.officer.group.position.x;
        s.officer.pose({ armR: [70 + 30 * Math.abs(sin(t * 7)), -30, 0], head: [0, -30, 0] }).expr({ eyes: 'happy', brows: 'angry', mouth: 'grin' });
        [['grandpa', -3.2], ['baker', -2.4], ['florist', -1.6]].forEach(([n, x], j) => { const got = ox > x - 0.15, ch = stand(s, c, n, [x, -6.25], 0, got ? { eyes: 'shock', brows: 'worried', mouth: 'o' } : { eyes: 'open', mouth: 'smile' });
          stick(s, j, ch, got); if (got) { ch.pose({ head: [-22, 0, 0], armL: [30, 30, 0], armR: [30, 30, 0] }); } });
      } else if (t < 3.0) {
        const u = t - 2.02, got = u > 0, lick = smooth(seg(u, 0.2, 0.45));
        const k = stand(s, c, 'kid_afro', [2.95, -5.9], 60, got ? { eyes: 'closed', brows: 'worried', mouth: 'scream', sweat: true } : { eyes: 'happy', mouth: 'grin' }); k.hold('ice', s.iceK, !got, 'R'); k.pose({ armR: [got ? 70 : 96, -6, 0], head: got ? [-10, 0, 0] : [0, 0, 0] });
        const o = stand(s, c, 'officer', [3.75, -5.9], -70, { eyes: 'happy', brows: 'angry', mouth: lick > 0.5 ? 'open' : 'grin' }); o.hold('ice', s.iceO, got, 'R');
        o.pose({ armR: [got ? lerp(60, 104, lick) : 70 * smooth(seg(u, -0.3, 0)), got ? -10 * lick : -14, 0], torso: [got ? -4 : 18 * smooth(seg(u, -0.3, 0)), 0, 0], head: [got ? -8 * lick : -14, 0, 0] });
      } else {
        dogAt(s, c, JL[0], JL[1], 0, { sit: 1, excited: 0, hat: true, look: 0 });
        const o = stand(s, c, 'officer', [3.45, -16.3], -50, { eyes: 'happy', brows: 'angry', mouth: 'grin' }, 'happy'); life.react(o, t, 3.3, 'laugh', { stay: true });
        const m = put(s, 'mayor', 1.35, -16.2, 40, -0.3); m.sit().pose({ armL: [62, 8, 0], armR: [62, 8, 0], head: [26, 0, 0] }).expr({ eyes: 'closed', brows: 'worried', mouth: 'o' });      // the mayor's body howls next to it
      }
    } },
  // 16 ─ the real officer was stuck in Brick's body.  Nobody believed him.
  { id: 'stuck', line: 'L16', at: [-0.6, HZ], pad: [0.1, 0.35], cutAt: [1.5, 3.4],
    shots: [{ pos: [-0.5, 1.0, -4.1], look: [-0.95, 0.92, -5.9], fov: 44 }, { pos: [-1.6, 0.9, -4.6], look: [-0.95, 0.95, -5.9], fov: 40 }, { pos: [0, 1.25, -2.2], look: [-0.2, 0.9, -5.8], fov: 52 }],
    sfx: [{ at: 0.4, name: 'blip', gain: 0.4 }, { at: 0.8, name: 'blip', gain: 0.4 }, { at: 1.6, name: 'blip', gain: 0.4 }, { at: 3.45, name: 'wah', gain: 0.6 }],
    act(s, c) {
      const t = c.t, nb = 3.4, u = t - nb, j = sin(c.T * 12);
      const b = put(s, 'brick', -1.0, -5.9, 20); life.idle(b, c.T, { mood: 'nervous' });
      if (u < 0.3) b.pose({ armR: [70 + 10 * j, -34, 40], armL: [40 - 10 * j, 30, 0], torso: [8, 0, 0], head: [6, -14, 0] }).expr({ eyes: 'wide', brows: 'worried', mouth: j > 0 ? 'open' : 'teeth' });
      else b.pose({ armL: [6, 8, 0], armR: [6, 8, 0], torso: [14, 0, 0], head: [-22, 0, 0] }).expr({ eyes: 'half', brows: 'worried', mouth: 'flat' });
      const W1 = [[0.05, -5.45], [3.5, -4.9]], W2 = [[0.7, -6.2], [4.2, -5.7]];
      for (const [n, P, t0, kind] of [['mum', W1, nb + 1.0, 'laugh'], ['postie', W2, nb + 0.75, 'shake']]) {
        const d = life.travel(t, t0, 1.3, { accel: 0.3 }), ch = put(s, n, P[0][0], P[0][1], faceTo(P[0], [-1.0, -5.9]));
        if (d > 0.01) { life.walk(ch, P, d, c.T, { gait: 'walk' }); ch.expr({ eyes: 'happy', mouth: 'grin' }); } else { life.idle(ch, c.T, {}); ch.expr({ eyes: 'half', brows: 'raised', mouth: 'smirk' }); life.react(ch, t, 1.6, kind, { stay: true }); }
      }
    } },
  // 17 ─ nobody dared to hug Brick back.  But Max knew someone who WOULD.
  { id: 'plan', line: 'L17', at: [0, HZ], pad: [0.1, 0.55], cutAt: [2.8, 4.2],
    shots: [{ pos: [0, 1.3, -1.9], look: [-0.2, 0.95, -6.3], fov: 54 }, { pos: [9.25, 0.75, -1.7], look: [10.2, 0.62, -3.35], fov: 42 }, { pos: [40.8, 1.05, 10.7], look: [40.95, 0.98, 8.1], fov: 56 }],
    sfx: [{ at: 0.3, name: 'thud', gain: 0.5 }, { at: 0.85, name: 'thud', gain: 0.5 }, { at: 1.4, name: 'thud', gain: 0.5 }, { at: 1.95, name: 'thud', gain: 0.5 }, { at: 3.4, name: 'plink', note: 4, gain: 0.7 }, { at: 4.25, name: 'bleat', gain: 0.9 }, { at: 4.3, name: 'sparkle', gain: 0.5 }],
    act(s, c) {
      const t = c.t;
      if (t < 2.8) {
        put(s, 'officer', 0, 0); life.walk(s.officer, [[-2.6, -5.7], [2.4, -5.7]], life.travel(t, -0.6, 1.25, { accel: 0.3 }), c.T, { gait: 'walk' }); const ox = s.officer.group.position.x;
        s.officer.pose({ armL: [20, 80, 0], armR: [20, 80, 0], torso: [-6, 0, 0] }).expr({ eyes: 'happy', brows: 'angry', mouth: 'grin' });
        [['baker', -1.6], ['florist', -0.75], ['jogger', 0.2], ['grandpa', 1.0], ['dad', 1.8]].forEach(([n, x], j) => { const near = sat(1 - Math.abs(ox - x) / 1.1), ch = watch(s, c, n, [x, -7.0 - 0.45 * near], [ox, -5.7], { mood: 'nervous', ex: { eyes: 'wide', brows: 'worried', mouth: 'teeth' } });
          ch.pose({ torso: [-16 * near, 0, 0], armL: [-20 * near, 20, 0], armR: [-20 * near, 20, 0] }); });
      } else if (t < 4.2) {      // Max behind the lamp post, and the idea
        const idea = t > 3.4, peek = smooth(seg(t, 2.8, 3.1)), k = put(s, 'kid', 10.42 - 0.12 * peek, -3.45, -40); life.idle(k, c.T, {});
        k.pose({ torso: [6, 0, -12 * peek], head: [idea ? 8 : 0, idea ? 0 : 14, -8 * peek], armR: idea ? [150, 10, 0] : [30, 20, 0], armL: [20, 14, 0] }).expr(idea ? { eyes: 'wide', brows: 'raised', mouth: 'grin' } : { eyes: 'half', brows: 'angry', mouth: 'flat' });
      } else { const bl = t - 4.25; goat(s, c, 41.6, 7.8, -6, { chew: bl < 0 || bl > 0.6, jaw: bl > 0 && bl < 0.6 ? 0.5 * sin(bl / 0.6 * PI) : undefined, tilt: 0.14, wag: 1 }); }
    } },
  // 18 ─ Max: "Hey Brick!  You run like a GRANDMA!"
  { id: 'taunt', line: 'L18', at: [10, -3.5], music: 'chase', pad: [0.1, 0.3], cutAt: [1.15, 2.1], focus: 'kid',
    shots: [{ pos: [10.85, 0.75, -2.5], look: [12.0, 0.62, -3.6], fov: 40 }, { pos: [8.7, 1.35, -2.6], look: [7.55, 1.2, -3.6], fov: 42 }, { pos: [13.1, 0.95, -3.0], look: [8, 0.95, -3.6], fov: 46 }],
    sfx: [{ at: 1.2, name: 'slurp', gain: 0.6 }, { at: 1.5, name: 'sting', gain: 0.5 }, { at: 2.15, name: 'squish', gain: 0.6 }, { at: 2.4, name: 'step', gain: 0.7 }, { at: 2.6, name: 'step', gain: 0.7 }, { at: 2.8, name: 'step', gain: 0.7 }],
    act(s, c) {
      const t = c.t, go2 = t - 2.15, j = sin(c.T * 12);
      const k = put(s, 'kid', MT[0], MT[1], -90); life.idle(k, c.T, { mood: 'happy' });
      if (t < 2.1) k.pose({ armL: [104, -22, 0], armR: [104, -22, 0], torso: [10, 0, 0], head: [8, 0, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'open' });
      else k.pose({ armL: [0, 150, 0], armR: [0, 150, 0], torso: [0, 0, 12 * j], lift: 0.05 * Math.abs(j) }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });      // a little dance
      const turn = smooth(seg(t, 1.3, 1.6)), o = put(s, 'officer', 7.5, -3.6, lerp(-60, 90, turn)); life.idle(o, c.T, {}); o.hold('ice', s.iceO, go2 < 0, 'R');
      if (go2 < 0) o.pose({ armR: [lerp(128, 60, turn), -20, 0], head: [turn > 0.5 ? 6 : -8, 0, 0], torso: [turn > 0.5 ? 8 : -4, 0, 0] }).expr(turn > 0.5 ? { eyes: 'angry', brows: 'angry', mouth: 'teeth' } : { eyes: 'happy', brows: 'angry', mouth: 'open' });
      else { life.walk(o, [[7.5, -3.6], [11.5, -3.6]], life.travel(go2, 0, 4.4, { accel: 0.25 }), c.T, { gait: 'run' }); o.pose({ armR: [150, 10, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'scream' }); }
    } },
  // 19 ─ and Max RAN.  Just like every single day.  Straight into Gary's pen.
  { id: 'ran', line: 'L19', at: [0, -3.5], pad: [0.1, 0.25], cutAt: [1.6, 3.5],
    shots: [{ pos: [17.0, 0.9, -4.25], look: [10, 0.7, -3.5], fov: 50 }, runAtCam, penWide],
    sfx: [...[0.1, 0.3, 0.5, 0.7, 0.9, 1.1, 1.3, 1.7, 1.9, 2.1, 2.3, 2.5, 2.7, 2.9, 3.1, 3.3, 3.6, 3.8, 4.0, 4.2, 4.4].map((at, i) => ({ at, name: 'step', gain: i % 2 ? 0.6 : 0.45 })), { at: 4.75, name: 'whoosh', gain: 0.7 }, { at: 5.2, name: 'thud', gain: 0.5 }, { at: 5.0, name: 'slide', gain: 0.6 }],
    act(s, c) {
      const t = c.t, j = sin(c.T * 21);
      if (t < 3.5) {
        const P = t < 1.6 ? [[9.5, -3.6], [26, -3.6]] : [[-9, -3.6], [14, -3.6]], dm = t < 1.6 ? 4.5 * Math.max(0.01, t - 0.2) + 0.01 : 4.5 * (t - 1.6 + 0.55);
        put(s, 'kid', 0, 0); life.walk(s.kid, P, dm, c.T, { gait: 'run' }); s.kid.expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
        put(s, 'officer', 0, 0); life.walk(s.officer, P, Math.max(0.01, dm - (t < 1.6 ? 2.4 : 2.3)), c.T, { gait: 'run' }); s.officer.pose({ armR: [150 + 10 * j, 10, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'scream' });
        if (t >= 1.6) { const g = watch(s, c, 'grandpa', [6.6, -4.4], [s.kid.group.position.x, -3.6], { ex: { eyes: 'wide', brows: 'raised', mouth: 'o' } }); life.react(g, t, 2.2, 'gasp', { stay: true });
          watch(s, c, 'postie', [-1.5, -4.45], [s.kid.group.position.x, -3.6], { ex: { eyes: 'wide', mouth: 'o' } }); }
      } else { const r = penChase(s, c, t - 3.5), gx = r.stop ? OFP : [s.kid.group.position.x, s.kid.group.position.z]; goat(s, c, G0[0], G0[1], faceTo(G0, gx), { chew: !r.stop, ears: r.stop ? 0.3 : 0, wag: r.stop ? 1.5 : 0.4 }); }
    } },
  // 20 ─ Brick, in the officer's body: "No no no no NO!"
  { id: 'nono', line: 'L20', at: [41.9, 8], pad: [0.05, 0.85], cutAt: [0.72, 1.5],
    shots: [penWide, { pos: [42.5, 1.45, 6.85], look: [41.95, 1.25, 7.6], fov: 52, shake: 0.3 }, { pos: [42.9, 1.25, 8.75], look: [41.8, 0.85, 7.1], fov: 52, shake: 0.5 }],
    sfx: [{ at: 0.3, name: 'bleat', gain: 0.8 }, { at: 1.0, name: 'step', gain: 0.5 }, { at: 1.25, name: 'step', gain: 0.5 }, { at: 1.7, name: 'squish', gain: 0.8 }, { at: 1.72, name: 'bleat', gain: 1 }, ...SWAP(1.95)],
    act(s, c) {
      const t = c.t, fl = 1.95, u = t - fl; penChase(s, c, t + 1.85);
      const mv = smooth(seg(t, 0.75, 1.65)), rear = backOut(sat((t - 0.55) / 0.3)) * (1 - smooth(seg(u, 0.35, 0.7))), gp = [lerp(G0[0], G1[0], mv), lerp(G0[1], G1[1], mv)];
      goat(s, c, gp[0], gp[1], faceTo(gp, OFP), { rear, spread: rear * (1 - 0.6 * smooth(seg(t, 1.55, 1.75))), jaw: u > 0.3 ? 0.5 : 0.3 * rear, dist: mv * 2.2, wag: 2, nod: u > 0.3 ? 0.3 : 0 });
      const o = s.officer, back = 0.25 * smooth(seg(t, 0.6, 1.5)); o.at(OFP[0] + 0.02, OFP[1] + back, 180);
      if (u < 0.3) o.pose({ armL: [60, 40, 0], armR: [60, 40, 0], torso: [-16, 0, 0], head: [0, 12 * sin(c.T * 16), 0], legL: 10, legR: -6 }).expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', sweat: true });
      else goatish(o, c.T, { bend: 34 * smooth(seg(u, 0.3, 0.6)) });
      swapFx(s, c, u, goatHead(s, 0.95), chest(o));
    } },
  // 21 ─ Brick, in the goat: "I'm a GOAT!"
  { id: 'imgoat', line: 'L21', at: [41.9, 8], pad: [0.05, 0.4], cutAt: [1.15],
    shots: [{ pos: [41.95, 0.95, 9.4], look: [41.8, 0.8, 6.95], fov: 36 }, { pos: [41.0, 0.42, 8.2], look: [42.0, 0.85, 6.75], fov: 54, shake: 0.4 }],
    sfx: [{ at: 0.1, name: 'wah', gain: 0.5 }, { at: 0.5, name: 'clink', gain: 0.5 }, { at: 'w:goat', name: 'boom', gain: 0.5 }, { at: 'w:goat+0.75', name: 'bleat', gain: 0.8 }],
    act(s, c) {
      const t = c.t, lv = c.level('goat'), look = smooth(seg(t, 0.1, 0.4)) * (1 - smooth(seg(t, 0.95, 1.15)));
      goat(s, c, G1[0], G1[1], 8, { neck: 0.3 * look, nod: 0.32 * look - (t > 1.15 ? 0.5 : 0), jaw: t > 1.15 ? 0.15 + 0.7 * lv : 0.3 * lv, ears: -0.5 * look - (t > 1.15 ? 0.4 : 0), tilt: 0.08 * sin(t * 20) * (t > 1.15 ? 1 : 0), wag: 0 });
      s.lib.GoatLegFL.rotation.x -= 0.7 * look;      // he lifts a hoof and looks at it
      const o = put(s, 'officer', HAY[0], HAY[1], 150); life.idle(o, c.T, {}); goatish(o, c.T, { bend: 46 });
    } },
  // 22 ─ the officer hugged his OWN body and got it back
  { id: 'back', line: 'L22', at: [42.3, 7.5], music: 'happy', pad: [0.1, 0.5], cutAt: [2.05],
    shots: [{ pos: [43.35, 1.25, 9.1], look: [42.5, 0.8, 6.75], fov: 52 }, { pos: [43.0, 1.35, 8.5], look: [42.6, 1.05, 6.6], fov: 46, shake: 0.3 }],
    sfx: [{ at: 0.2, name: 'step', gain: 0.5 }, { at: 0.4, name: 'step', gain: 0.5 }, { at: 0.6, name: 'step', gain: 0.5 }, { at: 0.8, name: 'step', gain: 0.5 }, { at: 1.1, name: 'squish', gain: 0.6 }, ...SWAP(2.1), { at: 2.85, name: 'ding', gain: 0.6 }],
    act(s, c) {
      const t = c.t, fl = 2.1, u = t - fl, HG = [42.38, 6.9], r = go(s, c, 'brick', [[41.9, 10.6], [41.9, 8.3], HG], -0.75, 3.2, { f: faceTo(HG, HAY) }), k = (r.done ? 1 : 0) * (1 - smooth(seg(u, 0.3, 0.55)));
      const b = r.ch, o = put(s, 'officer', HAY[0], HAY[1], lerp(150, 10, smooth(seg(u, 0.4, 0.8)))); life.idle(o, c.T, {});
      if (u < 0.3) { goatish(o, c.T, { bend: 46 - 20 * k }); if (r.done) b.pose({ armL: [100, -10, 0], armR: [100, -10, 0], head: [12, 0, 8], torso: [6, 0, 0] }); b.expr({ eyes: r.done ? 'closed' : 'wide', brows: 'worried', mouth: 'teeth' }); }
      else { const sal = backOut(sat((u - 0.75) / 0.25)); o.pose({ torso: [0, 0, 0], armR: [0, 126 * sal, 0], armL: [4, 6, 0], head: [4, 0, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' }); life.react(o, t, fl + 0.45, 'jump', {});
        b.at(HG[0] - 0.25 * smooth(seg(u, 0.3, 0.6)), HG[1] + 0.1, faceTo(HG, HAY)); goatish(b, c.T, { bend: 36 * smooth(seg(u, 0.35, 0.7)) }); }
      swapFx(s, c, u, chest(b), chest(o, 0.5));
      goat(s, c, 40.9, 6.3, 70, { ears: -0.5, nod: 0.2, wag: 0 });
    } },
  // 23 ─ so now Brick's body has a GOAT inside.  His mom says he has never been so POLITE.
  { id: 'polite', line: 'L23', at: [38.5, 9.5], pad: [0.1, 0.4], cutAt: [1.6, 3.3, 4.85],
    shots: [{ pos: [37.6, 0.95, 12.2], look: [38.3, 0.7, 9.6], fov: 48 }, { pos: [38.75, 0.92, 10.75], look: [38.3, 0.9, 9.6], fov: 38 }, { pos: [-6.0, 1.15, -0.8], look: [-6.0, 0.9, -3.5], fov: 48 }, { pos: [-6.45, 1.0, -2.1], look: [-6.3, 0.95, -3.5], fov: 42 }],
    sfx: [{ at: 0.5, name: 'chomp', gain: 0.5 }, { at: 1.1, name: 'chomp', gain: 0.5 }, { at: 2.0, name: 'bleat', gain: 0.6 }, { at: 2.7, name: 'chomp', gain: 0.5 }, { at: 3.8, name: 'sparkle', gain: 0.5 }, { at: 5.6, name: 'ding', gain: 0.6 }, { at: 6.1, name: 'chomp', gain: 0.6 }],
    act(s, c) {
      const t = c.t;
      if (t < 3.3) { const b = put(s, 'brick', 38.3, 9.6, t < 1.6 ? 10 : 22); life.idle(b, c.T, {}); goatish(b, c.T, { bend: t < 1.6 ? 30 : 8, up: t < 1.6 ? 0 : 4 }); s.flower.visible = true;
        const w = watch(s, c, 'artist', [37.0, 8.4], [38.3, 9.6], { ex: { eyes: 'wide', brows: 'raised', mouth: 'o' }, re: [0.6, 'leanBack', { stay: true }] }); if (t >= 1.6) w.hide(); }
      else { const bow = t > 5.5 ? smooth(seg(t, 5.5, 5.8)) * (1 - smooth(seg(t, 6.05, 6.3))) : 0, nib = smooth(seg(t, 6.1, 6.35));
        const b = put(s, 'brick', -6.42, -3.5, 12 + 50 * nib); life.idle(b, c.T, {}); b.pose({ torso: [40 * bow + 14 * nib, 0, 0], head: [-10 * bow, -20 * nib, 4 * sin(c.T * 9)], armL: [4, 6, 0], armR: [4, 6, 0], auto: { blink: false } }).expr({ eyes: 'half', brows: 'neutral', mouth: sin(c.T * 9) > 0 ? 'o' : 'flat' });
        const m = stand(s, c, 'mum', [-5.62, -3.5], -24, { eyes: 'happy', brows: 'raised', mouth: 'grin', blush: 0.4 }, 'happy'); const pat = smooth(seg(t, 3.5, 3.9)) * (1 - smooth(seg(t, 4.7, 5.0)));
        m.pose({ armR: [96 * pat + 4 * sin(c.T * 12) * pat, -30 * pat, 0], armL: [58, -26, 0], head: [-6, 16, 8] }); if (t > 5.6) life.react(m, t, 5.65, 'cheer', { stay: true, amount: 0.6 }); }
    } },
  // 24 ─ and Brick?  Brick hugs everyone now.  Nobody hugs BACK.
  { id: 'hugsnow', line: 'L24', at: [41, 9.5], pad: [0.1, 0.45], cutAt: [1.2, 3.4],
    shots: [{ pos: [42.4, 1.0, 9.6], look: [41.9, 0.97, 7.9], fov: 38 }, { pos: [35.8, 1.1, 9.7], look: [41, 0.8, 9.85], fov: 50 }, { pos: [41.9, 1.7, 13.4], look: [41.9, 0.7, 9.9], fov: 50 }],
    sfx: [{ at: 0.35, name: 'wah', gain: 0.5 }, { at: 1.25, name: 'bleat', gain: 0.9 }, ...[1.4, 1.6, 1.8, 2.0, 2.2, 2.4, 2.6, 2.8, 3.0].map(at => ({ at, name: 'step', gain: 0.5 })), { at: 2.3, name: 'bleat', gain: 0.7 }, { at: 3.5, name: 'cricket', gain: 0.6 }, { at: 4.3, name: 'wah', gain: 0.6 }, { at: 4.7, name: 'bleat', gain: 0.5 }],
    act(s, c) {
      const t = c.t;
      if (t < 1.2) goat(s, c, 41.9, 7.75, 8, { nod: 0.3, ears: -0.6, wag: 0, turn: -0.2 * smooth(seg(t, 0.4, 0.8)) });
      else if (t < 3.4) { const u = t - 1.2, gx = 42.6 - 1.5 * u;
        goat(s, c, gx, 9.85, -90, { rear: 1, spread: 1, jaw: 0.3 + 0.2 * Math.abs(sin(t * 8)), dist: u * 1.5 });
        [['jogger', 2.0, 9.4], ['florist', 1.2, 10.2], ['grandpa', 1.7, 10.0], ['kid_backpack', 1.4, 9.7]].forEach(([n, lead, z], j) => { put(s, n, 0, 0); life.walk(s[n], [[42.6 - lead, z], [30, z]], 0.01 + 1.3 * u * (1 + 0.05 * j), c.T, { gait: 'run' });
          s[n].pose({ armL: [150, 20, 0], armR: [150, 20, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'scream' }); });
      } else { const u = t - 3.4, down = smooth(seg(u, 0.5, 1.0)); goat(s, c, 41.9, 9.9, 0, { rear: 1 - down, spread: 1 - down, ears: -0.6 * down, nod: 0.45 * down, neck: 0.3 * down, jaw: 0.1, wag: 0 }); }
    } },
  // 25 ─ so if you ever visit, just WAVE.  Because...  (the last shot is frame 1 again)
  { id: 'wave', line: 'L25', at: [0, HZ], pad: [0.1, 0.05], cutAt: [2.45],
    shots: [{ pos: [0, 1.05, -2.9], look: [0, 0.85, HZ], fov: 50 }, stripWide],
    sfx: [{ at: 1.75, name: 'sparkle', gain: 0.5 }, { at: 2.0, name: 'bleat', gain: 0.6 }],
    act(s, c) {
      const t = c.t;
      if (t < 2.45) {
        [['grandma', -0.76, 0.9], ['girl', -0.27, 1.1], ['kid', 0.22, 0.7], ['officer', 0.74, 1.3]].forEach(([n, x, t0]) => { const ch = stand(s, c, n, [x, HZ], 0, { eyes: 'happy', brows: 'raised', mouth: 'grin' }, 'happy'); life.react(ch, t, t0, 'wave', { stay: true }); });
        const up = backOut(sat((t - 1.75) / 0.35)); goat(s, c, 0, -7.35, 0, { rear: up, spread: up, jaw: 0.4 * up, y: -0.5 * (1 - up), dist: t * 0.3 });      // guess who is behind them
      } else hookScene(s, c, t - c.dur);
    } },
];
const AT = Object.fromEntries(beats.map(b => [b.id, b.at]));
