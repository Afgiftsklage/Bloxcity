// DEC04: "In This Town, Never Open a Present With No Name"  (long-format test, about 103 s; town set at dusk, 20 townspeople, 3 of them speak; no title card)
// Pure data + pose functions so the same file drives the renderer and tools/retime.mjs.
// Each beat: { id, line | dur, at:[x,z] (where it happens: the fill light goes there), shots:[camera setups], cuts | cutAt, act(stage, ctx), sfx, music }
// Stage space (blender/library/town.py): x right, y up, z toward the viewer.  Main Street runs along x at z = 0.  Pickle's shop front is at z = -5.2, x = -11.5.
// The square is x -7..7, z -19.5..-4.7 with the fountain at (0, -10); the town hall steps start at z = -19.3.  Facing 0 = toward +z, 90 = toward +x.
// The monster is a library asset (blender/library/giftbox.py -> lib/char_giftbox.glb), driven by web/src/giftbox.js.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { seg, smooth, easeOut, backOut, lerp, sat, rad } from '../../web/src/engine/util.js';
import { TOWN_SET, townDusk } from '../../web/src/lib-views.js';
import { TOWN_CAST } from '../../web/src/town-cast.js';
import * as life from '../../web/src/town-life.js';
import { loadGifts, Gift } from '../../web/src/giftbox.js';

export const set = { ...TOWN_SET, bounds: { x: [-45, 45], y: [0.05, 40], z: [-30, 25] } };
// the three who speak (keys = speakers in script.json; the kid is also the narrator) + seventeen who do not
const CROWD = ['officer', 'baker', 'postie', 'mayor', 'grandpa', 'builder', 'florist', 'teen', 'jogger', 'boss', 'dad', 'mum', 'fishmonger', 'artist', 'kid_backpack', 'kid_afro', 'pickle'];
export const characters = { kid: TOWN_CAST.kid_cap, girl: TOWN_CAST.kid_pigtails, grandma: TOWN_CAST.grandma, ...Object.fromEntries(CROWD.map(i => [i, TOWN_CAST[i]])) };
const ALL = Object.keys(characters);

const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const faceTo = (from, to) => Math.atan2(to[0] - from[0], to[1] - from[1]) * 180 / PI;
const hash = i => { const x = sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
const mix2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

// ---- marks [x, z]
const BH = [-12.6, -3.9], JH = [-11.85, -3.6];                       // hook: the box on the sidewalk in front of Pickle's window, where the jogger stops
const BP = [3.5, -5.9], BK = [4.7, -5.8];                            // the birthday present, the birthday kid
const PB = [-9.3, -4.15];                                            // the box in front of Pickle's door
const GB = [-2.6, -5.9], GP = [-3.25, -5.7], GK = [-1.75, -6.05], GL = [-1.55, -5.45];      // grandma's box, grandma, the two kids
const FB = [2.5, 0.4], FH = [4.3, 0.45];                             // "nobody was fast enough": the box in the road, where the builder gets caught
const TR = [0, -18.1];                                               // the town tree, in front of the town hall
const BB = [0, -16.2], BBS = 1.9, RIM = 0.48 * BBS;                  // the BIGGEST one
const LW = [-0.95, -15.75], ME = [0.95, -15.75], MX = [1.35, -15.2]; // sister on its left, brother on its right, where he falls back to
const AL = [-0.1, -15.7];                                            // where she hangs from the tongue
const PO = [3.0, -15.7], MP = [2.5, -15.45], MT = [0.78, -15.0];    // the postie, Max next to him, Max kneeling at the tag
const LL = [-1.25, -14.9], ML = [-0.45, -15.3];                      // where she lands, Max next to her
const LB = [0.55, -17.0], MZ = [-0.3, -15.7];                        // the last box, Max looking at it
const PILE = { hook: [2.4, -17.6, 1.3], pick: [3.8, -17.4, 1.0], dogb: [4.8, -17.2, 0.7], f1: [2.8, -18.75, 1.1], f2: [4.1, -18.7, 1.0], f3: [3.45, -18.7, 0.8, 0.56], f4: [5.0, -18.2, 0.9] };
const NAMES = { hook: 'JOGGER', pick: 'PICKLE', dogb: 'REX', f1: 'BOB', f2: 'ANNA', f3: 'TED', f4: 'SUE' };
const RING = { grandpa: [-2.1, -17.5], kid_backpack: [-1.2, -17.6], florist: [-2.3, -16.5], teen: [-1.75, -18.3], artist: [-2.8, -17.2], mum: [-2.9, -16.1], boss: [-3.3, -17.0], fishmonger: [-2.6, -18.2],
  mayor: [1.5, -17.0], officer: [2.2, -17.6], postie: PO, baker: [1.25, -17.9], dad: [2.7, -17.2], kid_afro: [3.3, -16.4] };
const tagOf = (x, z, sc) => [x + 0.17 * sc, 0.28 * sc, z + 0.32 * sc];                        // centre of the name card of a box that faces +z
const tagCam = (x, z, sc, back = 0.75) => { const t = tagOf(x, z, sc); return { pos: [t[0] + 0.06, t[1] + 0.09 * sc, t[2] + back * sc], look: t, fov: 34 }; };

// ---- cameras that are used more than once
const wideT = { pos: [0, 1.5, -11.4], look: [0, 1.4, -16.5], fov: 58 };                        // the square: box, tree, town hall
const twoShot = { pos: [0, 1.0, -11.5], look: [0, 0.75, -15.9], fov: 60 };                    // the kids on both sides of the box
const boxFront = { pos: [0, 1.25, -12.5], look: [0, 0.95, -16.0], fov: 50 };
const crowdRev = { pos: [-0.55, 1.3, -15.4], look: [-2.1, 1.1, -17.2], fov: 52 };              // from the box: the faces of the town
const bigTag = tagCam(BB[0], BB[1], BBS, 0.68);
const pileCam = { pos: [3.4, 1.4, -13.4], look: [3.6, 0.75, -17.8], fov: 55 };

// ---- setup (runs once)
export async function setup(s, THREE) {
  townDusk(s, THREE, {}); s.T3 = THREE;
  const kit = await loadGifts(THREE), mk = (src, tint, ribbon, sc) => Object.assign(new Gift(s, THREE, src, { tint, ribbon }), { sc });
  s.gift = { hook: mk(kit.monster, '#6A3FB0', '#F2C14E', 1.3), tong: mk(kit.monster, '#2F6FD0', '#F2F2F2', 0.7), gran: mk(kit.monster, '#D9508A', '#FFFFFF', 0.9), pick: mk(kit.monster, '#D9772B', '#2E7D5B', 1.0),
    big: mk(kit.monster, '#1E7A4C', '#C8102E', BBS), last: mk(kit.monster, '#B5121B', '#F2C14E', 1.0),
    bday: mk(kit.plain, '#F2C14E', '#D0122F', 0.9), dogb: mk(kit.plain, '#F2D45C', '#3B6FD9', 0.7), f1: mk(kit.plain, '#2FA7A0', '#F2C14E', 1.1), f2: mk(kit.plain, '#F4F1E8', '#C8102E', 1.0), f3: mk(kit.plain, '#B03FA0', '#F2C14E', 0.8), f4: mk(kit.plain, '#7CB342', '#C8102E', 0.9) };
  const gl = new GLTFLoader();
  const tree = (await gl.loadAsync('/models/lib/prop_tree.glb')).scene; tree.position.set(TR[0], 0, TR[1]); tree.scale.setScalar(2.1);
  tree.traverse(o => { if (o.isMesh) { o.castShadow = !/Tier|TreeLight|Star/.test(o.name); o.receiveShadow = true; } }); s.scene.add(tree);
  const pack = (await gl.loadAsync('/models/lib/prop_town_pack.glb')).scene; s.lib = {}; pack.position.set(0, -50, 0); s.scene.add(pack); pack.updateMatrixWorld(true);
  pack.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } if (o.name) s.lib[o.name] = o; }); s.scene.attach(s.lib.DogRoot);
  // pens: one that writes on its own (close-ups of a tag) and one for every hand that holds one
  const penMk = (o = {}) => { const g = s.prim('group', [], o); s.prim('cyl', [0.013, 0.013, 0.15], { color: '#1B2A6B', rough: 0.4, parent: g }); s.prim('cyl', [0.0145, 0.0145, 0.04], { color: '#E8E8E8', rough: 0.4, parent: g, pos: [0, 0.07, 0] });
    s.prim('cyl', [0.004, 0.011, 0.03], { color: '#111111', parent: g, pos: [0, -0.088, 0] }); return g; };
  s.pen = penMk({ visible: false }); s.pens = {};
  for (const n of ['grandma', 'kid', 'builder', 'postie']) { const g = s.pens[n] = penMk({ pos: [0, -0.36, 0.05], rot: [1.25, 0, 0] }); g.scale.setScalar(1.5); s.rest.get(g).s.copy(g.scale); s.scene.remove(g); }
  // tongs (the postie's and the mayor's): two long arms from the hand, .tip = where they hold the box
  const tongsMk = () => { const g = s.prim('group', [], { pos: [0, -0.34, 0] }); for (const sx of [-1, 1]) s.prim('box', [0.022, 0.78, 0.022], { color: '#aab0b8', metal: 0.7, rough: 0.35, parent: g, pos: [sx * 0.035, -0.37, 0] });
    s.prim('sphere', [0.032], { color: '#c0392b', parent: g }); g.tip = s.prim('group', [], { parent: g, pos: [0, -0.78, 0] }); s.scene.remove(g); return g; };
  s.tongsA = tongsMk(); s.tongsB = tongsMk();
  s.stick = s.prim('group', [], { pos: [0, -0.34, 0] }); s.prim('box', [0.024, 1.0, 0.024], { color: '#8a5a2b', parent: s.stick, pos: [0, -0.5, 0] }); s.scene.remove(s.stick);
  // socks (her present): one pair that flies, one pair in her hand
  const socksMk = (o = {}) => { const g = s.prim('group', [], o); for (const sx of [-1, 1]) { s.prim('box', [0.075, 0.17, 0.075], { color: '#F4F1E8', parent: g, pos: [sx * 0.05, 0, 0] }); s.prim('box', [0.078, 0.03, 0.078], { color: '#D0122F', parent: g, pos: [sx * 0.05, 0.02, 0] }); s.prim('box', [0.075, 0.075, 0.16], { color: '#F4F1E8', parent: g, pos: [sx * 0.05, -0.12, 0.045] }); s.prim('box', [0.08, 0.04, 0.08], { color: '#2E7D5B', parent: g, pos: [sx * 0.05, 0.09, 0] }); } return g; };
  s.socks = socksMk({ visible: false }); s.socksH = socksMk({ pos: [0, -0.4, 0.04] }); s.socksH.scale.setScalar(0.7); s.rest.get(s.socksH).s.copy(s.socksH.scale); s.scene.remove(s.socksH);
  // party hats: on the birthday kid, and Mr Pickle's on the sidewalk
  const hatMk = (color, o) => { const g = s.prim('group', [], o); s.prim('cyl', [0.004, 0.085, 0.2], { color, rough: 0.5, parent: g, pos: [0, 0.1, 0] }); s.prim('sphere', [0.028], { color: '#F2C14E', parent: g, pos: [0, 0.21, 0] }); s.prim('cyl', [0.087, 0.087, 0.02], { color: '#F2C14E', parent: g, pos: [0, 0.01, 0] }); return g; };
  s.hatB = hatMk('#3B6FD9', { parent: s.kid_backpack.head, pos: [0, 0.25, 0], visible: false });
  s.hatP = hatMk('#E0409A', { pos: [-8.6, 0.09, -3.8], rot: [0.4, 0.6, 1.42], visible: false });
  // the sign at the mayor's pile
  s.prim('box', [0.07, 1.1, 0.07], { color: '#7a5230', pos: [5.45, 0.55, -16.9] });
  const board = s.prim('box', [0.95, 0.52, 0.05], { color: '#F7EBCF', pos: [5.45, 1.2, -16.9], rot: [0, -0.25, 0.04] });
  s.label(board, ['DO NOT', 'OPEN'], { w: 0.9, h: 0.48, bg: '#F7EBCF', color: '#B5121B', font: 'bold 190px "DejaVu Sans", sans-serif' }).position.z = 0.027;
  s.fill = s.addLight('point', { color: '#ffe0bd', distance: 10 });                                 // soft fill from the camera side, so dusk faces stay readable
  s.treeL = s.addLight('point', { color: '#ffcf8a', distance: 9, pos: [TR[0], 1.7, TR[1] + 1.7] });
}

// ---- the story in order (frames render in any order: everything below is a pure function of the beat and its time)
const ORDER = ['hook', 'tongs', 'bday', 'mayor', 'pickle', 'hat', 'gran', 'hungry', 'name', 'fast', 'tree', 'sister', 'mine', 'mine2', 'tug', 'noname', 'grab', 'help', 'bites', 'pen', 'busy', 'wrote', 'gulp3',
  'spat', 'socks', 'knock', 'neigh', 'named', 'out', 'night', 'left', 'hand'];
const I = Object.fromEntries(ORDER.map((id, i) => [id, i]));
export function base(s, c) {
  const i = I[c.id], night = i >= I.night, at = AT[c.id] ?? [0, 0];
  for (const n of ALL) s[n].hide();
  life.townAmbient(s, c.T, { wind: 0.3, hour: night ? 21.2 : 17.4 });
  life.dog(s.lib, c.T, { at: [0, -50, 0], heading: 0 }); s.lib.DogRoot.scale.setScalar(1);
  s.townLamps.forEach(l => { l.intensity = night ? 15 : 9; });
  s.key.color.set(night ? '#8090ff' : '#ff9a5a'); s.key.intensity = night ? 0.8 : 2.2; s.hemi.intensity = night ? 0.24 : 0.35;
  s.scene.backgroundIntensity = night ? 0.1 : 0.45; s.scene.environmentIntensity = night ? 0.17 : 0.32; s.scene.fog.color.set(night ? '#2b2b55' : '#e9a98a');
  if (s.mats.town_win) s.mats.town_win.emissiveIntensity = night ? 2.8 : 1.6;
  s.renderer.toneMappingExposure = 0.8;
  s.fill.position.set(at[0], 1.9, at[1] + 2.8); s.fill.intensity = night ? 10 : 12; s.treeL.intensity = night ? 18 : 4;
  s.hatP.visible = i >= I.pickle;
  s.obj('ShopWindowBroken').visible = false; s.obj('ShopWindowGlass').visible = true;
}

// ---- helpers
const put = (s, n, x, z, f = 0, y = 0) => { s[n].group.visible = true; return s[n].at(x, z, f, y); };
// a box on the ground. o: sc, f (facing), y, open (lid angle), teeth, eyes, text, written, flip (0 = the back of the card faces out), swing, squash, tilt (deg), hop, tongue [x,y,z] + ext
function box(s, c, key, x, z, o = {}) {
  const g = s.gift[key], eyes = o.eyes ?? 0;
  g.place(x, z, o.f ?? 0, o.sc ?? g.sc, o.y ?? 0).open(o.open ?? 0, o.teeth ?? 1).eyes(eyes, o.blink ?? (eyes > 0 && (c.T + key.length) % 2.9 < 0.11 ? 1 : 0), o.hunger ?? eyes).tag(o.text ?? '', o.written ?? 1, o.flip ?? 1, o.swing ?? 0);
  if (o.squash && o.squash !== 1) g.squash(o.squash, 0);
  if (o.hop) g.group.position.y += o.hop;
  if (o.tilt) g.group.rotation.z = rad(o.tilt);
  if (o.tongue) g.tongueTo(o.tongue, o.ext ?? 1, c.T, o.slack ?? 0.25);
  return g;
}
// The take: u = seconds since the tongue fires.  The victim stands at home [x, z] facing f; it is wrapped, dragged over the rim, the lid shuts, the box swallows.
// o: x, z, sc, f (box), lid0 (lid angle before), knock (seconds after the lid shuts when it knocks from inside), flip, text
function gulp(s, c, key, ch, home, f, u, o = {}) {
  const sc = o.sc ?? s.gift[key].sc, t1 = 0.24 + (o.drag ?? 0.7);
  let lid = o.lid0 ?? 0, eyes = lid > 6 ? 0.6 : 0, tongue = null, ext = 0, sq = 1, tilt = 0;
  if (u >= 0 && u < t1) {
    const dr = smooth(seg(u, 0.24, t1)), k = 1 - 0.68 * smooth(seg(dr, 0.35, 1)), my = 0.66 * sc; let px, py, pz;
    if (dr < 0.65) { const a = dr / 0.65; px = lerp(home[0], o.x, a); pz = lerp(home[1], o.z, a); py = lerp(0, my, a) + sin(a * PI) * 0.3; }
    else { px = o.x; pz = o.z; py = lerp(my, 0.08 * sc, (dr - 0.65) / 0.35); }
    put(s, ch.name, px, pz, f + dr * 200, py); ch.group.scale.setScalar(ch.scale * k); ch.group.rotation.z = dr * 1.3;
    const fl = sin(c.T * 30);
    ch.pose({ armL: [150 + fl * 20, 30, 0], armR: [150 - fl * 20, 30, 0], legL: 30 * fl, legR: -30 * fl, head: [10, 0, 0], torso: [0, 0, 0], auto: { blink: false } }).expr({ eyes: 'shock', brows: 'worried', mouth: 'scream' });
    lid = 64; eyes = 1; tongue = [px, py + ch.height * 0.5 * k, pz]; ext = sat(u / 0.13);
  } else if (u >= t1) {
    ch.hide(); const v = u - t1; lid = 64 * (1 - easeOut(seg(v, 0, 0.09))); eyes = 0; sq = 1 - 0.2 * Math.exp(-v * 7) * cos(v * 20);
    if (o.knock != null) { const kv = v - o.knock; if (kv > 0 && kv < 0.75) tilt = sin(kv * 40) * 3.5 * (kv % 0.37 < 0.17 ? 1 : 0); }
  }
  return box(s, c, key, o.x, o.z, { sc, f: o.f, open: lid, eyes, tongue, ext, squash: sq, tilt, text: o.text, flip: o.flip });
}
// somebody stands at p and watches a point.  o: mood, ex (expression), ly (height of the point), re: [t0, kind, opts] (a town-life reaction), f (facing)
function watch(s, c, n, p, look, o = {}) {
  const ch = put(s, n, p[0], p[1], o.f ?? faceTo(p, look)); life.idle(ch, c.T, { mood: o.mood ?? 'calm' });
  life.lookAt(ch, [look[0], o.ly ?? 0.7, look[1]], o.amt ?? 0.9);
  ch.expr({ eyes: 'open', brows: 'raised', mouth: 'flat', ...(o.ex || {}) });
  if (o.re) life.react(ch, c.t, o.re[0], o.re[1], o.re[2] || {});
  return ch;
}
// the town around the big box.  o: look, mood, ex | (name, j, h) => ex, re: [t0, kind, opts], each(ch, name, j, h), skip: [names]
function ring(s, c, o = {}) {
  Object.entries(RING).forEach(([n, p], j) => {
    if (o.skip?.includes(n)) return; const h = hash(j + 1);
    const ch = watch(s, c, n, p, o.look ?? BB, { mood: o.mood, ex: typeof o.ex === 'function' ? o.ex(n, j, h) : o.ex, ly: o.ly });
    if (o.re) life.react(ch, c.t, o.re[0] + 0.3 * h, o.re[1], { ...(o.re[2] || {}), amount: 0.75 + 0.5 * h });
    o.each?.(ch, n, j, h);
  });
}
// the mayor's pile.  o[key] = overrides for one box, o.skip = [keys], o.shake = how hard they rattle, o.named = names on the tags
function pile(s, c, o = {}) {
  for (const [k, [x, z, sc, y = 0]] of Object.entries(PILE)) {
    if (o.skip?.includes(k)) continue;
    const h = hash(k.length * 3 + k.charCodeAt(1)), sh = (o.shake ?? 0) * sin(c.T * (19 + 9 * h) + h * 9) * (sin(c.T * 3.3 + h * 20) > 0.1 ? 1 : 0);
    box(s, c, k, x, z, { sc, y, tilt: sh * 3.2, open: Math.abs(sh) * 6, text: o.named ? NAMES[k] : '', ...(o[k] || {}) });
  }
}
const tipOf = (s, ch, g) => { ch.group.updateWorldMatrix(true, true); return g.tip.getWorldPosition(new s.T3.Vector3()); };
// the pen that writes the name (tag close-ups): call after box() of that gift
function penWrite(s, g, written, k = 1) {
  const P = g.penPoint(written), A = new s.T3.Vector3(0.3, 0.62, 0.72).normalize(), pen = s.pen; pen.visible = true; pen.scale.setScalar(k);
  pen.quaternion.setFromUnitVectors(new s.T3.Vector3(0, 1, 0), A); pen.position.copy(P).addScaledVector(A, 0.103 * k);
}
const dogAt = (s, c, x, z, heading, o = {}) => { life.dog(s.lib, c.T, { at: [x, o.y ?? 0, z], heading, ...o }); if (o.scale) s.lib.DogRoot.scale.setScalar(o.scale); };
// lid of the big box when it bites: u = seconds since the bite starts
const bite = u => u < 0 ? 64 : u < 0.11 ? lerp(64, 20, u / 0.11) : lerp(20, 64, backOut(seg(u, 0.16, 0.5)));
// the big box in the square.  State of its tag follows the story.
function big(s, c, o = {}) { const i = I[c.id]; return box(s, c, 'big', BB[0], BB[1], { flip: i < I.tug ? 0 : 1, text: i > I.wrote ? 'POPPY' : '', ...o }); }
// the sister in its jaws: level 1 = from the chest up, 2 = only her head and hands
const JAW = [0, RIM - 0.3, RIM - 0.62];
function lilyIn(s, c, y, o = {}) {
  const fl = sin(c.T * 17);
  return put(s, 'girl', BB[0], BB[1] + 0.12, 0, y).pose({ armL: [96 + fl * 14, 34, 0], armR: [96 - fl * 14, 34, 0], head: [-6, fl * 8, 0], torso: [8, fl * 5, 0], auto: { blink: false }, ...(o.pose || {}) })
    .expr({ eyes: 'shock', brows: 'worried', mouth: 'scream', ...(o.ex || {}) });
}
const kidStand = (s, c, p, f, pose = {}, ex = {}) => { const ch = put(s, 'kid', p[0], p[1], f); life.idle(ch, c.T, { mood: 'nervous' }); return ch.pose(pose).expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth', ...ex }); };
// Grandma's lesson (three beats share the blocking)
function granScene(s, c, o = {}) {
  const g = put(s, 'grandma', GP[0], GP[1], o.gf ?? 62); life.idle(g, c.T, {}); g.hold('pen', s.pens.grandma, o.pen ?? true, 'R');
  g.pose({ armR: [70, 14, 0], head: [-4, 0, 0], ...(o.gpose || {}) }).expr({ eyes: 'happy', brows: 'raised', mouth: 'smile', ...(o.gex || {}) });
  const scared = o.scared ?? 1;
  put(s, 'kid', GK[0], GK[1], -75); life.idle(s.kid, c.T, {}); life.lookAt(s.kid, [o.look?.[0] ?? GB[0], 0.5, o.look?.[1] ?? GB[1]], 0.9);
  s.kid.pose({ torso: [-10 * scared, 0, 0], armL: [30 * scared, 20, 0], armR: [30 * scared, 20, 0] }).expr(scared > 0.5 ? { eyes: 'wide', brows: 'worried', mouth: 'teeth' } : { eyes: 'wide', brows: 'raised', mouth: 'o' });
  put(s, 'girl', GL[0], GL[1], -80); life.idle(s.girl, c.T, {}); life.lookAt(s.girl, [o.look?.[0] ?? GB[0], 0.5, o.look?.[1] ?? GB[1]], 0.9);
  s.girl.pose({ torso: [-6 * scared, 0, 0], armL: [50 * scared, 10, 0], armR: [50 * scared, 10, 0] }).expr(scared > 0.5 ? { eyes: 'wide', brows: 'worried', mouth: 'o' } : { eyes: 'happy', brows: 'raised', mouth: 'grin' });
}
const granCU = { on: 'grandma', dist: 1.5, yaw: -50, pitch: 2, fov: 44, anchor: 0.4 };
const granThree = { pos: [-2.5, 1.05, -1.7], look: [-2.5, 0.7, -5.8], fov: 56 };

export const beats = [
  // 1 ─ HOOK: the rule, and what happens to a jogger who does not know it
  { id: 'hook', line: 'L01', at: [-12, -3.6], music: 'sneak', pad: [0.08, 1.0], cutAt: [2.2, 'w:it'],
    shots: [{ pos: [-10.6, 1.15, -0.8], look: [-12.2, 0.75, -3.8], fov: 52 }, { pos: [-12.2, 0.52, -2.5], look: [-12.37, 0.4, -3.5], fov: 38 }, { pos: [-11.75, 0.6, -1.4], look: [-12.2, 0.8, -3.8], fov: 50, shake: 0.5 }],
    sfx: [{ at: 0.3, name: 'step', gain: 0.6 }, { at: 0.6, name: 'step', gain: 0.6 }, { at: 0.9, name: 'step', gain: 0.6 }, { at: 2.3, name: 'click', gain: 0.5 }, { at: 3.5, name: 'creak', gain: 0.6 },
      { at: 'w:it', name: 'whoosh', gain: 0.8 }, { at: 'w:it+0.13', name: 'squish', gain: 0.8 }, { at: 'w:it+0.35', name: 'slide', gain: 0.5 }, { at: 'w:it+0.98', name: 'chomp', gain: 1 }, { at: 'w:it+1.03', name: 'thud', gain: 0.8 },
      { at: 'w:it+1.5', name: 'knock', gain: 0.75 }, { at: 'w:it+1.87', name: 'knock', gain: 0.6 }],
    act(s, c) {
      const t = c.t, fire = c.w('it'), u = t - fire, JP = [[-5.6, -3.3], JH], tot = life.pathLength(JP), d = life.travel(t, -0.75, 3.3, { accel: 0.4, stopAt: tot }), fj = faceTo(JH, BH);
      if (u < 0) {
        put(s, 'jogger', 0, 0);
        if (d < tot - 0.02) { life.walk(s.jogger, JP, d, c.T, { gait: 'run' }); s.jogger.expr({ eyes: 'open', mouth: 'smile' }); }
        else { const bend = smooth(seg(t, 1.6, 2.1)), reach = smooth(seg(t, 3.2, 3.9));
          s.jogger.at(JH[0], JH[1], fj); life.idle(s.jogger, c.T, {}); s.jogger.pose({ torso: [24 * bend, 0, 0], head: [-16 * bend, 0, 0], armR: [lerp(10, 74, Math.max(reach, 0.8 * sin(sat((t - 2.1) / 0.6) * PI))), 0, 0] }).expr({ eyes: 'open', brows: 'raised', mouth: reach > 0.5 ? 'smile' : 'o' }); }
      }
      gulp(s, c, 'hook', s.jogger, JH, fj, u, { x: BH[0], z: BH[1], flip: backOut(seg(t, 2.3, 2.62)), lid0: 16 * smooth(seg(t, 3.45, 4.1)), knock: 0.52 });
      // two people gossiping further up the sidewalk, somebody walking on the other side: a street, not a stage
      put(s, 'baker', -14.3, -3.2); put(s, 'teen', -14.95, -3.75);
      if (u < 0.25) { life.chat(s.baker, s.teen, c.T); } else for (const [n, p] of [['baker', [-14.3, -3.2]], ['teen', [-14.95, -3.75]]]) watch(s, c, n, p, BH, { re: [fire + 0.3, 'gasp', { stay: true }], ex: { eyes: 'shock', mouth: 'o' } });
      put(s, 'florist', 0, 0); life.stroll(s.florist, c.T + 3, [[-17, 3.5], [-6, 3.5]], { speed: 1.1 });
    } },
  // 2 ─ the postie delivers them with tongs
  { id: 'tongs', line: 'L02', at: [-6.5, 0.8], pad: [0.1, 0.3], cuts: 2,
    shots: [{ pos: [-4.1, 1.15, 3.5], look: [-7.0, 0.95, 0.6], fov: 50 }],
    sfx: [{ at: 0.2, name: 'chomp', gain: 0.5 }, { at: 0.78, name: 'chomp', gain: 0.5 }, { at: 1.35, name: 'chomp', gain: 0.5 }, { at: 1.92, name: 'chomp', gain: 0.5 }, { at: 'w:tongs', name: 'click', gain: 0.8 }, { at: 'w:tongs+0.1', name: 'click', gain: 0.8 }],
    act(s, c) {
      const PP = [[-11.5, 0.3], [-4.5, 1.5]], d = life.travel(c.t, -3.2, 1.15, { accel: 0.4 }), snap = Math.pow(Math.max(0, sin(c.t * 11 + 0.6)), 0.6);
      put(s, 'postie', 0, 0); life.walk(s.postie, PP, d, c.T, { gait: 'walk' }); s.postie.hold('tongs', s.tongsA, true, 'R');
      s.postie.pose({ armR: [80, 4, 0], armL: [20, 30, 0], torso: [-9, 0, 0], head: [8, 0, 0] }).expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true });
      const tp = tipOf(s, s.postie, s.tongsA); box(s, c, 'tong', tp.x, tp.z, { f: s.postie.facing() * 180 / PI, y: tp.y - 0.2, open: 6 + 34 * snap, eyes: 1, tilt: sin(c.T * 8) * 9 });
      const pp = [s.postie.group.position.x, s.postie.group.position.z];
      watch(s, c, 'dad', [-8.6, -3.0], pp, { re: [0.3, 'leanBack', { stay: true }] }); watch(s, c, 'kid_afro', [-8.0, -3.25], pp, { ex: { eyes: 'wide', mouth: 'o' } }); watch(s, c, 'officer', [-9.7, -2.9], pp, { re: [0.5, 'leanBack', { stay: true }] });
    } },
  // 3 ─ birthdays here are terrifying: he pokes his present with a stick, his parents hide behind him
  { id: 'bday', line: 'L03', at: [4.4, -5.8], pad: [0.1, 0.45], cutAt: ['w:terrifying+0.1'],
    shots: [{ pos: [4.4, 1.0, -1.9], look: [4.4, 0.65, -5.9], fov: 55 }, { pos: [4.0, 0.75, -3.3], look: [4.15, 0.6, -5.9], fov: 50 }],
    sfx: [{ at: 0.35, name: 'tick', gain: 0.6 }, { at: 0.8, name: 'tick', gain: 0.6 }, { at: 'w:terrifying+0.45', name: 'pop', gain: 0.9 }, { at: 'w:terrifying+0.5', name: 'boing', gain: 0.6 }, { at: 'w:terrifying+0.55', name: 'squeak', gain: 0.6 }],
    act(s, c) {
      const pop = c.t - c.w('terrifying') - 0.45, jab = sin(c.t * 7) > 0.5 ? 5 : 0;
      const k = put(s, 'kid_backpack', BK[0], BK[1], -90); life.idle(k, c.T, { mood: 'nervous' }); s.hatB.visible = true; k.hold('stick', s.stick, true, 'R');
      k.pose({ armR: [80 + jab, 0, 0], armL: [20, 30, 0], torso: [-12, 0, 0], head: [6, 0, 0], legL: 10, legR: -14 }).expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true });
      for (const [n, p] of [['mum', [5.3, -5.45]], ['dad', [5.45, -6.2]]]) { const ch = watch(s, c, n, p, BP, { f: -90, mood: 'nervous', ex: { eyes: 'wince', brows: 'worried', mouth: 'teeth' } }); life.react(ch, c.t + 5, 0, 'hideFace', { stay: true, amount: 0.8 }); ch.pose({ torso: [20, 0, 0] }); }
      box(s, c, 'bday', BP[0], BP[1], { text: 'TIM', open: pop > 0 ? 58 * backOut(sat(pop / 0.16)) : 0, hop: pop > 0 ? 0.12 * sin(sat(pop / 0.3) * PI) : 0 });
      if (pop > 0) for (const n of ['kid_backpack', 'mum', 'dad']) { life.react(s[n], c.t, c.t - pop, 'jump', { amount: 1.2 }); s[n].expr({ eyes: 'shock', brows: 'worried', mouth: 'scream' }); }
    } },
  // 4 ─ the mayor locks them up by the town hall (his dog trots behind him: remember the dog)
  { id: 'mayor', line: 'L04', at: [3.6, -16.6], pad: [0.1, 0.3], cuts: 2,
    shots: [{ pos: [2.7, 1.4, -12.4], look: [3.9, 0.8, -17.4], fov: 58 }, { pos: [4.0, 0.75, -14.7], look: [3.6, 0.6, -17.6], fov: 50 }],
    sfx: [{ at: 0.2, name: 'rattle', gain: 0.6 }, { at: 0.9, name: 'knock', gain: 0.5 }, { at: 1.5, name: 'rattle', gain: 0.6 }, { at: 2.2, name: 'knock', gain: 0.5 }, { at: 1.1, name: 'squeak', gain: 0.3 }],
    act(s, c) {
      const PP = [[0.4, -14.9], [4.35, -16.25]], tot = life.pathLength(PP), d = life.travel(c.t, -2.1, 1.1, { accel: 0.4, stopAt: tot });
      put(s, 'mayor', 0, 0); if (d < tot - 0.02) life.walk(s.mayor, PP, d, c.T, { gait: 'walk' }); else { s.mayor.at(PP[1][0], PP[1][1], faceTo(PP[0], PP[1])); life.idle(s.mayor, c.T, { mood: 'nervous' }); }
      s.mayor.hold('tongs', s.tongsB, true, 'R'); s.mayor.pose({ armR: [78, 4, 0], armL: [20, 28, 0], torso: [-8, 0, 0], head: [8, 0, 0] }).expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true });
      const tp = tipOf(s, s.mayor, s.tongsB); box(s, c, 'f4', tp.x, tp.z, { f: s.mayor.facing() * 180 / PI, y: tp.y - 0.25, tilt: sin(c.T * 9) * 7, open: 5 + 5 * sin(c.T * 13) });
      const dd = Math.max(0, d - 1.1), dp = life.along(PP, dd); dogAt(s, c, dp.x, dp.z, dp.heading, { dist: d < tot - 0.02 ? dd : null, sit: smooth(seg(d, tot - 0.3, tot)), excited: 0.7 });
      pile(s, c, { skip: ['f4', 'dogb', 'pick'], shake: 0.7 });
    } },
  // 5 ─ nobody has seen Mr Pickle since his birthday: his shop is shut, people cross the street
  { id: 'pickle', line: 'L05', at: [-9.3, -3.6], pad: [0.1, 0.3], cuts: 2,
    shots: [{ pos: [-7.6, 1.35, -0.8], look: [-9.4, 1.0, -4.6], fov: 52 }],
    sfx: [{ at: 0.4, name: 'step', gain: 0.5 }, { at: 0.95, name: 'step', gain: 0.5 }, { at: 1.5, name: 'step', gain: 0.5 }, { at: 'w:pickle', name: 'plink', note: 0, gain: 0.6 }],
    act(s, c) {
      box(s, c, 'pick', PB[0], PB[1], {});
      put(s, 'grandpa', 0, 0); life.walk(s.grandpa, [[-6.2, -3.2], [-7.6, -2.2], [-11.2, -2.2], [-13, -3.2]], life.travel(c.t, -3.2, 0.8, { accel: 0.4 }), c.T, { gait: 'shuffle', look: [PB[0], 0.3, PB[1]] }); s.grandpa.expr({ eyes: 'wide', brows: 'worried', mouth: 'flat' });
      put(s, 'teen', 0, 0); life.walk(s.teen, [[-14.5, -1.6], [-5, -1.6]], life.travel(c.t, -1.4, 1.9, { accel: 0.4 }), c.T, { gait: 'brisk', look: [PB[0], 0.3, PB[1]] }); s.teen.expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth' });
    } },
  // 6 ─ all they found was his party hat (the box licks its lips)
  { id: 'hat', line: 'L06', at: [-9, -3.6], pad: [0.1, 0.75], cutAt: ['w:party-0.1'],
    shots: [{ pos: [-8.9, 0.5, -2.3], look: [-9.0, 0.3, -4.0], fov: 46 }, { pos: [-8.75, 0.34, -2.75], look: [-8.8, 0.2, -3.9], fov: 40 }],
    sfx: [{ at: 'w:hat+0.3', name: 'creak', gain: 0.5 }, { at: 'w:hat+0.45', name: 'squish', gain: 0.7 }, { at: 'w:hat+0.95', name: 'gurgle', gain: 0.9 }],
    act(s, c) {
      const u = c.t - c.w('hat') - 0.3, lick = sin(sat(u / 0.55) * PI), burp = u - 0.6;
      box(s, c, 'pick', PB[0], PB[1], { open: u > 0 ? 22 * sat(u / 0.12) * (burp > 0.25 ? 1 - sat((burp - 0.25) / 0.15) : 1) + (burp > 0 ? 16 * sin(sat(burp / 0.25) * PI) : 0) : 0, eyes: u > 0 && burp < 0.3 ? 0.8 : 0,
        tongue: u > 0 && u < 0.55 ? [-8.62, 0.12, -3.82] : null, ext: 0.25 + 0.75 * lick, squash: burp > 0 ? 1 + 0.12 * sin(sat(burp / 0.25) * PI) : 1 });
    } },
  // 7 ─ but my grandma knows a trick
  { id: 'gran', line: 'L07', at: [-2.6, -5.8], music: 'comedy', pad: [0.1, 0.3], cuts: 1, focus: 'grandma',
    shots: [granCU],
    sfx: [{ at: 'w:trick', name: 'sparkle', gain: 0.6 }, { at: 0.3, name: 'chomp', gain: 0.35 }, { at: 1.1, name: 'chomp', gain: 0.35 }],
    act(s, c) {
      const up = backOut(seg(c.t, c.w('grandma'), c.w('grandma') + 0.3));
      granScene(s, c, { gpose: { armR: [lerp(40, 100, up), 46, 0], head: [-4, -20, 6] }, gex: { eyes: c.t > c.w('trick') ? 'happy' : 'half', mouth: 'smirk' } });
      box(s, c, 'gran', GB[0], GB[1], { open: 10 + 14 * Math.max(0, sin(c.t * 8)), eyes: 1, tilt: sin(c.T * 9) * 3 });
    } },
  // 8 ─ Grandma: "It's only hungry while it's NOBODY'S."
  { id: 'hungry', line: 'L08', at: [-2.6, -5.8], pad: [0.1, 0.3], cutAt: [1.28, 2.3], focus: 'grandma',
    shots: [granThree, { pos: [-2.25, 0.42, -4.5], look: [-2.62, 0.42, -5.9], fov: 46 }, granCU],
    sfx: [{ at: 0.2, name: 'chomp', gain: 0.4 }, { at: 'w:hungry+0.2', name: 'chomp', gain: 0.7 }, { at: 'w:hungry+0.6', name: 'chomp', gain: 0.7 }, { at: 'w:hungry+0.95', name: 'gurgle', gain: 0.5 }, { at: 'w:nobodys', name: 'plink', note: 2 }],
    act(s, c) {
      const nb = c.w('nobodys'), pt = backOut(seg(c.t, nb - 0.15, nb + 0.1));
      granScene(s, c, { gpose: { armR: [lerp(72, 96, pt), 10 - 30 * pt, 0], head: [-6, lerp(-10, 14, pt), 0], torso: [6 * pt, 0, 0] }, gex: { eyes: 'half', brows: 'raised', mouth: 'smirk' } });
      const snap = Math.pow(Math.max(0, sin(c.t * 9.5)), 0.6);
      box(s, c, 'gran', GB[0], GB[1], { open: 10 + 32 * snap, eyes: 1, tilt: sin(c.T * 10) * 4, hop: 0.03 * snap, tongue: [GK[0] - 0.25, 0.55, GK[1] + 0.2], ext: 0.35 + 0.3 * sin(c.t * 6) });
    } },
  // 9 ─ Grandma: "Give it a name, and it's just a present."  She writes on the tag: the eyes go out, the teeth go in
  { id: 'name', line: 'L09', at: [-2.6, -5.8], pad: [0.9, 0.9], cutAt: [0.9, 'w:just-0.1'], focus: 'grandma',
    shots: [granCU, tagCam(GB[0], GB[1], 0.9, 0.8), granThree],
    sfx: [{ at: 0.2, name: 'pop', gain: 0.5 }, { at: 1.05, name: 'scratch', gain: 0.5 }, { at: 1.5, name: 'scratch', gain: 0.5 }, { at: 1.95, name: 'scratch', gain: 0.5 }, { at: 'w:just', name: 'powerdown', gain: 0.7 }, { at: 'w:just+0.35', name: 'click', gain: 0.8 }, { at: 'w:present', name: 'sparkle', gain: 0.7 }, { at: 'w:present+0.9', name: 'ding', gain: 0.5 }],
    act(s, c) {
      const ju = c.w('just'), calm = smooth(seg(c.t, ju, ju + 0.4)), wr = seg(c.t, 1.0, ju - 0.3), bend = smooth(seg(c.t, 0.2, 0.8)) * (1 - smooth(seg(c.t, ju + 0.5, ju + 1.0))), pat = sin(sat((c.t - ju - 0.9) / 0.8) * PI * 2);
      granScene(s, c, { scared: 1 - calm, gf: 80, gpose: { torso: [30 * bend, 0, 0], armR: [lerp(70, 40, bend) + 12 * Math.max(0, pat), 10, 0], head: [-14 * bend, 0, 0] }, gex: calm > 0.5 ? { eyes: 'happy', mouth: 'smile' } : { eyes: 'half', brows: 'raised', mouth: 'flat' } });
      const snap = Math.pow(Math.max(0, sin(c.t * 9.5)), 0.6) * (1 - calm);
      const g = box(s, c, 'gran', GB[0], GB[1], { open: (10 + 26 * snap) * (1 - calm), eyes: 1 - calm, teeth: 1 - calm, tilt: sin(c.T * 10) * 3 * (1 - calm), text: 'GRAN', written: wr });
      if (c.t > 0.9 && c.t < ju - 0.1) penWrite(s, g, wr, 0.9);
    } },
  // 10 ─ nobody was ever fast enough to try
  { id: 'fast', line: 'L10', at: [3.2, 0.6], pad: [0.1, 0.55], cutAt: ['w:fast+0.2'],
    shots: [{ pos: [1.3, 1.1, 3.7], look: [3.4, 0.85, 0.4], fov: 55 }, { pos: [3.7, 0.95, 3.2], look: [2.7, 0.7, 0.4], fov: 50, shake: 0.4 }],
    sfx: [{ at: 0.1, name: 'step', gain: 0.7 }, { at: 0.35, name: 'step', gain: 0.7 }, { at: 0.6, name: 'step', gain: 0.7 }, { at: 0.85, name: 'step', gain: 0.7 }, { at: 'w:fast+0.25', name: 'whoosh', gain: 0.8 }, { at: 'w:fast+0.38', name: 'squish', gain: 0.8 },
      { at: 'w:fast+1.2', name: 'chomp', gain: 1 }, { at: 'w:fast+1.25', name: 'thud', gain: 0.8 }, { at: 'w:fast+0.75', name: 'tick', gain: 0.8 }, { at: 'w:fast+1.75', name: 'knock', gain: 0.6 }],
    act(s, c) {
      const fire = c.w('fast') + 0.25, u = c.t - fire, RP = [[11.5, 0.3], FH], d = life.travel(c.t, fire - 1.84, 4.4, { accel: 0.4 });
      if (u < 0) { put(s, 'builder', 0, 0); life.walk(s.builder, RP, d, c.T, { gait: 'run' }); s.builder.hold('pen', s.pens.builder, true, 'R'); s.builder.pose({ armR: [165, 8, 0] }).expr({ eyes: 'open', brows: 'angry', mouth: 'grin' }); }
      gulp(s, c, 'tong', s.builder, FH, -90, u, { x: FB[0], z: FB[1], sc: 1.25, f: 55, knock: 0.55, lid0: 8 });
      if (u >= 0) { const fall = sat(u / 0.5), b = Math.abs(sin(fall * PI * 2.5)) * (1 - fall) * 0.25; s.pen.visible = true; s.pen.scale.setScalar(1.6); s.pen.position.set(FH[0] - 0.2 - 0.5 * fall, lerp(1.6, 0.03, fall * fall) + b, FH[1] + 0.5); s.pen.rotation.set(0.3, 0, 1.57 + (1 - fall) * 9); }
    } },
  // 11 ─ then one showed up under the town tree.  The BIGGEST one.
  { id: 'tree', line: 'L11', at: [0, -16], music: 'spooky', pad: [0.1, 0.45], cutAt: [1.5, 2.9],
    shots: [wideT, crowdRev, { pos: [0.55, 0.32, -13.2], look: [0, 1.3, -16.6], fov: 56 }],
    sfx: [{ at: 0.1, name: 'shimmer', gain: 0.5 }, { at: 2.9, name: 'boom', gain: 0.8 }, { at: 2.95, name: 'rumble', gain: 0.6 }, { at: 'w:biggest', name: 'sting', gain: 0.5 }],
    act(s, c) {
      big(s, c, {});
      ring(s, c, { mood: 'nervous', re: [0.4, 'leanBack', { stay: true }], ex: (n, j) => ({ eyes: 'wide', brows: 'worried', mouth: j % 2 ? 'teeth' : 'flat' }) });
    } },
  // 12 ─ my little sister saw it first
  { id: 'sister', line: 'L12', at: [0, -15.5], pad: [0.1, 0.25], cutAt: [1.55],
    shots: [{ pos: [-0.8, 1.2, -11.0], look: [-0.5, 0.8, -15.8], fov: 55 }, { pos: [-0.35, 0.85, -14.7], look: [-0.95, 0.72, -15.75], fov: 44, focus: 'girl' }],
    sfx: [{ at: 0.25, name: 'step', gain: 0.5 }, { at: 0.5, name: 'step', gain: 0.5 }, { at: 0.75, name: 'step', gain: 0.5 }, { at: 1.0, name: 'step', gain: 0.5 }, { at: 1.25, name: 'step', gain: 0.5 }, { at: 'w:first', name: 'sparkle', gain: 0.7 }],
    act(s, c) {
      big(s, c, {});
      const LP = [[-1.7, -11.9], LW], tot = life.pathLength(LP), d = life.travel(c.t, 0.15, 3.3, { accel: 0.3, stopAt: tot }), hug = smooth(seg(d, tot - 0.3, tot));
      put(s, 'girl', 0, 0); if (d < tot - 0.02) life.walk(s.girl, LP, d, c.T, { gait: 'run', turn: (85 - faceTo(LP[0], LP[1])) * smooth(seg(d, tot - 0.6, tot)) }); else s.girl.at(LW[0], LW[1], 85);
      s.girl.pose({ armL: [lerp(40, 84, hug), 30, 0], armR: [lerp(40, 84, hug), 30, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin', blush: 0.4 });
      put(s, 'kid', 0, 0); life.walk(s.kid, [[0.6, -11.6], [1.0, -13.6]], life.travel(c.t, 0.5, 1.4, { accel: 0.4 }), c.T, { gait: 'walk', look: [BB[0], 0.6, BB[1]] }); s.kid.expr({ eyes: 'wide', brows: 'raised', mouth: 'o' });
      ring(s, c, { mood: 'nervous', re: [0.9, 'gasp', { stay: true }], look: c.t > 0.8 ? LW : BB, ex: { eyes: 'wide', brows: 'worried', mouth: 'o' } });
    } },
  // 13 ─ "It's MINE!"
  { id: 'mine', line: 'L13', at: [0, -15.5], pad: [0.1, 0.2], cuts: 1,
    shots: [{ pos: [-0.4, 0.82, -14.8], look: [-0.95, 0.72, -15.75], fov: 42, focus: 'girl' }],
    sfx: [{ at: 'w:mine', name: 'pop', gain: 0.5 }],
    act(s, c) {
      big(s, c, {}); const mi = c.w('mine'), sq = backOut(seg(c.t, mi - 0.1, mi + 0.1));
      put(s, 'girl', LW[0], LW[1], 85).pose({ armL: [84, 30, 0], armR: [84, 30, 0], head: [4, -55 * sq, 0], torso: [6, 0, 0] }).expr({ eyes: sq > 0.5 ? 'angry' : 'happy', brows: sq > 0.5 ? 'angry' : 'raised', mouth: 'grin' });
      const KP = [[1.0, -13.6], ME], tot = life.pathLength(KP), d = life.travel(c.t, -0.1, 2.2, { accel: 0.3, stopAt: tot });
      put(s, 'kid', 0, 0); life.walk(s.kid, KP, d, c.T, { gait: 'brisk', turn: (-85 - faceTo(KP[0], KP[1])) * smooth(seg(d, tot - 0.6, tot)) }); s.kid.expr({ eyes: 'open', brows: 'angry', mouth: 'flat' });
      ring(s, c, { mood: 'nervous', look: LW, ex: { eyes: 'wide', brows: 'worried', mouth: 'o' } });
    } },
  // 14 ─ "No, it's MINE!"
  { id: 'mine2', line: 'L14', at: [0, -15.5], pad: [0.1, 0.2], cuts: 1,
    shots: [{ on: 'kid', dist: 0.95, yaw: 52, pitch: 2, fov: 44 }],
    sfx: [{ at: 'w:mine', name: 'pop', gain: 0.5 }, { at: 0.05, name: 'thud', gain: 0.5 }],
    act(s, c) {
      const mi = c.w('mine'), sq = backOut(seg(c.t, mi - 0.1, mi + 0.1));
      big(s, c, { tilt: -3 * sq });
      put(s, 'kid', ME[0], ME[1], -85).pose({ armL: [84, 30, 0], armR: [84, 30, 0], head: [4, 50, 0], torso: [6 - 14 * sq, 0, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'teeth' });
      put(s, 'girl', LW[0], LW[1], 85).pose({ armL: [84, 30, 0], armR: [84, 30, 0], head: [4, -40, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'teeth' });
      ring(s, c, { mood: 'nervous', ex: { eyes: 'wide', brows: 'worried', mouth: 'teeth' } });
    } },
  // 15 ─ we pulled so hard, the tag flipped over
  { id: 'tug', line: 'L15', at: [0, -15.5], pad: [0.1, 0.25], cutAt: ['w:the-0.05'],
    shots: [twoShot, bigTag],
    sfx: [{ at: 0.15, name: 'creak', gain: 0.5 }, { at: 0.6, name: 'squeak', gain: 0.5 }, { at: 1.05, name: 'creak', gain: 0.5 }, { at: 'w:flipped', name: 'whoosh', gain: 0.5 }, { at: 'w:flipped+0.22', name: 'click', gain: 0.9 }],
    act(s, c) { tug(s, c, c.w('flipped')); } },
  // 16 ─ there was no name on it.  (the lid lifts behind them)
  { id: 'noname', line: 'L16', at: [0, -15.5], music: 'stop', pad: [0.1, 1.4], cutAt: [1.6],
    shots: [{ ...bigTag, pos: [bigTag.pos[0], bigTag.pos[1], bigTag.pos[2] - 0.3] }, { pos: [0, 0.62, -12.75], look: [0, 1.0, -16.2], fov: 58 }],
    sfx: [{ at: 'w:no', name: 'plink', note: 0, gain: 0.8 }, { at: 1.75, name: 'creak', gain: 0.9 }, { at: 2.1, name: 'rumble', gain: 0.6 }, { at: 2.3, name: 'shimmer', gain: 0.4 }],
    act(s, c) {
      const lid = smooth(seg(c.t, 1.75, 2.75)), see = smooth(seg(c.t, 2.25, 2.6));
      big(s, c, { open: 50 * lid, eyes: seg(c.t, 2.0, 2.5), swing: 5 * sin(c.t * 5) * Math.exp(-c.t * 2) });
      put(s, 'girl', LW[0], LW[1], 85).pose({ armL: [84 - 50 * see, 30, 0], armR: [84 - 50 * see, 30, 0], head: [20 * see, -40 + 30 * see, 0], torso: [-8 * see, 0, 0] }).expr({ eyes: 'wide', brows: 'worried', mouth: see > 0.5 ? 'o' : 'flat', look: [0, 0.6 * see] });
      put(s, 'kid', ME[0], ME[1], -85).pose({ armL: [84 - 50 * see, 30, 0], armR: [84 - 50 * see, 30, 0], head: [20 * see, 40 - 30 * see, 0], torso: [-8 * see, 0, 0] }).expr({ eyes: 'wide', brows: 'worried', mouth: see > 0.5 ? 'o' : 'flat', look: [0, 0.6 * see] });
      ring(s, c, { mood: 'nervous', re: [1.9, 'leanBack', { stay: true }], ex: { eyes: 'shock', brows: 'worried', mouth: 'o' } });
    } },
  // 17 ─ it grabbed her before I could blink
  { id: 'grab', line: 'L17', at: [0, -15.5], music: 'chase', pad: [0.05, 0.25], cuts: 2,
    shots: [{ pos: [-0.3, 1.2, -11.9], look: [0, 1.15, -16.0], fov: 56, shake: 0.5 }],
    sfx: [{ at: 0.1, name: 'whoosh', gain: 0.9 }, { at: 0.24, name: 'squish', gain: 0.9 }, { at: 0.45, name: 'slide', gain: 0.6 }, { at: 0.3, name: 'sting', gain: 0.5 }, { at: 0.7, name: 'thud', gain: 0.6 }],
    act(s, c) {
      const u = c.t - 0.1, up = smooth(seg(u, 0.3, 1.1)), p = mix2(LW, AL, up), y = 1.35 * up + 0.2 * sin(up * PI), fl = sin(c.T * 22);
      put(s, 'girl', p[0], p[1], lerp(85, 0, up), y).pose({ armL: [120 + fl * 20, 40, 0], armR: [120 - fl * 20, 40, 0], legL: 30 * fl * up, legR: -30 * fl * up, torso: [10 * up, 0, 0], auto: { blink: false } }).expr({ eyes: 'shock', brows: 'worried', mouth: 'scream' });
      s.girl.group.rotation.z = -0.25 * sin(up * PI);
      big(s, c, { open: lerp(50, 66, sat(u / 0.1)), eyes: 1, tongue: [p[0], y + 0.42, p[1]], ext: sat(u / 0.14) });
      const fb = smooth(seg(u, 0.2, 0.8)), kp = mix2(ME, MX, fb);
      put(s, 'kid', kp[0], kp[1], lerp(-85, -150, fb)); life.react(s.kid, c.t, 0.3, 'leanBack', { stay: true }); s.kid.pose({ armL: [60, 50, 0], armR: [60, 50, 0], head: [24, 0, 0] }).expr({ eyes: 'shock', brows: 'worried', mouth: 'scream' });
      ring(s, c, { mood: 'nervous', re: [0.35, 'gasp', { stay: true }], ex: { eyes: 'shock', brows: 'worried', mouth: 'o' }, ly: 1.6 });
    } },
  // 18 ─ "Max! HELP!"  → bite one
  { id: 'help', line: 'L18', at: [0, -15.5], pad: [0.05, 0.75], cutAt: [1.2, 'w:help+0.52'],
    shots: [{ pos: [-0.7, 1.85, -13.7], look: [-0.1, 1.9, -15.7], fov: 42 }, { pos: [0.45, 1.6, -14.3], look: [-0.1, 1.95, -15.7], fov: 40, shake: 0.3 }, { pos: [0.4, 1.0, -12.4], look: [0, 1.05, -16.0], fov: 54, shake: 0.5 }],
    sfx: [{ at: 'w:help+0.74', name: 'whoosh', gain: 0.6 }, { at: 'w:help+0.9', name: 'chomp', gain: 1 }, { at: 'w:help+0.93', name: 'boom', gain: 0.6 }],
    act(s, c) {
      const tC = c.w('help') + 0.72, u = c.t - tC, dn = smooth(seg(u, 0, 0.2)), fl = sin(c.T * 15), bob = 0.07 * sin(c.T * 5);
      const p = mix2(AL, [BB[0], BB[1] + 0.12], dn), y = lerp(1.35 + bob, JAW[1], dn), talk = c.t > c.w('max') - 0.1;
      put(s, 'girl', p[0], p[1], 0, y).pose({ armL: [100 + fl * 18, 30, 0], armR: [100 - fl * 18, 30, 0], legL: 34 * fl * (1 - dn), legR: -34 * fl * (1 - dn), torso: [14, fl * 6, 0], head: [-8, 0, 0], auto: { blink: false } })
        .expr({ eyes: talk ? 'shock' : 'wide', brows: 'worried', mouth: talk ? 'scream' : 'o' });
      big(s, c, { open: bite(u - 0.1), eyes: 1, tongue: dn < 1 ? [p[0], y + 0.42, p[1]] : null, ext: 1 });
      kidStand(s, c, MX, -150, { armL: [60, 50, 0], armR: [60, 50, 0], head: [24, 0, 0], torso: [-10, 0, 0] }, { eyes: 'shock', mouth: 'scream' });
      ring(s, c, { mood: 'nervous', ex: { eyes: 'shock', brows: 'worried', mouth: 'o' }, ly: 1.6, each: (ch, n, j) => { if (j % 3 === 0) life.react(ch, c.t + 5, 0, 'hideFace', { stay: true }); } });
    } },
  // 19 ─ three bites and you're GONE  → bite two
  { id: 'bites', line: 'L19', at: [0, -15.5], pad: [0.1, 0.4], cutAt: ['w:youre-0.05'],
    shots: [crowdRev, { ...boxFront, shake: 0.5 }],
    sfx: [{ at: 0.1, name: 'tick', gain: 0.8 }, { at: 0.45, name: 'tick', gain: 0.8 }, { at: 0.8, name: 'tick', gain: 0.8 }, { at: 'w:gone+0.1', name: 'whoosh', gain: 0.5 }, { at: 'w:gone+0.22', name: 'chomp', gain: 1 }, { at: 'w:gone+0.25', name: 'boom', gain: 0.6 }],
    act(s, c) {
      const u = c.t - c.w('gone') - 0.12, dn = smooth(seg(u, 0, 0.12));
      lilyIn(s, c, lerp(JAW[1], JAW[2], dn)); big(s, c, { open: bite(u), eyes: 1 });
      kidStand(s, c, MX, -150, { armL: [130, 30, 0], armR: [130, 30, 0], head: [20, 0, 0] }, { eyes: 'shock', mouth: 'scream' });
      ring(s, c, { mood: 'nervous', ex: (n, j) => ({ eyes: j % 3 === 0 ? 'wince' : 'shock', brows: 'worried', mouth: j % 2 ? 'teeth' : 'o' }), ly: 1.2, each: (ch, n, j) => { life.react(ch, c.t + 5, 0, j % 3 === 0 ? 'hideFace' : 'gasp', { stay: true }); } });
    } },
  // 20 ─ I needed a pen.  The postie had one.
  { id: 'pen', line: 'L20', at: [1.5, -15.3], pad: [0.1, 0.3], cutAt: ['w:the-0.05'],
    shots: [{ on: 'kid', dist: 0.95, yaw: 0, pitch: 2, fov: 44, anchor: 0.2 }, { pos: [2.2, 1.15, -13.0], look: [2.8, 0.95, -15.6], fov: 46 }],
    sfx: [{ at: 'w:pen', name: 'plink', note: 3, gain: 0.7 }, { at: 'w:the', name: 'sparkle', gain: 0.7 }, { at: 'w:postie+0.3', name: 'step', gain: 0.7 }, { at: 'w:postie+0.5', name: 'step', gain: 0.7 }, { at: 'w:one', name: 'whoosh', gain: 0.7 }, { at: 'w:one+0.08', name: 'pop', gain: 0.7 }],
    act(s, c) {
      const go = c.w('the') + 0.15, grab = c.w('one') + 0.05, KP = [MX, MP], tot = life.pathLength(KP), d = life.travel(c.t, go, 3.6, { accel: 0.25, stopAt: tot }), got = c.t >= grab;
      lilyIn(s, c, JAW[2], { ex: { eyes: 'angry', brows: 'angry', mouth: 'teeth' } }); big(s, c, { open: 64, eyes: 1 });
      put(s, 'kid', 0, 0);
      if (c.t < go) { s.kid.at(MX[0], MX[1], 15); life.idle(s.kid, c.T, { mood: 'nervous' }); s.kid.pose({ head: [6, 60 * sin(c.t * 6.5), 0], armL: [40, 40, 0], armR: [40, 40, 0] }).expr({ eyes: 'wide', brows: 'worried', mouth: 'teeth', sweat: true, look: [0.8 * sin(c.t * 6.5), 0] }); }
      else if (d < tot - 0.02) { life.walk(s.kid, KP, d, c.T, { gait: 'run' }); s.kid.pose({ armR: [110, 0, 0] }).expr({ eyes: 'wide', brows: 'angry', mouth: 'teeth' }); }
      else { s.kid.at(MP[0], MP[1], 85); s.kid.pose({ armR: [got ? 150 : 110, 0, 0], lift: got ? 0.08 * sin(sat((c.t - grab) / 0.3) * PI) : 0 }).expr({ eyes: 'wide', brows: 'angry', mouth: got ? 'grin' : 'teeth' }); }
      s.kid.hold('pen', s.pens.kid, got, 'R');
      ring(s, c, { mood: 'nervous', skip: ['postie'], ex: { eyes: 'shock', brows: 'worried', mouth: 'o' }, ly: 1.2 });
      const po = watch(s, c, 'postie', PO, got ? MP : BB, { f: -50, mood: 'nervous', ex: got ? { eyes: 'wide', brows: 'raised', mouth: 'o' } : { eyes: 'shock', brows: 'worried', mouth: 'teeth' }, ly: got ? 0.8 : 1.2 });
      po.hold('pen', s.pens.postie, !got, 'R'); po.pose({ armR: [104, 12, 0] });
    } },
  // 21 ─ but it only eats one at a time.  So while it was busy with my sister,
  { id: 'busy', line: 'L21', at: [0.3, -15.3], pad: [0.1, 0.2], cutAt: ['w:so-0.2', 'w:busy+0.2'],
    shots: [boxFront, { pos: [2.5, 0.5, -13.5], look: [0.6, 0.7, -15.4], fov: 50 }, boxFront],
    sfx: [{ at: 0.3, name: 'chomp', gain: 0.5 }, { at: 0.9, name: 'chomp', gain: 0.5 }, { at: 'w:one', name: 'plink', note: 1, gain: 0.7 }, { at: 'w:so+0.1', name: 'tick', gain: 0.6 }, { at: 'w:so+0.5', name: 'tick', gain: 0.6 }, { at: 'w:so+0.9', name: 'tick', gain: 0.6 }, { at: 'w:so+1.3', name: 'tick', gain: 0.6 }],
    act(s, c) {
      const chew = 8 * Math.max(0, sin(c.t * 9));
      lilyIn(s, c, JAW[2], { ex: { eyes: 'angry', brows: 'angry', mouth: 'teeth' }, pose: { head: [-10, 20 * sin(c.t * 4), 0] } }); big(s, c, { open: 52 + chew, eyes: 1 });
      const KP = [MP, [1.7, -14.6], MT], tot = life.pathLength(KP), d = life.travel(c.t, 0.5, 1.25, { accel: 0.4, stopAt: tot }), f1 = faceTo(MT, [bigTag.look[0], bigTag.look[2]]), down = smooth(seg(d, tot - 0.25, tot));
      put(s, 'kid', 0, 0); if (d < tot - 0.02) life.walk(s.kid, KP, d, c.T, { gait: 'sneak', turn: (f1 - faceTo(KP[1], KP[2])) * smooth(seg(d, tot - 0.5, tot)) }); else s.kid.at(MT[0], MT[1], f1);
      s.kid.hold('pen', s.pens.kid, true, 'R'); s.kid.pose({ armR: [lerp(30, 70, down), 0, 0], torso: [lerp(12, 26, down), 0, 0], head: [-10, 0, 0] }).expr({ eyes: 'wide', brows: 'angry', mouth: 'flat', sweat: true });
      ring(s, c, { mood: 'nervous', ex: { eyes: 'shock', brows: 'worried', mouth: 'teeth' }, ly: 1.2 });
    } },
  // 22 ─ I wrote HER name on it
  { id: 'wrote', line: 'L22', at: [0.3, -15.3], pad: [0.1, 0.06], cuts: 1,
    shots: [{ ...bigTag, shake: 0.25 }],
    sfx: [{ at: 0.15, name: 'scratch', gain: 0.6 }, { at: 0.48, name: 'scratch', gain: 0.6 }, { at: 0.8, name: 'scratch', gain: 0.6 }, { at: 1.1, name: 'scratch', gain: 0.6 }],
    act(s, c) {
      const wr = seg(c.t, 0.12, 1.4);
      lilyIn(s, c, JAW[2]); const g = big(s, c, { open: 60, eyes: 1, text: 'POPPY', written: wr, tilt: sin(c.T * 12) * 0.8 }); penWrite(s, g, wr, 1.7);
      s.kid.hide();
    } },
  // 23 ─ bite three.  Silence.
  { id: 'gulp3', dur: 1.35, at: [0.3, -15.3], music: 'stop', cuts: 1,
    shots: [boxFront],
    sfx: [{ at: 0.06, name: 'chomp', gain: 1 }, { at: 0.12, name: 'boom', gain: 0.7 }, { at: 0.85, name: 'gurgle', gain: 0.8 }],
    act(s, c) {
      const dn = smooth(seg(c.t, 0, 0.1)), v = c.t - 0.14, gl = c.t - 0.8;
      if (dn < 1) lilyIn(s, c, lerp(JAW[2], 0, dn));
      big(s, c, { open: 60 * (1 - easeOut(seg(c.t, 0.03, 0.14))), eyes: c.t < 0.1 ? 1 : 0, text: 'POPPY', squash: v > 0 ? 1 - 0.14 * Math.exp(-v * 7) * cos(v * 20) + (gl > 0 ? 0.08 * sin(sat(gl / 0.3) * PI) : 0) : 1 });
      const f1 = faceTo(MT, [bigTag.look[0], bigTag.look[2]]);
      put(s, 'kid', MT[0], MT[1], f1).hold('pen', s.pens.kid, true, 'R'); s.kid.pose({ armR: [70, 0, 0], torso: [lerp(26, -6, smooth(seg(c.t, 0.2, 0.5))), 0, 0], head: [24, 0, 0], auto: { blink: false } }).expr({ eyes: 'shock', brows: 'worried', mouth: 'o' });
      ring(s, c, { ex: { eyes: 'shock', brows: 'worried', mouth: 'o' }, each: ch => { ch.pose({ auto: { idle: 0 } }); } });
    } },
  // 24 ─ it spat her out.  With her present.
  { id: 'spat', line: 'L23', at: [-0.4, -15.3], music: 'comedy', pad: [0.35, 0.3], cutAt: ['w:with-0.12'],
    shots: [{ pos: [-0.35, 1.4, -11.5], look: [-0.35, 1.35, -16.0], fov: 58 }, { pos: [-1.05, 0.8, -13.2], look: [-1.25, 0.8, -14.9], fov: 46 }],
    sfx: [{ at: 0.05, name: 'rattle', gain: 0.7 }, { at: 'w:spat', name: 'pop', gain: 1 }, { at: 'w:spat+0.03', name: 'whoosh', gain: 0.8 }, { at: 'w:spat+0.05', name: 'boing', gain: 0.6 }, { at: 'w:spat+0.85', name: 'thud', gain: 0.8 }, { at: 'w:with+0.1', name: 'pop', gain: 0.7 }, { at: 'w:present', name: 'squeak', gain: 0.6 }, { at: 'w:present+0.05', name: 'plink', note: 4 }],
    act(s, c) {
      const sp = c.w('spat'), u = c.t - sp, fly = sat(u / 0.85), land = u - 0.85, so = c.t - c.w('with') - 0.1, sf = sat(so / 0.7);
      big(s, c, { text: 'POPPY', teeth: 0, open: u > 0 ? 96 * backOut(sat(u / 0.14)) : 0, tilt: u < 0 ? sin(c.t * 40) * 2.5 : 0, squash: u > 0 ? 1 + 0.14 * Math.exp(-u * 6) * cos(u * 18) : 1 - 0.1 * sat(c.t / sp) });
      if (u > 0) { const p = mix2([BB[0], BB[1]], LL, fly), y = fly < 1 ? lerp(0.9, 0, fly) + 2.6 * sin(fly * PI) * (1 - 0.25 * fly) : 0;
        const g = put(s, 'girl', p[0], p[1], 10 + 360 * (1 - fly), y); if (fly < 1) { g.group.rotation.x = fly * PI * 2; g.pose({ armL: [150, 30, 0], armR: [150, 30, 0], legL: 20, legR: -20 }).expr({ eyes: 'shock', brows: 'worried', mouth: 'scream' }); }
        else { g.pose({ squash: 1 - 0.2 * Math.exp(-land * 8) * cos(land * 16), armL: [20, 40, 0], armR: [20, 40, 0], head: [so > 0 ? 30 * (1 - sf) + 0 : 0, 0, 0] }).expr({ eyes: sf >= 1 ? 'half' : 'wide', brows: sf >= 1 ? 'skeptic' : 'raised', mouth: sf >= 1 ? 'flat' : 'o', look: [0, sf >= 1 ? 0.7 : 0] }); } }
      if (so > 0) { const p = mix2([BB[0], BB[1]], LL, sf); s.socks.visible = true; s.socks.position.set(p[0], lerp(1.0, 0.93, sf) + 1.5 * sin(sf * PI), p[1]); s.socks.rotation.set(sf < 1 ? so * 9 : 0.15, 0.4, sf < 1 ? so * 6 : 0.1); }
      const f1 = faceTo(MT, LL);
      put(s, 'kid', MT[0], MT[1], lerp(faceTo(MT, [bigTag.look[0], bigTag.look[2]]), f1, smooth(seg(u, 0.5, 0.9)))).hold('pen', s.pens.kid, true, 'R'); life.react(s.kid, c.t, sp, 'leanBack', {}); s.kid.expr({ eyes: 'wide', brows: 'raised', mouth: land > 0 ? 'grin' : 'o' });
      ring(s, c, { look: u > 0.4 ? LL : BB, re: [sp + 0.9, 'cheer', {}], ex: { eyes: 'wide', brows: 'raised', mouth: 'o' } });
    } },
  // 25 ─ "SOCKS?!"
  { id: 'socks', line: 'L24', at: [-1.2, -15], pad: [0.15, 0.55], cuts: 1,
    shots: [{ on: 'girl', dist: 0.95, yaw: 6, pitch: 2, fov: 44, anchor: 0.9 }],
    sfx: [{ at: 'w:socks', name: 'wah', gain: 0.6 }, { at: 'w:socks+0.5', name: 'squeak', gain: 0.4 }],
    act(s, c) {
      const so = c.w('socks'), sh = backOut(seg(c.t, so - 0.1, so + 0.1)), shake = c.t > so ? sin(c.t * 30) * 4 : 0;
      big(s, c, { text: 'POPPY', teeth: 0, open: 96 });
      put(s, 'girl', LL[0], LL[1], 10).hold('socks', s.socksH, true, 'L'); s.girl.pose({ armL: [lerp(84, 100, sh) + shake, 6, 0], armR: [20 + 40 * sh, 40, 0], head: [lerp(-14, 6, sh), lerp(-20, 0, sh), 0], torso: [0, 0, 0] })
        .expr({ eyes: sh > 0.5 ? 'angry' : 'half', brows: sh > 0.5 ? 'angry' : 'skeptic', mouth: sh > 0.5 ? 'scream' : 'flat', look: [sh > 0.5 ? 0 : -0.6, 0] });
      const k = put(s, 'kid', ML[0], ML[1], faceTo(ML, LL)); life.react(k, c.t, so + 0.25, 'laugh', { stay: true });
      ring(s, c, { look: LL, each: (ch, n, j, h) => life.react(ch, c.t, so + 0.3 + 0.3 * h, 'laugh', { stay: true }), ex: { eyes: 'happy', brows: 'raised', mouth: 'smile' } });
    } },
  // 26 ─ then we heard knocking.  From the mayor's pile.
  { id: 'knock', line: 'L25', at: [-0.8, -15], music: 'spooky', pad: [0.1, 0.25], cutAt: ['w:from-0.1'],
    shots: [{ pos: [-0.95, 0.95, -12.8], look: [-0.85, 0.78, -15.1], fov: 46 }, pileCam],
    sfx: [{ at: 'w:knocking', name: 'knock', gain: 0.8 }, { at: 'w:knocking+0.3', name: 'knock', gain: 0.8 }, { at: 'w:knocking+0.6', name: 'knock', gain: 0.8 }, { at: 'w:from+0.2', name: 'knock', gain: 0.9 }, { at: 'w:from+0.5', name: 'rattle', gain: 0.8 }, { at: 'w:from+0.8', name: 'knock', gain: 0.9 }, { at: 'w:from+1.1', name: 'knock', gain: 0.9 }],
    act(s, c) {
      const kn = c.w('knocking') + 0.15, tu = life.spring(c.t - kn, 9, 6), PL = [3.6, -17.6];
      big(s, c, { text: 'POPPY', teeth: 0, open: 96 });
      put(s, 'girl', LL[0], LL[1], 10).hold('socks', s.socksH, true, 'L'); s.girl.pose({ armL: [lerp(96, 30, sat(tu)), 6, 0], head: [0, -62 * sat(tu), 0], torso: [0, -20 * sat(tu), 0], auto: { blink: false } }).expr({ eyes: tu > 0.3 ? 'wide' : 'half', brows: 'raised', mouth: tu > 0.3 ? 'o' : 'flat', look: [-0.6 * sat(tu), 0] });
      put(s, 'kid', ML[0], ML[1], -10).pose({ head: [0, -70 * sat(tu), 0], torso: [0, -20 * sat(tu), 0], armL: [10, 10, 0], armR: [10, 10, 0], auto: { blink: false } }).expr({ eyes: tu > 0.3 ? 'wide' : 'happy', brows: 'raised', mouth: tu > 0.3 ? 'o' : 'grin', look: [-0.6 * sat(tu), 0] });
      ring(s, c, { look: c.t > kn + 0.2 ? PL : LL, skip: ['dad', 'officer', 'kid_afro', 'postie', 'mayor', 'baker'], ex: { eyes: 'wide', brows: 'raised', mouth: 'o' } });
      pile(s, c, { shake: 1 });
    } },
  // 27 ─ those weren't boxes.  Those were our NEIGHBOURS.
  { id: 'neigh', line: 'L26', at: [3.6, -16.4], pad: [0.1, 0.35], cutAt: [2.0],
    shots: [{ pos: [3.7, 0.9, -15.1], look: [3.8, 0.55, -17.3], fov: 46 }, { pos: [3.6, 1.05, -17.0], look: [3.6, 0.95, -14.5], fov: 56 }],
    sfx: [{ at: 0.3, name: 'knock', gain: 0.8 }, { at: 0.7, name: 'creak', gain: 0.7 }, { at: 1.0, name: 'squeak', gain: 0.5 }, { at: 'w:neighbours', name: 'sting', gain: 0.6 }, { at: 'w:neighbours+0.1', name: 'boom', gain: 0.6 }],
    act(s, c) {
      const up = smooth(seg(c.t, 0.7, 1.05)), wv = sin(c.t * 12);
      pile(s, c, { shake: 0.6, pick: { open: 42 * up + 3 * wv * up, tilt: 0, teeth: 0 } });
      // Mr Pickle is in there: one arm out of the lid, waving
      const pk = put(s, 'pickle', PILE.pick[0], PILE.pick[1] + 0.1, 0, -0.3); pk.group.scale.setScalar(pk.scale * 0.62); pk.pose({ armR: [172 + wv * 16, 6, 0], armL: [0, 0, 0] });
      // seen from the pile: the kids, the mayor, the town behind them
      const PL = [3.6, -17.6];
      watch(s, c, 'girl', [3.0, -14.8], PL, { ex: { eyes: 'shock', brows: 'worried', mouth: 'o' }, re: [2.0, 'gasp', { stay: true }] }); s.girl.hold('socks', s.socksH, true, 'L');
      watch(s, c, 'kid', [3.75, -14.65], PL, { ex: { eyes: 'shock', brows: 'worried', mouth: 'o' }, re: [2.1, 'gasp', { stay: true }] });
      const m = watch(s, c, 'mayor', [4.5, -14.9], PL, { ex: { eyes: 'shock', brows: 'worried', mouth: 'teeth' } }); life.react(m, c.t + 5, 0, 'facepalm', { stay: true, amount: 0.9 });
      for (const [n, p] of [['postie', [2.4, -14.1]], ['baker', [3.3, -13.8]], ['florist', [4.2, -13.9]], ['grandpa', [5.0, -14.2]], ['teen', [1.9, -14.9]]]) watch(s, c, n, p, PL, { ex: { eyes: 'shock', brows: 'worried', mouth: 'o' }, re: [2.15, 'gasp', { stay: true }] });
    } },
  // 28 ─ so we named every single one
  { id: 'named', line: 'L27', at: [3.6, -16.4], music: 'sneak', pad: [0.1, 0.15], cutAt: [0.92, 1.83],
    shots: ['hook', 'pick', 'dogb'].map(k => tagCam(PILE[k][0], PILE[k][1], PILE[k][2], 0.85)),
    sfx: [0.1, 0.4, 0.7, 1.0, 1.3, 1.6, 1.9, 2.2].map(at => ({ at, name: 'scratch', gain: 0.6 })).concat([{ at: 0.86, name: 'ding', gain: 0.5 }, { at: 1.77, name: 'ding', gain: 0.5 }, { at: 2.6, name: 'ding', gain: 0.5 }]),
    act(s, c) {
      const k = c.t < 0.92 ? 'hook' : c.t < 1.83 ? 'pick' : 'dogb', t0 = c.t < 0.92 ? 0 : c.t < 1.83 ? 0.92 : 1.83, wr = seg(c.t, t0 + 0.05, t0 + 0.78);
      pile(s, c, { shake: 0.4, hook: { text: 'JOGGER', written: c.t < 0.92 ? wr : 1 }, pick: { text: 'PICKLE', written: c.t < 0.92 ? 0 : c.t < 1.83 ? wr : 1 }, dogb: { text: 'REX', written: c.t < 1.83 ? 0 : wr } });
      penWrite(s, s.gift[k], wr, PILE[k][2] * 0.95);
    } },
  // 29 ─ Mr Pickle.  The jogger.  Even the mayor's dog.
  { id: 'out', line: 'L28', at: [3.6, -16.2], pad: [0.1, 0.5], cutAt: ['w:the-0.08', 'w:even-0.08'],
    shots: [{ pos: [3.7, 1.15, -13.9], look: [3.8, 0.85, -17.0], fov: 50 }, { pos: [2.6, 1.15, -13.9], look: [2.4, 0.9, -17.0], fov: 50 }, { pos: [4.9, 0.8, -14.3], look: [5.0, 0.5, -16.7], fov: 48 }],
    sfx: [{ at: 0.12, name: 'pop', gain: 0.9 }, { at: 0.15, name: 'boing', gain: 0.6 }, { at: 0.7, name: 'thud', gain: 0.5 }, { at: 'w:the+0.1', name: 'pop', gain: 0.9 }, { at: 'w:the+0.13', name: 'boing', gain: 0.6 }, { at: 'w:the+0.7', name: 'thud', gain: 0.5 },
      { at: 'w:even+0.3', name: 'pop', gain: 0.9 }, { at: 'w:even+0.34', name: 'squeak', gain: 0.7 }, { at: 'w:dog', name: 'sparkle', gain: 0.6 }, { at: 'w:dog+0.3', name: 'jingle', gain: 0.5 }],
    act(s, c) { freed(s, c, 0.12, c.w('the') + 0.1, c.w('even') + 0.3); } },
  // 30 ─ that night the whole town opened presents.  For the first time ever.
  { id: 'night', line: 'L29', at: [0, -15.6], music: 'party', pad: [0.25, 0.35], cuts: 3,
    shots: [{ pos: [0, 3.0, -10.4], look: [0, 1.1, -16.4], fov: 60, dolly: [0, 0.9, 1.4] }, { pos: [-1.2, 1.05, -12.9], look: [-1.5, 0.85, -15.6], fov: 50 }, { pos: [0.6, 1.3, -11.8], look: [0.4, 1.2, -16.2], fov: 58 }],
    sfx: [{ at: 0.2, name: 'jingle', gain: 0.6 }, { at: 0.6, name: 'pop', gain: 0.6 }, { at: 1.1, name: 'pop', gain: 0.6 }, { at: 1.7, name: 'pop', gain: 0.6 }, { at: 2.4, name: 'sparkle', gain: 0.6 }, { at: 3.2, name: 'pop', gain: 0.6 }, { at: 3.9, name: 'jingle', gain: 0.6 }],
    act(s, c) { party(s, c); } },
  // 31 ─ one box was left.  It already had a name.  MINE.
  { id: 'left', line: 'L30', at: [0.2, -16.2], music: 'stop', pad: [0.4, 0.3], cutAt: ['w:it', 'w:mine-0.15'],
    shots: [{ pos: [-1.1, 1.25, -12.3], look: [0.3, 0.75, -16.8], fov: 50 }, tagCam(LB[0], LB[1], 1.0, 0.8), { on: 'kid', dist: 0.95, yaw: 8, pitch: 2, fov: 44, anchor: 4.5 }],
    sfx: [{ at: 0.1, name: 'cricket', gain: 0.5 }, { at: 0.9, name: 'step', gain: 0.5 }, { at: 1.4, name: 'step', gain: 0.5 }, { at: 1.9, name: 'step', gain: 0.5 }, { at: 'w:it', name: 'plink', note: 0, gain: 0.7 }, { at: 'w:mine', name: 'sting', gain: 0.6 }, { at: 'w:mine+0.05', name: 'boom', gain: 0.5 }],
    act(s, c) {
      const KP = [[-0.5, -12.6], MZ], tot = life.pathLength(KP), d = life.travel(c.t, 0.1, 1.3, { accel: 0.4, stopAt: tot });
      box(s, c, 'last', LB[0], LB[1], { text: 'MAX' });
      put(s, 'kid', 0, 0); const f1 = faceTo(MZ, LB), turn = smooth(seg(c.t, c.w('mine') - 0.4, c.w('mine') - 0.1));
      if (d < tot - 0.02) life.walk(s.kid, KP, d, c.T, { gait: 'walk', look: [LB[0], 0.3, LB[1]] }); else { s.kid.at(MZ[0], MZ[1], lerp(f1, 0, turn)); life.idle(s.kid, c.T, {}); s.kid.pose({ head: [turn > 0.5 ? 4 : -10, 0, 0] }); }
      s.kid.expr({ eyes: 'wide', brows: 'worried', mouth: turn > 0.5 ? 'teeth' : 'o', sweat: turn > 0.5 });
    } },
  // 32 ─ in my handwriting.  (the lid lifts: two eyes)  → loops into "In this town…"
  { id: 'hand', line: 'L31', at: [0.2, -16.2], pad: [0.1, 1.5], cutAt: [1.5],
    shots: [{ ...tagCam(LB[0], LB[1], 1.0, 0.55), shake: 0.2 }, { pos: [1.0, 0.3, -15.3], look: [0.5, 0.5, -17.0], fov: 46 }],
    sfx: [{ at: 0.1, name: 'cricket', gain: 0.5 }, { at: 'w:handwriting', name: 'scratch', gain: 0.4 }, { at: 1.7, name: 'creak', gain: 0.9 }, { at: 2.1, name: 'sting', gain: 0.7 }, { at: 2.15, name: 'rumble', gain: 0.6 }, { at: 2.75, name: 'knock', gain: 0.8 }],
    act(s, c) {
      const lid = smooth(seg(c.t, 1.7, 2.3));
      box(s, c, 'last', LB[0], LB[1], { text: 'MAX', open: 15 * lid, teeth: 0, eyes: seg(c.t, 2.05, 2.3), hunger: 0.4 * seg(c.t, 2.05, 2.3), blink: c.t > 2.62 && c.t < 2.74 ? 1 : 0 });
      put(s, 'kid', MZ[0], MZ[1], 0).pose({ head: [4, 0, 0], armL: [20, 20, 0], armR: [20, 20, 0], auto: { blink: false } }).expr({ eyes: 'shock', brows: 'worried', mouth: 'teeth', sweat: true });
    } },
];
const AT = Object.fromEntries(beats.map(b => [b.id, b.at]));

// tug of war over the big box; the tag swings and flips at `fl`
function tug(s, c, fl) {
  const r = sin(c.t * 7.5), flip = backOut(seg(c.t, fl, fl + 0.25));
  box(s, c, 'big', BB[0] + 0.07 * r, BB[1], { tilt: -4.5 * r, flip, swing: 24 * sin(c.t * 7.5 + 1) * (1 - 0.6 * flip) });
  put(s, 'girl', LW[0] + 0.07 * r, LW[1], 85).pose({ armL: [84, 30, 0], armR: [84, 30, 0], torso: [-16 + 8 * r, 0, 0], legL: 14, legR: -10, head: [8, -20, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'teeth', sweat: true });
  put(s, 'kid', ME[0] + 0.07 * r, ME[1], -85).pose({ armL: [84, 30, 0], armR: [84, 30, 0], torso: [-16 - 8 * r, 0, 0], legL: -10, legR: 14, head: [8, 20, 0] }).expr({ eyes: 'angry', brows: 'angry', mouth: 'teeth', sweat: true });
  ring(s, c, { mood: 'nervous', ex: { eyes: 'wide', brows: 'worried', mouth: 'teeth' } });
}
// somebody comes out of a box: u = seconds since the lid flies open.  Returns the lid angle.
function popOut(s, c, ch, from, to, u, f = 0) {
  if (u < 0) { ch.hide(); return 0; }
  const a = sat(u / 0.55), p = mix2(from, to, a), land = u - 0.55;
  put(s, ch.name, p[0], p[1], f + 360 * (1 - easeOut(a)), a < 1 ? lerp(0.3, 0, a) + 1.3 * sin(a * PI) : 0); ch.group.scale.setScalar(ch.scale * lerp(0.35, 1, easeOut(a)));
  if (a < 1) ch.pose({ armL: [160, 20, 0], armR: [160, 20, 0], legL: 16, legR: -16 }).expr({ eyes: 'wide', brows: 'raised', mouth: 'o' });
  else { life.idle(ch, c.T, { mood: 'happy' }); ch.pose({ squash: 1 - 0.18 * Math.exp(-land * 8) * cos(land * 16) }); life.react(ch, c.t, c.t - land + 0.25, 'cheer', { stay: true }); ch.expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' }); }
  return 100 * backOut(sat(u / 0.14));
}
function freed(s, c, t1, t2, t3) {
  const u1 = c.t - t1, u2 = c.t - t2, u3 = c.t - t3;
  const l1 = popOut(s, c, s.pickle, [PILE.pick[0], PILE.pick[1]], [3.85, -16.15], u1, 0), l2 = popOut(s, c, s.jogger, [PILE.hook[0], PILE.hook[1]], [2.45, -16.1], u2, 0);
  if (u2 > 0.9) { const j = sin(c.T * 13); s.jogger.pose({ legL: 30 * j, legR: -30 * j, armL: [-40 * j + 30, 10, 0], armR: [40 * j + 30, 10, 0], lift: 0.03 * Math.abs(j) }); }      // he just keeps jogging
  pile(s, c, { named: true, pick: { open: l1, teeth: 0, text: 'PICKLE' }, hook: { open: l2, teeth: 0, text: 'JOGGER' }, dogb: { open: u3 > 0 ? 100 * backOut(sat(u3 / 0.14)) : 0, text: 'REX' } });
  // the dog jumps out and into the mayor's arms
  const MA = [5.55, -15.9], a = sat(u3 / 0.6), dp = mix2([PILE.dogb[0], PILE.dogb[1]], [MA[0] - 0.45, MA[1] - 0.25], a);
  if (u3 > 0) dogAt(s, c, dp[0], dp[1], 40, { y: a < 1 ? lerp(0.25, 0, a) + 0.9 * sin(a * PI) : 0.0, scale: lerp(0.4, 1, easeOut(a)), excited: 1, dist: a < 1 ? null : null, sit: a >= 1 ? 0.6 : 0 });
  const m = watch(s, c, 'mayor', MA, u3 > 0 ? dp : [3.6, -17.3], { ex: u3 > 0.3 ? { eyes: 'happy', brows: 'raised', mouth: 'grin' } : { eyes: 'wide', brows: 'raised', mouth: 'o' }, ly: 0.4 });
  if (u3 > 0) m.pose({ armL: [70, 20, 0], armR: [70, 20, 0], torso: [24 * smooth(sat(u3 / 0.5)), 0, 0] });
  // the kids, pens in the air
  const k = watch(s, c, 'kid', [1.6, -16.6], [3.6, -16.8], { ex: { eyes: 'happy', brows: 'raised', mouth: 'grin' } }); k.hold('pen', s.pens.kid, true, 'R'); life.react(k, c.t, 0.4, 'cheer', { stay: true });
  const g = watch(s, c, 'girl', [1.45, -15.9], [3.6, -16.8], { ex: { eyes: 'happy', brows: 'raised', mouth: 'grin' } }); life.react(g, c.t, 0.6, 'cheer', { stay: true });
}
// the last night shot: everybody in the square, every box open, nobody eaten
const PARTY = { pickle: [-1.75, -15.3], jogger: [1.8, -15.25], builder: [2.55, -16.0], grandma: [-1.45, -16.3], kid_backpack: [-0.75, -14.6], kid_afro: [0.95, -14.5], mum: [-2.6, -15.7], dad: [2.9, -15.0], grandpa: [-2.2, -16.9], florist: [-2.9, -16.6],
  teen: [-1.5, -17.6], artist: [-3.3, -15.2], boss: [-3.4, -17.4], fishmonger: [-2.5, -18.2], mayor: [1.6, -16.9], officer: [2.3, -17.6], postie: [3.3, -16.6], baker: [1.3, -17.9] };
const GIFTS = { bday: [-1.2, -15.0, 'TIM'], dogb: [1.25, -15.1, 'REX'], f1: [-2.2, -16.1, 'BOB'], f2: [2.2, -16.6, 'ANNA'], f3: [-0.6, -15.3, 'TED'], f4: [2.3, -15.4, 'SUE'], gran: [-1.9, -15.75, 'GRAN'], pick: [-2.6, -14.9, 'PICKLE'], hook: [3.1, -15.7, 'JOGGER'] };
function party(s, c) {
  box(s, c, 'big', BB[0], BB[1], { text: 'POPPY', teeth: 0, open: 96 });
  Object.entries(GIFTS).forEach(([k, [x, z, text]], j) => box(s, c, k, x, z, { sc: Math.min(1, s.gift[k].sc), text, teeth: 0, open: 100 * backOut(sat((c.t - 0.3 - 0.35 * j) / 0.2)), f: (hash(j) - 0.5) * 50 }));
  Object.entries(PARTY).forEach(([n, p], j) => { const h = hash(j + 3), ch = watch(s, c, n, p, [0, -14.8], { mood: 'happy', ex: { eyes: 'happy', brows: 'raised', mouth: j % 2 ? 'grin' : 'smile' }, amt: 0.4 });
    life.react(ch, c.t, 0.4 + 3.6 * h, j % 3 === 0 ? 'laugh' : j % 3 === 1 ? 'cheer' : 'wave', { hold: 1.6 }); });
  if (s.jogger.group.visible) { const j = sin(c.T * 13); s.jogger.pose({ legL: 30 * j, legR: -30 * j, lift: 0.03 * Math.abs(j) }); }
  dogAt(s, c, 2.0, -16.55, -30, { sit: 1, excited: 1 });
  const g = put(s, 'girl', -0.85, -15.6, 10); g.hold('socks', s.socksH, true, 'L'); life.idle(g, c.T, { mood: 'happy' }); g.pose({ armL: [150 + 12 * sin(c.T * 9), 20, 0] }).expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
  const k = put(s, 'kid', 0.85, -15.6, -10); life.idle(k, c.T, { mood: 'happy' }); life.react(k, c.t, 1.2, 'cheer', { hold: 2.5 }); k.expr({ eyes: 'happy', brows: 'raised', mouth: 'grin' });
}
